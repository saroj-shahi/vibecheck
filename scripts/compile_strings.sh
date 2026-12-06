#!/bin/bash
# Compiles Sources/VibeCheck/Resources/Localizable.xcstrings into <language>.lproj/Localizable.strings inside a
# SwiftPM resource bundle. Usage: scripts/compile_strings.sh <path to VibeCheck_VibeCheck.bundle>
# `swift build` (the native build system) only copies .xcstrings into the bundle; Foundation can't read that, so
# Bundle.module and the app would fall back to the raw keys. Xcode's build system compiles it, so a bundle that
# already has .lproj folders is left alone.
set -euo pipefail
cd "$(dirname "$0")/.."

BUNDLE="${1:?usage: $0 <resource bundle>}"
CATALOG=Sources/VibeCheck/Resources/Localizable.xcstrings
[ -d "$BUNDLE" ] || { echo "error: $BUNDLE not found; build first" >&2; exit 1; }

for dir in "$BUNDLE"/*.lproj "$BUNDLE"/Contents/Resources/*.lproj; do
  [ -d "$dir" ] && exit 0
done

# Bundles built for macOS by SwiftPM are flat; follow Contents/Resources if this one has it.
OUT="$BUNDLE"
[ -d "$BUNDLE/Contents/Resources" ] && OUT="$BUNDLE/Contents/Resources"
if xcrun --find xcstringstool >/dev/null 2>&1; then
  xcrun xcstringstool compile "$CATALOG" --output-directory "$OUT"
else
  python3 - "$CATALOG" "$OUT" "Localizable" <<'PY'
import json, os, sys
catalog, out_dir, table = sys.argv[1], sys.argv[2], sys.argv[3]
data = json.load(open(catalog, encoding="utf-8"))
src_lang = data.get("sourceLanguage", "en")
by_lang = {src_lang: {}}
for key, entry in data.get("strings", {}).items():
    locs = entry.get("localizations") or {}
    if not locs:
        by_lang[src_lang][key] = key
    for lang, loc in locs.items():
        unit = loc.get("stringUnit")
        if unit and "value" in unit:
            by_lang.setdefault(lang, {})[key] = unit["value"]
    by_lang[src_lang].setdefault(key, key)
def esc(s):
    return s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n").replace("\r", "\\r").replace("\t", "\\t")
for lang, pairs in by_lang.items():
    d = os.path.join(out_dir, f"{lang}.lproj")
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, f"{table}.strings"), "w", encoding="utf-8") as f:
        for k in sorted(pairs):
            f.write(f'"{esc(k)}" = "{esc(pairs[k])}";\n')
PY
fi
ls "$OUT"/*.lproj/Localizable.strings >/dev/null 2>&1 || {
  echo "error: xcstringstool wrote no <language>.lproj/Localizable.strings into $OUT" >&2
  exit 1
}
