import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey, sampleCam} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {project} from '../lib/project';
import {Human, OUTFITS, Outfit, Pose, pose, walkPose} from '../three/Human';
import {SkyDome, Tower} from '../three/Landscape';
import {SalaryTag, Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const Box: React.FC<{p: V3; s: V3; c: string; r?: number; e?: string; ei?: number; rot?: V3; m?: number}> = ({p, s, c, r = 0.8, e, ei = 0, rot = [0, 0, 0], m = 0}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} />
  </mesh>
);
const HANDHELD = {from: 0, dur: 5000, amp: 0.03};

// 頭の上の表示：人の頭のてっぺん（world）を画面へ写す
type Tag = {head: V3; man?: number; text?: string; gold?: boolean; opacity?: number; pop?: number; hidden?: boolean};
const Tags: React.FC<{keys: CamKey[]; tags: Tag[]}> = ({keys, tags}) => {
  const f = useCurrentFrame();
  const cam = sampleCam(keys, f).pos;
  // 遠い表示から描く（手前が上にくる）
  const items = tags
    .map((t) => {
      const at: V3 = [t.head[0], t.head[1] + 0.32, t.head[2]];
      const p = project(keys, f, at);
      const dist = Math.hypot(at[0] - cam[0], at[1] - cam[1], at[2] - cam[2]);
      return {t, p, dist};
    })
    .filter((i) => Number.isFinite(i.p.x) && i.p.x > -100 && i.p.x < 1180 && i.p.y > 120 && i.p.y < 1700)
    .sort((a, b) => (a.t.gold ? 1 : 0) - (b.t.gold ? 1 : 0) || b.dist - a.dist);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {items.map((i, k) => (
        <SalaryTag key={k} x={i.p.x} y={i.p.y} dist={i.dist} man={i.t.man} text={i.t.text} gold={i.t.gold} opacity={i.t.opacity} pop={i.t.pop} hidden={i.t.hidden} />
      ))}
    </AbsoluteFill>
  );
};
const HEAD = 1.86; // 立っている人の頭のてっぺん
const SALARIES = [280, 320, 350, 380, 410, 430, 460, 480, 520, 550, 600, 650, 720, 780, 850, 920, 1050, 240, 300, 390, 470, 510, 580, 690, 340, 420, 610];
const outfitOf = (i: number): Outfit => {
  const r = mulberry32(i * 7 + 3);
  const base = OUTFITS[i % OUTFITS.length];
  const shirts = ['#e8eef5', '#2a3a5a', '#c94f4f', '#4f7fc9', '#f2c14e', '#5aa36e', '#3a3a44', '#e8a0a8', '#9b6fc9', '#d8d2c8'];
  return {...base, shirt: shirts[Math.floor(r() * shirts.length)], pants: ['#2f3e5c', '#3b3b44', '#c8b79a', '#30343f', '#1e2228'][Math.floor(r() * 5)]};
};

// ---------- 0. 冒頭：スクランブル交差点 ----------
type Walker = {x0: number; z0: number; dx: number; dz: number; speed: number; man: number; out: Outfit; long: boolean};
const CROWD: Walker[] = (() => {
  const r = mulberry32(5);
  const out: Walker[] = [];
  for (let i = 0; i < 46; i++) {
    const dir = i % 4;
    const [dx, dz] = dir === 0 ? [1, 0] : dir === 1 ? [-1, 0] : dir === 2 ? [0, 1] : [0, -1];
    const lane = (r() - 0.5) * 10;
    out.push({x0: dx ? -14 + r() * 28 : lane, z0: dz ? -14 + r() * 28 : lane, dx, dz, speed: 1.1 + r() * 0.4, man: SALARIES[i % SALARIES.length], out: outfitOf(i), long: r() < 0.45});
  }
  return out;
})();
// 斜めに渡る、金色の「2億円」の人
const RICH = {x0: 1.7, z0: 3.6, dx: -0.2, dz: 0.98, speed: 0.8};
const wrap = (v: number) => ((((v + 15) % 30) + 30) % 30) - 15;
const walkerAt = (w: {x0: number; z0: number; dx: number; dz: number; speed: number}, f: number) => {
  const d = (w.speed * f) / 30;
  return {x: wrap(w.x0 + w.dx * d), z: wrap(w.z0 + w.dz * d), ry: Math.atan2(w.dx, w.dz), phase: (d / 1.5) * Math.PI * 2};
};
const CAM_0: CamKey[] = [
  {f: 0, pos: [2.5, 4.6, 12.5], look: [0, 1.5, 0], fov: 46},
  {f: 66, pos: [0.5, 4.2, 10.8], look: [0, 1.5, 0], fov: 46, ease: LIN},
];
const Crossing: React.FC = () => (
  <group>
    <Box p={[0, -0.05, 0]} s={[120, 0.1, 120]} c="#4a4a50" r={0.9} />
    {/* 横断歩道のしま（4方向＋斜め） */}
    {Array.from({length: 14}).map((_, i) => (
      <group key={i}>
        <Box p={[-6.5 + i, 0.005, 9]} s={[0.55, 0.01, 3]} c="#e8e8e8" />
        <Box p={[-6.5 + i, 0.005, -9]} s={[0.55, 0.01, 3]} c="#e8e8e8" />
        <Box p={[9, 0.005, -6.5 + i]} s={[3, 0.01, 0.55]} c="#e8e8e8" />
        <Box p={[-9, 0.005, -6.5 + i]} s={[3, 0.01, 0.55]} c="#e8e8e8" />
      </group>
    ))}
    {/* まわりのビルと大きな画面 */}
    {[
      [-16, -16, 30, '#c8ccd4'],
      [16, -16, 36, '#aab4c0'],
      [-16, 16, 22, '#d8d2c8'],
      [16, 16, 26, '#8e98a6'],
      [0, -22, 40, '#b8bcc4'],
      [-24, 0, 28, '#c0c4cc'],
      [24, 0, 32, '#a8b0bc'],
    ].map(([x, z, h, c], i) => (
      <Tower key={i} position={[x as number, 0, z as number]} w={9} d={9} h={h as number} color={c as string} seed={i} />
    ))}
    <Box p={[-11.4, 14, -14]} s={[0.2, 6, 9]} c="#1a2a4a" e="#3a8ad8" ei={0.8} rot={[0, 0, 0]} />
    <Box p={[11.4, 16, -14]} s={[0.2, 7, 9]} c="#2a1a3a" e="#d84a8a" ei={0.7} />
  </group>
);
export const N0: React.FC = () => {
  const f = useCurrentFrame();
  const g = 120 + f; // 人の流れが十分に広がったところから
  const rich = walkerAt(RICH, f);
  const tags: Tag[] = CROWD.map((w) => {
    const p = walkerAt(w, g);
    return {head: [p.x, HEAD, p.z], man: w.man};
  });
  tags.push({head: [rich.x, HEAD, rich.z], man: 20000, gold: true, pop: 1.7});
  return (
    <AbsoluteFill>
      <Stage bg="#9cc4e8" shadows={false} fog={['#c8dcec', 40, 140]}>
        <CameraRig keys={CAM_0} shakes={[HANDHELD]} />
        <SkyDome top="#4a86d0" horizon="#dceaf4" sunDir={[0.3, 0.6, 0.5]} sunColor="#fff4dc" sunPower={8} radius={300} />
        <hemisphereLight args={['#e8f2ff', '#5a5a60', 1.1]} />
        <directionalLight position={[20, 30, 20]} intensity={1.8} color="#fff2dc" />
        <ambientLight intensity={0.3} />
        <Crossing />
        {CROWD.map((w, i) => {
          const p = walkerAt(w, g);
          return <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={w.out} p={walkPose(p.phase, 0.8)} longHair={w.long} />;
        })}
        <Human position={[rich.x, 0, rich.z]} rotation={[0, rich.ry, 0]} outfit={{shirt: '#1e2228', pants: '#1e2228', skin: '#e3b08e', hair: '#1c1714'}} p={walkPose(rich.phase, 0.8)} />
        <pointLight position={[rich.x, 2.4, rich.z]} intensity={8} distance={4} color="#ffd27a" />
      </Stage>
      <Tags keys={CAM_0} tags={tags} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 1. 1日目：満員電車 ----------
const RIDERS = (() => {
  const r = mulberry32(11);
  const out: {x: number; z: number; ry: number; man: number; out: Outfit; long: boolean; seated: boolean}[] = [];
  for (let i = 0; i < 18; i++) {
    const seated = i < 8;
    const side = i % 2 ? 1 : -1;
    out.push({
      x: seated ? side * 1.05 : (r() - 0.5) * 1.1,
      z: seated ? -1 - Math.floor(i / 2) * 1.6 : -0.5 - (i - 8) * 1.0 - r() * 0.4,
      ry: seated ? -side * Math.PI / 2 : r() * Math.PI * 2,
      man: SALARIES[(i * 5) % SALARIES.length],
      out: outfitOf(i + 40),
      long: r() < 0.45,
      seated,
    });
  }
  return out;
})();
const CAM_1: CamKey[] = [
  {f: 0, pos: [0.2, 1.75, 4.2], look: [0, 1.6, -6], fov: 58},
  {f: 240, pos: [-0.2, 1.7, 2.8], look: [0, 1.65, -6], fov: 58, ease: LIN},
];
export const N1: React.FC = () => {
  const f = useCurrentFrame();
  const sway = Math.sin(f * 0.05) * 0.02;
  const tags: Tag[] = RIDERS.map((p) => ({head: [p.x, p.seated ? 1.35 : HEAD, p.z], man: p.man}));
  return (
    <AbsoluteFill>
      <Stage bg="#d8dce0" shadows={false} fog={['#d8dce0', 8, 26]}>
        <CameraRig keys={CAM_1} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffffff', '#8a8a90', 1.1]} />
        <ambientLight intensity={0.4} />
        <pointLight position={[0, 2.2, -2]} intensity={10} distance={10} color="#ffffff" />
        <pointLight position={[0, 2.2, -8]} intensity={10} distance={10} color="#ffffff" />
        <group rotation={[0, 0, sway]}>
          {/* 車内：床・天井・座席・窓 */}
          <Box p={[0, -0.02, -6]} s={[3, 0.04, 22]} c="#8a8478" />
          <Box p={[0, 2.35, -6]} s={[3, 0.05, 22]} c="#f0f0ee" />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Box p={[s * 1.45, 1.2, -6]} s={[0.05, 2.4, 22]} c="#e8e8e4" />
              <Box p={[s * 1.2, 0.42, -6]} s={[0.5, 0.12, 20]} c="#3a6aa0" />
              <Box p={[s * 1.4, 0.75, -6]} s={[0.08, 0.55, 20]} c="#3a6aa0" />
              {/* 窓の外：流れる景色 */}
              {Array.from({length: 6}).map((_, i) => (
                <Box key={i} p={[s * 1.42, 1.55, -1 - i * 3.2]} s={[0.02, 0.8, 2.4]} c="#9ac8e8" e={i % 2 ? '#b8d8f0' : '#8ab8d8'} ei={0.6 + 0.3 * Math.sin(f * 0.6 + i * 2)} />
              ))}
              {/* つり革 */}
              {Array.from({length: 10}).map((_, i) => (
                <group key={i} position={[s * 0.55, 2.1, -0.5 - i * 1.6]} rotation={[0.15 * Math.sin(f * 0.08 + i), 0, 0]}>
                  <mesh position={[0, -0.12, 0]}>
                    <cylinderGeometry args={[0.01, 0.01, 0.25, 4]} />
                    <meshStandardMaterial color="#e8e8e8" />
                  </mesh>
                  <mesh position={[0, -0.28, 0]}>
                    <torusGeometry args={[0.06, 0.012, 6, 16]} />
                    <meshStandardMaterial color="#f0f0f0" />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
          <Box p={[0, 2.12, -6]} s={[1.3, 0.04, 20]} c="#c8ccd2" m={0.6} />
          {RIDERS.map((p, i) => {
            const look: Pose = pose({head: -0.35 + 0.05 * Math.sin(f * 0.04 + i), rSh: [2.9, 0.15], rEl: 0.2, spine: 0.02 * Math.sin(f * 0.05 + i)});
            if (p.seated)
              return <Human key={i} position={[p.x, 0.47 - 0.96, p.z]} rotation={[0, p.ry, 0]} outfit={p.out} p={pose({lHip: [1.5, 0.06], rHip: [1.5, 0.06], lKn: 1.5, rKn: 1.5, head: -0.3 + 0.05 * Math.sin(f * 0.05 + i), lSh: [0.5, 0.1], rSh: [0.5, 0.1], lEl: 0.9, rEl: 0.9})} longHair={p.long} />;
            return <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={p.out} p={look} longHair={p.long} />;
          })}
        </group>
      </Stage>
      <Tags keys={CAM_1} tags={tags} />
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1週間：婚活パーティー ----------
const GUESTS = (() => {
  const r = mulberry32(21);
  return Array.from({length: 10}).map((_, i) => ({x: -3 + (i % 5) * 1.5 + (r() - 0.5) * 0.4, z: -1.5 - Math.floor(i / 5) * 2.2 + (r() - 0.5) * 0.5, man: [380, 520, 450, 610, 300, 700, 420, 560, 340, 480][i], out: outfitOf(i + 70), long: i % 2 === 0}));
})();
const STAR = {x: 1.4, z: 0.6};
const CAM_2: CamKey[] = [
  {f: 0, pos: [-0.8, 2.6, 8.4], look: [0, 1.25, -1], fov: 48},
  {f: 240, pos: [1.0, 2.4, 6.8], look: [0.6, 1.25, -0.5], fov: 48, ease: LIN},
];
export const N2: React.FC = () => {
  const f = useCurrentFrame();
  const gather = sm((f - 110) / 90);
  const tags: Tag[] = [];
  const people = GUESTS.map((g, i) => {
    // 後半：女性たちが 1,200万円の人のまわりへ集まる
    const go = g.long ? gather : 0;
    const a = (i / 10) * Math.PI * 2;
    const tx = STAR.x + Math.cos(a) * 1.1, tz = STAR.z + Math.sin(a) * 0.9;
    const x = lerp(g.x, tx, go), z = lerp(g.z, tz, go);
    const moving = go > 0.02 && go < 0.98;
    const ry = moving ? Math.atan2(tx - g.x, tz - g.z) : go >= 0.98 ? Math.atan2(STAR.x - x, STAR.z - z) : Math.PI * 0.1 * Math.sin(i);
    tags.push({head: [x, HEAD, z], man: g.man});
    return {x, z, ry, moving, dist: Math.hypot(tx - g.x, tz - g.z) * go, out: g.out, long: g.long};
  });
  tags.push({head: [STAR.x, HEAD, STAR.z], man: 1200, pop: 1 + 0.15 * sm((f - 100) / 10)});
  return (
    <AbsoluteFill>
      <Stage bg="#3a2a30" shadows={false}>
        <CameraRig keys={CAM_2} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffe8d8', '#4a3030', 1.0]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 3, 1]} intensity={20} distance={14} color="#ffd8b0" />
        <Box p={[0, -0.05, 0]} s={[16, 0.1, 14]} c="#6a4a3a" />
        <Box p={[0, 1.8, -5]} s={[16, 3.6, 0.1]} c="#e8d8c8" />
        {/* シャンデリアの光と丸テーブル */}
        {[-3, 0, 3].map((x) => (
          <group key={x}>
            <mesh position={[x, 3.2, -2]}>
              <sphereGeometry args={[0.25, 16, 12]} />
              <meshBasicMaterial color="#fff0c8" toneMapped={false} />
            </mesh>
            <mesh position={[x, 0.95, -3.4]}>
              <cylinderGeometry args={[0.5, 0.5, 0.05, 24]} />
              <meshStandardMaterial color="#f4f2ee" />
            </mesh>
            <mesh position={[x, 0.47, -3.4]}>
              <cylinderGeometry args={[0.05, 0.05, 0.94, 8]} />
              <meshStandardMaterial color="#c8c0b0" />
            </mesh>
          </group>
        ))}
        {people.map((p, i) => (
          <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={p.out} p={p.moving ? walkPose((p.dist / 1.5) * Math.PI * 2, 0.7) : pose({head: -0.25, lSh: [0.3, 0.1], lEl: 1.2, rSh: [0.1, 0.1]})} longHair={p.long} />
        ))}
        <Human position={[STAR.x, 0, STAR.z]} rotation={[0, -0.3, 0]} outfit={{shirt: '#f4f4f0', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={pose({head: 0.05 * Math.sin(f * 0.1), rSh: [0.6, 0.1], rEl: 1.3})} />
      </Stage>
      <Tags keys={CAM_2} tags={tags} />
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1か月：会議室。新人（副業）が部長より上 ----------
const CAM_3: CamKey[] = [
  {f: 0, pos: [-1.3, 3.3, 10.8], look: [-0.1, 1.2, -1], fov: 50},
  {f: 240, pos: [1.2, 2.8, 8.6], look: [0.2, 1.2, -1], fov: 50, ease: LIN},
];
const SEATS: {x: number; z: number; ry: number; man: number; out: Outfit; long: boolean; star?: boolean}[] = [
  {x: -1.4, z: 0.2, ry: Math.PI / 2, man: 520, out: outfitOf(90), long: false},
  {x: -1.4, z: -1.0, ry: Math.PI / 2, man: 610, out: outfitOf(91), long: true},
  {x: 1.4, z: 0.2, ry: -Math.PI / 2, man: 1500, out: {shirt: '#e8eef5', pants: '#3a4050', skin: '#f0c9ae', hair: '#2b211c'}, long: false, star: true},
  {x: 1.4, z: -1.0, ry: -Math.PI / 2, man: 480, out: outfitOf(93), long: true},
];
export const N3: React.FC = () => {
  const f = useCurrentFrame();
  const glance = sm((f - 120) / 20);
  const tags: Tag[] = SEATS.map((s) => ({head: [s.x, 1.35, s.z], man: s.man, text: undefined, pop: s.star ? 1.1 : 1}));
  tags.push({head: [0, HEAD, -2.6], man: 850});
  return (
    <AbsoluteFill>
      <Stage bg="#e8ecf0" shadows={false}>
        <CameraRig keys={CAM_3} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffffff', '#8a90a0', 1.1]} />
        <directionalLight position={[3, 5, 4]} intensity={1.3} />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[12, 0.1, 12]} c="#8a8e96" />
        <Box p={[0, 1.8, -3.6]} s={[12, 3.6, 0.1]} c="#eef0f2" />
        {/* ホワイトボード */}
        <Box p={[0, 1.5, -3.5]} s={[2.4, 1.2, 0.04]} c="#ffffff" />
        <Box p={[-0.5, 1.6, -3.47]} s={[1.0, 0.04, 0.01]} c="#3a6ad0" />
        <Box p={[-0.3, 1.4, -3.47]} s={[1.4, 0.04, 0.01]} c="#3a6ad0" />
        {/* 会議テーブル */}
        <Box p={[0, 0.74, -0.4]} s={[1.8, 0.05, 2.8]} c="#d8d2c8" />
        {[-1, 1].map((x) => [-1, 1].map((z) => <Box key={x + '' + z} p={[x * 0.8, 0.36, -0.4 + z * 1.3]} s={[0.05, 0.72, 0.05]} c="#8a8e96" />))}
        {SEATS.map((s, i) => (
          <group key={i}>
            <Box p={[s.x + Math.sign(s.x) * 0.05, 0.44, s.z]} s={[0.46, 0.05, 0.46]} c="#3a3e46" />
            <Box p={[s.x + Math.sign(s.x) * 0.27, 0.85, s.z]} s={[0.05, 0.8, 0.46]} c="#3a3e46" />
            <Human
              position={[s.x, 0.47 - 0.96, s.z]}
              rotation={[0, s.ry + (s.star ? 0 : glance * (s.x < 0 ? -0.25 : 0.25)), 0]}
              outfit={s.out}
              p={pose({lHip: [1.5, 0.06], rHip: [1.5, 0.06], lKn: 1.5, rKn: 1.5, lSh: [0.9, 0.1], rSh: [0.9 + 0.15 * Math.sin(f * 0.12 + i), 0.1], lEl: 1.0, rEl: 1.0 + 0.2 * Math.sin(f * 0.1 + i), head: (s.star ? 0.1 : -0.25 * glance) + 0.06 * Math.sin(f * 0.08 + i), spine: 0.04 * Math.sin(f * 0.06 + i)})}
              longHair={s.long}
            />
          </group>
        ))}
        {/* 部長（ホワイトボードの前） */}
        <Human position={[0, 0, -2.6]} outfit={{shirt: '#f0f0ee', pants: '#2a2e38', skin: '#d6a27f', hair: '#6a6a6a'}} p={pose({rSh: [1.2 - 0.6 * glance + 0.25 * Math.sin(f * 0.15) * (1 - glance), 0.2], rEl: 0.3, lSh: [0.1, 0.1], head: 0.25 * glance, spine: 0.1 * glance, twist: 0.15 * Math.sin(f * 0.07) * (1 - glance)})} />
      </Stage>
      <Tags keys={CAM_3} tags={tags} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4. 3か月：同窓会。昔の人気者と、地味だった子が逆転 ----------
const CLASS = (() => {
  const r = mulberry32(31);
  return Array.from({length: 9}).map((_, i) => ({ring: i, man: [420, 380, 510, 460, 350, 600, 440, 390, 470][i], out: outfitOf(i + 110), long: r() < 0.5}));
})();
const CAM_4: CamKey[] = [
  {f: 0, pos: [-0.8, 3.0, 10.2], look: [0, 1.3, 0], fov: 50},
  {f: 240, pos: [0.8, 2.8, 8.8], look: [0.2, 1.3, 0], fov: 50, ease: LIN},
];
export const N4: React.FC = () => {
  const f = useCurrentFrame();
  const move = sm((f - 60) / 100);
  const A: V3 = [-1.7, 0, 0.3]; // 昔の人気者
  const B: V3 = [0.5, 0, -0.2]; // 地味だった子
  const tags: Tag[] = [
    {head: [A[0], HEAD, A[2]], man: 320},
    {head: [B[0], HEAD, B[2]], man: 2400, pop: 1.15, gold: true},
  ];
  const people = CLASS.map((c, i) => {
    const a = (i / 9) * Math.PI * 2;
    const from: V3 = [A[0] + Math.cos(a) * 1.0, 0, A[2] + Math.sin(a) * 0.8];
    const to: V3 = [B[0] + Math.cos(a) * 1.1, 0, B[2] + Math.sin(a) * 0.9];
    const k = i < 7 ? move : 0;
    const x = lerp(from[0], to[0], k), z = lerp(from[2], to[2], k);
    const moving = k > 0.02 && k < 0.98;
    const tgt = k > 0.5 ? B : A;
    const ry = moving ? Math.atan2(to[0] - from[0], to[2] - from[2]) : Math.atan2(tgt[0] - x, tgt[2] - z);
    tags.push({head: [x, HEAD, z], man: c.man});
    return {x, z, ry, moving, dist: Math.hypot(to[0] - from[0], to[2] - from[2]) * k, c};
  });
  return (
    <AbsoluteFill>
      <Stage bg="#3a2a20" shadows={false}>
        <CameraRig keys={CAM_4} shakes={[HANDHELD]} />
        <hemisphereLight args={['#ffe8c8', '#3a2a20', 1.0]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 3, 1]} intensity={20} distance={14} color="#ffd0a0" />
        <Box p={[0, -0.05, 0]} s={[16, 0.1, 14]} c="#7a5a3a" />
        <Box p={[0, 1.8, -4]} s={[16, 3.6, 0.1]} c="#c8a878" />
        {/* 「同窓会」の横断幕 */}
        <Box p={[0, 2.8, -3.9]} s={[4.5, 0.6, 0.04]} c="#f4f0e8" />
        {[-1.6, -0.8, 0, 0.8, 1.6].map((x) => (
          <Box key={x} p={[x, 2.8, -3.87]} s={[0.4, 0.35, 0.01]} c="#c83a2a" />
        ))}
        {people.map((p, i) => (
          <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={p.c.out} p={p.moving ? walkPose((p.dist / 1.5) * Math.PI * 2, 0.7) : pose({head: -0.15, rSh: [0.7, 0.1], rEl: 1.6, lSh: [0.1, 0.1]})} longHair={p.c.long} />
        ))}
        <Human position={A} rotation={[0, 0.6, 0]} outfit={{shirt: '#c94f4f', pants: '#2a2a34', skin: '#e3b08e', hair: '#5a3b26'}} p={f < 150 ? pose({rSh: [2.4, 0.3], rEl: 0.5}) : pose({head: 0.25, lSh: [0.05, 0.1], rSh: [0.05, 0.1]})} />
        <Human position={B} rotation={[0, -0.3, 0]} outfit={{shirt: '#e8e2d8', pants: '#3a3a44', skin: '#f0c9ae', hair: '#1c1714'}} p={pose({head: 0.05, lSh: [0.4, 0.1], lEl: 1.4, rSh: [0.2, 0.1]})} longHair />
      </Stage>
      <Tags keys={CAM_4} tags={tags} />
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 5. 半年：帽子が爆売れ（店の前に行列） ----------
const QUEUE = Array.from({length: 12}).map((_, i) => ({z: 1.0 + i * 0.9, x: 0.2 * Math.sin(i * 1.7), man: SALARIES[(i * 3 + 2) % SALARIES.length], out: outfitOf(i + 140), long: i % 3 === 0}));
const CAM_5: CamKey[] = [
  {f: 0, pos: [5.5, 2.6, 13], look: [0, 1.3, 3], fov: 48},
  {f: 240, pos: [4.2, 2.4, 10], look: [0, 1.3, 2.5], fov: 48, ease: LIN},
];
export const N5: React.FC = () => {
  const f = useCurrentFrame();
  // 店から帽子をかぶった人が出てくる → その人の表示は「？？？」に
  const exitT = (i: number) => ((f + i * 70) % 210) / 210;
  const tags: Tag[] = QUEUE.map((q) => ({head: [q.x, HEAD, q.z], man: q.man}));
  const leavers = [0, 1, 2].map((i) => {
    const t = exitT(i);
    const x = lerp(-0.8, -6, t), z = lerp(-0.2, 3.5, t);
    tags.push({head: [x, HEAD + 0.12, z], hidden: true});
    return {x, z, d: Math.hypot(5.2, 3.7) * t, i};
  });
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#c8dcec', 30, 90]}>
        <CameraRig keys={CAM_5} shakes={[HANDHELD]} />
        <SkyDome top="#4a86d0" horizon="#dceaf4" sunDir={[0.4, 0.6, 0.5]} sunColor="#fff4dc" sunPower={8} radius={200} />
        <hemisphereLight args={['#e8f2ff', '#6a6a70', 1.1]} />
        <directionalLight position={[10, 20, 15]} intensity={1.6} />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[60, 0.1, 60]} c="#9a9a9e" />
        {/* 帽子屋 */}
        <Box p={[0, 2, -2]} s={[6, 4, 2]} c="#f0e8d8" />
        <Box p={[0, 3.3, -0.95]} s={[4.5, 0.7, 0.08]} c="#2a3a6a" />
        {Array.from({length: 8}).map((_, i) => (
          <Box key={i} p={[-1.75 + i * 0.5, 3.3, -0.9]} s={[0.3, 0.3, 0.01]} c="#f4f0e8" />
        ))}
        <Box p={[0, 1.1, -0.98]} s={[1.6, 2.2, 0.04]} c="#3a2a1a" />
        {[-2.2, 2.2].map((x) => (
          <Box key={x} p={[x, 1.4, -0.97]} s={[1.2, 1.4, 0.04]} c="#bfe0f8" e="#d8f0ff" ei={0.4} />
        ))}
        {/* ショーウインドウの帽子 */}
        {[-2.5, -2.0, 1.9, 2.5].map((x, i) => (
          <mesh key={i} position={[x, 1.25, -0.9]}>
            <cylinderGeometry args={[0.16, 0.2, 0.14, 16]} />
            <meshStandardMaterial color={['#2a2a2e', '#8a5a3a', '#c83a2a', '#e8e2d8'][i]} />
          </mesh>
        ))}
        {/* 行列 */}
        {QUEUE.map((q, i) => (
          <Human key={i} position={[q.x, 0, q.z]} rotation={[0, Math.PI, 0]} outfit={q.out} p={pose({head: 0.1 + 0.04 * Math.sin(f * 0.05 + i), lSh: [0.2, 0.1], rSh: [0.3, 0.1], rEl: 0.8, spine: 0.02 * Math.sin(f * 0.07 + i)})} longHair={q.long} />
        ))}
        {/* 帽子をかぶって出てくる人 */}
        {leavers.map((l) => (
          <group key={l.i}>
            <Human position={[l.x, 0, l.z]} rotation={[0, Math.atan2(-5.2, 3.7), 0]} outfit={outfitOf(160 + l.i)} p={walkPose((l.d / 1.5) * Math.PI * 2, 0.8)} />
            <mesh position={[l.x, 1.85, l.z]}>
              <cylinderGeometry args={[0.12, 0.13, 0.14, 16]} />
              <meshStandardMaterial color={['#2a2a2e', '#8a5a3a', '#c83a2a'][l.i]} />
            </mesh>
            <mesh position={[l.x, 1.79, l.z]}>
              <cylinderGeometry args={[0.2, 0.2, 0.015, 20]} />
              <meshStandardMaterial color={['#2a2a2e', '#8a5a3a', '#c83a2a'][l.i]} />
            </mesh>
          </group>
        ))}
      </Stage>
      <Tags keys={CAM_5} tags={tags} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 6. オチA：病室。生まれたばかりの赤ちゃん（0円）を囲む家族 ----------
const CAM_6: CamKey[] = [
  {f: 0, pos: [0.6, 2.6, 8.4], look: [0.2, 1.2, -0.3], fov: 46},
  {f: 330, pos: [-0.3, 2.2, 6.4], look: [0.1, 1.15, -0.3], fov: 46, ease: LIN},
];
const FAMILY: {p: V3; ry: number; man: number; out: Outfit; long?: boolean; pose: (f: number) => Pose}[] = [
  {p: [-1.15, 0, 0.35], ry: 1.1, man: 520, out: {shirt: '#5a7aa8', pants: '#2a2e38', skin: '#e3b08e', hair: '#1c1714'}, pose: (f) => pose({head: 0.3, spine: 0.15, lSh: [0.6, 0.1], lEl: 1.2, rSh: [0.3, 0.1], rEl: 0.6 + 0.05 * Math.sin(f * 0.1)})},
  {p: [1.25, 0, 0.0], ry: -1.2, man: 380, out: {shirt: '#c8a8c8', pants: '#4a4a54', skin: '#e9b99a', hair: '#bdbdbd'}, long: true, pose: (f) => pose({head: 0.25, spine: 0.08, lSh: [0.75, -0.25], lEl: 2.0, rSh: [0.75, -0.25], rEl: 2.0 + 0.04 * Math.sin(f * 0.1)})},
  {p: [1.55, 0, -0.9], ry: -1.4, man: 290, out: {shirt: '#8a9a7a', pants: '#3a3a40', skin: '#d6a27f', hair: '#c8c8c8'}, pose: (f) => pose({head: 0.25, lSh: [0.2, 0.1], rSh: [0.2, 0.1], spine: 0.06 + 0.01 * Math.sin(f * 0.05)})},
];
export const N6: React.FC = () => {
  const f = useCurrentFrame();
  const fadeOthers = 1 - sm((f - 220) / 40);
  const babyPop = 1 + 0.1 * Math.max(0, Math.sin(Math.max(0, f - 8) * 0.25)) * (f < 40 ? 1 : 0);
  const BABY: V3 = [0.05, 1.02, -0.08];
  const tags: Tag[] = [
    {head: [BABY[0], BABY[1] + 0.05, BABY[2]], text: '0円', pop: babyPop * 1.1},
    ...FAMILY.map((m) => ({head: [m.p[0], HEAD, m.p[2]] as V3, man: m.man, opacity: fadeOthers})),
    {head: [0.05, 1.6, -0.35], man: 410, opacity: fadeOthers},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#f4efe6" shadows={false}>
        <CameraRig keys={CAM_6} shakes={[HANDHELD]} />
        <hemisphereLight args={['#fff8ec', '#a89880', 1.2]} />
        <directionalLight position={[-3, 4, 3]} intensity={1.5} color="#fff0d8" />
        <ambientLight intensity={0.35} />
        <pointLight position={[-2.5, 2.2, -1.5]} intensity={6} distance={6} color="#ffe0b0" />
        <Box p={[0, -0.05, 0]} s={[10, 0.1, 10]} c="#d8d0c4" />
        <Box p={[0, 1.6, -2.2]} s={[10, 3.2, 0.1]} c="#f4efe6" />
        {/* 窓からのやわらかい光 */}
        <Box p={[-2.2, 1.7, -2.14]} s={[1.6, 1.3, 0.02]} c="#fff8e8" e="#fff4dc" ei={0.9} />
        {/* ベッド */}
        <group position={[0.05, 0, -0.6]}>
          <Box p={[0, 0.3, 0]} s={[1.0, 0.6, 2.0]} c="#e8e6e2" />
          <Box p={[0, 0.65, 0]} s={[0.95, 0.12, 1.95]} c="#ffffff" />
          <Box p={[0, 0.9, -0.95]} s={[1.0, 0.6, 0.06]} c="#c8c4bc" />
          <Box p={[0, 0.82, -0.6]} s={[0.6, 0.18, 0.4]} c="#f4f4f0" rot={[-0.5, 0, 0]} />
          <Box p={[0, 0.76, 0.45]} s={[0.92, 0.08, 1.0]} c="#c8d8e8" />
        </group>
        {/* ベッドの上で体を起こし、赤ちゃんを抱くお母さん */}
        <Human position={[0.05, 0.71 - 0.96, -0.35]} rotation={[0, 0, 0]} outfit={{shirt: '#f0d8e0', pants: '#c8d8e8', skin: '#f0c9ae', hair: '#3a2a20'}} p={pose({lHip: [1.5, 0.05], rHip: [1.5, 0.05], lKn: 0.05, rKn: 0.05, spine: -0.15, head: 0.45, lSh: [0.95, 0.25], lEl: 1.6, rSh: [0.95, 0.25], rEl: 1.6})} longHair />
        {/* 赤ちゃん（おくるみ） */}
        <group position={BABY} rotation={[0, 0, 0.15]}>
          <mesh scale={[0.13, 0.1, 0.2]}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshStandardMaterial color="#fff8f0" roughness={0.9} />
          </mesh>
          <mesh position={[0.0, 0.04, 0.17]}>
            <sphereGeometry args={[0.065, 16, 12]} />
            <meshStandardMaterial color="#f4cdb4" />
          </mesh>
        </group>
        {FAMILY.map((m, i) => (
          <Human key={i} position={m.p} rotation={[0, m.ry, 0]} outfit={m.out} p={m.pose(f)} longHair={m.long} />
        ))}
      </Stage>
      <Tags keys={CAM_6} tags={tags} />
      {/* 最後は、やわらかい光で包む */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(255,240,210,0.35) 0%, rgba(255,240,210,0) 60%)', opacity: interpolate(f, [216, 280], [0, 1], clamp)}} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

void useMemo;
void THREE;
