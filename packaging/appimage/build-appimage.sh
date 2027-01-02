#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DIST_BIN="${ROOT_DIR}/obj-x86_64-pc-linux-gnu/dist/bin"
APPDIR="${ROOT_DIR}/packaging/appimage/NiraiArivu.AppDir"
OUT_DIR="${ROOT_DIR}/packaging/appimage/out"
APPIMAGE_TOOL="${APPIMAGE_TOOL:-appimagetool}"

if [[ ! -d "${DIST_BIN}" ]]; then
  echo "Error: ${DIST_BIN} not found. Run ./mach build faster first." >&2
  exit 1
fi

rm -rf "${APPDIR}"
mkdir -p "${APPDIR}/usr/bin" "${APPDIR}/usr/lib/nirai-arivu" "${OUT_DIR}"

# 1. Copy compiled browser runtime
cp -a "${DIST_BIN}/." "${APPDIR}/usr/lib/nirai-arivu/"

# 2. Ensure distribution/ (policies.json + uBlock Origin) are real files, not symlinks
rm -rf "${APPDIR}/usr/lib/nirai-arivu/distribution"
mkdir -p "${APPDIR}/usr/lib/nirai-arivu/distribution/extensions"
cp -fL "${ROOT_DIR}/browser/app/distribution/policies.json" \
      "${APPDIR}/usr/lib/nirai-arivu/distribution/policies.json"
cp -fL "${ROOT_DIR}/browser/app/distribution/extensions/uBlock0@raymondhill.net.xpi" \
      "${APPDIR}/usr/lib/nirai-arivu/distribution/extensions/uBlock0@raymondhill.net.xpi"

# 3. Disable crash reporter
if [[ -f "${APPDIR}/usr/lib/nirai-arivu/application.ini" ]]; then
  sed -i 's/^Enabled=1/Enabled=0/' "${APPDIR}/usr/lib/nirai-arivu/application.ini"
fi
rm -f "${APPDIR}/usr/lib/nirai-arivu/crashreporter" \
      "${APPDIR}/usr/lib/nirai-arivu/crashhelper" \
      "${APPDIR}/usr/lib/nirai-arivu/minidump-analyzer"

# 4. Icon (uses your Nirai Arivu branding icon)
ICON_SRC="${ROOT_DIR}/browser/branding/nirai-arivu/default128.png"
if [[ -f "${ICON_SRC}" ]]; then
  cp -f "${ICON_SRC}" "${APPDIR}/nirai-arivu.png"
fi

# 5. Desktop entry
cat <<'DESKTOP' > "${APPDIR}/nirai-arivu.desktop"
[Desktop Entry]
Type=Application
Name=Nirai Arivu
Comment=Privacy-focused custom web browser
Exec=AppRun %u
Icon=nirai-arivu
Categories=Network;WebBrowser;
MimeType=text/html;text/xml;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;
StartupWMClass=Nirai Arivu
DESKTOP

# 6. AppRun launcher
cat <<'APPRUN' > "${APPDIR}/AppRun"
#!/usr/bin/env bash
set -euo pipefail
HERE="$(dirname "$(readlink -f "$0")")"
export MOZ_ENABLE_WAYLAND="${MOZ_ENABLE_WAYLAND:-1}"
exec "${HERE}/usr/lib/nirai-arivu/nirai-arivu" "$@"
APPRUN
chmod +x "${APPDIR}/AppRun"

# 7. Pack into AppImage
if command -v "${APPIMAGE_TOOL}" >/dev/null 2>&1; then
  ARCH=x86_64 "${APPIMAGE_TOOL}" "${APPDIR}" "${OUT_DIR}/NiraiArivu-x86_64.AppImage"
  echo "Done: ${OUT_DIR}/NiraiArivu-x86_64.AppImage"
else
  echo "appimagetool not found in PATH."
  echo "AppDir is staged and ready at: ${APPDIR}"
  echo "Install appimagetool (or pass APPIMAGE_TOOL=/path/to/appimagetool) and re-run."
fi
