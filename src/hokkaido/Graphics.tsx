import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {SANS, SERIF} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const PANEL: React.CSSProperties = {background: 'rgba(8,12,22,0.72)', border: '1.5px solid rgba(160,200,255,0.45)', borderRadius: 16, fontFamily: SANS, color: '#fff', boxShadow: '0 10px 40px rgba(0,0,0,0.4)'};

// ---------- 動画のタイトル ----------
export const TitleHk: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const o = interpolate(f, [from, from + 1, to - 20, to], [1, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 110, textAlign: 'center', opacity: o, pointerEvents: 'none'}}>
      <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 96, color: '#ffffff', letterSpacing: '0.08em', lineHeight: 1.3, textShadow: '0 4px 26px rgba(0,0,0,0.75)'}}>
        もしも<span style={{color: '#9fc8ff'}}>北海道</span>が
        <br />
        無くなったら？
      </div>
    </div>
  );
};

// ---------- 数字が増えていく大きな表示 ----------
export const BigNumber: React.FC<{label: string; value: number; unit: string; k: number; x?: number; y?: number; sub?: string; decimals?: number; color?: string}> = ({label, value, unit, k, x = 1180, y = 300, sub, decimals = 0, color = '#ffd27a'}) => {
  if (k <= 0) return null;
  const v = value * sm(k * 1.4);
  const txt = decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString('ja-JP');
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: Math.min(1, k * 4), ...PANEL, padding: '22px 36px 26px', minWidth: 520}}>
      <div style={{fontSize: 32, fontWeight: 700, color: 'rgba(255,255,255,0.85)'}}>{label}</div>
      <div data-telop="caption" style={{display: 'inline-block', fontSize: 88, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums', lineHeight: 1.15}}>
        {txt}
        <span style={{fontSize: 44, marginLeft: 8, color: '#fff'}}>{unit}</span>
      </div>
      {sub && <div style={{fontSize: 30, fontWeight: 700, marginTop: 6, color: 'rgba(255,255,255,0.85)'}}>{sub}</div>}
    </div>
  );
};

// ---------- ドーナツ型の割合グラフ ----------
export const Donut: React.FC<{pct: number; label: string; k: number; x?: number; y?: number; color?: string; big?: string; note?: string}> = ({pct, label, k, x = 1250, y = 220, color = '#ff6a4a', big, note}) => {
  if (k <= 0) return null;
  const R = 150, C = 2 * Math.PI * R;
  const p = (pct / 100) * sm(k * 1.3);
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: Math.min(1, k * 4), ...PANEL, padding: '26px 34px', width: 440, textAlign: 'center'}}>
      <div style={{fontSize: 32, fontWeight: 700, marginBottom: 12}}>{label}</div>
      <svg width={360} height={360} viewBox="-180 -180 360 360">
        <circle r={R} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={46} />
        <circle r={R} fill="none" stroke={color} strokeWidth={46} strokeDasharray={`${C * p} ${C}`} transform="rotate(-90)" strokeLinecap="butt" />
        <text y={26} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={82} fill="#fff">
          {big ?? `${Math.round(pct * sm(k * 1.3))}%`}
        </text>
      </svg>
      {note && <div style={{fontSize: 28, fontWeight: 700, marginTop: 8, color: 'rgba(255,255,255,0.85)'}}>{note}</div>}
    </div>
  );
};

// ---------- 横棒のくらべ ----------
export const Bars: React.FC<{title: string; items: {label: string; value: number; color: string; text?: string}[]; max: number; k: number; x?: number; y?: number; w?: number; unit?: string}> = ({title, items, max, k, x = 1060, y = 240, w = 760, unit = '%'}) => {
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, opacity: Math.min(1, k * 4), ...PANEL, padding: '28px 36px 18px'}}>
      <div style={{fontSize: 34, fontWeight: 900, marginBottom: 22}}>{title}</div>
      {items.map((it, i) => {
        const kk = sm((k - i * 0.12) * 1.6);
        return (
          <div key={i} style={{marginBottom: 26}}>
            <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 32, fontWeight: 700, marginBottom: 10}}>
              <span>{it.label}</span>
              <span style={{fontWeight: 900, color: it.color, fontVariantNumeric: 'tabular-nums'}}>{it.text ?? `${Math.round(it.value * kk)}${unit}`}</span>
            </div>
            <div style={{height: 30, borderRadius: 15, background: 'rgba(255,255,255,0.13)', overflow: 'hidden'}}>
              <div style={{width: `${Math.min(100, (it.value / max) * 100) * kk}%`, height: '100%', background: it.color, borderRadius: 15}} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ---------- 100個の点（人口の割合） ----------
export const DotGrid: React.FC<{red: number; k: number; label: string; x?: number; y?: number}> = ({red, k, label, x = 1240, y = 230}) => {
  if (k <= 0) return null;
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: Math.min(1, k * 4), ...PANEL, padding: '26px 32px', width: 460}}>
      <div style={{fontSize: 32, fontWeight: 700, marginBottom: 16}}>{label}</div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 10}}>
        {Array.from({length: 100}).map((_, i) => {
          const isRed = i < red;
          const show = sm(k * 2 - i * 0.008);
          const blink = isRed ? 0.75 + 0.25 * Math.sin(f * 0.15) : 1;
          return <div key={i} style={{width: 30, height: 30, borderRadius: 15, background: isRed ? '#ff5a3a' : 'rgba(255,255,255,0.55)', opacity: show * blink, transform: `scale(${0.6 + 0.4 * show})`}} />;
        })}
      </div>
      <div style={{fontSize: 30, fontWeight: 900, marginTop: 16, color: '#ff8a6a'}}>赤 = 北海道に住む人（約4％）</div>
    </div>
  );
};

// ---------- ニュース速報 ----------
export const NewsBanner: React.FC<{text: string; k: number}> = ({text, k}) => {
  if (k <= 0) return null;
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 70, opacity: Math.min(1, k * 4)}}>
      <div style={{display: 'flex', alignItems: 'stretch', margin: '0 60px', transform: `translateX(${(1 - sm(k * 2)) * -60}px)`}}>
        <div style={{background: '#d8202a', color: '#fff', fontFamily: SANS, fontWeight: 900, fontSize: 40, padding: '14px 28px', letterSpacing: '0.08em', opacity: 0.85 + 0.15 * Math.sin(f * 0.3)}}>ニュース速報</div>
        <div data-telop="caption" style={{background: 'rgba(255,255,255,0.94)', color: '#111', fontFamily: SANS, fontWeight: 900, fontSize: 40, padding: '14px 32px', flex: 1}}>{text}</div>
      </div>
    </div>
  );
};

// ---------- 出発案内板 ----------
export const DepartureBoard: React.FC<{k: number; cancelAt: number; dur?: number}> = ({k, cancelAt, dur = 300}) => {
  const f = useCurrentFrame();
  const p = Math.min(1, f / dur);
  if (k <= 0) return null;
  const rows = [
    ['08:00', '新千歳', 'JL 503'],
    ['08:30', '大阪（伊丹）', 'NH 15'],
    ['09:00', '新千歳', 'NH 55'],
    ['09:10', '函館', 'JL 581'],
    ['09:30', '福岡', 'JL 309'],
    ['10:00', '新千歳', 'JL 507'],
    ['10:20', '旭川', 'NH 327'],
    ['10:30', '那覇', 'NH 467'],
  ];
  const hk = (d: string) => ['新千歳', '函館', '旭川'].includes(d);
  return (
    <div style={{position: 'absolute', left: 360, top: 100, width: 1200, transformOrigin: '50% 0%', transform: `translate(${-p * 240}px, ${p * 10}px) scale(${1 - p * 0.18})`, opacity: Math.min(1, k * 4), background: '#0c0f14', border: '3px solid #2a3240', borderRadius: 12, fontFamily: SANS, boxShadow: '0 20px 60px rgba(0,0,0,0.6)'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', padding: '16px 30px', background: '#1a2230', color: '#ffd84a', fontWeight: 900, fontSize: 38}}>
        <span>出発 Departures</span>
        <span style={{color: '#fff', fontVariantNumeric: 'tabular-nums'}}>羽田空港</span>
      </div>
      {rows.map((r, i) => {
        const order = ['新千歳', '函館', '旭川'].indexOf(r[1]) + (i === 5 ? 3 : 0);
        const t0 = cancelAt + order * 45;
        const c = hk(r[1]) && f > t0;
        const blink = c && f < t0 + 40 ? 0.35 + 0.65 * Math.abs(Math.cos((f - t0) * 0.25)) : 1;
        return (
          <div key={i} style={{display: 'flex', gap: 30, padding: '8px 30px', borderTop: '1px solid #222a36', fontSize: 38, fontWeight: 700, color: '#f4f4f4', fontVariantNumeric: 'tabular-nums'}}>
            <span style={{width: 130, color: '#ffd84a'}}>{r[0]}</span>
            <span style={{width: 380}}>{r[1]}</span>
            <span style={{width: 220, color: '#9ab0c8'}}>{r[2]}</span>
            <span style={{flex: 1, textAlign: 'right', fontWeight: 900, color: c ? '#ff4a3a' : '#6ad08a', opacity: blink}}>{c ? '欠航' : '定刻'}</span>
          </div>
        );
      })}
      <div style={{overflow: 'hidden', whiteSpace: 'nowrap', borderTop: '2px solid #2a3240', background: '#141a24', padding: '10px 0', fontSize: 30, fontWeight: 700, color: '#ffb84a'}}>
        <span style={{display: 'inline-block', transform: `translateX(${1200 - f * 4}px)`}}>
          ［お知らせ］北海道方面の便は、すべて欠航となっております。　ご迷惑をおかけしております。　お手続きはカウンターまでお越しください。
        </span>
      </div>
    </div>
  );
};

// ---------- 小さな札（4つの話題など） ----------
export const Chips: React.FC<{items: string[]; k: number; y?: number}> = ({items, k, y = 820}) => {
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', gap: 22}}>
      {items.map((t, i) => {
        const kk = sm((k - i * 0.15) * 2.2);
        return (
          <div key={i} style={{...PANEL, padding: '12px 30px', fontSize: 38, fontWeight: 900, opacity: kk, transform: `translateY(${(1 - kk) * 24}px)`}}>
            {t}
          </div>
        );
      })}
    </div>
  );
};

// ---------- 値札：どんどん上がる ----------
export const PriceTags: React.FC<{k: number; items: {name: string; from: number; to: number}[]; x?: number; y?: number}> = ({k, items, x = 1200, y = 200}) => {
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 600, opacity: Math.min(1, k * 4), ...PANEL, padding: '24px 32px'}}>
      <div style={{fontSize: 34, fontWeight: 900, marginBottom: 16}}>店頭価格（イメージ）</div>
      {items.map((it, i) => {
        const v = it.from + (it.to - it.from) * sm(k * 1.2 - i * 0.1);
        return (
          <div key={i} style={{display: 'flex', justifyContent: 'space-between', fontSize: 36, fontWeight: 700, padding: '10px 0', borderTop: i ? '1px solid rgba(255,255,255,0.15)' : 'none'}}>
            <span>{it.name}</span>
            <span style={{fontWeight: 900, color: v > it.from * 1.05 ? '#ff7a5a' : '#fff', fontVariantNumeric: 'tabular-nums'}}>
              {Math.round(v).toLocaleString('ja-JP')}円 {v > it.from * 1.05 ? '▲' : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// ---------- 説明の札（左上など） ----------
export const InfoCard: React.FC<{title: string; lines: string[]; k: number; x?: number; y?: number; w?: number}> = ({title, lines, k, x = 70, y = 80, w = 640}) => {
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, opacity: Math.min(1, k * 4), transform: `translateY(${(1 - sm(k * 2)) * 16}px)`, ...PANEL, padding: '22px 30px'}}>
      <div style={{fontSize: 34, fontWeight: 900, color: '#ffd27a', marginBottom: 10}}>{title}</div>
      {lines.map((l, i) => (
        <div key={i} style={{fontSize: 30, fontWeight: 700, lineHeight: 1.5}}>
          {l}
        </div>
      ))}
    </div>
  );
};

// ---------- 最後の問いかけ ----------
export const QuestionCard: React.FC<{k: number}> = ({k}) => {
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center', opacity: Math.min(1, k * 3)}}>
      <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 70, color: '#fff', lineHeight: 1.5, textShadow: '0 4px 24px rgba(0,0,0,0.8)'}}>
        次に日本から無くなったら
        <br />
        困るものは？
      </div>
      <div style={{marginTop: 26}}>
        <span data-telop="caption" style={{display: 'inline-block', ...PANEL, padding: '12px 34px', fontSize: 40, fontWeight: 900}}>
          コメント欄で教えてください
        </span>
      </div>
    </div>
  );
};

// 地図の上の地名（点と文字）
export const Pin: React.FC<{x: number; y: number; text: string; k: number; color?: string; strike?: number; size?: number}> = ({x, y, text, k, color = '#ffffff', strike = 0, size = 38}) => {
  if (!Number.isFinite(x) || k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: Math.min(1, k * 3), pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: -9, top: -9, width: 18, height: 18, borderRadius: 9, background: color, boxShadow: `0 0 16px ${color}`}} />
      <div style={{position: 'absolute', left: 20, top: -30, whiteSpace: 'pre', fontFamily: SANS, fontWeight: 900, fontSize: size, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,0.9)'}}>
        {text}
        {strike > 0 && <div style={{position: 'absolute', left: -4, top: '52%', height: 6, width: `${strike * 104}%`, background: '#ff4a3a', borderRadius: 3}} />}
      </div>
    </div>
  );
};
