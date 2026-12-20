import React from "react";
import { Composition } from "remotion";
import { Muestra } from "./Muestra";
import W from "../public/words.json";
export const Root: React.FC = () => (<Composition id="Muestra" component={Muestra as any} durationInFrames={Math.round(W.dur * 30)} fps={30} width={1080} height={1920} defaultProps={{ estilo: "neon" }} />);
