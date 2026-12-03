import React from 'react';
import TLJ from './timeline.json';
import {NarrShort, Shot, Sfx, TL, helpers, NumCard, Stamp} from '../narr/NarrShort';
import {PlatformShot, AirportShot, EkibenShot, OnlineShot} from './Shots';

// 「もしも日本中の新幹線が止まったら？」（ナレーションつき・オチB：出張がなくなり、会議はオンラインに）
// 数字・事実の確認
//   ・JR東海：2024年末〜2025年始（12/27〜1/5）の新幹線利用 412万人、1日平均 約41万2千人（過去最高）
const tl = TLJ as TL;
const {CH, L, total} = helpers(tl);
export const TOTAL = total;

const CAPS: Record<string, string[]> = {
  op: ['もしも日本中の\n*新幹線*が止まったら？'],
  c1: ['東海道新幹線だけで\n年末年始は*1日 約41万人*', '出張、帰省、旅行', 'その足が\n^すべて止まる^'],
  c2: ['東京〜大阪は\n飛行機と高速バスに*殺到*', '空港のカウンターには\n*長い行列*', '駅弁屋さんも\nすっかり静かに'],
  ed: ['そして会社は\n気づいてしまう', 'その出張\n*本当に必要だった？*', '東京にいても\n大阪の会議に出られる', '会議はぜんぶ\n*オンライン*に'],
};

const SHOTS: Shot[] = [
  {id: 'hook', from: 0, to: CH.c1.start, render: (d) => <PlatformShot d={d} stopAt={20} />},
  {id: 'busy', from: CH.c1.start, to: L('c1', 2), render: (d) => <PlatformShot d={d} stopAt={99999} />},
  {id: 'stop', from: L('c1', 2), to: CH.c2.start, render: (d) => <PlatformShot d={d} stopAt={0} />},
  {id: 'air', from: CH.c2.start, to: L('c2', 2), render: (d) => <AirportShot d={d} />},
  {id: 'eki', from: L('c2', 2), to: CH.ed.start, render: (d) => <EkibenShot d={d} />},
  {id: 'online', from: CH.ed.start, to: total, render: (d) => <OnlineShot d={d} />},
];

const SFX: Sfx[] = [
  {at: 10, file: 'whoosh', vol: 0.35, dur: 30},
  {at: 20, file: 'buzz', vol: 0.3, dur: 25},
  {at: L('c1', 2), file: 'buzz', vol: 0.3, dur: 25},
  {at: CH.c2.start, file: 'rumble', vol: 0.15, dur: 200},
  {at: L('c2', 2) + 20, file: 'wind', vol: 0.15, dur: 80},
  {at: CH.ed.start + 10, file: 'ding', vol: 0.25, dur: 25},
  {at: L('ed', 3), file: 'pop', vol: 0.3, dur: 12},
  {at: L('ed', 3) + 14, file: 'pop', vol: 0.25, dur: 12},
];

export const ShinVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <NarrShort
    tl={tl}
    caps={CAPS}
    shots={SHOTS}
    title={['もしも', '日本中の*新幹線*が', '止まったら？']}
    titleTo={CH.c1.start - 4}
    narr="narr/shin/full.wav"
    bgm="bgm/bgm_shin.wav"
    sfx={SFX}
    note="※ JR東海の発表などをもとにした想像です。"
    overlay={
      <>
        <NumCard label="新幹線の利用（2024年末〜25年始・1日平均）" prefix="約" value={41} unit="万人" sub="JR東海" from={CH.c1.start + 10} to={L('c1', 2)} />
        <Stamp text="東京駅" from={L('c1', 2)} to={CH.c2.start} />
      </>
    }
    fontText="0123456789新幹線の利用2024年末〜25年始・1日平均約万人JR東海東京駅運転見合わせのぞみひかりこだま号新大阪名古屋静岡番線国内線出発幕の内牛めしうなぎしゅうまい駅弁"
    withSfx={withSfx}
    withBgm={withBgm}
  />
);
