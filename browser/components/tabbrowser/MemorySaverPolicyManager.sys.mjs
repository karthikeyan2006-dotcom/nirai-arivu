/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import {
  clearInterval,
  setInterval,
} from "resource://gre/modules/Timer.sys.mjs";
import { TabUnloader } from "moz-src:///browser/components/tabbrowser/TabUnloader.sys.mjs";

const ENABLED_PREF = "nirai.memorySaver.enabled";
const MODE_PREF = "nirai.memorySaver.mode";
const BALANCED_TIMEOUT_PREF = "nirai.memorySaver.balancedTimeoutMs";
const AGGRESSIVE_TIMEOUT_PREF = "nirai.memorySaver.aggressiveTimeoutMs";
const SWEEP_INTERVAL_PREF = "nirai.memorySaver.sweepIntervalMs";
const MEMORY_SAVER_PREFS = [
  ENABLED_PREF,
  MODE_PREF,
  BALANCED_TIMEOUT_PREF,
  AGGRESSIVE_TIMEOUT_PREF,
  SWEEP_INTERVAL_PREF,
];

class MemorySaverPolicyManagerImpl {
  #windows = new Set();
  #listeners = new WeakMap();
  #lastActive = new WeakMap();
  #timer = null;
  #observingMemoryPressure = false;
  #observingPrefs = false;
  #nativeInitialized = false;
  #sweeping = false;

  init(win) {
    if (!win?.gBrowser || this.#windows.has(win)) {
      return;
    }

    if (!this.#nativeInitialized) {
      TabUnloader.init();
      this.#nativeInitialized = true;
    }

    if (!this.#observingPrefs) {
      for (const pref of MEMORY_SAVER_PREFS) {
        Services.prefs.addObserver(pref, this);
      }
      this.#observingPrefs = true;
    }

    this.#windows.add(win);
    const tabContainer = win.gBrowser.tabContainer;
    const onTabSelect = () => {
      const tab = win.gBrowser.selectedTab;
      if (tab) {
        this.#lastActive.set(tab, Date.now());
      }
    };
    const onTabOpen = event => {
      this.#lastActive.set(event.target, Date.now());
    };
    const onTabClose = event => this.#lastActive.delete(event.target);
    const onFocus = () => onTabSelect();
    const onUnload = () => this.#removeWindow(win);

    tabContainer.addEventListener("TabSelect", onTabSelect);
    tabContainer.addEventListener("TabOpen", onTabOpen);
    tabContainer.addEventListener("TabClose", onTabClose);
    win.addEventListener("focus", onFocus);
    win.addEventListener("unload", onUnload, { once: true });
    this.#listeners.set(win, {
      onTabSelect,
      onTabOpen,
      onTabClose,
      onFocus,
      onUnload,
    });

    const now = Date.now();
    for (const tab of win.gBrowser.tabs) {
      this.#lastActive.set(
        tab,
        Number.isFinite(tab.lastAccessed) ? tab.lastAccessed : now
      );
    }

    this.#configure();
  }

  observe(_subject, topic) {
    if (topic == "nsPref:changed") {
      this.#configure();
    } else if (topic == "memory-pressure") {
      if (this.#mode() == "balanced" && this.#isEnabled()) {
        void this.#sweep();
      }
    }
  }

  #isEnabled() {
    return Services.prefs.getBoolPref(ENABLED_PREF, false);
  }

  #mode() {
    const mode = Services.prefs.getStringPref(MODE_PREF, "balanced");
    return ["conservative", "balanced", "aggressive"].includes(mode)
      ? mode
      : "conservative";
  }

  #configure() {
    const mode = this.#mode();
    const shouldRun =
      this.#windows.size > 0 && this.#isEnabled() && mode != "conservative";

    if (this.#timer) {
      clearInterval(this.#timer);
      this.#timer = null;
    }

    if (!shouldRun) {
      if (this.#observingMemoryPressure) {
        Services.obs.removeObserver(this, "memory-pressure");
        this.#observingMemoryPressure = false;
      }
      return;
    }

    const interval = Math.max(
      1000,
      Services.prefs.getIntPref(SWEEP_INTERVAL_PREF, 60000)
    );
    this.#timer = setInterval(() => void this.#sweep(), interval);

    if (mode == "balanced" && !this.#observingMemoryPressure) {
      Services.obs.addObserver(this, "memory-pressure");
      this.#observingMemoryPressure = true;
    } else if (mode != "balanced" && this.#observingMemoryPressure) {
      Services.obs.removeObserver(this, "memory-pressure");
      this.#observingMemoryPressure = false;
    }
  }

  async #sweep() {
    if (
      this.#sweeping ||
      !this.#isEnabled() ||
      !["balanced", "aggressive"].includes(this.#mode()) ||
      !Services.prefs.getBoolPref("browser.tabs.unloadOnLowMemory", true) ||
      TabUnloader._isUnloading
    ) {
      return;
    }

    const mode = this.#mode();
    const timeoutPref =
      mode == "aggressive" ? AGGRESSIVE_TIMEOUT_PREF : BALANCED_TIMEOUT_PREF;
    const idleDuration = Math.max(
      0,
      Services.prefs.getIntPref(
        timeoutPref,
        mode == "aggressive" ? 180000 : 900000
      )
    );
    const now = Date.now();
    const hasIdleCandidate = [...this.#windows].some(win =>
      win.gBrowser.tabs.some(tab => {
        const lastActive = this.#lastActive.get(tab);
        return (
          lastActive !== undefined &&
          now - lastActive >= idleDuration &&
          !tab.pinned &&
          !tab.selected &&
          tab.linkedPanel &&
          !win.gBrowser.selectedBrowsers.includes(tab.linkedBrowser)
        );
      })
    );
    if (!hasIdleCandidate) {
      return;
    }

    this.#sweeping = true;
    try {
      const sortedTabs = await TabUnloader.getSortedTabs(null);
      for (const tabInfo of sortedTabs) {
        const { tab, gBrowser } = tabInfo;
        const lastActive = this.#lastActive.get(tab);
        if (
          lastActive === undefined ||
          now - lastActive < idleDuration ||
          tab.pinned ||
          !tab.linkedPanel ||
          gBrowser.selectedBrowsers.includes(tab.linkedBrowser) ||
          !TabUnloader.isDiscardable(tabInfo)
        ) {
          continue;
        }

        await gBrowser.prepareDiscardBrowser(tab);

        if (
          !this.#isEnabled() ||
          this.#mode() == "conservative" ||
          TabUnloader._isUnloading ||
          tab.pinned ||
          tab.selected ||
          !tab.linkedPanel ||
          gBrowser.selectedBrowsers.includes(tab.linkedBrowser)
        ) {
          continue;
        }

        const refreshedTabs = await TabUnloader.getSortedTabs(null);
        const refreshedInfo = refreshedTabs.find(info => info.tab == tab);
        if (!refreshedInfo || !TabUnloader.isDiscardable(refreshedInfo)) {
          continue;
        }

        if (gBrowser.discardBrowser(tab)) {
          tab.updateLastUnloadedByTabUnloader();
          return;
        }
      }
    } catch (error) {
      console.error("Memory Saver sweep failed", error);
    } finally {
      this.#sweeping = false;
    }
  }

  #removeWindow(win) {
    const listeners = this.#listeners.get(win);
    if (!listeners) {
      return;
    }

    const tabContainer = win.gBrowser.tabContainer;
    tabContainer.removeEventListener("TabSelect", listeners.onTabSelect);
    tabContainer.removeEventListener("TabOpen", listeners.onTabOpen);
    tabContainer.removeEventListener("TabClose", listeners.onTabClose);
    win.removeEventListener("focus", listeners.onFocus);
    win.removeEventListener("unload", listeners.onUnload);
    this.#listeners.delete(win);
    this.#windows.delete(win);
    this.#configure();
    if (!this.#windows.size && this.#observingPrefs) {
      for (const pref of MEMORY_SAVER_PREFS) {
        Services.prefs.removeObserver(pref, this);
      }
      this.#observingPrefs = false;
    }
  }
}

export const MemorySaverPolicyManager = new MemorySaverPolicyManagerImpl();
