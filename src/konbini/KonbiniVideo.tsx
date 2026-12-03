import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Stamp} from '../narr/NarrShort';
import {NightTownShot, ClosedShot} from './Shots';

// 「もしもコンビニが24時間営業をやめたら？」（ナレーションつき・オチC：町が暗くなり、星がよく見える）
// 数字・事実の確認
//   ・日本フランチャイズチェーン協会：コンビニの店舗数 5万5,962店（2025年10月）
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしもコンビニが\n*24時間営業*をやめたら？'],
  c1: ['日本のコンビニは\n*およそ5万5千店*', 'その明かりが\n^ひとつずつ消えていく^'],
  c2: ['夜中に\n*お金をおろせない*', '夜勤明けに\n*ごはんが買えない*', '荷物の受け取りも\n朝まで待つしかない', '困る人は\nきっと多い'],
  ed: ['でも町の明かりが減ると\n夜空は暗くなる', '見上げると\nそこには…', '*満天の星*と\n*天の川*', 'コンビニの明かりのかわりに\n*星の明かり*'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <NightTownShot d={d} mode="street" offAt={70} />},
  {id: 'high', from: CH.c1.start, to: L('c1', 1), render: (d) => <NightTownShot d={d} mode="high" />},
  {id: 'off', from: L('c1', 1), to: CH.c2.start, render: (d) => <NightTownShot d={d} mode="high" dark={0} offAt={10} />},
  {id: 'closed', from: CH.c2.start, to: CH.ed.start, render: (d) => <ClosedShot d={d} />},
  {id: 'dark', from: CH.ed.start, to: L('ed', 1), render: (d) => <NightTownShot d={d} mode="high" dark={0.8} offAt={-100} />},
  {id: 'sky', from: L('ed', 1), to: total, render: (d) => <NightTownShot d={d} mode="sky" dark={1} offAt={-100} />},
];

const SFX: Sfx[] = [
  {at: 70, file: 'hit', vol: 0.2, dur: 10},
  {at: L('c1', 1) + 10, file: 'hit', vol: 0.2, dur: 10},
  {at: L('c1', 1) + 24, file: 'hit', vol: 0.15, dur: 10},
  {at: L('c1', 1) + 38, file: 'hit', vol: 0.12, dur: 10},
  {at: CH.c2.start, file: 'wind', vol: 0.18, dur: CH.ed.start - CH.c2.start},
  {at: CH.ed.start, file: 'wind', vol: 0.12, dur: total - CH.ed.start},
  {at: L('ed', 2), file: 'ding', vol: 0.3, dur: 25},
  {at: L('ed', 2) + 10, file: 'glass', vol: 0.2, dur: 30},
];

export const KonbiniVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしもコンビニが', '*24時間営業*を', 'やめたら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/konbini/full.wav"
    bgm="bgm/bgm_konbini.wav"
    sfx={SFX}
    note="※ 日本フランチャイズチェーン協会の統計などをもとにした想像です。"
    overlay={
      <>
        <NumCard label="日本のコンビニの数（2025年10月）" prefix="約" value={55962} unit="店" sub="日本フランチャイズチェーン協会" from={CH.c1.start + 10} to={L('c1', 1)} />
        <Stamp text="午前2時" from={CH.c2.start} to={CH.ed.start} />
      </>
    }
    fontText="0123456789,日本のコンビニの数2025年10月約店日本フランチャイズチェーン協会午前2時24HOURS:"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
