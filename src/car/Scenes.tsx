import React from 'react';
import {AbsoluteFill} from 'remotion';
import {StageSize} from '../three/StageSize';
import {CamKey} from '../lib/CameraRig';
import {IntersectionShot, HighwayShot, TruckShot, StretcherShot, HorseShot} from './Shots';
import {SCENES} from './script';

const LIN = (t: number) => t;
const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode}> = ({children}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: 1}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const camHigh = (d: number): CamKey[] => [
  {f: 0, pos: [2.5, 24, 46], look: [0, 0, 2], fov: 50},
  {f: d, pos: [2.0, 22, 42], look: [0, 0, 2], fov: 50, ease: LIN},
];
const camLow = (d: number): CamKey[] => [
  {f: 0, pos: [-3, 1.5, 14], look: [0, 2.5, -10], fov: 52},
  {f: d, pos: [-1, 1.6, 10], look: [0, 2.4, -10], fov: 50, ease: LIN},
];

const S0: React.FC = () => <Tall><IntersectionShot d={dur('s0_cold')} keys={camHigh} vanishAt={34} /></Tall>;
const S1: React.FC = () => <Tall><IntersectionShot d={dur('s1_gone')} keys={camLow} gone peds={30} pedsOnRoad={10} green={false} /></Tall>;
const S2: React.FC = () => <Tall><HighwayShot d={dur('s2_highway')} /></Tall>;
const S3: React.FC = () => <Tall><TruckShot d={dur('s3_truck')} vanishAt={80} /></Tall>;
const S4: React.FC = () => <Tall><StretcherShot d={dur('s4_stretcher')} /></Tall>;
const S5: React.FC = () => <Tall><HorseShot d={dur('s5_horse')} /></Tall>;
export const COMPS: Record<string, React.FC> = {s0_cold: S0, s1_gone: S1, s2_highway: S2, s3_truck: S3, s4_stretcher: S4, s5_horse: S5};
