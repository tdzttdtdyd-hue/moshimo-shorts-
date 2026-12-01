// 「もしも北海道が無くなったら？」ショート（バージョンA・約54秒）オチA：ポテチ売り場
// 数字・事実の確認（本編と同じ出典）
//   ・北海道の面積：約8万3400km²（日本の国土の約22%）
//   ・人口：約500万人
//   ・国産ジャガイモの7割以上、生乳の約6割、小麦の6割以上が北海道産（農林水産省の統計）
//   ・2016年の台風で北海道のジャガイモが不作 → 2017年にポテトチップスの一部が販売休止・終売
//   ・流氷はオホーツク海で生まれ続けるが、たどり着く日本の海岸はなくなる
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*北海道*が', '無くなったら？'],
  top: 'もしも*北海道*が無くなったら？',
};
export const CLOCK_LABEL = '';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：宇宙から見た日本。北海道だけが赤く光って、消える
  {id: 's0_cold', duration: COLD, captions: []},
  {
    id: 's1_gone',
    duration: 210,
    captions: [
      {from: 8, to: 100, lines: ['ある日、北海道が', '*丸ごと消えた*']},
      {from: 106, to: 210, lines: ['暮らしていた', '*約500万人*とともに']},
    ],
    cards: [{from: 14, to: 100, label: '北海道の面積', text: '国土の22%', note: '約8万3400km²'}],
  },
  {
    id: 's2_potato',
    duration: 200,
    captions: [{from: 8, to: 200, lines: ['ジャガイモの', '*7割以上*が北海道産']}],
    cards: [{from: 20, to: 192, label: '国産ジャガイモのうち北海道産', text: '7割以上'}],
  },
  {
    id: 's3_milk',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['牛乳のもと（生乳）も', '*約6割*']}],
  },
  {
    id: 's4_wheat',
    duration: 150,
    captions: [{from: 8, to: 150, lines: ['パンやうどんの小麦も', '*6割以上*']}],
  },
  {
    id: 's5_shelf',
    duration: 200,
    captions: [
      {from: 8, to: 100, lines: ['スーパーの棚から', '*少しずつ消えていく*']},
      {from: 106, to: 200, lines: ['残った商品は', '^値上がり^']},
    ],
  },
  {
    id: 's6_airport',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['新千歳行きの飛行機は', '^すべて欠航^']}],
    cards: [{from: 20, to: 162, label: '北海道を訪れた観光客（2024年度）', value: 4964, unit: '万人'}],
  },
  {
    id: 's7_ice',
    duration: 150,
    captions: [{from: 8, to: 150, lines: ['流氷がたどり着く', '*日本の海岸もない*']}],
  },
  {
    id: 's8_end',
    duration: 270,
    captions: [
      {from: 8, to: 112, lines: ['でも、最初に', 'みんなが気づくのは…']},
      {from: 118, to: 270, lines: ['*コンビニの*', '*ポテチ売り場*']},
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
export const DISCLAIMER = '※ 統計をもとにした想像です（2017年には実際にポテチの販売休止がありました）。';
