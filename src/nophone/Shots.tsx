import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit, Pose} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';
import {Streets, Buildings, RW} from '../car/City';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";
const OUTS: Outfit[] = [
  {shirt: '#2a2c34', pants: '#2a2c34'},
  {shirt: '#e8eef5', pants: '#2f3e5c'},
  {shirt: '#c94f4f', pants: '#3b3b44'},
  {shirt: '#4f7fc9', pants: '#c8b79a'},
  {shirt: '#f2c14e', pants: '#30343f'},
  {shirt: '#5aa36e', pants: '#4a3f35'},
];
// スマホを見る姿勢
const LOOK: Pose = pose({head: 0.45, rSh: [0.95, 0.12], rEl: 1.75, lSh: [0.5, 0.15], lEl: 1.5, spine: 0.08});
const Phone: React.FC<{k: number; f: number; i: number}> = ({k, f, i}) =>
  k >= 1 ? null : (
    <group position={[0.02, -0.05, 0.07]} rotation={[-0.4, 0, 0]} scale={1.5 * (1 - k)}>
      <mesh>
        <boxGeometry args={[0.075, 0.15, 0.008]} />
        <meshStandardMaterial color="#141418" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.0045]}>
        <planeGeometry args={[0.068, 0.138]} />
        <meshBasicMaterial color={['#6ab8ff', '#ff8ab8', '#8aff9a', '#ffd86a'][(i + Math.floor(f / 40)) % 4]} toneMapped={false} />
      </mesh>
      {k > 0 &&
        Array.from({length: 8}).map((_, j) => {
          const r = mulberry32(i * 10 + j);
          return (
            <mesh key={j} position={[(r() - 0.5) * 0.2, (r() - 0.3) * 0.3 * k + k * 0.15, (r() - 0.5) * 0.1]} scale={0.01 * (1 - k)}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#c8e8ff" toneMapped={false} />
            </mesh>
          );
        })}
    </group>
  );

// ---------- 1. 通勤電車：全員がスマホ → スマホが消えて、窓の外を見る ----------
const seat = () =>
  canvasTex('np_seat', 128, 64, (g) => {
    g.fillStyle = '#2a5a3a';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x < 128; x += 6) g.fillRect(x, 0, 2, 64);
  }, [6, 1]);
export const TrainShot: React.FC<{d: number; goneAt: number}> = ({d, goneAt}) => {
  const f = useCurrentFrame();
  const k = sm((f - goneAt) / 16);
  const keys: CamKey[] = [
    {f: 0, pos: [-4.6, 1.45, 0.2], look: [3, 1.05, 0.0], fov: 54},
    {f: d, pos: [-3.8, 1.5, 0.3], look: [3, 1.05, 0.1], fov: 54, ease: LIN},
  ];
  const ppl = useMemo(() => {
    const a: {x: number; side: number; o: Outfit}[] = [];
    for (let i = 0; i < 14; i++) a.push({x: -3.5 + (i % 7) * 1.1, side: i < 7 ? -1 : 1, o: OUTS[i % OUTS.length]});
    return a;
  }, []);
  // スマホが消えたあと：顔を上げて、窓の外を見る（首を回す）
  const up = sm((f - goneAt - 10) / 20);
  const scenery = (f * 0.25) % 64;
  return (
    <AbsoluteFill>
      <Stage bg="#d8e4f0" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.5} />
        <hemisphereLight args={['#ffffff', '#8a8a8a', 0.7]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[0, 4, -3]} intensity={1.6} color="#fff4e0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 3]} />
          <meshStandardMaterial color="#8a8680" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 3]} />
          <meshStandardMaterial color="#f0f0ec" />
        </mesh>
        {Array.from({length: 5}).map((_, i) => (
          <mesh key={`l${i}`} position={[-6 + i * 3, 2.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.2, 0.16]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0, 0.8, s * 1.45]} rotation={[0, s > 0 ? Math.PI : 0, 0]}>
              <planeGeometry args={[20, 1.6]} />
              <meshStandardMaterial color="#e8eaee" roughness={0.5} />
            </mesh>
            {/* 窓の外：流れていく町と田んぼ（明るい昼） */}
            <mesh position={[0, 1.75, s * 1.46]} rotation={[0, s > 0 ? Math.PI : 0, 0]}>
              <planeGeometry args={[20, 0.9]} />
              <meshBasicMaterial map={canvasTex(`np_view_${Math.floor(scenery)}`, 1024, 128, (g) => {
                const grd = g.createLinearGradient(0, 0, 0, 128);
                grd.addColorStop(0, '#8ac0f0');
                grd.addColorStop(0.6, '#d8ecf8');
                grd.addColorStop(0.6, '#7aa84a');
                grd.addColorStop(1, '#5a8a3a');
                g.fillStyle = grd;
                g.fillRect(0, 0, 1024, 128);
                const r = mulberry32(3);
                for (let i = 0; i < 40; i++) {
                  const x = ((r() * 1024 + scenery * 16) % 1024);
                  g.fillStyle = ['#e8e4dc', '#c8c4bc', '#d8d0c0'][i % 3];
                  g.fillRect(x, 50 - r() * 20, 20 + r() * 30, 30 + r() * 20);
                }
              })} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.45, s * 1.2]} castShadow receiveShadow>
              <boxGeometry args={[18, 0.12, 0.5]} />
              <meshStandardMaterial map={seat()} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.72, s * 1.4]}>
              <boxGeometry args={[18, 0.5, 0.08]} />
              <meshStandardMaterial map={seat()} roughness={0.9} />
            </mesh>
          </group>
        ))}
        {ppl.map((p, i) => {
          const turn = up * (p.side > 0 ? 1 : -1) * 0.0;
          const pp: Pose = k < 1 ? LOOK : pose({head: -0.1 * up, lSh: [0.4, 0.1], rSh: [0.4, 0.1], lEl: 0.8, rEl: 0.8});
          return (
            <group key={i} position={[p.x, -0.42, p.side * 1.12]} rotation={[0, p.side > 0 ? Math.PI : 0, 0]}>
              <group rotation={[0, turn + (k >= 1 ? Math.PI * 0.85 * up * 0 : 0), 0]}>
                <Human outfit={p.o} p={{...pp, lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKn: 1.5, rKn: 1.5}} rHand={<Phone k={k} f={f} i={i} />} />
              </group>
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 2. 道に迷う人：紙の地図を広げる / 道を聞く ----------
const PaperMap: React.FC = () => (
  <group position={[0, -0.08, 0.1]} rotation={[-1.0, 0, 0]}>
    <mesh>
      <planeGeometry args={[0.5, 0.36]} />
      <meshStandardMaterial map={canvasTex('np_map', 256, 192, (g) => {
        g.fillStyle = '#f4ecd8';
        g.fillRect(0, 0, 256, 192);
        g.strokeStyle = '#c8b890';
        g.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
          g.beginPath();
          g.moveTo(0, 24 * i);
          g.lineTo(256, 24 * i + 10);
          g.stroke();
          g.beginPath();
          g.moveTo(32 * i, 0);
          g.lineTo(32 * i - 10, 192);
          g.stroke();
        }
        g.fillStyle = '#7ab86a';
        g.fillRect(150, 60, 60, 40);
        g.fillStyle = '#6aa8e8';
        g.fillRect(20, 120, 80, 20);
        g.fillStyle = '#d82a2a';
        g.beginPath();
        g.arc(120, 90, 6, 0, Math.PI * 2);
        g.fill();
      })} side={THREE.DoubleSide} roughness={0.9} />
    </mesh>
  </group>
);
export const LostShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-1.5, 1.7, 13.5], look: [1.8, 1.2, 8.3], fov: 50},
    {f: d, pos: [-0.8, 1.75, 12.8], look: [1.8, 1.2, 8.3], fov: 48, ease: LIN},
  ];
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 60, 220]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.4} />
        <SkyDome top="#3f7fcf" horizon="#d8e6f0" sunDir={[0.5, 0.6, 0.4]} radius={380} />
        <hemisphereLight args={['#dceaff', '#8a8070', 0.85]} />
        <ambientLight intensity={0.2} />
        <primitive object={tgt} />
        <directionalLight position={[40, 60, 30]} target={tgt} intensity={2.4} color="#fff2dc" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-far={200} shadow-bias={-0.0003} />
        <Streets />
        <Buildings seed={6} />
        {/* 紙の地図を広げて首をかしげる二人 */}
        <group position={[1.2, 0.18, RW / 2 + 2]} rotation={[0, Math.PI + 0.2, 0]}>
          <Human outfit={OUTS[3]} p={pose({head: 0.4 + Math.sin(f * 0.05) * 0.1, lSh: [0.9, 0.35], rSh: [0.9, 0.35], lEl: 1.0, rEl: 1.0})} rHand={<PaperMap />} />
        </group>
        <Human position={[0.4, 0.18, RW / 2 + 2.3]} rotation={[0, Math.PI - 0.6 + Math.sin(f * 0.04) * 0.5, 0]} outfit={OUTS[4]} p={pose({head: -0.1, rSh: [1.4, 0.2], rEl: 0.2})} />
        {/* 道をたずねる人と、指さして教えるおばあさん */}
        <Human position={[3.2, 0.18, RW / 2 + 1.6]} rotation={[0, -Math.PI / 2, 0]} outfit={OUTS[1]} p={pose({spine: 0.1, rSh: [0.6, 0.1]})} />
        <Human position={[2.3, 0.18, RW / 2 + 1.6]} rotation={[0, Math.PI / 2, 0]} scale={0.92} outfit={{shirt: '#9a7ab8', pants: '#5a5050', hair: '#c8c8c8'}} p={pose({spine: 0.15, rSh: [1.5, -0.6], rEl: 0.1})} />
        {/* 通りを歩く人 */}
        {Array.from({length: 8}).map((_, i) => {
          const w = walkAlong({x: RW / 2 + 1 + (i % 3), z0: -30 + i * 8, dir: i % 2 ? 1 : -1, speed: 1.2, zMin: -40, zMax: 40}, f);
          return <Human key={`w${i}`} position={[w.pos[2], 0.18, w.pos[0]]} rotation={[0, i % 2 ? Math.PI / 2 : -Math.PI / 2, 0]} outfit={OUTS[i % OUTS.length]} p={walkPose(w.phase)} />;
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. 公衆電話に行列 ----------
export const PayphoneShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-4, 1.8, 6], look: [0, 1.2, 0], fov: 48},
    {f: d, pos: [-2.5, 2.0, 7], look: [0.5, 1.1, 0], fov: 50, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 40, 200]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.4} />
        <SkyDome top="#3f7fcf" horizon="#d8e6f0" sunDir={[0.5, 0.6, 0.4]} radius={300} />
        <hemisphereLight args={['#dceaff', '#8a8070', 0.85]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[20, 30, 15]} intensity={2.4} color="#fff2dc" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#b8b2a8" roughness={0.9} />
        </mesh>
        {/* 電話ボックス（ガラス・緑の電話・屋根） */}
        <group position={[0, 0, 0]}>
          <mesh position={[0, 2.25, 0]} castShadow>
            <boxGeometry args={[1.05, 0.15, 1.05]} />
            <meshStandardMaterial color="#e8e8e4" />
          </mesh>
          {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z], i) => (
            <mesh key={i} position={[x, 1.1, z]} castShadow>
              <boxGeometry args={[0.06, 2.2, 0.06]} />
              <meshStandardMaterial color="#d8d8d4" metalness={0.4} />
            </mesh>
          ))}
          {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ry, i) => (
            <mesh key={`g${i}`} position={[Math.sin(ry) * 0.5, 1.15, Math.cos(ry) * 0.5]} rotation={[0, ry, 0]}>
              <planeGeometry args={[0.95, 2.0]} />
              <meshPhysicalMaterial color="#d8e8f0" roughness={0.05} transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
          ))}
          <mesh position={[0, 1.35, -0.4]} castShadow>
            <boxGeometry args={[0.32, 0.5, 0.18]} />
            <meshStandardMaterial color="#3a8a4a" roughness={0.4} />
          </mesh>
          {/* 中で話す人 */}
          <Human position={[0, 0, 0]} rotation={[0, Math.PI, 0]} outfit={OUTS[2]} p={pose({rSh: [1.1, 0.4], rEl: 2.2, head: 0.1, lSh: [0.3, 0.1]})} />
        </group>
        {/* 行列 */}
        {Array.from({length: 12}).map((_, i) => (
          <Human key={i} position={[0.2 + Math.sin(i) * 0.15, 0, 1.3 + i * 0.75]} rotation={[0, Math.PI + Math.sin(f * 0.03 + i) * 0.2, 0]} outfit={OUTS[(i + 1) % OUTS.length]} p={pose({head: Math.sin(f * 0.04 + i) * 0.1, lSh: [0.2, 0.1], rSh: i % 3 === 0 ? [1.0, 0.1] : [0.2, 0.1], rEl: i % 3 === 0 ? 1.4 : 0.2})} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 4. オチ：家族の夕ごはん。スマホのない食卓で、会話がはずむ ----------
export const DinnerShot: React.FC<{d: number; withPhones: boolean}> = ({d, withPhones}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = withPhones
    ? [
        {f: 0, pos: [0, 2.6, 3.2], look: [0, 0.75, 0], fov: 48},
        {f: d, pos: [0.4, 2.5, 3.0], look: [0, 0.75, 0], fov: 48, ease: LIN},
      ]
    : [
        {f: 0, pos: [2.8, 2.4, 3.0], look: [0, 0.75, 0], fov: 48},
        {f: d, pos: [-2.4, 2.6, 3.2], look: [0, 0.75, 0], fov: 48, ease: LIN},
      ];
  const fam = [
    {x: -0.55, z: -0.55, ry: 0, o: OUTS[1], s: 1},
    {x: 0.55, z: -0.55, ry: 0, o: {shirt: '#c86a8a', pants: '#3a3a44'} as Outfit, s: 1},
    {x: -0.55, z: 0.55, ry: Math.PI, o: OUTS[4], s: 0.72},
    {x: 0.55, z: 0.55, ry: Math.PI, o: OUTS[5], s: 0.8},
  ];
  // 食卓の時計：スマホのない夜は、時間がゆっくり
  const tex = canvasTex(`np_clock_${withPhones ? 'a' : Math.floor(f / 30)}`, 256, 256, (g) => {
    g.fillStyle = '#f8f4ea';
    g.beginPath();
    g.arc(128, 128, 120, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 8;
    g.stroke();
    const m = withPhones ? 5 : 5 + Math.floor(f / 30) * 3;
    const a1 = ((7 + m / 60) / 12) * Math.PI * 2, a2 = (m / 60) * Math.PI * 2;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(128 + Math.sin(a1) * 60, 128 - Math.cos(a1) * 60);
    g.stroke();
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(128 + Math.sin(a2) * 95, 128 - Math.cos(a2) * 95);
    g.stroke();
  });
  const talk = (i: number) => (withPhones ? 0 : Math.max(0, Math.sin(f * 0.15 + i * 1.7)));
  return (
    <AbsoluteFill>
      <Stage bg="#2a2018" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.4} />
        <hemisphereLight args={['#ffe8c8', '#3a2a1a', 0.5]} />
        <ambientLight intensity={0.15} />
        {/* ペンダントライト（暖かい明かり） */}
        <mesh position={[0, 1.95, 0]}>
          <coneGeometry args={[0.3, 0.25, 24, 1, true]} />
          <meshStandardMaterial color="#e8d8b8" side={THREE.DoubleSide} emissive="#ffd8a0" emissiveIntensity={0.6} />
        </mesh>
        <pointLight position={[0, 1.8, 0]} intensity={8} distance={6} color="#ffd8a8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#8a6a4a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, -2]}>
          <planeGeometry args={[10, 3]} />
          <meshStandardMaterial color="#e8dcc8" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.8, -1.98]}>
          <circleGeometry args={[0.25, 32]} />
          <meshStandardMaterial map={tex} />
        </mesh>
        {/* テーブルと料理（鍋・ごはん・おかず） */}
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.05, 1.0]} />
          <meshStandardMaterial color="#a8784a" roughness={0.45} />
        </mesh>
        {[[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.36, z]} castShadow>
            <boxGeometry args={[0.06, 0.72, 0.06]} />
            <meshStandardMaterial color="#8a5a34" />
          </mesh>
        ))}
        <group position={[0, 0.76, 0]}>
          {/* 土鍋（ふちのある器）と、ぐつぐつ煮えた具 */}
          <mesh castShadow>
            <cylinderGeometry args={[0.2, 0.16, 0.12, 40, 1, true]} />
            <meshStandardMaterial color="#3a3430" metalness={0.2} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.2, 0.012, 10, 40]} />
            <meshStandardMaterial color="#2a2420" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.059, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.16, 32]} />
            <meshStandardMaterial color="#2a2420" />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * 0.215, 0.03, 0]} scale={[0.03, 0.015, 0.05]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color="#2a2420" />
            </mesh>
          ))}
          <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.19, 40]} />
            <meshPhysicalMaterial color="#c8945a" roughness={0.15} clearcoat={0.6} />
          </mesh>
          {useMemo(() => {
            const r = mulberry32(77);
            const items: React.ReactNode[] = [];
            // 豆腐・白菜・しいたけ・にんじん・ねぎ
            for (let i = 0; i < 6; i++) {
              const a = i * 1.05 + 0.3, rr = 0.11;
              items.push(<mesh key={`t${i}`} position={[Math.cos(a) * rr, 0.05, Math.sin(a) * rr]} rotation={[0, a, 0]} castShadow><boxGeometry args={[0.045, 0.035, 0.045]} /><meshStandardMaterial color="#f6f2e6" roughness={0.6} /></mesh>);
            }
            for (let i = 0; i < 5; i++) {
              const a = i * 1.26 + 0.9, rr = 0.06 + r() * 0.03;
              items.push(<mesh key={`h${i}`} position={[Math.cos(a) * rr, 0.045, Math.sin(a) * rr]} rotation={[-Math.PI / 2 + 0.2, 0, a]} scale={[1, 0.6, 1]}><circleGeometry args={[0.04, 10]} /><meshStandardMaterial color={i % 2 ? '#d8e8a0' : '#9ac868'} side={THREE.DoubleSide} roughness={0.5} /></mesh>);
            }
            for (let i = 0; i < 4; i++) {
              const a = i * 1.57 + 0.6, rr = 0.155;
              items.push(<group key={`s${i}`} position={[Math.cos(a) * rr * 0.9, 0.05, Math.sin(a) * rr * 0.9]}><mesh scale={[1, 0.45, 1]}><sphereGeometry args={[0.022, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#6a4228" roughness={0.6} /></mesh></group>);
            }
            for (let i = 0; i < 5; i++) {
              const a = i * 1.25 + 0.1, rr = 0.03 + r() * 0.04;
              items.push(<mesh key={`c${i}`} position={[Math.cos(a) * rr, 0.047, Math.sin(a) * rr]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.014, 0.014, 0.006, 12]} /><meshStandardMaterial color="#f08a3a" roughness={0.5} /></mesh>);
            }
            for (let i = 0; i < 8; i++) {
              items.push(<mesh key={`n${i}`} position={[(r() - 0.5) * 0.22, 0.05, (r() - 0.5) * 0.22]} rotation={[Math.PI / 2, 0, r() * 3]}><torusGeometry args={[0.007, 0.0025, 6, 10]} /><meshStandardMaterial color="#5aa83a" /></mesh>);
            }
            return items;
          }, [])}
          {Array.from({length: 8}).map((_, i) => {
            const t = ((f * 0.012 + i / 8) % 1);
            return (
              <mesh key={i} position={[Math.sin(i * 2) * 0.05, 0.1 + t * 0.6, Math.cos(i) * 0.05]} scale={0.03 + t * 0.08}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.2 * (1 - t)} depthWrite={false} />
              </mesh>
            );
          })}
        </group>
        {fam.map((m, i) => (
          <group key={`b${i}`} position={[m.x * 0.85, 0.76, m.z * 0.6]}>
            <mesh>
              <cylinderGeometry args={[0.06, 0.04, 0.06, 20]} />
              <meshStandardMaterial color="#f4f0e8" />
            </mesh>
            <mesh position={[0, 0.032, 0]} scale={[1, 0.4, 1]}>
              <sphereGeometry args={[0.055, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#fbfbf6" />
            </mesh>
          </group>
        ))}
        {/* いすに座る家族 */}
        {fam.map((m, i) => (
          <group key={i}>
            <mesh position={[m.x, 0.44, m.z * 1.55]} castShadow>
              <boxGeometry args={[0.44, 0.05, 0.42]} />
              <meshStandardMaterial color="#8a5a34" />
            </mesh>
            <Human position={[m.x, -0.45 * m.s + (1 - m.s) * 0.0, m.z * 1.55]} rotation={[0, m.ry, 0]} scale={m.s} outfit={m.o} p={withPhones ? {...LOOK, lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKn: 1.5, rKn: 1.5} : pose({lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKn: 1.5, rKn: 1.5, head: -0.05 + talk(i) * 0.08, lSh: [0.7 + talk(i) * 0.5, 0.2 + talk(i) * 0.3], rSh: [0.8, 0.15], lEl: 1.0, rEl: 1.4, spine: -0.05 + talk(i) * 0.05})} rHand={withPhones ? <Phone k={0} f={f} i={i} /> : undefined} />
          </group>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};
