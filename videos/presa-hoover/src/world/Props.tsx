import * as THREE from "three";
import React, { useMemo } from "react";
import { mulberry32, clamp } from "../lib/core";

const M = {
  yellow: new THREE.MeshStandardMaterial({ color: "#f2b632", roughness: 0.5, metalness: 0.1 }),
  dark: new THREE.MeshStandardMaterial({ color: "#26231f", roughness: 0.8 }),
  steel: new THREE.MeshStandardMaterial({ color: "#8d8f93", roughness: 0.4, metalness: 0.7 }),
  wood: new THREE.MeshStandardMaterial({ color: "#8a5f3a", roughness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: "#c2402e", roughness: 0.6 }),
  skin: new THREE.MeshStandardMaterial({ color: "#c98d63", roughness: 0.7 }),
  denim: new THREE.MeshStandardMaterial({ color: "#3a4e6b", roughness: 0.9 }),
  shirt: new THREE.MeshStandardMaterial({ color: "#c76a3a", roughness: 0.9 }),
};

/** Camión volteo de los años 30 (low-poly). dump: 0..1 inclinación de la caja */
export const Truck: React.FC<{ dump?: number; color?: string } & JSX.IntrinsicElements["group"]> = ({ dump = 0, color = "#b8402e", ...p }) => {
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.55 }), [color]);
  return (
    <group {...p}>
      <mesh position={[0, 0.32, 0]} material={M.dark} castShadow><boxGeometry args={[0.55, 0.12, 1.5]} /></mesh>
      <mesh position={[0, 0.58, 0.5]} material={body} castShadow><boxGeometry args={[0.5, 0.42, 0.4]} /></mesh>
      <mesh position={[0, 0.5, 0.82]} material={body} castShadow><boxGeometry args={[0.42, 0.26, 0.3]} /></mesh>
      <group position={[0, 0.4, -0.72]} rotation={[-dump * 0.9, 0, 0]}>
        <mesh position={[0, 0.25, 0.5]} material={M.steel} castShadow><boxGeometry args={[0.56, 0.42, 0.95]} /></mesh>
        {dump < 0.5 && <mesh position={[0, 0.5, 0.5]}><boxGeometry args={[0.5, 0.12, 0.85]} /><meshStandardMaterial color="#8c6a4f" roughness={1} /></mesh>}
      </group>
      {[[-0.3, 0.55], [0.3, 0.55], [-0.3, -0.45], [0.3, -0.45]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.2, z]} rotation={[0, 0, Math.PI / 2]} material={M.dark}><cylinderGeometry args={[0.2, 0.2, 0.12, 14]} /></mesh>))}
    </group>
  );
};

/** Jumbo: torre de taladros sobre camión */
export const Jumbo: React.FC<JSX.IntrinsicElements["group"] & { drill?: number }> = ({ drill = 0, ...p }) => (
  <group {...p}>
    <Truck color="#5b6f3a" scale={0.9} />
    {[0, 1, 2].map((lv) => (
      <group key={lv} position={[0, 0.8 + lv * 0.36, 0.05]}>
        <mesh material={M.wood} castShadow><boxGeometry args={[1.25, 0.05, 1.0]} /></mesh>
        {[-0.45, -0.15, 0.15, 0.45].map((x, k) => (
          <mesh key={k} material={M.steel} position={[x, 0.08, 0.55 + drill * 0.25 + Math.sin(k + lv) * 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 0.9, 6]} /></mesh>))}
        {[-0.6, 0.6].map((x, k) => <mesh key={k} material={M.steel} position={[x, -0.16, -0.4]}><boxGeometry args={[0.04, 0.36, 0.04]} /></mesh>)}
      </group>))}
    {[[-0.4, 1.95], [0.1, 1.6], [0.4, 1.23]].map(([x, y], i) => <Worker key={i} position={[x, y - 0.16, 0.0]} scale={0.95} />)}
  </group>
);

export const Worker: React.FC<JSX.IntrinsicElements["group"]> = (p) => (
  <group {...p}>
    <mesh position={[0, 0.06, 0]} material={M.denim}><boxGeometry args={[0.08, 0.12, 0.06]} /></mesh>
    <mesh position={[0, 0.16, 0]} material={M.shirt} castShadow><boxGeometry args={[0.1, 0.1, 0.07]} /></mesh>
    <mesh position={[0, 0.24, 0]} material={M.skin}><sphereGeometry args={[0.035, 10, 8]} /></mesh>
    <mesh position={[0, 0.268, 0]} material={M.yellow}><sphereGeometry args={[0.04, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
  </group>
);

/** Edificio de 5 pisos para escala (15 m = 1.5 u) */
export const Building: React.FC<JSX.IntrinsicElements["group"]> = (p) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d")!;
    g.fillStyle = "#efe6d4"; g.fillRect(0, 0, 256, 512);
    for (let f = 0; f < 5; f++) for (let w = 0; w < 4; w++) { g.fillStyle = "#33465f"; g.fillRect(22 + w * 58, 30 + f * 96, 40, 62); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(22 + w * 58, 30 + f * 96, 40, 12); }
    g.fillStyle = "#b9ad97"; for (let f = 1; f < 5; f++) g.fillRect(0, f * 96 + 8, 256, 6);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group {...p}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow><boxGeometry args={[0.82, 1.5, 0.6]} /><meshStandardMaterial map={tex} roughness={0.7} /></mesh>
      <mesh position={[0, 1.52, 0]}><boxGeometry args={[0.86, 0.04, 0.64]} /><meshStandardMaterial color="#cfc3ad" /></mesh>
    </group>
  );
};

/** Rocas/escombros con física analítica. t = frames desde el evento */
export const Debris: React.FC<{ t: number; n?: number; origin: THREE.Vector3; dir: THREE.Vector3; spread?: number; size?: number; seed?: number; g?: number; floorY?: number; color?: string }> = ({ t, n = 70, origin, dir, spread = 0.6, size = 0.08, seed = 4, g = 0.004, floorY = -99, color = "#7b5236" }) => {
  const items = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => ({ v: new THREE.Vector3(dir.x + (r() - 0.5) * spread, dir.y + (r() - 0.3) * spread, dir.z + (r() - 0.5) * spread).multiplyScalar(0.05 + r() * 0.09), s: size * (0.4 + r()), w: [r() * 0.3, r() * 0.3] })); }, [n, seed]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }), [color]);
  const geo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  if (t < 0) return null;
  return <>{items.map((it, i) => {
    const k = 0.05, e = (1 - Math.exp(-k * t)) / k; let y = origin.y + it.v.y * e - 0.5 * g * t * t; const land = y < floorY; if (land) y = floorY + it.s * 0.5;
    return <mesh key={i} geometry={geo} material={mat} castShadow position={[origin.x + it.v.x * e, y, origin.z + it.v.z * e]} rotation={land ? [it.w[0] * 20, it.w[1] * 20, 0] : [it.w[0] * t, it.w[1] * t, 0]} scale={it.s} />;
  })}</>;
};
