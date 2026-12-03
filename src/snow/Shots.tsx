import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit, Pose} from '../three/Human';
import {CarModel} from '../three/CarModel';
import {mulberry32, fbm3} from '../lib/rand';
import {canvasTex} from '../sake/kit';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SNOW = '#f4f7fb';
const COAT: Outfit[] = [
  {shirt: '#2a3a5a', pants: '#2a2c34', hair: '#1a1410'},
  {shirt: '#c83a3a', pants: '#2a2c34', hair: '#1a1410'},
  {shirt: '#3a5a3a', pants: '#3a3430', hair: '#1a1410'},
  {shirt: '#e8c040', pants: '#2a2c34', hair: '#1a1410'},
];

// くもり空の光（雪国の昼）：影はやわらかく
const SnowLight: React.FC<{size?: number; target?: [number, number, number]}> = ({size = 40, target = [0, 0, 0]}) => {
  const tgt = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...target);
    return o;
  }, [target]);
  return (
    <>
      <SkyDome top="#9aa8b8" horizon="#e4e8ee" sunDir={[0.3, 0.5, 0.4]} sunPower={2} radius={300} />
      <hemisphereLight args={['#e8eef6', '#b8c0cc', 1.1]} />
      <ambientLight intensity={0.25} />
      <primitive object={tgt} />
      <directionalLight position={[target[0] + 30, 40, target[2] + 25]} target={tgt} intensity={1.4} color="#f4f6ff" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-camera-far={160} shadow-bias={-0.0004} shadow-radius={6} />
    </>
  );
};

// 降る雪（大きなぼたん雪が、ゆれながら落ちる）
export const Snowfall: React.FC<{f: number; n?: number; area?: [number, number, number]; center?: [number, number, number]; speed?: number}> = ({f, n = 700, area = [30, 16, 30], center = [0, 0, 0], speed = 1}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const seeds = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: n}).map(() => [r(), r(), r(), 0.5 + r()]);
  }, [n]);
  const pa = geo.attributes.position as THREE.BufferAttribute;
  seeds.forEach(([a, b, c, s], i) => {
    const y = area[1] - (((f * 0.035 * speed * s + b * area[1]) % area[1]) + area[1]) % area[1];
    pa.setXYZ(i, center[0] + (a - 0.5) * area[0] + Math.sin(f * 0.03 + i) * 0.4, center[1] + y, center[2] + (c - 0.5) * area[2] + Math.cos(f * 0.025 + i * 1.3) * 0.4);
  });
  pa.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial color="#ffffff" size={0.07} sizeAttenuation transparent opacity={0.9} depthWrite={false} />
    </points>
  );
};

// 雪の地面（ふっくらした起伏、深さ depth）
const SnowGround: React.FC<{depth: number; size?: number; road?: number}> = ({depth, size = 140, road = 0}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 160, 160);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      let h = depth + fbm3(x * 0.08, 0, z * 0.08, 4, 7) * 0.5;
      if (road > 0) {
        // 道（除雪されて低い）と、その両側に積み上がった雪の壁
        const ax = Math.abs(x);
        if (ax < road / 2) h = 0.05;
        else if (ax < road / 2 + 0.8) h = 0.05 + (depth + 0.6) * sm((ax - road / 2) / 0.8);
      }
      p.setY(i, h);
    }
    g.computeVertexNormals();
    return g;
  }, [depth, size, road]);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial color={SNOW} roughness={0.85} />
    </mesh>
  );
};

// 雪国の家：板張りの壁・窓（2 階まで）・三角屋根に厚い雪・つらら・玄関
const sidingTex = (c: string) =>
  canvasTex(`snow_siding_${c}`, 256, 256, (g) => {
    g.fillStyle = c;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < 256; y += 16) g.fillRect(0, y, 256, 2);
  }, [2, 2]);
export const SnowHouse: React.FC<{p: [number, number, number]; ry?: number; wall?: string; roof?: string; snow?: number; lit?: number; openWindow?: number}> = ({p, ry = 0, wall = '#c8b8a0', roof = '#4a5a7a', snow = 1, lit = 0.6, openWindow = 0}) => {
  const W = 8, D = 7, H = 6;
  const roofGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2 - 0.6, 0);
    s.lineTo(0, 2.6);
    s.lineTo(W / 2 + 0.6, 0);
    s.lineTo(W / 2 + 0.6, -0.15);
    s.lineTo(0, 2.45);
    s.lineTo(-W / 2 - 0.6, -0.15);
    const g = new THREE.ExtrudeGeometry(s, {depth: D + 1.2, bevelEnabled: false});
    g.translate(0, 0, -(D + 1.2) / 2);
    return g;
  }, []);
  const snowGeo = useMemo(() => {
    const s = new THREE.Shape();
    const t = 1.1 * snow;
    s.moveTo(-W / 2 - 0.7, 0);
    s.quadraticCurveTo(-W / 4, 1.3 + t, 0, 2.6 + t * 0.9);
    s.quadraticCurveTo(W / 4, 1.3 + t, W / 2 + 0.7, 0);
    s.lineTo(W / 2 + 0.5, -0.1);
    s.lineTo(0, 2.5);
    s.lineTo(-W / 2 - 0.5, -0.1);
    const g = new THREE.ExtrudeGeometry(s, {depth: D + 1.3, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 4, curveSegments: 12});
    g.translate(0, 0, -(D + 1.3) / 2);
    return g;
  }, [snow]);
  const win = (x: number, y: number, z: number, ryw: number, key: string, open = 0) => (
    <group key={key} position={[x, y, z]} rotation={[0, ryw, 0]}>
      <mesh>
        <boxGeometry args={[1.3, 1.2, 0.12]} />
        <meshStandardMaterial color="#f0ece4" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={[1.1, 1.0]} />
        <meshStandardMaterial color="#ffe0a8" emissive="#ffc070" emissiveIntensity={lit} />
      </mesh>
      {/* 引き違いの窓（2 階の出口）：開くと横にすべり、中の部屋が見える */}
      {open > 0 && (
        <mesh position={[-0.27, 0, 0.07]}>
          <planeGeometry args={[0.54 * open, 1.0]} />
          <meshStandardMaterial color="#14100c" emissive="#ffb060" emissiveIntensity={0.08} />
        </mesh>
      )}
      <mesh position={[-0.275 + open * 0.55, 0, 0.1]}>
        <boxGeometry args={[0.55, 1.0, 0.03]} />
        <meshPhysicalMaterial color="#a8c8e0" roughness={0.05} transparent opacity={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.1]}>
        <boxGeometry args={[0.04, 1.0, 0.03]} />
        <meshStandardMaterial color="#f0ece4" />
      </mesh>
    </group>
  );
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial map={sidingTex(wall)} roughness={0.85} />
      </mesh>
      {/* 窓：1 階と 2 階 */}
      {[-2.4, 0, 2.4].map((x, i) => win(x, 1.6, D / 2 + 0.02, 0, `a${i}`))}
      {[-2.4, 0, 2.4].map((x, i) => win(x, 4.4, D / 2 + 0.02, 0, `b${i}`, i === 1 ? openWindow : 0))}
      {/* 玄関（1 階） */}
      <mesh position={[3.2, 1.1, D / 2 + 0.05]}>
        <boxGeometry args={[1.1, 2.2, 0.1]} />
        <meshStandardMaterial color="#5a3a24" roughness={0.6} />
      </mesh>
      <mesh geometry={roofGeo} position={[0, H, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={roof} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh geometry={snowGeo} position={[0, H + 0.1, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={SNOW} roughness={0.85} />
      </mesh>
      {/* つらら */}
      {Array.from({length: 18}).map((_, i) => {
        const r = mulberry32(i + 7);
        const len = 0.2 + r() * 0.7;
        return (
          <mesh key={i} position={[-W / 2 + 0.2 + i * (W / 17), H - 0.2 - len / 2, D / 2 + 0.6]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.05, len, 6]} />
            <meshPhysicalMaterial color="#e8f4ff" roughness={0.05} transmission={0.6} transparent opacity={0.8} />
          </mesh>
        );
      })}
      {/* えんとつ */}
      <mesh position={[2, H + 2.4, -1]} castShadow>
        <boxGeometry args={[0.6, 2, 0.6]} />
        <meshStandardMaterial color="#8a5a4a" />
      </mesh>
    </group>
  );
};

// 雪国の電柱と縦型信号
const Pole: React.FC<{p: [number, number, number]}> = ({p}) => (
  <group position={p}>
    <mesh position={[0, 5, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.16, 10, 10]} />
      <meshStandardMaterial color="#9a968c" roughness={0.9} />
    </mesh>
    <mesh position={[0, 9.2, 0]} castShadow>
      <boxGeometry args={[1.6, 0.12, 0.12]} />
      <meshStandardMaterial color="#6a6660" />
    </mesh>
    <mesh position={[0, 9.32, 0]}>
      <boxGeometry args={[1.6, 0.12, 0.2]} />
      <meshStandardMaterial color={SNOW} />
    </mesh>
  </group>
);
const VSignal: React.FC<{p: [number, number, number]; ry: number}> = ({p, ry}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 3, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.12, 6, 10]} />
      <meshStandardMaterial color="#8a8c90" metalness={0.5} />
    </mesh>
    <mesh position={[0.6, 5.6, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.06, 0.06, 1.2, 8]} />
      <meshStandardMaterial color="#8a8c90" metalness={0.5} />
    </mesh>
    {/* 雪が積もらないよう縦に並んだ信号 */}
    <group position={[1.2, 5.0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.45, 1.5, 0.35]} />
        <meshStandardMaterial color="#8a8c90" metalness={0.4} />
      </mesh>
      {[0.45, 0, -0.45].map((y, i) => (
        <mesh key={i} position={[0, y, 0.18]}>
          <circleGeometry args={[0.16, 20]} />
          <meshStandardMaterial color={['#f04030', '#f0c030', '#3ad0a0'][i]} emissive={['#f04030', '#f0c030', '#3ad0a0'][i]} emissiveIntensity={i === 2 ? 2 : 0.05} />
        </mesh>
      ))}
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[0.5, 0.2, 0.4]} />
        <meshStandardMaterial color={SNOW} />
      </mesh>
    </group>
  </group>
);

// ---------- 雪の町（家・電柱・信号・除雪した道） ----------
const Town: React.FC<{depth: number; f: number; road?: number}> = ({depth, f, road = 7}) => {
  const houses = useMemo(() => {
    const a: {x: number; z: number; ry: number; wall: string; roof: string}[] = [];
    const r = mulberry32(4);
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1]) a.push({x: s * (road / 2 + 7.5 + r() * 2), z: -70 + i * 12 + r() * 3, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, wall: ['#c8b8a0', '#d8d0c4', '#a8b8c8', '#e0d4c0'][Math.floor(r() * 4)], roof: ['#4a5a7a', '#7a3a2a', '#3a5a4a', '#5a5a5e'][Math.floor(r() * 4)]});
    return a;
  }, [road]);
  return (
    <>
      <SnowGround depth={depth} road={road} />
      {road > 0 && (
        <mesh position={[0, 0.06, -10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[road, 140]} />
          <meshStandardMaterial color="#8a8e96" roughness={0.4} metalness={0.1} />
        </mesh>
      )}
      {houses.map((h, i) => (
        <SnowHouse key={i} p={[h.x, 0, h.z]} ry={h.ry} wall={h.wall} roof={h.roof} snow={1 + depth * 0.25} />
      ))}
      {Array.from({length: 7}).map((_, i) => (
        <Pole key={i} p={[road / 2 + 1.2, 0, -60 + i * 14]} />
      ))}
      <VSignal p={[-road / 2 - 1.2, 0, -6]} ry={0} />
      <Snowfall f={f} center={[0, 0, -10]} area={[40, 18, 50]} n={1400} />
    </>
  );
};

// 1. 雪の町（冒頭・説明）
export const TownShot: React.FC<{d: number; high?: boolean}> = ({d, high}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = high
    ? [
        {f: 0, pos: [8, 22, 26], look: [0, 0, -14], fov: 50},
        {f: d, pos: [5, 18, 20], look: [0, 0, -14], fov: 50, ease: LIN},
      ]
    : [
        {f: 0, pos: [1.2, 1.6, 12], look: [0, 2.5, -20], fov: 54},
        {f: d, pos: [0.8, 1.7, 7], look: [0, 2.5, -20], fov: 52, ease: LIN},
      ];
  const people = [0, 1, 2].map((i) => {
    const z = 6 - ((f * 0.035 + i * 4) % 30);
    return {x: -1.6 + i * 1.4, z, ph: f * 0.17 + i};
  });
  return (
    <AbsoluteFill>
      <Stage bg="#c8d0da" shadows fog={['#dfe4ea', 18, 90]}>
        <CameraRig keys={keys} />
        <SnowLight target={[0, 0, -10]} />
        <Town depth={1.6} f={f} />
        {people.map((p, i) => (
          <Human key={i} position={[p.x, 0.06, p.z]} rotation={[0, Math.PI, 0]} outfit={COAT[i]} p={{...walkPose(p.ph, 0.7), spine: 0.15}} />
        ))}
        <CarModel kind="kei" color="#f4f4f2" position={[1.8, 0.06, -20 + ((f * 0.12) % 30)]} rotation={[0, -Math.PI / 2, 0]} spin={f * 0.3} lights={1} />
      </Stage>
    </AbsoluteFill>
  );
};

// 2. 屋根の雪下ろし（屋根の上でスコップ、落ちる雪のかたまり）
const Shovel: React.FC = () => (
  <group position={[0, -0.5, 0]}>
    <mesh>
      <cylinderGeometry args={[0.02, 0.02, 1.1, 6]} />
      <meshStandardMaterial color="#a8804a" />
    </mesh>
    <mesh position={[0, -0.62, 0.05]} rotation={[0.3, 0, 0]}>
      <boxGeometry args={[0.32, 0.36, 0.03]} />
      <meshStandardMaterial color="#d83a2a" />
    </mesh>
  </group>
);
export const RoofShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [9, 10.5, 15], look: [0, 7.5, 0], fov: 50},
    {f: d, pos: [5, 11.5, 14], look: [0, 7.8, 0], fov: 50, ease: LIN},
  ];
  const chunks = useMemo(() => Array.from({length: 6}).map((_, i) => ({t0: 30 + i * 30, x: -2.5 + i * 1.0})), []);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d0da" shadows fog={['#dfe4ea', 20, 90]}>
        <CameraRig keys={keys} />
        <SnowLight target={[0, 4, 0]} size={20} />
        <SnowGround depth={2.2} />
        <SnowHouse p={[0, 0, 0]} snow={1.4} />
        <SnowHouse p={[-14, 0, -6]} snow={2.4} wall="#a8b8c8" roof="#7a3a2a" />
        <SnowHouse p={[14, 0, -8]} snow={2.4} wall="#e0d4c0" roof="#3a5a4a" />
        {/* 屋根の上の人（命綱） */}
        {[-2.4, 2.0].map((x, i) => (
          <group key={i} position={[x, 6.1 + 2.6 * (1 - Math.abs(x) / 4.6) + 1.3, 1.8 - i * 1.6]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, x < 0 ? -0.35 : 0.35]}>
            <Human outfit={COAT[i + 1]} p={pose({spine: 0.5, rSh: [1.3 + Math.sin(f * 0.18 + i) * 0.5, 0.1], lSh: [1.1 + Math.sin(f * 0.18 + i) * 0.5, 0.1], rEl: 0.3, lEl: 0.5, lKn: 0.3, rKn: 0.3, lHip: [0.3, 0.1], rHip: [0.3, 0.1]})} rHand={<Shovel />} />
          </group>
        ))}
        {/* 落ちる雪のかたまり（重力で落ちて、くだける） */}
        {chunks.map((c, i) => {
          const t = ((f - c.t0) % 180) / 30;
          if (t < 0 || t > 1.4) return null;
          const y = Math.max(2.3, 8 - 4.9 * t * t * 1.4);
          const z = 4.5 + t * 1.2;
          const broken = y <= 2.31;
          return (
            <mesh key={i} position={[c.x, y, z]} scale={broken ? [0.9, 0.25, 0.9] : [0.55, 0.4, 0.5]} castShadow>
              <dodecahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color={SNOW} roughness={0.9} />
            </mesh>
          );
        })}
        <Snowfall f={f} area={[30, 16, 30]} n={900} />
      </Stage>
    </AbsoluteFill>
  );
};

// 3. 雪の壁の道（両側に高い雪の壁。除雪車と車）
export const WallShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.6, 1.4, 10], look: [0, 4, -30], fov: 54},
    {f: d, pos: [0.3, 1.5, 4], look: [0, 4, -30], fov: 52, ease: LIN},
  ];
  const wallGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(160, 9, 200, 30);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, fbm3(x * 0.3, y * 0.4, 0, 3, 5) * 0.35 + Math.sin(y * 2.2) * 0.06);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const layers = canvasTex('snow_layers', 256, 256, (g) => {
    g.fillStyle = '#f2f5fa';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 12) {
      g.fillStyle = `rgba(150,170,200,${0.08 + (y % 36 === 0 ? 0.12 : 0)})`;
      g.fillRect(0, y, 256, 3);
    }
  }, [20, 1]);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d0da" shadows fog={['#dfe4ea', 20, 110]}>
        <CameraRig keys={keys} />
        <SnowLight target={[0, 0, -10]} size={30} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow>
          <planeGeometry args={[7, 160]} />
          <meshStandardMaterial color="#7a7e86" roughness={0.45} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh geometry={wallGeo} position={[s * 3.5, 4.5, -40]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} castShadow receiveShadow>
              <meshStandardMaterial map={layers} roughness={0.9} />
            </mesh>
            <mesh position={[s * 10, 9, -40]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[13, 160]} />
              <meshStandardMaterial color={SNOW} roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* 除雪車（オレンジ、前に大きな羽根） */}
        <group position={[-1.6, 0, -30 + ((f * 0.06) % 10)]} rotation={[0, Math.PI / 2, 0]}>
          <CarModel kind="truck" color="#f08a20" lights={1} spin={f * 0.2} />
          <mesh position={[2.9, 0.6, 0]} rotation={[0, 0, 0.2]} castShadow>
            <boxGeometry args={[0.2, 1.0, 2.8]} />
            <meshStandardMaterial color="#e8c020" metalness={0.4} />
          </mesh>
          <mesh position={[1.6, 2.3, 0]}>
            <boxGeometry args={[0.3, 0.15, 1.0]} />
            <meshStandardMaterial color="#ffa020" emissive="#ffa020" emissiveIntensity={(Math.floor(f / 8) % 2) * 2} />
          </mesh>
        </group>
        <CarModel kind="sedan" color="#c83a3a" position={[1.6, 0, -14 + ((f * 0.1) % 12)]} rotation={[0, -Math.PI / 2, 0]} lights={1} spin={f * 0.3} />
        <Snowfall f={f} center={[0, 0, -10]} area={[12, 14, 40]} n={900} />
      </Stage>
    </AbsoluteFill>
  );
};

// 窓からはい出して、立ち上がり、歩き出す人（t = 窓が開いてからのフレーム）
const Escaper: React.FC<{base: [number, number, number]; t: number; ry?: number; outfit: Outfit; bag?: boolean; walkDir?: [number, number]}> = ({base, t, ry = 0, outfit, bag = true, walkDir = [0.6, 0.8]}) => {
  if (t <= 0) return null;
  const crawl = sm(t / 34); // 窓の中から外へ
  const stand = sm((t - 34) / 18); // 立ち上がる
  const wt = Math.max(0, t - 54);
  const dist = (wt * 1.1) / 30;
  const lie = 1 - stand;
  const pos: [number, number, number] = [
    base[0] + walkDir[0] * dist,
    base[1] + 0.25 * lie,
    base[2] - 0.6 + crawl * 1.1 + walkDir[1] * dist,
  ];
  const p: Pose = wt > 0 ? walkPose((dist / 1.5) * Math.PI * 2) : pose({lSh: [2.4 * lie + 0.3, 0.3], rSh: [2.0 * lie + 0.3, 0.3], lEl: 0.4, rEl: 0.4, lKn: 0.6 * lie, rKn: 0.9 * lie, lHip: [0.4 * lie, 0.1], rHip: [0.6 * lie, 0.1], head: -0.3 * lie});
  const face = wt > 0 ? Math.atan2(walkDir[0], walkDir[1]) : ry;
  return (
    <group position={pos} rotation={[1.35 * lie, face, 0]}>
      <group position={[0, -0.9 * lie, 0]}>
        <Human outfit={outfit} p={p} rHand={bag ? <mesh position={[0, -0.18, 0]}><boxGeometry args={[0.38, 0.28, 0.1]} /><meshStandardMaterial color="#1a1412" /></mesh> : undefined} />
      </group>
    </group>
  );
};

// 4. オチ：家が 2 階まで雪に埋まり、2 階の窓から出勤
export const WindowShot: React.FC<{d: number; openAt: number}> = ({d, openAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [9, 7.5, 20], look: [0, 4.5, 0], fov: 50},
    {f: openAt - 10, pos: [5, 5.4, 11], look: [0, 4.3, 3], fov: 48, ease: LIN},
    {f: openAt + 70, pos: [4.2, 4.9, 8.6], look: [0, 4.2, 3.6], fov: 46, ease: LIN},
    {f: d, pos: [10, 8.5, 18], look: [1, 4.0, 3], fov: 50, ease: LIN},
  ];
  const D = 3.6; // 積雪（1 階はまるごと雪の下）
  const open = sm((f - openAt) / 14);
  const t = f - openAt - 12;
  const walkT = Math.max(0, t - 54);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d0da" shadows fog={['#dfe4ea', 24, 90]}>
        <CameraRig keys={keys} />
        <SnowLight target={[0, D, 2]} size={24} />
        <SnowGround depth={D} />
        <SnowHouse p={[0, 0, 0]} snow={2.2} openWindow={open} />
        <SnowHouse p={[-13, 0, -5]} snow={2.2} wall="#a8b8c8" roof="#7a3a2a" openWindow={sm((f - openAt - 60) / 14)} />
        <SnowHouse p={[13, 0, -6]} snow={2.2} wall="#e0d4c0" roof="#3a5a4a" />
        {/* 雪に埋まった車（屋根だけが出ている）・電柱・縦型信号 */}
        {[[5.5, 7.5], [-6, 8.5]].map(([x, z], i) => (
          <group key={i} position={[x, D - 0.25, z]} rotation={[0, 0.3 + i, 0]}>
            <mesh scale={[2.2, 0.45, 1.1]} castShadow receiveShadow>
              <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={SNOW} roughness={0.9} />
            </mesh>
            <mesh position={[0.9, 0.22, 0.9]}>
              <boxGeometry args={[0.12, 0.1, 0.14]} />
              <meshStandardMaterial color={i ? '#c83a3a' : '#2a4a8a'} metalness={0.5} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {[-8, 8].map((x) => (
          <group key={x} position={[x, 0, -12]}>
            <mesh position={[0, 5, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.16, 10, 10]} />
              <meshStandardMaterial color="#9a968c" roughness={0.9} />
            </mesh>
            <mesh position={[0, 9.2, 0]} castShadow>
              <boxGeometry args={[1.6, 0.12, 0.12]} />
              <meshStandardMaterial color="#6a6660" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 8.9, -12]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 16, 4]} />
          <meshStandardMaterial color="#2a2a2a" />
        </mesh>
        {/* 2 階の窓の前を少し掘ったくぼみ */}
        <mesh position={[0, D - 0.04, 4.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[1.2, 28]} />
          <meshStandardMaterial color="#dbe2ec" roughness={1} />
        </mesh>
        {/* 窓からはい出して出勤する人、となりの家の人もあとから */}
        <Escaper base={[0, D, 4.1]} t={t} outfit={{shirt: '#2a2c34', pants: '#2a2c34', hair: '#1a1410'}} />
        <Escaper base={[-13, D, -0.9]} t={f - openAt - 72} outfit={{shirt: '#c83a3a', pants: '#2a2c34', hair: '#1a1410'}} walkDir={[0.9, 0.5]} />
        {/* 足あと */}
        {walkT > 0 &&
          Array.from({length: Math.min(40, Math.floor(walkT / 7))}).map((_, i) => (
            <mesh key={i} position={[0.6 * (i * 0.25) + (i % 2 ? 0.08 : -0.08), D + 0.01, 4.6 + 0.8 * (i * 0.25)]} rotation={[-Math.PI / 2, 0, -0.65]}>
              <planeGeometry args={[0.12, 0.26]} />
              <meshStandardMaterial color="#bcc6d4" />
            </mesh>
          ))}
        <Snowfall f={f} center={[0, D, 2]} area={[30, 12, 30]} n={1100} />
      </Stage>
    </AbsoluteFill>
  );
};
