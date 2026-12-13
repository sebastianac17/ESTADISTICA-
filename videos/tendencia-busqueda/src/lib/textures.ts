import * as THREE from "three";
import { FONT } from "./fonts";
import { mulberry32, PAL } from "./core";

const mk = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/** Contenido de la barra de búsqueda: icono lupa + texto + cursor */
export const searchText = (text: string, cursor: boolean, color = "#1b1830") => {
  const [c, g] = mk(1536, 256);
  g.clearRect(0, 0, 1536, 256);
  g.strokeStyle = PAL.violet; g.lineWidth = 16; g.beginPath(); g.arc(120, 116, 42, 0, Math.PI * 2); g.stroke();
  g.lineCap = "round"; g.beginPath(); g.moveTo(152, 148); g.lineTo(190, 186); g.stroke();
  g.fillStyle = color; g.font = `600 92px ${FONT}`; g.textBaseline = "middle";
  g.fillText(text, 250, 132);
  if (cursor) { const w = g.measureText(text).width; g.fillStyle = PAL.violet; g.fillRect(262 + w, 78, 9, 108); }
  return tex(c);
};

/** Tarjeta de video vertical procedural (genérica, sin marcas de terceros) */
const cardCache = new Map<number, THREE.Texture>();
export const cardTex = (v: number) => {
  if (cardCache.has(v)) return cardCache.get(v)!;
  const W = 540, H = 960; const [c, g] = mk(W, H); const r = mulberry32(v * 977 + 3);
  const cols = [[PAL.violet, PAL.coral], [PAL.cyan, PAL.violet], [PAL.coral, PAL.gold], ["#2b1d6b", PAL.cyan], [PAL.gold, PAL.coral], ["#ff7ad9", PAL.violet]][v % 6];
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) { // manchas suaves
    const x = r() * W, y = r() * H, rad = 120 + r() * 260; const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(255,255,255,${0.10 + r() * 0.2})`); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  // silueta abstracta (sujeto) centrada
  g.fillStyle = "rgba(10,8,30,0.35)"; g.beginPath(); g.arc(W / 2, H * 0.42, 95, 0, Math.PI * 2); g.fill();
  rr(g, W / 2 - 170, H * 0.53, 340, 420, 160); g.fill();
  // play
  g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.moveTo(W / 2 - 34, H * 0.42 - 46); g.lineTo(W / 2 + 50, H * 0.42); g.lineTo(W / 2 - 34, H * 0.42 + 46); g.closePath(); g.fill();
  // UI: iconos laterales y líneas de texto
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(W - 52, H * 0.5 + i * 92, 26, 0, Math.PI * 2); g.fill(); }
  rr(g, 36, H - 190, 260 + r() * 120, 30, 15); g.fill();
  g.fillStyle = "rgba(255,255,255,0.6)"; rr(g, 36, H - 140, 360, 22, 11); g.fill(); rr(g, 36, H - 104, 240, 22, 11); g.fill();
  g.fillStyle = "rgba(255,255,255,0.25)"; rr(g, 0, H - 14, W, 14, 0); g.fill();
  g.fillStyle = PAL.white; rr(g, 0, H - 14, W * (0.2 + r() * 0.6), 14, 0); g.fill();
  const t = tex(c); cardCache.set(v, t); return t;
};

/** Etiqueta de texto (número, año) */
const labCache = new Map<string, THREE.Texture>();
export const labelTex = (text: string, size: number, color: string, weight = 900, w = 1024, h = 320) => {
  const k = `${text}|${size}|${color}|${weight}`;
  if (labCache.has(k)) return labCache.get(k)!;
  const [c, g] = mk(w, h);
  g.font = `${weight} ${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = color; g.shadowBlur = 30; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + size * 0.04);
  g.shadowBlur = 0; g.fillText(text, w / 2, h / 2 + size * 0.04);
  const t = tex(c); labCache.set(k, t); return t;
};

/** Pantalla de resultados de búsqueda dentro del teléfono (payoff) */
export const resultsScreen = (typed: string) => {
  const W = 540, H = 1100; const [c, g] = mk(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#0e0b24"); gr.addColorStop(1, "#1d1550");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffffff"; rr(g, 30, 70, W - 60, 86, 43); g.fill();
  g.strokeStyle = PAL.violet; g.lineWidth = 7; g.beginPath(); g.arc(80, 113, 18, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(93, 126); g.lineTo(108, 141); g.stroke();
  g.fillStyle = "#1b1830"; g.font = `600 36px ${FONT}`; g.textBaseline = "middle"; g.fillText(typed, 124, 114);
  // rejilla de resultados en video
  const cols = [[PAL.violet, PAL.coral], [PAL.cyan, PAL.violet], [PAL.coral, PAL.gold], ["#ff7ad9", PAL.violet]];
  for (let i = 0; i < 4; i++) {
    const x = 30 + (i % 2) * 250, y = 190 + Math.floor(i / 2) * 440;
    const gg = g.createLinearGradient(x, y, x + 230, y + 410); gg.addColorStop(0, cols[i][0]); gg.addColorStop(1, cols[i][1]);
    g.fillStyle = gg; rr(g, x, y, 230, 410, 22); g.fill();
    g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.moveTo(x + 100, y + 175); g.lineTo(x + 140, y + 205); g.lineTo(x + 100, y + 235); g.fill();
    g.fillStyle = "rgba(255,255,255,0.7)"; rr(g, x + 18, y + 360, 150, 18, 9); g.fill();
  }
  return tex(c);
};

/** Fondo-gradiente para la escena (se usa como scene.background) */
export const bgTex = () => {
  const [c, g] = mk(64, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, PAL.bg1); gr.addColorStop(0.55, "#0b0920"); gr.addColorStop(1, PAL.bg0);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); return tex(c);
};

/** Sprite suave para bokeh/polvo */
let dotT: THREE.Texture | null = null;
export const dotTex = () => {
  if (dotT) return dotT;
  const [c, g] = mk(128, 128); const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.35, "rgba(255,255,255,0.55)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128); dotT = tex(c); return dotT;
};

/** Tarjeta de marca (payoff) */
export const brandCard = () => {
  const W = 600, H = 1000; const [c, g] = mk(W, H);
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#1a1240"); gr.addColorStop(1, "#3a1760");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const rg = g.createRadialGradient(W / 2, H * 0.38, 0, W / 2, H * 0.38, 380); rg.addColorStop(0, "rgba(255,210,63,0.45)"); rg.addColorStop(1, "rgba(255,210,63,0)");
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  g.fillStyle = PAL.gold; g.beginPath(); g.arc(W / 2, H * 0.36, 120, 0, 7); g.fill();
  g.fillStyle = "#1a1240"; g.beginPath(); g.moveTo(W / 2 - 38, H * 0.36 - 55); g.lineTo(W / 2 + 62, H * 0.36); g.lineTo(W / 2 - 38, H * 0.36 + 55); g.fill();
  g.fillStyle = PAL.white; g.font = `900 92px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("TU MARCA", W / 2, H * 0.62);
  g.fillStyle = PAL.gold; g.font = `800 40px ${FONT}`; g.fillText("✓  1er resultado", W / 2, H * 0.72);
  g.fillStyle = "rgba(255,255,255,0.5)"; rr(g, 80, H * 0.8, W - 160, 22, 11); g.fill(); rr(g, 140, H * 0.85, W - 280, 22, 11); g.fill();
  return tex(c);
};
/** Gradiente vertical para barras */
export const gradTex = (a: string, b: string) => { const [c, g] = mk(8, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); return tex(c); };
