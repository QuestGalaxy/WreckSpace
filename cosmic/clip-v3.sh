#!/bin/sh
set -eu
tool="$(.tools/bin/python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
"$tool" -v error -y -i artifacts/v3/raw/steer.webm -i artifacts/v3/raw/tour.webm -filter_complex "
[0:v]trim=start=0.2:end=5.35,setpts=PTS-STARTPTS[a];
[1:v]split=5[g][h][p][s][r];
[g]trim=start=17.9:end=21.35,setpts=PTS-STARTPTS[b];
[h]trim=start=51.1:end=56.2,setpts=PTS-STARTPTS[c];
[p]trim=start=117:end=121.5,setpts=PTS-STARTPTS[d];
[s]trim=start=179.9:end=184.7,setpts=PTS-STARTPTS[e];
[r]trim=start=192.4:end=195.16,setpts=PTS-STARTPTS[f];
[a][b][c][d][e][f]concat=n=6:v=1:a=0[out]" -map '[out]' -c:v libx264 -crf 16 -preset fast -pix_fmt yuv420p -movflags +faststart artifacts/v3/gameplay.mp4
"$tool" -v error -i artifacts/v3/gameplay.mp4 -f null -
"$tool" -v error -y -i artifacts/v3/gameplay.mp4 -vf 'fps=0.5,scale=360:-2,tile=3x4' -frames:v 1 artifacts/v3/gameplay-sheet.png
