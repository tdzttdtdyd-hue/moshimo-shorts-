import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32, fbm3} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';
import {Snowfall, SnowHouse} from '../snow/Shots';
import {CarModel} from '../three/CarModel';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";

// ---------- 1. 冬眠するクマ（雪の森の巣穴、寝息で胸が上下） ----------
export const BearShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [4.2, 2.1, 4.4], look: [0, 0.2, -0.4], fov: 46},
    {f: Math.round(d * 0.5), pos: [2.6, 1.5, 4.2], look: [0.2, 0.3, -0.3], fov: 44, ease: LIN},
    {f: d, pos: [1.2, 1.05, 3.1], look: [0.5, 0.35, -0.2], fov: 42, ease: LIN},
  ];
  const breath = 1 + Math.sin(f * 0.06) * 0.03;
  const fur = '#5a4232';
  const cave = useMemo(() => {
    const g = new THREE.SphereGeometry(2.2, 48, 32, 0, Math.PI * 1.1, 0, Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = fbm3(x * 1.2, y * 1.2, z * 1.2, 4, 3) * 0.35;
      p.setXYZ(i, x * (1 + n), y * (1 + n) * 0.8, z * (1 + n));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d0da" shadows fog={['#dfe4ea', 8, 40]}>
        <CameraRig keys={keys} />
        <SkyDome top="#9aa8b8" horizon="#e4e8ee" radius={200} />
        <hemisphereLight args={['#e8eef6', '#6a5a48', 0.7]} />
        <ambientLight intensity={0.15} />
        <directionalLight position={[6, 8, 6]} intensity={2.0} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        {/* 地面の雪 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#f0f4fa" roughness={0.9} />
        </mesh>
        {/* 大きな木の根もと（うろ）と、まわりの岩・木（巣穴のかわり） */}
        <mesh position={[-0.3, 1.8, -1.6]} castShadow receiveShadow>
          <cylinderGeometry args={[0.9, 1.3, 3.6, 16]} />
          <meshStandardMaterial color="#4a3a2a" roughness={1} />
        </mesh>
        {Array.from({length: 6}).map((_, i) => {
          const a = Math.PI * 0.2 + (i / 5) * Math.PI * 0.6 + Math.PI;
          return (
            <mesh key={i} position={[-0.3 + Math.cos(a) * 1.2, 0.2, -1.6 + Math.sin(a) * 1.2]} rotation={[Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]} castShadow>
              <cylinderGeometry args={[0.12, 0.25, 1.4, 8]} />
              <meshStandardMaterial color="#4a3a2a" roughness={1} />
            </mesh>
          );
        })}
        {[[-1.8, -0.4, 0.6], [1.6, -1.2, 0.8], [-1.2, 0.9, 0.4]].map(([x, z, r], i) => (
          <group key={`r${i}`} position={[x, 0, z]}>
            <mesh position={[0, r * 0.5, 0]} scale={[r, r * 0.7, r]} castShadow receiveShadow>
              <dodecahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color="#6a6660" roughness={1} flatShading />
            </mesh>
            <mesh position={[0, r * 0.95, 0]} scale={[r * 0.9, r * 0.25, r * 0.9]}>
              <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#f4f7fb" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {Array.from({length: 8}).map((_, i) => {
          const r = mulberry32(i + 3);
          return (
            <mesh key={`t${i}`} position={[-6 + r() * 12, 4, -6 - r() * 8]} castShadow>
              <cylinderGeometry args={[0.2, 0.3, 8, 8]} />
              <meshStandardMaterial color="#3a3028" roughness={1} />
            </mesh>
          );
        })}
        {/* 枯れ葉の寝床 */}
        <mesh position={[0, 0.03, -0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[1.2, 32]} />
          <meshStandardMaterial color="#8a6a3a" roughness={1} />
        </mesh>
        {/* 丸くなって眠るクマ */}
        <SleepingBear breath={breath} f={f} />
        {/* 寝息（白い息） */}
        {Array.from({length: 4}).map((_, i) => {
          const t = ((f * 0.012 + i / 4) % 1);
          return (
            <mesh key={i} position={[1.05 + t * 0.5, 0.3 + t * 0.4, 0.5 + t * 0.3]} scale={0.05 + t * 0.15}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.3 * (1 - t)} depthWrite={false} />
            </mesh>
          );
        })}
        <Snowfall f={f} area={[14, 8, 14]} n={900} />
      </Stage>
    </AbsoluteFill>
  );
};


// 毛なみのでこぼこをつけた球（クマの体のパーツ）
const furGeo = (seed: number, amp = 0.035) => {
  const g = new THREE.SphereGeometry(1, 72, 54);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = fbm3(x * 9 + seed, y * 9, z * 9, 3, 2) * amp + fbm3(x * 2 + seed, y * 2, z * 2, 2, 2) * amp * 1.5;
    p.setXYZ(i, x * (1 + n), y * (1 + n), z * (1 + n));
  }
  g.computeVertexNormals();
  return g;
};

const SleepingBear: React.FC<{breath: number; f: number}> = ({breath, f}) => {
  const geos = useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => furGeo(i * 7.3)), []);
  const fur = '#4e3828';
  const furD = '#3a2a1e';
  const muzzle = '#8a6a4e';
  const M = (c: string) => <meshStandardMaterial color={c} roughness={0.97} />;
  const earTwitch = Math.max(0, Math.sin(f * 0.05) - 0.97) * 6;
  return (
    <group position={[0, 0, -0.3]} rotation={[0, -0.2, 0]}>
      {/* 胴体（丸まった背中） */}
      <group scale={[breath, breath, breath]}>
        <mesh geometry={geos[0]} position={[-0.05, 0.5, 0]} scale={[0.95, 0.52, 0.66]} rotation={[0, 0, 0.08]} castShadow receiveShadow>{M(fur)}</mesh>
        {/* 肩の盛り上がり */}
        <mesh geometry={geos[1]} position={[0.45, 0.62, 0.05]} scale={[0.5, 0.42, 0.5]} castShadow>{M(fur)}</mesh>
        {/* おしりと後ろ足 */}
        <mesh geometry={geos[2]} position={[-0.7, 0.42, 0.12]} scale={[0.48, 0.42, 0.52]} castShadow>{M(fur)}</mesh>
      </group>
      <mesh geometry={geos[3]} position={[-0.55, 0.14, 0.58]} rotation={[0, 0.5, 0]} scale={[0.3, 0.13, 0.17]} castShadow>{M(furD)}</mesh>
      {/* 前あし（頭の下に重ねる） */}
      {[0, 1].map((k) => (
        <group key={k} position={[0.62 + k * 0.08, 0.12 + k * 0.1, 0.5 - k * 0.14]} rotation={[0, 0.75 - k * 0.2, 0]}>
          <mesh geometry={geos[4]} scale={[0.34, 0.12, 0.13]} castShadow>{M(furD)}</mesh>
          {[-1, 0, 1].map((c) => (
            <mesh key={c} position={[0.33, -0.02, c * 0.055]} rotation={[0, 0, -Math.PI / 2]} scale={[0.012, 0.04, 0.012]}>
              <coneGeometry args={[1, 1, 6]} />
              <meshStandardMaterial color="#d8d0c0" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 頭（前あしにのせて眠る） */}
      <group position={[0.82, 0.36, 0.42]} rotation={[0.1, 0.05, -0.12]}>
        <mesh geometry={geos[5]} scale={[0.3, 0.27, 0.29]} castShadow>{M(fur)}</mesh>
        {/* 鼻づら */}
        <mesh position={[0.25, -0.06, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.13, 0.17, 0.12]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
          {M(muzzle)}
        </mesh>
        <mesh position={[0.405, -0.01, 0]} scale={[0.035, 0.04, 0.065]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#16100c" roughness={0.25} />
        </mesh>
        {/* 閉じた目（細い線） */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.2, 0.07, s * 0.13]} rotation={[0, s * 0.5, 0.15]} scale={[0.045, 0.008, 0.012]}>
            <sphereGeometry args={[1, 10, 6]} />
            <meshStandardMaterial color="#120c08" roughness={0.6} />
          </mesh>
        ))}
        {/* 丸い耳 */}
        {[-1, 1].map((s) => (
          <group key={s} position={[-0.04, 0.24, s * 0.17]} rotation={[s * 0.3 + (s > 0 ? earTwitch * 0.3 : 0), 0, 0.2]}>
            <mesh scale={[0.06, 0.085, 0.085]} castShadow>
              <sphereGeometry args={[1, 16, 12]} />
              {M(fur)}
            </mesh>
            <mesh position={[0.035, 0.005, 0]} scale={[0.02, 0.055, 0.055]}>
              <sphereGeometry args={[1, 12, 10]} />
              {M('#2a1e16')}
            </mesh>
          </group>
        ))}
      </group>
      {/* 背中に少し積もった雪 */}
      <mesh position={[-0.15, 0.98 * breath, -0.05]} scale={[0.45, 0.05, 0.3]}>
        <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f4f7fb" roughness={0.9} />
      </mesh>
    </group>
  );
};

// ---------- 2. 12 月、街の人がいっせいに眠る（雪の住宅街、静かな通り） ----------
export const SleepTownShot: React.FC<{d: number; quiet?: number}> = ({d, quiet = 1}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [3, 9, 28], look: [0, 1, -10], fov: 50},
    {f: d, pos: [1, 7, 22], look: [0, 1, -12], fov: 50, ease: LIN},
  ];
  const houses = useMemo(() => {
    const a: {x: number; z: number; ry: number; wall: string; roof: string}[] = [];
    const r = mulberry32(6);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) a.push({x: s * 11, z: -60 + i * 12, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, wall: ['#c8b8a0', '#d8d0c4', '#a8b8c8'][Math.floor(r() * 3)], roof: ['#4a5a7a', '#7a3a2a', '#3a5a4a'][Math.floor(r() * 3)]});
    return a;
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#1a2240" shadows fog={['#2a3050', 20, 110]}>
        <CameraRig keys={keys} />
        <SkyDome top="#0a1028" horizon="#4a4a6a" radius={300} />
        <hemisphereLight args={['#6a7aaa', '#3a3a4a', 0.6]} />
        <ambientLight intensity={0.15} />
        <directionalLight position={[-20, 30, 10]} intensity={0.6} color="#a8b8ff" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#e8eef6" roughness={0.9} />
        </mesh>
        {houses.map((h, i) => (
          <SnowHouse key={i} p={[h.x, 0, h.z]} ry={h.ry} wall={h.wall} roof={h.roof} snow={1.6} lit={quiet > 0.5 ? (i % 4 === 0 ? 0.6 : 0.03) : 0.8} />
        ))}
        {/* 雪に埋もれていく車（だれも動かさない） */}
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <CarModel kind={(['kei', 'sedan', 'suv'] as const)[i]} color={['#f4f4f2', '#c83a3a', '#2a4a8a'][i]} position={[-3 + i * 3, 0, -10 - i * 12]} rotation={[0, Math.PI / 2, 0]} />
            <mesh position={[-3 + i * 3, 1.5, -10 - i * 12]} scale={[1.0, 0.25, 2.4]}>
              <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#f4f7fb" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* 街灯 */}
        {Array.from({length: 6}).map((_, i) => (
          <group key={`l${i}`} position={[(i % 2 ? 1 : -1) * 6, 0, -55 + i * 12]}>
            <mesh position={[0, 3, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.09, 6, 8]} />
              <meshStandardMaterial color="#5a5c60" metalness={0.5} />
            </mesh>
            <mesh position={[0, 6, 0]}>
              <sphereGeometry args={[0.22, 12, 10]} />
              <meshBasicMaterial color="#fff0d0" toneMapped={false} />
            </mesh>
            <pointLight position={[0, 5.6, 0]} intensity={18} distance={12} color="#ffe0b0" />
          </group>
        ))}
        <Snowfall f={f} center={[0, 0, -20]} area={[40, 16, 60]} n={1400} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. 家の中：布団で眠る家族（電気代のメーター／止まった冷蔵庫） ----------
export const FamilySleepShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [2.6, 2.6, 2.8], look: [0, 0.2, 0], fov: 50},
    {f: d, pos: [2.0, 3.0, 2.2], look: [0, 0.2, 0], fov: 50, ease: LIN},
  ];
  const tatami = canvasTex('hb_tatami', 256, 256, (g) => {
    g.fillStyle = '#c8b878';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      g.fillStyle = y % 6 ? 'rgba(120,100,50,0.15)' : 'rgba(255,255,220,0.1)';
      g.fillRect(0, y, 256, 1.5);
    }
    g.fillStyle = '#2a3a2a';
    g.fillRect(0, 0, 256, 8);
  }, [3, 6]);
  const futons = [
    {x: -1.1, c: '#6a8ac8', s: 1},
    {x: 0, c: '#c86a8a', s: 1},
    {x: 1.0, c: '#e8c060', s: 0.7},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#1a2030" shadows>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#8a9ac8', '#3a2a1a', 0.5]} />
        <ambientLight intensity={0.15} />
        <spotLight position={[-2.5, 2.5, -1]} angle={0.6} penumbra={0.7} intensity={30} distance={8} color="#c8d8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 8]} />
          <meshStandardMaterial map={tatami} roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.2, -1.6]} receiveShadow>
          <planeGeometry args={[8, 2.4]} />
          <meshStandardMaterial color="#d8c8a8" roughness={0.9} />
        </mesh>
        {/* 障子（雪あかり） */}
        <mesh position={[-2.6, 1.2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[3, 1.8]} />
          <meshStandardMaterial map={canvasTex('hb_shoji', 256, 256, (g) => {
            g.fillStyle = '#e8eef8';
            g.fillRect(0, 0, 256, 256);
            g.fillStyle = '#5a4a3a';
            for (let i = 0; i <= 256; i += 64) {
              g.fillRect(i - 2, 0, 4, 256);
              g.fillRect(0, i - 2, 256, 4);
            }
          })} emissive="#c8d8ff" emissiveIntensity={0.3} />
        </mesh>
        {futons.map((fu, i) => {
          const breath = 1 + Math.sin(f * 0.05 + i) * 0.03;
          return (
            <group key={i} position={[fu.x, 0, 0]} scale={fu.s}>
              <mesh position={[0, 0.05, 0]} receiveShadow>
                <boxGeometry args={[0.95, 0.1, 2.0]} />
                <meshStandardMaterial color="#f4f4f0" roughness={0.95} />
              </mesh>
              <mesh position={[0, 0.17, 0.2]} scale={[0.46, 0.1 * breath, 0.75]} castShadow>
                <sphereGeometry args={[1, 20, 12]} />
                <meshStandardMaterial color={fu.c} roughness={0.95} />
              </mesh>
              <mesh position={[0, 0.14, -0.78]} scale={[0.3, 0.06, 0.15]}>
                <sphereGeometry args={[1, 16, 10]} />
                <meshStandardMaterial color="#f8f8f4" />
              </mesh>
              <mesh position={[0, 0.23, -0.72]} scale={[0.1, 0.09, 0.1]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial color="#2a2018" />
              </mesh>
            </group>
          );
        })}
        {/* 「Zzz」 */}
        {[0, 1, 2].map((i) => {
          const t = ((f * 0.01 + i / 3) % 1);
          return (
            <mesh key={`z${i}`} position={[-0.2 + t * 0.4, 0.6 + t * 1.0, -0.7]} scale={0.15 + t * 0.15}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial map={canvasTex('hb_z', 128, 128, (g) => {
                g.clearRect(0, 0, 128, 128);
                g.fillStyle = '#ffffff';
                g.font = `900 100px ${SANS}`;
                g.textAlign = 'center';
                g.fillText('Z', 64, 100);
              })} transparent opacity={1 - t} toneMapped={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 4. オチ：春、玄関をあけると宅配便の箱が山積み ----------
export const SpringDoorShot: React.FC<{d: number; openAt: number}> = ({d, openAt}) => {
  const f = useCurrentFrame();
  const open = sm((f - openAt) / 20);
  const keys: CamKey[] = [
    {f: 0, pos: [0.6, 1.9, -3.2], look: [0, 1.2, 1], fov: 52},
    {f: openAt + 20, pos: [0.5, 1.9, -2.9], look: [0, 1.0, 1], fov: 52, ease: LIN},
    {f: openAt + 70, pos: [1.0, 1.7, -2.5], look: [-0.1, 1.1, 1], fov: 54},
    {f: d, pos: [0.55, 2.35, -1.75], look: [0, 1.45, 1.5], fov: 60, ease: LIN},
  ];
  const boxes = useMemo(() => {
    const r = mulberry32(4);
    const a: {p: [number, number, number]; s: [number, number, number]; ry: number; c: number}[] = [];
    // 玄関の前に、ぴらみっど状に積み上がった箱
    for (let layer = 0; layer < 6; layer++) {
      const n = 10 - layer * 1.5;
      for (let i = 0; i < n; i++) {
        const w = 0.35 + r() * 0.3, h = 0.22 + r() * 0.2, dd = 0.3 + r() * 0.25;
        a.push({p: [(r() - 0.5) * (2.2 - layer * 0.3), 0.12 + layer * 0.3 + h / 2, 0.6 + r() * (1.6 - layer * 0.2)], s: [w, h, dd], ry: (r() - 0.5) * 0.6, c: Math.floor(r() * 3)});
      }
    }
    return a;
  }, []);
  const card = (c: number) =>
    canvasTex(`hb_box${c}`, 128, 128, (g) => {
      g.fillStyle = ['#c89a5a', '#b8885a', '#d8aa6a'][c];
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(140,100,50,0.6)';
      g.fillRect(0, 56, 128, 16);
      g.fillStyle = '#f4f0e8';
      g.fillRect(16, 16, 44, 28);
      g.fillStyle = ['#2a6ac8', '#c8282a', '#2a8a3a'][c];
      g.fillRect(70, 90, 40, 20);
    });
  const sakura = useMemo(() => Array.from({length: 40}).map((_, i) => ({ph: i / 40, x: (mulberry32(i)() - 0.5) * 8})), []);
  return (
    <AbsoluteFill>
      <Stage bg="#c8e0f4" shadows fog={['#e8f0f8', 20, 80]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.3} />
        <SkyDome top="#5aa8e8" horizon="#e8f4fa" sunDir={[0.4, 0.7, 0.5]} radius={200} />
        <hemisphereLight args={['#f0f8ff', '#8a7a5a', 0.8]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[6, 10, 8]} intensity={2.2} color="#fff4e0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} />
        {/* 玄関の床（家の中）と外のアプローチ、春の庭 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
          <planeGeometry args={[4, 4]} />
          <meshStandardMaterial color="#8a6a4a" roughness={0.5} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 6]} receiveShadow>
          <planeGeometry args={[40, 12]} />
          <meshStandardMaterial color="#6a9a4a" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 2]} receiveShadow>
          <planeGeometry args={[2.4, 4]} />
          <meshStandardMaterial color="#b8b0a4" roughness={0.9} />
        </mesh>
        {/* 家の壁とドア（内側へ開く） */}
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, 1.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 3, 0.2]} />
            <meshStandardMaterial color="#e8e2d6" roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, 2.65, 0]} castShadow>
          <boxGeometry args={[1.0, 0.7, 0.2]} />
          <meshStandardMaterial color="#e8e2d6" roughness={0.9} />
        </mesh>
        <group position={[-0.5, 0, 0]} rotation={[0, -open * 1.6, 0]}>
          <mesh position={[0.5, 1.15, 0]} castShadow>
            <boxGeometry args={[1.0, 2.3, 0.06]} />
            <meshStandardMaterial color="#5a3a24" roughness={0.5} />
          </mesh>
          <mesh position={[0.88, 1.1, -0.05]}>
            <boxGeometry args={[0.04, 0.2, 0.04]} />
            <meshStandardMaterial color="#d8c890" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
        {/* 箱の山 */}
        {boxes.map((b, i) => (
          <mesh key={i} position={b.p} rotation={[0, b.ry, 0]} castShadow receiveShadow>
            <boxGeometry args={b.s} />
            <meshStandardMaterial map={card(b.c)} roughness={0.9} />
          </mesh>
        ))}
        {/* ドアをあけた勢いで、家の中へ転がりこむ箱 */}
        {[0, 1, 2, 3, 4].map((i) => {
          const r = mulberry32(80 + i);
          const t0 = openAt + 6 + i * 7;
          const u = Math.max(0, Math.min(1, (f - t0) / 18));
          const fall = u * u;
          const x0 = (r() - 0.5) * 0.7, x1 = (r() - 0.5) * 1.1;
          const z1 = -0.25 - r() * 0.45;
          const y0 = 1.2 + i * 0.22;
          const bounce = u >= 1 ? Math.max(0, Math.sin((f - t0 - 18) * 0.5) * Math.exp(-(f - t0 - 18) * 0.15) * 0.08) : 0;
          return (
            <mesh key={`fb${i}`} position={[x0 + (x1 - x0) * u, y0 + (0.14 - y0) * fall + bounce, 0.55 + (z1 - 0.55) * u]} rotation={[-u * (1.2 + r()), r() * 2, u * (r() - 0.5) * 2]} castShadow receiveShadow>
              <boxGeometry args={[0.36 + r() * 0.15, 0.24, 0.3]} />
              <meshStandardMaterial map={card(i % 3)} roughness={0.9} />
            </mesh>
          );
        })}
        {/* 桜の木と、舞う花びら */}
        {[-3.5, 3.8].map((x, i) => (
          <group key={i} position={[x, 0, 5]}>
            <mesh position={[0, 1.6, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.22, 3.2, 8]} />
              <meshStandardMaterial color="#5a4030" />
            </mesh>
            {Array.from({length: 7}).map((_, k) => (
              <mesh key={k} position={[Math.cos(k) * 1.0, 3.5 + (k % 2) * 0.6, Math.sin(k) * 1.0]} castShadow>
                <icosahedronGeometry args={[1.0, 1]} />
                <meshStandardMaterial color={k % 2 ? '#f4c8d4' : '#f8d8e0'} roughness={0.9} flatShading />
              </mesh>
            ))}
          </group>
        ))}
        {sakura.map((p, i) => {
          const t = ((f * 0.008 + p.ph) % 1);
          return (
            <mesh key={`s${i}`} position={[p.x + t * 2, 4 - t * 4, 3 + Math.sin(i) * 2]} rotation={[t * 8, i, t * 5]}>
              <planeGeometry args={[0.06, 0.05]} />
              <meshStandardMaterial color="#f8d0dc" side={THREE.DoubleSide} />
            </mesh>
          );
        })}
        {/* 起きたばかりの人（パジャマ、のびをする） */}
        <Human position={[0, 0, -0.9]} rotation={[0, 0, 0]} outfit={{shirt: '#9cc3e6', pants: '#9cc3e6', hair: '#2a2018'}} p={pose({lSh: [2.8 * (1 - open) + 0.4, 0.2], rSh: [2.8 * (1 - open) + 0.4, 0.2], lEl: 0.2, rEl: 0.2, head: 0.1 * open})} />
      </Stage>
    </AbsoluteFill>
  );
};
export {walkAlong, walkPose};
export type {Outfit};
