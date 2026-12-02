import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {Human, Outfit, walkPose, pose} from '../three/Human';
import {mulberry32} from '../lib/rand';
import {textTex, canvasTex, woodTex} from '../sake/kit';

// 夏の夜の阿波踊り（徳島）：提灯が道の上に何列もつられ、両側に町家と見物の人。
// 女踊り（編笠・浴衣・両手を高く）と男踊り（はっぴ・腰を落として）の「連」が手前へ進む。
// 提灯が奥から順に消えていき、最後に踊り手が光の粒になって消える。
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const ROWS = 9; // 提灯の列（道を横切る綱）
const rowZ = (i: number) => -40 + i * 4.6;

// 提灯：ふくらんだ胴・骨（輪）・上下の黒い枠・文字
const Chochin: React.FC<{p: [number, number, number]; on: number; tex: THREE.Texture; sway: number}> = ({p, on, tex, sway}) => (
  <group position={p} rotation={[0, 0, sway]}>
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.005, 0.005, 0.2, 4]} />
      <meshStandardMaterial color="#222" />
    </mesh>
    <mesh scale={[0.2, 0.27, 0.2]}>
      <sphereGeometry args={[1, 20, 16]} />
      <meshStandardMaterial map={tex} color={on > 0.05 ? '#ffffff' : '#7a6a60'} emissive="#ff9a4a" emissiveMap={tex} emissiveIntensity={on * 1.6} roughness={0.7} />
    </mesh>
    {[-0.16, -0.08, 0, 0.08, 0.16].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[Math.sqrt(1 - (y / 0.27) ** 2) * 0.201, 0.004, 4, 24]} />
        <meshStandardMaterial color="#5a2a1a" transparent opacity={0.5} />
      </mesh>
    ))}
    {[0.25, -0.25].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} />
        <meshStandardMaterial color="#1a1412" roughness={0.5} />
      </mesh>
    ))}
  </group>
);

// 町家（2 階建て、格子、のれん、明かりのもれる窓）
const Machiya: React.FC<{x: number; z: number; side: number; idx: number; light: number}> = ({x, z, side, idx, light}) => {
  const wood = woodTex('awawood' + (idx % 3), ['#4a3020', '#3a2618', '#5a3a26'][idx % 3], [1, 1]);
  const lattice = canvasTex('awalattice', 256, 256, (g) => {
    g.fillStyle = '#1a0e06';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#ffcf8a';
    for (let i = 0; i < 16; i++) g.fillRect(i * 16 + 4, 0, 9, 256);
  });
  const w = 4.2;
  return (
    <group position={[x, 0, z]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <mesh position={[0, 1.6, -1.5]}>
        <boxGeometry args={[w, 3.2, 3]} />
        <meshStandardMaterial map={wood} roughness={0.85} />
      </mesh>
      {/* 1 階の格子戸（中から明かり） */}
      <mesh position={[0, 1.05, 0.01]}>
        <planeGeometry args={[w * 0.8, 1.9]} />
        <meshStandardMaterial map={lattice} emissive="#ffb060" emissiveMap={lattice} emissiveIntensity={0.9 * light} />
      </mesh>
      {/* ひさし（瓦） */}
      <mesh position={[0, 2.35, 0.45]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[w + 0.2, 0.08, 1.1]} />
        <meshStandardMaterial color="#2a2c30" roughness={0.6} />
      </mesh>
      {/* 2 階の窓 */}
      <mesh position={[0, 2.95, 0.01]}>
        <planeGeometry args={[w * 0.6, 0.6]} />
        <meshStandardMaterial map={lattice} emissive="#ffb060" emissiveMap={lattice} emissiveIntensity={0.6 * light} />
      </mesh>
      {/* 屋根 */}
      <mesh position={[0, 3.45, -1.5]} rotation={[0, Math.PI / 4, 0]} scale={[1.55, 0.55, 1.55]}>
        <coneGeometry args={[2.6, 1.2, 4]} />
        <meshStandardMaterial color="#2a2c30" roughness={0.6} />
      </mesh>
    </group>
  );
};

// 編笠：半月形に折った笠（正面から見ると「∩」の形、前後に少し厚みがある）
const hatGeo = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(-0.19, 0);
  sh.quadraticCurveTo(-0.2, 0.2, 0, 0.21);
  sh.quadraticCurveTo(0.2, 0.2, 0.19, 0);
  sh.lineTo(-0.19, 0);
  const g = new THREE.ExtrudeGeometry(sh, {depth: 0.16, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16});
  g.translate(0, 0, -0.08);
  return g;
})();
const Hat: React.FC = () => (
  <group position={[0, 1.72, 0.02]} rotation={[-0.12, 0, 0]}>
    <mesh geometry={hatGeo}>
      <meshStandardMaterial color="#c8a868" roughness={0.9} />
    </mesh>
    {/* 笠のふちの赤いひも */}
    <mesh position={[0, 0.01, 0]}>
      <boxGeometry args={[0.4, 0.014, 0.19]} />
      <meshStandardMaterial color="#9a2a2a" />
    </mesh>
  </group>
);

type Dancer = {x: number; z0: number; female: boolean; ph: number; outfit: Outfit};

export const AwaShot: React.FC<{d: number; offAt: number}> = ({d, offAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.5, 1.2, 4.0], look: [0, 1.9, -10], fov: 52},
    {f: d, pos: [-0.3, 1.45, 3.2], look: [0, 1.8, -10], fov: 50, ease: (t) => t},
  ];
  // 提灯の列ごとの明るさ：奥の列から順に消える
  const rowOn = (i: number) => 1 - sm((f - offAt - (ROWS - 1 - i) * 5) / 6);
  const allOff = sm((f - offAt - ROWS * 5) / 20);
  const tex = useMemo(() => textTex('awachochin', ['阿波'], {w: 128, h: 256, bg: '#f4ece0', fg: '#b8281e', size: 62, vertical: true}), []);
  const tex2 = useMemo(() => textTex('awachochin2', ['踊'], {w: 128, h: 256, bg: '#d8301e', fg: '#1a1a1a', size: 70, vertical: true}), []);
  const dancers = useMemo<Dancer[]>(() => {
    const r = mulberry32(8);
    const yukata: Outfit[] = [
      {shirt: '#2a3a8a', pants: '#2a3a8a', skin: '#efcdb0', hair: '#1a1410', shoes: '#c8a070'},
      {shirt: '#c83a5a', pants: '#c83a5a', skin: '#f0d0b8', hair: '#1a1410', shoes: '#c8a070'},
      {shirt: '#f0f0f0', pants: '#2a4a8a', skin: '#e8c4a4', hair: '#1a1410', shoes: '#c8a070'},
    ];
    const a: Dancer[] = [];
    for (let i = 0; i < 12; i++) {
      const female = i < 8;
      a.push({x: female ? -1.2 + (i % 4) * 0.8 : -1.0 + (i % 4) * 0.7, z0: female ? -4.5 - Math.floor(i / 4) * 1.8 : -8.6 - Math.floor((i - 8) / 4) * 1.8, female, ph: r() * 0.6, outfit: female ? yukata[i % 2] : yukata[2]});
    }
    return a;
  }, []);
  const crowd = useMemo(() => {
    const r = mulberry32(3);
    return Array.from({length: 26}).map((_, i) => ({x: (i % 2 ? 1 : -1) * (3.0 + r() * 0.6), z: -34 + r() * 34, ry: (i % 2 ? -1 : 1) * (Math.PI / 2 - 0.3), c: ['#e8eef5', '#2a3a5a', '#c84a4a', '#f2c14e', '#5aa36e'][Math.floor(r() * 5)]}));
  }, []);
  const speed = 0.55; // m/秒（踊りながらゆっくり進む）
  return (
    <AbsoluteFill>
      <Stage bg="#0a0c1c" shadows={false} fog={['#120e1c', 14, 48]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#4a4a8a', '#1a100a', 0.35]} />
        <ambientLight intensity={0.08 + 0.12 * (1 - allOff)} />
        {/* 月 */}
        <mesh position={[8, 22, -60]}>
          <circleGeometry args={[2, 32]} />
          <meshBasicMaterial color="#f8f0d0" toneMapped={false} />
        </mesh>
        {/* 道（石だたみ風） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -15]}>
          <planeGeometry args={[7, 60]} />
          <meshStandardMaterial map={canvasTex('awaroad', 256, 256, (g) => {
            g.fillStyle = '#3a3634';
            g.fillRect(0, 0, 256, 256);
            const r = mulberry32(2);
            for (let i = 0; i < 400; i++) {
              const c = 50 + r() * 30;
              g.fillStyle = `rgb(${c},${c * 0.95},${c * 0.9})`;
              g.fillRect(r() * 256, r() * 256, 3, 3);
            }
          }, [2, 16])} roughness={0.75} metalness={0.1} />
        </mesh>
        {[-1, 1].map((s) =>
          Array.from({length: 12}).map((_, i) => <Machiya key={`${s}${i}`} x={s * 5.2} z={-46 + i * 4.3} side={s} idx={i + (s > 0 ? 5 : 0)} light={1 - allOff * 0.8} />),
        )}
        {/* 提灯の列（道を横切る綱に、提灯が並ぶ） */}
        {Array.from({length: ROWS}).map((_, i) => {
          const z = rowZ(i);
          const on = rowOn(i);
          return (
            <group key={i}>
              <mesh position={[0, 3.62, z]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.01, 0.01, 7.6, 4]} />
                <meshStandardMaterial color="#222" />
              </mesh>
              {Array.from({length: 9}).map((_, j) => {
                const x = -3.2 + j * 0.8;
                const sag = 0.18 * (1 - (x / 3.4) ** 2);
                return <Chochin key={j} p={[x, 3.3 - sag, z]} on={on} tex={j % 2 ? tex2 : tex} sway={Math.sin(f * 0.05 + i + j) * 0.05} />;
              })}
              {on > 0.02 && <pointLight position={[0, 3.0, z]} intensity={5 * on} distance={9} color="#ff9a50" />}
            </group>
          );
        })}
        {/* 見物の人（両側） */}
        {crowd.map((c, i) => (
          <Human key={i} position={[c.x, 0, c.z]} rotation={[0, c.ry, 0]} outfit={{shirt: c.c, pants: '#2a2a30'}} p={pose({lSh: [0.2, 0.1], rSh: [0.3 + 0.2 * Math.sin(f * 0.2 + i), 0.1], rEl: 1.2})} scale={0.98} />
        ))}
        {/* 踊り手の「連」 */}
        {dancers.map((dc, i) => {
          const dist = (speed * f) / 30;
          const z = dc.z0 + dist;
          const ph = (dist / 0.9) * Math.PI * 2 + dc.ph * 6;
          const fade = sm((f - offAt - ROWS * 5 - 4 - i * 2) / 18);
          if (fade >= 1) return null;
          const base = walkPose(ph, 0.55);
          const p = dc.female
            ? {...base, spine: -0.05, lSh: [2.75 + 0.18 * Math.sin(ph), 0.32] as [number, number], rSh: [2.75 + 0.18 * Math.sin(ph + Math.PI), 0.32] as [number, number], lEl: 0.55, rEl: 0.55}
            : {...base, spine: 0.25, lKn: base.lKn + 0.35, rKn: base.rKn + 0.35, lSh: [1.3 + 0.35 * Math.sin(ph), 0.45] as [number, number], rSh: [1.3 + 0.35 * Math.sin(ph + Math.PI), 0.45] as [number, number], lEl: 1.1, rEl: 1.1};
          const y = dc.female ? 0.04 * Math.abs(Math.sin(ph)) : -0.12 + 0.05 * Math.abs(Math.sin(ph));
          return (
            <group key={i} position={[dc.x, y, z]}>
              <group scale={[1 - fade * 0.7, Math.max(0.001, 1 - fade), 1 - fade * 0.7]}>
              <Human outfit={dc.outfit} p={p} />
              {/* 浴衣のすそ */}
              {dc.female && (
                <mesh position={[0, 0.55, 0]}>
                  <cylinderGeometry args={[0.17, 0.22, 0.85, 18, 1, true]} />
                  <meshStandardMaterial color={dc.outfit.shirt} roughness={0.8} side={THREE.DoubleSide} />
                </mesh>
              )}
              {/* 帯 */}
              <mesh position={[0, 1.0, 0]}>
                <cylinderGeometry args={[0.175, 0.175, 0.14, 18]} />
                <meshStandardMaterial color={dc.female ? '#e8c040' : '#1a1a2a'} roughness={0.6} />
              </mesh>
              {dc.female ? <Hat /> : (
                <mesh position={[0, 1.76, 0]} rotation={[0.2, 0, 0]}>
                  <torusGeometry args={[0.1, 0.022, 8, 20]} />
                  <meshStandardMaterial color="#f0f0f0" />
                </mesh>
              )}
              </group>
              {fade > 0 && (
                <group>
                  {Array.from({length: 14}).map((_, k) => {
                    const r = mulberry32(i * 31 + k);
                    return (
                      <mesh key={k} position={[(r() - 0.5) * 0.6, 0.2 + r() * 1.6 + fade * 1.5 * (0.5 + r()), (r() - 0.5) * 0.4]} scale={0.03 * (1 - fade * 0.6)}>
                        <sphereGeometry args={[1, 6, 4]} />
                        <meshBasicMaterial color="#ffc070" toneMapped={false} transparent opacity={Math.sin(fade * Math.PI)} />
                      </mesh>
                    );
                  })}
                </group>
              )}
              {fade > 0 && (
                <mesh position={[0, 0.9, 0]} scale={[0.5, 1.1, 0.5]}>
                  <sphereGeometry args={[1, 12, 10]} />
                  <meshBasicMaterial color="#ffb860" transparent opacity={Math.sin(fade * Math.PI) * 0.25} depthWrite={false} toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
