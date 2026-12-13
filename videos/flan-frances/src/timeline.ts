import W from "../public/words.json";
export const FPS = 30;
export const DUR: number = W.dur;
export const WORDS: { t: string; a: number; b: number }[] = W.words;
/** inicio de la primera palabra que empieza por `p` (desde el segundo `from`) */
export const at = (p: string, from = 0) => (WORDS.find((w) => w.a >= from && w.t.toLowerCase().replace(/[¿¡]/g, "").startsWith(p.toLowerCase())) ?? { a: 0 }).a;
export const S = { s1: 0, s2: 5.2, s3: 10.35, s4: 15.05, s5: 21.45, s6: 26.95, s7: 33.3, s8: 37.9 };
export const CUTS = [S.s2, S.s3, S.s4, S.s5, S.s6, S.s7, S.s8];
export const EV = {
  LAND: 0.5, PLANO: at("pastel"),
  EGG: at("huevos"), MILK: at("leche", 5), HONEY: at("miel"), COOK: at("cocidos"),
  FLAON: at("flaon"), FLADO: at("flado"),
  TAIL: at("taillevent"), FLANES: at("flanes"), LENT: at("cuaresma"), MEAT: at("carne"),
  Y1815: at("1815"), CAREME: at("carême"), PARIS1: at("flan", 25),
  MASA: at("masa"), LECHE: at("leche", 27), HUEVO: at("huevo,", 27), AZUCAR: at("azúcar"), VAIN: at("vainilla"), ALM: at("almidón"),
  HORNO: at("horneado"), DORA: at("superficie"), CUT: 32.45,
  PARIS: at("parís"), RANK: at("rankings"), CTA: at("sígueme"),
};
