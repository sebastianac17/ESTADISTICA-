import * as THREE from "three";
import React, { useMemo } from "react";
import { Cam, roundedBox, Bokeh, Dust, Floor } from "../lib/three";
import { clamp, easeInOut, easeOut, lerp, prog, springA, PAL } from "../lib/core";
import { gradTex, labelTex } from "../lib/textures";
import { EV, SC } from "../lib/timeline";

const B49 = EV.BAR49 - SC.C.inicio, B41 = EV.BAR41 - SC.C.inicio;
const H49 = 2.45, H41 = 2.05, X49 = 0.62, X41 = -0.62;
const h49 = (f: number) => H49 * springA(f - B49, 0.2, 0.55);
const h41 = (f: number) => H41 * springA(f - B41, 0.2, 0.55);
const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t)) as [number, number, number];

export const camC = (f: number): Cam => {
  const h = h49(f);
  const p1 = { pos: [X49 + 1.4 - f * 0.004, 0.7, 4.6], look: [X49, 0.75, 0] };
  const p2 = { pos: [X49 + 1.0, 0.6 + h * 0.85, 5.6], look: [X49 * 0.7, h + 0.3, 0] };
  const o = (f - B41) * 0.003;
  const p3 = { pos: [Math.sin(o) * 8.6, 2.6, Math.cos(o) * 8.6], look: [0, 2.35, 0] };
  const t12 = prog(f, B49 - 4, B49 + 26, easeInOut), t23 = prog(f, B41 - 16, B41 + 22, easeInOut);
  const D = SC.C.duracion, push = prog(f, D - 22, D, (t) => t * t);
  let pos = mix3(mix3(p1.pos, p2.pos, t12), p3.pos, t23), look = mix3(mix3(p1.look, p2.look, t12), p3.look, t23);
  pos = mix3(pos, [0, 2.4, 4.0], push);
  const t = f - B49, s1 = t >= 0 ? 0.035 * Math.exp(-t / 6) : 0, t2 = f - B41, s2 = t2 >= 0 ? 0.03 * Math.exp(-t2 / 6) : 0;
  return { pos, look, fov: lerp(38, 52, push), roll: lerp(0.05, -0.02, t23), shake: s1 + s2 };
};

const Bar: React.FC<{ x: number; h: number; tex: THREE.Texture; glow: string; label: string; year: string; vis: number }> = ({ x, h, tex, glow, label, year, vis }) => {
  const cap = useMemo(() => roundedBox(0.92, 0.09, 0.92, 0.1, 0.03), []);
  const plate = useMemo(() => roundedBox(1.15, 0.07, 1.15, 0.14, 0.025), []);
  const hh = Math.max(0.001, h);
  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={plate} position={[0, 0.035, 0]} receiveShadow castShadow><meshPhysicalMaterial color="#e6e2f0" metalness={1} roughness={0.2} /></mesh>
      <mesh position={[0, 0.07 + hh / 2, 0]} scale={[1, hh, 1]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 1, 0.82]} />
        <meshPhysicalMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.25} roughness={0.22} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>
      <mesh geometry={cap} position={[0, 0.07 + hh + 0.045, 0]} castShadow><meshPhysicalMaterial color="#f1edf9" metalness={1} roughness={0.12} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}><ringGeometry args={[0.62, 0.9, 64]} /><meshBasicMaterial color={glow} transparent opacity={0.35 * vis} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <mesh position={[0, 0.07 + hh + 0.5, 0.1]} scale={vis}><planeGeometry args={[1.7, 0.53]} /><meshBasicMaterial map={labelTex(label, 230, PAL.white)} transparent toneMapped={false} depthWrite={false} /></mesh>
      {hh > 0.5 && <mesh position={[0, 0.07 + hh - 0.32, 0.416]}><planeGeometry args={[0.78, 0.244]} /><meshBasicMaterial map={labelTex(year, 200, "#ffffff", 800)} transparent toneMapped={false} depthWrite={false} /></mesh>}
    </group>
  );
};

export const SceneC: React.FC<{ f: number }> = ({ f }) => {
  const t49 = useMemo(() => gradTex(PAL.coral, PAL.violet), []);
  const t41 = useMemo(() => gradTex("#6f62b8", "#2a2350"), []);
  const a = h49(f), b = h41(f);
  const n49 = Math.round(49 * clamp(a / H49)), n41 = Math.round(41 * clamp(b / H41));
  const plus = prog(f, B41 + 26, B41 + 40, easeOut);
  return (
    <group>
      <Floor />
      <Bokeh frame={f} seed={7} z={-7} />
      <Dust frame={f} center={[0, 1.5, 1]} spread={6} />
      <Bar x={X49} h={a} tex={t49} glow={PAL.coral} label={`${n49}%`} year="2026" vis={prog(f, B49, B49 + 8)} />
      <Bar x={X41} h={b} tex={t41} glow="#8f84ff" label={`${n41}%`} year="2024" vis={prog(f, B41, B41 + 8)} />
      {plus > 0 && <mesh position={[X49, 0.07 + H49 * 0.78 + (1 - plus) * -0.3, 0.75]} scale={plus}>
        <planeGeometry args={[1.25, 0.39]} /><meshBasicMaterial map={labelTex("+8 pts", 170, PAL.gold)} transparent toneMapped={false} depthWrite={false} />
      </mesh>}
    </group>
  );
};
