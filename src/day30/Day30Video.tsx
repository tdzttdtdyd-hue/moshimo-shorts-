import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Stamp} from '../narr/NarrShort';
import {SpinShot, ClockShot, NightShot, TimetableShot, BirthdayShot} from './Shots';

// 「もしも1日が30時間になったら？」（ナレーションつき・オチC：1年が約292日になり、誕生日が早く来る）
// 計算
//   ・地球が太陽のまわりを1周する時間（1年）は変わらないとする：365日 × 24時間 = 8,760時間
//   ・8,760時間 ÷ 30時間 = 292日
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも1日が\n*30時間*になったら？'],
  c1: ['地球の自転が\n*ゆっくり*になる', '時計の文字盤に\n*25〜30*の数字が増える'],
  c2: ['夜は長くなり\n夜中の3時を過ぎても*まだ暗い*', '学校は\n*10時間目*まであるかも'],
  ed: ['でも 1年の長さは\n変わらない', '1年は365日から\n*およそ292日*に', '誕生日もお正月も\n*少し早くやってくる*'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <ClockShot d={d} switchAt={60} />},
  {id: 'spin', from: CH.c1.start, to: L('c1', 1), render: (d) => <SpinShot d={d} />},
  {id: 'clock', from: L('c1', 1), to: CH.c2.start, render: (d) => <ClockShot d={d} switchAt={20} />},
  {id: 'night', from: CH.c2.start, to: L('c2', 1), render: (d) => <NightShot d={d} />},
  {id: 'school', from: L('c2', 1), to: CH.ed.start, render: (d) => <TimetableShot d={d} />},
  {id: 'cake', from: CH.ed.start, to: total, render: (d) => <BirthdayShot d={d} />},
];

const SFX: Sfx[] = [
  {at: 60, file: 'whoosh', vol: 0.3, dur: 25},
  {at: CH.c1.start, file: 'rumble', vol: 0.2, dur: 70},
  {at: L('c1', 1) + 20, file: 'whoosh', vol: 0.3, dur: 25},
  {at: CH.c2.start, file: 'wind', vol: 0.15, dur: L('c2', 1) - CH.c2.start},
  {at: L('c2', 1) + 10, file: 'ding', vol: 0.25, dur: 25},
  {at: L('ed', 1) + 20, file: 'coin', vol: 0.25, dur: 25},
  {at: L('ed', 2) + 20, file: 'pop', vol: 0.3, dur: 12},
  {at: L('ed', 2) + 30, file: 'pop', vol: 0.25, dur: 12},
];

export const Day30Video: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '1日が', '*30時間*になったら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/day30/full.wav"
    bgm="bgm/bgm_day30.wav"
    sfx={SFX}
    note="※ 1年の長さ（8,760時間）は変わらないとした計算です。"
    overlay={
      <>
        <NumCard label="1年の日数（8,760時間 ÷ 30時間）" prefix="約" value={292} unit="日" sub="いまは365日" from={L('ed', 1) + 10} to={L('ed', 2)} />
        <Stamp text="午前3時" from={CH.c2.start} to={L('c2', 1)} />
      </>
    }
    fontText="0123456789,÷1年の日数時間約日いまは365日午前3時月火水木金国語算数理科社会英語体育音楽図工書写道徳"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
