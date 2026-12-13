import * as THREE from "three";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { clamp, mulberry32 } from "../lib/core";
import { BED } from "./terrain";

export const DAM_R = 26, DAM_C = 26, DAM_H = 22.1, LAYERS = 18, COLS = 30, TH0 = -1.15, TH1 = 1.15;
const T = (y: number) => 20.1 + (1.4 - 20.1) * Math.pow(y / DAM_H, 0.8); // espesor 201 m -> 14 m
/** k: 0..1 progreso de construcción */
export const Dam: React.FC<{ k: number; frame: number }> = ({ k, frame }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const jitter = useMemo(() => { const r = mulberry32(77); return Array.from({ length: COLS }, (_, i) => (i % 2) * 0.9 + r() * 1.4); }, []);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9d2c5", roughness: 0.85 }), []);
  const lh = DAM_H / LAYERS, dth = (TH1 - TH0) / COLS;
  useLayoutEffect(() => {
    const m = ref.current!; const o = new THREE.Object3D(); const c = new THREE.Color(); const r = mulberry32(3); let n = 0;
    for (let i = 0; i < COLS; i++) for (let j = 0; j < LAYERS; j++) {
      const th = TH0 + (i + 0.5) * dth; const y = BED + (j + 0.5) * lh; const th_ = T((j + 0.5) * lh);
      const level = k * (LAYERS + 3) - jitter[i]; const vis = clamp(level - j);   // 0..1 aparición
      const rr = DAM_R - th_ / 2;
      o.position.set(Math.sin(th) * rr, y - (1 - vis) * 0.6, DAM_C - Math.cos(th) * rr);
      o.rotation.set(0, -th, 0);
      o.scale.set(Math.max(0.001, DAM_R * dth * 0.965 * (rr / DAM_R) + 0.02), Math.max(0.001, lh * 0.97 * vis), th_);
      o.updateMatrix(); m.setMatrixAt(n, o.matrix);
      c.set("#d8d0c2").multiplyScalar(0.9 + r() * 0.14 + (vis < 1 ? 0.12 : 0)); m.setColorAt(n, c); n++;
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, COLS * LAYERS]} castShadow receiveShadow />;
};
/** Corona, parapetos y torres de toma (aparecen al final) */
export const DamTop: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0) return null;
  return (
    <group scale={[1, k, 1]}>
      {[-9.2, -7.0, 7.0, 9.2].map((x, i) => (
        <group key={i} position={[x, BED + DAM_H * 0.5 + 0.6, -3.2 + Math.abs(x) * 0.25]}>
          <mesh castShadow><cylinderGeometry args={[0.55, 0.7, DAM_H + 1.6, 24]} /><meshStandardMaterial color="#ebe4d7" roughness={0.7} /></mesh>
          <mesh position={[0, DAM_H / 2 + 1.0, 0]} castShadow><cylinderGeometry args={[0.7, 0.62, 0.7, 24]} /><meshStandardMaterial color="#d9cfbf" roughness={0.6} /></mesh>
        </group>
      ))}
    </group>
  );
};

/** Presa terminada: superficie continua (cara aguas arriba vertical, aguas abajo curva) */
export const DamSmooth: React.FC<{ o: number }> = ({ o }) => {
  const geo = useMemo(() => {
    const NA = 90, NY = 40; const pos: number[] = [], idx: number[] = [], uv: number[] = [];
    const ring = (r: (y: number) => number, base: number) => { for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) { const th = TH0 + (TH1 - TH0) * i / NA, y = DAM_H * j / NY; const R = r(y); pos.push(Math.sin(th) * R, BED + y, DAM_C - Math.cos(th) * R); uv.push(i / NA, j / NY); } return base; };
    const quad = (b: number, flip: boolean) => { for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = b + j * (NA + 1) + i, c = a + NA + 1; flip ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); } };
    ring(() => DAM_R, 0); quad(0, false);
    const b2 = pos.length / 3; ring((y) => DAM_R - T(y), b2); quad(b2, true);
    // corona
    const b3 = pos.length / 3; for (let i = 0; i <= NA; i++) { const th = TH0 + (TH1 - TH0) * i / NA; [DAM_R, DAM_R - T(DAM_H)].forEach((R) => { pos.push(Math.sin(th) * R, BED + DAM_H, DAM_C - Math.cos(th) * R); uv.push(i / NA, 1); }); }
    for (let i = 0; i < NA; i++) { const a = b3 + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, []);
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d")!; g.fillStyle = "#ddd5c7"; g.fillRect(0, 0, 1024, 256);
    const r = mulberry32(9); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,80,70" : "255,255,255"},${r() * 0.05})`; g.fillRect(r() * 1024, r() * 256, 2 + r() * 30, 1 + r() * 4); }
    g.strokeStyle = "rgba(120,110,95,0.35)"; g.lineWidth = 2; for (let i = 1; i < 30; i++) { g.beginPath(); g.moveTo(i * 1024 / 30, 0); g.lineTo(i * 1024 / 30, 256); g.stroke(); }
    const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "rgba(80,60,40,0.25)"); gr.addColorStop(0.3, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  if (o <= 0) return null;
  return <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial map={tex} roughness={0.8} side={THREE.DoubleSide} transparent={o < 1} opacity={o} /></mesh>;
};
