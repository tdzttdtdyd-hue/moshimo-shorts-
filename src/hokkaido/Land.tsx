import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {Human, Outfit, walkPose, pose} from '../three/Human';
import {Mountains, SkyDome, Tower} from '../three/Landscape';
import {Car} from '../three/Props';
import {Boat} from '../umi/Fx';
import {Glow} from '../dig/Fx';
import {Ball, Box} from '../hae/Fx';
import {Cow} from '../hae/Fx';
import {Vignette} from '../jiten/Ui';

export const W = 1920, H = 1080;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
export const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const col = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));

// ---------- 雪（降る粒） ----------
export const Snow: React.FC<{f: number; n?: number; area?: [number, number, number, number]; top?: number; speed?: number; wind?: number; seed?: number; size?: number}> = ({f, n = 300, area = [-15, 15, -20, 8], top = 10, speed = 0.04, wind = 0.02, seed = 1, size = 0.035}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), y0: r() * top, sp: 0.6 + r() * 0.8, ph: r() * 6}));
  }, [n, seed, top]);
  return (
    <>
      {items.map((it, i) => {
        const y = top - ((it.y0 + f * speed * it.sp) % top);
        const x = it.x + ((f * wind * it.sp) % 30) + Math.sin(f * 0.04 + it.ph) * 0.3;
        return (
          <mesh key={i} position={[x > area[1] ? x - (area[1] - area[0]) : x, y, it.z]} scale={size}>
            <sphereGeometry args={[1, 5, 4]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
          </mesh>
        );
      })}
    </>
  );
};

// ---------- 丘の大地（パッチワークの畑） ----------
// season：summer=緑と黄の畑、snow=雪原、lavender=手前にラベンダーの列
type Season = 'summer' | 'snow' | 'gold';
export const Hills: React.FC<{season?: Season; size?: number; lavender?: boolean; seed?: number}> = ({season = 'summer', size = 400, lavender = false, seed = 3}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 220, 220).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const PAL = season === 'gold' ? ['#c8a040', '#d8b84a', '#7a9a3a', '#a88a3a', '#6a8a3a'] : ['#6aa040', '#8ab84a', '#c8c060', '#5a8a3a', '#a8a050', '#7a6a40'];
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const hgt = fbm3(x * 0.012, 0, z * 0.012, seed, 4) * 7 + Math.max(0, -z - 60) * 0.06;
      p.setY(i, hgt);
      if (season === 'snow') {
        c.set('#eef2f8').multiplyScalar(0.9 + 0.1 * fbm3(x * 0.1, 1, z * 0.1, 2, 2));
      } else {
        // 畑の区画：ゆがんだ格子
        const u = Math.floor((x + 8 * Math.sin(z * 0.02)) / 18), v = Math.floor((z + 6 * Math.sin(x * 0.03)) / 12);
        const h = Math.abs(Math.sin(u * 12.9898 + v * 78.233) * 43758.5453) % 1;
        c.set(PAL[Math.floor(h * PAL.length)]);
        // 畝のすじ
        const stripe = 0.92 + 0.08 * Math.sin((x * (h > 0.5 ? 1 : 0) + z * (h > 0.5 ? 0 : 1)) * 2.2);
        c.multiplyScalar(stripe);
        if (lavender && z > -8 && z < 30 && Math.abs(x) < 40) {
          const row = Math.sin(x * 2.6);
          c.copy(row > 0 ? new THREE.Color('#8a5ac8') : new THREE.Color('#4a7a3a'));
        }
      }
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [season, size, lavender, seed]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  );
};
const hillY = (x: number, z: number, seed = 3) => fbm3(x * 0.012, 0, z * 0.012, seed, 4) * 7 + Math.max(0, -z - 60) * 0.06;

// 一本木と、赤い屋根の家
const LoneTree: React.FC<{p: V3; s?: number; snow?: boolean}> = ({p, s = 1, snow}) => (
  <group position={p} scale={s}>
    <mesh position={[0, 1.6, 0]}>
      <cylinderGeometry args={[0.14, 0.22, 3.2, 7]} />
      <meshStandardMaterial color="#4a3428" roughness={1} />
    </mesh>
    <Ball p={[0, 4.2, 0]} s={[1.9, 1.6, 1.9]} c={snow ? '#e8eef4' : '#3a6a2a'} rough={1} seg={[12, 10]} />
    <Ball p={[0.8, 3.6, 0.4]} s={[1.1, 1.0, 1.1]} c={snow ? '#dfe6ee' : '#42742e'} rough={1} seg={[10, 8]} />
  </group>
);
export const FarmHouse: React.FC<{p: V3; ry?: number; s?: number; roof?: string; snow?: boolean}> = ({p, ry = 0, s = 1, roof = '#b83a2a', snow}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <Box p={[0, 1.2, 0]} s={[4, 2.4, 3]} c="#f0ece0" />
    <mesh position={[0, 3.0, 0]} rotation={[0, 0, 0]}>
      <cylinderGeometry args={[0.01, 2.6, 1.4, 4, 1]} />
      <meshStandardMaterial color={snow ? '#f4f6fa' : roof} roughness={0.7} />
    </mesh>
    {/* サイロ */}
    <mesh position={[3, 2, 0]}>
      <cylinderGeometry args={[0.8, 0.8, 4, 16]} />
      <meshStandardMaterial color="#d8d4cc" roughness={0.6} />
    </mesh>
    <Ball p={[3, 4, 0]} s={[0.82, 0.6, 0.82]} c={snow ? '#f4f6fa' : '#3a5a8a'} />
  </group>
);

// ---------- 北海道の丘の風景（オープニング・エンディング・食料） ----------
export const HillsShot: React.FC<{d: number; mode?: 'dawn' | 'day' | 'gold' | 'snow' | 'blizzard'; dark?: number}> = ({d, mode = 'dawn', dark = 0}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-14, 9, 40], look: [0, 4, -20], fov: 44},
    mode === 'dawn' ? {f: d, pos: [10, 7.5, 30], look: [2, 4, -22], fov: 44, ease: LIN} : {f: d, pos: [12, 7, 26], look: [2, 4, -22], fov: 38, ease: LIN},
  ];
  const dawn = mode === 'dawn';
  const snow = mode === 'snow' || mode === 'blizzard';
  const sun: V3 = dawn ? [-0.6, 0.12 + (f / d) * 0.06, -1] : [0.4, 0.5, -0.6];
  const k = 1 - dark;
  return (
    <AbsoluteFill>
      <Stage bg={dawn ? '#f0b088' : snow ? '#c8d4e4' : '#a8c8e8'} shadows={false} fog={[dawn ? '#f0c0a0' : snow ? (mode === 'blizzard' ? '#d0d8e4' : '#dce4ee') : '#d0e0ec', mode === 'blizzard' ? 30 : 60, mode === 'blizzard' ? 170 : 320]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top={dawn ? '#5a6aa8' : snow ? '#8aa0c0' : '#4a8ad8'} horizon={dawn ? '#ffc890' : snow ? '#eef2f6' : '#e0ecf8'} sunDir={sun} sunColor={dawn ? '#ffd8a0' : '#fffaf0'} sunPower={dawn ? 16 : 8} radius={420} />
        <hemisphereLight args={[dawn ? '#ffe0c8' : '#f4f8ff', '#5a6a3a', 1.1 * k]} />
        <directionalLight position={[sun[0] * 80, sun[1] * 80 + 10, sun[2] * 80]} intensity={(dawn ? 1.8 : 1.9) * k} color={dawn ? '#ffd0a0' : '#fff8e8'} />
        <ambientLight intensity={0.25 * k} />
        <Mountains seed={11} radius={260} count={20} color={snow ? '#c8d0dc' : '#6a7a8a'} snow center={[0, 0, -40]} arc={[-1.4, 1.4]} height={60} />
        <Hills season={snow ? 'snow' : mode === 'gold' ? 'gold' : 'summer'} lavender={dawn} />
        <LoneTree p={[6, hillY(6, -12) - 0.2, -12]} s={1.3} snow={snow} />
        <LoneTree p={[-26, hillY(-26, -40) - 0.2, -40]} s={1.6} snow={snow} />
        {Array.from({length: 7}).map((_, i) => (
          <LoneTree key={i} p={[30 + i * 3, hillY(30 + i * 3, -60) - 0.2, -60 - (i % 2) * 2]} s={1.2} snow={snow} />
        ))}
        <FarmHouse p={[-12, hillY(-12, -28) - 0.1, -28]} ry={0.4} s={1.1} snow={snow} />
        {dawn && Array.from({length: 40}).map((_, i) => {
          const r = mulberry32(i + 70);
          const x = -30 + ((r() * 60 + f * 0.03 * (0.5 + r())) % 60);
          return (
            <mesh key={i} position={[x, 3 + r() * 10, -10 - r() * 30]} scale={0.06}>
              <sphereGeometry args={[1, 5, 4]} />
              <meshBasicMaterial color="#fff4d8" transparent opacity={0.7} />
            </mesh>
          );
        })}
        {mode === 'blizzard' && <Snow f={f} n={700} area={[-30, 30, 0, 40]} top={18} speed={0.22} wind={0.3} size={0.05} />}
        {mode === 'snow' && <Snow f={f} n={300} area={[-30, 30, -10, 40]} top={18} speed={0.05} wind={0.04} size={0.05} />}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 牧場（牛と牛舎） ----------
export const PastureShot: React.FC<{d: number; width?: number; fade?: number}> = ({d, width = W, fade = 0}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-6, 2.6, 12], look: [0, 1, 0], fov: 46},
    {f: d, pos: [4, 2.3, 10], look: [0, 1, 0], fov: 46, ease: LIN},
  ];
  const cows = useMemo(() => {
    const r = mulberry32(81);
    return Array.from({length: 12}).map(() => ({x: (r() - 0.5) * 18, z: -r() * 14, ry: r() * 6, s: 0.85 + r() * 0.2, g: r()}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#d0e0ec', 30, 160]} width={width} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#4a8ad8" horizon="#e0ecf8" sunDir={[0.4, 0.5, -0.6]} sunColor="#fffaf0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#5a7a3a', 1.1]} />
        <directionalLight position={[20, 30, 10]} intensity={1.9} color="#fff8e8" />
        <ambientLight intensity={0.25} />
        <Hills season="summer" seed={5} />
        <FarmHouse p={[8, 0, -16]} ry={-0.5} s={1.4} />
        {Array.from({length: 30}).map((_, i) => (
          <Box key={i} p={[-15 + i, 0.5, 4]} s={[0.08, 1, 0.08]} c="#f0f0ec" />
        ))}
        <Box p={[0, 0.8, 4]} s={[30, 0.05, 0.04]} c="#f0f0ec" />
        {cows.map((c, i) => {
          const k = 1 - sm((fade - c.g * 0.6) * 3);
          return k > 0.02 ? <Cow key={i} p={[c.x, hillY(c.x, c.z, 5) - 0.1, c.z]} ry={c.ry + 0.1 * Math.sin(f * 0.01 + i)} s={c.s * k} graze={c.g > 0.4 ? 1 : 0.3} f={f} seed={i} /> : null;
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 小麦畑（金色にゆれる穂） ----------
export const WheatShot: React.FC<{d: number; width?: number}> = ({d, width = W}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-4, 3.4, 9], look: [0, 0.6, -8], fov: 44},
    {f: d, pos: [3, 3.0, 7], look: [0, 0.6, -8], fov: 44, ease: LIN},
  ];
  const ears = useMemo(() => {
    const r = mulberry32(91);
    return Array.from({length: 2600}).map(() => ({x: (r() - 0.5) * 30, z: 6 - r() * 34, h: 0.8 + r() * 0.3, ph: r() * 6}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#e8e0c8', 20, 120]} width={width} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#4a8ad8" horizon="#f0ecd8" sunDir={[0.3, 0.35, -0.8]} sunColor="#fff0c8" sunPower={12} radius={300} />
        <hemisphereLight args={['#fff8e8', '#8a7a3a', 1.1]} />
        <directionalLight position={[10, 14, -20]} intensity={2.0} color="#fff0d0" />
        <ambientLight intensity={0.3} />
        <group position={[0, -9, -110]}>
          <Hills season="gold" seed={9} />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#b8903a" roughness={1} />
        </mesh>
        {ears.map((e, i) => {
          const sway = Math.sin(f * 0.06 + e.x * 0.3 + e.z * 0.2) * 0.12;
          return (
            <group key={i} position={[e.x, 0, e.z]} rotation={[sway, 0, sway * 0.5]}>
              <mesh position={[0, e.h / 2, 0]}>
                <cylinderGeometry args={[0.008, 0.01, e.h, 3]} />
                <meshStandardMaterial color="#c8a040" />
              </mesh>
              <mesh position={[0, e.h + 0.08, 0]}>
                <cylinderGeometry args={[0.045, 0.03, 0.26, 6]} />
                <meshStandardMaterial color="#e0b84a" roughness={0.8} />
              </mesh>
            </group>
          );
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- ジャガイモ畑（収穫中） ----------
export const PotatoShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-5, 2.2, 7], look: [0, 0.4, -3], fov: 44},
    {f: d, pos: [3, 1.9, 5.5], look: [0, 0.4, -3], fov: 44, ease: LIN},
  ];
  const tractorZ = -12 + (f / d) * 10;
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#d8e0e8', 25, 140]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#4a8ad8" horizon="#e8eef4" sunDir={[0.4, 0.5, -0.6]} sunColor="#fffaf0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#6a5a3a', 1.1]} />
        <directionalLight position={[10, 20, 8]} intensity={1.9} color="#fff8e8" />
        <ambientLight intensity={0.25} />
        <group position={[0, -9, -110]}>
          <Hills season="summer" seed={13} />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#6a8a3a" roughness={1} />
        </mesh>
        <Box p={[0, 0.02, -5]} s={[16, 0.06, 22]} c="#6a4a30" r={1} />
        {Array.from({length: 12}).map((_, row) =>
          Array.from({length: 16}).map((__, i) => {
            const x = -6.5 + row * 1.2;
            const z = 4 - i * 1.2;
            const dug = row < 3;
            return dug ? (
              <group key={row + '-' + i} position={[x, 0.08, z]}>
                {[0, 1, 2].map((k) => (
                  <Ball key={k} p={[(k - 1) * 0.12, 0.04, (k % 2) * 0.1]} s={[0.09, 0.07, 0.08]} c="#c8a070" rough={0.9} seg={[8, 6]} />
                ))}
              </group>
            ) : (
              <Ball key={row + '-' + i} p={[x, 0.3, z]} s={[0.42, 0.3, 0.42]} c={i % 2 ? '#4a8a3a' : '#5a9a42'} rough={1} seg={[8, 6]} />
            );
          }),
        )}
        {/* トラクター */}
        <group position={[-3.0, 0, tractorZ]}>
          <Box p={[0, 0.9, 0]} s={[1.3, 0.9, 2.2]} c="#c83a2a" r={0.5} />
          <Box p={[0, 1.7, -0.3]} s={[1.1, 0.8, 1.0]} c="#2a3a4a" r={0.2} />
          {[[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.8], [0.7, -0.8]].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.5, z]} rotation={[f * 0.05, 0, Math.PI / 2]}>
              <cylinderGeometry args={[i > 1 ? 0.6 : 0.4, i > 1 ? 0.6 : 0.4, 0.3, 16]} />
              <meshStandardMaterial color="#1c1c1e" roughness={0.9} />
            </mesh>
          ))}
        </group>
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 食卓の上の食べ物（北海道に支えられているもの） ----------
export const FoodTableShot: React.FC<{d: number; grey?: number}> = ({d, grey = 0}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 2.4, 3.6], look: [0, 0.75, 0], fov: 42},
    {f: d, pos: [1.5, 1.8, 2.5], look: [0, 0.75, 0], fov: 36, ease: LIN},
  ];
  const g = (c: string) => '#' + col(c, '#8a8a8a', grey * 0.85).getHexString();
  return (
    <AbsoluteFill>
      <Stage bg="#3a2a22" shadows={false} width={W} height={H}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#fff4e8', '#5a4030', 0.9]} />
        <directionalLight position={[2, 6, 3]} intensity={1.8} color="#fff0d8" />
        <pointLight position={[0, 2.5, 1]} intensity={6} distance={6} color="#ffd8a8" />
        <Box p={[0, 0.6, 0]} s={[4.4, 0.1, 2.4]} c="#8a5a3a" r={0.5} />
        {/* フライドポテト */}
        <group position={[-1.5, 0.66, 0.3]}>
          <Box p={[0, 0.18, 0]} s={[0.36, 0.36, 0.22]} c={g('#d83a2a')} r={0.6} />
          {Array.from({length: 12}).map((_, i) => (
            <Box key={i} p={[-0.13 + (i % 6) * 0.05, 0.42 + (i % 3) * 0.03, -0.05 + Math.floor(i / 6) * 0.08]} s={[0.035, 0.32, 0.035]} c={g('#f0c050')} rot={[0, 0, ((i % 5) - 2) * 0.08]} />
          ))}
        </group>
        {/* ポテトチップスの袋 */}
        <group position={[-0.7, 0.66, -0.5]} rotation={[0, 0.4, 0]}>
          <Box p={[0, 0.35, 0]} s={[0.55, 0.7, 0.2]} c={g('#f0b020')} r={0.3} />
          <Ball p={[0, 0.4, 0.11]} s={[0.16, 0.16, 0.02]} c={g('#d83a2a')} />
        </group>
        {/* 食パン */}
        <group position={[0.1, 0.66, 0.4]}>
          <Box p={[0, 0.12, 0]} s={[0.5, 0.24, 0.42]} c={g('#e8c890')} r={0.9} />
          <Box p={[0, 0.125, 0]} s={[0.44, 0.2, 0.43]} c={g('#fff4dc')} r={0.95} />
          {/* バター */}
          <Box p={[0, 0.26, 0]} s={[0.14, 0.05, 0.1]} c={g('#f8e070')} r={0.4} />
        </group>
        {/* うどん */}
        <group position={[0.9, 0.66, -0.3]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.36, 0.2, 0.3, 24]} />
            <meshStandardMaterial color={g('#2a2a30')} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.32, 24]} />
            <meshStandardMaterial color={g('#c89a5a')} />
          </mesh>
          {Array.from({length: 8}).map((_, i) => (
            <mesh key={i} position={[(i - 4) * 0.06, 0.3, Math.sin(i) * 0.08]} rotation={[0, i * 0.4, Math.PI / 2]}>
              <torusGeometry args={[0.12, 0.012, 6, 16, Math.PI]} />
              <meshStandardMaterial color={g('#f4f0e4')} />
            </mesh>
          ))}
        </group>
        {/* 牛乳 */}
        <group position={[1.6, 0.66, 0.3]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.13, 0.11, 0.5, 20]} />
            <meshStandardMaterial color={g('#f8f8f4')} transparent opacity={0.95} roughness={0.2} />
          </mesh>
        </group>
        {/* 湯気 */}
        {Array.from({length: 8}).map((_, i) => {
          const t = (f * 0.01 + i / 8) % 1;
          return <Ball key={i} p={[0.9 + Math.sin(i * 2 + f * 0.03) * 0.1, 1.0 + t * 0.8, -0.3]} s={[0.08 + t * 0.12, 0.08 + t * 0.12, 0.08 + t * 0.12]} c="#ffffff" opacity={0.25 * (1 - t) * (1 - grey)} rough={1} />;
        })}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- スーパーの棚（商品が減っていく） ----------
const GOODS: Record<string, string[]> = {
  chips: ['#f0b020', '#e85a3a', '#3a8ad8', '#f0d040'],
  milk: ['#f8f8f4', '#e8f0f8', '#f4f0e8'],
  potato: ['#c8a070', '#b8906a'],
  mix: ['#f0b020', '#f8f8f4', '#e8c890', '#c8a070', '#f8e070'],
};
export const ShelfShot: React.FC<{d: number; kind?: keyof typeof GOODS; empty?: [number, number]}> = ({d, kind = 'mix', empty = [0.15, 0.85]}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-2.6, 1.6, 5.0], look: [0.4, 1.1, 0], fov: 46},
    {f: d, pos: [2.2, 1.35, 3.6], look: [0, 1.1, 0], fov: 40, ease: LIN},
  ];
  const items = useMemo(() => {
    const r = mulberry32(kind.length * 7 + 3);
    return Array.from({length: 5 * 22}).map((_, i) => ({row: Math.floor(i / 22), i: i % 22, gone: r(), c: GOODS[kind][Math.floor(r() * GOODS[kind].length)], h: 0.2 + r() * 0.12}));
  }, [kind]);
  const e = interpolate(f / d, [empty[0], empty[1]], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Stage bg="#e8eaee" shadows={false} fog={['#eceef2', 10, 40]} width={W} height={H}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffffff', '#8a8a90', 1.1]} />
        <directionalLight position={[2, 8, 6]} intensity={1.2} />
        <ambientLight intensity={0.35} />
        <Box p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#d8d4cc" r={0.3} />
        <Box p={[0, 3.6, 0]} s={[30, 0.1, 30]} c="#f4f4f4" />
        {Array.from({length: 6}).map((_, i) => (
          <Box key={i} p={[-5 + i * 2, 3.52, 1]} s={[1.6, 0.04, 0.4]} c="#ffffff" e="#ffffff" ei={1.5} />
        ))}
        <Box p={[0, 1.1, -0.35]} s={[6.2, 2.2, 0.06]} c="#dcdce0" />
        {[0.15, 0.6, 1.05, 1.5, 1.95].map((y, row) => (
          <Box key={row} p={[0, y, 0]} s={[6.2, 0.04, 0.6]} c="#c8c8cc" r={0.5} />
        ))}
        {items.map((it, k) => {
          if (it.gone < e) return null;
          const y = [0.15, 0.6, 1.05, 1.5, 1.95][it.row];
          return <Box key={k} p={[-2.9 + it.i * 0.27, y + 0.02 + it.h / 2, 0]} s={[0.22, it.h, 0.32]} c={it.c} r={0.45} />;
        })}
        {/* 値札 */}
        {Array.from({length: 5 * 6}).map((_, k) => (
          <Box key={'p' + k} p={[-2.6 + (k % 6) * 1.05, [0.15, 0.6, 1.05, 1.5, 1.95][Math.floor(k / 6)] - 0.02, 0.31]} s={[0.22, 0.07, 0.01]} c={e > 0.5 ? '#ffd0c8' : '#f8f0a0'} />
        ))}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 貨物船（輸入） ----------
export const CargoShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-30, 9, 34], look: [0, 4, 0], fov: 40},
    {f: d, pos: [-16, 7, 30], look: [4, 4, 0], fov: 40, ease: LIN},
  ];
  const x = -10 + f * 0.04;
  const boxes = useMemo(() => {
    const r = mulberry32(12);
    return Array.from({length: 60}).map((_, i) => ({x: -14 + (i % 15) * 2, y: Math.floor(i / 15), c: ['#c83a2a', '#3a6ac8', '#e8a020', '#4a8a5a', '#8a8a90'][Math.floor(r() * 5)]}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#9ab8d8" shadows={false} fog={['#b8c8d8', 40, 260]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#5a88c8" horizon="#d8e4ee" sunDir={[0.5, 0.3, -0.6]} sunColor="#fff4e0" sunPower={10} radius={400} />
        <hemisphereLight args={['#f4f8ff', '#2a3a4a', 1.0]} />
        <directionalLight position={[30, 20, -30]} intensity={1.8} color="#fff4e0" />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[800, 800]} />
          <meshStandardMaterial color="#2a4a68" roughness={0.25} metalness={0.4} />
        </mesh>
        {Array.from({length: 80}).map((_, i) => {
          const r = mulberry32(i + 300);
          const t = ((f * 0.01 + r()) % 1);
          return (
            <mesh key={i} position={[(r() - 0.5) * 120, 0.05, 20 - r() * 100]} rotation={[-Math.PI / 2, 0, 0]} scale={[2 + r() * 4, 0.15, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial color="#8ab0d0" transparent opacity={0.35 * Math.sin(t * Math.PI)} />
            </mesh>
          );
        })}
        <group position={[x, 0, 0]} rotation={[0, 0, 0.01 * Math.sin(f * 0.05)]}>
          <Box p={[0, 1.2, 0]} s={[34, 3, 5]} c="#2a2e34" r={0.6} />
          <Box p={[0, 0.2, 0]} s={[34, 1, 5]} c="#a83a2a" r={0.6} />
          <Box p={[14, 4.5, 0]} s={[4, 4, 4.4]} c="#f0f0ec" />
          <Box p={[14, 7, 0]} s={[3, 1.2, 4.6]} c="#2a3a4a" />
          {boxes.map((b, i) => (
            <Box key={i} p={[b.x * 0.85, 3.2 + b.y * 1.0, 0]} s={[1.6, 0.95, 4]} c={b.c} r={0.6} />
          ))}
          {/* 船首の白波 */}
          <Ball p={[-17.5, 0.3, 0]} s={[1.4, 0.4, 2.8]} c="#f4f8fa" opacity={0.8} />
        </group>
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 観光：雪まつり（雪像・人・光） ----------
export const SnowFestShot: React.FC<{d: number; width?: number; height?: number}> = ({d, width = W, height = H}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-6, 3.2, 16], look: [0, 4, 0], fov: 46},
    {f: d, pos: [4, 2.8, 13], look: [0, 4, 0], fov: 46, ease: LIN},
  ];
  const walkers = useMemo(() => Array.from({length: 22}).map((_, i) => ({x0: -12 + (i * 37) % 24, z: 4 + (i % 5) * 1.2, dir: i % 2 ? 1 : -1, sp: 0.02 + (i % 4) * 0.004})), []);
  const OUT: Outfit[] = [
    {shirt: '#c83a3a', pants: '#2a2a34', skin: '#f0c9ae', hair: '#1c1714'},
    {shirt: '#3a5a9a', pants: '#2a2a34', skin: '#e3b08e', hair: '#2b211c'},
    {shirt: '#f0f0ec', pants: '#4a4a54', skin: '#e9b99a', hair: '#1c1714'},
    {shirt: '#2a6a5a', pants: '#2a2a34', skin: '#d6a27f', hair: '#3a2a20'},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#0c1424" shadows={false} fog={['#141c30', 20, 80]} width={width} height={height}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#8aa0d8', '#3a3a4a', 0.8]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 6, 6]} intensity={40} distance={30} color="#a8c8ff" />
        <pointLight position={[-6, 3, 4]} intensity={20} distance={20} color="#ff8ac8" />
        <Box p={[0, -0.05, 0]} s={[80, 0.1, 60]} c="#dce4ee" r={0.9} />
        {/* 大雪像：お城のような形 */}
        <group position={[0, 0, -6]}>
          <Box p={[0, 2, 0]} s={[12, 4, 4]} c="#eef2f8" r={0.8} />
          <Box p={[0, 5, 0]} s={[6, 2.4, 3]} c="#f4f6fa" r={0.8} />
          <mesh position={[0, 7.6, 0]}>
            <coneGeometry args={[2.4, 3, 4]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.8} />
          </mesh>
          {[-5, 5].map((x, i) => (
            <group key={i}>
              <mesh position={[x, 4.5, 0]}>
                <cylinderGeometry args={[1, 1, 5, 12]} />
                <meshStandardMaterial color="#eef2f8" roughness={0.8} />
              </mesh>
              <mesh position={[x, 7.8, 0]}>
                <coneGeometry args={[1.3, 2, 12]} />
                <meshStandardMaterial color="#f4f6fa" roughness={0.8} />
              </mesh>
            </group>
          ))}
          {/* 色が変わるライトアップ */}
          <pointLight position={[0, 3, 4]} intensity={30} distance={12} color={'#' + new THREE.Color().setHSL((f * 0.003) % 1, 0.6, 0.6).getHexString()} />
        </group>
        {/* 小さな雪だるま */}
        {[-8, 8].map((x, i) => (
          <group key={i} position={[x, 0, 2]}>
            <Ball p={[0, 0.6, 0]} s={[0.6, 0.6, 0.6]} c="#ffffff" rough={0.9} />
            <Ball p={[0, 1.4, 0]} s={[0.4, 0.4, 0.4]} c="#ffffff" rough={0.9} />
          </group>
        ))}
        {walkers.map((w, i) => {
          const x = ((w.x0 + f * w.sp * w.dir * 10 + 48) % 24) - 12;
          return <Human key={i} position={[x, 0, w.z]} rotation={[0, (w.dir * Math.PI) / 2, 0]} outfit={OUT[i % 4]} p={walkPose(f * 0.18 + i, 0.6)} scale={0.95} />;
        })}
        <Snow f={f} n={300} area={[-15, 15, -10, 14]} top={12} speed={0.04} wind={0.02} size={0.04} />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 観光：小樽運河（夕暮れ・石造りの倉庫・ガス灯） ----------
export const CanalShot: React.FC<{d: number; width?: number; height?: number}> = ({d, width = W, height = H}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [1.5, 3, 14], look: [0, 1.5, -10], fov: 46},
    {f: d, pos: [0.5, 2.6, 11], look: [0, 1.5, -10], fov: 46, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#2a2a48" shadows={false} fog={['#3a3a58', 20, 90]} width={width} height={height}>
        <CameraRig keys={keys} />
        <SkyDome top="#2a2a58" horizon="#e89a7a" sunDir={[0, 0.05, -1]} sunColor="#ffb080" sunPower={8} radius={300} />
        <hemisphereLight args={['#c8a0b8', '#2a2a30', 0.7]} />
        <ambientLight intensity={0.25} />
        {/* 運河の水 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, -20]}>
          <planeGeometry args={[6, 80]} />
          <meshStandardMaterial color="#3a4a68" roughness={0.1} metalness={0.6} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <Box p={[s * 6, -0.2, -20]} s={[6, 0.4, 80]} c="#6a6a70" r={0.9} />
            {/* 石造りの倉庫が並ぶ */}
            {Array.from({length: 8}).map((_, i) => (
              <group key={i} position={[s * 6.8, 0, 2 - i * 7]}>
                <Box p={[0, 2.2, 0]} s={[4.2, 4.4, 6.4]} c={i % 2 ? '#8a6a52' : '#7a5e48'} r={0.95} />
                <mesh position={[0, 5.0, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]}>
                  <boxGeometry args={[3.0, 3.0, 6.6]} />
                  <meshStandardMaterial color="#3a3a40" roughness={0.8} />
                </mesh>
                {[-1.6, 0, 1.6].map((z, k) => (
                  <Box key={k} p={[-s * 2.12, 2.2, z]} s={[0.04, 1.2, 0.7]} c="#ffcc7a" e="#ffaa44" ei={0.8} />
                ))}
              </group>
            ))}
            {/* ガス灯 */}
            {Array.from({length: 7}).map((_, i) => (
              <group key={'l' + i} position={[s * 3.4, 0, 3 - i * 7]}>
                <mesh position={[0, 1.4, 0]}>
                  <cylinderGeometry args={[0.05, 0.07, 2.8, 8]} />
                  <meshStandardMaterial color="#1a1a1e" />
                </mesh>
                <Ball p={[0, 2.95, 0]} s={[0.2, 0.25, 0.2]} c="#ffe0a0" e="#ffcc66" ei={2} />
                <pointLight position={[0, 2.9, 0]} intensity={4} distance={6} color="#ffcc80" />
                {/* 水面の光の映りこみ */}
                <mesh position={[-s * 0.9, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.3, 1.6 + 0.3 * Math.sin(f * 0.1 + i), 1]}>
                  <planeGeometry args={[1, 1]} />
                  <meshBasicMaterial color="#ffcc80" transparent opacity={0.35} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
        {/* 小舟 */}
        <Boat p={[0.6, -0.4, -6 + f * 0.02]} ry={0} s={0.6} c="#6a4a32" />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 観光：ラベンダー畑 ----------
export const LavenderShot: React.FC<{d: number; width?: number; height?: number}> = ({d, width = W, height = H}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-3, 1.6, 6], look: [0, 0.8, -8], fov: 44},
    {f: d, pos: [3, 1.5, 5], look: [0, 0.8, -8], fov: 44, ease: LIN},
  ];
  const rows = useMemo(() => Array.from({length: 18}).map((_, i) => i), []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#e0e4f0', 25, 160]} width={width} height={height}>
        <CameraRig keys={keys} />
        <SkyDome top="#4a8ad8" horizon="#e8ecf8" sunDir={[0.4, 0.5, -0.6]} sunColor="#fffaf0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f8f8ff', '#5a6a3a', 1.1]} />
        <directionalLight position={[10, 20, 8]} intensity={1.8} />
        <ambientLight intensity={0.3} />
        <Mountains seed={21} radius={200} count={16} color="#7a8a9a" snow center={[0, 0, -40]} arc={[-1.2, 1.2]} height={45} />
        <group position={[0, -9, -110]}>
          <Hills season="summer" seed={17} />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#6a8a3a" roughness={1} />
        </mesh>
        {rows.map((r) => (
          <group key={r} position={[-12 + r * 1.4, 0, -6]}>
            <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.55, 1, 0.45]}>
              <cylinderGeometry args={[1, 1, 26, 12, 1]} />
              <meshStandardMaterial color="#8a5ac8" roughness={0.9} />
            </mesh>
            <Box p={[0.7, 0.02, 0]} s={[0.3, 0.04, 26]} c="#5a7a3a" />
          </group>
        ))}
        {/* 蝶 */}
        {[0, 1, 2].map((i) => {
          const a = f * 0.03 + i * 2;
          return <Ball key={i} p={[Math.cos(a) * 2 + i - 1, 1.2 + 0.2 * Math.sin(f * 0.2 + i), 1 + Math.sin(a)]} s={[0.06, 0.02, 0.04]} c="#fff4c0" />;
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 観光：ニセコのスキー場（雪山・リフト・すべる人） ----------
export const SkiShot: React.FC<{d: number; width?: number; height?: number}> = ({d, width = W, height = H}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [8, 4, 16], look: [0, 6, -10], fov: 46},
    {f: d, pos: [4, 3.5, 14], look: [0, 6, -10], fov: 46, ease: LIN},
  ];
  const slope = (z: number) => Math.max(0, -z) * 0.55;
  return (
    <AbsoluteFill>
      <Stage bg="#9ac0e8" shadows={false} fog={['#d8e4f0', 30, 200]} width={width} height={height}>
        <CameraRig keys={keys} />
        <SkyDome top="#3a7ad8" horizon="#e0ecf8" sunDir={[0.4, 0.6, -0.4]} sunColor="#fffaf0" sunPower={10} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#8a9ab0', 1.1]} />
        <directionalLight position={[10, 20, 8]} intensity={1.8} />
        <ambientLight intensity={0.3} />
        {/* 羊蹄山のような円すいの山 */}
        <mesh position={[-30, 0, -110]}>
          <coneGeometry args={[45, 50, 48]} />
          <meshStandardMaterial color="#e8eef6" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, -30]} rotation={[-0.5, 0, 0]}>
          <planeGeometry args={[60, 80, 40, 40]} />
          <meshStandardMaterial color="#f4f8fc" roughness={0.9} />
        </mesh>
        <Box p={[0, -0.05, 10]} s={[80, 0.1, 30]} c="#f4f8fc" />
        {/* 木々 */}
        {Array.from({length: 40}).map((_, i) => {
          const r = mulberry32(i + 40);
          const x = (r() > 0.5 ? 1 : -1) * (6 + r() * 20), z = 4 - r() * 50;
          return (
            <mesh key={i} position={[x, slope(z) + 1.2, z]}>
              <coneGeometry args={[0.8, 2.6, 7]} />
              <meshStandardMaterial color={i % 3 ? '#2a4a3a' : '#e8eef4'} roughness={1} />
            </mesh>
          );
        })}
        {/* リフト */}
        {Array.from({length: 8}).map((_, i) => (
          <mesh key={i} position={[-5, slope(-i * 6) + 3, -i * 6]}>
            <cylinderGeometry args={[0.1, 0.1, 6, 6]} />
            <meshStandardMaterial color="#5a5a60" />
          </mesh>
        ))}
        {Array.from({length: 10}).map((_, i) => {
          const z = -((i * 5 + f * 0.04) % 45);
          return <Box key={i} p={[-5.3, slope(z) + 5.2, z]} s={[0.8, 0.5, 0.4]} c="#c83a2a" />;
        })}
        {/* すべる人（S字に） */}
        {Array.from({length: 6}).map((_, i) => {
          const t = ((f * 0.004 + i / 6) % 1);
          const z = -40 + t * 42;
          const x = Math.sin(t * 18 + i) * 4 + (i - 3) * 1.5;
          return <Human key={i} position={[x, slope(z), z]} rotation={[-0.3, Math.cos(t * 18 + i) * 0.6, 0]} outfit={{shirt: ['#e83a2a', '#3a6ad8', '#f0c030', '#2a8a5a'][i % 4], pants: '#2a2a34', skin: '#e3b08e', hair: '#1c1714'}} p={pose({lKn: 0.5, rKn: 0.5, lHip: [0.4, 0.1], rHip: [0.4, 0.1], spine: 0.3, lSh: [0.4, 0.3], rSh: [0.4, 0.3]})} scale={0.9} />;
        })}
        <Snow f={f} n={150} area={[-15, 15, -10, 14]} top={12} speed={0.03} wind={0.01} size={0.035} />
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4つの観光地を並べる ----------
export const TourQuad: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const cells: {C: React.FC<{d: number; width?: number; height?: number}>; label: string; at: number}[] = [
    {C: SnowFestShot, label: '札幌雪まつり', at: 0},
    {C: CanalShot, label: '小樽運河', at: 14},
    {C: LavenderShot, label: '富良野のラベンダー畑', at: 28},
    {C: SkiShot, label: 'ニセコのスキー場', at: 42},
  ];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {cells.map((c, i) => {
        const k = sm((f - c.at) / 12);
        return (
          <div key={i} style={{position: 'absolute', left: (i % 2) * 962, top: Math.floor(i / 2) * 542, width: 958, height: 538, overflow: 'hidden', opacity: k}}>
            <c.C d={d} width={958} height={538} />
            <div style={{position: 'absolute', left: 24, top: 20, padding: '6px 18px', borderRadius: 8, background: 'rgba(8,12,22,0.7)', color: '#fff', fontWeight: 900, fontSize: 32, fontFamily: 'Noto Sans JP'}}>{c.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- 漁港（漁船・倉庫・カモメ） ----------
export const PortShot: React.FC<{d: number; width?: number; factory?: boolean; far?: number}> = ({d, width = W, factory = true, far = 1}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-14 * far, 6 * far, 18 * far], look: [0, 1.5, -4], fov: 44},
    {f: d, pos: [-6 * far, 5 * far, 16 * far], look: [2, 1.5, -4], fov: 44, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#a8c0d8" shadows={false} fog={['#c0d0e0', 30, 180]} width={width} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#5a88c8" horizon="#e0e8f0" sunDir={[0.4, 0.4, -0.6]} sunColor="#fff4e0" sunPower={8} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#2a3a4a', 1.0]} />
        <directionalLight position={[20, 20, 10]} intensity={1.8} />
        <ambientLight intensity={0.25} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color="#2a4a62" roughness={0.2} metalness={0.4} />
        </mesh>
        {/* 岸壁 */}
        <Box p={[0, 0.2, -12]} s={[60, 1, 12]} c="#8a8a8e" r={0.9} />
        <Box p={[-8, 0.2, 0]} s={[3, 1, 18]} c="#8a8a8e" r={0.9} />
        {/* 倉庫・工場 */}
        {factory && (
          <group position={[6, 0.7, -14]}>
            <Box p={[0, 2.5, 0]} s={[12, 5, 6]} c="#dce0e4" />
            <Box p={[0, 5.2, 0]} s={[12.4, 0.4, 6.4]} c="#4a6a8a" />
            <mesh position={[5, 6, -2]}>
              <cylinderGeometry args={[0.4, 0.5, 6, 12]} />
              <meshStandardMaterial color="#c8c8cc" />
            </mesh>
            {Array.from({length: 6}).map((_, i) => {
              const t = (f * 0.01 + i / 6) % 1;
              return <Ball key={i} p={[5 + t * 2, 9 + t * 5, -2]} s={[0.5 + t * 1.5, 0.5 + t * 1.5, 0.5 + t * 1.5]} c="#f0f0f4" opacity={0.4 * (1 - t)} rough={1} />;
            })}
          </group>
        )}
        <Box p={[-10, 3, -10]} s={[8, 5, 5]} c="#e8e0d0" />
        {/* クレーン */}
        <group position={[-2, 0.7, -9]}>
          <Box p={[0, 4, 0]} s={[0.4, 8, 0.4]} c="#e8a020" />
          <Box p={[2, 8, 0]} s={[5, 0.3, 0.3]} c="#e8a020" />
        </group>
        {/* 漁船 */}
        {[[-4, 2, 0.2], [-3.5, -3, -0.3], [2, 4, 0.5], [4, 0, 0.1], [7, 3, -0.2]].map(([x, z, ry], i) => (
          <Boat key={i} p={[x, -0.3 + 0.08 * Math.sin(f * 0.05 + i), z]} ry={ry} roll={0.04 * Math.sin(f * 0.04 + i)} s={0.9} c={i % 2 ? '#f2f2ee' : '#3a6ab8'} />
        ))}
        {/* カモメ */}
        {Array.from({length: 6}).map((_, i) => {
          const a = f * 0.02 + i;
          const flap = Math.sin(f * 0.3 + i) * 0.5;
          return (
            <group key={i} position={[Math.cos(a) * 8, 8 + i * 0.6, -4 + Math.sin(a) * 5]} rotation={[0, -a, 0]}>
              {[-1, 1].map((k) => (
                <mesh key={k} position={[k * 0.35, 0, 0]} rotation={[0, 0, k * flap]}>
                  <boxGeometry args={[0.7, 0.04, 0.18]} />
                  <meshStandardMaterial color="#f4f4f4" />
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

// ---------- 3つの画面を並べる（農地・牧場・漁場） ----------
export const TriplePanel: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const P = [
    {C: (p: {d: number}) => <WheatShot d={p.d} width={636} />, label: '広大な農地'},
    {C: (p: {d: number}) => <PastureShot d={p.d} width={636} />, label: '牧場'},
    {C: (p: {d: number}) => <PortShot d={p.d} width={636} factory={false} far={1.8} />, label: '豊かな漁場'},
  ];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {P.map((p, i) => {
        const k = sm((f - i * 14) / 12);
        return (
          <div key={i} style={{position: 'absolute', left: i * 642, top: 0, width: 636, height: H, overflow: 'hidden', opacity: k}}>
            <p.C d={d} />
            <div style={{position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center'}}>
              <span style={{padding: '8px 22px', borderRadius: 8, background: 'rgba(8,12,22,0.7)', color: '#fff', fontWeight: 900, fontSize: 36, fontFamily: 'Noto Sans JP'}}>{p.label}</span>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export {Tower, Car, Glow, Human, interpolate};
