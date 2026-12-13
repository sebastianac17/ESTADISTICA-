import React from "react";
import { Composition, Still } from "remotion";
import { Video } from "./Video";
import { DUR, FPS } from "./timeline";
export const Root: React.FC = () => (<Composition id="PresaHoover" component={Video} durationInFrames={Math.round(DUR * FPS)} fps={FPS} width={1080} height={1920} />);
