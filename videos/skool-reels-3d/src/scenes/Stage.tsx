import React, { useMemo } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { tex } from "../lib/textures";
import { mulberry32 } from "../lib/core";
import { K } from "./Kit";

/**
 * Escenario de estudio "premium" (v3 de calidad):
 * - piso espejo real (Reflector: segunda cámara con plano de recorte oblicuo, sin fantasmas)
 * - velo con rejilla neón que funde el piso con el fondo
 * - sombra de contacto suave, haces de luz volumétricos, bokeh lejano y polvo en suspensión
 */
export const FY = -1.55;

const floorVeil = () => tex("veil3", 1024, 1024, (g, w, h) => {
  const cx = w / 2, cy = h / 2;
  const r = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
  r.addColorStop(0, "rgba(8,10,30,0.45)"); r.addColorStop(0.35, "rgba(9,11,32,0.62)"); r.addColorStop(0.75, "rgba(9,10,30,0.9)"); r.addColorStop(1, "rgba(9,10,30,0)");
  g.fillStyle = r; g.fillRect(0, 0, w, h);
  // rejilla fina azul que se apaga hacia el borde
  g.save(); g.beginPath(); g.arc(cx, cy, w * 0.46, 0, 7); g.clip();
  const step = 46; g.lineWidth = 2;
  for (let x = cx % step; x < w; x += step) { const a = 0.16 * (1 - Math.abs(x - cx) / (w / 2)); g.strokeStyle = `rgba(80,130,255,${a})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = cy % step; y < h; y += step) { const a = 0.16 * (1 - Math.abs(y - cy) / (h / 2)); g.strokeStyle = `rgba(80,130,255,${a})`; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.restore();
  // anillo de luz bajo el objeto
  g.strokeStyle = "rgba(110,150,255,0.35)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, w * 0.12, 0, 7); g.stroke();
});
const contactTex = () => tex("contact3", 256, 256, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(0,0,0,0.75)"); r.addColorStop(0.5, "rgba(0,0,0,0.35)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
const beamTex = () => tex("beam3", 64, 256, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "rgba(255,255,255,0.9)"); l.addColorStop(0.5, "rgba(255,255,255,0.25)"); l.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = l; g.fillRect(0, 0, w, h);
});
export const bokehTex = () => tex("bokeh3", 128, 128, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, "rgba(255,255,255,0.55)"); r.addColorStop(0.72, "rgba(255,255,255,0.7)"); r.addColorStop(0.86, "rgba(255,255,255,0.95)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
const dotTex = () => tex("dot3", 64, 64, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.4, "rgba(255,255,255,0.5)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});

const Mirror: React.FC = () => {
  const m = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(40, 40), { textureWidth: 720, textureHeight: 1280, color: new THREE.Color("#5a5f86"), clipBias: 0.003 });
    r.rotation.x = -Math.PI / 2; r.position.y = FY - 0.002; return r;
  }, []);
  return <primitive object={m} />;
};

const BOKEH = (() => { const r = mulberry32(77); const cols = ["#3d6bff", "#8a4dff", "#39d0ff", "#ff4fa8", "#5a7bff"];
  return Array.from({ length: 26 }, () => ({ x: (r() - 0.5) * 11, y: -0.6 + r() * 5, z: -6 - r() * 6, s: 0.14 + r() * 0.42, o: 0.05 + r() * 0.13, c: cols[Math.floor(r() * cols.length)], ph: r() * 6.28, sp: 0.05 + r() * 0.12 })); })();
const DUST = (() => { const r = mulberry32(91); return Array.from({ length: 140 }, () => [(r() - 0.5) * 7, FY + r() * 5, (r() - 0.5) * 5 - 0.5, r() * 6.28, 0.02 + r() * 0.05]); })();

export const Stage: React.FC<{ t: number; accent?: string; beams?: boolean }> = ({ t, accent = K.blue, beams = true }) => {
  const dustGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const pos = new Float32Array(DUST.length * 3);
  DUST.forEach(([x, y, z, ph, v], i) => { pos[i * 3] = x + Math.sin(t * 0.3 + ph) * 0.25; pos[i * 3 + 1] = FY + ((y - FY + t * v * 4) % 5); pos[i * 3 + 2] = z + Math.cos(t * 0.25 + ph) * 0.2; });
  dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return <>
    <Mirror />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FY + 0.003, 0]}><planeGeometry args={[18, 18]} /><meshBasicMaterial map={floorVeil()} transparent depthWrite={false} toneMapped={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FY + 0.006, 0.1]}><planeGeometry args={[3.2, 2.2]} /><meshBasicMaterial map={contactTex()} transparent depthWrite={false} /></mesh>
    {beams && [[-1.9, accent, 0.05, 0.15], [1.7, "#8a4dff", 0.045, -0.12], [0.2, "#39d0ff", 0.03, 0.02]].map(([x, c, o, rz], i) =>
      <mesh key={i} position={[x as number + Math.sin(t * 0.3 + i) * 0.15, 2.4, -2.4]} rotation={[0, 0, (rz as number) + Math.sin(t * 0.25 + i * 2) * 0.04]}>
        <cylinderGeometry args={[0.08, 1.5, 8.5, 32, 1, true]} />
        <meshBasicMaterial map={beamTex()} color={c as string} transparent opacity={(o as number) * (0.85 + 0.15 * Math.sin(t * 1.3 + i))} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>)}
    {BOKEH.map((b, i) => <sprite key={i} position={[b.x + Math.sin(t * b.sp + b.ph) * 0.4, b.y + Math.cos(t * b.sp * 0.8 + b.ph) * 0.3, b.z]} scale={[b.s, b.s, 1]}>
      <spriteMaterial map={bokehTex()} color={b.c} transparent opacity={b.o * (0.75 + 0.25 * Math.sin(t * 0.9 + b.ph))} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>)}
    <points geometry={dustGeo}><pointsMaterial map={dotTex()} size={0.035} sizeAttenuation transparent opacity={0.55} color="#bcd0ff" depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points>
  </>;
};
