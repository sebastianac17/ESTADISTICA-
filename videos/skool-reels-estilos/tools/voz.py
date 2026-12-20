"""Voz gratis (Kokoro, local) -> public/voz.wav + public/words.json. Tiempos por palabra proporcionales a las letras."""
import json, os, re, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K = os.path.expanduser("~/.cache/kokoro"); k = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin")
S = json.load(open("public/guion.json")); VOZ = S.get("voz", "ef_dora"); SR = 24000; P = S.get("pronunciacion", {})
def say(t):
    for a, b in P.items(): t = re.sub(rf"\b{a}\b", b, t)
    return t
out = [np.zeros(int(SR * S.get("inicio", 0.3)))]; t = len(out[0]) / SR; words, lines = [], []
for i, L in enumerate(S["lineas"]):
    a, _ = k.create(say(L), voice=VOZ, speed=S.get("velocidad", 1.08), lang="es")
    e = np.abs(a) > 0.01; i0 = np.argmax(e); i1 = len(a) - np.argmax(e[::-1]); a = a[max(0, i0 - 240):i1 + 480]
    d = len(a) / SR; ws = L.split(); w8 = [len(re.sub(r"\W", "", w)) + 1.5 for w in ws]; tot = sum(w8); c = t + 0.03
    for w, q in zip(ws, w8):
        dd = (d - 0.08) * q / tot; words.append({"t": w, "a": round(c, 3), "b": round(c + dd, 3)}); c += dd
    lines.append({"id": str(i), "a": round(t, 3), "b": round(t + d, 3)})
    out += [a, np.zeros(int(SR * S.get("pausa", 0.22)))]; t += d + S.get("pausa", 0.22)
v = np.concatenate(out); dur = round(max(t, S.get("dur", 0)) , 2)
v = np.pad(v, (0, max(0, int(dur * SR) - len(v))))
sf.write("public/voz_raw.wav", v, SR)
json.dump({"dur": dur, "lines": lines, "words": words}, open("public/words.json", "w"), ensure_ascii=False)
print(lines, dur)
