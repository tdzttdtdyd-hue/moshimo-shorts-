// 「もしも地球上からダニがいなくなったら？」台本（バージョンA・約54秒）オチD
// 数字・事実の確認
//   ・ダニの仲間：名前がついているものだけで 約5万種（まだ見つかっていない種はもっと多いと考えられている）
//   ・家の布団やカーペットには、チリダニ（ヒョウヒダニ）がすむ。フンや死がいは、ぜんそく・アレルギー性鼻炎などの大きな原因
//   ・マダニは、SFTS（重症熱性血小板減少症候群）やライム病などの病気を運ぶ
//   ・ミツバチヘギイタダニ（バロアダニ）は、ミツバチに取りついて弱らせ、ウイルスを広げる。世界中の養蜂の大敵
//   ・森の土には、ササラダニなど落ち葉を食べるダニが 1㎡あたり数万匹以上（多いところでは数十万匹）すみ、分解を助ける
//   ・オチ（落ち葉が町まであふれる）は大げさな想像。実際には、ほかの虫や菌も分解するので、ゼロにはならない
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも地球上から', '*ダニ*が', 'いなくなったら？'],
  top: 'もしも*ダニ*がいなくなったら？',
};
export const CLOCK_LABEL = 'ダニが消えてから';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;
export const VANISH = 100; // 1場面目：このフレームからダニが消えはじめる

export const SCENES: SceneSpec[] = [
  // 冒頭：布団の繊維にしがみつくダニの大アップ。最後に光になって消える
  {id: 'm0_cold', duration: COLD, captions: []},
  {
    id: 'm1_vanish',
    duration: 210,
    clock: {value: '0日', from: VANISH},
    captions: [
      {from: 8, to: 94, lines: ['布団の中には、', '*何十万匹*ものダニ']},
      {from: VANISH + 6, to: 210, lines: ['ある日、そのダニが', '*1匹残らず消えた*']},
    ],
  },
  {
    id: 'm2_sleep',
    duration: 210,
    clock: {value: '1週間'},
    captions: [{from: 8, to: 210, lines: ['ダニが原因の', '*アレルギー*がぐっと減る']}],
  },
  {
    id: 'm3_hike',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 116, lines: ['草むらに入っても', '*マダニ*がいない']},
      {from: 122, to: 240, lines: ['マダニが運ぶ', '*病気の心配*も消える']},
    ],
    cards: [{from: 24, to: 116, label: 'マダニが運ぶ病気', text: 'SFTS など', note: '重症熱性血小板減少症候群'}],
  },
  {
    id: 'm4_bee',
    duration: 210,
    clock: {value: '3か月'},
    captions: [
      {from: 8, to: 104, lines: ['ミツバチを弱らせていた', '*ダニ*も消えて']},
      {from: 110, to: 210, lines: ['ハチが *元気いっぱい*']},
    ],
  },
  {
    id: 'm5_forest',
    duration: 240,
    clock: {value: '半年'},
    captions: [
      {from: 8, to: 116, lines: ['でも森では、落ち葉を食べる', '*土のダニ*がいない']},
      {from: 122, to: 240, lines: ['落ち葉が', '*なかなか土に戻らない*']},
    ],
    cards: [{from: 24, to: 116, label: '森の土 1㎡に', text: 'ダニ 数万匹以上', note: '落ち葉を細かくして分解を助ける'}],
  },
  {
    id: 'm6_pile',
    duration: 210,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 104, lines: ['落ち葉は', '*積もりつづけ*']},
      {from: 110, to: 210, lines: ['森から町へ', '*あふれだす*']},
    ],
  },
  {
    id: 'm7_end',
    duration: 240,
    captions: [
      {from: 8, to: 116, lines: ['ある朝、', '玄関を開けると…']},
      {from: 122, to: 240, lines: ['*落ち葉の山*']},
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
export const DISCLAIMER = '※ 研究などをもとにした想像です（一部大げさにしています）。';
