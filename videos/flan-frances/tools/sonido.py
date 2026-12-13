"""Diseño sonoro + música procedural (estilo café parisino) sincronizados a la voz.
Lee public/words.json (tiempos) y public/voz.wav -> public/fondo.wav y public/mix.wav (con ducking)."""
import os, json, numpy as np, soundfile as sf, subprocess
from scipy.signal import butter, sosfilt
SR = 48000; W = json.load(open("public/words.json")); DUR = W["dur"]; N = int(DUR * SR); rng = np.random.default_rng(7)
words = W["words"]
def at(p, frm=0): return next(w["a"] for w in words if w["a"] >= frm and w["t"].lower().lstrip("¿¡").startswith(p))
S = [0, 5.2, 10.35, 15.05, 21.45, 26.95, 33.3, 37.9]
def T(s): return int(s * SR)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)
def env(n, a=0.005, r=0.3): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def add(buf, s, x, g=1.0):
    i = T(max(0, s)); j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[: j - i] * g
def ramp(pts): t = np.arange(N) / SR; return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
sfx = np.zeros(N); amb = np.zeros(N); mus = np.zeros(N); noise = rng.standard_normal(N)
def boom(d=1.2, f=45, g=1.0):
    n = T(d); t = np.arange(n) / SR; s = np.sin(2 * np.pi * f * t * (1 + 1.5 * np.exp(-t / 0.04))) * env(n, 0.002, 0.35)
    return (s + lp(rng.standard_normal(n), 1500) * env(n, 0.001, 0.08) * 0.6) * g
def whoosh(d=0.6, g=0.7):
    n = T(d); x = rng.standard_normal(n); sh = np.sin(np.pi * np.linspace(0, 1, n)) ** 2; return (bp(x, 400, 5000) * sh + lp(x, 300) * sh * 0.4) * g
def ping(f=1320, g=0.3, r=0.5):
    n = T(1.4); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * k * t) * a for k, a in [(1, 1), (2, .3), (3, .1)]) * env(n, 0.002, r) * g
def click(f=1800, g=0.25): n = T(0.06); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.01) * g
def jelly(d=1.0, g=0.5):  # "boing" del flan al temblar
    n = T(d); t = np.arange(n) / SR; f = 110 + 40 * np.exp(-t * 3) * np.sin(2 * np.pi * 3.3 * t); ph = np.cumsum(2 * np.pi * f / SR)
    return np.sin(ph) * np.exp(-t * 3.6) * np.abs(np.sin(2 * np.pi * 3.3 * t + 0.3)) * g
def crack(g=0.6):
    n = T(0.12); x = hp(rng.standard_normal(n), 1500) * env(n, 0.0005, 0.02) * g; x[:T(0.06)] += click(3200, 0.3); return x
def pour(d, g=0.4, f0=700, f1=1800):
    n = T(d); x = rng.standard_normal(n); t = np.arange(n) / SR; b = bp(x, f0, f1) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * t) ** 2)
    return b * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.15) * g
def crackle(d, g=0.2, dens=0.002):
    n = T(d); p = (rng.random(n) < dens) * rng.standard_normal(n) * 4; return (hp(p, 2000) + lp(rng.standard_normal(n), 300) * 0.3) * g
def page(g=0.5): n = T(0.45); t = np.arange(n) / SR; return bp(rng.standard_normal(n), 1500, 7000) * np.sin(np.pi * t / t[-1]) ** 1.5 * g
def sparkle(g=0.25):
    out = np.zeros(T(1.2))
    for k, f in enumerate([1568, 2093, 2637, 3136]): add(out, k * 0.06, ping(f, 0.25, 0.25))
    return out * g
# ---------- gancho: caída + golpe + temblor + azúcar ----------
add(sfx, 0.0, whoosh(0.5, 0.5)); add(sfx, 0.5, boom(1.0, 60, 0.9)); add(sfx, 0.5, jelly(1.2, 0.6))
add(sfx, 0.52, hp(rng.standard_normal(T(0.5)), 4000) * env(T(0.5), 0.002, 0.15) * 0.25)
add(sfx, 0.6, sparkle(0.6)); add(sfx, at("pastel") - 0.05, ping(1046, 0.25, 0.4))
for c in S[1:]: add(sfx, c - 0.32, whoosh(), 0.8); add(sfx, c, boom(0.6, 70, 0.25))
# ---------- Roma ----------
add(amb, S[1], crackle(S[2] - S[1], 0.25)); add(sfx, at("huevos") + 0.3, crack(0.8))
add(sfx, at("leche", 5) + 0.3, pour(0.65, 0.35)); add(sfx, at("miel") + 0.1, pour(0.8, 0.18, 300, 900))
n = T(2); t = np.arange(n) / SR; add(sfx, at("cocidos"), lp(rng.standard_normal(n), 500) * np.minimum(1, t / 0.5) * 0.4)
# ---------- Edad Media + manuscrito ----------
add(amb, S[2], crackle(S[4] - S[2], 0.12, 0.0008))
amb += bp(noise, 200, 600) * ramp([(S[2], 0), (S[2] + 0.3, 0.15), (S[4], 0.15), (S[4] + 0.2, 0)])
for s in [at("flaon"), at("flado"), at("flado") + 0.6]: add(sfx, s, ping(880, 0.18, 0.3))
add(sfx, at("taillevent") + 0.2, page(0.6)); add(sfx, at("flanes") - 0.1, page(0.6))
add(sfx, at("carne") + 0.35, boom(0.5, 90, 0.4)); add(sfx, at("carne") + 0.35, click(900, 0.4))
# ---------- 1815 ----------
for k in range(12): add(sfx, S[4] + k * 0.07, click(2200 + k * 60, 0.12))
add(sfx, at("1815") + 0.5, boom(1.0, 50, 0.6)); add(sfx, at("1815") + 0.5, ping(784, 0.3, 0.8))
add(sfx, at("carême") + 0.1, ping(1175, 0.2, 0.5))
# ---------- la fórmula ----------
for w in ["masa", "leche", "huevo,", "azúcar", "vainilla", "almidón"]:
    add(sfx, at(w, 27), click(1400, 0.3)); add(sfx, at(w, 27) + 0.02, ping(1568, 0.12, 0.15))
add(sfx, at("leche", 27), pour(0.6, 0.35)); add(sfx, at("huevo,", 27) + 0.25, crack(0.4))
add(sfx, at("azúcar"), hp(rng.standard_normal(T(0.7)), 5000) * env(T(0.7), 0.05, 0.3) * 0.3)
add(sfx, at("almidón"), lp(rng.standard_normal(T(0.6)), 900) * env(T(0.6), 0.01, 0.2) * 0.4)
n = T(1.6); t = np.arange(n) / SR; add(sfx, at("horneado"), (np.sin(2 * np.pi * 60 * t) * 0.3 + lp(rng.standard_normal(n), 250) * 0.5) * np.minimum(1, t / 0.3) * np.minimum(1, (1.6 - t) / 0.3) * 0.5)
add(sfx, at("superficie") + 0.5, ping(2093, 0.3, 0.6))  # "ding" del horno
add(sfx, 32.45, hp(rng.standard_normal(T(0.35)), 2500) * env(T(0.35), 0.02, 0.12) * 0.4)  # corte
# ---------- París ----------
murmur = bp(noise, 250, 1200) * (0.6 + 0.4 * lp(np.abs(rng.standard_normal(N)), 3))
amb += murmur * ramp([(S[6] - 0.1, 0), (S[6] + 0.3, 0.3), (S[7], 0.3), (S[7] + 0.3, 0)])
add(sfx, at("rankings"), sparkle(0.5))
# ---------- cierre ----------
add(sfx, S[7] + 0.1, whoosh(0.5, 0.4)); add(sfx, at("sígueme"), ping(1318, 0.3, 0.7)); add(sfx, at("sígueme") + 0.12, ping(1760, 0.2, 0.7))
# ---------- música: vals-café en Fa mayor (piano pizzicato + bajo + pad) ----------
bpm = 104; beat = 60 / bpm; t = np.arange(N) / SR
prog_ = [[87.3, 220, 261.6, 349.2], [73.4, 220, 293.7, 349.2], [58.3, 233.1, 293.7, 349.2], [65.4, 196, 261.6, 329.6]]  # F Dm Bb C
def pluck(f, d=0.5, g=0.2):
    n = T(d); tt = np.arange(n) / SR; return (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(4 * np.pi * f * tt) + 0.15 * np.sin(6 * np.pi * f * tt)) * env(n, 0.003, d * 0.35) * g
bar = 0
for k in range(int(DUR / beat)):
    s = k * beat; ch = prog_[(k // 4) % 4]; pos = k % 4
    if s < 0.45: continue
    if pos == 0: add(mus, s, pluck(ch[0], 0.9, 0.35)); add(mus, s, pluck(ch[0] * 2, 0.6, 0.12))
    else: [add(mus, s, pluck(f, 0.45, 0.07)) for f in ch[1:]]
    arp = ch[1:] + [ch[1] * 2]; add(mus, s + beat / 2, pluck(arp[(k * 3) % 4] * 2, 0.35, 0.06))
pad = np.zeros(N)
for i, s in enumerate(np.arange(0, DUR, beat * 4)):
    ch = prog_[i % 4]; m = (t >= s) & (t < s + beat * 4 + 0.3)
    for f in ch[1:]: pad += np.where(m, np.sin(2 * np.pi * f * t) * 0.025 * (1 + 0.3 * np.sin(2 * np.pi * 5 * t)), 0)
mus += lp(pad, 1500)
mus *= ramp([(0, 0.0), (0.45, 0.8), (S[1], 1.0), (S[7], 1.0), (S[7] + 0.3, 1.25), (DUR - 0.9, 1.15), (DUR, 0)])
bed = sfx * 0.9 + amb * 0.4 + mus * 0.75
def norm(x, peak=0.9): return x / (np.abs(x).max() + 1e-9) * peak
fondo = norm(np.tanh(bed * 0.9))
sf.write("public/fondo.wav", np.stack([fondo, fondo], 1).astype(np.float32), SR)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "public/voz.wav", "-ar", str(SR), "-ac", "1", "/tmp/voz48.wav"], check=True)
v, _ = sf.read("/tmp/voz48.wav"); voz = np.zeros(N); voz[: min(N, len(v))] = v[:N]
e = lp(np.abs(voz), 6, 1); duck = 1 - 0.6 * np.clip(e / (e.max() + 1e-9) * 5, 0, 1)
voz = hp(voz, 90); mix = norm(np.tanh(norm(voz, 0.85) + bed / (np.abs(bed).max() + 1e-9) * 0.5 * duck), 0.92)
sf.write("public/mix.wav", np.stack([mix, mix], 1).astype(np.float32), SR); print("ok", DUR)
