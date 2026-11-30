import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {Human, Outfit, pose, wavePose} from '../three/Human';
import {SkyDome} from '../three/Landscape';
import {Bird, Swarm, VanishSparks} from '../ka/Fx';
import {Ball, Bee, Box, CacaoTree, Cow, Dung, Fly, Frog, GiftBox, Heart, LilyPad, Sparks, TrashBag, Umbel} from './Fx';
import {VANISH} from './script';
import {Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

// ---------- 0. 冒頭：角砂糖にとまったハエの大アップ → 光になって消える ----------
const CAM_0: CamKey[] = [
  {f: 0, pos: [2.8, 3.1, 4.4], look: [0, 2.2, 0.1], fov: 34},
  {f: 66, pos: [2.3, 2.9, 3.8], look: [0, 2.2, 0.1], fov: 34, ease: LIN},
];
const GONE0 = 46;
export const H0: React.FC = () => {
  const f = useCurrentFrame();
  const k = 1 - sm((f - GONE0) / 10);
  return (
    <AbsoluteFill>
      <Stage bg="#3a2c22" shadows={false} fog={['#3a2c22', 4, 14]}>
        <CameraRig keys={CAM_0} />
        <hemisphereLight args={['#fff0e0', '#5a3a2a', 0.9]} />
        <directionalLight position={[2, 5, 3]} intensity={2.2} color="#fff4e6" />
        <pointLight position={[-1.5, 2.6, 1]} intensity={4} distance={6} color="#ffb48a" />
        <pointLight position={[-0.8, 2.4, -1.5]} intensity={5} distance={4} color="#c8d8ff" />
        {/* 木のテーブルと角砂糖 */}
        <Box p={[0, -0.05, 0]} s={[14, 0.1, 14]} c="#7a5236" r={0.6} />
        <Box p={[0, 0.8, 0]} s={[1.6, 1.6, 1.6]} c="#f6f4ee" r={0.95} />
        {Array.from({length: 40}).map((_, i) => {
          const r = mulberry32(i + 10);
          return <Box key={i} p={[(r() - 0.5) * 1.5, 1.6, (r() - 0.5) * 1.5]} s={[0.06, 0.03, 0.06]} c="#ffffff" r={0.3} />;
        })}
        <Box p={[-2.4, 0.5, -1.6]} s={[1, 1, 1]} c="#f6f4ee" r={0.95} />
        {k > 0.01 && <Fly position={[0, 1.6, 0]} rotation={[0, -0.5, 0]} scale={k} f={f} rub={f < GONE0 ? 1 : 0} />}
        <Sparks f={f} at={GONE0} center={[0, 1.95, 0]} n={60} spread={10} size={0.05} radius={0.5} />
      </Stage>
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

// ---------- 1. 0日：朝のゴミ置き場。たかっていたハエが、いっせいに消える ----------
const CAM_1: CamKey[] = [
  {f: 0, pos: [1.2, 2.6, 11], look: [0.3, 1.1, 0], fov: 46},
  {f: 210, pos: [-1.2, 2.3, 8.2], look: [0.3, 1.1, 0], fov: 46, ease: LIN},
];
const BAGS: {p: V3; s: number; c: string; ry: number}[] = [
  {p: [-1.0, 0, 0], s: 1.2, c: '#3a3a40', ry: 0.3},
  {p: [-0.1, 0, 0.25], s: 1.1, c: '#e8e8e0', ry: 1.0},
  {p: [0.8, 0, -0.1], s: 1.25, c: '#3a3a40', ry: 2.0},
  {p: [0.3, 0, -0.7], s: 1.1, c: '#d8dcc8', ry: 0.6},
  {p: [-0.6, 0, -0.75], s: 1.0, c: '#3a3a40', ry: 1.6},
  {p: [1.5, 0, 0.4], s: 0.9, c: '#e8e8e0', ry: 0.2},
];
export const H1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#c8d4e0" shadows={false} fog={['#d0dae4', 18, 70]}>
        <CameraRig keys={CAM_1} />
        <SkyDome top="#7aa4d8" horizon="#e8eef4" sunDir={[0.5, 0.4, -0.6]} sunColor="#fff4e0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f0f4ff', '#6a6a60', 1.0]} />
        <directionalLight position={[8, 12, 6]} intensity={1.8} color="#fff4e6" />
        <ambientLight intensity={0.25} />
        {/* 道路と歩道 */}
        <Box p={[0, -0.05, 0]} s={[60, 0.1, 60]} c="#6a6a6e" r={0.95} />
        <Box p={[0, 0.02, 0.2]} s={[60, 0.12, 4.2]} c="#a8a8a4" r={0.9} />
        {/* ブロック塀 */}
        <Box p={[0, 0.8, -1.6]} s={[16, 1.6, 0.25]} c="#c8c4b8" r={0.9} />
        {Array.from({length: 16}).map((_, i) => (
          <Box key={i} p={[-7.5 + i, 0.8, -1.46]} s={[0.02, 1.6, 0.02]} c="#a8a498" />
        ))}
        {/* 家の屋根（塀の向こう） */}
        <Box p={[-3, 2.6, -4]} s={[5, 3, 3]} c="#e8e0d0" />
        <Box p={[-3, 4.4, -4]} s={[5.4, 0.6, 3.4]} c="#5a5a6a" rot={[0, 0, 0]} />
        <Box p={[3.5, 2.2, -4.5]} s={[4, 2.6, 3]} c="#d8dce4" />
        <Box p={[3.5, 3.7, -4.5]} s={[4.4, 0.5, 3.4]} c="#7a4a3a" />
        {/* ゴミ袋と、青いネット */}
        {BAGS.map((b, i) => (
          <TrashBag key={i} p={b.p} s={b.s} c={b.c} ry={b.ry} />
        ))}
        <mesh position={[0.2, 0.55, -0.15]} scale={[1.6, 0.6, 1.0]}>
          <sphereGeometry args={[1.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#3a7ac8" transparent opacity={0.35} wireframe />
        </mesh>
        {/* たかるハエの群れ */}
        <Swarm f={f} n={260} center={[0.2, 1.4, -0.1]} radius={1.6} height={1.6} scale={0.11} seed={5} vanishAt={VANISH} vanishSpread={50} color="#121216" />
        <VanishSparks f={f} n={140} center={[0.2, 1.4, -0.1]} radius={1.6} height={1.6} at={VANISH} spread={50} />
        {/* ゴミを出しに来た人 */}
        <Human position={[2.8, 0.08, 1.3]} rotation={[0, -1.2, 0]} outfit={{shirt: '#e8e4dc', pants: '#3a4a6a', skin: '#e3b08e', hair: '#2b211c'}} p={pose({head: f > VANISH + 30 ? -0.1 + 0.15 * Math.sin(f * 0.05) : 0.1, rSh: [0.35, 0.1], rEl: 0.3})} rHand={<TrashBag p={[0, -0.5, 0]} s={0.6} c="#e8e8e0" />} />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1日目：庭でバーベキュー。ハエが来ない ----------
const CAM_2: CamKey[] = [
  {f: 0, pos: [3.0, 2.6, 9.5], look: [0, 1.0, 0], fov: 46},
  {f: 210, pos: [0.4, 2.3, 8.0], look: [0, 1.0, 0], fov: 46, ease: LIN},
];
const BBQ_PEOPLE: {p: V3; ry: number; out: Outfit; kind: 'grill' | 'cheer' | 'wave'; long?: boolean}[] = [
  {p: [-0.2, 0, -1.2], ry: 0, out: {shirt: '#e85a3a', pants: '#3a3a4a', skin: '#e3b08e', hair: '#1c1714'}, kind: 'grill'},
  {p: [-1.8, 0, 0.2], ry: 1.0, out: {shirt: '#f4f0e0', pants: '#4a6a9a', skin: '#f0c9ae', hair: '#2b211c'}, kind: 'cheer', long: true},
  {p: [1.9, 0, 0.0], ry: -1.0, out: {shirt: '#4ab0a0', pants: '#2a2a34', skin: '#d6a27f', hair: '#1c1714'}, kind: 'wave'},
];
export const H2: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#a8d0f0" shadows={false} fog={['#c8e0f0', 25, 90]}>
        <CameraRig keys={CAM_2} />
        <SkyDome top="#4a8ad8" horizon="#d8ecf8" sunDir={[0.4, 0.6, -0.5]} sunColor="#fff8e8" sunPower={10} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#5a7a3a', 1.1]} />
        <directionalLight position={[6, 12, 4]} intensity={2.0} color="#fff4e0" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#6aa04a" roughness={1} />
        </mesh>
        {/* 生け垣 */}
        {Array.from({length: 14}).map((_, i) => (
          <Ball key={i} p={[-9 + i * 1.4, 0.8, -6]} s={[1.0, 0.9, 0.8]} c={i % 2 ? '#3a7a32' : '#4a8a3a'} rough={1} />
        ))}
        {/* グリル（炭が赤く光る）と串 */}
        <group position={[-0.2, 0, -0.4]}>
          {[[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.2], [0.45, 0.2]].map(([x, z], i) => (
            <Box key={i} p={[x, 0.4, z]} s={[0.05, 0.8, 0.05]} c="#2a2a2e" />
          ))}
          <Box p={[0, 0.85, 0]} s={[1.1, 0.18, 0.55]} c="#2a2a2e" r={0.5} />
          <Box p={[0, 0.94, 0]} s={[1.0, 0.02, 0.45]} c="#ff6a2a" e="#ff4a10" ei={1.6} />
          {Array.from({length: 7}).map((_, i) => (
            <group key={i} position={[-0.42 + i * 0.14, 1.0, 0]} rotation={[0, 0, 0]}>
              <Box p={[0, 0, 0]} s={[0.015, 0.015, 0.6]} c="#c8c0b0" />
              {[-0.15, 0, 0.15].map((z, j) => (
                <Box key={j} p={[0, 0.02, z]} s={[0.07, 0.06, 0.09]} c={j === 1 && i % 2 ? '#4a9a3a' : '#8a3a2a'} r={0.7} />
              ))}
            </group>
          ))}
          <pointLight position={[0, 1.2, 0]} intensity={3} distance={3} color="#ff8a4a" />
          {/* けむり */}
          {Array.from({length: 18}).map((_, i) => {
            const t = (f * 0.012 + i / 18) % 1;
            return <Ball key={i} p={[0.2 * Math.sin(i * 2.1) + 0.5 + t * 0.8, 1.1 + t * 2.4, 0.3 + t * 0.4]} s={[0.15 + t * 0.4, 0.15 + t * 0.4, 0.15 + t * 0.4]} c="#e8e8ec" opacity={0.35 * (1 - t)} rough={1} />;
          })}
        </group>
        {/* テーブルと食べ物 */}
        <group position={[0.3, 0, 1.4]}>
          <Box p={[0, 0.72, 0]} s={[1.6, 0.05, 0.8]} c="#c8a070" />
          {[[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]].map(([x, z], i) => (
            <Box key={i} p={[x, 0.36, z]} s={[0.05, 0.72, 0.05]} c="#8a6a48" />
          ))}
          {[-0.5, 0, 0.5].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 0.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.18, 24]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
          {/* スイカ */}
          {[0, 1, 2].map((i) => (
            <group key={i} position={[-0.5 + i * 0.08, 0.84, 0]} rotation={[0, 0.3 * i, Math.PI / 2]}>
              <mesh>
                <cylinderGeometry args={[0.1, 0.1, 0.03, 16, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#e83a3a" />
              </mesh>
            </group>
          ))}
          <Box p={[0, 0.8, 0]} s={[0.22, 0.05, 0.16]} c="#c87a5a" />
          <Box p={[0.5, 0.82, 0]} s={[0.12, 0.12, 0.12]} c="#f4d040" r={0.4} />
        </group>
        {BBQ_PEOPLE.map((h, i) => {
          const pp = h.kind === 'grill' ? pose({spine: 0.15, head: 0.3, rSh: [0.9, 0.1], rEl: 0.6 + 0.2 * Math.sin(f * 0.12), lSh: [0.5, 0.1], lEl: 0.8}) : h.kind === 'wave' ? wavePose(f * 0.06) : pose({lSh: [2.6 + 0.15 * Math.sin(f * 0.15), 0.3], rSh: [2.6 + 0.15 * Math.sin(f * 0.15 + 1), 0.3], lEl: 0.2, rEl: 0.2, head: -0.1});
          return <Human key={i} position={h.p} rotation={[0, h.ry, 0]} outfit={h.out} p={pp} longHair={h.long} />;
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1か月：牧場。フンが分解されずに増えていく ----------
const CAM_3: CamKey[] = [
  {f: 0, pos: [-3.5, 2.2, 11.5], look: [0, 0.8, -2], fov: 46},
  {f: 240, pos: [2.5, 1.8, 8.5], look: [0, 0.7, -2], fov: 46, ease: LIN},
];
const DUNG = (() => {
  const r = mulberry32(33);
  return Array.from({length: 46}).map((_, i) => ({x: (r() - 0.5) * 16, z: 3 - r() * 14, s: 0.8 + r() * 0.5, at: i < 10 ? -100 : 20 + (i - 10) * 5.5}));
})();
const COWS: {p: V3; ry: number; s: number}[] = [
  {p: [-2.5, 0, -3], ry: 0.6, s: 1},
  {p: [1.5, 0, -4.5], ry: -0.9, s: 1},
  {p: [4.5, 0, -2], ry: -2.2, s: 0.95},
  {p: [-6, 0, -7], ry: 1.4, s: 0.9},
  {p: [6.5, 0, -9], ry: 2.6, s: 0.9},
];
export const H3: React.FC = () => {
  const f = useCurrentFrame();
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(200, 200, 100, 100).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, Math.max(0, -z - 20) * 0.08 * (1 + fbm3(x * 0.04, 0, z * 0.04, 3, 3)));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#b8d4ec" shadows={false} fog={['#d0e0ec', 30, 120]}>
        <CameraRig keys={CAM_3} />
        <SkyDome top="#5a90d0" horizon="#e0eef8" sunDir={[-0.4, 0.5, -0.6]} sunColor="#fff8e8" sunPower={8} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#5a7a3a', 1.1]} />
        <directionalLight position={[-6, 12, 6]} intensity={1.9} color="#fff4e0" />
        <ambientLight intensity={0.25} />
        <mesh geometry={ground}>
          <meshStandardMaterial color="#7aa84a" roughness={1} />
        </mesh>
        {/* 木の柵 */}
        {Array.from({length: 22}).map((_, i) => (
          <group key={i}>
            <Box p={[-15 + i * 1.5, 0.5, -12]} s={[0.12, 1.0, 0.12]} c="#8a6a48" />
          </group>
        ))}
        <Box p={[0, 0.8, -12]} s={[33, 0.08, 0.06]} c="#8a6a48" />
        <Box p={[0, 0.45, -12]} s={[33, 0.08, 0.06]} c="#8a6a48" />
        {COWS.map((c, i) => (
          <Cow key={i} p={c.p} ry={c.ry + 0.1 * Math.sin(f * 0.01 + i)} s={c.s} graze={i % 2 ? 1 : 0.4} f={f} seed={i + 1} />
        ))}
        {/* フン：消えずに、どんどん増える */}
        {DUNG.map((d, i) => (
          <Dung key={i} p={[d.x, 0, d.z]} s={d.s} k={sm((f - d.at) / 10)} />
        ))}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4. 3か月：夕方の池。カエルが舌をのばしても空ぶり、ツバメもえさを探す ----------
const CAM_4: CamKey[] = [
  {f: 0, pos: [1.6, 1.0, 4.2], look: [0, 0.45, 0], fov: 42},
  {f: 210, pos: [-0.6, 0.85, 3.0], look: [0, 0.5, 0], fov: 42, ease: LIN},
];
const REEDS = (() => {
  const r = mulberry32(44);
  return Array.from({length: 90}).map(() => ({x: (r() - 0.5) * 16, z: -2.5 - r() * 6, h: 1 + r() * 1.6, a: r() * 6}));
})();
export const H4: React.FC = () => {
  const f = useCurrentFrame();
  const tongue = Math.max(0, Math.sin(Math.max(0, Math.min(1, (f - 36) / 12)) * Math.PI)) + Math.max(0, Math.sin(Math.max(0, Math.min(1, (f - 130) / 12)) * Math.PI));
  const look = interpolate(f, [60, 90, 110, 150, 180], [0, 0.5, 0.5, -0.4, -0.4], clamp);
  return (
    <AbsoluteFill>
      <Stage bg="#e8b088" shadows={false} fog={['#e8b890', 10, 50]}>
        <CameraRig keys={CAM_4} />
        <SkyDome top="#6a7ab8" horizon="#ffc08a" sunDir={[-0.5, 0.12, -1]} sunColor="#ffd8a0" sunPower={14} radius={300} />
        <hemisphereLight args={['#ffe0c0', '#3a4a3a', 0.9]} />
        <directionalLight position={[-6, 4, -8]} intensity={1.6} color="#ffc890" />
        <directionalLight position={[3, 5, 6]} intensity={0.7} color="#c8d8ff" />
        <ambientLight intensity={0.25} />
        {/* 水面 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[120, 120]} />
          <meshStandardMaterial color="#8a8a80" roughness={0.18} metalness={0.3} />
        </mesh>
        {/* 波紋 */}
        {[0, 1, 2].map((i) => {
          const t = ((f + i * 40) % 120) / 120;
          return (
            <mesh key={i} position={[0.6 - i * 0.9, 0.01, 0.6 - i * 0.4]} rotation={[-Math.PI / 2, 0, 0]} scale={0.2 + t * 1.6}>
              <ringGeometry args={[0.95, 1, 48]} />
              <meshBasicMaterial color="#ffe0c0" transparent opacity={0.5 * (1 - t)} />
            </mesh>
          );
        })}
        <LilyPad p={[0, 0.02, 0]} r={0.75} rot={0.6} />
        <LilyPad p={[-1.6, 0.02, -0.8]} r={0.6} rot={2} />
        <LilyPad p={[1.4, 0.02, -1.3]} r={0.55} rot={4} />
        <LilyPad p={[-0.8, 0.02, 1.4]} r={0.45} rot={1} />
        <Frog p={[0, 0.03, 0]} ry={0.25} s={0.7} f={f} tongue={tongue} look={look} />
        {/* ガマ・アシ */}
        {REEDS.map((r, i) => (
          <group key={i} position={[r.x, 0, r.z]} rotation={[0.05 * Math.sin(f * 0.04 + r.a), 0, 0.06 * Math.sin(f * 0.05 + r.a)]}>
            <mesh position={[0, r.h / 2, 0]}>
              <cylinderGeometry args={[0.015, 0.025, r.h, 5]} />
              <meshStandardMaterial color="#5a6a32" roughness={0.9} />
            </mesh>
            {i % 3 === 0 && (
              <mesh position={[0, r.h - 0.2, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.3, 8]} />
                <meshStandardMaterial color="#5a3a22" />
              </mesh>
            )}
          </group>
        ))}
        {/* 水面すれすれを飛びまわるツバメ（えさの虫がいない） */}
        {[0, 1, 2].map((i) => {
          const dir = i % 2 ? -1 : 1;
          const x = dir * (((f * 0.045 + i * 4) % 14) - 7);
          return <Bird key={i} p={[x, 2.2 + i * 0.35 + 0.15 * Math.sin(f * 0.07 + i), -6 - i * 1.5]} ry={(dir * Math.PI) / 2} f={f + i * 9} s={0.3} c="#1e2232" />;
        })}
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 5. 半年：白い花の畑。花粉を運ぶ虫が少なく、実がならない ----------
const CAM_5: CamKey[] = [
  {f: 0, pos: [-2.5, 2.6, 5.5], look: [0, 0.7, -2.5], fov: 44},
  {f: 240, pos: [2.0, 2.3, 3.8], look: [0, 0.7, -2.5], fov: 44, ease: LIN},
];
const FLOWERS = (() => {
  const r = mulberry32(55);
  return Array.from({length: 260}).map(() => ({x: (r() - 0.5) * 14, z: 2 - r() * 14, s: 0.6 + r() * 0.35, d: r()}));
})();
export const H5: React.FC = () => {
  const f = useCurrentFrame();
  const wiltT = (f - 110) / 120;
  return (
    <AbsoluteFill>
      <Stage bg="#c8dcf0" shadows={false} fog={['#e0ecf4', 12, 50]}>
        <CameraRig keys={CAM_5} />
        <SkyDome top="#6aa0e0" horizon="#eaf2fa" sunDir={[0.3, 0.5, -0.8]} sunColor="#fffaf0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f8fbff', '#5a7a3a', 1.1]} />
        <directionalLight position={[4, 10, 2]} intensity={1.8} color="#fff8e8" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color={'#' + new THREE.Color('#6a9a3a').lerp(new THREE.Color('#9a8a4a'), sm(wiltT) * 0.6).getHexString()} roughness={1} />
        </mesh>
        {FLOWERS.map((fl, i) => (
          <Umbel key={i} p={[fl.x, 0, fl.z]} s={fl.s} f={f} seed={i} wilt={sm(wiltT - fl.d * 0.4) * 0.9} />
        ))}
        {/* ミツバチは2匹だけ */}
        {[0, 1].map((i) => {
          const a = f * 0.03 + i * 3;
          return <Bee key={i} p={[Math.cos(a) * 1.5 + i, 1.5 + 0.15 * Math.sin(f * 0.2 + i), -1 + Math.sin(a) * 1.2]} ry={-a + Math.PI / 2} s={0.6} f={f} />;
        })}
        {/* 散る花びら */}
        {f > 110 &&
          Array.from({length: 40}).map((_, i) => {
            const r = mulberry32(i + 700);
            const t = ((f - 110) * 0.01 + r()) % 1;
            return <Ball key={i} p={[(r() - 0.5) * 8 + t * 1.5, 1.3 - t * 1.25, 1 - r() * 6]} s={[0.04, 0.01, 0.04]} c="#e8e0c8" rough={0.9} seg={[6, 4]} />;
          })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 6. 1年：カカオ畑。実がひとつずつ消えていく ----------
const CAM_6: CamKey[] = [
  {f: 0, pos: [1.8, 1.8, 4.2], look: [0, 1.8, 0], fov: 46},
  {f: 240, pos: [-1.6, 2.0, 3.6], look: [0, 1.8, 0], fov: 46, ease: LIN},
];
export const H6: React.FC = () => {
  const f = useCurrentFrame();
  const pods = 1 - sm((f - 116) / 110);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c0a0" shadows={false} fog={['#b8ccb0', 8, 40]}>
        <CameraRig keys={CAM_6} />
        <SkyDome top="#7aa0b8" horizon="#d8e4d0" sunDir={[0.3, 0.7, -0.4]} sunColor="#fffaf0" sunPower={6} radius={300} />
        <hemisphereLight args={['#f0fff0', '#3a5a2a', 1.0]} />
        <directionalLight position={[3, 10, 4]} intensity={1.6} color="#fff8e0" />
        <ambientLight intensity={0.3} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#5a4a30" roughness={1} />
        </mesh>
        {/* 落ち葉 */}
        {Array.from({length: 80}).map((_, i) => {
          const r = mulberry32(i + 600);
          return (
            <mesh key={i} position={[(r() - 0.5) * 12, 0.01, 2 - r() * 10]} rotation={[-Math.PI / 2, 0, r() * 6]}>
              <circleGeometry args={[0.12, 6]} />
              <meshStandardMaterial color={r() > 0.5 ? '#8a6a3a' : '#6a5a2a'} />
            </mesh>
          );
        })}
        <CacaoTree p={[0, 0, 0]} pods={pods} f={f} />
        <CacaoTree p={[-3.2, 0, -3]} s={0.9} pods={pods} f={f + 40} />
        <CacaoTree p={[3.4, 0, -3.5]} s={0.95} pods={pods} f={f + 80} />
        <CacaoTree p={[-0.5, 0, -7]} s={0.9} pods={pods} f={f + 20} />
        {/* 大きな木の幹（日よけの木） */}
        {[[-6, -8], [6, -10], [0, -14]].map(([x, z], i) => (
          <group key={i}>
            <mesh position={[x, 4, z]}>
              <cylinderGeometry args={[0.35, 0.5, 8, 10]} />
              <meshStandardMaterial color="#5a4a38" roughness={1} />
            </mesh>
            <Ball p={[x, 8.5, z]} s={[3.5, 1.6, 3.5]} c="#2e5a2a" rough={1} />
          </group>
        ))}
        {/* 木もれ日の光の筋 */}
        {[-1.5, 1.2].map((x, i) => (
          <mesh key={i} position={[x, 4, -1 - i]} rotation={[0, 0, 0.25]}>
            <coneGeometry args={[0.9, 8, 16, 1, true]} />
            <meshBasicMaterial color="#fff8d0" transparent opacity={0.06 + 0.03 * Math.sin(f * 0.04 + i)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 7. バレンタイン売り場：棚が空っぽ ----------
const CAM_7: CamKey[] = [
  {f: 0, pos: [0.4, 1.6, 6.5], look: [0, 1.2, 0], fov: 46},
  {f: 180, pos: [-0.4, 1.5, 4.4], look: [0, 1.2, 0], fov: 46, ease: LIN},
];
const GOODS = ['#e85a3a', '#3a8ad8', '#f4d040', '#4ab86a', '#f4f0e8', '#8a5ac8', '#e88a2a'];
const Shelf: React.FC<{p: V3; ry?: number; empty?: boolean; c?: string; seed?: number}> = ({p, ry = 0, empty = false, c = '#e8e8ec', seed = 1}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: 4}).map(() => Array.from({length: 9}).map(() => ({c: GOODS[Math.floor(r() * GOODS.length)], h: 0.18 + r() * 0.16})));
  }, [seed]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Box p={[0, 1.0, -0.25]} s={[2.4, 2.0, 0.05]} c={c} r={0.6} />
      {[-1.18, 1.18].map((x, i) => (
        <Box key={i} p={[x, 1.0, 0]} s={[0.05, 2.0, 0.55]} c={c} r={0.6} />
      ))}
      {[0.12, 0.6, 1.08, 1.56].map((y, row) => (
        <group key={row}>
          <Box p={[0, y, 0]} s={[2.35, 0.04, 0.5]} c="#d8d8dc" r={0.5} />
          {/* 値札 */}
          {[-0.7, 0, 0.7].map((x, i) => (
            <Box key={i} p={[x, y - 0.02, 0.26]} s={[0.16, 0.06, 0.01]} c={empty ? '#ffffff' : '#f8f0a0'} />
          ))}
          {!empty &&
            items[row].map((it, i) => (
              <Box key={i} p={[-1.0 + i * 0.25, y + 0.02 + it.h / 2, 0]} s={[0.2, it.h, 0.3]} c={it.c} r={0.5} />
            ))}
        </group>
      ))}
    </group>
  );
};
export const H7: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#e8eaee" shadows={false} fog={['#eceef2', 10, 40]}>
        <CameraRig keys={CAM_7} />
        <hemisphereLight args={['#ffffff', '#8a8a90', 1.1]} />
        <directionalLight position={[2, 8, 6]} intensity={1.2} />
        <ambientLight intensity={0.35} />
        <Box p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#d8d4cc" r={0.3} />
        <Box p={[0, 3.6, 0]} s={[30, 0.1, 30]} c="#f4f4f4" />
        {/* 天井の照明 */}
        {Array.from({length: 6}).map((_, i) => (
          <Box key={i} p={[0, 3.52, 3 - i * 2.5]} s={[0.4, 0.04, 1.6]} c="#ffffff" e="#ffffff" ei={1.5} />
        ))}
        {/* 両わきの、ふつうの棚 */}
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <Shelf p={[-3.4, 0, 1.5 - i * 2.5]} ry={Math.PI / 2} seed={i + 1} />
            <Shelf p={[3.4, 0, 1.5 - i * 2.5]} ry={-Math.PI / 2} seed={i + 7} />
          </group>
        ))}
        {/* 正面：バレンタインの棚（空っぽ） */}
        <Shelf p={[-1.25, 0, -0.6]} empty c="#f4c8d8" />
        <Shelf p={[1.25, 0, -0.6]} empty c="#f4c8d8" />
        {/* ピンクの看板とハート */}
        <Box p={[0, 2.65, -0.85]} s={[4.6, 0.7, 0.06]} c="#f06a98" r={0.5} e="#f06a98" ei={0.25} />
        {[-1.6, 0, 1.6].map((x, i) => (
          <Heart key={i} p={[x, 2.4 + 0.04 * Math.sin(f * 0.08 + i), -0.78]} s={0.42} c={i === 1 ? '#ffffff' : '#d8304a'} />
        ))}
        {/* ハートの風船（ゆらゆら） */}
        {[-2.0, 2.0].map((x, i) => (
          <group key={i} position={[x, 2.9 + 0.08 * Math.sin(f * 0.06 + i * 2), -0.5]} rotation={[0, 0, 0.1 * Math.sin(f * 0.05 + i)]}>
            <Heart p={[0, 0, 0]} s={0.35} c="#ff7a9a" />
            <Seg2 a={[0, -0.2, 0.07]} b={[0, -0.9, 0.07]} />
          </group>
        ))}
        {/* 空の棚を見つめる人 */}
        <Human position={[-1.7, 0, 1.6]} rotation={[0, Math.PI - 0.5, 0]} outfit={{shirt: '#c8a0d8', pants: '#3a3a4a', skin: '#f0c9ae', hair: '#2b211c'}} p={pose({head: 0.1, spine: 0.05, lSh: [0.3, 0.1], lEl: 0.4, rSh: [0.2, 0.1], rEl: 0.2})} longHair />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};
const Seg2: React.FC<{a: V3; b: V3}> = ({a, b}) => (
  <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]}>
    <cylinderGeometry args={[0.005, 0.005, Math.abs(a[1] - b[1]), 4]} />
    <meshBasicMaterial color="#ffffff" />
  </mesh>
);

// ---------- 8. オチ：夕方の公園。チョコの代わりに、干しいも ----------
const CAM_8: CamKey[] = [
  {f: 0, pos: [3.4, 1.4, 4.2], look: [0, 1.1, 0], fov: 42},
  {f: 116, pos: [2.6, 1.35, 3.4], look: [0, 1.1, 0], fov: 42, ease: LIN},
  {f: 240, pos: [2.0, 1.3, 2.9], look: [0, 1.1, 0], fov: 42, ease: LIN},
];
export const OPEN8 = 116;
export const H8: React.FC = () => {
  const f = useCurrentFrame();
  const give = sm(f / 40);
  const open = sm((f - OPEN8) / 14);
  const heart = interpolate(f, [OPEN8 + 30, OPEN8 + 42, OPEN8 + 50], [0, 1.15, 1], clamp);
  // 女の子は左（x<0）、男の子は右（x>0）。向かい合う
  const boxP: V3 = [0.02, 1.02 + 0.02 * Math.sin(f * 0.05), 0];
  return (
    <AbsoluteFill>
      <Stage bg="#f0a878" shadows={false} fog={['#f0b890', 14, 60]}>
        <CameraRig keys={CAM_8} />
        <SkyDome top="#7a7ab8" horizon="#ffc890" sunDir={[-0.6, 0.12, -0.8]} sunColor="#ffe0a8" sunPower={14} radius={300} />
        <hemisphereLight args={['#ffe0c8', '#5a4a3a', 1.0]} />
        <directionalLight position={[-6, 4, -6]} intensity={1.6} color="#ffc890" />
        <directionalLight position={[4, 5, 6]} intensity={0.9} color="#e0e8ff" />
        <ambientLight intensity={0.3} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#c8a878" roughness={1} />
        </mesh>
        {/* 公園の木とベンチ */}
        {[[-5, -6], [-2, -9], [4, -7], [7, -10]].map(([x, z], i) => (
          <group key={i}>
            <mesh position={[x, 1.4, z]}>
              <cylinderGeometry args={[0.15, 0.22, 2.8, 8]} />
              <meshStandardMaterial color="#5a4030" />
            </mesh>
            <Ball p={[x, 3.4, z]} s={[1.6, 1.4, 1.6]} c={i % 2 ? '#6a7a3a' : '#7a8a3a'} rough={1} />
          </group>
        ))}
        <Box p={[-2.5, 0.45, -3]} s={[2, 0.08, 0.5]} c="#8a5a3a" />
        <Box p={[-2.5, 0.75, -3.25]} s={[2, 0.5, 0.06]} c="#8a5a3a" />
        {/* 女の子：両手で箱を差し出す */}
        <Human position={[-0.42, 0, 0]} rotation={[0, Math.PI / 2, 0]} outfit={{shirt: '#e88aa0', pants: '#4a3a5a', skin: '#f0c9ae', hair: '#2b211c'}} p={pose({head: 0.25 - 0.1 * open, lSh: [1.0 * give + 0.1, 0.05], rSh: [1.0 * give + 0.1, 0.05], lEl: 0.5, rEl: 0.5, spine: 0.05})} longHair scale={0.95} />
        {/* 男の子：受け取って、のぞきこむ */}
        <Human position={[0.45, 0, 0]} rotation={[0, -Math.PI / 2, 0]} outfit={{shirt: '#3a5a8a', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={pose({head: 0.3 + 0.15 * open + (f > OPEN8 + 20 ? 0.08 * Math.sin((f - OPEN8) * 0.2) : 0), spine: 0.08 * open, lSh: [0.85 * give, 0.05], rSh: [0.85 * give, 0.05], lEl: 0.7, rEl: 0.7})} />
        <GiftBox position={boxP} rotation={[0, Math.PI / 2 + 0.3, 0]} s={1.1} open={open} />
        <Sparks f={f} at={OPEN8} center={[boxP[0], boxP[1] + 0.2, 0]} n={30} spread={8} size={0.02} radius={0.2} seed={3} />
        <Heart p={[0, 1.85 + 0.05 * Math.sin(f * 0.1), 0]} s={0.22 * heart} c="#ff5a7a" />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};
