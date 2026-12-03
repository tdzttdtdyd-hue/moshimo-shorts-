import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Stamp} from '../narr/NarrShort';
import {BearShot, SleepTownShot, FamilySleepShot, SpringDoorShot} from './Shots';

// 「もしも人間が冬眠できたら？」（ナレーションつき・オチB：春、冬のあいだの宅配便が山積み）
// 数字・事実の確認
//   ・アメリカクロクマの冬眠の研究：冬眠中は食べず飲まず、心拍は1分間に55回から最低9回まで下がった
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも人間が\n*冬眠*できたら？'],
  c1: ['クマは冬のあいだ\n*何も食べずに*眠り続ける', '心臓の動きは 1分間に\n*わずか9回*ほどまで下がる'],
  c2: ['12月 人間も\nいっせいに*眠りにつく*', '雪の町は\nしんと静まりかえる', '暖房も 食事も\nいらない', '電気代も食費も\n*3か月分うく*'],
  ed: ['そして*春*', '目をさまして\n玄関をあけると…', '冬のあいだの*宅配便*が\n^山のように^'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c2.start, render: (d) => <BearShot d={d} />},
  {id: 'town', from: CH.c2.start, to: L('c2', 2), render: (d) => <SleepTownShot d={d} />},
  {id: 'family', from: L('c2', 2), to: CH.ed.start, render: (d) => <FamilySleepShot d={d} />},
  {id: 'spring', from: CH.ed.start, to: total, render: (d) => <SpringDoorShot d={d} openAt={L('ed', 1) - CH.ed.start + 20} />},
];

const SFX: Sfx[] = [
  {at: 0, file: 'wind', vol: 0.25, dur: CH.c2.start},
  {at: L('c1', 1) + 30, file: 'hit', vol: 0.15, dur: 10},
  {at: L('c1', 1) + 70, file: 'hit', vol: 0.15, dur: 10},
  {at: CH.c2.start, file: 'wind', vol: 0.2, dur: CH.ed.start - CH.c2.start},
  {at: L('c2', 3) + 20, file: 'coins', vol: 0.25, dur: 40},
  {at: CH.ed.start, file: 'ding', vol: 0.3, dur: 25},
  {at: L('ed', 1) + 20, file: 'whoosh', vol: 0.3, dur: 25},
  {at: L('ed', 2) + 10, file: 'hit', vol: 0.3, dur: 12},
  {at: L('ed', 2) + 18, file: 'hit', vol: 0.25, dur: 12},
];

export const HiberVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '人間が', '*冬眠*できたら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/hiber/full.wav"
    bgm="bgm/bgm_hiber.wav"
    sfx={SFX}
    note="※ クマの冬眠の研究などをもとにした想像です。"
    overlay={
      <>
        <NumCard label="冬眠中のクマの心拍（1分間）" value={9} unit="回" sub="ふだんは約55回（アメリカクロクマの研究）" from={L('c1', 1) + 10} to={CH.c2.start} />
        <Stamp text="12月" from={CH.c2.start} to={CH.ed.start} />
        <Stamp text="3月" from={CH.ed.start} to={total} color="#ff9ac8" />
      </>
    }
    fontText="0123456789冬眠中のクマの心拍1分間回ふだんは約55回アメリカクロクマの研究12月3月Z"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
