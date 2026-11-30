import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {Human, pose} from '../three/Human';
import {SkyDome, Tower, Mountains} from '../three/Landscape';
import {Car} from '../three/Props';
import {Glow} from '../dig/Fx';
import {Ball, Box} from '../hae/Fx';
import {Vignette} from '../jiten/Ui';
import {Snow, sm} from './Land';

const W = 1920, H = 1080;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;

// 消えるときの光の粒（その場で上へ）
const Motes: React.FC<{f: number; at: number; dur: number; area: [number, number, number, number]; top?: number; n?: number; seed?: number; color?: string; size?: number}> = ({f, at, dur, area, top = 10, n = 160, seed = 1, color = '#ffe8c0', size = 0.08}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), y: r() * top, t: at + r() * dur, up: 1 + r() * 2}));
  }, [n, seed, at, dur]);
  return (
    <>
      {items.map((it, i) => {
        const k = (f - it.t) / 30;
        if (k < 0 || k > 1) return null;
        return (
          <mesh key={i} position={[it.x, it.y + k * it.up * 2, it.z]} scale={size * (1 - k)}>
            <sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
};

// ---------- 都市（札幌のような街）：skyline=昼、vanish=消えていく、night=夜の窓が消えていく ----------
const CITY = (() => {
  const r = mulberry32(5);
  const out: {x: number; z: number; w: number; d: number; h: number; c: string; seed: number; t: number}[] = [];
  for (let gx = -6; gx <= 6; gx++)
    for (let gz = -9; gz <= 2; gz++) {
      if (gx === 0 || gz === -3) continue; // 大通り
      const h = 3 + r() * (Math.abs(gx) < 3 && gz > -7 ? 16 : 8);
      out.push({x: gx * 5.2 + (r() - 0.5), z: gz * 5.2 + (r() - 0.5), w: 2.6 + r() * 1.4, d: 2.6 + r() * 1.4, h, c: ['#c8ccd4', '#b8bcc6', '#d8d4cc', '#a8b0bc'][Math.floor(r() * 4)], seed: out.length, t: r()});
    }
  return out;
})();
// テレビ塔のような鉄塔
const TvTower: React.FC<{p: V3; k?: number}> = ({p, k = 1}) => (
  <group position={p} scale={[1, k, 1]}>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
      <mesh key={i} position={[x * 1.0, 9, z * 1.0]} rotation={[z * -0.1, 0, x * 0.1]}>
        <boxGeometry args={[0.25, 18.5, 0.25]} />
        <meshStandardMaterial color="#c8682a" />
      </mesh>
    ))}
    {Array.from({length: 8}).map((_, i) => (
      <Box key={i} p={[0, 2 + i * 2.2, 0]} s={[2.6 - i * 0.18, 0.15, 2.6 - i * 0.18]} c="#c8682a" />
    ))}
    <Box p={[0, 11, 0]} s={[2.2, 1.6, 2.2]} c="#e8e4dc" />
    <mesh position={[0, 21, 0]}>
      <cylinderGeometry args={[0.08, 0.15, 5, 6]} />
      <meshStandardMaterial color="#d8d8dc" />
    </mesh>
  </group>
);
export const CityShot: React.FC<{d: number; mode?: 'skyline' | 'vanish' | 'night' | 'decline'; vanishAt?: number}> = ({d, mode = 'skyline', vanishAt = 30}) => {
  const f = useCurrentFrame();
  const night = mode === 'night';
  const keys: CamKey[] = [
    {f: 0, pos: [-30, 22, 34], look: [0, 4, -12], fov: 44},
    {f: d, pos: [-18, 18, 28], look: [2, 4, -14], fov: 44, ease: LIN},
  ];
  const span = Math.max(30, d - vanishAt - 30);
  const goneK = (t: number) => (mode === 'vanish' ? sm((f - vanishAt - t * span) / 20) : 0);
  const darkK = (t: number) => (night ? sm((f - 40 - t * (d - 80)) / 10) : 0);
  const cars = useMemo(() => Array.from({length: 16}).map((_, i) => ({lane: i % 2, x0: (i * 13) % 60 - 30, sp: 0.06 + (i % 3) * 0.02})), []);
  return (
    <AbsoluteFill>
      <Stage bg={night ? '#060a16' : '#b8cce0'} shadows={false} fog={[night ? '#0a1020' : '#c8d8e8', 40, 200]} width={W} height={H}>
        <CameraRig keys={keys} />
        {night ? null : <SkyDome top="#5a88c8" horizon="#e0e8f0" sunDir={[0.4, 0.4, -0.6]} sunColor="#fff4e0" sunPower={8} radius={300} />}
        <hemisphereLight args={[night ? '#3a4a7a' : '#f4f8ff', '#4a4a50', night ? 0.35 : 1.0]} />
        <directionalLight position={[20, 30, 10]} intensity={night ? 0.2 : 1.8} />
        <ambientLight intensity={night ? 0.12 : 0.25} />
        <Mountains seed={31} radius={160} count={14} color={night ? '#141a28' : '#7a8a9a'} snow={!night} center={[0, 0, -40]} arc={[-1.3, 1.3]} height={30} />
        <Box p={[0, -0.05, -12]} s={[200, 0.1, 200]} c={night ? '#1a1c22' : '#8a8a8e'} r={0.95} />
        {/* 大通公園（緑の帯） */}
        <Box p={[0, 0.02, -15.6]} s={[70, 0.04, 3.6]} c={night ? '#14201a' : '#5a8a4a'} />
        <TvTower p={[-26, 0, -15.6]} k={1 - goneK(0.05)} />
        {CITY.map((b, i) => {
          const g = goneK(b.t);
          if (g > 0.98) return null;
          const lit = night ? 1 - darkK(b.t) : 0;
          return (
            <group key={i}>
              <Tower position={[b.x, 0, b.z]} w={b.w} d={b.d} h={b.h * (1 - g)} color={night ? '#2a2e3a' : b.c} seed={b.seed} />
              {night && lit > 0.02 && (
                <mesh position={[b.x, b.h / 2, b.z + b.d / 2 + 0.02]}>
                  <planeGeometry args={[b.w * 0.8, b.h * 0.85]} />
                  <meshBasicMaterial color="#ffd890" transparent opacity={0.55 * lit} toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        })}
        {night && <pointLight position={[0, 10, 0]} intensity={30 * (1 - sm((f - 40) / (d - 60)))} distance={60} color="#ffc880" />}
        {/* 車 */}
        {mode !== 'vanish' &&
          cars.map((c, i) => {
            const x = ((c.x0 + f * c.sp * (c.lane ? 1 : -1) + 90) % 60) - 30;
            return <Car key={i} position={[x, 0, -15.6 + (c.lane ? 2.4 : -2.4)]} rotation={[0, c.lane ? Math.PI / 2 : -Math.PI / 2, 0]} color={['#e8e8ec', '#c83a2a', '#2a3a5a', '#8a8a90'][i % 4]} scale={0.8} />;
          })}
        {mode === 'vanish' && <Motes f={f} at={vanishAt} dur={span} area={[-34, 34, -48, 12]} top={14} n={400} size={0.18} />}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 流氷の海 ----------
export const DriftIceShot: React.FC<{d: number; shore?: boolean; seal?: boolean}> = ({d, shore = true}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-6, 4, 14], look: [0, 0.5, -10], fov: 44},
    {f: d, pos: [4, 3.4, 12], look: [0, 0.5, -10], fov: 44, ease: LIN},
  ];
  const floes = useMemo(() => {
    const r = mulberry32(7);
    return Array.from({length: 110}).map(() => ({x: (r() - 0.5) * 70, z: 8 - r() * 90, s: 1 + r() * 4, ry: r() * 6, h: 0.15 + r() * 0.25, seg: 5 + Math.floor(r() * 4)}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d4e4" shadows={false} fog={['#d8e0ea', 25, 140]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#7a98c0" horizon="#f0e8e0" sunDir={[-0.4, 0.1, -1]} sunColor="#ffe8c8" sunPower={12} radius={300} />
        <hemisphereLight args={['#f0f4ff', '#3a4a5a', 1.0]} />
        <directionalLight position={[-20, 8, -30]} intensity={1.6} color="#ffe8d0" />
        <ambientLight intensity={0.35} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[600, 600]} />
          <meshStandardMaterial color="#1e3a52" roughness={0.15} metalness={0.5} />
        </mesh>
        {floes.map((fl, i) => (
          <mesh key={i} position={[fl.x + Math.sin(f * 0.004 + i) * 0.3 + f * 0.004, fl.h / 2 - 0.05 + 0.03 * Math.sin(f * 0.05 + i), fl.z]} rotation={[0, fl.ry + f * 0.0005, 0]} scale={[fl.s, 1, fl.s * 0.8]}>
            <cylinderGeometry args={[1, 1.05, fl.h, fl.seg]} />
            <meshStandardMaterial color="#eef4fa" roughness={0.6} flatShading />
          </mesh>
        ))}
        {shore && (
          <group>
            <mesh position={[0, -2, 30]} scale={[60, 4, 10]}>
              <sphereGeometry args={[1, 24, 12]} />
              <meshStandardMaterial color="#e8eef4" roughness={0.9} />
            </mesh>
          </group>
        )}
        {/* 海霧 */}
        {Array.from({length: 14}).map((_, i) => {
          const r = mulberry32(i + 90);
          return <Ball key={i} p={[((r() - 0.5) * 80 + f * 0.02) % 80, 1.5 + r() * 2, -20 - r() * 40]} s={[12, 1.2, 4]} c="#f4f6fa" opacity={0.18} rough={1} />;
        })}
        <Glow p={[-60, 10, -200]} size={60} opacity={0.5} color="#ffe0b0" />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 雪の中の基地（トラック・建物・レーダー）：vanish で消えていく ----------
export const BaseShot: React.FC<{d: number; vanishAt?: number}> = ({d, vanishAt}) => {
  const spanV = Math.max(90, d - (vanishAt ?? 0) - 80);
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-16, 7, 22], look: [0, 2, -4], fov: 44},
    {f: d, pos: [-3, 5.2, 16], look: [2, 2, -4], fov: 38, ease: LIN},
  ];
  const g = (t: number) => (vanishAt === undefined ? 0 : sm((f - vanishAt - t * spanV) / 18));
  const radarRot = f * 0.03;
  return (
    <AbsoluteFill>
      <Stage bg="#c8d4e4" shadows={false} fog={['#d8e0ea', 25, 160]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#8aa0c0" horizon="#eef2f6" sunDir={[0.3, 0.3, -0.7]} sunColor="#fffaf0" sunPower={6} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#7a8a9a', 1.0]} />
        <directionalLight position={[10, 20, 10]} intensity={1.5} />
        <ambientLight intensity={0.3} />
        <Mountains seed={41} radius={160} count={14} color="#c8d0dc" snow center={[0, 0, -30]} arc={[-1.3, 1.3]} height={35} />
        <Box p={[0, -0.05, 0]} s={[200, 0.1, 200]} c="#eef2f6" r={0.9} />
        {/* 建物（かまぼこ型の倉庫） */}
        {[[-8, -8], [0, -10], [8, -8]].map(([x, z], i) => {
          const k = 1 - g(i * 0.2);
          return k > 0.02 ? (
            <mesh key={i} position={[x, 0, z]} rotation={[Math.PI / 2, 0, Math.PI / 2]} scale={[1, 1, k]}>
              <cylinderGeometry args={[3, 3, 8, 24, 1, false, 0, Math.PI]} />
              <meshStandardMaterial color="#6a7a5a" roughness={0.8} side={THREE.DoubleSide} />
            </mesh>
          ) : null;
        })}
        {/* トラックの列 */}
        {Array.from({length: 6}).map((_, i) => {
          const k = 1 - g(0.3 + i * 0.08);
          return k > 0.02 ? (
            <group key={i} position={[-10 + i * 4, 0, 2]} scale={k}>
              <Box p={[0, 1.1, 0]} s={[2.2, 1.6, 4.6]} c="#5a6a4a" r={0.8} />
              <Box p={[0, 1.0, 2.6]} s={[2.0, 1.4, 1.4]} c="#4a5a3a" r={0.8} />
              {[[-1, 1.8], [1, 1.8], [-1, -1.2], [1, -1.2]].map(([x, z], k2) => (
                <mesh key={k2} position={[x * 1.05, 0.45, z]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.45, 0.45, 0.3, 14]} />
                  <meshStandardMaterial color="#1c1c1e" />
                </mesh>
              ))}
            </group>
          ) : null;
        })}
        {/* レーダー（丸いドームと、回るアンテナ） */}
        {(() => {
          const k = 1 - g(0.85);
          return k > 0.02 ? (
            <group position={[14, 0, -14]} scale={k}>
              <Box p={[0, 3, 0]} s={[3, 6, 3]} c="#d8dce0" />
              <Ball p={[0, 7.4, 0]} s={[2.4, 2.4, 2.4]} c="#f4f6f8" />
              <group position={[-6, 6, 4]} rotation={[0, radarRot, 0]}>
                <Box p={[0, 0, 0]} s={[4, 1.2, 0.2]} c="#c8ccd0" />
              </group>
              <Box p={[-6, 3, 4]} s={[0.4, 6, 0.4]} c="#a8acb0" />
            </group>
          ) : null;
        })()}
        <Snow f={f} n={250} area={[-25, 25, -20, 20]} top={14} speed={0.04} wind={0.03} size={0.05} />
        {vanishAt !== undefined && <Motes f={f} at={vanishAt} dur={spanV} area={[-14, 18, -16, 6]} top={8} n={300} size={0.14} />}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 北海道があった場所：海が巨大な穴へ流れ込む ----------
const VOID_R = 26;
export const VoidShot: React.FC<{d: number; phase?: 'open' | 'pour'}> = ({d, phase = 'pour'}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = phase === 'open'
    ? [
        {f: 0, pos: [0, 60, 70], look: [0, -5, 0], fov: 46},
        {f: d, pos: [10, 50, 60], look: [0, -8, 0], fov: 46, ease: LIN},
      ]
    : [
        {f: 0, pos: [-40, 14, 46], look: [0, -8, 0], fov: 46},
        {f: d, pos: [-30, 10, 40], look: [0, -10, 0], fov: 46, ease: LIN},
      ];
  // 外側の海（真ん中に穴のあいた円盤）
  const sea = useMemo(() => new THREE.RingGeometry(VOID_R, 400, 96, 8).rotateX(-Math.PI / 2), []);
  const fallTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const g = c.getContext('2d')!;
    for (let x = 0; x < 64; x++) {
      const v = 150 + Math.random() * 105;
      g.fillStyle = `rgba(${v * 0.75},${v * 0.88},${v},${0.5 + Math.random() * 0.5})`;
      g.fillRect(x, 0, 1, 256);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 1);
    return t;
  }, []);
  fallTex.offset.y = (f * 0.03) % 1;
  const open = phase === 'open' ? sm(f / 60) : 1;
  return (
    <AbsoluteFill>
      <Stage bg="#5a6a7a" shadows={false} fog={['#6a7888', 60, 260]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#3a4658" horizon="#8a96a4" sunDir={[0.3, 0.3, -0.7]} sunColor="#c8d0d8" sunPower={3} radius={400} />
        <hemisphereLight args={['#c8d4e0', '#2a3038', 1.0]} />
        <directionalLight position={[30, 40, 20]} intensity={1.4} />
        <ambientLight intensity={0.3} />
        <mesh geometry={sea}>
          <meshStandardMaterial color="#2a4458" roughness={0.25} metalness={0.4} />
        </mesh>
        {/* 穴の中（深い闇） */}
        <mesh position={[0, -40, 0]}>
          <cylinderGeometry args={[VOID_R * open, VOID_R * 0.6 * open, 80, 96, 1, true]} />
          <meshStandardMaterial color="#0a0e14" side={THREE.BackSide} roughness={1} />
        </mesh>
        <mesh position={[0, -79, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[VOID_R * 0.6, 48]} />
          <meshBasicMaterial color="#020306" />
        </mesh>
        {/* 落ちこむ滝（ふちをぐるりと） */}
        {open > 0.3 && (
          <mesh position={[0, -18, 0]}>
            <cylinderGeometry args={[VOID_R - 0.2, VOID_R - 4, 36, 128, 1, true]} />
            <meshStandardMaterial map={fallTex} transparent opacity={0.9 * sm((open - 0.3) * 3)} side={THREE.DoubleSide} depthWrite={false} roughness={0.3} />
          </mesh>
        )}
        {/* ふちの白いしぶき */}
        {Array.from({length: 90}).map((_, i) => {
          const a = (i / 90) * Math.PI * 2;
          const t = ((f * 0.02 + i * 0.37) % 1);
          return <Ball key={i} p={[Math.cos(a) * (VOID_R + 0.5), 0.5 + t * 4, Math.sin(a) * (VOID_R + 0.5)]} s={[1.5 + t * 2, 1 + t, 1.5 + t * 2]} c="#f0f4f8" opacity={0.55 * (1 - t) * open} rough={1} seg={[8, 6]} />;
        })}
        {/* 中心へ向かう流れの筋 */}
        {Array.from({length: 120}).map((_, i) => {
          const r0 = mulberry32(i + 500);
          const a = r0() * Math.PI * 2 + f * 0.002;
          const t = ((f * 0.008 + r0()) % 1);
          const rr = VOID_R + 60 * (1 - t);
          return (
            <mesh key={'s' + i} position={[Math.cos(a) * rr, 0.08, Math.sin(a) * rr]} rotation={[-Math.PI / 2, 0, -a]} scale={[6, 0.4, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial color="#c8dce8" transparent opacity={0.45 * Math.sin(t * Math.PI) * open} />
            </mesh>
          );
        })}
        {/* 霧 */}
        {Array.from({length: 12}).map((_, i) => {
          const a = (i / 12) * Math.PI * 2 + f * 0.001;
          return <Ball key={'m' + i} p={[Math.cos(a) * VOID_R, -2, Math.sin(a) * VOID_R]} s={[10, 6, 10]} c="#dfe6ee" opacity={0.2 * open} rough={1} />;
        })}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 青函トンネル：行き止まりの水、止まった列車 ----------
export const TunnelShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.8, 2.2, 8], look: [0, 2, -30], fov: 50},
    {f: d, pos: [0.3, 1.9, -2], look: [0, 1.8, -30], fov: 42, ease: LIN},
  ];
  const warn = 0.5 + 0.5 * Math.sin(f * 0.25);
  return (
    <AbsoluteFill>
      <Stage bg="#08090c" shadows={false} fog={['#0c0e12', 10, 60]} width={W} height={H}>
        <CameraRig keys={keys} />
        <ambientLight intensity={0.15} />
        <hemisphereLight args={['#8aa0c0', '#1a1a1e', 0.5]} />
        {/* トンネルの筒 */}
        <mesh position={[0, 2.5, -30]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[4.5, 4.5, 90, 32, 1, true]} />
          <meshStandardMaterial color="#5a5a5e" side={THREE.BackSide} roughness={0.95} />
        </mesh>
        <Box p={[0, -1.5, -30]} s={[8, 0.2, 90]} c="#3a3a3e" />
        {/* レール */}
        {[-0.75, 0.75].map((x, i) => (
          <Box key={i} p={[x, -1.3, -30]} s={[0.1, 0.12, 90]} c="#a8a8ac" r={0.3} />
        ))}
        {/* 照明（等間隔） */}
        {Array.from({length: 14}).map((_, i) => (
          <group key={i}>
            <Box p={[-3.6, 3.5, 10 - i * 6]} s={[0.15, 0.15, 1.2]} c="#fff4d8" e="#ffe8b0" ei={1.5} />
            <pointLight position={[-3.2, 3.4, 10 - i * 6]} intensity={2} distance={6} color="#ffe8c0" />
          </group>
        ))}
        {/* 赤い警告灯 */}
        <pointLight position={[0, 4, -40]} intensity={20 * warn} distance={30} color="#ff3a2a" />
        {/* 奥：流れこんだ水の壁 */}
        <mesh position={[0, 1.5, -58]}>
          <planeGeometry args={[10, 8]} />
          <meshStandardMaterial color="#2a4a5a" roughness={0.2} metalness={0.4} />
        </mesh>
        <mesh position={[0, -1.2, -50]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 16]} />
          <meshStandardMaterial color="#2a4a5a" roughness={0.1} metalness={0.5} transparent opacity={0.85} />
        </mesh>
        {/* 止まった列車（緑の帯の新幹線のような形） */}
        <group position={[0, -1.2, -26]}>
          <Box p={[0, 1.6, 0]} s={[3.2, 3, 22]} c="#f0f0ec" r={0.4} />
          <Box p={[0, 1.3, 0]} s={[3.22, 0.35, 22]} c="#2a8a5a" r={0.4} />
          <mesh position={[0, 1.4, 12.2]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]}>
            <coneGeometry args={[1.6, 3, 16]} />
            <meshStandardMaterial color="#f0f0ec" roughness={0.4} />
          </mesh>
          <Box p={[0, 2.4, 11.2]} s={[2.4, 0.6, 0.1]} c="#1a2a3a" />
          {[-0.9, 0.9].map((x, i) => (
            <Ball key={i} p={[x, 0.9, 13.2]} s={[0.15, 0.1, 0.05]} c="#fff4d8" e="#fff4d8" ei={2} />
          ))}
        </group>
      </Stage>
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 空港：止まった飛行機（出発案内板と合わせて使う） ----------
export const AirportShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-20, 6, 26], look: [0, 3, 0], fov: 44},
    {f: d, pos: [-5, 4.5, 18], look: [2, 3, 0], fov: 38, ease: LIN},
  ];
  const Plane: React.FC<{p: V3; ry: number}> = ({p, ry}) => (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 2.2, 0]}>
        <cylinderGeometry args={[1.2, 1.2, 18, 16]} />
        <meshStandardMaterial color="#f4f6f8" roughness={0.4} />
      </mesh>
      <Ball p={[0, 2.2, 9]} s={[1.2, 1.2, 1.6]} c="#f4f6f8" />
      <Box p={[0, 2.0, 0]} s={[20, 0.25, 3]} c="#e8ecf0" />
      <Box p={[0, 4.6, -8]} s={[0.25, 4, 2.4]} c="#c83a3a" />
      <Box p={[0, 2.5, -8.2]} s={[7, 0.2, 1.6]} c="#e8ecf0" />
      {[-4, 4].map((x, i) => (
        <mesh key={i} position={[x, 1.3, 1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 2.4, 14]} />
          <meshStandardMaterial color="#c8ccd0" />
        </mesh>
      ))}
    </group>
  );
  return (
    <AbsoluteFill>
      <Stage bg="#8a9aac" shadows={false} fog={['#9aa8b8', 40, 200]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#5a6a7e" horizon="#c0c8d0" sunDir={[0.3, 0.3, -0.7]} sunColor="#e8ecf0" sunPower={3} radius={300} />
        <hemisphereLight args={['#e8eef4', '#4a4a50', 1.0]} />
        <directionalLight position={[20, 30, 10]} intensity={1.3} />
        <ambientLight intensity={0.3} />
        <Box p={[0, -0.05, 0]} s={[300, 0.1, 300]} c="#6a6e74" r={0.9} />
        {Array.from({length: 12}).map((_, i) => (
          <Box key={i} p={[-30 + i * 6, 0.01, 10]} s={[3, 0.02, 0.3]} c="#f0e8a0" />
        ))}
        <Plane p={[-6, 0, -4]} ry={0.6} />
        <Plane p={[14, 0, -10]} ry={0.4} />
        {/* ターミナル */}
        <Box p={[0, 4, -26]} s={[70, 8, 8]} c="#c8d0d8" />
        <Box p={[0, 6, -21.9]} s={[70, 2.6, 0.1]} c="#3a5a7a" r={0.1} />
        {/* 雨 */}
        {Array.from({length: 200}).map((_, i) => {
          const r = mulberry32(i + 10);
          const y = 14 - ((r() * 14 + f * 0.5) % 14);
          return (
            <mesh key={i} position={[(r() - 0.5) * 60, y, 20 - r() * 40]}>
              <boxGeometry args={[0.02, 0.5, 0.02]} />
              <meshBasicMaterial color="#c8d4e0" transparent opacity={0.5} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 夜の住宅街：窓の明かりがひとつずつ消える ----------
export const NightStreetShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-9, 3.4, 24], look: [0, 2.4, -2], fov: 44},
    {f: d, pos: [5, 2.7, 15], look: [0, 2.4, -2], fov: 40, ease: LIN},
  ];
  const houses = useMemo(() => {
    const r = mulberry32(3);
    return Array.from({length: 12}).map((_, i) => ({x: (i % 6) * 5.5 - 14 + (i < 6 ? 0 : 2.7), z: i < 6 ? -6 : -16, w: 4, h: 3.5 + r() * 2, side: 1, t: r(), c: ['#d8d0c4', '#c8ccd4', '#e0d8c8'][i % 3]}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#060a16" shadows={false} fog={['#0a1020', 15, 60]} width={W} height={H}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#4a5a8a', '#0a0a10', 0.35]} />
        <ambientLight intensity={0.12} />
        <Box p={[0, -0.05, 0]} s={[100, 0.1, 100]} c="#2a2a30" />
        <Box p={[0, 0.0, -1]} s={[100, 0.02, 5]} c="#3a3a40" />
        {/* 雪の積もった道の端 */}
        {[-3.4, 1.4].map((z, i) => (
          <Box key={i} p={[0, 0.15, z]} s={[100, 0.3, 0.8]} c="#c8d0dc" />
        ))}
        {houses.map((hh, i) => {
          const lit = 1 - sm((f - 30 - hh.t * (d - 80)) / 8);
          return (
            <group key={i} position={[hh.x, 0, hh.z]}>
              <Box p={[0, hh.h / 2, 0]} s={[hh.w, hh.h, 4]} c={hh.c} />
              <mesh position={[0, hh.h + 0.8, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[3.4, 1.6, 4]} />
                <meshStandardMaterial color="#eef2f6" />
              </mesh>
              {[-0.9, 0.9].map((x, k) => (
                <mesh key={k} position={[x, hh.h * 0.6, hh.side * 2.02]} rotation={[0, hh.side > 0 ? 0 : Math.PI, 0]}>
                  <planeGeometry args={[1, 0.9]} />
                  <meshBasicMaterial color={lit > 0.05 ? '#ffd890' : '#1a1c24'} transparent opacity={0.3 + 0.7 * lit} toneMapped={false} />
                </mesh>
              ))}
              {lit > 0.05 && <pointLight position={[0, hh.h * 0.6, hh.side * 2.6]} intensity={2 * lit} distance={5} color="#ffd890" />}
            </group>
          );
        })}
        {/* 街灯 */}
        {[-8, 0, 8].map((x, i) => {
          const lit = 1 - sm((f - (d - 40)) / 10);
          return (
            <group key={i} position={[x, 0, 1.2]}>
              <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[0.06, 0.08, 4, 8]} />
                <meshStandardMaterial color="#2a2a30" />
              </mesh>
              <Ball p={[0, 4.05, 0]} s={[0.2, 0.12, 0.2]} c="#fff4d8" e="#fff4d8" ei={2 * lit} />
              <pointLight position={[0, 3.8, 0]} intensity={6 * lit} distance={8} color="#ffe0b0" />
            </group>
          );
        })}
        {/* 公園のブランコ（ゆれが止まっていく） */}
        <group position={[9, 0, -1]}>
          {[-0.8, 0.8].map((x, i) => (
            <Box key={i} p={[x, 1.2, 0]} s={[0.08, 2.4, 0.08]} c="#8a8a90" />
          ))}
          <Box p={[0, 2.4, 0]} s={[1.8, 0.08, 0.08]} c="#8a8a90" />
          <group position={[0, 2.4, 0]} rotation={[0.35 * Math.sin(f * 0.08) * (1 - sm(f / d)), 0, 0]}>
            <Box p={[-0.25, -0.8, 0]} s={[0.02, 1.6, 0.02]} c="#5a5a60" />
            <Box p={[0.25, -0.8, 0]} s={[0.02, 1.6, 0.02]} c="#5a5a60" />
            <Box p={[0, -1.6, 0]} s={[0.6, 0.05, 0.25]} c="#c83a2a" />
          </group>
        </group>
        <Snow f={f} n={220} area={[-15, 15, -8, 12]} top={10} speed={0.03} wind={0.01} size={0.035} />
      </Stage>
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

export {fbm3, Human, pose, interpolate, clamp};
