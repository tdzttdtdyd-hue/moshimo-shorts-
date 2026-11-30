import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Human, pose, shockPose, walkPose} from '../three/Human';
import {Mountains, SkyDome} from '../three/Landscape';
import {Swarm, VanishSparks} from '../ka/Fx';
import {Ball, Bee, Box, Sparks} from '../hae/Fx';
import {FallingLeaves, Hive} from '../dani/Fx';
import {Cabbage, Caterpillar, Hornet, HornetNest, Leaf, SakuraTree} from './Fx';
import {VANISH} from './script';
import {Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

// ---------- 0. 冒頭：オオスズメバチの顔の大アップ。アゴをカチカチ → 光になって消える ----------
const CAM_0: CamKey[] = [
  {f: 0, pos: [2.6, 1.7, 3.4], look: [0, 0.42, 0], fov: 34},
  {f: 66, pos: [2.2, 1.5, 2.9], look: [0, 0.42, 0], fov: 34, ease: LIN},
];
const GONE0 = 46;
export const S0: React.FC = () => {
  const f = useCurrentFrame();
  const k = 1 - sm((f - GONE0) / 10);
  const clack = Math.abs(Math.sin(f * 0.45));
  return (
    <AbsoluteFill>
      <Stage bg="#2a1e14" shadows={false} fog={['#2a1e14', 4, 12]}>
        <CameraRig keys={CAM_0} />
        <hemisphereLight args={['#fff0d8', '#4a3020', 0.9]} />
        <directionalLight position={[2, 5, 4]} intensity={2.2} color="#fff4e0" />
        <pointLight position={[-1.4, 1.4, -1]} intensity={6} distance={5} color="#ffb070" />
        <pointLight position={[1.2, 1.0, 2.0]} intensity={2} distance={4} color="#ffe8c8" />
        {/* 木の板 */}
        <Box p={[0, -0.1, 0]} s={[8, 0.2, 8]} c="#6a4a30" r={0.8} />
        {Array.from({length: 14}).map((_, i) => (
          <Box key={i} p={[-3.5 + i * 0.5, 0.001, 0]} s={[0.015, 0.002, 8]} c="#4a3020" />
        ))}
        {k > 0.01 && <Hornet position={[0, 0, 0]} rotation={[0, 1.0, 0]} scale={k * 1.1} f={f} clack={f < GONE0 ? clack : 0} />}
        <Sparks f={f} at={GONE0} center={[0, 0.5, 0.1]} n={60} spread={10} size={0.045} radius={0.5} />
      </Stage>
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

// ---------- 1. 0日：軒下の大きな巣。飛びまわるハチが、いっせいに消える ----------
const CAM_1: CamKey[] = [
  {f: 0, pos: [1.6, 1.4, 6.5], look: [0, 2.6, 0], fov: 46},
  {f: 210, pos: [-0.8, 1.6, 5.2], look: [0, 2.6, 0], fov: 46, ease: LIN},
];
const NEST: V3 = [0.2, 2.7, -0.3];
export const S1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#b8cce0" shadows={false} fog={['#c8d8e8', 20, 80]}>
        <CameraRig keys={CAM_1} />
        <SkyDome top="#6a9ad8" horizon="#e0eaf4" sunDir={[0.5, 0.5, 0.4]} sunColor="#fff4e0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#6a5a40', 1.0]} />
        <directionalLight position={[6, 10, 8]} intensity={1.8} color="#fff4e0" />
        <ambientLight intensity={0.3} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#7a9a4a" roughness={1} />
        </mesh>
        {/* 家の壁と、軒（屋根のでっぱり） */}
        <Box p={[0, 1.7, -1.2]} s={[8, 3.4, 0.2]} c="#d8ccb4" />
        {Array.from({length: 16}).map((_, i) => (
          <Box key={i} p={[-3.9 + i * 0.5, 1.7, -1.09]} s={[0.04, 3.4, 0.02]} c="#b8a888" />
        ))}
        <Box p={[0, 3.45, -0.2]} s={[8.4, 0.12, 2.2]} c="#e8e0d0" />
        <Box p={[0, 3.7, -0.4]} s={[8.6, 0.4, 2.6]} c="#4a4a52" rot={[0.25, 0, 0]} />
        {/* 窓 */}
        <Box p={[-2.2, 1.6, -1.08]} s={[1.4, 1.1, 0.04]} c="#8ab0d0" r={0.1} />
        {/* 巣と、つり下げる柄 */}
        <Box p={[NEST[0], 3.25, NEST[2]]} s={[0.08, 0.3, 0.08]} c="#8a6a48" />
        <HornetNest p={NEST} s={1.2} />
        <Swarm f={f} n={90} center={NEST} radius={1.3} height={1.4} scale={0.2} seed={6} vanishAt={VANISH} vanishSpread={45} color="#c8801e" />
        <VanishSparks f={f} n={90} center={NEST} radius={1.3} height={1.4} at={VANISH} spread={45} />
        {/* 植木 */}
        {[-3, 3].map((x, i) => (
          <Ball key={i} p={[x, 0.6, -0.3]} s={[0.8, 0.7, 0.6]} c="#3a7a32" rough={1} />
        ))}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1週間：紅葉の山道を家族で歩く ----------
const CAM_2: CamKey[] = [
  {f: 0, pos: [1.6, 1.6, 7], look: [0, 1.1, 0], fov: 46},
  {f: 210, pos: [-0.6, 1.5, 5.4], look: [0, 1.0, -0.5], fov: 46, ease: LIN},
];
const MAPLES = (() => {
  const r = mulberry32(21);
  return Array.from({length: 40}).map(() => {
    let x = (r() - 0.5) * 22;
    if (Math.abs(x) < 2.2) x += Math.sign(x || 1) * 2.2;
    return {x, z: 3 - r() * 26, s: 1.2 + r() * 1.2, c: ['#d84a2a', '#e8902a', '#e8c040', '#c83a2a'][Math.floor(r() * 4)]};
  });
})();
export const S2: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#b8d0e8" shadows={false} fog={['#d8e0e8', 25, 120]}>
        <CameraRig keys={CAM_2} />
        <SkyDome top="#5a90d8" horizon="#e8eef4" sunDir={[0.5, 0.5, -0.5]} sunColor="#fff4e0" sunPower={9} radius={300} />
        <hemisphereLight args={['#fff8ec', '#6a5030', 1.1]} />
        <directionalLight position={[6, 10, 4]} intensity={1.9} color="#fff0d8" />
        <ambientLight intensity={0.25} />
        <Mountains seed={9} radius={90} count={18} color="#8a6a4a" center={[0, 0, -20]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color="#8a7a3a" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -6]}>
          <planeGeometry args={[1.8, 40]} />
          <meshStandardMaterial color="#a88a60" roughness={1} />
        </mesh>
        {MAPLES.map((m, i) => (
          <group key={i} position={[m.x, 0, m.z]} scale={m.s}>
            <mesh position={[0, 1, 0]}>
              <cylinderGeometry args={[0.08, 0.13, 2, 7]} />
              <meshStandardMaterial color="#4a3428" />
            </mesh>
            <Ball p={[0, 2.4, 0]} s={[1.1, 0.9, 1.1]} c={m.c} rough={1} seg={[10, 8]} />
          </group>
        ))}
        <FallingLeaves f={f} n={40} area={[-5, 5, -6, 3]} top={5} speed={0.012} />
        {/* 黒い服の大人と、ジュースを持った子ども */}
        {[0, 1].map((i) => {
          const z = -2.5 - i * 0.2 + f * 0.012;
          return <Human key={i} position={[i ? 0.4 : -0.35, 0, z]} outfit={i ? {shirt: '#e8c030', pants: '#3a4a6a', skin: '#f0c9ae', hair: '#2b211c'} : {shirt: '#1c1c22', pants: '#2a2a30', skin: '#e3b08e', hair: '#1c1714'}} p={walkPose(f * 0.2 + i * 2, 0.7)} scale={i ? 0.68 : 1} rHand={i ? <Box p={[0, -0.08, 0.04]} s={[0.06, 0.12, 0.06]} c="#ff8a3a" /> : undefined} />;
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1か月：ミツバチの巣箱。養蜂家がひと安心 ----------
const CAM_3: CamKey[] = [
  {f: 0, pos: [2.8, 1.8, 5.0], look: [0, 1.0, 0], fov: 44},
  {f: 240, pos: [0.6, 1.5, 3.8], look: [0, 1.0, 0], fov: 44, ease: LIN},
];
const BEES = (() => {
  const r = mulberry32(31);
  return Array.from({length: 40}).map(() => ({cx: (r() - 0.5) * 3, cy: 0.7 + r() * 1.4, cz: (r() - 0.5) * 2 - 0.6, rr: 0.3 + r() * 0.7, sp: (0.03 + r() * 0.05) * (r() > 0.5 ? 1 : -1), ph: r() * 6}));
})();
export const S3: React.FC = () => {
  const f = useCurrentFrame();
  const relief = sm((f - 122) / 20);
  return (
    <AbsoluteFill>
      <Stage bg="#b8d8f0" shadows={false} fog={['#d8e8f4', 15, 70]}>
        <CameraRig keys={CAM_3} />
        <SkyDome top="#5a98e0" horizon="#e8f2fa" sunDir={[0.4, 0.6, -0.6]} sunColor="#fffaf0" sunPower={10} radius={300} />
        <hemisphereLight args={['#f8fbff', '#5a7a3a', 1.1]} />
        <directionalLight position={[5, 10, 4]} intensity={1.9} color="#fff8e8" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#8aaa4a" roughness={1} />
        </mesh>
        <Hive p={[-1.4, 0, -1.0]} ry={0.3} />
        <Hive p={[0.1, 0, -1.6]} ry={0.1} c="#e8f0f4" />
        <Hive p={[1.6, 0, -1.2]} ry={-0.3} c="#f4e8e0" />
        {BEES.map((b, i) => {
          const a = b.ph + f * b.sp;
          return <Bee key={i} p={[b.cx + Math.cos(a) * b.rr, b.cy + 0.12 * Math.sin(f * 0.2 + i), b.cz + Math.sin(a) * b.rr]} ry={-a + (b.sp > 0 ? 0 : Math.PI)} s={0.26} f={f + i * 3} />;
        })}
        {/* 白い防護服の養蜂家：後半は胸に手をあてて、ほっとする */}
        <group position={[-0.2, 0, 0.2]} rotation={[0, 0.2, 0]}>
          <Human outfit={{shirt: '#f4f4f0', pants: '#f4f4f0', skin: '#e3b08e', hair: '#2b211c', shoes: '#e8e8e0'}} p={pose({head: 0.1 - 0.15 * relief, lSh: [0.6 + 0.6 * relief, 0.2], lEl: 1.4 * relief + 0.3, rSh: [0.6 * (1 - relief) + 0.1, 0.1], rEl: 0.5})} rHand={relief < 0.5 ? <Box p={[0, -0.12, 0.05]} s={[0.04, 0.25, 0.3]} c="#d8b060" /> : undefined} />
          {/* 帽子とネット */}
          <mesh position={[0, 1.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.28, 24]} />
            <meshStandardMaterial color="#f0ece0" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.26, 16, 1, true]} />
            <meshStandardMaterial color="#2a2a2a" transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4. 3か月：枝の上。毛虫が増えて、葉を食べていく ----------
const CAM_4: CamKey[] = [
  {f: 0, pos: [1.2, 1.0, 2.5], look: [0, 0.1, 0], fov: 40},
  {f: 240, pos: [-0.7, 1.1, 2.2], look: [0, 0.1, -0.1], fov: 40, ease: LIN},
];
const LEAVES = (() => {
  const r = mulberry32(41);
  return Array.from({length: 26}).map((_, i) => {
    const t = i / 26;
    return {x: -1.2 + t * 2.4, side: i % 2 ? 1 : -1, len: 0.3 + r() * 0.2, rz: (r() - 0.5) * 0.4, d: r()};
  });
})();
const WORMS = (() => {
  const r = mulberry32(42);
  return Array.from({length: 14}).map((_, i) => ({x: -1.2 + ((i * 0.37) % 1) * 2.4, z: (i % 2 ? 1 : -1) * (0.12 + r() * 0.15), ry: (i % 2 ? 0.3 : -0.3) + Math.PI / 2 + (r() > 0.5 ? Math.PI : 0), at: i < 3 ? -100 : 110 + (i - 3) * 10, c: r() > 0.5 ? '#3a3a2a' : '#5aa03a'}));
})();
export const S4: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#9ab8a0" shadows={false} fog={['#a8c4a8', 3, 12]}>
        <CameraRig keys={CAM_4} />
        <hemisphereLight args={['#f0fff0', '#3a5a2a', 1.0]} />
        <directionalLight position={[2, 6, 3]} intensity={1.8} color="#fff8e0" />
        <ambientLight intensity={0.3} />
        {/* うしろの森（ぼんやり） */}
        {Array.from({length: 16}).map((_, i) => {
          const r = mulberry32(i + 400);
          return <Ball key={i} p={[(r() - 0.5) * 10, 0.5 + r() * 2, -4 - r() * 4]} s={[1.2, 1.2, 1.2]} c={i % 2 ? '#4a7a3a' : '#5a8a42'} rough={1} />;
        })}
        {/* 枝 */}
        <mesh rotation={[0, 0, Math.PI / 2 + 0.05]}>
          <cylinderGeometry args={[0.04, 0.06, 3.2, 10]} />
          <meshStandardMaterial color="#5a4030" roughness={1} />
        </mesh>
        {LEAVES.map((l, i) => {
          const eaten = sm((f - 120 - l.d * 60) / 60);
          return <Leaf key={i} p={[l.x, 0.02, l.side * (0.08 + l.len * 0.5)]} rot={[-Math.PI / 2 + 0.25, 0, (l.side > 0 ? Math.PI : 0) + l.rz]} s={l.len * 1.6} eaten={eaten} />;
        })}
        {/* 毛虫：最初は数匹 → どんどん増える */}
        {WORMS.map((w, i) => {
          const k = sm((f - w.at) / 12);
          if (k <= 0.01) return null;
          const x = w.x + Math.sin(w.ry) * f * 0.0015;
          return <Caterpillar key={i} p={[x, 0.02, w.z]} ry={w.ry} f={f + i * 7} s={0.55 * k} c={w.c} seed={i} />;
        })}
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 5. 半年：キャベツ畑。外の葉が穴だらけに ----------
const CAM_5: CamKey[] = [
  {f: 0, pos: [-1.2, 1.2, 2.0], look: [0, 0.25, -0.8], fov: 44},
  {f: 210, pos: [0.9, 1.0, 1.5], look: [0, 0.25, -0.8], fov: 44, ease: LIN},
];
export const S5: React.FC = () => {
  const f = useCurrentFrame();
  const holes = interpolate(f, [0, 200], [0.15, 1], clamp);
  return (
    <AbsoluteFill>
      <Stage bg="#c8dcf0" shadows={false} fog={['#e0ecf4', 10, 40]}>
        <CameraRig keys={CAM_5} />
        <SkyDome top="#6aa0e0" horizon="#eaf2fa" sunDir={[0.3, 0.5, -0.8]} sunColor="#fffaf0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f8fbff', '#6a5a3a', 1.1]} />
        <directionalLight position={[4, 10, 2]} intensity={1.8} color="#fff8e8" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#6a4a30" roughness={1} />
        </mesh>
        {Array.from({length: 6}).map((_, row) =>
          Array.from({length: 9}).map((__, i) => <Cabbage key={row + '-' + i} p={[-4 + i * 1.0, 0, 0.6 - row * 1.0]} s={0.9} holes={holes} seed={row * 9 + i} />),
        )}
        {/* キャベツの上の青虫 */}
        {[[-1, 0.55, -0.4], [0, 0.55, -1.4], [1, 0.55, -0.4], [-2, 0.55, -2.4], [2, 0.55, -1.4]].map((p, i) => (
          <Caterpillar key={i} p={p as V3} ry={i * 1.3} f={f + i * 9} s={0.8} c="#6ab83a" c2="#a8e070" hairy={false} seed={i} />
        ))}
        {/* モンシロチョウ */}
        {[0, 1, 2, 3].map((i) => {
          const a = f * 0.03 + i * 1.6;
          const flap = Math.sin(f * 0.6 + i) * 0.9;
          return (
            <group key={i} position={[Math.cos(a) * 2 + (i - 1.5), 1.1 + 0.2 * Math.sin(f * 0.1 + i), -1.5 + Math.sin(a) * 1.5]} rotation={[0, -a, 0]}>
              {[-1, 1].map((k) => (
                <mesh key={k} position={[k * 0.04, 0, 0]} rotation={[-Math.PI / 2, k * flap, 0]}>
                  <circleGeometry args={[0.05, 10]} />
                  <meshStandardMaterial color="#f8f8f0" side={THREE.DoubleSide} />
                </mesh>
              ))}
            </group>
          );
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 6. オチ：春のお花見。桜が丸はげ ----------
const CAM_6: CamKey[] = [
  {f: 0, pos: [0.5, 1.4, 5.5], look: [0, 1.0, 0], fov: 46},
  {f: 116, pos: [0.2, 1.3, 5.0], look: [0, 1.4, -1], fov: 46, ease: LIN},
  {f: 240, pos: [-0.4, 1.0, 5.6], look: [0, 3.2, -2], fov: 50, ease: LIN},
];
const TREES: {p: V3; s: number; seed: number}[] = [
  {p: [-2.6, 0, -2.5], s: 1.4, seed: 3},
  {p: [2.4, 0, -3], s: 1.5, seed: 7},
  {p: [0, 0, -6], s: 1.3, seed: 11},
  {p: [-5.5, 0, -6], s: 1.4, seed: 13},
  {p: [5.5, 0, -7], s: 1.4, seed: 17},
];
export const S6: React.FC = () => {
  const f = useCurrentFrame();
  const look = sm((f - 100) / 30);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d8ec" shadows={false} fog={['#dce4ec', 20, 80]}>
        <CameraRig keys={CAM_6} />
        <SkyDome top="#7aa4d8" horizon="#eef2f6" sunDir={[0.4, 0.5, -0.6]} sunColor="#fff8f0" sunPower={7} radius={300} />
        <hemisphereLight args={['#f8f8ff', '#6a6a4a', 1.1]} />
        <directionalLight position={[5, 10, 5]} intensity={1.7} color="#fff8f0" />
        <ambientLight intensity={0.3} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#8a9a5a" roughness={1} />
        </mesh>
        {TREES.map((t, i) => (
          <SakuraTree key={i} p={t.p} s={t.s} seed={t.seed} bare={1} />
        ))}
        {/* ちょうちん・ロープ（お花見の準備はばっちり） */}
        {Array.from({length: 9}).map((_, i) => (
          <Ball key={i} p={[-4 + i, 2.5 - 0.15 * Math.sin((i / 8) * Math.PI), -1.5]} s={[0.12, 0.16, 0.12]} c={i % 2 ? '#f4f0e8' : '#e8402a'} e={i % 2 ? '#f4f0e8' : '#e8402a'} ei={0.3} />
        ))}
        <mesh position={[0, 2.62, -1.5]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 9, 4]} />
          <meshStandardMaterial color="#3a3a3a" />
        </mesh>
        {/* ブルーシートとお弁当 */}
        <Box p={[0, 0.01, 0.4]} s={[2.6, 0.02, 2.0]} c="#2a6ad8" r={0.6} />
        <Box p={[0.2, 0.08, 0.3]} s={[0.5, 0.12, 0.36]} c="#1a1a1a" r={0.3} />
        <Box p={[0.2, 0.15, 0.3]} s={[0.46, 0.02, 0.32]} c="#e83a3a" r={0.3} />
        {/* 見上げる人たち */}
        <Human position={[-0.7, 0.02, 0.6]} rotation={[0, Math.PI - 0.3, 0]} outfit={{shirt: '#e88aa0', pants: '#3a3a4a', skin: '#f0c9ae', hair: '#2b211c'}} p={f < 122 ? pose({head: 0.1}) : pose({head: -0.5 * look, lSh: [0.3, 0.1], rSh: [2.4, 0.3], rEl: 1.8})} longHair />
        <Human position={[0.8, 0.02, 0.8]} rotation={[0, Math.PI + 0.25, 0]} outfit={{shirt: '#3a6a5a', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={f < 122 ? pose({head: 0.05}) : shockPose(f * 0.3)} />
        {/* シートの上をはう毛虫 */}
        {[[-0.4, 0.03, 0.9], [0.6, 0.03, 0.1], [-1.0, 0.03, 0.0]].map((p, i) => (
          <Caterpillar key={i} p={p as V3} ry={i * 2.1} f={f + i * 5} s={0.6} c="#3a3a2a" seed={i} />
        ))}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};
