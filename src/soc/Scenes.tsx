import React from 'react';
import {AbsoluteFill} from 'remotion';
import {StageSize} from '../three/StageSize';
import {FactoryShot} from '../ai/Factory';
import {OfficeShot, PublicShot, KonbiniShot} from './Shots';
import {SCENES} from './script';

const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode}> = ({children}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: 1}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const S0: React.FC = () => <Tall><OfficeShot d={dur('s0_cold')} mode="pay" /></Tall>;
const S1: React.FC = () => <Tall><FactoryShot d={dur('s1_system')} vanishAt={99999} /></Tall>;
const S2: React.FC = () => <Tall><PublicShot d={dur('s2_good')} /></Tall>;
const S3: React.FC = () => <Tall><KonbiniShot d={dur('s3_bad')} /></Tall>;
const S4: React.FC = () => <Tall><OfficeShot d={dur('s4_end')} mode="night" /></Tall>;
export const COMPS: Record<string, React.FC> = {s0_cold: S0, s1_system: S1, s2_good: S2, s3_bad: S3, s4_end: S4};
