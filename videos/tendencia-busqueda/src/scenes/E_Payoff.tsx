import * as THREE from "three";
import React, { useMemo } from "react";
import { Cam, Phone, roundedBox, roundedPlane, Bokeh, Dust, Floor } from "../lib/three";
import { clamp, easeInOut, easeOut, lerp, prog, springA, PAL } from "../lib/core";
import { brandCard, dotTex, resultsScreen } from "../lib/textures";
import { EV, SC } from "../lib/timeline";
import { PHONE_Y, phoneD } from "./D_Razon";
const RY0 = phoneD(SC.D.duracion).ry;

const P = EV.PING - SC.E.inicio;
const Q = "tu marca";
export const camE = (f: number): Cam => {
  const back = prog(f, 0, 44, easeInOut), o = 0.12 * Math.sin(f * 0.012);
  const r = lerp(2.55, 9.0, back);
  return { pos: [Math.sin(o) * r, lerp(PHONE_Y + 0.05, 2.3, back), Math.cos(o) * r], look: [0, lerp(PHONE_Y, 2.12, back), 0], fov: lerp(44, 40, back), roll: 0.02 * Math.sin(f * 0.02) };
};
export const SceneE: React.FC<{ f: number }> = ({ f }) => {
  const typed = Q.slice(0, Math.floor(clamp((f - 8) / 2.2, 0, Q.length)));
  const scr = useMemo(() => resultsScreen(typed), [typed]);
  const bc = useMemo(() => brandCard(), []);
  const cardG = useMemo(() => roundedPlane(1.2, 2.0, 0.12), []);
  const frame = useMemo(() => roundedBox(1.32, 2.12, 0.06, 0.16, 0.02), []);
  const t = f - P, s = springA(t, 0.22, 0.5);
  const ringGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const n = 120, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + f * 0.02, rr = 1.75 + 0.08 * Math.sin(i * 7.3 + f * 0.1), k = clamp(s);
    const x = Math.cos(a) * rr * k, z = Math.sin(a) * rr * k, y = PHONE_Y + 0.15 + Math.sin(a * 2 + f * 0.03) * 0.12;
    pos[i * 3] = x; pos[i * 3 + 1] = y + z * 0.22; pos[i * 3 + 2] = z * 0.6 + 0.5;
  }
  ringGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return (
    <group>
      <Floor />
      <Bokeh frame={f} seed={17} z={-7} colors={[PAL.gold, PAL.violet, PAL.coral]} />
      <Dust frame={f} center={[0, 1.6, 1]} spread={6} />
      <Phone screen={scr} glow={t > 0 ? lerp(0.9, 0.45, clamp(t / 12)) : 0.9} position={[0, PHONE_Y, 0]} rotation={[0, lerp(RY0, 0.0, prog(f, 0, 40, easeInOut)), 0]} />
      {t >= 0 && <group position={[0, lerp(PHONE_Y, PHONE_Y + 0.15, s), lerp(0.1, 1.35, s)]} rotation={[0, (1 - clamp(s)) * Math.PI * 1.5 + 0.08 * Math.sin(f * 0.04), 0]} scale={Math.max(0.001, lerp(0.4, 1, s))}>
        <mesh geometry={frame} position={[0, 0, -0.04]} castShadow><meshPhysicalMaterial color={PAL.gold} metalness={1} roughness={0.2} emissive="#7a4d00" emissiveIntensity={0.4} /></mesh>
        <mesh geometry={cardG}><meshBasicMaterial map={bc} toneMapped={false} side={THREE.DoubleSide} /></mesh>
        <pointLight position={[0, 0, 1]} intensity={14} color={PAL.gold} distance={5} />
      </group>}
      {t >= 0 && <points geometry={ringGeo}><pointsMaterial map={dotTex()} size={0.09} color={PAL.gold} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} /></points>}
    </group>
  );
};
