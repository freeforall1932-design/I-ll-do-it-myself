#!/usr/bin/env bash
# Unpack a downloaded BlackKingSequel-web.zip and serve it for a browser or phone.
#   tools/serve_web_zip.sh path/to/BlackKingSequel-web.zip
set -euo pipefail
zip_path="${1:?usage: serve_web_zip.sh BlackKingSequel-web.zip}"
here="$(cd "$(dirname "$0")/.." && pwd)"
out="$here/../builds/web"
rm -rf "$out" && mkdir -p "$out"
python3 -c "import zipfile,sys;zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])" "$zip_path" "$out"
test -f "$out/index.html" || { echo "index.html not found in zip" >&2; exit 1; }
echo "unpacked to $out"
port="${PORT:-8080}"
echo "serving on port $port"
exec python3 -m http.server "$port" --bind 0.0.0.0 --directory "$out"
