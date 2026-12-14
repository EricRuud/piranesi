#!/bin/bash
# Encode a complete set of 24 fps JPEG frames from walk.mjs.
# bash tools/survey/film.sh /path/to/frames /path/to/walk.wav /path/to/film.mp4
set -eu
frames=${1:?missing rendered frames}
audio=${2:?missing stereo WAV}
film=${3:?missing MP4 destination}
if [ -e "$film" ]; then
  echo "Choose a new output path for the film" >&2
  exit 1
fi
python3 tools/survey/continuity.py "$frames" --final
ffmpeg -hide_banner -loglevel error -n \
  -framerate 24 -i "$frames/%05d.jpg" -i "$audio" \
  -frames:v 1920 -c:v libx264 -pix_fmt yuv420p -preset medium -threads 4 -crf 17 \
  -vf 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,fade=in:st=0:d=1.2,fade=out:st=78.3:d=1.66' \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 192k -movflags +faststart -shortest "$film"
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames,sample_rate,channels -of compact "$film"
ffmpeg -hide_banner -v error -xerror -i "$film" -f null -
