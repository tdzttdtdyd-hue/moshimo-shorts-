// 「もしも日本が社会主義になったら？」ショート（約39秒）オチB：給料はみんな同じ…じゃあ、誰が残業する？
// 中盤にオチA（いいところ・気になるところの両方）を入れる。特定の国や政党の主張ではなく、考え方の一例として描く
//   ・社会主義：工場や会社などを社会（国）が持ち、計画にそって作って分ける考え方（いろいろな形がある）
//   ・いいところの例：格差が小さくなる、医療や教育を国が支える
//   ・気になるところの例：値段や品ぞろえを国が決める → 選べるものが少ない、行列
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '日本が*社会主義*に', 'なったら？'],
  top: 'もしも日本が*社会主義*になったら？',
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
    id: 's1_system',
    duration: 200,
    captions: [
      {from: 8, to: 100, lines: ['工場や会社を', '*国*が持ち']},
      {from: 104, to: 200, lines: ['*計画どおり*に作って', 'みんなに分ける']},
    ],
  },
  {
    id: 's2_good',
    duration: 230,
    captions: [
      {from: 8, to: 110, lines: ['~いいところ~', '*格差*が小さくなる']},
      {from: 116, to: 230, lines: ['医療や教育を', '*国が支える*']},
    ],
  },
  {
    id: 's3_bad',
    duration: 260,
    captions: [
      {from: 8, to: 120, lines: ['^気になるところ^', '値段も品ぞろえも*国が決める*']},
      {from: 126, to: 260, lines: ['コンビニのおにぎりは', '^1種類^']},
    ],
  },
  {
    id: 's4_end',
    duration: 400,
    captions: [
      {from: 8, to: 120, lines: ['そして給料は', '*みんな同じ*']},
      {from: 126, to: 250, lines: ['がんばっても', 'がんばらなくても同じなら…']},
      {from: 256, to: 400, lines: ['じゃあ…', '*誰が残業する？*']},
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
export const DISCLAIMER = '※ 考え方の一例をもとにした想像です。';
