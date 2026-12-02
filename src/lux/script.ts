// 「もしも高級車を買ったら？」ショート（約46秒）いいところ（長距離が楽・煽られにくいとも言われる）→ 気になるところ → オチA：機械式駐車場に入らない
// 数字・事実の確認
//   ・自動車税（種別割）：自家用乗用車 4.5L超6.0L以下は年 87,000円（2019年10月1日以降に初めて登録した車、総務省）
//   ・機械式駐車場は全幅1,850mm以下の制限が多い（記事・駐車場メーカー資料。駐車場ごとに異なる）
//   ・「煽られにくい」ははっきりした統計がないため「とも言われる」と表現する
//   ・動画の車は全幅 約1,950mm の大型セダンとして描く（特定の車種ではない）
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*高級車*を', '買ったら？'],
  top: 'もしも*高級車*を買ったら？',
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
    id: 's1_showroom',
    duration: 150,
    captions: [{from: 8, to: 150, lines: ['ついに', '夢の*高級車*を買った']}],
  },
  {
    id: 's2_cruise',
    duration: 220,
    captions: [
      {from: 8, to: 104, lines: ['~いいところ~', '静かで揺れが少ない']},
      {from: 110, to: 220, lines: ['*長距離の移動*も', 'つかれにくい']},
    ],
  },
  {
    id: 's3_tailgate',
    duration: 200,
    captions: [
      {from: 8, to: 96, lines: ['大きくて堂々とした車は', '後ろから詰められても…']},
      {from: 100, to: 200, lines: ['*煽られにくい*', 'とも言われる']},
    ],
  },
  {
    id: 's4_drive',
    duration: 240,
    captions: [
      {from: 8, to: 110, lines: ['^気になるところ^', '本当の出費はここから']},
      {from: 116, to: 240, lines: ['大きなエンジンは', '*税金*も大きい']},
    ],
    cards: [{from: 120, to: 232, label: '自動車税（4.5L超〜6.0L以下）', value: 87000, unit: '円/年', note: '2019年10月以降に登録した自家用車'}],
  },
  {
    id: 's5_gas',
    duration: 190,
    captions: [{from: 8, to: 190, lines: ['ガソリンは*ハイオク*', '保険もタイヤも高い']}],
  },
  {
    id: 's6_parking',
    duration: 380,
    captions: [
      {from: 8, to: 110, lines: ['そして最後の関門', '*マンションの駐車場*']},
      {from: 116, to: 240, lines: ['入口は車幅', '*1,850mm*まで']},
      {from: 246, to: 380, lines: ['この車…', '^入らない^']},
    ],
    cards: [{from: 120, to: 236, label: 'この車の全幅', prefix: '約', value: 1950, unit: 'mm', note: '機械式駐車場は1,850mmまでが多い'}],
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
export const DISCLAIMER = '※ 資料をもとにした想像です。';
