"""Locución Kokoro desde public/spec.json -> public/voz.wav + public/words.json (palabras y líneas con tiempos)."""
import json, os, re, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
S = json.load(open("public/spec.json")); SR = 24000; LEAD = 0.25; GAP = 0.3
K = os.path.expanduser("~/.cache/kokoro"); k = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin")
P = S.get("pronunciacion", {}); VOZ = S.get("voz", "ef_dora"); chunks = []; words = []; lines = []; t = LEAD
def say(w):
    core = re.sub(r"[¿¡.,:;?!…\"]", "", w)
    return w.replace(core, P[core]) if core in P else w
for i, L in enumerate(S["lineas"]):
    toks = L["texto"].split(); sp = [say(w) for w in toks]
    a, _ = k.create(" ".join(sp), voice=VOZ, speed=S.get("velocidad", 1.05), lang="es-419")
    idx = np.where(np.abs(a) > 0.012)[0]; a = a[max(0, idx[0] - 240): idx[-1] + 600]; d = len(a) / SR
    wt = [max(1, len(re.findall(r"[aeiouáéíóúü]", s.lower()))) + (0.9 if re.search(r"[.,:?!…]$", s) else 0) for s in sp]
    tot = sum(wt); c = t
    for w, x in zip(toks, wt):
        dd = d * x / tot; words.append({"t": w, "a": round(c, 3), "b": round(c + dd * 0.92, 3)}); c += dd
    lines.append({"id": str(i), "a": round(t, 3), "b": round(t + d, 3)}); chunks.append((t, a)); t += d + GAP
dur = t + S.get("cola", 2.2)
out = np.zeros(int(dur * SR), np.float32)
for t0, a in chunks: j = int(t0 * SR); out[j:j + len(a)] += a
out = out / (np.abs(out).max() + 1e-9) * 0.9
sf.write("public/voz.wav", out, SR)
json.dump({"dur": round(dur, 2), "lines": lines, "words": words}, open("public/words.json", "w"), ensure_ascii=False, indent=0)
for l in lines: print(l)
print("dur", round(dur, 2))
