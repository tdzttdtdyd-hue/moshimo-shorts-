import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline.json';
import {CAPS} from './text';
import {SHOT_KEYS} from './cams';
import {FontsSakes} from './Fonts';
import {Rich} from '../fk/Overlay';
import {StageSize} from '../three/StageSize';
import {BeerPourShot} from '../sake/Bar';
import {AisleShot, IzakayaShot} from '../sake/Places';
import {AlleyShot} from '../sake/Rooms';
import {GovShot} from '../tk/Scenes';
import {LiverShot} from '../sake/Health';
import {MoonshineShot, SpeakeasyShot, BootleggerShot} from '../sake/Dark';
import {SANS, SERIF, sm} from '../sake/kit';
import {SAFE} from '../theme';

type Ch = {id: string; start: number; end: number; lines: {text: string; from: number; to: number}[]};
const CH: Record<string, Ch> = Object.fromEntries((TL.chapters as Ch[]).map((c) => [c.id, c]));
const L = (c: string, i: number) => CH[c].lines[i].from;
export const SAKES_TOTAL = TL.total as number;
const FADE = 8;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const kIn = (f: number, a: number, len = 14) => sm((f - a) / len);
const W = 1080 - SAFE.left - SAFE.right;
const ORANGE = '#ffb84a';

// ---------- テロップ ----------
const PANEL: React.CSSProperties = {background: 'rgba(8,12,22,0.74)', border: '1.5px solid rgba(255,200,140,0.45)', borderRadius: 18, fontFamily: SANS, color: '#fff', boxShadow: '0 10px 40px rgba(0,0,0,0.45)'};

const Title: React.FC<{to: number}> = ({to}) => {
  const f = useCurrentFrame();
  if (f > to) return null;
  const o = interpolate(f, [to - 12, to], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: SAFE.left, width: W, top: 300, textAlign: 'center', opacity: o}}>
      <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 76, lineHeight: 1.32, color: '#fff', letterSpacing: '0.04em', textShadow: '0 4px 26px rgba(0,0,0,0.85), 0 1px 4px rgba(0,0,0,0.9)'}}>
        もしも世界中で
        <br />
        <span style={{color: ORANGE}}>お酒</span>が禁止
        <br />
        されたら？
      </div>
    </div>
  );
};

// 経過時間（左上）
const Stamp: React.FC<{text: string; from: number; to: number}> = ({text, from, to}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const k = sm((f - from) / 10);
  const o = interpolate(f, [to - 8, to], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: SAFE.left + 10, top: 250, opacity: o * Math.min(1, k * 2), transform: `translateX(${(1 - k) * -30}px)`}}>
      <div data-telop="clock" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 64, color: '#fff', letterSpacing: '0.06em', borderLeft: `8px solid ${ORANGE}`, paddingLeft: 22, textShadow: '0 3px 16px rgba(0,0,0,0.85)'}}>
        {text}
      </div>
    </div>
  );
};

// 数字のカード
const NumCard: React.FC<{label: string; value: number; unit: string; sub: string; from: number; to: number; top?: number; color?: string}> = ({label, value, unit, sub, from, to, top = 380, color = ORANGE}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const k = sm((f - from) / 36);
  const o = Math.min(1, (f - from) / 8) * interpolate(f, [to - 8, to], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: SAFE.left + 20, width: W - 40, top, opacity: o, ...PANEL, padding: '22px 30px 24px', boxSizing: 'border-box', textAlign: 'center'}}>
      <div style={{fontSize: 32, fontWeight: 700, color: 'rgba(255,255,255,0.88)'}}>{label}</div>
      <div data-telop="caption" style={{display: 'inline-block', fontSize: 104, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums', lineHeight: 1.12}}>
        {Math.round(value * k).toLocaleString('ja-JP')}
        <span style={{fontSize: 50, marginLeft: 8, color: '#fff'}}>{unit}</span>
      </div>
      <div style={{fontSize: 28, fontWeight: 700, color: 'rgba(255,255,255,0.75)'}}>{sub}</div>
    </div>
  );
};

// 禁酒法の年表
const Prohibition: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const o = Math.min(1, (f - from) / 8) * interpolate(f, [to - 8, to], [1, 0], clamp);
  const bar = sm((f - from - 12) / 60);
  const end = sm((f - from - 70) / 14);
  return (
    <div style={{position: 'absolute', left: SAFE.left + 20, width: W - 40, top: 380, opacity: o, ...PANEL, padding: '22px 34px 28px', boxSizing: 'border-box', background: 'rgba(30,20,8,0.8)', border: '1.5px solid rgba(255,220,160,0.5)'}}>
      <div style={{fontSize: 34, fontWeight: 900, textAlign: 'center', color: '#ffe4b0'}}>アメリカの禁酒法</div>
      <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 44, fontWeight: 900, marginTop: 14, fontVariantNumeric: 'tabular-nums'}}>
        <span>1920年</span>
        <span style={{opacity: end}}>1933年</span>
      </div>
      <div style={{position: 'relative', height: 14, marginTop: 10, borderRadius: 7, background: 'rgba(255,255,255,0.15)'}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${bar * 100}%`, borderRadius: 7, background: ORANGE}} />
      </div>
      <div data-telop="caption" style={{display: 'inline-block', width: '100%', textAlign: 'center', fontSize: 58, fontWeight: 900, marginTop: 14, color: ORANGE, opacity: end, transform: `scale(${1 + 0.2 * (1 - end)})`}}>
        13年で撤廃
      </div>
    </div>
  );
};

// ナレーションの字幕
const Caption: React.FC<{text: string; from: number; to: number}> = ({text, from, to}) => {
  const f = useCurrentFrame();
  if (f < from - 3 || f > to + 6) return null;
  const o = interpolate(f, [from - 3, from + 2, to + 2, to + 6], [0, 1, 1, 0], clamp);
  const pop = 1 + 0.06 * (1 - sm((f - from + 3) / 8));
  return (
    <div style={{position: 'absolute', left: SAFE.left, width: W, bottom: 540, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div data-telop="caption" style={{fontFamily: SANS, fontWeight: 900, fontSize: 56, lineHeight: 1.3, color: '#fff', textAlign: 'center', whiteSpace: 'pre', letterSpacing: '0.02em', transform: `scale(${pop})`, textShadow: '0 3px 14px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.9), 0 0 3px rgba(0,0,0,0.9)'}}>
        <Rich text={text} />
      </div>
    </div>
  );
};

const Dim: React.FC<{from: number}> = ({from}) => {
  const f = useCurrentFrame();
  return f < from ? null : <AbsoluteFill style={{background: `rgba(0,0,0,${0.4 * sm((f - from) / 18)})`}} />;
};
// エンディングの問いかけ
const Ask: React.FC<{from: number}> = ({from}) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const k2 = sm((f - from - 40) / 14);
  const k3 = sm((f - from - 70) / 14);
  return (
    <>
      <div style={{position: 'absolute', left: SAFE.left, width: W, top: 420, display: 'flex', justifyContent: 'center', gap: 36, transform: `scale(${0.85 + 0.15 * k2})`, opacity: k2}}>
        <div data-telop="caption" style={{fontFamily: SANS, fontWeight: 900, fontSize: 96, color: '#7ad8ff', textShadow: '0 4px 24px rgba(0,0,0,0.85)'}}>賛成？</div>
        <div data-telop="caption" style={{fontFamily: SANS, fontWeight: 900, fontSize: 96, color: ORANGE, textShadow: '0 4px 24px rgba(0,0,0,0.85)'}}>反対？</div>
      </div>
      <div style={{position: 'absolute', left: SAFE.left, width: W, top: 570, textAlign: 'center', opacity: k3, transform: `translateY(${(1 - k3) * 20}px)`}}>
        <span data-telop="caption" style={{display: 'inline-block', padding: '12px 32px', ...PANEL, fontSize: 42, fontWeight: 900}}>
          コメント欄で教えて！
        </span>
      </div>
    </>
  );
};

// ---------- 場面 ----------
type Shot = {id: string; from: number; to: number; render: (d: number) => React.ReactNode};
const SHOTS: Shot[] = [
  {id: 'beer', from: 0, to: CH.d0.start, render: (d) => <BeerPourShot d={d} />},
  {id: 'aisle', from: CH.d0.start, to: L('d0', 1), render: (d) => <AisleShot d={d} emptyFrom={30} rush />},
  {id: 'izakaya', from: L('d0', 1), to: CH.m1.start, render: (d) => <IzakayaShot d={d} menuFlipAt={22} />},
  {id: 'gov', from: CH.m1.start, to: CH.y1.start, render: (d) => <GovShot d={d} vanishAt={99999} />},
  {id: 'liverBad', from: CH.y1.start, to: L('y1', 1), render: (d) => <LiverShot d={d} damage={1} />},
  {id: 'liverOk', from: L('y1', 1), to: L('y1', 2), render: (d) => <LiverShot d={d} damage={0} />},
  {id: 'moon', from: L('y1', 2), to: CH.y10.start, render: (d) => <MoonshineShot d={d} warn={34} />},
  {id: 'alley', from: CH.y10.start, to: L('y10', 1), render: (d) => <AlleyShot d={d} />},
  {id: 'speak', from: L('y10', 1), to: L('y10', 2), render: (d) => <SpeakeasyShot d={d} />},
  {id: 'boot', from: L('y10', 2), to: CH.ed.start, render: (d) => <BootleggerShot d={d} />},
  {id: 'toast', from: CH.ed.start, to: SAKES_TOTAL, render: (d) => <IzakayaShot d={d} toast cam="counter" />},
];

const BRIGHT: Record<string, number> = {boot: 1.5, alley: 1.3, speak: 1.15};
const FadeIn: React.FC<{first: boolean; children: React.ReactNode}> = ({first, children}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{opacity: first ? 1 : interpolate(f, [0, FADE], [0, 1], clamp)}}>{children}</AbsoluteFill>;
};

const SFX: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 6, file: 'pop', vol: 0.35, dur: 12},
  {at: CH.d0.start, file: 'ding', vol: 0.3, dur: 25},
  {at: CH.d0.start + 40, file: 'rumble', vol: 0.22, dur: 90},
  {at: L('d0', 1) + 22, file: 'whoosh', vol: 0.3, dur: 30},
  {at: CH.m1.start, file: 'ding', vol: 0.3, dur: 25},
  {at: CH.m1.start + 40, file: 'coins', vol: 0.3, dur: 40},
  {at: CH.y1.start, file: 'ding', vol: 0.3, dur: 25},
  {at: L('y1', 2) + 34, file: 'hit', vol: 0.35, dur: 15},
  {at: CH.y10.start, file: 'ding', vol: 0.3, dur: 25},
  {at: L('y10', 2) + 82, file: 'hit', vol: 0.3, dur: 15},
  {at: CH.ed.start + 30, file: 'glass', vol: 0.35, dur: 30},
  {at: L('ed', 1) + 40, file: 'pop', vol: 0.3, dur: 12},
];
const BGM_GAIN = 0.12;

export const SakesVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <FontsSakes />
    {SHOTS.map((s, i) => {
      const len = s.to - s.from + (i < SHOTS.length - 1 ? FADE : 0);
      const old = s.id === 'speak' || s.id === 'boot';
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={len} name={s.id}>
          <StageSize.Provider value={{w: 1080, h: 1920, fovScale: 1, keys: SHOT_KEYS[s.id]?.(len)}}>
            <FadeIn first={i === 0}>
              <AbsoluteFill style={{filter: BRIGHT[s.id] ? `brightness(${BRIGHT[s.id]})` : undefined}}>{s.render(len)}</AbsoluteFill>
            </FadeIn>
          </StageSize.Provider>
          {old && <OldBadge />}
        </Sequence>
      );
    })}
    {/* 上下を少し暗くして文字を読みやすく */}
    <AbsoluteFill style={{pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 82%, rgba(0,0,0,0.3) 100%)'}} />
    <Dim from={L('ed', 1) + 10} />
    <Title to={CH.d0.start - 4} />
    <Stamp text="禁止の当日" from={CH.d0.start} to={CH.m1.start} />
    <Stamp text="1か月後" from={CH.m1.start} to={CH.y1.start} />
    <Stamp text="1年後" from={CH.y1.start} to={CH.y10.start} />
    <Stamp text="10年後" from={CH.y10.start} to={L('y10', 1)} />
    <NumCard label="日本の酒税（令和6年度）" value={11163} unit="億円" sub="国税庁" from={CH.m1.start + 20} to={CH.y1.start} />
    <NumCard label="お酒が原因で亡くなる人（世界・年間）" value={260} unit="万人" sub="世界保健機関（WHO）・2019年" from={CH.y1.start + 20} to={L('y1', 1)} color="#ff8a6a" />
    <Prohibition from={L('y10', 2)} to={CH.ed.start} />
    {(TL.chapters as Ch[]).flatMap((c) => c.lines.map((l, i) => <Caption key={`${c.id}${i}`} text={CAPS[c.id][i]} from={l.from} to={c.id === 'ed' && i === 1 ? SAKES_TOTAL : l.to} />))}
    <Ask from={L('ed', 1) + 10} />
    <div data-telop="note" style={{position: 'absolute', left: SAFE.left, width: W, top: 1420, textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 22, lineHeight: 1.4, color: 'rgba(255,255,255,0.7)', textShadow: '0 1px 4px rgba(0,0,0,0.8)'}}>
      ※統計と歴史をもとにした想像です。お酒の悩みは医療機関へ
    </div>
    <div style={{position: 'absolute', left: SAFE.left, width: W, top: 1458, textAlign: 'center', fontFamily: SANS, fontSize: 20, color: 'rgba(255,255,255,0.6)', textShadow: '0 1px 4px rgba(0,0,0,0.8)'}}>VOICEVOX:青山龍星</div>
    <Html5Audio src={staticFile('narr/sakes/full.wav')} volume={1} />
    {withBgm && <Html5Audio src={staticFile('bgm/bgm_sake.mp3')} volume={(f) => BGM_GAIN * Math.min(1, f / 10) * Math.min(1, (SAKES_TOTAL - f) / 30)} />}
    {withSfx &&
      SFX.map((e, i) => (
        <Sequence key={i} from={e.at} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
          <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * 0.5} />
        </Sequence>
      ))}
  </AbsoluteFill>
);

// 過去の場面だとわかる印
const OldBadge: React.FC = () => (
  <div style={{position: 'absolute', left: SAFE.left + 10, top: 250}}>
    <div data-telop="clock" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 50, color: '#f4e2c0', letterSpacing: '0.06em', borderLeft: '8px solid #c8a060', paddingLeft: 20, textShadow: '0 3px 16px rgba(0,0,0,0.85)'}}>
      1920年代 アメリカ
    </div>
  </div>
);
