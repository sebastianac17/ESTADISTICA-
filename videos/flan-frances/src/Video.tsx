import React, { useEffect, useLayoutEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig, getStaticFiles } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { World } from "./World";
import { cameraAt, project } from "./camera";
import { FONT, SERIF, fontsReady } from "./lib/fonts";
import { clamp, prog, springA, easeOut } from "./lib/core";
import { WORDS, FPS, CUTS, EV, S, DUR } from "./timeline";

// Identidad visual "Pâtisserie": crema, caramelo, oro y azul París
const C = { cream: "#fff4dc", caramel: "#e39a3b", gold: "#f3c766", blue: "#2a4ea8", ink: "#160d06" };

const Rig: React.FC<{ t: number }> = ({ t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { const c = cameraAt(t); cam.position.copy(c.p); cam.fov = c.fov; cam.near = 0.05; cam.far = 500; cam.updateProjectionMatrix(); cam.lookAt(c.l); cam.rotateZ(c.roll); });
  return null;
};

// ---------- subtítulos karaoke (arriba) ----------
type Wd = { t: string; a: number; b: number };
const PHRASES: Wd[][] = (() => { const out: Wd[][] = []; let cur: Wd[] = []; let len = 0;
  WORDS.forEach((w) => { cur.push(w); len += w.t.length + 1; if (/[.,:?!…]$/.test(w.t) || len > 19 || cur.length >= 4) { out.push(cur); cur = []; len = 0; } }); if (cur.length) out.push(cur); return out; })();
const HOT = /^(roma|flaon|flado|taillevent|1815|carême|parís|cuaresma|plano|mil|rey|reyes|flan|flanes|huevos|leche|miel|prohibida|parisino|dora|estrella|probaste)/i;
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const ph = PHRASES.find((p, i) => t >= p[0].a - 0.08 && t < (PHRASES[i + 1]?.[0].a ?? 99) - 0.08 && t < p[p.length - 1].b + 0.7);
  if (!ph) return null;
  const pin = springA((t - ph[0].a + 0.08) * 30, 0.45, 0.6);
  return (
    <div style={{ position: "absolute", top: 200, left: 60, right: 60, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 66, lineHeight: 1.2, transform: `translateY(${(1 - pin) * 16}px)`, opacity: clamp(pin * 1.4) }}>
      {ph.map((w, i) => {
        const on = t >= w.a - 0.04 && t < w.b + 0.1, past = t >= w.b + 0.1; const hot = HOT.test(w.t.replace(/[¿¡]/g, ""));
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

// ---------- fichas de datos ----------
const pop = (t: number, t0: number, t1: number) => ({ s: springA((t - t0) * 30, 0.32, 0.5), o: (t < t0 || t > t1 + 0.3) ? 0 : 1 - prog(t, t1, t1 + 0.3) });
const Chip: React.FC<{ t: number; t0: number; t1: number; big: string; small?: string; top?: number; serif?: boolean }> = ({ t, t0, t1, big, small, top = 1240, serif }) => {
  const { s, o } = pop(t, t0, t1); if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * s})`, padding: "18px 40px 20px", borderRadius: 28, background: "linear-gradient(180deg, rgba(34,22,12,0.86), rgba(16,10,6,0.84))", border: `2px solid ${C.gold}`, boxShadow: "0 14px 44px rgba(0,0,0,0.5), 0 0 34px rgba(243,199,102,0.28), inset 0 1px 0 rgba(255,255,255,0.15)", textAlign: "center" }}>
        <div style={{ fontFamily: serif ? `"${SERIF}"` : FONT, fontStyle: serif ? "italic" : "normal", fontWeight: 900, fontSize: serif ? 84 : 76, color: C.gold, letterSpacing: serif ? 0 : -1, lineHeight: 1, backgroundImage: `linear-gradient(180deg, #ffe7a6, ${C.gold} 55%, ${C.caramel})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{big}</div>
        {small && <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 28, color: "rgba(255,244,220,0.9)", letterSpacing: 3, marginTop: 8, textTransform: "uppercase" }}>{small}</div>}
      </div>
    </div>
  );
};

/** título del gancho */
const Title: React.FC<{ t: number }> = ({ t }) => {
  const { s, o } = pop(t, 0.55, 3.0); if (o <= 0) return null;
  return <div style={{ position: "absolute", top: 1180, width: "100%", textAlign: "center", opacity: o, transform: `translateY(${(1 - s) * 30}px)` }}>
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, letterSpacing: 10, color: C.cream, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>LA HISTORIA DEL</div>
    <div style={{ fontFamily: `"${SERIF}"`, fontStyle: "italic", fontWeight: 900, fontSize: 132, lineHeight: 1.05, backgroundImage: `linear-gradient(180deg, #ffeab0, ${C.gold} 50%, ${C.caramel})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.65))" }}>Flan Francés</div>
    <div style={{ margin: "14px auto 0", width: 120 * s, height: 4, borderRadius: 2, background: C.caramel }} />
  </div>;
};

/** cadena etimológica: FLADO → FLAON → FLAN */
const Etym: React.FC<{ t: number }> = ({ t }) => {
  if (t < EV.FLAON - 0.1 || t > S.s4 + 0.2) return null;
  const items = [["FLADO", "franco · «pastel plano»", EV.FLADO], ["FLAON", "francés antiguo", EV.FLAON], ["FLAN", "hoy", EV.FLADO + 0.6]] as const;
  const o = 1 - prog(t, S.s4 - 0.2, S.s4 + 0.2);
  return <div style={{ position: "absolute", top: 1150, width: "100%", display: "flex", justifyContent: "center", gap: 18, alignItems: "center", opacity: o }}>
    {items.map(([w, sm, t0], i) => { const s = springA((t - t0) * 30, 0.32, 0.5); return <React.Fragment key={w}>
      {i > 0 && <div style={{ fontFamily: FONT, fontSize: 52, fontWeight: 900, color: C.caramel, opacity: clamp(s) }}>→</div>}
      <div style={{ opacity: clamp(s * 1.5), transform: `scale(${0.6 + 0.4 * s})`, padding: "14px 22px", borderRadius: 22, background: i === 2 ? "rgba(227,154,59,0.25)" : "rgba(16,10,6,0.82)", border: `2px solid ${i === 2 ? C.caramel : "rgba(243,199,102,0.7)"}`, textAlign: "center", minWidth: 210 }}>
        <div style={{ fontFamily: `"${SERIF}"`, fontStyle: "italic", fontWeight: 900, fontSize: 64, color: C.gold, lineHeight: 1 }}>{w}</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 20, letterSpacing: 1.5, color: C.cream, marginTop: 6, textTransform: "uppercase" }}>{sm}</div>
      </div></React.Fragment>; })}
  </div>;
};

/** año gigante 1815 que cuenta desde el siglo XIV */
const Year: React.FC<{ t: number }> = ({ t }) => {
  if (t < S.s5 || t > EV.CAREME + 0.2) return null;
  const k = easeOut(prog(t, S.s5, EV.Y1815 + 0.6)); const y = Math.round(1390 + (1815 - 1390) * k); const o = 1 - prog(t, EV.CAREME - 0.25, EV.CAREME + 0.2);
  return <div style={{ position: "absolute", top: 380, width: "100%", textAlign: "center", opacity: o }}>
    <div style={{ fontFamily: `"${SERIF}"`, fontWeight: 900, fontSize: 280, lineHeight: 1, letterSpacing: -4, backgroundImage: `linear-gradient(180deg, #fff1c4, ${C.gold} 55%, ${C.caramel})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", filter: "drop-shadow(0 10px 30px rgba(0,0,0,0.7))" }}>{y}</div>
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, letterSpacing: 8, color: C.cream, textShadow: "0 2px 10px #000" }}>PARÍS</div>
  </div>;
};

/** lista de ingredientes que se va marcando */
const Recipe: React.FC<{ t: number }> = ({ t }) => {
  if (t < EV.MASA - 0.3 || t > EV.HORNO + 0.25) return null;
  const items: [string, number][] = [["Masa quebrada", EV.MASA], ["Leche", EV.LECHE], ["Huevo", EV.HUEVO], ["Azúcar", EV.AZUCAR], ["Vainilla", EV.VAIN], ["Almidón", EV.ALM]];
  const o = prog(t, EV.MASA - 0.3, EV.MASA) * (1 - prog(t, EV.HORNO - 0.1, EV.HORNO + 0.2));
  return <div style={{ position: "absolute", left: 60, top: 1080, opacity: o, padding: "22px 30px", borderRadius: 26, background: "rgba(8,18,44,0.72)", border: "2px solid rgba(110,190,255,0.55)", boxShadow: "0 0 30px rgba(80,170,255,0.25)" }}>
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 24, letterSpacing: 5, color: "#9fd8ff", marginBottom: 10 }}>LA FÓRMULA</div>
    {items.map(([w, t0], i) => { const on = t >= t0 - 0.05; const s = springA((t - t0) * 30, 0.4, 0.5);
      return <div key={w} style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: FONT, fontWeight: 800, fontSize: 38, lineHeight: 1.45, color: on ? "#fff" : "rgba(255,255,255,0.35)" }}>
        <span style={{ width: 34, height: 34, borderRadius: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `2px solid ${on ? C.gold : "rgba(255,255,255,0.35)"}`, background: on ? C.caramel : "transparent", fontSize: 24, color: C.ink, transform: `scale(${on ? 0.7 + 0.3 * s : 1})` }}>{on ? "✓" : ""}</span>{w}</div>; })}
  </div>;
};

/** etiquetas del corte con líneas guía (proyectadas desde 3D) */
const Labels: React.FC<{ t: number }> = ({ t }) => {
  if (t < S.s8 + 0.9) return null;
  const spin = (t - S.s8) * 0.05; const rot = (x: number, y: number, z: number): [number, number, number] => [x * Math.cos(spin) + z * Math.sin(spin), y, -x * Math.sin(spin) + z * Math.cos(spin)];
  const L: [string, [number, number, number], number, number][] = [["Superficie caramelizada", rot(0.32, 0.6, 1.25), 640, S.s8 + 1.0], ["Crema de vainilla", rot(0.45, 0.4, 1.45), 820, S.s8 + 1.25], ["Masa quebrada", rot(0.42, 0.16, 1.62), 1000, S.s8 + 1.5]];
  return <AbsoluteFill>
    <svg width={1080} height={1920} style={{ position: "absolute" }}>{L.map(([, p, y, t0], i) => { const q = project(t, p); const k = prog(t, t0, t0 + 0.4); const x2 = 640; return <g key={i} opacity={k}>
      <circle cx={q.x} cy={q.y} r={9} fill={C.gold} stroke="#fff" strokeWidth={3} />
      <polyline points={`${q.x},${q.y} ${q.x + (x2 - q.x) * k},${q.y + (y + 30 - q.y) * k}`} stroke={C.gold} strokeWidth={4} fill="none" strokeDasharray="10 7" /></g>; })}</svg>
    {L.map(([txt, , y, t0], i) => <div key={i} style={{ position: "absolute", left: 640, top: y, opacity: prog(t, t0 + 0.2, t0 + 0.5), padding: "10px 20px", borderRadius: 16, background: "rgba(16,10,6,0.82)", border: `2px solid ${C.gold}`, fontFamily: FONT, fontWeight: 800, fontSize: 30, color: C.cream }}>{txt}</div>)}
  </AbsoluteFill>;
};

/** línea de tiempo persistente (retención): ROMA · S. XIV · 1815 · HOY */
const Timeline: React.FC<{ t: number }> = ({ t }) => {
  if (t < S.s2 - 0.1 || t > S.s8 + 0.3) return null;
  const nodes: [string, number][] = [["ROMA", S.s2], ["S. XIV", S.s3], ["1815", S.s5], ["HOY", S.s7]];
  const o = prog(t, S.s2, S.s2 + 0.4) * (1 - prog(t, S.s8 - 0.1, S.s8 + 0.3));
  const k = clamp((t - S.s2) / (S.s7 + 0.4 - S.s2)); const W = 820, x0 = 130;
  const pos = (i: number) => x0 + (W * i) / 3;
  const cur = nodes.reduce((a, [, s], i) => (t >= s - 0.05 ? i : a), 0); const px = cur < 3 ? pos(cur) + (pos(cur + 1) - pos(cur)) * clamp((t - nodes[cur][1]) / ((nodes[cur + 1]?.[1] ?? t + 1) - nodes[cur][1])) * 0.25 : pos(3);
  return <div style={{ position: "absolute", top: 1530, left: 0, width: 1080, height: 90, opacity: o }}>
    <div style={{ position: "absolute", left: x0, top: 22, width: W, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.22)" }} />
    <div style={{ position: "absolute", left: x0, top: 22, width: Math.max(0, px - x0), height: 6, borderRadius: 3, background: `linear-gradient(90deg, ${C.caramel}, ${C.gold})`, boxShadow: "0 0 14px rgba(243,199,102,0.7)" }} />
    {nodes.map(([n], i) => { const act = i === cur, done = i <= cur; return <div key={n} style={{ position: "absolute", left: pos(i) - 60, width: 120, top: 8, textAlign: "center" }}>
      <div style={{ margin: "0 auto", width: act ? 34 : 22, height: act ? 34 : 22, marginTop: act ? 0 : 6, borderRadius: 20, background: done ? C.gold : "rgba(255,255,255,0.3)", border: `3px solid ${act ? "#fff" : "transparent"}`, boxShadow: act ? "0 0 20px rgba(243,199,102,0.9)" : "none" }} />
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 24, letterSpacing: 2, marginTop: act ? 6 : 12, color: done ? C.cream : "rgba(255,255,255,0.45)", textShadow: "0 2px 8px #000" }}>{n}</div></div>; })}
  </div>;
};

const Flash: React.FC<{ t: number }> = ({ t }) => {
  const c = CUTS.find((x) => Math.abs(t - x) < 0.18); if (c === undefined) return null;
  const a = Math.pow(1 - Math.abs(t - c) / 0.18, 2);
  return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #fff7e6, #ffd9a0 60%, #e39a3b)", opacity: a * 0.8 }} />;
};
const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ opacity: 0.055, mixBlendMode: "overlay" }}>
    <svg width="100%" height="100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 12} /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg>
  </AbsoluteFill>);

export const Video: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const { width, height } = useVideoConfig();
  const [h] = useState(() => delayRender("fonts")); const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  const hasMix = getStaticFiles().some((f) => f.name === "mix.wav");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {ready && (
        <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 40, position: [0, 1, 3] }}>
          <Rig t={t} />
          <World t={t} />
        </ThreeCanvas>
      )}
      {/* gradación de color: banda superior legible, tono cálido, viñeta */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,6,2,0.5) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 72%, rgba(10,6,2,0.45) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,170,80,0.06), rgba(60,90,200,0.05))", mixBlendMode: "soft-light" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(16,8,2,0.55) 100%)" }} />
      {ready && <>
        <Captions t={t} />
        <Title t={t} />
        <Chip t={t} t0={EV.PLANO - 0.1} t1={S.s2 - 0.15} big="«pastel plano»" small="lo que significa «flan»" serif />
        <Chip t={t} t0={S.s2 + 0.4} t1={EV.COOK + 0.2} big="SIGLO I · ROMA" small="huevo · leche · miel" />
        <Chip t={t} t0={EV.COOK + 0.5} t1={S.s3 - 0.15} big="FUEGO LENTO" small="hasta cuajar" />
        <Chip t={t} t0={S.s3 + 0.3} t1={EV.FLAON - 0.5} big="EDAD MEDIA" small="Francia" />
        <Etym t={t} />
        <Chip t={t} t0={EV.TAIL} t1={EV.LENT - 0.15} big="Le Viandier" small="siglo XIV · Taillevent" serif />
        <Chip t={t} t0={EV.LENT} t1={S.s5 - 0.15} big="CUARESMA" small="sin carne → flanes" top={1300} />
        <Year t={t} />
        <Chip t={t} t0={EV.CAREME + 0.1} t1={EV.PARIS1 - 0.15} big="Antoine Carême" small="«el pastelero de reyes»" serif />
        <Chip t={t} t0={EV.PARIS1} t1={S.s6 - 0.1} big="Flan Parisien" small="Le Pâtissier royal parisien" serif />
        <Recipe t={t} />
        <Chip t={t} t0={EV.HORNO + 0.2} t1={EV.CUT - 0.1} big="AL HORNO" small="hasta dorar la superficie" top={1300} />
        <Chip t={t} t0={EV.PARIS - 0.1} t1={S.s8 - 0.15} big="PARÍS · HOY" small="rankings del mejor flan" />
        <Labels t={t} />
        <Chip t={t} t0={EV.CTA} t1={DUR} big="SÍGUEME" small="más historia de la comida" top={1290} />
        {t > EV.CTA + 0.4 && <div style={{ position: "absolute", top: 1520, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 24, color: "rgba(255,244,220,0.75)", opacity: prog(t, EV.CTA + 0.4, EV.CTA + 1.0) }}>Fuentes: Le Viandier (s. XIV) · Carême, Le Pâtissier royal parisien (1815)</div>}
        <Timeline t={t} />
      </>}
      <Flash t={t} />
      <Grain frame={frame} />
      <Audio src={staticFile(hasMix ? "mix.wav" : "voz.wav")} />
    </AbsoluteFill>
  );
};
