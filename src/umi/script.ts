// 「もしも海の水が全部消えたら？」台本（バージョンA・作り込み版・約56秒）オチB
// 数字の確認
//   ・地球の水の 約97% は海（USGS：96.5%）
//   ・マリアナ海溝（チャレンジャー海淵）約10,900m／エベレスト 8,849m → 入れても 2,000m以上あまる
//   ・タイタニック号の沈没地点：水深 約3,800m（北大西洋）
//   ・地球の酸素の 約半分 は、海の植物プランクトンがつくっている（NOAA）
//   ・雨のもとになる水蒸気の多くは海から蒸発したもの → 海がなければ雲ができず、雨も降らない
//   ・海は熱をためて気温の変化をやわらげている → なくなると昼と夜の差が大きくなる
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*海の水*が', '全部消えたら？'],
  top: 'もしも*海の水*が全部消えたら？',
};
export const CLOCK_LABEL = '海が消えてから';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：海岸の海が一気に引いていき、船が海の底に取り残される
  {id: 'u0_cold', duration: COLD, captions: []},
  {
    id: 'u1_port',
    duration: 240,
    clock: {value: '1分'},
    captions: [
      {from: 8, to: 116, lines: ['港の船は、', '*海の底*に置き去り']},
      {from: 122, to: 240, lines: ['逃げおくれた魚が、', '*あちこちではねる*']},
    ],
  },
  {
    id: 'u2_japan',
    duration: 210,
    clock: {value: '1日'},
    captions: [{from: 8, to: 210, lines: ['日本は、大陸と', '*陸続き*に']}],
    cards: [{from: 90, to: 210, label: '日本から韓国まで', text: '歩いて行ける'}],
  },
  {
    id: 'u3_trench',
    duration: 270,
    clock: {value: '1週間'},
    captions: [
      {from: 8, to: 130, lines: ['いちばん深い', '*マリアナ海溝*へ']},
      {from: 136, to: 270, lines: ['*エベレスト*を入れても、', '*2,000m以上*あまる']},
    ],
    cards: [{from: 30, to: 130, label: 'マリアナ海溝の深さ', text: '約10,900m', note: 'エベレストは 8,849m'}],
    callouts: [{key: 'eve', tag: 'エベレスト', text: '8,849m', from: 190, to: 266, dx: 220, dy: 90}],
  },
  {
    id: 'u4_titanic',
    duration: 210,
    clock: {value: '2週間'},
    captions: [{from: 8, to: 210, lines: ['水深 約3,800mの海の底に、', '*タイタニック号*']}],
  },
  {
    id: 'u5_dry',
    duration: 210,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 105, lines: ['雲ができず、', '*雨が降らない*']},
      {from: 110, to: 210, lines: ['昼は*灼熱*、', '夜は*凍える*']},
    ],
  },
  {
    id: 'u6_oxygen',
    duration: 210,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 110, lines: ['酸素の*約半分*は、', '海の小さな植物がつくっていた']},
      {from: 116, to: 210, lines: ['空気が、', '*少しずつ薄くなる*']},
    ],
  },
  {
    id: 'u7_end',
    duration: 270,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 110, lines: ['宇宙から見た地球は――']},
      {from: 130, to: 270, lines: ['地球が青いのは、', '*海があったから*']},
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
export const DISCLAIMER = '※ 公的機関の資料をもとにした想像です。';
