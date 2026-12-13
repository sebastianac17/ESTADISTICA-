#!/usr/bin/env bash
# QA: metadatos + tira de contacto de 8 fotogramas
set -e; V="$1"; O="${2:-out/qa_tira.jpg}"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,channels,sample_rate -show_entries format=duration -of compact "$V"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
ARGS=(); F=""
for i in 0 1 2 3 4 5 6 7; do T=$(python3 -c "print(round($D*($i+0.5)/8,2))"); ARGS+=(-ss "$T" -i "$V"); done
ffmpeg -y -loglevel error "${ARGS[@]}" -filter_complex "[0:v]trim=end_frame=1[a0];[1:v]trim=end_frame=1[a1];[2:v]trim=end_frame=1[a2];[3:v]trim=end_frame=1[a3];[4:v]trim=end_frame=1[a4];[5:v]trim=end_frame=1[a5];[6:v]trim=end_frame=1[a6];[7:v]trim=end_frame=1[a7];[a0][a1][a2][a3]hstack=4[t];[a4][a5][a6][a7]hstack=4[b];[t][b]vstack,scale=1440:-1" -frames:v 1 "$O"
echo "tira -> $O"
