import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey, sampleCam} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {project} from '../lib/project';
import {Human, OUTFITS, Outfit, Pose, pose} from '../three/Human';
import {SkyDome} from '../three/Landscape';
import {Bubble, Counter, Vignette} from './Overlay';
import {countChars, LINES} from './script';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const Box: React.FC<{p: V3; s: V3; c: string; r?: number; e?: string; ei?: number; rot?: V3; m?: number}> = ({p, s, c, r = 0.8, e, ei = 0, rot = [0, 0, 0], m = 0}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} />
  </mesh>
);
const HANDHELD = {from: 0, dur: 5000, amp: 0.03};
const HEAD = 1.86;
const outfitOf = (i: number): Outfit => {
  const r = mulberry32(i * 7 + 3);
  const shirts = ['#e8eef5', '#2a3a5a', '#c94f4f', '#4f7fc9', '#f2c14e', '#5aa36e', '#3a3a44', '#e8a0a8', '#9b6fc9', '#d8d2c8'];
  return {...OUTFITS[i % OUTFITS.length], shirt: shirts[Math.floor(r() * shirts.length)], pants: ['#2f3e5c', '#3b3b44', '#c8b79a', '#30343f', '#1e2228'][Math.floor(r() * 5)]};
};

// ---------- 頭の上の表示（残り文字数・ふきだし） ----------
type Talker = {head: V3; n: number; flash?: number; bubble?: {text: string; k: number; side?: 1 | -1}; hideCounter?: boolean};
const Talk: React.FC<{keys: CamKey[]; people: Talker[]}> = ({keys, people}) => {
  const f = useCurrentFrame();
  const cam = sampleCam(keys, f).pos;
  const items = people
    .map((t) => {
      const at: V3 = [t.head[0], t.head[1] + 0.3, t.head[2]];
      const p = project(keys, f, at);
      const dist = Math.hypot(at[0] - cam[0], at[1] - cam[1], at[2] - cam[2]);
      return {t, p, s: Math.max(0.45, Math.min(1.4, 8 / dist))};
    })
    .filter((i) => Number.isFinite(i.p.x))
    .sort((a, b) => a.s - b.s);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {items.map((i, k) => (!i.t.hideCounter ? <Counter key={'c' + k} x={i.p.x} y={i.p.y} scale={i.s} n={i.t.n} flash={i.t.flash} /> : null))}
      {items.map((i, k) => (i.t.bubble ? <Bubble key={'b' + k} x={i.p.x} y={i.p.y - 78 * i.s} scale={i.s} text={i.t.bubble.text} k={i.t.bubble.k} side={i.t.bubble.side} /> : null))}
    </AbsoluteFill>
  );
};
// 話している間に、文字数をなめらかに減らす
const spend = (f: number, from: number, at: number, dur: number, used: number) => from - used * sm((f - at) / dur);
const bubbleK = (f: number, a: number, b: number) => interpolate(f, [a, a + 6, b - 6, b], [0, 1, 1, 0], clamp);
const talkPose = (f: number, on: boolean, base: Partial<Pose> = {}): Pose => pose({head: on ? -0.06 + 0.06 * Math.sin(f * 0.6) : 0, rSh: [on ? 0.6 + 0.2 * Math.sin(f * 0.3) : 0.1, 0.15], rEl: on ? 1.2 : 0.2, ...base});

// ---------- 0. 冒頭：朝の駅のホーム ----------
const PLATFORM = (() => {
  const r = mulberry32(3);
  return Array.from({length: 10}).map((_, i) => ({x: -4 + (i % 5) * 2 + (r() - 0.5) * 0.6, z: -2.5 - Math.floor(i / 5) * 2.2 + (r() - 0.5) * 0.6, ry: (r() - 0.5) * 1.2, n: [100, 92, 64, 100, 77, 88, 100, 55, 96, 70][i], out: outfitOf(i + 5), long: r() < 0.45}));
})();
const CAM_0: CamKey[] = [
  {f: 0, pos: [1.4, 1.9, 6.4], look: [0.3, 2.75, 0], fov: 48},
  {f: 66, pos: [1.0, 1.85, 5.7], look: [0.3, 2.75, 0], fov: 48, ease: LIN},
];
export const M0: React.FC = () => {
  const f = useCurrentFrame();
  const used = countChars(LINES.morning);
  const n = spend(f, 100, 4, 30, used);
  const flash = f > 4 && f < 40 ? 0.5 + 0.5 * Math.sin(f * 0.8) : 0;
  const people: Talker[] = [
    {head: [-0.5, HEAD, 0.6], n, flash, bubble: {text: LINES.morning, k: f < 60 ? 1 : 1 - (f - 60) / 6, side: 1}},
    {head: [0.9, HEAD, 0.4], n: 100},
    ...PLATFORM.map((p) => ({head: [p.x, HEAD, p.z] as V3, n: p.n})),
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#c8d8e8" shadows={false} fog={['#d8e4ee', 14, 50]}>
        <CameraRig keys={CAM_0} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffffff', '#8a8a90', 1.1]} />
        <directionalLight position={[6, 10, 8]} intensity={1.6} color="#fff4e0" />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, -2]} s={[30, 0.1, 12]} c="#b8b8b4" />
        <Box p={[0, 0.005, 3.2]} s={[30, 0.01, 0.4]} c="#f2c230" />
        <Box p={[0, -0.6, 5.5]} s={[30, 1.1, 4]} c="#5a5a5e" />
        {/* 屋根と柱 */}
        <Box p={[0, 3.6, -2]} s={[30, 0.15, 10]} c="#e8eaee" />
        {[-6, -2, 2, 6].map((x) => (
          <Box key={x} p={[x, 1.8, -3]} s={[0.25, 3.6, 0.25]} c="#d8dce2" />
        ))}
        {/* 発車案内 */}
        <Box p={[-2, 3.1, -3]} s={[1.6, 0.4, 0.06]} c="#1a1a22" e="#ff9a3a" ei={0.6} />
        {PLATFORM.map((p, i) => (
          <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={p.out} p={pose({head: 0.25, rSh: [0.9, 0.1], rEl: 1.6})} longHair={p.long} />
        ))}
        {/* 元気にあいさつする人と、同僚 */}
        <Human position={[-0.5, 0, 0.6]} rotation={[0, 1.1, 0]} outfit={{shirt: '#f2c14e', pants: '#2f3e5c', skin: '#f0c9ae', hair: '#3a2a20'}} p={talkPose(f, true, {lSh: [0.3, 0.3], lEl: 0.6, rSh: [2.6 + 0.2 * Math.sin(f * 0.4), 0.4], rEl: 0.3})} longHair />
        <Human position={[0.9, 0, 0.4]} rotation={[0, -1.5, 0]} outfit={{shirt: '#2a3a5a', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={pose({head: 0.05})} />
      </Stage>
      <Talk keys={CAM_0} people={people} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 1. 1日目：部長の長い朝礼 → 0文字 → ジェスチャー ----------
const STAFF = Array.from({length: 6}).map((_, i) => ({x: -2.0 + (i % 3) * 2.0, z: 1.0 + Math.floor(i / 3) * 1.3, out: outfitOf(i + 20), long: i % 2 === 1}));
const CAM_1: CamKey[] = [
  {f: 0, pos: [5.4, 2.4, 1.6], look: [0, 1.5, -1.2], fov: 48},
  {f: 240, pos: [5.0, 2.3, 2.6], look: [0, 1.5, -1.0], fov: 48, ease: LIN},
];
export const M1: React.FC = () => {
  const f = useCurrentFrame();
  const L = LINES.chorei;
  const c = L.map(countChars);
  // 部長は 48 文字残っているところから話しはじめる
  const start = c[0] + c[1] + c[2];
  let n = start;
  n = spend(f, n, 6, 26, c[0]);
  n = spend(f, n, 44, 26, c[1]);
  n = spend(f, n, 82, 26, c[2]);
  const which = f < 40 ? 0 : f < 78 ? 1 : f < 116 ? 2 : -1;
  const bk = which === 0 ? bubbleK(f, 2, 40) : which === 1 ? bubbleK(f, 40, 78) : which === 2 ? bubbleK(f, 78, 114) : 0;
  const gest = f > 118;
  const people: Talker[] = [
    {head: [0, HEAD, -1.6], n, flash: f > 108 && f < 128 ? 1 : 0, bubble: which >= 0 ? {text: L[which], k: bk, side: -1} : undefined},
    ...STAFF.map((s) => ({head: [s.x, HEAD, s.z] as V3, n: 100, hideCounter: true})),
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#e8ecf0" shadows={false}>
        <CameraRig keys={CAM_1} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffffff', '#8a90a0', 1.1]} />
        <directionalLight position={[3, 5, 4]} intensity={1.3} />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[14, 0.1, 12]} c="#9a9ea6" />
        <Box p={[0, 1.8, -3]} s={[14, 3.6, 0.1]} c="#eef0f2" />
        {/* 壁の「本日の目標」 */}
        <Box p={[2.6, 2.1, -2.94]} s={[1.8, 1.0, 0.03]} c="#ffffff" />
        <Box p={[2.6, 2.3, -2.92]} s={[1.3, 0.08, 0.01]} c="#c83a2a" />
        <Box p={[2.6, 2.0, -2.92]} s={[1.0, 0.06, 0.01]} c="#3a3a44" />
        {/* 部長：話す → 0文字になったら、大きな身ぶり */}
        <Human
          position={[0, 0, -1.6]}
          outfit={{shirt: '#f0f0ee', pants: '#2a2e38', skin: '#d6a27f', hair: '#6a6a6a'}}
          p={gest ? pose({lSh: [1.2 + 0.8 * Math.sin(f * 0.25), 0.6], rSh: [1.5 + 0.8 * Math.cos(f * 0.22), 0.5], lEl: 0.6, rEl: 0.8, head: 0.05 * Math.sin(f * 0.3), spine: 0.05 * Math.sin(f * 0.2)}) : talkPose(f, true, {lSh: [0.1, 0.1]})}
        />
        {STAFF.map((s, i) => (
          <Human key={i} position={[s.x, 0, s.z]} rotation={[0, Math.PI, 0]} outfit={s.out} p={pose({head: 0.06 * Math.sin(f * 0.05 + i), spine: 0.02 * Math.sin(f * 0.04 + i)})} longHair={s.long} />
        ))}
      </Stage>
      <Talk keys={CAM_1} people={people} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1週間：夫婦の会話は「めし」「ふろ」「ねる」 ----------
const CAM_2: CamKey[] = [
  {f: 0, pos: [-0.6, 2.3, 6.6], look: [0, 1.25, 0], fov: 46},
  {f: 240, pos: [0.8, 2.2, 5.6], look: [0.1, 1.25, 0], fov: 46, ease: LIN},
];
const SEAT = 0.47;
export const M2: React.FC = () => {
  const f = useCurrentFrame();
  const W = LINES.meshi;
  const slots = [
    [8, 50],
    [62, 104],
    [116, 158],
  ];
  let n = 6;
  slots.forEach(([a], i) => (n = spend(f, n, a + 2, 12, countChars(W[i]))));
  const idx = slots.findIndex(([a, b]) => f >= a && f < b);
  const people: Talker[] = [
    {head: [-0.75, 1.35, 0], n, flash: n <= 0.01 && f < 175 ? 1 : 0, bubble: idx >= 0 ? {text: W[idx], k: bubbleK(f, slots[idx][0], slots[idx][1]), side: 1} : undefined},
    {head: [1.1, HEAD, -0.2], n: 100},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#efe6d8" shadows={false}>
        <CameraRig keys={CAM_2} shakes={[HANDHELD]} />
        <hemisphereLight args={['#fff4e8', '#8a7058', 1.1]} />
        <directionalLight position={[3, 5, 6]} intensity={1.2} color="#fff2e0" />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 2.4, 0.5]} intensity={8} distance={8} color="#fff0d8" />
        <Box p={[0, -0.05, 0]} s={[12, 0.1, 10]} c="#b08a62" />
        <Box p={[0, 1.6, -2.5]} s={[12, 3.4, 0.1]} c="#efe6d8" />
        {/* ちゃぶ台風のテーブルといす */}
        <Box p={[0, 0.74, 0]} s={[1.0, 0.05, 0.8]} c="#8a6a4a" />
        {[-1, 1].map((x) => [-1, 1].map((z) => <Box key={x + '' + z} p={[x * 0.45, 0.36, z * 0.35]} s={[0.05, 0.72, 0.05]} c="#6a4a32" />))}
        <Box p={[-0.75, SEAT - 0.03, 0]} s={[0.46, 0.05, 0.46]} c="#6a4a32" />
        <Box p={[-0.98, SEAT + 0.4, 0]} s={[0.05, 0.8, 0.46]} c="#6a4a32" />
        {/* 新聞を読みながら、ひとことだけ言う夫 */}
        <Human position={[-0.75, SEAT - 0.96, 0]} rotation={[0, Math.PI / 2, 0]} outfit={{shirt: '#e8e2d8', pants: '#3a3a44', skin: '#d6a27f', hair: '#2b211c'}} p={pose({lHip: [1.5, 0.06], rHip: [1.5, 0.06], lKn: 1.5, rKn: 1.5, lSh: [1.1, 0.2], lEl: 1.2, rSh: [1.1, 0.2], rEl: 1.2, head: idx >= 0 ? -0.1 : 0.25})} />
        <Box p={[-0.2, 1.15, 0]} s={[0.04, 0.45, 0.6]} c="#f4f2ee" rot={[0, 0, -0.2]} />
        {/* 腰に手をあてて、あきれる妻 */}
        <Human position={[1.1, 0, -0.2]} rotation={[0, -1.4, 0]} outfit={{shirt: '#e8a0a8', pants: '#f0ece4', skin: '#f0c9ae', hair: '#3a2a20'}} p={pose({lSh: [0.25, 0.55], lEl: 1.9, rSh: [0.25, 0.55], rEl: 1.9, head: 0.05 * Math.sin(f * 0.08), spine: -0.04})} longHair />
        {/* お茶わん */}
        <mesh position={[0.15, 0.81, 0.1]}>
          <cylinderGeometry args={[0.07, 0.05, 0.08, 16]} />
          <meshStandardMaterial color="#3a5a8a" />
        </mesh>
      </Stage>
      <Talk keys={CAM_2} people={people} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1か月：文字を節約する工夫（手話・ホワイトボード・絵文字の看板） ----------
const emojiTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffd21a';
    g.beginPath();
    g.arc(128, 128, 120, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3a2400';
    g.beginPath();
    g.arc(88, 100, 16, 0, Math.PI * 2);
    g.arc(168, 100, 16, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3a2400';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(128, 140, 60, 0.2, Math.PI - 0.2);
    g.stroke();
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
const boardTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 180;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 180);
    g.strokeStyle = '#2a5ad8';
    g.lineWidth = 8;
    g.lineCap = 'round';
    // ハートと矢印の落書き
    g.beginPath();
    g.moveTo(80, 70);
    g.bezierCurveTo(80, 40, 40, 40, 40, 70);
    g.bezierCurveTo(40, 100, 80, 120, 80, 135);
    g.bezierCurveTo(80, 120, 120, 100, 120, 70);
    g.bezierCurveTo(120, 40, 80, 40, 80, 70);
    g.stroke();
    g.strokeStyle = '#d83a2a';
    g.beginPath();
    g.moveTo(150, 90);
    g.lineTo(225, 90);
    g.moveTo(205, 70);
    g.lineTo(225, 90);
    g.lineTo(205, 110);
    g.stroke();
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
const CAM_3: CamKey[] = [
  {f: 0, pos: [-1.0, 2.2, 8.2], look: [0, 1.5, 0], fov: 48},
  {f: 240, pos: [1.2, 2.1, 6.8], look: [0.2, 1.5, 0], fov: 48, ease: LIN},
];
export const M3: React.FC = () => {
  const f = useCurrentFrame();
  const people: Talker[] = [
    {head: [-1.9, HEAD, 0.2], n: 100},
    {head: [-0.5, HEAD, -0.4], n: 100},
    {head: [0.9, HEAD, 0.4], n: 98},
    {head: [2.2, HEAD, -0.3], n: 100},
  ];
  const sign = (k: number) => Math.sin(f * 0.35 + k);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#c8dcec', 20, 70]}>
        <CameraRig keys={CAM_3} shakes={[HANDHELD]} />
        <SkyDome top="#4a86d0" horizon="#dceaf4" sunDir={[0.4, 0.6, 0.5]} sunColor="#fff4dc" sunPower={8} radius={200} />
        <hemisphereLight args={['#e8f2ff', '#6a6a70', 1.1]} />
        <directionalLight position={[10, 20, 15]} intensity={1.6} />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[40, 0.1, 40]} c="#a8a49c" />
        {[-6, -2.5, 1.5, 5.5].map((x, i) => (
          <Box key={x} p={[x, 3, -6]} s={[3.6, 6, 3]} c={['#e8dcc8', '#c8d0d8', '#e0c8b8', '#d0d8c8'][i]} />
        ))}
        {/* 手話で話すふたり */}
        <Human position={[-1.9, 0, 0.2]} rotation={[0, 1.2, 0]} outfit={outfitOf(41)} p={pose({rSh: [1.4 + 0.3 * sign(0), 0.3], rEl: 1.6 + 0.4 * sign(1), lSh: [1.2 + 0.3 * sign(2), 0.4], lEl: 1.8 + 0.3 * sign(3)})} />
        <Human position={[-0.5, 0, -0.4]} rotation={[0, -1.5, 0]} outfit={outfitOf(42)} p={pose({rSh: [1.3 + 0.3 * sign(4), 0.4], rEl: 1.7 + 0.3 * sign(5), lSh: [1.1, 0.3], lEl: 1.7})} longHair />
        {/* ホワイトボードを見せる人 */}
        <Human position={[0.9, 0, 0.4]} rotation={[0, -0.3, 0]} outfit={outfitOf(43)} p={pose({lSh: [1.4, 0.3], lEl: 0.5, rSh: [1.4, 0.3], rEl: 0.5})} />
        <group position={[0.75, 1.45, 0.95]} rotation={[0, -0.3, 0]}>
          <Box p={[0, 0, 0]} s={[0.62, 0.44, 0.02]} c="#d8dce0" />
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[0.58, 0.4]} />
            <meshBasicMaterial map={boardTex()} toneMapped={false} />
          </mesh>
        </group>
        {/* 絵文字の看板をかかげる人 */}
        <Human position={[2.2, 0, -0.3]} rotation={[0, -0.6, 0]} outfit={outfitOf(44)} p={pose({rSh: [2.9, 0.15], rEl: 0.1})} longHair />
        <group position={[2.26 + 0.05 * Math.sin(f * 0.1), 2.65, -0.15]} rotation={[0, -0.6, 0.1 * Math.sin(f * 0.1)]}>
          <mesh>
            <circleGeometry args={[0.32, 32]} />
            <meshBasicMaterial map={emojiTex()} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.5, -0.01]}>
            <cylinderGeometry args={[0.015, 0.015, 0.7, 6]} />
            <meshStandardMaterial color="#8a6a4a" />
          </mesh>
        </group>
      </Stage>
      <Talk keys={CAM_3} people={people} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4. 3か月：残り5文字で、彼女との電話 → 「すき」 ----------
const SAY = 150;
const CAM_4: CamKey[] = [
  {f: 0, pos: [1.2, 1.35, 5.4], look: [0, 1.2, 0], fov: 46},
  {f: 240, pos: [0.3, 1.3, 4.2], look: [0, 1.2, 0], fov: 46, ease: LIN},
];
export const M4: React.FC = () => {
  const f = useCurrentFrame();
  const n = spend(f, 5, SAY + 4, 12, countChars(LINES.phone));
  const think = f > 60 && f < SAY;
  const people: Talker[] = [{head: [0, 0.47 + 0.9 + 0.05, 0], n, flash: f > 40 && f < 70 ? 0.6 + 0.4 * Math.sin(f * 0.6) : 0, bubble: f >= SAY ? {text: LINES.phone, k: bubbleK(f, SAY, 250), side: 1} : undefined}];
  return (
    <AbsoluteFill>
      <Stage bg="#0b0f1c" shadows={false}>
        <CameraRig keys={CAM_4} shakes={[HANDHELD]} />
        <hemisphereLight args={['#6f86b8', '#1a1a22', 0.55]} />
        <ambientLight intensity={0.12} />
        <directionalLight position={[2, 4, -3]} intensity={0.8} color="#9db8ff" />
        <pointLight position={[-1.0, 1.1, -0.6]} intensity={5} distance={6} decay={1.6} color="#ffc98a" />
        <Box p={[0, -0.05, 0]} s={[8, 0.1, 8]} c="#5b4636" />
        <Box p={[0, 1.6, -1.6]} s={[8, 3.4, 0.1]} c="#3d4558" />
        {/* 窓の月 */}
        <Box p={[1.2, 1.8, -1.54]} s={[1.0, 1.0, 0.02]} c="#16264a" e="#1a2c56" ei={0.8} />
        <mesh position={[1.4, 2.0, -1.52]}>
          <circleGeometry args={[0.1, 24]} />
          <meshBasicMaterial color="#fff6d8" toneMapped={false} />
        </mesh>
        {/* ベッドに腰かけて電話する彼氏 */}
        <Box p={[-0.2, 0.22, -0.4]} s={[1.6, 0.44, 2.0]} c="#6a7a9a" />
        <Box p={[-0.2, 0.47, -0.4]} s={[1.55, 0.06, 1.95]} c="#e8e6e1" />
        <Human
          position={[0, 0.5 - 0.96, 0.15]}
          rotation={[0, 0.2, 0]}
          outfit={{shirt: '#4a6a9a', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}}
          p={pose({lHip: [1.5, 0.08], rHip: [1.5, 0.08], lKn: 1.45, rKn: 1.45, rSh: [2.3, 0.5], rEl: 2.45, lSh: think ? [1.2, 0.3] : [0.3, 0.2], lEl: think ? 1.9 : 0.6, head: think ? 0.3 + 0.05 * Math.sin(f * 0.2) : 0.05, spine: think ? 0.15 : 0.05})}
          rHand={
            <mesh position={[0, -0.06, 0.03]}>
              <boxGeometry args={[0.075, 0.15, 0.01]} />
              <meshStandardMaterial color="#1a1a1e" />
            </mesh>
          }
        />
      </Stage>
      <Talk keys={CAM_4} people={people} />
      {/* 言いたいことが頭の中でいっぱいになる（考えごとの文字が、ぼんやり浮かぶ） */}
      {think && (
        <AbsoluteFill style={{pointerEvents: 'none'}}>
          {['ごめんね', '会いたい', 'ありがとう', '今日さ…', 'あのね', '大好きだよ'].map((t, i) => {
            const k = interpolate(f, [62 + i * 12, 74 + i * 12, SAY - 6, SAY], [0, 0.55, 0.55, 0], clamp);
            return (
              <div key={i} style={{position: 'absolute', left: 140 + (i % 3) * 270, top: 820 + Math.floor(i / 3) * 120 + 10 * Math.sin(f * 0.05 + i), opacity: k, fontFamily: 'Noto Sans JP', fontWeight: 700, fontSize: 40, color: '#ffffff', textShadow: '0 2px 10px rgba(0,0,0,0.6)', whiteSpace: 'pre'}}>
                {t}
              </div>
            );
          })}
        </AbsoluteFill>
      )}
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 5. 半年：国会の演説も「以上。」 ----------
const SPEAK = 40;
const MEMBERS = (() => {
  const out: {x: number; z: number; ry: number}[] = [];
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + (i / 6) * 1.8;
      const r = 4.2 + row * 1.3;
      out.push({x: Math.sin(a) * r, z: Math.cos(a) * r - 2.5, ry: a + Math.PI});
    }
  return out;
})();
const CAM_5: CamKey[] = [
  {f: 0, pos: [0.9, 2.0, 1.8], look: [0, 2.1, -2.5], fov: 48},
  {f: 70, pos: [-0.2, 2.3, 1.0], look: [0, 2.1, -2.5], fov: 48, ease: LIN},
  {f: 240, pos: [0.6, 4.2, 9.5], look: [0, 1.4, -1.5], fov: 50, ease: LIN},
];
export const M5: React.FC = () => {
  const f = useCurrentFrame();
  const n = spend(f, 100, SPEAK + 4, 8, countChars(LINES.diet));
  const clap = f > SPEAK + 30;
  const people: Talker[] = [{head: [0, HEAD + 0.3, -2.5], n, bubble: f >= SPEAK ? {text: LINES.diet, k: bubbleK(f, SPEAK, 150), side: 1} : undefined}];
  return (
    <AbsoluteFill>
      <Stage bg="#3a2a22" shadows={false}>
        <CameraRig keys={CAM_5} shakes={[HANDHELD]} />
        <hemisphereLight args={['#fff0dc', '#4a3020', 1.0]} />
        <directionalLight position={[0, 8, 6]} intensity={1.2} color="#fff4e0" />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#6a2a22" />
        <Box p={[0, 3, -6]} s={[30, 6, 0.1]} c="#8a6a4a" />
        {/* 演壇 */}
        <Box p={[0, 0.3, -3.2]} s={[5, 0.6, 2]} c="#5a3a24" />
        <Box p={[0, 1.15, -2.0]} s={[1.0, 1.1, 0.5]} c="#6a4a2e" />
        <Human position={[0, 0.6, -2.5]} outfit={{shirt: '#1e2228', pants: '#1e2228', skin: '#d6a27f', hair: '#8a8a8a'}} p={talkPose(f, f > SPEAK && f < SPEAK + 20, {lSh: [0.6, 0.1], lEl: 0.8})} />
        {/* 議員席（半円） */}
        {MEMBERS.map((m, i) => (
          <group key={i}>
            <Box p={[m.x * 1.02, 0.4, m.z * 1.0 + 0.2]} s={[0.9, 0.8, 0.4]} c="#7a5a3a" rot={[0, m.ry, 0]} />
            <Human position={[m.x, 0, m.z + 0.6]} rotation={[0, m.ry, 0]} outfit={outfitOf(i + 60)} p={clap ? pose({lSh: [1.2, -0.2], rSh: [1.2, -0.2], lEl: 0.9 + 0.3 * Math.max(0, Math.sin(f * 0.9 + i)), rEl: 0.9 + 0.3 * Math.max(0, Math.sin(f * 0.9 + i))}) : pose({head: 0.1})} />
          </group>
        ))}
      </Stage>
      <Talk keys={CAM_5} people={people} />
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 6. しめ：夕暮れの川原。満タンの 100 文字 ----------
const CAM_6: CamKey[] = [
  {f: 0, pos: [3.6, 1.9, 5.6], look: [0, 1.0, 0], fov: 46},
  {f: 270, pos: [0.4, 1.3, 3.0], look: [0, 1.05, 0], fov: 46, ease: LIN},
];
export const M6: React.FC = () => {
  const f = useCurrentFrame();
  const refill = f > 120 ? 0 : 0;
  const people: Talker[] = [{head: [0, 0.15 + 0.85 + 0.02, 0], n: 100, flash: 0.4 + 0.3 * Math.sin(f * 0.12) + refill}];
  const ground = useMemo(() => new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), []);
  return (
    <AbsoluteFill>
      <Stage bg="#f0a070" shadows={false} fog={['#f0b088', 25, 140]}>
        <CameraRig keys={CAM_6} shakes={[{from: 0, dur: 5000, amp: 0.06}]} />
        <SkyDome top="#5a6aa8" horizon="#ffb47a" sunDir={[-0.1, 0.06, -1]} sunColor="#ffd090" sunPower={18} radius={300} />
        <hemisphereLight args={['#ffd0a8', '#4a5a3a', 0.9]} />
        <directionalLight position={[-5, 4, -30]} intensity={1.8} color="#ffc890" />
        <ambientLight intensity={0.3} />
        <mesh geometry={ground}>
          <meshStandardMaterial color="#6a7a3a" roughness={1} />
        </mesh>
        {/* 川 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -9]}>
          <planeGeometry args={[200, 10]} />
          <meshStandardMaterial color="#e8a070" roughness={0.1} metalness={0.4} />
        </mesh>
        {/* 川面のきらめき */}
        {Array.from({length: 90}).map((_, i) => {
          const r = mulberry32(i + 300);
          const x = ((r() * 60 + f * (0.03 + r() * 0.04)) % 60) - 30;
          return (
            <mesh key={'w' + i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, -5 - r() * 8]}>
              <planeGeometry args={[0.8 + r() * 1.2, 0.05]} />
              <meshBasicMaterial color="#fff0c8" transparent opacity={0.4 + 0.4 * Math.sin(f * 0.2 + i)} toneMapped={false} />
            </mesh>
          );
        })}
        {/* 川原にすわる人（足を前にのばして） */}
        <Human position={[0, 0.15 - 0.96, 0]} rotation={[0, Math.PI + 0.15, 0]} outfit={{shirt: '#4a6a9a', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={pose({lHip: [1.45, 0.12], rHip: [1.45, 0.12], lKn: 0.35, rKn: 0.5, lSh: [-0.35, 0.3], lEl: 0.2, rSh: [-0.35, 0.3], rEl: 0.2, head: -0.1 + 0.03 * Math.sin(f * 0.05), spine: -0.15})} />
        {/* 夕焼けを飛ぶ鳥 */}
        {Array.from({length: 7}).map((_, i) => {
          const x = -8 + ((f * 0.09 + i * 2.4) % 17);
          const flap = Math.sin(f * 0.4 + i) * 0.6;
          return (
            <group key={i} position={[x, 3.6 + (i % 3) * 0.6 + 0.2 * Math.sin(f * 0.1 + i), -9 - i * 0.8]}>
              {[-1, 1].map((s) => (
                <mesh key={s} rotation={[0, 0, s * flap]} position={[s * 0.25, 0, 0]}>
                  <boxGeometry args={[0.5, 0.03, 0.12]} />
                  <meshStandardMaterial color="#2a2a30" />
                </mesh>
              ))}
            </group>
          );
        })}
      </Stage>
      <Talk keys={CAM_6} people={people} />
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};
