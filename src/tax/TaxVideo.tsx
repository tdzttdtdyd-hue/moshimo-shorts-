import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, Ask} from '../narr/NarrShort';
import {RegiShot, BarsShot, UsesShot, WhoPaysShot} from './Shots';

// 「もしも消費税が0%になったら？」（ナレーションつき・オチB：じゃあ、そのぶんは誰が払う？）
// 数字・事実の確認
//   ・財務省：令和6年度 決算（概数）消費税 25兆21億円、所得税 21兆2,086億円、法人税 17兆9,102億円 → 消費税が最大
//   ・消費税（国分）は、年金・医療・介護・子ども子育て支援（社会保障4経費）に充てることになっている
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも\n*消費税が0%*になったら？'],
  c1: ['レジの合計\n1,100円が*1,000円*に', '毎日の買い物が\n*ぐっと安く*なる'],
  c2: ['でも消費税は\n国の税金で*いちばん大きい*', '令和6年度は\n*およそ25兆円*', '年金・医療・介護・子育てに\n使われている', 'それが\n^まるごと消える^'],
  ed: ['安くなったのは\nうれしい', 'じゃあ そのぶんは\n*誰が払う？*'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <RegiShot d={d} dropAt={9999} />},
  {id: 'regi', from: CH.c1.start, to: CH.c2.start, render: (d) => <RegiShot d={d} dropAt={30} />},
  {id: 'bars', from: CH.c2.start, to: L('c2', 2), render: (d) => <BarsShot d={d} />},
  {id: 'uses', from: L('c2', 2), to: L('c2', 3), render: (d) => <UsesShot d={d} crackAt={9999} />},
  {id: 'crack', from: L('c2', 3), to: CH.ed.start, render: (d) => <UsesShot d={d} crackAt={5} />},
  {id: 'diet', from: CH.ed.start, to: total, render: (d) => <WhoPaysShot d={d} />},
];

const SFX: Sfx[] = [
  {at: 10, file: 'pop', vol: 0.3, dur: 12},
  {at: CH.c1.start + 30, file: 'coins', vol: 0.35, dur: 40},
  {at: CH.c1.start + 40, file: 'ding', vol: 0.3, dur: 25},
  {at: CH.c2.start + 10, file: 'whoosh', vol: 0.3, dur: 25},
  {at: L('c2', 1), file: 'ding', vol: 0.25, dur: 25},
  {at: L('c2', 3) + 5, file: 'rumble', vol: 0.35, dur: 50},
  {at: L('c2', 3) + 10, file: 'hit', vol: 0.35, dur: 15},
  {at: L('ed', 1) + 20, file: 'pop', vol: 0.3, dur: 12},
];

export const TaxVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '*消費税*が', '0%になったら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/tax/full.wav"
    bgm="bgm/bgm_tax.wav"
    sfx={SFX}
    note="※ 財務省の資料などをもとにした想像です。"
    late={<Ask from={L('ed', 1) + 60} big={['あなたの', '考えは？']} colors={['#ffffff', '#ffb84a']} />}
    fontText="0123456789,¥合計消費税円所得税法人税兆年金医療介護子育てあなたの考えは？コメント欄で教えて！"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
