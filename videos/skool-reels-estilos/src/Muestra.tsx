import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, OffthreadVideo, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { FONT, fontsReady } from "./lib/fonts";
import { clamp, prog, springA, mulberry32 } from "./lib/core";
import W from "../public/words.json";
import G from "../public/guion.json";

type E = "neon" | "estudio" | "cristal" | "diorama" | "tipo";
type Wd = { t: string; a: number; b: number };
const FPS = 30; const WORDS: Wd[] = W.words; const L = W.lines;
const C1 = L[1].a - 0.12, C2 = L[2].a - 0.12, C3 = L[2].b + 0.25; const CUTS = [C1, C2, C3];
const AZ = "#2f6bff", VE = "#2ee59d", NA = "#ff8a1f", RO = "#ff3b4e";
const norm = (s: string) => s.toLowerCase().replace(/[¿¡.,:;?!…"]/g, "");
const HOT = new Set((G as any).destacar.map((w: string) => norm(w)));
const PHRASES: Wd[][] = (() => { const out: Wd[][] = []; let cur: Wd[] = []; let len = 0;
  WORDS.forEach((w) => { cur.push(w); len += w.t.length + 1; if (/[.,:?!…]$/.test(w.t) || len > 22 || cur.length >= 4) { out.push(cur); cur = []; len = 0; } }); if (cur.length) out.push(cur); return out; })();
const bump = (t: number, c: number, w: number) => Math.exp(-Math.pow((t - c) / w, 2));
const near = (t: number, w = 0.2) => CUTS.map((c) => ({ c, d: t - c })).find((x) => Math.abs(x.d) < w);

// ---------------- marca ----------------
const Pill: React.FC<{ e: E; t: number }> = ({ e, t }) => {
  if (e === "tipo") return null;
  const o = clamp(t / 0.3) * (1 - prog(t, C3 - 0.15, C3 + 0.1));
  const st: Record<string, React.CSSProperties> = {
    neon: { background: "rgba(6,9,22,0.85)", border: "2px solid rgba(80,120,255,0.55)", boxShadow: "0 0 24px rgba(47,107,255,0.3)", color: "#fff" },
    estudio: { background: "rgba(255,255,255,0.78)", border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 8px 30px rgba(0,0,0,0.08)", color: "#0b0c10", backdropFilter: "blur(12px)" },
    cristal: { background: "rgba(5,10,25,0.35)", border: "2px solid rgba(110,210,255,0.8)", boxShadow: "0 0 26px rgba(80,200,255,0.45), inset 0 0 14px rgba(80,200,255,0.25)", color: "#e8f7ff" },
    diorama: { background: "#fff", border: "4px solid #1d2340", boxShadow: "6px 6px 0 #1d2340", color: "#1d2340", transform: "rotate(-3deg)" },
  };
  return <div style={{ position: "absolute", top: 108, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ padding: "14px 34px 16px", borderRadius: 60, fontFamily: FONT, fontWeight: 900, fontSize: 34, letterSpacing: e === "cristal" ? 4 : 0.5, ...st[e] }}>
      PUBLICID<span style={{ color: e === "cristal" ? "#6fd3ff" : AZ }}>ADS</span>
    </div>
  </div>;
};

// ---------------- subtítulos por estilo ----------------
const Captions: React.FC<{ e: E; t: number; f: number }> = ({ e, t, f }) => {
  if (e === "tipo" || t >= C3 - 0.1) return null;
  const ph = PHRASES.find((p, i) => t >= p[0].a - 0.08 && t < (PHRASES[i + 1]?.[0].a ?? 99) - 0.08 && t < p[p.length - 1].b + 0.6);
  if (!ph) return null;
  const k = springA((t - ph[0].a + 0.08) * 30, 0.5, 0.7);
  if (e === "neon") return <div style={{ position: "absolute", top: 290, left: 60, right: 60, padding: "16px 12px 20px", borderRadius: 32, background: "rgba(5,8,20,0.55)", backdropFilter: "blur(10px)", textAlign: "center", fontFamily: FONT, fontSize: 66, lineHeight: 1.2, opacity: clamp(k * 1.5), transform: `translateY(${(1 - k) * 12}px)` }}>
    {ph.map((w, i) => { const said = t >= w.a - 0.04; const hot = HOT.has(norm(w.t)) && said;
      return <span key={i} style={{ display: "inline-block", margin: "0 9px", fontWeight: said ? 800 : 500, color: hot ? "#7fb0ff" : said ? "#fff" : "rgba(220,225,245,0.5)", textShadow: hot ? "0 0 18px rgba(80,140,255,0.9)" : "0 3px 14px rgba(0,0,0,0.75)" }}>{w.t}</span>; })}
  </div>;
  if (e === "estudio") return <div style={{ position: "absolute", top: 300, left: 70, right: 70, textAlign: "center", fontFamily: FONT, fontSize: 70, lineHeight: 1.15, letterSpacing: -1.5 }}>
    {ph.map((w, i) => { const u = clamp((t - w.a + 0.06) / 0.22); const hot = HOT.has(norm(w.t));
      return <span key={i} style={{ display: "inline-block", margin: "0 10px", fontWeight: 800, color: hot ? AZ : "#0b0c10", opacity: u, filter: `blur(${(1 - u) * 10}px)`, transform: `translateY(${(1 - u) * 14}px)` }}>{w.t}</span>; })}
  </div>;
  if (e === "cristal") return <div style={{ position: "absolute", top: 300, left: 60, right: 60, textAlign: "center", fontFamily: FONT, fontSize: 58, lineHeight: 1.25, letterSpacing: 3, textTransform: "uppercase" }}>
    {ph.map((w, i) => { const u = t - w.a; const vis = u > 0.1 ? 1 : u > -0.04 ? (mulberry32(f * 31 + i)() > 0.45 ? 1 : 0.15) : 0.12; const hot = HOT.has(norm(w.t));
      return <span key={i} style={{ display: "inline-block", margin: "0 10px", fontWeight: 800, color: hot ? "#6fd3ff" : "#eef9ff", opacity: vis, textShadow: hot ? "0 0 22px rgba(80,200,255,0.95), 0 0 4px #fff" : "0 0 14px rgba(120,190,255,0.55)" }}>{hot ? `⟨${w.t}⟩` : w.t}</span>; })}
  </div>;
  // diorama: palabras tipo sticker con contorno grueso y pop
  return <div style={{ position: "absolute", top: 290, left: 50, right: 50, textAlign: "center", fontFamily: FONT, fontSize: 74, lineHeight: 1.25 }}>
    {ph.map((w, i) => { const s = springA((t - w.a + 0.05) * 30, 0.42, 0.4); const hot = HOT.has(norm(w.t)); const said = t >= w.a - 0.05;
      return <span key={i} style={{ display: "inline-block", margin: "0 8px", fontWeight: 900, color: "#fff", WebkitTextStroke: "12px #1d2340", paintOrder: "stroke fill", transform: `scale(${said ? 0.6 + 0.4 * s : 0.6}) rotate(${hot ? (i % 2 ? 3 : -3) : 0}deg)`, opacity: said ? 1 : 0,
        background: hot ? NA : "transparent", padding: hot ? "0 16px" : 0, borderRadius: 18, border: hot ? "5px solid #1d2340" : "none", boxShadow: hot ? "6px 6px 0 #1d2340" : "none" }}>{w.t}</span>; })}
  </div>;
};

// ---------------- sello "no alcanza" ----------------
const Sello: React.FC<{ e: E; t: number; f: number }> = ({ e, t, f }) => {
  const a = WORDS[WORDS.length - 1].a; if (e === "tipo" || t < a || t > C3) return null;
  const k = springA((t - a) * 30, 0.45, 0.45); const o = 1 - prog(t, C3 - 0.2, C3);
  if (e === "neon") return <div style={{ position: "absolute", top: 600, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ transform: `rotate(-6deg) scale(${2.2 - 1.2 * k})`, opacity: clamp(k * 2), padding: "10px 40px", border: `8px solid ${RO}`, borderRadius: 18, color: RO, fontFamily: FONT, fontWeight: 900, fontSize: 92, letterSpacing: 6, background: "rgba(6,8,18,0.45)", textShadow: `0 0 24px ${RO}88`, boxShadow: `0 0 40px ${RO}55` }}>NO ALCANZA</div></div>;
  if (e === "estudio") return <div style={{ position: "absolute", top: 1480, width: "100%", display: "flex", justifyContent: "center", opacity: o * clamp(k * 1.5) }}>
    <div style={{ padding: "14px 36px", borderRadius: 50, background: "#fff", border: `3px solid ${RO}`, color: RO, fontFamily: FONT, fontWeight: 800, fontSize: 44, boxShadow: "0 10px 30px rgba(0,0,0,0.1)", transform: `translateY(${(1 - k) * 30}px)` }}>✕  Un anuncio no alcanza</div></div>;
  if (e === "cristal") { const bl = Math.floor(f / 4) % 2 ? 1 : 0.55;
    return <div style={{ position: "absolute", top: 1440, width: "100%", display: "flex", justifyContent: "center", opacity: o * clamp(k * 1.5) }}>
      <div style={{ padding: "14px 30px", border: `3px solid ${RO}`, color: "#ffd6da", fontFamily: "monospace", fontWeight: 700, fontSize: 44, letterSpacing: 3, background: "rgba(40,0,6,0.55)", boxShadow: `0 0 30px ${RO}88`, transform: `translateX(${(mulberry32(f)() - 0.5) * 10 * (1 - k)}px)` }}><span style={{ color: RO, opacity: bl }}>■</span> ALCANCE: BAJO</div></div>; }
  return <div style={{ position: "absolute", top: 1460, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ transform: `rotate(-5deg) scale(${0.3 + 0.7 * k})`, padding: "12px 40px", background: RO, border: "6px solid #1d2340", boxShadow: "8px 8px 0 #1d2340", borderRadius: 24, color: "#fff", fontFamily: FONT, fontWeight: 900, fontSize: 70 }}>¡NO ALCANZA!</div></div>;
};

// ---------------- cierre: lema bajo el logo 3D ----------------
const Lema: React.FC<{ e: E; t: number }> = ({ e, t }) => {
  if (t < C3 + 0.4) return null; const k = springA((t - C3 - 0.4) * 30, 0.4, 0.6);
  const col = { neon: "#9fc0ff", estudio: "#0b0c10", cristal: "#9fe3ff", diorama: "#1d2340", tipo: "#ffffff" }[e];
  return <div style={{ position: "absolute", top: e === "neon" ? 1180 : 1260, width: "100%", textAlign: "center", opacity: clamp(k * 1.4), transform: `translateY(${(1 - k) * 24}px)`, fontFamily: FONT }}>
    <div style={{ fontWeight: 800, fontSize: 36, letterSpacing: 10, color: col, textShadow: e === "estudio" || e === "diorama" ? "none" : "0 0 18px rgba(80,140,255,0.6)" }}>COMUNIDAD IMPERIO IA</div>
    <div style={{ marginTop: 10, fontWeight: 600, fontSize: 30, letterSpacing: 2, color: col, opacity: 0.8 }}>en Skool · publicidads.com.co</div>
  </div>;
};

// ---------------- transiciones + filtros por estilo ----------------
const Fx: React.FC<{ e: E; t: number; f: number }> = ({ e, t, f }) => {
  const n = near(t, 0.25); const b = n ? bump(t, n.c, 0.07) : 0; const r = mulberry32(f * 7 + 3);
  const blurX = e === "neon" && n ? Math.max(0, 1 - Math.abs(n.d) / 0.14) * 70 : 0;
  const glitch = (e === "cristal" || e === "tipo") && n ? Math.max(0, 1 - Math.abs(n.d) / 0.12) : 0;
  return <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id="fx" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation={`${blurX} ${blurX * 0.05}`} result="bl" />
      <feTurbulence type="fractalNoise" baseFrequency={`0.0001 ${0.03 + r() * 0.05}`} numOctaves={1} seed={f % 50} result="tu" />
      <feDisplacementMap in="bl" in2="tu" scale={glitch * (e === "cristal" ? 140 : 60)} xChannelSelector="R" yChannelSelector="G" result="dp" />
      <feColorMatrix in="dp" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rr" />
      <feOffset in="rr" dx={glitch * 22 + b * (e === "tipo" ? 14 : 0)} result="ro" />
      <feColorMatrix in="dp" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
      <feOffset in="gb" dx={-glitch * 22 - b * (e === "tipo" ? 14 : 0)} result="go" />
      <feBlend in="ro" in2="go" mode="screen" />
    </filter>
  </svg>;
};
const plateStyle = (e: E, t: number, f: number): React.CSSProperties => {
  const n = near(t, 0.3); let tr = "", fl = "";
  if (e === "neon" && n) { const d = n.d; tr = d < 0 ? `translateX(${-Math.pow(clamp((d + 0.14) / 0.14), 2) * 260}px)` : `translateX(${Math.pow(1 - clamp(d / 0.14), 2) * 260}px)`; }
  if (e === "estudio" && n) tr = `scale(${1 + 0.07 * bump(t, n.c, 0.12)})`;
  if (e === "diorama" && n && n.d > 0) tr = `scale(${1 + 0.14 * Math.exp(-n.d * 9) * Math.cos(n.d * 30)})`;
  if (e === "tipo") { const hits = [...CUTS, WORDS[7].a, WORDS[23].a, WORDS[24].a]; const h = hits.map((c) => (t >= c ? Math.exp(-(t - c) * 14) : 0)).reduce((a, x) => a + x, 0); const r = mulberry32(f * 13);
    tr = `translate(${(r() - 0.5) * 40 * h}px, ${(r() - 0.5) * 40 * h}px) scale(${1 + 0.05 * h})`; }
  if (e === "diorama") fl = "saturate(1.12) contrast(1.04)";
  return { transform: tr, filter: `url(#fx) ${fl}`, width: "100%", height: "100%" };
};
const Grade: React.FC<{ e: E; t: number; f: number }> = ({ e, t, f }) => {
  const n = near(t, 0.3); const fl = n ? bump(t, n.c, 0.06) : 0;
  return <>
    {e === "neon" && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,90,120,0.16), rgba(0,0,0,0) 45%, rgba(255,120,30,0.10))", mixBlendMode: "soft-light" }} />}
    {e === "neon" && n && <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${n.d < 0 ? 15 : 85}% 40%, rgba(255,150,60,${0.55 * fl}), transparent 60%)`, mixBlendMode: "screen" }} />}
    {e === "estudio" && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 60%, rgba(255,255,255,0.35) 100%)" }} />}
    {e === "estudio" && <AbsoluteFill style={{ background: `rgba(255,255,255,${0.7 * fl})` }} />}
    {e === "cristal" && <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 5px)" }} />}
    {e === "diorama" && n && n.d > 0 && n.d < 0.35 && <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 2400 * n.d / 0.35, height: 2400 * n.d / 0.35, borderRadius: "50%", border: `${40 * (1 - n.d / 0.35)}px solid rgba(255,255,255,0.8)` }} /></AbsoluteFill>}
    {e === "tipo" && <AbsoluteFill style={{ background: `rgba(255,255,255,${0.85 * (n ? bump(t, n.c, 0.035) : 0)})` }} />}
    {e !== "estudio" && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.55) 100%)" }} />}
    {e !== "estudio" && e !== "diorama" && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,6,16,0.6) 0%, rgba(4,6,16,0) 26%)" }} />}
    {(e === "neon" || e === "cristal" || e === "tipo") && <AbsoluteFill style={{ opacity: 0.06, mixBlendMode: "overlay" }}><svg width="100%" height="100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 12} /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg></AbsoluteFill>}
  </>;
};

export const Muestra: React.FC<{ estilo: E }> = ({ estilo: e }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const [h] = useState(() => delayRender("fonts")); const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
    <Fx e={e} t={t} f={f} />
    <div style={plateStyle(e, t, f)}><OffthreadVideo src={staticFile(`plate_${e}.mp4`)} muted /></div>
    <Grade e={e} t={t} f={f} />
    {ready && <><Pill e={e} t={t} /><Captions e={e} t={t} f={f} /><Sello e={e} t={t} f={f} /><Lema e={e} t={t} /></>}
    <Audio src={staticFile(`mix_${e}.wav`)} />
  </AbsoluteFill>;
};
