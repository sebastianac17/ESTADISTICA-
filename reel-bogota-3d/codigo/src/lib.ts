// Utilidades deterministas: easing, interpolación, ruido y relieve del terreno.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const smoothstep = (a: number, b: number, x: number) => smooth(clamp((x - a) / (b - a)));

// Interpolación por tramos: pts = [[t, v], ...]
export const pw = (pts: [number, number][], t: number) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return lerp(v0, v1, smooth((t - t0) / (t1 - t0)));
    }
  }
  return pts[pts.length - 1][1];
};

export const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hash2 = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise2 = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = smooth(xf), v = smooth(yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
};
export const fbm = (x: number, y: number, oct = 5) => {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * (noise2(x * f, y * f) - 0.5);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
};

// Relieve: llanura de la sabana (z > -25) y cerros orientales (z < -25) con Monserrate y Guadalupe.
export const PEAK_X = 0;
export const PEAK_Z = -45;
export const altura = (x: number, z: number) => {
  const monte = smoothstep(-24, -42, z);
  const cordon = 15 * monte * (0.85 + 0.35 * noise2(x * 0.03 + 3, 1.7)) + 4 * smoothstep(-55, -90, z);
  const monserrate = 10.5 * Math.exp(-((x - PEAK_X) ** 2 + ((z - PEAK_Z) * 1.2) ** 2) / 55);
  const guadalupe = 12.5 * Math.exp(-((x - 24) ** 2 + (z + 51) ** 2) / 90);
  const detalle = fbm(x * 0.06, z * 0.06) * 7 * monte + fbm(x * 0.25, z * 0.25, 3) * 1.4 * monte;
  const sabana = fbm(x * 0.02 + 9, z * 0.02) * 0.6 * (1 - monte);
  // colinas lejanas al occidente, en el horizonte
  const oeste = 10 * smoothstep(120, 175, z) * (0.5 + noise2(x * 0.025, 4) + fbm(x * 0.05, z * 0.05) * 0.8);
  return cordon + monserrate + guadalupe + detalle + sabana + oeste;
};
export const PEAK_Y = altura(PEAK_X, PEAK_Z);
