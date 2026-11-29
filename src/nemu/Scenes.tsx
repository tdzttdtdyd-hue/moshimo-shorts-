import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Human, OUTFITS, Outfit, Pose, pose, walkPose} from '../three/Human';
import {Tower} from '../three/Landscape';
import {Stars} from '../three/Earth';
import {Vignette} from './Overlay';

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
const HANDHELD = {from: 0, dur: 5000, amp: 0.035};
const outfitOf = (i: number): Outfit => {
  const r = mulberry32(i * 7 + 3);
  const shirts = ['#e8eef5', '#2a3a5a', '#c94f4f', '#4f7fc9', '#f2c14e', '#5aa36e', '#3a3a44', '#e8a0a8', '#9b6fc9', '#d8d2c8'];
  return {...OUTFITS[i % OUTFITS.length], shirt: shirts[Math.floor(r() * shirts.length)], pants: ['#2f3e5c', '#3b3b44', '#c8b79a', '#30343f', '#1e2228'][Math.floor(r() * 5)]};
};

// 文字の看板（英数字だけ）
const texCache: Record<string, THREE.CanvasTexture> = {};
const textTex = (text: string, fg: string, bg: string, w = 512, h = 192, size = 130) => {
  const key = [text, fg, bg, w, h, size].join('|');
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = `bold ${size}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache[key] = t;
  return t;
};
const Sign: React.FC<{p: V3; w: number; h: number; text: string; fg?: string; bg?: string; rot?: V3; size?: number}> = ({p, w, h, text, fg = '#ff5a3a', bg = '#0a0a0e', rot = [0, 0, 0], size}) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={[w, h]} />
    <meshBasicMaterial map={textTex(text, fg, bg, 512, Math.round((512 * h) / w), size ?? Math.round((512 * h) / w) * 0.68)} toneMapped={false} />
  </mesh>
);
// スマホ（手に持つ）：画面が光り、顔を照らす
const Phone: React.FC = () => (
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
const LOOK_PHONE = (f: number, i = 0): Pose => pose({rSh: [1.1, 0.1], rEl: 1.75, lSh: [0.3, 0.1], lEl: 0.5, head: 0.4 + 0.03 * Math.sin(f * 0.07 + i)});

// ---------- 0. 冒頭：深夜3時の交差点 ----------
type Walker = {x0: number; z0: number; dx: number; dz: number; speed: number; out: Outfit; long: boolean};
const CROWD: Walker[] = (() => {
  const r = mulberry32(5);
  const out: Walker[] = [];
  for (let i = 0; i < 60; i++) {
    const dir = i % 4;
    const [dx, dz] = dir === 0 ? [1, 0] : dir === 1 ? [-1, 0] : dir === 2 ? [0, 1] : [0, -1];
    const lane = (r() - 0.5) * 10;
    out.push({x0: dx ? -14 + r() * 28 : lane, z0: dz ? -14 + r() * 28 : lane, dx, dz, speed: 1.1 + r() * 0.4, out: outfitOf(i), long: r() < 0.45});
  }
  return out;
})();
const wrap = (v: number) => ((((v + 15) % 30) + 30) % 30) - 15;
const walkerAt = (w: Walker, f: number) => {
  const d = (w.speed * f) / 30;
  return {x: wrap(w.x0 + w.dx * d), z: wrap(w.z0 + w.dz * d), ry: Math.atan2(w.dx, w.dz), phase: (d / 1.5) * Math.PI * 2};
};
const CAM_0: CamKey[] = [
  {f: 0, pos: [2.5, 4.6, 12.5], look: [0, 2.6, -4], fov: 50},
  {f: 66, pos: [0.8, 4.0, 10.6], look: [0, 2.6, -4], fov: 50, ease: LIN},
];
const NightCity: React.FC<{f: number}> = ({f}) => (
  <group>
    <Box p={[0, -0.05, 0]} s={[120, 0.1, 120]} c="#2a2a30" r={0.6} />
    {Array.from({length: 14}).map((_, i) => (
      <group key={i}>
        <Box p={[-6.5 + i, 0.005, 9]} s={[0.55, 0.01, 3]} c="#c8c8c8" />
        <Box p={[-6.5 + i, 0.005, -9]} s={[0.55, 0.01, 3]} c="#c8c8c8" />
      </group>
    ))}
    {[
      [-16, -16, 30],
      [16, -16, 36],
      [0, -24, 40],
      [-24, 0, 28],
      [24, 0, 32],
      [-16, 16, 22],
      [16, 16, 26],
    ].map(([x, z, h], i) => (
      <group key={i}>
        <Tower position={[x, 0, z]} w={9} d={9} h={h} color="#3a3e4a" seed={i} />
        {/* 夜でも全部の窓が明るい */}
        <pointLight position={[x, h * 0.4, z + 6]} intensity={30} distance={18} color="#ffd890" />
      </group>
    ))}
    {/* 大きな画面の時計「AM 3:00」 */}
    <group position={[-3.2, 0.8, -11]}>
      <Box p={[0, 3.2, -0.1]} s={[0.3, 6.4, 0.3]} c="#3a3a40" />
      <Sign p={[0, 7.4, 0.06]} w={6.4} h={2.4} text="AM 3:00" fg="#ffffff" bg="#c83a5a" />
    </group>
    <Sign p={[-11.4, 10, -14]} w={6} h={2.4} text="OPEN 24H" fg="#ffe05a" bg="#1a1a2a" rot={[0, Math.PI / 2, 0]} />
    <Sign p={[11.4, 12, -14]} w={6} h={2.4} text="24/7" fg="#7fe0ff" bg="#1a1a2a" rot={[0, -Math.PI / 2, 0]} />
    <Stars radius={300} count={500} />
    <pointLight position={[0, 8, 0]} intensity={60} distance={40} color="#ffe8c8" />
    {void f}
  </group>
);
export const S0: React.FC = () => {
  const f = useCurrentFrame();
  const g = 120 + f;
  return (
    <AbsoluteFill>
      <Stage bg="#06081a" shadows={false} fog={['#0a0c20', 40, 140]}>
        <CameraRig keys={CAM_0} shakes={[HANDHELD]} />
        <hemisphereLight args={['#6a7ab8', '#2a2018', 0.8]} />
        <ambientLight intensity={0.3} />
        <NightCity f={f} />
        {CROWD.map((w, i) => {
          const p = walkerAt(w, g);
          return <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={w.out} p={walkPose(p.phase, 0.8)} longHair={w.long} />;
        })}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 1. 1日目：夜中に目がさえて、天井を見つめる ----------
const CAM_1: CamKey[] = [
  {f: 0, pos: [2.0, 2.6, 3.0], look: [0.2, 0.75, -0.6], fov: 50},
  {f: 240, pos: [1.2, 2.1, 2.2], look: [0.1, 0.8, -0.6], fov: 50, ease: LIN},
];
export const S1: React.FC = () => {
  const f = useCurrentFrame();
  const sit = sm((f - 124) / 20);
  // 寝ている（あおむけ）→ 起き上がってベッドに腰かけ、きょろきょろ
  const lying = {pos: [0, 0.66, 0.6] as V3, rot: [-Math.PI / 2, 0, 0] as V3};
  return (
    <AbsoluteFill>
      <Stage bg="#0b0f1c" shadows={false}>
        <CameraRig keys={CAM_1} shakes={[HANDHELD]} />
        <hemisphereLight args={['#6f86b8', '#1a1a22', 0.55]} />
        <ambientLight intensity={0.12} />
        <directionalLight position={[2, 4, -3]} intensity={0.8} color="#9db8ff" />
        <pointLight position={[-1.0, 1.1, -0.9]} intensity={4} distance={6} decay={1.6} color="#ffc98a" />
        <Box p={[0, -0.05, 0]} s={[9, 0.1, 9]} c="#5b4636" />
        <Box p={[0, 1.6, -1.7]} s={[9, 3.4, 0.1]} c="#3d4558" />
        <Box p={[-2.4, 1.6, 0]} s={[0.1, 3.4, 9]} c="#353c4d" />
        {/* 壁の時計 2:00 */}
        <Sign p={[1.3, 2.3, -1.64]} w={0.7} h={0.28} text="2:00" fg="#7fffa0" bg="#0a0a0e" />
        {/* ベッド */}
        <Box p={[0, 0.17, -0.15]} s={[1.3, 0.34, 2.2]} c="#6b4f3a" />
        <Box p={[0, 0.5, -1.21]} s={[1.3, 0.7, 0.08]} c="#5e4532" />
        <Box p={[0, 0.44, -0.15]} s={[1.2, 0.2, 2.1]} c="#e8e6e1" r={0.9} />
        <Box p={[0, 0.6, -0.95]} s={[0.7, 0.12, 0.36]} c="#f2f1ed" r={0.95} />
        {sit < 0.5 ? (
          <>
            <Human position={lying.pos} rotation={lying.rot} outfit={{shirt: '#8aa0c8', pants: '#5a6a8a', skin: '#e3b08e', hair: '#2b211c'}} p={pose({lSh: [0, 0.18], rSh: [0, 0.18], head: -0.15 + 0.08 * Math.sin(f * 0.06)})} />
            <Box p={[0, 0.78, 0.3]} s={[1.24, 0.12, 1.4]} c="#7a8fb8" r={0.95} />
          </>
        ) : (
          <>
            <Box p={[0, 0.62, 0.55]} s={[1.24, 0.1, 0.9]} c="#7a8fb8" r={0.95} />
            <Human position={[0.35, 0.54 - 0.96, 0.15]} rotation={[0, Math.PI / 2 + 0.2, 0]} outfit={{shirt: '#8aa0c8', pants: '#5a6a8a', skin: '#e3b08e', hair: '#2b211c'}} p={pose({lHip: [1.5, 0.08], rHip: [1.5, 0.08], lKn: 1.5, rKn: 1.5, lSh: [0.3, 0.2], rSh: [0.3, 0.2], lEl: 0.6, rEl: 0.6, spine: 0.15, twist: 0.35 * Math.sin(f * 0.05), head: -0.1 + 0.1 * Math.sin(f * 0.08)})} />
          </>
        )}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1週間：深夜3時の満員電車 ----------
const RIDERS = (() => {
  const r = mulberry32(11);
  return Array.from({length: 22}).map((_, i) => {
    const seated = i < 8;
    const side = i % 2 ? 1 : -1;
    return {x: seated ? side * 1.05 : (r() - 0.5) * 1.3, z: seated ? -1 - Math.floor(i / 2) * 1.6 : -0.3 - (i - 8) * 0.75 - r() * 0.3, ry: seated ? (-side * Math.PI) / 2 : r() * Math.PI * 2, out: outfitOf(i + 40), long: r() < 0.45, seated};
  });
})();
const CAM_2: CamKey[] = [
  {f: 0, pos: [0.3, 1.75, 4.4], look: [0, 1.55, -6], fov: 58},
  {f: 240, pos: [-0.3, 1.7, 2.8], look: [0, 1.6, -6], fov: 58, ease: LIN},
];
export const S2: React.FC = () => {
  const f = useCurrentFrame();
  const sway = Math.sin(f * 0.05) * 0.02;
  return (
    <AbsoluteFill>
      <Stage bg="#0a0c18" shadows={false} fog={['#1a1c28', 8, 26]}>
        <CameraRig keys={CAM_2} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffffff', '#8a8a90', 1.0]} />
        <ambientLight intensity={0.35} />
        <pointLight position={[0, 2.2, -2]} intensity={10} distance={10} color="#ffffff" />
        <pointLight position={[0, 2.2, -8]} intensity={10} distance={10} color="#ffffff" />
        <group rotation={[0, 0, sway]}>
          <Box p={[0, -0.02, -6]} s={[3, 0.04, 22]} c="#8a8478" />
          <Box p={[0, 2.35, -6]} s={[3, 0.05, 22]} c="#f0f0ee" />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Box p={[s * 1.45, 1.2, -6]} s={[0.05, 2.4, 22]} c="#e8e8e4" />
              <Box p={[s * 1.2, 0.42, -6]} s={[0.5, 0.12, 20]} c="#3a6aa0" />
              <Box p={[s * 1.4, 0.75, -6]} s={[0.08, 0.55, 20]} c="#3a6aa0" />
              {/* 窓の外：夜の街の光が流れる */}
              {Array.from({length: 6}).map((_, i) => (
                <Box key={i} p={[s * 1.42, 1.55, -1 - i * 3.2]} s={[0.02, 0.8, 2.4]} c="#0a0e20" e={i % 2 ? '#ffd890' : '#7fb0ff'} ei={0.15 + 0.4 * Math.max(0, Math.sin(f * 0.9 + i * 2.3))} />
              ))}
            </group>
          ))}
          {/* 車内の案内表示 3:12 */}
          <Sign p={[0, 2.15, -0.6]} w={0.8} h={0.22} text="3:12 AM" fg="#ff9a3a" bg="#0a0a0e" />
          {RIDERS.map((p, i) =>
            p.seated ? (
              <Human key={i} position={[p.x, 0.47 - 0.96, p.z]} rotation={[0, p.ry, 0]} outfit={p.out} p={pose({lHip: [1.5, 0.06], rHip: [1.5, 0.06], lKn: 1.5, rKn: 1.5, rSh: [1.1, 0.1], rEl: 1.75, head: 0.35})} longHair={p.long} rHand={<Phone />} />
            ) : (
              <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={p.out} p={pose({lSh: [2.9, 0.15], lEl: 0.2, rSh: [1.1, 0.1], rEl: 1.75, head: 0.3 + 0.04 * Math.sin(f * 0.05 + i), spine: 0.02 * Math.sin(f * 0.05 + i)})} longHair={p.long} rHand={<Phone />} />
            ),
          )}
        </group>
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1か月：夜の会社。「1日16時間」 ----------
const DESKS = Array.from({length: 6}).map((_, i) => ({x: -1.6 + (i % 3) * 1.6, z: -0.6 + Math.floor(i / 3) * 1.8, out: outfitOf(i + 80), long: i % 2 === 1}));
const CAM_3: CamKey[] = [
  {f: 0, pos: [-0.8, 2.8, 6.6], look: [0, 1.2, -1.2], fov: 50},
  {f: 240, pos: [1.0, 2.5, 5.2], look: [0.1, 1.2, -1.2], fov: 50, ease: LIN},
];
export const S3: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#0a0e1c" shadows={false}>
        <CameraRig keys={CAM_3} shakes={[HANDHELD]} />
        <hemisphereLight args={['#e8f0ff', '#3a3a48', 0.9]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 2.8, 0]} intensity={14} distance={12} color="#eef4ff" />
        <Box p={[0, -0.05, 0]} s={[12, 0.1, 10]} c="#7a7e86" />
        <Box p={[0, 1.8, -3]} s={[12, 3.6, 0.1]} c="#2a3040" />
        {/* 夜の窓と月 */}
        <Box p={[-2.6, 1.9, -2.94]} s={[2.4, 1.6, 0.02]} c="#0e1630" e="#16224a" ei={0.6} />
        <mesh position={[-2.2, 2.3, -2.92]}>
          <circleGeometry args={[0.16, 24]} />
          <meshBasicMaterial color="#fff6d8" toneMapped={false} />
        </mesh>
        {/* 「16h」のはり紙 */}
        <Sign p={[1.6, 2.0, -2.94]} w={1.6} h={0.9} text="16h" fg="#d83a2a" bg="#fbfaf6" />
        {DESKS.map((d, i) => (
          <group key={i}>
            <Box p={[d.x, 0.74, d.z]} s={[1.2, 0.05, 0.7]} c="#d8d2c8" />
            <Box p={[d.x, 0.37, d.z - 0.3]} s={[1.1, 0.72, 0.04]} c="#8a8e96" />
            <Box p={[d.x, 1.0, d.z - 0.22]} s={[0.55, 0.36, 0.03]} c="#1a1a22" e="#5a8ad8" ei={0.6 + 0.2 * Math.sin(f * 0.2 + i)} />
            <Box p={[d.x, 0.45, d.z + 0.55]} s={[0.46, 0.05, 0.46]} c="#3a3e46" />
            <Human position={[d.x, 0.47 - 0.96, d.z + 0.55]} rotation={[0, Math.PI, 0]} outfit={d.out} p={pose({lHip: [1.5, 0.06], rHip: [1.5, 0.06], lKn: 1.5, rKn: 1.5, lSh: [0.9, 0.1], rSh: [0.9 + 0.1 * Math.sin(f * 0.5 + i), 0.1], lEl: 0.9, rEl: 0.9, spine: 0.1, head: 0.15 + 0.04 * Math.sin(f * 0.06 + i)})} longHair={d.long} />
          </group>
        ))}
        {/* 腕時計を見て「まだまだ」と言う社長 */}
        <Human position={[2.6, 0, 0.6]} rotation={[0, -0.9, 0]} outfit={{shirt: '#1e2228', pants: '#1e2228', skin: '#d6a27f', hair: '#8a8a8a'}} p={pose({lSh: [1.4, 0.2], lEl: 1.7, head: 0.3 + 0.05 * Math.sin(f * 0.1), rSh: [0.2, 0.1]})} />
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 4. 3か月：寝具売り場 → ゲーム売り場 ----------
const CAM_4: CamKey[] = [
  {f: 0, pos: [-1.5, 2.4, 7.2], look: [0, 1.3, -1], fov: 50},
  {f: 240, pos: [1.6, 2.2, 6.0], look: [0.3, 1.3, -1], fov: 50, ease: LIN},
];
export const S4: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#e8e4dc" shadows={false}>
        <CameraRig keys={CAM_4} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffffff', '#8a8478', 1.1]} />
        <directionalLight position={[3, 6, 5]} intensity={1.2} />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[14, 0.1, 12]} c="#c8c2b8" />
        <Box p={[0, 2, -3]} s={[14, 4, 0.1]} c="#eeeae2" />
        {/* 左：だれもいない寝具コーナー（値下げ札） */}
        {[-2.8, -1.4].map((x, i) => (
          <group key={i}>
            <Box p={[x, 0.25, -1.2]} s={[1.2, 0.5, 1.9]} c="#d8d2c8" />
            <Box p={[x, 0.55, -1.2]} s={[1.15, 0.12, 1.85]} c="#f4f2ee" />
            <Box p={[x, 0.66, -1.95]} s={[0.6, 0.12, 0.3]} c="#ffffff" />
          </group>
        ))}
        <Sign p={[-2.1, 1.6, -2.94]} w={1.6} h={0.6} text="SALE 90%" fg="#ffffff" bg="#d83a2a" />
        {/* 右：ゲーム売り場（光る画面と人だかり） */}
        {Array.from({length: 6}).map((_, i) => (
          <group key={i} position={[0.8 + (i % 3) * 1.1, 0, -2.2 + Math.floor(i / 3) * 1.6]}>
            <Box p={[0, 0.45, 0]} s={[0.8, 0.9, 0.5]} c="#2a2a34" />
            <Box p={[0, 1.25, 0]} s={[0.75, 0.48, 0.05]} c="#1a1a22" e={['#ff5a8a', '#5ad8ff', '#ffd25a'][i % 3]} ei={0.6 + 0.4 * Math.sin(f * 0.3 + i)} />
          </group>
        ))}
        <Sign p={[2.0, 2.6, -2.94]} w={2.6} h={0.8} text="GAME" fg="#ffffff" bg="#3a2a8a" />
        {Array.from({length: 8}).map((_, i) => (
          <Human key={i} position={[0.6 + (i % 4) * 0.8, 0, -1.2 + Math.floor(i / 4) * 1.6 + 0.6]} rotation={[0, Math.PI + 0.3 * Math.sin(i * 2.1), 0]} outfit={outfitOf(i + 120)} p={pose({lSh: [1.0, 0.1], rSh: [1.0, 0.1], lEl: 1.4 + 0.2 * Math.sin(f * 0.6 + i), rEl: 1.4 + 0.2 * Math.cos(f * 0.6 + i), head: 0.1})} longHair={i % 3 === 0} />
        ))}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 5. 1年：人生80年のうち、眠っていた25年が「自由な時間」に ----------
const CAM_5: CamKey[] = [
  {f: 0, pos: [0, 3.0, 13], look: [0, 0.6, 0], fov: 46},
  {f: 240, pos: [1.2, 2.6, 11.2], look: [0, 0.6, 0], fov: 46, ease: LIN},
];
export const S5: React.FC = () => {
  const f = useCurrentFrame();
  // 80個のブロック（1年ずつ）。眠っていた約25年分が、夜の色 → 昼の色へ
  return (
    <AbsoluteFill>
      <Stage bg="#1a1e30" shadows={false}>
        <CameraRig keys={CAM_5} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffffff', '#3a3a48', 1.0]} />
        <directionalLight position={[3, 6, 8]} intensity={1.2} />
        <ambientLight intensity={0.3} />
        {Array.from({length: 80}).map((_, i) => {
          const row = Math.floor(i / 10), col = i % 10;
          const sleep = i % 16 < 5; // 80のうち25
          const k = sleep ? sm((f - 60 - i * 1.2) / 14) : 0;
          const c = sleep ? '#' + new THREE.Color('#2a3a7a').lerp(new THREE.Color('#ffc84a'), k).getHexString() : '#8a92a8';
          return (
            <group key={i} position={[(col - 4.5) * 0.62, 0.3 + (7 - row) * 0.62 - 1.6, 0]}>
              <Box p={[0, -0.9, 0]} s={[0.55, 0.55, 0.3]} c={c} e={sleep ? c : undefined} ei={sleep ? 0.3 + 0.5 * k : 0} />
            </group>
          );
        })}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 6. オチA：結局、ずっとスマホ ----------
const WIN = (() => {
  const out: {x: number; y: number; pose: number; seat: boolean}[] = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) out.push({x: (c - 2) * 2.6, y: r * 2.4, pose: (r * 5 + c) % 3, seat: (r + c) % 2 === 0});
  return out;
})();
const CAM_6: CamKey[] = [
  {f: 0, pos: [0.6, 1.6, 4.2], look: [0, 1.0, 0], fov: 48},
  {f: 140, pos: [-0.4, 1.7, 3.2], look: [0, 1.0, 0], fov: 48, ease: LIN},
  {f: 150, pos: [0, 8.4, 9], look: [0, 8.4, -6], fov: 46},
  {f: 300, pos: [0, 8.2, 26], look: [0, 8.0, -6], fov: 50},
];
export const S6: React.FC = () => {
  const f = useCurrentFrame();
  const outside = f >= 150;
  return (
    <AbsoluteFill>
      <Stage bg={outside ? '#06081a' : '#1a1a26'} shadows={false}>
        <CameraRig keys={CAM_6} shakes={[HANDHELD]} />
        {!outside ? (
          <>
            <hemisphereLight args={['#8fa6d8', '#2a2a32', 0.9]} />
            <ambientLight intensity={0.2} />
            <pointLight position={[-0.4, 1.0, 0.4]} intensity={2.2} distance={3} color="#9fd8ff" />
            <pointLight position={[0.9, 0.6, 1.3]} intensity={1.2} distance={2} color="#9fd8ff" />
            <Box p={[0, -0.05, 0]} s={[9, 0.1, 9]} c="#5b4636" />
            <Box p={[0, 1.6, -1.7]} s={[9, 3.4, 0.1]} c="#3d4558" />
            {/* 窓の外は、昼のように明るい夜の街 */}
            <Box p={[1.3, 1.7, -1.64]} s={[1.6, 1.2, 0.02]} c="#141a30" e="#3a4a8a" ei={0.5} />
            {/* ソファ */}
            <Box p={[-0.4, 0.22, -0.9]} s={[2.2, 0.44, 0.8]} c="#5a6a7a" />
            <Box p={[-0.4, 0.65, -1.2]} s={[2.2, 0.5, 0.2]} c="#4a5a6a" />
            {/* ソファの家族：3人とも、スマホの光で顔が青白い */}
            {[-1.1, -0.4, 0.3].map((x, i) => (
              <group key={i}>
                <Human position={[x, 0.47 - 0.96, -0.85]} outfit={outfitOf(i + 150)} p={pose({lHip: [1.5, 0.08], rHip: [1.5, 0.08], lKn: 1.5, rKn: 1.5, rSh: [1.1, 0.1], rEl: 1.75, lSh: [0.2, 0.1], head: 0.42 + 0.03 * Math.sin(f * 0.06 + i), spine: 0.12})} rHand={<Phone />} longHair={i === 1} />
                
              </group>
            ))}
            {/* 床にねそべってスマホを見る子ども */}
            <Sign p={[-1.8, 2.3, -1.64]} w={0.7} h={0.28} text="3:00" fg="#7fffa0" bg="#0a0a0e" />
          </>
        ) : (
          <>
            <Stars radius={300} count={700} />
            <hemisphereLight args={['#4a5a8a', '#1a1410', 0.4]} />
            <ambientLight intensity={0.15} />
            {/* マンションの壁：すべての窓で、だれかがスマホを見ている */}
            <Box p={[0, 7.5, -6.6]} s={[14, 18, 1]} c="#3a3e4a" />
            {WIN.map((w, i) => (
              <group key={i} position={[w.x, w.y, -6]}>
                <Box p={[0, 1.1, -0.05]} s={[2.0, 1.6, 0.04]} c="#1a2040" e="#2a3a7a" ei={0.5} />
                <Human position={[0, w.seat ? 0.47 - 0.96 + 0.3 : 0.3, 0.2]} outfit={outfitOf(i + 200)} p={w.seat ? pose({lHip: [1.5, 0.08], rHip: [1.5, 0.08], lKn: 1.5, rKn: 1.5, rSh: [1.1, 0.1], rEl: 1.75, head: 0.42}) : LOOK_PHONE(f, i)} scale={0.85} rHand={<Phone />} longHair={i % 3 === 0} />
                <pointLight position={[0, 1.2, 0.5]} intensity={0.35} distance={1.2} color="#9fd8ff" />
                {/* ベランダの手すり */}
                <Box p={[0, 0.35, 0.6]} s={[2.4, 0.06, 0.06]} c="#8a8e96" />
              </group>
            ))}
          </>
        )}
      </Stage>
      <AbsoluteFill style={{background: '#0a1030', opacity: interpolate(f, [144, 150, 156], [0, 0.55, 0], clamp)}} />
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

void useMemo;
