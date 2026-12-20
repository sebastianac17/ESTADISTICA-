// Capa 2D sobre el 3D: titulares por frase, contadores, subtítulos palabra a palabra, grano y viñeta.
import React from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import tiempos from "./tiempos.json";

const fuentes = delayRender("fuentes");
Promise.all([
  new FontFace("Titulo", `url(${staticFile("fuentes/archivo-black-latin-400-normal.woff2")})`).load(),
  new FontFace("Texto", `url(${staticFile("fuentes/manrope-latin-800-normal.woff2")})`, { weight: "800" }).load(),
]).then((fs) => {
  fs.forEach((f) => document.fonts.add(f));
  continueRender(fuentes);
});

const NARANJA = "#FFAE52";
const sombra = "0 6px 28px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.6)";

type Frase = { texto: string; inicio: number; fin: number; palabras: { w: string; t: number; clave: boolean }[] };
const FR = (tiempos as unknown as { frases: Frase[] }).frases;

const usePop = (desde: number, fps: number, f: number) =>
  spring({ frame: f - desde * fps, fps, config: { damping: 15, stiffness: 140, mass: 0.8 } });

const Linea: React.FC<{ children: React.ReactNode; size: number; color?: string; font?: string; p: number; delay?: number; ls?: number }> = ({ children, size, color = "#FFF6EA", font = "Titulo", p, ls = -1 }) => (
  <div
    style={{
      fontFamily: font,
      fontSize: size,
      color,
      lineHeight: 1.02,
      letterSpacing: ls,
      textShadow: sombra,
      opacity: interpolate(p, [0, 1], [0, 1]),
      transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px) scale(${interpolate(p, [0, 1], [0.9, 1])})`,
      textAlign: "center",
    }}
  >
    {children}
  </div>
);

const Etiqueta: React.FC<{ children: React.ReactNode; p: number }> = ({ children, p }) => (
  <div
    style={{
      display: "inline-block",
      fontFamily: "Texto",
      fontWeight: 800,
      fontSize: 34,
      letterSpacing: 6,
      color: "#1B1230",
      background: NARANJA,
      padding: "10px 26px",
      borderRadius: 999,
      boxShadow: "0 10px 30px rgba(255,150,60,0.35)",
      opacity: p,
      transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`,
    }}
  >
    {children}
  </div>
);

const fmt = (n: number) => Math.round(n).toLocaleString("es-CO").replace(/,/g, ".");

// Titular de cada frase (zona superior 200–700 px)
const Titular: React.FC<{ i: number; t: number; f: number; fps: number }> = ({ i, t, f, fps }) => {
  const fr = FR[i];
  const ini = fr.inicio;
  const w = (s: string) => fr.palabras.find((p) => p.w.toLowerCase().replace(/[^\wáéíóúñ.]/g, "").startsWith(s))?.t ?? ini;
  const p0 = usePop(ini + 0.05, fps, f);
  const s0 = fr.fin + 0.05;
  const salida = interpolate(t, [s0, Math.max(s0 + 0.12, FR[i + 1]?.inicio ?? 99)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cont = (a: number, b: number, d0: number, d1: number) =>
    interpolate(t, [d0, d1], [a, b], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  let c: React.ReactNode = null;
  switch (i) {
    case 0:
      c = (
        <>
          <Etiqueta p={p0}>BOGOTÁ</Etiqueta>
          <div style={{ height: 26 }} />
          <Linea size={104} p={usePop(w("sol") - 0.1, fps, f)}>EL SOL SE PONE</Linea>
          <Linea size={112} color={NARANJA} p={usePop(w("misma") - 0.1, fps, f)}>A LA MISMA HORA</Linea>
          <Linea size={70} p={usePop(w("todo") - 0.1, fps, f)}>TODO EL AÑO</Linea>
        </>
      );
      break;
    case 1:
      c = (
        <>
          <Etiqueta p={p0}>CERCA DEL ECUADOR</Etiqueta>
          <Linea size={300} color={NARANJA} p={usePop(w("dura") - 0.2, fps, f)} ls={-8}>{Math.round(cont(0, 12, w("dura") - 0.2, w("12") + 0.3))} H</Linea>
          <Linea size={56} font="Texto" p={usePop(w("12"), fps, f)}>de luz cada día</Linea>
        </>
      );
      break;
    case 2:
      c = (
        <>
          <Linea size={210} p={usePop(w("6") - 0.15, fps, f)} ls={-6}>6:00 <span style={{ fontSize: 110 }}>P.M.</span></Linea>
          <Linea size={96} color={NARANJA} p={usePop(w("dorada") - 0.15, fps, f)}>LUZ DORADA</Linea>
        </>
      );
      break;
    case 3:
      c = (
        <>
          <Etiqueta p={usePop(w("mejor") - 0.1, fps, f)}>EL MEJOR MIRADOR</Etiqueta>
          <div style={{ height: 22 }} />
          <Linea size={128} color={NARANJA} p={usePop(w("monserrate") - 0.12, fps, f)} ls={-2}>MONSERRATE</Linea>
        </>
      );
      break;
    case 4:
      c = (
        <>
          <Etiqueta p={p0}>ALTITUD</Etiqueta>
          <Linea size={190} p={usePop(w("cima"), fps, f)} ls={-6}>{fmt(cont(2640, 3152, w("cima"), w("metros") + 0.2))} m</Linea>
          <Linea size={66} color={NARANJA} p={usePop(w("500") - 0.1, fps, f)}>+512 m SOBRE LA CIUDAD</Linea>
        </>
      );
      break;
    case 5:
      c = (
        <>
          <Linea size={100} p={usePop(w("funicular") - 0.1, fps, f)}>FUNICULAR</Linea>
          <Linea size={56} color={NARANJA} font="Texto" p={usePop(w("o") , fps, f)}>o</Linea>
          <Linea size={100} color={NARANJA} p={usePop(w("telef") - 0.1, fps, f)}>TELEFÉRICO</Linea>
        </>
      );
      break;
    case 6:
      c = (
        <>
          <Linea size={92} p={usePop(w("toda") - 0.1, fps, f)}>LA CIUDAD</Linea>
          <Linea size={112} color={NARANJA} p={usePop(w("encender") - 0.1, fps, f)}>SE ENCIENDE</Linea>
        </>
      );
      break;
    case 7:
      c = (
        <>
          <Linea size={260} color={NARANJA} p={usePop(w("casi") - 0.1, fps, f)} ls={-8}>{cont(0, 8, w("casi"), w("millones") + 0.3).toFixed(1).replace(".", ",")}M</Linea>
          <Linea size={62} font="Texto" p={usePop(w("personas") - 0.1, fps, f)}>de personas bajo las montañas</Linea>
        </>
      );
      break;
    case 8: {
      const fila = (icon: string, a: string, b: string, at: number, dest = false) => {
        const p = usePop(at - 0.1, fps, f);
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: p, transform: `translateX(${(1 - p) * -60}px)`, padding: "18px 0", borderBottom: "1px solid rgba(255,255,255,0.15)" }}>
            <div style={{ fontSize: 52, width: 70, textAlign: "center" }}>{icon}</div>
            <div style={{ fontFamily: "Texto", fontSize: 40, color: "rgba(255,246,234,0.7)", width: 200 }}>{a}</div>
            <div style={{ fontFamily: "Titulo", fontSize: 58, color: dest ? NARANJA : "#FFF6EA" }}>{b}</div>
          </div>
        );
      };
      c = (
        <div style={{ background: "rgba(14,12,32,0.55)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 40, padding: "34px 50px", width: 820, opacity: p0, transform: `scale(${interpolate(p0, [0, 1], [0.92, 1])})`, boxShadow: "0 30px 80px rgba(0,0,0,0.45)" }}>
          <div style={{ fontFamily: "Texto", fontSize: 34, letterSpacing: 6, color: NARANJA, marginBottom: 6 }}>TU PLAN EN MONSERRATE</div>
          {fila("🕠", "llega", "5:30 p. m.", w("llega"), true)}
          {fila("🧥", "lleva", "chaqueta", w("chaqueta"))}
          {fila("❄️", "arriba", "hace frío", w("frío"))}
        </div>
      );
      break;
    }
    case 9:
      c = (
        <>
          <Linea size={120} p={usePop(w("guarda") - 0.1, fps, f)}>GUARDA</Linea>
          <Linea size={120} color={NARANJA} p={usePop(w("este") , fps, f)}>ESTE REEL</Linea>
          <div style={{ height: 20 }} />
          <Linea size={52} font="Texto" p={usePop(w("próximo") - 0.1, fps, f)}>para tu próximo atardecer en Bogotá</Linea>
        </>
      );
      break;
  }
  return (
    <div style={{ position: "absolute", top: i === 8 ? 230 : 210, left: 70, right: 70, display: "flex", flexDirection: "column", alignItems: "center", opacity: salida }}>
      {c}
    </div>
  );
};

// Subtítulos: grupos de 2–4 palabras en y≈1290, palabra actual resaltada
const Subtitulos: React.FC<{ t: number }> = ({ t }) => {
  const i = FR.findIndex((x, k) => t >= x.inicio - 0.05 && t < (FR[k + 1]?.inicio ?? 99));
  if (i < 0 || [0, 9].includes(i)) return null;
  const fr = FR[i];
  if (t > fr.fin + 0.25) return null;
  const grupos: { w: string; t: number; clave: boolean }[][] = [];
  let g: { w: string; t: number; clave: boolean }[] = [];
  fr.palabras.forEach((p, k) => {
    g.push(p);
    const fin = /[.,:?!]$/.test(p.w) || g.length >= 3;
    if (fin || k === fr.palabras.length - 1) {
      grupos.push(g);
      g = [];
    }
  });
  const gi = Math.max(0, grupos.findIndex((gr, k) => t < (grupos[k + 1]?.[0].t ?? 99) - 0.03));
  const gr = grupos[gi];
  return (
    <div style={{ position: "absolute", top: 1250, left: 70, right: 70, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 22px" }}>
      {gr.map((p, k) => {
        const activa = t >= p.t - 0.08;
        const s = spring({ frame: (t - p.t + 0.08) * 30, fps: 30, config: { damping: 12, stiffness: 220 } });
        return (
          <span
            key={k}
            style={{
              fontFamily: "Texto",
              fontWeight: 800,
              fontSize: 74,
              color: p.clave ? NARANJA : "#FFFFFF",
              opacity: activa ? 1 : 0.35,
              transform: `scale(${activa ? interpolate(s, [0, 1], [0.85, 1]) : 0.92})`,
              display: "inline-block",
              WebkitTextStroke: "3px rgba(0,0,0,0.65)",
              paintOrder: "stroke fill",
              textShadow: "0 6px 20px rgba(0,0,0,0.6)",
            }}
          >
            {p.w.replace(/[.,:]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

export const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const i = FR.findIndex((x, k) => t >= x.inicio - 0.1 && t < (FR[k + 1]?.inicio ?? 99) - 0.1);
  return (
    <AbsoluteFill>
      {/* oscurecido superior e inferior para legibilidad */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,6,20,0.55) 0%, rgba(8,6,20,0) 38%, rgba(8,6,20,0) 58%, rgba(8,6,20,0.55) 100%)" }} />
      {i >= 0 && <Titular key={i} i={i} t={t} f={f} fps={fps} />}
      <Subtitulos t={t} />
      {/* viñeta */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
      {/* grano */}
      <AbsoluteFill style={{ opacity: 0.08, mixBlendMode: "overlay" }}>
        <svg width="100%" height="100%">
          <filter id="g">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 12} />
          </filter>
          <rect width="100%" height="100%" filter="url(#g)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
