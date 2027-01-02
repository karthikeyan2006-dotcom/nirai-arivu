# Nirai Arivu

**A privacy-first, lightweight Firefox-based desktop browser.**

Nirai Arivu is an independent browser project built from the Mozilla Firefox source tree, focused on privacy, performance, resource efficiency, and a clean browsing experience.

[![Platform](https://img.shields.io/badge/platform-Linux-1f6feb)](#downloads)
[![License](https://img.shields.io/badge/license-MPL--2.0-green)](#license)
[![Based on Firefox](https://img.shields.io/badge/engine-Firefox-orange)](https://www.mozilla.org/firefox/)

---

## Overview

Nirai Arivu aims to deliver a modern browsing experience without unnecessary background services, excessive telemetry, intrusive interfaces, or excessive resource consumption.

Built on Firefox's established rendering engine, it combines hardened privacy defaults, integrated ad blocking, intelligent memory management, and a streamlined interface.

The goal is simple: **a browser that respects your privacy while making efficient use of your system resources.**

## Key Features

### 1. Privacy and Minimal Telemetry

Privacy is a core design principle of Nirai Arivu.

- Telemetry collection and Mozilla studies disabled.
- Pocket integration removed.
- Automatic browser updates and background update checks disabled.
- Background update pings for add-ons, Widevine, and OpenH264 restricted.
- Enterprise policies implemented through `policies.json`.
- Hardened default preferences to reduce unnecessary data collection.
- Keyless Safe Browsing disabled so the configured settings accurately reflect the browser's actual protection capabilities.

### 2. Crash Reporting Disabled

Nirai Arivu minimizes unnecessary background reporting and packaged components.

- Crash reporting disabled through browser configuration.
- Crash reporter binaries removed from packaged builds:
  - `crashreporter`
  - `crashhelper`
  - `minidump-analyzer`
- Reduces unnecessary packaged components and associated background functionality.

### 3. Balanced Anti-Fingerprinting Protection

Nirai Arivu uses Firefox's modern **Fingerprinting Protection (FPP)** instead of aggressively enabling `resistFingerprinting`.

This approach aims to provide meaningful fingerprinting protection while maintaining compatibility with everyday websites.

- Modern fingerprinting protection.
- Better compatibility with website layouts.
- Reduced risk of media playback problems.
- Avoids some usability limitations associated with aggressive fingerprinting restrictions.

### 4. Built-in Ad and Tracker Blocking

**uBlock Origin comes pre-installed.**

Nirai Arivu bundles uBlock Origin offline and configures it through enterprise policies.

- No manual extension installation required.
- Ad blocking enabled out of the box.
- Tracker blocking enabled.
- Configured for standard browsing sessions.
- Configured for private browsing sessions.
- Bundled extension files are included locally rather than relying on an online installation.

The objective is to provide effective ad and tracker blocking immediately after installation.

### 5. Intelligent Memory Saver

Nirai Arivu introduces a configurable Memory Saver based on Firefox's native `TabUnloader` architecture.

Inspired by memory-saving implementations in Chromium-based browsers, this feature aims to reduce RAM consumption by unloading inactive tabs.

**Three operating modes:**

| Mode | Inactivity threshold | Behaviour |
|---|---:|---|
| Conservative | 60 minutes | Prioritizes retaining inactive tabs |
| Balanced (Default) | 30 minutes | Balances memory recovery and usability |
| Aggressive | 15 minutes | Unloads inactive tabs sooner |

**Additional capabilities:**

- Operates independently of low-memory gates.
- Responds immediately to system memory-pressure notifications.
- Can unload multiple eligible inactive tabs in a single sweep.
- Protects recently restored tabs through a startup grace period.
- Provides configurable memory-saving behaviour.

The Memory Saver is designed to improve resource efficiency without unnecessarily interrupting active browsing sessions.

### 6. Clean and Debloated User Interface

Nirai Arivu removes unnecessary upstream Firefox and Mozilla branding while introducing a streamlined interface.

**Removed or disabled:**

- Upstream Firefox/Mozilla branding.
- Unnecessary Mozilla account and synchronization prompts.
- Donation prompts.
- Firefox Labs.
- Unnecessary sidebars and interface elements.
- Other unwanted promotional elements.

**Interface improvements:**

- Custom Nirai Arivu branding and iconography.
- Native one-click **Fire Button** for quick browsing-data deletion.
- Synchronized light and dark themes.
- Rectangular search bar.
- Streamlined address-bar download interface.
- Cleaner and more focused browsing experience.

---

## Downloads

**Linux AppImage builds are available in the GitHub Releases section.**

Visit [GitHub Releases](https://github.com/karthikeyan2006-dotcom) to find the available builds. Replace this URL with the repository's direct `/releases` URL when publishing.

### Linux

- **Platform:** Linux
- **Package format:** AppImage
- **Installation:** No traditional package installation required.

After downloading the AppImage, make it executable:

```bash
chmod +x Nirai-Arivu*.AppImage
```

Run it:

```bash
./Nirai-Arivu*.AppImage
```

### Windows

Windows support is a planned release target.

---

## Building from Source

Nirai Arivu follows the Mozilla Firefox build system.

For Linux development, the standard Firefox build workflow can be used:

```bash
./mach bootstrap
./mach build
```

Refer to the official [Firefox Build Documentation](https://firefox-source-docs.mozilla.org/setup/index.html) for platform-specific dependencies and build instructions.

---

## Project Goals

Nirai Arivu is developed around four primary goals:

1. **Privacy:** Minimize unnecessary telemetry, background communication, and data collection.
2. **Performance:** Reduce unnecessary resource consumption and improve memory efficiency.
3. **Usability:** Maintain compatibility with everyday websites without overly aggressive privacy restrictions.
4. **Simplicity:** Provide a clean interface without unnecessary services and promotional elements.

---

## Technology

- **Browser engine:** Mozilla Firefox
- **Ad blocking:** uBlock Origin
- **Memory management:** Firefox `TabUnloader`
- **Privacy configuration:** Firefox Enterprise Policies and hardened preferences
- **Packaging:** Linux AppImage
- **License:** Mozilla Public License 2.0

---

## Disclaimer

Nirai Arivu is an independent open-source derivative of Mozilla Firefox.

It is not affiliated with, endorsed by, or sponsored by Mozilla.

Firefox is a trademark of the Mozilla Foundation. All third-party components remain subject to their respective licenses.

## License

Nirai Arivu is distributed under the **Mozilla Public License 2.0 (MPL-2.0)**.

See the [LICENSE](LICENSE) file for details.

---

**Developed and maintained by [Karthikeyan R](https://github.com/karthikeyan2006-dotcom).**
