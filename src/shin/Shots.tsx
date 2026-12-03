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
import {Train, RAIL, TRACK_Z} from '../ai/Shinkansen';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";
const OUTS: Outfit[] = [
  {shirt: '#2a2c34', pants: '#2a2c34'},
  {shirt: '#e8eef5', pants: '#2f3e5c'},
  {shirt: '#3a4458', pants: '#3a4458'},
  {shirt: '#c8b8a0', pants: '#3a3430'},
  {shirt: '#c94f4f', pants: '#3b3b44'},
  {shirt: '#4f7fc9', pants: '#c8b79a'},
];

// 発車案内（LED の電光掲示板）。stop=1 で「運転見合わせ」が点滅
const boardTex = (stop: boolean, blink: boolean) =>
  canvasTex(`shin_board_${stop}_${blink}`, 1024, 384, (g) => {
    g.fillStyle = '#0a0c10';
    g.fillRect(0, 0, 1024, 384);
    g.font = `900 52px ${SANS}`;
    g.textBaseline = 'middle';
    const rows = [
      ['のぞみ 21号', '新大阪', '9:30', '14'],
      ['ひかり 641号', '名古屋', '9:33', '15'],
      ['こだま 711号', '静岡', '9:40', '16'],
    ];
    rows.forEach((r, i) => {
      const y = 80 + i * 110;
      g.fillStyle = '#ffa020';
      g.fillText(r[0], 30, y);
      g.fillStyle = '#7aff8a';
      g.fillText(r[1], 380, y);
      g.fillStyle = '#ffffff';
      g.fillText(r[2], 620, y);
      if (stop && blink) {
        g.fillStyle = '#ff3a2a';
        g.fillText('運転見合わせ', 750, y);
      } else if (!stop) {
        g.fillStyle = '#ffffff';
        g.fillText(r[3] + '番線', 800, y);
      }
    });
  });

// ---------- 1. 東京駅の新幹線ホーム：止まった列車、案内板、立ちつくす人 ----------
export const PlatformShot: React.FC<{d: number; stopAt?: number}> = ({d, stopAt = 0}) => {
  const f = useCurrentFrame();
  const stop = f >= stopAt;
  const blink = Math.floor(f / 14) % 2 === 0;
  const keys: CamKey[] = [
    {f: 0, pos: [-14, 1.65, 4.5], look: [6, 1.9, -1.5], fov: 54},
    {f: d, pos: [-9, 1.75, 4.0], look: [8, 1.8, -1.8], fov: 52, ease: LIN},
  ];
  // ホームの高さ 1.25、線路は z = -3.2 と z = +6.2（ホームの両側）
  const PY = 1.25;
  const board = boardTex(stop, blink);
  const crowd = useMemo(() => {
    const r = mulberry32(7);
    return Array.from({length: 40}).map((_, i) => ({x: -30 + r() * 60, z: -1.6 + r() * 6.2, ry: r() * 6, o: OUTS[i % OUTS.length], suit: r() < 0.6, look: r()}));
  }, []);
  const floor = canvasTex('shin_floor', 256, 256, (g) => {
    g.fillStyle = '#d8d4cc';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#c0bcb4';
    g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
  }, [40, 4]);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d4e0" shadows fog={['#d0dae4', 40, 160]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.5} />
        <SkyDome top="#6a9ad8" horizon="#e8eef4" radius={300} />
        <hemisphereLight args={['#f0f4ff', '#8a8680', 0.8]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[30, 40, 20]} intensity={1.6} color="#fff4e0" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        {/* 線路の敷地（バラストとレール） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[300, 60]} />
          <meshStandardMaterial color="#6a6864" roughness={1} />
        </mesh>
        {[-3.2, 6.2].map((z) =>
          [-0.72, 0.72].map((dz) => (
            <mesh key={`${z}${dz}`} position={[0, 0.15, z + dz]}>
              <boxGeometry args={[300, 0.15, 0.08]} />
              <meshStandardMaterial color="#9a9ca0" metalness={0.8} roughness={0.3} />
            </mesh>
          )),
        )}
        {/* ホーム：床・白線と点字ブロック・柱・屋根 */}
        <mesh position={[0, PY / 2, 1.5]} castShadow receiveShadow>
          <boxGeometry args={[120, PY, 6.4]} />
          <meshStandardMaterial map={floor} roughness={0.7} />
        </mesh>
        {[-1.55, 4.55].map((z) => (
          <group key={z}>
            <mesh position={[0, PY + 0.005, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[120, 0.3]} />
              <meshStandardMaterial color="#e8c030" roughness={0.8} />
            </mesh>
          </group>
        ))}
        {/* ホームドア（腰の高さの柵） */}
        {Array.from({length: 24}).map((_, i) => (
          <mesh key={`door${i}`} position={[-55 + i * 5, PY + 0.65, -1.75]} castShadow>
            <boxGeometry args={[3.2, 1.3, 0.12]} />
            <meshStandardMaterial color="#f0f0ec" roughness={0.4} />
          </mesh>
        ))}
        {Array.from({length: 12}).map((_, i) => (
          <group key={`col${i}`} position={[-50 + i * 10, 0, 1.5]}>
            <mesh position={[0, PY + 2.6, 0]} castShadow>
              <boxGeometry args={[0.4, 5.2, 0.4]} />
              <meshStandardMaterial color="#e8e8e4" roughness={0.6} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, PY + 5.3, 1.5]} castShadow>
          <boxGeometry args={[120, 0.3, 9]} />
          <meshStandardMaterial color="#e4e4e0" roughness={0.7} />
        </mesh>
        {Array.from({length: 24}).map((_, i) => (
          <mesh key={`lt${i}`} position={[-55 + i * 5, PY + 5.12, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.4, 0.3]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        ))}
        {/* 発車案内板 */}
        <group position={[4, PY + 3.6, 1.5]}>
          <mesh>
            <boxGeometry args={[3.8, 1.5, 0.25]} />
            <meshStandardMaterial color="#2a2c30" />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0, 0, s * 0.13]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
              <planeGeometry args={[3.6, 1.35]} />
              <meshBasicMaterial map={board} toneMapped={false} />
            </mesh>
          ))}
        </group>
        {/* 止まった新幹線（両側の線路） */}
        <group position={[0, -RAIL + 0.3, -TRACK_Z - 3.2]}>
          <Train x={40} spark={0} f={f} cars={5} />
        </group>
        <group position={[0, -RAIL + 0.3, -TRACK_Z + 6.2]} rotation={[0, Math.PI, 0]}>
          <Train x={34} spark={0} f={f} cars={5} />
        </group>
        {/* ホームの人：キャリーバッグ、スマホを見る、案内板を見上げる */}
        {crowd.map((c, i) => (
          <group key={i} position={[c.x, PY, c.z]} rotation={[0, c.ry + Math.sin(f * 0.02 + i) * 0.2, 0]}>
            <Human outfit={c.o} p={c.look < 0.4 ? pose({head: -0.35, lSh: [0.1, 0.1], rSh: [0.1, 0.1]}) : c.look < 0.75 ? pose({head: 0.35, rSh: [0.9, 0.1], rEl: 1.6}) : pose({rSh: [0.15, 0.15]})} rHand={c.look < 0.4 ? <group position={[0, -0.25, 0.15]}><mesh position={[0, -0.25, 0]}><boxGeometry args={[0.35, 0.5, 0.2]} /><meshStandardMaterial color={['#2a4a8a', '#3a3a3e', '#c83a3a'][i % 3]} /></mesh></group> : undefined} />
          </group>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 2. 空港のチェックインカウンター：長い行列 ----------
export const AirportShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [10, 4.5, 14], look: [-4, 1.4, -4], fov: 52},
    {f: d, pos: [6, 5.5, 18], look: [-6, 1.2, -6], fov: 54, ease: LIN},
  ];
  // 行列：ベルトパーテーションでジグザグに並ぶ
  const queue = useMemo(() => {
    const a: {x: number; z: number; o: Outfit}[] = [];
    let k = 0;
    for (let row = 0; row < 7; row++)
      for (let j = 0; j < 12; j++) {
        const x = row % 2 ? 8 - j * 1.2 : -5.2 + j * 1.2;
        a.push({x, z: 4 + row * 1.6, o: OUTS[k++ % OUTS.length]});
      }
    return a;
  }, []);
  const sign = canvasTex('shin_airsign', 1024, 160, (g) => {
    g.fillStyle = '#1e3a6a';
    g.fillRect(0, 0, 1024, 160);
    g.fillStyle = '#ffffff';
    g.font = `900 80px ${SANS}`;
    g.textAlign = 'center';
    g.fillText('国内線 出発  Departures', 512, 108);
  });
  const glass = canvasTex('shin_glass', 256, 256, (g) => {
    g.fillStyle = '#a8c8e8';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(40,50,60,0.9)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 4, 256);
    g.fillRect(0, 0, 256, 4);
  }, [8, 2]);
  return (
    <AbsoluteFill>
      <Stage bg="#d8e4f0" shadows fog={['#e0e8f0', 30, 120]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.6} />
        <hemisphereLight args={['#ffffff', '#a8a4a0', 0.9]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 20, 20]} intensity={1.4} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-25} shadow-camera-right={25} shadow-camera-top={25} shadow-camera-bottom={-25} shadow-bias={-0.0004} />
        {/* 床（つやのある石）・高い天井・ガラスの壁の向こうに飛行機 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <meshPhysicalMaterial color="#e8e4dc" roughness={0.15} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#f4f4f0" />
        </mesh>
        {Array.from({length: 8}).map((_, i) => (
          <mesh key={`b${i}`} position={[-28 + i * 8, 11.6, 0]} castShadow>
            <boxGeometry args={[0.6, 0.6, 60]} />
            <meshStandardMaterial color="#d8d8d4" metalness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 6, -14]}>
          <planeGeometry args={[100, 12]} />
          <meshStandardMaterial map={glass} emissive="#a8c8e8" emissiveIntensity={0.3} />
        </mesh>
        {/* 外の飛行機（白い機体） */}
        <group position={[6, 0, -30]} rotation={[0, 0.3, 0]}>
          <mesh position={[0, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1]}>
            <capsuleGeometry args={[2.0, 22, 8, 20]} />
            <meshStandardMaterial color="#f4f6f8" roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.6, 0]}>
            <boxGeometry args={[5, 0.4, 28]} />
            <meshStandardMaterial color="#e8eaee" roughness={0.3} />
          </mesh>
          <mesh position={[-11, 6.5, 0]}>
            <boxGeometry args={[3, 6, 0.4]} />
            <meshStandardMaterial color="#1e3a8a" />
          </mesh>
        </group>
        {/* チェックインカウンター（奥） */}
        <group position={[0, 0, -6]}>
          {Array.from({length: 8}).map((_, i) => (
            <group key={i} position={[-14 + i * 4, 0, 0]}>
              <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
                <boxGeometry args={[3.2, 1.1, 1.0]} />
                <meshStandardMaterial color="#f0f0ec" roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.45, -0.2]}>
                <boxGeometry args={[0.5, 0.35, 0.05]} />
                <meshStandardMaterial color="#1a1c20" emissive="#3a8ad8" emissiveIntensity={0.5} />
              </mesh>
              <Human position={[0, 0, -1.0]} outfit={{shirt: '#1e3a6a', pants: '#1e3a6a', hair: '#1a1410'}} p={pose({lSh: [0.7, 0.1], rSh: [0.7 + Math.sin(f * 0.2 + i) * 0.15, 0.1], lEl: 0.8, rEl: 0.8})} />
            </group>
          ))}
          <mesh position={[0, 4.2, -1.5]}>
            <planeGeometry args={[14, 2.2]} />
            <meshBasicMaterial map={sign} toneMapped={false} />
          </mesh>
        </group>
        {/* ベルトパーテーション */}
        {Array.from({length: 8}).map((_, row) =>
          Array.from({length: 8}).map((_, j) => (
            <mesh key={`p${row}${j}`} position={[-6 + j * 2, 0.5, 3.2 + row * 1.6]} castShadow>
              <cylinderGeometry args={[0.04, 0.12, 1.0, 10]} />
              <meshStandardMaterial color="#c8ccd2" metalness={0.8} roughness={0.2} />
            </mesh>
          )),
        )}
        {Array.from({length: 8}).map((_, row) => (
          <mesh key={`belt${row}`} position={[1, 0.95, 3.2 + row * 1.6]}>
            <boxGeometry args={[14, 0.05, 0.02]} />
            <meshStandardMaterial color="#1e3a8a" />
          </mesh>
        ))}
        {/* 並ぶ人（キャリーバッグ）。少しずつ前へ */}
        {queue.map((q, i) => {
          const sway = Math.sin(f * 0.05 + i) * 0.15;
          return (
            <group key={i} position={[q.x, 0, q.z]} rotation={[0, (Math.floor((q.z - 4) / 1.6) % 2 ? Math.PI / 2 : -Math.PI / 2) + sway, 0]}>
              <Human outfit={q.o} p={pose({head: Math.sin(f * 0.03 + i) * 0.15, rSh: [0.15, 0.15]})} />
              <mesh position={[0.35, 0.35, -0.2]} castShadow>
                <boxGeometry args={[0.38, 0.6, 0.24]} />
                <meshPhysicalMaterial color={['#2a4a8a', '#3a3a3e', '#c83a3a', '#e8e4dc'][i % 4]} roughness={0.3} clearcoat={0.8} />
              </mesh>
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. 駅弁屋さん：ならんだお弁当、静かな売り場 ----------
export const EkibenShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.3, 1.35, 1.7], look: [0, 1.0, 0], fov: 48},
    {f: d, pos: [1.4, 1.6, 3.0], look: [0.2, 1.0, 0], fov: 50, ease: LIN},
  ];
  const bento = (i: number) =>
    canvasTex(`shin_bento${i % 4}`, 256, 192, (g) => {
      g.fillStyle = ['#c8281e', '#1e4a8a', '#f0c030', '#2a6a3a'][i % 4];
      g.fillRect(0, 0, 256, 192);
      g.fillStyle = '#f8f4e8';
      g.fillRect(20, 30, 216, 132);
      g.fillStyle = '#1a1a1a';
      g.font = `900 48px ${SANS}`;
      g.textAlign = 'center';
      g.fillText(['幕の内', '牛めし', 'うなぎ', 'しゅうまい'][i % 4], 128, 110);
    });
  const noren = canvasTex('shin_ekiben', 1024, 256, (g) => {
    g.fillStyle = '#2a1e14';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#f4ead0';
    g.font = `900 150px ${SANS}`;
    g.textAlign = 'center';
    g.fillText('駅 弁', 512, 180);
  });
  return (
    <AbsoluteFill>
      <Stage bg="#2a2420" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.4} />
        <hemisphereLight args={['#fff4e0', '#3a2a1a', 0.6]} />
        <ambientLight intensity={0.2} />
        <spotLight position={[0, 3.5, 2]} angle={0.7} penumbra={0.6} intensity={60} distance={8} color="#fff0d8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#8a8680" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, -0.8]}>
          <planeGeometry args={[6, 3]} />
          <meshStandardMaterial color="#5a3a24" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.6, -0.75]}>
          <planeGeometry args={[2.6, 0.65]} />
          <meshStandardMaterial map={noren} emissive="#ffffff" emissiveMap={noren} emissiveIntensity={0.2} />
        </mesh>
        {/* 3 段のひな壇に、ずらりと並ぶ駅弁 */}
        {[0, 1, 2].map((row) => (
          <group key={row} position={[0, 0.75 + row * 0.22, 0.1 - row * 0.26]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[2.6, 0.04, 0.3]} />
              <meshStandardMaterial color="#d8c8a8" />
            </mesh>
            {Array.from({length: 8}).map((_, i) => (
              <group key={i} position={[-1.12 + i * 0.32, 0.08, 0]} rotation={[0.75, 0, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.26, 0.07, 0.2]} />
                  <meshStandardMaterial color="#f0e8d8" />
                </mesh>
                <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.25, 0.19]} />
                  <meshStandardMaterial map={bento(i + row)} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
        <mesh position={[0, 0.37, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.74, 0.5]} />
          <meshStandardMaterial color="#6a4a2e" />
        </mesh>
        {/* 店員さんがひとり、ため息 */}
        <Human position={[0.9, 0, -0.45]} outfit={{shirt: '#f4f4f0', pants: '#2a2c34', hair: '#2a2018'}} p={pose({spine: 0.15, head: 0.2 + Math.sin(f * 0.04) * 0.05, lSh: [0.3, 0.1], rSh: [0.3, 0.1], lEl: 0.5, rEl: 0.5})} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 4. オチ：出張がなくなり、会議はすべてオンラインに ----------
const callTex = (n: number, f: number) =>
  canvasTex(`shin_call_${n}_${Math.floor(f / 20) % 4}`, 512, 320, (g) => {
    g.fillStyle = '#1a1c22';
    g.fillRect(0, 0, 512, 320);
    const cols = 3, rows = 3;
    for (let i = 0; i < cols * rows; i++) {
      const x = (i % cols) * 168 + 6, y = Math.floor(i / cols) * 104 + 6;
      g.fillStyle = ['#3a4a5a', '#4a3a3a', '#3a4a3a', '#4a4a3a', '#3a3a4a', '#5a4a3a'][(i + n) % 6];
      g.fillRect(x, y, 160, 96);
      // 顔のない人のシルエット（頭と肩）
      g.fillStyle = ['#e8c4a4', '#d8b090', '#f0d0b8'][i % 3];
      g.beginPath();
      g.arc(x + 80, y + 40, 18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = ['#2a2c34', '#e8eef5', '#4f7fc9', '#c94f4f'][(i + n) % 4];
      g.fillRect(x + 50, y + 62, 60, 34);
      g.fillStyle = '#2a2018';
      g.beginPath();
      g.arc(x + 80, y + 34, 18, Math.PI, Math.PI * 2);
      g.fill();
      // 話している人の枠（緑）
      if (i === (Math.floor(f / 20) + n) % 9) {
        g.strokeStyle = '#3ad86a';
        g.lineWidth = 5;
        g.strokeRect(x + 2, y + 2, 156, 92);
      }
    }
  });
export const OnlineShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.15, 1.12, 0.55], look: [0, 0.98, -0.2], fov: 46},
    {f: Math.round(d * 0.5), pos: [0.4, 1.4, 1.4], look: [0, 0.95, -0.2], fov: 50, ease: LIN},
    {f: d, pos: [3.5, 3.8, 6.5], look: [0, 0.8, -2], fov: 52, ease: LIN},
  ];
  const desks = useMemo(() => {
    const a: {x: number; z: number; i: number}[] = [];
    for (let r = 0; r < 3; r++) for (let c = -2; c <= 2; c++) a.push({x: c * 2.2, z: -r * 2.4, i: a.length});
    return a;
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#c8d8e8" shadows fog={['#d8e2ec', 12, 40]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.6} />
        <hemisphereLight args={['#ffffff', '#8a8478', 0.8]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[4, 8, 6]} intensity={1.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#6a7078" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.6, -7]}>
          <planeGeometry args={[30, 3.2]} />
          <meshStandardMaterial color="#b8d0e8" emissive="#a8c8e0" emissiveIntensity={0.5} />
        </mesh>
        {desks.map((dk) => (
          <group key={dk.i} position={[dk.x, 0, dk.z]}>
            <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.4, 0.04, 0.8]} />
              <meshStandardMaterial color="#e8e4dc" roughness={0.5} />
            </mesh>
            {[-0.65, 0.65].map((x) => (
              <mesh key={x} position={[x, 0.36, 0]}>
                <boxGeometry args={[0.04, 0.72, 0.75]} />
                <meshStandardMaterial color="#b8bcc2" metalness={0.4} />
              </mesh>
            ))}
            {/* ノートパソコン：画面にオンライン会議の顔が並ぶ */}
            <group position={[0, 0.74, -0.12]}>
              <mesh position={[0, 0.01, 0.12]}>
                <boxGeometry args={[0.42, 0.02, 0.28]} />
                <meshStandardMaterial color="#c8ccd2" metalness={0.8} roughness={0.25} />
              </mesh>
              <group rotation={[-0.25, 0, 0]}>
                <mesh position={[0, 0.15, 0]}>
                  <boxGeometry args={[0.42, 0.28, 0.012]} />
                  <meshStandardMaterial color="#c8ccd2" metalness={0.8} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.15, 0.007]}>
                  <planeGeometry args={[0.39, 0.25]} />
                  <meshBasicMaterial map={callTex(dk.i, f)} toneMapped={false} />
                </mesh>
              </group>
            </group>
            {/* いす */}
            <mesh position={[0, 0.45, 0.66]} castShadow>
              <boxGeometry args={[0.48, 0.07, 0.46]} />
              <meshStandardMaterial color="#2a2c32" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.8, 0.9]} rotation={[0.1, 0, 0]} castShadow>
              <boxGeometry args={[0.44, 0.6, 0.06]} />
              <meshStandardMaterial color="#2a2c32" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.22, 0.66]}>
              <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
              <meshStandardMaterial color="#9aa0a8" metalness={0.8} />
            </mesh>
            {/* ヘッドセットをつけて話す人 */}
            <Human position={[0, -0.47, 0.62]} rotation={[0, Math.PI, 0]} outfit={OUTS[dk.i % OUTS.length]} p={pose({lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKn: 1.5, rKn: 1.5, lSh: [0.9, 0.12], rSh: [0.9 + (dk.i % 2 ? Math.sin(f * 0.3) * 0.2 : 0), 0.12], lEl: 0.9, rEl: 0.9, head: Math.sin(f * 0.08 + dk.i) * 0.08})} />
            <mesh position={[0, 1.27, 0.62]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.12, 0.012, 6, 20, Math.PI]} />
              <meshStandardMaterial color="#1a1a1e" />
            </mesh>
          </group>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};
