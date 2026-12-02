// 「もしも50人で無人島に取り残されたら？」ショート（約44秒）オチA：30日後、島に「村」ができる → 帰る？残る？
// 事実の確認
//   ・人が水を飲まずにいられるのは、ふつう約3日（「3の法則」：空気3分・水3日・食べ物3週間）
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*50人*で', '無人島に取り残されたら？'],
  top: 'もしも*50人*で無人島に取り残されたら？',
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
    id: 's1_arrive',
    duration: 190,
    clock: {value: '1日目'},
    captions: [
      {from: 8, to: 96, lines: ['船が難破して', '*50人*が無人島に']},
      {from: 100, to: 190, lines: ['助けが来るのは', '^いつかわからない^']},
    ],
  },
  {
    id: 's2_water',
    duration: 230,
    clock: {value: '2日目'},
    captions: [
      {from: 8, to: 110, lines: ['まず足りなくなるのは', '^水^']},
      {from: 116, to: 230, lines: ['雨水をためる', '*しくみ*をみんなで作る']},
    ],
    cards: [{from: 14, to: 108, label: '人が水なしで生きられるのは', prefix: '約', value: 3, unit: '日'}],
  },
  {
    id: 's3_work',
    duration: 210,
    clock: {value: '7日目'},
    captions: [{from: 8, to: 210, lines: ['50人いれば', '*仕事を分けられる*']}],
  },
  {
    id: 's4_village',
    duration: 220,
    clock: {value: '30日目'},
    captions: [{from: 8, to: 220, lines: ['30日後、島に', '*村*ができていた']}],
  },
  {
    id: 's5_rescue',
    duration: 340,
    clock: {value: '31日目'},
    captions: [
      {from: 8, to: 110, lines: ['ついに', '*救助のヘリ*が来た']},
      {from: 116, to: 220, lines: ['でも', '手を振らない人も…']},
      {from: 226, to: 340, lines: ['あなたは', '*帰る？残る？*']},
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
