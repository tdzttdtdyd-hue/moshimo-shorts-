// 「もしも福岡県が無くなったら？」ショート（バージョンA・約45秒）オチD：合格祈願は、どこへ…？
// 数字・事実の確認
//   ・福岡県の人口：507万7785人（2025年国勢調査 確定値）
//   ・関門橋：北九州市門司区と山口県下関市を結ぶつり橋。関門トンネル（道路・在来線・新幹線）も九州側の出口は福岡県
//   ・福岡空港は博多の街のすぐそば（地下鉄で博多駅から2駅）
//   ・中洲などの屋台、太宰府天満宮（学問の神様・菅原道真、梅の名所）
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*福岡県*が', '無くなったら？'],
  top: 'もしも*福岡県*が無くなったら？',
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
      {from: 8, to: 100, lines: ['ある日、福岡県が', '*丸ごと消えた*']},
      {from: 106, to: 210, lines: ['暮らしていた', '*約508万人*とともに']},
    ],
    cards: [{from: 14, to: 202, label: '福岡県の人口（2025年国勢調査）', value: 508, unit: '万人'}],
  },
  {
    id: 's2_kanmon',
    duration: 220,
    captions: [
      {from: 8, to: 104, lines: ['九州と本州をつなぐ', '*関門橋*も']},
      {from: 110, to: 220, lines: ['九州側から', '^海へ落ちる^']},
    ],
  },
  {
    id: 's3_airport',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['街のすぐそばの福岡空港も', '*おりる場所がない*']}],
  },
  {
    id: 's4_yatai',
    duration: 200,
    captions: [{from: 8, to: 200, lines: ['中洲の屋台も', '*灯りがひとつずつ消える*']}],
  },
  {
    id: 's5_dazaifu',
    duration: 190,
    captions: [{from: 8, to: 190, lines: ['学問の神様', '*太宰府天満宮*も']}],
  },
  {
    id: 's6_end',
    duration: 300,
    captions: [
      {from: 8, to: 120, lines: ['合格祈願に来た', '受験生']},
      {from: 126, to: 200, lines: ['その先は…', '*海*']},
      {from: 206, to: 300, lines: ['*どこにお参りすれば…？*']},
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
