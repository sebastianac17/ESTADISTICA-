import React, { useEffect, useLayoutEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig, getStaticFiles } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { World } from "./World";
import { cameraAt } from "./camera";
import { FONT, fontsReady } from "./lib/fonts";
import { clamp, prog, springA, easeOut } from "./lib/core";
import { WORDS, FPS, CUTS, INSIDE, EV, S } from "./timeline";

const Rig: React.FC<{ t: number }> = ({ t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { const c = cameraAt(t); cam.position.copy(c.p); cam.fov = c.fov; cam.near = INSIDE(t) ? 0.02 : 0.15; cam.far = 1400; cam.updateProjectionMatrix(); cam.lookAt(c.l); cam.rotateZ(c.roll); });
  return null;
};

// ---------- subtítulos karaoke (arriba) ----------
type Wd = { t: string; a: number; b: number };
const PHRASES: Wd[][] = (() => { const out: Wd[][] = []; let cur: Wd[] = []; let len = 0;
  WORDS.forEach((w) => { cur.push(w); len += w.t.length + 1; if (/[.,:?!…]$|\.\.\.$/.test(w.t) || len > 20 || cur.length >= 4) { out.push(cur); cur = []; len = 0; } }); if (cur.length) out.push(cur); return out; })();
const HOT = /^(1932|221|quince|cuatro|dinamita|túneles|lago|presa|río|montaña|Hoover|Colorado|edificio|concreto|seco)/i;
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const ph = PHRASES.find((p, i) => t >= p[0].a - 0.08 && t < (PHRASES[i + 1]?.[0].a ?? 99) - 0.08 && t < p[p.length - 1].b + 0.9);
  if (!ph) return null;
  const pin = springA((t - ph[0].a + 0.08) * 30, 0.45, 0.6);
  return (
    <div style={{ position: "absolute", top: 205, left: 60, right: 60, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 64, lineHeight: 1.18, transform: `translateY(${(1 - pin) * 14}px)`, opacity: clamp(pin * 1.4) }}>
      {ph.map((w, i) => {
        const on = t >= w.a - 0.04 && t < w.b + 0.12, past = t >= w.b + 0.12; const hot = HOT.test(w.t.replace(/[¿¡]/g, ""));
        const s = on ? 1 + 0.06 * Math.max(0, 1 - (t - w.a) * 6) : 1;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", margin: "0 9px", color: on ? (hot ? "#ffd23f" : "#ffffff") : past ? (hot ? "rgba(255,210,63,0.9)" : "rgba(255,255,255,0.88)") : "rgba(255,255,255,0.42)", transform: `scale(${s})`, textShadow: "0 3px 14px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.9)" }}>
            {w.t}
            {on && <span style={{ position: "absolute", left: -10, right: -10, top: -2, bottom: -2, border: "3px solid #3d8bff", borderRadius: 10, boxShadow: "0 0 18px rgba(61,139,255,0.55)" }}>
              {[[-6, -6], [-6, "auto"], ["auto", -6], ["auto", "auto"]].map(([l, tp], k) => <span key={k} style={{ position: "absolute", width: 10, height: 10, borderRadius: 5, background: "#fff", border: "2px solid #3d8bff", left: l === "auto" ? undefined : l as number, right: l === "auto" ? -6 : undefined, top: tp === "auto" ? undefined : tp as number, bottom: tp === "auto" ? -6 : undefined }} />)}
            </span>}
          </span>);
      })}
    </div>
  );
};

// ---------- fichas de datos ----------
const Chip: React.FC<{ t: number; t0: number; t1: number; big: string; small?: string; top?: number; icon?: string }> = ({ t, t0, t1, big, small, top = 1250, icon }) => {
  if (t < t0 || t > t1 + 0.3) return null;
  const s = springA((t - t0) * 30, 0.32, 0.5), o = 1 - prog(t, t1, t1 + 0.3);
  return (
    <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * s})`, display: "flex", alignItems: "center", gap: 18, padding: "18px 34px", borderRadius: 26, background: "linear-gradient(180deg, rgba(18,22,34,0.82), rgba(10,12,20,0.78))", border: "2px solid rgba(255,210,63,0.75)", boxShadow: "0 12px 40px rgba(0,0,0,0.45), 0 0 30px rgba(255,210,63,0.25)", fontFamily: FONT }}>
        {icon && <span style={{ fontSize: 54 }}>{icon}</span>}
        <div style={{ textAlign: "center" }}>
          <div style={{ fontWeight: 900, fontSize: 78, color: "#ffd23f", letterSpacing: -1, lineHeight: 1 }}>{big}</div>
          {small && <div style={{ fontWeight: 700, fontSize: 30, color: "rgba(255,255,255,0.88)", letterSpacing: 3, marginTop: 6, textTransform: "uppercase" }}>{small}</div>}
        </div>
      </div>
    </div>
  );
};

const Flash: React.FC<{ t: number }> = ({ t }) => {
  const c = CUTS.find((x) => Math.abs(t - x) < 0.2); if (c === undefined) return null;
  const a = Math.pow(1 - Math.abs(t - c) / 0.2, 2);
  return <AbsoluteFill style={{ background: "#fff6e8", opacity: a * 0.85 }} />;
};
const Blast: React.FC<{ t: number }> = ({ t }) => { const d = t - EV.BLAST; if (d < 0 || d > 0.6) return null; return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #fff3d0, #ff9a3c 40%, transparent 75%)", opacity: Math.exp(-d * 6), mixBlendMode: "screen" }} />; };
const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ opacity: 0.06, mixBlendMode: "overlay" }}>
    <svg width="100%" height="100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 12} /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg>
  </AbsoluteFill>);

export const Video: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const { width, height } = useVideoConfig();
  const [h] = useState(() => delayRender("fonts")); const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  const hasVoice = getStaticFiles().some((f) => f.name === "voz.mp3");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {ready && (
        <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 50, position: [0, 3, -90] }}>
          <Rig t={t} />
          <World t={t} frame={frame} inside={INSIDE(t)} />
        </ThreeCanvas>
      )}
      {/* gradación: banda superior para legibilidad + viñeta cálida */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.0) 26%, rgba(0,0,0,0) 78%, rgba(0,0,0,0.35) 100%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(20,8,0,0.5) 100%)" }} />
      <Captions t={t} />
      <Chip t={t} t0={EV.MARK + 0.3} t1={S.s4 - 0.1} big="4 TÚNELES" small="2 por cada pared" />
      <Chip t={t} t0={EV.RING} t1={S.s5 - 0.1} big="Ø 15 m" small="de diámetro" top={1180} />
      <Chip t={t} t0={EV.BUILD} t1={S.s5 - 0.1} big="= 5 PISOS" top={1400} />
      <Chip t={t} t0={23.15} t1={EV.DIVERT - 0.2} big="NOV · 1932" small="se desvía el río" />
      <Chip t={t} t0={29.75} t1={S.s8 - 0.1} big="≈ 2 AÑOS" small="el río bajo la montaña" />
      <Chip t={t} t0={EV.DIM + 0.2} t1={S.s9 - 0.1} big="221 m" small="de concreto" />
      <Chip t={t} t0={EV.LAKE0 + 0.2} t1={S.s10 - 0.1} big="LAGO MEAD" small="nace el embalse" />
      <Chip t={t} t0={S.s10 + 0.3} t1={60} big="SÍGUEME" small="para más ingeniería" />
      {t > S.s10 + 0.3 && <div style={{ position: "absolute", top: 1545, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 26, color: "rgba(255,255,255,0.75)", opacity: prog(t, S.s10 + 0.6, S.s10 + 1.2) }}>Fuente: U.S. Bureau of Reclamation · Presa Hoover (1931–1936)</div>}
      <Blast t={t} />
      <Flash t={t} />
      <Grain frame={frame} />
      <Audio src={staticFile(hasVoice ? "mix.wav" : "fondo.wav")} />
    </AbsoluteFill>
  );
};
