import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, OffthreadVideo, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { FONT, fontsReady } from "./lib/fonts";
import { clamp, prog, springA } from "./lib/core";
import W from "../public/words.json";
import SPEC from "../public/spec.json";
import MK from "../public/marcadores.json";
import TEMARIO from "../temario.json";

const K = { blue: "#2f6bff", green: "#2ee59d", red: "#ff3b4e", ink: "#060914" };
const FPS = 30; const SP: any = SPEC; const WORDS: { t: string; a: number; b: number }[] = W.words; const L = W.lines;
const COM: any = { ...(TEMARIO as any).comunidad, ...(SP.cta ?? {}) };
const MARCA: any = (TEMARIO as any).marca ?? { nombre: "PUBLICIDADS" };
const CTA_T0 = L[L.length - 1].a - 0.15;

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


/** sello tipo "MITO" / "REALIDAD" */
const Sello: React.FC<{ t: number; a: number; b: number; txt: string; col: string; rot: number }> = ({ t, a, b, txt, col, rot }) => {
  if (t < a || t > b + 0.3) return null; const k = springA((t - a) * 30, 0.45, 0.45); const o = 1 - prog(t, b, b + 0.3);
  return <div style={{ position: "absolute", top: 560, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ transform: `rotate(${rot}deg) scale(${2.2 - 1.2 * k})`, opacity: clamp(k * 2), padding: "10px 44px", border: `8px solid ${col}`, borderRadius: 18, color: col, fontFamily: FONT, fontWeight: 900, fontSize: 96, letterSpacing: 8, background: "rgba(6,8,18,0.45)", textShadow: `0 0 24px ${col}88`, boxShadow: `0 0 40px ${col}55, inset 0 0 30px ${col}33` }}>{txt}</div>
  </div>;
};

/** marcador numerado estilo "Atom": punto que sigue al objeto 3D + línea + tarjeta */
const Marcador: React.FC<{ t: number; id: string; a: number; b: number; n: string; titulo: string; sub: string; col?: string; cx: number; cy: number }> = ({ t, id, a, b, n, titulo, sub, col = K.blue, cx, cy }) => {
  if (t < a || t > b + 0.35) return null;
  const P: number[][] = (MK as any).pts[id]; const p = P[Math.min(P.length - 1, Math.max(0, Math.round(t * FPS)))]; if (!p || p[2] <= 0) return null;
  const x = p[0] * 1080, y = p[1] * 1920; const k = springA((t - a) * 30, 0.4, 0.55); const ln = prog(t, a + 0.15, a + 0.5); const cd = springA((t - a - 0.4) * 30, 0.35, 0.6);
  const o = 1 - prog(t, b, b + 0.35); const lx = cx, ly = cy;
  return <AbsoluteFill style={{ opacity: o }}>
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <path d={`M${x} ${y} L${x + (lx - x) * Math.min(1, ln * 2)} ${y + (ly - y) * Math.min(1, ln * 2)}`} stroke="#fff" strokeWidth={4} fill="none" opacity={0.9} />
      <circle cx={x} cy={y} r={34 * k + 10 * Math.sin(t * 5) * k * 0.2} fill={col} stroke="#fff" strokeWidth={5} />
      <circle cx={x} cy={y} r={34 + 30 * ((t * 1.4) % 1)} fill="none" stroke={col} strokeWidth={3} opacity={1 - ((t * 1.4) % 1)} />
      <text x={x} y={y + 14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={38} fill="#fff" opacity={k}>{n}</text>
    </svg>
    <div style={{ position: "absolute", top: ly, left: lx, transform: `translateX(-50%) scale(${0.6 + 0.4 * cd})`, transformOrigin: "center top", opacity: clamp(cd * 1.5), textAlign: "center",
      padding: "16px 26px", borderRadius: 20, background: "rgba(8,12,28,0.82)", border: `3px solid ${col}`, boxShadow: `0 10px 40px rgba(0,0,0,0.5), 0 0 24px ${col}55`, backdropFilter: "blur(6px)" }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 44, color: "#fff", whiteSpace: "nowrap" }}>{titulo}</div>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#b9c8ff", whiteSpace: "nowrap" }}>{sub}</div>
    </div>
  </AbsoluteFill>;
};

const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ opacity: 0.05, mixBlendMode: "overlay" }}><svg width="100%" height="100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 12} /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg></AbsoluteFill>);

export const Atom: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const [h] = useState(() => delayRender("fonts")); const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  const w = (s: string) => WORDS.find((x) => x.t.replace(/[.,]/g, "") === s)?.a ?? 0;
  const dark = prog(t, CTA_T0 + 0.2, CTA_T0 + 1.2) * 0.62;
  return (
    <AbsoluteFill style={{ background: "#05060c" }}>
      <OffthreadVideo src={staticFile("plate.mp4")} muted />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,6,16,0.75) 0%, rgba(4,6,16,0.0) 30%)" }} />
      <AbsoluteFill style={{ background: `rgba(4,6,16,${dark})` }} />
      {ready && <>
        <Sello t={t} a={w("programa")} b={L[1].a - 0.1} txt="MITO" col={K.red} rot={-8} />
        <Sello t={t} a={w("Falso")} b={L[2].a - 0.2} txt="REALIDAD" col={K.green} rot={6} />
        <Marcador t={t} id="m1" a={L[2].a + 1.9} b={L[4].a + 0.2} n="1" titulo="SKILL.md" sub="Instrucciones paso a paso" cx={540} cy={1180} />
        <Marcador t={t} id="m2" a={L[3].a + 1.1} b={L[4].a + 0.2} n="2" titulo="scripts/" sub="Automatiza tareas" col="#18a86e" cx={225} cy={1330} />
        <Marcador t={t} id="m3" a={L[3].a + 1.5} b={L[4].a + 0.2} n="3" titulo="plantillas/" sub="Mismo formato" col="#ff8a1f" cx={855} cy={1330} />
        <Marcador t={t} id="m4" a={L[4].a + 2.4} b={L[5].a + 0.6} n="✓" titulo="anuncios-meta" sub="Solo abre la que necesita" col={K.green} cx={600} cy={1180} />
        <Brand t={t} /><Captions t={t} /><CtaCard t={t} />
      </>}
      <Grain frame={frame} />
      <Audio src={staticFile("mix.wav")} />
    </AbsoluteFill>
  );
};
