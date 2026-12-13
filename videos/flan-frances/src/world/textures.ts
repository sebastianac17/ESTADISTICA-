import * as THREE from "three";
import { mulberry32 } from "../lib/core";
import { FONT, SERIF } from "../lib/fonts";

// Texturas 100% procedurales (canvas). Se crean una sola vez y se cachean.
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;
const cache = new Map<string, THREE.CanvasTexture>();
export const tex = (key: string, w: number, h: number, draw: Draw, o: { rep?: [number, number]; data?: boolean; seed?: number } = {}) => {
  const k = key + (o.rep ? o.rep.join("x") : "");
  if (cache.has(k)) return cache.get(k)!;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!; draw(g, w, h, mulberry32(o.seed ?? key.length * 977 + w));
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.rep[0], o.rep[1]); }
  cache.set(k, t); return t;
};
const blots = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, col: string, smin: number, smax: number, amin = 0.05, amax = 0.25) => {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = smin + r() * (smax - smin), a = amin + r() * (amax - amin);
    const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, col.replace("A", String(a))); gr.addColorStop(1, col.replace("A", "0"));
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
};
const specks = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, col: string, s = 1.6) => {
  g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = 0.2 + r() * 0.6; g.beginPath(); g.arc(r() * w, r() * h, 0.4 + r() * s, 0, 7); g.fill(); } g.globalAlpha = 1;
};

// ---------- comida ----------
export const crustTex = () => tex("crust", 1024, 256, (g, w, h, r) => {
  g.fillStyle = "#b8742f"; g.fillRect(0, 0, w, h);
  blots(g, w, h, r, 260, "rgba(150,84,30,A)", 10, 60, 0.08, 0.35);
  blots(g, w, h, r, 160, "rgba(240,196,120,A)", 8, 40, 0.08, 0.3);
  blots(g, w, h, r, 40, "rgba(95,48,15,A)", 6, 22, 0.15, 0.4);
  specks(g, w, h, r, 900, "#7a4416", 1.4);
  const tg = g.createLinearGradient(0, 0, 0, h); tg.addColorStop(0, "rgba(110,55,15,0.55)"); tg.addColorStop(0.3, "rgba(110,55,15,0)"); tg.addColorStop(0.85, "rgba(110,55,15,0)"); tg.addColorStop(1, "rgba(90,45,12,0.4)"); g.fillStyle = tg; g.fillRect(0, 0, w, h);
}, { rep: [3, 1] });
export const crustBump = () => tex("crustB", 512, 256, (g, w, h, r) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); blots(g, w, h, r, 500, "rgba(255,255,255,A)", 3, 16, 0.1, 0.5); blots(g, w, h, r, 400, "rgba(0,0,0,A)", 2, 10, 0.1, 0.5);
}, { rep: [4, 1], data: true });
/** superficie del flan: caramelizada (true) o crema cruda (false) */
export const topTex = (burnt: boolean) => tex(burnt ? "topB" : "topP", 1024, 1024, (g, w, h, r) => {
  if (burnt) {
    g.fillStyle = "#94491a"; g.fillRect(0, 0, w, h);
    blots(g, w, h, r, 120, "rgba(205,125,45,A)", 40, 160, 0.1, 0.4);
    blots(g, w, h, r, 220, "rgba(70,28,6,A)", 20, 110, 0.2, 0.65);
    blots(g, w, h, r, 140, "rgba(35,12,2,A)", 8, 45, 0.3, 0.85);
    blots(g, w, h, r, 70, "rgba(250,200,110,A)", 6, 26, 0.2, 0.5);
    // borde más tostado
    const gr = g.createRadialGradient(w / 2, h / 2, w * 0.32, w / 2, h / 2, w * 0.5); gr.addColorStop(0, "rgba(60,25,6,0)"); gr.addColorStop(1, "rgba(60,25,6,0.65)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  } else {
    g.fillStyle = "#f4d684"; g.fillRect(0, 0, w, h); blots(g, w, h, r, 120, "rgba(255,236,170,A)", 20, 120, 0.1, 0.3); specks(g, w, h, r, 500, "#3b2410", 1.2);
  }
});
export const topBump = () => tex("topBump", 512, 512, (g, w, h, r) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); blots(g, w, h, r, 260, "rgba(255,255,255,A)", 8, 50, 0.1, 0.45); blots(g, w, h, r, 200, "rgba(0,0,0,A)", 6, 40, 0.1, 0.45); }, { data: true });
/** corte transversal: x = radio (0 centro -> 1 borde), y = altura (0 base -> 1 superficie) */
export const sectionTex = () => tex("section", 1024, 512, (g, w, h, r) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f7dd8a"); gr.addColorStop(0.5, "#f3cf6c"); gr.addColorStop(1, "#eec25a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  blots(g, w, h, r, 80, "rgba(255,240,190,A)", 20, 80, 0.1, 0.3); specks(g, w, h, r, 1400, "#2e1a0a", 1.3);
  // burbujitas
  for (let i = 0; i < 70; i++) { g.strokeStyle = "rgba(200,150,50,0.35)"; g.beginPath(); g.arc(r() * w * 0.92, h * 0.15 + r() * h * 0.7, 1 + r() * 3, 0, 7); g.stroke(); }
  // superficie caramelizada (arriba) y masa (abajo + borde exterior)
  const top = g.createLinearGradient(0, 0, 0, h * 0.09); top.addColorStop(0, "#4a1f06"); top.addColorStop(0.6, "#9a4f16"); top.addColorStop(1, "rgba(200,120,40,0)"); g.fillStyle = top; g.fillRect(0, 0, w, h * 0.09);
  const crust = (x: number, y: number, ww: number, hh: number) => { g.fillStyle = "#c98b43"; g.fillRect(x, y, ww, hh); blots(g, ww, hh, r, 60, "rgba(140,78,26,A)", 6, 24, 0.2, 0.5); };
  g.save(); g.translate(0, h * 0.9); crust(0, 0, w, h * 0.1); g.restore();
  g.save(); g.translate(w * 0.94, 0); crust(0, 0, w * 0.06, h); g.restore();
  g.fillStyle = "rgba(255,225,160,0.5)"; g.fillRect(0, h * 0.9, w * 0.94, 3); g.fillRect(w * 0.94, 0, 3, h * 0.9);
});
export const porcelainRim = () => tex("rim", 64, 64, (g, w, h) => { g.fillStyle = "#d9b35a"; g.fillRect(0, 0, w, h); });

// ---------- superficies ----------
export const marbleTex = (tone = "#efebe6", vein = "rgba(120,118,125,A)", key = "marble") => tex(key, 1024, 1024, (g, w, h, r) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h); blots(g, w, h, r, 120, "rgba(200,196,200,A)", 40, 200, 0.05, 0.2);
  for (let v = 0; v < 14; v++) {
    let x = r() * w, y = r() * h, a = r() * Math.PI * 2; g.lineWidth = 0.6 + r() * 2.4; g.strokeStyle = vein.replace("A", String(0.25 + r() * 0.45));
    g.filter = `blur(${r() * 1.5}px)`; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 90; i++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke();
  }
  g.filter = "none";
});
export const woodTex = (base = "#6e4224", key = "wood") => tex(key, 1024, 1024, (g, w, h, r) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const y = r() * h; g.strokeStyle = `rgba(${r() < 0.5 ? "40,20,8" : "160,110,70"},${0.08 + r() * 0.2})`; g.lineWidth = 1 + r() * 3; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6 + Math.sin(x * 0.043 + i * 3) * 2); g.stroke(); }
  for (let p = 1; p < 5; p++) { g.fillStyle = "rgba(20,10,4,0.55)"; g.fillRect(0, p * h / 5 - 2, w, 4); }
  blots(g, w, h, r, 40, "rgba(30,15,5,A)", 8, 30, 0.1, 0.35);
}, { rep: [2, 1] });
export const stoneTex = () => tex("stone", 1024, 1024, (g, w, h, r) => {
  g.fillStyle = "#3a3632"; g.fillRect(0, 0, w, h); const rows = 8;
  for (let j = 0; j < rows; j++) {
    const bh = h / rows; let x = -r() * 120;
    while (x < w) { const bw = 110 + r() * 120, v = 95 + r() * 55; g.fillStyle = `rgb(${v + 12},${v + 4},${v - 8})`; g.fillRect(x + 4, j * bh + 4, bw - 8, bh - 8); x += bw; }
  }
  blots(g, w, h, r, 500, "rgba(30,26,22,A)", 6, 40, 0.1, 0.4); blots(g, w, h, r, 200, "rgba(190,180,160,A)", 4, 30, 0.05, 0.2);
}, { rep: [3, 2] });
export const frescoTex = () => tex("fresco", 1024, 512, (g, w, h, r) => {
  g.fillStyle = "#8c2a1d"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1310"; g.fillRect(0, h * 0.78, w, h * 0.22); g.fillStyle = "#c79a4a"; g.fillRect(0, h * 0.76, w, 8); g.fillRect(0, h * 0.08, w, 6);
  for (let i = 0; i < 4; i++) { g.strokeStyle = "#d8b060"; g.lineWidth = 4; g.strokeRect(30 + i * w / 4, h * 0.18, w / 4 - 60, h * 0.5); g.fillStyle = "rgba(240,210,150,0.12)"; g.fillRect(30 + i * w / 4, h * 0.18, w / 4 - 60, h * 0.5);
    g.strokeStyle = "rgba(230,200,140,0.6)"; g.lineWidth = 2; g.beginPath(); const cx = i * w / 4 + w / 8; g.arc(cx, h * 0.43, 30, 0, 7); g.moveTo(cx - 40, h * 0.43); g.lineTo(cx + 40, h * 0.43); g.stroke(); }
  blots(g, w, h, r, 300, "rgba(40,10,5,A)", 10, 60, 0.05, 0.25); blots(g, w, h, r, 120, "rgba(230,180,140,A)", 10, 50, 0.04, 0.15);
}, { rep: [2, 1] });
export const terracottaTex = () => tex("terra", 512, 256, (g, w, h, r) => { g.fillStyle = "#b5532c"; g.fillRect(0, 0, w, h); blots(g, w, h, r, 200, "rgba(90,30,10,A)", 6, 30, 0.1, 0.35); g.fillStyle = "#1c120d"; g.fillRect(0, h * 0.42, w, 10); for (let x = 0; x < w; x += 32) { g.fillRect(x, h * 0.5, 14, 14); } });
export const parchmentTex = (side: "L" | "R") => tex("parch" + side, 768, 1024, (g, w, h, r) => {
  g.fillStyle = "#ead7a6"; g.fillRect(0, 0, w, h); blots(g, w, h, r, 120, "rgba(150,110,50,A)", 20, 140, 0.04, 0.18);
  const gr = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.8); gr.addColorStop(0, "rgba(120,80,30,0)"); gr.addColorStop(1, "rgba(120,80,30,0.45)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#7a1d14"; g.lineWidth = 3; g.strokeRect(60, 60, w - 120, h - 120);
  let y0 = 130;
  if (side === "L") { g.fillStyle = "#7a1d14"; g.font = `italic 700 64px "${SERIF}"`; g.textAlign = "center"; g.fillText("Le Viandier", w / 2, 160); g.font = `600 22px "${SERIF}"`; g.fillStyle = "#3a2210"; g.fillText("~ Taillevent ~", w / 2, 200); y0 = 250; }
  else { g.fillStyle = "#c9a227"; g.fillRect(90, 110, 110, 110); g.fillStyle = "#7a1d14"; g.font = `900 92px "${SERIF}"`; g.textAlign = "center"; g.fillText("F", 145, 198); g.strokeStyle = "#2b4b8a"; g.lineWidth = 4; g.strokeRect(90, 110, 110, 110); }
  // líneas de "escritura" manuscrita
  g.strokeStyle = "rgba(40,24,12,0.82)"; g.lineCap = "round";
  for (let y = y0; y < h - 110; y += 34) {
    let x = side === "R" && y < 230 ? 220 : 90;
    while (x < w - 100) { const L = 14 + r() * 60; g.lineWidth = 2 + r() * 1.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < L; k += 4) g.lineTo(x + k, y + Math.sin(k * 0.9 + r()) * 3 - 3); g.stroke(); x += L + 10 + r() * 8; }
    if (r() < 0.12) { g.fillStyle = "#7a1d14"; g.fillRect(90, y - 12, 10, 14); }
  }
});
export const bookCoverTex = () => tex("cover", 768, 1024, (g, w, h, r) => {
  g.fillStyle = "#4b1a22"; g.fillRect(0, 0, w, h); blots(g, w, h, r, 200, "rgba(20,5,8,A)", 10, 60, 0.1, 0.35); blots(g, w, h, r, 80, "rgba(120,50,60,A)", 10, 40, 0.05, 0.2);
  g.strokeStyle = "#d6b25e"; g.lineWidth = 6; g.strokeRect(40, 40, w - 80, h - 80); g.lineWidth = 2; g.strokeRect(62, 62, w - 124, h - 124);
  g.fillStyle = "#e9c86f"; g.textAlign = "center"; g.font = `700 50px "${SERIF}"`; g.fillText("LE PÂTISSIER", w / 2, 300); g.fillText("ROYAL", w / 2, 370); g.fillText("PARISIEN", w / 2, 440);
  g.fillRect(w / 2 - 120, 480, 240, 3); g.font = `italic 700 40px "${SERIF}"`; g.fillText("par M. A. Carême", w / 2, 560);
  g.font = `900 64px "${SERIF}"`; g.fillText("1815", w / 2, 820); g.beginPath(); g.arc(w / 2, 680, 40, 0, 7); g.stroke();
});
export const signTex = () => tex("sign", 2048, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#22366e"); gr.addColorStop(1, "#16244d"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#d9b45a"; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = "#f0cf72"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 150px "${SERIF}"`; g.fillText("BOULANGERIE", w / 2, h / 2 + 6);
});
export const facadeTex = (tone: string, key: string) => tex(key, 1024, 1024, (g, w, h, r) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h); blots(g, w, h, r, 160, "rgba(120,100,70,A)", 20, 90, 0.03, 0.12);
  for (let y = 0; y < h; y += h / 4) { g.fillStyle = "rgba(255,250,235,0.35)"; g.fillRect(0, y + h / 4 - 22, w, 10); g.fillStyle = "rgba(60,50,40,0.25)"; g.fillRect(0, y + h / 4 - 12, w, 4); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = 70 + i * w / 4, y = 40 + j * h / 4, ww = w / 4 - 140, hh = h / 4 - 90; const lit = r() < 0.3;
    g.fillStyle = "rgba(70,60,45,0.5)"; g.fillRect(x - 8, y - 8, ww + 16, hh + 16);
    const gl = g.createLinearGradient(0, y, 0, y + hh); gl.addColorStop(0, lit ? "#ffd38a" : "#4c5a70"); gl.addColorStop(1, lit ? "#e49a48" : "#222a38"); g.fillStyle = gl; g.fillRect(x, y, ww, hh);
    g.fillStyle = "rgba(240,235,225,0.9)"; g.fillRect(x + ww / 2 - 3, y, 6, hh); g.fillRect(x, y + hh * 0.4, ww, 5);
    g.strokeStyle = "#16161a"; g.lineWidth = 4; g.beginPath(); for (let k = 0; k <= ww; k += 14) { g.moveTo(x - 10 + k, y + hh - 4); g.lineTo(x - 10 + k, y + hh + 26); } g.moveTo(x - 14, y + hh + 26); g.lineTo(x + ww + 14, y + hh + 26); g.stroke();
  }
});
export const roofTex = () => tex("roof", 512, 512, (g, w, h, r) => { g.fillStyle = "#5b6470"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 24) { g.fillStyle = "rgba(220,230,240,0.2)"; g.fillRect(x, 0, 3, h); } blots(g, w, h, r, 80, "rgba(30,35,45,A)", 10, 40, 0.1, 0.3); }, { rep: [4, 1] });
export const cobbleTex = () => tex("cobble", 1024, 1024, (g, w, h, r) => {
  g.fillStyle = "#2a2724"; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 22; j++) for (let i = 0; i < 22; i++) { const v = 70 + r() * 50; g.fillStyle = `rgb(${v + 10},${v + 4},${v - 4})`; const x = i * w / 22 + (j % 2) * 20, y = j * h / 22; g.beginPath(); g.ellipse(x + 22, y + 22, 19 + r() * 3, 18 + r() * 3, 0, 0, 7); g.fill(); }
  blots(g, w, h, r, 150, "rgba(255,200,140,A)", 10, 50, 0.02, 0.08);
}, { rep: [16, 16] });
export const panelTex = () => tex("panel", 1024, 512, (g, w, h, r) => {
  g.fillStyle = "#cdb894"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { const x = 30 + i * w / 4; g.strokeStyle = "rgba(140,110,70,0.5)"; g.lineWidth = 5; g.strokeRect(x, 60, w / 4 - 60, h - 130); g.strokeStyle = "rgba(255,250,240,0.8)"; g.lineWidth = 2; g.strokeRect(x + 6, 66, w / 4 - 72, h - 142); }
  blots(g, w, h, r, 80, "rgba(150,120,80,A)", 20, 90, 0.03, 0.1);
}, { rep: [2, 1] });
/** fondo de estudio: degradado vertical (se usa como scene.background) */
export const gradTex = (key: string, stops: [number, string][], radial = false) => tex("grad" + key, 512, 1024, (g, w, h) => {
  const gr = radial ? g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, h * 0.7) : g.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
export const glowTex = () => tex("glow", 128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
export const labelTex = (txt: string, col = "#f0cf72") => tex("lbl" + txt, 512, 128, (g, w, h) => { g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 64px ${FONT}`; g.fillText(txt, w / 2, h / 2); });
