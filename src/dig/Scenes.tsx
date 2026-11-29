import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {project} from '../lib/project';
import {Human, Outfit, pose} from '../three/Human';
import {Tower} from '../three/Landscape';
import {SpaceBackdrop, Stars} from '../three/Earth';
import {CutEarth, Debris, Derrick, Glow, HardHat, IronCrystals, IronSea, MagmaWall, Pod, RockFn, RockWall, Shaft, shaftPoint} from './Fx';
import {SCENES} from './script';
import {CalloutView, Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const col = (h: string) => new THREE.Color(h);
const spec = (id: string) => SCENES.find((s) => s.id === id)!;
const CO = (id: string, key: string) => spec(id).callouts!.find((c) => c.key === key)!;
const Callout: React.FC<{id: string; k: string; keys: CamKey[]; world: V3}> = ({id, k, keys, world}) => {
  const f = useCurrentFrame();
  const c = CO(id, k);
  const p = project(keys, f, world);
  return <CalloutView x={p.x} y={p.y} tag={c.tag} text={c.text} from={c.from} to={c.to} dx={c.dx} dy={c.dy} />;
};
// カプセルの位置に合わせてカメラを動かす（吹き出しの位置計算と同じキーを使う）
const track = (dur: number, podY: (f: number) => number, off: (f: number) => {pos: V3; look: V3; fov?: number}, step = 10): CamKey[] => {
  const keys: CamKey[] = [];
  for (let f = 0; f <= dur; f += step) {
    const y = podY(f);
    const o = off(f);
    keys.push({f, pos: [o.pos[0], y + o.pos[1], o.pos[2]], look: [o.look[0], y + o.look[1], o.look[2]], fov: o.fov ?? 45, ease: LIN});
  }
  return keys;
};
const SUIT: Outfit = {shirt: '#eceef2', pants: '#eceef2', skin: '#e3b08e', hair: '#2b211c', shoes: '#ff7a2a'};
const WORKER: Outfit = {shirt: '#ff8a2a', pants: '#3a4458', skin: '#d6a27f', hair: '#1c1714'};
const WORKER2: Outfit = {shirt: '#f0e04a', pants: '#2f3a4a', skin: '#e9b99a', hair: '#2b211c'};

// ---------- 0. 冒頭：断面の見える地球。中心が光り、カプセルが中心へ ----------
const R0 = 40;
const CAM_0: CamKey[] = [
  {f: 0, pos: [96, 62, 142], look: [4, -6, 0], fov: 46},
  {f: 66, pos: [70, 46, 104], look: [3, -4, 0], fov: 46, ease: LIN},
];
export const D0: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#03040c" shadows={false}>
        <CameraRig keys={CAM_0} shakes={[{from: 0, dur: 40, amp: 0.7}]} />
        <SpaceBackdrop radius={400} />
        <Stars radius={380} count={1800} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[120, 80, 140]} intensity={2.4} color="#fff4e0" />
        <CutEarth R={R0} f={f} pod={0.25 + 0.6 * sm(f / 66)} />
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 1. 東京の空き地：やぐらからカプセルを穴へおろす ----------
const BUILDINGS = (() => {
  const r = mulberry32(21);
  const out: {p: V3; w: number; d: number; h: number; c: string; s: number}[] = [];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = 34 + r() * 70;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > 20 && Math.abs(x) < 30) continue; // カメラの手前はあける
    out.push({p: [x, 0, z], w: 5 + r() * 7, d: 5 + r() * 7, h: 10 + r() * 38, c: ['#c9ced6', '#aab4c0', '#d8d2c8', '#8e98a6'][i % 4], s: i});
  }
  return out;
})();
const pod1Y = (f: number) => interpolate(f, [0, 40, 200], [9.5, 9.5, -5], {...clamp, easing: (t) => t * t * (3 - 2 * t)});
const CAM_1: CamKey[] = [
  {f: 0, pos: [16, 8, 26], look: [0, 13, 0], fov: 44},
  {f: 110, pos: [11, 6, 18], look: [0, 7.5, 0], fov: 44},
  {f: 210, pos: [6, 5.4, 10.5], look: [0, 0.6, 0], fov: 46},
];
export const D1: React.FC = () => {
  const f = useCurrentFrame();
  const py = pod1Y(f);
  const tip = py - 3.3;
  const digging = tip < 0.4 && tip > -2.5;
  return (
    <AbsoluteFill>
      <Stage bg="#a9cdee" shadows={false} fog={['#c6dcef', 90, 260]}>
        <CameraRig keys={CAM_1} shakes={digging ? [{from: 0, dur: 400, amp: 0.05}] : []} />
        <hemisphereLight args={['#e4f0ff', '#8a7a60', 1.1]} />
        <directionalLight position={[60, 80, 40]} intensity={2.2} color="#fff2dc" />
        <ambientLight intensity={0.2} />
        {/* 地面と空き地 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[600, 600]} />
          <meshStandardMaterial color="#8e9096" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#9a8466" roughness={1} />
        </mesh>
        {/* 穴と、まわりに盛られた土 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[1.5, 40]} />
          <meshBasicMaterial color="#0a0806" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <torusGeometry args={[2.0, 0.45, 8, 40]} />
          <meshStandardMaterial color="#6a5038" roughness={1} />
        </mesh>
        {/* 空き地のフェンス */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 20, 1, 0]}>
              <boxGeometry args={[0.1, 2, 40]} />
              <meshStandardMaterial color="#e8e8ea" roughness={0.8} />
            </mesh>
            <mesh position={[0, 1, s * -20]}>
              <boxGeometry args={[40, 2, 0.1]} />
              <meshStandardMaterial color="#e8e8ea" roughness={0.8} />
            </mesh>
          </group>
        ))}
        {/* 現場の小屋 */}
        <mesh position={[-12, 1.4, -9]}>
          <boxGeometry args={[6, 2.8, 3]} />
          <meshStandardMaterial color="#d8dde4" roughness={0.7} />
        </mesh>
        <Derrick h={16} base={7} />
        {/* ワイヤーとカプセル */}
        <mesh position={[0, (16.4 + py + 2.7) / 2, 0]}>
          <cylinderGeometry args={[0.04, 0.04, Math.max(0.1, 16.4 - (py + 2.7)), 6]} />
          <meshStandardMaterial color="#2a2a2e" />
        </mesh>
        <Pod p={[0, py, 0]} spin={f * 0.5} light={0} />
        {digging && <Debris f={f} at={[0, 0.2, 0]} color="#6a5038" count={50} spread={0.8} />}
        {/* 見守る作業員（ヘルメット付き） */}
        <Human position={[-5.2, 0, 4.2]} rotation={[0, 2.25, 0]} outfit={WORKER} p={pose({rSh: [1.25, 0.15], rEl: 0.12, head: 0.12 + 0.04 * Math.sin(f * 0.05)})} />
        <HardHat p={[-5.2, 1.77, 4.2]} />
        <Human position={[5.0, 0, 3.6]} rotation={[0, -2.2, 0]} outfit={WORKER2} p={pose({lSh: [0.5, 0.1], lEl: 1.4, rSh: [0.5, 0.1], rEl: 1.4, spine: 0.04 * Math.sin(f * 0.04)})} />
        <HardHat p={[5.0, 1.77, 3.6]} color="#ffffff" />
        {BUILDINGS.map((b) => (
          <Tower key={b.s} position={b.p} w={b.w} d={b.d} h={b.h} color={b.c} seed={b.s} />
        ))}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 地中の場面の共通 ----------
const Underground: React.FC<{bg: string; fog: [string, number, number]; keys: CamKey[]; shake?: number; children: React.ReactNode; amb?: string}> = ({bg, fog, keys, shake = 0.06, children, amb = '#7a7068'}) => (
  <Stage bg={bg} shadows={false} fog={fog}>
    <CameraRig keys={keys} shakes={[{from: 0, dur: 2000, amp: shake}]} />
    <hemisphereLight args={[amb, '#1a1210', 0.9]} />
    <ambientLight intensity={0.3} />
    <directionalLight position={[8, 12, 30]} intensity={1.5} color="#fff0e0" />
    {children}
  </Stage>
);
// 断面の上に出す、カプセルの周りの奥の闇（壁の外側の空間）
const Back: React.FC<{color: string}> = ({color}) => (
  <mesh position={[0, 0, -30]}>
    <planeGeometry args={[400, 600]} />
    <meshBasicMaterial color={color} />
  </mesh>
);

// ---------- 2. 12km：人類の最深記録（コラ超深度掘削坑） ----------
const KOLA_X = 5.2;
const KOLA_BOTTOM = -32;
const pod2Y = (f: number) => interpolate(f, [0, 130, 240], [2, -27, -36], clamp);
const KEYS_2 = track(240, pod2Y, () => ({pos: [2.2, 2.6, 33], look: [2.2, 1.4, 0], fov: 46}));
const crustFn: RockFn = (x, y, n) => {
  const band = Math.sin(y * 0.55 + n * 4 + x * 0.04) * 0.5 + 0.5;
  const deep = Math.max(0, Math.min(1, -y / 70));
  const c = col('#7d7468').lerp(col('#5a524a'), band * 0.6).lerp(col('#a89a88'), Math.max(0, n) * 0.6).lerp(col('#7a5a48'), deep * 0.5);
  return {c, g: deep * 0.05};
};
export const D2: React.FC = () => {
  const f = useCurrentFrame();
  const py = pod2Y(f);
  return (
    <AbsoluteFill>
      <Underground bg="#120e0c" fog={['#120e0c', 30, 90]} keys={KEYS_2}>
        <Back color="#120e0c" />
        <RockWall w={70} h={130} top={20} fn={crustFn} seed={3} />
        <Shaft top={30} bottom={py - 3.0} />
        {/* コラ超深度掘削坑：細い穴とさびた管、折れたドリル */}
        <mesh position={[KOLA_X, (20 + KOLA_BOTTOM) / 2, -0.15]}>
          <boxGeometry args={[0.36, 20 - KOLA_BOTTOM, 0.4]} />
          <meshStandardMaterial color="#0c0a08" roughness={1} />
        </mesh>
        <mesh position={[KOLA_X, (20 + KOLA_BOTTOM + 3) / 2, 0.06]}>
          <cylinderGeometry args={[0.09, 0.09, 20 - KOLA_BOTTOM - 3, 8]} />
          <meshStandardMaterial color="#8a5a3a" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh position={[KOLA_X, KOLA_BOTTOM + 1.2, 0.06]} rotation={[0, 0, 0.18]}>
          <coneGeometry args={[0.17, 0.8, 6]} />
          <meshStandardMaterial color="#5a5a60" metalness={0.6} roughness={0.4} />
        </mesh>
        <pointLight position={[KOLA_X, KOLA_BOTTOM + 1, 2]} intensity={14} distance={8} color="#ffb070" />
        <Glow p={[KOLA_X, KOLA_BOTTOM + 0.6, 0.3]} size={2.2} opacity={0.4} color="#ff9a50" depthTest />
        <Pod p={[0, py, 0]} spin={f * 0.6} heat={0.15} />
        <Debris f={f} at={[0, py - 3.3, 0]} color="#6a6058" count={50} />
      </Underground>
      <Callout id="d2_kola" k="kola" keys={KEYS_2} world={[KOLA_X, KOLA_BOTTOM + 0.4, 0.3]} />
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 3. 35km：地殻からマントルへ ----------
const MOHO = -46;
const pod3Y = (f: number) => 4 - 92 * (f / 200);
const KEYS_3 = track(200, pod3Y, (f) => ({pos: [-1.5 + f * 0.01, 2.6, 33], look: [0, 1.4, 0], fov: 46}));
const mohoFn: RockFn = (x, y, n) => {
  const b = MOHO + n * 5 + Math.sin(x * 0.15) * 1.5;
  if (y > b) {
    const band = Math.sin(y * 0.5 + n * 4) * 0.5 + 0.5;
    return {c: col('#7a6a5c').lerp(col('#584c44'), band * 0.6).lerp(col('#8a5a40'), Math.max(0, Math.min(1, (b + 14 - y) / 14)) * 0.7), g: Math.max(0, (b + 8 - y) / 8) * 0.15};
  }
  const deep = Math.max(0, Math.min(1, (b - y) / 40));
  const crack = Math.max(0, 1 - Math.abs(Math.sin(n * 12 + x * 0.2)) * 6);
  return {c: col('#3e4a30').lerp(col('#5a2416'), deep * 0.8 + 0.2), g: 0.2 + deep * 0.55 + crack * (0.4 + deep * 0.6), gc: col('#ff5a1a').lerp(col('#ffb04a'), crack * 0.6)};
};
export const D3: React.FC = () => {
  const f = useCurrentFrame();
  const py = pod3Y(f);
  const hot = sm((MOHO - (py - 3)) / 20);
  return (
    <AbsoluteFill>
      <Underground bg="#140a06" fog={['#1a0c06', 30, 90]} keys={KEYS_3}>
        <Back color="#140a06" />
        <RockWall w={70} h={160} top={20} fn={mohoFn} seed={5} />
        <Shaft top={30} bottom={py - 3.0} />
        <Pod p={[0, py, 0]} spin={f * 0.6} heat={0.2 + hot * 0.6} />
        <Debris f={f} at={[0, py - 3.3, 0]} color={hot > 0.5 ? '#5a2416' : '#6a6058'} hot={hot * 0.8} count={50} />
        <pointLight position={[0, MOHO - 20, 6]} intensity={400} distance={60} color="#ff5a1a" />
      </Underground>
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 4. 700km：ゆっくり流れる、赤く光る岩 ----------
const pod4Y = (f: number) => 2 - 50 * (f / 210);
const KEYS_4 = track(210, pod4Y, (f) => ({pos: [2.5 - f * 0.02, 2.6, 32 - f * 0.01], look: [0, 1.4, 0], fov: 48}));
const EMBERS = (() => {
  const r = mulberry32(31);
  return Array.from({length: 90}).map(() => ({x: (r() - 0.5) * 30, y: r() * 80, z: 0.5 + r() * 6, v: 0.04 + r() * 0.06, s: 0.04 + r() * 0.08}));
})();
export const D4: React.FC = () => {
  const f = useCurrentFrame();
  const py = pod4Y(f);
  return (
    <AbsoluteFill>
      <Underground bg="#2a0804" fog={['#3a0e06', 26, 80]} keys={KEYS_4} amb="#ff9a6a">
        <Back color="#2a0804" />
        <MagmaWall f={f} w={80} h={160} top={30} />
        <Shaft top={40} bottom={py - 3.0} tint="#ff9a6a" />
        <Pod p={[0, py, 0]} spin={f * 0.6} heat={0.9} window="#ffe0b0" />
        <Debris f={f} at={[0, py - 3.3, 0]} color="#8a2a12" hot={1.4} count={50} />
        {EMBERS.map((e, i) => {
          const y = py - 40 + ((e.y + f * e.v) % 80);
          return (
            <mesh key={i} position={[e.x, y, e.z]} scale={e.s}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#ffb060" toneMapped={false} />
            </mesh>
          );
        })}
        <pointLight position={[4, py, 6]} intensity={220} distance={40} color="#ff7a3a" />
      </Underground>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 5. 2,900km：溶けた鉄の海（外核）へ ----------
const SEA_Y = -58;
const SPLASH = 158;
const pod5Y = (f: number) => (f < SPLASH ? interpolate(f, [0, SPLASH], [-2, SEA_Y + 2.6], {easing: (t) => t * t * 0.55 + t * 0.45}) : SEA_Y + 2.6 - (f - SPLASH) * 0.09);
const CAM_5: CamKey[] = track(240, (f) => pod5Y(Math.min(f, SPLASH)), (f) => {
  const py = pod5Y(Math.min(f, SPLASH));
  return {pos: [8 + f * 0.09, Math.min(1.5 + f * 0.02, -5 - py), 22 + f * 0.17], look: [0, 1.6 - f * 0.02, 0], fov: 52};
}, 6);
const DRIPS = (() => {
  const r = mulberry32(51);
  return Array.from({length: 40}).map(() => ({x: (r() - 0.5) * 140, z: -40 + r() * 70, ph: r() * 60, s: 0.25 + r() * 0.4}));
})();
const SPRAY = (() => {
  const r = mulberry32(52);
  return Array.from({length: 80}).map(() => ({a: r() * Math.PI * 2, v: 0.12 + r() * 0.3, up: 0.5 + r() * 0.8, s: 0.2 + r() * 0.45}));
})();
export const D5: React.FC = () => {
  const f = useCurrentFrame();
  const py = pod5Y(f);
  const t = f - SPLASH;
  return (
    <AbsoluteFill>
      <Stage bg="#ff9440" shadows={false} fog={['#ff8a3a', 70, 420]}>
        <CameraRig keys={CAM_5} shakes={[{from: SPLASH, dur: 40, amp: 0.6}, {from: 0, dur: 2000, amp: 0.05}]} />
        <hemisphereLight args={['#ffc080', '#ff5a10', 0.9]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, SEA_Y + 30, 20]} intensity={3000} distance={200} color="#ffb060" />
        {/* マントルの底（天井）と、カプセルが抜けてきた穴 */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <ringGeometry args={[1.8, 600, 64, 1]} />
          <meshStandardMaterial color="#5a1a0c" emissive="#a02a08" emissiveIntensity={0.5} roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 4, 0]}>
          <cylinderGeometry args={[1.85, 1.85, 8, 32, 1, true]} />
          <meshStandardMaterial color="#3a1006" emissive="#ff5a10" emissiveIntensity={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* 天井からしたたる、溶けた岩 */}
        {DRIPS.map((d, i) => {
          const y = -((f * 0.6 + d.ph) % 60);
          return (
            <mesh key={i} position={[d.x, y, d.z]} scale={[d.s, d.s * 1.8, d.s]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#ffd080" toneMapped={false} />
            </mesh>
          );
        })}
        <IronSea f={f} y={SEA_Y} size={900} />
        {f < SPLASH + 40 && <Pod p={[0, py, 0]} spin={f * 0.6} heat={1} window="#ffe8c0" light={0.6} />}
        {t >= 0 && (
          <>
            {SPRAY.map((s, i) => {
              const tt = t * 0.9;
              const y = SEA_Y + 1 + s.up * tt - 0.02 * tt * tt;
              if (y < SEA_Y - 1) return null;
              return (
                <mesh key={i} position={[Math.cos(s.a) * s.v * tt * 1.4, y, Math.sin(s.a) * s.v * tt * 1.4]} scale={s.s}>
                  <sphereGeometry args={[1, 8, 6]} />
                  <meshBasicMaterial color="#fff0b0" toneMapped={false} />
                </mesh>
              );
            })}
            <mesh position={[0, SEA_Y + 3.2, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={1 + t * 0.35}>
              <torusGeometry args={[2, 0.35, 8, 48]} />
              <meshBasicMaterial color="#fff4c0" transparent opacity={Math.max(0, 1 - t / 60)} toneMapped={false} />
            </mesh>
            <Glow p={[0, SEA_Y + 3, 0]} size={30} opacity={Math.max(0, 0.9 - t / 50)} color="#fff0c0" />
          </>
        )}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 6. 5,150km：固体の鉄の結晶（内核）へ ----------
const pod6Y = (f: number) => interpolate(f, [0, 200, 240], [44, 3.6, 3.6], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 2.2)});
const CAM_6: CamKey[] = track(240, pod6Y, (f) => ({pos: [12 - f * 0.03, 6.5 + f * 0.006, 20 - f * 0.012], look: [0, 1.6, 0], fov: 50}), 6);
const AVOID_6: [number, number] = [12, 21];
const STREAKS = (() => {
  const r = mulberry32(61);
  return Array.from({length: 120}).map(() => ({x: (r() - 0.5) * 80, y: r() * 60, z: (r() - 0.5) * 60, v: 0.2 + r() * 0.4, l: 1 + r() * 3}));
})();
export const D6: React.FC = () => {
  const f = useCurrentFrame();
  const py = pod6Y(f);
  return (
    <AbsoluteFill>
      <Stage bg="#5a2008" shadows={false} fog={['#6a2a0c', 30, 150]}>
        <CameraRig keys={CAM_6} shakes={[{from: 0, dur: 2000, amp: 0.12}, {from: 196, dur: 30, amp: 0.5}]} />
        <hemisphereLight args={['#ff9a60', '#ffd890', 0.6]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 20, 10]} intensity={500} distance={120} color="#ffe0a0" />
        <IronCrystals y={0} clear={7} avoid={AVOID_6} />
        <pointLight position={[6, py + 2, 8]} intensity={120} distance={30} color="#ffe0b0" />
        {STREAKS.map((s, i) => {
          const x = ((s.x + f * s.v + 40) % 80) - 40;
          return (
            <mesh key={i} position={[x, s.y, s.z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, s.l, 4]} />
              <meshBasicMaterial color="#ffd890" transparent opacity={0.45} toneMapped={false} />
            </mesh>
          );
        })}
        <Pod p={[0, py, 0]} spin={f < 200 ? f * 0.6 : 120 + (f - 200) * 0.1} heat={1} window="#fff0c8" light={0} />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 7. 6,371km：中心。カプセルの中で体が浮く ----------
const FLOAT = 186;
const CAM_7: CamKey[] = [
  {f: 0, pos: [1.2, 1.9, 9.6], look: [0, 1.0, 0], fov: 44},
  {f: 180, pos: [-2.2, 2.0, 9.4], look: [0, 1.3, 0], fov: 44},
  {f: 215, pos: [-2.6, 2.6, 9.3], look: [0, 2.6, 0], fov: 45},
  {f: 270, pos: [-3.2, 3.0, 9.2], look: [0, 3.0, 0], fov: 46},
];
const ITEMS: {p: V3; s: V3; c: string; d: number}[] = [
  {p: [1.7, 0.95, -0.6], s: [0.09, 0.14, 0.09], c: '#e8e8e8', d: 0},
  {p: [1.95, 0.93, -0.3], s: [0.22, 0.02, 0.3], c: '#2a2e36', d: 8},
  {p: [1.5, 0.92, -0.2], s: [0.02, 0.02, 0.16], c: '#3a6ad0', d: 14},
  {p: [-1.8, 0.04, 0.6], s: [0.3, 0.08, 0.2], c: '#ff8a3a', d: 4},
];
export const D7: React.FC = () => {
  const f = useCurrentFrame();
  const fl = sm((f - FLOAT) / 70);
  const lift = 0.06 + 0.9 * fl + 0.04 * Math.sin(f * 0.08) * fl;
  const p = pose({
    lSh: [0.2 + 0.2 * fl, 0.12 + 1.0 * fl],
    rSh: [0.2 + 0.2 * fl, 0.12 + 1.0 * fl + 0.08 * Math.sin(f * 0.07) * fl],
    lEl: 0.15 + 0.3 * fl,
    rEl: 0.15 + 0.3 * fl,
    lKn: 0.02 + 0.45 * fl,
    rKn: 0.02 + 0.3 * fl,
    lHip: [0.25 * fl, 0.05],
    rHip: [0.1 * fl, 0.05],
    head: f < FLOAT ? 0.25 * sm((f - 20) / 30) - 0.25 * sm((f - 120) / 30) : -0.15 * fl,
  });
  const arrows = interpolate(f, [100, 112, 172, 182], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill>
      <Stage bg="#1a1c22" shadows={false}>
        <CameraRig keys={CAM_7} shakes={[{from: 0, dur: 2000, amp: 0.012}]} />
        <hemisphereLight args={['#fff0d8', '#4a4038', 0.8]} />
        <ambientLight intensity={0.25} />
        <pointLight position={[0, 5.5, 2]} intensity={60} distance={20} color="#ffffff" />
        <pointLight position={[0, 1.6, -5]} intensity={40} distance={14} color="#ffc070" />
        {/* カプセルの部屋：壁（内側）・床・天井 */}
        <mesh position={[0, 3.5, 0]}>
          <cylinderGeometry args={[12, 12, 7, 64, 1, true]} />
          <meshStandardMaterial color="#9aa0aa" metalness={0.5} roughness={0.45} side={THREE.BackSide} />
        </mesh>
        {Array.from({length: 16}).map((_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * 11.9, 3.5, Math.cos(a) * 11.9]} rotation={[0, a, 0]}>
              <boxGeometry args={[0.18, 7, 0.12]} />
              <meshStandardMaterial color="#5a606a" metalness={0.6} roughness={0.4} />
            </mesh>
          );
        })}
        {/* 外の光が入る丸窓（中心のまわりは真っ白に光る鉄） */}
        {[-0.9, -0.3, 0.3, 0.9, Math.PI - 0.6, Math.PI + 0.6].map((a, i) => (
          <group key={i} position={[Math.sin(a) * 11.88, 3.0, -Math.cos(a) * 11.88]} rotation={[0, -a, 0]}>
            <mesh>
              <circleGeometry args={[0.7, 32]} />
              <meshBasicMaterial color="#fff4d0" toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <torusGeometry args={[0.72, 0.08, 10, 32]} />
              <meshStandardMaterial color="#3a3e46" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[12, 48]} />
          <meshStandardMaterial color="#5a5e66" metalness={0.3} roughness={0.7} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 7, 0]}>
          <circleGeometry args={[12, 48]} />
          <meshStandardMaterial color="#7a7e86" roughness={0.7} />
        </mesh>
        {/* 計器の台と画面 */}
        <mesh position={[1.8, 0.45, -0.4]}>
          <boxGeometry args={[1.0, 0.9, 1.2]} />
          <meshStandardMaterial color="#4a4e56" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.4, -3.2]}>
          <boxGeometry args={[3.2, 1.4, 0.2]} />
          <meshStandardMaterial color="#2a2e36" />
        </mesh>
        <mesh position={[0, 1.4, -3.08]}>
          <planeGeometry args={[2.9, 1.15]} />
          <meshBasicMaterial color="#3aa0d8" toneMapped={false} />
        </mesh>
        {/* 体重計 */}
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.42, 0.06, 0.42]} />
          <meshStandardMaterial color="#e8eaee" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.062, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, 0.06]} />
          <meshBasicMaterial color="#9fe8a0" toneMapped={false} />
        </mesh>
        {/* 中心にいる人（耐熱スーツ） */}
        <group position={[0, lift, 0]} rotation={[0.12 * fl * Math.sin(f * 0.03), 0.25 * fl, -0.1 * fl]}>
          <Human outfit={SUIT} p={p} />
        </group>
        {/* 全方向から同じ力で引っぱられる（矢印） */}
        {arrows > 0 &&
          Array.from({length: 8}).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            const dir = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.9, 0.25).normalize();
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            const r0 = 1.25 + 0.08 * Math.sin(f * 0.3);
            return (
              <group key={i} position={[dir.x * r0, 1.05 + dir.y * r0, dir.z * r0]} quaternion={q} scale={arrows}>
                <mesh position={[0, 0.25, 0]}>
                  <cylinderGeometry args={[0.035, 0.035, 0.5, 8]} />
                  <meshBasicMaterial color="#7fd8ff" toneMapped={false} />
                </mesh>
                <mesh position={[0, 0.6, 0]}>
                  <coneGeometry args={[0.1, 0.22, 12]} />
                  <meshBasicMaterial color="#7fd8ff" toneMapped={false} />
                </mesh>
              </group>
            );
          })}
        {/* 浮きあがる小物 */}
        {ITEMS.map((it, i) => {
          const k = sm((f - FLOAT - it.d) / 80);
          return (
            <mesh key={i} position={[it.p[0], it.p[1] + k * (0.8 + i * 0.15), it.p[2]]} rotation={[k * (1 + i), k * 2, k * 0.7 * i]}>
              <boxGeometry args={it.s} />
              <meshStandardMaterial color={it.c} roughness={0.5} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 8. しめ：あなたの真下 6,371km ----------
const R8 = 40;
const CAM_8: CamKey[] = [
  {f: 0, pos: [30, 18, 48], look: [4, 2, 0], fov: 48},
  {f: 140, pos: [96, 66, 146], look: [4, 6, 0], fov: 46},
  {f: 210, pos: [92, 68, 152], look: [4, 7, 0], fov: 46, ease: LIN},
];
export const D8: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage bg="#03040c" shadows={false}>
        <CameraRig keys={CAM_8} />
        <SpaceBackdrop radius={400} />
        <Stars radius={380} count={1800} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[120, 80, 140]} intensity={2.4} color="#fff4e0" />
        <CutEarth R={R8} f={f} pod={1} />
      </Stage>
      <Callout id="d8_end" k="you" keys={CAM_8} world={shaftPoint(R8, 0)} />
      <Callout id="d8_end" k="core" keys={CAM_8} world={[0, 0, 0]} />
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

void useMemo;
