import { staticFile } from "remotion";
// Montserrat variable (OFL) servida localmente desde public/fonts
export const FONT = "Montserrat";
const faces = [
  new FontFace(FONT, `url(${staticFile("fonts/montserrat-latin.woff2")}) format("woff2")`, { weight: "100 900", unicodeRange: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }),
  new FontFace(FONT, `url(${staticFile("fonts/montserrat-latin-ext.woff2")}) format("woff2")`, { weight: "100 900", unicodeRange: "U+0100-024F, U+0259, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF, U+2713" }),
];
export const fontsReady: Promise<unknown> = Promise.all(faces.map((f) => f.load().then((ff) => (document.fonts as any).add(ff))))
  .then(() => Promise.all(["600", "800", "900"].map((w) => document.fonts.load(`${w} 40px ${FONT}`))));
