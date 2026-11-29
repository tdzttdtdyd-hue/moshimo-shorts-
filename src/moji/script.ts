// 「もしも1日の会話に文字数制限がある世界だったら？」台本（バージョンA・約51秒）オチD
// ルール：ひとり1日100文字まで。句読点・記号（、。！？…）は数えない。毎朝リセット
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '1日の会話に*文字数制限*が', 'ある世界だったら？'],
  top: 'もしも1日の会話に*文字数制限*がある世界だったら？',
};
export const CLOCK_LABEL = '制限が始まってから';
export const HOOK = ['1日に話せるのは、', '*100文字*まで'];

// 話した文字数（句読点・記号は数えない）
export const countChars = (s: string) => [...s.replace(/[、。！？!?…「」\s]/g, '')].length;

// 場面の中のせりふ（ふきだし）
export const LINES = {
  morning: 'おはようございます！今日もいい天気ですね！',
  chorei: ['えー、本日の売上目標についてですが', 'そもそも我が社の創業の精神というのは', 'つまりですね、ひとりひとりが'],
  meshi: ['めし', 'ふろ', 'ねる'],
  phone: 'すき',
  diet: '以上。',
};

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;

export const SCENES: SceneSpec[] = [
  // 冒頭：朝のホーム。元気なあいさつで、残りの文字数が一気に減る
  {id: 'm0_cold', duration: COLD, captions: []},
  {
    id: 'm1_chorei',
    duration: 240,
    clock: {value: '1日目'},
    captions: [
      {from: 8, to: 118, lines: ['部長の長い朝礼で、', '*朝のうちに0文字*']},
      {from: 124, to: 240, lines: ['あとは一日、', '*ジェスチャーだけ*']},
    ],
  },
  {
    id: 'm2_couple',
    duration: 240,
    clock: {value: '1週間'},
    captions: [
      {from: 8, to: 124, lines: ['夫婦の会話は、', '*「めし」「ふろ」「ねる」*']},
      {from: 130, to: 240, lines: ['*昭和の夫*が、', 'まさかの復活']},
    ],
  },
  {
    id: 'm3_tools',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 120, lines: ['文字を節約する工夫が', '*大流行*']},
      {from: 126, to: 240, lines: ['手話・ホワイトボード・', '*絵文字の看板*']},
    ],
  },
  {
    id: 'm4_phone',
    duration: 240,
    clock: {value: '3か月'},
    captions: [
      {from: 8, to: 110, lines: ['彼女との電話。', '残りは*あと5文字*']},
      {from: 116, to: 240, lines: ['言いたいことは山ほどあるのに、', '*「すき」*の2文字だけ']},
    ],
  },
  {
    id: 'm5_diet',
    duration: 240,
    clock: {value: '半年'},
    captions: [{from: 8, to: 240, lines: ['国会の演説も、', '*ひとことで終わる*']}],
  },
  {
    id: 'm6_end',
    duration: 270,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 120, lines: ['毎朝リセットされる、', '*100文字*']},
      {from: 126, to: 270, lines: ['あなたなら、今日の100文字を', '*誰に使う？*']},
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
export const DISCLAIMER = '※ この動画はフィクションです。';
