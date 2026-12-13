import * as THREE from "three";
import React, { useMemo } from "react";
import { Cam, roundedPlane, Bokeh, Dust } from "../lib/three";
import { easeIn, easeOut, lerp, prog, springA, PAL } from "../lib/core";
import { cardTex } from "../lib/textures";
import { SC } from "../lib/timeline";

const N = 30, R = 2.35;
const card = (i: number, f: number) => {
  const a = i * 0.64 + f * 0.016, y = (i - N / 2) * 0.3 + f * 0.012;
  return { a, y };
};
export const camB = (f: number): Cam => {
  const D = SC.B.duracion, push = prog(f, D - 26, D, easeIn), o = -0.35 + f * 0.005, rise = -1.6 + f * 0.032;
  const r = lerp(7.2, 7.2 - 3.6, push);
  return { pos: [Math.sin(o) * r, rise + 0.2, Math.cos(o) * r], look: [0, rise + 0.75, 0], fov: lerp(40, 54, push), roll: 0.08 * Math.sin(f * 0.02) - 0.05 };
};
export const SceneB: React.FC<{ f: number }> = ({ f }) => {
  const geo = useMemo(() => roundedPlane(0.9, 1.6, 0.09), []);
  const mats = useMemo(() => Array.from({ length: 6 }, (_, v) => new THREE.MeshPhysicalMaterial({ map: cardTex(v), emissiveMap: cardTex(v), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.55, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide })), []);
  return (
    <group>
      <Bokeh frame={f} seed={5} n={44} />
      <Dust frame={f} center={[0, f * 0.03 - 1, 0]} spread={8} n={180} />
      <pointLight position={[0, f * 0.03 - 1, 0]} intensity={30} color={PAL.violet} />
      <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 30, 12]} /><meshBasicMaterial color={PAL.cyan} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      {Array.from({ length: N }, (_, i) => {
        const { a, y } = card(i, f); const s = springA(f - i * 1.1, 0.3, 0.45); const rr = R + (1 - Math.min(1, s)) * 6;
        return <mesh key={i} geometry={geo} material={mats[i % 6]} position={[Math.sin(a) * rr, y, Math.cos(a) * rr]} rotation={[0, a, 0.04 * Math.sin(i)]} scale={Math.max(0.001, s)} />;
      })}
    </group>
  );
};
