import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Html5Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Rich} from '../fk/Overlay';
import {StageSize} from '../three/StageSize';
import {SAFE, SANS, SERIF} from '../theme';

// ナレーションつき縦型ショートの共通部品
// ・台本（narration.json）を VOICEVOX で読み上げ → timeline.json（行ごとの開始・終了フレーム）
// ・字幕はナレーションの行ごと（CAPS で改行・強調つきの表示文を指定）
// ・BGM はナレーション中だけ自動で下げる（ダッキング）
export type Line = {text: string; from: number; to: number};
export type Ch = {id: string; title: string; start: number; end: number; lines: Line[]};
export type TL = {fps: number; chapters: Ch[]; total: number};
export type Shot = {id: string; from: number; to: number; render: (d: number) => React.ReactNode; bright?: number};
export type Sfx = {at: number; file: string; vol?: number; dur?: number};

export const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const W = 1080 - SAFE.left - SAFE.right;
export const ORANGE = '#ffb84a';
export const PANEL: React.CSSProperties = {background: 'rgba(8,12,22,0.74)', border: '1.5px solid rgba(255,200,140,0.45)', borderRadius: 18, fontFamily: SANS, color: '#fff', boxShadow: '0 10px 40px rgba(0,0,0,0.45)'};

export const helpers = (tl: TL) => {
  const CH: Record<string, Ch> = Object.fromEntries(tl.chapters.map((c) => [c.id, c]));
  const L = (c: string, i: number) => CH[c].lines[i].from;
  const E = (c: string, i: number) => CH[c].lines[i].to;
  return {CH, L, E, total: tl.total};
};

// 文字を先に読み込む（描画のときに文字が欠けないように）
export const FontsNarr: React.FC<{text: string}> = ({text}) => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = staticFile('fonts/fonts.css');
    link.onload = () => {
      Promise.all([...[500, 700, 900].map((w) => document.fonts.load(`${w} 100px 'Noto Sans JP'`, text)), ...[600, 700].map((w) => document.fonts.load(`${w} 100px 'Noto Serif JP'`, text))])
        .then(() => document.fonts.ready)
        .then(() => continueRender(handle))
        .catch(() => continueRender(handle));
    };
    document.head.appendChild(link);
  }, [handle, text]);
  return null;
};

// 冒頭のタイトル（明朝）。lines は *強調* つき
export const Title: React.FC<{lines: string[]; to: number}> = ({lines, to}) => {
  const f = useCurrentFrame();
  if (f > to) return null;
  const o = interpolate(f, [to - 12, to], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: SAFE.left, width: W, top: 300, textAlign: 'center', opacity: o}}>
      <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 76, lineHeight: 1.32, color: '#fff', letterSpacing: '0.04em', whiteSpace: 'pre', textShadow: '0 4px 26px rgba(0,0,0,0.85), 0 1px 4px rgba(0,0,0,0.9)'}}>
        {lines.map((l, i) => (
          <div key={i}>
            <Rich text={l} />
          </div>
        ))}
      </div>
    </div>
  );
};

// 経過時間・場所などの見出し（左上、明朝）
export const Stamp: React.FC<{text: string; from: number; to: number; color?: string}> = ({text, from, to, color = ORANGE}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const k = sm((f - from) / 10);
  const o = interpolate(f, [to - 8, to], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: SAFE.left + 10, top: 250, opacity: o * Math.min(1, k * 2), transform: `translateX(${(1 - k) * -30}px)`}}>
      <div data-telop="clock" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 58, color: '#fff', letterSpacing: '0.06em', borderLeft: `8px solid ${color}`, paddingLeft: 22, textShadow: '0 3px 16px rgba(0,0,0,0.85)', whiteSpace: 'pre'}}>
        {text}
      </div>
    </div>
  );
};

// 数字のカード（数字がふえていく）
export const NumCard: React.FC<{label: string; value: number; unit: string; sub?: string; prefix?: string; from: number; to: number; top?: number; color?: string; decimals?: number}> = ({label, value, unit, sub, prefix, from, to, top = 380, color = ORANGE, decimals = 0}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const k = sm((f - from) / 36);
  const o = Math.min(1, (f - from) / 8) * interpolate(f, [to - 8, to], [1, 0], clamp);
  const v = value * k;
  return (
    <div style={{position: 'absolute', left: SAFE.left + 20, width: W - 40, top, opacity: o, ...PANEL, padding: '22px 30px 24px', boxSizing: 'border-box', textAlign: 'center'}}>
      <div style={{fontSize: 32, fontWeight: 700, color: 'rgba(255,255,255,0.88)'}}>{label}</div>
      <div data-telop="caption" style={{display: 'inline-block', fontSize: 100, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums', lineHeight: 1.12}}>
        {prefix && <span style={{fontSize: 48, marginRight: 8, color: '#fff'}}>{prefix}</span>}
        {decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString('ja-JP')}
        <span style={{fontSize: 50, marginLeft: 8, color: '#fff'}}>{unit}</span>
      </div>
      {sub && <div style={{fontSize: 27, fontWeight: 700, color: 'rgba(255,255,255,0.75)'}}>{sub}</div>}
    </div>
  );
};

// ナレーションの字幕
export const Caption: React.FC<{text: string; from: number; to: number}> = ({text, from, to}) => {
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

// 最後の問いかけ（大きな文字と、コメントを促す札）
export const Ask: React.FC<{from: number; big: string[]; colors?: string[]; tag?: string; dim?: boolean}> = ({from, big, colors = ['#7ad8ff', ORANGE], tag = 'コメント欄で教えて！', dim = true}) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const k0 = sm((f - from) / 18);
  const k2 = sm((f - from - 10) / 14);
  const k3 = sm((f - from - 40) / 14);
  return (
    <>
      {dim && <AbsoluteFill style={{background: `rgba(0,0,0,${0.35 * k0})`}} />}
      <div style={{position: 'absolute', left: SAFE.left, width: W, top: 420, display: 'flex', justifyContent: 'center', gap: 30, flexWrap: 'wrap', transform: `scale(${0.85 + 0.15 * k2})`, opacity: k2}}>
        {big.map((b, i) => (
          <div key={i} data-telop="caption" style={{fontFamily: SANS, fontWeight: 900, fontSize: big.length > 1 ? 92 : 84, color: colors[i % colors.length], textShadow: '0 4px 24px rgba(0,0,0,0.85)', whiteSpace: 'pre', textAlign: 'center'}}>
            {b}
          </div>
        ))}
      </div>
      {tag && (
        <div style={{position: 'absolute', left: SAFE.left, width: W, top: big.some((b) => b.includes('\n')) ? 680 : 580, textAlign: 'center', opacity: k3, transform: `translateY(${(1 - k3) * 20}px)`}}>
          <span data-telop="caption" style={{display: 'inline-block', padding: '12px 32px', ...PANEL, fontSize: 42, fontWeight: 900}}>
            {tag}
          </span>
        </div>
      )}
    </>
  );
};

const FADE = 8;
const FadeIn: React.FC<{first: boolean; children: React.ReactNode}> = ({first, children}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{opacity: first ? 1 : interpolate(f, [0, FADE], [0, 1], clamp)}}>{children}</AbsoluteFill>;
};

// BGM の音量：ナレーションが鳴っているあいだは下げ、間では少し上げる
const duck = (tl: TL, f: number, base: number) => {
  let near = 0;
  for (const c of tl.chapters)
    for (const l of c.lines) {
      const a = l.from - 6, b = l.to + 6;
      if (f >= a && f <= b) near = 1;
      else if (f > b && f < b + 12) near = Math.max(near, 1 - (f - b) / 12);
      else if (f < a && f > a - 12) near = Math.max(near, 1 - (a - f) / 12);
    }
  return base * (1 - 0.45 * near);
};

export const NarrShort: React.FC<{
  tl: TL;
  caps: Record<string, string[]>;
  shots: Shot[];
  title: string[];
  titleTo: number;
  narr: string;
  bgm: string;
  bgmGain?: number;
  sfx: Sfx[];
  note: string;
  overlay?: React.ReactNode;
  late?: React.ReactNode; // 字幕より上に重ねるもの（最後の問いかけなど）
  holdLast?: boolean;
  fontText: string;
  withSfx?: boolean;
  withBgm?: boolean;
}> = ({tl, caps, shots, title, titleTo, narr, bgm, bgmGain = 0.13, sfx, note, overlay, late, holdLast = true, fontText, withSfx = true, withBgm = true}) => {
  const total = tl.total;
  const lines = tl.chapters.flatMap((c) => c.lines.map((l, i) => ({...l, cap: caps[c.id]?.[i] ?? l.text})));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <FontsNarr text={fontText + lines.map((l) => l.cap).join('') + title.join('') + note + 'VOICEVOX:青山龍星'} />
      {shots.map((s, i) => {
        const len = s.to - s.from + (i < shots.length - 1 ? FADE : 0);
        return (
          <Sequence key={s.id} from={s.from} durationInFrames={len} name={s.id}>
            <StageSize.Provider value={{w: 1080, h: 1920, fovScale: 1}}>
              <FadeIn first={i === 0}>
                <AbsoluteFill style={{filter: s.bright ? `brightness(${s.bright})` : undefined}}>{s.render(len)}</AbsoluteFill>
              </FadeIn>
            </StageSize.Provider>
          </Sequence>
        );
      })}
      {/* 上下を少し暗くして文字を読みやすく */}
      <AbsoluteFill style={{pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 82%, rgba(0,0,0,0.3) 100%)'}} />
      {overlay}
      <Title lines={title} to={titleTo} />
      {lines.map((l, i) => (
        <Caption key={i} text={l.cap} from={l.from} to={holdLast && i === lines.length - 1 ? total : Math.min(l.to, (lines[i + 1]?.from ?? total) - 4)} />
      ))}
      {late}
      <div data-telop="note" style={{position: 'absolute', left: SAFE.left, width: W, top: 1420, textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 22, lineHeight: 1.4, color: 'rgba(255,255,255,0.72)', textShadow: '0 1px 4px rgba(0,0,0,0.8)'}}>{note}</div>
      <div style={{position: 'absolute', left: SAFE.left, width: W, top: 1458, textAlign: 'center', fontFamily: SANS, fontSize: 20, color: 'rgba(255,255,255,0.6)', textShadow: '0 1px 4px rgba(0,0,0,0.8)'}}>VOICEVOX:青山龍星</div>
      <Html5Audio src={staticFile(narr)} volume={1} />
      {withBgm && <Html5Audio src={staticFile(bgm)} volume={(f) => duck(tl, f, bgmGain) * Math.min(1, f / 10) * Math.min(1, (total - f) / 30)} />}
      {withSfx &&
        sfx.map((e, i) => (
          <Sequence key={i} from={Math.max(0, Math.round(e.at))} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
            <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * 0.5} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
