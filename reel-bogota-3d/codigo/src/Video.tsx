import React from "react";
import { AbsoluteFill, Audio, staticFile, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Escena } from "./Scene3D";
import { Overlay } from "./Overlay";

export const Video: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.1, far: 2000 }}>
        <Escena />
      </ThreeCanvas>
      <Overlay />
      <Audio src={staticFile("audio.wav")} />
    </AbsoluteFill>
  );
};
