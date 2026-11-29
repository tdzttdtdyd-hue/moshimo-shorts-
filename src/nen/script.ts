// 「もしも頭の上に年収が表示される世界だったら？」台本（バージョンA・約55秒）オチA
// 数字の確認
//   ・日本の平均給与：約460万円（国税庁「令和5年分 民間給与実態統計調査」）
//   ・ほかの金額は、登場人物ごとの架空の数字
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '頭の上に*年収*が', '表示される世界だったら？'],
  top: 'もしも頭の上に*年収*が表示される世界だったら？',
};
export const CLOCK_LABEL = '表示されてから';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：スクランブル交差点。全員の頭の上に年収、ひとりだけ金色の「2億円」
  {id: 'n0_cold', duration: COLD, captions: []},
  {
    id: 'n1_train',
    duration: 240,
    clock: {value: '1日目'},
    captions: [{from: 8, to: 240, lines: ['満員電車でも、', 'みんな*頭の上*を見ている']}],
    cards: [{from: 40, to: 150, label: '日本の平均年収', text: '約460万円', note: '国税庁の調査（2023年）'}],
  },
  {
    id: 'n2_party',
    duration: 240,
    clock: {value: '1週間'},
    captions: [
      {from: 8, to: 100, lines: ['婚活パーティーでは、', '顔より先に*頭の上*']},
      {from: 106, to: 240, lines: ['*1,200万円*の人に、', '人が集まる']},
    ],
  },
  {
    id: 'n3_office',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 116, lines: ['新人が*副業*で、', '部長より稼いでいる']},
      {from: 122, to: 240, lines: ['会議室が、', '*なんだか気まずい*']},
    ],
  },
  {
    id: 'n4_reunion',
    duration: 240,
    clock: {value: '3か月'},
    captions: [{from: 8, to: 240, lines: ['同窓会では、', '*昔と立場が逆転*']}],
  },
  {
    id: 'n5_hat',
    duration: 240,
    clock: {value: '半年'},
    captions: [{from: 8, to: 240, lines: ['数字を隠したくて、', '*帽子が爆売れ*']}],
  },
  {
    id: 'n6_baby',
    duration: 330,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 110, lines: ['生まれたばかりの赤ちゃん。', '頭の上は *0円*']},
      {from: 116, to: 210, lines: ['それでも、みんな', '*いちばんの笑顔*']},
      {from: 216, to: 330, lines: ['人の価値は、', '*数字じゃ測れない*']},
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
export const DISCLAIMER = '※ フィクションです。平均年収は国税庁の調査より。';
