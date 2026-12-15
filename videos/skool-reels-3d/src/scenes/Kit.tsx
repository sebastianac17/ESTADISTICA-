import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { tex, glowTex } from "../lib/textures";
import { FONT } from "../lib/fonts";
import { clamp, mulberry32 } from "../lib/core";

export type V3 = [number, number, number];
/** Paleta de la línea gráfica de referencia (PUBLICIDADS / Imperio IA) */
export const K = { bg0: "#070b1c", bg1: "#101a3c", purple: "#2b1650", blue: "#2f6bff", cyan: "#39d0ff", green: "#2ee59d", yellow: "#ffd23f", red: "#ff3b4e", white: "#ffffff", ink: "#060914", skin: "#e8b48c" };
export const EMOJI = `"Noto Color Emoji"`;

// ---------- entorno: fondo azul noche → morado, reflejos de estudio ----------
export const bgTex = () => tex("bgref", 512, 1024, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#0a1230"); l.addColorStop(0.45, "#1b1442"); l.addColorStop(0.75, "#121236"); l.addColorStop(1, "#070a1a"); g.fillStyle = l; g.fillRect(0, 0, w, h);
  const r = g.createRadialGradient(w * 0.5, h * 0.55, 10, w * 0.5, h * 0.55, w * 0.9); r.addColorStop(0, "rgba(110,60,190,0.45)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h);
});
export const Env: React.FC<{ exposure?: number }> = ({ exposure = 1.05 }) => {
  const { scene, gl } = useThree();
  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, [gl]);
  useLayoutEffect(() => { scene.background = bgTex(); scene.environment = env; (scene as any).environmentIntensity = 0.7; scene.fog = null; gl.toneMappingExposure = exposure; });
  return null;
};
export const Lights: React.FC = () => (
  <>
    <spotLight position={[-3.5, 6, 6]} angle={0.5} penumbra={0.9} decay={0} intensity={2.6} color="#fff4ea" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-radius={6} />
    <directionalLight position={[2.5, 3, 4]} intensity={0.45} color="#cfdcff" />
    <directionalLight position={[4.5, 1.5, -3]} intensity={4.2} color={K.blue} />
    <directionalLight position={[-4.5, 0.5, -2.5]} intensity={3.2} color="#a05cff" />
    <pointLight position={[0, -1.2, 2]} intensity={0.6} decay={0} color="#5d7bff" />
    <hemisphereLight args={["#3a3f8a", "#0a0a18", 0.35]} />
  </>
);
export const Glow: React.FC<{ pos?: V3; s?: number; col?: string; o?: number }> = ({ pos = [0, 0, 0], s = 2, col = K.blue, o = 0.5 }) => (
  <sprite position={pos} scale={[s, s, 1]}><spriteMaterial map={glowTex()} color={col} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
);

// ---------- helpers de canvas ----------
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const fit = (g: CanvasRenderingContext2D, txt: string, max: number, size: number, weight = 800) => { let s = size; g.font = `${weight} ${s}px ${FONT}`; while (g.measureText(txt).width > max && s > 14) { s -= 2; g.font = `${weight} ${s}px ${FONT}`; } return s; };
export const emojiTex = (e: string) => tex("emo" + e, 256, 256, (g, w, h) => { g.textAlign = "center"; g.textBaseline = "middle"; g.font = `200px ${EMOJI}`; g.fillText(e, w / 2, h / 2 + 12); });
export const labelTex = (txt: string, col = "#fff", bg = "rgba(8,12,30,0.88)", border = K.blue) => tex(`lb${txt}${col}${bg}${border}`, 1024, 160, (g, w, h) => {
  const s = fit(g, txt, w - 120, 84); const tw = Math.min(w - 12, g.measureText(txt).width + 90);
  g.fillStyle = bg; rr(g, (w - tw) / 2, 14, tw, h - 28, 26); g.fill(); g.strokeStyle = border; g.lineWidth = 6; g.stroke();
  g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${s}px ${FONT}`; g.fillText(txt, w / 2, h / 2 + 4);
});
export const Label: React.FC<{ txt: string; pos: V3; w?: number; col?: string; border?: string; o?: number }> = ({ txt, pos, w = 1.4, col = "#fff", border = K.blue, o = 1 }) => (
  <sprite position={pos} scale={[w, w * 0.156, 1]}><spriteMaterial map={labelTex(txt, col, "rgba(8,12,30,0.88)", border)} transparent opacity={o} depthTest={false} toneMapped={false} /></sprite>
);

/** pantalla tipo reel: pregunta (2ª línea en amarillo tras "/"), color de fondo, iconos laterales */
export const reelTex = (titulo: string, color = "#1d2a6b", tipo = "reel") => tex(`reel${tipo}${titulo}${color}`, 540, 1170, (g, w, h, r) => {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, color); bg.addColorStop(1, "#05070f"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.5})`; g.fillRect(r() * w, r() * h * 0.8, 2, 2); }
  const [a, b] = titulo.split("/").map((s) => s.trim());
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 10;
  if (a) { const s = fit(g, a, w - 60, 40); g.fillStyle = "#fff"; g.font = `800 ${s}px ${FONT}`; g.fillText(a, w / 2, 210); }
  if (b) { const s = fit(g, b, w - 60, 46, 900); g.fillStyle = K.yellow; g.font = `900 ${s}px ${FONT}`; g.fillText(b, w / 2, 262); }
  g.shadowBlur = 0;
  if (tipo === "reel") {
    g.strokeStyle = "#fff"; g.lineWidth = 5; // guardar y compartir
    g.beginPath(); g.moveTo(470, 820); g.lineTo(470, 870); g.lineTo(490, 855); g.lineTo(510, 870); g.lineTo(510, 820); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(468, 930); g.lineTo(515, 910); g.lineTo(492, 960); g.lineTo(487, 937); g.closePath(); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(30, h - 40, w - 60, 6); g.fillStyle = "#fff"; g.fillRect(30, h - 40, (w - 60) * 0.62, 6);
  }
});
/** pastilla "▶ 48 mil" */
export const viewsTex = (v: string) => tex("views" + v, 320, 110, (g, w, h) => {
  g.fillStyle = "rgba(0,0,0,0.55)"; rr(g, 4, 8, w - 8, h - 16, 40); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(40, 32); g.lineTo(40, 78); g.lineTo(76, 55); g.closePath(); g.fill();
  g.font = `900 52px ${FONT}`; g.textBaseline = "middle"; g.fillText(v, 92, 58);
});
export const fmtViews = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} M` : n >= 1000 ? `${Math.round(n / 1000)} mil` : `${Math.round(n)}`;

// ---------- geometría ----------
export const roundedPlane = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 12); const uv = g.attributes.uv; const p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
  return g;
};
const PW = 0.95, PH = 1.95, PD = 0.1;
const phoneGeo = (() => { const b = 0.025, w = PW - 2 * b, h = PH - 2 * b, r = 0.13, x = -w / 2, y = -h / 2; const sh = new THREE.Shape();
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); sh.lineTo(x + w, y + h - r); sh.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  sh.lineTo(x + r, y + h); sh.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); sh.lineTo(x, y + r); sh.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(sh, { depth: PD - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 24 }); g.center(); g.computeVertexNormals(); return g; })();
const screenGeo = roundedPlane(PW - 0.07, PH - 0.07, 0.11);
const frameMat = new THREE.MeshPhysicalMaterial({ color: "#3a3e4c", metalness: 1, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3 });
const bezelMat = new THREE.MeshPhysicalMaterial({ color: "#050608", metalness: 0.2, roughness: 0.1, clearcoat: 1 });
const bezelGeo = roundedPlane(PW - 0.035, PH - 0.035, 0.125);
/** reflejo diagonal que barre el cristal (como en los renders de producto) */
const glareTex = () => tex("glare3", 256, 256, (g, w, h) => {
  const l = g.createLinearGradient(0, h, w, 0); l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(0.46, "rgba(255,255,255,0)"); l.addColorStop(0.5, "rgba(255,255,255,0.5)"); l.addColorStop(0.53, "rgba(255,255,255,0.04)"); l.addColorStop(0.58, "rgba(255,255,255,0.18)"); l.addColorStop(0.61, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = l; g.fillRect(0, 0, w, h);
});
const GL = new Map<number, THREE.Texture>();
const Glare: React.FC<{ seed: number }> = ({ seed }) => {
  const f = useCurrentFrame(); const k = ((f / 30) * 0.42 + seed) % 2.2 - 0.6; // -0.6..1.6, visible 0..1
  if (k < -0.3 || k > 1.3) return null; const q = Math.round(k * 50);
  let tx = GL.get(q); if (!tx) { tx = glareTex().clone(); tx.needsUpdate = true; tx.offset.set(-(q / 50 - 0.5) * 1.4, (q / 50 - 0.5) * 1.4); GL.set(q, tx); }
  return <mesh geometry={screenGeo} position={[0, 0, PD / 2 + 0.008]}><meshBasicMaterial map={tx} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>;
};
/** Celular 3D realista con pantalla (textura) y dynamic island */
export const Phone: React.FC<{ map: THREE.Texture; children?: React.ReactNode; dim?: number; seed?: number }> = ({ map, children, dim = 0, seed = 0 }) => (
  <group>
    <mesh geometry={phoneGeo} material={frameMat} castShadow />
    <mesh geometry={bezelGeo} material={bezelMat} position={[0, 0, PD / 2 + 0.001]} />
    <mesh geometry={screenGeo} position={[0, 0, PD / 2 + 0.004]}><meshBasicMaterial map={map} toneMapped={false} color={new THREE.Color(1, 1, 1).multiplyScalar(1 - dim * 0.7)} /></mesh>
    <mesh geometry={screenGeo} position={[0, 0, PD / 2 + 0.006]}><meshPhysicalMaterial transparent opacity={0.025} roughness={0.03} clearcoat={1} color="#ffffff" /></mesh>
    <Glare seed={seed} />
    <mesh position={[0, PH / 2 - 0.1, PD / 2 + 0.01]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.03, 0.16, 4, 12]} /><meshBasicMaterial color="#000" /></mesh>
    {[0.35, 0.15].map((y) => <mesh key={y} position={[-PW / 2 - 0.005, y + 0.3, 0]}><boxGeometry args={[0.02, 0.14, 0.04]} /><primitive object={frameMat} attach="material" /></mesh>)}
    <group position={[0, 0, PD / 2 + 0.01]}>{children}</group>
  </group>
);
export const PHONE = { W: PW, H: PH, D: PD };

/** Dedo 3D (entra, toca la pantalla y se retira) */
const skin = new THREE.MeshPhysicalMaterial({ color: K.skin, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color("#ffd2b8"), clearcoat: 0.2 });
const nail = new THREE.MeshPhysicalMaterial({ color: "#f6d2c4", roughness: 0.25, clearcoat: 1 });
export const Finger: React.FC<{ u: number; t0: number; target: V3 }> = ({ u, t0, target }) => {
  const k = u - t0; if (k < -0.6 || k > 1.6) return null;
  const inA = clamp((k + 0.6) / 0.6); const press = k > 0 && k < 0.25 ? Math.sin((k / 0.25) * Math.PI) : 0; const out = clamp((k - 0.9) / 0.6);
  const e = 1 - Math.pow(1 - inA, 3);
  const from: V3 = [target[0] + 2.4, target[1] - 0.9, target[2] + 1.4];
  const p: V3 = [from[0] + (target[0] - from[0]) * e + out * 2.2, from[1] + (target[1] - from[1]) * e - out * 0.8, from[2] + (target[2] + 0.18 - from[2]) * e - press * 0.08 + out * 1.0];
  return <group position={p} rotation={[0.5, 0, 0.55]}>
    <mesh position={[0, -0.6, 0]} material={skin} castShadow><capsuleGeometry args={[0.13, 1.1, 8, 24]} /></mesh>
    <mesh position={[0, -0.02, 0.07]} scale={[0.85, 1.2, 0.35]} material={nail}><sphereGeometry args={[0.1, 20, 16]} /></mesh>
  </group>;
};
/** Onda del toque */
export const Ripple: React.FC<{ u: number; t0: number; pos: V3 }> = ({ u, t0, pos }) => {
  const k = (u - t0) / 0.6; if (k < 0 || k > 1) return null;
  return <mesh position={pos}><ringGeometry args={[0.05 + k * 0.3, 0.07 + k * 0.3, 48]} /><meshBasicMaterial color="#fff" transparent opacity={1 - k} toneMapped={false} /></mesh>;
};
/** Corazones 3D que brotan */
const heartGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.1, -0.35, -0.6, -0.1, -0.5, 0.2); s.bezierCurveTo(-0.42, 0.48, -0.08, 0.5, 0, 0.25); s.bezierCurveTo(0.08, 0.5, 0.42, 0.48, 0.5, 0.2); s.bezierCurveTo(0.6, -0.1, 0.1, -0.35, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 20 }); g.center(); return g; })();
const heartMat = new THREE.MeshPhysicalMaterial({ color: "#ff2d55", roughness: 0.25, clearcoat: 1, emissive: "#ff1040", emissiveIntensity: 0.25 });
export const Hearts: React.FC<{ u: number; t0: number; n?: number; seed?: number }> = ({ u, t0, n = 14, seed = 3 }) => {
  const pts = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => [r() < 0.5 ? -1 : 1, r(), r(), r()]); }, [n, seed]);
  return <group>{pts.map(([side, a, b, c], i) => { const k = u - t0 - a * 0.6; if (k < 0 || k > 2.2) return null; const s = 0.12 + b * 0.1;
    return <mesh key={i} geometry={heartGeo} material={heartMat} position={[side * (0.65 + k * (0.25 + c * 0.35)), -0.4 + k * (0.9 + b * 0.6), 0.2 + c * 0.3]} rotation={[0, side * 0.4, Math.sin(k * 3 + i) * 0.3]} scale={s * Math.min(1, k * 5) * (1 - clamp((k - 1.6) / 0.6))} />; })}</group>;
};
/** Insignia ✔ / ✖ */
export const badgeTex = (ok: boolean) => tex("badge" + ok, 256, 256, (g, w, h) => {
  g.fillStyle = ok ? K.green : K.red; g.beginPath(); g.arc(w / 2, h / 2, 110, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath();
  if (ok) { g.moveTo(75, 132); g.lineTo(112, 170); g.lineTo(185, 92); } else { g.moveTo(85, 85); g.lineTo(171, 171); g.moveTo(171, 85); g.lineTo(85, 171); } g.stroke();
});
