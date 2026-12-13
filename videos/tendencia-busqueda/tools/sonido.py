"""Diseño sonoro procedural + mezcla con ducking -> public/audio.wav"""
import json, sys, numpy as np, soundfile as sf
pub = sys.argv[2]; T = json.load(open(f"{pub}/timeline.json")); fps = T["fps"]
SR = 48000; N = int(T["total"] / fps * SR) + SR // 2
rng = np.random.default_rng(7)
E = {e["id"]: e for e in T["escenas"]}
def fr(f): return int(f / fps * SR)
def env(n, a=0.005, r=0.3):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / r)
def lp(x, k):  # paso bajo de un polo
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y
def add(buf, f, s, g=1.0):
    i = fr(f); j = min(len(buf), i + len(s)); 
    if i < 0: s = s[-i:]; i = 0
    buf[i:j] += s[: j - i] * g
sfx = np.zeros(N, np.float32); mus = np.zeros(N, np.float32)
# --- eventos (mismos que en src/lib/eventos.ts)
A = E["A_hook"]["inicio"]; CRACK = A + 38
C = E["C_dato"]; BAR49 = C["subs"][1]["inicio"]; BAR41 = C["subs"][5]["inicio"]
D = E["D_razon"]["inicio"]; SLAM = D + 12
EP = E["E_payoff"]; PING = EP["voz"][1]["inicio"] - 6
# riser hacia el crack
n = fr(CRACK) - fr(A + 4); t = np.arange(n) / SR
riser = rng.standard_normal(n) * (t / t[-1]) ** 2 * 0.25
riser += np.sin(2 * np.pi * (200 + 900 * (t / t[-1]) ** 2) * t) * (t / t[-1]) ** 3 * 0.12
add(sfx, A + 4, riser.astype(np.float32))
# crack de vidrio: ráfaga + tintineos agudos
n = int(0.9 * SR); t = np.arange(n) / SR
crack = rng.standard_normal(n) * env(n, 0.001, 0.08) * 0.9
for k in range(26):
    d = int(rng.uniform(0, 0.6) * SR); f0 = rng.uniform(2500, 7000); m = int(0.12 * SR)
    tt = np.arange(m) / SR; tink = np.sin(2 * np.pi * f0 * tt) * np.exp(-tt / 0.03) * rng.uniform(.05, .18)
    crack[d:d + m] += tink[: n - d]
boom = np.sin(2 * np.pi * 55 * t * (1 - 0.3 * t)) * env(n, 0.002, 0.25) * 0.8
add(sfx, CRACK, (crack + boom).astype(np.float32))
# whoosh en cada corte
def whoosh(dur=0.55):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    x = rng.standard_normal(n); sh = np.sin(np.pi * t) ** 2
    k = 0.02 + 0.25 * sh
    y = np.empty(n); acc = 0.0
    for i in range(n): acc += k[i] * (x[i] - acc); y[i] = acc
    return (y * sh * 1.4).astype(np.float32)
for e in T["escenas"][1:]:
    add(sfx, e["inicio"] - 9, whoosh(), 0.7)
# golpes graves (barras, teléfono)
def hit(f0=48, dur=0.7, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f0 * t * (1 + 1.5 * np.exp(-t / 0.03))) * env(n, 0.002, 0.22)
    s += rng.standard_normal(n) * env(n, 0.001, 0.015) * 0.3
    return (s * g).astype(np.float32)
add(sfx, BAR49, hit(50, 0.8, 0.9)); add(sfx, BAR41, hit(58, 0.7, 0.7)); add(sfx, SLAM, hit(44, 0.9, 1.0))
# ping de marca
n = int(1.6 * SR); t = np.arange(n) / SR
ping = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(1318.5, .3), (1975.5, .18), (2637, .08)]) * env(n, 0.003, 0.5)
add(sfx, PING, ping.astype(np.float32), 0.6)
# --- música: pad + pulso a 110 BPM
t = np.arange(N) / SR
chords = [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 220], [98, 146.8, 196, 246.9], [82.4, 123.5, 164.8, 207.7]]
bar = 60 / 110 * 4
pad = np.zeros(N)
for i, ch in enumerate(chords * 4):
    s = int(i * bar * SR); e = min(N, int((i + 1) * bar * SR))
    if s >= N: break
    tt = np.arange(e - s) / SR; w = np.minimum(1, tt / 0.6) * np.minimum(1, (e - s - np.arange(e - s)) / SR / 0.6)
    for f in ch:
        pad[s:e] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.005 * tt)) * w * 0.05
pad = lp(pad.astype(np.float64), 0.08)
beat = 60 / 110; start = fr(E["B_video"]["inicio"])
for k in range(int(N / SR / beat)):
    i = int(k * beat * SR)
    if i < start: continue
    n = int(0.35 * SR); tt = np.arange(n) / SR
    kick = np.sin(2 * np.pi * 52 * tt * (1 + 2 * np.exp(-tt / 0.02))) * np.exp(-tt / 0.12) * 0.32
    mus[i:i + n] += kick[: N - i]
    hh = i + int(beat / 2 * SR); m = int(0.05 * SR)
    if hh + m < N: mus[hh:hh + m] += np.diff(np.r_[0, rng.standard_normal(m)]) * np.exp(-np.arange(m) / SR / 0.01) * 0.05
mus += pad.astype(np.float32)
mus[: fr(4)] *= np.linspace(0, 1, fr(4))
# --- voz y ducking
v, vsr = sf.read(f"{pub}/voz.wav"); v = np.interp(np.arange(int(len(v) * SR / vsr)) / SR, np.arange(len(v)) / vsr, v).astype(np.float32)
voz = np.zeros(N, np.float32); voz[: min(N, len(v))] = v[:N]
envv = lp(np.abs(voz).astype(np.float64), 0.0015); duck = 1 - 0.6 * np.clip(envv / (envv.max() + 1e-9) * 4, 0, 1)
fade = np.ones(N); fo = fr(T["total"]) - fr(25); fade[fo:] = np.linspace(1, 0, N - fo).clip(0)
mix = voz * 1.0 + sfx * 0.55 + mus * duck * 0.55
mix *= fade
mix = np.tanh(mix * 1.1) * 0.92
sf.write(f"{pub}/audio.wav", np.stack([mix, mix], 1), SR)
print("eventos", dict(CRACK=CRACK, BAR49=BAR49, BAR41=BAR41, SLAM=SLAM, PING=PING))
