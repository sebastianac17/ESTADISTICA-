import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { S, EV } from "./timeline";
import { clamp, prog, easeOut, easeInOut, lerp, mulberry32, noise1 } from "./lib/core";
import { Flan, Plate, Arc } from "./world/Flan";
import { Flame, Candle, Egg, Bowl, Jug, Stream, Burst, Column, Person, Pot, lathe } from "./world/Props";
import * as TX from "./world/textures";

const TAU = Math.PI * 2;
const wob = (d: number, a = 0.13) => (d > 0 ? a * Math.exp(-d * 3.6) * Math.sin(d * 21) : 0);
type V3 = [number, number, number];

/** fondo, niebla y reflejos (RoomEnvironment) por escena */
const Env: React.FC<{ bg: THREE.Texture; fog?: [string, number]; envI?: number; exposure?: number }> = ({ bg, fog, envI = 0.6, exposure = 1.0 }) => {
  const { scene, gl } = useThree();
  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, [gl]);
  useLayoutEffect(() => {
    scene.background = bg; scene.environment = env; (scene as any).environmentIntensity = envI;
    scene.fog = fog ? new THREE.FogExp2(fog[0], fog[1]) : null; gl.toneMappingExposure = exposure;
  });
  return null;
};
/** luz principal con sombra suave */
const Key: React.FC<{ pos: V3; col?: string; I?: number; target?: V3; size?: number }> = ({ pos, col = "#ffe2bd", I = 3, target = [0, 0, 0], size = 4 }) => {
  const ref = React.useRef<THREE.DirectionalLight>(null!);
  useLayoutEffect(() => { ref.current.target.position.set(...target); ref.current.target.updateMatrixWorld(); });
  return <directionalLight ref={ref} position={pos} color={col} intensity={I} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
    shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-camera-near={0.5} shadow-camera-far={40} shadow-radius={4} />;
};
/** bokeh cálido de fondo */
const Bokeh: React.FC<{ t: number; n?: number; seed?: number; z?: number; col?: string; spread?: number; y?: number }> = ({ t, n = 26, seed = 4, z = -9, col = "#ffb866", spread = 12, y = 1.5 }) => {
  const pts = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => [(r() - 0.5) * spread, y + (r() - 0.3) * spread * 0.6, z - r() * 6, 0.4 + r() * 1.1, r() * 10]); }, [n, seed, z, spread, y]);
  return <group>{pts.map(([x, yy, zz, s, ph], i) => <sprite key={i} position={[x + noise1(t * 0.2 + ph, i) * 0.3, yy, zz]} scale={[s, s, 1]}>
    <spriteMaterial map={TX.glowTex()} color={col} transparent opacity={0.22 + 0.12 * Math.sin(t * 0.7 + ph)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>)}</group>;
};
const Marble: React.FC<{ r?: number; h?: number }> = ({ r = 2.4, h = 0.5 }) => (
  <mesh position={[0, -h / 2, 0]} receiveShadow castShadow><cylinderGeometry args={[r, r * 0.98, h, 96]} /><meshPhysicalMaterial map={TX.marbleTex("#17161b", "rgba(225,205,175,A)", "marbleK")} roughness={0.2} clearcoat={0.8} clearcoatRoughness={0.1} /></mesh>
);

// ============ 1 · GANCHO / 8 · CIERRE: el flan en estudio ============
const Studio: React.FC<{ t: number; final?: boolean }> = ({ t, final }) => {
  const land = EV.LAND, g = 3.08 / (0.5 * land * land);
  const y = !final && t < land ? 3.2 - 0.5 * g * t * t : 0.12;
  const w = final ? wob(t - S.s8 - 0.2, 0.05) : wob(t - land);
  const slice = final ? easeOut(prog(t, S.s8 + 0.1, S.s8 + 1.1)) : 0;
  const spin = final ? (t - S.s8) * 0.05 : t * 0.06;
  return (
    <>
      <Env bg={TX.gradTex("studio", [[0, "#1d2a52"], [0.55, "#0d1430"], [1, "#04060f"]], true)} envI={0.45} exposure={0.95} />
      <Key pos={[-3.5, 6, 4]} I={3.2} />
      <spotLight position={[0, 5, 0.5]} angle={0.45} penumbra={0.8} intensity={12} color="#fff1d6" decay={1.5} />
      <directionalLight position={[3, 2.5, -4]} intensity={2.6} color="#6f9bff" />
      <directionalLight position={[-4, 1.5, -3]} intensity={1.4} color="#ffb070" />
      <ambientLight intensity={0.12} />
      <Bokeh t={t} />
      <Marble />
      <Plate />
      <group position={[0, y, 0]} rotation={[0, spin, 0]} scale={[1 - w * 0.45, 1 + w, 1 - w * 0.45]}>
        {final ? <>
          <Flan th0={Math.PI / 6} th={TAU - Math.PI / 3} />
          <group position={[0, 0.015 * Math.sin(slice * Math.PI), 0.75 * slice]}><Flan th0={-Math.PI / 6} th={Math.PI / 3} seed={2} /></group>
        </> : <Flan />}
      </group>
      {!final && <Burst t={t} t0={land} n={160} col="#fff8ec" size={0.018} spd={1.6} up={1.4} origin={[0, 0.2, 0]} floor={0.13} life={1.6} />}
    </>
  );
};

// ============ 2 · ROMA ============
const Rome: React.FC<{ t: number }> = ({ t }) => {
  const eggUp = prog(t, EV.EGG - 0.15, EV.EGG + 0.25, easeInOut), crack = t - (EV.EGG + 0.3);
  const eggPos: V3 = [lerp(-0.95, 0, eggUp), lerp(0.1, 1.05, eggUp), lerp(0.45, 0.05, eggUp)];
  const tilt = prog(t, EV.MILK - 0.1, EV.MILK + 0.35, easeInOut) * (1 - prog(t, EV.MILK + 0.95, EV.MILK + 1.3));
  const cook = prog(t, EV.COOK, EV.COOK + 1.4);
  const fill = 0.12 + 0.25 * prog(t, EV.EGG + 0.4, EV.EGG + 0.7) + 0.3 * prog(t, EV.MILK + 0.35, EV.MILK + 0.9) + 0.1 * prog(t, EV.HONEY + 0.1, EV.HONEY + 0.8);
  const col = new THREE.Color("#f7f0dc").lerp(new THREE.Color("#f0c95e"), cook).getStyle();
  const dip = prog(t, EV.HONEY - 0.25, EV.HONEY + 0.1, easeOut) * (1 - prog(t, EV.HONEY + 0.9, EV.HONEY + 1.2));
  const jx = 1.15 - 0.25 * tilt, jy = 0.85 * tilt, a = 1.15 * tilt;
  const spout: V3 = [jx - 0.1 * Math.cos(a) - 0.52 * Math.sin(a), jy - 0.1 * Math.sin(a) + 0.52 * Math.cos(a), -0.1];
  return (
    <>
      <Env bg={TX.gradTex("rome", [[0, "#2a130a"], [1, "#0a0503"]])} envI={0.35} />
      <Key pos={[-4, 5, 3]} col="#ffd2a0" I={2.4} />
      <directionalLight position={[3, 3, -3]} intensity={1.2} color="#ff9b5a" />
      <hemisphereLight args={["#ffd9b0", "#3a1a0c", 0.6]} />
      <mesh position={[0, 2.2, -2.6]} receiveShadow><planeGeometry args={[14, 6]} /><meshStandardMaterial map={TX.frescoTex()} roughness={0.9} /></mesh>
      {[-2.7, 2.7].map((x) => <group key={x} position={[x, -1, -2.0]}><Column h={5} /></group>)}
      <mesh position={[0, -0.15, 0]} receiveShadow><boxGeometry args={[7, 0.3, 3.4]} /><meshPhysicalMaterial map={TX.marbleTex("#efe6d6", "rgba(150,120,90,A)", "marbleW")} roughness={0.3} clearcoat={0.4} /></mesh>
      {/* brasero de bronce con brasas */}
      <group>
        <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.62, 0.5, 0.12, 48]} /><meshStandardMaterial color="#8a5a2b" metalness={0.9} roughness={0.35} /></mesh>
        {[0, 1, 2].map((i) => <mesh key={i} position={[Math.sin(i * 2.09) * 0.45, 0.07, Math.cos(i * 2.09) * 0.45]}><cylinderGeometry args={[0.03, 0.03, 0.14, 8]} /><meshStandardMaterial color="#6a4220" metalness={0.9} roughness={0.4} /></mesh>)}
        <mesh position={[0, 0.27, 0]}><torusGeometry args={[0.56, 0.035, 8, 48]} /><meshStandardMaterial color="#ff6a1a" emissive="#ff5a10" emissiveIntensity={1.5 + cook * 3} toneMapped={false} /></mesh>
        <pointLight position={[0, 0.25, 0.4]} color="#ff7a2a" intensity={2 + cook * 8 + noise1(t * 10, 3) * 1.2} distance={4} decay={1.6} />
      </group>
      <group position={[0, 0.26, 0]}><Bowl fill={fill} fillCol={col} /></group>
      {/* huevos */}
      <group position={[-1.2, 0.1, 0.2]} rotation={[0, 0, 1.4]}><Egg /></group>
      <group position={[-1.05, 0.1, -0.15]} rotation={[0.3, 0, 1.6]}><Egg /></group>
      {crack < 0 ? <group position={eggPos} rotation={[0, 0, eggUp * 0.4]}><Egg /></group> : <>
        <group position={[-0.1 - crack * 0.5, 1.05 + crack * 0.4 - crack * crack * 2, 0.05]} rotation={[0, 0, 0.6 + crack * 3]}><Egg half={1} /></group>
        <group position={[0.1 + crack * 0.5, 1.0 + crack * 0.3 - crack * crack * 2, 0.05]} rotation={[0, 0, -0.6 - crack * 3]}><Egg half={-1} /></group>
        {crack < 0.35 && <mesh position={[0, 1.0 - crack * crack * 12, 0.05]}><sphereGeometry args={[0.07, 20, 16]} /><meshPhysicalMaterial color="#ffb21a" roughness={0.1} clearcoat={1} /></mesh>}
      </>}
      {/* jarra de leche */}
      <group position={[jx, jy, -0.1]} rotation={[0, 0, a]}><Jug /></group>
      <Stream a={spout} b={[0.05, 0.45, -0.05]} k={prog(t, EV.MILK + 0.3, EV.MILK + 0.45) * (1 - prog(t, EV.MILK + 0.9, EV.MILK + 1.0))} />
      {/* miel */}
      <group position={[1.35, 0, 0.55]}><mesh geometry={useMemo(() => lathe([[0, 0], [0.16, 0], [0.19, 0.12], [0.14, 0.24], [0.12, 0.27], [0, 0.27]], 32), [])} castShadow><meshStandardMaterial map={TX.terracottaTex()} roughness={0.7} /></mesh></group>
      {dip > 0.01 && <group position={[lerp(1.35, -0.1, dip), lerp(0.4, 1.0, dip), lerp(0.55, 0.1, dip)]} rotation={[0, 0, 0.3]}>
        <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.015, 0.015, 0.6, 8]} /><meshStandardMaterial color="#7a4a22" /></mesh>
        <mesh><cylinderGeometry args={[0.05, 0.05, 0.12, 16]} /><meshPhysicalMaterial color="#e0961c" roughness={0.1} clearcoat={1} /></mesh>
      </group>}
      <Stream a={[-0.1, 0.95, 0.1]} b={[-0.05, 0.45, 0.05]} r={0.014} col="#e8a020" k={prog(t, EV.HONEY + 0.1, EV.HONEY + 0.3) * (1 - prog(t, EV.HONEY + 0.85, EV.HONEY + 0.95))} />
      {/* lámpara de aceite */}
      <group position={[-1.9, 0, -0.5]}>
        <mesh geometry={useMemo(() => lathe([[0, 0], [0.18, 0], [0.22, 0.06], [0.16, 0.12], [0.04, 0.13], [0, 0.13]], 32), [])} castShadow><meshStandardMaterial map={TX.terracottaTex()} roughness={0.7} /></mesh>
        <Flame t={t} pos={[0.2, 0.12, 0]} I={5} seed={2} />
      </group>
      <Bokeh t={t} n={14} z={-3.5} spread={10} col="#ff9a4a" seed={9} />
    </>
  );
};

// ============ 3 · EDAD MEDIA ============
const Medieval: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Env bg={TX.gradTex("med", [[0, "#0b0f1c"], [1, "#030305"]])} envI={0.25} fog={["#0a0c14", 0.06]} />
    <Key pos={[4, 4, -1]} col="#9fb6ff" I={1.5} target={[0, 0, 0]} />
    <hemisphereLight args={["#5f6f9a", "#1b0f08", 0.35]} />
    <mesh position={[0, 2, -2.2]} receiveShadow><planeGeometry args={[14, 6]} /><meshStandardMaterial map={TX.stoneTex()} roughness={0.95} /></mesh>
    <mesh position={[2.3, 1.9, -2.18]}><planeGeometry args={[0.9, 1.6]} /><meshBasicMaterial color="#7f9cdc" toneMapped={false} /></mesh>
    <mesh position={[2.3, 2.7, -2.17]} rotation={[0, 0, 0]}><circleGeometry args={[0.45, 32, 0, Math.PI]} /><meshBasicMaterial color="#7f9cdc" toneMapped={false} /></mesh>
    <mesh position={[0, -0.1, 0]} receiveShadow castShadow><boxGeometry args={[7, 0.2, 2.4]} /><meshStandardMaterial map={TX.woodTex()} roughness={0.7} /></mesh>
    {[-1.7, 0, 1.7].map((x, i) => (
      <group key={i} position={[x, 0, i === 1 ? 0.25 : -0.1]}>
        <mesh position={[0, 0.025, 0]} castShadow receiveShadow><cylinderGeometry args={[0.72, 0.72, 0.05, 48]} /><meshStandardMaterial color="#9aa0a8" metalness={0.85} roughness={0.35} /></mesh>
        <group position={[0, 0.05, 0]} rotation={[0, i, 0]}><Flan R={0.52} H={0.16} seed={i + 3} brown={0.75} /></group>
      </group>))}
    <Candle t={t} pos={[-0.85, 0, -0.65]} seed={1} />
    <Candle t={t} pos={[0.9, 0, -0.7]} h={0.6} seed={5} />
    <Candle t={t} pos={[2.7, 0, -0.4]} h={0.35} seed={8} />
  </>
);

// ============ 4 · LE VIANDIER (manuscrito) ============
const pageGeo = (() => { let g: THREE.PlaneGeometry | null = null; return () => { if (g) return g; g = new THREE.PlaneGeometry(0.82, 1.1, 24, 1); g.translate(0.41, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.82; p.setZ(i, 0.06 * Math.sin(Math.PI * u) * (1 - u * 0.4)); } g.computeVertexNormals(); return g; }; })();
const Manuscript: React.FC<{ t: number }> = ({ t }) => {
  const flips = [EV.TAIL + 0.2, EV.FLANES - 0.1].map((f) => prog(t, f, f + 0.7, easeInOut));
  const meat = clamp((t - EV.MEAT + 0.15) * 4), ban = clamp((t - EV.MEAT - 0.35) * 4);
  return (
    <>
      <Env bg={TX.gradTex("ms", [[0, "#1a1008"], [1, "#050302"]])} envI={0.25} />
      <Key pos={[-3, 5, 3]} col="#ffd9a8" I={1.6} />
      <hemisphereLight args={["#ffcf9a", "#140a05", 0.35]} />
      <mesh position={[0, 2, -2.4]}><planeGeometry args={[12, 6]} /><meshStandardMaterial map={TX.stoneTex()} roughness={0.95} color="#9a8a78" /></mesh>
      <mesh position={[0, -0.1, 0]} receiveShadow><boxGeometry args={[6, 0.2, 3]} /><meshStandardMaterial map={TX.woodTex("#5a351c", "wood2")} roughness={0.7} /></mesh>
      <group position={[0, 0.28, 0]} rotation={[-0.42, 0, 0]}>
        <mesh position={[0, -0.04, 0]} castShadow receiveShadow><boxGeometry args={[1.78, 0.05, 1.2]} /><meshStandardMaterial color="#3b1d12" roughness={0.6} /></mesh>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <mesh geometry={pageGeo()} rotation={[0, Math.PI, 0]} position={[0, 0, 0.002]} receiveShadow><meshStandardMaterial map={TX.parchmentTex("L")} roughness={0.85} side={THREE.DoubleSide} /></mesh>
          <mesh geometry={pageGeo()} position={[0, 0, 0.002]} receiveShadow><meshStandardMaterial map={TX.parchmentTex("R")} roughness={0.85} side={THREE.DoubleSide} /></mesh>
          {flips.map((k, i) => k > 0 && k < 1 && <mesh key={i} geometry={pageGeo()} rotation={[0, -Math.PI * k, 0]} position={[0, 0, 0.006 + 0.05 * Math.sin(Math.PI * k)]} castShadow>
            <meshStandardMaterial map={TX.parchmentTex("R")} roughness={0.85} side={THREE.DoubleSide} /></mesh>)}
        </group>
      </group>
      <Candle t={t} pos={[1.35, 0, -0.35]} h={0.7} seed={3} />
      <Candle t={t} pos={[-1.4, 0, -0.5]} h={0.5} seed={7} />
      {meat > 0 && <group position={[0, 1.25, 0.15]} scale={meat}>
        <group rotation={[0, 0, 0.6]}>
          <mesh position={[0, 0.14, 0]} scale={[0.85, 1.3, 0.75]}><sphereGeometry args={[0.2, 24, 18]} /><meshPhysicalMaterial color="#9a3b22" roughness={0.4} clearcoat={0.6} /></mesh>
          <mesh position={[0, -0.12, 0]}><cylinderGeometry args={[0.035, 0.035, 0.28, 12]} /><meshStandardMaterial color="#f2e8d5" /></mesh>
          <mesh position={[0, -0.27, 0]}><sphereGeometry args={[0.05, 12, 10]} /><meshStandardMaterial color="#f2e8d5" /></mesh>
        </group>
        {ban > 0 && <group scale={ban}>
          <mesh><torusGeometry args={[0.36, 0.04, 12, 64]} /><meshStandardMaterial color="#ff2d2d" emissive="#ff1a1a" emissiveIntensity={1.2} toneMapped={false} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.07, 0.72, 0.06]} /><meshStandardMaterial color="#ff2d2d" emissive="#ff1a1a" emissiveIntensity={1.2} toneMapped={false} /></mesh>
        </group>}
      </group>}
    </>
  );
};

// ============ 5 · CARÊME, 1815 ============
const Careme: React.FC<{ t: number }> = ({ t }) => {
  const coverM = useMemo(() => { const side = new THREE.MeshStandardMaterial({ color: "#efe3c4", roughness: 0.9 }); const back = new THREE.MeshStandardMaterial({ color: "#4b1a22", roughness: 0.6 });
    const front = new THREE.MeshPhysicalMaterial({ map: TX.bookCoverTex(), roughness: 0.55, clearcoat: 0.3 }); return [side, back, side, side, front, back]; }, []);
  const toque = useMemo(() => lathe([[0, 0], [0.22, 0], [0.22, 0.12], [0.2, 0.14], [0.3, 0.3], [0.33, 0.45], [0.28, 0.58], [0.15, 0.63], [0, 0.64]], 48), []);
  const stand = useMemo(() => lathe([[0, 0], [0.22, 0], [0.22, 0.03], [0.05, 0.06], [0.05, 0.3], [0.62, 0.33], [0.62, 0.36], [0, 0.36]], 64), []);
  const rise = easeOut(prog(t, S.s5 - 0.1, S.s5 + 0.9));
  return (
    <>
      <Env bg={TX.gradTex("car", [[0, "#2a2016"], [1, "#0c0805"]])} envI={0.6} exposure={0.85} />
      <Key pos={[-5, 4.5, 2.5]} col="#ffd6a0" I={2.6} />
      <directionalLight position={[3, 2, 3]} intensity={0.8} color="#c8d8ff" />
      <hemisphereLight args={["#ffe6c4", "#3a2a1a", 0.25]} />
      <mesh position={[0, 1.6, -2.5]} receiveShadow><planeGeometry args={[12, 5]} /><meshStandardMaterial map={TX.panelTex()} roughness={0.8} /></mesh>
      <mesh position={[0, 1.35, -2.25]} castShadow receiveShadow><boxGeometry args={[6, 0.06, 0.45]} /><meshStandardMaterial map={TX.woodTex("#5a3519", "wood4")} /></mesh>
      {[-2.2, -1.2, -0.1, 1.0, 2.1].map((x, i) => <group key={i} position={[x, 1.38, -2.25]}><Pot r={0.18 + (i % 3) * 0.05} /></group>)}
      <mesh position={[0, -0.45, 0]} receiveShadow castShadow><boxGeometry args={[6, 0.9, 2.2]} /><meshPhysicalMaterial map={TX.marbleTex()} roughness={0.2} clearcoat={0.7} /></mesh>
      <group position={[-0.75, 0.52 * rise - 0.02, -0.15]} rotation={[-0.12, 0.4, 0]}>
        <mesh castShadow><boxGeometry args={[0.78, 1.05, 0.14]} />{coverM.map((m, i) => <primitive key={i} object={m} attach={`material-${i}`} />)}</mesh>
      </group>
      <group position={[0.85, 0, 0.1]}>
        <mesh geometry={stand} castShadow receiveShadow><meshPhysicalMaterial color="#f8f5f0" roughness={0.15} clearcoat={1} /></mesh>
        <group position={[0, 0.36, 0]} rotation={[0, t * 0.15, 0]}><Flan R={0.55} H={0.3} seed={5} /></group>
      </group>
      <group position={[-1.95, 0, 0.35]} rotation={[0.05, 0, -0.08]}><mesh geometry={toque} castShadow><meshStandardMaterial color="#fbfaf5" roughness={0.8} /></mesh></group>
      <Bokeh t={t} n={12} z={-4} spread={9} col="#ffcf88" seed={13} />
    </>
  );
};

// ============ 6 · LA FÓRMULA (rayos X) ============
const Recipe: React.FC<{ t: number }> = ({ t }) => {
  const crustK = easeOut(prog(t, EV.MASA - 0.1, EV.MASA + 0.5));
  const fill = 0.35 * prog(t, EV.LECHE, EV.LECHE + 0.5) + 0.25 * prog(t, EV.HUEVO + 0.2, EV.HUEVO + 0.5) + 0.15 * prog(t, EV.AZUCAR, EV.AZUCAR + 0.5) + 0.1 * prog(t, EV.VAIN + 0.2, EV.VAIN + 0.5) + 0.15 * prog(t, EV.ALM, EV.ALM + 0.4);
  const brown = easeInOut(prog(t, EV.HORNO + 0.3, EV.DORA + 0.6));
  const heat = prog(t, EV.HORNO - 0.1, EV.HORNO + 0.4) * (1 - prog(t, EV.CUT - 0.1, EV.CUT + 0.3));
  const topY = 0.06 + 0.42 * Math.max(fill, 0.05);
  const cut = easeOut(prog(t, EV.CUT, EV.CUT + 0.7));
  const eggD = t - EV.HUEVO, vanD = t - EV.VAIN;
  const ring = <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}><ringGeometry args={[1.35, 1.38, 128]} /><meshBasicMaterial color="#58d0ff" transparent opacity={0.65} toneMapped={false} /></mesh>;
  return (
    <>
      <Env bg={TX.gradTex("xr", [[0, "#13306b"], [0.6, "#0a1a40"], [1, "#030816"]], true)} envI={0.6} />
      <Key pos={[-3, 6, 4]} I={2.8} />
      <directionalLight position={[3, 2, -3]} intensity={2.2} color="#6fb4ff" />
      <ambientLight intensity={0.2} />
      <gridHelper args={[14, 56, "#2f7fd6", "#1b4f99"]} position={[0, -0.001, 0]} />
      {ring}
      <group rotation={[0, t * 0.12, 0]}>{[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[-Math.PI / 2, 0, i * Math.PI / 2]} position={[0, 0.006, 0]}><ringGeometry args={[1.5, 1.53, 64, 1, 0, 0.9]} /><meshBasicMaterial color="#9fe3ff" transparent opacity={0.8} toneMapped={false} /></mesh>)}</group>
      {/* resistencias del horno */}
      {heat > 0.01 && [1.55, -0.08].map((y, i) => <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.25, 0.035, 8, 96]} /><meshStandardMaterial color="#ff5a14" emissive="#ff4a00" emissiveIntensity={3 * heat} toneMapped={false} transparent opacity={heat} /></mesh>)}
      <pointLight position={[0, 1.4, 0.5]} intensity={heat * 14} color="#ff7a2a" distance={6} decay={1.5} />
      {cut <= 0 ? <Flan crustK={crustK} fill={fill} brown={brown} /> : <>
        <Flan th0={Math.PI / 6} th={TAU - Math.PI / 3} brown={1} />
        <group position={[0, 0, 0.85 * cut]}><Flan th0={-Math.PI / 6} th={Math.PI / 3} brown={1} seed={2} /></group>
      </>}
      <Stream a={[0.05, 3.2, 0.05]} b={[0, topY, 0]} r={0.035} k={prog(t, EV.LECHE - 0.15, EV.LECHE + 0.05) * (1 - prog(t, EV.LECHE + 0.45, EV.LECHE + 0.6))} />
      {eggD > -0.3 && eggD < 0.45 && <group position={[0.1, Math.max(topY, 2.6 - Math.max(0, eggD + 0.3) ** 2 * 9), 0.1]} rotation={[0.5, 0, eggD * 4]} scale={1.6 * (1 - prog(eggD, 0.25, 0.45))}><Egg /></group>}
      <Burst t={t} t0={EV.HUEVO + 0.2} n={40} col="#ffc93a" size={0.03} spd={0.8} up={1.2} origin={[0.1, topY, 0.1]} floor={topY} life={0.6} seed={5} />
      <Burst t={t} t0={EV.AZUCAR - 0.25} n={220} col="#ffffff" size={0.014} spd={0.35} up={0} g={-0.2} origin={[0, 2.4, 0]} floor={topY} life={0.9} seed={8} />
      {vanD > -0.3 && vanD < 0.6 && <group position={[-0.2, Math.max(topY + 0.03, 2.4 - Math.max(0, vanD + 0.3) ** 2 * 8), -0.1]} rotation={[0, vanD * 2, 0.1]} scale={1 - prog(vanD, 0.4, 0.6)}>
        <mesh><tubeGeometry args={[new THREE.CatmullRomCurve3([new THREE.Vector3(-0.45, 0, 0), new THREE.Vector3(0, 0.06, 0.05), new THREE.Vector3(0.45, 0, 0)]), 24, 0.025, 8, false]} /><meshStandardMaterial color="#2c1608" roughness={0.6} /></mesh></group>}
      <Burst t={t} t0={EV.ALM} n={200} col="#f4f1ea" size={0.03} spd={0.9} up={1.0} g={0.6} origin={[0, topY + 0.05, 0]} life={1.2} seed={11} />
    </>
  );
};

// ============ 7 · PARÍS HOY ============
const Paris: React.FC<{ t: number }> = ({ t }) => {
  const eiffel = useMemo(() => lathe([[0, 0], [3.2, 0], [2.0, 3], [1.1, 7], [0.75, 9], [0.45, 16], [0.22, 24], [0.08, 30], [0.0, 32]].map(([r, y]) => [r, y]), 4), []);
  const queue = [["#2b3a67", 1.72], ["#8c2f39", 1.62], ["#3d5a40", 1.8], ["#d9a441", 1.58], ["#5b4b8a", 1.75], ["#22223b", 1.68], ["#a0522d", 1.6]];
  return (
    <>
      <Env bg={TX.gradTex("paris", [[0, "#2d4f8e"], [0.45, "#8f88b8"], [0.75, "#f2b07a"], [1, "#f6c993"]])} envI={0.5} fog={["#e8b48c", 0.012]} />
      <Key pos={[-10, 7, 6]} col="#ffcf9a" I={3.0} target={[0, 0, -1]} size={9} />
      <hemisphereLight args={["#a9c0ff", "#7a5236", 0.8]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial map={TX.cobbleTex()} roughness={0.85} /></mesh>
      <mesh position={[3, 0.07, -0.05]} receiveShadow><boxGeometry args={[18, 0.14, 2.1]} /><meshStandardMaterial color="#b9ad9c" roughness={0.9} /></mesh>
      {/* boulangerie */}
      <group position={[0, 0, -1.1]}>
        {[[-2.45, 1.45, 0.3, 2.9], [2.45, 1.45, 0.3, 2.9]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, 0.1]} castShadow><boxGeometry args={[w, h, 0.25]} /><meshStandardMaterial color="#1c2c5c" roughness={0.45} /></mesh>)}
        <mesh position={[0, 0.25, 0.1]}><boxGeometry args={[4.7, 0.5, 0.25]} /><meshStandardMaterial color="#1c2c5c" roughness={0.45} /></mesh>
        <mesh position={[0, 2.62, 0.24]}><planeGeometry args={[4.6, 0.6]} /><meshStandardMaterial map={TX.signTex()} roughness={0.4} emissive="#ffffff" emissiveMap={TX.signTex()} emissiveIntensity={0.15} /></mesh>
        <mesh position={[0, 2.62, 0.1]}><boxGeometry args={[5.2, 0.75, 0.25]} /><meshStandardMaterial color="#16244d" /></mesh>
        <mesh position={[0, 1.45, -0.6]}><planeGeometry args={[4.6, 2.4]} /><meshBasicMaterial color="#ffbf73" toneMapped={false} /></mesh>
        <pointLight position={[0, 1.6, 0.0]} color="#ffb766" intensity={10} distance={5} decay={1.6} />
        {[0.8, 1.55].map((y) => <mesh key={y} position={[0, y, -0.25]}><boxGeometry args={[4.4, 0.05, 0.5]} /><meshStandardMaterial color="#e9dfcc" /></mesh>)}
        {[0.8, 1.55].map((y, j) => [-1.6, -0.55, 0.5, 1.55].map((x, i) => <group key={`${j}${i}`} position={[x, y + 0.03, -0.25]} rotation={[0.1, i, 0]}><Flan R={0.22} H={0.11} cast={false} seed={i + j * 4} /></group>))}
        <mesh position={[0, 1.45, 0.05]}><planeGeometry args={[4.6, 2.4]} /><meshPhysicalMaterial color="#ffffff" transparent opacity={0.08} roughness={0.02} metalness={0} clearcoat={1} /></mesh>
        <mesh position={[0, 6.3, -0.05]} castShadow receiveShadow><boxGeometry args={[9.5, 7.0, 0.2]} /><meshStandardMaterial map={TX.facadeTex("#e7dcc4", "facA")} roughness={0.85} /></mesh>
        <mesh position={[0, 10.4, -0.8]} rotation={[-0.75, 0, 0]} castShadow><boxGeometry args={[9.6, 2.4, 0.15]} /><meshStandardMaterial map={TX.roofTex()} roughness={0.5} metalness={0.4} /></mesh>
        <mesh position={[9.6, 5.2, -0.2]} castShadow receiveShadow><boxGeometry args={[9.5, 10.4, 0.2]} /><meshStandardMaterial map={TX.facadeTex("#dccfb4", "facB")} roughness={0.85} /></mesh>
        <mesh position={[0, 1.45, -0.3]}><boxGeometry args={[4.6, 2.4, 0.05]} /><meshBasicMaterial color="#ffd8a0" toneMapped={false} /></mesh>
      </group>
      {queue.map(([c, h], i) => <group key={i} position={[1.3 + i * 0.72, 0.14, 0.45 + (i % 2) * 0.18]} rotation={[0, -Math.PI / 2 + noise1(i, 3) * 0.4, 0]}><Person t={t} col={c as string} seed={i} h={h as number} /></group>)}
      <mesh geometry={eiffel} position={[-34, 0, -62]} rotation={[0, Math.PI / 4, 0]}><meshStandardMaterial color="#3a2c2a" roughness={0.9} /></mesh>
      {[-38, -20, -50].map((x, i) => <mesh key={i} position={[x, 5, -40 - i * 8]}><boxGeometry args={[10, 10 + i * 3, 8]} /><meshStandardMaterial color="#c7a98a" /></mesh>)}
    </>
  );
};

export const World: React.FC<{ t: number }> = ({ t }) => {
  if (t < S.s2) return <Studio t={t} />;
  if (t < S.s3) return <Rome t={t} />;
  if (t < S.s4) return <Medieval t={t} />;
  if (t < S.s5) return <Manuscript t={t} />;
  if (t < S.s6) return <Careme t={t} />;
  if (t < S.s7) return <Recipe t={t} />;
  if (t < S.s8) return <Paris t={t} />;
  return <Studio t={t} final />;
};
