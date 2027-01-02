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
const CONSERVATIVE_TIMEOUT_PREF = "nirai.memorySaver.conservativeTimeoutMs";
const BALANCED_TIMEOUT_PREF = "nirai.memorySaver.balancedTimeoutMs";
const AGGRESSIVE_TIMEOUT_PREF = "nirai.memorySaver.aggressiveTimeoutMs";
const SWEEP_INTERVAL_PREF = "nirai.memorySaver.sweepIntervalMs";
const MEMORY_SAVER_PREFS = [
  ENABLED_PREF,
  MODE_PREF,
  CONSERVATIVE_TIMEOUT_PREF,
  BALANCED_TIMEOUT_PREF,
  AGGRESSIVE_TIMEOUT_PREF,
  SWEEP_INTERVAL_PREF,
];

const MIN_SWEEP_INTERVAL_MS = 10000;
const DEFAULT_SWEEP_INTERVAL_MS = 60000;
const DEFAULT_CONSERVATIVE_MS = 60 * 60 * 1000; // 60 min
const DEFAULT_BALANCED_MS = 30 * 60 * 1000; // 30 min
const DEFAULT_AGGRESSIVE_MS = 15 * 60 * 1000; // 15 min

class MemorySaverPolicyManagerImpl {
  #windows = new Set();
  #listeners = new WeakMap();
  #lastActive = new WeakMap();
  #timer = null;
  #currentInterval = null;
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

    // Seed restored/existing tabs with now so they get a full grace period on startup.
    const now = Date.now();
    for (const tab of win.gBrowser.tabs) {
      if (!this.#lastActive.has(tab)) {
        this.#lastActive.set(tab, now);
      }
    }

    this.#configure();
  }

  observe(_subject, topic, data) {
    if (topic == "nsPref:changed") {
      this.#configure();
    } else if (topic == "memory-pressure") {
      if (!this.#isEnabled()) {
        return;
      }
      const isUrgent =
        data == "low-memory" ||
        data == "low-memory-ongoing" ||
        data == "heap-minimize";
      void this.#sweep({ underPressure: isUrgent });
    }
  }

  #isEnabled() {
    return Services.prefs.getBoolPref(ENABLED_PREF, false);
  }

  #mode() {
    const mode = Services.prefs.getStringPref(MODE_PREF, "balanced");
    return ["conservative", "balanced", "aggressive"].includes(mode)
      ? mode
      : "balanced";
  }

  #timeoutForMode(mode) {
    if (mode == "aggressive") {
      return Math.max(
        0,
        Services.prefs.getIntPref(AGGRESSIVE_TIMEOUT_PREF, DEFAULT_AGGRESSIVE_MS)
      );
    }
    if (mode == "conservative") {
      return Math.max(
        0,
        Services.prefs.getIntPref(
          CONSERVATIVE_TIMEOUT_PREF,
          DEFAULT_CONSERVATIVE_MS
        )
      );
    }
    return Math.max(
      0,
      Services.prefs.getIntPref(BALANCED_TIMEOUT_PREF, DEFAULT_BALANCED_MS)
    );
  }

  #configure() {
    const shouldRun = this.#windows.size > 0 && this.#isEnabled();

    if (!shouldRun) {
      if (this.#timer) {
        clearInterval(this.#timer);
        this.#timer = null;
        this.#currentInterval = null;
      }
      if (this.#observingMemoryPressure) {
        Services.obs.removeObserver(this, "memory-pressure");
        this.#observingMemoryPressure = false;
      }
      return;
    }

    const rawInterval = Services.prefs.getIntPref(
      SWEEP_INTERVAL_PREF,
      DEFAULT_SWEEP_INTERVAL_MS
    );
    const interval = Math.max(MIN_SWEEP_INTERVAL_MS, rawInterval);

    // Only restart the interval timer when it is not running or its duration changed.
    if (!this.#timer || this.#currentInterval !== interval) {
      if (this.#timer) {
        clearInterval(this.#timer);
      }
      this.#currentInterval = interval;
      this.#timer = setInterval(
        () => void this.#sweep({ underPressure: false }),
        interval
      );
    }

    if (!this.#observingMemoryPressure) {
      Services.obs.addObserver(this, "memory-pressure");
      this.#observingMemoryPressure = true;
    }
  }

  async #sweep({ underPressure = false } = {}) {
    if (this.#sweeping || !this.#isEnabled() || TabUnloader._isUnloading) {
      return;
    }

    const mode = this.#mode();
    const idleDuration = underPressure ? 0 : this.#timeoutForMode(mode);
    const now = Date.now();
    const hasCandidate = [...this.#windows].some(win =>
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
    if (!hasCandidate) {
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
