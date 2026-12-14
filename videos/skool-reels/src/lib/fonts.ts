import { staticFile } from "remotion";
// Montserrat (texto) + Playfair Display (títulos de marca), OFL, servidas localmente
export const FONT = "Montserrat";
export const SERIF = "Playfair Display";
const U1 = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const faces = [
  new FontFace(FONT, `url(${staticFile("fonts/montserrat-latin.woff2")}) format("woff2")`, { weight: "100 900", unicodeRange: U1 }),
  new FontFace(FONT, `url(${staticFile("fonts/montserrat-latin-ext.woff2")}) format("woff2")`, { weight: "100 900", unicodeRange: "U+0100-024F, U+1E00-1EFF, U+2020, U+20A0-20AB, U+2113, U+2713" }),
  new FontFace(SERIF, `url(${staticFile("fonts/playfair-latin.woff2")}) format("woff2")`, { weight: "400 900", style: "normal" }),
  new FontFace(SERIF, `url(${staticFile("fonts/playfair-latin-italic.woff2")}) format("woff2")`, { weight: "400 900", style: "italic" }),
];
export const fontsReady: Promise<unknown> = Promise.all(faces.map((f) => f.load().then((ff) => (document.fonts as any).add(ff))))
  .then(() => Promise.all([`600 40px ${FONT}`, `800 40px ${FONT}`, `900 40px ${FONT}`, `900 40px "${SERIF}"`, `italic 700 40px "${SERIF}"`].map((s) => document.fonts.load(s))));
