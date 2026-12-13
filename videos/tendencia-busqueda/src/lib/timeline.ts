import T from "../../public/timeline.json";
export const TL = T as {
  fps: number; total: number;
  escenas: { id: string; inicio: number; duracion: number;
    voz: { texto: string; inicio: number; frames: number }[];
    subs: { texto: string; inicio: number; fin: number }[] }[];
};
const by = (id: string) => TL.escenas.find((e) => e.id === id)!;
export const SC = { A: by("A_hook"), B: by("B_video"), C: by("C_dato"), D: by("D_razon"), E: by("E_payoff") };
// Eventos (idénticos a tools/sonido.py)
export const EV = {
  CRACK: SC.A.inicio + 38,
  BAR49: SC.C.subs[1].inicio,
  BAR41: SC.C.subs[5].inicio,
  SLAM: SC.D.inicio + 12,
  PING: SC.E.voz[1].inicio - 6,
};
export const CUTS = [SC.B.inicio, SC.C.inicio, SC.D.inicio, SC.E.inicio];
