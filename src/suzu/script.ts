// 「もしもスズメバチが地球上から消えたら？」台本（バージョンA・約47秒）オチC
// 数字・事実の確認
//   ・日本でハチに刺されて亡くなる人：人口動態統計で 毎年 10〜20人ほど（多くはスズメバチによるもの）
//   ・オオスズメバチは秋にミツバチの巣を襲う。養蜂の大敵
//   ・スズメバチの成虫は、イモムシ・毛虫・ハエなどを狩り、肉だんごにして幼虫に与える（害虫を減らす役目もある）
//   ・桜の葉は、モンクロシャチホコやアメリカシロヒトリなどの毛虫に食べられることがある
//   ・オチ（桜が丸はげ）は大げさな想像。実際には鳥や寄生バチなど、ほかの天敵もいる
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも地球上から', '*スズメバチ*が', '消えたら？'],
  top: 'もしも*スズメバチ*が消えたら？',
};
export const CLOCK_LABEL = 'スズメバチが消えてから';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;
export const VANISH = 100; // 1場面目：このフレームからハチが消えはじめる

export const SCENES: SceneSpec[] = [
  // 冒頭：オオスズメバチの顔の大アップ。アゴをカチカチ鳴らす → 光になって消える
  {id: 's0_cold', duration: COLD, captions: []},
  {
    id: 's1_vanish',
    duration: 210,
    clock: {value: '0日', from: VANISH},
    captions: [
      {from: 8, to: 94, lines: ['軒下には、大きな', '*スズメバチの巣*']},
      {from: VANISH + 6, to: 210, lines: ['ある日、そのハチが', '*1匹残らず消えた*']},
    ],
  },
  {
    id: 's2_hike',
    duration: 210,
    clock: {value: '1週間'},
    captions: [{from: 8, to: 210, lines: ['秋の山も', '*刺される心配なし*']}],
  },
  {
    id: 's3_bee',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 116, lines: ['ミツバチの巣を襲っていた', '*オオスズメバチ*もいない']},
      {from: 122, to: 240, lines: ['養蜂家も', '*ひと安心*']},
    ],
  },
  {
    id: 's4_worm',
    duration: 240,
    clock: {value: '3か月'},
    captions: [
      {from: 8, to: 116, lines: ['でもスズメバチは', '*毛虫を狩るハンター*']},
      {from: 122, to: 240, lines: ['食べられなくなった', '*毛虫が増えていく*']},
    ],
    cards: [{from: 24, to: 116, label: 'スズメバチが幼虫に与えるえさ', text: 'イモムシ・毛虫', note: '虫を狩って肉だんごにする'}],
  },
  {
    id: 's5_cabbage',
    duration: 210,
    clock: {value: '半年'},
    captions: [{from: 8, to: 210, lines: ['畑のキャベツも', '*穴だらけ*']}],
  },
  {
    id: 's6_end',
    duration: 240,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 116, lines: ['春、お花見に', '来てみると…']},
      {from: 122, to: 240, lines: ['桜が *丸はげ*']},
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
