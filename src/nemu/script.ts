// 「もしも人類が眠らなくて良くなったら？」台本（バージョンA・約52秒）オチA（結局スマホ）
// 数字の確認
//   ・人は人生の 約3分の1 を眠って過ごす
//   ・日本人の平均睡眠時間：7時間22分（OECD「Gender Data Portal 2021」、加盟国で最も短い）
//   ・80年 × 7時間22分 ÷ 24時間 ≒ 24.6年 → 約25年
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '人類が*眠らなくて*', '良くなったら？'],
  top: 'もしも人類が*眠らなくて*良くなったら？',
};
export const CLOCK_LABEL = '眠らなくなってから';
export const HOOK = ['人生の*3分の1*が、', 'まるごと自由時間に'];

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：深夜3時の交差点が、昼のように人であふれている
  {id: 's0_cold', duration: COLD, captions: []},
  {
    id: 's1_awake',
    duration: 240,
    clock: {value: '1日目'},
    captions: [
      {from: 8, to: 118, lines: ['夜中になっても、', '*まったく眠くならない*']},
      {from: 124, to: 240, lines: ['でも夜に何をすればいいか、', '*わからない*']},
    ],
    cards: [{from: 20, to: 118, label: '日本人の平均睡眠時間', text: '7時間22分', note: 'OECDの調査で 加盟国最短'}],
  },
  {
    id: 's2_train',
    duration: 240,
    clock: {value: '1週間'},
    captions: [{from: 8, to: 240, lines: ['深夜3時の電車が、', '*満員*']}],
  },
  {
    id: 's3_work',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 118, lines: ['会社が言い出した。', '「*1日16時間*、働けるよね？」']},
      {from: 124, to: 240, lines: ['自由な時間が増えた、', '*はずなのに…*']},
    ],
  },
  {
    id: 's4_shop',
    duration: 240,
    clock: {value: '3か月'},
    captions: [{from: 8, to: 240, lines: ['布団も枕も売れなくなり、', '寝具売り場は*ゲーム売り場*に']}],
  },
  {
    id: 's5_life',
    duration: 240,
    clock: {value: '1年'},
    captions: [{from: 8, to: 240, lines: ['人生が、*約25年*', 'のびたのと同じ']}],
    cards: [{from: 40, to: 240, label: '80年生きると、眠っていた時間は', text: '約25年'}],
  },
  {
    id: 's6_end',
    duration: 300,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 140, lines: ['増えた25年で、', '人類がしていたのは――']},
      {from: 150, to: 300, lines: ['*ずっとスマホ*']},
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
export const DISCLAIMER = '※ 睡眠時間は OECD の調査（2021年）より。';
