import * as THREE from "three";
import { noise1, clamp, lerp } from "./lib/core";
import { S, EV, INSIDE } from "./timeline";
import { center } from "./world/terrain";
import { at, TUNNELS } from "./world/tunnels";
import { U_BUILD, U_FACE0, U_FACE1 } from "./World";

type V = [number, number, number];
type Shot = { t0: number; t1: number; keys: { t: number; p: V; l: V; fov?: number }[] };
const cx = (z: number) => center(z);
const shots: Shot[] = [
  { t0: S.s1, t1: S.s2, keys: [{ t: 0, p: [cx(-98) + 0.3, 2.3, -98], l: [cx(-74), 1.3, -74], fov: 52 }, { t: S.s2, p: [cx(-60) + 0.4, 3.6, -60], l: [cx(-34), 2.0, -34], fov: 50 }] },
  { t0: S.s2, t1: S.s3, keys: [{ t: S.s2, p: [cx(-60) + 0.4, 3.6, -60], l: [cx(-34), 2.0, -34], fov: 50 }, { t: 7.4, p: [5, 13, -50], l: [-1, 0, -22], fov: 50 }, { t: S.s3, p: [11, 27, -44], l: [0, 0, -6], fov: 50 }] },
  { t0: S.s3, t1: S.s4, keys: [{ t: S.s3, p: [11, 27, -44], l: [0, 0, -6], fov: 50 }, { t: 10.6, p: [3, 48, -32], l: [0, 0, -3], fov: 48 }, { t: S.s4, p: [-7, 44, -28], l: [-1, 0, 0], fov: 48 }] },
];
// toma 4: hacia el portal y dentro del túnel 0
const T0 = TUNNELS[0];
const inTun = (u: number, ahead = 0.03, dy = 0, side = 0): { p: THREE.Vector3; l: THREE.Vector3 } => {
  const a = at(0, u), b = at(0, Math.min(0.99, u + ahead)); const s = new THREE.Vector3(-a.t.z, 0, a.t.x).normalize().multiplyScalar(side);
  return { p: a.p.clone().add(new THREE.Vector3(0, dy, 0)).add(s), l: b.p.clone().add(new THREE.Vector3(0, dy * 0.4, 0)) };
};
const ease = (x: number) => x * x * (3 - 2 * x);
const mixE = (x: number) => lerp(x, ease(x), 0.6);

export const cameraAt = (t: number) => {
  let p = new THREE.Vector3(), l = new THREE.Vector3(), fov = 50, roll = 0, shake = 0;
  if (t >= S.s4 && t < S.s6) {
    const pin = at(0, T0.uIn);
    if (t < 14.35) { // aproximación al portal
      const k = ease(clamp((t - S.s4) / (14.35 - S.s4)));
      const out = pin.p.clone().add(pin.t.clone().multiplyScalar(-7)).add(new THREE.Vector3(2.5, 1.8, 0));
      const door = pin.p.clone().add(pin.t.clone().multiplyScalar(-0.3));
      p.lerpVectors(out, door, k); l.copy(pin.p.clone().add(pin.t.clone().multiplyScalar(3))); fov = lerp(48, 64, k);
    } else if (t < S.s5) {
      const k = 1 - Math.pow(1 - clamp((t - 14.35) / 2.2), 3);
      const u = lerp(T0.uIn, U_BUILD - 0.03, k) + (t - 16.55) * 0.0012 * (t > 16.55 ? 1 : 0);
      const r = inTun(u, 0.03, -0.05); p.copy(r.p); l.copy(r.l); fov = 66; roll = 0.03 * Math.sin(t * 0.8);
    } else {
      const u = lerp(U_FACE0 - 0.035, U_FACE0 - 0.05, clamp((t - S.s5) / (S.s6 - S.s5)));
      const side = lerp(0, 0.25, clamp((t - EV.JUMBO) / 2));
      const r = inTun(u, 0.03, 0.05 + clamp((t - EV.JUMBO) / 2) * 0.2, side); p.copy(r.p); l.copy(r.l); fov = 68;
      if (t > EV.BLAST) shake = 0.09 * Math.exp(-(t - EV.BLAST) * 2.2);
    }
  } else {
    const later: Shot[] = [
      { t0: S.s6, t1: S.s7, keys: [{ t: S.s6, p: [-9, 8.5, -46], l: [0, 1, -25] }, { t: 26.2, p: [-5.5, 6.5, -40], l: [0, 1.4, -25] }, { t: 27.6, p: [4, 11, -48], l: [-2, 0, -31] }, { t: S.s7, p: [10, 16, -51], l: [0, 0, -29] }] },
      { t0: S.s7, t1: S.s8, keys: [{ t: S.s7, p: [4.5, 7.5, -24], l: [0, -0.4, -9] }, { t: S.s8, p: [-4, 19, -32], l: [0, 0, -6] }] },
      { t0: S.s8, t1: S.s9, keys: [{ t: S.s8, p: [26, 21, 36], l: [0, 8, 6] }, { t: S.s9, p: [19, 18, 40], l: [-1, 10, 6] }] },
      { t0: S.s9, t1: S.s10, keys: [{ t: S.s9, p: [-17, 30, -44], l: [0, 6, 0] }, { t: S.s10, p: [-7, 35, -55], l: [0, 9, 0] }] },
      { t0: S.s10, t1: 99, keys: [{ t: S.s10, p: [15, 64, 50], l: [0, 6, -12] }, { t: 47.5, p: [10, 58, 41], l: [0, 7, -14] }] },
    ];
    const sh = [...shots, ...later].find((s) => t >= s.t0 && t < s.t1)!;
    const k = sh.keys; let i = 0; while (i < k.length - 2 && t > k[i + 1].t) i++;
    const a = k[i], b = k[i + 1]; const x = mixE(clamp((t - a.t) / (b.t - a.t)));
    p.set(...(a.p.map((v, j) => lerp(v, b.p[j], x)) as V)); l.set(...(a.l.map((v, j) => lerp(v, b.l[j], x)) as V)); fov = lerp(a.fov ?? 50, b.fov ?? 50, x);
  }
  const hand = INSIDE(t) ? 0.012 : 0.05;
  p.x += noise1(t * 0.6, 1) * hand + noise1(t * 30, 4) * shake; p.y += noise1(t * 0.6, 2) * hand + noise1(t * 30, 5) * shake;
  return { p, l, fov, roll };
};
