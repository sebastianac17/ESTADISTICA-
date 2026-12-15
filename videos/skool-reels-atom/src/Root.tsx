import React from "react";
import { Composition } from "remotion";
import { Atom } from "./Atom";
import W from "../public/words.json";
export const Root: React.FC = () => (<Composition id="AtomReel" component={Atom} durationInFrames={Math.round(W.dur * 30)} fps={30} width={1080} height={1920} />);
