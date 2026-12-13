import * as THREE from "three";
import React, { useMemo } from "react";
export const SUN_DIR = new THREE.Vector3(-0.62, 0.62, -0.48).normalize();
/** Cielo de atardecer: degradado + halo solar (sin texturas externas) */
export const SkyDome: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN_DIR } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 uSun;
      void main(){ float h = clamp(vDir.y,-0.2,1.0);
        vec3 zen = vec3(0.24,0.45,0.72), mid = vec3(0.55,0.70,0.86), hor = vec3(1.0,0.80,0.58);
        vec3 c = mix(hor, mid, smoothstep(0.0,0.22,h)); c = mix(c, zen, smoothstep(0.2,0.75,h));
        float s = max(dot(normalize(vDir), uSun), 0.0);
        c += vec3(1.0,0.72,0.42)*pow(s,8.0)*0.55 + vec3(1.0,0.9,0.7)*pow(s,250.0)*2.5;
        // nubes altas suaves
        vec2 q = vDir.xz/(vDir.y+0.25);
        float cl = smoothstep(0.55,0.95, 0.5+0.5*sin(q.x*3.1+sin(q.y*2.3))*cos(q.y*1.7+q.x*0.6));
        c = mix(c, vec3(1.0,0.93,0.85), cl*0.35*smoothstep(0.03,0.3,h));
        gl_FragColor = vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  return <mesh material={mat} scale={900} renderOrder={-10}><sphereGeometry args={[1, 48, 24]} /></mesh>;
};
