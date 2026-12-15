"""Voz latina con Kokoro (gratis, local): lee src/datos/plan.json y escribe salida/voz_kokoro.wav.
Voz por defecto: ef_dora (mujer, cálida) con acento latinoamericano (lang es-419, seseo).
Uso: python3 tools/voz.py [--voz ef_dora] [--velocidad 1.05]"""
import argparse, json, os, re, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ap = argparse.ArgumentParser(); ap.add_argument("--voz", default="ef_dora"); ap.add_argument("--velocidad", type=float, default=1.05); a = ap.parse_args()
K = os.path.expanduser("~/.cache/kokoro"); k = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin")
P = json.load(open("src/datos/plan.json")); out = []; sr = 24000
for f in P["frases"]:
    t = re.sub(r"\*", "", f.get("voz", f["texto"]))
    w, sr = k.create(t, voice=a.voz, speed=a.velocidad, lang="es-419"); out += [w, np.zeros(int(sr * 0.18), np.float32)]
os.makedirs("salida", exist_ok=True); w = np.concatenate(out); sf.write("salida/voz_kokoro.wav", w, sr); print("voz", round(len(w) / sr, 2), "s")
