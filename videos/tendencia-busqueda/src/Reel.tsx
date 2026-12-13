import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Env, Lights, Rig, Cam } from "./lib/three";
import { clamp, easeOut, lerp, prog, springA, PAL } from "./lib/core";
import { FONT, fontsReady } from "./lib/fonts";
import { SC, EV, CUTS, TL } from "./lib/timeline";
import { SceneA, camA } from "./scenes/A_Hook";
import { SceneB, camB } from "./scenes/B_Video";
import { SceneC, camC } from "./scenes/C_Dato";
import { SceneD, camD } from "./scenes/D_Razon";
import { SceneE, camE } from "./scenes/E_Payoff";

const SCENES = [
  { s: SC.A, C: SceneA, cam: camA, flash: PAL.cyan },
  { s: SC.B, C: SceneB, cam: camB, flash: PAL.violet },
  { s: SC.C, C: SceneC, cam: camC, flash: PAL.coral },
  { s: SC.D, C: SceneD, cam: camD, flash: PAL.cyan },
  { s: SC.E, C: SceneE, cam: camE, flash: PAL.gold },
];

// ---------- Titulares (zona superior 200–650 px) ----------
type Part = { t: string; k?: boolean; strike?: number };
const Headline: React.FC<{ parts: Part[]; f: number; size?: number; top?: number; out?: number }> = ({ parts, f, size = 104, top = 230, out = 1e9 }) => {
  const words: { w: string; k?: boolean; strike?: number }[] = [];
  parts.forEach((p) => p.t.split(" ").forEach((w) => w && words.push({ w, k: p.k, strike: p.strike })));
  const o = 1 - prog(f, out, out + 8);
  return (
    <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 0.98, letterSpacing: -2, color: PAL.white, opacity: o, textTransform: "uppercase" }}>
      {words.map((w, i) => {
        const s = springA(f - i * 2.5, 0.35, 0.5);
        return (
          <span key={i} style={{ display: "inline-block", margin: "0 14px", transform: `translateY(${(1 - s) * 60}px) scale(${0.6 + 0.4 * Math.min(1.08, s)})`, opacity: clamp(s * 1.5), color: w.k ? PAL.gold : PAL.white, WebkitTextStroke: "3px #000", paintOrder: "stroke fill", textShadow: "0 8px 30px rgba(0,0,0,0.55)", position: "relative" }}>
            {w.w}
            {w.strike !== undefined && f >= w.strike && <span style={{ position: "absolute", left: -8, top: "48%", height: 14, background: PAL.coral, borderRadius: 7, width: `calc(${prog(f, w.strike, w.strike + 8, easeOut) * 100}% + 16px)`, boxShadow: `0 0 24px ${PAL.coral}` }} />}
          </span>
        );
      })}
    </div>
  );
};

// ---------- Subtítulos (y≈1290 px) ----------
const Subs: React.FC<{ frame: number }> = ({ frame }) => {
  let cur: { texto: string; inicio: number; fin: number } | null = null; let base = 0;
  for (const e of TL.escenas) for (const s of e.subs) if (frame >= s.inicio && frame < s.fin + 6) { cur = s; base = s.inicio; }
  if (!cur) return null;
  const words = cur.texto.split(" ");
  return (
    <div style={{ position: "absolute", top: 1250, left: 70, right: 70, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 82, lineHeight: 1.05, color: "#fff" }}>
      {words.map((w, i) => {
        const s = springA(frame - base - i * 2, 0.45, 0.5);
        const hot = /\d|VIDEO|TikTok|corto|marca/i.test(w);
        return <span key={i} style={{ display: "inline-block", margin: "0 11px", transform: `scale(${0.7 + 0.3 * Math.min(1.1, s)})`, opacity: clamp(s * 2), color: hot ? PAL.gold : "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", textShadow: "0 6px 18px rgba(0,0,0,0.6)" }}>{w}</span>;
      })}
    </div>
  );
};

// ---------- Efectos de post ----------
const Flash: React.FC<{ frame: number }> = ({ frame }) => {
  const i = CUTS.findIndex((c) => Math.abs(frame - c) <= 9); if (i < 0) return null;
  const d = Math.abs(frame - CUTS[i]); const a = Math.pow(1 - d / 9, 2);
  const col = SCENES[i + 1].flash;
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 48%, ${col} 0%, ${col}88 35%, transparent 75%)`, mixBlendMode: "screen", opacity: a }} />;
};
const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: "overlay" }}>
    <svg width="100%" height="100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 12} /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg>
  </AbsoluteFill>
);
const Vignette = () => <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.65) 100%)" }} />;

export const Reel: React.FC = () => {
  const frame = useCurrentFrame(); const { width, height } = useVideoConfig();
  const [h] = useState(() => delayRender("fonts")); const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  const idx = SCENES.findIndex((x) => frame >= x.s.inicio && frame < x.s.inicio + x.s.duracion);
  const cur = SCENES[Math.max(0, idx)]; const f = frame - cur.s.inicio;
  const cam: Cam = cur.cam(f); const Scene = cur.C;
  const lf = (s: { inicio: number }) => frame - s.inicio;
  const endF = TL.total;
  return (
    <AbsoluteFill style={{ background: "#06060d" }}>
      {ready && (
        <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 36, position: [0, 0, 8] }}>
          <Env />
          <Lights />
          <Rig cam={cam} frame={frame} />
          <Scene f={f} />
        </ThreeCanvas>
      )}
      <Vignette />
      {/* Titulares por escena */}
      {idx === 0 && <Headline f={lf(SC.A)} parts={[{ t: "¿Tu cliente todavía te busca en" }, { t: "Google?", k: true, strike: EV.CRACK - SC.A.inicio + 2 }]} />}
      {idx === 1 && <Headline f={lf(SC.B)} parts={[{ t: "Hoy la búsqueda es" }, { t: "video", k: true }]} size={118} />}
      {idx === 2 && <Headline f={lf(SC.C)} parts={[{ t: "La búsqueda" }, { t: "cambió", k: true }]} size={118} />}
      {idx === 2 && <div style={{ position: "absolute", top: 1500, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 30, color: "rgba(255,255,255,0.7)", opacity: prog(frame, EV.BAR49, EV.BAR49 + 10) }}>Fuente: Adobe Express, encuesta a consumidores 2024 y 2026</div>}
      {idx === 3 && <Headline f={lf(SC.D)} parts={[{ t: "La razón #1:" }, { t: "video corto", k: true }]} size={112} />}
      {idx === 4 && <Headline f={lf(SC.E) - 22} parts={[{ t: "Si no estás en video," }, { t: "no te encuentran", k: true }]} size={96} out={EV.PING - SC.E.inicio - 4} />}
      {idx === 4 && frame >= EV.PING && <Headline f={frame - EV.PING} parts={[{ t: "¿Tu marca" }, { t: "ya está ahí?", k: true }]} size={118} />}
      {idx === 4 && <div style={{ position: "absolute", top: 1500, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 40, letterSpacing: 4, color: PAL.gold, opacity: prog(frame, endF - 60, endF - 48), textTransform: "uppercase" }}>Te leemos en comentarios</div>}
      <Subs frame={frame} />
      <Flash frame={frame} />
      <Grain frame={frame} />
      <Audio src={staticFile("audio.wav")} />
    </AbsoluteFill>
  );
};
