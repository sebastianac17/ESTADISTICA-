import * as THREE from "three";
import React, { useMemo } from "react";
import { Cam, roundedBox, Bokeh, Dust } from "../lib/three";
import { clamp, easeIn, easeInOut, easeOut, lerp, mulberry32, prog, PAL } from "../lib/core";
import { searchText } from "../lib/textures";
import { EV, SC } from "../lib/timeline";

const QUERY = "dónde comprar tenis";
const C = EV.CRACK - SC.A.inicio; // frame local del crack

const lupaPos = (f: number): [number, number, number] => {
  const l = prog(f, 20, C, easeIn);
  return [lerp(0.6, 0.28, l), lerp(-0.5, 0.25, l) + Math.sin(f * 0.08) * 0.05 * (1 - l), lerp(1.1, 0.42, l)];
};
const ORIGIN = lupaPos(C);

export const camA = (f: number): Cam => {
  const d = prog(f, 0, C, easeOut), push = prog(f, 70, SC.A.duracion, easeIn);
  const t = f - C, shake = t >= 0 ? 0.06 * Math.exp(-t / 7) : 0;
  return {
    pos: [lerp(0.25, 0.1, d) + push * (ORIGIN[0] - 0.2) * 0.6, lerp(0.25, 0.15, d), lerp(8.3, 7.4, d) - push * 4.2],
    look: [0.15 + push * 0.2, 0.42 - push * 0.1, 0], fov: 36 + push * 16, roll: -0.03 + push * 0.08, shake,
  };
};

export const SceneA: React.FC<{ f: number }> = ({ f }) => {
  const bar = useMemo(() => roundedBox(2.12, 0.42, 0.16, 0.21, 0.04), []);
  const typed = QUERY.slice(0, Math.floor(clamp((f - 4) / 1.4, 0, QUERY.length)));
  const txt = useMemo(() => searchText(typed, Math.floor(f / 8) % 2 === 0 || f < 32), [typed, Math.floor(f / 8) % 2 === 0 || f < 32]);
  const shards = useMemo(() => {
    const r = mulberry32(42);
    return Array.from({ length: 64 }, () => {
      const s = new THREE.Shape(); const k = 0.05 + r() * 0.12;
      s.moveTo(0, 0); s.lineTo(k * (0.6 + r()), k * (r() - 0.3)); s.lineTo(k * (r() - 0.2), k * (0.7 + r())); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.center();
      const a = r() * Math.PI * 2, rad = r() * 0.36, sp = 0.05 + r() * 0.13;
      return { g, off: [Math.cos(a) * rad, Math.sin(a) * rad], v: [Math.cos(a) * sp, Math.sin(a) * sp + 0.02, 0.03 + r() * 0.16], w: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 0.3] };
    });
  }, []);
  const lp = lupaPos(Math.min(f, C));
  const t = f - C; const broken = t >= 0;
  // lupa: tras el impacto retrocede y cae girando
  const fall = broken ? 0.5 * 0.0016 * t * t : 0;
  const lupa: [number, number, number] = broken ? [lp[0] + t * 0.012, lp[1] - fall + 0.06 * (1 - Math.exp(-t / 4)), lp[2] - t * 0.01] : lp;
  const barKick = broken ? Math.exp(-t / 6) * Math.sin(t * 0.9) * 0.06 : 0;
  const glassMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#d8ecff", metalness: 0.1, roughness: 0.04, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, envMapIntensity: 2.2 }), []);
  return (
    <group>
      <Bokeh frame={f} seed={3} />
      <Dust frame={f} center={[0, 0.4, 2]} spread={5} />
      {/* barra de búsqueda */}
      <group position={[0, 0.62 + Math.sin(f * 0.05) * 0.03, -barKick]} rotation={[-0.06 + barKick, -0.12 + Math.sin(f * 0.03) * 0.03, barKick * 0.5]}>
        <mesh geometry={bar} castShadow><meshPhysicalMaterial color="#f6f4ff" roughness={0.28} clearcoat={1} clearcoatRoughness={0.08} sheen={0.4} sheenColor={PAL.violet} /></mesh>
        <mesh position={[0, 0, 0.085]}><planeGeometry args={[1.98, 0.33]} /><meshBasicMaterial map={txt} transparent toneMapped={false} /></mesh>
        <mesh position={[0, 0, -0.09]}><planeGeometry args={[2.5, 0.75]} /><meshBasicMaterial color={PAL.violet} transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      </group>
      {/* lupa cromada */}
      <group position={lupa} rotation={[0.25 + (broken ? t * 0.06 : 0), -0.5 + f * 0.012, -0.65 + (broken ? t * 0.05 : 0)]} scale={0.95}>
        <mesh castShadow><torusGeometry args={[0.42, 0.075, 32, 96]} /><meshPhysicalMaterial color="#eeeaf6" metalness={1} roughness={0.12} clearcoat={1} /></mesh>
        <mesh position={[0, -0.86, 0]} castShadow><cylinderGeometry args={[0.07, 0.085, 0.82, 32]} /><meshPhysicalMaterial color="#17142a" roughness={0.3} clearcoat={0.8} /></mesh>
        <mesh position={[0, -0.47, 0]}><cylinderGeometry args={[0.095, 0.095, 0.1, 32]} /><meshPhysicalMaterial color="#eeeaf6" metalness={1} roughness={0.15} /></mesh>
        {!broken && <mesh material={glassMat}><circleGeometry args={[0.4, 64]} /></mesh>}
        {!broken && f > C - 6 && <mesh position={[0, 0, 0.01]}><circleGeometry args={[0.4 * prog(f, C - 6, C), 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.5 * prog(f, C - 6, C)} blending={THREE.AdditiveBlending} /></mesh>}
      </group>
      {/* fragmentos de cristal */}
      {broken && shards.map((s, i) => {
        const k = 0.07, e = (1 - Math.exp(-k * t)) / k;
        const p: [number, number, number] = [ORIGIN[0] + s.off[0] + s.v[0] * e, ORIGIN[1] + s.off[1] + s.v[1] * e - 0.5 * 0.0011 * t * t, ORIGIN[2] + s.v[2] * e];
        return <mesh key={i} geometry={s.g} material={glassMat} position={p} rotation={[s.w[0] * t, s.w[1] * t, s.w[2] * t]} />;
      })}
      {/* chispas del impacto */}
      {broken && t < 30 && <pointLight position={ORIGIN} intensity={40 * Math.exp(-t / 5)} color={PAL.cyan} distance={6} />}
    </group>
  );
};
