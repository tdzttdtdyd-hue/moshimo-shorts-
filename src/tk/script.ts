// 「もしも東京都が無くなったら？」ショート（バージョンA・約48秒）オチC：次の首都は…京都？
// 数字・事実の確認
//   ・東京都の推計人口：1427万6882人（2025年12月1日、東京都）→ 日本の人口の約9人に1人
//   ・都内総生産（名目）：全国の21.2%（2022年度、東京都「都民経済計算」）
//   ・国会議事堂・首相官邸・最高裁判所は、いずれも千代田区
//   ・日本の最南端「沖ノ鳥島」、最東端「南鳥島」は、どちらも東京都小笠原村
//   ・「首都は東京」と明記した法律はない（首都建設法は1956年廃止、首都圏整備法も首都を定めていない）
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*東京都*が', '無くなったら？'],
  top: 'もしも*東京都*が無くなったら？',
};
export const CLOCK_LABEL = '';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：夜の日本。いちばん明るい東京の灯りが赤く光って、消える
  {id: 's0_cold', duration: COLD, captions: []},
  {
    id: 's1_gone',
    duration: 200,
    captions: [
      {from: 8, to: 96, lines: ['ある日、東京都が', '*丸ごと消えた*']},
      {from: 102, to: 200, lines: ['日本人の', '*約9人に1人*がいなくなる']},
    ],
    cards: [{from: 14, to: 192, label: '東京都の人口（2025年12月）', value: 1428, unit: '万人'}],
  },
  {
    id: 's2_gov',
    duration: 230,
    captions: [
      {from: 8, to: 116, lines: ['国会も、首相官邸も、最高裁も', 'ぜんぶ*千代田区*']},
      {from: 122, to: 230, lines: ['国の中心が', '*まとめて消える*']},
    ],
  },
  {
    id: 's3_money',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['日本で生み出される', 'お金の*約2割*も']}],
    cards: [{from: 16, to: 162, label: '都内総生産の全国シェア', text: '21.2%', note: '2022年度・名目'}],
  },
  {
    id: 's4_train',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['東京駅も羽田空港も', '^行き先から消える^']}],
  },
  {
    id: 's5_islands',
    duration: 230,
    captions: [
      {from: 8, to: 120, lines: ['日本の最南端と最東端も', 'じつは*東京都*']},
      {from: 126, to: 230, lines: ['日本の地図が', '*ひとまわり小さくなる*']},
    ],
  },
  {
    id: 's6_end',
    duration: 320,
    captions: [
      {from: 8, to: 110, lines: ['首都を決めた法律は', '*じつは無い*']},
      {from: 116, to: 200, lines: ['じゃあ、次の首都は…']},
      {from: 206, to: 320, lines: ['*京都？*']},
    ],
  },
];

export const TOTAL_FRAMES = SCENES.reduce((a, s) => a + s.duration, 0);
export const sceneStart = (id: string) => {
  let t = 0;
  for (const s of SCENES) {
    if (s.id === id) return t;
    t += s.duration;
  }
  throw new Error(id);
};
export const DISCLAIMER = '※ 統計をもとにした想像です。';
