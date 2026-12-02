import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {CarModel} from '../three/CarModel';
import {EnvMap} from '../three/EnvMap';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {Streets, Buildings, RW} from '../car/City';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";
const LUX = '#0e0f12';
const label = (key: string, text: string, o: {w?: number; h?: number; bg?: string; fg?: string; size?: number; border?: string} = {}) =>
  canvasTex(`lux_${key}`, o.w ?? 512, o.h ?? 256, (g) => {
    const w = o.w ?? 512, h = o.h ?? 256;
    g.fillStyle = o.bg ?? '#ffffff';
    g.fillRect(0, 0, w, h);
    if (o.border) {
      g.strokeStyle = o.border;
      g.lineWidth = 10;
      g.strokeRect(8, 8, w - 16, h - 16);
    }
    g.fillStyle = o.fg ?? '#1a1a1a';
    g.font = `900 ${o.size ?? 80}px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (o.size ?? 80) * 1.15));
  });

// ---------- ショールーム：回転台の上の黒い高級車、スポットライト、つやのある床 ----------
export const ShowroomShot: React.FC<{d: number; reveal?: boolean}> = ({d, reveal}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = reveal
    ? [
        {f: 0, pos: [0.6, 0.9, 4.2], look: [1.8, 0.7, 0], fov: 40},
        {f: d, pos: [-0.8, 1.0, 4.4], look: [0.6, 0.7, 0], fov: 42, ease: LIN},
      ]
    : [
        {f: 0, pos: [5.5, 2.0, 6.5], look: [0, 0.8, 0], fov: 46},
        {f: d, pos: [-4.5, 1.7, 6.8], look: [0, 0.8, 0], fov: 46, ease: LIN},
      ];
  const spin = f * 0.006;
  const floor = canvasTex('lux_floor', 512, 512, (g) => {
    g.fillStyle = '#5a5c62';
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#46484e';
    g.lineWidth = 3;
    for (let i = 0; i <= 512; i += 128) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 512);
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
    }
  }, [6, 6]);
  const banner = useMemo(() => label('banner', 'NEW  FLAGSHIP', {w: 1024, h: 160, bg: '#0a0a0c', fg: '#d8c088', size: 96}), []);
  const staff: Outfit = {shirt: '#1a1a1e', pants: '#1a1a1e', hair: '#1a1410'};
  const bow = Math.max(0, Math.sin((f - 30) * 0.05)) * (f > 30 && f < 100 ? 1 : 0);
  return (
    <AbsoluteFill>
      <Stage bg="#0c0d10" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.7} />
        <ambientLight intensity={0.35} />
        <hemisphereLight args={['#e8ecf4', '#3a3a40', 0.9]} />
        {[[-3, 5, 2], [3, 5, 2], [0, 5.5, -3], [0, 5, 5]].map((p, i) => (
          <spotLight key={i} position={p as [number, number, number]} angle={0.6} penumbra={0.6} intensity={420} distance={16} color="#fff4e8" castShadow={i < 2} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        ))}
        {/* 白い壁と天井の照明 */}
        {[-10, 10].map((x) => (
          <mesh key={x} position={[x, 3, 0]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[20, 6]} />
            <meshStandardMaterial color="#e8e6e2" roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#f0f0ee" />
        </mesh>
        {Array.from({length: 6}).map((_, i) => (
          <mesh key={`c${i}`} position={[-5 + i * 2, 5.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.25, 20]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        ))}
        {/* つやのある床 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshPhysicalMaterial map={floor} color="#c8c8cc" roughness={0.15} metalness={0.2} clearcoat={1} clearcoatRoughness={0.05} />
        </mesh>
        {/* 回転台と光る輪 */}
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <cylinderGeometry args={[3.2, 3.25, 0.12, 64]} />
          <meshPhysicalMaterial color="#2a2c30" roughness={0.2} metalness={0.6} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.05, 3.15, 96]} />
          <meshBasicMaterial color="#f0d8a0" toneMapped={false} />
        </mesh>
        <CarModel kind="luxury" color={LUX} position={[0, 0.12, 0]} rotation={[0, spin + 0.6, 0]} lights={1} />
        {/* 奥のガラス窓と夜の街、横の壁 */}
        <mesh position={[0, 3, -8]}>
          <planeGeometry args={[30, 6]} />
          <meshStandardMaterial color="#e4e6ea" emissive="#c8ccd4" emissiveIntensity={0.35} roughness={0.8} />
        </mesh>
        {/* 壁の間接照明（横に光る帯） */}
        {[0.2, 3.6].map((y) => (
          <mesh key={y} position={[0, y, -7.95]}>
            <planeGeometry args={[30, 0.08]} />
            <meshBasicMaterial color="#fff0d0" toneMapped={false} />
          </mesh>
        ))}
        {Array.from({length: 10}).map((_, i) => (
          <mesh key={`m${i}`} position={[-13.5 + i * 3, 2.5, -7.95]}>
            <boxGeometry args={[0.1, 5, 0.1]} />
            <meshStandardMaterial color="#2a2c30" metalness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 4.4, -7.9]}>
          <planeGeometry args={[6, 0.94]} />
          <meshStandardMaterial map={banner} emissive="#ffffff" emissiveMap={banner} emissiveIntensity={0.6} />
        </mesh>
        {/* となりに並ぶ展示車（白・銀）と、受付カウンター */}
        <CarModel kind="luxury" color="#f2f2f0" position={[-7.2, 0, -2.5]} rotation={[0, 0.9, 0]} />
        <CarModel kind="suv" color="#a8aeb6" position={[7.4, 0, -3]} rotation={[0, -0.8, 0]} />
        <group position={[5.5, 0, 3.5]} rotation={[0, -0.6, 0]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.6, 1.1, 0.7]} />
            <meshPhysicalMaterial color="#f4f2ee" roughness={0.25} clearcoat={1} />
          </mesh>
          <mesh position={[0, 1.12, 0]}>
            <boxGeometry args={[2.7, 0.05, 0.8]} />
            <meshStandardMaterial color="#c8a868" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
        {/* 店員（おじぎ） */}
        <Human position={[3.8, 0, 1.6]} rotation={[0, -2.2, 0]} outfit={staff} p={pose({spine: bow * 0.7, lSh: [0.1, 0.05], rSh: [0.1, 0.05]})} />
        {/* 植木 */}
        {[-6, 6].map((x) => (
          <group key={x} position={[x, 0, -4]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <cylinderGeometry args={[0.35, 0.3, 0.7, 20]} />
              <meshStandardMaterial color="#d8d4cc" roughness={0.3} />
            </mesh>
            {Array.from({length: 9}).map((_, k) => (
              <mesh key={k} position={[Math.cos(k) * 0.2, 1.2 + (k % 3) * 0.3, Math.sin(k) * 0.2]} rotation={[Math.cos(k) * 0.4, k, Math.sin(k) * 0.4]} scale={[0.14, 0.6, 0.05]} castShadow>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color="#2a6a2a" />
              </mesh>
            ))}
          </group>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 夕方の街を走る ----------
export const DriveShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const v = 10;
  const x = -60 + (v * f) / 30;
  const z = -RW * 0.125;
  const keys: CamKey[] = [
    {f: 0, pos: [x - 6, 1.6, z + 6.5], look: [x + 1.5, 0.9, z], fov: 46},
    {f: d, pos: [x - 3, 1.8, z + 8.0], look: [x + 1.5, 0.9, z], fov: 46, ease: LIN},
  ];
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.set(x, 0, 0);
  return (
    <AbsoluteFill>
      <Stage bg="#e8a070" shadows fog={['#e8b090', 60, 220]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.7} />
        <SkyDome top="#3a4a8a" horizon="#ffa060" sunDir={[-0.8, 0.12, -0.3]} sunColor="#ffd090" sunPower={10} radius={380} />
        <hemisphereLight args={['#ffd8b8', '#6a5a5a', 1.1]} />
        <ambientLight intensity={0.3} />
        <primitive object={tgt} />
        <directionalLight position={[x - 60, 22, -20]} target={tgt} intensity={2.6} color="#ffb070" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={200} shadow-bias={-0.0004} />
        <Streets />
        <Buildings seed={9} />
        <CarModel kind="luxury" color={LUX} position={[x, 0, z]} spin={-(v * f) / 30 / 0.37} lights={0.6} />
        {/* ほかの車 */}
        {[0, 1, 2].map((i) => (
          <CarModel key={i} kind={(['sedan', 'kei', 'suv'] as const)[i]} color={['#f4f4f2', '#2a4a8a', '#c8ccd2'][i]} position={[60 - ((f * 0.33 + i * 25) % 120), 0, RW * 0.125]} rotation={[0, Math.PI, 0]} spin={f * 0.9} lights={0.4} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- ガソリンスタンド：ハイオク ----------
const Pump: React.FC<{p: [number, number, number]; f: number; active: boolean}> = ({p, f, active}) => {
  const sc = canvasTex(`lux_pump${active ? Math.floor(f / 3) % 50 : 'x'}`, 256, 192, (g) => {
    g.fillStyle = '#0a1a0a';
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#7aff8a';
    g.font = "700 40px 'Noto Sans JP', sans-serif";
    g.textAlign = 'right';
    const L = active ? Math.min(70, (Math.floor(f / 3) % 50) * 1.4 + 0.0) : 0;
    g.fillText(`${L.toFixed(1)} L`, 236, 70);
    g.fillStyle = '#ffd84a';
    g.textAlign = 'center';
    g.fillText('ハイオク', 128, 150);
  });
  return (
    <group position={p}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.8, 0.6]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <boxGeometry args={[0.92, 0.3, 0.62]} />
        <meshStandardMaterial color="#d8282a" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.2, 0.305]}>
        <planeGeometry args={[0.6, 0.45]} />
        <meshStandardMaterial map={sc} emissive="#ffffff" emissiveMap={sc} emissiveIntensity={1} />
      </mesh>
      {[-0.28, 0, 0.28].map((x, i) => (
        <mesh key={x} position={[x, 0.75, 0.32]}>
          <boxGeometry args={[0.14, 0.3, 0.08]} />
          <meshStandardMaterial color={['#e8c030', '#d82a2a', '#2a8a3a'][i]} />
        </mesh>
      ))}
    </group>
  );
};
export const GasShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [4.6, 1.6, 5.2], look: [-0.3, 1.0, -0.6], fov: 48},
    {f: d, pos: [-0.2, 2.2, 6.4], look: [-0.6, 1.0, -0.8], fov: 48, ease: LIN},
  ];
  const sign = useMemo(() => label('gassign', 'ハイオク', {w: 512, h: 128, bg: '#1a1a1e', fg: '#ffd84a', size: 80}), []);
  return (
    <AbsoluteFill>
      <Stage bg="#1a2238" shadows fog={['#1a2238', 20, 80]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.7} />
        <SkyDome top="#0a1028" horizon="#3a3a5a" radius={200} />
        <hemisphereLight args={['#8a9ac8', '#3a3630', 0.6]} />
        <ambientLight intensity={0.25} />
        {/* キャノピーの照明 */}
        {[[-2, 4.5, -1], [2, 4.5, -1], [-2, 4.5, 3], [2, 4.5, 3]].map((p, i) => (
          <spotLight key={i} position={p as [number, number, number]} angle={0.9} penumbra={0.5} intensity={260} distance={12} color="#f8f8ff" castShadow={i < 2} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        ))}
        <mesh position={[0, 4.8, 1]} castShadow>
          <boxGeometry args={[9, 0.6, 9]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.5} />
        </mesh>
        <mesh position={[0, 4.6, 5.52]}>
          <boxGeometry args={[9, 0.3, 0.05]} />
          <meshStandardMaterial color="#d8282a" emissive="#d8282a" emissiveIntensity={0.5} />
        </mesh>
        {[[-4, -2.5], [4, -2.5], [-4, 4.5], [4, 4.5]].map(([x, z], i) => (
          <mesh key={i} position={[x, 2.4, z]} castShadow>
            <boxGeometry args={[0.35, 4.8, 0.35]} />
            <meshStandardMaterial color="#e8e8e6" />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#8a8884" roughness={0.6} />
        </mesh>
        <mesh position={[-1.2, 0.08, -0.6]} receiveShadow>
          <boxGeometry args={[1.4, 0.16, 3.4]} />
          <meshStandardMaterial color="#c8c4bc" />
        </mesh>
        <Pump p={[-1.2, 0.16, -0.6]} f={f} active />
        <mesh position={[-1.2, 0.08, 6.0]} receiveShadow>
          <boxGeometry args={[1.4, 0.16, 3.4]} />
          <meshStandardMaterial color="#c8c4bc" />
        </mesh>
        <Pump p={[-1.2, 0.16, 6.0]} f={f} active={false} />
        <CarModel kind="kei" color="#f4f4f2" position={[-3.4, 0, 6.0]} rotation={[0, -Math.PI / 2, 0]} />
        {/* 店員（窓をふく） */}
        <Human position={[1.6, 0, -2.2]} rotation={[0, -0.4, 0]} outfit={{shirt: '#d8282a', pants: '#2a2c34', hair: '#1a1410'}} p={pose({rSh: [1.9, 0.3 + Math.sin(f * 0.3) * 0.3], rEl: 0.5, lSh: [0.3, 0.1]})} />
        {/* 給油ノズルとホース */}
        <mesh position={[-0.35, 1.05, -0.25]} rotation={[0, 0, 0.6]}>
          <cylinderGeometry args={[0.025, 0.025, 1.2, 8]} />
          <meshStandardMaterial color="#1a1a1e" />
        </mesh>
        <CarModel kind="luxury" color={LUX} position={[0.7, 0, -0.2]} rotation={[0, Math.PI / 2, 0]} lights={0.2} />
        {/* 値段の看板 */}
        <group position={[4.5, 0, -6]}>
          <mesh position={[0, 3, 0]} castShadow>
            <boxGeometry args={[0.3, 6, 0.3]} />
            <meshStandardMaterial color="#8a8c90" />
          </mesh>
          <mesh position={[0, 5.5, 0.2]}>
            <planeGeometry args={[2.4, 0.6]} />
            <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.9} />
          </mesh>
        </group>
        <Human position={[0.3, 0, 1.6]} rotation={[0, -2.5, 0]} outfit={{shirt: '#2a2c34', pants: '#2a2c34'}} p={pose({head: 0.25, rSh: [0.6, 0.2], rEl: 1.4, lSh: [0.2, 0.1]})} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- オチ：マンションの機械式駐車場に入らない ----------
export const ParkingShot: React.FC<{d: number; tryAt: number}> = ({d, tryAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-7, 2.0, 13], look: [0, 1.6, 0], fov: 52},
    {f: tryAt, pos: [-4.5, 1.8, 9], look: [0, 1.2, 1.5], fov: 50, ease: LIN},
    {f: tryAt + 60, pos: [-3.2, 3.6, 8.5], look: [0, 0.9, 3.0], fov: 46},
    {f: d, pos: [-3.6, 4.0, 9.5], look: [0, 0.9, 3.0], fov: 48, ease: LIN},
  ];
  // 車が前から入ろうとして、ミラーがゲートの柱にあたって止まる
  const carZ = 11 - sm((f - 20) / (tryAt - 20)) * 6.0 - sm((f - tryAt) / 18) * 0.42 + sm((f - tryAt - 18) / 6) * 0.12;
  const W = 1.85; // 入口の有効幅（1,850mm）
  const steel = <meshStandardMaterial color="#5a5e66" metalness={0.7} roughness={0.35} />;
  const gateSign = useMemo(() => label('gatesign', '車幅 1,850mm まで', {w: 768, h: 160, bg: '#f8f8f4', fg: '#c8202a', size: 92, border: '#c8202a'}), []);
  const facade = canvasTex('lux_mansion', 256, 512, (g) => {
    g.fillStyle = '#e8e2d6';
    g.fillRect(0, 0, 256, 512);
    for (let y = 8; y < 512; y += 64) {
      for (let x = 10; x < 256; x += 82) {
        g.fillStyle = '#3a4a5a';
        g.fillRect(x, y + 6, 60, 36);
        g.fillStyle = '#ffd890';
        if ((x + y) % 3 === 0) g.fillRect(x + 4, y + 10, 24, 28);
      }
      g.fillStyle = 'rgba(80,80,84,0.8)';
      g.fillRect(0, y + 44, 256, 4);
    }
  }, [3, 3]);
  const hit = f > tryAt + 18;
  return (
    <AbsoluteFill>
      <Stage bg="#2a3048" shadows fog={['#2a3048', 25, 90]}>
        <CameraRig keys={keys} shakes={hit ? [{from: tryAt + 18, dur: 12, amp: 0.05}] : []} />
        <EnvMap intensity={0.6} />
        <SkyDome top="#141c38" horizon="#5a5a7a" radius={200} />
        <hemisphereLight args={['#8a9ac8', '#3a3630', 0.8]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[-4, 4, 6]} intensity={60} distance={18} color="#ffe8c8" />
        <spotLight position={[0, 6.5, 7]} angle={0.55} penumbra={0.5} intensity={520} distance={16} color="#ffffff" />
        <spotLight position={[2, 6, 7]} angle={0.8} penumbra={0.5} intensity={420} distance={18} color="#fff4e0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#6a6864" roughness={0.8} />
        </mesh>
        {/* マンション */}
        <mesh position={[0, 15, -6]} castShadow receiveShadow>
          <boxGeometry args={[24, 30, 6]} />
          <meshStandardMaterial map={facade} roughness={0.85} />
        </mesh>
        {/* 機械式駐車場：鉄骨の枠、3 段のパレット、とまっている車 */}
        <group position={[0, 0, -1]}>
          {[-3.3, -1.1, 1.1, 3.3].map((x) =>
            [-2.8, 2.8].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 3.3, z]} castShadow>
                <boxGeometry args={[0.18, 6.6, 0.18]} />
                {steel}
              </mesh>
            )),
          )}
          {[0.15, 2.2, 4.25].map((y, row) => (
            <group key={y}>
              {[-2.2, 0, 2.2].map((x, col) => (
                <group key={x}>
                  <mesh position={[x, y, 0]} castShadow receiveShadow>
                    <boxGeometry args={[2.0, 0.08, 5.4]} />
                    {steel}
                  </mesh>
                  {!(row === 0 && col === 1) && (
                    <CarModel kind={(['kei', 'sedan', 'van'] as const)[(row + col) % 3]} color={['#f4f4f2', '#c8ccd2', '#2a4a8a', '#3a3e44'][(row * 3 + col) % 4]} position={[x, y + 0.05, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.95} />
                  )}
                </group>
              ))}
            </group>
          ))}
          {/* 入口のゲート（幅 1,850mm）と看板、黄色と黒のしま */}
          <group position={[0, 0, 2.95]}>
            {[-W / 2 - 0.09, W / 2 + 0.09].map((x) => (
              <mesh key={x} position={[x, 1.0, 0]} castShadow>
                <boxGeometry args={[0.18, 2.0, 0.18]} />
                <meshStandardMaterial map={canvasTex('lux_stripe', 64, 256, (g) => {
                  for (let i = 0; i < 8; i++) {
                    g.fillStyle = i % 2 ? '#1a1a1a' : '#f0c020';
                    g.fillRect(0, i * 32, 64, 32);
                  }
                })} />
              </mesh>
            ))}
            <mesh position={[0, 2.05, 0]} castShadow>
              <boxGeometry args={[W + 0.36, 0.14, 0.18]} />
              <meshStandardMaterial color="#f0c020" />
            </mesh>
            <mesh position={[0, 2.45, 0.1]}>
              <planeGeometry args={[2.2, 0.46]} />
              <meshStandardMaterial map={gateSign} emissive="#ffffff" emissiveMap={gateSign} emissiveIntensity={0.3} />
            </mesh>
          </group>
        </group>
        {/* 自分の高級車（全幅 約1.95m）：入口の前で止まる */}
        <CarModel kind="luxury" color={LUX} position={[0, 0, carZ]} rotation={[0, Math.PI / 2, 0]} lights={1} spin={carZ / 0.37} />
        {/* あたった瞬間の火花 */}
        {hit && f < tryAt + 40 && [-1, 1].map((s) => (
          <group key={s} position={[s * 0.95, 0.55, 2.05]}>
            {Array.from({length: 8}).map((_, i) => {
              const t = (f - tryAt - 18) / 22;
              const r = mulberry32(i + (s > 0 ? 9 : 0));
              return (
                <mesh key={i} position={[s * r() * 0.4 * t, r() * 0.3 * t, r() * 0.4 * t]} scale={0.02 * (1 - t)}>
                  <sphereGeometry args={[1, 6, 4]} />
                  <meshBasicMaterial color="#ffd060" toneMapped={false} />
                </mesh>
              );
            })}
          </group>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};
export {walkPose};
