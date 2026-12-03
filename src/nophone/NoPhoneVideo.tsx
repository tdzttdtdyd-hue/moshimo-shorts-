import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard} from '../narr/NarrShort';
import {TrainShot, LostShot, PayphoneShot, DinnerShot} from './Shots';

// 「もしも世界中からスマホが消えたら？」（ナレーションつき・オチB：家族の会話が増え、夕ごはんが長くなる）
// 数字・事実の確認
//   ・総務省 令和6年通信利用動向調査：個人のスマートフォン保有率 80.5%
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも世界中から\n*スマホ*が消えたら？'],
  c1: ['いま 日本人の\n*8割*がスマホを持っている', '通勤電車で それが\n^一瞬で消える^', 'みんな顔を上げて\n窓の外を見る'],
  c2: ['地図アプリがなく\n*道に迷う人*が続出', '家族の電話番号を\n*だれも覚えていない*', '公衆電話には\n*長い行列*'],
  ed: ['でも 夕ごはんの\n食卓では…', 'スマホを見ていた家族が\n*顔を見て話しはじめる*', 'いつのまにか\n*夕ごはんが長くなっていた*'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: L('c1', 1), render: (d) => <TrainShot d={d} goneAt={99999} />},
  {id: 'gone', from: L('c1', 1), to: CH.c2.start, render: (d) => <TrainShot d={d} goneAt={30} />},
  {id: 'lost', from: CH.c2.start, to: L('c2', 2), render: (d) => <LostShot d={d} />},
  {id: 'pay', from: L('c2', 2), to: CH.ed.start, render: (d) => <PayphoneShot d={d} />},
  {id: 'before', from: CH.ed.start, to: L('ed', 1), render: (d) => <DinnerShot d={d} withPhones />},
  {id: 'after', from: L('ed', 1), to: total, render: (d) => <DinnerShot d={d} withPhones={false} />},
];

const SFX: Sfx[] = [
  {at: 0, file: 'rumble', vol: 0.15, dur: CH.c2.start},
  {at: L('c1', 1) + 30, file: 'whoosh', vol: 0.35, dur: 25},
  {at: L('c1', 1) + 32, file: 'pop', vol: 0.3, dur: 12},
  {at: CH.c2.start, file: 'wind', vol: 0.12, dur: CH.ed.start - CH.c2.start},
  {at: L('c2', 2) + 10, file: 'ding', vol: 0.25, dur: 25},
  {at: L('ed', 1), file: 'glass', vol: 0.25, dur: 30},
  {at: L('ed', 2) + 30, file: 'ding', vol: 0.3, dur: 25},
];

export const NoPhoneVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '世界中から', '*スマホ*が消えたら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/nophone/full.wav"
    bgm="bgm/bgm_nophone.wav"
    sfx={SFX}
    note="※ 総務省の調査などをもとにした想像です。"
    overlay={<NumCard label="スマホを持っている人（個人）" value={80.5} decimals={1} unit="%" sub="総務省 通信利用動向調査（令和6年）" from={CH.c1.start + 10} to={L('c1', 1)} />}
    fontText="0123456789.%スマホを持っている人個人総務省通信利用動向調査令和6年"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
