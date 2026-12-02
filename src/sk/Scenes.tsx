import React from 'react';
import {AbsoluteFill} from 'remotion';
import {StageSize} from '../three/StageSize';
import {EarthView, SurfaceRing, camMove, camOver} from '../hokkaido/EarthShots';
import {SetoShot} from './Seto';
import {NarutoShot} from './Naruto';
import {AwaShot} from './Awa';
import {DogoShot} from './Dogo';
import {UdonShot} from './Udon';
import {SCENES} from './script';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode; fov?: number}> = ({children, fov = 1}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: fov}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const SK = {set: 'sk' as const, clouds: 0.12, spec: 0.3};

// 冒頭：四国の形が赤く光り（1コマ目から）、消える。瀬戸内海と太平洋がつながる
export const S0: React.FC = () => (
  <Tall>
    <EarthView
      d={dur('s0_cold')}
      keys={camMove(camOver(133.5, 33.9, 0.36, 4, 40), camOver(133.5, 33.8, 0.3, 3.5, 40))}
      look={(f) => ({...SK, flash: 1 - sm((f - 34) / 16), gone: sm((f - 24) / 36)})}
      dim={0.2}
      extra={(f, spin) => (
        <>
          {[0, 1].map((i) => {
            const t = ((f + i * 22) % 44) / 44;
            return <SurfaceRing key={i} lon={133.5} lat={33.6} radiusDeg={0.9 + t * 1.6} spin={spin} color="#ff5a40" opacity={(1 - t) * 0.85 * (1 - sm((f - 44) / 18))} width={0.0011} />;
          })}
        </>
      )}
    />
  </Tall>
);
export const S1: React.FC = () => (
  <Tall>
    <EarthView d={dur('s1_gone')} keys={camMove(camOver(133.5, 33.7, 0.38, 3.5, 40), camOver(134.2, 34.4, 0.8, 6, 40))} look={(f) => ({...SK, gone: 1, cloudShift: -f * 0.00004})} dim={0.2} />
  </Tall>
);
export const S2: React.FC = () => <Tall><SetoShot d={dur('s2_seto')} vanishAt={100} /></Tall>;
export const S3: React.FC = () => <Tall><NarutoShot d={dur('s3_naruto')} calmAt={40} /></Tall>;
export const S4: React.FC = () => <Tall><AwaShot d={dur('s4_awa')} offAt={105} /></Tall>;
export const S5: React.FC = () => <Tall><DogoShot d={dur('s5_dogo')} vanishAt={80} /></Tall>;
export const S6: React.FC = () => <Tall><UdonShot d={dur('s6_udon')} vanishAt={118} cut={180} /></Tall>;
