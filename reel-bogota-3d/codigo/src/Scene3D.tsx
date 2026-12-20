// Escena 3D: cielo, terreno de los cerros orientales, Monserrate, ciudad, teleférico, nubes y estrellas.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { PEAK_Y, PEAK_Z, altura, clamp, lerp, mulberry32, smoothstep } from "./lib";
import { CABLE_A, CABLE_B, PEAK, cabina, cabinaU, camara, horaDelDia, lucesCiudad, solDir } from "./timeline";

const col = (h: string) => new THREE.Color(h);
const mixC = (a: string, b: string, t: number) => col(a).lerp(col(b), clamp(t));
const mix3 = (stops: [number, string][], t: number) => {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) return mixC(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return col(stops[stops.length - 1][1]);
};

export const coloresCielo = (tod: number) => ({
  cenit: mix3([[0, "#2F62B5"], [0.3, "#3A4A8E"], [0.55, "#1E1F55"], [1, "#050818"]], tod),
  horizonte: mix3([[0, "#FFC98A"], [0.3, "#FF8A4C"], [0.5, "#C2506A"], [0.7, "#3A2558"], [1, "#0E1230"]], tod),
  sol: mix3([[0, "#FFE7B0"], [0.3, "#FF9A50"], [0.45, "#FF5A3A"], [1, "#802040"]], tod),
});

// ---------- Cielo ----------
const cieloVS = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const cieloFS = `
uniform vec3 uCenit; uniform vec3 uHorizonte; uniform vec3 uSol; uniform vec3 uSolDir; uniform float uNoche;
varying vec3 vDir;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 d = normalize(vDir);
  float y = clamp(d.y, -0.2, 1.0);
  vec3 c = mix(uHorizonte, uCenit, pow(smoothstep(-0.02, 0.55, y), 0.7));
  float s = max(dot(d, normalize(uSolDir)), 0.0);
  c += uSol * (pow(s, 4.0) * 0.22 + pow(s, 30.0) * 0.35 + pow(s, 400.0) * 0.35) * (1.0 - uNoche*0.7);
  float disco = smoothstep(0.99935, 0.9996, s);
  c = mix(c, vec3(1.7, 1.45, 1.1), disco * smoothstep(-0.01, 0.01, d.y));
  // estrellas
  vec2 g = floor(vec2(atan(d.z, d.x) * 260.0, d.y * 260.0));
  float st = step(0.9965, h(g)) * smoothstep(0.08, 0.4, y) * uNoche;
  c += vec3(st) * 0.9;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const Cielo: React.FC<{ tod: number }> = ({ tod }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: cieloVS,
        fragmentShader: cieloFS,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uCenit: { value: new THREE.Color() },
          uHorizonte: { value: new THREE.Color() },
          uSol: { value: new THREE.Color() },
          uSolDir: { value: new THREE.Vector3() },
          uNoche: { value: 0 },
        },
      }),
    []
  );
  const c = coloresCielo(tod);
  mat.uniforms.uCenit.value.copy(c.cenit);
  mat.uniforms.uHorizonte.value.copy(c.horizonte);
  mat.uniforms.uSol.value.copy(c.sol);
  mat.uniforms.uSolDir.value.set(...solDir(tod));
  mat.uniforms.uNoche.value = smoothstep(0.5, 0.9, tod);
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[900, 64, 32]} />
    </mesh>
  );
};

// ---------- Terreno ----------
const Terreno: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(560, 420, 360, 300);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 40);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const bosque = col("#1F3A24"), paramo = col("#5E6B3A"), roca = col("#6B5A4A"), sabana = col("#4A5236"), suelo = col("#3B3530");
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = altura(x, z);
      pos.setY(i, y);
      const e = 0.4;
      const dx = altura(x + e, z) - altura(x - e, z), dz = altura(x, z + e) - altura(x, z - e);
      const pend = Math.hypot(dx, dz) / (2 * e);
      const monte = smoothstep(-22, -34, z);
      tmp.copy(z > -24 && z < 80 && Math.abs(x) < 110 ? suelo : sabana);
      tmp.lerp(bosque, monte);
      tmp.lerp(paramo, monte * smoothstep(14, 22, y) * 0.7);
      tmp.lerp(roca, clamp(pend - 1.1) * 0.8 * monte);
      const n = (Math.sin(x * 1.7 + z * 2.3) * 0.5 + 0.5) * 0.08;
      colors.set([tmp.r * (0.92 + n), tmp.g * (0.92 + n), tmp.b * (0.92 + n)], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
  );
};

// ---------- Árboles del cerro (instanciados) ----------
const Arboles: React.FC = () => {
  const mesh = useMemo(() => {
    const r = mulberry32(7);
    const N = 22000;
    const g = new THREE.ConeGeometry(0.28, 1.1, 6);
    g.translate(0, 0.55, 0);
    const m = new THREE.MeshStandardMaterial({ color: "#1A3320", roughness: 0.9 });
    const im = new THREE.InstancedMesh(g, m, N);
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < N * 3 && k < N; i++) {
      const x = -90 + r() * 180, z = -95 + r() * 70;
      if (z > -27) continue;
      const y = altura(x, z);
      if (y > PEAK_Y - 2.5 && Math.hypot(x, z - PEAK_Z) < 5) continue;
      if (y > 26) continue;
      const s = 0.6 + r() * 0.9;
      o.position.set(x, y - 0.05, z);
      o.scale.set(s, s * (0.8 + r() * 0.6), s);
      o.rotation.y = r() * 6.28;
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
      im.setColorAt(k, col("#13281A").lerp(col(r() < 0.3 ? "#3A4A1E" : "#24401F"), r()));
      k++;
    }
    im.count = k;
    im.castShadow = true;
    im.receiveShadow = true;
    return im;
  }, []);
  return <primitive object={mesh} />;
};

// ---------- Ciudad con ventanas que se encienden ----------
const crearMaterialCiudad = () => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.05 });
  const u = { uLuces: { value: 0 }, uDia: { value: 1 } };
  m.onBeforeCompile = (s) => {
    s.uniforms.uLuces = u.uLuces;
    s.uniforms.uDia = u.uDia;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 wp0 = vec4(transformed, 1.0);
        vec3 wn0 = objectNormal;
        #ifdef USE_INSTANCING
          wp0 = instanceMatrix * wp0;
          wn0 = mat3(instanceMatrix) * wn0;
        #endif
        vWP = (modelMatrix * wp0).xyz;
        vWN = normalize(mat3(modelMatrix) * wn0);`
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uLuces; uniform float uDia;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        {
          float lado = 1.0 - step(0.5, abs(vWN.y));
          vec2 g = abs(vWN.x) > 0.5 ? vec2(vWP.z, vWP.y) : vec2(vWP.x, vWP.y);
          vec2 q = g * vec2(2.6, 3.0);
          vec2 cel = floor(q);
          vec2 f = fract(q);
          float ven = step(0.22, f.x) * step(f.x, 0.78) * step(0.28, f.y) * step(f.y, 0.82);
          float hh = fract(sin(dot(cel + floor(vWP.xz * 0.7) * 13.0, vec2(12.9898, 78.233))) * 43758.5453);
          float enc = step(hh, uLuces) * ven * lado * step(0.18, vWP.y);
          vec3 tono = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.86, 0.62), step(0.8, fract(hh * 7.3)));
          totalEmissiveRadiance += tono * enc * (0.7 + 0.8 * fract(hh * 13.1));
          // vidrio oscuro de día
          diffuseColor.rgb *= mix(1.0, 0.55, ven * lado * uDia);
        }`
      );
  };
  return { m, u };
};

const Ciudad: React.FC<{ luces: number; dia: number }> = ({ luces, dia }) => {
  const { mesh, u } = useMemo(() => {
    const r = mulberry32(42);
    const { m, u } = crearMaterialCiudad();
    const g = new THREE.BoxGeometry(1, 1, 1);
    g.translate(0, 0.5, 0);
    const N = 7000;
    const im = new THREE.InstancedMesh(g, m, N);
    const o = new THREE.Object3D();
    const ladrillo = ["#8A4632", "#9A5238", "#7A3E2E", "#A6644A", "#6E5048", "#B9AFA2", "#8C8C8C", "#C8C2B8"];
    let k = 0;
    const paso = 1.75;
    for (let ix = -64; ix <= 64; ix++) {
      for (let iz = -14; iz <= 62; iz++) {
        if (k >= N) break;
        if (ix % 6 === 0 || iz % 5 === 0) continue; // avenidas
        const x = ix * paso + (r() - 0.5) * 0.3, z = iz * paso + (r() - 0.5) * 0.3;
        const rad = Math.hypot(x, z * 1.3);
        if (rad > 120 + r() * 15) continue;
        if (z < -24 + Math.abs(x) * 0.02) continue;
        if (r() < 0.12) continue; // parques y solares
        const centro = Math.exp(-((x - 6) ** 2 + (z + 12) ** 2) / 260) + 0.7 * Math.exp(-((x + 14) ** 2 + (z - 20) ** 2) / 200);
        let h = 0.5 + r() * 1.1 + centro * (r() * 4.5 + 0.8);
        if (r() < 0.006) h += 4 + r() * 5;
        const w = 0.9 + r() * 0.6, d = 0.9 + r() * 0.6;
        o.position.set(x, altura(x, z) - 0.05, z);
        o.scale.set(w, h, d);
        o.rotation.y = (r() - 0.5) * 0.06;
        o.updateMatrix();
        im.setMatrixAt(k, o.matrix);
        const base = h > 4 && r() < 0.5 ? ladrillo[5 + Math.floor(r() * 3)] : ladrillo[Math.floor(r() * 5)];
        im.setColorAt(k, col(base).multiplyScalar(0.85 + r() * 0.3));
        k++;
      }
    }
    im.count = k;
    im.castShadow = true;
    im.receiveShadow = true;
    return { mesh: im, u };
  }, []);
  u.uLuces.value = luces;
  u.uDia.value = dia;
  return <primitive object={mesh} />;
};

// Textura de brillo suave para luces y nubes
const texturaBrillo = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();

const texturaNube = (seed: number) => {
  const r = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 40; i++) {
    const px = 40 + r() * 176, py = 50 + r() * 40, rad = 18 + r() * 38;
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, "rgba(255,255,255,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 128);
  }
  return new THREE.CanvasTexture(c);
};

// Alumbrado público: miles de puntos naranjas en las avenidas
const Alumbrado: React.FC<{ luces: number }> = ({ luces }) => {
  const { pts, mat } = useMemo(() => {
    const p: number[] = [];
    const paso = 1.75;
    for (let ix = -64; ix <= 64; ix++) {
      for (let iz = -14; iz <= 62; iz++) {
        if (!(ix % 6 === 0 || iz % 5 === 0)) continue;
        const x = ix * paso, z = iz * paso;
        if (Math.hypot(x, z * 1.3) > 125 || z < -24) continue;
        p.push(x, altura(x, z) + 0.35, z);
        p.push(x + paso / 2, altura(x, z) + 0.35, z + (ix % 6 === 0 ? paso / 2 : 0));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({
      size: 1.4,
      map: texturaBrillo(),
      color: "#FFB45A",
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    return { pts: new THREE.Points(g, mat), mat };
  }, []);
  mat.opacity = clamp(luces * 1.6);
  return <primitive object={pts} />;
};

// Santuario de Monserrate (iglesia blanca con torre) y estación del teleférico
const Santuario: React.FC<{ noche: number }> = ({ noche }) => {
  const [x, y, z] = PEAK;
  const blanco = "#F2EEE6";
  const em = new THREE.Color("#FFD9A0").multiplyScalar(noche * 0.55);
  return (
    <group position={[x, y - 0.35, z]} rotation={[0, 0.35, 0]} scale={0.9}>
      <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[1.0, 1.1, 2.2]} />
        <meshStandardMaterial color={blanco} emissive={em} roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 1.25, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]}>
        <boxGeometry args={[0.74, 0.74, 2.2]} />
        <meshStandardMaterial color="#8A3A2A" roughness={0.7} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 1.4, 1.05]}>
        <boxGeometry args={[0.55, 2.0, 0.55]} />
        <meshStandardMaterial color={blanco} emissive={em} roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 2.65, 1.05]}>
        <coneGeometry args={[0.42, 0.7, 4]} />
        <meshStandardMaterial color="#8A3A2A" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.15, 1.05]}>
        <boxGeometry args={[0.05, 0.35, 0.05]} />
        <meshStandardMaterial color="#F7E8C0" emissive={new THREE.Color("#FFE0A0").multiplyScalar(noche)} />
      </mesh>
      <mesh position={[0, 3.2, 1.05]}>
        <boxGeometry args={[0.22, 0.05, 0.05]} />
        <meshStandardMaterial color="#F7E8C0" emissive={new THREE.Color("#FFE0A0").multiplyScalar(noche)} />
      </mesh>
      {/* plazoleta y casas vecinas */}
      <mesh receiveShadow position={[0, -0.9, 0.3]}>
        <cylinderGeometry args={[2.4, 3.4, 1.8, 24]} />
        <meshStandardMaterial color="#8C8478" roughness={0.95} />
      </mesh>
      {[[-1.5, 0.2, -0.6, 0.8, 0.5, 1.1], [1.5, 0.2, 0.2, 0.9, 0.45, 0.8]].map((b, i) => (
        <mesh key={i} castShadow receiveShadow position={[b[0], b[1], b[2]]}>
          <boxGeometry args={[b[3], b[4], b[5]]} />
          <meshStandardMaterial color="#D9CBB8" emissive={new THREE.Color("#FFB860").multiplyScalar(noche * 0.4)} roughness={0.8} />
        </mesh>
      ))}
      <pointLight position={[0, 2.5, 2.5]} intensity={noche * 30} distance={14} color="#FFD8A0" />
    </group>
  );
};

const Teleferico: React.FC<{ t: number; noche: number }> = ({ t, noche }) => {
  const curva = useMemo(() => {
    const pts = Array.from({ length: 30 }, (_, i) => new THREE.Vector3(...cabina(i / 29)));
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  const c = cabina(cabinaU(t));
  const c2 = cabina((cabinaU(t) + 0.5) % 1);
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curva, 80, 0.025, 6, false]} />
        <meshStandardMaterial color="#2A2A2A" />
      </mesh>
      {[c, c2].map((p, i) => (
        <group key={i} position={[p[0], p[1] - 0.6, p[2]]} scale={1.6}>
          <mesh castShadow>
            <boxGeometry args={[0.55, 0.55, 0.75]} />
            <meshStandardMaterial color="#C8372D" roughness={0.4} metalness={0.2} emissive={new THREE.Color("#FFB070").multiplyScalar(noche * 0.5)} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <boxGeometry args={[0.04, 0.3, 0.04]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        </group>
      ))}
      {[CABLE_A].map((p, i) => (
        <mesh key={i} castShadow position={[p[0], altura(p[0], p[2]) + 0.25, p[2]]}>
          <boxGeometry args={[0.8, 0.6, 0.7]} />
          <meshStandardMaterial color="#E8E2D6" emissive={new THREE.Color("#FFC080").multiplyScalar(noche * 0.4)} />
        </mesh>
      ))}
    </group>
  );
};

const Nubes: React.FC<{ t: number; tod: number }> = ({ t, tod }) => {
  const items = useMemo(() => {
    const r = mulberry32(99);
    return Array.from({ length: 16 }, (_, i) => ({
      tex: texturaNube(100 + i),
      x: -160 + r() * 320,
      y: 46 + r() * 30,
      z: -140 + r() * 300,
      s: 50 + r() * 60,
      v: 0.6 + r() * 0.8,
    }));
  }, []);
  const tinte = mixC("#FFE2C0", "#E07A6A", tod / 0.45).lerp(col("#2A2A48"), smoothstep(0.5, 0.9, tod));
  return (
    <group>
      {items.map((n, i) => (
        <sprite key={i} position={[((n.x + t * n.v + 200) % 400) - 200, n.y, n.z]} scale={[n.s, n.s * 0.42, 1]}>
          <spriteMaterial map={n.tex} color={tinte} transparent depthWrite={false} opacity={0.75 - smoothstep(0.6, 1, tod) * 0.35} fog={false} />
        </sprite>
      ))}
    </group>
  );
};

// Polvo/bruma iluminada en primer plano
const Polvo: React.FC<{ t: number; tod: number }> = ({ t, tod }) => {
  const { pts, mat } = useMemo(() => {
    const r = mulberry32(5);
    const p: number[] = [];
    for (let i = 0; i < 1500; i++) p.push(-60 + r() * 120, 1 + r() * 40, -60 + r() * 140);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({ size: 0.1, map: texturaBrillo(), color: "#FFD9A8", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    return { pts: new THREE.Points(g, mat), mat };
  }, []);
  pts.position.set(Math.sin(t * 0.1) * 2, Math.sin(t * 0.07) * 1, t * 0.3);
  mat.opacity = 0.18 * (1 - smoothstep(0.4, 0.8, tod));
  return <primitive object={pts} />;
};

export const Escena: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const tod = horaDelDia(t);
  const luces = lucesCiudad(t);
  const noche = smoothstep(0.45, 0.85, tod);
  const { camera, scene, gl } = useThree();
  const cam = camara(t);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.set(...cam.pos);
  pc.up.set(Math.sin(cam.roll), Math.cos(cam.roll), 0);
  pc.lookAt(...cam.mira);
  pc.fov = cam.fov;
  pc.near = 0.1;
  pc.far = 2000;
  pc.updateProjectionMatrix();

  const cc = coloresCielo(tod);
  const fogColor = cc.horizonte.clone().lerp(cc.cenit, 0.25);
  if (!scene.fog) scene.fog = new THREE.Fog(fogColor, 60, 320);
  const fog = scene.fog as THREE.Fog;
  fog.color.copy(fogColor);
  fog.near = lerp(55, 40, noche);
  fog.far = lerp(330, 240, noche);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = lerp(1.0, 1.15, noche);

  const sd = solDir(tod);
  const sunInt = Math.max(0, Math.min(1, (sd[1] + 0.03) * 7)) * 4.2;
  const sunCol = cc.sol.clone().lerp(col("#FFD8A0"), 0.3);
  const sunPos: [number, number, number] = [sd[0] * 150, Math.max(sd[1], 0.02) * 150, sd[2] * 150];

  return (
    <>
      <Cielo tod={tod} />
      <hemisphereLight args={[cc.cenit.clone().lerp(cc.horizonte, 0.3), col("#2A1A14"), lerp(0.55, 0.25, noche)]} />
      <ambientLight intensity={0.05} />
      <directionalLight
        position={sunPos}
        intensity={sunInt}
        color={sunCol}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
        shadow-camera-near={1}
        shadow-camera-far={400}
      />
      {/* resplandor del crepúsculo: el horizonte occidental ilumina la cara de los cerros */}
      <directionalLight position={[-20, 25, 160]} intensity={Math.sin(Math.PI * clamp((tod - 0.12) / 0.75)) * 1.6} color={cc.horizonte} />
      {/* luz de luna fría para la noche */}
      <directionalLight position={[-60, 120, 60]} intensity={noche * 0.8} color="#8098E0" />
      <Terreno />
      <Arboles />
      <Ciudad luces={luces} dia={1 - noche} />
      <Alumbrado luces={luces} />
      <Santuario noche={noche} />
      <Teleferico t={t} noche={noche} />
      <Nubes t={t} tod={tod} />
      <Polvo t={t} tod={tod} />
    </>
  );
};

export { PEAK_Z };
