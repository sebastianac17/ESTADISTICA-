"""Usa una locución de ElevenLabs ya generada: public/voz_el.mp3 + public/el_words.json (palabras con start/end de ElevenLabs)
-> public/voz.wav y public/words.json, mapeando las palabras habladas (con pronunciación) a las del guion."""
import json, re, subprocess
S = json.load(open("public/spec.json")); P = S.get("pronunciacion", {}); LEAD = 0.25
EL = json.load(open("public/el_words.json"))
def say(w):
    core = re.sub(r"[¿¡.,:;?!…\"]", "", w); return w.replace(core, P[core]) if core in P else w
words, lines, j = [], [], 0
for i, L in enumerate(S["lineas"]):
    a0 = None
    for w in L["texto"].split():
        n = len(say(w).split()); seg = EL[j:j + n]; j += n
        a, b = seg[0][0] + LEAD, seg[-1][1] + LEAD; a0 = a if a0 is None else a0
        words.append({"t": w, "a": round(a, 3), "b": round(b, 3)})
    lines.append({"id": str(i), "a": round(a0, 3), "b": words[-1]["b"]})
assert j == len(EL), (j, len(EL))
dur = round(lines[-1]["b"] + S.get("cola", 1.6), 2)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "public/voz_el.mp3", "-af", f"adelay={int(LEAD*1000)}:all=1,apad", "-t", str(dur), "-ar", "24000", "-ac", "1", "public/voz.wav"], check=True)
json.dump({"dur": dur, "lines": lines, "words": words}, open("public/words.json", "w"), ensure_ascii=False, indent=0)
print(lines, "dur", dur)
