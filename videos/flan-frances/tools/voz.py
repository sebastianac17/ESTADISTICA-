"""Locución local con Kokoro (em_alex) + tiempos por palabra estimados -> public/voz.wav, public/words.json"""
import json, os, re, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
G = json.load(open("guion.json")); SR = 24000; LEAD = 0.25; GAP = 0.32
K = os.path.expanduser("~/.cache/kokoro"); k = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin")
P = G["pronunciacion"]; chunks = []; words = []; lines = []; t = LEAD
for L in G["lineas"]:
    toks = L["texto"].split()
    spoken = " ".join(P.get(w, w) for w in toks)
    a, sr = k.create(spoken, voice=G["voz"], speed=1.1, lang="es")
    idx = np.where(np.abs(a) > 0.012)[0]; a = a[max(0, idx[0] - 240): idx[-1] + 600]
    d = len(a) / SR
    # reparto por peso silábico aproximado (vocales) + pausas en puntuación
    sp = [P.get(w, w) for w in toks]
    wt = [max(1, len(re.findall(r"[aeiouáéíóúü]", s.lower()))) + (0.9 if re.search(r"[.,:?…]$", s) else 0) for s in sp]
    tot = sum(wt); c = t
    for w, x in zip(toks, wt):
        dd = d * x / tot; words.append({"t": w, "a": round(c, 3), "b": round(c + dd * 0.92, 3)}); c += dd
    lines.append({"id": L["id"], "a": round(t, 3), "b": round(t + d, 3)})
    chunks.append((t, a)); t += d + GAP
dur = t + 1.6
out = np.zeros(int(dur * SR), np.float32)
for t0, a in chunks: i = int(t0 * SR); out[i:i + len(a)] += a
out = out / (np.abs(out).max() + 1e-9) * 0.9
sf.write("public/voz.wav", out, SR)
json.dump({"dur": round(dur, 2), "lines": lines, "words": words}, open("public/words.json", "w"), ensure_ascii=False, indent=0)
for l in lines: print(l)
print("dur", round(dur, 2))
