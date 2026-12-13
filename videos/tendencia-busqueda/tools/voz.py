"""Locución con Kokoro + public/timeline.json (tiempos de escenas y subtítulos)."""
import json, os, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

g = json.load(open(sys.argv[1])); out = sys.argv[2]; fps = g["fps"]
K = os.path.expanduser("~/.cache/kokoro")
k = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin")
SR = 24000
t = 0; escenas = []; pista = []
for e in g["escenas"]:
    lead = 8 if e is g["escenas"][0] else 6          # respiración antes de la voz
    cur = t + lead; lineas = []
    for i, txt in enumerate(e["voz"]):
        a, sr = k.create(txt, voice=g["voz_kokoro"], speed=1.08, lang="es")
        assert sr == SR
        # recorta silencios extremos
        idx = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, idx[0]-600): idx[-1]+1200]
        n = int(round(len(a) / SR * fps))
        lineas.append({"texto": txt, "inicio": cur, "frames": n})
        pista.append((cur, a)); cur += n + 9
    dur = max(e["min"], cur - t + e["pad"])
    # subtítulos: reparte cada línea en bloques proporcionales a sus caracteres
    subs = e["sub"]; L = sum(len(s) for s in subs); tot = sum(l["frames"] for l in lineas)
    # asigna bloques a líneas en orden según longitud acumulada
    bloques = []; acc = 0
    voz_spans = [(l["inicio"], l["frames"]) for l in lineas]
    # mapa lineal sobre "tiempo hablado" concatenado
    def a_frame(x):
        for s, n in voz_spans:
            if x <= n: return s + x
            x -= n
        return voz_spans[-1][0] + voz_spans[-1][1]
    for s in subs:
        ini = a_frame(acc / L * tot); acc += len(s); fin = a_frame(acc / L * tot)
        bloques.append({"texto": s, "inicio": int(ini), "fin": int(fin)})
    escenas.append({"id": e["id"], "inicio": t, "duracion": dur, "voz": lineas, "subs": bloques})
    t += dur
total = t
mix = np.zeros(int(total / fps * SR) + SR, dtype=np.float32)
for f0, a in pista:
    s = int(f0 / fps * SR); mix[s:s+len(a)] += a
mix = mix / (np.abs(mix).max() + 1e-6) * 0.89
sf.write(f"{out}/voz.wav", mix, SR)
json.dump({"fps": fps, "total": total, "escenas": escenas}, open(f"{out}/timeline.json", "w"), ensure_ascii=False, indent=1)
print("total frames", total, "=", round(total/fps, 2), "s")
for e in escenas: print(e["id"], e["inicio"], e["duracion"])
