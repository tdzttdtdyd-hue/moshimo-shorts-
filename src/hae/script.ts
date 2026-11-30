// 「もしも地球上からハエがいなくなったら？」台本（バージョンA・約61秒）オチA
// 数字・事実の確認
//   ・ハエの仲間（ハエ目／双翅目）：名前がついているものだけで 約15万種
//   ・ハエの幼虫（ウジ）は、動物の死がいやフンを分解する「掃除屋」。いなくなると分解がおそくなる（ほかの虫や細菌も分解するので、ゼロにはならない）
//   ・ハエは、ミツバチなどのハチの次に大事な「花粉を運ぶ虫」とされる（ニンジン・タマネギ・マンゴーなどの花も訪れる）
//   ・カカオの花は、ハエの仲間の小さな虫「ヌカカ」がおもに受粉する。いないと実がほとんどならない
//   ・ハエや幼虫は、鳥・カエル・魚・クモ・コウモリなどのえさ
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも地球上から', '*ハエ*が', 'いなくなったら？'],
  top: 'もしも*ハエ*がいなくなったら？',
};
export const CLOCK_LABEL = 'ハエが消えてから';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;
export const VANISH = 100; // 1場面目：このフレームからハエが消えはじめる

export const SCENES: SceneSpec[] = [
  // 冒頭：角砂糖にとまったハエの大アップ（赤い複眼）。最後に光になって消える
  {id: 'h0_cold', duration: COLD, captions: []},
  {
    id: 'h1_vanish',
    duration: 210,
    clock: {value: '0日', from: VANISH},
    captions: [
      {from: 8, to: 94, lines: ['ゴミ置き場にたかる', '*ハエの大群*']},
      {from: VANISH + 6, to: 210, lines: ['ある日、そのハエが', '*1匹残らず消えた*']},
    ],
  },
  {
    id: 'h2_bbq',
    duration: 210,
    clock: {value: '1日目'},
    captions: [{from: 8, to: 210, lines: ['バーベキューに', '*ハエが1匹も来ない*']}],
  },
  {
    id: 'h3_pasture',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 116, lines: ['でも、フンや死がいを食べる', '*ウジ*もいない']},
      {from: 122, to: 240, lines: ['牧場のフンが', '*なかなか消えない*']},
    ],
    cards: [{from: 24, to: 116, label: 'ハエの幼虫（ウジ）は', text: '自然の掃除屋', note: 'フンや死がいを分解する'}],
  },
  {
    id: 'h4_frog',
    duration: 210,
    clock: {value: '3か月'},
    captions: [
      {from: 8, to: 104, lines: ['ハエを食べていた', '*カエルや鳥*が']},
      {from: 110, to: 210, lines: ['*えさが見つからない*']},
    ],
  },
  {
    id: 'h5_flower',
    duration: 240,
    clock: {value: '半年'},
    captions: [
      {from: 8, to: 116, lines: ['じつはハエは、ハチの次に', '*花粉を運ぶ*虫']},
      {from: 122, to: 240, lines: ['畑の花が', '*実をつけない*']},
    ],
  },
  {
    id: 'h6_cacao',
    duration: 240,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 116, lines: ['カカオの花を受粉するのも', 'ハエの仲間']},
      {from: 122, to: 240, lines: ['*チョコの原料*が', '育たない']},
    ],
    cards: [{from: 24, to: 116, label: 'カカオの花を受粉するのは', text: 'ヌカカ', note: 'ハエの仲間の小さな虫'}],
  },
  {
    id: 'h7_shelf',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['バレンタイン売り場に', '*チョコがない*']}],
  },
  {
    id: 'h8_end',
    duration: 240,
    captions: [
      {from: 8, to: 110, lines: ['だから今年は…']},
      {from: 116, to: 240, lines: ['*干しいも*です']},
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
export const DISCLAIMER = '※ 研究などをもとにした想像です。';
