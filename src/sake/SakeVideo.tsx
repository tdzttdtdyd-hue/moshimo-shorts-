import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline.json';
import {ChapterCard, Subtitle} from '../jiten/Ui';
import {PreloadHk} from '../hokkaido/HkEarth';
import {BigNumber, Chips, InfoCard} from '../hokkaido/Graphics';
import {FontsSake} from './Fonts';
import {BeerPourShot, BottleRowShot, EmptyGlassShot} from './Bar';
import {AisleShot, IzakayaShot} from './Places';
import {NewsGlobeShot} from './World';
import {AlleyShot, BreweryShot, HospitalShot} from './Rooms';
import {SHOTS_LATER} from './Later';
import {SANS, SERIF, sm} from './kit';
import {StageSize} from '../three/StageSize';

type Ch = {id: string; title: string; start: number; end: number; lines: {text: string; from: number; to: number}[]};
const CH: Record<string, Ch> = Object.fromEntries((TL.chapters as Ch[]).map((c) => [c.id, c]));
export const L = (ch: string, i: number) => CH[ch].lines[i].from;
export const CHS = CH;
export const SAKE_TOTAL = TL.total as number;
const CARD = 90;
const FADE = 12;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const kIn = (f: number, a: number, len = 14) => sm((f - a) / len);

export type Shot = {from: number; to: number; render: (d: number, from: number) => React.ReactNode};
export const WithOverlay: React.FC<{bg: React.ReactNode; over: (f: number) => React.ReactNode}> = ({bg, over}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {bg}
      {over(f)}
    </AbsoluteFill>
  );
};

// 時間の目印（「翌日」「1か月後」…）
export const TimeStamp: React.FC<{text: string; k: number}> = ({text, k}) =>
  k > 0 ? (
    <div style={{position: 'absolute', left: 70, top: 70, opacity: Math.min(1, k * 3), transform: `translateX(${(1 - sm(k * 2)) * -20}px)`}}>
      <div data-telop="clock" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 56, color: '#fff', letterSpacing: '0.08em', textShadow: '0 3px 16px rgba(0,0,0,0.7)', borderLeft: '6px solid #ffb84a', paddingLeft: 20}}>
        {text}
      </div>
    </div>
  ) : null;

const SHOTS_EARLY: Shot[] = [
  // ========== オープニング ==========
  {from: 0, to: L('op', 1), render: (d) => <BeerPourShot d={d} />},
  {from: L('op', 1), to: L('op', 2), render: (d) => <BottleRowShot d={d} />},
  {from: L('op', 2), to: L('op', 3), render: (d) => <AisleShot d={d} emptyFrom={40} />},
  {from: L('op', 3), to: L('op', 5), render: (d) => <IzakayaShot d={d} toast cam="counter" />},
  {from: L('op', 5), to: L('op', 7), render: (d) => <NewsGlobeShot d={d} ringsFrom={L('op', 6) - L('op', 5) + 999} />},
  {from: L('op', 7), to: CH.c1.start, render: (d) => <NewsGlobeShot d={d} ringsFrom={10} />},
  // ========== 第1章 禁酒令が出た日 ==========
  {from: CH.c1.start, to: L('c1', 2), render: (d, from) => <WithOverlay bg={<NewsGlobeShot d={d} ringsFrom={CARD} banner="世界中でお酒を全面禁止" />} over={(f) => <TimeStamp text="禁止の当日" k={kIn(f, CARD + 4)} />} />},
  {from: L('c1', 2), to: L('c1', 5), render: (d) => <WithOverlay bg={<BottleRowShot d={d} vanishAt={150} />} over={(f) => <Chips items={['製造', '販売', '輸入・輸出', 'お店での提供']} k={kIn(f, L('c1', 3) - L('c1', 2), 40)} y={120} />} />},
  {from: L('c1', 5), to: L('c1', 7), render: (d) => <AisleShot d={d} emptyFrom={60} rush />},
  {from: L('c1', 7), to: L('c1', 8), render: (d) => <IzakayaShot d={d} menuFlipAt={20} />},
  {from: L('c1', 8), to: L('c1', 9), render: (d) => <BreweryShot d={d} stopAt={30} />},
  {from: L('c1', 9), to: L('c1', 13), render: (d) => <WithOverlay bg={<HospitalShot d={d} mode="sanitizer" />} over={(f) => <InfoCard title="同じ「エタノール」" lines={['飲むお酒', '消毒液・薬・工業製品']} k={kIn(f, L('c1', 11) - L('c1', 9))} x={70} y={90} w={560} />} />},
  {from: L('c1', 13), to: CH.c2.start, render: (d) => <AlleyShot d={d} />},
];

const SHOTS: Shot[] = [...SHOTS_EARLY, ...SHOTS_LATER(L, CH as never, {WithOverlay, TimeStamp, kIn, CARD, BigNumber, Chips, InfoCard, EmptyGlassShot, HospitalShot, AlleyShot, BottleRowShot, IzakayaShot, NewsGlobeShot, BreweryShot, AisleShot})];

const FadeIn: React.FC<{first: boolean; children: React.ReactNode}> = ({first, children}) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, FADE], [0, 1], clamp);
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

const TitleSake: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const o = interpolate(f, [from, from + 1, to - 20, to], [1, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 100, textAlign: 'center', opacity: o, pointerEvents: 'none'}}>
      <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 92, color: '#ffffff', letterSpacing: '0.08em', lineHeight: 1.3, textShadow: '0 4px 26px rgba(0,0,0,0.8)'}}>
        もしも世界中で
        <br />
        <span style={{color: '#ffcf7a'}}>お酒</span>が禁止されたら？
      </div>
    </div>
  );
};

const SFX: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 10, file: 'pop', vol: 0.4, dur: 12},
  {at: L('op', 3) + 40, file: 'glass', vol: 0.35, dur: 30},
  {at: L('op', 7) + 10, file: 'whoosh', vol: 0.4, dur: 30},
  {at: CH.c1.start + CARD, file: 'ding', vol: 0.35, dur: 25},
  {at: L('c1', 5), file: 'rumble', vol: 0.25, dur: 120},
  {at: L('c1', 8) + 30, file: 'hit', vol: 0.35, dur: 15},
  {at: L('c1', 13), file: 'wind', vol: 0.2, dur: CH.c2.start - L('c1', 13)},
];
export const BGM_GAIN = 0.11;

export const SakeVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <FontsSake />
    <PreloadHk />
    {SHOTS.map((s, i) => {
      const len = s.to - s.from + (i < SHOTS.length - 1 ? FADE : 0);
      return (
        <Sequence key={i} from={s.from} durationInFrames={len} name={`shot${i}`}>
          <StageSize.Provider value={{w: 1920, h: 1080, fovScale: 1}}>
            <FadeIn first={i === 0}>{s.render(len, s.from)}</FadeIn>
          </StageSize.Provider>
        </Sequence>
      );
    })}
    <TitleSake from={0} to={L('op', 1) - 6} />
    {(TL.chapters as Ch[])
      .filter((c) => c.title)
      .map((c) => (
        <ChapterCard key={c.id} title={c.title} from={c.start} dur={CARD} />
      ))}
    {(TL.chapters as Ch[])
      .flatMap((c) => c.lines)
      .map((l, i) => (
        <Subtitle key={i} text={l.text} from={l.from} to={l.to} />
      ))}
    <div style={{position: 'absolute', right: 40, bottom: 26, fontFamily: SANS, fontSize: 22, color: 'rgba(255,255,255,0.6)', textShadow: '0 1px 4px rgba(0,0,0,0.8)'}}>VOICEVOX:青山龍星</div>
    <Html5Audio src={staticFile('narr/sake/full.wav')} volume={1} />
    {withBgm && <Html5Audio src={staticFile('bgm/bgm_sake.mp3')} volume={(f) => BGM_GAIN * Math.min(1, f / 30) * Math.min(1, (SAKE_TOTAL - f) / 60)} />}
    {withSfx &&
      [...SFX, ...LATER_SFX(L, CH as never)].map((e, i) => (
        <Sequence key={i} from={e.at} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
          <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * 0.5} />
        </Sequence>
      ))}
  </AbsoluteFill>
);
import {LATER_SFX} from './Later';
