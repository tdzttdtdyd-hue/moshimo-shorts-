import React from 'react';
import {AbsoluteFill} from 'remotion';
import {StageSize} from '../three/StageSize';
import {EarthView, SurfaceRing, camMove, camOver} from '../hokkaido/EarthShots';
import {KanmonShot} from './Kanmon';
import {FukuokaAirportShot} from './AirportCity';
import {YataiShot} from './Yatai';
import {DazaifuShot, StudentShot} from './Dazaifu';
import {SCENES} from './script';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode; fov?: number}> = ({children, fov = 1.45}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: fov}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const FK = {set: 'fk' as const, clouds: 0.12, spec: 0.3};

// 冒頭：福岡県の形が赤く光り（1コマ目から）、消える。本州とのあいだの海峡が大きく開く
export const S0: React.FC = () => (
  <Tall fov={1}>
    <EarthView
      d={dur('s0_cold')}
      keys={camMove(camOver(130.6, 34.25, 0.3, 4, 40), camOver(130.6, 34.15, 0.25, 3.5, 40))}
      look={(f) => ({...FK, flash: 1 - sm((f - 34) / 16), gone: sm((f - 24) / 36)})}
      dim={0.2}
      extra={(f, spin) => (
        <>
          {[0, 1].map((i) => {
            const t = ((f + i * 22) % 44) / 44;
            return <SurfaceRing key={i} lon={130.6} lat={33.55} radiusDeg={0.55 + t * 1.4} spin={spin} color="#ff5a40" opacity={(1 - t) * 0.85 * (1 - sm((f - 44) / 18))} width={0.0011} />;
          })}
        </>
      )}
    />
  </Tall>
);
export const S1: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s1_gone')} keys={camMove(camOver(130.7, 33.9, 0.33, 3.5, 40), camOver(131.2, 34.9, 0.75, 6, 40))} look={(f) => ({...FK, gone: 1, cloudShift: -f * 0.00004})} dim={0.2} />
  </Tall>
);
export const S2: React.FC = () => <Tall><KanmonShot d={dur('s2_kanmon')} vanishAt={100} /></Tall>;
export const S3: React.FC = () => <Tall><FukuokaAirportShot d={dur('s3_airport')} vanishAt={90} /></Tall>;
export const S4: React.FC = () => <Tall><YataiShot d={dur('s4_yatai')} offAt={80} /></Tall>;
export const S5: React.FC = () => <Tall><DazaifuShot d={dur('s5_dazaifu')} vanishAt={90} /></Tall>;
export const S6: React.FC = () => <Tall><StudentShot d={dur('s6_end')} /></Tall>;
