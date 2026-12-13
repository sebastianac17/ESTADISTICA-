import * as THREE from "three";
import { noise1, clamp, lerp } from "./lib/core";
import { S, EV, DUR } from "./timeline";

type V = [number, number, number];
type K = { t: number; p: V; l: V; fov?: number };
// Tomas por escena (cada escena está construida alrededor del origen)
const SHOTS: { t0: number; keys: K[] }[] = [
  { t0: S.s1, keys: [{ t: 0, p: [0, 1.0, 4.0], l: [0, 0.75, 0], fov: 38 }, { t: 1.2, p: [0.4, 1.2, 3.6], l: [0, 0.3, 0], fov: 38 }, { t: 3.4, p: [1.5, 1.7, 2.6], l: [0, 0.2, 0], fov: 38 }, { t: EV.PLANO, p: [0.5, 3.0, 1.1], l: [0, 0.2, 0], fov: 40 }, { t: S.s2, p: [0.15, 3.5, 0.7], l: [0, 0.2, 0], fov: 40 }] },
  { t0: S.s2, keys: [{ t: S.s2, p: [-0.3, 1.9, 3.0], l: [0, 0.45, 0], fov: 40 }, { t: EV.EGG - 0.2, p: [-0.5, 1.6, 2.4], l: [-0.1, 0.6, 0], fov: 40 }, { t: EV.HONEY + 0.4, p: [0.6, 1.7, 2.1], l: [0.1, 0.65, 0], fov: 40 }, { t: S.s3, p: [0.2, 1.25, 1.6], l: [0, 0.45, 0], fov: 42 }] },
  { t0: S.s3, keys: [{ t: S.s3, p: [-2.6, 0.55, 1.5], l: [-1.4, 0.2, -0.1], fov: 42 }, { t: EV.FLAON, p: [-0.6, 0.75, 1.7], l: [0, 0.15, 0.2], fov: 42 }, { t: S.s4, p: [1.6, 0.95, 1.6], l: [1.3, 0.1, -0.1], fov: 42 }] },
  { t0: S.s4, keys: [{ t: S.s4, p: [0.15, 1.75, 1.15], l: [0, 0.3, 0], fov: 40 }, { t: EV.LENT, p: [-0.5, 1.55, 1.35], l: [0.05, 0.35, 0], fov: 40 }, { t: EV.MEAT + 0.3, p: [0, 1.35, 2.5], l: [0, 0.85, 0], fov: 42 }, { t: S.s5, p: [0, 1.4, 2.7], l: [0, 0.9, 0], fov: 42 }] },
  { t0: S.s5, keys: [{ t: S.s5, p: [0, 1.4, 3.6], l: [0, 0.7, -0.3], fov: 40 }, { t: EV.CAREME, p: [-0.75, 0.95, 1.85], l: [-0.65, 0.55, -0.15], fov: 38 }, { t: 25.0, p: [-0.3, 0.95, 1.9], l: [-0.4, 0.55, -0.15], fov: 38 }, { t: S.s6, p: [1.0, 1.15, 1.7], l: [0.85, 0.5, 0.1], fov: 40 }] },
  { t0: S.s6, keys: [{ t: S.s6, p: [0, 3.0, 3.2], l: [0, 0.2, 0], fov: 40 }, { t: EV.AZUCAR, p: [0.9, 2.7, 2.8], l: [0, 0.3, 0], fov: 40 }, { t: EV.CUT - 0.2, p: [1.8, 2.1, 2.5], l: [0, 0.25, 0], fov: 40 }, { t: S.s7, p: [1.7, 1.15, 2.9], l: [0.1, 0.3, 0.3], fov: 40 }] },
  { t0: S.s7, keys: [{ t: S.s7, p: [7.5, 1.5, 7.5], l: [-2, 3.0, -1.5], fov: 48 }, { t: EV.RANK, p: [3.0, 1.55, 4.2], l: [0, 1.7, -1.1], fov: 46 }, { t: S.s8, p: [0.6, 1.3, 1.9], l: [0, 1.15, -1.2], fov: 46 }] },
  { t0: S.s8, keys: [{ t: S.s8, p: [1.9, 1.5, 3.0], l: [0, 0.25, 0.3], fov: 38 }, { t: EV.CTA, p: [0.6, 1.05, 2.9], l: [0, 0.3, 0.3], fov: 38 }, { t: DUR, p: [-0.6, 0.95, 2.8], l: [0, 0.35, 0.2], fov: 38 }] },
];
const DIST = 1.5;
const sm = (x: number) => x * x * (3 - 2 * x);
export const cameraAt = (t: number) => {
  const sh = [...SHOTS].reverse().find((s) => t >= s.t0)!; const k = sh.keys;
  let i = 0; while (i < k.length - 2 && t > k[i + 1].t) i++;
  const a = k[i], b = k[i + 1]; const x = lerp(clamp((t - a.t) / (b.t - a.t)), sm(clamp((t - a.t) / (b.t - a.t))), 0.65);
  const p = new THREE.Vector3(...a.p.map((v, j) => lerp(v, b.p[j], x)) as V), l = new THREE.Vector3(...a.l.map((v, j) => lerp(v, b.l[j], x)) as V);
  const fov = lerp(a.fov ?? 40, b.fov ?? 40, x) + 6;
  p.sub(l).multiplyScalar(DIST).add(l); // retrato 9:16: alejar para encuadrar
  // cámara en mano sutil + sacudida en el impacto del gancho
  const shake = t > EV.LAND && t < EV.LAND + 0.6 ? 0.03 * Math.exp(-(t - EV.LAND) * 7) : 0;
  p.x += noise1(t * 0.5, 1) * 0.02 + noise1(t * 40, 4) * shake; p.y += noise1(t * 0.5, 2) * 0.015 + noise1(t * 40, 5) * shake;
  return { p, l, fov, roll: noise1(t * 0.3, 7) * 0.008 };
};
/** proyección de un punto 3D a píxeles de pantalla (para etiquetas HTML) */
const pc = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 500);
export const project = (t: number, v: V) => {
  const c = cameraAt(t); pc.fov = c.fov; pc.position.copy(c.p); pc.lookAt(c.l); pc.rotateZ(c.roll); pc.updateProjectionMatrix(); pc.updateMatrixWorld();
  const q = new THREE.Vector3(...v).project(pc); return { x: (q.x + 1) / 2 * 1080, y: (1 - q.y) / 2 * 1920 };
};
