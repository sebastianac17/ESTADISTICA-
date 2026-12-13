import * as THREE from "three";
import { FONT } from "../lib/fonts";
const cache = new Map<string, THREE.Texture>();
export const markerTex = (n: string) => {
  if (cache.has(n)) return cache.get(n)!;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  g.fillStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.arc(64, 68, 50, 0, 7); g.fill();
  g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.stroke();
  g.fillStyle = "#1b1407"; g.font = `900 64px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; cache.set(n, t); return t;
};
