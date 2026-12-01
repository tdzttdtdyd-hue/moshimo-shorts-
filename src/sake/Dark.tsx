import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';
import {Human, walkPose, pose} from '../three/Human';
import {Bottle, BottleKind, Bokeh, LIN, lathe, sm, textTex, canvasTex, woodTex, SANS} from './kit';

// 古い映画ふう：セピア色・フィルムの粒・ゆらぐ明るさ・周辺の暗さ
export const OldFilm: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const flick = 0.94 + 0.06 * Math.sin(f * 1.7) * Math.sin(f * 0.37);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{filter: `sepia(0.9) saturate(0.7) contrast(1.15) brightness(${flick})`}}>{children}</AbsoluteFill>
      {/* フィルムのきず（縦線）と粒 */}
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        {Array.from({length: 3}).map((_, i) => {
          const r = mulberry32(Math.floor(f / 3) * 7 + i);
          return r() < 0.5 ? <div key={i} style={{position: 'absolute', left: `${r() * 100}%`, top: 0, bottom: 0, width: 1.5, background: 'rgba(255,240,210,0.25)'}} /> : null;
        })}
        <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(20,10,0,0.75) 100%)'}} />
        <div style={{position: 'absolute', inset: 0, opacity: 0.12, backgroundImage: `repeating-radial-gradient(circle at ${(f * 37) % 100}% ${(f * 53) % 100}%, rgba(255,255,255,0.5) 0 1px, rgba(0,0,0,0) 1px 3px)`}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const suit = (i: number) => ({shirt: ['#2a2622', '#3a342c', '#1e1c1a', '#4a4036'][i % 4], pants: '#1a1816', hair: '#141210'});
const dress = (i: number) => ({shirt: ['#8a2a2a', '#2a3a5a', '#6a5a2a'][i % 3], pants: ['#8a2a2a', '#2a3a5a', '#6a5a2a'][i % 3], hair: '#1a1410'});

// ---------- 1920年代の地下の酒場（スピークイージー） ----------
export const SpeakeasyShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-4.5, 1.9, 5.5], look: [0, 1.3, -1], fov: 46},
    {f: d, pos: [2.5, 1.7, 5], look: [0.5, 1.2, -1.5], fov: 42, ease: LIN},
  ];
  const brick = canvasTex('brick2', 512, 512, (g) => {
    g.fillStyle = '#4a2a1e';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(6);
    for (let y = 0; y < 512; y += 32)
      for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
        const c = 80 + r() * 50;
        g.fillStyle = `rgb(${c + 40},${c * 0.6},${c * 0.45})`;
        g.fillRect(x + 2, y + 2, 60, 28);
      }
  }, [5, 2]);
  const floor = canvasTex('checker', 256, 256, (g) => {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        g.fillStyle = (x + y) % 2 ? '#1a1612' : '#d8ccb0';
        g.fillRect(x * 32, y * 32, 32, 32);
      }
  }, [10, 10]);
  const kinds: BottleKind[] = ['whisky', 'wine', 'whisky', 'champagne'];
  const dancers = useMemo(() => Array.from({length: 6}).map((_, i) => ({x: -2.5 + (i % 3) * 1.6, z: 0.8 + Math.floor(i / 3) * 1.4, ph: i * 1.3, female: i % 2 === 1})), []);
  return (
    <OldFilm>
      <Stage bg="#140c08" shadows={false} fog={['#1a100a', 6, 18]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe0b0', '#2a1408', 0.55]} />
        <ambientLight intensity={0.2} />
        {/* 天井から下がる裸電球 */}
        {[-3, 0, 3].map((x) => (
          <group key={x} position={[x, 3.0, 0.5]}>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 1, 4]} />
              <meshStandardMaterial color="#1a1a1a" />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.08, 12, 8]} />
              <meshBasicMaterial color="#fff0c0" toneMapped={false} />
            </mesh>
            <pointLight intensity={8} distance={7} color="#ffd8a0" />
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial map={floor} roughness={0.35} />
        </mesh>
        <mesh position={[0, 2, -2.4]}>
          <planeGeometry args={[14, 4]} />
          <meshStandardMaterial map={brick} roughness={0.9} />
        </mesh>
        <mesh position={[-5, 2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[10, 4]} />
          <meshStandardMaterial map={brick} roughness={0.9} />
        </mesh>
        {/* バーカウンターと棚 */}
        <mesh position={[0, 0.55, -1.6]}>
          <boxGeometry args={[6, 1.1, 0.6]} />
          <meshStandardMaterial map={woodTex('speak', '#4a2a18', [3, 1])} roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.12, -1.6]}>
          <boxGeometry args={[6.1, 0.06, 0.7]} />
          <meshStandardMaterial color="#2a1a10" roughness={0.3} metalness={0.2} />
        </mesh>
        {[1.5, 2.0].map((y) => (
          <mesh key={y} position={[0, y, -2.3]}>
            <boxGeometry args={[5.6, 0.04, 0.25]} />
            <meshStandardMaterial map={woodTex('speak', '#4a2a18')} />
          </mesh>
        ))}
        {Array.from({length: 24}).map((_, i) => (
          <Bottle key={i} kind={kinds[i % 4]} p={[-2.6 + (i % 12) * 0.46, i < 12 ? 1.52 : 2.02, -2.3]} hue={i} s={1.3} />
        ))}
        {/* ピアノ */}
        <group position={[3.6, 0, 0.4]} rotation={[0, -0.6, 0]}>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[1.5, 1.1, 0.6]} />
            <meshStandardMaterial color="#141210" roughness={0.2} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.78, 0.33]}>
            <boxGeometry args={[1.3, 0.05, 0.12]} />
            <meshStandardMaterial color="#f0ece0" />
          </mesh>
          <Human position={[0, 0, 0.9]} rotation={[0, Math.PI, 0]} outfit={suit(1)} p={pose({lHip: [1.4, 0.05], rHip: [1.4, 0.05], lKn: -1.4, rKn: -1.4, lSh: [0.9, 0.1], rSh: [0.9 + Math.sin(f * 0.3) * 0.1, 0.1], lEl: 0.6, rEl: 0.6})} scale={1} />
        </group>
        {/* 踊る人たち（顔は描かない） */}
        {dancers.map((p, i) => (
          <Human key={i} position={[p.x + Math.sin(f * 0.05 + p.ph) * 0.2, 0, p.z]} rotation={[0, Math.sin(f * 0.04 + p.ph) * 1.2, 0]} outfit={p.female ? dress(i) : suit(i)} p={walkPose(f * 0.22 + p.ph, 0.5)} />
        ))}
        {/* カウンターの客 */}
        {[-1.6, -0.4, 1.2].map((x, i) => (
          <Human key={`c${i}`} position={[x, 0, -0.9]} rotation={[0, Math.PI, 0]} outfit={suit(i + 2)} p={pose({rSh: [0.9, 0.1], rEl: 1.2, head: 0.1})} />
        ))}
        {/* たばこの煙のようなもや */}
        <Bokeh f={f} z={-1.8} spread={[-4, 4]} y={[1.2, 3]} colors={['#ffe0b0', '#d8c8a8']} size={0.12} n={10} />
      </Stage>
    </OldFilm>
  );
};

// ---------- 1920年代の夜の通り：古い車に積みこまれる酒の木箱 ----------
export const BootleggerShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [6, 1.8, 7], look: [0, 1.0, 0], fov: 44},
    {f: d, pos: [3.5, 1.6, 6], look: [-0.5, 1.0, 0], fov: 42, ease: LIN},
  ];
  const brick = canvasTex('brick3', 512, 512, (g) => {
    g.fillStyle = '#4a2a1e';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(8);
    for (let y = 0; y < 512; y += 32)
      for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
        const c = 80 + r() * 50;
        g.fillStyle = `rgb(${c + 40},${c * 0.6},${c * 0.45})`;
        g.fillRect(x + 2, y + 2, 60, 28);
      }
  }, [6, 2]);
  const carry = ((f * 0.02) % 1);
  return (
    <OldFilm>
      <Stage bg="#08060a" shadows={false} fog={['#0a0806', 8, 30]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#aab0c8', '#2a2018', 0.9]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-6, 10, 8]} intensity={1.0} color="#c8d0ff" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#4a4844" roughness={0.3} metalness={0.3} />
        </mesh>
        <mesh position={[0, 3, -3]}>
          <planeGeometry args={[30, 6]} />
          <meshStandardMaterial map={brick} roughness={0.9} />
        </mesh>
        {/* 倉庫の入口の明かり */}
        <mesh position={[-2.5, 1.2, -2.98]}>
          <planeGeometry args={[1.6, 2.4]} />
          <meshBasicMaterial color="#ffc070" toneMapped={false} />
        </mesh>
        <pointLight position={[-2.5, 1.6, -2]} intensity={10} distance={8} color="#ffb060" />
        {/* ガス灯 */}
        <group position={[3.4, 0, -1.6]}>
          <mesh position={[0, 1.8, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 3.6, 8]} />
            <meshStandardMaterial color="#1a1a1a" metalness={0.5} />
          </mesh>
          <mesh position={[0, 3.7, 0]}>
            <boxGeometry args={[0.32, 0.4, 0.32]} />
            <meshBasicMaterial color="#ffe0a0" toneMapped={false} />
          </mesh>
          <pointLight position={[0, 3.6, 0]} intensity={22} distance={12} color="#ffd890" />
        </group>
        {/* 1920年代の車（丸いフェンダー、ステップ、スペアタイヤ） */}
        <group position={[0.8, 0, 0.4]}>
          <mesh position={[0, 0.95, 0]}>
            <boxGeometry args={[3.4, 0.7, 1.6]} />
            <meshStandardMaterial color="#141414" roughness={0.25} metalness={0.5} />
          </mesh>
          <mesh position={[-0.3, 1.6, 0]}>
            <boxGeometry args={[1.8, 0.8, 1.5]} />
            <meshStandardMaterial color="#141414" roughness={0.25} metalness={0.5} />
          </mesh>
          <mesh position={[1.9, 1.0, 0]}>
            <boxGeometry args={[0.5, 0.5, 0.9]} />
            <meshStandardMaterial color="#8a8a8a" metalness={0.8} roughness={0.25} />
          </mesh>
          {[-1.2, 1.2].map((x) =>
            [-0.85, 0.85].map((z) => (
              <group key={`${x}${z}`} position={[x, 0.45, z]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.45, 0.45, 0.18, 20]} />
                  <meshStandardMaterial color="#101010" />
                </mesh>
                <mesh position={[0, 0.25, 0]} scale={[1.2, 0.5, 0.6]}>
                  <sphereGeometry args={[0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial color="#141414" roughness={0.25} metalness={0.5} />
                </mesh>
              </group>
            )),
          )}
          {[-0.45, 0.45].map((z) => (
            <mesh key={z} position={[2.15, 1.15, z]}>
              <sphereGeometry args={[0.13, 12, 8]} />
              <meshBasicMaterial color="#fff0c0" toneMapped={false} />
            </mesh>
          ))}
          {/* 荷台に積まれた木箱 */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[-1.3 + i * 0.5, 1.5, 0]}>
              <boxGeometry args={[0.45, 0.4, 0.6]} />
              <meshStandardMaterial map={woodTex('crate', '#7a5a3a')} roughness={0.9} />
            </mesh>
          ))}
        </group>
        {/* 木箱を運ぶ男たち（顔は描かない） */}
        {[0, 1].map((i) => {
          const t = (carry + i * 0.5) % 1;
          const x = -2.4 + t * 2.4;
          return (
            <group key={i}>
              <Human position={[x, 0, -0.8 + i * 0.3]} rotation={[0, Math.PI / 2, 0]} outfit={suit(i)} p={pose({...walkPose(f * 0.2 + i * 3, 0.6), lSh: [1.2, 0.1], rSh: [1.2, 0.1], lEl: 0.5, rEl: 0.5})} />
              <mesh position={[x + 0.45, 1.25, -0.8 + i * 0.3]}>
                <boxGeometry args={[0.45, 0.38, 0.55]} />
                <meshStandardMaterial map={woodTex('crate', '#7a5a3a')} roughness={0.9} />
              </mesh>
              {/* 中折れ帽 */}
              <mesh position={[x, 1.88, -0.8 + i * 0.3]}>
                <cylinderGeometry args={[0.13, 0.14, 0.12, 16]} />
                <meshStandardMaterial color="#1a1612" />
              </mesh>
              <mesh position={[x, 1.83, -0.8 + i * 0.3]}>
                <cylinderGeometry args={[0.24, 0.24, 0.02, 20]} />
                <meshStandardMaterial color="#1a1612" />
              </mesh>
            </group>
          );
        })}
      </Stage>
    </OldFilm>
  );
};

// ---------- 闇の取引：暗い部屋、いくつものモニター（地図・暗号資産・取引の文字が流れる） ----------
const screenTex = (kind: number, f: number) => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#04100a';
  g.fillRect(0, 0, 256, 160);
  const r = mulberry32(kind * 100 + Math.floor(f / 4));
  if (kind % 3 === 0) {
    g.fillStyle = '#3aff8a';
    g.font = '12px monospace';
    for (let y = 0; y < 12; y++) g.fillText(Array.from({length: 30}).map(() => '0123456789ABCDEF'[Math.floor(r() * 16)]).join(''), 6, 14 + y * 12);
  } else if (kind % 3 === 1) {
    g.strokeStyle = '#3ad8ff';
    g.lineWidth = 2;
    g.beginPath();
    let y = 90;
    for (let x = 0; x < 256; x += 8) {
      y += (r() - 0.48) * 14;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = '#ffd24a';
    g.font = 'bold 22px monospace';
    g.fillText('₿  +' + (r() * 9).toFixed(2) + '%', 10, 30);
  } else {
    g.fillStyle = '#0a2a1a';
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#ff4a3a';
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.arc(20 + r() * 216, 20 + r() * 120, 3 + r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(255,74,58,0.5)';
    g.beginPath();
    g.moveTo(30, 40);
    g.lineTo(200, 120);
    g.lineTo(120, 30);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const DarkWebShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.6, 1.5, 2.8], look: [0, 1.25, 0], fov: 44},
    {f: d, pos: [-0.5, 1.4, 2.1], look: [0, 1.25, 0], fov: 40, ease: LIN},
  ];
  const texs = useMemo(() => [0, 1, 2, 3, 4, 5].map((k) => screenTex(k, f)), [Math.floor(f / 4)]);
  return (
    <AbsoluteFill>
      <Stage bg="#020406" shadows={false} fog={['#020406', 3, 10]}>
        <CameraRig keys={keys} />
        <ambientLight intensity={0.05} />
        <mesh position={[0, 0.74, 0.2]}>
          <boxGeometry args={[2.4, 0.05, 0.9]} />
          <meshStandardMaterial color="#1a1c20" roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const x = (k % 3 - 1) * 0.72, y = 1.05 + Math.floor(k / 3) * 0.48;
          return (
            <group key={k} position={[x, y, -0.1]} rotation={[0, -(k % 3 - 1) * 0.3, 0]}>
              <mesh>
                <boxGeometry args={[0.68, 0.44, 0.04]} />
                <meshStandardMaterial color="#0a0a0a" />
              </mesh>
              <mesh position={[0, 0, 0.021]}>
                <planeGeometry args={[0.64, 0.4]} />
                <meshBasicMaterial map={texs[k]} toneMapped={false} />
              </mesh>
              <pointLight position={[0, 0, 0.4]} intensity={0.8} distance={2} color={k % 3 === 0 ? '#3aff8a' : k % 3 === 1 ? '#3ad8ff' : '#ff4a3a'} />
            </group>
          );
        })}
        {/* キーボードと、うしろ姿の人物 */}
        <mesh position={[0, 0.78, 0.45]}>
          <boxGeometry args={[0.5, 0.02, 0.16]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <Human position={[0.1, 0.0, 1.05]} rotation={[0, Math.PI, 0]} outfit={{shirt: '#141418', pants: '#101012', hair: '#0a0a0a'}} p={pose({lHip: [1.4, 0.05], rHip: [1.4, 0.05], lKn: -1.4, rKn: -1.4, lSh: [1.1, 0.1], rSh: [1.1, 0.1], lEl: 0.5 + Math.sin(f * 0.8) * 0.05, rEl: 0.5 + Math.cos(f * 0.9) * 0.05, head: 0.15})} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 密造酒：小屋の中の手作り蒸留器と、ラベルのない瓶 ----------
export const MoonshineShot: React.FC<{d: number; warn?: number}> = ({d, warn}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-2.4, 1.7, 4.0], look: [-0.2, 1.0, -0.4], fov: 46},
    {f: d, pos: [-1.4, 1.5, 3.3], look: [-0.2, 0.95, -0.4], fov: 44, ease: LIN},
  ];
  const still = useMemo(() => lathe([[0, 0], [0.5, 0], [0.55, 0.3], [0.55, 0.8], [0.4, 1.05], [0.12, 1.2], [0.1, 1.5], [0, 1.52]], 28), []);
  const jug = useMemo(() => lathe([[0, 0], [0.14, 0], [0.16, 0.05], [0.17, 0.22], [0.1, 0.32], [0.05, 0.36], [0.05, 0.42], [0, 0.42]], 20), []);
  const mark = textTex('xxx', ['XXX'], {w: 128, h: 64, bg: '#d8c8a0', fg: '#2a1a10', size: 44});
  const danger = textTex('danger2', ['メタノール', '失明・死亡のおそれ'], {w: 512, h: 256, bg: '#f4d020', fg: '#1a1a1a', size: 50, border: '#1a1a1a'});
  const wk = warn === undefined ? 0 : sm((f - warn) / 16);
  const fire = 0.7 + 0.3 * Math.sin(f * 0.9) * Math.sin(f * 0.37);
  return (
    <AbsoluteFill>
      <Stage bg="#0c0806" shadows={false} fog={['#120c08', 4, 12]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffd8a0', '#1a0e08', 0.6]} />
        <ambientLight intensity={0.18} />
        <pointLight position={[-1.2, 2.4, 1]} intensity={6} distance={6} color="#ffc890" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12, 12]} />
          <meshStandardMaterial map={woodTex('shedfloor', '#3a2818', [3, 3])} roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.5, -1.4]}>
          <planeGeometry args={[8, 3]} />
          <meshStandardMaterial map={woodTex('shedwall', '#4a3220', [2, 1])} roughness={0.9} />
        </mesh>
        {/* 火と、銅の釜 */}
        <pointLight position={[0, 0.2, 0.3]} intensity={10 * fire} distance={5} color="#ff8a3a" />
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.4, 0.45, 0.24, 16]} />
          <meshStandardMaterial color="#2a2624" roughness={0.9} />
        </mesh>
        {Array.from({length: 8}).map((_, i) => (
          <mesh key={i} position={[Math.cos(i) * 0.15, 0.28 + ((f * 0.05 + i * 0.3) % 0.3), Math.sin(i * 1.3) * 0.15]} scale={[0.06, 0.12, 0.06]}>
            <coneGeometry args={[1, 1, 6]} />
            <meshBasicMaterial color={i % 2 ? '#ff8a2a' : '#ffd24a'} toneMapped={false} transparent opacity={0.8} />
          </mesh>
        ))}
        <mesh geometry={still} position={[0, 0.25, 0]}>
          <meshStandardMaterial color="#b8642a" metalness={0.55} roughness={0.35} emissive="#3a1a08" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[0.45, 1.55, 0]} rotation={[0, 0, -1.1]}>
          <cylinderGeometry args={[0.03, 0.03, 1.0, 8]} />
          <meshStandardMaterial color="#b8642a" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* らせんの冷却管と、したたるしずく */}
        <group position={[0.95, 0.6, 0]}>
          {Array.from({length: 6}).map((_, i) => (
            <mesh key={i} position={[0, 0.6 - i * 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.16, 0.025, 6, 20]} />
              <meshStandardMaterial color="#b8642a" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, -0.04 - ((f * 0.04) % 0.3), 0]} scale={0.02}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#e8eef0" transparent opacity={0.8} />
          </mesh>
        </group>
        {/* ラベルのない瓶（XXX） */}
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i} position={[-0.9 + i * 0.36, 0, 0.6 + (i % 2) * 0.2]}>
            <mesh geometry={jug}>
              <meshPhysicalMaterial color="#d8cfb8" roughness={0.4} clearcoat={0.5} />
            </mesh>
            <mesh position={[0, 0.16, 0.17]}>
              <planeGeometry args={[0.16, 0.08]} />
              <meshStandardMaterial map={mark} />
            </mesh>
          </group>
        ))}
        {/* 警告の札 */}
        {wk > 0 && (
          <mesh position={[-1.5, 1.75, -1.35]} scale={wk}>
            <planeGeometry args={[1.6, 0.8]} />
            <meshBasicMaterial map={danger} toneMapped={false} />
          </mesh>
        )}
      </Stage>
    </AbsoluteFill>
  );
};
export {SANS};
