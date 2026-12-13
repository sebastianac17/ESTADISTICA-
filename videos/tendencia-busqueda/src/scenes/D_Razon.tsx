import * as THREE from "three";
import React, { useMemo } from "react";
import { Cam, Phone, roundedPlane, Bokeh, Dust, Floor } from "../lib/three";
import { easeIn, easeInOut, lerp, prog, springA, mulberry32, PAL } from "../lib/core";
import { cardTex } from "../lib/textures";
import { EV, SC } from "../lib/timeline";

export const S = EV.SLAM - SC.D.inicio;
export const PHONE_Y = 1.6;
export const phoneD = (f: number) => {
  const t = f - S;
  const y = t < 0 ? PHONE_Y + 7 * Math.pow(1 - prog(f, -10, S), 2) : PHONE_Y + Math.abs(Math.sin(t * 0.45)) * 0.18 * Math.exp(-t / 6);
  const settle = t < 0 ? 0 : springA(t, 0.25, 0.4);
  return { y, rx: lerp(0.45, 0, settle), rz: lerp(0.35, 0, settle), ry: lerp(-0.9, -0.32, settle) + (t > 0 ? t * 0.0035 : 0), squash: t >= 0 ? 1 - 0.06 * Math.exp(-t / 3) : 1 };
};
export const camD = (f: number): Cam => {
  const D = SC.D.duracion, push = prog(f, D - 28, D, easeInOut);
  const o = lerp(0.55, 0.15, prog(f, 0, D, easeInOut)) * (1 - push);
  const r = lerp(6.6, 2.55, push);
  const t = f - S, shake = t >= 0 ? 0.07 * Math.exp(-t / 6) : 0;
  return { pos: [Math.sin(o) * r, lerp(2.35, PHONE_Y + 0.05, push), Math.cos(o) * r], look: [0, lerp(1.95, PHONE_Y, push), 0], fov: lerp(38, 44, push), shake, roll: lerp(-0.04, 0, push) };
};
export const SceneD: React.FC<{ f: number }> = ({ f }) => {
  const p = phoneD(f);
  const geo = useMemo(() => roundedPlane(0.72, 1.28, 0.07), []);
  const fly = useMemo(() => { const r = mulberry32(11); return Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2 + r() * 0.4, y: (r() - 0.5) * 3, r: 3 + r() * 1.5, v: i % 6 })); }, []);
  const t = f - S;
  const screen = cardTex(1);
  return (
    <group>
      <Floor />
      <Bokeh frame={f} seed={13} z={-7} />
      <Dust frame={f} center={[0, 1.5, 1]} spread={6} />
      <Phone screen={screen} position={[0, p.y, 0]} rotation={[p.rx, p.ry, p.rz]} scale={[1, p.squash, 1]}>
        <mesh position={[-0.68 + 1.36 * ((f % 90) / 90) / 2, -1.43, 0.09]}><planeGeometry args={[1.36 * ((f % 90) / 90), 0.025]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
      </Phone>
      {t >= 0 && t < 40 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.4 + t * 0.12, 0.5 + t * 0.14, 96]} /><meshBasicMaterial color={PAL.cyan} transparent opacity={0.6 * Math.exp(-t / 10)} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>}
      {fly.map((c, i) => {
        const k = prog(f, 26 + i * 5, 58 + i * 5, easeIn); if (k <= 0 || k >= 1) return null;
        const pos: [number, number, number] = [Math.sin(c.a) * c.r * (1 - k), lerp(PHONE_Y + c.y, PHONE_Y, k), Math.cos(c.a) * c.r * (1 - k) + 0.1 * k];
        return <mesh key={i} geometry={geo} position={pos} rotation={[0, (1 - k) * c.a, 0]} scale={1 - 0.7 * k}>
          <meshPhysicalMaterial map={cardTex(c.v)} emissiveMap={cardTex(c.v)} emissive="#ffffff" emissiveIntensity={0.5} side={THREE.DoubleSide} clearcoat={1} roughness={0.25} />
        </mesh>;
      })}
      {t >= 0 && t < 26 && <pointLight position={[0, 0.3, 1]} intensity={30 * Math.exp(-t / 6)} color={PAL.cyan} distance={6} />}
    </group>
  );
};
