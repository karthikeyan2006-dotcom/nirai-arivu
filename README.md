# Nirai Arivu

A privacy-first, lightweight desktop web browser built from the Firefox source tree.

[![Version](https://img.shields.io/badge/version-v0.1-beta-blue)](#status)
[![Platform](https://img.shields.io/badge/platform-Linux%20%7C%20Windows-1f6feb)](#planned-releases--targets)
[![License](https://img.shields.io/badge/license-MPL--2.0-green)](#license)

**Status:** v0.1 Beta — release target: January 1, 2027

**Author / Maintainer:** [Karthikeyan R](https://github.com/karthikeyan2006-dotcom) (`karthikeyan2006-dotcom`)

## Overview / Why Nirai Arivu

Nirai Arivu is a focused Firefox derivative for users who want strong privacy defaults, reduced browser telemetry, effective ad blocking, and lower memory use without retaining unnecessary Mozilla-branded services and UI.

The project keeps Firefox's established engine and web compatibility while replacing selected defaults and interfaces with a cleaner, privacy-oriented product.

## Key Features

### Privacy & De-bloating

- LibreWolf-style telemetry removal and hardened privacy defaults.
- Mozilla account and sync prompts, default-browser nagging, donation prompts, Firefox Labs, and unnecessary sidebars removed.
- One-click fire-icon data deletion.
- Configurable close-confirmation controls.

### Built-in Ad & Tracker Blocking

- Policy-configured uBlock Origin bundled out of the box.
- Ad and tracker blocking enabled across standard and private browsing sessions.
- Includes blocking support for YouTube ads and redirect-based tracking.

### Performance & Memory Saver

- Chromium-style Memory Saver behavior implemented on Firefox's `TabUnloader`.
- Three operating modes:
  - **Conservative:** Unloads tabs later to prioritize active-session responsiveness.
  - **Balanced:** Balances retained tabs with memory recovery.
  - **Aggressive:** Unloads inactive tabs sooner to minimize memory usage.

### Modern, Clean UI

- Custom Nirai Arivu branding and iconography.
- Synced light and dark themes across toolbars and the new tab page.
- Rectangular search bar.
- Streamlined address-bar downloads.

## Building from Source

Nirai Arivu follows the standard Firefox build workflow. On Arch Linux, install the build dependencies and WASI sysroot support, then bootstrap and build the source tree:

```bash
./mach bootstrap
./mach build
```

Use the platform-specific Firefox bootstrap prompts and dependency packages when building on Arch Linux. The WASI sysroot must be available for builds that require WebAssembly components.

## Planned Releases / Targets

- Linux AppImage
- Windows installer build

## Disclaimer & License

Nirai Arivu is an independent open-source derivative of Mozilla Firefox, distributed under the **Mozilla Public License 2.0 (MPL-2.0)**. Nirai Arivu is not affiliated with, endorsed by, or sponsored by Mozilla.
