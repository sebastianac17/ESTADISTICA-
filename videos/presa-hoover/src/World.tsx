import * as THREE from "three";
import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { buildTerrain, grainTex, BED, rw, center } from "./world/terrain";
import { SkyDome, SUN_DIR } from "./world/Sky";
import { makeWater, WaterPlane } from "./world/Water";
import { XRayTunnels, TunnelInteriors, Portals, Plugs, useTunnelMats } from "./world/Tunnels";
import { TUNNELS, at, TR } from "./world/tunnels";
import { Dam, DamTop, DamSmooth, DAM_H, DAM_C, DAM_R } from "./world/Dam";
import { Truck, Jumbo, Worker, Building, Debris } from "./world/Props";
import { markerTex } from "./world/labels";
import { clamp, easeInOut, easeOut, lerp, mulberry32, prog, springA } from "./lib/core";
import { S, EV } from "./timeline";

// ---------- terreno con agujeros en los portales ----------
const Terrain: React.FC = () => {
  const geo = useMemo(() => buildTerrain(), []);
  const mat = useMemo(() => {
    const tx = grainTex();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, bumpMap: tx, bumpScale: 2.2 });
    const P: THREE.Vector3[] = [], D: THREE.Vector3[] = [];
    TUNNELS.forEach((t) => { [[t.uIn, 1], [t.uOut, -1]].forEach(([u, s]) => { const a = at(t.i, u); P.push(a.p.clone()); D.push(a.t.clone().multiplyScalar(s)); }); });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uP = { value: P }; sh.uniforms.uD = { value: D };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix*vec4(transformed,1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform vec3 uP[8]; uniform vec3 uD[8];\nfloat h1(float n){return fract(sin(n)*43758.5453);} float vn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);} float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h1(dot(i,vec2(1.,57.))),b=h1(dot(i+vec2(1,0),vec2(1.,57.))),c=h1(dot(i+vec2(0,1),vec2(1.,57.))),d=h1(dot(i+vec2(1,1),vec2(1.,57.)));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}")
        .replace("#include <color_fragment>", `#include <color_fragment>
          { float yy = vWp.y + (vn2(vWp.xz*0.08)-0.5)*1.6; float band = vn(yy*2.3)*0.6 + vn(yy*7.0)*0.25 + vn2(vWp.xz*vec2(0.6,0.6)+yy)*0.15;
            if (vWp.y > 0.2) diffuseColor.rgb *= 0.78 + 0.42*band; }`)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          for(int i=0;i<8;i++){ vec3 r = vWp-uP[i]; float t = dot(r,uD[i]); vec3 q = r - uD[i]*t; if(t>-2.5 && t<6.0 && length(q) < ${(TR * 1.0).toFixed(3)}) discard; }`);
    };
    return m;
  }, []);
  return <mesh geometry={geo} material={mat} receiveShadow castShadow />;
};

// ---------- ataguía (roca volcada) ----------
const RIDGE_Z = -24.6;
const Ridge: React.FC<{ k: number; z: number; seed: number }> = ({ k, z, seed }) => {
  const items = useMemo(() => { const r = mulberry32(seed); const out: { p: [number, number, number]; s: number; o: number }[] = []; const W = rw(z) + 0.8;
    for (let i = 0; i < 260; i++) { const x = (r() * 2 - 1) * W, yy = r(); const h = 1.9 * (1 - Math.abs(x / W) * 0.2); out.push({ p: [center(z) + x, BED + yy * h, z + (r() - 0.5) * (2.6 - yy * 1.6)], s: 0.25 + r() * 0.3, o: (x / W + 1) / 2 * 0.6 + yy * 0.4 }); }
    return out.sort((a, b) => a.o - b.o); }, [z, seed]);
  const geo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []); const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8b6347", roughness: 1, flatShading: true }), []);
  return <>{items.map((it, i) => { const v = clamp(k * items.length - i, 0, 1); if (v <= 0) return null; return <mesh key={i} geometry={geo} material={mat} position={[it.p[0], it.p[1] + (1 - v) * 2, it.p[2]]} scale={it.s} castShadow receiveShadow rotation={[i, i * 2, 0]} />; })}</>;
};
const Trestle: React.FC = () => { const W = rw(RIDGE_Z) + 3; return (
  <group position={[center(RIDGE_Z), 0, RIDGE_Z]}>
    <mesh position={[0, 2.5, 0]} castShadow receiveShadow><boxGeometry args={[W * 2, 0.14, 1.0]} /><meshStandardMaterial color="#7d5634" roughness={0.9} /></mesh>
    {Array.from({ length: Math.floor(W * 2 / 1.3) }, (_, i) => -W + 0.6 + i * 1.3).map((x, i) => (
      <group key={i} position={[x, 0.9, 0]}>{[-0.4, 0.4].map((zz, k) => <mesh key={k} position={[0, 0, zz]} castShadow><boxGeometry args={[0.1, 3.3, 0.1]} /><meshStandardMaterial color="#6a4a2d" /></mesh>)}
        <mesh rotation={[0.9, 0, 0]}><boxGeometry args={[0.06, 1.2, 0.06]} /><meshStandardMaterial color="#6a4a2d" /></mesh></group>))}
  </group>); };

const lerpV = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t)) as [number, number, number];

// ---------- mundo ----------
export const World: React.FC<{ t: number; frame: number; inside: boolean }> = ({ t, frame, inside }) => {
  const { scene, gl } = useThree();
  const wUp = useMemo(() => makeWater(1), []), wMid = useMemo(() => makeWater(1), []), wDown = useMemo(() => makeWater(1.3), []), wLake = useMemo(() => makeWater(0.15), []);
  const tm = useTunnelMats();
  const sun = useMemo(() => { const l = new THREE.DirectionalLight("#ffdcb4", 3.4); l.position.copy(SUN_DIR).multiplyScalar(140); l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera; c.left = -75; c.right = 75; c.top = 75; c.bottom = -75; c.near = 10; c.far = 320; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.04; return l; }, []);
  // estado por tiempo
  const drain = prog(t, EV.DRAIN, EV.DRAIN + 2.2, easeInOut);
  const lake = prog(t, EV.LAKE0, EV.LAKE1, easeInOut) * 20.5;
  const damK = prog(t, EV.DAM0, EV.DAM1, (x) => x);
  const plugK = prog(t, EV.PLUG, EV.PLUG + 0.5, easeOut);
  useLayoutEffect(() => {
    scene.fog = inside ? new THREE.FogExp2("#1d130d", 0.09) : new THREE.FogExp2("#efcfae", 0.0052);
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = inside ? 1.25 : 1.0;
    [wUp, wMid, wDown, wLake].forEach((m) => { m.uniforms.uTime.value = t; });
    wLake.uniforms.uLake.value = 1;
    // túneles rayos X
    const showX = !(t >= 13.0 && t < 22.95);
    TUNNELS.forEach((tn, i) => {
      const u = tm[i].uniforms; u.uTime.value = t;
      u.uReveal.value = prog(t, EV.XRAY + i * 0.35, EV.XRAY + 1.6 + i * 0.35, easeInOut);
      u.uFlow.value = prog(t, EV.DIVERT, EV.DIVERT + 1, easeOut);
      const hiL = prog(t, EV.HI_L, EV.HI_L + 0.2) * (1 - prog(t, EV.HI_R, EV.HI_R + 0.2)), hiR = prog(t, EV.HI_R, EV.HI_R + 0.2) * (1 - prog(t, EV.HI_R + 1.1, EV.HI_R + 1.4));
      u.uHi.value = (tn.side < 0 ? hiL : hiR) * 0.65;
      u.uAlpha.value = showX ? (t < EV.DAM0 ? 0.9 : t < EV.PLUG ? 0.55 : lerp(0.55, 0.85, plugK)) : 0;
      u.uPlug.value = plugK > 0 ? tn.plug : 2;
      u.uLen.value = tn.curve.getLength() * (tn.uOut - tn.uIn);
    });
  });
  // posiciones de interés del túnel 0
  const markerPos = TUNNELS.map((tn) => at(tn.i, 0.5).p.clone().add(new THREE.Vector3(0, 2.6, 0)));
  return (
    <>
      <SkyDome />
      <primitive object={sun} /><primitive object={sun.target} />
      <hemisphereLight args={["#bcd6ff", "#c0663a", inside ? 0.3 : 1.35]} />
      <ambientLight intensity={inside ? 0.05 : 0.18} color="#ffe2c4" />
      <Terrain />
      <TunnelInteriors only={inside ? [0] : undefined} />
      <Portals />
      {/* agua */}
      <WaterPlane mat={wUp} w={46} z0={-190} z1={RIDGE_Z + 0.2} y={0} />
      {drain < 1 && <WaterPlane mat={wMid} w={30} z0={RIDGE_Z + 0.2} z1={24.4} y={lerp(0, -1.4, drain)} />}
      <WaterPlane mat={wDown} w={46} z0={24.4} z1={170} y={0} />
      {lake > 0.25 && <WaterPlane mat={wLake} w={140} z0={-190} z1={1.2} y={lake} />}
      {/* ataguías */}
      {t > EV.TRUCKS - 1 && <Trestle />}
      <Ridge k={prog(t, EV.TRUCKS + 0.6, EV.DIVERT, (x) => x)} z={RIDGE_Z} seed={2} />
      <Ridge k={prog(t, EV.TRUCKS + 1, EV.DIVERT + 0.5, (x) => x)} z={24.2} seed={3} />
      {t > EV.TRUCKS - 1 && t < EV.DAM0 && [0, 1, 2].map((k) => {
        const t0 = EV.TRUCKS - 0.6 + k * 0.75, W = rw(RIDGE_Z) + 3; const xs = -W + 1 + k * 2.2 + (t - t0 > 0 ? Math.min(t - t0, 1.6) * 3.2 : 0) + Math.max(0, t - t0 - 2.6) * 3.2;
        const dump = prog(t, t0 + 1.7, t0 + 2.2) * (1 - prog(t, t0 + 2.8, t0 + 3.1));
        return <group key={k}>
          <Truck position={[center(RIDGE_Z) + xs, 2.56, RIDGE_Z]} rotation={[0, Math.PI / 2, 0]} dump={dump} scale={0.62} color={["#b8402e", "#d08a2e", "#4f6b8a"][k]} />
          <Debris t={(t - t0 - 1.85) * 30} n={22} seed={k + 10} origin={new THREE.Vector3(center(RIDGE_Z) + xs - 0.55, 2.75, RIDGE_Z)} dir={new THREE.Vector3(-0.4, 0.1, 0)} spread={0.7} size={0.1} g={0.006} floorY={-0.2} />
        </group>; })}
      {/* cauce seco: obreros y camiones */}
      {t > EV.DRAIN + 1 && t < EV.DAM1 && <group>
        {[[-1.5, -14], [-0.8, -13.5], [2.2, -11], [1.1, -8], [-2.6, -6], [0.3, -16.5], [3.1, -15]].map(([x, z], i) => <Worker key={i} position={[x, BED + 0.05, z]} rotation={[0, i * 1.3, 0]} scale={0.75} />)}
        <Truck position={[-2.2, BED + 0.02, -10]} rotation={[0, 0.4, 0]} scale={0.55} />
        <Truck position={[2.6, BED + 0.02, -6]} rotation={[0, -2.6, 0]} scale={0.55} color="#d08a2e" />
        <Truck position={[0.4, BED + 0.02, -12.5]} rotation={[0, 1.2, 0]} scale={0.55} color="#4f6b8a" />
      </group>}
      {/* presa */}
      {t > EV.DAM0 - 0.1 && t < EV.DAM1 + 0.5 && <Dam k={damK} frame={frame} />}
      <DamSmooth o={prog(t, EV.DAM1 - 0.2, EV.DAM1 + 0.5)} />
      <DamTop k={prog(t, EV.LAKE0, EV.LAKE0 + 1.2, easeOut)} />
      {/* cota 221 m */}
      {t > EV.DIM && t < S.s9 + 0.2 && <group>
        <mesh position={[-14.5, BED + DAM_H * prog(t, EV.DIM, EV.DIM + 0.8, easeOut) / 2, DAM_C - Math.cos(Math.asin(14.5 / DAM_R)) * DAM_R - 1.2]} scale={[1, Math.max(0.001, prog(t, EV.DIM, EV.DIM + 0.8, easeOut)), 1]} renderOrder={30}>
          <boxGeometry args={[0.18, DAM_H, 0.18]} /><meshBasicMaterial color="#ffd23f" depthTest={false} transparent toneMapped={false} />
        </mesh>
        {[0, 1].map((e) => <mesh key={e} position={[-14.5, BED + DAM_H * e * prog(t, EV.DIM, EV.DIM + 0.8, easeOut), DAM_C - Math.cos(Math.asin(14.5 / DAM_R)) * DAM_R - 1.2]} renderOrder={30}><boxGeometry args={[2.2, 0.18, 0.18]} /><meshBasicMaterial color="#ffd23f" depthTest={false} transparent toneMapped={false} /></mesh>)}
      </group>}
      {/* túneles rayos X, marcadores y tapones */}
      <XRayTunnels mats={tm} />
      {t > EV.MARK && t < 13.0 && markerPos.map((p, i) => { const s = springA((t - EV.MARK - i * 0.18) * 30, 0.3, 0.45) * 2.4; return s > 0.01 ? <sprite key={i} position={p} scale={[s, s, 1]} renderOrder={40}><spriteMaterial map={markerTex(String(i + 1))} depthTest={false} transparent /></sprite> : null; })}
      {!inside && <Plugs k={plugK} />}
      {/* interior: edificio, frente de excavación y jumbo */}
      {inside && <TunnelScene t={t} />}
    </>
  );
};

// ---------- escena dentro del túnel 0 ----------
export const U_BUILD = 0.235, U_FACE0 = 0.44, U_FACE1 = 0.47;
const TunnelScene: React.FC<{ t: number }> = ({ t }) => {
  const fl = (u: number) => { const a = at(0, u); return { p: new THREE.Vector3(a.p.x, a.p.y - TR * 0.86, a.p.z), t: a.t }; };
  const quat = (tg: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(tg.x, 0, tg.z).normalize());
  const b = fl(U_BUILD);
  const blasted = t >= EV.BLAST; const uFace = blasted ? U_FACE1 : U_FACE0; const face = at(0, uFace);
  const fq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), face.t.clone().negate());
  const bRise = springA((t - EV.BUILD) * 30, 0.25, 0.5);
  const lamps = [0.13, 0.17, 0.21, 0.26, 0.31, 0.36, 0.41].map((u) => at(0, u).p.clone().add(new THREE.Vector3(0, TR * 0.8, 0)));
  const jIn = prog(t, EV.JUMBO, EV.JUMBO + 1.4, easeOut); const jp = fl(lerp(U_FACE1 - 0.06, U_FACE1 - 0.022, jIn));
  // piso plano y rieles
  const floorGeo = useMemo(() => { const pts: number[] = []; const idx: number[] = []; const N = 160; for (let i = 0; i <= N; i++) { const u = 0.1 + (0.5 - 0.1) * i / N; const a = at(0, u); const side = new THREE.Vector3(-a.t.z, 0, a.t.x).normalize().multiplyScalar(TR * 0.5); const y = a.p.y - TR * 0.86; pts.push(a.p.x - side.x, y, a.p.z - side.z, a.p.x + side.x, y, a.p.z + side.z); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }, []);
  const ring = useMemo(() => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * TR * 0.97, Math.sin(a) * TR * 0.97, 0)); } const g = new THREE.BufferGeometry().setFromPoints(pts); return g; }, []);
  const ringMat = useMemo(() => new THREE.LineDashedMaterial({ color: "#ffd23f", dashSize: 0.09, gapSize: 0.06, depthTest: false, transparent: true }), []);
  const ringLine = useMemo(() => { const l = new THREE.Line(ring, ringMat); l.computeLineDistances(); l.renderOrder = 50; return l; }, []);
  ringMat.opacity = prog(t, EV.RING, EV.RING + 0.4);
  const ra = at(0, U_BUILD + 0.004); const rq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ra.t);
  const charges = blasted ? [] : Array.from({ length: 23 }, (_, i) => { const ang = (i / 23) * Math.PI * 2; const rr = i < 12 ? 0.55 : i < 19 ? 0.33 : 0.1; return [Math.cos(ang * (i < 12 ? 1 : 2)) * rr, Math.sin(ang * (i < 12 ? 1 : 2)) * rr * 0.9 + 0.05] as [number, number]; });
  const flash = blasted ? Math.exp(-(t - EV.BLAST) * 5) : 0;
  return (
    <group>
      <mesh geometry={floorGeo} receiveShadow><meshStandardMaterial color="#5b3f2c" roughness={1} side={THREE.DoubleSide} /></mesh>
      {lamps.map((p, i) => <group key={i}><mesh position={p}><sphereGeometry args={[0.03, 10, 8]} /><meshBasicMaterial color="#ffe2a8" toneMapped={false} /></mesh><pointLight position={p} intensity={5} distance={7} decay={2} color="#ffc98a" /></group>)}
      <group position={b.p} quaternion={quat(b.t)} scale={[1, Math.max(0.001, bRise), 1]}><Building /></group>
      <primitive object={ringLine} position={ra.p} quaternion={rq} />
      {/* frente de roca */}
      <mesh position={face.p} quaternion={fq}><circleGeometry args={[TR * 1.02, 40]} /><meshStandardMaterial color="#6d4a33" roughness={1} side={THREE.DoubleSide} /></mesh>
      {charges.map(([x, y], i) => { const v = new THREE.Vector3(x, y, 0.02).applyQuaternion(fq).add(face.p); return <mesh key={i} position={v}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color="#ff3b2f" toneMapped={false} /></mesh>; })}
      {!blasted && t > EV.BLAST - 1.2 && <pointLight position={face.p.clone().add(face.t.clone().multiplyScalar(-0.5))} intensity={3 + 2 * Math.sin(t * 40)} distance={3} color="#ff4433" />}
      {flash > 0.01 && <pointLight position={at(0, U_FACE0 - 0.01).p} intensity={260 * flash} distance={20} color="#ffb060" />}
      <Debris t={(t - EV.BLAST) * 30} n={90} seed={21} origin={at(0, U_FACE0).p} dir={face.t.clone().negate().multiplyScalar(1.4)} spread={1.6} size={0.07} g={0.003} floorY={at(0, U_FACE0).p.y - TR * 0.84} />
      {jIn > 0 && <group position={jp.p} quaternion={quat(jp.t)}><Jumbo scale={0.62} drill={prog(t, EV.JUMBO + 1.4, EV.JUMBO + 2.2)} /></group>}
    </group>
  );
};
