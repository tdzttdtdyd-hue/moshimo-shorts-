import React from 'react';
import {useCurrentFrame, interpolate} from 'remotion';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, Stamp, PANEL, W, sm, ORANGE} from '../narr/NarrShort';
import {FujiShot} from './Fuji';
import {AshMapShot, AshCityShot, AshEndShot} from './Ash';
import {SAFE, SANS} from '../theme';
import {PreloadHk} from '../hokkaido/HkEarth';

// 「もしも富士山が噴火したら？」（ナレーションつき・オチA：次の噴火は…いつ？）
// 数字・事実の確認
//   ・最後の大噴火は1707年の宝永噴火。16日間降灰が続き、江戸（約100km東）にも灰が積もった
//   ・内閣府（2020年 大規模噴火時の広域降灰対策検討WG）：鉄道は降灰0.5mmで運行停止、
//     3mmで停電のおそれ、3cm（または視界不良）で車の通行不可
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも明日\n*富士山*が噴火したら？'],
  c1: ['富士山は いまも\n活動を続ける*活火山*', '最後の大噴火は\n*1707年の宝永噴火*', '火山灰は100km離れた\n*江戸*にも降り積もった'],
  c2: ['灰は西風に乗って\n*首都圏*へ', 'わずか^0.5mm^の灰で\n電車は止まる', '^3mm^で\n停電のおそれ', '^3cm^積もると\n車も走れない'],
  ed: ['首都圏は\n灰で*真っ白*に', '宝永噴火から\n*300年あまり*', '次の噴火は…\n*いつ？*'],
};

// 灰の厚さと影響の目安（行ごとに点灯）
const AshScale: React.FC<{from: number; to: number; steps: number[]}> = ({from, to, steps}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const o = Math.min(1, (f - from) / 10) * interpolate(f, [to - 10, to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const rows = [
    {mm: '0.5mm', t: '電車が止まる'},
    {mm: '3mm', t: '停電のおそれ'},
    {mm: '3cm', t: '車が走れない'},
  ];
  return (
    <div style={{position: 'absolute', left: SAFE.left + 20, width: W - 40, top: 360, opacity: o, ...PANEL, padding: '20px 30px 22px', boxSizing: 'border-box'}}>
      <div style={{fontSize: 30, fontWeight: 700, textAlign: 'center', color: 'rgba(255,255,255,0.85)', marginBottom: 8}}>火山灰の厚さと影響（内閣府）</div>
      {rows.map((r, i) => {
        const k = sm((f - steps[i]) / 10);
        return (
          <div key={i} style={{display: 'flex', alignItems: 'baseline', gap: 22, opacity: 0.25 + 0.75 * k, transform: `translateX(${(1 - k) * -14}px)`, marginTop: 6}}>
            <span data-telop="caption" style={{fontFamily: SANS, fontSize: 56, fontWeight: 900, color: ORANGE, width: 210, textAlign: 'right', fontVariantNumeric: 'tabular-nums'}}>{r.mm}</span>
            <span style={{fontFamily: SANS, fontSize: 42, fontWeight: 900, color: '#fff'}}>{r.t}</span>
          </div>
        );
      })}
    </div>
  );
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <FujiShot d={d} eruptAt={-80} cam="close" />},
  {id: 'calm', from: CH.c1.start, to: L('c1', 1), render: (d) => <FujiShot d={d} eruptAt={99999} cam="wide" />},
  {id: 'hoei', from: L('c1', 1), to: CH.c2.start, render: (d) => <AshMapShot d={d} spreadAt={20} />},
  {id: 'erupt', from: CH.c2.start, to: CH.c2.start + 62, render: (d) => <FujiShot d={d} eruptAt={6} cam="wide" />},
  {id: 'map', from: CH.c2.start + 62, to: L('c2', 1), render: (d) => <AshMapShot d={d} spreadAt={0} />},
  {id: 'train', from: L('c2', 1), to: L('c2', 2), render: (d) => <AshCityShot d={d} ash0={0.02} ash1={0.12} cam="street" />},
  {id: 'signal', from: L('c2', 2), to: L('c2', 3), render: (d) => <AshCityShot d={d} ash0={0.14} ash1={0.3} cam="signal" />},
  {id: 'cars', from: L('c2', 3), to: CH.ed.start, render: (d) => <AshCityShot d={d} ash0={0.32} ash1={0.7} cam="high" />},
  {id: 'end', from: CH.ed.start, to: total, render: (d) => <AshEndShot d={d} />},
];

const SFX: Sfx[] = [
  {at: 0, file: 'rumble', vol: 0.5, dur: 90},
  {at: 4, file: 'boom', vol: 0.4, dur: 40},
  {at: CH.c2.start + 6, file: 'boom', vol: 0.45, dur: 40},
  {at: CH.c2.start + 10, file: 'rumble', vol: 0.45, dur: 70},
  {at: CH.c2.start + 62, file: 'whoosh', vol: 0.35, dur: 30},
  {at: L('c2', 1), file: 'wind', vol: 0.25, dur: CH.ed.start - L('c2', 1)},
  {at: L('c2', 1) + 4, file: 'ding', vol: 0.25, dur: 25},
  {at: L('c2', 2) + 4, file: 'buzz', vol: 0.25, dur: 25},
  {at: L('c2', 3) + 4, file: 'hit', vol: 0.3, dur: 15},
  {at: CH.ed.start, file: 'wind', vol: 0.3, dur: total - CH.ed.start},
  {at: L('ed', 2) + 10, file: 'ding', vol: 0.3, dur: 25},
];

export const FujinVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '*富士山*が', '噴火したら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/fujin/full.wav"
    bgm="bgm/bgm_fujin.wav"
    bgmGain={0.14}
    sfx={SFX}
    note="※ 内閣府の想定などをもとにした想像です。"
    overlay={
      <>
        <PreloadHk sets={['tk']} />
        <Stamp text={'1707年\n宝永噴火'} from={L('c1', 1)} to={CH.c2.start} color="#ff7a4a" />
        <AshScale from={L('c2', 1)} to={CH.ed.start} steps={[L('c2', 1), L('c2', 2), L('c2', 3)]} />
      </>
    }
    fontText="0123456789.mmcm火山灰の厚さと影響内閣府電車が止まる停電のおそれ車が走れない1707年宝永噴火"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
