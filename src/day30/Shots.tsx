import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';
import {Earth, Stars, Sun} from '../three/Earth';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";
const SERIF = "'Noto Serif JP', serif";

// ---------- 1. 宇宙から見た地球：自転がゆっくりになる ----------
export const SpinShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 0.6, 4.2], look: [0, 0, 0], fov: 40},
    {f: d, pos: [0.6, 0.5, 3.6], look: [0, 0, 0], fov: 40, ease: LIN},
  ];
  // 回る速さが 24/30 倍に落ちていく
  const slow = 1 - 0.2 * sm(f / (d * 0.6));
  const spin = f * 0.012 * slow;
  return (
    <AbsoluteFill>
      <Stage bg="#000005" shadows={false}>
        <CameraRig keys={keys} />
        <ambientLight intensity={0.05} />
        <directionalLight position={[6, 2, 3]} intensity={2.4} color="#fff6e8" />
        <Stars />
        <Sun position={[60, 18, -40]} size={4} />
        <Earth radius={1.2} spin={spin} sunDir={[6, 2, 3]} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 2. 時計：文字盤が 30 時間に（針がゆっくり回る） ----------
const dialTex = (hours: number) =>
  canvasTex(`d30_dial_${hours}`, 1024, 1024, (g) => {
    g.fillStyle = '#f8f4ea';
    g.beginPath();
    g.arc(512, 512, 500, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2a2420';
    g.lineWidth = 14;
    g.stroke();
    for (let i = 0; i < hours * 5; i++) {
      const a = (i / (hours * 5)) * Math.PI * 2;
      const big = i % 5 === 0;
      g.strokeStyle = '#2a2420';
      g.lineWidth = big ? 8 : 3;
      g.beginPath();
      g.moveTo(512 + Math.sin(a) * (big ? 420 : 445), 512 - Math.cos(a) * (big ? 420 : 445));
      g.lineTo(512 + Math.sin(a) * 470, 512 - Math.cos(a) * 470);
      g.stroke();
    }
    g.fillStyle = '#2a2420';
    g.font = `700 ${hours > 24 ? 44 : 56}px ${SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let h = 1; h <= hours; h++) {
      const a = (h / hours) * Math.PI * 2;
      g.fillStyle = h > 24 ? '#c8202a' : '#2a2420';
      g.fillText(String(h), 512 + Math.sin(a) * 360, 512 - Math.cos(a) * 360);
    }
  });
export const ClockShot: React.FC<{d: number; switchAt: number}> = ({d, switchAt}) => {
  const f = useCurrentFrame();
  const thirty = f >= switchAt;
  const keys: CamKey[] = [
    {f: 0, pos: [0.3, 1.45, 3.0], look: [0, 1.4, 0], fov: 40},
    {f: d, pos: [-0.2, 1.45, 2.7], look: [0, 1.4, 0], fov: 40, ease: LIN},
  ];
  const H = thirty ? 30 : 24;
  const hourA = ((f * 0.02) % H) / H * Math.PI * 2;
  const minA = (f * 0.24) % (Math.PI * 2);
  const flip = thirty ? sm((f - switchAt) / 12) : 0;
  return (
    <AbsoluteFill>
      <Stage bg="#2a2420" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.6} />
        <hemisphereLight args={['#fff0dc', '#3a2a1a', 0.6]} />
        <ambientLight intensity={0.25} />
        <spotLight position={[1, 3, 2]} angle={0.6} penumbra={0.6} intensity={30} distance={6} color="#fff0d8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh position={[0, 1.6, -0.05]} receiveShadow>
          <planeGeometry args={[4, 3]} />
          <meshStandardMaterial map={canvasTex('d30_wall', 256, 256, (g) => {
            g.fillStyle = '#7a5a3e';
            g.fillRect(0, 0, 256, 256);
            for (let x = 0; x < 256; x += 32) {
              g.fillStyle = 'rgba(40,24,12,0.35)';
              g.fillRect(x, 0, 2, 256);
            }
          }, [6, 3])} roughness={0.7} />
        </mesh>
        <group position={[0, 1.6, 0]} rotation={[0, flip * Math.PI * 2, 0]}>
          {/* 木の枠とガラス */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.56, 0.56, 0.08, 64]} />
            <meshStandardMaterial color="#5a3a22" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.041]}>
            <circleGeometry args={[0.5, 64]} />
            <meshStandardMaterial map={dialTex(H)} roughness={0.6} />
          </mesh>
          {/* 針 */}
          <mesh position={[Math.sin(hourA) * 0.13, Math.cos(hourA) * 0.13, 0.05]} rotation={[0, 0, -hourA]} castShadow>
            <boxGeometry args={[0.025, 0.27, 0.008]} />
            <meshStandardMaterial color="#1a1412" />
          </mesh>
          <mesh position={[Math.sin(minA) * 0.19, Math.cos(minA) * 0.19, 0.056]} rotation={[0, 0, -minA]} castShadow>
            <boxGeometry args={[0.016, 0.38, 0.008]} />
            <meshStandardMaterial color="#1a1412" />
          </mesh>
          <mesh position={[0, 0, 0.062]}>
            <cylinderGeometry args={[0.02, 0.02, 0.01, 16]} />
            <meshStandardMaterial color="#c8a050" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.068]}>
            <circleGeometry args={[0.52, 64]} />
            <meshPhysicalMaterial color="#ffffff" transparent opacity={0.08} roughness={0} clearcoat={1} />
          </mesh>
        </group>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. 長い夜：寝ても寝ても朝が来ない部屋（時計は 3 時、外はまだ暗い） ----------
export const NightShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [2.2, 2.3, 3.4], look: [-1.0, 0.9, -0.3], fov: 58},
    {f: d, pos: [1.2, 1.8, 2.9], look: [-1.5, 1.0, -0.4], fov: 56, ease: LIN},
  ];
  const turn = Math.sin(f * 0.09) * 0.6;
  const moon = canvasTex('d30_moon', 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 10, 64, 64, 62);
    gr.addColorStop(0, '#fffbe8');
    gr.addColorStop(1, 'rgba(255,250,230,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  return (
    <AbsoluteFill>
      <Stage bg="#060a18" shadows>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#6a7ac8', '#2a2420', 1.0]} />
        <ambientLight intensity={0.15} />
        <spotLight position={[-2.6, 2.2, -0.6]} angle={0.4} penumbra={0.7} intensity={25} distance={7} color="#a8b8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#8a6a48" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, -1.3]} receiveShadow>
          <planeGeometry args={[10, 3]} />
          <meshStandardMaterial color="#7a7a98" roughness={0.9} />
        </mesh>
        <mesh position={[-2.8, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[10, 3]} />
          <meshStandardMaterial color="#74748e" roughness={0.9} />
        </mesh>
        {/* 窓（夜空と月） */}
        <mesh position={[-2.78, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.4, 1.2]} />
          <meshStandardMaterial color="#0a1030" emissive="#2a3a7a" emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[-2.77, 1.75, 0.3]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.3, 0.3]} />
          <meshBasicMaterial map={moon} transparent toneMapped={false} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={`cl${i}`} position={[-2.765, 1.7 + i * 0.12, 0.7 - ((f * 0.006 + i * 0.4) % 1.4)]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.5, 0.08]} />
            <meshBasicMaterial color="#3a4a7a" transparent opacity={0.8} />
          </mesh>
        ))}
        {/* ベッドと、寝返りをうつふとん */}
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.3, 2.1]} />
          <meshStandardMaterial color="#6a5a48" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.12, 0.18, 2.0]} />
          <meshStandardMaterial color="#d8dce4" roughness={0.9} />
        </mesh>
        <mesh position={[0.05, 0.6, 0.15]} rotation={[0, 0, turn * 0.3]} scale={[0.6, 0.2, 1.0]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#5a6a9a" roughness={0.95} />
        </mesh>
        <mesh position={[0.05, 0.58, -0.78]} scale={[0.4, 0.08, 0.2]} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#e8e8f0" roughness={0.9} />
        </mesh>
        <mesh position={[0.05 + turn * 0.1, 0.65, -0.7]} scale={[0.11, 0.1, 0.12]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#2a2018" roughness={0.9} />
        </mesh>
        {/* 枕元の時計（3:00） */}
        <mesh position={[0.95, 0.35, -0.75]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.7, 0.4]} />
          <meshStandardMaterial color="#4a3424" roughness={0.6} />
        </mesh>
        <group position={[0.95, 0.76, -0.75]} rotation={[0, -0.6, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.12, 0.08]} />
            <meshStandardMaterial color="#1a1c20" />
          </mesh>
          <mesh position={[0, 0, 0.041]}>
            <planeGeometry args={[0.17, 0.08]} />
            <meshBasicMaterial map={canvasTex(`d30_alarm_${Math.floor(f / 40) % 3}`, 256, 128, (g) => {
              g.fillStyle = '#0a0c10';
              g.fillRect(0, 0, 256, 128);
              g.fillStyle = '#5aff7a';
              g.font = `700 80px ${SANS}`;
              g.textAlign = 'center';
              g.fillText(['3:00', '3:01', '3:02'][Math.floor(f / 40) % 3], 128, 94);
            })} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0, 0.2]} intensity={0.6} distance={1.5} color="#5aff7a" />
        </group>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 4. 学校の時間割：1 日 10 時間目まで ----------
export const TimetableShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 1.5, 3.6], look: [0, 1.4, 0], fov: 44},
    {f: d, pos: [0.3, 1.5, 3.2], look: [0, 1.4, 0], fov: 46, ease: LIN},
  ];
  const rows = Math.min(10, 6 + Math.floor(sm(f / (d * 0.7)) * 4.99));
  const tt = canvasTex(`d30_tt_${rows}`, 768, 1024, (g) => {
    g.fillStyle = '#2a4a3a';
    g.fillRect(0, 0, 768, 1024);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 3;
    g.font = `700 50px ${SANS}`;
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    const days = ['月', '火', '水', '木', '金'];
    days.forEach((dd, i) => g.fillText(dd, 210 + i * 120, 70));
    const subj = ['国語', '算数', '理科', '社会', '英語', '体育', '音楽', '図工', '書写', '道徳'];
    for (let r = 0; r < rows; r++) {
      const y = 140 + r * 86;
      g.fillStyle = r >= 6 ? '#ffd84a' : '#ffffff';
      g.font = `700 42px ${SANS}`;
      g.fillText(`${r + 1}`, 80, y + 14);
      for (let c = 0; c < 5; c++) {
        g.fillStyle = r >= 6 ? '#ffe89a' : '#ffffff';
        g.font = `500 36px ${SANS}`;
        g.fillText(subj[(r * 3 + c * 2) % 10], 210 + c * 120, y + 14);
      }
      g.beginPath();
      g.moveTo(40, y + 40);
      g.lineTo(740, y + 40);
      g.stroke();
    }
  });
  const kids = useMemo(() => Array.from({length: 4}).map((_, i) => ({x: -1.5 + i * 1.0, z: 0.9})), []);
  return (
    <AbsoluteFill>
      <Stage bg="#e8e0d0" shadows>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#fff8ec', '#8a7a68', 0.8]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[3, 4, 3]} intensity={1.4} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#b8905a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, -0.05]}>
          <planeGeometry args={[6, 3]} />
          <meshStandardMaterial color="#e8e0d0" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.75, 0]} castShadow>
          <boxGeometry args={[1.0, 1.32, 0.03]} />
          <meshStandardMaterial color="#8a6a48" />
        </mesh>
        <mesh position={[0, 1.75, 0.017]}>
          <planeGeometry args={[0.94, 1.26]} />
          <meshStandardMaterial map={tt} roughness={0.8} />
        </mesh>
        {kids.map((k, i) => (
          <Human key={i} position={[k.x, 0, k.z]} rotation={[0, Math.PI, 0]} scale={0.7} outfit={{shirt: ['#f4f4f0', '#e84a3a', '#3a6ab8'][i % 3], pants: '#2a3a5a'}} p={pose({head: 0.2, spine: 0.1})} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 5. オチ：カレンダーが 292 日に。誕生日ケーキが早く来る ----------
export const BirthdayShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.5, 2.3, 2.6], look: [0, 0.9, 0], fov: 46},
    {f: d, pos: [-0.5, 2.4, 2.8], look: [0, 0.9, 0], fov: 48, ease: LIN},
  ];
  const flick = 0.85 + 0.15 * Math.sin(f * 0.9) * Math.sin(f * 0.37);
  const cake = useMemo(() => new THREE.LatheGeometry([[0, 0], [0.18, 0], [0.18, 0.12], [0.17, 0.13], [0, 0.13]].map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  const ppl: Outfit[] = [{shirt: '#e84a3a', pants: '#2f3e5c'}, {shirt: '#f2c14e', pants: '#30343f'}, {shirt: '#5aa36e', pants: '#c8b79a'}, {shirt: '#4f7fc9', pants: '#e8e0d0'}];
  return (
    <AbsoluteFill>
      <Stage bg="#1a1410" shadows>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffd8a8', '#2a1a10', 0.3]} />
        <ambientLight intensity={0.1} />
        {/* ろうそくの明かりだけの部屋 */}
        <pointLight position={[0, 1.15, 0]} intensity={4 * flick} distance={5} color="#ffb060" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#6a4a30" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.7, 0.7, 0.05, 48]} />
          <meshStandardMaterial color="#8a5a34" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.37, 0]}>
          <cylinderGeometry args={[0.06, 0.1, 0.74, 12]} />
          <meshStandardMaterial color="#6a4428" />
        </mesh>
        {/* ケーキ：スポンジ・クリーム・いちご・ろうそく */}
        <group position={[0, 0.78, 0]}>
          <mesh geometry={cake} castShadow>
            <meshStandardMaterial color="#fbf6ee" roughness={0.6} />
          </mesh>
          {Array.from({length: 10}).map((_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return (
              <group key={i} position={[Math.cos(a) * 0.14, 0.15, Math.sin(a) * 0.14]}>
                <mesh scale={[0.025, 0.03, 0.025]}>
                  <sphereGeometry args={[1, 12, 10]} />
                  <meshStandardMaterial color="#d8202a" roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.02, 0]} scale={[0.03, 0.015, 0.03]}>
                  <sphereGeometry args={[1, 10, 8]} />
                  <meshStandardMaterial color="#ffffff" />
                </mesh>
              </group>
            );
          })}
          {[-0.05, 0.05].map((x, i) => (
            <group key={i} position={[x, 0.13, 0]}>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.1, 8]} />
                <meshStandardMaterial color={i ? '#7ad8ff' : '#ff9ac8'} />
              </mesh>
              <mesh position={[0, 0.115, 0]} scale={[0.01, 0.022 * flick, 0.01]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshBasicMaterial color="#ffd060" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
        {/* 囲む家族 */}
        {ppl.map((o, i) => {
          const a = Math.PI + (i / 3) * Math.PI;
          return <Human key={i} position={[Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05]} rotation={[0, Math.atan2(-Math.cos(a), -Math.sin(a)), 0]} scale={i === 2 ? 0.7 : 1} outfit={o} p={pose({lSh: [0.9 + Math.sin(f * 0.3 + i) * 0.3, 0.3], rSh: [0.9 + Math.sin(f * 0.3 + i + 1) * 0.3, 0.3], lEl: 1.2, rEl: 1.2})} />;
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export {walkPose, SkyDome, mulberry32};
