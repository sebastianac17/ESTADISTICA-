import W from "../public/words.json";
export const WORDS = (W as any).words as { t: string; a: number; b: number }[];
export const DUR = (W as any).dur as number;
export const FPS = 30;
/** Eventos (segundos), amarrados a palabras de la locución */
export const EV = {
  XRAY: 6.35, MARK: 9.87, HI_L: 11.23, HI_R: 12.0, RING: 14.19, BUILD: 16.43, BLAST: 19.47, JUMBO: 20.43,
  TRUCKS: 25.31, DIVERT: 27.5, DRAIN: 27.8, DAM0: 35.0, DAM1: 38.9, DIM: 36.39, PLUG: 39.75, LAKE0: 41.3, LAKE1: 44.6,
};
/** Cortes de toma */
export const S = { s1: 0, s2: 5.5, s3: 9.3, s4: 13.0, s5: 18.4, s6: 22.95, s7: 29.55, s8: 33.8, s9: 39.0, s10: 43.55 };
export const CUTS = [S.s5, S.s6, S.s7, S.s8, S.s9, S.s10];
export const INSIDE = (t: number) => t >= 14.35 && t < S.s6;
