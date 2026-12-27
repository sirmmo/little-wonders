#!/bin/sh
# Assembles the site into a folder: the page, its code and pictures, the rooms, the children's
# works (data/works.json) and their packed images (data/packs/, made by tools/build.mjs). Every
# path in the game is relative, so the folder works under any base path (the site serves it at
# /wunderkammer-kids/).
#   sh tools/assemble.sh <folder>
set -e
cd "$(dirname "$0")/.."
out=${1:?usage: sh tools/assemble.sh <folder>}
[ -f data/packs/index.json ] || { echo "data/packs/ is missing: run node tools/build.mjs first" >&2; exit 1; }
mkdir -p "$out/data"
cp -r index.html kids.css js game icons LICENSE "$out/"
cp data/works.json "$out/data/"
cp -r data/packs "$out/data/"
touch "$out/.nojekyll"
echo "assembled $(find "$out" -type f | wc -l) files in $out"
