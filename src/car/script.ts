// 「もしも地球上から車が無くなったら？」ショート（約43秒）オチA：街に馬が戻ってくる
// 数字・事実の確認
//   ・日本の自家用乗用車の保有台数：6183万9584台（2026年3月末、自動車検査登録情報協会）→ 約6,184万台
//   ・1890年代のニューヨーク：馬が道に残すフンは1日 約250万ポンド（約1,100トン）（99% Invisible ほか）
//   ・ニューヨークで車の数が馬を上回ったのは1912年ごろ
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '地球上から*車*が', '無くなったら？'],
  top: 'もしも地球上から*車*が無くなったら？',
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
    duration: 200,
    captions: [
      {from: 8, to: 96, lines: ['ある日、世界中から', '*車が消えた*']},
      {from: 102, to: 200, lines: ['日本の乗用車だけで', '*約6,184万台*']},
    ],
    cards: [{from: 108, to: 196, label: '日本の自家用乗用車（2026年3月末）', value: 6184, unit: '万台'}],
  },
  {
    id: 's2_highway',
    duration: 200,
    captions: [{from: 8, to: 200, lines: ['渋滞していた高速道路は', '*歩行者天国*に']}],
  },
  {
    id: 's3_truck',
    duration: 210,
    captions: [
      {from: 8, to: 100, lines: ['でも トラックも消えて', '荷物は道ばたに']},
      {from: 106, to: 210, lines: ['^お店に物が届かない^']},
    ],
  },
  {
    id: 's4_stretcher',
    duration: 180,
    captions: [{from: 8, to: 180, lines: ['救急車もないので', '*走って運ぶ*しかない']}],
  },
  {
    id: 's5_horse',
    duration: 440,
    captions: [
      {from: 8, to: 100, lines: ['移動手段を失った人類が', '選んだのは…']},
      {from: 106, to: 200, lines: ['*馬*']},
      {from: 206, to: 320, lines: ['100年前のニューヨークも', '*馬車だらけ*だった']},
      {from: 326, to: 440, lines: ['そして渋滞は…', '*馬で*']},
    ],
    cards: [{from: 212, to: 316, label: '1890年代のニューヨーク・馬のフン（1日）', prefix: '約', value: 1100, unit: 'トン', note: '道はフンだらけ、1912年ごろ車が馬を上回った'}],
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
export const DISCLAIMER = '※ 統計と歴史をもとにした想像です。';
