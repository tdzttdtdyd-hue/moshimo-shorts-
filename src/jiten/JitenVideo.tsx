import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline.json';
import {PreloadEarth} from './RealEarth';
import {ChapterCard, Note, Subtitle, TitleCard} from './Ui';
import {CoreShot, EarthShot, OblateShot, OrbitShot, SpeedShot, StopShot, StormShot} from './SpaceShots';
import {BunkerShot, CalmSeaShot, CarShot, FarmShot, FoodChainShot, ForestShot, HotColdShot, LongDayShot, SunriseShot, SurgeShot, WindCityShot} from './GroundShots';
import {CamKey} from '../lib/CameraRig';
import {FontsJiten} from './Fonts';

type Ch = {id: string; title: string; start: number; end: number; lines: {text: string; from: number; to: number}[]};
const CH: Record<string, Ch> = Object.fromEntries((TL.chapters as Ch[]).map((c) => [c.id, c]));
export const JITEN_TOTAL = TL.total as number;
const L = (ch: string, i: number) => CH[ch].lines[i].from;
const CARD = 90; // 章タイトルの長さ
const FADE = 12;
const LIN = (t: number) => t;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// カメラのキー：ゆっくり寄るだけ（ブレさせない）
const push = (from: [number, number, number], to: [number, number, number], fov = 40) => (d: number): CamKey[] => [
  {f: 0, pos: from, look: [0, 0, 0], fov},
  {f: d, pos: to, look: [0, 0, 0], fov, ease: LIN},
];
const STOPPED_SPIN = 2.5 + 140 * 0.012;

type Shot = {from: number; to: number; render: (d: number) => React.ReactNode};
const SHOTS: Shot[] = [
  // ---------- オープニング ----------
  {from: 0, to: L('op', 2), render: (d) => <EarthShot d={d} keys={push([0, 0.6, 4.6], [0, 0.45, 3.6])} look={(f) => ({sun: [1, 0.25, 0.7], spin: 2.2 + f * 0.0015})} />},
  {from: L('op', 2), to: L('op', 6), render: (d) => <EarthShot d={d} keys={push([0.6, 0.3, 3.0], [0.2, 0.25, 2.5])} look={(f) => ({sun: [-0.4, 0.2, -1], spin: 2.9 + f * 0.0015, nightK: 1.3})} />},
  {from: L('op', 6), to: CH.c1.start + CARD, render: (d) => <EarthShot d={d} keys={push([0, 0.2, 2.8], [0, 0.4, 4.2])} look={(f) => ({sun: [0.8, 0.3, 0.9], spin: 3.6 + f * 0.0015})} />},
  // ---------- 第1章 ----------
  {from: CH.c1.start + CARD, to: L('c1', 2), render: (d) => <StopShot d={d} stopAt={140} />},
  {from: L('c1', 2), to: L('c1', 3), render: (d) => <StopShot d={d} stopAt={-60} />},
  {from: L('c1', 3), to: L('c1', 5), render: (d) => <CarShot d={d} />},
  {from: L('c1', 5), to: L('c1', 6), render: (d) => <EarthShot d={d} keys={push([-0.4, 0.4, 3.4], [0.3, 0.35, 3.0])} look={(f) => ({sun: [1, 0.25, 0.8], spin: STOPPED_SPIN, cloudShift: -f * 0.0006})} />},
  {from: L('c1', 6), to: L('c1', 7), render: (d) => <SpeedShot d={d} mode="equator" />},
  {from: L('c1', 7), to: L('c1', 8), render: (d) => <StopShot d={d} stopAt={-60} />},
  {from: L('c1', 8), to: L('c1', 9), render: (d) => <SpeedShot d={d} mode="japan" />},
  {from: L('c1', 9), to: L('c1', 10), render: (d) => <SpeedShot d={d} mode="plane" />},
  {from: L('c1', 10), to: L('c1', 11), render: (d) => <WindCityShot d={d} />},
  {from: L('c1', 11), to: L('c1', 12), render: (d) => <SurgeShot d={d} />},
  {
    from: L('c1', 12),
    to: CH.c2.start + CARD,
    render: (d) => <EarthShot d={d} keys={push([-0.6, 0.3, 3.2], [0.6, 0.45, 3.9])} look={(f) => ({sun: [1, 0.25, 0.8], spin: STOPPED_SPIN, cloudShift: -f * 0.0007})} overlay={(f) => <Note text="※ 仮定にもとづくシミュレーションです" k={interpolate(f, [10, 24], [0, 1], clamp)} />} />,
  },
  // ---------- 第2章 ----------
  {from: CH.c2.start + CARD, to: L('c2', 4), render: (d) => <EarthShot d={d} keys={push([-0.3, 0.2, 3.4], [-0.1, 0.15, 2.9])} look={(f) => ({sun: [-0.2, 0.3, 1], spin: 1.6, cloudShift: -f * 0.0008})} />},
  {from: L('c2', 4), to: L('c2', 5), render: (d) => <SurgeShot d={d} />},
  {from: L('c2', 5), to: L('c2', 7), render: (d) => <StormShot d={d} />},
  {
    from: L('c2', 7),
    to: CH.c3.start + CARD,
    render: (d) => <OblateShotWithNote d={d} from={0.14} to={0.14} />,
  },
  // ---------- 第3章 ----------
  {from: CH.c3.start + CARD, to: L('c3', 2), render: (d) => <WindCityShot d={d} calm />},
  {from: L('c3', 2), to: L('c3', 5), render: (d) => <DayNightShot d={d} stopAt={L('c3', 4) - L('c3', 2) + 40} />},
  {from: L('c3', 5), to: L('c3', 8), render: (d) => <OrbitShot d={d} />},
  {from: L('c3', 8), to: L('c3', 10), render: (d) => <LongDayShot d={d} />},
  {from: L('c3', 10), to: L('c3', 12), render: (d) => <LongDayShot d={d} night />},
  {from: L('c3', 12), to: CH.c4.start + CARD, render: (d) => <HotColdShot d={d} />},
  // ---------- 第4章 ----------
  {from: CH.c4.start + CARD, to: L('c4', 4), render: (d) => <ForestShot d={d} />},
  {from: L('c4', 4), to: L('c4', 7), render: (d) => <FoodChainShot d={d} steps={[0, 40, L('c4', 5) - L('c4', 4)]} />},
  {from: L('c4', 7), to: L('c4', 9), render: (d) => <FarmShot d={d} />},
  {from: L('c4', 9), to: L('c4', 10), render: (d) => <EarthShot d={d} keys={push([0, 0.2, 3.3], [0.2, 0.25, 2.8])} look={(f) => ({sun: [1, 0.1, 0.25], spin: 3.0, ring: Math.min(1, f / 30), heat: 0.6, ice: 0.8})} />},
  {from: L('c4', 10), to: CH.c5.start + CARD, render: (d) => <BunkerShot d={d} />},
  // ---------- 第5章 ----------
  {from: CH.c5.start + CARD, to: L('c5', 4), render: (d) => <EarthShot d={d} keys={push([-0.7, 0.35, 3.7], [0.5, 0.25, 2.9])} look={(f, dd) => ({sun: [1, 0.15, 0.2], spin: 3.0, cloudShift: -f * 0.0006, heat: Math.min(1, f / (dd * 0.5)), ice: Math.min(1, f / (dd * 0.5))})} />},
  {from: L('c5', 4), to: L('c5', 6), render: (d) => <OblateShotWithNote d={d} from={0.14} to={0.0} />},
  {from: L('c5', 6), to: L('c5', 8), render: (d) => <OrbitShot d={d} />},
  {from: L('c5', 8), to: CH.ed.start + CARD, render: (d) => <CoreShot d={d} />},
  // ---------- エンディング ----------
  {from: CH.ed.start + CARD, to: L('ed', 1), render: (d) => <EarthShot d={d} keys={push([-0.5, 0.4, 3.8], [0.4, 0.4, 3.1])} look={(f) => ({sun: [1, 0.25, 0.8], spin: STOPPED_SPIN, cloudShift: -f * 0.0006})} />},
  {from: L('ed', 1), to: L('ed', 2), render: (d) => <WindCityShot d={d} />},
  {from: L('ed', 2), to: L('ed', 3), render: (d) => <HotColdShot d={d} />},
  {from: L('ed', 3), to: L('ed', 4), render: (d) => <EarthShot d={d} keys={push([0.3, 0.3, 3.0], [0, 0.4, 3.4])} look={(f) => ({sun: [1, 0.25, 0.8], spin: 2.0 + f * 0.0015})} />},
  {from: L('ed', 4), to: L('ed', 7), render: (d) => <CalmSeaShot d={d} />},
  {from: L('ed', 7), to: L('ed', 8), render: (d) => <EarthShot d={d} keys={push([0, 0.5, 3.4], [0.2, 0.45, 2.8])} look={(f) => ({sun: [0.9, 0.3, 0.9], spin: 2.4 + f * 0.0015})} />},
  {from: L('ed', 8), to: JITEN_TOTAL, render: (d) => <SunriseShot d={d} />},
];

// ふくらみの図（大げさに表示している注意書きつき）
const OblateShotWithNote: React.FC<{d: number; from: number; to: number}> = ({d, from, to}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <OblateShot d={d} from={from} to={to} />
      <Note text="※ ふくらみは、わかりやすく大げさに表示" k={interpolate(f, [10, 24], [0, 1], clamp)} />
    </AbsoluteFill>
  );
};
// 昼と夜の境目：回っていた地球が止まり、境目が動かなくなる
const DayNightShot: React.FC<{d: number; stopAt: number}> = ({d, stopAt}) => {
  const f = useCurrentFrame();
  const spin = 2.0 + Math.min(f, stopAt) * 0.01;
  return (
    <EarthShot
      d={d}
      keys={push([0, 1.6, 2.6], [0, 1.8, 2.2], 44)}
      look={() => ({sun: [1, 0, 0], spin, tilt: 0})}
      overlay={() => <Note text={f < stopAt ? '自転しているとき：昼と夜がくり返す' : '自転が止まると：境目が動かない'} k={interpolate(f, [8, 20], [0, 1], clamp)} />}
    />
  );
};

const SFX: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'wind', vol: 0.25, dur: 240},
  {at: CH.c1.start + CARD + 140, file: 'boom', vol: 0.8, dur: 60},
  {at: CH.c1.start + CARD + 140, file: 'rumble', vol: 0.6, dur: 150},
  {at: L('c1', 3) + 70, file: 'hit', vol: 0.7, dur: 25},
  {at: L('c1', 10), file: 'wind', vol: 0.55, dur: L('c1', 11) - L('c1', 10)},
  {at: L('c1', 10), file: 'rumble', vol: 0.4, dur: L('c1', 11) - L('c1', 10)},
  {at: L('c1', 11), file: 'whoosh', vol: 0.5, dur: 30},
  {at: L('c1', 11), file: 'rumble', vol: 0.5, dur: 180},
  {at: L('c2', 4), file: 'rumble', vol: 0.5, dur: 300},
  {at: L('c2', 5), file: 'wind', vol: 0.45, dur: 400},
  {at: L('c3', 2) + L('c3', 4) - L('c3', 2) + 40, file: 'ding', vol: 0.35, dur: 25},
  {at: L('c3', 10), file: 'wind', vol: 0.25, dur: 140},
  {at: L('c4', 5), file: 'pop', vol: 0.3, dur: 10},
  {at: L('c4', 6), file: 'pop', vol: 0.3, dur: 10},
  {at: L('ed', 4), file: 'wind', vol: 0.2, dur: 400},
];
export const BGM_GAIN = 0.12;

export const JitenVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <FontsJiten />
    <PreloadEarth />
    {SHOTS.map((s, i) => {
      const len = s.to - s.from + (i < SHOTS.length - 1 ? FADE : 0);
      return (
        <Sequence key={i} from={s.from} durationInFrames={len} name={`shot${i}`}>
          <FadeIn first={i === 0}>{s.render(len)}</FadeIn>
        </Sequence>
      );
    })}
    <TitleCard from={20} to={L('op', 2) - 10} />
    {(TL.chapters as Ch[]).filter((c) => c.title).map((c) => (
      <ChapterCard key={c.id} title={c.title} from={c.start} dur={CARD} />
    ))}
    {(TL.chapters as Ch[]).flatMap((c) => c.lines).map((l, i) => (
      <Subtitle key={i} text={l.text} from={l.from} to={l.to} />
    ))}
    <Html5Audio src={staticFile('narr/jiten/full.wav')} volume={1} />
    {withBgm && <Html5Audio src={staticFile('bgm/bgm_jiten.wav')} volume={(f) => BGM_GAIN * Math.min(1, f / 30) * Math.min(1, (JITEN_TOTAL - f) / 60)} />}
    {withSfx &&
      SFX.map((e, i) => (
        <Sequence key={i} from={e.at} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
          <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * 0.5} />
        </Sequence>
      ))}
  </AbsoluteFill>
);
const FadeIn: React.FC<{first: boolean; children: React.ReactNode}> = ({first, children}) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, FADE], [0, 1], clamp);
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
