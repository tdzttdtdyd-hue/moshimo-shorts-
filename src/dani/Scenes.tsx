import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Human, pose, shockPose, walkPose} from '../three/Human';
import {Forest, Grass, Mountains, SkyDome, TreeSpec} from '../three/Landscape';
import {House} from '../three/Props';
import {VanishSparks} from '../ka/Fx';
import {Ball, Bee, Box, Sparks, Umbel} from '../hae/Fx';
import {Crawlers, DustMite, FallingLeaves, Fibers, Hive, LeafLitter, LeafMound} from './Fx';
import {VANISH} from './script';
import {Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

// ---------- 0. 冒頭：布団の繊維にしがみつくダニの大アップ → 光になって消える ----------
const CAM_0: CamKey[] = [
  {f: 0, pos: [2.6, 1.6, 4.0], look: [0, 0.5, 0], fov: 34},
  {f: 66, pos: [2.1, 1.45, 3.4], look: [0, 0.5, 0], fov: 34, ease: LIN},
];
const GONE0 = 46;
export const M0: React.FC = () => {
  const f = useCurrentFrame();
  const k = 1 - sm((f - GONE0) / 10);
  return (
    <AbsoluteFill>
      <Stage bg="#1a2230" shadows={false} fog={['#1a2230', 4, 12]}>
        <CameraRig keys={CAM_0} />
        <hemisphereLight args={['#e8f0ff', '#3a3a4a', 0.9]} />
        <directionalLight position={[2, 5, 3]} intensity={2.0} color="#f4f8ff" />
        <pointLight position={[-1.2, 1.4, -1.4]} intensity={6} distance={5} color="#8ab0ff" />
        <pointLight position={[1.5, 1.2, 1.5]} intensity={3} distance={5} color="#ffe0c0" />
        <Fibers n={46} />
        {k > 0.01 && <DustMite position={[0, 0.02, 0]} rotation={[0, -0.55, 0]} scale={k} f={f} walk={f < GONE0 ? 1 : 0} />}
        <Sparks f={f} at={GONE0} center={[0, 0.4, 0]} n={60} spread={10} size={0.045} radius={0.5} />
        {/* うしろでぼやけるダニ */}
        <DustMite position={[-2.2, 0, -2.6]} rotation={[0, 0.8, 0]} scale={0.8 * k} f={f + 20} />
      </Stage>
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

// ---------- 布団と和室 ----------
const Room: React.FC = () => (
  <>
    {/* 畳 */}
    <Box p={[0, -0.05, 0]} s={[8, 0.1, 8]} c="#c8c08a" r={0.9} />
    {[-2, 0, 2].map((x, i) => (
      <Box key={i} p={[x - 1, 0.002, 0]} s={[0.04, 0.01, 8]} c="#8a8050" />
    ))}
    <Box p={[0, 1.6, -2.2]} s={[8, 3.4, 0.1]} c="#e8e0cc" />
    <Box p={[-2.6, 1.6, 0]} s={[0.1, 3.4, 8]} c="#e0d8c4" />
    {/* 障子の窓（朝の光） */}
    <Box p={[1.0, 1.6, -2.14]} s={[2.0, 1.6, 0.04]} c="#fff8e8" e="#fff4d8" ei={0.8} />
    {Array.from({length: 5}).map((_, i) => (
      <Box key={i} p={[0.2 + i * 0.4, 1.6, -2.11]} s={[0.03, 1.6, 0.02]} c="#a88a60" />
    ))}
    {Array.from({length: 4}).map((_, i) => (
      <Box key={'h' + i} p={[1.0, 0.9 + i * 0.47, -2.11]} s={[2.0, 0.03, 0.02]} c="#a88a60" />
    ))}
  </>
);
const Futon: React.FC<{p?: V3}> = ({p = [0, 0, 0]}) => (
  <group position={p}>
    <Box p={[0, 0.08, 0]} s={[1.1, 0.16, 2.1]} c="#f4f2ec" r={0.95} />
    <Box p={[0, 0.2, 0.25]} s={[1.14, 0.1, 1.5]} c="#7a9ac8" r={0.95} />
    <Box p={[0, 0.22, -0.78]} s={[0.6, 0.12, 0.34]} c="#f8f6f0" r={0.95} />
  </group>
);

// ---------- 1. 0日：布団の上の無数のダニが、いっせいに消える ----------
const CAM_1: CamKey[] = [
  {f: 0, pos: [0.9, 1.4, 1.8], look: [0, 0.2, 0], fov: 46},
  {f: 210, pos: [-0.6, 1.9, 2.6], look: [0, 0.2, -0.1], fov: 46, ease: LIN},
];
export const M1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#d8d0c0" shadows={false}>
        <CameraRig keys={CAM_1} />
        <hemisphereLight args={['#fff8e8', '#8a7a5a', 1.0]} />
        <directionalLight position={[2, 4, -3]} intensity={1.6} color="#fff0d8" />
        <ambientLight intensity={0.3} />
        <Room />
        <Futon />
        {/* 大げさに大きく描いたダニのつぶ */}
        <Crawlers f={f} n={700} area={[-0.55, 0.55, -0.45, 1.0]} y={0.26} size={0.012} vanishAt={VANISH} spread={50} />
        <Crawlers f={f} n={250} area={[-0.27, 0.27, -0.93, -0.63]} y={0.29} size={0.012} vanishAt={VANISH} spread={50} seed={8} />
        <VanishSparks f={f} n={200} center={[0, 0.32, 0.1]} radius={0.6} height={0.15} at={VANISH} spread={50} />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1週間：朝までぐっすり。ティッシュもマスクもいらない ----------
const CAM_2: CamKey[] = [
  {f: 0, pos: [1.9, 2.1, 2.3], look: [0, 0.3, -0.5], fov: 48},
  {f: 210, pos: [1.0, 1.8, 1.8], look: [0, 0.3, -0.55], fov: 48, ease: LIN},
];
export const M2: React.FC = () => {
  const f = useCurrentFrame();
  const breathe = Math.sin(f * 0.08) * 0.01;
  return (
    <AbsoluteFill>
      <Stage bg="#d8d0c0" shadows={false}>
        <CameraRig keys={CAM_2} />
        <hemisphereLight args={['#fff8e8', '#8a7a5a', 1.0]} />
        <directionalLight position={[2, 4, -3]} intensity={1.8} color="#fff0d8" />
        <ambientLight intensity={0.3} />
        <Room />
        <Futon />
        {/* あおむけで眠る人（かけ布団の下） */}
        <Human position={[0, 0.22 + breathe, 0.45]} rotation={[-Math.PI / 2, 0, 0]} outfit={{shirt: '#a8c0e0', pants: '#a8c0e0', skin: '#e3b08e', hair: '#2b211c'}} p={pose({lSh: [0, 0.18], rSh: [0, 0.18], head: 0.1})} />
        <Box p={[0, 0.34 + breathe * 0.6, 0.2]} s={[1.14, 0.3, 1.7]} c="#7a9ac8" r={0.95} />
        {/* 枕もと：箱ティッシュとマスク（使っていない） */}
        <Box p={[0.85, 0.06, -0.7]} s={[0.24, 0.1, 0.12]} c="#f4f4f8" />
        <Ball p={[0.85, 0.13, -0.7]} s={[0.06, 0.04, 0.03]} c="#ffffff" />
        <Box p={[0.85, 0.02, -0.35]} s={[0.16, 0.02, 0.1]} c="#e8f0f8" />
        {/* 障子からさしこむ朝の光の筋（ほこりがきらきら） */}
        <mesh position={[0.8, 1.2, -1.2]} rotation={[0.6, 0, 0.2]}>
          <boxGeometry args={[1.6, 3, 0.02]} />
          <meshBasicMaterial color="#fff4d8" transparent opacity={0.1} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        {Array.from({length: 40}).map((_, i) => {
          const r = mulberry32(i + 40);
          return <Ball key={i} p={[0.2 + r() * 1.4 + Math.sin(f * 0.02 + i) * 0.1, 0.3 + ((r() * 2 + f * 0.003) % 2), -1.5 + r() * 1.2]} s={[0.006, 0.006, 0.006]} c="#fff8e0" seg={[4, 3]} />;
        })}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1か月：草むらの山道を歩く。マダニがいない ----------
const CAM_3: CamKey[] = [
  {f: 0, pos: [1.8, 1.4, 6.5], look: [0, 1.0, 0], fov: 46},
  {f: 240, pos: [0.4, 1.3, 4.6], look: [0, 1.0, -0.5], fov: 46, ease: LIN},
];
const TALL = (() => {
  const r = mulberry32(31);
  return Array.from({length: 360}).map(() => {
    let x = (r() - 0.5) * 14;
    if (Math.abs(x) < 0.9) x += Math.sign(x || 1) * 0.9;
    return {x, z: 4 - r() * 18, h: 0.6 + r() * 0.8, a: r() * 6, lean: (r() - 0.5) * 0.4};
  });
})();
export const M3: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#c8dcec', 30, 160]}>
        <CameraRig keys={CAM_3} />
        <SkyDome top="#4a88d8" horizon="#dcecf8" sunDir={[0.5, 0.6, -0.4]} sunColor="#fffaf0" sunPower={10} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#5a7a3a', 1.1]} />
        <directionalLight position={[6, 12, 4]} intensity={1.9} color="#fff8e8" />
        <ambientLight intensity={0.25} />
        <Mountains seed={5} radius={90} count={18} color="#5a7a5a" center={[0, 0, -20]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color="#6a9a3a" roughness={1} />
        </mesh>
        {/* 山道 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -5]}>
          <planeGeometry args={[1.4, 30]} />
          <meshStandardMaterial color="#a88a60" roughness={1} />
        </mesh>
        <Grass count={2500} area={[-10, 10, -14, 5]} keep={(x) => Math.abs(x) > 0.75} sway={1} />
        {TALL.map((g, i) => (
          <mesh key={i} position={[g.x, g.h / 2, g.z]} rotation={[0.08 * Math.sin(f * 0.05 + g.a) + g.lean * 0.3, g.a, g.lean]}>
            <coneGeometry args={[0.03, g.h, 3]} />
            <meshStandardMaterial color={i % 3 ? '#5a8a2a' : '#7aa03a'} roughness={1} flatShading />
          </mesh>
        ))}
        {/* 半そで半ズボンで歩く2人 */}
        {[0, 1].map((i) => {
          const z = -3.5 - i * 1.6 + f * 0.012;
          return <Human key={i} position={[i ? 0.3 : -0.25, 0, z]} rotation={[0, 0, 0]} outfit={i ? {shirt: '#e8a030', pants: '#e3b08e', skin: '#e3b08e', hair: '#1c1714'} : {shirt: '#3a8ad8', pants: '#e9b99a', skin: '#e9b99a', hair: '#2b211c'}} p={walkPose(f * 0.2 + i * 2, 0.7)} longHair={i === 0} />;
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4. 3か月：巣箱のまわりを元気に飛ぶミツバチ ----------
const CAM_4: CamKey[] = [
  {f: 0, pos: [2.6, 1.6, 4.4], look: [0, 1.0, 0], fov: 44},
  {f: 210, pos: [0.8, 1.4, 3.4], look: [0, 1.0, 0], fov: 44, ease: LIN},
];
const BEES = (() => {
  const r = mulberry32(41);
  return Array.from({length: 46}).map(() => ({cx: (r() - 0.5) * 3, cy: 0.6 + r() * 1.6, cz: (r() - 0.5) * 2, rr: 0.3 + r() * 0.8, sp: (0.03 + r() * 0.05) * (r() > 0.5 ? 1 : -1), ph: r() * 6}));
})();
const MEADOW = (() => {
  const r = mulberry32(42);
  return Array.from({length: 120}).map(() => ({x: (r() - 0.5) * 12, z: 1.5 - r() * 10, s: 0.5 + r() * 0.3, c: r() > 0.5 ? '#f4d040' : '#f4f2ea'}));
})();
export const M4: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#b8d8f0" shadows={false} fog={['#d8e8f4', 15, 70]}>
        <CameraRig keys={CAM_4} />
        <SkyDome top="#5a98e0" horizon="#e8f2fa" sunDir={[0.4, 0.6, -0.6]} sunColor="#fffaf0" sunPower={10} radius={300} />
        <hemisphereLight args={['#f8fbff', '#5a7a3a', 1.1]} />
        <directionalLight position={[5, 10, 4]} intensity={1.9} color="#fff8e8" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#7aaa4a" roughness={1} />
        </mesh>
        {MEADOW.map((m, i) => (
          <Umbel key={i} p={[m.x, 0, m.z]} s={m.s} f={f} seed={i} c={m.c} />
        ))}
        <Hive p={[-1.3, 0, -0.6]} ry={0.3} />
        <Hive p={[0.2, 0, -1.2]} ry={0.1} c="#e8f0f4" />
        <Hive p={[1.6, 0, -0.9]} ry={-0.3} c="#f4e8e0" />
        {BEES.map((b, i) => {
          const a = b.ph + f * b.sp;
          return <Bee key={i} p={[b.cx + Math.cos(a) * b.rr, b.cy + 0.12 * Math.sin(f * 0.2 + i), b.cz + Math.sin(a) * b.rr]} ry={-a + (b.sp > 0 ? 0 : Math.PI)} s={0.28} f={f + i * 3} />;
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 5. 半年：森の地面。落ち葉がどんどん積もる ----------
const CAM_5: CamKey[] = [
  {f: 0, pos: [1.5, 1.1, 5.5], look: [0, 0.5, 0], fov: 46},
  {f: 240, pos: [-1.2, 1.3, 4.0], look: [0, 0.6, -0.5], fov: 46, ease: LIN},
];
const FOREST_TREES: TreeSpec[] = (() => {
  const r = mulberry32(51);
  return Array.from({length: 60}).map(() => ({x: (r() - 0.5) * 30, z: -2 - r() * 28, s: 3 + r() * 2.5, type: 'round' as const}));
})();
export const M5: React.FC = () => {
  const f = useCurrentFrame();
  const depth = interpolate(f, [0, 240], [0.06, 0.55]);
  return (
    <AbsoluteFill>
      <Stage bg="#c8b890" shadows={false} fog={['#d0c0a0', 10, 50]}>
        <CameraRig keys={CAM_5} />
        <hemisphereLight args={['#fff0d8', '#5a4a2a', 1.0]} />
        <directionalLight position={[4, 10, 3]} intensity={1.6} color="#ffe8c8" />
        <ambientLight intensity={0.3} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#5a4428" roughness={1} />
        </mesh>
        <Forest trees={FOREST_TREES} seed={3} />
        <LeafMound p={[0, 0, -1]} s={[9, depth * 0.9, 7]} c="#8a5428" />
        <LeafLitter n={3200} area={[-6, 6, -6, 3]} depth={depth} />
        <FallingLeaves f={f} n={50} area={[-5, 5, -5, 2]} top={5} speed={0.012} />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 6. 1年：落ち葉が森から道路・町へあふれだす ----------
const CAM_6: CamKey[] = [
  {f: 0, pos: [9, 6.5, 12], look: [0, 0.5, -2], fov: 46},
  {f: 210, pos: [6, 5.5, 10], look: [1, 0.6, -2], fov: 46, ease: LIN},
];
const TOWN_TREES: TreeSpec[] = (() => {
  const r = mulberry32(61);
  return Array.from({length: 60}).map(() => ({x: -10 - r() * 20, z: 8 - r() * 30, s: 3 + r() * 2.5, type: 'round' as const}));
})();
export const M6: React.FC = () => {
  const f = useCurrentFrame();
  // 葉の先頭が森（左）から右へ進む
  const front = interpolate(f, [0, 210], [-7, 3.5]);
  const heightAt = (x: number) => Math.max(0, Math.min(1, (front - x) / 5));
  return (
    <AbsoluteFill>
      <Stage bg="#c8d4e0" shadows={false} fog={['#d8e0e8', 25, 90]}>
        <CameraRig keys={CAM_6} />
        <SkyDome top="#7aa0d0" horizon="#e8eef4" sunDir={[-0.4, 0.5, -0.6]} sunColor="#fff4e0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#6a5a3a', 1.1]} />
        <directionalLight position={[-6, 12, 6]} intensity={1.8} color="#fff4e0" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#7a9a4a" roughness={1} />
        </mesh>
        {/* 道路（たてに走る） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1, 0.01, -4]}>
          <planeGeometry args={[3.5, 60]} />
          <meshStandardMaterial color="#5a5a5e" roughness={0.95} />
        </mesh>
        {Array.from({length: 12}).map((_, i) => (
          <Box key={i} p={[-1, 0.02, 10 - i * 4]} s={[0.12, 0.01, 1.6]} c="#f4f4f0" />
        ))}
        <Forest trees={TOWN_TREES} seed={6} />
        {/* 家なみ（道路の右） */}
        <House position={[4, 0, 1]} rotation={[0, -Math.PI / 2, 0]} wall="#f0ece0" roof="#5a6a8a" />
        <House position={[4, 0, -5]} rotation={[0, -Math.PI / 2, 0]} wall="#e8dcc8" roof="#8a4a3a" />
        <House position={[4.5, 0, -11]} rotation={[0, -Math.PI / 2, 0]} wall="#dfe4ea" roof="#4a5a4a" />
        {/* 落ち葉の波 */}
        <mesh position={[(front - 18) / 2 - 1, 0, -4]} scale={[Math.max(0.1, (front + 18) / 2), 1.6, 30]}>
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#9a5a28" roughness={1} />
        </mesh>
        <LeafLitter n={4000} area={[-14, 5, -16, 9]} depth={1.7} size={0.5} heightAt={heightAt} seed={9} />
        <FallingLeaves f={f} n={70} area={[-12, 2, -12, 6]} top={8} speed={0.01} seed={11} />
        {/* 車も埋もれていく */}
        <group position={[-1.5, 0, 3]}>
          <Box p={[0, 0.45, 0]} s={[1.6, 0.6, 3.4]} c="#d84a3a" r={0.4} />
          <Box p={[0, 0.95, -0.2]} s={[1.4, 0.5, 1.8]} c="#2a3a4a" r={0.2} />
        </group>
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 7. オチ：ある朝、玄関を開けると落ち葉の山 ----------
const CAM_7: CamKey[] = [
  {f: 0, pos: [1.4, 1.6, 3.6], look: [-0.1, 1.2, -1], fov: 44},
  {f: 116, pos: [1.1, 1.5, 3.1], look: [-0.1, 1.2, -1], fov: 44, ease: LIN},
  {f: 240, pos: [1.6, 1.45, 3.8], look: [-0.1, 1.1, -1], fov: 44, ease: LIN},
];
export const OPEN7 = 100;
export const M7: React.FC = () => {
  const f = useCurrentFrame();
  const open = sm((f - OPEN7) / 16);
  const spill = sm((f - OPEN7 - 6) / 50);
  const fall = f > OPEN7 + 20 ? sm((f - OPEN7 - 20) / 24) : 0;
  return (
    <AbsoluteFill>
      <Stage bg="#2a2420" shadows={false}>
        <CameraRig keys={CAM_7} />
        <hemisphereLight args={['#fff0e0', '#4a3a2a', 0.8]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0.5, 2.6, 1]} intensity={6} distance={6} color="#ffe8c8" />
        {/* 玄関の床と壁 */}
        <Box p={[0, -0.05, 0]} s={[6, 0.1, 6]} c="#8a7a68" r={0.6} />
        <Box p={[0, 0.06, 0.6]} s={[3, 0.12, 1.6]} c="#a89070" />
        {/* 壁（ドアの穴あき） */}
        <Box p={[-1.75, 1.4, -1.5]} s={[2.5, 2.8, 0.15]} c="#e8e0d0" />
        <Box p={[1.75, 1.4, -1.5]} s={[2.5, 2.8, 0.15]} c="#e8e0d0" />
        <Box p={[0, 2.55, -1.5]} s={[1.0, 0.5, 0.15]} c="#e8e0d0" />
        {/* 外：落ち葉の壁（すきまなく積もっている） */}
        <mesh position={[0, 1.15, -2.5]}>
          <boxGeometry args={[1.2, 2.3, 1.6]} />
          <meshStandardMaterial color="#9a5a28" roughness={1} />
        </mesh>
        <LeafLitter n={700} area={[-0.55, 0.55, -1.75, -1.62]} depth={2.3} size={0.32} seed={21} />
        <pointLight position={[0, 1.5, -2.2]} intensity={2} distance={3} color="#ffd8a8" />
        {/* ドア：ちょうつがいは左 */}
        <group position={[-0.5, 0, -1.45]} rotation={[0, open * 1.7, 0]}>
          <Box p={[0.5, 1.15, 0]} s={[1.0, 2.3, 0.06]} c="#6a4a32" r={0.5} />
          <Ball p={[0.88, 1.1, 0.06]} s={[0.04, 0.04, 0.04]} c="#d8c088" rough={0.3} metal={0.6} />
        </group>
        {/* 玄関へなだれこむ葉 */}
        {spill > 0 && <LeafMound p={[0, 0, -1.1 + spill * 0.5]} s={[0.8, 0.55 * spill, 0.9 * spill + 0.05]} c="#a8622a" />}
        <LeafLitter n={500} area={[-0.7, 0.7, -1.4, 0.2]} depth={0.5} size={0.3} seed={22} heightAt={(x, z) => (z < -1.4 + spill * 1.6 && spill > 0.02 ? spill * Math.max(0, 1 - Math.abs(x) * 0.8) : 0)} />
        {f > OPEN7 && <FallingLeaves f={f} n={30} area={[-0.6, 0.6, -1.4, -0.4]} top={2.2} speed={0.03} seed={23} />}
        {/* 靴と、ドアを開けた人 */}
        <Box p={[0.9, 0.17, 0.6]} s={[0.12, 0.08, 0.28]} c="#2a2a30" />
        <Box p={[1.05, 0.17, 0.6]} s={[0.12, 0.08, 0.28]} c="#2a2a30" />
        <Human position={[0.35, 0.12 - 0.04 * fall, -0.55 + 0.35 * fall]} rotation={[-0.15 * fall, Math.PI - 0.25, 0]} outfit={{shirt: '#5a7aa8', pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={f < OPEN7 + 18 ? pose({lSh: [0.9 * sm(f / 60), 0.2], lEl: 0.3, head: 0.05}) : shockPose(f * 0.3)} />
        <Sparks f={f} at={OPEN7 + 8} center={[0, 1.2, -1.3]} n={30} spread={10} size={0.03} radius={0.5} seed={5} />
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};
