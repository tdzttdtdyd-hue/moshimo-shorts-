// 「もしも地球の真ん中まで掘り進めたら？」台本（バージョンA・作り込み版・約63秒）
// 数字の確認
//   ・地球の半径 約6,371km（中心までの深さ）
//   ・人類の最深記録：コラ超深度掘削坑（ロシア・コラ半島）12,262m。1970年〜1989年、約20年。底の岩は約180℃で掘削を断念
//   ・地殻の厚さ：大陸で約30〜50km（ここでは 約35km とする）→ その下がマントル（地球の体積の 約8割）
//   ・マントルの対流：1年に数cm（つめが伸びるくらい）。深さ700km 付近の温度は 約1,500〜1,700℃
//   ・外核：深さ 約2,900km〜5,150km。液体の鉄（とニッケル）。約4,000〜5,000℃。この流れが地球の磁場をつくる
//   ・内核：深さ 約5,150km〜6,371km。固体の鉄。約5,000℃以上（太陽の表面 約5,500℃ と同じくらい）
//   ・中心の圧力：約360万気圧（地上の約360万倍）
//   ・中心では、まわりの質量が全方向から同じように引くので、重力は 0 になる
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*地球の真ん中*まで', '掘り進めたら？'],
  top: 'もしも*地球の真ん中*まで掘り進めたら？',
};
export const CLOCK_LABEL = '地面からの深さ';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]; depth: [number, number]};

export const COLD = 66; // 冒頭の「いちばんすごい絵」

export const SCENES: SceneSpec[] = [
  // 冒頭：1コマ目から、断面の見える地球。中心が赤く光り、穴が中心へのびる
  {id: 'd0_cold', duration: COLD, captions: [], depth: [0, 6371]},
  {
    id: 'd1_start',
    duration: 210,
    depth: [0, 0.05],
    clock: {value: '0m'},
    captions: [
      {from: 8, to: 100, lines: ['目指すは、', '*地球の真ん中*']},
      {from: 106, to: 210, lines: ['特製のカプセルで、', '*まっすぐ下へ*']},
    ],
    cards: [{from: 24, to: 100, label: '地球の中心まで', text: '6,371km', note: '東京からハワイより遠い'}],
  },
  {
    id: 'd2_kola',
    duration: 240,
    depth: [1, 13],
    clock: {value: '12km', seq: [{from: 0, value: '1km'}, {from: 50, value: '5km'}, {from: 100, value: '12km'}]},
    captions: [
      {from: 8, to: 120, lines: ['人類が実際に掘れたのは、', '*約12km*まで']},
      {from: 126, to: 240, lines: ['岩は*180℃*。', 'ドリルがもたず、断念']},
    ],
    cards: [{from: 24, to: 120, label: '人類の最深記録', text: '12.3km', note: 'ロシア・コラ半島（約20年かけて）'}],
    callouts: [{key: 'kola', tag: '人類の記録', text: 'ここまで', from: 130, to: 236, dx: 120, dy: -150}],
  },
  {
    id: 'd3_moho',
    duration: 200,
    depth: [20, 60],
    clock: {value: '35km', seq: [{from: 0, value: '20km'}, {from: 90, value: '35km'}]},
    captions: [{from: 8, to: 200, lines: ['*地殻*を抜けると、', '岩が*赤く光りだす*']}],
    cards: [{from: 96, to: 200, label: 'ここから', text: 'マントル', note: '地球の体積の 約8割'}],
  },
  {
    id: 'd4_mantle',
    duration: 210,
    depth: [100, 700],
    clock: {value: '700km', seq: [{from: 0, value: '100km'}, {from: 60, value: '400km'}, {from: 120, value: '700km'}]},
    captions: [
      {from: 8, to: 105, lines: ['温度は *1,500℃以上*']},
      {from: 110, to: 210, lines: ['かたい岩なのに、', '*ゆっくり流れている*']},
    ],
    cards: [{from: 116, to: 210, label: '岩が流れる速さ', text: '1年に数cm', note: 'つめが伸びるくらい'}],
  },
  {
    id: 'd5_outer',
    duration: 240,
    depth: [2000, 3100],
    clock: {value: '2,900km', seq: [{from: 0, value: '2,000km'}, {from: 70, value: '2,900km'}]},
    captions: [
      {from: 8, to: 116, lines: ['とうとう岩がおわり、', '*溶けた鉄の海*へ']},
      {from: 122, to: 240, lines: ['この鉄の流れが、', '*地球の磁場*をつくっている']},
    ],
    cards: [{from: 40, to: 116, label: '外核の温度', text: '約4,000〜5,000℃'}],
  },
  {
    id: 'd6_inner',
    duration: 240,
    depth: [4200, 5300],
    clock: {value: '5,150km', seq: [{from: 0, value: '4,000km'}, {from: 90, value: '5,150km'}]},
    captions: [
      {from: 8, to: 120, lines: ['中心のまわりは、', '*固体の鉄*のかたまり']},
      {from: 126, to: 240, lines: ['熱さは、', '*太陽の表面*と同じくらい']},
    ],
    cards: [
      {from: 30, to: 120, label: '気圧', prefix: '地上の', value: 3600000, fromValue: 1, jp: true, unit: '倍'},
      {from: 132, to: 240, label: '内核の温度', text: '約5,000℃以上', note: '太陽の表面は 約5,500℃'},
    ],
  },
  {
    id: 'd7_center',
    duration: 270,
    depth: [6371, 6371],
    clock: {value: '6,371km'},
    captions: [
      {from: 8, to: 90, lines: ['ついに、', '*地球の真ん中*']},
      {from: 96, to: 180, lines: ['まわりの全部から、', '*同じ力*で引っぱられる']},
      {from: 186, to: 270, lines: ['重さは*ゼロ*。', '*体がふわっと浮く*']},
    ],
    cards: [{from: 186, to: 270, label: '体重計', value: 0, fromValue: 60, unit: 'kg'}],
  },
  {
    id: 'd8_end',
    duration: 210,
    depth: [6371, 6371],
    clock: {value: '6,371km'},
    captions: [{from: 16, to: 210, lines: ['あなたの真下 *6,371km*', 'そこは*太陽と同じ熱さ*']}],
    callouts: [
      {key: 'you', tag: 'あなた', text: '日本', from: 120, to: 206, dx: 150, dy: 190},
      {key: 'core', tag: '中心', text: '約5,000℃', from: 126, to: 206, dx: -200, dy: -170},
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
export const DISCLAIMER = '※ 実際は熱と圧力で掘ることはできません。数値は推定値です。';
