import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Stamp} from '../narr/NarrShort';
import {PreloadEarth} from '../jiten/RealEarth';
import {SpoonShot, PulsarShot, ScaleShot, TunnelShot, BlastShot, MergerShot, RingShot} from './Shots';

// 「もしも東京にスプーン1杯の中性子星が現れたら？」（ナレーションつき・オチD：指輪の金も中性子星から来たのかも）
// 数字・事実の確認（大まかな見積もり）
//   ・中性子星の平均密度 約4×10^17 kg/m³ × スプーン1杯 5mL ≒ 2×10^12 kg ＝ 約20億トン
//   ・世界人口 約82億人 × 平均 約50kg（子どもを含む）≒ 4億トン → 約5倍
//   ・1m 先の引力：G×2×10^12 / 1² ≒ 133 m/s² ≒ 地球の重力の約14倍
//   ・地球の中心を通るトンネルを落ちると、反対側まで約42分（摩擦なしの計算）
//   ・ふくらむときのエネルギー：中性子1個あたり数十MeV × 約10^39個 ≒ 10^27 J。恐竜を絶滅させた隕石（約10^23〜10^24 J）の1万倍以上
//   ・金などの重い元素の多くは、中性子星どうしの合体でつくられると考えられている（2017年の重力波 GW170817 の観測など）
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも東京に\nスプーン1杯の*中性子星*が\n現れたら？'],
  c1: ['中性子星は 重い星が\n燃えつきて*つぶれた芯*', 'スプーン1杯で\nおよそ*20億トン*', '世界中の人を全員集めた\n重さの*約5倍*'],
  c2: ['地面が*とうふのように*抜けて\n沈んでいく', '1メートル先でも 引っぱる力は\n地球の重力の*約14倍*', '地球の中心を突き抜けて\n反対側まで*約42分*'],
  c3: ['でも本当は 星の重力で\n*押し固められている*だけ', '外に出した瞬間\n一気にふくらんで^大爆発^', 'そのエネルギーは 恐竜を\n絶滅させた隕石の^1万倍以上^'],
  ed: ['でも実は 中性子星は\n*もう身近にある*', '中性子星どうしがぶつかると\n*金*が生まれる', 'あなたの指輪の金も\n*中性子星*から来たのかも'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <SpoonShot d={d} phase="hook" />},
  {id: 'pulsar', from: CH.c1.start, to: L('c1', 1), render: (d) => <PulsarShot d={d} />},
  {id: 'scale', from: L('c1', 1), to: CH.c2.start, render: (d) => <ScaleShot d={d} />},
  {id: 'sink', from: CH.c2.start, to: L('c2', 1), render: (d) => <SpoonShot d={d} phase="sink" />},
  {id: 'pull', from: L('c2', 1), to: L('c2', 2), render: (d) => <SpoonShot d={d} phase="pull" />},
  {id: 'tunnel', from: L('c2', 2), to: CH.c3.start, render: (d) => <TunnelShot d={d} />},
  {id: 'swell', from: CH.c3.start, to: L('c3', 1), render: (d) => <SpoonShot d={d} phase="swell" />},
  {id: 'blast', from: L('c3', 1), to: CH.ed.start, render: (d) => <BlastShot d={d} at={22} />},
  {id: 'merger', from: CH.ed.start, to: L('ed', 2), render: (d) => <MergerShot d={d} at={L('ed', 1) - CH.ed.start + 6} />},
  {id: 'ring', from: L('ed', 2), to: total, render: (d) => <RingShot d={d} />},
];

const SFX: Sfx[] = [
  {at: 0, file: 'rumble', vol: 0.15, dur: CH.c1.start},
  {at: CH.c1.start, file: 'whoosh', vol: 0.3, dur: 30},
  {at: L('c1', 1) + 18, file: 'hit', vol: 0.4, dur: 14},
  {at: CH.c2.start, file: 'rumble', vol: 0.35, dur: L('c2', 2) - CH.c2.start},
  {at: L('c2', 1), file: 'wind', vol: 0.3, dur: L('c2', 2) - L('c2', 1)},
  {at: L('c2', 2), file: 'whoosh', vol: 0.3, dur: 40},
  {at: CH.c3.start, file: 'buzz', vol: 0.12, dur: L('c3', 1) - CH.c3.start},
  {at: L('c3', 1) + 22, file: 'boom', vol: 0.5, dur: 90},
  {at: L('ed', 1) + 6, file: 'boom', vol: 0.3, dur: 60},
  {at: L('ed', 2) + 10, file: 'ding', vol: 0.3, dur: 30},
];

export const NStarVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <>
    <PreloadEarth />
    <NarrShort
      tl={tl}
      caps={CAPS}
      shots={SHOTS}
      title={['もしも東京に', 'スプーン1杯の', '*中性子星*が現れたら？']}
      titleTo={CH.c1.start - 4}
      narr="narr/nstar/full.wav"
      bgm="bgm/bgm_nstar.wav"
      sfx={SFX}
      note="※ 研究で知られている数値をもとにした大まかな想像です。"
      overlay={
        <>
          <NumCard label="スプーン1杯（5mL）の中性子星" prefix="約" value={20} unit="億トン" sub="平均の密度で計算" from={L('c1', 1) + 6} to={L('c1', 2)} />
          <NumCard label="世界中の人の重さとくらべると" prefix="約" value={5} unit="倍" sub="世界人口 約82億人で計算" from={L('c1', 2) + 4} to={CH.c2.start} />
          <NumCard label="恐竜を絶滅させた隕石とくらべると" value={1} unit="万倍以上" sub="ふくらむときのエネルギー（大まかな見積もり）" from={L('c3', 2) + 6} to={CH.ed.start} />
          <Stamp text="宇宙のどこか" from={CH.ed.start} to={L('ed', 2)} />
        </>
      }
      fontText="0123456789分スプーン1杯5mLの中性子星約億トン平均密度で計算世界中人重さとくらべると倍人口82直径20km東京地球反対側心恐竜を絶滅させた隕石万以上ふくらむときエネルギー大まかな見積もり宇宙のどこか本日ランチ900円"
      withSfx={withSfx}
      withBgm={withBgm}
    />
  </>
);
