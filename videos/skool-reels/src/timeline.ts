import W from "../public/words.json";
import SPEC from "../public/spec.json";
export const FPS = 30;
export const DUR: number = W.dur;
export const WORDS: { t: string; a: number; b: number }[] = W.words;
export const LINES: { id: string; a: number; b: number }[] = W.lines;
export const SP: any = SPEC;
/** escenas: una por línea del guion; cada una empieza un poco antes de su frase */
export const SCENES = LINES.map((l, i) => ({ t0: i === 0 ? 0 : l.a - 0.15, t1: i + 1 < LINES.length ? LINES[i + 1].a - 0.15 : DUR, e: SP.lineas[i].escena ?? { tipo: "icono", icono: "chip" }, chip: SP.lineas[i].chip }));
export const sceneAt = (t: number) => { const i = Math.max(0, SCENES.findIndex((s) => t >= s.t0 && t < s.t1)); return { i: i < 0 ? SCENES.length - 1 : i, s: SCENES[i < 0 ? SCENES.length - 1 : i] }; };
export const CUTS = SCENES.slice(1).map((s) => s.t0);
