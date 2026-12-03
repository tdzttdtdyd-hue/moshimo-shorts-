import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, walkPose, pose, Outfit} from '../three/Human';
import {mulberry32, fbm3} from '../lib/rand';
import {EnvMap} from '../three/EnvMap';
import {canvasTex} from '../sake/kit';

// 琵琶湖（1 = 10m）。湖の底は岸から中央へ深くなる。level=1 で満水、0 で干上がり
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
// 湖の形：南北に細長い（-z が北）。r < 1 が湖
const lakeR = (x: number, z: number) => {
  // 北の大きな湖（北湖）と、琵琶湖大橋から南の細い湖（南湖）。北の端は少し西へ曲がる
  const w = 38 + 112 * sm((230 - z) / 140) * (1 - 0.35 * sm((-250 - z) / 150));
  const cx = -30 * sm((-150 - z) / 200) + 18 * sm((z - 200) / 100);
  const nx = (x - cx) / w, nz = z / 430;
  return Math.max(Math.abs(nx) * (1 + nz * nz * 0.3), Math.abs(nz)) * 0.6 + Math.hypot(nx, nz) * 0.4 + fbm3(x * 0.012, 0, z * 0.012, 3, 3) * 0.07;
};
const groundH = (x: number, z: number) => {
  const r = lakeR(x, z);
  const n = fbm3(x * 0.02, 0, z * 0.02, 5, 4);
  if (r < 1) return -0.4 - 9.6 * Math.pow(1 - r, 0.7) + n * 0.25 * (1 - r); // 湖の底（最深 約100m を 10 に）
  // 岸から外は田んぼの平地 → 山なみ（比良山地・鈴鹿）
  return 0.3 + Math.max(0, r - 1.25) * 30 * (0.6 + Math.max(0, n)) + n * 0.4;
};

const Terrain: React.FC<{level: number}> = ({level}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1400, 1400, 300, 300);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const h = groundH(x, z);
      p.setY(i, h);
      const r = lakeR(x, z);
      const n = fbm3(x * 0.05, 0, z * 0.05, 9, 3);
      if (r < 1) {
        // 湖の底：岸ぞいは砂、深いところは灰色の泥、ひび割れ
        c.set('#b8a888').lerp(new THREE.Color('#6a6458'), sm((-h - 1) / 6));
        c.lerp(new THREE.Color('#4a4a40'), Math.max(0, n) * 0.4);
      } else if (h < 3) {
        // 田んぼ（緑と黄色のまだら）と町
        c.set(n > 0.1 ? '#7a9a4a' : '#9aa85a').lerp(new THREE.Color('#c8c0a8'), Math.max(0, -n) * 0.6);
      } else {
        c.set('#3e5a32').lerp(new THREE.Color('#2e4a2a'), Math.max(0, n));
      }
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  void level;
  return (
    <group>
      <mesh geometry={geo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      {/* 外側の山なみ（遠景） */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
        <ringGeometry args={[690, 4000, 64]} />
        <meshStandardMaterial color="#3e5a32" roughness={1} />
      </mesh>
    </group>
  );
};

const Water: React.FC<{level: number; f: number}> = ({level, f}) => {
  if (level <= 0.01) return null;
  const y = -10 + level * 10.0;
  return (
    <group>
    {Array.from({length: 160}).map((_, i) => {
      const r = mulberry32(i + 11);
      const x = (r() - 0.5) * 260, z = (r() - 0.5) * 760;
      const tw = Math.max(0, Math.sin(f * 0.15 + i * 1.7));
      return (
        <mesh key={i} position={[x + Math.sin(f * 0.02 + i) * 3, y + 0.05, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.5 * tw, 0.25 * tw, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#e8f4ff" transparent opacity={0.6 * tw} depthWrite={false} toneMapped={false} />
        </mesh>
      );
    })}
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[700, 1000, 1, 1]} />
      <meshPhysicalMaterial color="#2a6a8a" roughness={0.08 + Math.sin(f * 0.05) * 0.01} metalness={0.2} clearcoat={0.8} transparent opacity={0.88} />
    </mesh>
    </group>
  );
};

// 琵琶湖大橋（湖の南の細いところにかかる）
const Bridge: React.FC = () => (
  <group position={[0, 0, 300]} rotation={[0, 0.15, 0]}>
    {Array.from({length: 24}).map((_, i) => {
      const x = -110 + i * 9.6;
      const top = 2.2 + 3.2 * Math.max(0, 1 - Math.abs(x) / 40);
      return (
        <group key={i}>
          <mesh position={[x, top / 2 - 6, 0]} castShadow>
            <boxGeometry args={[0.6, top + 12, 0.8]} />
            <meshStandardMaterial color="#d8d4cc" roughness={0.8} />
          </mesh>
        </group>
      );
    })}
    {Array.from({length: 23}).map((_, i) => {
      const x0 = -110 + i * 9.6, x1 = x0 + 9.6;
      const h = (x: number) => 2.2 + 3.2 * Math.max(0, 1 - Math.abs(x) / 40);
      const a = Math.atan2(h(x1) - h(x0), 9.6);
      return (
        <mesh key={`d${i}`} position={[(x0 + x1) / 2, (h(x0) + h(x1)) / 2 + 0.3, 0]} rotation={[0, 0, a]} castShadow>
          <boxGeometry args={[9.8, 0.6, 2.4]} />
          <meshStandardMaterial color="#e8e4dc" roughness={0.7} />
        </mesh>
      );
    })}
  </group>
);

// 湖底に沈んでいた船・土器・遺跡（湖底遺跡）と、魚
const Relics: React.FC<{k: number; f: number}> = ({k, f}) => {
  const pots = useMemo(() => {
    const r = mulberry32(6);
    return Array.from({length: 26}).map(() => ({x: (r() - 0.5) * 60, z: -60 + (r() - 0.5) * 80, ry: r() * 6, tilt: r() * 1.2, s: 0.5 + r() * 0.5}));
  }, []);
  if (k <= 0) return null;
  const pot = (s: number) => (
    <group scale={s}>
      <mesh>
        <latheGeometry args={[[[0, 0], [0.5, 0.05], [0.8, 0.5], [0.75, 1.0], [0.45, 1.3], [0.5, 1.45], [0.45, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)), 18]} />
        <meshStandardMaterial color="#9a6a4a" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
  return (
    <group>
      {pots.map((p, i) => (
        <group key={i} position={[p.x, groundH(p.x, p.z) + 0.1, p.z]} rotation={[p.tilt, p.ry, 0]}>
          {pot(p.s)}
        </group>
      ))}
      {/* 木の丸木舟 */}
      {[[-10, -40, 0.4], [18, -75, 2.1]].map(([x, z, ry], i) => (
        <mesh key={`b${i}`} position={[x, groundH(x, z) + 0.3, z]} rotation={[0.1, ry, 0.15]} scale={[5, 0.6, 0.9]} castShadow>
          <sphereGeometry args={[1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#4a3020" roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* 石を組んだ古い建物の跡（柱の穴と石垣） */}
      {Array.from({length: 16}).map((_, i) => {
        const x = -4 + (i % 4) * 3, z = -55 + Math.floor(i / 4) * 3;
        return (
          <mesh key={`s${i}`} position={[x, groundH(x, z) + 0.3, z]} castShadow>
            <cylinderGeometry args={[0.35, 0.4, 0.8, 8]} />
            <meshStandardMaterial color="#5a4a3a" roughness={1} />
          </mesh>
        );
      })}
      {/* 取り残された魚が水たまりで跳ねる */}
      {Array.from({length: 8}).map((_, i) => {
        const r = mulberry32(i + 20);
        const x = (r() - 0.5) * 40, z = -30 + (r() - 0.5) * 40;
        const jump = Math.max(0, Math.sin(f * 0.25 + i * 1.3)) * 0.8;
        return (
          <group key={`f${i}`} position={[x, groundH(x, z) + 0.2 + jump, z]} rotation={[0, r() * 6, jump * 1.5]}>
            <mesh scale={[0.5, 0.15, 0.12]}>
              <sphereGeometry args={[1, 14, 8]} />
              <meshStandardMaterial color="#a8b8c0" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// 1. 上空から見た琵琶湖：水がみるみる引いていく
export const LakeShot: React.FC<{d: number; drainFrom?: number; drainTo?: number; level0?: number; level1?: number; cam: 'high' | 'shore' | 'bed'}> = ({d, level0 = 1, level1 = 1, cam}) => {
  const f = useCurrentFrame();
  const level = level0 + (level1 - level0) * sm(f / d);
  const keys: CamKey[] =
    cam === 'high'
      ? [
          {f: 0, pos: [160, 560, 420], look: [0, 0, -40], fov: 52},
          {f: d, pos: [130, 500, 380], look: [0, -4, -40], fov: 52, ease: LIN},
        ]
      : cam === 'shore'
        ? [
            {f: 0, pos: [160, 6, 140], look: [30, -4, -100], fov: 46},
            {f: d, pos: [110, 14, 90], look: [-10, -5, -120], fov: 50, ease: LIN},
          ]
        : [
            {f: 0, pos: [14, 2.0, -20], look: [0, -8, -55], fov: 50},
            {f: d, pos: [8, 2.5, -26], look: [-2, -8.5, -58], fov: 50, ease: LIN},
          ];
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d0e0ec', 1400, 4000]}>
        <CameraRig keys={keys} far={8000} near={cam === 'bed' ? 0.3 : 4} />
        <EnvMap intensity={0.3} />
        <SkyDome top="#3f7fcf" horizon="#e0ecf4" sunDir={[0.5, 0.6, 0.4]} radius={1600} />
        <hemisphereLight args={['#e8f0ff', '#6a6a4a', 0.9]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[400, 600, 300]} intensity={2.4} color="#fff2dc" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-500} shadow-camera-right={500} shadow-camera-top={500} shadow-camera-bottom={-500} shadow-camera-far={2000} shadow-bias={-0.0006} />
        <Terrain level={level} />
        <Water level={level} f={f} />
        <Bridge />
        <Relics k={level < 0.6 ? 1 : 0} f={f} />
        {/* 岸の町（湖岸の家とビル） */}
        {Array.from({length: 160}).map((_, i) => {
          const r = mulberry32(i + 70);
          const a = r() * Math.PI * 2;
          const rr = 1.05 + r() * 0.12;
          const x = Math.cos(a) * 140 * rr, z = Math.sin(a) * 420 * rr;
          const h = 1 + r() * (i % 9 === 0 ? 6 : 2);
          return (
            <mesh key={i} position={[x, groundH(x, z) + h / 2, z]} castShadow>
              <boxGeometry args={[3, h, 3]} />
              <meshStandardMaterial color={['#e8e4dc', '#c8c4bc', '#d8d0c0'][i % 3]} roughness={0.8} />
            </mesh>
          );
        })}
        {/* 取り残された観光船 */}
        <group position={[40, Math.max(groundH(40, 120), -10 + level * 10.1) + 0.6, 120]} rotation={[0, 0.6, level < 0.2 ? 0.12 : 0]}>
          <mesh castShadow scale={[10, 1.6, 3]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.6, 0]} castShadow scale={[6, 1.6, 2.6]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#e8eef2" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.2, 0]} scale={[10.05, 0.3, 3.05]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#2a6ac8" />
          </mesh>
        </group>
      </Stage>
    </AbsoluteFill>
  );
};

// 2. 蛇口から水が出ない（大阪の台所）
export const TapShot: React.FC<{d: number; stopAt: number}> = ({d, stopAt}) => {
  const f = useCurrentFrame();
  const flow = 1 - sm((f - stopAt) / 20);
  const keys: CamKey[] = [
    {f: 0, pos: [-0.55, 1.45, 1.05], look: [0.05, 1.05, -0.3], fov: 46},
    {f: d, pos: [0.1, 1.28, 0.7], look: [0.0, 1.02, -0.3], fov: 42, ease: LIN},
  ];
  const tiles = canvasTex('biwa_tiles', 256, 256, (g) => {
    g.fillStyle = '#e8ecef';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#c8ccd0';
    g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 32) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
  }, [6, 3]);
  return (
    <AbsoluteFill>
      <Stage bg="#e8e4dc" shadows>
        <CameraRig keys={keys} far={8000} />
        <EnvMap intensity={0.8} />
        <hemisphereLight args={['#ffffff', '#b8b0a4', 0.8]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[1, 3, 2]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh position={[0, 1.3, -0.5]}>
          <planeGeometry args={[4, 1.6]} />
          <meshStandardMaterial map={tiles} roughness={0.3} />
        </mesh>
        {/* シンク（ステンレス） */}
        <mesh position={[0, 0.88, 0]} receiveShadow>
          <boxGeometry args={[2.4, 0.04, 0.9]} />
          <meshStandardMaterial color="#d8dce0" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[0.8, 0.18, 0.5]} />
          <meshStandardMaterial color="#b8bcc2" metalness={0.95} roughness={0.2} side={THREE.BackSide} />
        </mesh>
        {/* 蛇口 */}
        <group position={[0, 0.9, -0.32]}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.03, 0.035, 0.36, 18]} />
            <meshStandardMaterial color="#e8eaee" metalness={1} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.34, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.22, 16]} />
            <meshStandardMaterial color="#e8eaee" metalness={1} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.43, -0.02]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.05, 0.02, 0.18]} />
            <meshStandardMaterial color="#e8eaee" metalness={1} roughness={0.1} />
          </mesh>
          {/* 水の流れ → ぽたぽた → 止まる */}
          {flow > 0.05 && (
            <mesh position={[0, 0.12, 0.2]}>
              <cylinderGeometry args={[0.012 * flow, 0.014 * flow, 0.4, 12]} />
              <meshPhysicalMaterial color="#d8f0ff" roughness={0.05} transmission={0.6} transparent opacity={0.75} />
            </mesh>
          )}
          {flow <= 0.05 && f < stopAt + 70 && (
            <mesh position={[0, 0.28 - ((f - stopAt) % 20) * 0.02, 0.2]}>
              <sphereGeometry args={[0.012, 10, 8]} />
              <meshPhysicalMaterial color="#d8f0ff" roughness={0.05} transparent opacity={0.8} />
            </mesh>
          )}
        </group>
        {/* コップを持つ手の人 */}
        <Human position={[0.75, 0, 0.1]} rotation={[0, -Math.PI / 2 - 0.4, 0]} outfit={{shirt: '#f0c8a0', pants: '#3a3a40', hair: '#2a2018'}} p={pose({head: 0.3, rSh: [1.0, 0.1], rEl: 0.9})} rHand={<mesh position={[0, -0.06, 0.05]}><cylinderGeometry args={[0.035, 0.03, 0.1, 14, 1, true]} /><meshPhysicalMaterial color="#e8f4ff" transparent opacity={0.4} roughness={0.05} side={THREE.DoubleSide} /></mesh>} />
      </Stage>
    </AbsoluteFill>
  );
};

// 3. オチ：干上がった湖の底で、発掘ブーム（大勢がシャベルで掘る、テント、ロープの区画、見物人）
export const DigShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [10, 4, -30], look: [0, -8, -58], fov: 50},
    {f: d, pos: [22, 14, -24], look: [0, -8, -60], fov: 52, ease: LIN},
  ];
  const diggers = useMemo(() => {
    const r = mulberry32(3);
    return Array.from({length: 30}).map((_, i) => ({x: -14 + (i % 6) * 5 + (r() - 0.5), z: -70 + Math.floor(i / 6) * 5 + (r() - 0.5), ry: r() * 6, o: [{shirt: '#e8c040', pants: '#3a3a40'}, {shirt: '#f4f4f0', pants: '#5a4a3a'}, {shirt: '#4f7fc9', pants: '#2a2c34'}, {shirt: '#c84a3a', pants: '#3a3430'}][i % 4] as Outfit, ph: r() * 6}));
  }, []);
  const tent = canvasTex('biwa_tent', 256, 128, (g) => {
    g.fillStyle = '#f4f4f0';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#2a6ac8';
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 128);
  });
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d0e0ec', 600, 3000]}>
        <CameraRig keys={keys} far={8000} />
        <EnvMap intensity={0.3} />
        <SkyDome top="#3f7fcf" horizon="#e0ecf4" sunDir={[0.5, 0.6, 0.4]} radius={1600} />
        <hemisphereLight args={['#e8f0ff', '#6a6a4a', 0.9]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[60, 80, 40]} intensity={2.4} color="#fff2dc" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-camera-far={300} shadow-bias={-0.0005} />
        <Terrain level={0} />
        <Relics k={1} f={f} />
        {/* 発掘の区画（杭とロープ） */}
        {Array.from({length: 7}).map((_, i) =>
          Array.from({length: 6}).map((_, j) => {
            const x = -16 + i * 5, z = -72 + j * 5;
            return (
              <mesh key={`k${i}${j}`} position={[x, groundH(x, z) + 0.4, z]}>
                <cylinderGeometry args={[0.04, 0.04, 0.8, 6]} />
                <meshStandardMaterial color="#e8c040" />
              </mesh>
            );
          }),
        )}
        {diggers.map((p, i) => {
          const y = groundH(p.x, p.z);
          const dig = Math.sin(f * 0.18 + p.ph);
          return <Human key={i} position={[p.x, y, p.z]} rotation={[0, p.ry, 0]} outfit={p.o} p={pose({spine: 0.6 + dig * 0.15, rSh: [1.2 + dig * 0.4, 0.1], lSh: [1.0 + dig * 0.4, 0.1], rEl: 0.4, lEl: 0.4, lKn: 0.3, rKn: 0.3})} rHand={<group position={[0, -0.5, 0]}><mesh><cylinderGeometry args={[0.015, 0.015, 1, 6]} /><meshStandardMaterial color="#a8804a" /></mesh><mesh position={[0, -0.55, 0]}><boxGeometry args={[0.2, 0.25, 0.02]} /><meshStandardMaterial color="#8a8c90" metalness={0.7} /></mesh></group>} />;
        })}
        {/* 白いテントと、掘り出した土器を並べた台 */}
        {[[-22, -48], [12, -46]].map(([x, z], i) => (
          <group key={`t${i}`} position={[x, groundH(x, z), z]}>
            <mesh position={[0, 2.6, 0]} castShadow>
              <boxGeometry args={[5, 0.12, 4]} />
              <meshStandardMaterial map={tent} />
            </mesh>
            {[[-2.4, -1.9], [2.4, -1.9], [-2.4, 1.9], [2.4, 1.9]].map(([a, b], k) => (
              <mesh key={k} position={[a, 1.3, b]}>
                <cylinderGeometry args={[0.05, 0.05, 2.6, 6]} />
                <meshStandardMaterial color="#c8ccd0" metalness={0.6} />
              </mesh>
            ))}
            <mesh position={[0, 0.8, 0]} castShadow>
              <boxGeometry args={[3.6, 0.08, 1.4]} />
              <meshStandardMaterial color="#c8a878" />
            </mesh>
          </group>
        ))}
        {/* 見に来た人の行列 */}
        {Array.from({length: 18}).map((_, i) => {
          const x = 30, z = -20 - i * 2.4;
          const w = walkPose(f * 0.1 + i, 0.3);
          return <Human key={`v${i}`} position={[x + Math.sin(i) * 0.4, groundH(x, z), z]} rotation={[0, Math.PI, 0]} outfit={[{shirt: '#9b6fc9', pants: '#26303d'}, {shirt: '#5aa36e', pants: '#4a3f35'}, {shirt: '#f2c14e', pants: '#30343f'}][i % 3] as Outfit} p={w} />;
        })}
      </Stage>
    </AbsoluteFill>
  );
};
