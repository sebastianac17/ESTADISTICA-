import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { tex, glowTex } from "../lib/textures";
import { FONT, SERIF } from "../lib/fonts";
import TEMARIO from "../../temario.json";
export const MARCA: any = (TEMARIO as any).marca ?? { nombre: "TU MARCA", handle: "", colores: {} };

// Paleta de marca (misma línea gráfica: azul noche + oro + caramelo + crema)
export const P = { navy: "#16224a", navy2: "#22336b", gold: "#f3c766", caramel: "#e39a3b", cream: "#fff4dc", blue: "#3d7bff", cyan: "#58d0ff", white: "#f7f5f0", ink: "#0b0f1f", red: "#ff4d5e", green: "#3ddc97", ...(MARCA.colores ?? {}) };

const rb = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 4, r);
const gloss = (c: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15, ...o });
const metal = (c: string) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: 0.25 });
const glow = (c: string, i = 1.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, toneMapped: false });

/** textura de pantalla: texto y bloques dibujados en canvas */
export const screenTex = (kind: string, title = "") => tex("scr" + kind + title, 512, 1024, (g, w, h, r) => {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0f1838"); bg.addColorStop(1, "#070b1c"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = "left"; g.textBaseline = "middle";
  if (kind === "ad") {
    g.fillStyle = "#f3c766"; g.beginPath(); g.arc(60, 70, 26, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = `800 28px ${FONT}`; g.fillText(title || "Tu marca", 100, 62); g.fillStyle = "rgba(255,255,255,0.6)"; g.font = `600 20px ${FONT}`; g.fillText("Publicidad", 100, 92);
    const im = g.createLinearGradient(0, 130, w, 650); im.addColorStop(0, "#e39a3b"); im.addColorStop(1, "#3d7bff"); g.fillStyle = im; g.fillRect(24, 130, w - 48, 520);
    g.fillStyle = "rgba(255,255,255,0.9)"; g.font = `900 64px "${SERIF}"`; g.textAlign = "center"; g.fillText("-50%", w / 2, 390); g.textAlign = "left";
    for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(34, 690 + i * 40, (w - 120) * (1 - i * 0.2), 16); }
    g.fillStyle = "#3d7bff"; g.fillRect(24, 860, w - 48, 90); g.fillStyle = "#fff"; g.font = `800 36px ${FONT}`; g.textAlign = "center"; g.fillText("Comprar ahora", w / 2, 905);
  } else if (kind === "code") {
    const cols = ["#58d0ff", "#f3c766", "#e39a3b", "#c792ea", "#3ddc97", "#ffffff"];
    g.font = `600 26px monospace`;
    for (let i = 0; i < 24; i++) { let x = 30 + (i % 5 === 0 ? 0 : 30 + (i % 3) * 30); const y = 50 + i * 40; g.fillStyle = "rgba(255,255,255,0.25)"; g.fillText(String(i + 1).padStart(2, " "), 4, y);
      for (let k = 0; k < 2 + (i % 3); k++) { const L = 40 + r() * 140; g.fillStyle = cols[(i + k) % cols.length]; g.fillRect(x + 30, y - 8, L, 16); x += L + 16; } }
  } else if (kind === "web") {
    g.fillStyle = "#1d2b57"; g.fillRect(0, 0, w, 70); ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(34 + i * 34, 35, 11, 0, 7); g.fill(); });
    g.fillStyle = "#fff"; g.font = `900 52px "${SERIF}"`; g.textAlign = "center"; g.fillText(title || "Tu oferta", w / 2, 220);
    for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(70, 300 + i * 36, w - 140 - i * 60, 14); }
    g.fillStyle = "#f3c766"; g.fillRect(110, 450, w - 220, 84); g.fillStyle = "#0b0f1f"; g.font = `800 32px ${FONT}`; g.fillText("QUIERO ENTRAR", w / 2, 493);
    for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(61,123,255,0.35)"; g.fillRect(40 + i * 150, 600, 130, 160); }
  } else if (kind === "chat") {
    for (let i = 0; i < 6; i++) { const me = i % 2 === 1; g.fillStyle = me ? "#3d7bff" : "#22336b"; const bw = 220 + r() * 160; const x = me ? w - bw - 30 : 30; g.fillRect(x, 60 + i * 150, bw, 110);
      g.fillStyle = "rgba(255,255,255,0.7)"; for (let k = 0; k < 2; k++) g.fillRect(x + 20, 90 + i * 150 + k * 36, bw * (0.7 - k * 0.2), 14); }
  } else if (kind === "prompt") {
    g.fillStyle = "#f3c766"; g.font = `800 34px ${FONT}`; g.fillText("PROMPT", 34, 60);
    const L = [["ROL", "#58d0ff"], ["CONTEXTO", "#3ddc97"], ["TAREA", "#f3c766"], ["FORMATO", "#e39a3b"]];
    L.forEach(([t, c], i) => { g.fillStyle = c; g.font = `800 30px ${FONT}`; g.fillText(t, 34, 160 + i * 210); for (let k = 0; k < 3; k++) { g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(34, 200 + i * 210 + k * 34, (w - 90) * (1 - k * 0.25), 14); } });
  } else {
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.3})`; g.fillRect(34, 60 + i * 70, (w - 70) * (0.4 + r() * 0.6), 18); }
  }
});
/** texto en un plano (etiquetas 3D) */
export const textTex = (txt: string, col = P.cream, size = 64, bg?: string) => tex(`tt${txt}${col}${size}${bg}`, 1024, 192, (g, w, h) => {
  let s = bg ? Math.max(size, 92) : size; g.font = `800 ${s}px ${FONT}`;
  while (g.measureText(txt).width > w - (bg ? 110 : 60) && s > 20) { s -= 4; g.font = `800 ${s}px ${FONT}`; }
  if (bg) { const tw = Math.min(w - 16, g.measureText(txt).width + 100); g.fillStyle = bg; g.beginPath(); g.roundRect((w - tw) / 2, 16, tw, h - 32, (h - 32) / 2); g.fill(); g.strokeStyle = P.gold; g.lineWidth = 6; g.stroke(); }
  g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(txt, w / 2, h / 2 + 4);
});
export const Label: React.FC<{ txt: string; pos: [number, number, number]; w?: number; col?: string; bg?: string; o?: number }> = ({ txt, pos, w = 1.6, col = P.cream, bg = "rgba(11,15,31,0.85)", o = 1 }) => (
  <sprite position={pos} scale={[w * 1.35, w * 1.35 * 0.1875, 1]}><spriteMaterial map={textTex(txt, col, 64, bg)} transparent opacity={o} depthTest={false} toneMapped={false} /></sprite>
);
export const Glow: React.FC<{ pos?: [number, number, number]; s?: number; col?: string; o?: number }> = ({ pos = [0, 0, 0], s = 2, col = P.gold, o = 0.5 }) => (
  <sprite position={pos} scale={[s, s, 1]}><spriteMaterial map={glowTex()} color={col} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
);

export type IconName = "telefono" | "robot" | "navegador" | "codigo" | "chip" | "megafono" | "engranaje" | "cohete" | "diana" | "moneda" | "chat" | "prompt" | "rayo" | "embudo" | "usuarios" | "grafica" | "candado" | "carpeta";
/** Biblioteca de íconos 3D procedurales (~1 unidad de alto) */
export const Icon: React.FC<{ name: string; t?: number; title?: string }> = ({ name, t = 0, title }) => {
  const m = useMemo(() => ({ navy: gloss(P.navy2), gold: metal(P.gold), cream: gloss(P.cream), blue: gloss(P.blue), caramel: gloss(P.caramel), white: gloss(P.white), dark: gloss("#0d1430", { roughness: 0.2 }), cyan: glow(P.cyan, 2), red: gloss(P.red) }), []);
  const geo = useMemo(() => ({ phone: rb(0.62, 1.2, 0.08, 0.08), win: rb(1.3, 0.95, 0.07, 0.05), card: rb(0.95, 1.25, 0.05, 0.05), head: rb(0.9, 0.75, 0.7, 0.18) }), []);
  const scr = (k: string, w: number, h: number, z: number) => <mesh position={[0, 0, z]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={screenTex(k, title)} toneMapped={false} /></mesh>;
  switch (name) {
    case "telefono": return <group><mesh geometry={geo.phone} material={m.dark} castShadow /><group>{scr("ad", 0.54, 1.1, 0.042)}</group><mesh position={[0, 0.52, 0.045]}><boxGeometry args={[0.14, 0.025, 0.01]} /><meshBasicMaterial color="#000" /></mesh></group>;
    case "navegador": return <group><mesh geometry={geo.win} material={m.dark} castShadow />{scr("web", 1.22, 0.87, 0.037)}</group>;
    case "codigo": return <group><mesh geometry={geo.win} material={m.dark} castShadow />{scr("code", 1.22, 0.87, 0.037)}</group>;
    case "chat": return <group><mesh geometry={geo.phone} material={m.dark} castShadow />{scr("chat", 0.54, 1.1, 0.042)}</group>;
    case "prompt": return <group><mesh geometry={geo.card} material={m.dark} castShadow />{scr("prompt", 0.86, 1.15, 0.027)}</group>;
    case "robot": return <group>
      <mesh geometry={geo.head} material={m.cream} castShadow />
      <mesh position={[0, 0, 0.3]} scale={[1, 1, 0.3]}><boxGeometry args={[0.72, 0.5, 0.2]} /><meshPhysicalMaterial color="#0b1028" roughness={0.1} clearcoat={1} /></mesh>
      {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 0.02, 0.37]} scale={[1, 0.6 + 0.4 * Math.abs(Math.cos(t * 1.3)), 1]}><sphereGeometry args={[0.075, 20, 16]} /><primitive object={m.cyan} attach="material" /></mesh>)}
      <mesh position={[0, 0.48, 0]}><cylinderGeometry args={[0.025, 0.025, 0.22, 8]} /><primitive object={m.gold} attach="material" /></mesh>
      <mesh position={[0, 0.62, 0]}><sphereGeometry args={[0.06, 16, 12]} /><primitive object={glow(P.caramel, 2)} attach="material" /></mesh>
      {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.1, 24]} /><primitive object={m.gold} attach="material" /></mesh>)}
    </group>;
    case "chip": return <group>
      <mesh geometry={useMemo(() => rb(0.9, 0.9, 0.16, 0.06), [])} material={m.dark} castShadow />
      <mesh position={[0, 0, 0.085]}><planeGeometry args={[0.6, 0.6]} /><meshBasicMaterial map={textTex("IA", P.gold, 150)} transparent toneMapped={false} /></mesh>
      {Array.from({ length: 20 }, (_, i) => { const s = Math.floor(i / 5), k = (i % 5) - 2; const a = (s * Math.PI) / 2; return <mesh key={i} position={[Math.cos(a) * 0.52 - Math.sin(a) * k * 0.15, Math.sin(a) * 0.52 + Math.cos(a) * k * 0.15, 0]} rotation={[0, 0, a]}><boxGeometry args={[0.16, 0.05, 0.05]} /><primitive object={m.gold} attach="material" /></mesh>; })}
    </group>;
    case "megafono": return <group rotation={[0, 0, 0.35]}>
      <mesh rotation={[0, 0, -Math.PI / 2]} position={[0.1, 0, 0]} castShadow><cylinderGeometry args={[0.42, 0.14, 0.7, 40, 1, true]} /><meshPhysicalMaterial color={P.caramel} roughness={0.3} clearcoat={0.8} side={THREE.DoubleSide} /></mesh>
      <mesh position={[-0.32, 0, 0]} castShadow><boxGeometry args={[0.16, 0.24, 0.24]} /><primitive object={m.navy} attach="material" /></mesh>
      <mesh position={[-0.1, -0.25, 0]}><boxGeometry args={[0.08, 0.3, 0.08]} /><primitive object={m.navy} attach="material" /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} position={[0.55 + i * 0.16, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.2 + i * 0.12, 0.018, 8, 40, 1.4]} /><primitive object={glow(P.gold, 1.5)} attach="material" /></mesh>)}
    </group>;
    case "engranaje": return <group rotation={[0, 0, t * 0.8]}><mesh geometry={useMemo(() => { const s = new THREE.Shape(); const n = 10; for (let i = 0; i <= n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2; const rr = i % 4 < 2 ? 0.55 : 0.43; i === 0 ? s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } const hole = new THREE.Path(); hole.absarc(0, 0, 0.16, 0, Math.PI * 2, true); s.holes.push(hole); const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); g.center(); return g; }, [])} material={m.gold} castShadow /></group>;
    case "cohete": return <group rotation={[0, 0, -0.5]}>
      <mesh castShadow><latheGeometry args={[[[0, -0.5], [0.2, -0.45], [0.24, -0.1], [0.2, 0.25], [0.1, 0.45], [0, 0.55]].map(([a, b]) => new THREE.Vector2(a, b)), 40]} /><primitive object={m.cream} attach="material" /></mesh>
      <mesh position={[0, 0.12, 0.2]}><sphereGeometry args={[0.08, 20, 16]} /><meshPhysicalMaterial color={P.cyan} roughness={0.05} clearcoat={1} /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} position={[Math.sin(i * 2.09) * 0.22, -0.38, Math.cos(i * 2.09) * 0.22]} rotation={[0, i * 2.09, 0]}><boxGeometry args={[0.03, 0.26, 0.18]} /><primitive object={m.red} attach="material" /></mesh>)}
      <mesh position={[0, -0.62, 0]} scale={[1, 1 + 0.2 * Math.sin(t * 25), 1]}><coneGeometry args={[0.13, 0.35, 20]} /><primitive object={glow(P.caramel, 3)} attach="material" /></mesh>
    </group>;
    case "diana": return <group>{[0.55, 0.42, 0.29, 0.16].map((r, i) => <mesh key={i} position={[0, 0, i * 0.03]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[r, r, 0.06, 48]} /><primitive object={i % 2 ? m.cream : m.red} attach="material" /></mesh>)}
      <group position={[0.1, 0.05, 0.35]} rotation={[0.3, -0.5, 0]}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 0.6, 8]} /><primitive object={m.gold} attach="material" /></mesh></group></group>;
    case "moneda": return <group rotation={[Math.PI / 2, 0, t * 1.5]}><mesh castShadow><cylinderGeometry args={[0.5, 0.5, 0.1, 64]} /><primitive object={m.gold} attach="material" /></mesh>
      <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.6, 0.6]} /><meshBasicMaterial map={textTex("$", "#7a5410", 170)} transparent /></mesh></group>;
    case "rayo": return <mesh geometry={useMemo(() => { const s = new THREE.Shape(); [[0.1, 0.6], [-0.3, -0.05], [-0.02, -0.05], [-0.15, -0.6], [0.3, 0.1], [0.02, 0.1], [0.1, 0.6]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }); g.center(); return g; }, [])} castShadow><primitive object={glow(P.gold, 0.6)} attach="material" /></mesh>;
    case "embudo": return <group><mesh castShadow><latheGeometry args={[[[0.06, -0.55], [0.1, -0.2], [0.55, 0.45], [0.58, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 48]} /><meshPhysicalMaterial color={P.blue} roughness={0.25} clearcoat={1} side={THREE.DoubleSide} transparent opacity={0.85} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => { const k = (t * 0.6 + i / 5) % 1; return <mesh key={i} position={[Math.sin(i * 2.4) * 0.3 * (1 - k), 0.5 - k * 1.1, Math.cos(i * 2.4) * 0.3 * (1 - k)]}><sphereGeometry args={[0.05, 12, 10]} /><primitive object={glow(P.gold, 1.5)} attach="material" /></mesh>; })}</group>;
    case "usuarios": return <group>{[[-0.38, -0.05, -0.1, P.blue], [0.38, -0.05, -0.1, P.caramel], [0, 0, 0.1, P.gold]].map(([x, y, z, c], i) => <group key={i} position={[x as number, y as number, z as number]}>
      <mesh position={[0, 0.25, 0]} castShadow><sphereGeometry args={[0.17, 24, 18]} /><primitive object={gloss(c as string)} attach="material" /></mesh>
      <mesh position={[0, -0.15, 0]} castShadow><capsuleGeometry args={[0.2, 0.25, 6, 16]} /><primitive object={gloss(c as string)} attach="material" /></mesh></group>)}</group>;
    case "grafica": return <group>{[0.35, 0.6, 0.45, 0.95].map((h, i) => <mesh key={i} position={[-0.42 + i * 0.28, -0.5 + h / 2, 0]} castShadow><boxGeometry args={[0.2, h, 0.2]} /><primitive object={i === 3 ? m.gold : m.blue} attach="material" /></mesh>)}</group>;
    case "candado": return <group><mesh position={[0, -0.15, 0]} geometry={useMemo(() => rb(0.75, 0.6, 0.3, 0.08), [])} material={m.gold} castShadow /><mesh position={[0, 0.2, 0]}><torusGeometry args={[0.24, 0.06, 12, 40, Math.PI]} /><primitive object={m.cream} attach="material" /></mesh></group>;
    case "carpeta": return <group><mesh geometry={useMemo(() => rb(1.1, 0.8, 0.12, 0.05), [])} material={m.caramel} castShadow /><mesh position={[-0.3, 0.42, 0]} geometry={useMemo(() => rb(0.4, 0.12, 0.12, 0.04), [])} material={m.caramel} /></group>;
    default: return <mesh castShadow><sphereGeometry args={[0.5, 32, 24]} /><primitive object={m.gold} attach="material" /></mesh>;
  }
};
