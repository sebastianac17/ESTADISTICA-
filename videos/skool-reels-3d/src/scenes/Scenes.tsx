import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, prog, easeOut, easeInOut, lerp, springA, noise1 } from "../lib/core";
import { tex } from "../lib/textures";
import { FONT } from "../lib/fonts";
import { Stage } from "./Stage";
import { K, V3, Env, Lights, Glow, Label, Phone, PHONE, Finger, Ripple, Hearts, reelTex, viewsTex, fmtViews, emojiTex, badgeTex, EMOJI } from "./Kit";

export type Escena = { tipo: string; [k: string]: any };
const pop = (u: number, t0: number, w = 0.3) => springA((u - t0) * 30, w, 0.5);
const at = (e: Escena, k: string, d: number) => (typeof e[k] === "number" ? e[k] : d);

/** Pantalla de reel con emoji animado y contador de vistas */
const ReelScreen: React.FC<{ s: any; u: number; t0?: number }> = ({ s, u, t0 = 0 }) => {
  const k = Math.max(0, u - t0); const n = (s.vistas ?? 48000) * easeOut(clamp(k / 2.2));
  const steps = Math.round(n / Math.max(1, (s.vistas ?? 48000) / 14)) * Math.max(1, (s.vistas ?? 48000) / 14);
  return <group>
    {s.emoji && <group position={[0, -0.05 + Math.sin(u * 2.2) * 0.03, 0.01]} rotation={[0, 0, Math.sin(u * 1.6) * 0.08]} scale={0.62 * (0.85 + 0.15 * pop(u, t0 + 0.1))}>
      <mesh><planeGeometry args={[1, 1]} /><meshBasicMaterial map={emojiTex(s.emoji)} transparent toneMapped={false} depthWrite={false} /></mesh></group>}
    {s.emoji && <Glow pos={[0, -0.05, 0.005]} s={0.9} col={s.brillo ?? "#ffb347"} o={0.35} />}
    {s.vistas !== 0 && <mesh position={[-0.2, -0.72, 0.012]}><planeGeometry args={[0.42, 0.145]} /><meshBasicMaterial map={viewsTex(fmtViews(steps))} transparent toneMapped={false} depthWrite={false} /></mesh>}
  </group>;
};

// ============ MOVIL: un celular protagonista (con dedo, corazones) ============
const MovilScene: React.FC<{ e: Escena; u: number; t: number; hook: boolean }> = ({ e, u, t, hook }) => {
  const s = e.pantalla ?? {}; const ent = hook ? easeOut(clamp(u / 0.5)) : pop(u, 0.02);
  const tap = at(e, "toque", -1); const tapPos: V3 = [0.1, -0.1, PHONE.D / 2 + 0.02];
  return <>
    <Glow pos={[0, 0, -1]} s={4.2} col="#7a4dff" o={0.35} />
    <group position={[0, lerp(-2.5, 0, ent), 0]} rotation={[0.08 + noise1(t * 0.4, 2) * 0.03, -0.28 + Math.sin(u * 0.6) * 0.1, 0.05]}>
      <group scale={1 + (tap >= 0 && u > tap && u < tap + 0.25 ? -Math.sin(((u - tap) / 0.25) * Math.PI) * 0.03 : 0)}>
        <Phone map={reelTex(s.titulo ?? "", s.color ?? "#1d2a6b")}><ReelScreen s={s} u={u} t0={0.2} /><Ripple u={u} t0={tap} pos={[tapPos[0], tapPos[1], 0.02]} /></Phone>
      </group>
      {tap >= 0 && <Finger u={u} t0={tap} target={tapPos} />}
    </group>
    {e.corazones && <Hearts u={u} t0={tap >= 0 ? tap + 0.1 : 0.4} />}
    {(e.etiquetas ?? []).map((l: string, i: number) => { const k = pop(u, 0.5 + i * 0.35); return k > 0.02 && <Label key={l} txt={l} pos={[i % 2 ? 0.95 : -0.95, 0.6 - i * 0.45, 0.6]} w={1.15 * k} />; })}
  </>;
};

// ============ MOVILES: abanico de 3 celulares ============
const MovilesScene: React.FC<{ e: Escena; u: number; t: number }> = ({ e, u, t }) => {
  const P: any[] = e.pantallas ?? []; const lay: [V3, V3][] = [[[-0.95, 0.15, -0.5], [0, 0.45, 0.1]], [[0.95, 0.15, -0.5], [0, -0.45, -0.1]], [[0, -0.15, 0.3], [0.05, 0, 0]]];
  return <>
    <Glow pos={[0, 0, -1.5]} s={5} col="#6b3dff" o={0.3} />
    {P.slice(0, 3).map((s, i) => { const k = pop(u, 0.1 + i * 0.3); const [p, r] = lay[P.length === 2 ? i : i];
      return <group key={i} position={[p[0], p[1] + (1 - k) * -2 + Math.sin(u * 1.2 + i) * 0.03, p[2]]} rotation={r as any} scale={0.9 * k}>
        <Phone seed={i * 0.7} map={reelTex(s.titulo ?? "", s.color ?? ["#5a1d6b", "#1d3a6b", "#6b3a1d"][i])}><ReelScreen s={s} u={u} t0={0.3 + i * 0.3} /></Phone>
        {s.etiqueta && <Label txt={s.etiqueta} pos={[0, 1.12, 0.2]} w={1.0} />}
      </group>; })}
  </>;
};

// ============ VENTANA: chat con IA que se escribe solo ============
const chatTex = (tabs: string[], msg: string, n: number, resp: string[], m: number) => tex(`chat${tabs}${msg}${n}${resp}${m}`, 900, 1100, (g, w, h) => {
  g.fillStyle = "#0d1020"; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill();
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(50 + i * 36, 50, 12, 0, 7); g.fill(); });
  g.font = `700 30px ${FONT}`; let x = 170; tabs.forEach((tb, i) => { const tw = g.measureText(tb).width + 50; g.fillStyle = i === 0 ? "#252a40" : "#171a2c"; g.beginPath(); g.roundRect(x, 24, tw, 54, 12); g.fill(); g.fillStyle = i === 0 ? "#fff" : "#9aa0b8"; g.fillText(tb, x + 25, 62); x += tw + 14; });
  g.fillStyle = "#1c2033"; g.fillRect(0, 100, w, 2);
  const txt = msg.slice(0, n); g.font = `600 36px ${FONT}`; const lines: string[] = []; let cur = "";
  txt.split(" ").forEach((wd) => { if (g.measureText(cur + wd).width > 560) { lines.push(cur); cur = ""; } cur += wd + " "; }); lines.push(cur);
  if (n > 0) { const bh = 40 + lines.length * 46; g.fillStyle = K.blue; g.beginPath(); g.roundRect(w - 660, 140, 620, bh, 28); g.fill(); g.fillStyle = "#fff"; lines.forEach((l, i) => g.fillText(l, w - 630, 192 + i * 46)); }
  resp.slice(0, m).forEach((l, i) => { const y = 360 + i * 110; g.fillStyle = "#1a1e33"; g.beginPath(); g.roundRect(40, y, 700, 86, 24); g.fill(); g.fillStyle = i === resp.length - 1 ? K.green : "#e6e8f2"; g.font = `700 34px ${FONT}`; g.fillText(l, 76, y + 54); });
  g.fillStyle = "#171a2c"; g.beginPath(); g.roundRect(40, h - 130, w - 80, 86, 24); g.fill(); g.fillStyle = "#6c7290"; g.font = `500 32px ${FONT}`; g.fillText("Escribe un mensaje…", 80, h - 77);
});
const VentanaScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, d }) => {
  const msg: string = e.mensaje ?? ""; const resp: string[] = e.respuesta ?? [];
  const n = Math.round(msg.length * clamp((u - 0.3) / Math.min(1.4, d * 0.35))); const m = Math.floor(clamp((u - 0.3 - Math.min(1.4, d * 0.35) - 0.2) / (d * 0.45)) * resp.length + (u > d * 0.95 ? 1 : 0));
  const k = pop(u, 0.02); const g = useMemo(() => new RoundedBoxGeometry(2.3, 2.8, 0.08, 4, 0.08), []);
  return <>
    <Glow pos={[0, 0, -1]} s={4.5} col="#3d5bff" o={0.3} />
    <group scale={k} rotation={[0.04, -0.12 + Math.sin(u * 0.5) * 0.05, 0]}>
      <mesh geometry={g} castShadow><meshPhysicalMaterial color="#141829" roughness={0.2} metalness={0.4} clearcoat={1} /></mesh>
      <mesh position={[0, 0, 0.042]}><planeGeometry args={[2.22, 2.72]} /><meshBasicMaterial map={chatTex(e.pestanas ?? ["Claude", "ChatGPT"], msg, n, resp, Math.min(resp.length, m))} toneMapped={false} /></mesh>
    </group>
  </>;
};

// ============ TIENDAS: fila de negocios con toldos ============
const awningTex = (c: string) => tex("aw" + c, 256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : c; g.fillRect(i * 32, 0, 32, h); } });
const TiendasScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, d }) => {
  const N: string[] = e.negocios ?? []; const cols = ["#ff3b4e", K.blue, "#ff3fa4", K.yellow, "#2ee59d", "#ff8a1f"]; const gap = 1.25;
  const pan = lerp(0.6, -0.6, easeInOut(clamp(u / d)));
  const hl = typeof e.destacar === "number" ? e.destacar : -1; const hk = prog(u, d * 0.45, d * 0.45 + 0.5, easeOut);
  return <group position={[pan - ((N.length - 1) * gap) / 2, -0.25, 0]}>
    <mesh position={[((N.length - 1) * gap) / 2, -0.95, 0]} receiveShadow><boxGeometry args={[N.length * gap + 4, 0.06, 2]} /><meshStandardMaterial color="#1a1a35" roughness={0.6} /></mesh>
    {N.map((nm, i) => { const k = pop(u, 0.05 + i * 0.18); const c = cols[i % cols.length]; const on = i === hl && hk > 0;
      return <group key={i} position={[i * gap, (1 - k) * -1.5, on ? hk * 0.6 : 0]} scale={on ? 1 + hk * 0.12 : 1}>
        <mesh position={[0, -0.35, 0]} castShadow><boxGeometry args={[1.05, 1.2, 0.6]} /><meshPhysicalMaterial color="#2a2340" roughness={0.5} /></mesh>
        <mesh position={[0, -0.25, 0.31]}><planeGeometry args={[0.8, 0.65]} /><meshStandardMaterial color="#ffcf6a" emissive="#ffb43c" emissiveIntensity={1.2} /></mesh>
        <mesh position={[0, 0.33, 0.38]} rotation={[0.5, 0, 0]}><planeGeometry args={[1.12, 0.32]} /><meshStandardMaterial map={awningTex(c)} side={THREE.DoubleSide} /></mesh>
        <Label txt={nm.toUpperCase()} pos={[0, 0.66, 0.35]} w={1.12} border={c} />
      </group>; })}
  </group>;
};

// ============ COMPARACIÓN: dos celulares, uno gana ============
const ComparaScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, d }) => {
  const S = [e.izq ?? {}, e.der ?? {}]; const win = e.ganador === "izq" ? 0 : 1; const wk = prog(u, d * 0.55, d * 0.55 + 0.4, easeOut);
  return <>
    {S.map((s, i) => { const k = pop(u, 0.05 + i * 0.35); const x = i ? 0.9 : -0.9; const isW = i === win;
      return <group key={i} position={[x, (1 - k) * -2, isW ? wk * 0.4 : -wk * 0.3]} rotation={[0.05, i ? -0.25 : 0.25, 0]} scale={1.0 * (isW ? 1 + wk * 0.08 : 1 - wk * 0.08)}>
        <Phone seed={i * 0.9} map={reelTex(s.titulo ?? "", s.color ?? (i ? "#1d4a6b" : "#4a1d2b"), "plano")} dim={!isW ? wk : 0}><ReelScreen s={{ ...s, vistas: s.vistas ?? 0 }} u={u} t0={0.2 + i * 0.3} /></Phone>
        <Label txt={s.t ?? ""} pos={[0, 1.2, 0.2]} w={1.3} border={isW && wk > 0.5 ? K.green : K.blue} />
        {wk > 0 && <sprite position={[0.42, 0.85, 0.3]} scale={[0.45 * wk, 0.45 * wk, 1]}><spriteMaterial map={badgeTex(isW)} transparent depthTest={false} toneMapped={false} /></sprite>}
        {isW && wk > 0 && <Glow pos={[0, 0, -0.5]} s={3 * wk} col={K.green} o={0.3} />}
      </group>; })}
  </>;
};

// ============ FLUJO: tarjetas de cristal con emoji conectadas ============
const cardTex = (emoji: string, txt: string, hi: boolean) => tex(`card${emoji}${txt}${hi}`, 640, 220, (g, w, h) => {
  g.fillStyle = hi ? "rgba(47,107,255,0.95)" : "rgba(16,20,44,0.92)"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 44); g.fill(); g.strokeStyle = hi ? "#9fc0ff" : K.blue; g.lineWidth = 6; g.stroke();
  g.font = `110px ${EMOJI}`; g.textBaseline = "middle"; g.fillText(emoji, 34, h / 2 + 8);
  let s = 62; g.font = `800 ${s}px ${FONT}`; while (g.measureText(txt).width > w - 230 && s > 24) { s -= 2; g.font = `800 ${s}px ${FONT}`; } g.fillStyle = "#fff"; g.fillText(txt, 190, h / 2 + 4);
});
const FlujoScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, d }) => {
  const nodos: { emoji: string; t: string }[] = e.nodos ?? []; const n = nodos.length; const step = 2.65 / Math.max(1, n - 1);
  const pos: V3[] = nodos.map((_, i) => [Math.sin(i * 1.7) * 0.35, 1.6 - i * step, 0]);
  const curves = useMemo(() => pos.slice(1).map((p, i) => new THREE.CatmullRomCurve3([new THREE.Vector3(pos[i][0], pos[i][1] - 0.2, 0), new THREE.Vector3((pos[i][0] + p[0]) / 2 + 0.3, (pos[i][1] + p[1]) / 2, 0.15), new THREE.Vector3(p[0], p[1] + 0.2, 0)])), [n]);
  const per = (d * 0.8) / Math.max(1, n);
  return <group position={[0, -0.15, 0]} rotation={[0, Math.sin(u * 0.4) * 0.12, 0]}>
    <Glow pos={[0, 0, -1]} s={4.5} col="#5a3dff" o={0.3} />
    {nodos.map((nd, i) => { const k = pop(u, 0.1 + i * per); const hi = i === n - 1 && u > 0.1 + i * per;
      return k > 0.01 && <mesh key={i} position={pos[i]} scale={[1.75 * k, 0.6 * k, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={cardTex(nd.emoji, nd.t, hi)} transparent toneMapped={false} /></mesh>; })}
    {curves.map((c, i) => { const k = prog(u, 0.25 + i * per, 0.25 + (i + 1) * per); return k > 0 && <group key={i}>
      <mesh><tubeGeometry args={[c, 32, 0.018, 8, false]} /><meshBasicMaterial color={K.cyan} transparent opacity={0.7 * k} toneMapped={false} /></mesh>
      {[0, 0.5].map((o) => <mesh key={o} position={c.getPoint((u * 0.8 + o) % 1)}><sphereGeometry args={[0.045, 12, 10]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>)}
    </group>; })}
  </group>;
};


// ============ TOKENS: la frase en fichas 3D y el modelo elige la palabra siguiente ============
const tokTex = (txt: string, mode: number, pw: number) => tex(`tok${txt}${mode}${pw}`, pw, 150, (g, w, h) => {
  g.textAlign = "center"; g.textBaseline = "middle"; let s = 92; g.font = `900 ${s}px ${FONT}`; while (g.measureText(txt).width > w - 40 && s > 30) { s -= 4; g.font = `900 ${s}px ${FONT}`; }
  g.fillStyle = mode === 2 ? "#06140e" : "#ffffff"; g.fillText(txt, w / 2, h / 2 + 6);
});
const pctTex = (txt: string, col: string) => tex(`pct${txt}${col}`, 256, 110, (g, w, h) => { g.textAlign = "left"; g.textBaseline = "middle"; g.font = `900 78px ${FONT}`; g.fillStyle = col; g.fillText(txt, 6, h / 2 + 4); });
const tileMats = [
  new THREE.MeshPhysicalMaterial({ color: "#151a3a", roughness: 0.18, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }),
  new THREE.MeshPhysicalMaterial({ color: "#2f6bff", roughness: 0.15, metalness: 0.2, clearcoat: 1, emissive: "#1d3fb0", emissiveIntensity: 0.5 }),
  new THREE.MeshPhysicalMaterial({ color: "#2ee59d", roughness: 0.15, metalness: 0.1, clearcoat: 1, emissive: "#18a86e", emissiveIntensity: 0.6 }),
];
const tileGeo = new Map<number, THREE.BufferGeometry>();
const TW = (txt: string) => 0.32 + txt.length * 0.1;
const Tile: React.FC<{ txt: string; mode: number; pos: V3; k: number; rot?: number }> = ({ txt, mode, pos, k, rot = 0 }) => {
  const w = Math.round(TW(txt) * 20) / 20; let g = tileGeo.get(w); if (!g) { g = new RoundedBoxGeometry(w, 0.42, 0.16, 4, 0.07); tileGeo.set(w, g); }
  return <group position={pos} scale={Math.max(0.001, k)} rotation={[0, rot, 0]}>
    <mesh geometry={g} material={tileMats[mode]} castShadow />
    <mesh position={[0, 0, 0.082]}><planeGeometry args={[w - 0.06, 0.3]} /><meshBasicMaterial map={tokTex(txt, mode, Math.round((w - 0.06) * 500))} transparent toneMapped={false} depthWrite={false} /></mesh>
  </group>;
};
const TokensScene: React.FC<{ e: Escena; u: number; d: number; t: number }> = ({ e, u, d }) => {
  const fr: string[] = e.frase ?? []; const ops: { t: string; p: number }[] = e.opciones ?? [];
  // frase en 2 filas centradas + hueco al final
  const rows: string[][] = [fr.slice(0, Math.ceil(fr.length / 2)), [...fr.slice(Math.ceil(fr.length / 2)), "___"]];
  const tiles: { txt: string; x: number; y: number; i: number }[] = []; let idx = 0;
  rows.forEach((r, ri) => { const tot = r.reduce((a, s) => a + TW(s), 0) + (r.length - 1) * 0.1; let x = -tot / 2; r.forEach((s) => { tiles.push({ txt: s, x: x + TW(s) / 2, y: 1.45 - ri * 0.55, i: idx++ }); x += TW(s) + 0.1; }); });
  const blank = tiles[tiles.length - 1]; const tOps = Math.min(d * 0.3, 1.6); const tWin = Math.min(d * 0.68, tOps + 2.2);
  const fly = prog(u, tWin, tWin + 0.55, easeInOut); const win = ops.reduce((b, o, i) => (o.p > ops[b].p ? i : b), 0);
  return <group position={[0, -0.2, 0]} rotation={[0.05, Math.sin(u * 0.45) * 0.1, 0]}>
    <Glow pos={[0, 0.6, -1.2]} s={5} col="#3d5bff" o={0.28} />
    {tiles.map((tl) => { const isB = tl === blank; const k = pop(u, 0.05 + tl.i * 0.12);
      if (isB && fly > 0.98) return null;
      return <Tile key={tl.i} txt={tl.txt} mode={0} pos={[tl.x, tl.y + Math.sin(u * 2 + tl.i) * 0.02, isB ? Math.sin(u * 6) * 0.04 : 0]} k={k} />; })}
    {ops.map((o, i) => { const k = pop(u, tOps + i * 0.18); const y = 0.2 - i * 0.55; const isW = i === win; const bar = prog(u, tOps + 0.3 + i * 0.18, tOps + 1.3 + i * 0.18, easeOut) * o.p;
      const w0 = TW(o.t); const x0 = -1.3 + w0 / 2; const bx = -1.3 + Math.max(...ops.map((q) => TW(q.t))) + 0.12;
      const p: V3 = isW && fly > 0 ? [lerp(x0, blank.x, fly), lerp(y, blank.y, fly) + Math.sin(fly * Math.PI) * 0.5, Math.sin(fly * Math.PI) * 0.9] : [x0, y, 0];
      const on = isW && u > tWin - 0.4;
      return <group key={i}>
        <Tile txt={o.t} mode={isW && fly > 0.98 ? 2 : on ? 1 : 0} pos={p} k={k} rot={isW ? fly * Math.PI * 2 : 0} />
        {k > 0.05 && <>
          <mesh position={[bx + 0.55 * bar, y, -0.02]} scale={[Math.max(0.001, 1.1 * bar), 1, 1]}><boxGeometry args={[1, 0.2, 0.08]} /><meshPhysicalMaterial color={isW ? K.green : "#5a6aa8"} emissive={isW ? "#14a86a" : "#1a2250"} emissiveIntensity={isW ? 0.9 : 0.4} roughness={0.2} clearcoat={1} /></mesh>
          <mesh position={[bx + 1.1 * bar + 0.3, y, 0.05]}><planeGeometry args={[0.46, 0.2]} /><meshBasicMaterial map={pctTex(`${Math.round(o.p * 100 * prog(u, tOps + 0.3 + i * 0.18, tOps + 1.3 + i * 0.18, easeOut))}%`, isW ? K.green : "#b8c2ff")} transparent toneMapped={false} depthWrite={false} /></mesh>
        </>}
      </group>; })}
    {fly > 0.98 && <Glow pos={[blank.x, blank.y, 0.2]} s={1.6 * (1 - prog(u, tWin + 0.55, tWin + 1.4))} col={K.green} o={0.8} />}
  </group>;
};

// ============ CTA: celular con la comunidad en Skool ============
const skoolTex = (nombre: string, mods: string[]) => tex("skool" + nombre + mods.join(), 540, 1170, (g, w, h) => {
  g.fillStyle = "#f7f7fb"; g.fillRect(0, 0, w, h);
  const L = "skool"; const C = ["#2e5bff", "#ff3b4e", "#f5b400", "#2e5bff", "#18b26b"]; g.font = `900 64px ${FONT}`; let x = w / 2 - g.measureText(L).width / 2;
  [...L].forEach((ch, i) => { g.fillStyle = C[i]; g.fillText(ch, x, 120); x += g.measureText(ch).width; });
  g.fillStyle = "#11152a"; g.textAlign = "center"; g.font = `900 46px ${FONT}`; g.fillText(nombre, w / 2, 210); g.fillStyle = "#6b7086"; g.font = `600 26px ${FONT}`; g.fillText("Comunidad privada", w / 2, 250);
  const cc = ["#2f6bff", "#ff3b4e", "#18b26b", "#8a3dff"];
  mods.slice(0, 4).forEach((m, i) => { const cx = 30 + (i % 2) * 245, cy = 300 + Math.floor(i / 2) * 290; g.fillStyle = cc[i]; g.beginPath(); g.roundRect(cx, cy, 235, 270, 24); g.fill();
    g.fillStyle = "#fff"; g.font = `900 30px ${FONT}`; m.split(" ").reduce<string[]>((a, wd) => { const l = a[a.length - 1]; if (l && (l + " " + wd).length <= 11) a[a.length - 1] = l + " " + wd; else a.push(wd); return a; }, []).forEach((l, k) => g.fillText(l, cx + 117, cy + 170 + k * 36)); });
  g.fillStyle = "#11152a"; g.beginPath(); g.roundRect(40, 900, w - 80, 100, 50); g.fill(); g.fillStyle = "#fff"; g.font = `800 38px ${FONT}`; g.fillText("Unirme", w / 2, 962);
});
const CtaScene: React.FC<{ e: Escena; u: number; t: number; com: any }> = ({ u, com }) => {
  const k = pop(u, 0.05, 0.28);
  return <>
    <Glow pos={[0, 0.6, -1]} s={4} col={K.green} o={0.22} />
    <group position={[0, 0.75 + (1 - k) * -2 + Math.sin(u * 1.4) * 0.04, 0]} rotation={[0.1, -0.3 + Math.sin(u * 0.6) * 0.12, 0.06]} scale={0.62}>
      <Phone map={skoolTex(com.nombre, com.modulos_card ?? [])} />
    </group>
  </>;
};

export const SceneView: React.FC<{ e: Escena; u: number; d: number; t: number; hook: boolean; com: any }> = (p) => {
  const body = (() => { switch (p.e.tipo) {
    case "moviles": return <MovilesScene {...p} />;
    case "ventana": return <VentanaScene {...p} />;
    case "tiendas": return <TiendasScene {...p} />;
    case "comparacion": return <ComparaScene {...p} />;
    case "flujo": return <FlujoScene {...p} />;
    case "cta": return <CtaScene {...p} />;
    case "tokens": return <TokensScene {...p} />;
    default: return <MovilScene {...p} />;
  } })();
  return <><Env /><Lights /><Stage t={p.t} accent={p.e.tipo === "cta" ? K.green : K.blue} />{body}</>;
};

/** cámara: empuje lento + leve órbita; el objeto queda centrado algo por debajo de los subtítulos */
export const camFor = (e: Escena, u: number, d: number, hook: boolean) => {
  const k = clamp(u / Math.max(0.1, d)); const sm = k * k * (3 - 2 * k);
  const dist: Record<string, [number, number]> = { movil: [7.0, 6.1], moviles: [9.1, 8.3], ventana: [8.9, 8.1], tiendas: [8.2, 7.4], comparacion: [9.4, 8.8], flujo: [9.7, 9.0], cta: [6.4, 6.0], tokens: [8.6, 7.9] };
  const [r0, r1] = dist[e.tipo] ?? dist.movil; const r = lerp(hook ? 8.6 : r0, r1, hook ? easeOut(clamp(u / 1.4)) : sm);
  const a = lerp(-0.08, 0.08, sm); const ly = 0.42;
  return { p: new THREE.Vector3(Math.sin(a) * r, ly + 0.6, Math.cos(a) * r), l: new THREE.Vector3(0, ly, 0), fov: 34 };
};
