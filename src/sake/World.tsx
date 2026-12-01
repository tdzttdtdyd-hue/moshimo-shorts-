import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {StageSize} from '../three/StageSize';
import {EarthView, SurfaceArrow, SurfaceRing} from '../hokkaido/EarthShots';
import {surf, spinToFace} from '../hokkaido/HkEarth';
import {CamKey} from '../lib/CameraRig';
import {sm, SANS} from './kit';

// 世界の主な都市（禁酒令のニュースが広がる）
export const CITIES: [number, number][] = [
  [139.7, 35.7], [-74, 40.7], [-0.1, 51.5], [2.35, 48.86], [13.4, 52.5], [37.6, 55.75], [116.4, 39.9], [77.2, 28.6], [151.2, -33.9], [-46.6, -23.5], [-99.1, 19.4], [31.2, 30.0], [28.0, -26.2], [-118.2, 34.0], [126.98, 37.57], [103.8, 1.35], [12.5, 41.9], [-3.7, 40.4], [18.1, 59.3], [100.5, 13.75],
];

const SPIN = spinToFace(40);
const camAround = (lon: number, lat: number, dist: number, spin: number) => {
  const p = surf(lon, lat, spin, dist);
  return {pos: p, look: [0, 0, 0] as [number, number, number], fov: 38};
};

// 地球を少しずつ回しながら、各国の都市に赤い輪が広がっていく
export const NewsGlobeShot: React.FC<{d: number; banner?: string; arcs?: boolean; ringsFrom?: number}> = ({d, banner, arcs = false, ringsFrom = 0}) => {
  const f = useCurrentFrame();
  const keys = (dd: number): CamKey[] => [
    {...camAround(20, 18, 3.0, SPIN), f: 0},
    {...camAround(70, 22, 2.7, SPIN), f: dd, ease: (t: number) => t},
  ];
  const bk = sm((f - 10) / 14);
  return (
    <AbsoluteFill>
      <StageSize.Provider value={null}>
        <EarthView
          d={d}
          keys={keys}
          look={(ff) => ({spin: SPIN, cloudShift: -ff * 0.00008, clouds: 0.8})}
          dim={0.3}
          extra={(ff, spin) => (
            <>
              {CITIES.map(([lo, la], i) => {
                const t0 = ringsFrom + i * 6;
                const t = ((ff - t0) % 60) / 60;
                if (ff < t0) return null;
                return (
                  <group key={i}>
                    <SurfaceRing lon={lo} lat={la} radiusDeg={0.6 + t * 6} spin={spin} color="#ff4a3a" opacity={(1 - t) * 0.9} width={0.004} />
                    <SurfaceRing lon={lo} lat={la} radiusDeg={0.35} spin={spin} color="#ffd27a" opacity={0.95} width={0.006} />
                  </group>
                );
              })}
              {arcs &&
                [
                  [[2.35, 48.86], [139.7, 35.7]],
                  [[-74, 40.7], [-0.1, 51.5]],
                  [[-3.2, 55.9], [-118.2, 34.0]],
                  [[-70.6, -33.4], [116.4, 39.9]],
                  [[13.4, 52.5], [37.6, 55.75]],
                ].map((pair, i) => {
                  const [a, b] = pair as [number, number][];
                  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12];
                  return <SurfaceArrow key={i} pts={[a, mid, b]} spin={spin} color={['#ffd27a', '#7ad0ff', '#ff9a6a', '#a8ff8a', '#ff7ab8'][i]} f={ff} k={sm((ff - 10 - i * 12) / 40)} r={1.02} width={0.004} />;
                })}
            </>
          )}
        />
      </StageSize.Provider>
      {banner && bk > 0 && (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 210, display: 'flex', justifyContent: 'center', opacity: bk, transform: `translateY(${(1 - bk) * 20}px)`}}>
          <div style={{display: 'flex', alignItems: 'stretch', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', fontFamily: SANS}}>
            <div style={{background: '#d8281e', color: '#fff', fontWeight: 900, fontSize: 40, padding: '14px 26px', letterSpacing: '0.1em'}}>速報</div>
            <div style={{background: 'rgba(255,255,255,0.95)', color: '#111', fontWeight: 900, fontSize: 44, padding: '12px 34px'}}>{banner}</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
