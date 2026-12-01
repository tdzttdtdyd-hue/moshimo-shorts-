// 「もしも大阪府が無くなったら？」ショート（バージョンA・約45秒）オチA：シリーズの続き「次の首都は…名古屋？」
// 数字・事実の確認
//   ・大阪府の人口：875万9312人（2025年国勢調査 確定値）→ 都道府県で3番目（東京都・神奈川県に次ぐ）
//   ・面積：約1905km²で、香川県に次いで2番目に小さい
//   ・関西国際空港は大阪府（泉佐野市・田尻町・泉南市）の人工島
//   ・日本最大の古墳：仁徳天皇陵古墳（大仙陵古墳、堺市）。百舌鳥・古市古墳群は世界遺産
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*大阪府*が', '無くなったら？'],
  top: 'もしも*大阪府*が無くなったら？',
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
      {from: 8, to: 100, lines: ['ある日、大阪府が', '*丸ごと消えた*']},
      {from: 106, to: 210, lines: ['面積は*2番目に小さい*のに', '人口は*3番目に多い*']},
    ],
    cards: [{from: 14, to: 202, label: '大阪府の人口（2025年国勢調査）', value: 876, unit: '万人'}],
  },
  {
    id: 's2_airport',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['関西国際空港も', '^島ごと消える^']}],
  },
  {
    id: 's3_tako',
    duration: 200,
    captions: [
      {from: 8, to: 100, lines: ['たこ焼きも、お好み焼きも']},
      {from: 106, to: 200, lines: ['*天下の台所*から', '消えていく']},
    ],
  },
  {
    id: 's4_kofun',
    duration: 190,
    captions: [{from: 8, to: 190, lines: ['日本最大の古墳', '*仁徳天皇陵古墳*も']}],
  },
  {
    id: 's5_castle',
    duration: 170,
    captions: [{from: 8, to: 170, lines: ['大阪城も', '*光になって消える*']}],
  },
  {
    id: 's6_end',
    duration: 340,
    captions: [
      {from: 8, to: 120, lines: ['東京も、京都も、大阪も', '*もう無い*']},
      {from: 126, to: 210, lines: ['じゃあ、次の首都は…']},
      {from: 216, to: 340, lines: ['*名古屋？*']},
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
