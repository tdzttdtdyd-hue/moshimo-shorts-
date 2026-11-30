import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {SANS, SERIF} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.4}) => (
  <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)`}} />
);

// ---------- ナレーションの字幕（全文） ----------
export const Subtitle: React.FC<{text: string; from: number; to: number}> = ({text, from, to}) => {
  const f = useCurrentFrame();
  if (f < from - 2 || f > to + 6) return null;
  const o = interpolate(f, [from - 2, from + 3, to + 1, to + 6], [0, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 64, display: 'flex', justifyContent: 'center', opacity: o, pointerEvents: 'none'}}>
      <div
        data-telop="caption"
        style={{
          maxWidth: 1500,
          padding: '14px 34px 16px',
          borderRadius: 12,
          background: 'rgba(6,8,14,0.62)',
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: 44,
          lineHeight: 1.45,
          color: '#ffffff',
          textAlign: 'center',
          letterSpacing: '0.02em',
          textShadow: '0 2px 8px rgba(0,0,0,0.6)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

// ---------- 章のタイトル ----------
export const ChapterCard: React.FC<{title: string; from: number; dur?: number}> = ({title, from, dur = 90}) => {
  const f = useCurrentFrame();
  const t = f - from;
  if (t < 0 || t > dur) return null;
  const o = interpolate(t, [0, 12, dur - 14, dur], [0, 1, 1, 0], clamp);
  const [head, ...rest] = title.split('　');
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'rgba(0,0,0,0.55)', opacity: o}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 410, textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * 14}px)`}}>
        <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 600, fontSize: 40, color: '#9fc8ff', letterSpacing: '0.3em'}}>
          {head}
        </div>
        <div style={{width: interpolate(t, [6, 30], [0, 640], clamp), height: 2, background: 'rgba(255,255,255,0.7)', margin: '22px auto'}} />
        <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 78, color: '#ffffff', letterSpacing: '0.06em', textShadow: '0 4px 20px rgba(0,0,0,0.6)'}}>
          {rest.join('　')}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 動画のタイトル（冒頭） ----------
export const TitleCard: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const o = interpolate(f, [from, from + 20, to - 20, to], [0, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', opacity: o, pointerEvents: 'none'}}>
      <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 92, color: '#ffffff', letterSpacing: '0.08em', textShadow: '0 4px 26px rgba(0,0,0,0.7)'}}>
        もしも<span style={{color: '#9fc8ff'}}>地球の自転</span>が
        <br />
        突然止まったら？
      </div>
    </div>
  );
};

// ---------- 3D の物を指す表示（地名と数字） ----------
export const Hud: React.FC<{x: number; y: number; tag: string; text: string; k: number}> = ({x, y, tag, text, k}) => {
  if (!Number.isFinite(x) || k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: k, transform: `translateX(${(1 - k) * 20}px)`, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 22px 12px 12px', borderRadius: 12, background: 'rgba(8,12,22,0.78)', border: '1.5px solid rgba(160,200,255,0.6)', fontFamily: SANS, whiteSpace: 'pre', pointerEvents: 'none'}}>
      <span style={{background: '#d8503a', color: '#fff', fontWeight: 900, fontSize: 30, borderRadius: 8, padding: '3px 12px 5px'}}>{tag}</span>
      <span style={{color: '#fff', fontWeight: 900, fontSize: 44, fontVariantNumeric: 'tabular-nums'}}>{text}</span>
    </div>
  );
};
export const HudBar: React.FC<{label: string; value: number; max: number; k: number; color: string}> = ({label, value, max, k, color}) => (
  <div style={{marginBottom: 34, fontFamily: SANS, opacity: Math.min(1, k * 3)}}>
    <div style={{display: 'flex', justifyContent: 'space-between', color: '#fff', fontWeight: 700, fontSize: 32, marginBottom: 10}}>
      <span>{label}</span>
      <span style={{fontWeight: 900, fontVariantNumeric: 'tabular-nums'}}>時速 約{Math.round(value * k).toLocaleString('ja-JP')}km</span>
    </div>
    <div style={{height: 26, borderRadius: 13, background: 'rgba(255,255,255,0.15)', overflow: 'hidden'}}>
      <div style={{width: `${(value / max) * 100 * k}%`, height: '100%', background: color, borderRadius: 13}} />
    </div>
  </div>
);

// 小さな注意書き（右上）
export const Note: React.FC<{text: string; k: number}> = ({text, k}) =>
  k > 0 ? (
    <div style={{position: 'absolute', right: 60, top: 50, opacity: k, padding: '8px 18px', borderRadius: 8, background: 'rgba(8,12,22,0.7)', border: '1px solid rgba(255,255,255,0.35)', color: 'rgba(255,255,255,0.9)', fontFamily: SANS, fontWeight: 500, fontSize: 26, whiteSpace: 'pre'}}>
      {text}
    </div>
  ) : null;
