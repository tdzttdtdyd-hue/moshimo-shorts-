import React from 'react';
import {AbsoluteFill} from 'remotion';
import {StageSize} from '../three/StageSize';
import {ShowroomShot, DriveShot, GasShot, ParkingShot, CruiseShot, TailgateShot} from './Shots';
import {SCENES} from './script';

const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode}> = ({children}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: 1}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const S0: React.FC = () => <Tall><ShowroomShot d={dur('s0_cold')} reveal /></Tall>;
const S1: React.FC = () => <Tall><ShowroomShot d={dur('s1_showroom')} /></Tall>;
const S2: React.FC = () => <Tall><CruiseShot d={dur('s2_cruise')} cut={108} /></Tall>;
const S3: React.FC = () => <Tall><TailgateShot d={dur('s3_tailgate')} /></Tall>;
const S4: React.FC = () => <Tall><DriveShot d={dur('s4_drive')} /></Tall>;
const S5: React.FC = () => <Tall><GasShot d={dur('s5_gas')} /></Tall>;
const S6: React.FC = () => <Tall><ParkingShot d={dur('s6_parking')} tryAt={230} /></Tall>;
export const COMPS: Record<string, React.FC> = {s0_cold: S0, s1_showroom: S1, s2_cruise: S2, s3_tailgate: S3, s4_drive: S4, s5_gas: S5, s6_parking: S6};
