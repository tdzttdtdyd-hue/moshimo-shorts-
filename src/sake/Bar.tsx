import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';
import {Bottle, BottleKind, Bokeh, Mug, LIN, lathe, sm, woodTex} from './kit';

// ---------- バーのカウンターと、うしろの酒棚 ----------
const KINDS: BottleKind[] = ['whisky', 'wine', 'sake', 'beer', 'shochu', 'champagne'];
export const BackBar: React.FC<{z?: number; empty?: number; f: number; neon?: boolean}> = ({z = -1.2, empty = 0, f, neon = false}) => {
  const items = useMemo(() => {
    const r = mulberry32(31);
    const a: {x: number; y: number; kind: BottleKind; hue: number; t: number; ry: number}[] = [];
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 26; i++) a.push({x: -2.6 + i * 0.2 + (row % 2) * 0.05, y: 0.95 + row * 0.5, kind: KINDS[Math.floor(r() * KINDS.length)], hue: Math.floor(r() * 6), t: r(), ry: (r() - 0.5) * 0.6});
    return a;
  }, []);
  const wood = woodTex('backbar', '#3a2216', [2, 2]);
  return (
    <group position={[0, 0, z]}>
      {/* 背板（鏡ふう）と棚板 */}
      <mesh position={[0, 1.7, -0.18]}>
        <planeGeometry args={[6, 2.6]} />
        <meshStandardMaterial color={neon ? '#141a2a' : '#2a1a12'} roughness={0.25} metalness={0.6} />
      </mesh>
      {[0, 1, 2, 3].map((row) => (
        <group key={row}>
          <mesh position={[0, 0.93 + row * 0.5, -0.05]}>
            <boxGeometry args={[5.8, 0.04, 0.3]} />
            <meshStandardMaterial map={wood} roughness={0.5} />
          </mesh>
          {/* 棚の下の間接照明 */}
          <mesh position={[0, 0.905 + row * 0.5, 0.08]}>
            <boxGeometry args={[5.6, 0.012, 0.02]} />
            <meshBasicMaterial color={neon ? ['#ff3a9a', '#3ad8ff', '#a86aff', '#ffd24a'][row] : '#ffc878'} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {items.map((b, i) => (b.t < empty ? null : <Bottle key={i} kind={b.kind} p={[b.x, b.y, -0.05]} hue={b.hue} ry={b.ry} />))}
      <pointLight position={[0, 2.6, 0.8]} intensity={12} distance={6} color={neon ? '#9ab8ff' : '#ffc890'} />
      <pointLight position={[-2, 1.6, 1.2]} intensity={6} distance={5} color={neon ? '#ff7ab8' : '#ffb070'} />
      <pointLight position={[2, 1.6, 1.2]} intensity={6} distance={5} color={neon ? '#7ad8ff' : '#ffb070'} />
      {/* ゆっくり明滅する光の粒 */}
      <Bokeh f={f} z={-0.4} spread={[-3, 3]} y={[0.6, 2.8]} colors={neon ? ['#ff6ab8', '#6ad8ff', '#b88aff'] : undefined} />
    </group>
  );
};

// ---------- ビールを注ぐ（冒頭） ----------
export const BeerPourShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.22, 0.24, 0.78], look: [0.02, 0.16, 0], fov: 32},
    {f: d, pos: [-0.12, 0.22, 0.62], look: [0.02, 0.15, 0], fov: 30, ease: LIN},
  ];
  const fill = Math.min(0.88, 0.05 + (f / d) * 1.1);
  const foam = sm((f - 30) / 60) * 1.6;
  const pouring = fill < 0.86;
  const geo = useMemo(() => lathe([[0, 0], [0.04, 0], [0.042, 0.006], [0.05, 0.2], [0.047, 0.2], [0.038, 0.008], [0, 0.008]], 40), []);
  const bubbles = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 60}).map(() => ({x: (r() - 0.5) * 0.06, z: (r() - 0.5) * 0.06, ph: r(), sp: 0.006 + r() * 0.01}));
  }, []);
  const wood = woodTex('counter', '#5a341e', [1, 1]);
  const h = 0.19 * fill;
  return (
    <AbsoluteFill>
      <Stage bg="#120a06" shadows={false} fog={['#120a06', 2.5, 6]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe8c8', '#2a1408', 0.5]} />
        <ambientLight intensity={0.2} />
        <spotLight position={[0.6, 1.6, 0.8]} angle={0.5} penumbra={0.8} intensity={30} color="#ffe2b8" />
        <pointLight position={[0, 1.4, -0.6]} intensity={5} distance={4} color="#ffc890" />
        <pointLight position={[-0.4, 0.5, -0.4]} intensity={2} distance={2} color="#ff9a4a" />
        {/* カウンター */}
        <mesh position={[0, -0.03, 0]}>
          <boxGeometry args={[3, 0.06, 1.2]} />
          <meshStandardMaterial map={wood} roughness={0.35} metalness={0.05} />
        </mesh>
        <BackBar z={-1.6} f={f} />
        {/* グラス */}
        <mesh geometry={geo}>
          <meshPhysicalMaterial color="#f2f8fa" roughness={0.03} clearcoat={1} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.008 + h / 2, 0]}>
          <cylinderGeometry args={[0.037 + 0.01 * fill, 0.037, h, 36]} />
          <meshStandardMaterial color="#e8a018" roughness={0.15} emissive="#c87010" emissiveIntensity={0.45} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, 0.008 + h + 0.012 * foam, 0]} scale={[1, Math.max(0.01, foam), 1]}>
          <cylinderGeometry args={[0.038 + 0.01 * fill + 0.002, 0.037 + 0.01 * fill, 0.024, 36]} />
          <meshStandardMaterial color="#fbf5e6" roughness={0.95} />
        </mesh>
        {bubbles.map((b, i) => {
          const t = ((f * b.sp + b.ph) % 1);
          const y = 0.01 + t * h;
          if (y > h) return null;
          return (
            <mesh key={i} position={[b.x * (0.6 + fill * 0.4), y, b.z * (0.6 + fill * 0.4)]} scale={0.0018 + t * 0.0012}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#fff6d8" toneMapped={false} />
            </mesh>
          );
        })}
        {/* 注いでいるビン（右上から） */}
        <group position={[0.06, 0.36, -0.02]} rotation={[0, 0, 2.2]}>
          <Bottle kind="beer" p={[0, -0.23, 0]} s={1} hue={1} />
        </group>
        {pouring && (
          <mesh position={[0.012, 0.008 + h + (0.4 - h) / 2, -0.01]} rotation={[0, 0, -0.03]}>
            <cylinderGeometry args={[0.004, 0.006, 0.4 - h, 10]} />
            <meshStandardMaterial color="#f0a820" emissive="#c87010" emissiveIntensity={0.5} transparent opacity={0.85} />
          </mesh>
        )}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 酒棚をなめるように：ビール、ワイン、日本酒、ウイスキー ----------
export const BottleRowShot: React.FC<{d: number; neon?: boolean; vanishAt?: number}> = ({d, neon = false, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-1.5, 1.55, 0.3], look: [-0.7, 1.45, -1.2], fov: 36},
    {f: d, pos: [1.3, 1.45, 0.35], look: [1.7, 1.4, -1.2], fov: 36, ease: LIN},
  ];
  const empty = vanishAt === undefined ? 0 : sm((f - vanishAt) / 50);
  const wood = woodTex('counter', '#5a341e', [1, 1]);
  return (
    <AbsoluteFill>
      <Stage bg={neon ? '#060814' : '#120a06'} shadows={false} fog={[neon ? '#060814' : '#120a06', 3, 9]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe8c8', '#2a1408', 0.5]} />
        <ambientLight intensity={0.25} />
        <spotLight position={[0, 3, 1.5]} angle={0.8} penumbra={0.9} intensity={18} color={neon ? '#c8d8ff' : '#ffe2b8'} />
        <BackBar z={-1.2} empty={empty} f={f} neon={neon} />
        <mesh position={[0, 0.98, 0.2]}>
          <boxGeometry args={[6, 0.06, 0.8]} />
          <meshStandardMaterial map={wood} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.48, 0.55]}>
          <boxGeometry args={[6, 0.96, 0.1]} />
          <meshStandardMaterial color="#2a1810" roughness={0.6} />
        </mesh>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 空になったグラス（エンディング） ----------
export const EmptyGlassShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.0, 0.3, 0.75], look: [0, 0.14, 0], fov: 34},
    {f: d, pos: [0.22, 0.42, 0.62], look: [0, 0.12, 0], fov: 30, ease: LIN},
  ];
  const geo = useMemo(() => lathe([[0, 0], [0.04, 0], [0.042, 0.006], [0.05, 0.2], [0.047, 0.2], [0.038, 0.008], [0, 0.008]], 40), []);
  const wood = woodTex('counter', '#5a341e', [1, 1]);
  return (
    <AbsoluteFill>
      <Stage bg="#0c0705" shadows={false} fog={['#0c0705', 2, 5]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe8c8', '#2a1408', 0.4]} />
        <spotLight position={[0.3, 1.4, 0.6]} angle={0.4} penumbra={0.9} intensity={16} color="#ffe2b8" />
        <mesh position={[0, -0.03, 0]}>
          <boxGeometry args={[3, 0.06, 1.2]} />
          <meshStandardMaterial map={wood} roughness={0.35} />
        </mesh>
        <BackBar z={-1.6} empty={0.85} f={f} />
        <mesh geometry={geo}>
          <meshPhysicalMaterial color="#f2f8fa" roughness={0.03} clearcoat={1} transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {/* グラスの内側に残った泡のすじ */}
        {[0.06, 0.1, 0.14].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.04 + y * 0.04, 0.043 + y * 0.04, 40]} />
            <meshBasicMaterial color="#f4eee0" transparent opacity={0.35} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <Mug p={[-0.25, 0, -0.18]} s={1} fill={0} />
      </Stage>
    </AbsoluteFill>
  );
};
