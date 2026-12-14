#!/bin/bash
# Run from the project root. Light fields are baked once, never on page load.
set -eu
D="${1:?working directory required}"
mkdir -p "$D"
node tools/light/export.mjs "$D"
${CXX:-c++} -std=c++17 -O3 -ffast-math tools/light/bounce.cpp -o "$D/bounce"
for kind in tides hall vestibule ruin lake moon rotunda bridges vault aisles spring loggia; do
  samples=${2:-4096}
  case $kind in
     ruin|lake|moon|rotunda|bridges|vault|aisles|spring|loggia) samples=$((samples/2));;
  esac
  date -u
  "$D/bounce" "$D/$kind.mesh" "$D/$kind.tmp" 64 "$samples"
  mv "$D/$kind.tmp" "$D/$kind.bin"
done
date -u
