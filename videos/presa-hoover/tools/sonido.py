"""Diseño sonoro + música procedural sincronizados a los eventos (segundos).
Salida: public/fondo.wav (sin voz) y, si existe public/voz.mp3, public/mix.wav con ducking."""
import os, subprocess, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000; W = json.load(open("public/words.json")); DUR = W["dur"]; OFF = W["offset"]
N = int(DUR * SR); rng = np.random.default_rng(3)
def T(s): return int(s * SR)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)
def env(n, a=0.005, r=0.3): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def add(buf, s, x, g=1.0):
    i = T(s); j = min(len(buf), i + len(x));
    if j > i: buf[i:j] += x[: j - i] * g
def ramp(pts):  # curva de nivel por tramos [(t, v), ...]
    t = np.arange(N) / SR; return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
sfx = np.zeros(N); amb = np.zeros(N); mus = np.zeros(N)
noise = rng.standard_normal(N)
# ---------- ambiente de río ----------
river = lp(hp(noise, 150), 2200) * 0.5 + lp(noise, 400) * 0.6
amb += river * ramp([(0, 0.0), (0.4, 0.55), (5.5, 0.6), (13.0, 0.5), (14.3, 0.08), (22.9, 0.08), (22.95, 0.5), (27.8, 0.55), (29.6, 0.2), (33.8, 0.12), (39, 0.1), (41.3, 0.25), (47.4, 0.15)])
# eco de cueva (dentro del túnel)
cave = lp(noise, 120) * 1.4 + np.sin(2 * np.pi * 55 * np.arange(N) / SR) * 0.05
amb += cave * ramp([(14.0, 0), (14.4, 0.5), (22.9, 0.5), (22.95, 0)])
# viento en tomas aéreas
wind = bp(noise, 300, 900) * ramp([(0, 0), (5.5, 0.05), (9.3, 0.25), (13, 0.2), (13.2, 0), (29.6, 0), (30, 0.2), (39, 0.25), (47.4, 0.3)])
amb += wind
# ---------- efectos ----------
def boom(dur=1.6, f=42, g=1.0):
    n = T(dur); t = np.arange(n) / SR; s = np.sin(2 * np.pi * f * t * (1 + 1.2 * np.exp(-t / 0.05))) * env(n, 0.002, 0.45)
    s += lp(rng.standard_normal(n), 1800) * env(n, 0.001, 0.12) * 0.8; return s * g
def whoosh(dur=0.7, g=0.8):
    n = T(dur); t = np.linspace(0, 1, n); x = rng.standard_normal(n); sh = np.sin(np.pi * t) ** 2
    return (bp(x, 300, 3500) * sh * 1.2 + lp(x, 300) * sh * 0.5) * g
def click(f=2200, g=0.3): n = T(0.08); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.012) * g
def ping(f=1320, g=0.35, r=0.6):
    n = T(1.5); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * k * t) * a for k, a in [(1, 1), (2, .35), (3, .12)]) * env(n, 0.003, r) * g
def gravel(dur=1.2, g=0.8):
    n = T(dur); x = rng.standard_normal(n); grains = (rng.random(n) < 0.004) * rng.standard_normal(n) * 6
    return (bp(x, 200, 2500) * 0.6 + lp(grains, 3000)) * env(n, 0.01, 0.45) * g
def engine(dur, f=38, g=0.3):
    n = T(dur); t = np.arange(n) / SR; s = np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * f * 2 * t) * 0.3
    s = lp(s + rng.standard_normal(n) * 0.2, 500); fade = np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.5); return s * fade * g
# gancho: impacto + subida hacia "¿Cómo?"
add(sfx, 0.0, boom(2.2, 36, 0.9))
n = T(5.4 - 0.6); t = np.arange(n) / SR; x = t / t[-1]
add(sfx, 0.6, (bp(rng.standard_normal(n), 400, 5000) * x ** 3 * 0.35 + np.sin(2 * np.pi * (80 + 300 * x ** 2) * t) * x ** 2 * 0.12))
add(sfx, 5.5, boom(1.2, 50, 0.6))
for c in [5.5, 9.3, 13.0, 18.4, 22.95, 29.55, 33.8, 39.0, 43.55]: add(sfx, c - 0.35, whoosh(), 0.8)
# rayos X: barrido digital
n = T(2.4); t = np.arange(n) / SR; add(sfx, 6.35, np.sin(2 * np.pi * (400 + 900 * t / 2.4) * t) * env(n, 0.3, 1.2) * 0.1 + bp(rng.standard_normal(n), 3000, 8000) * env(n, 0.2, 0.8) * 0.15)
for i in range(4): add(sfx, 9.87 + i * 0.18, click(1800 + i * 300, 0.35))
add(sfx, 14.19, ping(1100, 0.3)); add(sfx, 16.43, boom(0.8, 70, 0.35))
# cuenta regresiva de las cargas + explosión
for k, s in enumerate(np.cumsum([0.32, 0.28, 0.24, 0.2, 0.16, 0.12, 0.1])): 
    if 18.45 + s < 19.45: add(sfx, 18.45 + s, click(2600, 0.25))
add(sfx, 19.47, boom(2.6, 34, 1.3)); add(sfx, 19.52, gravel(2.0, 1.0))
# jumbo: motor y taladros
add(sfx, 20.43, engine(2.5, 34, 0.35))
n = T(1.2); t = np.arange(n) / SR; add(sfx, 21.6, (np.sign(np.sin(2 * np.pi * 28 * t)) * bp(rng.standard_normal(n), 800, 4000)) * 0.25 * np.minimum(1, (1.2 - t) / 0.3))
# camiones y volteo de roca
add(sfx, 24.4, engine(4.2, 30, 0.3))
for k in range(3): add(sfx, 24.71 + 0.75 * k + 1.85, gravel(1.4, 0.9))
# el río entra a los túneles: rugido
n = T(3.5); t = np.arange(n) / SR; add(sfx, 27.4, lp(rng.standard_normal(n), 900) * np.minimum(1, t / 0.4) * np.exp(-np.maximum(0, t - 1.5) / 1.2) * 0.9)
add(sfx, 27.45, boom(1.5, 45, 0.5))
# fichas de datos (pop)
for s in [10.17, 14.19, 16.43, 23.15, 29.75, 36.59, 41.5, 43.85]: add(sfx, s, click(1500, 0.22))
# presa: golpes de concreto
for k, s in enumerate(np.arange(35.0, 38.9, 0.26)): add(sfx, s, boom(0.4, 90 + (k % 3) * 10, 0.22))
add(sfx, 36.39, ping(880, 0.3, 0.9))
# tapones
for k in range(4): add(sfx, 39.75 + k * 0.12, boom(0.7, 60, 0.45))
# lago: oleaje creciente
n = T(4); t = np.arange(n) / SR; add(sfx, 41.3, lp(rng.standard_normal(n), 600) * np.sin(np.pi * t / 4) * 0.5)
# ---------- música: drone + pulso + acordes (Re menor) ----------
t = np.arange(N) / SR
def tone(f, a): return np.sin(2 * np.pi * f * t) * a + np.sin(2 * np.pi * f * 2.003 * t) * a * 0.3
chords = [(0, [73.4, 110, 146.8, 174.6]), (9.3, [58.3, 87.3, 116.5, 146.8]), (18.4, [65.4, 98, 130.8, 164.8]), (29.55, [73.4, 110, 146.8, 220]), (39.0, [87.3, 130.8, 174.6, 220]), (43.55, [73.4, 110, 146.8, 185])]
for i, (s, ch) in enumerate(chords):
    e = chords[i + 1][0] if i + 1 < len(chords) else DUR
    m = (t >= s - 0.4) & (t < e + 0.4); w = np.clip(np.minimum((t - s + 0.4) / 0.8, (e + 0.4 - t) / 0.8), 0, 1)
    for f in ch: mus += np.where(m, tone(f, 0.05) * w, 0)
mus = lp(mus, 1400)
bpm = 92; beat = 60 / bpm
for k in range(int(DUR / beat)):
    s = k * beat
    if s < 5.5 or 14.3 < s < 18.4: continue
    add(mus, s, boom(0.45, 48, 0.32))
    if k % 2: add(mus, s + beat / 2, hp(rng.standard_normal(T(0.06)), 6000) * env(T(0.06), 0.001, 0.015) * 0.12)
mus *= ramp([(0, 0.6), (5.5, 1.0), (43.0, 1.0), (43.6, 1.35), (DUR - 0.8, 1.2), (DUR, 0)])
bed = sfx * 0.9 + amb * 0.35 + mus * 0.8
def norm(x, peak=0.9): return x / (np.abs(x).max() + 1e-9) * peak
fondo = norm(np.tanh(bed * 0.9))
sf.write("public/fondo.wav", np.stack([fondo, fondo], 1).astype(np.float32), SR)
VOZ = "public/voz.mp3" if os.path.exists("public/voz.mp3") else "public/voz_kokoro.wav"
if os.path.exists(VOZ):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", VOZ, "-ar", str(SR), "-ac", "1", "/tmp/voz48.wav"], check=True)
    v, _ = sf.read("/tmp/voz48.wav"); voz = np.zeros(N); i = T(OFF) if VOZ.endswith(".mp3") else 0; voz[i:i + len(v)] = v[: N - i]
    e = lp(np.abs(voz), 6, 1); duck = 1 - 0.55 * np.clip(e / (e.max() + 1e-9) * 5, 0, 1)
    mix = norm(np.tanh(norm(voz, 0.8) * 1.0 + bed / (np.abs(bed).max() + 1e-9) * 0.5 * duck), 0.92)
    sf.write("public/mix.wav", np.stack([mix, mix], 1).astype(np.float32), SR); print("mix.wav con voz:", VOZ)
print("ok", DUR)
