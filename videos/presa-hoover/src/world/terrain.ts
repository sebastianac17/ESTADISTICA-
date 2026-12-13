import * as THREE from "three";
import { createNoise2D } from "simplex-noise";
import { mulberry32 } from "../lib/core";

const n2 = createNoise2D(mulberry32(1234));
const n2b = createNoise2D(mulberry32(98));
export const fbm = (x: number, z: number, o = 4) => { let a = 0, f = 1, amp = 1, s = 0; for (let i = 0; i < o; i++) { a += n2(x * f, z * f) * amp; s += amp; f *= 2.03; amp *= 0.5; } return a / s; };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** meandro del cañón lejos de la presa */
export const center = (z: number) => 5 * Math.sin(z * 0.017 + 0.6) * ss(28, 90, Math.abs(z));
/** semiancho del río */
export const rw = (z: number) => 5.3 + 0.9 * n2b(z * 0.035, 3.1);
export const BED = -0.7;
export const WALL_TOP = 34;

export const height = (x: number, z: number) => {
  const xc = x - center(z);
  const d = Math.abs(xc) - rw(z) + fbm(x * 0.12, z * 0.12, 3) * 0.9;
  if (d <= 0) return BED + 0.12 * fbm(x * 0.6, z * 0.6, 2) + 0.25 * fbm(x * 0.15, z * 0.15, 2);
  const s = Math.min(1, d / 8.5);
  let y = WALL_TOP * (1 - Math.pow(1 - s, 2.3));
  // estratos en terrazas
  const k = 3.6, f = y / k, fr = f - Math.floor(f);
  const ter = k * (Math.floor(f) + ss(0.35, 0.85, fr));
  y = y * 0.45 + ter * 0.55;
  y += fbm(x * 0.07, z * 0.07, 4) * 3.2 * Math.min(1, d / 2.5) + fbm(x * 0.4, z * 0.4, 3) * 0.55 * Math.min(1, d / 1.2);
  // mesetas lejanas
  y += Math.max(0, d - 12) * 0.25 * (0.5 + 0.5 * n2(x * 0.02, z * 0.02));
  return BED + 0.2 + y;
};

const PAL = ["#6e321d", "#8f4426", "#b35d33", "#c97743", "#d99a63", "#e6b98a", "#a24e2c", "#7d3a21", "#c4683a"].map((c) => new THREE.Color(c));
const SAND = new THREE.Color("#b88a5c"), WET = new THREE.Color("#4a2a1c");

export const buildTerrain = (W = 170, L = 300, sx = 300, sz = 520) => {
  const g = new THREE.PlaneGeometry(W, L, sx, sz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute; const col = new Float32Array(p.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y);
    const band = (y + fbm(x * 0.05, z * 0.05, 2) * 2.4 + fbm(x * 0.5, z * 0.02, 2) * 0.5) / 2.1;
    const bi = Math.floor(band), bf = band - bi;
    const a = PAL[((bi % PAL.length) + PAL.length) % PAL.length], b = PAL[(((bi + 1) % PAL.length) + PAL.length) % PAL.length];
    tmp.copy(a).lerp(b, ss(0.7, 1, bf));
    const v = 0.9 + 0.18 * fbm(x * 0.9, z * 0.9, 2); tmp.multiplyScalar(v);
    if (y < BED + 0.45) tmp.copy(SAND).multiplyScalar(0.85 + 0.25 * fbm(x * 1.5, z * 1.5, 2));
    else if (y < 1.4) tmp.lerp(WET, 0.55 * (1 - ss(0.0, 1.4, y)));
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  // uv para textura de grano
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 70);
  g.computeVertexNormals(); return g;
};

/** textura de grano de roca (bump) */
export const grainTex = () => {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; const img = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const v = 0.5 + 0.28 * n2(x / 22, y / 9) + 0.14 * n2(x / 6, y / 3) + 0.08 * n2(x / 2, y / 2);
    const k = (y * 512 + x) * 4, c8 = Math.max(0, Math.min(255, v * 255)); img.data[k] = img.data[k + 1] = img.data[k + 2] = c8; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
