import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {StageSize} from '../three/StageSize';
import {EarthView, camMove, camOver, SUN_NIGHT} from '../hokkaido/EarthShots';
import {PastureShot, PotatoShot, ShelfShot, WheatShot} from '../hokkaido/Land';
import {AirportShot, DriftIceShot} from '../hokkaido/Scenes2';
import {SCENES} from './script';
import {SANS} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
// ゆっくり寄る（棚の場面は画面の変化が少ないので）
const Push: React.FC<{d: number; to?: number; children: React.ReactNode}> = ({d, to = 1.22, children}) => {
  const f = useCurrentFrame();
  const z = 1 + (to - 1) * (f / d);
  return <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: '50% 45%'}}>{children}</AbsoluteFill>;
};
// 横長用の 3D 場面を縦長で描く
const Tall: React.FC<{children: React.ReactNode; fov?: number}> = ({children, fov = 1.45}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: fov}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
// 縦長の地球は、少し引いて日本全体を入れる
const EARTH = {
  a: camOver(142, 44.3, 0.9, 7, 40),
  b: camOver(142.2, 44.6, 0.78, 6, 40),
  c: camOver(139.5, 37.5, 1.35, 7, 40),
  d: camOver(139, 36.5, 1.6, 7, 40),
};

// 冒頭：北海道が赤く光り（1コマ目から）、光の縁を残して消える
export const S0: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s0_cold')} keys={camMove(EARTH.a, EARTH.b)} look={(f) => ({flash: 1 - sm((f - 34) / 20) * 0.6, gone: sm((f - 24) / 36), clouds: 0.25})} dim={0.25} />
  </Tall>
);
// 消えたあとの夜の日本：灯りの中から、北海道の灯りだけがない
export const S1: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s1_gone')} keys={camMove(EARTH.c, EARTH.d)} look={() => ({sun: SUN_NIGHT, nightK: 2.6, clouds: 0.2, gone: 1})} dim={0.2} />
  </Tall>
);
export const S2: React.FC = () => <Tall><PotatoShot d={dur('s2_potato')} /></Tall>;
export const S3: React.FC = () => <Tall><PastureShot d={dur('s3_milk')} /></Tall>;
export const S4: React.FC = () => <Tall><WheatShot d={dur('s4_wheat')} /></Tall>;

// 値札：上がっていく
const Tag: React.FC<{name: string; from: number; to: number; k: number; x: number; y: number}> = ({name, from, to, k, x, y}) => {
  const v = Math.round(from + (to - from) * k);
  return (
    <div data-telop="tag" style={{position: 'absolute', left: x, top: y, background: '#fffdf4', borderRadius: 10, padding: '10px 18px 12px', boxShadow: '0 8px 24px rgba(0,0,0,0.35)', fontFamily: SANS, transform: `rotate(${x > 500 ? 3 : -3}deg)`}}>
      <div style={{fontSize: 26, fontWeight: 700, color: '#333'}}>{name}</div>
      <div style={{fontSize: 52, fontWeight: 900, color: k > 0.05 ? '#d8402e' : '#222', lineHeight: 1.1}}>
        {v.toLocaleString()}
        <span style={{fontSize: 28}}>円</span>
        {k > 0.05 && <span style={{fontSize: 34, marginLeft: 6}}>▲</span>}
      </div>
    </div>
  );
};
export const S5: React.FC = () => {
  const f = useCurrentFrame();
  const k = sm((f - 110) / 70);
  const o = interpolate(f, [100, 110], [0, 1], clamp);
  return (
    <Tall>
      <Push d={dur('s5_shelf')}>
        <ShelfShot d={dur('s5_shelf')} kind="mix" empty={[0.02, 0.6]} />
      </Push>
      <AbsoluteFill style={{opacity: o}}>
        <Tag name="ジャガイモ 1袋" from={298} to={980} k={k} x={120} y={700} />
        <Tag name="バター 200g" from={498} to={1480} k={k} x={620} y={640} />
        <Tag name="牛乳 1L" from={248} to={620} k={k} x={640} y={880} />
      </AbsoluteFill>
    </Tall>
  );
};
export const S6: React.FC = () => <Tall><AirportShot d={dur('s6_airport')} /></Tall>;
export const S7: React.FC = () => <Tall><DriftIceShot d={dur('s7_ice')} shore={false} /></Tall>;

// オチ：空っぽのポテチ売り場に、販売休止のお知らせ
export const S8: React.FC = () => {
  const f = useCurrentFrame();
  const p = sm((f - 118) / 16);
  return (
    <Tall>
      <Push d={dur('s8_end')} to={1.3}>
        <ShelfShot d={dur('s8_end')} kind="chips" empty={[0, 0.25]} />
      </Push>
      {p > 0 && (
        <div
          data-telop="notice"
          style={{
            position: 'absolute',
            left: 170,
            top: 640,
            width: 740,
            background: '#fbfaf6',
            borderTop: '18px solid #c83a3a',
            borderRadius: 8,
            padding: '26px 40px 34px',
            fontFamily: SANS,
            color: '#222',
            boxShadow: '0 16px 50px rgba(0,0,0,0.45)',
            opacity: p,
            transform: `translateY(${(1 - p) * -60}px) rotate(${-2 + (1 - p) * -6 + Math.sin((f - 118) * 0.05) * 1.2}deg) scale(${1 + Math.max(0, f - 134) * 0.0009})`,
            transformOrigin: '50% 0%',
          }}
        >
          <div style={{fontSize: 34, fontWeight: 700, color: '#c83a3a', letterSpacing: '0.2em'}}>お知らせ</div>
          <div style={{fontSize: 70, fontWeight: 900, lineHeight: 1.2, marginTop: 6}}>ポテトチップス</div>
          <div style={{fontSize: 70, fontWeight: 900, lineHeight: 1.2, color: '#c83a3a'}}>販売休止</div>
          <div style={{fontSize: 28, fontWeight: 500, lineHeight: 1.5, marginTop: 14, color: '#444'}}>原料のジャガイモの調達が困難なため、
            <br />
            一部商品の販売を休止しております。
          </div>
        </div>
      )}
    </Tall>
  );
};
