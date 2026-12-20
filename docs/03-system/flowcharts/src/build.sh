#!/bin/zsh
# Draws the flowcharts of docs/03-system/flowcharts from their specs (D-142).
#
#   src/build.sh                                   draws every chart
#   src/build.sh system 01-welcome-tour             draws the chart and the folder named
#   src/build.sh 01-welcome-tour/screen-flow        draws one chart of a folder
#
# A spec in src/specs draws the chart at the same place outside src: the spec
# src/specs/01-welcome-tour/flowchart.spec.js draws 01-welcome-tour/flowchart.drawio.svg.
# It lays each spec out in Chrome with the app's font Readex Pro (engine.js),
# exports it with the draw.io desktop app as an editable .drawio.svg, embeds
# the font, and saves a preview image in a temporary folder, or in PREVIEW.
# CHROME and DRAWIO may name other paths to the two apps.
set -e
SRC=${0:A:h}
OUT=${SRC:h}
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
DRAWIO=${DRAWIO:-/Applications/draw.io.app/Contents/MacOS/draw.io}
TMP=$(mktemp -d)
PREVIEW=${PREVIEW:-$TMP}
specs=()
for arg in "$@"; do
  if [[ -d $SRC/specs/$arg ]]; then specs+=($SRC/specs/$arg/*.spec.js); else specs+=($SRC/specs/$arg.spec.js); fi
done
(( $#specs )) || specs=($SRC/specs/**/*.spec.js)
for spec in $specs; do
  [[ -f $spec ]] || { print -u2 "No spec at $spec"; exit 1; }
  name=${${spec#$SRC/specs/}%.spec.js}
  flat=${name//\//-}
  mkdir -p "$OUT/${name:h}"
  "$CHROME" --headless=new --disable-gpu --user-data-dir="$TMP/profile" --allow-file-access-from-files \
    --virtual-time-budget=8000 --dump-dom "file://$SRC/page.html?spec=$name" > "$TMP/$flat.dom" 2>/dev/null
  python3 -I "$SRC/embed.py" extract "$TMP/$flat.dom" "$TMP/$flat.drawio"
  "$DRAWIO" -x -f svg -e -u --optimize-svg --theme light -b 0 -o "$OUT/$name.drawio.svg" "$TMP/$flat.drawio" >/dev/null 2>&1
  height=$(python3 -I "$SRC/embed.py" fonts "$OUT/$name.drawio.svg" "$SRC/fonts")
  "$CHROME" --headless=new --disable-gpu --user-data-dir="$TMP/profile" --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1641,$height --screenshot="$PREVIEW/$flat.png" "file://$OUT/$name.drawio.svg" >/dev/null 2>&1
  print "$name.drawio.svg drawn, preview in $PREVIEW/$flat.png"
done
