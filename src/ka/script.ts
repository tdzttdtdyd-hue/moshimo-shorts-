// 「もしも蚊が絶滅したら？」台本（バージョンA・作り込み版・約60秒）オチD
// 数字の確認
//   ・蚊の種類：世界で 約3,500種。人の血を吸うのは一部の種の「メス」だけ（卵を育てるため）
//   ・マラリアの死者：WHO 世界マラリア報告書2024 → 2023年に 約59.7万人。アフリカ地域が約95%、その約4分の3が5歳未満の子ども
//   ・「人間をいちばん殺している生き物は蚊」：蚊が運ぶ病気（マラリア・デング熱など）による死者が、ほかのどの生き物よりも多い
//   ・池：ボウフラ（蚊の幼虫）はメダカ・ヤゴなどのえさ。ただし多くの捕食者は「蚊だけ」を食べるわけではない（Nature 2010「A world without mosquitoes」）
//   ・北極：夏のツンドラでは蚊が大発生し、渡り鳥のえさになる。トナカイ（カリブー）は蚊をさけて風上へ進むので、群れの通り道が変わりうる（同上）
//   ・遺伝子の技術：遺伝子を組みかえたオスの蚊を放ち、次の世代を減らす実験が、ブラジル・アメリカ（フロリダ）などで行われている
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*蚊*が', '絶滅したら？'],
  top: 'もしも*蚊*が絶滅したら？',
};
export const CLOCK_LABEL = '蚊が消えてから';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;
export const VANISH = 96; // 1場面目：このフレームから蚊が消えはじめる

export const SCENES: SceneSpec[] = [
  // 冒頭：肌にとまった蚊の大アップ。血を吸っておなかが赤くふくらむ
  {id: 'k0_cold', duration: COLD, captions: []},
  {
    id: 'k1_vanish',
    duration: 210,
    clock: {value: '0日', from: VANISH},
    captions: [
      {from: 8, to: 92, lines: ['蚊は、世界に', '*約3,500種*']},
      {from: VANISH + 6, to: 210, lines: ['ある日、その蚊が', '*1匹残らず消えた*']},
    ],
    cards: [{from: 14, to: 92, label: '人の血を吸うのは', text: 'メスだけ', note: '卵を育てるため'}],
  },
  {
    id: 'k2_night',
    duration: 210,
    clock: {value: '1日目'},
    captions: [{from: 8, to: 210, lines: ['耳もとの「プ〜ン」がない。', '*朝までぐっすり*']}],
  },
  {
    id: 'k3_festival',
    duration: 210,
    clock: {value: '1週間'},
    captions: [{from: 8, to: 210, lines: ['夏祭りも、', '*虫よけいらず*']}],
  },
  {
    id: 'k4_africa',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 116, lines: ['蚊が運んでいた', '*マラリア*が激減']},
      {from: 122, to: 240, lines: ['毎年 *約60万人*の命が', '*助かる*かもしれない']},
    ],
    cards: [{from: 30, to: 116, label: 'マラリアで亡くなる人', text: '年間 約60万人', note: '多くはアフリカの5歳未満の子ども'}],
  },
  {
    id: 'k5_pond',
    duration: 210,
    clock: {value: '半年'},
    captions: [
      {from: 8, to: 110, lines: ['池では、ボウフラを食べていた', '*魚やヤゴ*のえさが減る']},
      {from: 116, to: 210, lines: ['でも、ほかの虫で', '*代わりがきく*']},
    ],
  },
  {
    id: 'k6_arctic',
    duration: 240,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 118, lines: ['北極では、蚊を食べていた', '*渡り鳥*が困る']},
      {from: 124, to: 240, lines: ['蚊をさけて歩いていた', '*トナカイの道*も変わる']},
    ],
  },
  {
    id: 'k7_lab',
    duration: 210,
    captions: [
      {from: 8, to: 110, lines: ['じつは今、', '*遺伝子の技術*で']},
      {from: 116, to: 210, lines: ['*蚊を減らす計画*が', '本当に進んでいる']},
    ],
    cards: [{from: 30, to: 210, label: '遺伝子を組みかえた蚊を', text: '放つ実験', note: 'ブラジル・アメリカなどで'}],
  },
  {
    id: 'k8_end',
    duration: 210,
    captions: [{from: 14, to: 210, lines: ['あなたは、', '*蚊のいない世界*に賛成？']}],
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
export const DISCLAIMER = '※ WHO などの資料をもとにした想像です。';
