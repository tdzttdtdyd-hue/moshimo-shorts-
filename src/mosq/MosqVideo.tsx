import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Ask} from '../narr/NarrShort';
import {PreloadEarth} from '../jiten/RealEarth';
import {SummerRoomShot, MalariaShot, PondShot, LastOneShot} from './Shots';

// 「もしも地球から蚊が消えたら？」（ナレーションつき・オチB：生き物のつながり → 本当にいなくていい？）
// 数字・事実の確認
//   ・WHO World malaria report 2024：2023年のマラリアによる死亡 推計 59万7千人（約95%がアフリカ）
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも地球から\n*蚊*が消えたら？'],
  c1: ['夏の夜 ぷーんという音に\nもう起こされない', 'かゆいのとも\n*さよなら*'],
  c2: ['それだけじゃない', '蚊が運ぶマラリアで\n毎年*約60万人*が亡くなる', 'その多くが\n*救われる*かもしれない'],
  c3: ['でも 蚊の幼虫を\n食べていた*魚*', '蚊柱をつかまえていた\n*ツバメ*や*カエル*', '生き物たちの食べ物が\n^ひとつ減る^'],
  ed: ['もし最後の1匹が\n手にとまったら…', 'あなたは\n*たたく？*'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <SummerRoomShot d={d} />},
  {id: 'room', from: CH.c1.start, to: CH.c2.start, render: (d) => <SummerRoomShot d={d} gone={0} />},
  {id: 'map', from: CH.c2.start, to: CH.c3.start, render: (d) => <MalariaShot d={d} />},
  {id: 'pond', from: CH.c3.start, to: L('c3', 2), render: (d) => <PondShot d={d} empty={0} />},
  {id: 'pond2', from: L('c3', 2), to: CH.ed.start, render: (d) => <PondShot d={d} empty={1} />},
  {id: 'last', from: CH.ed.start, to: total, render: (d) => <LastOneShot d={d} />},
];

const SFX: Sfx[] = [
  {at: 0, file: 'buzz', vol: 0.25, dur: 60},
  {at: CH.c1.start, file: 'buzz', vol: 0.2, dur: 60},
  {at: L('c1', 1), file: 'pop', vol: 0.3, dur: 12},
  {at: L('c2', 1), file: 'rumble', vol: 0.15, dur: 140},
  {at: CH.c3.start, file: 'wind', vol: 0.15, dur: CH.ed.start - CH.c3.start},
  {at: CH.ed.start, file: 'buzz', vol: 0.2, dur: 70},
  {at: L('ed', 1) + 10, file: 'ding', vol: 0.3, dur: 25},
];

export const MosqVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <>
  <PreloadEarth />
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '地球から', '*蚊*が消えたら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/mosq/full.wav"
    bgm="bgm/bgm_mosq.wav"
    sfx={SFX}
    note="※ WHOの資料などをもとにした想像です。"
    overlay={<NumCard label="マラリアで亡くなる人（世界・2023年）" prefix="約" value={60} unit="万人" sub="WHO 世界マラリア報告書 2024" from={L('c2', 1) + 10} to={CH.c3.start} />}
    late={<Ask from={L('ed', 1) + 50} big={['たたく？', 'にがす？']} colors={['#ff8a6a', '#7ad8ff']} />}
    fontText="0123456789マラリアで亡くなる人世界・2023年約万人WHO世界マラリア報告書たたく？にがす？コメント欄で教えて！"
    withSfx={withSfx}
    withBgm={withBgm}
  />
  </>
);
