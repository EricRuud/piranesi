#!/bin/bash
set -eu
D="${1:?working directory required}"
python3 tools/light/weather.py "$D"
${CXX:-c++} -O3 -ffast-math -std=c++17 tools/light/scatter.cpp -o "$D/scatter"
"$D/scatter" "$D/cloud.f32" "$D/scatter.f32" "${2:-768}"
python3 tools/light/cloud.py "$D" "$D/cloud.gz"
