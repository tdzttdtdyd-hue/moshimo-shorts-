import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard} from '../narr/NarrShort';
import {CrossingShot, EmptyTownShot, PlatformShot, ShutterShot} from './Shots';

// 「もしも日本の人口が半分になったら？」（ナレーションつき・オチA：満員電車はなくなる…けど、電車もなくなる）
// 数字・事実の確認
//   ・総務省統計局 人口推計：2025年12月1日現在（概算値）1億2316万人 → 約1億2300万人。半分で約6000万人
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも日本の人口が\n*半分*になったら？'],
  c1: ['いまの日本の人口は\n*およそ1億2300万人*', 'それが\n^およそ6000万人^に'],
  c2: ['空き家が増え\n学校は*閉校*に', '商店街は\n*シャッター通り*に', '1人あたりの土地は\n広くなるけれど…'],
  ed: ['そして 朝の\n満員電車は…', '*ガラガラ*に', 'やったあ\nと思ったら…', '乗る人が少なすぎて\n^電車そのものがなくなっていた^'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: L('c1', 1), render: (d) => <CrossingShot d={d} halfAt={99999} />},
  {id: 'half', from: L('c1', 1), to: CH.c2.start, render: (d) => <CrossingShot d={d} halfAt={10} />},
  {id: 'town', from: CH.c2.start, to: L('c2', 1), render: (d) => <EmptyTownShot d={d} />},
  {id: 'shutter', from: L('c2', 1), to: CH.ed.start, render: (d) => <ShutterShot d={d} />},
  {id: 'packed', from: CH.ed.start, to: L('ed', 1), render: (d) => <PlatformShot d={d} crowd={1} />},
  {id: 'empty', from: L('ed', 1), to: L('ed', 3), render: (d) => <PlatformShot d={d} crowd={0} />},
  {id: 'gone', from: L('ed', 3), to: total, render: (d) => <PlatformShot d={d} crowd={0} trainGoneAt={0} />},
];

const SFX: Sfx[] = [
  {at: 0, file: 'rumble', vol: 0.15, dur: L('c1', 1)},
  {at: L('c1', 1) + 10, file: 'whoosh', vol: 0.35, dur: 25},
  {at: L('c1', 1) + 14, file: 'glass', vol: 0.25, dur: 30},
  {at: CH.c2.start, file: 'wind', vol: 0.2, dur: CH.ed.start - CH.c2.start},
  {at: CH.ed.start, file: 'rumble', vol: 0.2, dur: L('ed', 1) - CH.ed.start},
  {at: L('ed', 1), file: 'pop', vol: 0.3, dur: 12},
  {at: L('ed', 2), file: 'ding', vol: 0.25, dur: 25},
  {at: L('ed', 3), file: 'whoosh', vol: 0.35, dur: 40},
  {at: L('ed', 3) + 60, file: 'buzz', vol: 0.2, dur: 25},
];

export const HalfPopVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '日本の人口が', '*半分*になったら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/halfpop/full.wav"
    bgm="bgm/bgm_halfpop.wav"
    sfx={SFX}
    note="※ 総務省統計局の人口推計などをもとにした想像です。"
    overlay={<NumCard label="日本の人口（2025年12月）" prefix="約" value={12316} unit="万人" sub="総務省統計局 人口推計（概算値）" from={CH.c1.start + 10} to={L('c1', 1)} />}
    fontText="0123456789,日本の人口2025年12月約万人総務省統計局人口推計概算値空き家つぎの電車7:32—この路線は廃止されました"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
