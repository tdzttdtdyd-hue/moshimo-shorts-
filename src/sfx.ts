// 効果音（すべて FFmpeg で合成。scripts/make-sfx.sh 参照）
// BGM を後から重ねるため全体を控えめに（ピーク -6dBFS 以下）
export const SFX_GAIN = 0.55;
export type SfxEvent = {scene: string; at: number; file: string; vol?: number; dur?: number};
export const SFX: SfxEvent[] = [
  {scene: 's01_hook', at: 0, file: 'whoosh', vol: 0.7, dur: 25},
  {scene: 's01_hook', at: 2, file: 'pop', vol: 0.6, dur: 10},
  {scene: 's01_hook', at: 32, file: 'boom', vol: 1, dur: 30},
  {scene: 's02_equator', at: 14, file: 'wind', vol: 0.8, dur: 75},
  {scene: 's02_equator', at: 60, file: 'whoosh', vol: 0.7, dur: 25},
  {scene: 's02_equator', at: 80, file: 'ding', vol: 0.7, dur: 25},
  {scene: 's03_japan', at: 3, file: 'pop', vol: 0.6, dur: 10},
  {scene: 's03_japan', at: 36, file: 'ding', vol: 0.6, dur: 25},
  {scene: 's03_japan', at: 37, file: 'boom', vol: 0.9, dur: 30},
  {scene: 's03_japan', at: 38, file: 'wind', vol: 0.7, dur: 67},
  {scene: 's04_tsunami', at: 0, file: 'rumble', vol: 0.9, dur: 120},
  {scene: 's05_oceans', at: 0, file: 'whoosh', vol: 0.6, dur: 25},
  {scene: 's05_oceans', at: 62, file: 'pop', vol: 0.6, dur: 10},
  {scene: 's06_daylength', at: 44, file: 'ding', vol: 0.7, dur: 25},
  {scene: 's07_extremes', at: 3, file: 'pop', vol: 0.6, dur: 10},
  {scene: 's07_extremes', at: 42, file: 'whoosh', vol: 0.8, dur: 25},
  {scene: 's07_extremes', at: 46, file: 'pop', vol: 0.6, dur: 10},
  {scene: 's08_terminator', at: 24, file: 'pop', vol: 0.7, dur: 10},
  {scene: 's09_end', at: 3, file: 'pop', vol: 0.5, dur: 10},
  {scene: 's09_end', at: 110, file: 'ding', vol: 0.7, dur: 25},
  {scene: 's09_end', at: 162, file: 'pop', vol: 0.6, dur: 10},
];

// v4（1カット構成）の効果音タイムライン（動画全体のフレーム）
export const SFX_V4: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 40, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 45, file: 'boom', vol: 1, dur: 30},
  {at: 46, file: 'wind', vol: 0.9, dur: 75},
  {at: 63, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 134, file: 'ding', vol: 0.6, dur: 25},
  {at: 150, file: 'wind', vol: 0.8, dur: 75},
  {at: 195, file: 'ff', vol: 0.6, dur: 30},
  {at: 240, file: 'ff', vol: 0.6, dur: 30},
  {at: 242, file: 'rumble', vol: 0.9, dur: 120},
  {at: 330, file: 'ff', vol: 0.7, dur: 30},
  {at: 402, file: 'ding', vol: 0.6, dur: 25},
  {at: 480, file: 'ff', vol: 0.7, dur: 30},
  {at: 488, file: 'pop', vol: 0.5, dur: 10},
  {at: 600, file: 'ff', vol: 0.7, dur: 30},
  {at: 870, file: 'whoosh', vol: 0.8, dur: 25},
  {at: 900, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 945, file: 'ding', vol: 0.5, dur: 25},
  {at: 1051, file: 'ding', vol: 0.6, dur: 25},
  {at: 1099, file: 'pop', vol: 0.5, dur: 10},
];

// バレー動画の効果音（動画全体のフレーム）
export const SFX_VOLLEY: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 56, file: 'hit', vol: 0.7, dur: 15},
  {at: 65, file: 'pop', vol: 0.5, dur: 10},
  {at: 105 + 26, file: 'hit', vol: 0.8, dur: 15},
  {at: 105 + 31, file: 'hit', vol: 0.6, dur: 15},
  {at: 210 + 26, file: 'hit', vol: 0.9, dur: 15},
  {at: 210 + 57, file: 'boom', vol: 0.6, dur: 30},
  {at: 315 + 26, file: 'hit', vol: 1, dur: 15},
  {at: 315 + 28, file: 'boom', vol: 0.9, dur: 30},
  {at: 420 + 28, file: 'boom', vol: 1, dur: 30},
  {at: 420 + 32, file: 'glass', vol: 0.8, dur: 40},
  {at: 420 + 84, file: 'ding', vol: 0.5, dur: 25},
  {at: 540, file: 'ff', vol: 0.6, dur: 30},
  {at: 540 + 25, file: 'boom', vol: 0.8, dur: 30},
  {at: 540 + 65, file: 'boom', vol: 0.9, dur: 30},
  {at: 540 + 105, file: 'boom', vol: 1, dur: 30},
  {at: 690 + 30, file: 'boom', vol: 1, dur: 30},
  {at: 690 + 62, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 870, file: 'ff', vol: 0.6, dur: 30},
  {at: 870 + 76, file: 'whoosh', vol: 0.8, dur: 25},
  {at: 870 + 82, file: 'boom', vol: 0.8, dur: 30},
  {at: 1020 + 18, file: 'whistle', vol: 0.8, dur: 30},
  {at: 1020 + 97, file: 'ding', vol: 0.7, dur: 25},
];

// 1円玉動画の効果音（動画全体のフレーム）
export const SFX_COIN: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 10, file: 'coin', vol: 0.8, dur: 20},
  {at: 74, file: 'pop', vol: 0.5, dur: 10},
  {at: 126, file: 'coin', vol: 0.45, dur: 15},
  {at: 135, file: 'coin', vol: 0.49, dur: 15},
  {at: 144, file: 'coin', vol: 0.53, dur: 15},
  {at: 153, file: 'coin', vol: 0.5700000000000001, dur: 15},
  {at: 162, file: 'coin', vol: 0.61, dur: 15},
  {at: 171, file: 'coin', vol: 0.65, dur: 15},
  {at: 180, file: 'coin', vol: 0.69, dur: 15},
  {at: 189, file: 'coin', vol: 0.73, dur: 15},
  {at: 198, file: 'coin', vol: 0.77, dur: 15},
  {at: 226, file: 'ding', vol: 0.6, dur: 25},
  {at: 270, file: 'ff', vol: 0.5, dur: 30},
  {at: 300, file: 'coins', vol: 0.8, dur: 60},
  {at: 362, file: 'ding', vol: 0.6, dur: 25},
  {at: 420, file: 'ff', vol: 0.5, dur: 30},
  {at: 480, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 502, file: 'ding', vol: 0.6, dur: 25},
  {at: 570, file: 'ff', vol: 0.5, dur: 30},
  {at: 590, file: 'rumble', vol: 0.5, dur: 120},
  {at: 648, file: 'ding', vol: 0.6, dur: 25},
  {at: 750, file: 'ff', vol: 0.5, dur: 30},
  {at: 790, file: 'coins', vol: 0.9, dur: 60},
  {at: 832, file: 'ding', vol: 0.6, dur: 25},
  {at: 930, file: 'ff', vol: 0.5, dur: 30},
  {at: 1008, file: 'ding', vol: 0.6, dur: 25},
  {at: 1080, file: 'ff', vol: 0.6, dur: 30},
  {at: 1170, file: 'boom', vol: 0.8, dur: 30},
  {at: 1280, file: 'coins', vol: 0.8, dur: 60},
  {at: 1350, file: 'pop', vol: 0.6, dur: 10},
  {at: 1432, file: 'coin', vol: 0.7, dur: 20},
];

// 太陽の動画の効果音（動画全体のフレーム）
export const SFX_SUN: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 70, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 72, file: 'pop', vol: 0.5, dur: 10},
  {at: 120, file: 'wind', vol: 0.6, dur: 75},
  {at: 182, file: 'ding', vol: 0.5, dur: 25},
  {at: 270, file: 'ice', vol: 0.8, dur: 40},
  {at: 330, file: 'ice', vol: 0.6, dur: 40},
  {at: 332, file: 'ding', vol: 0.5, dur: 25},
  {at: 420, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 482, file: 'ding', vol: 0.5, dur: 25},
  {at: 570, file: 'ff', vol: 0.5, dur: 30},
  {at: 640, file: 'ding', vol: 0.5, dur: 25},
  {at: 750, file: 'ff', vol: 0.5, dur: 30},
  {at: 760, file: 'wind', vol: 0.5, dur: 75},
  {at: 820, file: 'ding', vol: 0.5, dur: 25},
  {at: 930, file: 'ff', vol: 0.5, dur: 30},
  {at: 1000, file: 'ding', vol: 0.5, dur: 25},
  {at: 1140, file: 'pop', vol: 0.6, dur: 10},
];

// 全人類一列の動画の効果音（動画全体のフレーム）
export const SFX_LINE: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 70, file: 'pop', vol: 0.5, dur: 10},
  {at: 120, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 182, file: 'ding', vol: 0.5, dur: 25},
  {at: 270, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 332, file: 'ding', vol: 0.5, dur: 25},
  {at: 420, file: 'ff', vol: 0.6, dur: 30},
  {at: 488, file: 'ding', vol: 0.6, dur: 25},
  {at: 600, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 662, file: 'ding', vol: 0.5, dur: 25},
  {at: 780, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 832, file: 'ding', vol: 0.5, dur: 25},
  {at: 930, file: 'ff', vol: 0.5, dur: 30},
  {at: 992, file: 'ding', vol: 0.5, dur: 25},
  {at: 1226, file: 'pop', vol: 0.6, dur: 10},
];

// 長尺版（太陽）の効果音
export const SFX_SUNLONG: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 20, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 300, file: 'pop', vol: 0.5, dur: 10},
  {at: 740, file: 'pop', vol: 0.5, dur: 10},
  {at: 760, file: 'pop', vol: 0.5, dur: 10},
  {at: 930, file: 'pop', vol: 0.5, dur: 10},
  {at: 1196, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 1210, file: 'ding', vol: 0.6, dur: 25},
  {at: 1600, file: 'pop', vol: 0.5, dur: 10},
  {at: 1830, file: 'pop', vol: 0.5, dur: 10},
  {at: 2050, file: 'pop', vol: 0.5, dur: 10},
  {at: 2250, file: 'wind', vol: 0.5, dur: 75},
  {at: 2280, file: 'pop', vol: 0.5, dur: 10},
  {at: 2300, file: 'ice', vol: 0.6, dur: 40},
  {at: 2700, file: 'whoosh', vol: 0.5, dur: 25},
];

// もし人類が全員、堀大輔の生活を送ったら
export const SFX_HORI: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 98, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 112, file: 'hit', vol: 0.45, dur: 20},
  {at: 180, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 194, file: 'hit', vol: 0.5, dur: 20},
  {at: 200, file: 'pop', vol: 0.5, dur: 10},
  ...[0, 1, 2, 3, 4, 5].map((i) => ({at: 315 + i * 40 + 2, file: 'ding', vol: 0.32, dur: 25})),
  {at: 465, file: 'pop', vol: 0.5, dur: 10},
  {at: 579, file: 'pop', vol: 0.5, dur: 10},
  {at: 671, file: 'rumble', vol: 0.5, dur: 60},
  {at: 806, file: 'pop', vol: 0.5, dur: 10},
  {at: 850, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 983, file: 'ding', vol: 0.6, dur: 25},
  {at: 1040, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 1073, file: 'boom', vol: 0.6, dur: 45},
  {at: 1074, file: 'hit', vol: 0.6, dur: 20},
  {at: 1160, file: 'pop', vol: 0.5, dur: 10},
  {at: 1264, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 1372, file: 'pop', vol: 0.5, dur: 10},
];

// もしも月が地球に少しずつ近づいてきたら
// 場面の開始：m1 0 / m2 150 / m3 330 / m4 510 / m5 690 / m6 870 / m7 1050 / m8 1250
export const SFX_MOON: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 66, file: 'pop', vol: 0.5, dur: 10},
  {at: 150, file: 'ff', vol: 0.55, dur: 30},
  {at: 194, file: 'ding', vol: 0.5, dur: 25},
  {at: 200, file: 'wind', vol: 0.35, dur: 90},
  {at: 330, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 374, file: 'ding', vol: 0.5, dur: 25},
  {at: 400, file: 'rumble', vol: 0.4, dur: 90},
  {at: 510, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 560, file: 'ding', vol: 0.5, dur: 25},
  {at: 690, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 736, file: 'rumble', vol: 0.7, dur: 140},
  {at: 740, file: 'ding', vol: 0.5, dur: 25},
  {at: 750, file: 'boom', vol: 0.5, dur: 45},
  {at: 890, file: 'pop', vol: 0.5, dur: 10},
  {at: 930, file: 'glass', vol: 0.55, dur: 40},
  {at: 932, file: 'boom', vol: 0.6, dur: 45},
  {at: 1050, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 1080, file: 'ding', vol: 0.45, dur: 25},
  {at: 1260, file: 'pop', vol: 0.5, dur: 10},
];

// もしも地球が立方体だったら
// 場面の開始：c1 0 / c2 150 / c3 390 / c4 570 / c5 780 / c6 960 / c7 1110 / c8 1260
export const SFX_CUBE: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 55, file: 'rumble', vol: 0.5, dur: 75},
  {at: 120, file: 'hit', vol: 0.5, dur: 20},
  {at: 84, file: 'pop', vol: 0.5, dur: 10},
  {at: 150, file: 'wind', vol: 0.35, dur: 90},
  {at: 220, file: 'pop', vol: 0.45, dur: 10},
  {at: 390, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 410, file: 'pop', vol: 0.45, dur: 10},
  {at: 440, file: 'ding', vol: 0.5, dur: 25},
  {at: 570, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 680, file: 'ding', vol: 0.5, dur: 25},
  {at: 780, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 960, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 980, file: 'pop', vol: 0.5, dur: 10},
  {at: 1110, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 1180, file: 'ding', vol: 0.6, dur: 25},
  {at: 1260, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 1376, file: 'pop', vol: 0.5, dur: 10},
];

// もし全人類のスマホが1日なくなったら
// 場面の開始：p1 0 / p2 150 / p3 330 / p4 495 / p5 675 / p6 855 / p7 1020 / p8 1200
export const SFX_PHONE: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 66, file: 'pop', vol: 0.45, dur: 10},
  {at: 100, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 112, file: 'hit', vol: 0.45, dur: 20},
  ...[30, 48, 64, 84].map((t) => ({at: 150 + t + 7, file: 'ding', vol: 0.35, dur: 20})),
  {at: 330, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 360, file: 'pop', vol: 0.45, dur: 10},
  {at: 370, file: 'pop', vol: 0.45, dur: 10},
  {at: 495, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 675, file: 'whoosh', vol: 0.5, dur: 25},
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({at: 675 + 28 + i * 15, file: 'coin', vol: 0.4, dur: 20})),
  {at: 855, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 885, file: 'pop', vol: 0.5, dur: 10},
  {at: 1020, file: 'wind', vol: 0.3, dur: 120},
  {at: 1226, file: 'pop', vol: 0.4, dur: 10},
  {at: 1300, file: 'ding', vol: 0.5, dur: 25},
  {at: 1316, file: 'pop', vol: 0.5, dur: 10},
];

// もしも無人島にワープしたら
// 場面の開始：0 / 120 / 240 / 420 / 600 / 780 / 960 / 1110 / 1260 / 1410 / 1590
export const SFX_ISLAND: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 18, file: 'whoosh', vol: 0.7, dur: 25},
  {at: 40, file: 'hit', vol: 0.5, dur: 20},
  {at: 66, file: 'pop', vol: 0.45, dur: 10},
  {at: 140, file: 'pop', vol: 0.45, dur: 10},
  {at: 302, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 280, file: 'ding', vol: 0.45, dur: 25},
  {at: 478, file: 'hit', vol: 0.55, dur: 20},
  {at: 560, file: 'ding', vol: 0.5, dur: 25},
  {at: 600, file: 'ff', vol: 0.5, dur: 30},
  {at: 860, file: 'wind', vol: 0.4, dur: 90},
  {at: 1000, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 1020, file: 'ding', vol: 0.6, dur: 25},
  {at: 1162, file: 'hit', vol: 0.5, dur: 20},
  {at: 1166, file: 'pop', vol: 0.45, dur: 10},
  {at: 1260, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 1450, file: 'pop', vol: 0.45, dur: 10},
  {at: 1590, file: 'rumble', vol: 0.55, dur: 200},
  {at: 1674, file: 'pop', vol: 0.5, dur: 10},
  {at: 1746, file: 'ding', vol: 0.5, dur: 25},
];

// もしも1日だけペットと話せたら
// 場面の開始：0 / 180 / 360 / 540 / 720 / 900 / 1080 / 1290
export const SFX_PET: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 84, file: 'pop', vol: 0.5, dur: 10},
  {at: 186, file: 'pop', vol: 0.5, dur: 10},
  {at: 240, file: 'pop', vol: 0.5, dur: 10},
  {at: 390, file: 'pop', vol: 0.5, dur: 10},
  {at: 590, file: 'pop', vol: 0.5, dur: 10},
  {at: 740, file: 'pop', vol: 0.5, dur: 10},
  {at: 920, file: 'pop', vol: 0.5, dur: 10},
  {at: 1090, file: 'pop', vol: 0.5, dur: 10},
  {at: 1166, file: 'pop', vol: 0.5, dur: 10},
  {at: 1336, file: 'pop', vol: 0.5, dur: 10},
  {at: 550, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 1190, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 1320, file: 'ding', vol: 0.6, dur: 30},
  {at: 276, file: 'ding', vol: 0.4, dur: 25},
  {at: 430, file: 'ding', vol: 0.4, dur: 25},
  {at: 800, file: 'ding', vol: 0.4, dur: 25},
  {at: 980, file: 'ding', vol: 0.4, dur: 25},
];

// もし1日だけ男女が入れ替わったら
// 場面の開始：0 / 150 / 330 / 510 / 690 / 870 / 1020 / 1170
export const SFX_SWAP: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 64, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 80, file: 'hit', vol: 0.45, dur: 20},
  {at: 94, file: 'pop', vol: 0.45, dur: 10},
  {at: 210, file: 'ding', vol: 0.45, dur: 25},
  {at: 260, file: 'pop', vol: 0.4, dur: 10},
  {at: 390, file: 'ding', vol: 0.45, dur: 25},
  {at: 458, file: 'pop', vol: 0.5, dur: 10},
  {at: 510, file: 'wind', vol: 0.35, dur: 120},
  {at: 750, file: 'ding', vol: 0.45, dur: 25},
  {at: 880, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 1020, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 1196, file: 'ding', vol: 0.6, dur: 30},
  {at: 1210, file: 'pop', vol: 0.45, dur: 10},
  {at: 1296, file: 'pop', vol: 0.45, dur: 10},
];

// もしも地球の自転が徐々に速くなったら
// 場面の開始：0 / 150 / 330 / 480 / 660 / 840 / 990 / 1170
export const SFX_SPIN: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 66, file: 'pop', vol: 0.45, dur: 10},
  {at: 90, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 150, file: 'ff', vol: 0.5, dur: 30},
  {at: 200, file: 'ding', vol: 0.45, dur: 25},
  {at: 360, file: 'pop', vol: 0.45, dur: 10},
  {at: 390, file: 'ding', vol: 0.5, dur: 25},
  {at: 480, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 520, file: 'pop', vol: 0.4, dur: 10},
  {at: 540, file: 'pop', vol: 0.4, dur: 10},
  {at: 660, file: 'wind', vol: 0.5, dur: 170},
  {at: 870, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 950, file: 'hit', vol: 0.4, dur: 20},
  {at: 1010, file: 'rumble', vol: 0.5, dur: 150},
  {at: 1030, file: 'ding', vol: 0.45, dur: 25},
  {at: 1200, file: 'pop', vol: 0.45, dur: 10},
  {at: 1286, file: 'pop', vol: 0.45, dur: 10},
];

// もしも気圧がどんどん上がっていったら
// 場面の開始：0 / 150 / 300 / 480 / 660 / 840 / 990 / 1170
export const SFX_PRESSURE: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 66, file: 'pop', vol: 0.45, dur: 10},
  {at: 170, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 340, file: 'ding', vol: 0.45, dur: 25},
  {at: 516, file: 'hit', vol: 0.6, dur: 20},
  {at: 550, file: 'ding', vol: 0.45, dur: 25},
  {at: 700, file: 'ding', vol: 0.45, dur: 25},
  {at: 860, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 1005, file: 'hit', vol: 0.4, dur: 20},
  {at: 1017, file: 'hit', vol: 0.4, dur: 20},
  {at: 1029, file: 'hit', vol: 0.4, dur: 20},
  {at: 1040, file: 'rumble', vol: 0.4, dur: 120},
  {at: 1200, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 1228, file: 'boom', vol: 0.7, dur: 45},
  {at: 1230, file: 'glass', vol: 0.4, dur: 40},
  {at: 1296, file: 'pop', vol: 0.45, dur: 10},
];

// もし彼氏が別班だったら
// 場面の開始：0 / 270 / 540 / 810 / 1110 / 1410 / 1680 / 1950
export const SFX_BEPPAN: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 66, file: 'pop', vol: 0.45, dur: 10},
  {at: 70, file: 'pop', vol: 0.35, dur: 10},
  {at: 196, file: 'hit', vol: 0.35, dur: 20},
  {at: 288, file: 'ding', vol: 0.4, dur: 25},
  {at: 320, file: 'pop', vol: 0.4, dur: 10},
  {at: 482, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 560, file: 'pop', vol: 0.4, dur: 10},
  {at: 630, file: 'pop', vol: 0.4, dur: 10},
  {at: 960, file: 'hit', vol: 0.25, dur: 20},
  {at: 1004, file: 'hit', vol: 0.4, dur: 10},
  {at: 1015, file: 'hit', vol: 0.4, dur: 10},
  {at: 1000, file: 'pop', vol: 0.35, dur: 10},
  {at: 1430, file: 'pop', vol: 0.35, dur: 10},
  {at: 1474, file: 'pop', vol: 0.35, dur: 10},
  {at: 1518, file: 'pop', vol: 0.35, dur: 10},
  {at: 1562, file: 'pop', vol: 0.35, dur: 10},
  {at: 1606, file: 'pop', vol: 0.35, dur: 10},
  {at: 1738, file: 'hit', vol: 0.35, dur: 20},
  {at: 1750, file: 'pop', vol: 0.4, dur: 10},
  {at: 1970, file: 'pop', vol: 0.4, dur: 10},
  {at: 2042, file: 'boom', vol: 0.5, dur: 45},
  {at: 2100, file: 'pop', vol: 0.4, dur: 10},
  {at: 2192, file: 'ding', vol: 0.45, dur: 25},
  {at: 1134, file: 'pop', vol: 0.35, dur: 10},
  {at: 1162, file: 'pop', vol: 0.35, dur: 10},
  {at: 1190, file: 'pop', vol: 0.35, dur: 10},
  {at: 1218, file: 'pop', vol: 0.35, dur: 10},
  {at: 1260, file: 'ding', vol: 0.4, dur: 25},
  {at: 1278, file: 'ding', vol: 0.4, dur: 25},
  {at: 1346, file: 'pop', vol: 0.35, dur: 10},
];

// もしも1日だけ心の声が全部聞こえたら
// 場面の開始：0 / 240 / 450 / 690 / 870 / 1050 / 1230 / 1440
export const SFX_HEART: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 96, file: 'pop', vol: 0.4, dur: 10},
  {at: 132, file: 'pop', vol: 0.4, dur: 10},
  {at: 240, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 260, file: 'pop', vol: 0.4, dur: 10},
  {at: 284, file: 'pop', vol: 0.4, dur: 10},
  {at: 308, file: 'pop', vol: 0.4, dur: 10},
  {at: 332, file: 'pop', vol: 0.4, dur: 10},
  {at: 466, file: 'pop', vol: 0.4, dur: 10},
  {at: 494, file: 'pop', vol: 0.4, dur: 10},
  {at: 576, file: 'ding', vol: 0.35, dur: 25},
  {at: 576, file: 'pop', vol: 0.4, dur: 10},
  {at: 586, file: 'pop', vol: 0.4, dur: 10},
  {at: 596, file: 'pop', vol: 0.4, dur: 10},
  {at: 706, file: 'pop', vol: 0.4, dur: 10},
  {at: 750, file: 'pop', vol: 0.4, dur: 10},
  {at: 886, file: 'pop', vol: 0.4, dur: 10},
  {at: 934, file: 'pop', vol: 0.4, dur: 10},
  {at: 1066, file: 'pop', vol: 0.4, dur: 10},
  {at: 1094, file: 'pop', vol: 0.4, dur: 10},
  {at: 1156, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 1246, file: 'pop', vol: 0.4, dur: 10},
  {at: 1290, file: 'pop', vol: 0.4, dur: 10},
  {at: 1506, file: 'ding', vol: 0.5, dur: 30},
  {at: 1506, file: 'pop', vol: 0.4, dur: 10},
];

// もしもブラックホールが東京に5秒間現れたら
// 場面の開始：0 / 210 / 450 / 690 / 990 / 1290 / 1500 / 1710
export const SFX_BH: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'wind', vol: 0.25, dur: 150},
  {at: 150, file: 'boom', vol: 0.6, dur: 45},
  {at: 152, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 234, file: 'pop', vol: 0.4, dur: 10},
  {at: 450, file: 'rumble', vol: 0.5, dur: 240},
  {at: 456, file: 'whoosh', vol: 0.6, dur: 25},
  {at: 690, file: 'rumble', vol: 0.6, dur: 300},
  {at: 802, file: 'pop', vol: 0.4, dur: 10},
  {at: 896, file: 'pop', vol: 0.4, dur: 10},
  {at: 990, file: 'rumble', vol: 0.6, dur: 300},
  {at: 1140, file: 'hit', vol: 0.5, dur: 20},
  {at: 1156, file: 'pop', vol: 0.4, dur: 10},
  {at: 1290, file: 'rumble', vol: 0.6, dur: 150},
  {at: 1440, file: 'boom', vol: 0.9, dur: 60},
  {at: 1442, file: 'glass', vol: 0.4, dur: 40},
  {at: 1500, file: 'wind', vol: 0.4, dur: 200},
  {at: 1500, file: 'rumble', vol: 0.4, dur: 200},
  {at: 1710, file: 'wind', vol: 0.35, dur: 210},
  {at: 1816, file: 'ding', vol: 0.45, dur: 30},
];

// もしも富士山が噴火したら
// 場面の開始：0 / 240 / 480 / 720 / 930 / 1140 / 1350 / 1590
export const SFX_FUJI: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'boom', vol: 0.8, dur: 45},
  {at: 0, file: 'rumble', vol: 0.7, dur: 66},
  {at: 22, file: 'hit', vol: 0.35, dur: 20},
  {at: 60, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 66, file: 'wind', vol: 0.25, dur: 70},
  {at: 136, file: 'boom', vol: 0.9, dur: 60},
  {at: 138, file: 'rumble', vol: 0.8, dur: 170},
  {at: 174, file: 'hit', vol: 0.3, dur: 20},
  {at: 197, file: 'hit', vol: 0.3, dur: 20},
  {at: 231, file: 'hit', vol: 0.3, dur: 20},
  {at: 306, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 336, file: 'pop', vol: 0.4, dur: 10},
  {at: 366, file: 'pop', vol: 0.4, dur: 10},
  {at: 306, file: 'wind', vol: 0.4, dur: 240},
  {at: 546, file: 'wind', vol: 0.45, dur: 240},
  {at: 666, file: 'pop', vol: 0.3, dur: 10},
  {at: 786, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 836, file: 'ding', vol: 0.45, dur: 25},
  {at: 996, file: 'wind', vol: 0.5, dur: 210},
  {at: 1046, file: 'ding', vol: 0.45, dur: 25},
  {at: 1016, file: 'rumble', vol: 0.3, dur: 180},
  {at: 1206, file: 'wind', vol: 0.5, dur: 210},
  {at: 1256, file: 'ding', vol: 0.4, dur: 25},
  {at: 1246, file: 'hit', vol: 0.3, dur: 20},
  {at: 1286, file: 'hit', vol: 0.3, dur: 20},
  {at: 1326, file: 'hit', vol: 0.3, dur: 20},
  {at: 1416, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 1476, file: 'ding', vol: 0.45, dur: 25},
  {at: 1656, file: 'wind', vol: 0.35, dur: 210},
  {at: 1772, file: 'pop', vol: 0.45, dur: 10},
];

// 「もしも地球の真ん中まで掘り進めたら？」 場面の開始：d0 0 / d1 66 / d2 276 / d3 516 / d4 716 / d5 926 / d6 1166 / d7 1406 / d8 1676
export const SFX_DIG: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'boom', vol: 0.7, dur: 45},
  {at: 0, file: 'rumble', vol: 0.7, dur: 66},
  {at: 52, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 66, file: 'wind', vol: 0.2, dur: 210},
  {at: 90, file: 'ding', vol: 0.4, dur: 25},
  {at: 66 + 120, file: 'rumble', vol: 0.45, dur: 90},
  {at: 276, file: 'rumble', vol: 0.45, dur: 240},
  {at: 276 + 24, file: 'ding', vol: 0.4, dur: 25},
  {at: 276 + 130, file: 'pop', vol: 0.4, dur: 10},
  {at: 516, file: 'rumble', vol: 0.5, dur: 200},
  {at: 516 + 96, file: 'ding', vol: 0.45, dur: 25},
  {at: 716, file: 'rumble', vol: 0.5, dur: 210},
  {at: 716 + 116, file: 'ding', vol: 0.4, dur: 25},
  {at: 926, file: 'wind', vol: 0.35, dur: 240},
  {at: 926 + 40, file: 'ding', vol: 0.4, dur: 25},
  {at: 926 + 150, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 926 + 158, file: 'boom', vol: 0.75, dur: 60},
  {at: 1166, file: 'rumble', vol: 0.5, dur: 240},
  {at: 1166 + 30, file: 'ding', vol: 0.4, dur: 25},
  {at: 1166 + 132, file: 'ding', vol: 0.4, dur: 25},
  {at: 1166 + 196, file: 'hit', vol: 0.5, dur: 20},
  {at: 1406 + 100, file: 'pop', vol: 0.35, dur: 10},
  {at: 1406 + 186, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 1406 + 190, file: 'ding', vol: 0.4, dur: 25},
  {at: 1676, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 1676 + 120, file: 'pop', vol: 0.4, dur: 10},
  {at: 1676 + 126, file: 'pop', vol: 0.4, dur: 10},
];

// 「もしも蚊が絶滅したら？」 場面の開始：k0 0 / k1 66 / k2 276 / k3 486 / k4 696 / k5 936 / k6 1146 / k7 1386 / k8 1596
export const SFX_KA: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'hit', vol: 0.45, dur: 20},
  {at: 0, file: 'rumble', vol: 0.35, dur: 66},
  {at: 56, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 66, file: 'wind', vol: 0.2, dur: 210},
  {at: 66 + 14, file: 'ding', vol: 0.4, dur: 25},
  {at: 66 + 96, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 66 + 100, file: 'glass', vol: 0.35, dur: 30},
  {at: 276, file: 'wind', vol: 0.15, dur: 210},
  {at: 486 + 20, file: 'pop', vol: 0.45, dur: 10},
  {at: 486 + 70, file: 'pop', vol: 0.45, dur: 10},
  {at: 486 + 125, file: 'pop', vol: 0.45, dur: 10},
  {at: 486 + 170, file: 'pop', vol: 0.45, dur: 10},
  {at: 696 + 30, file: 'ding', vol: 0.45, dur: 25},
  {at: 936, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 1146, file: 'wind', vol: 0.35, dur: 240},
  {at: 1386 + 30, file: 'ding', vol: 0.45, dur: 25},
  {at: 1596, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 1596 + 14, file: 'pop', vol: 0.35, dur: 10},
];

// 「もしも海の水が全部消えたら？」 場面の開始：u0 0 / u1 66 / u2 306 / u3 516 / u4 786 / u5 996 / u6 1206 / u7 1416
export const SFX_UMI: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'whoosh', vol: 0.6, dur: 30},
  {at: 0, file: 'rumble', vol: 0.6, dur: 66},
  {at: 66, file: 'wind', vol: 0.25, dur: 240},
  {at: 66 + 60, file: 'pop', vol: 0.3, dur: 10},
  {at: 66 + 130, file: 'pop', vol: 0.3, dur: 10},
  {at: 306, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 306 + 90, file: 'ding', vol: 0.45, dur: 25},
  {at: 516 + 30, file: 'ding', vol: 0.45, dur: 25},
  {at: 516 + 136, file: 'rumble', vol: 0.45, dur: 60},
  {at: 516 + 150, file: 'pop', vol: 0.4, dur: 10},
  {at: 786, file: 'wind', vol: 0.35, dur: 210},
  {at: 996, file: 'wind', vol: 0.4, dur: 210},
  {at: 1206, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 1416, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 1416 + 100, file: 'rumble', vol: 0.35, dur: 90},
  {at: 1416 + 130, file: 'ding', vol: 0.4, dur: 25},
];

// 「もしもカップルの喧嘩に審判がつく世界だったら？」 場面の開始：r0 0 / r1 66 / r2 306 / r3 516 / r4 726 / r5 966 / r6 1176 / r7 1416
export const SFX_REF: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'whoosh', vol: 0.4, dur: 20},
  {at: 6, file: 'whistle', vol: 0.8, dur: 30},
  {at: 13, file: 'hit', vol: 0.45, dur: 20},
  {at: 66 + 108, file: 'whistle', vol: 0.8, dur: 30},
  {at: 66 + 118, file: 'hit', vol: 0.45, dur: 20},
  {at: 306 + 104, file: 'whistle', vol: 0.8, dur: 30},
  {at: 306 + 110, file: 'pop', vol: 0.4, dur: 10},
  {at: 516 + 100, file: 'whistle', vol: 0.8, dur: 30},
  {at: 516 + 106, file: 'pop', vol: 0.4, dur: 10},
  {at: 726 + 108, file: 'whistle', vol: 0.8, dur: 30},
  {at: 726 + 120, file: 'ding', vol: 0.45, dur: 25},
  {at: 966 + 102, file: 'whistle', vol: 0.8, dur: 30},
  {at: 966 + 108, file: 'ding', vol: 0.4, dur: 25},
  {at: 1176 + 92, file: 'whistle', vol: 0.85, dur: 30},
  {at: 1176 + 100, file: 'boom', vol: 0.45, dur: 40},
  {at: 1176 + 140, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 1416 + 120, file: 'whistle', vol: 0.9, dur: 40},
  {at: 1416 + 126, file: 'ding', vol: 0.45, dur: 25},
];

// 「もしも頭の上に年収が表示される世界だったら？」 場面の開始：n0 0 / n1 66 / n2 306 / n3 546 / n4 786 / n5 1026 / n6 1266
export const SFX_NEN: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'coins', vol: 0.5, dur: 40},
  {at: 0, file: 'wind', vol: 0.25, dur: 66},
  {at: 66 + 40, file: 'ding', vol: 0.45, dur: 25},
  {at: 306 + 100, file: 'coin', vol: 0.5, dur: 20},
  {at: 306 + 110, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 546 + 120, file: 'pop', vol: 0.35, dur: 10},
  {at: 786 + 60, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 786 + 150, file: 'coins', vol: 0.4, dur: 40},
  {at: 1026 + 10, file: 'pop', vol: 0.3, dur: 10},
  {at: 1026 + 80, file: 'pop', vol: 0.3, dur: 10},
  {at: 1026 + 150, file: 'pop', vol: 0.3, dur: 10},
  {at: 1266 + 10, file: 'ding', vol: 0.4, dur: 25},
  {at: 1266 + 216, file: 'glass', vol: 0.3, dur: 30},
];

// 「もしも1日の会話に文字数制限がある世界だったら？」 場面の開始：m0 0 / m1 66 / m2 306 / m3 546 / m4 786 / m5 1026 / m6 1266
export const SFX_MOJI: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'pop', vol: 0.5, dur: 10},
  {at: 6, file: 'coins', vol: 0.45, dur: 36},
  {at: 66 + 6, file: 'pop', vol: 0.35, dur: 10},
  {at: 66 + 44, file: 'pop', vol: 0.35, dur: 10},
  {at: 66 + 82, file: 'pop', vol: 0.35, dur: 10},
  {at: 66 + 110, file: 'hit', vol: 0.45, dur: 20},
  {at: 306 + 8, file: 'pop', vol: 0.4, dur: 10},
  {at: 306 + 62, file: 'pop', vol: 0.4, dur: 10},
  {at: 306 + 116, file: 'pop', vol: 0.4, dur: 10},
  {at: 306 + 160, file: 'hit', vol: 0.35, dur: 20},
  {at: 546, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 786 + 40, file: 'ding', vol: 0.3, dur: 25},
  {at: 786 + 150, file: 'glass', vol: 0.35, dur: 30},
  {at: 1026 + 40, file: 'pop', vol: 0.4, dur: 10},
  {at: 1026 + 72, file: 'coins', vol: 0.35, dur: 40},
  {at: 1266 + 126, file: 'ding', vol: 0.4, dur: 25},
];

// 「もしも人類が眠らなくて良くなったら？」 場面の開始：s0 0 / s1 66 / s2 306 / s3 546 / s4 786 / s5 1026 / s6 1266
export const SFX_NEMU: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 0, file: 'wind', vol: 0.25, dur: 66},
  {at: 66 + 20, file: 'ding', vol: 0.4, dur: 25},
  {at: 66 + 124, file: 'pop', vol: 0.3, dur: 10},
  {at: 306, file: 'wind', vol: 0.3, dur: 240},
  {at: 546 + 10, file: 'hit', vol: 0.35, dur: 20},
  {at: 786 + 10, file: 'coins', vol: 0.35, dur: 40},
  {at: 1026 + 40, file: 'ding', vol: 0.4, dur: 25},
  {at: 1026 + 70, file: 'glass', vol: 0.3, dur: 30},
  {at: 1266 + 146, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 1266 + 152, file: 'pop', vol: 0.4, dur: 10},
];

// 「もしも地球上からハエがいなくなったら？」 場面の開始：h0 0 / h1 66 / h2 276 / h3 486 / h4 726 / h5 936 / h6 1176 / h7 1416 / h8 1596
export const SFX_HAE: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'buzz', vol: 0.5, dur: 46},
  {at: 46, file: 'glass', vol: 0.35, dur: 30},
  {at: 56, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 66, file: 'buzz', vol: 0.35, dur: 100},
  {at: 66 + 100, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 66 + 104, file: 'glass', vol: 0.3, dur: 30},
  {at: 276 + 10, file: 'ding', vol: 0.4, dur: 25},
  {at: 486, file: 'wind', vol: 0.2, dur: 240},
  {at: 726 + 36, file: 'pop', vol: 0.4, dur: 10},
  {at: 726 + 130, file: 'pop', vol: 0.4, dur: 10},
  {at: 936, file: 'wind', vol: 0.2, dur: 240},
  {at: 1176 + 120, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 1416 + 30, file: 'ding', vol: 0.3, dur: 25},
  {at: 1596 + 116, file: 'pop', vol: 0.45, dur: 10},
  {at: 1596 + 146, file: 'ding', vol: 0.45, dur: 25},
];

// 「もしも地球上からダニがいなくなったら？」 場面の開始：m0 0 / m1 66 / m2 276 / m3 486 / m4 726 / m5 936 / m6 1176 / m7 1386
export const SFX_DANI: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.3, dur: 46},
  {at: 46, file: 'glass', vol: 0.35, dur: 30},
  {at: 56, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 66 + 100, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 66 + 104, file: 'glass', vol: 0.3, dur: 30},
  {at: 276 + 10, file: 'ding', vol: 0.35, dur: 25},
  {at: 486, file: 'wind', vol: 0.25, dur: 240},
  {at: 726, file: 'buzz', vol: 0.3, dur: 66},
  {at: 726 + 110, file: 'ding', vol: 0.4, dur: 25},
  {at: 936, file: 'wind', vol: 0.3, dur: 240},
  {at: 1176, file: 'wind', vol: 0.4, dur: 210},
  {at: 1176 + 110, file: 'rumble', vol: 0.35, dur: 100},
  {at: 1386 + 100, file: 'whoosh', vol: 0.5, dur: 25},
  {at: 1386 + 106, file: 'rumble', vol: 0.5, dur: 70},
  {at: 1386 + 122, file: 'hit', vol: 0.4, dur: 20},
];

// 「もしもスズメバチが地球上から消えたら？」 場面の開始：s0 0 / s1 66 / s2 276 / s3 486 / s4 726 / s5 966 / s6 1176
export const SFX_SUZU: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'buzz', vol: 0.55, dur: 46},
  {at: 4, file: 'hit', vol: 0.25, dur: 8},
  {at: 18, file: 'hit', vol: 0.25, dur: 8},
  {at: 32, file: 'hit', vol: 0.25, dur: 8},
  {at: 46, file: 'glass', vol: 0.35, dur: 30},
  {at: 56, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 66, file: 'buzz', vol: 0.45, dur: 100},
  {at: 66 + 100, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 66 + 104, file: 'glass', vol: 0.3, dur: 30},
  {at: 276, file: 'wind', vol: 0.2, dur: 210},
  {at: 486 + 122, file: 'ding', vol: 0.4, dur: 25},
  {at: 726 + 110, file: 'pop', vol: 0.35, dur: 10},
  {at: 726 + 150, file: 'pop', vol: 0.35, dur: 10},
  {at: 726 + 190, file: 'pop', vol: 0.35, dur: 10},
  {at: 966, file: 'wind', vol: 0.2, dur: 210},
  {at: 1176 + 116, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 1176 + 124, file: 'hit', vol: 0.4, dur: 20},
];

// もしも北海道が無くなったら？（ショート）
export const SFX_HKS: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.5, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 106, file: 'ding', vol: 0.3, dur: 25},
  {at: 276 + 20, file: 'pop', vol: 0.35, dur: 10},
  {at: 476 + 10, file: 'pop', vol: 0.3, dur: 10},
  {at: 646 + 10, file: 'pop', vol: 0.3, dur: 10},
  {at: 796 + 110, file: 'coins', vol: 0.35, dur: 40},
  {at: 996 + 10, file: 'ding', vol: 0.35, dur: 25},
  {at: 996 + 60, file: 'hit', vol: 0.25, dur: 10},
  {at: 1166, file: 'ice', vol: 0.35, dur: 60},
  {at: 1316 + 116, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 1316 + 124, file: 'hit', vol: 0.35, dur: 10},
];

// もしも沖縄県が消えたら？（ショート）
export const SFX_OKI: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.45, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 102, file: 'ding', vol: 0.3, dur: 25},
  {at: 266 + 8, file: 'pop', vol: 0.35, dur: 10},
  {at: 266 + 100, file: 'hit', vol: 0.3, dur: 10},
  {at: 436 + 10, file: 'pop', vol: 0.3, dur: 10},
  {at: 436 + 106, file: 'pop', vol: 0.3, dur: 10},
  {at: 806 + 10, file: 'ding', vol: 0.35, dur: 25},
  {at: 976 + 60, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 1176 + 40, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 1336 + 4, file: 'ding', vol: 0.3, dur: 25},
  {at: 1336 + 124, file: 'whoosh', vol: 0.4, dur: 25},
];

// もしも東京都が無くなったら？（ショート）
export const SFX_TK: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.45, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 102, file: 'ding', vol: 0.3, dur: 25},
  {at: 266 + 124, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 266 + 130, file: 'glass', vol: 0.25, dur: 30},
  {at: 496 + 60, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 666 + 30, file: 'hit', vol: 0.25, dur: 10},
  {at: 666 + 48, file: 'hit', vol: 0.25, dur: 10},
  {at: 666 + 66, file: 'hit', vol: 0.25, dur: 10},
  {at: 836 + 150, file: 'pop', vol: 0.3, dur: 10},
  {at: 836 + 165, file: 'pop', vol: 0.3, dur: 10},
  {at: 1066 + 40, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 1066 + 120, file: 'pop', vol: 0.3, dur: 10},
  {at: 1066 + 130, file: 'pop', vol: 0.3, dur: 10},
  {at: 1066 + 140, file: 'pop', vol: 0.3, dur: 10},
  {at: 1066 + 206, file: 'ding', vol: 0.4, dur: 25},
];

// もしも京都府が無くなったら？（ショート）
export const SFX_KT: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.45, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 106, file: 'ding', vol: 0.3, dur: 25},
  {at: 276 + 20, file: 'ding', vol: 0.3, dur: 25},
  {at: 476 + 108, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 476 + 114, file: 'glass', vol: 0.25, dur: 30},
  {at: 676 + 70, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 856 + 60, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 1036 + 20, file: 'hit', vol: 0.3, dur: 10},
  {at: 1036 + 50, file: 'hit', vol: 0.3, dur: 10},
  {at: 1036 + 120, file: 'pop', vol: 0.3, dur: 10},
  {at: 1036 + 130, file: 'pop', vol: 0.3, dur: 10},
  {at: 1036 + 140, file: 'pop', vol: 0.3, dur: 10},
  {at: 1036 + 206, file: 'ding', vol: 0.4, dur: 25},
];

// もしも大阪府が無くなったら？（ショート）
export const SFX_OS: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.45, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 106, file: 'ding', vol: 0.3, dur: 25},
  {at: 276 + 10, file: 'ding', vol: 0.3, dur: 25},
  {at: 456 + 100, file: 'pop', vol: 0.25, dur: 10},
  {at: 456 + 125, file: 'pop', vol: 0.25, dur: 10},
  {at: 456 + 150, file: 'pop', vol: 0.25, dur: 10},
  {at: 656 + 90, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 846 + 60, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 846 + 66, file: 'glass', vol: 0.25, dur: 30},
  {at: 1016 + 16, file: 'hit', vol: 0.3, dur: 10},
  {at: 1016 + 40, file: 'hit', vol: 0.3, dur: 10},
  {at: 1016 + 64, file: 'hit', vol: 0.3, dur: 10},
  {at: 1016 + 130, file: 'pop', vol: 0.3, dur: 10},
  {at: 1016 + 140, file: 'pop', vol: 0.3, dur: 10},
  {at: 1016 + 150, file: 'pop', vol: 0.3, dur: 10},
  {at: 1016 + 216, file: 'ding', vol: 0.4, dur: 25},
];

// もしも愛知県が無くなったら？（ショート）
export const SFX_AI: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.45, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 106, file: 'ding', vol: 0.3, dur: 25},
  {at: 276 + 106, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 476 + 120, file: 'hit', vol: 0.3, dur: 10},
  {at: 656 + 80, file: 'pop', vol: 0.3, dur: 10},
  {at: 656 + 105, file: 'pop', vol: 0.3, dur: 10},
  {at: 656 + 130, file: 'pop', vol: 0.3, dur: 10},
  {at: 836 + 64, file: 'whoosh', vol: 0.4, dur: 25},
  {at: 836 + 70, file: 'glass', vol: 0.25, dur: 30},
  {at: 1006 + 12, file: 'hit', vol: 0.3, dur: 10},
  {at: 1006 + 30, file: 'hit', vol: 0.3, dur: 10},
  {at: 1006 + 48, file: 'hit', vol: 0.3, dur: 10},
  {at: 1006 + 66, file: 'hit', vol: 0.3, dur: 10},
  {at: 1006 + 130, file: 'pop', vol: 0.3, dur: 10},
  {at: 1006 + 140, file: 'pop', vol: 0.3, dur: 10},
  {at: 1006 + 150, file: 'pop', vol: 0.3, dur: 10},
  {at: 1006 + 220, file: 'ding', vol: 0.4, dur: 25},
];

// もしも福岡県が無くなったら？（ショート）
export const SFX_FK: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.45, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 106, file: 'ding', vol: 0.3, dur: 25},
  {at: 276 + 100, file: 'rumble', vol: 0.4, dur: 80},
  {at: 276 + 130, file: 'boom', vol: 0.3, dur: 40},
  {at: 496 + 20, file: 'wind', vol: 0.25, dur: 120},
  {at: 496 + 90, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 676 + 80, file: 'pop', vol: 0.25, dur: 10},
  {at: 676 + 94, file: 'pop', vol: 0.25, dur: 10},
  {at: 676 + 108, file: 'pop', vol: 0.25, dur: 10},
  {at: 676 + 122, file: 'pop', vol: 0.25, dur: 10},
  {at: 876 + 90, file: 'glass', vol: 0.3, dur: 30},
  {at: 1066 + 10, file: 'wind', vol: 0.25, dur: 280},
  {at: 1066 + 206, file: 'ding', vol: 0.35, dur: 25},
];

// もしも四国が無くなったら？（ショート）
export const SFX_SK: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.45, dur: 60},
  {at: 22, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 106, file: 'ding', vol: 0.3, dur: 25},
  {at: 276 + 100, file: 'rumble', vol: 0.4, dur: 80},
  {at: 276 + 128, file: 'boom', vol: 0.3, dur: 40},
  {at: 496 + 4, file: 'wind', vol: 0.25, dur: 180},
  {at: 686 + 70, file: 'pop', vol: 0.22, dur: 10},
  {at: 686 + 84, file: 'pop', vol: 0.22, dur: 10},
  {at: 686 + 98, file: 'pop', vol: 0.22, dur: 10},
  {at: 686 + 112, file: 'pop', vol: 0.22, dur: 10},
  {at: 686 + 126, file: 'pop', vol: 0.22, dur: 10},
  {at: 686 + 140, file: 'glass', vol: 0.25, dur: 30},
  {at: 876 + 80, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 876 + 90, file: 'wind', vol: 0.2, dur: 90},
  {at: 1056 + 118, file: 'glass', vol: 0.35, dur: 30},
  {at: 1056 + 180, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 1056 + 216, file: 'ding', vol: 0.35, dur: 25},
];

// もしも地球上から車が無くなったら？（ショート）
export const SFX_CAR: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'rumble', vol: 0.3, dur: 34},
  {at: 34, file: 'whoosh', vol: 0.45, dur: 25},
  {at: 40, file: 'glass', vol: 0.3, dur: 30},
  {at: 66 + 108, file: 'ding', vol: 0.3, dur: 25},
  {at: 266 + 4, file: 'wind', vol: 0.2, dur: 190},
  {at: 466 + 80, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 466 + 96, file: 'hit', vol: 0.3, dur: 10},
  {at: 466 + 104, file: 'hit', vol: 0.25, dur: 10},
  {at: 466 + 112, file: 'hit', vol: 0.25, dur: 10},
  {at: 676 + 10, file: 'whistle', vol: 0.12, dur: 90},
  {at: 856 + 106, file: 'ding', vol: 0.35, dur: 25},
  {at: 856 + 212, file: 'coins', vol: 0.2, dur: 40},
  {at: 856 + 326, file: 'pop', vol: 0.3, dur: 12},
];

// もしも50人で無人島に取り残されたら？（ショート）
// 場面の始まり：s1 66, s2 256, s3 486, s4 696, s5 916
export const SFX_ISLE: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'wind', vol: 0.25, dur: 250},
  {at: 20, file: 'whoosh', vol: 0.35, dur: 25},
  {at: 66 + 4, file: 'ding', vol: 0.25, dur: 25},
  {at: 256 + 4, file: 'ding', vol: 0.25, dur: 25},
  {at: 256 + 112, file: 'whoosh', vol: 0.3, dur: 25},
  {at: 486 + 4, file: 'ding', vol: 0.25, dur: 25},
  {at: 696 + 4, file: 'ding', vol: 0.25, dur: 25},
  {at: 916 + 4, file: 'rumble', vol: 0.35, dur: 220},
  {at: 916 + 226, file: 'pop', vol: 0.3, dur: 12},
];

// もしも日本が社会主義になったら？（ショート）
// 場面の始まり：s1 66, s2 266, s3 496, s4 756
export const SFX_SOC: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 10, file: 'pop', vol: 0.3, dur: 12},
  {at: 66 + 4, file: 'rumble', vol: 0.15, dur: 190},
  {at: 266 + 8, file: 'ding', vol: 0.3, dur: 25},
  {at: 496 + 8, file: 'buzz', vol: 0.2, dur: 25},
  {at: 496 + 126, file: 'pop', vol: 0.3, dur: 12},
  {at: 756 + 4, file: 'ding', vol: 0.3, dur: 25},
  {at: 756 + 130, file: 'pop', vol: 0.25, dur: 12},
  {at: 756 + 250, file: 'hit', vol: 0.2, dur: 10},
  {at: 756 + 264, file: 'hit', vol: 0.2, dur: 10},
  {at: 756 + 278, file: 'hit', vol: 0.2, dur: 10},
];

// もしも高級車を買ったら？（ショート）
// 場面の始まり：s1 66, s2 216, s3 436, s4 636, s5 876, s6 1066
export const SFX_LUX: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 6, file: 'glass', vol: 0.3, dur: 30},
  {at: 216 + 4, file: 'wind', vol: 0.15, dur: 100},
  {at: 216 + 108, file: 'ding', vol: 0.25, dur: 25},
  {at: 436 + 50, file: 'rumble', vol: 0.2, dur: 50},
  {at: 436 + 100, file: 'ding', vol: 0.25, dur: 25},
  {at: 636 + 8, file: 'buzz', vol: 0.15, dur: 25},
  {at: 636 + 120, file: 'coin', vol: 0.3, dur: 30},
  {at: 876 + 10, file: 'coins', vol: 0.2, dur: 40},
  {at: 1066 + 120, file: 'ding', vol: 0.3, dur: 25},
  {at: 1066 + 248, file: 'hit', vol: 0.45, dur: 15},
  {at: 1066 + 250, file: 'boom', vol: 0.15, dur: 30},
];

// もしも降雪量が2倍になったら？（ショート）
// 場面の始まり：s1 66, s2 276, s3 496, s4 716
export const SFX_SNOW: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'wind', vol: 0.3, dur: 270},
  {at: 66 + 110, file: 'ding', vol: 0.3, dur: 25},
  {at: 276 + 30, file: 'hit', vol: 0.2, dur: 12},
  {at: 276 + 60, file: 'hit', vol: 0.2, dur: 12},
  {at: 276 + 90, file: 'hit', vol: 0.2, dur: 12},
  {at: 496 + 4, file: 'rumble', vol: 0.25, dur: 200},
  {at: 716 + 4, file: 'wind', vol: 0.25, dur: 370},
  {at: 716 + 150, file: 'pop', vol: 0.3, dur: 12},
  {at: 716 + 256, file: 'ding', vol: 0.3, dur: 25},
];
