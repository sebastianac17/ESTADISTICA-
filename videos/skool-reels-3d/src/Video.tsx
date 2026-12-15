import React, { useEffect, useLayoutEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig, getStaticFiles } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, N8AO, ChromaticAberration } from "@react-three/postprocessing";
import { SceneView, camFor } from "./scenes/Scenes";
import { K } from "./scenes/Kit";
import { FONT, fontsReady } from "./lib/fonts";
import { clamp, prog, springA, noise1 } from "./lib/core";
import { WORDS, FPS, CUTS, SCENES, sceneAt, SP } from "./timeline";
import TEMARIO from "../temario.json";

const COM: any = { ...(TEMARIO as any).comunidad, ...(SP.cta ?? {}) };
const MARCA: any = (TEMARIO as any).marca ?? { nombre: "PUBLICIDADS" };
const CTA_T0 = SCENES[SCENES.length - 1].t0;

const Rig: React.FC<{ t: number }> = ({ t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const { i, s } = sceneAt(t); const c = camFor(s.e, t - s.t0, s.t1 - s.t0, i === 0);
    c.p.x += noise1(t * 0.5, 1) * 0.025; c.p.y += noise1(t * 0.5, 2) * 0.02;
    cam.position.copy(c.p); cam.fov = c.fov; cam.near = 0.05; cam.far = 100; cam.updateProjectionMatrix(); cam.lookAt(c.l);
  });
  return null;
};

/** logo de marca arriba al centro (pastilla) */
const Brand: React.FC<{ t: number }> = ({ t }) => {
  const nm = String(MARCA.nombre); const cut = nm.toUpperCase().endsWith("ADS") ? nm.length - 3 : nm.length;
  const o = clamp(t / 0.3) * (1 - prog(t, CTA_T0 - 0.1, CTA_T0 + 0.2));
  return <div style={{ position: "absolute", top: 108, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ padding: "14px 34px 18px", borderRadius: 60, background: "rgba(6,9,22,0.85)", border: "2px solid rgba(80,120,255,0.55)", boxShadow: "0 0 24px rgba(47,107,255,0.25)", fontFamily: FONT, fontWeight: 900, fontSize: 34, letterSpacing: 0.5, position: "relative" }}>
      <span style={{ color: "#fff" }}>{nm.slice(0, cut).toUpperCase()}</span><span style={{ color: "#4d8bff" }}>{nm.slice(cut).toUpperCase()}</span>
      {cut < nm.length && <svg width="62" height="16" style={{ position: "absolute", right: 30, bottom: 6 }}><path d="M3 3 Q31 17 59 3" stroke="#4d8bff" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M50 1 L59 3 L54 11" stroke="#4d8bff" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>}
    </div>
  </div>;
};

// ---------- subtítulos: gris → blanco al decirse; palabra clave con caja de selección azul ----------
type Wd = { t: string; a: number; b: number };
const PHRASES: Wd[][] = (() => { const out: Wd[][] = []; let cur: Wd[] = []; let len = 0;
  WORDS.forEach((w) => { cur.push(w); len += w.t.length + 1; if (/[.,:?!…]$/.test(w.t) || len > 24 || cur.length >= 5) { out.push(cur); cur = []; len = 0; } }); if (cur.length) out.push(cur); return out; })();
const norm = (s: string) => s.toLowerCase().replace(/[¿¡.,:;?!…"]/g, "");
const HOT = new Set((SP.destacar ?? []).map((w: string) => norm(w)));
const Captions: React.FC<{ t: number }> = ({ t }) => {
  if (t >= CTA_T0 - 0.05) return null;
  const ph = PHRASES.find((p, i) => t >= p[0].a - 0.08 && t < (PHRASES[i + 1]?.[0].a ?? 99) - 0.08 && t < p[p.length - 1].b + 0.6);
  if (!ph) return null;
  const k = springA((t - ph[0].a + 0.08) * 30, 0.5, 0.7);
  return <div style={{ position: "absolute", top: 300, left: 80, right: 80, textAlign: "center", fontFamily: FONT, fontSize: 64, lineHeight: 1.22, opacity: clamp(k * 1.5), transform: `translateY(${(1 - k) * 12}px)` }}>
    {ph.map((w, i) => {
      const said = t >= w.a - 0.04; const hot = HOT.has(norm(w.t)); const box = hot && said && t < w.b + 0.5;
      return <span key={i} style={{ position: "relative", display: "inline-block", margin: "0 9px", fontWeight: said ? 800 : 500, color: said ? "#ffffff" : "rgba(220,225,245,0.55)", textShadow: "0 3px 14px rgba(0,0,0,0.75)" }}>
        {w.t}
        {box && <span style={{ position: "absolute", left: -8, right: -8, top: 0, bottom: -2, border: `3px solid ${K.blue}`, background: "rgba(47,107,255,0.14)" }}>
          {[[-7, -7], [null, -7], [-7, null], [null, null]].map(([l, tp], q) => <span key={q} style={{ position: "absolute", width: 11, height: 11, background: "#fff", border: `2px solid ${K.blue}`, left: l ?? undefined, right: l === null ? -7 : undefined, top: tp ?? undefined, bottom: tp === null ? -7 : undefined }} />)}
        </span>}
      </span>;
    })}
  </div>;
};

/** tarjeta final de venta (como el cierre de la referencia) */
const CtaCard: React.FC<{ t: number }> = ({ t }) => {
  if (t < CTA_T0) return null; const u = t - CTA_T0; const s = (d: number) => springA((u - d) * 30, 0.3, 0.5); const pulse = 1 + 0.035 * Math.sin(u * 6);
  const mods: string[] = COM.modulos_card ?? [];
  return <AbsoluteFill>
    <div style={{ position: "absolute", top: 120, width: "100%", textAlign: "center", transform: `scale(${0.7 + 0.3 * s(0)})`, opacity: clamp(s(0) * 1.5) }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, letterSpacing: 8, color: "#9fb8ff" }}>COMUNIDAD</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 104, lineHeight: 1, backgroundImage: "linear-gradient(180deg,#ffffff 10%,#9cc0ff 55%,#2f6bff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", filter: "drop-shadow(0 0 18px rgba(47,107,255,0.7)) drop-shadow(0 6px 0 #0b1a55)" }}>{String(COM.nombre).toUpperCase()}</div>
    </div>
    <div style={{ position: "absolute", top: 1080, left: 70, right: 70, padding: "34px 40px", borderRadius: 36, background: "linear-gradient(180deg, rgba(14,34,48,0.94), rgba(8,16,30,0.94))", border: `3px solid ${K.green}`, boxShadow: `0 0 40px rgba(46,229,157,0.35)`, transform: `translateY(${(1 - s(0.25)) * 60}px)`, opacity: clamp(s(0.25) * 1.5), textAlign: "center" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
        {mods.map((m, i) => <span key={m} style={{ opacity: clamp(s(0.45 + i * 0.12) * 1.4), fontFamily: FONT, fontWeight: 800, fontSize: 28, color: "#fff", padding: "8px 18px", borderRadius: 30, background: "rgba(47,107,255,0.25)", border: "2px solid rgba(110,150,255,0.6)" }}>{m}</span>)}
      </div>
      <div style={{ marginTop: 18, fontFamily: FONT, fontWeight: 900, fontSize: 150, lineHeight: 1, color: K.green, textShadow: "0 0 30px rgba(46,229,157,0.6)", transform: `scale(${0.6 + 0.4 * s(0.6)})` }}>{COM.precio}<span style={{ fontSize: 50, color: "#d8ffe9" }}>{COM.periodo}</span></div>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#cfe9dd" }}>en Skool · cancela cuando quieras</div>
      <div style={{ display: "inline-block", marginTop: 22, padding: "20px 60px", borderRadius: 60, background: `linear-gradient(180deg,#5dffb9,${K.green})`, fontFamily: FONT, fontWeight: 900, fontSize: 46, color: K.ink, transform: `scale(${pulse * (0.7 + 0.3 * s(0.8))})`, boxShadow: "0 10px 40px rgba(46,229,157,0.5)" }}>{COM.cta_big}</div>
    </div>
    <div style={{ position: "absolute", top: 1590, width: "100%", textAlign: "center", opacity: clamp(s(1.0) * 1.4) }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 36, color: "#8fb2ff" }}>{COM.web}</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "14px 40px", borderRadius: 40, border: `3px solid ${K.green}`, fontFamily: FONT, fontWeight: 900, fontSize: 34, letterSpacing: 2, color: "#fff" }}>{COM.cta_small}</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 56, color: K.green, lineHeight: 0.6, marginTop: 14, transform: `translateY(${Math.abs(Math.sin(u * 4)) * 12}px)` }}>⌄<br />⌄</div>
    </div>
  </AbsoluteFill>;
};

/** glitch RGB en cada corte (como la referencia) */
const glitchAmt = (t: number) => { const c = CUTS.find((x) => t >= x - 0.1 && t < x + 0.13); return c === undefined ? 0 : 1 - Math.abs(t - c) / 0.13; };
const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ opacity: 0.04, mixBlendMode: "overlay" }}><svg width="100%" height="100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 12} /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg></AbsoluteFill>);

export const Video: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const { width, height } = useVideoConfig();
  const [h] = useState(() => delayRender("fonts")); const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  const hasMix = getStaticFiles().some((f) => f.name === "mix.wav");
  const { i, s } = sceneAt(t); const g = glitchAmt(t); const jx = g > 0 ? Math.round(noise1(frame * 7.3, 3) * 26 * g) : 0;
  const filt = g > 0 ? `drop-shadow(${10 * g}px 0 0 rgba(255,0,80,0.7)) drop-shadow(${-10 * g}px 0 0 rgba(0,220,255,0.7))` : "none";
  return (
    <AbsoluteFill style={{ background: K.bg0 }}>
      <AbsoluteFill style={{ transform: `translateX(${jx}px)`, filter: filt }}>
        {ready && (
          <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 34, position: [0, 0.6, 6] }}>
            <Rig t={t} />
            <SceneView key={i} e={s.e} u={t - s.t0} d={s.t1 - s.t0} t={t} hook={i === 0} com={COM} />
            <EffectComposer multisampling={4} enableNormalPass={false}>
              <N8AO aoRadius={0.6} distanceFalloff={0.6} intensity={2.2} quality="medium" halfRes />
              <Bloom mipmapBlur luminanceThreshold={0.78} luminanceSmoothing={0.25} intensity={0.75} radius={0.7} />
              <ChromaticAberration offset={new THREE.Vector2(0.0006 + g * 0.006, 0.0004)} radialModulation modulationOffset={0.35} />
              <Vignette offset={0.3} darkness={0.5} />
            </EffectComposer>
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      {g > 0 && <AbsoluteFill style={{ mixBlendMode: "screen", opacity: g * 0.55, background: "radial-gradient(ellipse at 85% 30%, rgba(120,90,255,0.9), rgba(47,107,255,0.35) 35%, transparent 65%)" }} />}
      {g > 0.3 && <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 6px)` }} />}
      {ready && <><Brand t={t} /><Captions t={t} /><CtaCard t={t} /></>}
      <Grain frame={frame} />
      <Audio src={staticFile(hasMix ? "mix.wav" : "voz.wav")} />
    </AbsoluteFill>
  );
};
