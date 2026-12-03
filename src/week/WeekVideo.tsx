import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Stamp} from '../narr/NarrShort';
import {CalendarShot, TrainCarShot, ResortShot, BedShot} from './Shots';

// 「もしも週休3日になったら？」（ナレーションつき・オチB：3日休んだあとの朝がとにかくつらい）
// 数字・事実の確認
//   ・厚生労働省 令和6年就労条件総合調査：「完全週休2日制より休日日数が実質的に多い制度」（月1回以上の週休3日制など）
//     を採用している企業は 1.6%
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも日本中が\n*週休3日*になったら？'],
  c1: ['いま 週休2日より休みの多い会社は\nわずか*1.6%*', '全部の会社で\n*月曜もお休み*に'],
  c2: ['毎週\n*3連休*がやってくる', '観光地は毎週末\n^大型連休なみの大混雑^', 'そのかわり 働く4日間は\n少し長くなるかも'],
  ed: ['そして 3日休んだあとの\n月曜…じゃなくて*火曜の朝*', 'とにかく\n*布団から出られない*'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: L('c1', 1), render: (d) => <TrainCarShot d={d} crowd={1} />},
  {id: 'cal', from: L('c1', 1), to: CH.c2.start, render: (d) => <CalendarShot d={d} redAt={20} />},
  {id: 'mon', from: CH.c2.start, to: L('c2', 1), render: (d) => <TrainCarShot d={d} crowd={0} />},
  {id: 'resort', from: L('c2', 1), to: CH.ed.start, render: (d) => <ResortShot d={d} />},
  {id: 'bed', from: CH.ed.start, to: total, render: (d) => <BedShot d={d} />},
];

const SFX: Sfx[] = [
    {at: 0, file: 'rumble', vol: 0.2, dur: L('c1', 1)},
  {at: L('c1', 1) + 20, file: 'pop', vol: 0.3, dur: 12},
  {at: CH.c2.start, file: 'rumble', vol: 0.12, dur: L('c2', 1) - CH.c2.start},
  {at: L('c2', 1), file: 'ding', vol: 0.3, dur: 25},
  {at: L('c2', 1), file: 'wind', vol: 0.2, dur: CH.ed.start - L('c2', 1)},
  {at: CH.ed.start, file: 'buzz', vol: 0.3, dur: 50},
  {at: CH.ed.start + 90, file: 'buzz', vol: 0.3, dur: 50},
  {at: CH.ed.start + 180, file: 'buzz', vol: 0.3, dur: 50},
  {at: CH.ed.start + 270, file: 'buzz', vol: 0.3, dur: 50},
];

export const WeekVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '日本中が', '*週休3日*になったら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/week/full.wav"
    bgm="bgm/bgm_week.wav"
    sfx={SFX}
    note="※ 厚生労働省の調査などをもとにした想像です。"
    overlay={
      <>
        <NumCard label="週休2日より休みが多い会社" value={1.6} decimals={1} unit="%" sub="厚生労働省 就労条件総合調査（令和6年）" from={CH.c1.start + 10} to={L('c1', 1)} />
        <Stamp text="いまの月曜の朝" from={CH.c1.start} to={L('c1', 1)} />
        <Stamp text="週休3日の月曜" from={CH.c2.start} to={L('c2', 1)} />
        <Stamp text="火曜の朝" from={CH.ed.start + 60} to={total} />
      </>
    }
    fontText="0123456789.%週休2日より休みが多い会社厚生労働省就労条件総合調査令和6年いまの月曜の朝週休3日の月曜火曜の朝4月火水木金土日:"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
