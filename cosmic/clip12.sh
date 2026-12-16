#!/bin/sh
set -eu
ffmpeg=$(.tools/bin/python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')
cd artifacts/v12
"$ffmpeg" -v error -y -i inner/play.webm -i final/play.webm -filter_complex '
[0:v]trim=0:4.6,setpts=PTS-STARTPTS[a];
[0:v]trim=17.35:22.2,setpts=PTS-STARTPTS[b];
[1:v]trim=7.75:17.8,setpts=PTS-STARTPTS[c];
[1:v]trim=18.7:23.6,setpts=PTS-STARTPTS[d];
[1:v]trim=25.1:26.4,setpts=PTS-STARTPTS[e];
[0:v]trim=28:33.4,setpts=PTS-STARTPTS[f];
[a][b][c][d][e][f]concat=n=6:v=1:a=0,format=yuv420p[out]' -map '[out]' -c:v libx264 -crf 16 -preset fast -movflags +faststart V12.mp4
"$ffmpeg" -v error -i V12.mp4 -f null -
"$ffmpeg" -v error -y -i V12.mp4 -vf 'fps=1/2,scale=280:-1,tile=4x4' -frames:v 1 reel.png
