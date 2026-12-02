// 「もしも降雪量が2倍になったら？」ショート（約37秒）オチA：家が2階まで埋まり、2階の窓から出勤
// 数字・事実の確認
//   ・豪雪地帯は国土の約51%（国土交通省）
//   ・青森市の年間の累積降雪量 平年 約5.6m（青森市資料：平年値 556〜566cm）→ 2倍で 約11m
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*降雪量*が', '2倍になったら？'],
  top: 'もしも*降雪量*が2倍になったら？',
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
    id: 's1_town',
    duration: 210,
    captions: [
      {from: 8, to: 104, lines: ['雪の多い地域は', '*日本の約半分*']},
      {from: 110, to: 210, lines: ['そこに降る雪が', '*2倍*に']},
    ],
    cards: [{from: 14, to: 200, label: '豪雪地帯（国土に占める割合）', prefix: '約', value: 51, unit: '%'}],
  },
  {
    id: 's2_roof',
    duration: 220,
    captions: [{from: 8, to: 220, lines: ['屋根の雪下ろしは', '*2倍の回数*に']}],
    cards: [{from: 14, to: 212, label: '青森市の年間降雪量（平年 約5.6m）', prefix: '約', value: 11, unit: 'm', note: '2倍になると'}],
  },
  {
    id: 's3_wall',
    duration: 220,
    captions: [{from: 8, to: 220, lines: ['道は', '*雪の壁の谷間*に']}],
  },
  {
    id: 's4_window',
    duration: 380,
    captions: [
      {from: 8, to: 120, lines: ['そして ある朝', '1階は^雪の下^']},
      {from: 126, to: 250, lines: ['玄関から出られない']},
      {from: 256, to: 380, lines: ['出勤は…', '*2階の窓から*']},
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
