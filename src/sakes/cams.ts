import type {CamKey} from '../lib/CameraRig';
const LIN = (t: number) => t;
// 横長用に作った場面を縦長で見せるためのカメラ（未指定の場面は元のカメラのまま）
const liver = (d: number): CamKey[] => [
  {f: 0, pos: [0, 0.3, 12.2], look: [0, 0.15, 0], fov: 38},
  {f: d, pos: [1.1, 0.2, 11.2], look: [0, 0.15, 0], fov: 38, ease: LIN},
];
export const SHOT_KEYS: Record<string, (d: number) => CamKey[]> = {
  liverBad: liver,
  liverOk: liver,
  moon: (d) => [
    {f: 0, pos: [-2.8, 1.9, 5.8], look: [-0.7, 1.15, -0.6], fov: 52},
    {f: d, pos: [-2.0, 1.7, 5.0], look: [-0.55, 1.1, -0.6], fov: 50, ease: LIN},
  ],
  alley: (d) => [
    {f: 0, pos: [-0.5, 1.6, 5.0], look: [1.1, 1.6, -3.2], fov: 50},
    {f: d, pos: [0.1, 1.5, 1.2], look: [1.4, 1.7, -3.0], fov: 48, ease: LIN},
  ],
  boot: (d) => [
    {f: 0, pos: [-5.5, 2.3, 9.5], look: [0.6, 1.2, 0], fov: 44},
    {f: d, pos: [-3.8, 2.1, 8.8], look: [0.6, 1.2, 0], fov: 42, ease: LIN},
  ],
  toast: (d) => [
    {f: 0, pos: [0.55, 1.55, 2.7], look: [0, 1.12, 0], fov: 42},
    {f: d, pos: [-0.35, 1.5, 2.4], look: [0, 1.12, 0], fov: 40, ease: LIN},
  ],
};
