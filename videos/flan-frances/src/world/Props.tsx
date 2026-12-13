import React, { useMemo } from "react";
import * as THREE from "three";
import { glowTex, terracottaTex } from "./textures";
import { noise1, mulberry32 } from "../lib/core";

const V2 = (pts: number[][]) => pts.map(([a, b]) => new THREE.Vector2(a, b));
export const lathe = (pts: number[][], seg = 64) => new THREE.LatheGeometry(V2(pts), seg);

/** llama de vela/lámpara con luz puntual titilante (determinista) */
export const Flame: React.FC<{ t: number; pos: [number, number, number]; s?: number; I?: number; seed?: number; dist?: number }> = ({ t, pos, s = 1, I = 6, seed = 0, dist = 6 }) => {
  const f = 1 + noise1(t * 9 + seed, seed) * 0.12 + noise1(t * 23 + seed, seed + 3) * 0.06;
  const g = useMemo(() => { const x = lathe([[0, 0], [0.03, 0.02], [0.045, 0.06], [0.03, 0.12], [0, 0.17]], 16); return x; }, []);
  return (
    <group position={pos} scale={s}>
      <mesh geometry={g} scale={[1, f, 1]} rotation={[0, 0, noise1(t * 5, seed + 9) * 0.08]}><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
      <mesh geometry={g} scale={[0.5, f * 0.6, 0.5]} position={[0, 0.005, 0]}><meshBasicMaterial color="#fff6dc" toneMapped={false} /></mesh>
      <sprite scale={[0.55 * f, 0.55 * f, 1]} position={[0, 0.08, 0]}><spriteMaterial map={glowTex()} color="#ffaa44" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
      <pointLight color="#ffb35c" intensity={I * f} distance={dist} decay={1.6} position={[0, 0.12, 0]} />
    </group>
  );
};
export const Candle: React.FC<{ t: number; pos: [number, number, number]; h?: number; seed?: number }> = ({ t, pos, h = 0.45, seed = 0 }) => (
  <group position={pos}>
    <mesh position={[0, 0.03, 0]} castShadow><cylinderGeometry args={[0.13, 0.16, 0.06, 32]} /><meshStandardMaterial color="#8a6a3a" metalness={0.8} roughness={0.35} /></mesh>
    <mesh position={[0, 0.06 + h / 2, 0]} castShadow><cylinderGeometry args={[0.055, 0.06, h, 24]} /><meshStandardMaterial color="#f1e6cc" roughness={0.6} emissive="#ff9a3c" emissiveIntensity={0.08} /></mesh>
    <Flame t={t} pos={[0, 0.06 + h + 0.01, 0]} s={0.9} I={4} seed={seed} />
  </group>
);
/** huevo (elipsoide); half=1/-1 dibuja media cáscara */
export const Egg: React.FC<{ half?: 0 | 1 | -1 }> = ({ half = 0 }) => {
  const g = useMemo(() => { const pts: number[][] = []; const i0 = half === 1 ? 12 : 0, i1 = half === -1 ? 12 : 24;
    for (let i = i0; i <= i1; i++) { const a = (i / 24) * Math.PI; const y = -Math.cos(a); pts.push([Math.sin(a) * 0.075 * (1 - 0.18 * y) * (half && (i === i0 || i === i1) && i !== 0 && i !== 24 ? 1.02 : 1), y * 0.1 + (half && i % 2 && (i === i0 || i === i1) ? 0.01 : 0)]); }
    return lathe(pts, 32); }, [half]);
  return <mesh geometry={g} castShadow>
    <meshPhysicalMaterial color="#f2dcc0" roughness={0.55} clearcoat={0.2} side={THREE.DoubleSide} />
  </mesh>;
};
export const Bowl: React.FC<{ r?: number; fillCol?: string; fill?: number }> = ({ r = 0.55, fillCol = "#f3d98c", fill = 0 }) => {
  const g = useMemo(() => lathe([[0, 0], [r * 0.45, 0], [r * 0.5, 0.03], [r * 0.85, 0.16], [r, 0.33], [r * 1.04, 0.36], [r * 0.96, 0.36], [r * 0.82, 0.18], [r * 0.45, 0.05], [0, 0.05]], 64), [r]);
  return (
    <group>
      <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial map={terracottaTex()} roughness={0.75} side={THREE.DoubleSide} /></mesh>
      {fill > 0 && <mesh position={[0, 0.05 + fill * 0.24, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[r * (0.5 + fill * 0.42), 48]} /><meshPhysicalMaterial color={fillCol} roughness={0.25} clearcoat={0.8} /></mesh>}
    </group>
  );
};
export const Jug: React.FC<{ col?: string }> = ({ col = "#c9b49a" }) => {
  const g = useMemo(() => lathe([[0, 0], [0.16, 0], [0.2, 0.08], [0.21, 0.22], [0.15, 0.36], [0.09, 0.44], [0.11, 0.5], [0.1, 0.52], [0.08, 0.46], [0.13, 0.36], [0.18, 0.22], [0.17, 0.08], [0, 0.02]], 48), []);
  return <group><mesh geometry={g} castShadow><meshStandardMaterial color={col} roughness={0.7} side={THREE.DoubleSide} /></mesh>
    <mesh position={[-0.17, 0.3, 0]} rotation={[0, 0, 0.3]}><torusGeometry args={[0.08, 0.018, 8, 24, Math.PI * 1.2]} /><meshStandardMaterial color={col} roughness={0.7} /></mesh></group>;
};
/** chorro de líquido: cilindro entre dos puntos con ondulación */
export const Stream: React.FC<{ a: [number, number, number]; b: [number, number, number]; r?: number; col?: string; k?: number }> = ({ a, b, r = 0.025, col = "#fbf6ea", k = 1 }) => {
  if (k <= 0.01) return null;
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const d = B.clone().sub(A); const L = d.length() * k;
  const mid = A.clone().add(d.clone().normalize().multiplyScalar(L / 2)); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={mid} quaternion={q}><cylinderGeometry args={[r * 0.8, r, L, 16, 1]} /><meshPhysicalMaterial color={col} roughness={0.15} clearcoat={1} emissive={col} emissiveIntensity={0.12} /></mesh>;
};
/** partículas instanciadas analíticas: azúcar, harina, vapor */
export const Burst: React.FC<{ t: number; t0: number; n?: number; seed?: number; col?: string; size?: number; spd?: number; up?: number; g?: number; life?: number; origin?: [number, number, number]; floor?: number }> = ({ t, t0, n = 120, seed = 1, col = "#ffffff", size = 0.012, spd = 1.4, up = 1.2, g = 3.5, life = 1.4, origin = [0, 0, 0], floor = -99 }) => {
  const d = t - t0;
  const data = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => { const a = r() * Math.PI * 2, s = (0.3 + r()) * spd; return [Math.cos(a) * s, up * (0.4 + r()), Math.sin(a) * s, 0.5 + r()]; }); }, [n, seed, spd, up]);
  const ref = React.useRef<THREE.InstancedMesh>(null!);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    data.forEach(([vx, vy, vz, s], i) => {
      const k = 2.2, e = (1 - Math.exp(-k * d)) / k; let y = origin[1] + vy * e - 0.5 * g * d * d * 0.4; if (y < floor) y = floor;
      p.set(origin[0] + vx * e, y, origin[2] + vz * e); const fade = Math.max(0, 1 - d / life);
      sc.setScalar(size * s * fade); m.compose(p, q, sc); ref.current.setMatrixAt(i, m);
    }); ref.current.instanceMatrix.needsUpdate = true;
  });
  if (d < 0 || d > life) return null;
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><sphereGeometry args={[1, 6, 6]} /><meshStandardMaterial color={col} roughness={0.6} emissive={col} emissiveIntensity={0.25} /></instancedMesh>;
};
/** columna clásica acanalada */
export const Column: React.FC<{ h?: number; r?: number }> = ({ h = 4, r = 0.28 }) => {
  const g = useMemo(() => { const c = new THREE.CylinderGeometry(r, r * 1.08, h, 48, 1, false); const p = c.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.05 * Math.pow(Math.abs(Math.cos(a * 12)), 0.5); p.setX(i, x * k); p.setZ(i, z * k); } c.computeVertexNormals(); return c; }, [h, r]);
  const mat = <meshStandardMaterial color="#e8e0d0" roughness={0.6} />;
  return <group><mesh geometry={g} position={[0, h / 2, 0]} castShadow receiveShadow>{mat}</mesh>
    <mesh position={[0, h + 0.08, 0]} castShadow><boxGeometry args={[r * 3, 0.16, r * 3]} />{mat}</mesh>
    <mesh position={[0, 0.06, 0]}><boxGeometry args={[r * 3, 0.12, r * 3]} />{mat}</mesh></group>;
};
/** persona estilizada (cápsula + cabeza), balanceo leve */
export const Person: React.FC<{ t: number; col: string; seed: number; h?: number }> = ({ t, col, seed, h = 1.7 }) => {
  const sw = noise1(t * 0.8, seed) * 0.05;
  const skin = ["#e8c3a0", "#c68e62", "#8d5a3b", "#f1d2b6"][seed % 4];
  return <group rotation={[0, 0, sw]}>
    <mesh position={[0, h * 0.42, 0]} castShadow><capsuleGeometry args={[0.2, h * 0.5, 6, 16]} /><meshStandardMaterial color={col} roughness={0.8} /></mesh>
    <mesh position={[0, h * 0.86, 0]} castShadow><sphereGeometry args={[0.15, 20, 16]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>
    {seed % 3 === 0 && <mesh position={[0, h * 0.93, 0]}><cylinderGeometry args={[0.17, 0.19, 0.05, 20]} /><meshStandardMaterial color="#1d2340" roughness={0.7} /></mesh>}
  </group>;
};
export const Pot: React.FC<{ r?: number }> = ({ r = 0.32 }) => {
  const g = useMemo(() => lathe([[0, 0], [r * 0.95, 0], [r, 0.04], [r, r * 1.1], [r * 1.06, r * 1.14], [r * 0.98, r * 1.14], [r * 0.94, r * 1.08], [r * 0.94, 0.05], [0, 0.05]], 48), [r]);
  return <group>
    <mesh geometry={g} castShadow><meshStandardMaterial color="#c8743d" metalness={1} roughness={0.28} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, r * 0.9, r + 0.25]} rotation={[0, 0, 0]}><boxGeometry args={[0.05, 0.04, 0.5]} /><meshStandardMaterial color="#b0602c" metalness={1} roughness={0.3} /></mesh>
  </group>;
};
