import React from 'react';
import {AbsoluteFill} from 'remotion';
import {StageSize} from '../three/StageSize';
import {TownShot, RoofShot, WallShot, WindowShot} from './Shots';
import {SCENES} from './script';

const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode}> = ({children}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: 1}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const S0: React.FC = () => <Tall><TownShot d={dur('s0_cold')} /></Tall>;
const S1: React.FC = () => <Tall><TownShot d={dur('s1_town')} high /></Tall>;
const S2: React.FC = () => <Tall><RoofShot d={dur('s2_roof')} /></Tall>;
const S3: React.FC = () => <Tall><WallShot d={dur('s3_wall')} /></Tall>;
const S4: React.FC = () => <Tall><WindowShot d={dur('s4_window')} openAt={150} /></Tall>;
export const COMPS: Record<string, React.FC> = {s0_cold: S0, s1_town: S1, s2_roof: S2, s3_wall: S3, s4_window: S4};
