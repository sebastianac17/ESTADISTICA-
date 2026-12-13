import * as THREE from "three";
import React, { useMemo } from "react";
import { TUNNELS, TR, at, SubCurve } from "./tunnels";
import { grainTex } from "./terrain";
import { mulberry32 } from "../lib/core";

/** Material de rayos X para ver los túneles a través de la roca */
const xrayMat = () => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false,
  uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uFlow: { value: 0 }, uAlpha: { value: 1 }, uPlug: { value: 2 }, uLen: { value: 80 }, uHi: { value: 0 } },
  vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uTime,uReveal,uFlow,uAlpha,uPlug,uLen,uHi;
    void main(){ float u = vUv.x; if(u > uReveal) discard;
      float rim = pow(1.0-abs(dot(vN,vV)), 1.6);
      vec3 base = mix(vec3(0.05,0.35,0.62), vec3(0.35,0.85,1.0), rim);
      base = mix(base, vec3(1.0,0.85,0.3), uHi);
      float face = pow(max(dot(vN,vV),0.0), 6.0);
      float dash = step(0.5, fract(u*uLen/2.2 - uTime*1.8)) * uFlow * face;
      float center = smoothstep(0.55,0.0,abs(vUv.y-0.5)*2.0);
      float dead = step(uPlug, u);           // tras el tapón el flujo se apaga
      vec3 c = base + vec3(1.0)*dash*1.2*(1.0-dead);
      float a = (0.5 + 0.4*rim + dash*0.4) * uAlpha * (1.0 - 0.55*dead);
      float tip = smoothstep(uReveal-0.015, uReveal, u); c += vec3(1.0)*tip;
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`,
});

export const useTunnelMats = () => useMemo(() => TUNNELS.map(() => xrayMat()), []);

export const XRayTunnels: React.FC<{ mats: THREE.ShaderMaterial[] }> = ({ mats }) => {
  const geos = useMemo(() => TUNNELS.map((t) => new THREE.TubeGeometry(new SubCurve(t.curve, t.uIn - 0.004, t.uOut + 0.004), 240, TR * 1.05, 20, false)), []);
  return <>{geos.map((g, i) => <mesh key={i} geometry={g} material={mats[i]} renderOrder={20} />)}</>;
};

/** Interior de roca de los túneles (visible desde los portales y al volar dentro) */
export const TunnelInteriors: React.FC<{ only?: number[]; lining?: number }> = ({ only, lining = 0 }) => {
  const g = useMemo(() => TUNNELS.map((t) => new THREE.TubeGeometry(new SubCurve(t.curve, t.uIn - 0.003, t.uOut + 0.003), 400, TR, 28, false)), []);
  const mat = useMemo(() => {
    const tx = grainTex(); tx.repeat.set(60, 3);
    return new THREE.MeshStandardMaterial({ color: "#8a5a3c", roughness: 0.95, bumpMap: tx, bumpScale: 3, side: THREE.BackSide, map: tx });
  }, []);
  return <>{g.map((gg, i) => (!only || only.includes(i)) && <mesh key={i} geometry={gg} material={mat} receiveShadow />)}</>;
};

/** Portales de concreto en entradas y salidas */
export const Portals: React.FC = () => {
  const items = useMemo(() => TUNNELS.flatMap((t) => [t.uIn, t.uOut].map((u) => { const { p, t: tg } = at(t.i, u); return { p, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg) }; })), []);
  return <>{items.map((it, k) => (
    <group key={k} position={it.p} quaternion={it.q}>
      <mesh castShadow receiveShadow><torusGeometry args={[TR * 1.08, 0.16, 16, 48]} /><meshStandardMaterial color="#cfc6b8" roughness={0.8} /></mesh>
    </group>))}</>;
};

/** Tapones de concreto */
export const Plugs: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0) return null;
  return <>{TUNNELS.map((t) => { const { p, t: tg } = at(t.i, t.uIn + (t.uOut - t.uIn) * t.plug); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
    return <mesh key={t.i} position={p} quaternion={q} scale={[1, Math.max(0.001, k), 1]} renderOrder={21}>
      <cylinderGeometry args={[TR * 1.12, TR * 1.12, 3.2, 24]} /><meshBasicMaterial color="#f4efe6" transparent opacity={0.95} depthTest={false} />
    </mesh>; })}</>;
};

/** utilidad: posición sobre el piso del túnel i en u, con desplazamiento lateral */
export const floorAt = (i: number, u: number) => { const { p, t } = at(i, u); return { p: new THREE.Vector3(p.x, p.y - TR * 0.86, p.z), t }; };
export const rngT = mulberry32(5);
