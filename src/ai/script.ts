// 「もしも愛知県が無くなったら？」ショート（バージョンA・約45秒）オチA：シリーズの続き「次の首都は…福岡？」
// 数字・事実の確認
//   ・愛知県の人口：744万8043人（2025年10月1日、愛知県）
//   ・製造品出荷額等：47年連続で全国1位（1977年から）。2023年は58兆218億円、全国の約15.5%（愛知県）
//   ・東海道新幹線は愛知県（名古屋・三河安城・豊橋）を通る。中部国際空港は常滑市の人工島
//   ・名古屋城の天守には金のしゃちほこ
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*愛知県*が', '無くなったら？'],
  top: 'もしも*愛知県*が無くなったら？',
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
    id: 's1_gone',
    duration: 210,
    captions: [
      {from: 8, to: 100, lines: ['ある日、愛知県が', '*丸ごと消えた*']},
      {from: 106, to: 210, lines: ['暮らしていた', '*約745万人*とともに']},
    ],
    cards: [{from: 14, to: 202, label: '愛知県の人口（2025年10月）', value: 745, unit: '万人'}],
  },
  {
    id: 's2_factory',
    duration: 200,
    captions: [
      {from: 8, to: 100, lines: ['工場で作る製品の出荷額は', '*47年連続*で日本一']},
      {from: 106, to: 200, lines: ['そのラインが', '^まるごと消える^']},
    ],
    cards: [{from: 14, to: 192, label: '製造品出荷額等（2023年）', value: 58, unit: '兆円', note: '全国の約15.5%'}],
  },
  {
    id: 's3_train',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['東海道新幹線も', '*線路がとぎれる*']}],
  },
  {
    id: 's4_morning',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['味噌カツも、手羽先も', '喫茶店の*モーニング*も']}],
  },
  {
    id: 's5_castle',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['名古屋城の', '*金のしゃちほこ*も']}],
  },
  {
    id: 's6_end',
    duration: 350,
    captions: [
      {from: 8, to: 120, lines: ['首都の候補だった', '*名古屋*も消えた']},
      {from: 126, to: 214, lines: ['じゃあ、次の首都は…']},
      {from: 220, to: 350, lines: ['*福岡？*']},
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
