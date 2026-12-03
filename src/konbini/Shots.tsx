import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';
import {CarModel} from '../three/CarModel';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";

// 夜の町（住宅街の交差点の角にコンビニ）。lights: 0〜1 で町の明かり、shopOn: コンビニの明かり
const STRIPES = ['#2a8a3a', '#e8702a', '#2a6ac8'];
const KonbiniBuilding: React.FC<{p: [number, number, number]; ry: number; on: number; brand: number; f: number}> = ({p, ry, on, brand, f}) => {
  const col = STRIPES[brand % 3];
  const inside = canvasTex(`kb_inside_${brand}`, 512, 256, (g) => {
    g.fillStyle = '#f8f8f4';
    g.fillRect(0, 0, 512, 256);
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 24; i++) {
        g.fillStyle = ['#c8281e', '#2a6ac8', '#f0c030', '#2a8a4a', '#e8e4dc', '#e87a2a'][(row * 7 + i * 3) % 6];
        g.fillRect(i * 21 + 2, 60 + row * 44, 17, 30);
      }
    g.fillStyle = '#d8dce0';
    for (let row = 0; row < 5; row++) g.fillRect(0, 92 + row * 44, 512, 4);
  });
  const sign = canvasTex(`kb_sign_${brand}`, 512, 96, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = col;
    g.fillRect(0, 0, 512, 30);
    g.fillRect(0, 66, 512, 30);
    g.fillStyle = '#1a1a1a';
    g.font = `900 40px ${SANS}`;
    g.textAlign = 'center';
    g.fillText('24 HOURS', 256, 58);
  });
  const shutter = canvasTex('kb_shutter', 128, 128, (g) => {
    g.fillStyle = '#a8aab0';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#8a8c92';
    for (let y = 0; y < 128; y += 8) g.fillRect(0, y, 128, 2);
  }, [1, 3]);
  const down = 1 - on; // シャッターが下りる量
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, 2, -4]} castShadow receiveShadow>
        <boxGeometry args={[12, 4, 8]} />
        <meshStandardMaterial color="#e8e8e4" roughness={0.7} />
      </mesh>
      {/* 看板（光る帯） */}
      <mesh position={[0, 3.5, 0.02]}>
        <planeGeometry args={[12, 0.9]} />
        <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={1.4 * on} />
      </mesh>
      {/* ガラス越しの店内 */}
      <mesh position={[0, 1.5, 0.01]}>
        <planeGeometry args={[11, 2.6]} />
        <meshStandardMaterial map={inside} emissive="#ffffff" emissiveMap={inside} emissiveIntensity={1.2 * on} color={on > 0.05 ? '#ffffff' : '#202428'} />
      </mesh>
      {/* シャッター（上から下りる） */}
      {down > 0 && (
        <mesh position={[0, 2.8 - down * 1.4, 0.06]}>
          <planeGeometry args={[11.2, 2.8 * down]} />
          <meshStandardMaterial map={shutter} roughness={0.5} metalness={0.5} />
        </mesh>
      )}
      {/* 駐車場と、光が地面にこぼれる */}
      <mesh position={[0, 0.02, 4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 8]} />
        <meshStandardMaterial color="#4a4c50" roughness={0.7} />
      </mesh>
      {Array.from({length: 4}).map((_, i) => (
        <mesh key={i} position={[-4.5 + i * 3, 0.03, 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.1, 5]} />
          <meshStandardMaterial color="#e8e8e0" />
        </mesh>
      ))}
      {on > 0.02 && (
        <>
          <pointLight position={[0, 2.5, 2.5]} intensity={40 * on} distance={14} color="#f4f8ff" />
          <mesh position={[0, 0.04, 2.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[12, 5]} />
            <meshBasicMaterial color="#f8fbff" transparent opacity={0.18 * on} depthWrite={false} />
          </mesh>
        </>
      )}
      {/* のぼりと ATM のマーク */}
      <mesh position={[5.4, 2.6, 0.03]}>
        <planeGeometry args={[0.8, 0.5]} />
        <meshStandardMaterial color="#1e4a8a" emissive="#3a8ad8" emissiveIntensity={on} />
      </mesh>
      {/* ゆれる虫（夜の光に集まる） */}
      {on > 0.5 &&
        Array.from({length: 8}).map((_, i) => (
          <mesh key={`b${i}`} position={[Math.sin(f * 0.2 + i) * 2, 3.2 + Math.cos(f * 0.3 + i * 2) * 0.4, 0.6 + Math.sin(f * 0.25 + i) * 0.3]} scale={0.02}>
            <sphereGeometry args={[1, 4, 3]} />
            <meshBasicMaterial color="#2a2a2a" />
          </mesh>
        ))}
    </group>
  );
};

// 住宅（窓の明かり）
const Houses: React.FC<{lights: number}> = ({lights}) => {
  const list = useMemo(() => {
    const r = mulberry32(4);
    const a: {x: number; z: number; ry: number; h: number; c: string; lit: boolean}[] = [];
    for (let i = 0; i < 60; i++) {
      const side = i % 2 ? 1 : -1;
      a.push({x: side * (11 + r() * 30), z: -60 + r() * 100, ry: r() < 0.5 ? 0 : Math.PI / 2, h: 5 + r() * 4, c: ['#d8d0c0', '#c8c4bc', '#e0d8cc', '#b8b4a8'][Math.floor(r() * 4)], lit: r() < 0.75});
    }
    return a;
  }, []);
  return (
    <>
      {list.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]} rotation={[0, h.ry, 0]}>
          <mesh position={[0, h.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[7, h.h, 7]} />
            <meshStandardMaterial color={new THREE.Color(h.c).multiplyScalar(0.35)} roughness={0.85} />
          </mesh>
          <mesh position={[0, h.h + 1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[5.4, 2, 4]} />
            <meshStandardMaterial color="#4a4e58" roughness={0.6} />
          </mesh>
          {[1.6, 4].map((y) =>
            [-1.6, 1.6].map((x) => (
              <mesh key={`${y}${x}`} position={[x, y, 3.51]}>
                <planeGeometry args={[1.2, 1]} />
                <meshStandardMaterial color="#1a2030" emissive="#ffc070" emissiveIntensity={h.lit ? lights * 2.6 : 0} toneMapped={false} />
              </mesh>
            )),
          )}
        </group>
      ))}
    </>
  );
};

// 星空（町の明かりが消えると見えてくる）と天の川
const Stars: React.FC<{k: number}> = ({k}) => {
  const geo = useMemo(() => {
    const r = mulberry32(9);
    const n = 3500;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // 天の川：空を斜めに横切る帯に多く集める
      const band = r() < 0.45;
      let th = r() * Math.PI * 2;
      let ph = Math.acos(1 - r() * 0.95);
      if (band) {
        th = r() * Math.PI * 2;
        const off = (r() - 0.5) * 0.35;
        ph = Math.PI / 2 - 0.6 + Math.sin(th) * 0.7 + off;
        ph = Math.max(0.05, Math.min(Math.PI / 2 - 0.02, ph));
      }
      const R = 400;
      pos[i * 3] = R * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = R * Math.cos(ph);
      pos[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);
      const b = 0.5 + r() * 0.5;
      const warm = r();
      col.set([b * (0.85 + warm * 0.15), b * 0.92, b * (1.05 - warm * 0.2)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const band = useMemo(
    () =>
      canvasTex('kb_milky', 1024, 256, (g) => {
        g.clearRect(0, 0, 1024, 256);
        const r = mulberry32(3);
        // 帯の中心のぼんやりした光（中心ほど暖色）
        const core = g.createLinearGradient(0, 40, 0, 216);
        core.addColorStop(0, 'rgba(120,110,200,0)');
        core.addColorStop(0.5, 'rgba(255,214,180,0.18)');
        core.addColorStop(1, 'rgba(120,110,200,0)');
        g.fillStyle = core;
        g.fillRect(0, 40, 1024, 176);
        for (let i = 0; i < 1400; i++) {
          const x0 = r() * 1024, y = 128 + (r() + r() + r() - 1.5) * 50;
          const rad = 8 + r() * 40;
          const q = r();
          const c = q < 0.3 ? '255,216,180' : q < 0.55 ? '220,170,255' : q < 0.7 ? '255,170,200' : '180,205,255';
          // 左右の端でつながるように、はみ出した分を反対側にも描く（継ぎ目を消す）
          for (const x of [x0 - 1024, x0, x0 + 1024]) {
            const gr = g.createRadialGradient(x, y, 0, x, y, rad);
            gr.addColorStop(0, `rgba(${c},0.24)`);
            gr.addColorStop(1, `rgba(${c},0)`);
            g.fillStyle = gr;
            g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
        }
        // 暗い筋（ちり）
        g.filter = 'blur(4px)';
        for (let i = 0; i < 160; i++) {
          const x = r() * 1024, y = 128 + (r() - 0.5) * 34;
          g.fillStyle = 'rgba(0,0,10,0.12)';
          g.beginPath();
          g.ellipse(x, y, 20 + r() * 50, 3 + r() * 5, (r() - 0.5) * 0.3, 0, Math.PI * 2);
          g.fill();
        }
        g.filter = 'none';
      }),
    [],
  );
  const bright = useMemo(() => {
    const r = mulberry32(21);
    const n = 260;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(1 - r() * 0.9), R = 395;
      pos.set([R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph), R * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  // 見上げた視線の先を斜めに横切るように、帯の向きを決める
  const bandQ = useMemo(() => {
    const v = new THREE.Vector3(0.07, 0.45, -0.89).normalize();
    const n = new THREE.Vector3().crossVectors(v, new THREE.Vector3(1, 0.5, 0).normalize()).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  }, []);
  const dot = useMemo(
    () =>
      canvasTex('kb_dot', 64, 64, (g) => {
        const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(0.25, 'rgba(255,255,255,0.8)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 64, 64);
      }),
    [],
  );
  if (k <= 0) return null;
  return (
    <group>
    <mesh quaternion={bandQ}>
      <sphereGeometry args={[390, 64, 32, 0, Math.PI * 2, Math.PI / 2 - 0.35, 0.7]} />
      <meshBasicMaterial map={band} transparent opacity={k} side={THREE.BackSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
    <points geometry={geo}>
      <pointsMaterial map={dot} size={4.2} vertexColors sizeAttenuation transparent opacity={k} depthWrite={false} toneMapped={false} />
    </points>
    <points geometry={bright}>
      <pointsMaterial map={dot} size={9} color="#fff6e8" sizeAttenuation transparent opacity={k} depthWrite={false} toneMapped={false} />
    </points>
    </group>
  );
};

export const NightTownShot: React.FC<{d: number; offAt?: number; mode: 'street' | 'sky' | 'high'; dark?: number}> = ({d, offAt = 9999, mode, dark = 0}) => {
  const f = useCurrentFrame();
  const on = 1 - sm((f - offAt) / 24);
  const town = 1 - dark;
  const keys: CamKey[] =
    mode === 'street'
      ? [
          {f: 0, pos: [-6, 1.6, 22], look: [4, 2.2, -6], fov: 50},
          {f: d, pos: [-4, 1.7, 17], look: [4, 2.2, -6], fov: 48, ease: LIN},
        ]
      : mode === 'high'
        ? [
            {f: 0, pos: [30, 38, 60], look: [0, 0, -10], fov: 50},
            {f: d, pos: [24, 34, 54], look: [0, 0, -12], fov: 50, ease: LIN},
          ]
        : [
            {f: 0, pos: [-2, 1.6, 18], look: [2, 3.5, -10], fov: 56},
            {f: Math.round(d * 0.35), pos: [-2, 1.6, 18], look: [2, 6, -10], fov: 58, ease: LIN},
            {f: d, pos: [-2, 1.5, 18], look: [4, 34, -60], fov: 72, ease: LIN},
          ];
  const shops = [
    {p: [6, 0, -6] as [number, number, number], ry: -0.3, b: 0},
    {p: [-20, 0, -40] as [number, number, number], ry: 0.4, b: 1},
    {p: [24, 0, -50] as [number, number, number], ry: -0.6, b: 2},
  ];
  const lamps = useMemo(() => Array.from({length: 12}).map((_, i) => ({x: (i % 2 ? 1 : -1) * 6, z: -60 + i * 9})), []);
  return (
    <AbsoluteFill>
      <Stage bg="#050816" shadows fog={['#0a0e1e', 40 + dark * 200, 220 + dark * 300]}>
        <CameraRig keys={keys} far={1000} />
        <EnvMap intensity={0.15} />
        <SkyDome top="#02040c" horizon={dark > 0.5 ? '#08102a' : '#3a2a3a'} radius={600} />
        <Stars k={0.15 + dark * 0.85} />
        <hemisphereLight args={['#5a6aaa', '#1a1410', 0.45 - dark * 0.15]} />
        <ambientLight intensity={0.12} />
        <directionalLight position={[-40, 60, 20]} intensity={0.25 + dark * 0.2} color="#8aa0ff" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[8, 400]} />
          <meshStandardMaterial color="#3a3c40" roughness={0.7} />
        </mesh>
        <Houses lights={town} />
        {shops.map((s, i) => (
          <KonbiniBuilding key={i} p={s.p} ry={s.ry} on={i === 0 ? on * town + (1 - town) * 0 : town * on} brand={s.b} f={f} />
        ))}
        {/* 街灯 */}
        {lamps.map((l, i) => (
          <group key={i} position={[l.x, 0, l.z]}>
            <mesh position={[0, 3, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.09, 6, 8]} />
              <meshStandardMaterial color="#5a5c60" metalness={0.5} />
            </mesh>
            <mesh position={[-Math.sign(l.x) * 0.6, 5.9, 0]}>
              <boxGeometry args={[1.2, 0.1, 0.3]} />
              <meshStandardMaterial color="#5a5c60" />
            </mesh>
            <mesh position={[-Math.sign(l.x) * 1.1, 5.8, 0]}>
              <boxGeometry args={[0.4, 0.08, 0.2]} />
              <meshBasicMaterial color={town > 0.3 ? '#fff0d0' : '#3a3a3a'} toneMapped={false} />
            </mesh>
            {town > 0.3 && i % 2 === 0 && <pointLight position={[-Math.sign(l.x) * 1.1, 5.5, 0]} intensity={15 * town} distance={12} color="#ffe0b0" />}
          </group>
        ))}
        {/* 夜道を歩く人（夜勤帰り） */}
        {[0, 1].map((i) => {
          const w = walkAlong({x: -2 + i * 3.6, z0: 10 - i * 20, dir: i ? 1 : -1, speed: 1.1, zMin: -50, zMax: 30}, f);
          return <Human key={i} position={w.pos} rotation={[0, w.ry, 0]} outfit={[{shirt: '#2a3a5a', pants: '#2a2c34'}, {shirt: '#5a5a5e', pants: '#2a2c34'}][i] as Outfit} p={walkPose(w.phase)} />;
        })}
        {/* 駐車場の車 */}
        <CarModel kind="kei" color="#f4f4f2" position={[4, 0, -1]} rotation={[0, -0.3 + Math.PI / 2, 0]} lights={0.2} />
      </Stage>
    </AbsoluteFill>
  );
};

// 深夜に困る人：ATM・夜勤明け・荷物の受け取り（シャッターの前で立ちつくす）
export const ClosedShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [3, 1.6, 9], look: [5.5, 1.8, -5], fov: 48},
    {f: d, pos: [2, 1.7, 7.5], look: [5.5, 1.7, -5], fov: 46, ease: LIN},
  ];
  const clock = canvasTex(`kb_clock_${Math.floor(f / 15) % 2}`, 256, 128, (g) => {
    g.fillStyle = '#101418';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#ff5a3a';
    g.font = `700 76px ${SANS}`;
    g.textAlign = 'center';
    g.fillText(Math.floor(f / 15) % 2 ? '2:00' : '2 00', 128, 92);
  });
  return (
    <AbsoluteFill>
      <Stage bg="#050816" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.15} />
        <SkyDome top="#02040c" horizon="#1a1a30" radius={300} />
        <hemisphereLight args={['#4a5a9a', '#1a1410', 0.3]} />
        <ambientLight intensity={0.1} />
        {/* 街灯の明かりだけ */}
        <spotLight position={[2, 6, 3]} angle={0.6} penumbra={0.7} intensity={120} distance={15} color="#ffe0b0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#3a3c40" roughness={0.8} />
        </mesh>
        <KonbiniBuilding p={[6, 0, -6]} ry={-0.3} on={0} brand={0} f={f} />
        {/* デジタル時計の看板 */}
        <mesh position={[1, 3.2, -3.6]} rotation={[0, -0.3, 0]}>
          <planeGeometry args={[1.4, 0.7]} />
          <meshBasicMaterial map={clock} toneMapped={false} />
        </mesh>
        {/* シャッターの前で立ちつくす人たち：作業着、スーツ、スマホを見る人 */}
        <Human position={[4, 0, -3.5]} rotation={[0, Math.PI - 0.3, 0]} outfit={{shirt: '#3a5a8a', pants: '#3a4a6a', hair: '#1a1410'}} p={pose({head: 0.2, lSh: [0.2, 0.1], rSh: [0.6, 0.1], rEl: 1.2})} />
        <Human position={[6.5, 0, -2.6]} rotation={[0, Math.PI + 0.4, 0]} outfit={{shirt: '#2a2c34', pants: '#2a2c34'}} p={pose({head: -0.3, rSh: [0.9, 0.1], rEl: 1.6, lSh: [0.2, 0.1]})} rHand={<mesh position={[0, -0.05, 0.05]}><boxGeometry args={[0.07, 0.14, 0.01]} /><meshStandardMaterial color="#1a1a1e" emissive="#9ad0ff" emissiveIntensity={1} /></mesh>} />
        <Human position={[8.5, 0, -3.2]} rotation={[0, Math.PI, 0]} outfit={{shirt: '#c84a3a', pants: '#3a3430'}} p={pose({spine: 0.1, lSh: [0.3, 0.3], rSh: [0.3, 0.3], lEl: 0.3, rEl: 0.3})} />
        {/* 自転車 */}
        <group position={[2.5, 0, -2]} rotation={[0, 0.8, 0]}>
          {[-0.5, 0.5].map((x) => (
            <mesh key={x} position={[x, 0.33, 0]}>
              <torusGeometry args={[0.32, 0.025, 8, 24]} />
              <meshStandardMaterial color="#1a1a1e" />
            </mesh>
          ))}
          <mesh position={[0, 0.55, 0]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[1.0, 0.04, 0.04]} />
            <meshStandardMaterial color="#c8282a" metalness={0.5} />
          </mesh>
        </group>
      </Stage>
    </AbsoluteFill>
  );
};
