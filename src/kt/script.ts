// 「もしも京都府が無くなったら？」ショート（バージョンA・約45秒）オチC：東京の回の続き「次の首都は…大阪？」
// 数字・事実の確認
//   ・京都府の人口：250万0173人（2025年国勢調査 確定値）
//   ・国宝：京都府 242件／全国 1150件（約2割、2026年10月1日時点・文化庁の都道府県別指定件数）
//   ・京都市の観光客数：5606万人（2024年、京都市観光総合調査）
//   ・文化庁：2023年に京都へ移転
//   ・宇治茶（抹茶）の産地は京都府南部
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*京都府*が', '無くなったら？'],
  top: 'もしも*京都府*が無くなったら？',
};
export const CLOCK_LABEL = '';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：宇宙から見た近畿。京都府の形が赤く光って、消える
  {id: 's0_cold', duration: COLD, captions: []},
  {
    id: 's1_gone',
    duration: 210,
    captions: [
      {from: 8, to: 100, lines: ['ある日、京都府が', '*丸ごと消えた*']},
      {from: 106, to: 210, lines: ['暮らしていた', '*約250万人*とともに']},
    ],
    cards: [{from: 14, to: 202, label: '京都府の人口（2025年国勢調査）', value: 250, unit: '万人'}],
  },
  {
    id: 's2_torii',
    duration: 200,
    captions: [{from: 8, to: 200, lines: ['年に*5600万人*が訪れる', '千本鳥居も']}],
    cards: [{from: 20, to: 192, label: '京都市の観光客（2024年）', value: 5606, unit: '万人'}],
  },
  {
    id: 's3_pagoda',
    duration: 200,
    captions: [
      {from: 8, to: 100, lines: ['日本の国宝の', '*約2割*が京都府に']},
      {from: 106, to: 200, lines: ['お寺も塔も', '*光になって消える*']},
    ],
    cards: [{from: 14, to: 100, label: '京都府の国宝', value: 242, unit: '件', note: '全国 1150件のうち'}],
  },
  {
    id: 's4_tea',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['宇治の抹茶も', '*お店から消える*']}],
  },
  {
    id: 's5_agency',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['2023年に引っ越してきた', '*文化庁*もいっしょに']}],
  },
  {
    id: 's6_end',
    duration: 320,
    captions: [
      {from: 8, to: 110, lines: ['次の首都の候補だった', '*京都*も消えた']},
      {from: 116, to: 200, lines: ['じゃあ、次の首都は…']},
      {from: 206, to: 320, lines: ['*大阪？*']},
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
