#!/bin/bash
# Serie Skool v2 (formato becario-reels: escenas tipo app, tipografía cinética, voz latina).
# Uso: bash tools/producir.sh preparar | revisar | video      (lee src/datos/plan.json; ID = estado actual)
set -e; cd "$(dirname "$0")/.."
ID=$(python3 -c "import json;print(f\"{json.load(open('estado.json'))['siguiente']:04d}\")")
case "${1:-}" in
preparar)
  [ -d node_modules ] || npm ci --no-audit --no-fund
  NAV=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)
  [ -f entorno.json ] || printf '{"navegador":"%s","modo":"headless-shell","ffmpeg":"%s"}\n' "$NAV" "$(command -v ffmpeg)" > entorno.json
  python3 -c "import kokoro_onnx,soundfile,scipy" 2>/dev/null || pip install -q --break-system-packages kokoro-onnx soundfile scipy
  K=~/.cache/kokoro; mkdir -p $K; B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
  [ -f $K/kokoro-v1.0.onnx ] || curl -sSL -o $K/kokoro-v1.0.onnx $B/kokoro-v1.0.onnx
  [ -f $K/voices-v1.0.bin ] || curl -sSL -o $K/voices-v1.0.bin $B/voices-v1.0.bin
  python3 tools/voz.py && python3 tools/alinear.py salida/voz_kokoro.wav --proyecto . --motor silabas
  node render.mjs resumen ;;
revisar) node render.mjs resumen && node render.mjs fotos ;;
video)
  for i in 1 2 3 4 5; do node render.mjs video 2>&1 | tail -3 | tee salida/v.log; grep -q PARCIAL salida/v.log || break; done
  python3 tools/ritmo.py salida/reel.mp4 --tiempos src/datos/tiempos.json || true
  node render.mjs portada
  ffmpeg -y -loglevel error -i salida/reel.mp4 -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -color_range tv -movflags +faststart -c:a copy salida/reel_$ID.mp4; cp salida/portada.png salida/portada_$ID.png; cp src/datos/plan.json planes/$ID.json
  ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt -show_entries format=duration -of compact salida/reel_$ID.mp4
  echo "LISTO salida/reel_$ID.mp4" ;;
*) echo "uso: preparar | revisar | video"; exit 1 ;;
esac
