import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Human, Outfit, Pose, pose, runPose, walkPose} from '../three/Human';
import {Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPose = (a: Pose, b: Pose, t: number): Pose => {
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const va = a[k], vb = b[k];
    o[k] = Array.isArray(va) ? [lerp(va[0], (vb as [number, number])[0], t), lerp(va[1], (vb as [number, number])[1], t)] : lerp(va as number, vb as number, t);
  }
  return o as Pose;
};
const Box: React.FC<{p: V3; s: V3; c: string; r?: number; e?: string; ei?: number; rot?: V3; m?: number}> = ({p, s, c, r = 0.8, e, ei = 0, rot = [0, 0, 0], m = 0}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} />
  </mesh>
);

// ---------- 登場人物 ----------
const BF: Outfit = {shirt: '#4a6a9a', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'};
const GF: Outfit = {shirt: '#e8a0a8', pants: '#f0ece4', skin: '#f0c9ae', hair: '#3a2a20'};
const REF: Outfit = {shirt: '#1a1a1e', pants: '#1a1a1e', skin: '#d6a27f', hair: '#141110', shoes: '#f0f0f0'};

// 手に持つ物（手首が原点、前腕の向きが -y）
const CardInHand: React.FC<{c: 'yellow' | 'red'}> = ({c}) => (
  <mesh position={[0, -0.1, 0.01]}>
    <boxGeometry args={[0.08, 0.11, 0.004]} />
    <meshStandardMaterial color={c === 'yellow' ? '#ffd21a' : '#e8282a'} emissive={c === 'yellow' ? '#ffb800' : '#c81010'} emissiveIntensity={0.35} roughness={0.4} />
  </mesh>
);
const PhoneInHand: React.FC = () => (
  <group position={[0, -0.08, 0.03]}>
    <mesh>
      <boxGeometry args={[0.075, 0.15, 0.01]} />
      <meshStandardMaterial color="#1a1a1e" />
    </mesh>
    <mesh position={[0, 0, 0.006]}>
      <planeGeometry args={[0.066, 0.135]} />
      <meshBasicMaterial color="#9fd8ff" toneMapped={false} />
    </mesh>
  </group>
);
const Flag: React.FC = () => (
  <group>
    <mesh position={[0, -0.25, 0]}>
      <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
      <meshStandardMaterial color="#3a3a3a" />
    </mesh>
    <mesh position={[0.15, -0.45, 0]}>
      <planeGeometry args={[0.3, 0.22]} />
      <meshStandardMaterial color="#ffd21a" side={THREE.DoubleSide} emissive="#ffb800" emissiveIntensity={0.2} />
    </mesh>
  </group>
);
// 審判（黒いユニフォーム＋口にくわえた笛）
const Referee: React.FC<{position: V3; ry?: number; p: Pose; rHand?: React.ReactNode; lHand?: React.ReactNode; whistle?: boolean}> = ({position, ry = 0, p, rHand, lHand, whistle = true}) => (
  <group position={position} rotation={[0, ry, 0]}>
    <Human outfit={REF} p={p} rHand={rHand} lHand={lHand} />
    {whistle && (
      <group position={[0, 0.98, 0]} rotation={[p.spine, p.twist, 0]}>
        <mesh position={[0, 0.7, 0.115]}>
          <boxGeometry args={[0.035, 0.025, 0.06]} />
          <meshStandardMaterial color="#c8ccd2" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>
    )}
  </group>
);

// よく使うポーズ
const ARGUE = (f: number, side = 1): Pose => pose({rSh: [1.35 + 0.12 * Math.sin(f * 0.35), 0.1], rEl: 0.15, lSh: [0.25, 0.15], lEl: 0.5, spine: 0.06, head: -0.05 * side});
const HIPS = (f: number): Pose => pose({lSh: [0.25, 0.55], lEl: 1.9, rSh: [0.25, 0.55], rEl: 1.9, spine: -0.04 + 0.02 * Math.sin(f * 0.2)});
const CROSS = (f: number): Pose => pose({lSh: [0.75, -0.25], lEl: 2.05, rSh: [0.75, -0.25], rEl: 2.05, head: 0.08 + 0.03 * Math.sin(f * 0.1)});
const CARD_UP: Pose = pose({rSh: [2.95, 0.12], rEl: 0.05, lSh: [0.25, 0.25], lEl: 0.3, spine: -0.05});
const REF_IDLE = (f: number): Pose => pose({lSh: [0.1, 0.1], rSh: [0.1, 0.1], head: 0.03 * Math.sin(f * 0.07)});
const POINT_LEFT: Pose = pose({lSh: [0.25, 1.45], lEl: 0.05, rSh: [0.1, 0.12], spine: 0});
const SCRATCH = (f: number): Pose => pose({rSh: [2.4, 0.5], rEl: 2.3 + 0.1 * Math.sin(f * 0.6), lSh: [0.1, 0.1], head: 0.12});

// ---------- リビング ----------
const Room: React.FC<{tv?: boolean; plant?: boolean; door?: number}> = ({tv = true, plant = true, door}) => (
  <group>
    <hemisphereLight args={['#fff4e8', '#8a7058', 1.1]} />
    <ambientLight intensity={0.3} />
    <directionalLight position={[3, 5, 6]} intensity={1.4} color="#fff2e0" />
    <pointLight position={[0, 2.6, 0.5]} intensity={10} distance={10} decay={1.4} color="#fff0d8" />
    <Box p={[0, -0.05, 0]} s={[14, 0.1, 12]} c="#b08a62" r={0.7} />
    {/* 奥の壁（ガラス戸の所はあけておく） */}
    <Box p={[-3.85, 1.6, -3]} s={[7.9, 3.4, 0.1]} c="#efe6d8" />
    <Box p={[4.35, 1.6, -3]} s={[5.4, 3.4, 0.1]} c="#efe6d8" />
    <Box p={[0.6, 2.95, -3]} s={[2.4, 0.7, 0.1]} c="#efe6d8" />
    <Box p={[-4.5, 1.6, 0]} s={[0.1, 3.4, 12]} c="#e6dccb" />
    <Box p={[4.5, 1.6, 0]} s={[0.1, 3.4, 12]} c="#e6dccb" />
    {/* ラグ */}
    <Box p={[0, 0.005, 0]} s={[3.6, 0.01, 2.4]} c="#c8b8a0" r={1} />
    {/* ソファ */}
    <group position={[-1.6, 0, -2.4]}>
      <Box p={[0, 0.22, 0]} s={[2.0, 0.44, 0.8]} c="#7a8a9a" />
      <Box p={[0, 0.65, -0.3]} s={[2.0, 0.5, 0.2]} c="#6a7a8a" />
      <Box p={[-0.95, 0.4, 0]} s={[0.15, 0.4, 0.8]} c="#6a7a8a" />
      <Box p={[0.95, 0.4, 0]} s={[0.15, 0.4, 0.8]} c="#6a7a8a" />
    </group>
    {tv && (
      <group position={[2.4, 0, -2.6]}>
        <Box p={[0, 0.25, 0]} s={[1.6, 0.5, 0.45]} c="#5a4a3a" />
        <Box p={[0, 1.05, 0]} s={[1.5, 0.86, 0.06]} c="#16181c" r={0.3} />
      </group>
    )}
    {plant && (
      <group position={[-3.6, 0, -2.3]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.22, 0.18, 0.5, 16]} />
          <meshStandardMaterial color="#e8e2d8" />
        </mesh>
        <mesh position={[0, 0.95, 0]} scale={[0.45, 0.6, 0.45]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#4a7a3a" roughness={0.9} />
        </mesh>
      </group>
    )}
    {/* ベランダのガラス戸（右奥） */}
    {/* 壁に開いた窓の穴のかわりに、外の明るさ（ベランダと空） */}
    <group position={[0.6, 0, -2.94]}>
      {/* 右半分：動かないガラス／左半分：開くと右へすべるガラス */}
      <mesh position={[0.475, 1.15, 0.02]}>
        <boxGeometry args={[0.95, 2.3, 0.03]} />
        <meshStandardMaterial color="#cfe8f8" transparent opacity={0.45} roughness={0.1} />
      </mesh>
      <mesh position={[-0.475 + (door ?? 0) * 0.9, 1.15, 0.06]}>
        <boxGeometry args={[0.95, 2.3, 0.03]} />
        <meshStandardMaterial color="#cfe8f8" transparent opacity={0.45} roughness={0.1} />
      </mesh>
    </group>
    {/* ベランダ（ガラス戸の外） */}
    <group position={[0.6, 0, -3.8]}>
      <Box p={[0, -0.04, 0]} s={[3, 0.08, 1.6]} c="#b8bcc2" />
      <Box p={[0, 0.55, -0.75]} s={[3, 1.1, 0.05]} c="#dfe3e8" />
      <mesh position={[0, 2, -2]}>
        <planeGeometry args={[12, 6]} />
        <meshBasicMaterial color="#bfe0f8" />
      </mesh>
    </group>
  </group>
);
// 正面からの標準のカメラ（人は画面の中ほど・字幕の上に）
const camFront = (dx: number, dz = 0, y = 1.75, look = 1.0, dist = 8.6): CamKey[] => [
  {f: 0, pos: [-1.1 + dx, y, dist + dz], look: [-0.1, look, 0], fov: 45},
  {f: 270, pos: [1.1 + dx, y + 0.15, dist - 1.8 + dz], look: [0.15, look, 0], fov: 45, ease: (t: number) => t},
];

// ---------- 0. 冒頭：言い合うふたり → 審判が走ってきてイエローカード ----------
const CAM_0 = camFront(0, 0, 1.75, 1.0, 8.0);
export const R0: React.FC = () => {
  const f = useCurrentFrame();
  // 1コマ目から画面の中を走ってきて、すぐにカードを出す
  const run = sm(f / 10);
  const rx = lerp(1.5, 0.15, run);
  const up = sm((f - 10) / 6);
  const refPose = f < 10 ? runPose(f * 0.55 + 1, 1) : lerpPose(REF_IDLE(f), CARD_UP, up);
  return (
    <AbsoluteFill>
      <Stage bg="#efe6d8" shadows={false}>
        <CameraRig keys={CAM_0} shakes={[{from: 0, dur: 5000, amp: 0.035}, {from: 12, dur: 14, amp: 0.06}]} />
        <Room />
        <Human position={[-0.95, 0, 0]} rotation={[0, Math.PI / 2 - 0.2, 0]} outfit={BF} p={ARGUE(f)} />
        <Human position={[0.95, 0, 0]} rotation={[0, -Math.PI / 2 + 0.2, 0]} outfit={GF} p={HIPS(f)} longHair />
        <Referee position={[rx, 0, -0.9]} ry={f < 10 ? -Math.PI / 2 : -0.35} p={refPose} rHand={<CardInHand c="yellow" />} />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 1. 1か月：既読スルー → イエローカード ----------
const CAM_1 = camFront(0.4);
export const R1: React.FC = () => {
  const f = useCurrentFrame();
  const up = sm((f - 112) / 7);
  const step = sm((f - 100) / 14);
  return (
    <AbsoluteFill>
      <Stage bg="#efe6d8" shadows={false}>
        <CameraRig keys={CAM_1} shakes={[{from: 0, dur: 5000, amp: 0.035}, {from: 112, dur: 14, amp: 0.05}]} />
        <Room />
        <Human position={[-0.9, 0, 0.1]} rotation={[0, Math.PI / 2 - 0.25, 0]} outfit={BF} p={SCRATCH(f)} />
        <Human position={[0.9, 0, 0.1]} rotation={[0, -Math.PI / 2 + 0.25, 0]} outfit={GF} p={pose({rSh: [1.45, 0.05], rEl: 0.25 + 0.05 * Math.sin(f * 0.3), lSh: [0.3, 0.45], lEl: 1.8, spine: 0.06})} rHand={<PhoneInHand />} longHair />
        <Referee position={[lerp(1.9, 0.2, step), 0, -1.0]} ry={-0.3} p={f < 100 ? REF_IDLE(f) : lerpPose(REF_IDLE(f), CARD_UP, up)} rHand={f >= 104 ? <CardInHand c="yellow" /> : undefined} />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 2. 3か月：「なんでもいい」→ 全部却下 → 反則・彼氏のフリーキック ----------
const SEAT = 0.47;
const sitPose = (extra: Partial<Pose>): Pose => pose({lHip: [1.5, 0.06], rHip: [1.5, 0.06], lKn: 1.5, rKn: 1.5, ...extra});
const Chair: React.FC<{p: V3; ry: number}> = ({p, ry}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box p={[0, SEAT - 0.03, 0]} s={[0.46, 0.05, 0.46]} c="#6a4a32" />
    <Box p={[0, SEAT + 0.42, -0.22]} s={[0.46, 0.8, 0.05]} c="#6a4a32" />
    {[-1, 1].map((x) => [-1, 1].map((z) => <Box key={x + '' + z} p={[x * 0.2, SEAT / 2 - 0.03, z * 0.2]} s={[0.04, SEAT - 0.05, 0.04]} c="#5a3a24" />))}
  </group>
);
const Table: React.FC<{p?: V3}> = ({p = [0, 0, 0]}) => (
  <group position={p}>
    <Box p={[0, 0.74, 0]} s={[1.4, 0.05, 0.9]} c="#8a6a4a" />
    {[-1, 1].map((x) => [-1, 1].map((z) => <Box key={x + '' + z} p={[x * 0.64, 0.36, z * 0.38]} s={[0.05, 0.72, 0.05]} c="#6a4a32" />))}
  </group>
);
const CAM_2 = camFront(-0.3, 0, 1.9, 0.95, 8.4);
export const R2: React.FC = () => {
  const f = useCurrentFrame();
  const call = sm((f - 106) / 8);
  const no = f < 100 ? Math.sin(f * 0.35) : 0;
  return (
    <AbsoluteFill>
      <Stage bg="#efe6d8" shadows={false}>
        <CameraRig keys={CAM_2} shakes={[{from: 0, dur: 5000, amp: 0.035}, {from: 106, dur: 12, amp: 0.04}]} />
        <Room tv={false} />
        <Table />
        <Chair p={[-1.15, 0, 0]} ry={Math.PI / 2} />
        <Chair p={[1.15, 0, 0]} ry={-Math.PI / 2} />
        {/* 座っている：腰の高さ ≒ 座面 */}
        <Human position={[-1.15, SEAT - 0.96, 0]} rotation={[0, Math.PI / 2, 0]} outfit={BF} p={sitPose({rSh: [1.0 + 0.2 * Math.sin(f * 0.25), 0.2], rEl: 0.8, lSh: [0.6, 0.1], lEl: 1.4})} />
        <Human position={[1.15, SEAT - 0.96, 0]} rotation={[0, -Math.PI / 2, 0]} outfit={GF} p={sitPose({lSh: [1.2, 0.35], lEl: 1.5 + 0.2 * no, twist: 0.12 * no, rSh: [0.5, 0.1], rEl: 1.4})} longHair />
        {/* 審判は笛を吹いて、彼氏の方を指す */}
        <Referee position={[0, 0, -1.2]} p={lerpPose(REF_IDLE(f), POINT_LEFT, call)} />
        {/* テーブルの上のスマホ（お店さがし） */}
        <Box p={[0, 0.775, 0.1]} s={[0.08, 0.01, 0.15]} c="#1a1a1e" />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 3. 半年：昔の話 → オフサイド（副審が旗を上げ、床にライン） ----------
const CAM_3: CamKey[] = [
  {f: 0, pos: [-0.6, 3.7, 8.4], look: [0, 0.75, 0], fov: 45},
  {f: 210, pos: [1.2, 3.3, 6.9], look: [0.1, 0.75, 0], fov: 45, ease: (t: number) => t},
];
export const R3: React.FC = () => {
  const f = useCurrentFrame();
  const flag = sm((f - 100) / 8);
  const line = sm((f - 104) / 10);
  return (
    <AbsoluteFill>
      <Stage bg="#efe6d8" shadows={false}>
        <CameraRig keys={CAM_3} shakes={[{from: 0, dur: 5000, amp: 0.035}, {from: 104, dur: 12, amp: 0.04}]} />
        <Room />
        {/* 昔の話をする彼氏：人さし指を立てて、身をのり出す（ラインをこえている） */}
        <Human position={[-0.55, 0, 0.1]} rotation={[0, Math.PI / 2 - 0.2, 0]} outfit={BF} p={pose({rSh: [2.1, 0.15], rEl: 0.6 + 0.1 * Math.sin(f * 0.3), lSh: [0.3, 0.2], lEl: 0.6, spine: 0.12})} />
        <Human position={[1.0, 0, 0.1]} rotation={[0, -Math.PI / 2 + 0.25, 0]} outfit={GF} p={CROSS(f)} longHair />
        {/* オフサイドライン */}
        {line > 0 && (
          <mesh position={[-0.2, 0.02, 0.2]} scale={[1, 1, line]}>
            <boxGeometry args={[0.07, 0.01, 5.5]} />
            <meshBasicMaterial color="#ff4a3a" toneMapped={false} />
          </mesh>
        )}
        {/* 副審（旗を上げる） */}
        <Referee position={[-1.45, 0, -0.6]} ry={0.55} p={lerpPose(pose({lSh: [0.2, 0.1], rSh: [0.1, 0.1]}), pose({lSh: [3.0, 0.1], lEl: 0.05, rSh: [0.1, 0.1]}), flag)} lHand={<Flag />} whistle={false} />
        <Referee position={[0.3, 0, -1.2]} p={REF_IDLE(f)} />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4. 1年：言った・言ってない → ビデオ判定 ----------
const screenTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 144;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1a2a3a';
    g.fillRect(0, 0, 256, 144);
    g.fillStyle = '#e8e2d8';
    g.fillRect(0, 96, 256, 48);
    // 画面の中の、ふたりのシルエット（巻きもどし映像）
    g.fillStyle = '#4a6a9a';
    g.fillRect(70, 40, 26, 60);
    g.beginPath();
    g.arc(83, 30, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e8a0a8';
    g.fillRect(160, 44, 26, 56);
    g.beginPath();
    g.arc(173, 34, 12, 0, Math.PI * 2);
    g.fill();
    // ふきだし
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(120, 22, 36, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ff3a3a';
    g.beginPath();
    g.arc(20, 18, 7, 0, Math.PI * 2);
    g.fill();
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
const CAM_4: CamKey[] = [
  {f: 0, pos: [-0.6, 2.0, 9.8], look: [0.3, 1.15, 0], fov: 45},
  {f: 240, pos: [1.4, 2.1, 8.2], look: [0.5, 1.15, 0], fov: 45, ease: (t: number) => t},
];
export const R4: React.FC = () => {
  const f = useCurrentFrame();
  const tvSign = sm((f - 110) / 10);
  const watch = f < 108;
  return (
    <AbsoluteFill>
      <Stage bg="#efe6d8" shadows={false}>
        <CameraRig keys={CAM_4} shakes={[{from: 0, dur: 5000, amp: 0.035}]} />
        <Room tv={false} />
        <Human position={[-1.3, 0, 0.3]} rotation={[0, Math.PI / 2 - 0.2, 0]} outfit={BF} p={f < 116 ? ARGUE(f) : pose({lSh: [0.1, 0.1], rSh: [0.1, 0.1], head: 0.3, spine: 0.08})} />
        <Human position={[0.2, 0, 0.3]} rotation={[0, -Math.PI / 2 + 0.2, 0]} outfit={GF} p={f < 116 ? ARGUE(f + 10) : pose({rSh: [1.4, 0.1], rEl: 0.1, lSh: [0.3, 0.5], lEl: 1.8})} longHair />
        {/* VAR のモニター */}
        <group position={[2.2, 0, -0.9]} rotation={[0, -0.5, 0]}>
          <Box p={[0, 0.6, 0]} s={[0.08, 1.2, 0.08]} c="#3a3a3e" />
          <Box p={[0, 0.02, 0]} s={[0.6, 0.04, 0.6]} c="#3a3a3e" />
          <Box p={[0, 1.45, 0]} s={[1.0, 0.62, 0.06]} c="#16181c" />
          <mesh position={[0, 1.45, 0.035]}>
            <planeGeometry args={[0.92, 0.54]} />
            <meshBasicMaterial map={screenTex()} toneMapped={false} />
          </mesh>
        </group>
        {/* 審判：モニターを見る → 四角を描く「ビデオ判定」のしぐさ */}
        <Referee position={[1.5, 0, -0.6]} ry={watch ? 0.9 + 0.05 * Math.sin(f * 0.05) : 0} p={watch ? pose({rSh: [0.6, 0.1], rEl: 1.6, head: 0.1, lSh: [0.1, 0.1]}) : lerpPose(REF_IDLE(f), pose({lSh: [1.9, 0.55], rSh: [1.9, 0.55], lEl: 1.3, rEl: 1.3}), tvSign)} />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 5. 1年半：「もう寝よ」→ アディショナルタイム（+5 の表示板） ----------
const boardTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const g = c.getContext('2d')!;
    g.fillStyle = '#0a0a0c';
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#3aff6a';
    g.font = 'bold 120px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('+5', 128, 84);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
const CAM_5 = camFront(-0.2);
export const R5: React.FC = () => {
  const f = useCurrentFrame();
  const lift = sm((f - 104) / 10);
  // 彼氏：あくびをして左へ歩いて行く（30〜80）→ 呼び止められて戻る（110〜140）
  const goOut = sm((f - 30) / 50), back = sm((f - 110) / 30);
  const bx = -0.9 - 1.5 * goOut + 1.5 * back;
  const walking = (f > 30 && f < 80) || (f > 110 && f < 140);
  const bDist = 1.5 * goOut + 1.5 * back;
  const bRy = f < 30 ? Math.PI / 2 - 0.2 : f < 110 ? -Math.PI / 2 : f < 140 ? Math.PI / 2 : Math.PI / 2 - 0.2;
  return (
    <AbsoluteFill>
      <Stage bg="#2a2a3a" shadows={false}>
        <CameraRig keys={CAM_5} shakes={[{from: 0, dur: 5000, amp: 0.035}]} />
        <Room />
        <pointLight position={[0, 2.4, 1]} intensity={6} distance={8} color="#ffd8a0" />
        <Human position={[bx, 0, 0.1]} rotation={[0, bRy, 0]} outfit={BF} p={walking ? walkPose((bDist / 1.5) * Math.PI * 2, 0.7) : f < 30 ? pose({rSh: [2.8, 0.2], rEl: 0.6, lSh: [2.6, 0.3], lEl: 0.7, spine: -0.1}) : pose({head: 0.2, lSh: [0.1, 0.1], rSh: [0.1, 0.1]})} />
        <Human position={[0.95, 0, 0.1]} rotation={[0, -Math.PI / 2 + 0.25, 0]} outfit={GF} p={CROSS(f)} longHair />
        <Referee position={[0.1, 0, -1.0]} p={lerpPose(REF_IDLE(f), pose({lSh: [2.75, 0.25], rSh: [2.75, 0.25], lEl: 0.4, rEl: 0.4}), lift)} />
        {/* 表示板（両手で頭の上に） */}
        {lift > 0.05 && (
          <group position={[0.1, 1.95 + 0.35 * lift, -0.82]}>
            <Box p={[0, 0, 0]} s={[0.62, 0.42, 0.06]} c="#1a1a1e" />
            <mesh position={[0, 0, 0.035]}>
              <planeGeometry args={[0.56, 0.36]} />
              <meshBasicMaterial map={boardTex()} toneMapped={false} />
            </mesh>
          </group>
        )}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 6. 2年：記念日を忘れて一発レッド → ベランダへ退場 ----------
const CAM_6 = camFront(0.2, 0, 1.85, 1.0, 8.8);
export const R6: React.FC = () => {
  const f = useCurrentFrame();
  const up = sm((f - 94) / 7);
  const exit = sm((f - 130) / 90);
  const door = sm((f - 140) / 25);
  // 彼氏：テーブルの横から、奥のベランダの戸へ歩く
  const start: V3 = [-1.0, 0, 0.6];
  const end: V3 = [0.12, 0, -3.7];
  const bx = lerp(start[0], end[0], exit), bz = lerp(start[2], end[2], exit);
  const walking = f > 130 && f < 220;
  const ry = walking ? Math.atan2(end[0] - start[0], end[2] - start[2]) : Math.PI / 2 - 0.3;
  const dist = Math.hypot(end[0] - start[0], end[2] - start[2]) * exit;
  return (
    <AbsoluteFill>
      <Stage bg="#efe6d8" shadows={false}>
        <CameraRig keys={CAM_6} shakes={[{from: 0, dur: 5000, amp: 0.035}, {from: 94, dur: 14, amp: 0.06}]} />
        <Room tv={false} door={door} />
        <Table p={[0.6, 0, 0.9]} />
        {/* 記念日のケーキ */}
        <group position={[0.6, 0.765, 0.9]}>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.14, 24]} />
            <meshStandardMaterial color="#f8f0e8" />
          </mesh>
          <mesh position={[0, 0.145, 0]}>
            <cylinderGeometry args={[0.165, 0.165, 0.02, 24]} />
            <meshStandardMaterial color="#e84a6a" />
          </mesh>
          {[-0.06, 0, 0.06].map((x) => (
            <group key={x} position={[x, 0.2, 0]}>
              <mesh>
                <cylinderGeometry args={[0.008, 0.008, 0.09, 6]} />
                <meshStandardMaterial color="#8ad8ff" />
              </mesh>
              <mesh position={[0, 0.06, 0]} scale={[1, 1.6 + 0.2 * Math.sin(f * 0.9 + x * 30), 1]}>
                <sphereGeometry args={[0.012, 8, 6]} />
                <meshBasicMaterial color="#ffd27a" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
        {/* 彼女：両手で顔をおおう */}
        <Human position={[1.6, 0, 0.5]} rotation={[0, -Math.PI / 2 - 0.3, 0]} outfit={GF} p={pose({lSh: [1.75, 0.05], lEl: 2.35, rSh: [1.75, 0.05], rEl: 2.35, head: 0.35, spine: 0.1 + 0.03 * Math.sin(f * 0.4)})} longHair />
        <Human position={[bx, 0, bz]} rotation={[0, ry, 0]} outfit={BF} p={walking ? walkPose((dist / 1.5) * Math.PI * 2, 0.8) : f < 94 ? SCRATCH(f) : pose({head: 0.35, lSh: [0.05, 0.1], rSh: [0.05, 0.1]})} />
        <Referee position={[-1.75, 0, -1.3]} ry={0.35} p={f < 90 ? REF_IDLE(f) : lerpPose(REF_IDLE(f), CARD_UP, up * (1 - sm((f - 200) / 20)))} rHand={f >= 88 ? <CardInHand c="red" /> : undefined} />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 7. オチA：結婚式。審判の最後の笛で、ノーサイド ----------
const PETALS = (() => {
  const r = mulberry32(71);
  return Array.from({length: 120}).map(() => ({x: (r() - 0.5) * 8, y: r() * 6, z: (r() - 0.5) * 5, v: 0.008 + r() * 0.012, ph: r() * 6, c: r() < 0.6 ? '#ffc8d8' : '#ffffff'}));
})();
const CAM_7: CamKey[] = [
  {f: 0, pos: [-0.8, 1.9, 9.4], look: [0, 1.15, 0], fov: 45},
  {f: 270, pos: [0.8, 1.8, 7.0], look: [0, 1.2, 0], fov: 45, ease: (t: number) => t},
];
export const R7: React.FC = () => {
  const f = useCurrentFrame();
  const spread = sm((f - 122) / 14);
  const blow = f >= 120 && f < 150;
  const ground = useMemo(() => new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), []);
  return (
    <AbsoluteFill>
      <Stage bg="#cfe6f8" shadows={false} fog={['#e0eef8', 20, 70]}>
        <CameraRig keys={CAM_7} shakes={[{from: 0, dur: 5000, amp: 0.035}, ...(blow ? [{from: 120, dur: 30, amp: 0.02}] : [])]} />
        <hemisphereLight args={['#ffffff', '#8aa06a', 1.2]} />
        <directionalLight position={[4, 8, 6]} intensity={1.8} color="#fff4e0" />
        <ambientLight intensity={0.3} />
        <mesh geometry={ground}>
          <meshStandardMaterial color="#7aa85a" roughness={1} />
        </mesh>
        {/* 白いバージンロード */}
        <Box p={[0, 0.01, 3]} s={[1.3, 0.02, 9]} c="#f4f2ee" />
        {/* 花のアーチ */}
        <group position={[0, 0, -1.4]}>
          {[-1, 1].map((s) => (
            <Box key={s} p={[s * 1.4, 1.3, 0]} s={[0.1, 2.6, 0.1]} c="#f4f2ee" />
          ))}
          <mesh position={[0, 2.6, 0]} rotation={[0, 0, 0]}>
            <torusGeometry args={[1.4, 0.07, 8, 40, Math.PI]} />
            <meshStandardMaterial color="#f4f2ee" />
          </mesh>
          {Array.from({length: 26}).map((_, i) => {
            const a = (i / 25) * Math.PI;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.4, 2.6 + Math.sin(a) * 1.4, 0.05]} scale={0.14}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={i % 3 ? '#ffc8d8' : '#ffffff'} />
              </mesh>
            );
          })}
        </group>
        {/* 参列者のいす */}
        {[-1, 1].map((s) =>
          Array.from({length: 4}).map((_, i) => <Box key={s + '' + i} p={[s * 1.8, 0.45, 2 + i * 1.2]} s={[1.6, 0.06, 0.45]} c="#f4f2ee" />),
        )}
        {/* 新郎・新婦（向かい合う） */}
        <Human position={[-0.55, 0, -0.6]} rotation={[0, Math.PI / 2 - 0.3, 0]} outfit={{shirt: '#1e2228', pants: '#1e2228', skin: '#e3b08e', hair: '#1c1714'}} p={pose({lSh: [0.6, -0.1], lEl: 0.6, rSh: [0.6, -0.1], rEl: 0.6, head: -0.05})} />
        <group position={[0.55, 0, -0.6]} rotation={[0, -Math.PI / 2 + 0.3, 0]}>
          <Human outfit={{shirt: '#fbfaf6', pants: '#fbfaf6', skin: '#f0c9ae', hair: '#3a2a20'}} p={pose({lSh: [0.6, -0.1], lEl: 0.6, rSh: [0.6, -0.1], rEl: 0.6, head: -0.05})} longHair />
          {/* ウエディングドレスのスカート */}
          <mesh position={[0, 0.5, 0]}>
            <coneGeometry args={[0.55, 1.0, 32, 1, true]} />
            <meshStandardMaterial color="#fbfaf6" side={THREE.DoubleSide} roughness={0.6} />
          </mesh>
        </group>
        {/* 審判：笛を長く吹き、両手を広げてノーサイド */}
        <Referee position={[0, 0, -2.7]} p={lerpPose(pose({lSh: [0.1, 0.1], rSh: [0.1, 0.1]}), pose({lSh: [0.3, 2.3], rSh: [0.3, 2.3], lEl: 0.05, rEl: 0.05, spine: -0.08, head: -0.15}), spread)} />
        {/* 花びら */}
        {PETALS.map((p, i) => {
          const y = 6 - ((p.y + f * p.v * 3) % 6);
          return (
            <mesh key={i} position={[p.x + Math.sin(f * 0.04 + p.ph) * 0.3, y, p.z]} rotation={[f * 0.05 + p.ph, f * 0.03, 0]}>
              <planeGeometry args={[0.07, 0.05]} />
              <meshStandardMaterial color={p.c} side={THREE.DoubleSide} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.25} />
    </AbsoluteFill>
  );
};
