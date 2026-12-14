import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, prog, easeOut, easeInOut, lerp, mulberry32, noise1, springA } from "../lib/core";
import * as TX from "../lib/textures";
import { Icon, Label, Glow, P, textTex, MARCA } from "./Icons";

type V3 = [number, number, number];
export type Escena = { tipo: string; [k: string]: any };

// ---------- entorno de estudio común (misma línea gráfica del flan) ----------
const Env: React.FC<{ bg: THREE.Texture; envI?: number; exposure?: number; fog?: [string, number] }> = ({ bg, envI = 0.55, exposure = 1, fog }) => {
  const { scene, gl } = useThree();
  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, [gl]);
  useLayoutEffect(() => { scene.background = bg; scene.environment = env; (scene as any).environmentIntensity = envI; scene.fog = fog ? new THREE.FogExp2(fog[0], fog[1]) : null; gl.toneMappingExposure = exposure; });
  return null;
};
const Key: React.FC<{ pos?: V3; I?: number; col?: string; size?: number }> = ({ pos = [-3.5, 6, 4], I = 3, col = "#ffe6c4", size = 5 }) => {
  const ref = React.useRef<THREE.DirectionalLight>(null!);
  useLayoutEffect(() => { ref.current.target.position.set(0, 0, 0); ref.current.target.updateMatrixWorld(); });
  return <directionalLight ref={ref} position={pos} color={col} intensity={I} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
    shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-radius={4} />;
};
const Bokeh: React.FC<{ t: number; n?: number; seed?: number; col?: string }> = ({ t, n = 28, seed = 4, col = "#ffb866" }) => {
  const pts = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => [(r() - 0.5) * 14, (r() - 0.2) * 9, -7 - r() * 6, 0.4 + r() * 1.2, r() * 10]); }, [n, seed]);
  return <group>{pts.map(([x, y, z, s, ph], i) => <sprite key={i} position={[x + noise1(t * 0.2 + ph, i) * 0.3, y, z]} scale={[s, s, 1]}>
    <spriteMaterial map={TX.glowTex()} color={i % 3 ? col : P.cyan} transparent opacity={0.2 + 0.1 * Math.sin(t * 0.7 + ph)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>)}</group>;
};
const STUDIO = () => TX.gradTex("studio2" + P.navy2, [[0, P.navy2], [0.35, P.navy], [0.75, "#070b1d"], [1, "#020309"]], true);
const BLUEPRINT = () => TX.gradTex("bp2" + P.navy2, [[0, "#173a86"], [0.45, P.navy], [1, "#02050f"]], true);
/** placa de marca en el frente del pedestal */
const Placa: React.FC<{ r: number; y: number }> = ({ r, y }) => (
  <group position={[0, y - 0.25, r * 1.012]}>
    <mesh><boxGeometry args={[r * 0.95, 0.2, 0.02]} /><meshStandardMaterial color={P.gold} metalness={1} roughness={0.22} /></mesh>
    <mesh position={[0, 0, 0.012]}><planeGeometry args={[r * 0.9, 0.17]} /><meshBasicMaterial map={textTex(MARCA.nombre, P.ink, 96)} transparent toneMapped={false} /></mesh>
  </group>
);
/** pedestal de mármol negro con aro dorado */
const Pedestal: React.FC<{ r?: number; y?: number }> = ({ r = 1.6, y = -0.9 }) => (<>

  <group position={[0, y, 0]}>
    <mesh position={[0, -0.25, 0]} receiveShadow castShadow><cylinderGeometry args={[r, r * 1.02, 0.5, 96]} /><meshPhysicalMaterial map={TX.marbleTex("#17161b", "rgba(225,205,175,A)", "marbleK")} roughness={0.2} clearcoat={0.8} /></mesh>
    <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r * 0.97, r, 128]} /><meshStandardMaterial color={P.gold} metalness={1} roughness={0.25} /></mesh>
  </group>
</>);
const Studio: React.FC<{ t: number; children: React.ReactNode; blueprint?: boolean }> = ({ t, children, blueprint }) => (
  <>
    <Env bg={blueprint ? BLUEPRINT() : STUDIO()} />
    <Key />
    <directionalLight position={[3, 2.5, -4]} intensity={3.2} color={P.cyan} />
    <directionalLight position={[-4, 1.5, -3]} intensity={2.2} color={P.caramel} />
    <pointLight position={[0, 3.5, 1.5]} intensity={6} distance={9} color="#fff1d6" />
    <ambientLight intensity={0.12} />
    <mesh position={[0, -0.6, -6]}><planeGeometry args={[30, 6]} /><meshBasicMaterial map={TX.glowTex()} color={P.caramel} transparent opacity={0.1} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
    {blueprint ? <gridHelper args={[16, 64, "#2f7fd6", "#1b4f99"]} position={[0, -0.9, 0]} /> : <Bokeh t={t} />}
    {children}
  </>
);
const pop = (u: number, t0: number, w = 0.32) => springA((u - t0) * 30, w, 0.5);

// ============ ICONO (héroe) ============
const IconoScene: React.FC<{ e: Escena; u: number; d: number; t: number; hook: boolean }> = ({ e, u, d, t, hook }) => {
  const land = 0.45; const g = 4.0 / (0.5 * land * land);
  const y = hook && u < land ? 4.2 - 0.5 * g * u * u : 0.2;
  const w = hook ? (u > land ? 0.14 * Math.exp(-(u - land) * 3.6) * Math.sin((u - land) * 20) : 0) : 0;
  const s = hook ? 1 : pop(u, 0.05);
  const labels: string[] = e.etiquetas ?? [];
  return <Studio t={t}>
    <Pedestal />
    <group position={[0, y + Math.sin(u * 1.6) * 0.05, 0]} rotation={[0, Math.sin(u * 0.7) * 0.35 + (e.evento === "giro" ? u * 1.2 : 0), 0]} scale={[(1.35 - w * 0.5) * s, (1.35 + w) * s, 1.35 * s]}>
      <Icon key={e.icono} name={e.icono} t={u} title={e.titulo} />
    </group>
    <Glow pos={[0, 0.2, -0.8]} s={3.4} o={0.35} />
    {labels.map((l, i) => { const a = (i / labels.length) * Math.PI * 2 + u * 0.5; const k = pop(u, 0.4 + i * 0.25); return k > 0.01 &&
      <Label key={l} txt={l} pos={[Math.cos(a) * 1.55, 0.2 + Math.sin(a * 2) * 0.15 + (i % 2 ? 0.75 : -0.55), Math.sin(a) * 0.6 + 0.4]} w={1.3 * k} col={P.gold} />; })}
    {hook && u > land && u < land + 1.2 && <Sparks u={u - land} />}
  </Studio>;
};
const Sparks: React.FC<{ u: number }> = ({ u }) => {
  const pts = useMemo(() => { const r = mulberry32(9); return Array.from({ length: 70 }, () => [(r() - 0.5) * 2, r() * 1.6 + 0.4, (r() - 0.5) * 2, 0.5 + r()]); }, []);
  return <group>{pts.map(([vx, vy, vz, s], i) => <mesh key={i} position={[vx * u * 1.8, -0.75 + vy * u * 2 - 2.5 * u * u, vz * u * 1.8]} scale={0.03 * s * Math.max(0, 1 - u / 1.2)}><sphereGeometry args={[1, 6, 6]} /><meshBasicMaterial color={i % 2 ? P.gold : "#fff"} toneMapped={false} /></mesh>)}</group>;
};

// ============ FLUJO (nodos conectados con pulsos) ============
const nodeGeo = new RoundedBoxGeometry(1.5, 0.42, 0.22, 4, 0.1);
const FlujoScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, d, t }) => {
  const nodos: string[] = e.nodos; const arbol = (e.forma ?? (nodos.length > 2 ? "arbol" : "linea")) === "arbol";
  const pos: V3[] = arbol ? [[0, 1.5, 0], ...nodos.slice(1).map((_, i, a) => [a.length === 1 ? 0 : -1.1 + (2.2 * i) / (a.length - 1), -0.6 + (a.length > 3 ? (i % 2) * -0.5 : 0), 0] as V3)]
    : nodos.map((_, i) => [Math.sin(i * 1.3) * 0.5, 1.6 - (3.2 * i) / Math.max(1, nodos.length - 1), 0] as V3);
  const edges = arbol ? nodos.slice(1).map((_, i) => [0, i + 1]) : nodos.slice(1).map((_, i) => [i, i + 1]);
  const curves = useMemo(() => edges.map(([a, b]) => new THREE.CatmullRomCurve3([new THREE.Vector3(...pos[a]).add(new THREE.Vector3(0, -0.22, 0)), new THREE.Vector3(pos[a][0], (pos[a][1] + pos[b][1]) / 2, 0.1), new THREE.Vector3(pos[b][0], (pos[a][1] + pos[b][1]) / 2, 0.1), new THREE.Vector3(...pos[b]).add(new THREE.Vector3(0, 0.22, 0))])), [JSON.stringify(pos)]);
  return <Studio t={t} blueprint><group position={[0, 0.35, 0]}>
    {nodos.map((n, i) => { const k = pop(u, 0.15 + i * 0.35) * (arbol && i > 0 && nodos.length > 3 ? 0.72 : 1); const root = arbol ? i === 0 : i === nodos.length - 1; return k > 0.01 && <group key={i} position={pos[i]} scale={k}>
      <mesh geometry={nodeGeo} castShadow><meshPhysicalMaterial color={root ? P.caramel : P.navy2} roughness={0.25} clearcoat={1} emissive={root ? P.caramel : P.blue} emissiveIntensity={0.15} /></mesh>
      <mesh position={[0, 0, 0.115]}><planeGeometry args={[1.44, 0.27]} /><meshBasicMaterial map={textTex(n, root ? P.ink : P.cream, 70)} transparent toneMapped={false} /></mesh>
      {e.iconos?.[i] && <group position={[0, 0.55, 0]} scale={0.38} rotation={[0, Math.sin(u + i) * 0.4, 0]}><Icon key={e.iconos[i]} name={e.iconos[i]} t={u} /></group>}
    </group>; })}
    {curves.map((c, i) => { const k = prog(u, 0.4 + (i + 1) * 0.35, 0.9 + (i + 1) * 0.35); return k > 0 && <group key={i}>
      <mesh><tubeGeometry args={[c, 40, 0.025, 8, false]} /><meshBasicMaterial color={P.cyan} transparent opacity={0.55 * k} toneMapped={false} /></mesh>
      {[0, 0.33, 0.66].map((o) => { const q = (u * 0.7 + o) % 1; return <mesh key={o} position={c.getPoint(q)}><sphereGeometry args={[0.06, 12, 10]} /><meshBasicMaterial color={P.gold} toneMapped={false} /></mesh>; })}
    </group>; })}
    {e.reparto && <group>{(e.reparto as number[]).map((v, i) => { const p = pos[i + 1]; const h = 0.9 * (v / 100) * prog(u, 1.2, 2.2, easeOut); return <group key={i} position={[p[0], p[1] - 0.45 - h / 2, 0]}>
      <mesh castShadow><boxGeometry args={[0.36, Math.max(0.001, h), 0.2]} /><meshPhysicalMaterial color={P.gold} metalness={0.6} roughness={0.3} /></mesh>
      <Label txt={`${Math.round(v * prog(u, 1.2, 2.2))}%`} pos={[0, -h / 2 - 0.18, 0.2]} w={0.8} col={P.gold} bg="rgba(0,0,0,0)" /></group>; })}</group>}
  </group></Studio>;
};

// ============ BARRAS ============
const BarrasScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, t }) => {
  const bars: { t: string; v: number }[] = e.barras; const mx = Math.max(...bars.map((b) => b.v)); const n = bars.length; const W = 2.4;
  return <Studio t={t} blueprint><group position={[0, 0.4, 0]}>
    <mesh position={[0, -0.92, 0]} receiveShadow><boxGeometry args={[3.2, 0.05, 1.2]} /><meshStandardMaterial color={P.navy} metalness={0.5} roughness={0.4} /></mesh>
    {bars.map((b, i) => { const x = -W / 2 + (W * i) / Math.max(1, n - 1); const k = prog(u, 0.2 + i * 0.25, 1.2 + i * 0.25, easeOut); const h = 2.6 * (b.v / mx) * k; const best = b.v === mx;
      return <group key={i} position={[n === 1 ? 0 : x, -0.9, 0]}>
        <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[0.5, Math.max(0.001, h), 0.5]} /><meshPhysicalMaterial color={best ? P.gold : P.blue} metalness={best ? 0.7 : 0.1} roughness={0.25} clearcoat={1} emissive={best ? P.caramel : P.blue} emissiveIntensity={0.15} /></mesh>
        <Label txt={`${Math.round(b.v * k)}${e.unidad ?? ""}`} pos={[0, h + 0.25, 0.3]} w={1.0} col={best ? P.gold : P.cream} bg="rgba(0,0,0,0)" />
        <Label txt={b.t} pos={[0, -0.25, 0.4]} w={1.1} />
      </group>; })}
  </group></Studio>;
};

// ============ CAPAS (vista explotada) ============
const CapasScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, t }) => {
  const capas: string[] = e.capas; const n = capas.length; const sep = easeInOut(prog(u, 0.5, 1.8));
  const cols = [P.caramel, P.gold, P.blue, P.cyan, P.cream, P.navy2];
  const g = useMemo(() => new RoundedBoxGeometry(2.0, 0.14, 1.4, 4, 0.05), []);
  return <Studio t={t} blueprint>
    <group rotation={[0, -0.5 + u * 0.08, 0]}>
      {capas.map((c, i) => { const y = (i - (n - 1) / 2) * (0.2 + sep * 0.55); const k = pop(u, 0.1 + i * 0.18); return k > 0.01 && <group key={i} position={[0, y, 0]} scale={[k, 1, k]}>
        <mesh geometry={g} castShadow><meshPhysicalMaterial color={cols[i % cols.length]} roughness={0.3} clearcoat={1} transparent opacity={0.92} emissive={cols[i % cols.length]} emissiveIntensity={0.08} /></mesh>
        <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.9, 0.38]} /><meshBasicMaterial map={textTex(c, P.ink, 70)} transparent toneMapped={false} /></mesh>
      </group>; })}
    </group>
    {sep > 0.5 && capas.map((c, i) => { const y = (i - (n - 1) / 2) * (0.2 + sep * 0.55); return <Label key={c} txt={`${n - i}. ${c}`} pos={[0, y + 0.32, 1.0]} w={1.5} o={prog(u, 1.4 + i * 0.15, 1.8 + i * 0.15)} col={P.gold} />; }).reverse()}
  </Studio>;
};

// ============ AUDIENCIA (partículas) ============
const AudienciaScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, t }) => {
  const N = 420; const similar = e.modo === "similar";
  const pts = useMemo(() => { const r = mulberry32(21); return Array.from({ length: N }, () => { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 2.0; return [Math.cos(a) * rr, (r() - 0.5) * 0.25, Math.sin(a) * rr * 0.8, r()]; }); }, []);
  const ref = React.useRef<THREE.InstancedMesh>(null!);
  const sweep = prog(u, 0.4, 1.6); const clone = easeInOut(prog(u, 1.8, 3.2));
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const sel = (x: number, z: number, h: number) => Math.hypot(x + 0.6, z) < 0.9 && h < 0.8;
  useLayoutEffect(() => {
    pts.forEach(([x, y, z, h], i) => {
      const on = sel(x, z, h) && Math.hypot(x + 0.6, z) < 0.9 * sweep + 0.01;
      const lk = similar && !sel(x, z, h) && Math.hypot(x - 1.0, z) < 0.95 && h > 0.35;
      let px = x, py = y, pz = z;
      if (similar && on) { px = lerp(x, x, clone); }
      p.set(px, py + (on ? 0.12 : 0) + Math.sin(t * 2 + i) * 0.02, pz); sc.setScalar(on || (lk && clone > 0.3) ? 0.075 : 0.05);
      mtx.compose(p, q, sc); ref.current.setMatrixAt(i, mtx);
      ref.current.setColorAt(i, col.set(on ? P.gold : lk ? col.set(P.blue).lerp(new THREE.Color(P.caramel), clamp(clone * 1.2)).getStyle() : "#6f86c4"));
    });
    ref.current.instanceMatrix.needsUpdate = true; if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });
  return <Studio t={t} blueprint>
    <group rotation={[0.55, 0, 0]} position={[0, 0.2, 0]}>
      <instancedMesh ref={ref} args={[undefined, undefined, N]} castShadow><sphereGeometry args={[1, 12, 10]} /><meshPhysicalMaterial roughness={0.3} clearcoat={1} /></instancedMesh>
      <mesh position={[-0.6, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.9 * sweep, 0.9 * sweep + 0.03, 96]} /><meshBasicMaterial color={P.gold} transparent opacity={0.8} toneMapped={false} /></mesh>
      {similar && clone > 0 && <mesh position={[1.0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.95 * clone, 0.95 * clone + 0.03, 96]} /><meshBasicMaterial color={P.caramel} transparent opacity={0.8} toneMapped={false} /></mesh>}
    </group>
    <Label txt={e.etiqueta ?? (similar ? "Tus clientes" : "Tu público")} pos={[-0.6, 1.35, 0.6]} w={1.5} o={prog(u, 0.6, 1.0)} col={P.gold} />
    {similar && <Label txt={e.etiqueta2 ?? "Personas parecidas"} pos={[1.0, 0.95, 0.8]} w={1.6} o={prog(u, 2.2, 2.6)} col={P.caramel} />}
  </Studio>;
};

// ============ COMPARACIÓN ============
const ComparaScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, t }) => {
  const sides = [e.izq, e.der]; const win = e.ganador === "izq" ? 0 : e.ganador === "der" ? 1 : -1; const wk = prog(u, 1.6, 2.1);
  return <Studio t={t}>
    {sides.map((s, i) => { const x = i ? 1.05 : -1.05; const k = pop(u, 0.1 + i * 0.3); const big = win === i ? 1 + 0.15 * wk : win >= 0 ? 1 - 0.15 * wk : 1;
      return <group key={i} position={[x, 0, 0]}>
        <group position={[0, -0.9, 0]}><mesh position={[0, -0.2, 0]} receiveShadow castShadow><cylinderGeometry args={[0.8, 0.82, 0.4, 64]} /><meshPhysicalMaterial map={TX.marbleTex("#17161b", "rgba(225,205,175,A)", "marbleK")} roughness={0.2} clearcoat={0.8} /></mesh></group>
        <group position={[0, 0.0 + Math.sin(u * 1.5 + i) * 0.04, 0]} scale={0.8 * k * big} rotation={[0, Math.sin(u * 0.8 + i) * 0.4, 0]}><Icon key={s.icono} name={s.icono} t={u} title={s.titulo} /></group>
        <Label txt={s.t} pos={[0, 0.95, 0.4]} w={1.4 * k} col={win === i && wk > 0.5 ? P.gold : P.cream} />
        {win === i && wk > 0 && <Glow pos={[0, 0, -0.4]} s={2.6 * wk} o={0.45} />}
      </group>; })}
    <Label txt="VS" pos={[0, 0.05, 0.8]} w={0.9 * pop(u, 0.6)} col={P.ink} bg={P.gold} />
  </Studio>;
};

// ============ CTA: tarjeta de la comunidad ============
const ctaTex = (nombre: string, mods: string[]) => TX.tex("cta" + nombre + mods.join(), 1024, 680, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#1d2b57"); bg.addColorStop(1, "#0b1028"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = P.gold; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = P.gold; g.textAlign = "center"; g.font = `800 34px Montserrat`; g.fillText("COMUNIDAD PRIVADA", w / 2, 92);
  g.font = `italic 900 92px "Playfair Display"`; g.fillText(nombre, w / 2, 200);
  g.fillStyle = "rgba(255,244,220,0.25)"; g.fillRect(w / 2 - 160, 236, 320, 3);
  g.font = `700 30px Montserrat`; mods.forEach((m, i) => { const x = i % 2 ? w * 0.72 : w * 0.28, y = 300 + Math.floor(i / 2) * 64; g.fillStyle = P.gold; g.fillText("●", x - 150, y); g.fillStyle = P.cream; g.fillText(m, x + 10, y); });
});
const CtaScene: React.FC<{ e: Escena; u: number; d: number; t: number; nombre: string; mods: string[] }> = ({ u, t, nombre, mods }) => {
  const k = pop(u, 0.05, 0.28); const g = useMemo(() => new RoundedBoxGeometry(2.3, 1.53, 0.08, 4, 0.08), []);
  return <Studio t={t}>
    <Pedestal r={1.7} y={-1.25} />
    <group position={[0, 0.25 + Math.sin(u * 1.5) * 0.05, 0]} rotation={[0.05, Math.sin(u * 0.6) * 0.25, 0]} scale={k}>
      <mesh geometry={g} castShadow><meshPhysicalMaterial color={P.navy} roughness={0.2} clearcoat={1} metalness={0.3} /></mesh>
      <mesh position={[0, 0, 0.042]}><planeGeometry args={[2.22, 1.46]} /><meshBasicMaterial map={ctaTex(nombre, mods)} toneMapped={false} /></mesh>
    </group>
    <Glow pos={[0, 0.25, -0.6]} s={4.5} o={0.45} />
    {["cohete", "chip", "megafono", "rayo"].map((n, i) => { const a = u * 0.9 + (i * Math.PI) / 2; return <group key={n} position={[Math.cos(a) * 1.5, 0.25 + Math.sin(a * 1.3) * 0.9, Math.sin(a) * 0.9]} scale={0.28 * pop(u, 0.3 + i * 0.15)}><Icon name={n} t={u} /></group>; })}
  </Studio>;
};

export const SceneView: React.FC<{ e: Escena; u: number; d: number; t: number; hook: boolean; nombre: string; mods: string[] }> = (p) => {
  switch (p.e.tipo) {
    case "flujo": return <FlujoScene {...p} />;
    case "barras": return <BarrasScene {...p} />;
    case "capas": return <CapasScene {...p} />;
    case "audiencia": return <AudienciaScene {...p} />;
    case "comparacion": return <ComparaScene {...p} />;
    case "cta": return <CtaScene {...p} />;
    default: return <IconoScene {...p} />;
  }
};

/** cámara por tipo de escena (u = segundos locales, d = duración) */
const DIST = 1.22;
export const camFor = (e: Escena, u: number, d: number, hook: boolean) => {
  const k = clamp(u / Math.max(0.1, d)); const sm = k * k * (3 - 2 * k);
  // en 9:16 el FOV horizontal es estrecho: la cámara se aleja ×1.4 (como en el flan)
  const orbit = (r0: number, y0: number, a0: number, a1: number, ly = 0.1, fov = 42): { p: THREE.Vector3; l: THREE.Vector3; fov: number } => { const a = lerp(a0, a1, sm); const r = r0 * DIST, y = ly + (y0 - ly) * DIST; return { p: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), l: new THREE.Vector3(0, ly, 0), fov }; };
  switch (e.tipo) {
    case "flujo": return orbit(lerp(7.4, 6.6, sm), 0.9, -0.25, 0.2, 0.35, 44);
    case "barras": return orbit(lerp(7.6, 6.8, sm), 1.6, 0.35, -0.2, 0.4, 42);
    case "capas": return orbit(lerp(6.6, 5.6, sm), lerp(2.2, 1.6, sm), -0.3, 0.3, 0.1, 42);
    case "audiencia": return orbit(lerp(6.4, 5.4, sm), 3.0, -0.2, 0.25, 0.2, 42);
    case "comparacion": return orbit(lerp(7.4, 6.6, sm), 1.0, -0.12, 0.12, 0.1, 42);
    case "cta": return orbit(lerp(7.2, 6.4, sm), 0.9, 0.15, -0.15, 0.15, 42);
    default: return hook ? orbit(lerp(7.4, 5.2, sm), lerp(0.6, 1.2, sm), 0, 0.5, 0.25, 40) : orbit(lerp(6.2, 5.4, sm), 0.8, -0.35, 0.35, 0.25, 40);
  }
};
