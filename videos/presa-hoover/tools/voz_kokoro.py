"""Voz de respaldo (Kokoro, local) alineada frase por frase a los tiempos de la toma de ElevenLabs."""
import json, os, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
W = json.load(open("public/words.json")); words = W["words"]; SR = 24000
K = os.path.expanduser("~/.cache/kokoro"); k = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin")
# frases: cortar en . ? : ...
phr, cur = [], []
for w in words:
    cur.append(w)
    if w["t"].endswith((".", "?", ":", "...")): phr.append(cur); cur = []
if cur: phr.append(cur)
spoken = {"1932,": "mil novecientos treinta y dos,", "221": "doscientos veintiún"}
out = np.zeros(int(W["dur"] * SR) + SR, np.float32)
for p in phr:
    txt = " ".join(spoken.get(w["t"], w["t"]) for w in p); a0, b0 = p[0]["a"], p[-1]["b"]
    a, sr = k.create(txt, voice="em_alex", speed=1.0, lang="es")
    idx = np.where(np.abs(a) > 0.01)[0]; a = a[idx[0]: idx[-1] + 1]
    target = (b0 - a0); ratio = (len(a) / SR) / target
    sf.write("/tmp/k_in.wav", a, SR)
    filt = []; r = ratio
    while r > 2.0: filt.append("atempo=2.0"); r /= 2.0
    while r < 0.5: filt.append("atempo=0.5"); r /= 0.5
    filt.append(f"atempo={r:.4f}")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/k_in.wav", "-af", ",".join(filt), "/tmp/k_out.wav"], check=True)
    b, _ = sf.read("/tmp/k_out.wav"); i = int(a0 * SR); out[i:i + len(b)] += b[: len(out) - i]
    print(f"{a0:6.2f}-{b0:6.2f} x{ratio:.2f} {txt[:50]}")
out = out / (np.abs(out).max() + 1e-9) * 0.9
sf.write("public/voz_kokoro.wav", out, SR)
