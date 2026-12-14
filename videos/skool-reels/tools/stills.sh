#!/bin/bash
# uso: bash tools/stills.sh 30 138 222 ...  -> out/s_<frame>.jpg (3 en paralelo) + tira out/tira.jpg
BR=${BR:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
printf "%s\n" "$@" | xargs -P 3 -I{} sh -c "timeout 600 npx remotion still src/index.ts SkoolReel out/s_{}.jpg --frame={} --gl=swangle --timeout=300000 --browser-executable=$BR --log=error 2>&1 | grep -v -E 'deserial|PackFile' | tail -3"
ins=""; n=0; for f in "$@"; do [ -f out/s_$f.jpg ] && { ins="$ins -i out/s_$f.jpg"; n=$((n+1)); }; done
ffmpeg -y -loglevel error $ins -filter_complex "$(for i in $(seq 0 $((n-1))); do printf "[$i]scale=270:-1[v$i];"; done)$(for i in $(seq 0 $((n-1))); do printf "[v$i]"; done)hstack=inputs=$n" out/tira.jpg
