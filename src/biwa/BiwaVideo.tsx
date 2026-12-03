import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Ask} from '../narr/NarrShort';
import {LakeShot, TapShot, DigShot} from './Lake';

// 「もしも琵琶湖が干上がったら？」（ナレーションつき・オチB：湖の底で発掘ブーム）
// 数字・事実の確認（滋賀県）
//   ・琵琶湖の面積 669.26km²、滋賀県の面積の約6分の1。日本一大きな湖
//   ・貯水量 約275億m³、近畿 約1,450万人の水道の水源
//   ・湖の底には、昔の村の跡や土器・丸木舟などの「湖底遺跡」が残っている
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも明日\n*琵琶湖*が干上がったら？'],
  c1: ['滋賀県の*約6分の1*をしめる\n日本一大きな湖', '近畿の*約1,450万人*の\n水道を支えている'],
  c2: ['京都や大阪の蛇口からも\n^水が出なくなる^かも', 'そして湖の底から\n姿を現すのは…', '沈んでいた\n*土器*や*丸木舟*'],
  ed: ['干上がった湖の底は\n*一大発掘現場*に', '日本中から\n宝さがしの人が集まる', 'あなたなら\n*何を掘り当てる？*'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <LakeShot d={d} cam="high" level0={1} level1={0.55} />},
  {id: 'full', from: CH.c1.start, to: L('c1', 1), render: (d) => <LakeShot d={d} cam="high" level0={1} level1={1} />},
  {id: 'shore', from: L('c1', 1), to: CH.c2.start, render: (d) => <LakeShot d={d} cam="shore" level0={1} level1={0.8} />},
  {id: 'tap', from: CH.c2.start, to: L('c2', 1), render: (d) => <TapShot d={d} stopAt={60} />},
  {id: 'drain', from: L('c2', 1), to: L('c2', 2), render: (d) => <LakeShot d={d} cam="high" level0={0.6} level1={0} />},
  {id: 'bed', from: L('c2', 2), to: CH.ed.start, render: (d) => <LakeShot d={d} cam="bed" level0={0} level1={0} />},
  {id: 'dig', from: CH.ed.start, to: total, render: (d) => <DigShot d={d} />},
];

const SFX: Sfx[] = [
  {at: 0, file: 'whoosh', vol: 0.35, dur: 30},
  {at: 20, file: 'rumble', vol: 0.25, dur: 90},
  {at: L('c1', 1) + 30, file: 'ding', vol: 0.25, dur: 25},
  {at: CH.c2.start + 60, file: 'pop', vol: 0.3, dur: 12},
  {at: L('c2', 1), file: 'rumble', vol: 0.3, dur: 90},
  {at: L('c2', 2) + 10, file: 'glass', vol: 0.3, dur: 30},
  {at: CH.ed.start + 20, file: 'hit', vol: 0.2, dur: 10},
  {at: CH.ed.start + 40, file: 'hit', vol: 0.2, dur: 10},
  {at: CH.ed.start + 60, file: 'hit', vol: 0.2, dur: 10},
  {at: L('ed', 2) + 10, file: 'ding', vol: 0.3, dur: 25},
];

export const BiwaVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '*琵琶湖*が', '干上がったら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/biwa/full.wav"
    bgm="bgm/bgm_biwa.wav"
    sfx={SFX}
    note="※ 滋賀県の資料などをもとにした想像です。"
    overlay={
      <>
        <NumCard label="琵琶湖の水を使う人（近畿）" prefix="約" value={1450} unit="万人" sub="滋賀県" from={L('c1', 1) + 10} to={CH.c2.start} />
      </>
    }
    late={<Ask from={L('ed', 2) + 30} big={['コメントで', '予想して！']} colors={['#ffffff', '#ffb84a']} tag="" dim={false} />}
    fontText="0123456789,琵琶湖の水を使う人近畿約万人滋賀県コメントで予想して！"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
