import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';
import {Bokeh, LIN, lathe, textTex} from './kit';

// ---------- 10年後：ノンアルコール飲料の未来的なバー ----------
// 3つの主役：ビールのような飲み物、ワインのようなブドウ飲料、カクテルのようなソフトドリンク
const Glass: React.FC<{geo: THREE.LatheGeometry}> = ({geo}) => (
  <mesh geometry={geo}>
    <meshPhysicalMaterial color="#f4fbff" roughness={0.02} clearcoat={1} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
  </mesh>
);

export const FutureBarShot: React.FC<{d: number; focus?: 'all' | 'pan'}> = ({d, focus = 'pan'}) => {
  const f = useCurrentFrame();
  // 3つのグラスを順に見せる
  const keys: CamKey[] =
    focus === 'pan'
      ? [
          {f: 0, pos: [-0.9, 1.25, 0.9], look: [-0.6, 1.08, 0], fov: 34},
          {f: Math.round(d * 0.33), pos: [-0.55, 1.22, 0.85], look: [-0.5, 1.08, 0], fov: 34, ease: LIN},
          {f: Math.round(d * 0.45), pos: [0.05, 1.25, 0.85], look: [0, 1.1, 0], fov: 34},
          {f: Math.round(d * 0.66), pos: [0.15, 1.22, 0.8], look: [0.05, 1.1, 0], fov: 34, ease: LIN},
          {f: Math.round(d * 0.78), pos: [0.65, 1.25, 0.85], look: [0.6, 1.1, 0], fov: 34},
          {f: d, pos: [0.8, 1.22, 0.8], look: [0.62, 1.1, 0], fov: 33, ease: LIN},
        ]
      : [
          {f: 0, pos: [-1.2, 1.42, 1.9], look: [0, 1.1, -0.2], fov: 40},
          {f: d, pos: [0.9, 1.38, 1.7], look: [0.1, 1.1, -0.2], fov: 38, ease: LIN},
        ];
  const G = useMemo(
    () => ({
      pint: lathe([[0, 0], [0.04, 0], [0.042, 0.006], [0.05, 0.2], [0.047, 0.2], [0.038, 0.008], [0, 0.008]], 36),
      wine: lathe([[0, 0], [0.04, 0], [0.04, 0.004], [0.005, 0.01], [0.004, 0.1], [0.02, 0.11], [0.045, 0.16], [0.042, 0.22], [0.039, 0.22], [0.041, 0.16], [0.018, 0.115], [0, 0.11]], 36),
      bottle: lathe([[0, 0], [0.04, 0], [0.042, 0.005], [0.042, 0.17], [0.03, 0.2], [0.014, 0.22], [0.014, 0.26], [0, 0.26]], 24),
      coupe: lathe([[0, 0], [0.04, 0], [0.04, 0.004], [0.005, 0.01], [0.004, 0.1], [0.012, 0.105], [0.055, 0.13], [0.062, 0.15], [0.058, 0.15], [0.05, 0.132], [0, 0.118]], 36),
    }),
    [],
  );
  const bubbles = useMemo(() => {
    const r = mulberry32(2);
    return Array.from({length: 40}).map(() => ({x: (r() - 0.5) * 0.06, z: (r() - 0.5) * 0.06, ph: r(), sp: 0.008 + r() * 0.01}));
  }, []);
  const tag = (k: string, t: string, col: string) => textTex(k, [t], {w: 256, h: 64, bg: 'rgba(10,14,30,0.85)', fg: col, size: 34});
  const tags = [tag('fz1', 'ALC 0.0%', '#ffd27a'), tag('fz2', 'GRAPE 0.0%', '#ff7ab8'), tag('fz3', 'MOCKTAIL', '#7ad8ff')];
  return (
    <AbsoluteFill>
      <Stage bg="#05060e" shadows={false} fog={['#05060e', 3, 10]}>
        <CameraRig keys={keys} />
        <ambientLight intensity={0.18} />
        <hemisphereLight args={['#8ab8ff', '#1a0a2a', 0.45]} />
        {/* 天井のネオンの帯 */}
        {[['#ff3a9a', -0.6], ['#3ad8ff', 0], ['#a86aff', 0.6]].map(([c, z], i) => (
          <group key={i}>
            <mesh position={[0, 2.4, (z as number) - 0.8]}>
              <boxGeometry args={[6, 0.03, 0.03]} />
              <meshBasicMaterial color={c as string} toneMapped={false} />
            </mesh>
            <pointLight position={[0, 2.2, (z as number) - 0.6]} intensity={4} distance={4} color={c as string} />
          </group>
        ))}
        {/* 光るカウンター */}
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[4, 0.06, 0.8]} />
          <meshPhysicalMaterial color="#10141e" roughness={0.08} metalness={0.4} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.98, 0.39]}>
          <boxGeometry args={[4, 0.012, 0.012]} />
          <meshBasicMaterial color="#3ad8ff" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.48, 0.35]}>
          <boxGeometry args={[4, 0.94, 0.06]} />
          <meshStandardMaterial color="#0a0c14" roughness={0.3} metalness={0.5} />
        </mesh>
        {/* グラス1：ビールのような飲み物（泡つき） */}
        <group position={[-0.55, 0.98, 0]}>
          <Glass geo={G.pint} />
          <mesh position={[0, 0.095, 0]}>
            <cylinderGeometry args={[0.046, 0.038, 0.17, 32]} />
            <meshStandardMaterial color="#e8a020" emissive="#c87010" emissiveIntensity={0.6} transparent opacity={0.9} />
          </mesh>
          <mesh position={[0, 0.19, 0]}>
            <cylinderGeometry args={[0.049, 0.047, 0.025, 32]} />
            <meshStandardMaterial color="#fbf5e6" roughness={0.95} />
          </mesh>
          {bubbles.map((b, i) => {
            const t = (f * b.sp + b.ph) % 1;
            return (
              <mesh key={i} position={[b.x * 0.7, 0.015 + t * 0.17, b.z * 0.7]} scale={0.0016}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshBasicMaterial color="#fff6d8" toneMapped={false} />
              </mesh>
            );
          })}
          <mesh position={[0, -0.04, 0.12]} rotation={[-1.2, 0, 0]}>
            <planeGeometry args={[0.16, 0.04]} />
            <meshBasicMaterial map={tags[0]} transparent toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.1, 0.2]} intensity={0.6} distance={0.6} color="#ffb040" />
        </group>
        {/* グラス2：ワインのようなブドウ飲料 */}
        <group position={[0, 0.98, 0]}>
          <Glass geo={G.wine} />
          <mesh position={[0, 0.142, 0]} scale={[1, 0.6, 1]}>
            <sphereGeometry args={[0.04, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#6a0a2a" emissive="#4a0418" emissiveIntensity={0.5} transparent opacity={0.92} />
          </mesh>
          <mesh position={[0, 0.142, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 32]} />
            <meshStandardMaterial color="#8a0a3a" emissive="#5a0420" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, -0.04, 0.12]} rotation={[-1.2, 0, 0]}>
            <planeGeometry args={[0.16, 0.04]} />
            <meshBasicMaterial map={tags[1]} transparent toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.15, 0.2]} intensity={0.6} distance={0.6} color="#ff4a8a" />
        </group>
        {/* グラス3：カクテルのようなソフトドリンク（2層の色、フルーツ） */}
        <group position={[0.6, 0.98, 0]}>
          <Glass geo={G.coupe} />
          <mesh position={[0, 0.128, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.052, 32]} />
            <meshStandardMaterial color="#3ad8ff" emissive="#1a8aff" emissiveIntensity={0.7} transparent opacity={0.9} />
          </mesh>
          <mesh position={[0, 0.122, 0]} scale={[1, 0.35, 1]}>
            <sphereGeometry args={[0.05, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#ff4ab8" emissive="#c8207a" emissiveIntensity={0.6} transparent opacity={0.9} />
          </mesh>
          {/* オレンジのスライス */}
          <mesh position={[0.05, 0.15, 0]} rotation={[0, 0, 0.6]}>
            <cylinderGeometry args={[0.025, 0.025, 0.006, 20]} />
            <meshStandardMaterial color="#ffa02a" emissive="#c86010" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, -0.04, 0.12]} rotation={[-1.2, 0, 0]}>
            <planeGeometry args={[0.16, 0.04]} />
            <meshBasicMaterial map={tags[2]} transparent toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.15, 0.2]} intensity={0.6} distance={0.6} color="#3ad8ff" />
        </group>
        {/* うしろの壁と、光る棚に並ぶボトル */}
        <mesh position={[0, 1.5, -1.05]}>
          <planeGeometry args={[6, 2]} />
          <meshStandardMaterial color="#0c1020" roughness={0.3} metalness={0.5} />
        </mesh>
        {[1.08, 1.5].map((y, row) => (
          <group key={row}>
            <mesh position={[0, y - 0.02, -0.92]}>
              <boxGeometry args={[4.4, 0.025, 0.22]} />
              <meshPhysicalMaterial color="#1a2234" roughness={0.1} clearcoat={1} />
            </mesh>
            <mesh position={[0, y - 0.035, -0.81]}>
              <boxGeometry args={[4.4, 0.008, 0.008]} />
              <meshBasicMaterial color={row ? '#ff4ab8' : '#3ad8ff'} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {Array.from({length: 36}).map((_, i) => {
          const row = i % 2;
          const col = ['#3ad8ff', '#ff4ab8', '#ffd24a', '#7aff8a', '#a86aff'][i % 5];
          return (
            <group key={i} position={[-2.0 + Math.floor(i / 2) * 0.235, row ? 1.5 : 1.08, -0.92]}>
              <mesh geometry={G.bottle}>
                <meshPhysicalMaterial color={col} emissive={col} emissiveIntensity={0.35} roughness={0.05} clearcoat={1} transparent opacity={0.75} />
              </mesh>
              <mesh position={[0, 0.27, 0]}>
                <cylinderGeometry args={[0.016, 0.016, 0.03, 12]} />
                <meshStandardMaterial color="#d8dce4" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          );
        })}
        <Bokeh f={f} z={-1.6} spread={[-3, 3]} y={[0.8, 2.4]} colors={['#ff6ab8', '#6ad8ff', '#b88aff', '#ffd27a']} size={0.05} n={24} />
      </Stage>
    </AbsoluteFill>
  );
};
