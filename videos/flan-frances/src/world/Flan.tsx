import React, { useMemo } from "react";
import * as THREE from "three";
import { crustTex, crustBump, topTex, topBump, sectionTex } from "./textures";
import { mulberry32 } from "../lib/core";

const TAU = Math.PI * 2;
/** curva en arco (ángulo θ según la convención de CylinderGeometry: x = r·sinθ, z = r·cosθ) */
export class Arc extends THREE.Curve<THREE.Vector3> {
  constructor(public r: number, public y: number, public a0: number, public da: number) { super(); }
  getPoint(u: number, o = new THREE.Vector3()) { const a = this.a0 + this.da * u; return o.set(this.r * Math.sin(a), this.y, this.r * Math.cos(a)); }
}

export type FlanP = { th0?: number; th?: number; R?: number; H?: number; fill?: number; brown?: number; crustK?: number; seed?: number; cast?: boolean };
/**
 * Flan pâtissier procedural: costra de masa quebrada, crema con superficie caramelizada,
 * y caras de corte cuando el sector no es completo (porción / flan cortado).
 */
export const Flan: React.FC<FlanP> = ({ th0 = 0, th = TAU, R = 1, H = 0.5, fill = 1, brown = 1, crustK = 1, seed = 1, cast = true }) => {
  const full = th > TAU - 1e-3;
  const g = useMemo(() => {
    const wall = new THREE.CylinderGeometry(R, R * 0.975, 1, 128, 1, true, th0, th); wall.translate(0, 0.5, 0);
    const base = new THREE.CylinderGeometry(R * 0.975, R * 0.97, 0.06, 128, 1, false, th0, th); base.translate(0, 0.03, 0);
    const rim = new THREE.TubeGeometry(new Arc(R - 0.035, 0, th0, th), 160, 0.048, 10, full);
    // superficie abombada con pequeñas burbujas
    const top = new THREE.CircleGeometry(R - 0.04, 128, th0 - Math.PI / 2, th); top.rotateX(-Math.PI / 2);
    const pos = top.attributes.position, rnd = mulberry32(seed * 31);
    const bumps = Array.from({ length: 14 }, () => [(rnd() - 0.5) * 1.6 * R, (rnd() - 0.5) * 1.6 * R, 0.1 + rnd() * 0.2]);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), rr = Math.hypot(x, z) / R;
      let y = 0.035 * (1 - rr * rr) + 0.01 * Math.sin(x * 9 + seed) * Math.cos(z * 7);
      bumps.forEach(([bx, bz, s]) => { y += 0.018 * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (s * s * 0.1)); });
      pos.setY(i, y * Math.min(1, (1 - rr) * 12));
    }
    top.computeVertexNormals();
    const sec = new THREE.PlaneGeometry(R, 1, 1, 1); sec.translate(R / 2, 0.5, 0);
    return { wall, base, rim, top, sec };
  }, [th0, th, R, full, seed]);
  const m = useMemo(() => ({
    crust: new THREE.MeshStandardMaterial({ map: crustTex(), bumpMap: crustBump(), bumpScale: 1.6, roughness: 0.78, color: "#ffffff", side: THREE.DoubleSide }),
    pale: new THREE.MeshPhysicalMaterial({ map: topTex(false), roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, emissive: new THREE.Color("#4a3000"), emissiveIntensity: 0.25 }),
    burnt: new THREE.MeshPhysicalMaterial({ map: topTex(true), bumpMap: topBump(), bumpScale: 2.2, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.18, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    sec: new THREE.MeshPhysicalMaterial({ map: sectionTex(), roughness: 0.45, clearcoat: 0.25, side: THREE.DoubleSide, emissive: new THREE.Color("#5a3a00"), emissiveIntensity: 0.18 }),
  }), []);
  m.burnt.opacity = brown; m.burnt.visible = brown > 0.01;
  const wallH = Math.max(0.001, H * crustK);
  const topY = 0.06 + (H - 0.08) * fill;
  const phi = (a: number) => a - Math.PI / 2;
  return (
    <group>
      <mesh geometry={g.wall} material={m.crust} scale={[1, wallH, 1]} castShadow={cast} receiveShadow />
      <mesh geometry={g.base} material={m.crust} castShadow={cast} receiveShadow />
      <mesh geometry={g.rim} material={m.crust} position={[0, wallH, 0]} castShadow={cast} />
      {fill > 0.02 && <group position={[0, topY, 0]}>
        <mesh geometry={g.top} material={m.pale} receiveShadow />
        <mesh geometry={g.top} material={m.burnt} position={[0, 0.002, 0]} />
      </group>}
      {!full && fill > 0.98 && [th0, th0 + th].map((a, i) => (
        <mesh key={i} geometry={g.sec} material={m.sec} rotation={[0, phi(a), 0]} scale={[1, topY + 0.01, 1]} />
      ))}
    </group>
  );
};

/** plato de porcelana con filo dorado */
export const Plate: React.FC<{ r?: number; y?: number }> = ({ r = 1.55, y = 0 }) => {
  const g = useMemo(() => {
    const pts = [[0, 0], [r * 0.62, 0], [r * 0.66, 0.035], [r * 0.7, 0.05], [r * 0.95, 0.1], [r, 0.12], [r * 0.985, 0.135], [r * 0.93, 0.115], [r * 0.68, 0.07], [r * 0.6, 0.06], [0, 0.06]].map(([a, b]) => new THREE.Vector2(a, b));
    return { body: new THREE.LatheGeometry(pts, 96), rim: new THREE.TubeGeometry(new Arc(r * 0.99, 0.128, 0, TAU), 160, 0.012, 6, true) };
  }, [r]);
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={g.body} castShadow receiveShadow><meshPhysicalMaterial color="#f8f5f0" roughness={0.18} clearcoat={1} clearcoatRoughness={0.06} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={g.rim}><meshStandardMaterial color="#d9b35a" metalness={1} roughness={0.25} /></mesh>
    </group>
  );
};
