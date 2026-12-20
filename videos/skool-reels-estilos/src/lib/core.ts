// Utilidades deterministas: todo depende del frame.
export const mulberry32 = (a: number) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (n: number, s: number) => { const x = Math.sin((n + s * 101.37) * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
};
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const easeOutBack = (t: number) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
/** progreso 0..1 entre frames a y b con easing */
export const prog = (f: number, a: number, b: number, e: (t: number) => number = (t) => t) => e(clamp((f - a) / (b - a)));
/** muelle analítico subamortiguado (0 -> 1) a partir de t frames */
export const springA = (t: number, w = 0.32, z = 0.42) => {
  if (t <= 0) return 0;
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
};
export const PAL = {
  bg0: "#06060d", bg1: "#141032",
  violet: "#7b5cff", coral: "#ff4d6d", cyan: "#3fe0ff", gold: "#ffd23f", white: "#f4f2ff",
};
