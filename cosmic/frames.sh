#!/bin/sh
set -e
tool="$(.tools/bin/python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
raw="artifacts/raw/tour.webm"
[ -f "$raw" ] || raw="$(ls artifacts/raw/page*webm | head -1)"
"$tool" -v error -y -ss "$1" -i "$raw" -vf "crop=844:390:0:0,fps=$2,scale=420:-2,tile=3x4" -frames:v 1 artifacts/"$3".png
