"""Diseño sonoro + música procedural genérica (pulso tech/lo-fi) sincronizada a public/words.json y public/spec.json.
-> public/fondo.wav y public/mix.wav (voz con ducking). La tonalidad cambia según el id del video."""
import json, numpy as np, soundfile as sf, subprocess, re
from scipy.signal import butter, sosfilt
SR = 48000; W = json.load(open("public/words.json")); SP = json.load(open("public/spec.json"))
DUR = W["dur"]; N = int(DUR * SR); seed = int(re.sub(r"\D", "", str(SP.get("id", "0"))) or 0); rng = np.random.default_rng(seed + 7)
LINES = W["lines"]; S = [0] + [l["a"] - 0.15 for l in LINES[1:]]; CTA = S[-1]
def T(s): return int(s * SR)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)
def env(n, a=0.005, r=0.3): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def add(buf, s, x, g=1.0):
    i = T(max(0, s)); j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[: j - i] * g
def ramp(pts): t = np.arange(N) / SR; return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
sfx = np.zeros(N); mus = np.zeros(N)
def boom(d=1.2, f=45, g=1.0):
    n = T(d); t = np.arange(n) / SR; s = np.sin(2 * np.pi * f * t * (1 + 1.5 * np.exp(-t / 0.04))) * env(n, 0.002, 0.35)
    return (s + lp(rng.standard_normal(n), 1500) * env(n, 0.001, 0.08) * 0.6) * g
def whoosh(d=0.6, g=0.7):
    n = T(d); x = rng.standard_normal(n); sh = np.sin(np.pi * np.linspace(0, 1, n)) ** 2; return (bp(x, 400, 5000) * sh + lp(x, 300) * sh * 0.4) * g
def ping(f=1320, g=0.3, r=0.5):
    n = T(1.4); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * k * t) * a for k, a in [(1, 1), (2, .3), (3, .1)]) * env(n, 0.002, r) * g
def click(f=1800, g=0.25): n = T(0.06); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.01) * g
def riser(d=1.2, g=0.4):
    n = T(d); t = np.arange(n) / SR; f = 200 + 1800 * (t / d) ** 2; ph = np.cumsum(2 * np.pi * f / SR)
    return (np.sin(ph) * 0.3 + bp(rng.standard_normal(n), 800, 6000) * 0.7) * (t / d) ** 2 * g
def sparkle(g=0.25):
    out = np.zeros(T(1.2))
    for k, f in enumerate([1568, 2093, 2637, 3136]): add(out, k * 0.06, ping(f, 0.25, 0.25))
    return out * g
# gancho
add(sfx, 0.0, whoosh(0.5, 0.5)); add(sfx, 0.45, boom(1.1, 55, 1.0)); add(sfx, 0.55, sparkle(0.5))
# cortes
for c in S[1:]: add(sfx, c - 0.32, whoosh(), 0.75); add(sfx, c, boom(0.6, 70, 0.28))
# eventos por tipo de escena
for i, L in enumerate(SP["lineas"]):
    e = (L.get("escena") or {}); tp = e.get("tipo", "icono"); s0 = S[i]
    if tp == "flujo":
        for k in range(len(e.get("nodos", [])) + 1): add(sfx, s0 + 0.5 + k * 0.28, click(1500 + k * 120, 0.22))
    elif tp == "barras":
        for k, _ in enumerate(e.get("barras", [])): add(sfx, s0 + 0.4 + k * 0.25, ping(880 * 2 ** (k / 6), 0.12, 0.2))
    elif tp == "capas":
        for k, _ in enumerate(e.get("capas", [])): add(sfx, s0 + 0.5 + k * 0.3, boom(0.35, 110, 0.2)); add(sfx, s0 + 0.5 + k * 0.3, click(1200, 0.2))
    elif tp == "audiencia": add(sfx, s0 + 0.4, sparkle(0.35))
    elif tp == "comparacion": add(sfx, s0 + 0.5, boom(0.5, 80, 0.35)); add(sfx, s0 + 0.9, boom(0.5, 80, 0.35)); add(sfx, s0 + 1.8, ping(1318, 0.22, 0.4))
    if L.get("chip"): add(sfx, s0 + 0.45, click(2400, 0.18)); add(sfx, s0 + 0.47, ping(1760, 0.1, 0.18))
# CTA
add(sfx, CTA - 1.2, riser(1.2, 0.45)); add(sfx, CTA + 0.2, boom(1.4, 45, 0.9)); add(sfx, CTA + 0.25, sparkle(0.6))
add(sfx, CTA + 0.6, ping(1318, 0.3, 0.7)); add(sfx, CTA + 0.72, ping(1760, 0.22, 0.7))
# música: pulso lo-fi/tech con progresión que rota según el video
KEYS = [0, 2, 3, 5, 7, 8, 10]; tr = 2 ** (KEYS[seed % len(KEYS)] / 12)
PROGS = [[[55, 220, 261.6, 329.6], [43.65, 174.6, 220, 261.6], [65.4, 196, 261.6, 329.6], [49, 196, 246.9, 293.7]],
         [[55, 220, 261.6, 329.6], [41.2, 207.6, 246.9, 329.6], [43.65, 174.6, 220, 261.6], [49, 196, 246.9, 293.7]]]
prog_ = [[f * tr for f in ch] for ch in PROGS[seed % 2]]
bpm = 96 + (seed % 4) * 4; beat = 60 / bpm; t = np.arange(N) / SR
def pluck(f, d=0.5, g=0.2):
    n = T(d); tt = np.arange(n) / SR; return (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt)) * env(n, 0.003, d * 0.35) * g
def kick(): n = T(0.35); tt = np.arange(n) / SR; return np.sin(2 * np.pi * 50 * tt * (1 + 2 * np.exp(-tt / 0.03))) * env(n, 0.001, 0.12)
def hat(): n = T(0.05); return hp(rng.standard_normal(n), 7000) * env(n, 0.001, 0.012)
for k in range(int(DUR / beat)):
    s = k * beat; ch = prog_[(k // 8) % 4]; pos = k % 4
    if s < 0.45: continue
    if pos in (0, 2): add(mus, s, kick(), 0.45)
    add(mus, s + beat / 2, hat(), 0.12)
    if pos == 0: add(mus, s, pluck(ch[0], 1.2, 0.35))
    arp = ch[1:] + [ch[2] * 2]; add(mus, s, pluck(arp[k % 4] * 2, 0.4, 0.07)); add(mus, s + beat / 2, pluck(arp[(k + 2) % 4] * 2, 0.3, 0.045))
pad = np.zeros(N)
for i, s in enumerate(np.arange(0, DUR, beat * 8)):
    ch = prog_[i % 4]; m = (t >= s) & (t < s + beat * 8 + 0.3)
    for f in ch[1:]: pad += np.where(m, np.sin(2 * np.pi * f * t) * 0.022 * (1 + 0.3 * np.sin(2 * np.pi * 4 * t)), 0)
mus += lp(pad, 1400)
mus *= ramp([(0, 0.0), (0.45, 0.8), (S[1] if len(S) > 1 else 2, 1.0), (CTA - 0.1, 1.0), (CTA + 0.3, 1.3), (DUR - 0.9, 1.2), (DUR, 0)])
bed = sfx * 0.9 + mus * 0.75
def norm(x, peak=0.9): return x / (np.abs(x).max() + 1e-9) * peak
fondo = norm(np.tanh(bed * 0.9)); sf.write("public/fondo.wav", np.stack([fondo, fondo], 1).astype(np.float32), SR)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "public/voz.wav", "-ar", str(SR), "-ac", "1", "out/voz48.wav"], check=True)
v, _ = sf.read("out/voz48.wav"); voz = np.zeros(N); voz[: min(N, len(v))] = v[:N]
e = lp(np.abs(voz), 6, 1); duck = 1 - 0.6 * np.clip(e / (e.max() + 1e-9) * 5, 0, 1)
voz = hp(voz, 90); mix = norm(np.tanh(norm(voz, 0.85) + bed / (np.abs(bed).max() + 1e-9) * 0.5 * duck), 0.92)
sf.write("public/mix.wav", np.stack([mix, mix], 1).astype(np.float32), SR); print("ok", DUR)
