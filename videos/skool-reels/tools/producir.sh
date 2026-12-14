#!/bin/bash
# Pipeline completo a partir de public/spec.json:  bash tools/producir.sh [preparar|stills|render|todo]
set -e; cd "$(dirname "$0")/.."
BR=${BR:-$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)}
ID=$(python3 -c "import json;print(json.load(open('public/spec.json'))['id'])"); mkdir -p out
paso=${1:-todo}
if [ "$paso" = preparar ] || [ "$paso" = todo ]; then
  [ -d node_modules ] || npm ci --no-audit --no-fund
  python3 -c "import kokoro_onnx,soundfile,scipy" 2>/dev/null || pip install -q --break-system-packages kokoro-onnx soundfile scipy
  K=~/.cache/kokoro; mkdir -p $K; B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
  [ -f $K/kokoro-v1.0.onnx ] || curl -sSL -o $K/kokoro-v1.0.onnx $B/kokoro-v1.0.onnx
  [ -f $K/voices-v1.0.bin ] || curl -sSL -o $K/voices-v1.0.bin $B/voices-v1.0.bin
  python3 tools/voz.py && python3 tools/sonido.py
fi
if [ "$paso" = stills ]; then
  # un fotograma por escena (a mitad) + el CTA
  F=$(python3 -c "import json;W=json.load(open('public/words.json'));L=W['lines'];s=[0]+[l['a']-0.15 for l in L[1:]]+[W['dur']];print(' '.join(str(int((s[i]+min(s[i+1],s[i]+3.2))/2*30)) for i in range(len(L))))")
  bash tools/stills.sh $F
fi
if [ "$paso" = render ] || [ "$paso" = todo ]; then
  npx remotion render src/index.ts SkoolReel out/raw.mp4 --gl=swangle --concurrency=3 --timeout=300000 --browser-executable=$BR --log=error 2>&1 | grep -v -E 'deserial|PackFile' | tail -5
  ffmpeg -y -loglevel error -i out/raw.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -color_range tv -movflags +faststart \
    -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -shortest out/reel_$ID.mp4
  ffmpeg -y -loglevel error -ss 1.2 -i out/reel_$ID.mp4 -frames:v 1 -q:v 3 out/portada_$ID.jpg
  ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate -show_entries format=duration -of compact out/reel_$ID.mp4
  echo "LISTO out/reel_$ID.mp4"
fi
