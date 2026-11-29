import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey, sampleCam} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {Human, Outfit, pose, runPose, walkPose} from '../three/Human';
import {SkyDome} from '../three/Landscape';
import {Stars} from '../three/Earth';
import {walkAlong, Lane} from '../three/Walk';
import {Acacia, Bird, Cage, Caribou, Chochin, Firework, Helix, Hut, Medaka, Mosquito, RedWorm, Skin, Swarm, VanishSparks, Yago, Yatai} from './Fx';
import {VANISH} from './script';
import {Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const Box: React.FC<{p: V3; s: V3; c: string; r?: number; e?: string; ei?: number; rot?: V3}> = ({p, s, c, r = 0.8, e, ei = 0, rot = [0, 0, 0]}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} emissive={e ?? '#000'} emissiveIntensity={ei} />
  </mesh>
);

// ---------- 0. 冒頭：肌にとまった蚊の大アップ（針を刺して、おなかが赤くふくらむ） ----------
const CAM_0: CamKey[] = [
  {f: 0, pos: [1.7, 0.85, 2.0], look: [0, 0.42, 0.1], fov: 40},
  {f: 66, pos: [2.1, 1.0, 2.5], look: [0, 0.45, 0.05], fov: 40, ease: LIN},
];
export const K0: React.FC = () => {
  const f = useCurrentFrame();
  const blood = 0.35 + 0.6 * sm(f / 66);
  return (
    <AbsoluteFill>
      <Stage bg="#3a2a22" shadows={false} fog={['#3a2a22', 4, 14]}>
        <CameraRig keys={CAM_0} shakes={[{from: 0, dur: 2000, amp: 0.004}]} />
        <hemisphereLight args={['#fff0e0', '#5a3a2a', 0.9]} />
        <directionalLight position={[2, 4, 3]} intensity={2.2} color="#fff4e6" />
        <pointLight position={[-1.5, 1, 1]} intensity={3} distance={6} color="#ffb48a" />
        <Skin size={14} hairs={90} />
        <Mosquito f={f} feed={1} blood={blood} />
        {/* うしろでぼやけて飛ぶ、ほかの蚊 */}
        <Swarm f={f} n={70} center={[-5, 1.6, -1]} radius={2.5} height={1.6} scale={0.16} seed={4} />
      </Stage>
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

// ---------- 1. 0日：夕方の水辺。蚊柱が、ある時いっせいに消える ----------
const CAM_1: CamKey[] = [
  {f: 0, pos: [0, 1.7, 12], look: [0, 2.6, 0], fov: 46},
  {f: VANISH, pos: [1.2, 1.8, 10.5], look: [0, 2.8, 0], fov: 46},
  {f: 210, pos: [2.4, 2.0, 8.6], look: [0, 3.0, 0], fov: 46},
];
const REEDS = (() => {
  const r = mulberry32(11);
  return Array.from({length: 160}).map(() => ({x: (r() - 0.5) * 30, z: -2 - r() * 14, h: 0.8 + r() * 1.6, a: r() * 6}));
})();
export const K1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#e8a070" shadows={false} fog={['#e8b088', 25, 90]}>
        <CameraRig keys={CAM_1} />
        <SkyDome top="#5a6aa8" horizon="#ffb47a" sunDir={[-0.3, 0.08, -1]} sunColor="#ffd090" sunPower={18} radius={400} />
        <hemisphereLight args={['#ffd0a8', '#4a5a3a', 0.9]} />
        <directionalLight position={[-20, 8, -30]} intensity={1.8} color="#ffc890" />
        <ambientLight intensity={0.25} />
        {/* 池と草地 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color="#5a6a3a" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -6]}>
          <circleGeometry args={[9, 48]} />
          <meshStandardMaterial color="#c89870" roughness={0.12} metalness={0.4} />
        </mesh>
        {REEDS.map((r, i) => (
          <mesh key={i} position={[r.x, r.h / 2, r.z - 4]} rotation={[0.08 * Math.sin(f * 0.03 + r.a), 0, 0.06 * Math.sin(f * 0.04 + r.a)]}>
            <cylinderGeometry args={[0.012, 0.022, r.h, 5]} />
            <meshStandardMaterial color="#6a7a3a" roughness={0.9} />
          </mesh>
        ))}
        {/* 蚊柱 */}
        <Swarm f={f} n={1600} center={[0, 2.8, 0]} radius={1.8} height={3.2} scale={0.1} seed={2} vanishAt={VANISH} vanishSpread={70} />
        <VanishSparks f={f} n={260} center={[0, 2.8, 0]} radius={1.8} height={3.2} at={VANISH} spread={70} />
        {/* 手前の人（夕涼み） */}
        <Human position={[-1.6, 0, 4.5]} rotation={[0, 0.5, 0]} outfit={{shirt: '#4a6a9a', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={pose({head: -0.25, lSh: [0.1, 0.1], rSh: [0.1, 0.1]})} />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1日目：夏の夜の寝室。ぐっすり眠る ----------
const BedK: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <Box p={[0, 0.17, 0]} s={[1.3, 0.34, 2.2]} c="#6b4f3a" />
    <Box p={[0, 0.5, -1.06]} s={[1.3, 0.7, 0.08]} c="#5e4532" />
    <Box p={[0, 0.44, 0]} s={[1.2, 0.2, 2.1]} c="#e8e6e1" r={0.9} />
    <Box p={[0, 0.6, -0.8]} s={[0.7, 0.12, 0.36]} c="#f2f1ed" r={0.95} />
  </group>
);
const Fan: React.FC<{p: V3; f: number}> = ({p, f}) => (
  <group position={p} rotation={[0, -0.8 + 0.5 * Math.sin(f * 0.02), 0]}>
    <Box p={[0, 0.03, 0]} s={[0.35, 0.06, 0.35]} c="#e8e8ec" />
    <mesh position={[0, 0.45, 0]}>
      <cylinderGeometry args={[0.025, 0.025, 0.8, 8]} />
      <meshStandardMaterial color="#d8d8dc" />
    </mesh>
    <group position={[0, 0.9, 0.05]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.012, 6, 32]} />
        <meshStandardMaterial color="#d8d8e0" />
      </mesh>
      <group rotation={[0, 0, f * 0.9]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]} position={[0, 0, 0.02]}>
            <boxGeometry args={[0.07, 0.4, 0.01]} />
            <meshStandardMaterial color="#9fd0ff" transparent opacity={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  </group>
);
const CAM_2: CamKey[] = [
  {f: 0, pos: [2.3, 2.7, 3.3], look: [0.3, 0.8, -0.8], fov: 50},
  {f: 210, pos: [0.9, 2.0, 2.1], look: [0.1, 0.7, -0.8], fov: 50, ease: LIN},
];
export const K2: React.FC = () => {
  const f = useCurrentFrame();
  const breathe = Math.sin(f * 0.09) * 0.012;
  return (
    <AbsoluteFill>
      <Stage bg="#0b0f1c" shadows={false}>
        <CameraRig keys={CAM_2} />
        <hemisphereLight args={['#6f86b8', '#1a1a22', 0.5]} />
        <ambientLight intensity={0.12} />
        <directionalLight position={[2, 4, -3]} intensity={0.9} color="#9db8ff" />
        <directionalLight position={[3, 3.5, 6]} intensity={0.8} color="#b4c6ff" />
        <pointLight position={[1.1, 1.7, -1.2]} intensity={3} distance={5} color="#c8d8ff" />
        <Box p={[0, -0.05, 0]} s={[9, 0.1, 9]} c="#5b4636" />
        <Box p={[0, 1.6, -1.7]} s={[9, 3.4, 0.1]} c="#3d4558" />
        <Box p={[-2.4, 1.6, 0]} s={[0.1, 3.4, 9]} c="#353c4d" />
        {/* 開いた窓と、月の夜空・ゆれるカーテン */}
        <Box p={[1.15, 1.7, -1.64]} s={[1.3, 1.2, 0.04]} c="#1a2a4a" e="#22355e" ei={0.8} />
        <mesh position={[1.45, 1.95, -1.6]}>
          <circleGeometry args={[0.12, 24]} />
          <meshBasicMaterial color="#fff6d8" toneMapped={false} />
        </mesh>
        <BedK p={[0, 0, -0.15]} />
        {/* あおむけで眠る人と、かけ布団 */}
        <Human position={[0, 0.66 + breathe, 0.67]} rotation={[-Math.PI / 2, 0, 0]} outfit={{shirt: '#8aa0c8', pants: '#5a6a8a', skin: '#e3b08e', hair: '#2b211c'}} p={pose({lSh: [0, 0.18], rSh: [0, 0.18]})} />
        <Box p={[0, 0.78 + breathe * 0.6, 0.3]} s={[1.24, 0.12, 1.5]} c="#7a8fb8" r={0.95} />
        <Fan p={[1.25, 0, 0.6]} f={f} />
        {/* 枕もとの蚊取り線香：もう火はついていない */}
        <group position={[-0.9, 0.02, 0.6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.03, 0.12, 24]} />
            <meshStandardMaterial color="#3a5a2a" side={THREE.DoubleSide} />
          </mesh>
        </group>
      </Stage>
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1週間：夏祭り（ゆかたで歩く人たち・花火） ----------
const YUKATA: Outfit[] = [
  {shirt: '#2a3a6a', pants: '#2a3a6a', skin: '#e9b99a', hair: '#1c1714'},
  {shirt: '#e8a0b0', pants: '#e8a0b0', skin: '#f0c9ae', hair: '#2b211c'},
  {shirt: '#f4f0e8', pants: '#f4f0e8', skin: '#e3b08e', hair: '#1c1714'},
  {shirt: '#6a3a5a', pants: '#6a3a5a', skin: '#d6a27f', hair: '#1c1714'},
  {shirt: '#3a6a5a', pants: '#3a6a5a', skin: '#e9b99a', hair: '#3a2a20'},
];
const FEST_LANES: Lane[] = Array.from({length: 14}).map((_, i) => ({x: -1.6 + (i % 5) * 0.8, z0: -30 + i * 3.1, dir: (i % 2 ? 1 : -1) as 1 | -1, speed: 0.9 + (i % 3) * 0.15, zMin: -34, zMax: 8}));
const CAM_3: CamKey[] = [
  {f: 0, pos: [0.3, 2.2, 9.5], look: [0, 2.2, -6], fov: 50},
  {f: 210, pos: [-0.3, 2.0, 6.5], look: [0, 2.6, -8], fov: 50},
];
export const K3: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#0a0c1c" shadows={false} fog={['#141428', 14, 60]}>
        <CameraRig keys={CAM_3} />
        <Stars radius={300} count={600} />
        <hemisphereLight args={['#8a9ac8', '#5a3a20', 0.9]} />
        <ambientLight intensity={0.35} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[80, 120]} />
          <meshStandardMaterial color="#4a3e34" roughness={1} />
        </mesh>
        {Array.from({length: 7}).map((_, i) => (
          <group key={i}>
            <Yatai p={[-4.2, 0, -i * 5]} ry={Math.PI / 2} awning={['#c83a2a', '#2a5ac8', '#e8a020'][i % 3]} />
            <Yatai p={[4.2, 0, -2.5 - i * 5]} ry={-Math.PI / 2} awning={['#2a8a4a', '#c83a7a', '#c83a2a'][i % 3]} />
          </group>
        ))}
        {/* ちょうちんの列 */}
        {Array.from({length: 18}).map((_, i) => (
          <group key={i}>
            <Chochin p={[-2.6, 3.3 - 0.12 * Math.sin((i % 3) * 1.0), 6 - i * 2.2]} c={i % 2 ? '#f4f0e8' : '#e8402a'} />
            <Chochin p={[2.6, 3.3 - 0.12 * Math.sin((i % 3) * 1.0), 5 - i * 2.2]} c={i % 2 ? '#e8402a' : '#f4f0e8'} />
          </group>
        ))}
        <pointLight position={[0, 3.5, 2]} intensity={45} distance={20} color="#ffb070" />
        <pointLight position={[0, 3.5, -10]} intensity={45} distance={20} color="#ffb070" />
        {FEST_LANES.map((l, i) => {
          const w = walkAlong(l, f + i * 13);
          return <Human key={i} position={w.pos} rotation={[0, w.ry, 0]} outfit={YUKATA[i % YUKATA.length]} p={walkPose(w.phase, 0.7)} longHair={i % 2 === 1} scale={i % 4 === 3 ? 0.7 : 1} />;
        })}
        <Firework f={f} at={20} p={[-6, 22, -40]} c="#ffd27a" seed={1} size={9} />
        <Firework f={f} at={70} p={[7, 25, -45]} c="#ff7aa8" seed={2} size={10} />
        <Firework f={f} at={125} p={[0, 28, -48]} c="#8ad8ff" seed={3} size={11} />
        <Firework f={f} at={170} p={[-5, 24, -42]} c="#ffb060" seed={4} size={9} />
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 4. 1か月：アフリカの村。子どもたちが元気に走りまわる ----------
const KIDS: {r: number; sp: number; ph: number; out: Outfit}[] = [
  {r: 2.2, sp: 0.045, ph: 0, out: {shirt: '#e8c020', pants: '#3a3a4a', skin: '#6a4028', hair: '#141110'}},
  {r: 2.2, sp: 0.045, ph: 0.9, out: {shirt: '#d84a3a', pants: '#2a3a5a', skin: '#5a3420', hair: '#141110'}},
  {r: 2.2, sp: 0.045, ph: 1.9, out: {shirt: '#3aa0d8', pants: '#e8e0d0', skin: '#6a4028', hair: '#141110'}},
  {r: 2.2, sp: 0.045, ph: 3.2, out: {shirt: '#4ab86a', pants: '#3a3a4a', skin: '#5a3420', hair: '#141110'}},
  {r: 2.2, sp: 0.045, ph: 4.4, out: {shirt: '#f0f0f0', pants: '#8a3a3a', skin: '#6a4028', hair: '#141110'}},
];
const CAM_4: CamKey[] = [
  {f: 0, pos: [0, 3.2, 12], look: [0, 1.6, 0], fov: 46},
  {f: 240, pos: [3.5, 2.6, 9.5], look: [0, 1.4, 0], fov: 46},
];
export const K4: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#f0c890" shadows={false} fog={['#f0c890', 30, 120]}>
        <CameraRig keys={CAM_4} />
        <SkyDome top="#6aa0d8" horizon="#f8d8a8" sunDir={[0.6, 0.35, -0.6]} sunColor="#fff0c8" sunPower={12} radius={400} />
        <hemisphereLight args={['#ffe8c8', '#8a5a3a', 1.1]} />
        <directionalLight position={[20, 25, 10]} intensity={2.2} color="#fff0d0" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color="#b87850" roughness={1} />
        </mesh>
        <Hut p={[-5, 0, -4]} ry={0.6} />
        <Hut p={[5.5, 0, -5]} ry={-0.5} r={1.8} />
        <Hut p={[0.5, 0, -9]} r={1.5} />
        <Hut p={[-9, 0, -11]} r={1.7} ry={0.3} />
        <Acacia p={[9, 0, -14]} s={1.4} />
        <Acacia p={[-14, 0, -18]} s={1.6} />
        <Acacia p={[-3, 0, -24]} s={1.2} />
        {/* 輪になって走りまわる子どもたち */}
        {KIDS.map((k, i) => {
          const a = k.ph + f * k.sp;
          const x = Math.cos(a) * k.r, z = Math.sin(a) * k.r + 1;
          const dist = f * k.sp * k.r;
          return <Human key={i} position={[x, 0, z]} rotation={[0, -a + Math.PI, 0]} outfit={k.out} p={runPose((dist / 1.9) * Math.PI * 2, 0.9)} scale={0.62} />;
        })}
        {/* 見守るお母さん */}
        <Human position={[-3.2, 0, 2.2]} rotation={[0, 0.9, 0]} outfit={{shirt: '#c84a8a', pants: '#c84a8a', skin: '#5a3420', hair: '#141110'}} p={pose({head: 0.08, lSh: [0.3, 0.1], lEl: 0.9, rSh: [0.2, 0.1], rEl: 0.6})} longHair />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 5. 半年：池の中。ボウフラがいない → でもアカムシを食べる ----------
const CAM_5: CamKey[] = [
  {f: 0, pos: [0, 1.6, 6], look: [0, 1.1, 0], fov: 48},
  {f: 110, pos: [1.0, 1.3, 4.6], look: [0, 0.9, 0], fov: 48},
  {f: 210, pos: [1.8, 0.9, 3.4], look: [0.4, 0.4, -0.2], fov: 48},
];
const WEEDS = (() => {
  const r = mulberry32(51);
  return Array.from({length: 70}).map(() => ({x: (r() - 0.5) * 14, z: -1 - r() * 8, h: 1 + r() * 2.4, a: r() * 6}));
})();
const FISH = (() => {
  const r = mulberry32(52);
  return Array.from({length: 9}).map(() => ({cx: (r() - 0.5) * 4, cz: -1 - r() * 3, y: 0.8 + r() * 1.6, rr: 1 + r() * 1.5, sp: 0.012 + r() * 0.01, ph: r() * 6}));
})();
export const K5: React.FC = () => {
  const f = useCurrentFrame();
  const eat = sm((f - 116) / 60);
  return (
    <AbsoluteFill>
      <Stage bg="#1e4a48" shadows={false} fog={['#1e4a48', 2, 16]}>
        <CameraRig keys={CAM_5} />
        <hemisphereLight args={['#8ad8c8', '#2a3a20', 0.9]} />
        <directionalLight position={[2, 10, 3]} intensity={1.5} color="#d8fff0" />
        <ambientLight intensity={0.25} />
        {/* 底の砂と石 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#7a6a4a" roughness={1} />
        </mesh>
        {Array.from({length: 30}).map((_, i) => {
          const r = mulberry32(i + 300);
          return (
            <mesh key={i} position={[(r() - 0.5) * 10, 0.05, -r() * 8]} scale={[0.2 + r() * 0.3, 0.12, 0.2 + r() * 0.3]}>
              <sphereGeometry args={[1, 10, 6]} />
              <meshStandardMaterial color="#5a5444" roughness={1} />
            </mesh>
          );
        })}
        {/* 水草 */}
        {WEEDS.map((w, i) => (
          <mesh key={i} position={[w.x, w.h / 2, w.z]} rotation={[0.1 * Math.sin(f * 0.04 + w.a), 0, 0.12 * Math.sin(f * 0.05 + w.a)]}>
            <boxGeometry args={[0.06, w.h, 0.01]} />
            <meshStandardMaterial color="#3a7a3a" roughness={0.9} />
          </mesh>
        ))}
        {/* 水面からさしこむ光 */}
        {[-2, 0.5, 2.5].map((x, i) => (
          <mesh key={i} position={[x, 3, -2 - i]} rotation={[0, 0, 0.2]}>
            <coneGeometry args={[0.8, 7, 16, 1, true]} />
            <meshBasicMaterial color="#c8fff0" transparent opacity={0.06 + 0.03 * Math.sin(f * 0.05 + i)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
        <mesh position={[0, 4.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshBasicMaterial color="#8ad8d0" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
        {/* メダカの群れ（後半はアカムシを食べに底へ） */}
        {FISH.map((fi, i) => {
          const a = fi.ph + f * fi.sp;
          const tx = 0.2 + (i % 3) * 0.25, tz = -0.3 - (i % 2) * 0.3;
          const x0 = fi.cx + Math.cos(a) * fi.rr, z0 = fi.cz + Math.sin(a) * fi.rr;
          const k = i < 4 ? eat : 0;
          const x = lerp(x0, tx, k), z = lerp(z0, tz, k), y = lerp(fi.y, 0.35 + i * 0.05, k);
          const ry = k > 0.5 ? Math.atan2(tx - x0, tz - z0) * (1 - k) + 0.3 : -a;
          return <Medaka key={i} p={[x, y, z]} ry={ry} f={f + i * 7} s={0.62} />;
        })}
        {/* ヤゴ（底でじっと待つ） */}
        <Yago p={[-1.2, 0, 0.2]} ry={0.6} f={f} s={0.9} />
        {/* アカムシ（ユスリカの幼虫） */}
        {f > 100 && Array.from({length: 8}).map((_, i) => <RedWorm key={i} p={[0.1 + (i % 4) * 0.22, 0, -0.1 - Math.floor(i / 4) * 0.4]} f={f} seed={i} />)}
        {/* 浮遊するちり */}
        {Array.from({length: 50}).map((_, i) => {
          const r = mulberry32(i + 500);
          return (
            <mesh key={i} position={[(r() - 0.5) * 8, ((r() * 4 + f * 0.004) % 4) + 0.2, -r() * 6 + 1]} scale={0.015}>
              <sphereGeometry args={[1, 4, 3]} />
              <meshBasicMaterial color="#e8fff0" />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 6. 1年：北極のツンドラ。渡り鳥と、トナカイの群れ ----------
const HERD = (() => {
  const r = mulberry32(61);
  return Array.from({length: 26}).map(() => ({x: (r() - 0.5) * 16, z: (r() - 0.5) * 10, sp: 0.9 + r() * 0.2, ph: r() * 6, s: 0.85 + r() * 0.3}));
})();
const BIRDS = (() => {
  const r = mulberry32(62);
  return Array.from({length: 14}).map((_, i) => ({x: -6 + (i % 7) * 1.2 - Math.abs(i % 7 - 3) * 0.3, y: 9 + Math.floor(i / 7) * 1.4 + r(), z: -6 - Math.abs((i % 7) - 3) * 1.1}));
})();
const TURN = 124;
const CAM_6: CamKey[] = [
  {f: 0, pos: [10, 6, 20], look: [0, 4, -4], fov: 46},
  {f: TURN, pos: [6, 7, 22], look: [0, 2.6, -2], fov: 46},
  {f: 240, pos: [-2, 9, 24], look: [-2, 1.6, -2], fov: 48},
];
const POND_T = (() => {
  const r = mulberry32(63);
  return Array.from({length: 14}).map(() => ({x: (r() - 0.5) * 80, z: -10 - r() * 70, s: 2 + r() * 5}));
})();
export const K6: React.FC = () => {
  const f = useCurrentFrame();
  // 後半：群れが向きを変える（風上へ進む必要がなくなり、まっすぐ草地へ）
  const turn = sm((f - TURN) / 70);
  const heading = lerp(-Math.PI / 2 + 0.25, -Math.PI / 2 - 0.55, turn);
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(300, 300, 120, 120).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const n = fbm3(x * 0.03, 0, z * 0.03, 7, 4);
      p.setY(i, Math.max(0, n) * (Math.abs(z) > 30 ? 8 : 0.6));
      c.set('#7a8a4a').lerp(new THREE.Color('#9a7a4a'), Math.max(0, n + 0.2)).lerp(new THREE.Color('#5a6a3a'), Math.max(0, -n));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d8e8" shadows={false} fog={['#d8e4ec', 40, 220]}>
        <CameraRig keys={CAM_6} />
        <SkyDome top="#7aa0c8" horizon="#e8eef0" sunDir={[0.4, 0.15, -0.8]} sunColor="#fff4e0" sunPower={10} radius={400} />
        <hemisphereLight args={['#e8f0ff', '#6a6a4a', 1.0]} />
        <directionalLight position={[30, 20, -20]} intensity={1.6} color="#fff4e0" />
        <ambientLight intensity={0.25} />
        <mesh geometry={ground}>
          <meshStandardMaterial vertexColors roughness={1} />
        </mesh>
        {POND_T.map((p, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 0.65, p.z]}>
            <circleGeometry args={[p.s, 24]} />
            <meshStandardMaterial color="#8ab0c8" roughness={0.1} metalness={0.3} />
          </mesh>
        ))}
        {HERD.map((h, i) => {
          const dist = (f * 1.1 * h.sp) / 30;
          const dx = Math.sin(heading), dz = Math.cos(heading);
          const x = h.x + dx * dist * 1.6 + 6, z = h.z + dz * dist * 1.6;
          return <Caribou key={i} p={[x, 0.6, z]} ry={heading} phase={dist * 3.2 + h.ph} s={h.s * 0.9} head={0.2 * Math.sin(f * 0.03 + h.ph)} />;
        })}
        {/* 渡り鳥：前半は大群、後半は数が減る */}
        {BIRDS.map((b, i) => {
          if (f > 60 && i % 3 !== 0 && f > 60 + i * 4) return null;
          return <Bird key={i} p={[b.x + f * 0.06, b.y + Math.sin(f * 0.05 + i) * 0.2, b.z]} ry={Math.PI / 2} f={f + i * 5} s={0.8} c="#4a4a50" />;
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 7. オチ①：研究室。遺伝子を組みかえた蚊 ----------
const CAM_7: CamKey[] = [
  {f: 0, pos: [0.4, 2.0, 4.8], look: [0, 1.85, 0], fov: 48},
  {f: 210, pos: [-0.9, 1.9, 4.0], look: [0, 1.8, 0], fov: 48},
];
export const K7: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#d8e0e8" shadows={false}>
        <CameraRig keys={CAM_7} />
        <hemisphereLight args={['#ffffff', '#8a90a0', 1.1]} />
        <directionalLight position={[3, 5, 4]} intensity={1.4} color="#ffffff" />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[12, 0.1, 12]} c="#c8ccd4" />
        <Box p={[0, 2, -2.5]} s={[12, 4, 0.1]} c="#e8ecf2" />
        <Box p={[-3.5, 2, 0]} s={[0.1, 4, 12]} c="#dfe4ea" />
        {/* 実験台と虫かご */}
        <Box p={[0, 0.45, -0.8]} s={[3.2, 0.9, 1.0]} c="#f0f2f4" />
        <Box p={[0, 0.92, -0.8]} s={[3.3, 0.05, 1.1]} c="#3a4048" r={0.4} />
        {[-1.1, -0.35, 0.4, 1.15].map((x, i) => (
          <Cage key={i} p={[x, 0.95, -0.9]} s={0.55} f={f} seed={i + 3} />
        ))}
        {/* 遺伝子のらせん（立体映像） */}
        <Helix p={[0.9, 2.6, -1.4]} f={f} h={1.6} r={0.32} />
        <pointLight position={[0.9, 2.6, -1.0]} intensity={2} distance={3} color="#7fe0ff" />
        {/* 白衣の研究者（かごをのぞきこむ） */}
        <Human position={[-0.15, 0, -1.85]} rotation={[0, 0.1, 0]} outfit={{shirt: '#f4f6f8', pants: '#3a4050', skin: '#e3b08e', hair: '#2b211c'}} p={pose({spine: 0.22, head: 0.35 + 0.05 * Math.sin(f * 0.04), rSh: [0.75, 0.1], rEl: 0.5, lSh: [0.55, 0.12], lEl: 1.0})} />
        {/* 壁のモニター */}
        <Box p={[-1.3, 2.4, -2.42]} s={[1.6, 0.95, 0.05]} c="#1a2a3a" e="#2a6a9a" ei={0.6} />
        {Array.from({length: 6}).map((_, i) => (
          <Box key={i} p={[-1.85 + i * 0.22, 2.2 + 0.25 * Math.abs(Math.sin(i * 1.3 + f * 0.05)) / 2, -2.38]} s={[0.12, 0.25 * Math.abs(Math.sin(i * 1.3 + f * 0.05)) + 0.05, 0.01]} c="#7fe0ff" e="#7fe0ff" ei={1} />
        ))}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 8. しめ：夏の夜の縁側。大きな月の前を、1匹の蚊が横切る ----------
const CAM_8: CamKey[] = [
  {f: 0, pos: [-0.8, 1.3, 2.6], look: [0, 4.4, -20], fov: 42},
  {f: 210, pos: [1.0, 1.0, 7.4], look: [0, 3.2, -20], fov: 46, ease: LIN},
];
export const K8: React.FC = () => {
  const f = useCurrentFrame();
  // 蚊がちょうど月の前を通るよう、カメラ→月の線の上に置く
  const cam = sampleCam(CAM_8, f).pos;
  const ZM = -12;
  const t = (ZM - cam[2]) / (-40 - cam[2]);
  const off = interpolate(f, [0, 210], [-2.6, 2.6]);
  const mPos: V3 = [cam[0] + (0 - cam[0]) * t + off, cam[1] + (6.2 - cam[1]) * t + 0.15 * Math.sin(f * 0.15) - 0.3, ZM];
  return (
    <AbsoluteFill>
      <Stage bg="#0a1020" shadows={false}>
        <CameraRig keys={CAM_8} />
        <Stars radius={300} count={900} />
        <hemisphereLight args={['#5a6a9a', '#1a1410', 0.5]} />
        <directionalLight position={[0, 6, -20]} intensity={0.9} color="#c8d8ff" />
        <ambientLight intensity={0.15} />
        {/* 月 */}
        <mesh position={[0, 6.2, -40]}>
          <circleGeometry args={[4.2, 64]} />
          <meshBasicMaterial color="#fff4d8" toneMapped={false} />
        </mesh>
        {/* 庭の木のシルエット */}
        {[-7, -4.5, 5, 7.5].map((x, i) => (
          <mesh key={i} position={[x, 2.5, -14 - i]} scale={[1.6, 2.2, 1.6]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#0e1410" />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -10]}>
          <planeGeometry args={[60, 40]} />
          <meshStandardMaterial color="#141a14" />
        </mesh>
        {/* 縁側と、すわって月を見る人 */}
        <Box p={[0, 0.25, 0.8]} s={[6, 0.08, 1.6]} c="#6a4a30" />
        <Human position={[-0.6, 0.29 - 0.96, 0.12]} rotation={[0, Math.PI, 0]} outfit={{shirt: '#3a4a6a', pants: '#3a4a6a', skin: '#e3b08e', hair: '#1c1714'}} p={pose({lHip: [1.45, 0.05], rHip: [1.45, 0.05], lKn: 1.5, rKn: 1.5, lSh: [0.3, 0.2], rSh: [0.3, 0.2], lEl: 0.4, rEl: 0.4, head: -0.35})} />
        {/* 月の前を横切る、1匹の蚊（シルエット） */}
        <Mosquito position={mPos} rotation={[0, Math.PI / 2, 0]} scale={0.9} f={f} fly={1} />
        <pointLight position={[0.5, 2.5, 3]} intensity={4} distance={6} color="#9db8ff" />
        {/* 庭を飛ぶホタル */}
        {Array.from({length: 36}).map((_, i) => {
          const r = mulberry32(i + 900);
          const x = (r() - 0.5) * 14 + Math.sin(f * 0.02 + i) * 0.8;
          const y = 0.6 + r() * 2.2 + Math.sin(f * 0.03 + i * 2) * 0.3;
          const z = -3 - r() * 10 + Math.cos(f * 0.02 + i) * 0.6;
          const blink = 0.25 + 0.75 * Math.max(0, Math.sin(f * 0.12 + i * 1.7));
          return (
            <mesh key={i} position={[x, y, z]} scale={0.05 + 0.03 * blink}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#d8ff8a" transparent opacity={blink} toneMapped={false} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};
