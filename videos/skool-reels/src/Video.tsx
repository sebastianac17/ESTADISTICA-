import React, { useEffect, useLayoutEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig, getStaticFiles } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { SceneView, camFor } from "./scenes/Scenes";
import { MARCA, P } from "./scenes/Icons";
import { EffectComposer, Bloom, Vignette, HueSaturation, BrightnessContrast } from "@react-three/postprocessing";
import { Img } from "remotion";
import { FONT, SERIF, fontsReady } from "./lib/fonts";
import { clamp, prog, springA, noise1 } from "./lib/core";
import { WORDS, FPS, CUTS, SCENES, sceneAt, SP, DUR } from "./timeline";
import TEMARIO from "../temario.json";

const C = { cream: P.cream, caramel: P.caramel, gold: P.gold, blue: P.blue, ink: P.ink };
const MODS = (TEMARIO as any).modulos.map((m: any) => m.nombre);
const COM = { ...(TEMARIO as any).comunidad, ...(SP.cta ?? {}) };

const Rig: React.FC<{ t: number }> = ({ t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const { i, s } = sceneAt(t); const c = camFor(s.e, t - s.t0, s.t1 - s.t0, i === 0);
    c.p.x += noise1(t * 0.5, 1) * 0.03; c.p.y += noise1(t * 0.5, 2) * 0.02;
    cam.position.copy(c.p); cam.fov = c.fov; cam.near = 0.05; cam.far = 200; cam.updateProjectionMatrix(); cam.lookAt(c.l); cam.rotateZ(noise1(t * 0.3, 7) * 0.008);
  });
  return null;
};

// ---------- subtítulos karaoke ----------
type Wd = { t: string; a: number; b: number };
const PHRASES: Wd[][] = (() => { const out: Wd[][] = []; let cur: Wd[] = []; let len = 0;
  WORDS.forEach((w) => { cur.push(w); len += w.t.length + 1; if (/[.,:?!…]$/.test(w.t) || len > 19 || cur.length >= 4) { out.push(cur); cur = []; len = 0; } }); if (cur.length) out.push(cur); return out; })();
const HOT = new RegExp(`^(${(SP.destacar ?? []).map((w: string) => w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") || "zzzz"})`, "i");
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const ph = PHRASES.find((p, i) => t >= p[0].a - 0.08 && t < (PHRASES[i + 1]?.[0].a ?? 99) - 0.08 && t < p[p.length - 1].b + 0.7);
  if (!ph) return null;
  const pin = springA((t - ph[0].a + 0.08) * 30, 0.45, 0.6);
  return (
    <div style={{ position: "absolute", top: 225, left: 60, right: 60, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 66, lineHeight: 1.2, transform: `translateY(${(1 - pin) * 16}px)`, opacity: clamp(pin * 1.4) }}>
      {ph.map((w, i) => {
        const on = t >= w.a - 0.04 && t < w.b + 0.1, past = t >= w.b + 0.1; const hot = HOT.test(w.t.replace(/[¿¡]/g, "").toLowerCase());
        const s = on ? 1 + 0.07 * Math.max(0, 1 - (t - w.a) * 6) : 1;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", margin: "0 9px", color: on ? (hot ? C.gold : "#fff") : past ? (hot ? "rgba(243,199,102,0.92)" : "rgba(255,255,255,0.9)") : "rgba(255,255,255,0.42)", transform: `scale(${s})`, textShadow: "0 3px 16px rgba(0,0,0,0.8), 0 0 2px rgba(0,0,0,0.9)" }}>
            {w.t}
            {on && <span style={{ position: "absolute", left: -10, right: -10, top: -2, bottom: -2, border: `3px solid ${C.caramel}`, borderRadius: 12, background: "rgba(227,154,59,0.16)", boxShadow: "0 0 22px rgba(227,154,59,0.55)" }}>
              {[[-6, -6], [-6, "auto"], ["auto", -6], ["auto", "auto"]].map(([l, tp], k) => <span key={k} style={{ position: "absolute", width: 10, height: 10, borderRadius: 5, background: C.cream, border: `2px solid ${C.caramel}`, left: l === "auto" ? undefined : l as number, right: l === "auto" ? -6 : undefined, top: tp === "auto" ? undefined : tp as number, bottom: tp === "auto" ? -6 : undefined }} />)}
            </span>}
          </span>);
      })}
    </div>
  );
};

const pop = (t: number, t0: number, t1: number) => ({ s: springA((t - t0) * 30, 0.32, 0.5), o: (t < t0 || t > t1 + 0.3) ? 0 : 1 - prog(t, t1, t1 + 0.3) });
const Chip: React.FC<{ t: number; t0: number; t1: number; big: string; small?: string; top?: number; serif?: boolean }> = ({ t, t0, t1, big, small, top = 1400, serif }) => {
  const { s, o } = pop(t, t0, t1); if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * s})`, maxWidth: 900, padding: "18px 40px 20px", borderRadius: 28, background: "linear-gradient(180deg, rgba(22,26,48,0.88), rgba(10,12,26,0.86))", border: `2px solid ${C.gold}`, boxShadow: "0 14px 44px rgba(0,0,0,0.5), 0 0 34px rgba(243,199,102,0.28), inset 0 1px 0 rgba(255,255,255,0.15)", textAlign: "center" }}>
        <div style={{ fontFamily: serif ? `"${SERIF}"` : FONT, fontStyle: serif ? "italic" : "normal", fontWeight: 900, fontSize: big.length > 14 ? 60 : 76, lineHeight: 1.05, backgroundImage: `linear-gradient(180deg, #ffe7a6, ${C.gold} 55%, ${C.caramel})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{big}</div>
        {small && <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 27, color: "rgba(255,244,220,0.9)", letterSpacing: 3, marginTop: 8, textTransform: "uppercase" }}>{small}</div>}
      </div>
    </div>
  );
};
/** encabezado de serie: módulo de la comunidad */
const Header: React.FC<{ t: number }> = ({ t }) => {
  const o = prog(t, 0.2, 0.6) * (1 - prog(t, SCENES[SCENES.length - 1].t0 - 0.2, SCENES[SCENES.length - 1].t0));
  return <div style={{ position: "absolute", top: 120, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "10px 24px", borderRadius: 40, background: "rgba(10,12,26,0.6)", border: "1.5px solid rgba(243,199,102,0.6)", fontFamily: FONT, fontWeight: 800, fontSize: 24, letterSpacing: 4, color: C.cream }}>
      <span style={{ width: 12, height: 12, borderRadius: 6, background: C.caramel, boxShadow: `0 0 12px ${C.caramel}` }} />MÓDULO · {String(SP.modulo).toUpperCase()}
    </div></div>;
};
const Title: React.FC<{ t: number }> = ({ t }) => {
  const { s, o } = pop(t, 0.5, Math.min(3.2, SCENES[0].t1 - 0.3)); if (o <= 0 || !SP.titulo) return null;
  const main: string = SP.titulo.main;
  return <div style={{ position: "absolute", top: 1370, width: "100%", textAlign: "center", opacity: o, transform: `translateY(${(1 - s) * 30}px)` }}>
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, letterSpacing: 10, color: C.cream, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{SP.titulo.kicker}</div>
    <div style={{ fontFamily: `"${SERIF}"`, fontStyle: "italic", fontWeight: 900, fontSize: main.length > 16 ? 96 : 124, lineHeight: 1.05, padding: "0 50px", backgroundImage: `linear-gradient(180deg, #ffeab0, ${C.gold} 50%, ${C.caramel})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.65))" }}>{main}</div>
    <div style={{ margin: "14px auto 0", width: 120 * s, height: 4, borderRadius: 2, background: C.caramel }} />
  </div>;
};
/** progreso por escenas (retención) */
const Steps: React.FC<{ t: number }> = ({ t }) => {
  const n = SCENES.length - 1; const { i } = sceneAt(t); if (i >= n) return null;
  return <div style={{ position: "absolute", top: 1660, width: "100%", display: "flex", justifyContent: "center", gap: 14, opacity: prog(t, 0.4, 0.8) }}>
    {Array.from({ length: n }, (_, k) => <div key={k} style={{ width: k === i ? 54 : 16, height: 16, borderRadius: 8, background: k <= i ? `linear-gradient(90deg, ${C.caramel}, ${C.gold})` : "rgba(255,255,255,0.25)", boxShadow: k === i ? "0 0 14px rgba(243,199,102,0.8)" : "none" }} />)}
  </div>;
};
/** llamado a la acción final */
const CTA: React.FC<{ t: number }> = ({ t }) => {
  const s0 = SCENES[SCENES.length - 1].t0; if (t < s0 + 0.2) return null;
  const s = springA((t - s0 - 0.2) * 30, 0.3, 0.45); const pulse = 1 + 0.04 * Math.sin((t - s0) * 6);
  return <div style={{ position: "absolute", top: 1380, width: "100%", textAlign: "center" }}>
    <div style={{ display: "inline-block", transform: `scale(${(0.6 + 0.4 * s) * pulse})`, padding: "26px 70px", borderRadius: 60, background: `linear-gradient(180deg, #ffe08a, ${C.gold} 45%, ${C.caramel})`, boxShadow: "0 16px 50px rgba(227,154,59,0.55), 0 0 0 6px rgba(255,244,220,0.25)", fontFamily: FONT, fontWeight: 900, fontSize: 70, color: C.ink, letterSpacing: 1 }}>{COM.cta_big}</div>
    <div style={{ marginTop: 26, fontFamily: FONT, fontWeight: 800, fontSize: 34, color: C.cream, opacity: prog(t, s0 + 0.6, s0 + 1.0), textShadow: "0 2px 10px #000" }}>{COM.cta_small}</div>
    <div style={{ marginTop: 14, fontFamily: FONT, fontWeight: 800, fontSize: 24, letterSpacing: 6, color: "rgba(255,244,220,0.75)", opacity: prog(t, s0 + 0.8, s0 + 1.1) }}>POR {String(MARCA.nombre).toUpperCase()}{MARCA.slogan ? ` · ${String(MARCA.slogan).toUpperCase()}` : ""}</div>
    <div style={{ marginTop: 6, fontFamily: FONT, fontWeight: 900, fontSize: 60, color: C.gold, opacity: prog(t, s0 + 0.9, s0 + 1.2), transform: `translateY(${Math.abs(Math.sin((t - s0) * 4)) * 14}px)` }}>↓</div>
  </div>;
};
/** sello de marca persistente (logo o monograma + handle) */
const LOGO = getStaticFiles().some((f) => f.name === "marca/logo.png");
const INI = String(MARCA.nombre).split(/\s+/).filter((w: string) => !/^(tu|de|la|el)$/i.test(w)).map((w: string) => w[0]).join("").slice(0, 2).toUpperCase() || "M";
const Bug: React.FC<{ t: number }> = ({ t }) => {
  const k = springA((t - 0.15) * 30, 0.3, 0.5); const sh = ((t * 0.35) % 1) * 260 - 60;
  return <div style={{ position: "absolute", top: 46, left: 56, display: "flex", alignItems: "center", gap: 14, opacity: clamp(k), transform: `translateX(${(1 - k) * -30}px)` }}>
    <div style={{ width: 64, height: 64, borderRadius: 32, overflow: "hidden", position: "relative", background: `linear-gradient(140deg, #fff0bd, ${C.gold} 45%, ${C.caramel})`, boxShadow: `0 0 18px ${C.caramel}99, inset 0 0 0 2px rgba(255,255,255,0.5)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {LOGO ? <Img src={staticFile("marca/logo.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontFamily: `"${SERIF}"`, fontStyle: "italic", fontWeight: 900, fontSize: 32, color: C.ink }}>{INI}</span>}
      <div style={{ position: "absolute", top: 0, bottom: 0, left: sh, width: 18, background: "rgba(255,255,255,0.55)", transform: "skewX(-20deg)", filter: "blur(3px)" }} />
    </div>
    <div style={{ lineHeight: 1.05 }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 26, letterSpacing: 3, color: "#fff", textShadow: "0 2px 8px rgba(0,0,0,0.7)" }}>{MARCA.nombre}</div>
      {MARCA.handle && <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 20, color: C.gold, letterSpacing: 1 }}>{MARCA.handle}</div>}
    </div>
  </div>;
};
/** fuga de luz cálida/fría animada (look cinematográfico) */
const Leak: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 40% at ${85 + 8 * Math.sin(t * 0.4)}% ${8 + 5 * Math.sin(t * 0.3)}%, ${C.caramel}55, transparent 70%)` }} />
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 55% 35% at ${10 + 6 * Math.cos(t * 0.35)}% 88%, ${P.cyan}33, transparent 70%)` }} />
  </AbsoluteFill>
);
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const c = CUTS.find((x) => Math.abs(t - x) < 0.16); if (c === undefined) return null;
  const a = Math.pow(1 - Math.abs(t - c) / 0.16, 2);
  return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #fff7e6, #ffd9a0 60%, #e39a3b)", opacity: a * 0.75 }} />;
};
const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ opacity: 0.05, mixBlendMode: "overlay" }}>
    <svg width="100%" height="100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 12} /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg>
  </AbsoluteFill>);

export const Video: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const { width, height } = useVideoConfig();
  const [h] = useState(() => delayRender("fonts")); const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  const hasMix = getStaticFiles().some((f) => f.name === "mix.wav");
  const { i, s } = sceneAt(t);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {ready && (
        <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 40, position: [0, 1, 6] }} style={{ filter: "contrast(1.06) saturate(1.12)" }}>
          <Rig t={t} />
          <SceneView key={i} e={s.e} u={t - s.t0} d={s.t1 - s.t0} t={t} hook={i === 0} nombre={COM.nombre} mods={MODS} />
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur luminanceThreshold={0.78} luminanceSmoothing={0.2} intensity={0.75} radius={0.7} />
            <HueSaturation saturation={0.08} />
            <BrightnessContrast contrast={0.06} />
            <Vignette offset={0.32} darkness={0.55} />
          </EffectComposer>
        </ThreeCanvas>
      )}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,6,15,0.55) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 72%, rgba(4,6,15,0.5) 100%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(2,4,12,0.55) 100%)" }} />
      <Leak t={t} />
      {ready && <>
        <Bug t={t} />
        <Header t={t} />
        <Captions t={t} />
        <Title t={t} />
        {SCENES.map((sc, k) => sc.chip && <Chip key={k} t={t} t0={sc.t0 + (k === 0 ? 3.3 : 0.45)} t1={sc.t1 - 0.2} big={sc.chip.big} small={sc.chip.small} serif={sc.chip.serif} />)}
        <Steps t={t} />
        <CTA t={t} />
      </>}
      <Flash t={t} />
      <Grain frame={frame} />
      <Audio src={staticFile(hasMix ? "mix.wav" : "voz.wav")} />
    </AbsoluteFill>
  );
};
