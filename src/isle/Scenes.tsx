import React from 'react';
import {AbsoluteFill} from 'remotion';
import {StageSize} from '../three/StageSize';
import {ArrivalShot, WaterShot, WorkShot, VillageShot, RescueShot} from './Shots';
import {SCENES} from './script';

const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode}> = ({children}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: 1}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const S0: React.FC = () => <Tall><ArrivalShot d={dur('s0_cold')} wide /></Tall>;
const S1: React.FC = () => <Tall><ArrivalShot d={dur('s1_arrive')} /></Tall>;
const S2: React.FC = () => <Tall><WaterShot d={dur('s2_water')} switchAt={112} /></Tall>;
const S3: React.FC = () => <Tall><WorkShot d={dur('s3_work')} /></Tall>;
const S4: React.FC = () => <Tall><VillageShot d={dur('s4_village')} /></Tall>;
const S5: React.FC = () => <Tall><RescueShot d={dur('s5_rescue')} /></Tall>;
export const COMPS: Record<string, React.FC> = {s0_cold: S0, s1_arrive: S1, s2_water: S2, s3_work: S3, s4_village: S4, s5_rescue: S5};
