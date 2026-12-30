#!/usr/bin/env bash
# Rebuild the Godot 4.8 editor headless (no X11/audio/GL) from source, for running the project
# and tests without a display. Needs: g++, python3 (venv), ~4 GB RAM plus 8 GB swap, ~1.5 h on 2 cores.
# Source comes from codeload.github.com (reachable in the sandbox; the release binary host is not).
# Output: $WORK/godot-4.8-stable/bin/godot.linuxbsd.editor.x86_64
set -euo pipefail
WORK="${WORK:-/tmp/godotbuild}"
mkdir -p "$WORK/bin"

# Source tarball
if [ ! -d "$WORK/godot-4.8-stable" ]; then
  curl -sL -o "$WORK/godot.tar.gz" https://codeload.github.com/godotengine/godot/tar.gz/4.8-stable
  tar xzf "$WORK/godot.tar.gz" -C "$WORK"
fi

# SCons in a venv (system pip refuses installs under PEP 668)
if [ ! -x "$WORK/sconsenv/bin/scons" ]; then
  python3 -m venv "$WORK/sconsenv"
  "$WORK/sconsenv/bin/pip" install -q scons zstandard
fi

# pkg-config stub: report no system libraries, so the build skips X11/ALSA/etc.
cat > "$WORK/bin/pkg-config" <<'PKG'
#!/bin/sh
case "$1" in --version) echo 0.29.2; exit 0;; esac
exit 1
PKG
chmod +x "$WORK/bin/pkg-config"

cd "$WORK/godot-4.8-stable"
PATH="$WORK/bin:$PATH" "$WORK/sconsenv/bin/scons" platform=linuxbsd target=editor dev_build=no \
  x11=no wayland=no dbus=no speechd=no fontconfig=no udev=no alsa=no pulseaudio=no libdecor=no \
  use_volk=no opengl3=no vulkan=no d3d12=no accesskit=no -j1
echo "Built: $WORK/godot-4.8-stable/bin/"
