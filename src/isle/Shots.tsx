import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Human, Outfit, Pose, pose, walkPose, wavePose} from '../three/Human';
import {canvasTex} from '../sake/kit';
import {IslandStage, Campfire, islandH, Sky} from './World';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;

// 50 人の服（旅行者らしい明るい色）
const OUTS: Outfit[] = [
  {shirt: '#e8eef5', pants: '#2f3e5c'},
  {shirt: '#c94f4f', pants: '#3b3b44'},
  {shirt: '#4f7fc9', pants: '#c8b79a'},
  {shirt: '#f2c14e', pants: '#30343f'},
  {shirt: '#5aa36e', pants: '#4a3f35'},
  {shirt: '#9b6fc9', pants: '#26303d'},
  {shirt: '#f4a0a0', pants: '#e8e0d0'},
  {shirt: '#2a2c34', pants: '#6a5a4a'},
];
const SIT: Pose = pose({lHip: [1.45, 0.15], rHip: [1.45, 0.15], lKn: 1.4, rKn: 1.4, lSh: [0.5, 0.15], rSh: [0.5, 0.15], lEl: 0.8, rEl: 0.8, spine: 0.15});
// 砂の上にじかにすわる（足を前に投げ出す）：腰の高さが地面近くになるよう y を下げる
const SITG: Pose = pose({lHip: [1.5, 0.12], rHip: [1.5, 0.12], lKn: 0.15, rKn: 0.25, lSh: [0.3, 0.25], rSh: [0.3, 0.25], lEl: 0.3, rEl: 0.3, spine: -0.1});
const SITG_Y = -0.8;
// 丸太のいす（すわる人の腰の高さ 約0.5m）
const SEAT_Y = -0.45;
const LogSeat: React.FC<{p: V3; ry: number}> = ({p, ry}) => (
  <mesh position={[p[0], p[1] + 0.24, p[2]]} rotation={[0, ry, Math.PI / 2]} castShadow receiveShadow>
    <cylinderGeometry args={[0.22, 0.24, 1.0, 12]} />
    <meshStandardMaterial color="#6a4a2e" roughness={1} />
  </mesh>
);
const people50 = (seed: number, cx: number, cz: number, rx: number, rz: number) => {
  const r = mulberry32(seed);
  return Array.from({length: 50}).map((_, i) => {
    const x = cx + (r() - 0.5) * rx, z = cz + (r() - 0.5) * rz;
    return {x, z, y: Math.max(0, islandH(x, z)), ry: r() * 6.28, o: OUTS[i % OUTS.length], kid: i % 9 === 4, ph: r() * 6};
  });
};

// 難破して半分しずんだフェリー
const Wreck: React.FC<{p: V3; f: number}> = ({p, f}) => {
  const hull = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-9, 0);
    s.lineTo(8, 0);
    s.quadraticCurveTo(11, 0.5, 12, 3.2);
    s.lineTo(-9.5, 3.2);
    s.lineTo(-9, 0);
    const g = new THREE.ExtrudeGeometry(s, {depth: 5, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2});
    g.translate(0, 0, -2.5);
    return g;
  }, []);
  const name = canvasTex('wreckname', 512, 96, (g) => {
    g.fillStyle = '#f4f4f0';
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#1e3a7a';
    g.fillRect(0, 60, 512, 14);
    g.fillStyle = '#1a2a4a';
    for (let x = 30; x < 480; x += 46) g.fillRect(x, 20, 30, 26);
  });
  return (
    <group position={p} rotation={[0.12, 0.5, 0.22 + Math.sin(f * 0.02) * 0.01]}>
      <mesh geometry={hull} position={[0, -1.4, 0]} castShadow>
        <meshStandardMaterial color="#2a3a5a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.95, 0]} castShadow>
        <boxGeometry args={[21, 0.3, 5.4]} />
        <meshStandardMaterial color="#b83a2a" roughness={0.8} />
      </mesh>
      <mesh position={[-1, 3.4, 0]} castShadow>
        <boxGeometry args={[11, 2.6, 4.4]} />
        <meshStandardMaterial map={name} roughness={0.6} />
      </mesh>
      <mesh position={[-1, 5.2, 0]} castShadow>
        <boxGeometry args={[7, 1.2, 3.8]} />
        <meshStandardMaterial color="#f0f0ec" roughness={0.6} />
      </mesh>
      <mesh position={[-4, 6.8, 0]} castShadow>
        <cylinderGeometry args={[0.8, 0.9, 2.4, 16]} />
        <meshStandardMaterial color="#e8c030" roughness={0.6} />
      </mesh>
      {/* 煙（まだくすぶっている） */}
      {Array.from({length: 8}).map((_, i) => {
        const t = ((f * 0.01 + i / 8) % 1);
        return (
          <mesh key={i} position={[-4 - t * 6, 8 + t * 10, t * 3]} scale={1 + t * 3}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#5a5a5e" transparent opacity={0.35 * (1 - t)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// 1. 浜に取り残された 50 人と、沖の難破船
export const ArrivalShot: React.FC<{d: number; wide?: boolean}> = ({d, wide}) => {
  const f = useCurrentFrame();
  const cam: CamKey[] = wide
    ? [
        {f: 0, pos: [26, 30, 70], look: [0, 0, -6], fov: 46},
        {f: d, pos: [18, 24, 58], look: [0, 0, -6], fov: 46, ease: LIN},
      ]
    : [
        {f: 0, pos: [3, 2.0, -2], look: [0, 1.4, 22], fov: 52},
        {f: d, pos: [1.5, 2.2, -5], look: [0, 1.4, 22], fov: 52, ease: LIN},
      ];
  const ppl = useMemo(() => people50(3, 0, 6, 16, 7), []);
  return (
    <AbsoluteFill>
      <IslandStage f={f} cam={cam} sky="day">
        <Wreck p={[-14, 0, 44]} f={f} />
        {ppl.map((p, i) => (
          <Human key={i} position={[p.x, p.y + (i % 4 === 0 ? SITG_Y * (p.kid ? 0.7 : 1) : 0), p.z]} rotation={[0, Math.PI + Math.sin(f * 0.02 + p.ph) * 0.5, 0]} scale={p.kid ? 0.7 : 1} outfit={p.o} p={i % 4 === 0 ? SITG : i % 7 === 1 ? wavePose(f * 0.2 + p.ph) : pose({head: -0.05, lSh: [0.15, 0.1], rSh: [0.15, 0.1]})} />
        ))}
        {/* 浜に流れ着いた荷物 */}
        {Array.from({length: 8}).map((_, i) => {
          const r = mulberry32(i + 4);
          return (
            <mesh key={i} position={[(r() - 0.5) * 18, 0.2, 9 + r() * 2]} rotation={[0, r() * 3, 0]} castShadow>
              <boxGeometry args={[0.6, 0.4, 0.4]} />
              <meshStandardMaterial color={['#2a4a8a', '#c84a3a', '#3a3a3e', '#e8c030'][i % 4]} roughness={0.6} />
            </mesh>
          );
        })}
      </IslandStage>
    </AbsoluteFill>
  );
};

// 2. 水：小さな水たまりの取り合い → 雨水をためるしくみ
const Barrel: React.FC<{p: V3; fill: number}> = ({p, fill}) => (
  <group position={p}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.32, 0.3, 0.9, 20, 1, true]} />
      <meshStandardMaterial color="#2a5aa8" roughness={0.6} side={THREE.DoubleSide} />
    </mesh>
    {[0.15, 0.75].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.325, 0.02, 6, 24]} />
        <meshStandardMaterial color="#1a3a7a" />
      </mesh>
    ))}
    <mesh position={[0, 0.05 + fill * 0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.3, 20]} />
      <meshStandardMaterial color="#6ab8e0" roughness={0.05} metalness={0.2} />
    </mesh>
  </group>
);
const Tarp: React.FC<{p: V3; ry: number}> = ({p, ry}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(3, 3, 12, 12);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, -0.5 * (1 - (x * x) / 2.25) * (1 - (y * y) / 2.25));
    }
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh geometry={geo} position={[0, 1.6, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2a6ac8" roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      {[[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.85, z]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 1.7, 6]} />
          <meshStandardMaterial color="#7a5a3a" roughness={1} />
        </mesh>
      ))}
      {/* しずくが真ん中から落ちる */}
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
        <meshStandardMaterial color="#9ad0f0" transparent opacity={0.7} />
      </mesh>
    </group>
  );
};
export const WaterShot: React.FC<{d: number; switchAt: number}> = ({d, switchAt}) => {
  const f = useCurrentFrame();
  const after = f >= switchAt;
  const cam: CamKey[] = after
    ? [
        {f: switchAt, pos: [6, 3.2, 9], look: [-1, 1.0, -1], fov: 50},
        {f: d, pos: [4, 2.8, 7.5], look: [-1, 1.0, -1], fov: 50, ease: LIN},
      ]
    : [
        {f: 0, pos: [3, 3.0, 7], look: [0, 0.4, -1], fov: 50},
        {f: switchAt, pos: [2, 2.6, 6], look: [0, 0.4, -1], fov: 50, ease: LIN},
      ];
  const crowd = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: 16}).map((_, i) => {
      const a = (i / 16) * Math.PI * 2 + r() * 0.2;
      const rr = 1.2 + r() * 1.4;
      return {x: Math.cos(a) * rr, z: -1 + Math.sin(a) * rr, ry: -a - Math.PI / 2, o: OUTS[i % OUTS.length]};
    });
  }, []);
  const rain = useMemo(() => {
    const r = mulberry32(2);
    return Array.from({length: 260}).map(() => ({x: (r() - 0.5) * 24, z: -10 + r() * 22, ph: r()}));
  }, []);
  return (
    <AbsoluteFill>
      <IslandStage f={f} cam={cam} sky={after ? 'day' : 'noon'}>
        {!after && (
          <>
            {/* 小さな水たまり */}
            <mesh position={[0, 0.07, -1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[0.7, 24]} />
              <meshStandardMaterial color="#4a90b0" roughness={0.05} metalness={0.3} />
            </mesh>
            {crowd.map((c, i) => (
              <Human key={i} position={[c.x, Math.max(0, islandH(c.x, c.z)), c.z]} rotation={[0, c.ry + Math.sin(f * 0.1 + i) * 0.2, 0]} outfit={c.o} p={i % 3 === 0 ? pose({spine: 0.5, lSh: [1.2, 0.1], rSh: [1.2 + Math.sin(f * 0.3 + i) * 0.3, 0.1], lEl: 0.3, rEl: 0.3}) : pose({spine: 0.2, lSh: [0.6, 0.2], rSh: [0.9 + Math.sin(f * 0.25 + i) * 0.5, 0.3], rEl: 0.6})} />
            ))}
          </>
        )}
        {after && (
          <>
            <Tarp p={[-2, Math.max(0, islandH(-2, -2)), -2]} ry={0.3} />
            <Tarp p={[2.2, Math.max(0, islandH(2.2, -3)), -3]} ry={-0.2} />
            <Barrel p={[-2, Math.max(0, islandH(-2, -2)), -2]} fill={sm((f - switchAt) / 80) * 0.8} />
            <Barrel p={[2.2, Math.max(0, islandH(2.2, -3)), -3]} fill={sm((f - switchAt) / 90) * 0.7} />
            {[0, 1, 2, 3, 4].map((i) => (
              <Human key={i} position={[-3.5 + i * 1.6, 0.05, 0.8 + (i % 2) * 0.6]} rotation={[0, Math.PI + 0.3 * (i - 2), 0]} outfit={OUTS[i]} p={i % 2 ? pose({lSh: [2.6, 0.3], rSh: [2.6, 0.3], lEl: 0.3, rEl: 0.3}) : pose({lSh: [0.3, 0.2], rSh: [0.3, 0.2]})} />
            ))}
            {/* 雨 */}
            {rain.map((r, i) => {
              const y = 9 - ((f * 0.5 + r.ph * 9) % 9);
              return (
                <mesh key={i} position={[r.x, y, r.z]}>
                  <boxGeometry args={[0.01, 0.4, 0.01]} />
                  <meshBasicMaterial color="#cfe4f4" transparent opacity={0.6} />
                </mesh>
              );
            })}
          </>
        )}
      </IslandStage>
    </AbsoluteFill>
  );
};

// 3. 仕事を分ける：魚とり・木の実・小屋づくり・火の番
const Spear: React.FC = () => (
  <mesh position={[0, -0.4, 0]}>
    <cylinderGeometry args={[0.015, 0.015, 1.8, 6]} />
    <meshStandardMaterial color="#8a6a42" />
  </mesh>
);
export const WorkShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const cam: CamKey[] = [
    {f: 0, pos: [-9, 3.0, 12], look: [-2, 1.0, 0], fov: 50},
    {f: d, pos: [4, 3.4, 12], look: [1, 1.0, -1], fov: 50, ease: LIN},
  ];
  const fishers = [0, 1, 2].map((i) => ({x: -6 + i * 1.8, z: 12.5 + (i % 2) * 0.6}));
  const builders = [0, 1, 2, 3].map((i) => ({x: 3 + (i % 2) * 1.4, z: -2 + Math.floor(i / 2) * 1.6}));
  return (
    <AbsoluteFill>
      <IslandStage f={f} cam={cam} sky="day">
        {/* 浅瀬で魚をつく */}
        {fishers.map((p, i) => (
          <Human key={`f${i}`} position={[p.x, -0.3, p.z]} rotation={[0, Math.PI, 0]} outfit={OUTS[i + 1]} p={pose({spine: 0.3, rSh: [1.5 + Math.max(0, Math.sin(f * 0.15 + i * 2)) * 0.8, 0.1], rEl: 0.2, lSh: [0.6, 0.2], lEl: 0.5})} rHand={<Spear />} />
        ))}
        {/* 組みかけの小屋 */}
        <Hut p={[3.6, 0, -2.6]} ry={0.2} k={0.55 + 0.25 * sm(f / d)} />
        {builders.map((p, i) => (
          <Human key={`b${i}`} position={[p.x, Math.max(0, islandH(p.x, p.z)), p.z]} rotation={[0, -0.8 + i, 0]} outfit={OUTS[i + 4]} p={pose({spine: 0.2, rSh: [1.8 + Math.sin(f * 0.25 + i) * 0.6, 0.2], rEl: 0.6, lSh: [1.0, 0.2], lEl: 0.8})} />
        ))}
        {/* 火の番 */}
        <Campfire p={[-1.5, 0.05, 2]} f={f} k={1} smoke={1} />
        <LogSeat p={[-0.6, 0.05, 2.6]} ry={-2.2} />
        <Human position={[-0.6, 0.05 + SEAT_Y + 0.02, 2.6]} rotation={[0, -2.2, 0]} outfit={OUTS[7]} p={SIT} />
        {/* 木の実を運ぶ人 */}
        {[0, 1].map((i) => {
          const z = -6 + ((f * 0.04 + i * 3) % 8);
          return <Human key={`c${i}`} position={[-3 + i, Math.max(0, islandH(-3 + i, z)), z]} rotation={[0, 0, 0]} outfit={OUTS[i]} p={{...walkPose(f * 0.2 + i), lSh: [0.9, 0.1], rSh: [0.9, 0.1], lEl: 1.2, rEl: 1.2}} />;
        })}
      </IslandStage>
    </AbsoluteFill>
  );
};

// ヤシの葉ぶきの小屋（A 字の骨組みに、葉の束を下から重ねてふく。すそは葉先がたれる）。k = できあがり具合
const thatchTex = () =>
  canvasTex('thatch', 256, 128, (g) => {
    g.clearRect(0, 0, 256, 128);
    const r = mulberry32(3);
    for (let i = 0; i < 220; i++) {
      const x = r() * 256;
      const len = 70 + r() * 58;
      const c = ['#b89a58', '#a88a48', '#c8aa68', '#8a7038', '#9a8a40'][Math.floor(r() * 5)];
      g.strokeStyle = c;
      g.lineWidth = 2 + r() * 3;
      g.beginPath();
      g.moveTo(x, 0);
      g.quadraticCurveTo(x + (r() - 0.5) * 10, len * 0.5, x + (r() - 0.5) * 16, len);
      g.stroke();
    }
  });
export const Hut: React.FC<{p: V3; ry: number; k?: number; lit?: number}> = ({p, ry, k = 1, lit = 0}) => {
  const tt = thatchTex();
  const n = Math.round(k * 9);
  const slope = 0.68;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {/* 骨組み（丸太） */}
      {[-1.3, 0, 1.3].map((x) =>
        [-1, 1].map((s) => (
          <mesh key={`${x}${s}`} position={[x, 1.0, s * 0.72]} rotation={[-s * slope, 0, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.06, 2.5, 7]} />
            <meshStandardMaterial color="#6a4a2a" roughness={1} />
          </mesh>
        )),
      )}
      <mesh position={[0, 2.0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 3.2, 7]} />
        <meshStandardMaterial color="#6a4a2a" roughness={1} />
      </mesh>
      {/* 葉ぶき：上の段が下の段に重なるように、下から順に */}
      {[-1, 1].map((s) =>
        Array.from({length: n}).map((_, i) => {
          const t = i / 9;
          const y = 0.25 + t * 1.75;
          const z = s * (1.45 - t * 1.4);
          return (
            <mesh key={`${s}${i}`} position={[0, y + 0.14, z]} rotation={[-s * slope, 0, 0]} castShadow receiveShadow>
              <planeGeometry args={[3.0 + ((i * 7) % 3) * 0.06, 0.48]} />
              <meshStandardMaterial map={tt} transparent alphaTest={0.3} side={THREE.DoubleSide} roughness={1} emissive="#ffb060" emissiveIntensity={lit * 0.12} />
            </mesh>
          );
        }),
      )}
      {/* 奥の壁（編んだ葉） */}
      <mesh position={[0, 0.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.4, 1.6]} />
        <meshStandardMaterial map={tt} transparent alphaTest={0.3} side={THREE.DoubleSide} roughness={1} />
      </mesh>
      {lit > 0 && <pointLight position={[0, 0.8, 0]} intensity={2 * lit} distance={4} color="#ffb060" />}
    </group>
  );
};

// 魚を干す台
const FishRack: React.FC<{p: V3; ry: number}> = ({p, ry}) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[-1, 1].map((x) => (
      <mesh key={x} position={[x, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.4, 6]} />
        <meshStandardMaterial color="#6a4a2a" />
      </mesh>
    ))}
    <mesh position={[0, 1.35, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.03, 0.03, 2.2, 6]} />
      <meshStandardMaterial color="#6a4a2a" />
    </mesh>
    {Array.from({length: 7}).map((_, i) => (
      <mesh key={i} position={[-0.85 + i * 0.28, 1.12, 0]} scale={[0.07, 0.22, 0.03]} castShadow>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#a8b0b8" metalness={0.4} roughness={0.4} />
      </mesh>
    ))}
  </group>
);

// 4. 30 日後：村
export const VillageShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const cam: CamKey[] = [
    {f: 0, pos: [8, 9, 22], look: [0, 0.6, -4], fov: 50},
    {f: d, pos: [-6, 12, 24], look: [0, 0.4, -4], fov: 50, ease: LIN},
  ];
  const huts = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 9}).map((_, i) => {
      const a = (i / 9) * Math.PI * 1.6 + Math.PI * 1.2;
      const x = Math.cos(a) * 8, z = -3 + Math.sin(a) * 6;
      return {x, z, ry: -a + Math.PI / 2 + (r() - 0.5) * 0.3};
    });
  }, []);
  const ppl = useMemo(() => people50(11, 0, -2, 12, 8).slice(0, 30), []);
  return (
    <AbsoluteFill>
      <IslandStage f={f} cam={cam} sky="sunset">
        {huts.map((h, i) => (
          <Hut key={i} p={[h.x, Math.max(0, islandH(h.x, h.z)), h.z]} ry={h.ry} lit={1} />
        ))}
        <Campfire p={[0, 0.05, -3]} f={f} k={1.3} smoke={1} />
        <FishRack p={[4, 0.05, 2]} ry={0.4} />
        <FishRack p={[-4.5, 0.05, 1.5]} ry={-0.5} />
        {/* 畑（うね） */}
        {Array.from({length: 5}).map((_, i) => (
          <mesh key={`h${i}`} position={[-7 + i * 0.7, 0.12, -9]} castShadow receiveShadow>
            <boxGeometry args={[0.4, 0.2, 3]} />
            <meshStandardMaterial color="#6a4a2a" roughness={1} />
          </mesh>
        ))}
        {/* カヌー */}
        <mesh position={[6, 0.15, 9.5]} rotation={[0, 0.4, 0]} scale={[2.2, 0.3, 0.45]} castShadow>
          <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#7a5030" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        {ppl.map((p, i) => {
          const dancing = i % 5 === 0;
          return (
            <Human key={i} position={[p.x, Math.max(0, islandH(p.x, p.z)) + (i % 3 === 0 ? SITG_Y * (p.kid ? 0.7 : 1) : 0), p.z]} rotation={[0, p.ry + (dancing ? f * 0.05 : 0), 0]} scale={p.kid ? 0.7 : 1} outfit={p.o} p={i % 3 === 0 ? SITG : dancing ? wavePose(f * 0.25 + p.ph) : walkPose(f * 0.18 + p.ph, 0.4)} />
          );
        })}
      </IslandStage>
    </AbsoluteFill>
  );
};

// 5. 救助のヘリ。手を振る人と、振らない人
const Heli: React.FC<{p: V3; f: number}> = ({p, f}) => (
  <group position={p} rotation={[0.05, -0.4, Math.sin(f * 0.05) * 0.03]}>
    <mesh scale={[1.9, 1.0, 1.0]} castShadow>
      <sphereGeometry args={[1.1, 24, 16]} />
      <meshPhysicalMaterial color="#f4f4f2" roughness={0.3} clearcoat={1} />
    </mesh>
    <mesh position={[0, -0.2, 0]} scale={[1.92, 0.25, 1.02]}>
      <sphereGeometry args={[1.1, 24, 8]} />
      <meshStandardMaterial color="#1e4a9a" roughness={0.5} />
    </mesh>
    <mesh position={[1.4, 0.25, 0]} scale={[0.6, 0.55, 0.9]}>
      <sphereGeometry args={[1, 20, 12]} />
      <meshPhysicalMaterial color="#1a2a3a" roughness={0.05} clearcoat={1} />
    </mesh>
    <mesh position={[-3.2, 0.3, 0]} rotation={[0, 0, Math.PI / 2 - 0.08]} castShadow>
      <cylinderGeometry args={[0.18, 0.38, 3.6, 12]} />
      <meshPhysicalMaterial color="#f4f4f2" roughness={0.3} clearcoat={1} />
    </mesh>
    <mesh position={[-5.0, 0.8, 0]} castShadow>
      <boxGeometry args={[0.8, 1.2, 0.12]} />
      <meshStandardMaterial color="#1e4a9a" />
    </mesh>
    <mesh position={[-5.0, 0.9, 0.12]} rotation={[0, 0, f * 1.4]}>
      <boxGeometry args={[1.4, 0.1, 0.02]} />
      <meshStandardMaterial color="#3a3a3e" />
    </mesh>
    {/* メインローター */}
    <mesh position={[0, 1.25, 0]}>
      <cylinderGeometry args={[0.15, 0.2, 0.4, 12]} />
      <meshStandardMaterial color="#5a5c60" />
    </mesh>
    <group position={[0, 1.5, 0]} rotation={[0, f * 0.9, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, 0, 0]}>
          <boxGeometry args={[9, 0.04, 0.3]} />
          <meshStandardMaterial color="#2a2a2e" transparent opacity={0.55} />
        </mesh>
      ))}
    </group>
    <mesh position={[0, 1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[4.5, 40]} />
      <meshBasicMaterial color="#9aa0a8" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    {/* スキッド */}
    {[-0.7, 0.7].map((z) => (
      <group key={z}>
        <mesh position={[0, -1.35, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 3, 8]} />
          <meshStandardMaterial color="#3a3a3e" metalness={0.6} />
        </mesh>
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} position={[x, -1.05, z]}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 6]} />
            <meshStandardMaterial color="#3a3a3e" />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);
export const RescueShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const hp: V3 = [-2 + Math.sin(f * 0.01) * 0.5, 12 - sm(f / 120) * 3, 18 - sm(f / 120) * 8];
  const cam: CamKey[] = [
    {f: 0, pos: [0.5, 1.7, 0.5], look: [-1.5, 6, 16], fov: 54},
    {f: 110, pos: [0.8, 2.0, -0.5], look: [-1.5, 4.5, 12], fov: 54, ease: LIN},
    {f: 111, pos: [4.2, 2.3, 1.8], look: [-0.5, 0.8, -6], fov: 52},
    {f: 220, pos: [3.4, 2.2, 1.0], look: [-0.5, 0.8, -6], fov: 52, ease: LIN},
    {f: 221, pos: [9, 9, -16], look: [-1, 3.5, 6], fov: 52},
    {f: d, pos: [7, 10, -18], look: [-1, 3.5, 6], fov: 52, ease: LIN},
  ];
  const wavers = useMemo(() => people50(21, 0, 5, 14, 6).slice(0, 34), []);
  const stayers = [0, 1, 2, 3, 4, 5].map((i) => ({x: -4 + i * 1.6, z: -4.5 - (i % 2) * 0.8}));
  return (
    <AbsoluteFill>
      <IslandStage f={f} cam={cam} sky="day">
        <Heli p={hp} f={f} />
        {/* ダウンウォッシュの波紋 */}
        {[0, 1, 2].map((i) => {
          const t = ((f * 0.03 + i / 3) % 1);
          return (
            <mesh key={i} position={[hp[0], -0.05, hp[2]]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1 + t * 7, 1.3 + t * 7, 40]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.4 * (1 - t)} depthWrite={false} />
            </mesh>
          );
        })}
        {wavers.map((p, i) => (
          <Human key={i} position={[p.x, Math.max(0, islandH(p.x, p.z)), p.z]} rotation={[0, (p.ry % 0.6) - 0.3, 0]} scale={p.kid ? 0.7 : 1} outfit={p.o} p={wavePose(f * 0.3 + p.ph, i % 2 === 0)} />
        ))}
        {/* 村の前にすわったまま、手を振らない人たち */}
        <Hut p={[-2, Math.max(0, islandH(-2, -8)), -8]} ry={0.1} lit={0.3} />
        <Hut p={[3, Math.max(0, islandH(3, -8.5)), -8.5]} ry={-0.2} lit={0.3} />
        <Campfire p={[0, 0.05, -5.5]} f={f} k={0.8} smoke={0.6} />
        {stayers.map((p, i) => (
          <group key={`s${i}`}>
            <LogSeat p={[p.x, Math.max(0, islandH(p.x, p.z)), p.z]} ry={Math.PI * 0.1 * (i - 2.5)} />
            <Human position={[p.x, Math.max(0, islandH(p.x, p.z)) + SEAT_Y + 0.02, p.z]} rotation={[0, Math.PI * 0.1 * (i - 2.5), 0]} outfit={OUTS[(i + 3) % OUTS.length]} p={SIT} />
          </group>
        ))}
      </IslandStage>
    </AbsoluteFill>
  );
};
export type {Sky};
