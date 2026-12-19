#!/bin/zsh
# Draws the flowcharts of docs/03-system/flowcharts from their specs (D-142).
#
#   src/build.sh                    draws every chart
#   src/build.sh sign-in home       draws the charts named
#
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
names=("$@")
(( $#names )) || names=($SRC/specs/*.spec.js(:t:r:r))
for name in $names; do
  "$CHROME" --headless=new --disable-gpu --user-data-dir="$TMP/profile" --allow-file-access-from-files \
    --virtual-time-budget=8000 --dump-dom "file://$SRC/page.html?spec=$name" > "$TMP/$name.dom" 2>/dev/null
  python3 -I "$SRC/embed.py" extract "$TMP/$name.dom" "$TMP/$name.drawio"
  "$DRAWIO" -x -f svg -e -u --optimize-svg --theme light -b 0 -o "$OUT/$name.drawio.svg" "$TMP/$name.drawio" >/dev/null 2>&1
  height=$(python3 -I "$SRC/embed.py" fonts "$OUT/$name.drawio.svg" "$SRC/fonts")
  "$CHROME" --headless=new --disable-gpu --user-data-dir="$TMP/profile" --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1641,$height --screenshot="$PREVIEW/$name.png" "file://$OUT/$name.drawio.svg" >/dev/null 2>&1
  print "$name.drawio.svg drawn, preview in $PREVIEW/$name.png"
done
