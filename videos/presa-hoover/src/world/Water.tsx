import * as THREE from "three";
import React, { useMemo } from "react";
import { SUN_DIR } from "./Sky";

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;} vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec2 v){const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
 vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx); vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
 vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i); vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
 vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
 vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox; m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
 vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.0*dot(m,g);}
`;
/** Agua animada por frame: color de profundidad, espuma que fluye, reflejo del cielo y brillo del sol */
export const makeWater = (flow = 1) => new THREE.ShaderMaterial({
  transparent: true, fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uFlow: { value: flow }, uSun: { value: SUN_DIR }, uOpacity: { value: 1 }, uFoam: { value: 1 }, uLake: { value: 0 } }]),
  vertexShader: `varying vec3 vW; #include <fog_pars_vertex>
    void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`.replace("#include <fog_pars_vertex>", "\n#include <fog_pars_vertex>\n"),
  fragmentShader: `varying vec3 vW; uniform float uTime, uFlow, uOpacity, uFoam, uLake; uniform vec3 uSun; ${NOISE}
    #include <fog_pars_fragment>
    void main(){
      vec2 p = vW.xz; float t = uTime;
      vec2 fl = vec2(0.0, -t*1.6*uFlow);
      float n1 = snoise((p+fl)*vec2(0.9,0.35)); float n2 = snoise((p*1.9+fl*1.3)*vec2(1.0,0.5)+7.0); float n3 = snoise(p*0.18+vec2(0.0,-t*0.2));
      float lake = uLake;
      float e = 0.06; float hx = snoise((p+vec2(e,0.)+fl)*vec2(0.9,0.35)) - n1; float hz = snoise((p+vec2(0.,e)+fl)*vec2(0.9,0.35)) - n1;
      vec3 N = normalize(vec3(-hx*mix(2.2,0.6,lake), 1.0, -hz*mix(2.2,0.6,lake)));
      vec3 V = normalize(cameraPosition - vW);
      float fres = pow(1.0 - max(dot(N,V),0.0), 3.0);
      vec3 deep = vec3(0.02,0.20,0.24), shallow = vec3(0.05,0.42,0.44);
      vec3 col = mix(deep, shallow, 0.5+0.5*n3);
      vec3 sky = vec3(0.95,0.80,0.62);
      col = mix(col, sky, fres*0.45);
      vec3 H = normalize(uSun + V); float spec = pow(max(dot(N,H),0.0), 180.0);
      col += vec3(1.0,0.85,0.6)*spec*1.6;
      float foam = smoothstep(0.62, 0.95, n1*0.6+n2*0.55) * uFoam * (1.0-lake*0.85);
      col = mix(col, vec3(0.90,0.95,0.96), foam*0.7);
      gl_FragColor = vec4(col, uOpacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});
export const WaterPlane: React.FC<{ mat: THREE.ShaderMaterial; x?: number; w: number; z0: number; z1: number; y: number }> = ({ mat, x = 0, w, z0, z1, y }) => (
  <mesh material={mat} position={[x, y, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[w, z1 - z0, 1, 1]} /></mesh>
);
