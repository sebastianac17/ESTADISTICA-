// Línea de tiempo: hora del día, luces de la ciudad y tomas de cámara (todo en segundos).
import { PEAK_X, PEAK_Y, PEAK_Z, altura, clamp, easeInOut, lerp, pw } from "./lib";

export type V3 = [number, number, number];
const L = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// 0 = tarde dorada, 1 = noche cerrada
export const horaDelDia = (t: number) =>
  pw([[0, 0], [7.6, 0.08], [10.3, 0.26], [18.3, 0.33], [21.6, 0.45], [25, 0.85], [36.2, 1]], t);

// fracción de ventanas encendidas
export const lucesCiudad = (t: number) =>
  pw([[0, 0.02], [9, 0.05], [18, 0.12], [21.6, 0.15], [24.6, 0.38], [28, 0.45], [36.2, 0.5]], t);

// elevación del sol en grados
export const elevacionSol = (tod: number) => Math.max(-14, 11 - 38 * tod);

export const solDir = (tod: number): V3 => {
  const el = (elevacionSol(tod) * Math.PI) / 180;
  const az: V3 = [-0.28, 0, 1]; // occidente = +z (detrás de la ciudad mirando a los cerros)
  const n = Math.hypot(az[0], az[2]);
  return [(az[0] / n) * Math.cos(el), Math.sin(el), (az[2] / n) * Math.cos(el)];
};

export const PEAK: V3 = [PEAK_X, PEAK_Y, PEAK_Z];
// Cable del teleférico: desde la estación baja hasta junto al santuario
export const CABLE_A: V3 = [9, altura(9, -26) + 1.0, -26];
export const CABLE_B: V3 = [3.2, altura(3.2, PEAK_Z + 3.2) + 1.0, PEAK_Z + 3.2];
export const cabina = (u: number): V3 => {
  const p = L(CABLE_A, CABLE_B, u);
  const comba = Math.sin(Math.PI * u) * 1.4; // el cable cuelga
  return [p[0], p[1] - comba, p[2]];
};
export const cabinaU = (t: number) => ((t / 9) % 1 + 1) % 1;

type Toma = { a: number; b: number; pos: [V3, V3]; mira: [V3, V3]; fov: [number, number]; roll?: number };

const P = PEAK;
const up = (v: V3, dy: number): V3 => [v[0], v[1] + dy, v[2]];

export const TOMAS: Toma[] = [
  // 1 · gancho: aproximación aérea hacia Monserrate con la luz dorada
  { a: 0, b: 3.86, pos: [[-14, 30, 82], [-5, 22, 34]], mira: [up(P, -4), up(P, -1)], fov: [38, 34], roll: 0.04 },
  // 2 · 12 horas: plano general alto girando
  { a: 3.86, b: 7.6, pos: [[70, 48, 30], [44, 42, 58]], mira: [[0, 4, -12], [-4, 6, -18]], fov: [46, 44] },
  // 3 · 6 p. m.: desde el cerro mirando al occidente, el sol se pone sobre la sabana
  { a: 7.6, b: 10.32, pos: [up([P[0] - 3, 0, P[2] + 6], P[1] + 1.5), up([P[0] - 6, 0, P[2] + 9], P[1] + 0.8)], mira: [[-18, 20, 120], [-22, 18, 120]], fov: [42, 40] },
  // 4 · Monserrate: dolly hacia el santuario
  { a: 10.32, b: 12.91, pos: [[16, P[1] + 1, P[2] + 20], [5.5, P[1] + 2.2, P[2] + 6.5]], mira: [up(P, 0.4), up(P, 1.0)], fov: [36, 32] },
  // 5 · 3.152 m: grúa que sube desde la ciudad hasta la cima
  { a: 12.91, b: 18.28, pos: [[-26, 5, 2], [-20, P[1] + 10, -14]], mira: [[0, 10, PEAK_Z], up(P, 5)], fov: [40, 36], roll: -0.03 },
  // 6 · funicular / teleférico: seguimos la cabina
  { a: 18.28, b: 21.57, pos: [[26, 7, -12], [21, 11, -16]], mira: [up(P, -7), up(P, -3)], fov: [38, 34] },
  // 7 · la ciudad se enciende: desde la cima mirando a la sabana
  { a: 21.57, b: 24.8, pos: [up([P[0] + 1.5, 0, P[2] + 4], P[1] + 1.4), up([P[0] + 0.5, 0, P[2] + 7], P[1] + 1.1)], mira: [[-8, 0, 40], [-14, 0, 46]], fov: [48, 46] },
  // 8 · 8 millones: vuelo nocturno sobre la ciudad
  { a: 24.8, b: 28.25, pos: [[-62, 30, 72], [-26, 22, 34]], mira: [[10, 0, -2], [12, 2, -16]], fov: [46, 42], roll: 0.05 },
  // 9 · plan: órbita nocturna alrededor del santuario
  { a: 28.25, b: 31.63, pos: [[0, 0, 0], [0, 0, 0]], mira: [up(P, 3.2), up(P, 3.2)], fov: [38, 36] },
  // 10 · cierre: alejamiento con Monserrate iluminado sobre la ciudad
  { a: 31.63, b: 36.2, pos: [[-3, 16, 2], [-10, 30, 66]], mira: [up(P, -1), up(P, -6)], fov: [40, 42] },
];

export const CORTES = TOMAS.map((x) => x.a).slice(1);

export const camara = (t: number) => {
  const i = Math.max(0, TOMAS.findIndex((x) => t >= x.a && t < x.b));
  const k = TOMAS[i];
  const u = clamp((t - k.a) / (k.b - k.a));
  const e = easeInOut(lerp(0.08, 0.92, u)) * 0.84 / 0.84; // movimiento suave sin parar del todo
  let pos = L(k.pos[0], k.pos[1], e);
  let mira = L(k.mira[0], k.mira[1], e);
  if (i === 8) {
    const ang = lerp(0.5, 1.35, e);
    pos = [P[0] + Math.sin(ang) * 13, P[1] + 5.5, P[2] + Math.cos(ang) * 13];
  }
  return { pos, mira, fov: lerp(k.fov[0], k.fov[1], e), roll: (k.roll ?? 0) * Math.sin(u * Math.PI), toma: i };
};
