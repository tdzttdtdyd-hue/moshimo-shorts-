import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit, Pose} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32, fbm3} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';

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
const CASUAL: Outfit[] = [
  {shirt: '#e84a3a', pants: '#2f3e5c'},
  {shirt: '#f2c14e', pants: '#30343f'},
  {shirt: '#5aa36e', pants: '#c8b79a'},
  {shirt: '#4f7fc9', pants: '#e8e0d0'},
  {shirt: '#f4a0b0', pants: '#3a3430'},
  {shirt: '#f4f4f0', pants: '#5a7aa8'},
];

// ---------- カレンダー（壁かけ）：土日に加えて月曜も赤くなる ----------
export const CalendarShot: React.FC<{d: number; redAt: number}> = ({d, redAt}) => {
  const f = useCurrentFrame();
  const k = sm((f - redAt) / 16);
  const keys: CamKey[] = [
    {f: 0, pos: [0, 1.25, 2.6], look: [0, 1.25, 0], fov: 44},
    {f: d, pos: [0.15, 1.27, 2.3], look: [0, 1.27, 0], fov: 42, ease: LIN},
  ];
  const tex = canvasTex(`week_cal_${Math.round(k * 8)}`, 1024, 1024, (g) => {
    g.fillStyle = '#fbf8f2';
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#2a2420';
    g.font = `900 110px ${SANS}`;
    g.textAlign = 'center';
    g.fillText('4月', 512, 140);
    const days = ['月', '火', '水', '木', '金', '土', '日'];
    days.forEach((dd, i) => {
      const x = 80 + i * 144;
      const red = i >= 5 || (i === 0 && k > 0.5);
      g.fillStyle = red ? (i === 0 ? `rgba(220,40,40,${k})` : '#d82a2a') : '#2a2420';
      if (i === 0 && k > 0.5) g.fillStyle = '#d82a2a';
      g.font = `900 64px ${SANS}`;
      g.fillText(dd, x + 10, 250);
    });
    for (let w = 0; w < 5; w++)
      for (let i = 0; i < 7; i++) {
        const n = w * 7 + i + 1;
        if (n > 30) continue;
        const x = 80 + i * 144, y = 360 + w * 140;
        const red = i >= 5 || (i === 0 && k > 0.5);
        if (i === 0 && k > 0) {
          g.fillStyle = `rgba(255,220,220,${k})`;
          g.fillRect(x - 55, y - 70, 130, 120);
        }
        g.fillStyle = red ? '#d82a2a' : '#2a2420';
        g.font = `700 72px ${SANS}`;
        g.fillText(String(n), x + 10, y);
      }
  });
  return (
    <AbsoluteFill>
      <Stage bg="#e8e0d4" shadows>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#fff4e8', '#a89a88', 0.8]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[2, 3, 3]} intensity={1.4} color="#fff0dc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh position={[0, 1.5, -0.02]} receiveShadow>
          <planeGeometry args={[4, 3]} />
          <meshStandardMaterial color="#e8e2d6" roughness={0.9} />
        </mesh>
        {/* カレンダー本体（紙、少しめくれた角、画びょう） */}
        <mesh position={[0, 1.65, 0.01]} castShadow>
          <boxGeometry args={[0.8, 0.8, 0.008]} />
          <meshStandardMaterial map={tex} roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.07, 0.02]}>
          <sphereGeometry args={[0.018, 12, 8]} />
          <meshStandardMaterial color="#d82a2a" metalness={0.4} roughness={0.3} />
        </mesh>
        {/* 赤いペンで月曜に丸をつける（ペン先が動く） */}
        {k > 0 && k < 1 && (
          <mesh position={[-0.34 + 0.02 * Math.cos(f * 0.5), 1.77 - k * 0.5, 0.06]} rotation={[0, 0, 0.6]}>
            <cylinderGeometry args={[0.012, 0.008, 0.18, 10]} />
            <meshStandardMaterial color="#c8202a" />
          </mesh>
        )}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 月曜の朝：がらがらの電車 / 満員電車（車内） ----------
const seatTex = () =>
  canvasTex('week_seat', 128, 64, (g) => {
    g.fillStyle = '#2a5a9a';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x < 128; x += 6) g.fillRect(x, 0, 2, 64);
  }, [6, 1]);
export const TrainCarShot: React.FC<{d: number; crowd: number}> = ({d, crowd}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-8, 1.6, 0.0], look: [6, 1.4, 0], fov: 56},
    {f: d, pos: [-6.5, 1.6, 0.1], look: [6, 1.4, 0.2], fov: 56, ease: LIN},
  ];
  const ppl = useMemo(() => {
    const r = mulberry32(crowd > 0.5 ? 3 : 7);
    const n = Math.round(4 + crowd * 46);
    return Array.from({length: n}).map((_, i) => ({x: -4.5 + r() * 13, z: (r() - 0.5) * 1.6, ry: (r() - 0.5) * 1.2 + (r() < 0.5 ? 0 : Math.PI), o: SUITS[i % SUITS.length], sit: crowd < 0.5 && r() < 0.7}));
  }, [crowd]);
  const sway = Math.sin(f * 0.06) * 0.015;
  return (
    <AbsoluteFill>
      <Stage bg="#d8e0e8" shadows>
        <CameraRig keys={keys} roll={() => sway} />
        <EnvMap intensity={0.6} />
        <hemisphereLight args={['#ffffff', '#8a8a8a', 0.6]} />
        <ambientLight intensity={0.35} />
        {/* 天井の照明 */}
        {Array.from({length: 6}).map((_, i) => (
          <group key={i} position={[-8 + i * 3.2, 2.3, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.4, 0.18]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            <pointLight position={[0, -0.2, 0]} intensity={3} distance={5} color="#f4f8ff" />
          </group>
        ))}
        <directionalLight position={[0, 4, 3]} intensity={0.8} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        {/* 床・天井・窓の壁 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[22, 3]} />
          <meshStandardMaterial color="#8a8680" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[22, 3]} />
          <meshStandardMaterial color="#f0f0ec" />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0, 1.2, s * 1.45]} rotation={[0, s > 0 ? Math.PI : 0, 0]}>
              <planeGeometry args={[22, 2.4]} />
              <meshStandardMaterial color="#e8eaee" roughness={0.5} />
            </mesh>
            {/* 窓（外の景色が流れる） */}
            {Array.from({length: 6}).map((_, i) => (
              <mesh key={i} position={[-8 + i * 3.2, 1.55, s * 1.44]} rotation={[0, s > 0 ? Math.PI : 0, 0]}>
                <planeGeometry args={[1.8, 0.8]} />
                <meshStandardMaterial color="#a8c8e0" emissive={`#${new THREE.Color('#8ab0d0').offsetHSL(0, 0, Math.sin(f * 0.3 + i) * 0.05).getHexString()}`} emissiveIntensity={0.7} />
              </mesh>
            ))}
            {/* ロングシート */}
            <mesh position={[0, 0.45, s * 1.2]} castShadow receiveShadow>
              <boxGeometry args={[20, 0.12, 0.5]} />
              <meshStandardMaterial map={seatTex()} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.72, s * 1.4]}>
              <boxGeometry args={[20, 0.5, 0.08]} />
              <meshStandardMaterial map={seatTex()} roughness={0.9} />
            </mesh>
            {/* つり革の棒とつり革 */}
            <mesh position={[0, 2.1, s * 0.7]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.02, 0.02, 20, 8]} />
              <meshStandardMaterial color="#c8ccd2" metalness={0.9} roughness={0.2} />
            </mesh>
            {Array.from({length: 22}).map((_, i) => (
              <group key={`h${i}`} position={[-9 + i * 0.85, 2.1, s * 0.7]} rotation={[Math.sin(f * 0.06 + i) * 0.08, 0, 0]}>
                <mesh position={[0, -0.14, 0]}>
                  <boxGeometry args={[0.03, 0.25, 0.01]} />
                  <meshStandardMaterial color="#f0f0ec" />
                </mesh>
                <mesh position={[0, -0.3, 0]}>
                  <torusGeometry args={[0.06, 0.012, 6, 16]} />
                  <meshStandardMaterial color="#f0f0ec" />
                </mesh>
              </group>
            ))}
          </group>
        ))}
        {ppl.map((p, i) =>
          p.sit ? (
            <Human key={i} position={[p.x, -0.07, (p.z > 0 ? 1 : -1) * 1.15]} rotation={[0, p.z > 0 ? Math.PI : 0, 0]} outfit={p.o} p={pose({lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKn: 1.5, rKn: 1.5, head: 0.3, lSh: [0.5, 0.1], rSh: [0.6, 0.1], lEl: 1.4, rEl: 1.4})} />
          ) : (
            <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]} outfit={p.o} p={pose({rSh: [2.9, 0.1], rEl: 0.2, head: crowd > 0.5 ? 0.25 : 0, spine: Math.sin(f * 0.06 + i) * 0.03})} />
          ),
        )}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 金曜の夜から 3 連休：行楽地（海辺の観光地）が大混雑 ----------
export const ResortShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [14, 9, 22], look: [0, 0.5, -4], fov: 50},
    {f: d, pos: [6, 8, 24], look: [0, 0.5, -6], fov: 52, ease: LIN},
  ];
  const ppl = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 140}).map((_, i) => ({x: -24 + r() * 48, z: -8 + r() * 18, dir: (r() < 0.5 ? 1 : -1) as 1 | -1, sp: 0.6 + r() * 0.5, o: CASUAL[i % CASUAL.length], kid: i % 7 === 3, umb: r() < 0.12}));
  }, []);
  const sand = canvasTex('week_sand', 256, 256, (g) => {
    g.fillStyle = '#e8d8b0';
    g.fillRect(0, 0, 256, 256);
    const r = mulberry32(2);
    for (let i = 0; i < 2000; i++) {
      const c = 200 + r() * 40;
      g.fillStyle = `rgba(${c},${c - 20},${c - 60},0.5)`;
      g.fillRect(r() * 256, r() * 256, 2, 2);
    }
  }, [20, 10]);
  return (
    <AbsoluteFill>
      <Stage bg="#a8d0f0" shadows fog={['#d0e8f4', 80, 300]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3a8ae8" horizon="#d8eef8" sunDir={[0.4, 0.7, 0.4]} radius={400} />
        <hemisphereLight args={['#e8f4ff', '#c8b890', 0.9]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[30, 50, 30]} intensity={2.6} color="#fff4e0" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        {/* 砂浜と海（波打ちぎわ） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 40]} />
          <meshStandardMaterial map={sand} roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02 + Math.sin(f * 0.05) * 0.02, -60]}>
          <planeGeometry args={[400, 80]} />
          <meshPhysicalMaterial color="#2a8ab8" roughness={0.1} clearcoat={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -20.5 + Math.sin(f * 0.05) * 0.4]}>
          <planeGeometry args={[200, 1.2]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.7} />
        </mesh>
        {/* 海の家と、道路の渋滞 */}
        {[-16, -4, 8].map((x, i) => (
          <group key={i} position={[x, 0, 14]}>
            <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
              <boxGeometry args={[8, 3.2, 4]} />
              <meshStandardMaterial color={['#f4f0e8', '#e8f0f4', '#f8e8d8'][i]} roughness={0.8} />
            </mesh>
            <mesh position={[0, 3.4, -1]} rotation={[0.25, 0, 0]} castShadow>
              <boxGeometry args={[8.6, 0.15, 3]} />
              <meshStandardMaterial color={['#d8282a', '#2a6ac8', '#f0a020'][i]} />
            </mesh>
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 20]} receiveShadow>
          <planeGeometry args={[200, 6]} />
          <meshStandardMaterial color="#4a4c50" roughness={0.85} />
        </mesh>
        {Array.from({length: 20}).map((_, i) => (
          <mesh key={`c${i}`} position={[-40 + i * 4.4, 0.7, 19 + (i % 2) * 1.6]} castShadow>
            <boxGeometry args={[3.6, 1.3, 1.6]} />
            <meshPhysicalMaterial color={['#f4f4f2', '#1a1a1c', '#c8ccd2', '#2a4a8a', '#b8281e'][i % 5]} metalness={0.5} roughness={0.3} clearcoat={1} />
          </mesh>
        ))}
        {/* ビーチパラソル */}
        {Array.from({length: 24}).map((_, i) => {
          const r = mulberry32(i + 50);
          const x = -26 + r() * 52, z = -12 + r() * 14;
          return (
            <group key={`u${i}`} position={[x, 0, z]}>
              <mesh position={[0, 1.1, 0]} castShadow>
                <cylinderGeometry args={[0.03, 0.03, 2.2, 6]} />
                <meshStandardMaterial color="#f4f4f0" />
              </mesh>
              <mesh position={[0, 2.2, 0]} castShadow>
                <coneGeometry args={[1.3, 0.45, 12, 1, true]} />
                <meshStandardMaterial color={['#e84a3a', '#3a8ae8', '#f0c030', '#5ab86a'][i % 4]} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
        {/* 大勢の人 */}
        {ppl.map((p, i) => {
          const w = walkAlong({x: p.z, z0: p.x, dir: p.dir, speed: p.sp, zMin: -26, zMax: 26}, f);
          return <Human key={i} position={[w.pos[2], 0, w.pos[0]]} rotation={[0, p.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} scale={p.kid ? 0.65 : 1} outfit={p.o} p={walkPose(w.phase, 0.8)} />;
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- オチ：3 連休明けの「月曜」がとにかくつらい（ベッドから出られない） ----------
export const BedShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [2.6, 2.2, 3.4], look: [0.1, 0.55, -0.2], fov: 46},
    {f: Math.round(d * 0.55), pos: [1.9, 1.6, 2.2], look: [0.3, 0.6, -0.4], fov: 44, ease: LIN},
    {f: d, pos: [1.5, 1.25, 1.2], look: [0.5, 0.62, -0.6], fov: 42, ease: LIN},
  ];
  // 目覚まし：鳴る（ゆれる）→ 手がのびて止める → また鳴る
  const ring = (f % 90) < 50;
  const shake = ring ? Math.sin(f * 2.2) * 0.06 : 0;
  const reach = sm(((f % 90) - 40) / 10) * (1 - sm(((f % 90) - 60) / 10));
  const clockTex = canvasTex(`week_clock_${Math.floor(f / 30) % 2}`, 256, 128, (g) => {
    g.fillStyle = '#101418';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#ff5a3a';
    g.font = `700 80px ${SANS}`;
    g.textAlign = 'center';
    g.fillText(Math.floor(f / 30) % 2 ? '7:00' : '7 00', 128, 96);
  });
  // 掛け布団：中の人がもぞもぞ動く（体のふくらみが左右に寝返り）、しわ、ベッドの横に垂れる
  const squirm = Math.sin(f * 0.07) * 0.08 + Math.sin(f * 0.023) * 0.06;
  const curl = 0.5 + 0.5 * Math.sin(f * 0.05);
  const duvet = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.5, 1.75, 60, 70);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  {
    const p = duvet.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x0 = (i % 61) / 60 * 1.5 - 0.75;
      const z0 = Math.floor(i / 61) / 70 * 1.75 - 0.875;
      const ax = Math.abs(x0);
      // 横に垂れる部分
      const over = Math.max(0, ax - 0.56);
      const x = over > 0 ? Math.sign(x0) * (0.56 + Math.min(over, 0.05)) : x0;
      let y = 0.52 - Math.min(over * 2.2, 0.28);
      // 体のふくらみ（肩・腰・ひざ）
      const bx = 0.04 + squirm;
      const body =
        Math.exp(-Math.pow((x0 - bx) / 0.24, 2) - Math.pow((z0 + 0.45) / 0.35, 2)) * 0.17 +
        Math.exp(-Math.pow((x0 - bx * 0.6) / 0.22, 2) - Math.pow((z0 - 0.05) / 0.3, 2)) * 0.15 +
        Math.exp(-Math.pow((x0 - bx * 0.3 - 0.08 * curl) / 0.2, 2) - Math.pow((z0 - 0.5 + curl * 0.1) / 0.22, 2)) * (0.1 + curl * 0.05);
      if (over === 0) y += body;
      // しわ
      y += Math.sin(x0 * 22 + z0 * 6) * 0.006 + fbm3(x0 * 5, 0, z0 * 5, 2, 3) * 0.02;
      p.setXYZ(i, x, y, z0 + 0.2);
    }
    p.needsUpdate = true;
    duvet.computeVertexNormals();
  }
  const sheet = canvasTex('week_sheet', 256, 256, (g) => {
    g.fillStyle = '#e8eef8';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,140,180,0.4)';
    g.lineWidth = 3;
    for (let i = -256; i < 512; i += 24) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 256, 256);
      g.stroke();
    }
  });
  return (
    <AbsoluteFill>
      <Stage bg="#5a6a8a" shadows>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#dce6f8', '#5a4a38', 0.85]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-4, 3.2, 0.3]} intensity={1.6} color="#ffe8c0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-bias={-0.0004} />
        {/* 窓（カーテンのすきまの朝の光） */}
        <mesh position={[-2.78, 1.55, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.5, 1.8]} />
          <meshBasicMaterial color="#fff4dc" toneMapped={false} />
        </mesh>
        {/* カーテンのすきまから朝の光 */}
        <spotLight position={[-2.5, 2.4, -0.5]} angle={0.35} penumbra={0.5} intensity={120} distance={8} color="#fff0d0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#a8865a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, -1.3]} receiveShadow>
          <planeGeometry args={[10, 3]} />
          <meshStandardMaterial color="#e8e2d6" roughness={0.9} />
        </mesh>
        <mesh position={[-2.8, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[10, 3]} />
          <meshStandardMaterial color="#e4ded2" roughness={0.9} />
        </mesh>
        {/* カーテン */}
        {[-0.6, 0.6].map((z) => (
          <mesh key={z} position={[-2.75, 1.5, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.9, 2.2, 10, 1]} />
            <meshStandardMaterial color="#3a5a8a" roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {/* ベッド：木の枠・マットレス・ふくらんだ掛け布団（中に人）・まくら */}
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.3, 2.1]} />
          <meshStandardMaterial color="#8a6a48" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.12, 0.18, 2.0]} />
          <meshStandardMaterial color="#f4f4f0" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.75, -1.05]} castShadow>
          <boxGeometry args={[1.2, 0.9, 0.08]} />
          <meshStandardMaterial color="#8a6a48" roughness={0.6} />
        </mesh>
        <mesh position={[0.05, 0.58, -0.78]} scale={[0.4, 0.08, 0.2]} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#f8f8f4" roughness={0.9} />
        </mesh>
        <mesh geometry={duvet} castShadow receiveShadow>
          <meshStandardMaterial color="#c8d2e6" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        {/* 布団から出た頭（髪だけ）と、目覚ましへのびる手 */}
        <mesh position={[0.05, 0.62, -0.7]} scale={[0.11, 0.1, 0.12]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#2a2018" roughness={0.9} />
        </mesh>
        <group position={[0.45, 0.65, -0.55]} rotation={[0, 0, -0.4 - reach * 0.6]}>
          <mesh position={[0.2 + reach * 0.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.04, 0.35 + reach * 0.2, 4, 10]} />
            <meshStandardMaterial color="#e9b99a" roughness={0.7} />
          </mesh>
        </group>
        {/* サイドテーブルと目覚まし時計 */}
        <mesh position={[0.95, 0.3, -0.75]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.6, 0.4]} />
          <meshStandardMaterial color="#6a4a30" roughness={0.6} />
        </mesh>
        <group position={[0.95, 0.68, -0.75]} rotation={[0, -0.5, shake]}>
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.12, 0.08]} />
            <meshStandardMaterial color="#2a2c30" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.041]}>
            <planeGeometry args={[0.17, 0.085]} />
            <meshBasicMaterial map={clockTex} toneMapped={false} />
          </mesh>
          {ring &&
            [-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.16, 0.1, 0]} rotation={[0, 0, s * 0.5]}>
                <torusGeometry args={[0.05, 0.006, 6, 12, Math.PI / 2]} />
                <meshBasicMaterial color="#ffd84a" toneMapped={false} />
              </mesh>
            ))}
        </group>
      </Stage>
    </AbsoluteFill>
  );
};
export type {Pose};
