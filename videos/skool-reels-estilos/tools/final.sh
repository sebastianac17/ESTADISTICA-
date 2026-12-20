#!/bin/bash
# placa interpolada + capa de diseño + audio -> out/muestra_<estilo>.mp4   Uso: bash tools/final.sh <estilo>
set -e; cd "$(dirname "$0")/.."; E=$1
BR=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | head -1)
ffmpeg -y -loglevel error -framerate 15 -pattern_type glob -i "out/$E/*.jpg" \
  -vf "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1:scd=fdiff:scd_threshold=8,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5" \
  -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p public/plate_$E.mp4
npx remotion render src/index.ts Muestra out/raw_$E.mp4 --props="{\"estilo\":\"$E\"}" --concurrency=3 --browser-executable=$BR --log=error 2>&1 | grep -v -E 'deserial|PackFile' | tail -3
ffmpeg -y -loglevel error -i out/raw_$E.mp4 -map 0:v -map 0:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 out/muestra_$E.mp4
echo "LISTO out/muestra_$E.mp4"
