#!/bin/zsh
# Builds the playable simulator into a folder of its own, ready to open on a phone:
#
#   zsh build.sh <folder>
#   python3 -I -m http.server 8099 --bind 0.0.0.0 --directory <folder>
#
# Then open http://<the computer's address>:8099 on a phone on the same network.
# three and meshoptimizer come from npm into <folder>/vendor, the first time only.
# The models are made from kit/ the first time, and again when a file in kit/ is newer.
# MODELS=again makes them all again.
set -e
here=${0:A:h}
root=${here:h:h:h:h:h}
[[ -n $1 ]] || { echo "Name a folder for the result: zsh build.sh <folder>"; exit 1; }
mkdir -p "$1"
export OUT=${1:A}
mkdir -p "$OUT"/{vendor,models,signs,fonts,page,cards}

# fetch <package> <version>: unpacks it in a folder of its own under vendor/.
fetch() {
  local into="$OUT/vendor/$1-$2"
  if [[ ! -d $into ]]; then
    (cd "$OUT/vendor" && npm pack --silent "$1@$2" > /dev/null)
    mkdir "$into"
    tar -xzf "$into.tgz" -C "$into"
  fi
  print -r -- "$into/package"
}
three=$(fetch three 0.188.0)
cp "$three"/build/three.module.js "$three"/build/three.core.js "$OUT/vendor/"
cp "$three/LICENSE" "$OUT/vendor/LICENSE-three"
simplifier=$(fetch meshoptimizer 1.3.0)
cp "$simplifier/meshopt_simplifier.js" "$OUT/vendor/"
cp "$simplifier/LICENSE.md" "$OUT/vendor/LICENSE-meshoptimizer"

cp "$here/index.html" "$OUT/"
cp "$here"/page/*.{js,css} "$OUT/page/"
cp "$here"/cards/*.{webp,svg} "$OUT/cards/"
node "$here/tools/provisions.mjs" "$OUT/provisions.json"
cp "$root"/docs/03-system/flowcharts/src/fonts/ReadexPro-{400Regular,600SemiBold}.woff "$OUT/fonts/"
for sign in a15-1 b1-1 b2-1 b3-1 b4-1 c31-3 d3-1 e22-1 x1; do
  cp "$root/content/se-b/media/sign-$sign.svg" "$OUT/signs/"
done

# make <script> <model it writes> [its arguments]: two at a time, so that the computer keeps up.
make() {
  local script="$here/kit/build-$1.mjs" model="$OUT/models/$2.bin"
  shift 2
  if [[ $MODELS == again || ! -f $model || -n $(find "$here/kit" -newer "$model" -name '*.mjs') ]]; then
    node "$script" "$@" > "$model.log" || { cat "$model.log"; exit 1; }
    touch "$model"
  fi
}
{ make car car & make people bike & wait }
{ make heavy bus bus & make heavy truck truck & wait }
{ make cockpit cockpit & make driver driver & make far car-far & wait }
echo "Ready in $OUT"
