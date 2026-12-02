// 「もしも四国が無くなったら？」ショート（約45秒）オチC：うどんはどこから？
// 数字・事実の確認
//   ・四国4県の人口（2025年国勢調査）：徳島 67万5489人、香川 90万6828人、愛媛 126万88人、高知 約64万3千人（国の速報）
//     → 合計 約348万5千人 ≒ 約349万人
//   ・本州と四国を結ぶ橋：明石海峡大橋〜大鳴門橋、瀬戸大橋（鉄道と道路の2階建て）、しまなみ海道
//   ・鳴門の渦潮：鳴門海峡（四国と淡路島のあいだ）の速い潮の流れでできる → 四国が消えると海峡がなくなり、渦もできなくなる
//   ・阿波踊り（徳島）、道後温泉（愛媛・松山。3000年の歴史ともいわれる）
//   ・高松市の「生うどん・そば」への1世帯あたり年間支出 6582円で全国1位（2024年 家計調査）
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*四国*が', '無くなったら？'],
  top: 'もしも*四国*が無くなったら？',
};
export const CLOCK_LABEL = '';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  {id: 's0_cold', duration: COLD, captions: []},
  {
    id: 's1_gone',
    duration: 210,
    captions: [
      {from: 8, to: 100, lines: ['ある日、四国が', '*丸ごと消えた*']},
      {from: 106, to: 210, lines: ['4つの県と', '*約349万人*とともに']},
    ],
    cards: [{from: 14, to: 202, label: '四国4県の人口（2025年国勢調査）', value: 349, unit: '万人'}],
  },
  {
    id: 's2_seto',
    duration: 220,
    captions: [
      {from: 8, to: 104, lines: ['本州と四国をつなぐ', '*瀬戸大橋*も']},
      {from: 110, to: 220, lines: ['四国側から', '^海へ落ちる^']},
    ],
  },
  {
    id: 's3_naruto',
    duration: 190,
    captions: [
      {from: 8, to: 96, lines: ['海峡が消えて', '*鳴門の渦潮*も']},
      {from: 100, to: 190, lines: ['ゆっくり', '*ほどけていく*']},
    ],
  },
  {
    id: 's4_awa',
    duration: 190,
    captions: [{from: 8, to: 190, lines: ['夏の*阿波踊り*も', '提灯がひとつずつ消える']}],
  },
  {
    id: 's5_dogo',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['3000年の歴史ともいわれる', '*道後温泉*も湯気の中へ']}],
  },
  {
    id: 's6_udon',
    duration: 330,
    captions: [
      {from: 8, to: 110, lines: ['そのころ', '東京のうどん屋さん']},
      {from: 116, to: 210, lines: ['^「讃岐」^の文字が', '消えた']},
      {from: 216, to: 330, lines: ['これは…', '*何うどん？*']},
    ],
    cards: [{from: 14, to: 104, label: '「生うどん・そば」への支出（1世帯・年間）', value: 6582, unit: '円', note: '高松市が全国1位（2024年 家計調査）'}],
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
