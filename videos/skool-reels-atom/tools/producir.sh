#!/bin/bash
# Formato realista "Atom": Blender EEVEE (placa 3D) + Remotion (subtítulos, marcadores, CTA).
#   bash tools/producir.sh blender   -> out/frames (15 fps, 720x1280, 10 muestras)
#   bash tools/producir.sh placa     -> public/plate.mp4 (interpolada a 30 fps, 1080x1920)
#   bash tools/producir.sh render    -> out/reel_<id>.mp4 + portada
set -e; cd "$(dirname "$0")/.."
BR=${BR:-$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)}
ID=$(python3 -c "import json;print(json.load(open('public/spec.json'))['id'])"); paso=${1:-todo}
if [ "$paso" = blender ] || [ "$paso" = todo ]; then
  python3 blender/texturas.py
  blender -b -P blender/escena.py -- marcadores 2>&1 | grep "marcadores ok"
  rm -rf out/frames; MUESTRAS=${MUESTRAS:-10} PASO=2 blender -b -P blender/escena.py -- render 1 99999 67 > out/blender.log 2>&1
fi
if [ "$paso" = placa ] || [ "$paso" = todo ]; then
  ffmpeg -y -loglevel error -framerate 15 -pattern_type glob -i 'out/frames/*.jpg' \
    -vf "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5" \
    -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p public/plate.mp4
fi
if [ "$paso" = render ] || [ "$paso" = todo ]; then
  npx remotion render src/index.ts AtomReel out/raw.mp4 --concurrency=3 --timeout=300000 --browser-executable=$BR --log=error 2>&1 | grep -v -E 'deserial|PackFile' | tail -5
  ffmpeg -y -loglevel error -i out/raw.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -color_range tv -movflags +faststart \
    -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -shortest out/reel_$ID.mp4
  ffmpeg -y -loglevel error -ss 2.6 -i out/reel_$ID.mp4 -frames:v 1 -q:v 3 out/portada_$ID.jpg
  ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate -show_entries format=duration -of compact out/reel_$ID.mp4
  echo "LISTO out/reel_$ID.mp4"
fi
