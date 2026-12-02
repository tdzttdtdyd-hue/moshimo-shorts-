import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, Outfit, pose, walkPose, Pose} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {Buildings, Streets} from '../car/City';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";
const SUITS: Outfit[] = [
  {shirt: '#2a2c34', pants: '#2a2c34'},
  {shirt: '#e8eef5', pants: '#2f3e5c'},
  {shirt: '#3a4458', pants: '#3a4458'},
  {shirt: '#f0ece4', pants: '#4a4a52'},
  {shirt: '#c8d4e4', pants: '#26303d'},
];
const SEATED: Pose = pose({lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKn: -1.5, rKn: -1.5, lSh: [0.9, 0.12], rSh: [0.9, 0.12], lEl: 0.9, rEl: 0.9, spine: 0.08});

// 3D の文字板
const label = (key: string, text: string, o: {w?: number; h?: number; bg?: string; fg?: string; size?: number; font?: string; border?: string} = {}) =>
  canvasTex(`soc_${key}`, o.w ?? 512, o.h ?? 256, (g) => {
    const w = o.w ?? 512, h = o.h ?? 256;
    g.fillStyle = o.bg ?? '#ffffff';
    g.fillRect(0, 0, w, h);
    if (o.border) {
      g.strokeStyle = o.border;
      g.lineWidth = 8;
      g.strokeRect(6, 6, w - 12, h - 12);
    }
    g.fillStyle = o.fg ?? '#1a1a1a';
    g.font = `900 ${o.size ?? 80}px ${o.font ?? SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (o.size ?? 80) * 1.15));
  });

// ---------- オフィス ----------
const carpet = () =>
  canvasTex('soc_carpet', 256, 256, (g) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 ? '#5a6068' : '#646a72';
        g.fillRect(x * 64, y * 64, 64, 64);
      }
    const r = mulberry32(2);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? 40 : 120},${r() < 0.5 ? 44 : 124},${r() < 0.5 ? 50 : 130},0.25)`;
      g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
  }, [12, 12]);
const screenTex = (i: number) =>
  canvasTex(`soc_screen${i % 4}`, 256, 160, (g) => {
    g.fillStyle = '#eef2f6';
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#2a5aa8';
    g.fillRect(0, 0, 256, 18);
    const r = mulberry32(i * 3 + 1);
    if (i % 2) {
      for (let k = 0; k < 7; k++) {
        g.fillStyle = ['#3a8ad8', '#e85a3a', '#5aa86a'][k % 3];
        const h = 20 + r() * 90;
        g.fillRect(24 + k * 30, 140 - h, 18, h);
      }
    } else {
      for (let y = 30; y < 150; y += 12) {
        g.fillStyle = '#9aa4b0';
        g.fillRect(14, y, 60 + r() * 160, 5);
      }
    }
  });
const Chair: React.FC<{p: [number, number, number]; ry: number}> = ({p, ry}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.47, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.5, 0.08, 0.48]} />
      <meshStandardMaterial color="#2a2c32" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.85, -0.23]} rotation={[-0.1, 0, 0]} castShadow>
      <boxGeometry args={[0.46, 0.62, 0.06]} />
      <meshStandardMaterial color="#2a2c32" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.25, 0]}>
      <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
      <meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} />
    </mesh>
    {Array.from({length: 5}).map((_, i) => (
      <mesh key={i} position={[Math.cos((i / 5) * 6.28) * 0.15, 0.05, Math.sin((i / 5) * 6.28) * 0.15]} rotation={[0, -(i / 5) * 6.28, 0]}>
        <boxGeometry args={[0.3, 0.03, 0.04]} />
        <meshStandardMaterial color="#3a3c42" metalness={0.5} />
      </mesh>
    ))}
  </group>
);
// 机 1 つ：天板・脚・仕切り・モニター・キーボード・書類・マグカップ
const Desk: React.FC<{p: [number, number, number]; ry: number; i: number; screen?: number; papers?: number; slip?: THREE.Texture | null}> = ({p, ry, i, screen = 1, papers = 0, slip}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.4, 0.04, 0.75]} />
      <meshStandardMaterial color="#e8e4dc" roughness={0.5} />
    </mesh>
    {[-0.66, 0.66].map((x) => (
      <mesh key={x} position={[x, 0.36, 0]} castShadow>
        <boxGeometry args={[0.04, 0.72, 0.7]} />
        <meshStandardMaterial color="#b8bcc2" metalness={0.4} roughness={0.4} />
      </mesh>
    ))}
    <mesh position={[0, 1.0, -0.39]} castShadow>
      <boxGeometry args={[1.4, 0.56, 0.03]} />
      <meshStandardMaterial color="#8a9aa8" roughness={0.9} />
    </mesh>
    <group position={[0, 0.74, -0.2]}>
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[0.2, 0.02, 0.14]} />
        <meshStandardMaterial color="#2a2c30" />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[0.04, 0.2, 0.03]} />
        <meshStandardMaterial color="#2a2c30" />
      </mesh>
      <mesh position={[0, 0.36, 0]} castShadow>
        <boxGeometry args={[0.6, 0.36, 0.03]} />
        <meshStandardMaterial color="#1a1c20" />
      </mesh>
      <mesh position={[0, 0.36, 0.017]}>
        <planeGeometry args={[0.56, 0.32]} />
        <meshStandardMaterial map={screenTex(i)} emissive="#ffffff" emissiveMap={screenTex(i)} emissiveIntensity={0.9 * screen} color={screen > 0.1 ? '#ffffff' : '#1a1c22'} />
      </mesh>
    </group>
    <mesh position={[slip ? -0.4 : 0, 0.75, 0.1]}>
      <boxGeometry args={[0.44, 0.02, 0.14]} />
      <meshStandardMaterial color="#2a2c30" roughness={0.6} />
    </mesh>
    <mesh position={[slip ? -0.58 : 0.5, 0.79, slip ? -0.12 : 0.12]}>
      <cylinderGeometry args={[0.04, 0.035, 0.1, 14]} />
      <meshStandardMaterial color={['#e8e4dc', '#c84a3a', '#3a6ab8'][i % 3]} roughness={0.4} />
    </mesh>
    {/* 書類の山（残業の量） */}
    {Array.from({length: Math.round(papers)}).map((_, k) => (
      <mesh key={k} position={[-0.42 + (k % 2) * 0.05, 0.76 + k * 0.05, 0.05 + ((k * 7) % 3) * 0.01]} rotation={[0, (k % 3) * 0.06, 0]} castShadow>
        <boxGeometry args={[0.32, 0.045, 0.42]} />
        <meshStandardMaterial color={k % 4 === 0 ? '#e8d8a8' : '#f4f4f0'} roughness={0.9} />
      </mesh>
    ))}
    {/* 給与明細 */}
    {slip && (
      <mesh position={[0.2, 0.745, 0.16]} rotation={[-Math.PI / 2, 0, 0.06]}>
        <planeGeometry args={[0.48, 0.32]} />
        <meshStandardMaterial map={slip} roughness={0.8} />
      </mesh>
    )}
  </group>
);

type OfficeMode = 'pay' | 'night';
export const OfficeShot: React.FC<{d: number; mode: OfficeMode}> = ({d, mode}) => {
  const f = useCurrentFrame();
  const night = mode === 'night';
  const keys: CamKey[] = night
    ? [
        {f: 0, pos: [3.4, 2.4, 4.2], look: [0.2, 1.0, -2.2], fov: 54},
        {f: 230, pos: [3.2, 2.1, 2.6], look: [0.9, 1.0, -1.0], fov: 50, ease: LIN},
        {f: d, pos: [4.0, 2.6, 3.6], look: [0.9, 0.9, -1.0], fov: 52, ease: LIN},
      ]
    : [
        {f: 0, pos: [1.0, 1.5, 0.62], look: [0.9, 0.7, 0.3], fov: 40},
        {f: d, pos: [1.3, 1.9, 1.6], look: [0.6, 0.8, -0.8], fov: 48, ease: LIN},
      ];
  const slip = useMemo(() => label('slip', '給与明細\n全員 同じ額', {w: 512, h: 340, bg: '#fafaf6', fg: '#1a1a2a', size: 70, border: '#2a5aa8'}), []);
  const desks = useMemo(() => {
    const a: {x: number; z: number; ry: number; i: number}[] = [];
    let i = 0;
    for (const row of [0, 1, 2]) for (const col of [-2, -1, 0, 1]) for (const s of [-1, 1]) {
      a.push({x: col * 1.45 + 0.7, z: -row * 3.2 + s * 0.42 - 0.6, ry: s > 0 ? 0 : Math.PI, i: i++});
    }
    return a;
  }, []);
  // 夜：17 時ちょうどに立って帰る → 照明が列ごとに消える
  const leave = (i: number) => sm((f - 10 - (i % 7) * 6) / 20);
  const walkT = (i: number) => Math.max(0, f - 30 - (i % 7) * 6);
  const lightOff = (row: number) => (night ? sm((f - 250 - row * 14) / 6) : 0);
  const clock = night ? '17:00' : '12:00';
  const clockTex = useMemo(() => label('clock' + clock, clock, {w: 256, h: 128, bg: '#1a1c20', fg: '#ff5a3a', size: 96}), [clock]);
  const bubble = useMemo(() => label('bubble', '残業できる人…？', {w: 512, h: 160, bg: '#ffffff', fg: '#1a1a1a', size: 64, border: '#1a1a1a'}), []);
  const bk = night ? sm((f - 130) / 12) * (1 - sm((f - 236) / 10)) : 0;
  const amb = 1 - lightOff(2) * 0.85;
  return (
    <AbsoluteFill>
      <Stage bg={night ? '#1a2238' : '#9cc0e0'} shadows fog={[night ? '#141a28' : '#c8d8e8', 16, 60]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={[night ? '#5a6a9a' : '#e8f0ff', '#5a5650', 0.5 * amb + 0.1]} />
        <ambientLight intensity={0.15 * amb + 0.04} />
        <directionalLight position={[6, 8, 3]} intensity={night ? 0.15 : 1.2} color={night ? '#8a9aff' : '#fff4e0'} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0004} />
        {/* 床・天井（照明パネル）・壁 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial map={carpet()} roughness={0.95} />
        </mesh>
        <mesh position={[0, 3.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial color="#e8e8e4" roughness={0.9} />
        </mesh>
        {[0, 1, 2].map((row) =>
          [-2, 0, 2].map((x) => (
            <group key={`${row}${x}`} position={[x, 2.98, -row * 3.2 - 0.6]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1.2, 0.6]} />
                <meshStandardMaterial color="#ffffff" emissive="#f4f8ff" emissiveIntensity={1.6 * (1 - lightOff(row))} />
              </mesh>
              {lightOff(row) < 1 && <pointLight position={[0, -0.3, 0]} intensity={3.5 * (1 - lightOff(row))} distance={6} color="#f4f8ff" />}
            </group>
          )),
        )}
        {/* 奥の窓（外のビル街） */}
        <mesh position={[0, 1.5, -9]}>
          <planeGeometry args={[24, 3]} />
          <meshStandardMaterial color={night ? '#1a2440' : '#a8c8e8'} emissive={night ? '#0a1020' : '#88a8c8'} emissiveIntensity={0.6} />
        </mesh>
        {Array.from({length: 12}).map((_, i) => (
          <mesh key={`w${i}`} position={[-11 + i * 2, 1.5, -8.95]}>
            <boxGeometry args={[0.08, 3, 0.08]} />
            <meshStandardMaterial color="#5a5e66" metalness={0.5} />
          </mesh>
        ))}
        <group position={[0, -10, -40]}>
          <Buildings seed={7} />
        </group>
        {/* 横の壁：時計とホワイトボード */}
        <mesh position={[-6, 1.5, -3]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[14, 3]} />
          <meshStandardMaterial color="#e4e2dc" roughness={0.9} />
        </mesh>
        <mesh position={[-5.98, 2.4, -1.5]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.8, 0.4]} />
          <meshStandardMaterial map={clockTex} emissive="#ffffff" emissiveMap={clockTex} emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[-5.97, 1.45, -4]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.4, 1.2]} />
          <meshStandardMaterial color="#f8f8f4" roughness={0.3} />
        </mesh>
        {/* 観葉植物 */}
        {[[-5.3, 1], [5.3, -7]].map(([x, z], i) => (
          <group key={`pl${i}`} position={[x, 0, z]}>
            <mesh position={[0, 0.25, 0]} castShadow>
              <cylinderGeometry args={[0.22, 0.18, 0.5, 16]} />
              <meshStandardMaterial color="#f0ece4" />
            </mesh>
            {Array.from({length: 7}).map((_, k) => (
              <mesh key={k} position={[Math.cos(k) * 0.2, 0.9 + (k % 3) * 0.2, Math.sin(k) * 0.2]} rotation={[Math.cos(k) * 0.5, k, Math.sin(k) * 0.5]} scale={[0.12, 0.45, 0.04]} castShadow>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color="#3a7a3a" roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
        {desks.map((d0) => {
          const isLast = night && d0.i === 4;
          return (
            <group key={d0.i}>
              <Desk p={[d0.x, 0, d0.z]} ry={d0.ry} i={d0.i} screen={night ? (isLast ? 1 : 1 - leave(d0.i)) : 1} papers={isLast ? 14 : d0.i % 3} slip={mode === 'pay' ? slip : null} />
              <Chair p={[d0.x, 0, d0.z + (d0.ry === 0 ? 0.65 : -0.65)]} ry={d0.ry === 0 ? Math.PI : 0} />
            </group>
          );
        })}
        {/* 働く人：昼はすわって仕事。夜は立ち上がって出口（右手前）へ */}
        {desks.slice(0, 20).filter((d0) => night || d0.i !== 5).map((d0) => {
          const zc = d0.z + (d0.ry === 0 ? 0.62 : -0.62);
          const face = d0.ry === 0 ? Math.PI : 0;
          if (!night) {
            return <Human key={`h${d0.i}`} position={[d0.x, -0.47, zc]} rotation={[0, face, 0]} outfit={SUITS[d0.i % SUITS.length]} p={{...SEATED, rSh: [0.9 + Math.sin(f * 0.4 + d0.i) * 0.05, 0.12], head: Math.sin(f * 0.03 + d0.i) * 0.08}} />;
          }
          const lk = leave(d0.i);
          const wt = walkT(d0.i);
          if (wt <= 0) {
            return <Human key={`h${d0.i}`} position={[d0.x, -0.47 * (1 - lk), zc]} rotation={[0, face, 0]} outfit={SUITS[d0.i % SUITS.length]} p={lk < 0.5 ? SEATED : pose({})} />;
          }
          const {pos, phase} = walkAlong({x: d0.x < 1 ? -3.2 : 4.6, z0: zc, dir: 1, speed: 2.2, zMin: -20, zMax: 40}, wt);
          if (pos[2] > 5) return null;
          return <Human key={`h${d0.i}`} position={[pos[0] + Math.min(1, wt / 20) * 0, 0, pos[2]]} rotation={[0, 0, 0]} outfit={SUITS[d0.i % SUITS.length]} p={walkPose(phase)} />;
        })}
        {/* 夜：書類の山の前で、上司が声をかける */}
        {night && (
          <>
            <Human position={[1.9, 0, -0.1]} rotation={[0, -2.3, 0]} outfit={{shirt: '#e8eef5', pants: '#2a2c34', hair: '#8a8a8a'}} p={pose({rSh: [0.9 + bk * 0.5, 0.25], rEl: 0.8, lSh: [0.5, 0.1], lEl: 0.9, head: -0.1})} />
            {bk > 0 && (
              <mesh position={[1.45, 2.0, 0.45]} rotation={[0, 0.6, 0]} scale={bk}>
                <planeGeometry args={[0.9, 0.28]} />
                <meshBasicMaterial map={bubble} toneMapped={false} />
              </mesh>
            )}
            {/* 1 つだけ残るデスクライト */}
            <pointLight position={[1.0, 1.3, -0.8]} intensity={2.5} distance={3} color="#ffe0b0" />
          </>
        )}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- いいところ：病院と学校（国が支える） ----------
const schoolTex = () =>
  canvasTex('soc_school2', 512, 512, (g) => {
    g.fillStyle = '#ece6da';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(4);
    for (let fl = 0; fl < 3; fl++) {
      const y0 = 40 + fl * 160;
      // 窓（カーテン・窓枠）
      for (let x = 12; x < 512; x += 64) {
        g.fillStyle = '#4a5a6a';
        g.fillRect(x, y0, 54, 84);
        g.fillStyle = '#a8c4d8';
        g.fillRect(x + 3, y0 + 3, 23, 78);
        g.fillRect(x + 28, y0 + 3, 23, 78);
        g.fillStyle = r() < 0.5 ? '#f4f0e4' : '#e8dcc0';
        g.fillRect(x + 3, y0 + 3, 10 + r() * 12, 78);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(x + 5, y0 + 6, 4, 70);
      }
      // ひさし（帯）
      g.fillStyle = '#c8c0b2';
      g.fillRect(0, y0 + 96, 512, 14);
      g.fillStyle = 'rgba(0,0,0,0.15)';
      g.fillRect(0, y0 + 110, 512, 8);
    }
  });
const School: React.FC<{f: number}> = ({f}) => {
  const tex = schoolTex();
  const plate = useMemo(() => label('schoolplate', 'みらい小学校', {w: 512, h: 128, bg: '#3a3430', fg: '#f4ead0', size: 70}), []);
  const fence = canvasTex('soc_fence', 128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = '#2a6a4a';
    g.lineWidth = 3;
    for (let i = -128; i < 256; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 128, 128);
      g.moveTo(i + 128, 0);
      g.lineTo(i, 128);
      g.stroke();
    }
  }, [20, 1]);
  const ang = (f / 30) * 0.01;
  return (
    <group position={[10, 0, -22]}>
      {/* 校舎：3 階建て、帯のようなひさし、屋上のフェンス */}
      <mesh position={[0, 6, 0]} castShadow receiveShadow>
        <boxGeometry args={[30, 12, 9]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      {[3.8, 7.8, 11.8].map((y) => (
        <mesh key={y} position={[0, y - 1.2, 4.9]} castShadow>
          <boxGeometry args={[30.4, 0.18, 0.9]} />
          <meshStandardMaterial color="#d8d2c6" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 12.6, 4.4]}>
        <planeGeometry args={[30, 1.2]} />
        <meshStandardMaterial map={fence} transparent alphaTest={0.3} side={THREE.DoubleSide} />
      </mesh>
      {/* 時計台 */}
      <mesh position={[0, 13.6, 0]} castShadow>
        <boxGeometry args={[5, 3.2, 6]} />
        <meshStandardMaterial color="#ece6da" roughness={0.85} />
      </mesh>
      <mesh position={[0, 13.7, 3.02]}>
        <circleGeometry args={[1.15, 40]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 13.7, 3.01]}>
        <ringGeometry args={[1.15, 1.3, 40]} />
        <meshStandardMaterial color="#3a3430" />
      </mesh>
      {[ang * 12, ang].map((a, i) => (
        <mesh key={i} position={[Math.sin(-a + 1.1) * (i ? 0.38 : 0.5), 13.7 + Math.cos(-a + 1.1) * (i ? 0.38 : 0.5), 3.05]} rotation={[0, 0, a - 1.1]}>
          <boxGeometry args={[0.07, i ? 0.8 : 1.0, 0.02]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
      ))}
      {/* 校庭（土）・フェンス・サッカーゴール・遊ぶ子ども */}
      <mesh position={[0, 0.02, 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 18]} />
        <meshStandardMaterial color="#b89a72" roughness={1} />
      </mesh>
      <mesh position={[0, 0.9, 23]}>
        <planeGeometry args={[30, 1.8]} />
        <meshStandardMaterial map={fence} transparent alphaTest={0.3} side={THREE.DoubleSide} />
      </mesh>
      {[-12, 12].map((x) => (
        <group key={x} position={[x, 0, 14]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          {[-1.8, 1.8].map((z) => (
            <mesh key={z} position={[z, 1.1, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
              <meshStandardMaterial color="#f4f4f0" />
            </mesh>
          ))}
          <mesh position={[0, 2.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 3.6, 8]} />
            <meshStandardMaterial color="#f4f4f0" />
          </mesh>
        </group>
      ))}
      {Array.from({length: 12}).map((_, i) => {
        const a = f * 0.03 + i * 0.52;
        const rr = 4 + (i % 3) * 2;
        const x = Math.cos(a) * rr, z = 14 + Math.sin(a) * rr * 0.5;
        return <Human key={i} position={[x, 0.02, z]} rotation={[0, -a, 0]} scale={0.66} outfit={{shirt: ['#f4f4f0', '#e84a3a', '#3a6ab8', '#f0c040'][i % 4], pants: '#2a3a5a'}} p={walkPose(f * 0.35 + i, 1.2)} />;
      })}
      {/* ボール */}
      <mesh position={[Math.cos(f * 0.05) * 3, 0.15 + Math.abs(Math.sin(f * 0.2)) * 0.5, 14 + Math.sin(f * 0.05) * 2]} castShadow>
        <sphereGeometry args={[0.15, 16, 12]} />
        <meshStandardMaterial color="#f4f4f0" />
      </mesh>
      {/* 校門と名札 */}
      {[-3, 3].map((x) => (
        <mesh key={x} position={[x, 1.1, 23.2]} castShadow>
          <boxGeometry args={[0.7, 2.2, 0.7]} />
          <meshStandardMaterial color="#c8c2b8" roughness={1} />
        </mesh>
      ))}
      <mesh position={[3, 1.5, 23.56]}>
        <planeGeometry args={[0.6, 1.5]} />
        <meshStandardMaterial map={useMemo(() => label('schoolplate_v', 'みらい小学校', {w: 128, h: 512, bg: '#e8e2d4', fg: '#2a2420', size: 52}), [])} />
      </mesh>
      <mesh position={[0, 2.9, 23.5]}>
        <planeGeometry args={[2.6, 0.65]} />
        <meshStandardMaterial map={plate} />
      </mesh>
      {/* 桜（花びらが舞う） */}
      {[-13, -16, 13, 16].map((x, i) => (
        <group key={i} position={[x, 0, 22]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.24, 3.2, 8]} />
            <meshStandardMaterial color="#5a4030" />
          </mesh>
          {Array.from({length: 7}).map((_, k) => (
            <mesh key={k} position={[Math.cos(k) * 1.1, 3.6 + (k % 2) * 0.7, Math.sin(k) * 1.1]} castShadow>
              <icosahedronGeometry args={[1.1, 1]} />
              <meshStandardMaterial color={k % 2 ? '#f4c8d4' : '#f8d8e0'} roughness={0.9} flatShading />
            </mesh>
          ))}
          {Array.from({length: 10}).map((_, k) => {
            const t = ((f * 0.01 + k / 10) % 1);
            return (
              <mesh key={`p${k}`} position={[Math.cos(k * 2) * 1.5 + t * 2, 4 - t * 4, Math.sin(k) * 1.5 + t]} rotation={[t * 6, k, t * 4]}>
                <planeGeometry args={[0.08, 0.06]} />
                <meshStandardMaterial color="#f8d0dc" side={THREE.DoubleSide} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};
const Clinic: React.FC = () => {
  const sign = useMemo(() => label('clinic2', '市民病院', {w: 512, h: 160, bg: '#ffffff', fg: '#2a6a4a', size: 96}), []);
  const glass = canvasTex('soc_clinicglass', 256, 256, (g) => {
    g.fillStyle = '#e8eef2';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32)
      for (let x = 0; x < 256; x += 32) {
        g.fillStyle = '#7a9ab0';
        g.fillRect(x + 3, y + 4, 26, 20);
        g.fillStyle = 'rgba(255,255,255,0.3)';
        g.fillRect(x + 4, y + 5, 6, 18);
      }
  }, [3, 3]);
  return (
    <group position={[-17, 0, -8]} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 8, 0]} castShadow receiveShadow>
        <boxGeometry args={[20, 16, 10]} />
        <meshStandardMaterial map={glass} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* 緑の十字（光る） */}
      <group position={[7, 13.5, 5.1]}>
        <mesh>
          <boxGeometry args={[0.6, 1.8, 0.1]} />
          <meshStandardMaterial color="#3ab86a" emissive="#3ab86a" emissiveIntensity={1.2} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.8, 0.6, 0.1]} />
          <meshStandardMaterial color="#3ab86a" emissive="#3ab86a" emissiveIntensity={1.2} />
        </mesh>
      </group>
      <mesh position={[-2, 14, 5.06]}>
        <planeGeometry args={[6, 1.9]} />
        <meshStandardMaterial map={sign} />
      </mesh>
      {/* 入口：ガラスの自動ドアと大きなひさし、ベンチ */}
      <mesh position={[0, 1.4, 5.02]}>
        <planeGeometry args={[4, 2.8]} />
        <meshPhysicalMaterial color="#b8d0e0" roughness={0.05} metalness={0.3} />
      </mesh>
      <mesh position={[0, 3.2, 7]} castShadow>
        <boxGeometry args={[7, 0.25, 4]} />
        <meshStandardMaterial color="#f4f4f0" />
      </mesh>
      {[-3.2, 3.2].map((x) => (
        <mesh key={x} position={[x, 1.55, 8.8]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 3.1, 12]} />
          <meshStandardMaterial color="#d8d8d4" metalness={0.3} />
        </mesh>
      ))}
      {[-5.5, 5.5].map((x) => (
        <mesh key={`b${x}`} position={[x, 0.45, 7.5]} castShadow>
          <boxGeometry args={[2, 0.1, 0.5]} />
          <meshStandardMaterial color="#8a6a4a" />
        </mesh>
      ))}
    </group>
  );
};
export const PublicShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-3, 1.8, 10], look: [-14, 4, -6], fov: 54},
    {f: Math.round(d * 0.5), pos: [0, 2.0, 10], look: [-2, 3.5, -12], fov: 54, ease: LIN},
    {f: d, pos: [4, 2.4, 10], look: [10, 4.5, -18], fov: 54, ease: LIN},
  ];
  const kids = useMemo(() => Array.from({length: 14}).map((_, i) => ({x: 7 + (i % 4) * 0.8, z0: 8 + Math.floor(i / 4) * 1.3, c: ['#e84a3a', '#3a6ab8', '#f0c040', '#5aa36e'][i % 4]})), []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 60, 220]}>
        <CameraRig keys={keys} />
        <SkyDome top="#4a88d8" horizon="#e0ecf4" sunDir={[0.5, 0.6, 0.4]} radius={300} />
        <hemisphereLight args={['#e8f0ff', '#8a8070', 0.8]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[30, 40, 25]} intensity={2.4} color="#fff2dc" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-35} shadow-camera-right={35} shadow-camera-top={35} shadow-camera-bottom={-35} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color="#9a958c" roughness={1} />
        </mesh>
        {/* 学校と病院の前の道（車道・歩道・横断歩道） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 6]} receiveShadow>
          <planeGeometry args={[120, 7]} />
          <meshStandardMaterial color="#4a4c50" roughness={0.85} />
        </mesh>
        {[2.0, 10.0].map((z) => (
          <mesh key={z} position={[0, 0.09, z]} receiveShadow>
            <boxGeometry args={[120, 0.18, 2]} />
            <meshStandardMaterial color="#c8c2b8" roughness={0.9} />
          </mesh>
        ))}
        {Array.from({length: 8}).map((_, i) => (
          <mesh key={`cw${i}`} position={[6.5 + i * 0.9 - 3.2, 0.02, 6]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.45, 6.5]} />
            <meshStandardMaterial color="#f0eee6" />
          </mesh>
        ))}
        {/* 遠くのビル街 */}
        {Array.from({length: 14}).map((_, i) => {
          const r = mulberry32(i + 30);
          const h = 18 + r() * 40;
          return (
            <mesh key={`tw${i}`} position={[-60 + i * 9, h / 2, -70 - r() * 30]} castShadow>
              <boxGeometry args={[7 + r() * 4, h, 8]} />
              <meshStandardMaterial color={['#b8c0cc', '#9aa8b8', '#c8c4bc'][i % 3]} roughness={0.6} metalness={0.2} />
            </mesh>
          );
        })}
        <School f={f} />
        <Clinic />
        {/* 学校へ歩く子ども（ランドセル）と、旗を持つ見守りの人 */}
        {kids.map((k, i) => {
          const {pos, phase} = walkAlong({x: k.x, z0: k.z0, dir: -1, speed: 1.0, zMin: -2, zMax: 14}, f + i * 7);
          return (
            <group key={i} position={[pos[0], 0.18, pos[2]]} rotation={[0, Math.PI, 0]} scale={0.68}>
              <Human outfit={{shirt: k.c, pants: '#2a2c34'}} p={walkPose(phase)} />
              <mesh position={[0, 1.25, -0.22]} castShadow>
                <boxGeometry args={[0.36, 0.42, 0.2]} />
                <meshPhysicalMaterial color={i % 2 ? '#1a1a1e' : '#c8202a'} roughness={0.3} clearcoat={1} />
              </mesh>
              <mesh position={[0, 1.95, 0]} castShadow>
                <sphereGeometry args={[0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#f0d040" />
              </mesh>
            </group>
          );
        })}
        <Human position={[5.5, 0.18, 7.5]} rotation={[0, 0.6, 0]} outfit={{shirt: '#f0e040', pants: '#3a3a40'}} p={pose({rSh: [2.6, 0.2], rEl: 0.2})} rHand={<mesh position={[0, -0.3, 0.2]}><planeGeometry args={[0.4, 0.3]} /><meshStandardMaterial color="#f0c020" side={THREE.DoubleSide} /></mesh>} />
        {/* 病院へ入る人・出てくる人 */}
        {[0, 1, 2, 3].map((i) => {
          const {pos, phase} = walkAlong({x: -8 - (i % 2) * 1.2, z0: 10 - i * 3, dir: i % 2 ? 1 : -1, speed: 0.8, zMin: -12, zMax: 12}, f);
          return <Human key={`c${i}`} position={[pos[0], 0.18, pos[2]]} rotation={[0, i % 2 ? 0 : Math.PI, 0]} outfit={[{shirt: '#e8eef5', pants: '#2f3e5c'}, {shirt: '#9cab8a', pants: '#3a3430'}, {shirt: '#d8c8b8', pants: '#5a4a3a'}, {shirt: '#c94f4f', pants: '#3b3b44'}][i] as Outfit} p={walkPose(phase)} />;
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 気になるところ：コンビニのおにぎりは 1 種類、レジに行列 ----------
const Onigiri: React.FC<{p: [number, number, number]}> = ({p}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.055, 0);
    s.lineTo(0.055, 0);
    s.quadraticCurveTo(0.065, 0.012, 0.01, 0.09);
    s.quadraticCurveTo(0, 0.1, -0.01, 0.09);
    s.quadraticCurveTo(-0.065, 0.012, -0.055, 0);
    return new THREE.ExtrudeGeometry(s, {depth: 0.035, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2});
  }, []);
  return (
    <group position={p} rotation={[-0.25, 0, 0]}>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial color="#f8f8f4" roughness={0.3} clearcoat={0.8} transparent opacity={0.95} />
      </mesh>
      <mesh position={[0, 0.02, 0.043]}>
        <planeGeometry args={[0.05, 0.04]} />
        <meshStandardMaterial color="#1a2a1a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.062, 0.042]}>
        <planeGeometry args={[0.05, 0.016]} />
        <meshStandardMaterial color="#c8281e" />
      </mesh>
    </group>
  );
};
// ゴンドラ（両面の棚）。items: 段ごとに並べるもの
const Gondola: React.FC<{p: [number, number, number]; ry?: number; fill: (y: number, side: number) => React.ReactNode}> = ({p, ry = 0, fill}) => {
  const rows = [0.45, 0.8, 1.15, 1.5];
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.7, 1.8, 0.05]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.08, 0]} castShadow>
        <boxGeometry args={[3.7, 0.16, 1.1]} />
        <meshStandardMaterial color="#d8dce0" />
      </mesh>
      {[-1, 1].map((side) =>
        rows.map((y) => (
          <group key={`${side}${y}`}>
            <mesh position={[0, y, side * 0.28]} castShadow receiveShadow>
              <boxGeometry args={[3.7, 0.025, 0.55]} />
              <meshStandardMaterial color="#e8e8ea" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[0, y - 0.03, side * 0.56]}>
              <boxGeometry args={[3.7, 0.05, 0.01]} />
              <meshStandardMaterial color="#d8dce0" />
            </mesh>
            <group position={[0, y + 0.015, side * 0.3]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
              {fill(y, side)}
            </group>
          </group>
        )),
      )}
      {[-1.87, 1.87].map((x) => (
        <mesh key={x} position={[x, 0.9, 0]} castShadow>
          <boxGeometry args={[0.04, 1.8, 1.12]} />
          <meshStandardMaterial color="#d8dce0" metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
};
export const KonbiniShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.3, 1.3, 0.75], look: [-0.2, 1.0, -0.6], fov: 46},
    {f: Math.round(d * 0.45), pos: [0.9, 1.8, 3.2], look: [-0.2, 1.0, -1.5], fov: 52, ease: LIN},
    {f: d, pos: [5.2, 2.3, 6.5], look: [0, 1.1, -2.5], fov: 56, ease: LIN},
  ];
  const tag = useMemo(() => label('tag', 'おにぎり（1種類）', {w: 512, h: 96, bg: '#f8e848', fg: '#1a1a1a', size: 52}), []);
  const tagB = useMemo(() => label('tagb', 'パン（1種類）', {w: 512, h: 96, bg: '#f8e848', fg: '#1a1a1a', size: 52}), []);
  const tiles = canvasTex('soc_konbinifloor', 256, 256, (g) => {
    g.fillStyle = '#e8e6e0';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#c8c4bc';
    g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
  }, [12, 12]);
  const staff: Outfit = {shirt: '#3a8ac8', pants: '#2a2c34', hair: '#1a1410'};
  const queue = useMemo(() => Array.from({length: 9}).map((_, i) => ({x: 2.4 - Math.max(0, i - 4) * 0.0, z: 0.9 + i * 0.72, o: SUITS[i % SUITS.length]})), []);
  return (
    <AbsoluteFill>
      <Stage bg="#f0f0ec" shadows fog={['#e8ecf0', 12, 34]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffffff', '#c8c4bc', 0.8]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[2, 5, 3]} intensity={1.0} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial map={tiles} roughness={0.25} metalness={0.05} />
        </mesh>
        <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial color="#f4f4f0" />
        </mesh>
        {[-3, -1, 1, 3, 5].map((z) =>
          [-2, 1.5].map((x) => (
            <mesh key={`${z}${x}`} position={[x, 2.78, z]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.2, 0.18]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          )),
        )}
        <pointLight position={[-1, 2.4, 0]} intensity={6} distance={10} color="#ffffff" />
        <pointLight position={[2, 2.4, 3]} intensity={5} distance={10} color="#ffffff" />
        {/* おにぎりの棚（手前の面だけに、同じおにぎりがずらり） */}
        <Gondola
          p={[0, 0, -1]}
          fill={(y, side) =>
            side > 0 && (y === 0.8 || y === 1.15) ? (
              <>
                {Array.from({length: 24}).map((_, i) => <Onigiri key={i} p={[-1.68 + i * 0.146, 0, -0.18]} />)}
              </>
            ) : null
          }
        />
        {[0.8, 1.15].map((y) => (
          <mesh key={`t${y}`} position={[0, y - 0.03, -0.43]}>
            <planeGeometry args={[0.8, 0.05]} />
            <meshStandardMaterial map={tag} />
          </mesh>
        ))}
        {/* となりの棚：パンも 1 種類だけ、ほかはからっぽ */}
        <Gondola
          p={[-0.4, 0, -3.4]}
          fill={(y, side) =>
            side > 0 && y === 1.15 ? (
              <>
                {Array.from({length: 14}).map((_, i) => (
                  <mesh key={i} position={[-1.6 + i * 0.24, 0.06, -0.15]} scale={[0.1, 0.06, 0.08]} castShadow>
                    <sphereGeometry args={[1, 14, 10]} />
                    <meshStandardMaterial color="#d8a060" roughness={0.6} />
                  </mesh>
                ))}
              </>
            ) : null
          }
        />
        <mesh position={[-0.4, 1.12, -2.83]}>
          <planeGeometry args={[0.8, 0.05]} />
          <meshStandardMaterial map={tagB} />
        </mesh>
        {/* 奥の冷蔵ケース（光る棚に、同じお茶だけ） */}
        <group position={[-1, 0, -6]}>
          <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[6, 2.2, 0.8]} />
            <meshStandardMaterial color="#d8dce0" metalness={0.4} roughness={0.4} />
          </mesh>
          {[0.5, 0.95, 1.4, 1.85].map((y) => (
            <group key={y}>
              <mesh position={[0, y, 0.25]}>
                <boxGeometry args={[5.8, 0.02, 0.5]} />
                <meshStandardMaterial color="#ffffff" emissive="#e8f4ff" emissiveIntensity={0.6} />
              </mesh>
              {y === 0.95 &&
                Array.from({length: 26}).map((_, i) => (
                  <mesh key={i} position={[-2.7 + i * 0.21, y + 0.12, 0.3]} castShadow>
                    <cylinderGeometry args={[0.035, 0.035, 0.22, 12]} />
                    <meshPhysicalMaterial color="#5a9a4a" roughness={0.1} clearcoat={1} transparent opacity={0.85} />
                  </mesh>
                ))}
            </group>
          ))}
          <mesh position={[0, 1.1, 0.41]}>
            <planeGeometry args={[6, 2.2]} />
            <meshPhysicalMaterial color="#e8f4ff" roughness={0.02} transparent opacity={0.15} />
          </mesh>
          {Array.from({length: 7}).map((_, i) => (
            <mesh key={`fr${i}`} position={[-3 + i, 1.1, 0.42]}>
              <boxGeometry args={[0.05, 2.2, 0.04]} />
              <meshStandardMaterial color="#8a8e96" metalness={0.5} />
            </mesh>
          ))}
        </group>
        {/* 入口の窓（外の街） */}
        <mesh position={[5.5, 1.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[14, 2.8]} />
          <meshStandardMaterial color="#b8d0e4" emissive="#a8c8e0" emissiveIntensity={0.6} />
        </mesh>
        {/* レジ：カウンター・レジ・店員 */}
        <group position={[3.4, 0, -1.2]}>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 1.0, 3.0]} />
            <meshStandardMaterial color="#e8ecef" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.15, 0.4]} castShadow>
            <boxGeometry args={[0.35, 0.3, 0.4]} />
            <meshStandardMaterial color="#2a2c30" />
          </mesh>
          <mesh position={[-0.18, 1.2, 0.4]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.3, 0.2]} />
            <meshStandardMaterial color="#7ac8ff" emissive="#7ac8ff" emissiveIntensity={0.8} />
          </mesh>
          <Human position={[0.9, 0, 0.4]} rotation={[0, -Math.PI / 2, 0]} outfit={staff} p={pose({lSh: [0.8, 0.1], rSh: [0.8 + Math.sin(f * 0.3) * 0.1, 0.1], lEl: 0.6, rEl: 0.6})} />
        </group>
        {/* レジに並ぶ人（おにぎりのかごを持って） */}
        {queue.map((q, i) => (
          <Human key={i} position={[q.x, 0, q.z]} rotation={[0, Math.PI, 0]} outfit={q.o} p={pose({head: Math.sin(f * 0.04 + i) * 0.1, lSh: [0.2, 0.1], rSh: [0.6, 0.1], rEl: 1.2})} rHand={<mesh position={[0, -0.12, 0]}><boxGeometry args={[0.3, 0.18, 0.2]} /><meshStandardMaterial color="#3a6ab8" /></mesh>} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

export {Streets};
