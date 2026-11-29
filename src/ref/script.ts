// 「もしもカップルの喧嘩に審判がつく世界だったら？」台本（バージョンA・約56秒）オチA（ノーサイド）
// サッカー・ラグビーのルールを、カップルの喧嘩にあてはめたコメディ
//   ・イエローカード（警告）／レッドカード（退場）／フリーキック（反則を受けた側の再開）
//   ・オフサイド（決められたラインより前に出る反則）→「昔の話を持ち出す」に見立てる
//   ・VAR（ビデオ判定）／アディショナルタイム（ロスタイム）
//   ・ノーサイド：ラグビーで試合終了のこと。敵味方なく健闘をたたえ合う
// 字幕の強調：*オレンジ* ^赤^ ~水色~

export const THEME = {
  hook: ['もしも', '*カップルの喧嘩*に', '審判がつく世界だったら？'],
  top: 'もしも*カップルの喧嘩*に審判がつく世界だったら？',
};
export const CLOCK_LABEL = '付き合って';

export type Caption = {from: number; to: number; lines: string[]};
export type DataCard = {from: number; to: number; label: string; prefix?: string; value?: number; fromValue?: number; jp?: boolean; badge?: string; text?: string; unit?: string; note?: string};
export type Clock = {value: string; ff?: string; from?: number; seq?: {from: number; value: string}[]};
export type Callout = {key: string; tag: string; text: string; from: number; to: number; dx?: number; dy?: number};
export type SceneSpec = {id: string; duration: number; clock?: Clock; assumption?: string; captions: Caption[]; cards?: DataCard[]; callouts?: Callout[]};

export const COLD = 66;
// 画面に大きく出すカード（場面の中のフレーム）
export const POPS: Record<string, {at: number; color: 'yellow' | 'red'}[]> = {
  r0_cold: [{at: 13, color: 'yellow'}],
  r1_kidoku: [{at: 118, color: 'yellow'}],
  r6_red: [{at: 100, color: 'red'}],
};

export const SCENES: SceneSpec[] = [
  // 冒頭：言い合うふたりのところへ審判が走ってきて、イエローカード
  {id: 'r0_cold', duration: COLD, captions: []},
  {
    id: 'r1_kidoku',
    duration: 240,
    clock: {value: '1か月'},
    captions: [
      {from: 8, to: 110, lines: ['「既読なのに', '*3時間返事なし*って何？」']},
      {from: 116, to: 240, lines: ['ピーッ！', '既読スルーは*イエローカード*']},
    ],
  },
  {
    id: 'r2_dinner',
    duration: 210,
    clock: {value: '3か月'},
    captions: [
      {from: 8, to: 100, lines: ['「なんでもいい」と言ったのに、', '*提案を全部却下*']},
      {from: 106, to: 210, lines: ['反則！', '夕飯は*彼氏のフリーキック*']},
    ],
  },
  {
    id: 'r3_offside',
    duration: 210,
    clock: {value: '半年'},
    captions: [
      {from: 8, to: 100, lines: ['「去年のあのときもさ…」']},
      {from: 106, to: 210, lines: ['昔の話を持ち出すのは', '*オフサイド*']},
    ],
  },
  {
    id: 'r4_var',
    duration: 240,
    clock: {value: '1年'},
    captions: [
      {from: 8, to: 110, lines: ['「言った」「言ってない」は', '*ビデオ判定*へ']},
      {from: 116, to: 240, lines: ['もめる前に、', '*一瞬で決着*']},
    ],
    cards: [{from: 120, to: 240, label: 'ビデオ判定の結果', text: '言ってた'}],
  },
  {
    id: 'r5_loss',
    duration: 210,
    clock: {value: '1年半'},
    captions: [
      {from: 8, to: 100, lines: ['「もう寝よ」で', '終わらせようとしても…']},
      {from: 106, to: 210, lines: ['話し合いは', '*アディショナルタイム*へ']},
    ],
  },
  {
    id: 'r6_red',
    duration: 240,
    clock: {value: '2年'},
    captions: [
      {from: 8, to: 96, lines: ['記念日を忘れて、']},
      {from: 100, to: 240, lines: ['*一発レッド*。', 'ベランダへ*退場*']},
    ],
  },
  {
    id: 'r7_wedding',
    duration: 270,
    clock: {value: '3年'},
    captions: [
      {from: 8, to: 120, lines: ['そして結婚式。', '審判が*最後の笛*を吹く']},
      {from: 126, to: 270, lines: ['喧嘩のあとは、', '*ノーサイド*']},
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
