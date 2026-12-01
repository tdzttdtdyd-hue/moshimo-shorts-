// 「もしも沖縄県が消えたら？」ショート（バージョンA・約55秒）オチA：天気予報の左下の枠
// 数字・事実の確認
//   ・沖縄県の島：691（2023年 国土地理院の数え方。周囲0.1km以上）
//   ・人口：約146万人（2020年国勢調査 146.7万人）
//   ・日本の最西端：与那国島（沖縄県）
//   ・パイナップル：国内生産のほぼすべてが沖縄県。さとうきび：全国の約6割が沖縄県（残りは鹿児島県）
//   ・もずく（養殖）：国内生産のほとんどが沖縄県
//   ・入域観光客数：2024年度 995万2700人（沖縄県）
//   ・在日米軍の専用施設の面積：約7割が沖縄県（防衛省）
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*沖縄県*が', '消えたら？'],
  top: 'もしも*沖縄県*が消えたら？',
};
export const CLOCK_LABEL = '';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：宇宙から見た南の島々が赤く光って、消える
  {id: 's0_cold', duration: COLD, captions: []},
  {
    id: 's1_gone',
    duration: 200,
    captions: [
      {from: 8, to: 96, lines: ['ある日、沖縄県が', '*丸ごと消えた*']},
      {from: 102, to: 200, lines: ['暮らしていた', '*約146万人*とともに']},
    ],
    cards: [{from: 14, to: 96, label: '沖縄県の島', value: 691, unit: '島', note: '国土地理院の数え方（2023年）'}],
  },
  {
    id: 's2_west',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['日本の*最西端*、', '与那国島も消える']}],
  },
  {
    id: 's3_pine',
    duration: 200,
    captions: [
      {from: 8, to: 100, lines: ['パイナップルは', '*ほぼすべて*沖縄産']},
      {from: 106, to: 200, lines: ['さとうきびも', '全国の*約6割*']},
    ],
  },
  {
    id: 's4_shelf',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['ゴーヤも、もずくも、黒糖も', '*店から消えていく*']}],
  },
  {
    id: 's5_airport',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['那覇行きの飛行機は', '^すべて欠航^']}],
    cards: [{from: 20, to: 162, label: '沖縄を訪れた観光客（2024年度）', value: 995, unit: '万人'}],
  },
  {
    id: 's6_reef',
    duration: 200,
    captions: [{from: 8, to: 200, lines: ['青い海とサンゴ礁も', '*いっしょに消える*']}],
  },
  {
    id: 's7_base',
    duration: 160,
    captions: [{from: 8, to: 160, lines: ['在日米軍の専用施設も', '*約7割*が沖縄にあった']}],
  },
  {
    id: 's8_end',
    duration: 300,
    captions: [
      {from: 8, to: 120, lines: ['いつもの天気予報。', '左下の枠を見ると…']},
      {from: 126, to: 300, lines: ['*ただの青い海*']},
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
