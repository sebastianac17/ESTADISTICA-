import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { mulberry32, noise1, PAL } from "./core";
import { bgTex, dotTex } from "./textures";

export type Cam = { pos: [number, number, number]; look: [number, number, number]; fov: number; roll?: number; shake?: number };

/** Cámara controlada por frame (se aplica antes del render de ThreeCanvas) */
export const Rig: React.FC<{ cam: Cam; frame: number }> = ({ cam, frame }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const h = 0.035, s = cam.shake ?? 0;
    camera.position.set(
      cam.pos[0] + noise1(frame * 0.02, 1) * h + noise1(frame * 0.9, 4) * s,
      cam.pos[1] + noise1(frame * 0.02, 2) * h + noise1(frame * 0.9, 5) * s,
      cam.pos[2]);
    camera.fov = cam.fov; camera.near = 0.05; camera.far = 80; camera.updateProjectionMatrix();
    camera.lookAt(...cam.look);
    camera.rotateZ((cam.roll ?? 0) + noise1(frame * 0.015, 3) * 0.01);
  });
  return null;
};

/** Entorno de reflejos (RoomEnvironment + PMREM), fondo gradiente y niebla */
export const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env; (scene as any).environmentIntensity = 0.65;
    scene.background = bgTex();
    scene.fog = new THREE.Fog("#0b0920", 10, 26);
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
    return () => { pm.dispose(); };
  }, [gl, scene]);
  return null;
};

/** Iluminación de 3 puntos con contraluces de color */
export const Lights: React.FC<{ key?: number; warm?: string; cold?: string }> = ({ warm = "#ff7a8c", cold = "#6d7bff" }) => (
  <>
    <ambientLight intensity={0.07} />
    <spotLight position={[-3.5, 6, 5]} angle={0.55} penumbra={0.8} intensity={130} distance={30} decay={2}
      castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0005} color="#fff1e6" />
    <pointLight position={[3.2, 2.5, -3.5]} intensity={45} color={warm} decay={2} />
    <pointLight position={[-3.2, 1.5, -3]} intensity={35} color={cold} decay={2} />
    <pointLight position={[0, -1.2, 3]} intensity={6} color={PAL.violet} decay={2} />
  </>
);

/** Piso brillante */
export const Floor: React.FC<{ y?: number }> = ({ y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
    <planeGeometry args={[60, 60]} />
    <meshPhysicalMaterial color="#0d0b1e" roughness={0.32} metalness={0.25} clearcoat={0.6} clearcoatRoughness={0.25} />
  </mesh>
);

/** Bokeh lejano */
export const Bokeh: React.FC<{ frame: number; n?: number; seed?: number; z?: number; colors?: string[] }> = ({ frame, n = 36, seed = 1, z = -9, colors = [PAL.violet, PAL.coral, PAL.cyan, PAL.gold] }) => {
  const items = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => ({ x: (r() - 0.5) * 18, y: (r() - 0.3) * 16, z: z - r() * 6, s: 0.25 + r() * 0.9, c: colors[Math.floor(r() * colors.length)], p: r() * 10 })); }, [n, seed, z]);
  return <>{items.map((b, i) => (
    <sprite key={i} position={[b.x + noise1(frame * 0.01 + b.p, i) * 0.4, b.y + noise1(frame * 0.008 + b.p, i + 50) * 0.4, b.z]} scale={[b.s, b.s, 1]}>
      <spriteMaterial map={dotTex()} color={b.c} transparent opacity={0.35 + 0.2 * Math.sin(frame * 0.05 + b.p)} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
    </sprite>))}</>;
};

/** Polvo en suspensión cercano */
export const Dust: React.FC<{ frame: number; n?: number; seed?: number; center?: [number, number, number]; spread?: number }> = ({ frame, n = 140, seed = 9, center = [0, 1, 2], spread = 6 }) => {
  const base = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => [r(), r(), r(), r()]); }, [n, seed]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const pos = new Float32Array(n * 3);
  base.forEach((b, i) => {
    pos[i * 3] = center[0] + (b[0] - 0.5) * spread + noise1(frame * 0.01 + b[3] * 9, i) * 0.3;
    pos[i * 3 + 1] = center[1] + (b[1] - 0.5) * spread + ((frame * 0.004 + b[3]) % 1) * 0.6;
    pos[i * 3 + 2] = center[2] + (b[2] - 0.5) * spread;
  });
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return <points geometry={geo}><pointsMaterial map={dotTex()} size={0.035} color="#d9d2ff" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation /></points>;
};

/** Geometría de caja redondeada (Shape extruido) centrada */
export const roundedBox = (w: number, h: number, d: number, r: number, bevel = 0.03) => {
  const s = new THREE.Shape(); const x = -w / 2 + bevel, y = -h / 2 + bevel, W = w - 2 * bevel, H = h - 2 * bevel, R = Math.min(r, W / 2, H / 2);
  s.moveTo(x + R, y); s.lineTo(x + W - R, y); s.quadraticCurveTo(x + W, y, x + W, y + R); s.lineTo(x + W, y + H - R);
  s.quadraticCurveTo(x + W, y + H, x + W - R, y + H); s.lineTo(x + R, y + H); s.quadraticCurveTo(x, y + H, x, y + H - R);
  s.lineTo(x, y + R); s.quadraticCurveTo(x, y, x + R, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 18 });
  g.translate(0, 0, -(d - 2 * bevel) / 2); g.computeVertexNormals(); return g;
};
/** Plano redondeado (para pantallas/tarjetas) con UV 0..1 */
export const roundedPlane = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 16); const uv = g.attributes.uv as THREE.BufferAttribute; const p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
  return g;
};

/** Teléfono 3D genérico */
export const Phone: React.FC<{ screen: THREE.Texture; glow?: number; children?: React.ReactNode } & JSX.IntrinsicElements["group"]> = ({ screen, glow = 0.85, children, ...p }) => {
  const body = useMemo(() => roundedBox(1.5, 3.05, 0.17, 0.24, 0.035), []);
  const scr = useMemo(() => roundedPlane(1.36, 2.9, 0.17), []);
  const isl = useMemo(() => roundedPlane(0.36, 0.09, 0.045), []);
  return (
    <group {...p}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial color="#c9c4d6" metalness={1} roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} />
      </mesh>
      <mesh geometry={scr} position={[0, 0, 0.087]}>
        <meshBasicMaterial map={screen} toneMapped={false} color={new THREE.Color(glow, glow, glow)} />
      </mesh>
      <mesh geometry={scr} position={[0, 0, 0.0885]}>
        <meshPhysicalMaterial color="#000000" transparent opacity={0.12} roughness={0.02} clearcoat={1} />
      </mesh>
      <mesh geometry={isl} position={[0, 1.33, 0.09]}><meshBasicMaterial color="#05050a" /></mesh>
      {children}
    </group>
  );
};
