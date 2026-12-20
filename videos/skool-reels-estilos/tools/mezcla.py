"""Mezcla por estilo: voz Kokoro procesada + música de marca (ducking) + efectos en los cortes -> public/mix_<estilo>.wav
Uso: python3 tools/mezcla.py <estilo>"""
import json, subprocess, sys
E = sys.argv[1]; W = json.load(open("public/words.json")); L = W["lines"]; DUR = W["dur"]
C1, C2, C3 = L[1]["a"] - 0.12, L[2]["a"] - 0.12, L[2]["b"] + 0.25
WD = W["words"]
BASE = "highpass=f=85,equalizer=f=250:t=q:w=1:g=-2.5,equalizer=f=3200:t=q:w=1.2:g=3,deesser=i=0.4,acompressor=threshold=-21dB:ratio=3:attack=5:release=90:makeup=3"
VOZ = {"neon": BASE + ",aecho=0.8:0.4:35:0.10,lowpass=f=13000",
       "estudio": BASE,
       "cristal": BASE + ",aecho=0.8:0.55:70|140:0.16|0.08",
       "diorama": BASE + ",equalizer=f=5500:t=q:w=1:g=2",
       "tipo": BASE + ",acompressor=threshold=-18dB:ratio=5:attack=3:release=60:makeup=2"}[E]
MUS = {"neon": -9, "estudio": -10, "cristal": -8, "diorama": -10, "tipo": -7}[E]
SFX = {"neon": [("s_whoosh", C1 - 0.25, -6), ("s_whoosh", C2 - 0.25, -6), ("s_riser", C3 - 1.45, -9), ("s_impacto", C3, -5)],
       "estudio": [("s_pop", C1, -8), ("s_pop", C2, -8), ("s_brillo", C3 + 0.1, -7)],
       "cristal": [("s_glitch", C1 - 0.05, -9), ("s_glitch", C2 - 0.05, -9), ("s_riser", C3 - 1.45, -8), ("s_impacto", C3, -5), ("s_brillo", C3 + 0.2, -10)],
       "diorama": [("s_pop", C1, -7), ("s_pop", C2, -7), ("s_whoosh", C3 - 0.2, -10)] + [("s_pop", C3 + 0.1 + i * 0.05, -14) for i in range(0, 11, 2)] + [("s_brillo", C3 + 0.7, -8)],
       "tipo": [("s_impacto", WD[7]["a"], -9), ("s_whoosh", C1 - 0.25, -5), ("s_whoosh", C2 - 0.25, -5), ("s_impacto", WD[23]["a"], -7), ("s_impacto", C3 + 0.1, -4)]}[E]
inp = ["-i", "public/voz_raw.wav", "-i", f"public/audio/m_{E}.mp3"]; f = []
f.append(f"[0:a]aresample=48000,{VOZ},apad,atrim=0:{DUR},asplit=2[v][sc]")
f.append(f"[1:a]aresample=48000,volume={MUS}dB,afade=t=in:d=0.4,afade=t=out:st={DUR - 0.8}:d=0.8,atrim=0:{DUR}[m0]")
f.append("[m0][sc]sidechaincompress=threshold=0.04:ratio=6:attack=15:release=350[m]")
mix = ["[v]", "[m]"]
for i, (n, t, g) in enumerate(SFX):
    inp += ["-i", f"public/audio/{n}.mp3"]; k = i + 2
    f.append(f"[{k}:a]aresample=48000,volume={g}dB,adelay={int(max(0, t) * 1000)}:all=1[s{i}]"); mix.append(f"[s{i}]")
f.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first,atrim=0:{DUR},alimiter=limit=0.89[o]")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inp, "-filter_complex", ";".join(f), "-map", "[o]", "-ar", "48000", "-ac", "2", f"public/mix_{E}.wav"], check=True)
print("mix", E, round(C1, 2), round(C2, 2), round(C3, 2))
