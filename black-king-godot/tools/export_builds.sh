#!/usr/bin/env bash
# Export browser and desktop builds of Black King: Sequel with the Godot 4.8 editor.
# Needs the Godot 4.8 export templates installed (Editor > Manage Export Templates),
# or set GODOT_TEMPLATES to a folder that holds them. Outputs go to ../builds/ (git-ignored).
#
#   tools/export_builds.sh web          # browser build (index.html + .wasm + .pck)
#   tools/export_builds.sh windows      # Windows .exe (one file, pck embedded)
#   tools/export_builds.sh linux        # Linux x86_64 binary
#   tools/export_builds.sh all
#   tools/export_builds.sh serve        # serve builds/web on port 8080 for a phone or browser on the LAN
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
godot="${GODOT:-godot}"
target="${1:-all}"

export_one() {
	local preset="$1"
	echo "== exporting: $preset"
	"$godot" --headless --path "$here" --export-release "$preset"
}

case "$target" in
	web) export_one "Web" ;;
	windows) export_one "Windows Desktop" ;;
	linux) export_one "Linux" ;;
	all) export_one "Web"; export_one "Windows Desktop"; export_one "Linux" ;;
	serve)
		web_dir="$here/../builds/web"
		[ -f "$web_dir/index.html" ] || { echo "no web build yet: run tools/export_builds.sh web first" >&2; exit 1; }
		echo "serving $web_dir on http://0.0.0.0:8080 (Ctrl+C to stop)"
		exec python3 -m http.server 8080 --bind 0.0.0.0 --directory "$web_dir"
		;;
	*) echo "unknown target: $target (web | windows | linux | all | serve)" >&2; exit 2 ;;
esac
[ "$target" = serve ] || echo "done. Builds are in $(cd "$here/.." && pwd)/builds/"
