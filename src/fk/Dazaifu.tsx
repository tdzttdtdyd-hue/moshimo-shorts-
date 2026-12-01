import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, OUTFITS, walkPose, pose} from '../three/Human';
import {roofGeo} from '../ai/NagoyaCastle';
import {mulberry32} from '../lib/rand';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const SANS = "'Noto Sans JP', sans-serif";
const VERM = '#d0402a';

// ---------- 梅の木：くねった幹と枝、白とうす紅の花 ----------
const PlumTree: React.FC<{p: [number, number, number]; s: number; seed: number; k: number; pink: boolean}> = ({p, s, seed, k, pink}) => {
  const data = useMemo(() => {
    const r = mulberry32(seed);
    const branches: {a: [number, number, number]; b: [number, number, number]}[] = [];
    const flowers: [number, number, number][] = [];
    const grow = (from: [number, number, number], dir: THREE.Vector3, len: number, depth: number) => {
      const to: [number, number, number] = [from[0] + dir.x * len, from[1] + dir.y * len, from[2] + dir.z * len];
      branches.push({a: from, b: to});
      if (depth === 0) {
        for (let i = 0; i < 10; i++) flowers.push([to[0] + (r() - 0.5) * 0.9, to[1] + (r() - 0.5) * 0.6, to[2] + (r() - 0.5) * 0.9]);
        return;
      }
      for (let i = 0; i < 2 + (r() < 0.4 ? 1 : 0); i++) {
        const nd = dir.clone().add(new THREE.Vector3((r() - 0.5) * 1.4, 0.25 + r() * 0.5, (r() - 0.5) * 1.4)).normalize();
        grow(to, nd, len * (0.62 + r() * 0.2), depth - 1);
      }
    };
    grow([0, 0, 0], new THREE.Vector3(0.15, 1, 0.05).normalize(), 1.6, 4);
    return {branches, flowers};
  }, [seed]);
  if (k >= 1) return null;
  return (
    <group position={p} scale={s}>
      {data.branches.map((b, i) => {
        const a = new THREE.Vector3(...b.a), c = new THREE.Vector3(...b.b);
        const mid = a.clone().add(c).multiplyScalar(0.5);
        const len = a.distanceTo(c);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize());
        return (
          <mesh key={i} position={mid} quaternion={q}>
            <cylinderGeometry args={[0.05 + len * 0.03, 0.07 + len * 0.05, len, 6]} />
            <meshStandardMaterial color="#3a2a22" roughness={0.95} />
          </mesh>
        );
      })}
      {data.flowers.map((fp, i) => (
        <mesh key={`f${i}`} position={fp} scale={0.11 * (1 - k)}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={pink ? (i % 3 ? '#f2a8b8' : '#e87a94') : i % 3 ? '#fbf4f2' : '#f4d8dc'} roughness={0.8} emissive="#ffd8e0" emissiveIntensity={0.15 + Math.sin(k * Math.PI) * 1.6} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- 楼門（二階建ての朱塗りの門、檜皮ぶきの屋根） ----------
const Gate: React.FC<{k: (t: number) => number}> = ({k}) => {
  const R1 = useMemo(() => roofGeo(16, 9, 2.4), []);
  const R2 = useMemo(() => roofGeo(13, 7.6, 3.2), []);
  const e = (t: number) => Math.sin(k(t) * Math.PI) * 2.2;
  const pillar = (t: number) => <meshStandardMaterial color={VERM} roughness={0.55} emissive="#ffd890" emissiveIntensity={e(t)} />;
  const sign = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1a1612';
    g.fillRect(0, 0, 128, 256);
    g.strokeStyle = '#c8a040';
    g.lineWidth = 8;
    g.strokeRect(6, 6, 116, 244);
    g.fillStyle = '#e8c860';
    g.font = `900 64px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ['天', '満', '宮'].forEach((ch, i) => g.fillText(ch, 64, 56 + i * 74));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const lower = k(0), upper = k(0.45), roofs = k(0.8);
  return (
    <group>
      {/* 石の基壇 */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[14, 0.7, 7.5]} />
        <meshStandardMaterial color="#a8a49a" roughness={1} />
      </mesh>
      {lower < 1 && (
        <group scale={[1, 1 - lower, 1]}>
          {[-5.2, -1.8, 1.8, 5.2].map((x) =>
            [-2.6, 2.6].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 3.2, z]}>
                <cylinderGeometry args={[0.32, 0.36, 5, 16]} />
                {pillar(0)}
              </mesh>
            )),
          )}
          {/* 両わきの白壁 */}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 5.2, 2.6, 0]}>
              <boxGeometry args={[0.3, 3.6, 5.2]} />
              <meshStandardMaterial color="#f2ede2" roughness={0.9} />
            </mesh>
          ))}
          {/* 貫（横木） */}
          <mesh position={[0, 5.4, 2.6]}>
            <boxGeometry args={[11, 0.4, 0.4]} />
            {pillar(0)}
          </mesh>
          <mesh position={[0, 5.4, -2.6]}>
            <boxGeometry args={[11, 0.4, 0.4]} />
            {pillar(0)}
          </mesh>
        </group>
      )}
      {roofs < 1 && (
        <mesh geometry={R1} position={[0, 5.6, 0]} scale={[1, 1 - roofs, 1]}>
          <meshStandardMaterial color="#4a3428" roughness={0.9} side={THREE.DoubleSide} emissive="#ffd890" emissiveIntensity={e(0.8)} />
        </mesh>
      )}
      {upper < 1 && (
        <group scale={[1, 1 - upper, 1]} position={[0, 0, 0]}>
          {/* 二階：高欄（手すり）と柱 */}
          <mesh position={[0, 7.4, 0]}>
            <boxGeometry args={[10.4, 0.25, 5.6]} />
            {pillar(0.45)}
          </mesh>
          {[-4.4, -1.5, 1.5, 4.4].map((x) =>
            [-2.2, 2.2].map((z) => (
              <mesh key={`u${x}${z}`} position={[x, 8.6, z]}>
                <cylinderGeometry args={[0.24, 0.26, 2.4, 12]} />
                {pillar(0.45)}
              </mesh>
            )),
          )}
          <mesh position={[0, 7.9, 2.85]}>
            <boxGeometry args={[10.6, 0.12, 0.12]} />
            {pillar(0.45)}
          </mesh>
          {/* 扁額（天満宮） */}
          <mesh position={[0, 8.8, 2.4]}>
            <planeGeometry args={[1.0, 2.0]} />
            <meshStandardMaterial map={sign} roughness={0.6} />
          </mesh>
        </group>
      )}
      {roofs < 1 && (
        <mesh geometry={R2} position={[0, 9.7, 0]} scale={[1, 1 - roofs, 1]}>
          <meshStandardMaterial color="#4a3428" roughness={0.9} side={THREE.DoubleSide} emissive="#ffd890" emissiveIntensity={e(0.8)} />
        </mesh>
      )}
    </group>
  );
};

// 太鼓橋（朱色のそり橋）
const Bridge: React.FC = () => {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      pts.push(new THREE.Vector3(0, Math.sin(t * Math.PI) * 2.2, -9 + t * 18));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  const deck = useMemo(() => new THREE.TubeGeometry(geo, 60, 0.12, 4, false), [geo]);
  return (
    <group position={[0, 0.2, 14]}>
      {Array.from({length: 24}).map((_, i) => {
        const t = i / 23;
        const p = geo.getPoint(t);
        const tan = geo.getTangent(t);
        const ang = Math.atan2(tan.y, tan.z);
        return (
          <mesh key={i} position={[0, p.y, p.z]} rotation={[-ang, 0, 0]}>
            <boxGeometry args={[3.2, 0.18, 0.78]} />
            <meshStandardMaterial color="#8a6a4a" roughness={0.8} />
          </mesh>
        );
      })}
      {[-1.6, 1.6].map((x) => (
        <group key={x} position={[x, 0.9, 0]}>
          <mesh geometry={deck}>
            <meshStandardMaterial color={VERM} roughness={0.55} />
          </mesh>
          {Array.from({length: 9}).map((_, i) => {
            const p = geo.getPoint(i / 8);
            return (
              <mesh key={i} position={[0, p.y - 0.45, p.z]}>
                <cylinderGeometry args={[0.07, 0.07, 0.9, 8]} />
                <meshStandardMaterial color={VERM} roughness={0.55} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

export const DazaifuShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-9, 11, 44], look: [0, 6.5, 0], fov: 44},
    {f: d, pos: [5, 9, 32], look: [0, 7, 0], fov: 42, ease: (t) => t},
  ];
  const k = (t: number) => sm((f - vanishAt - t * 40) / 22);
  const trees = useMemo(() => {
    const r = mulberry32(3);
    return Array.from({length: 14}).map((_, i) => ({x: (i % 2 ? 1 : -1) * (9 + r() * 10), z: -6 + r() * 26, s: 1.4 + r() * 0.8, seed: i * 7 + 1, pink: i % 3 === 0}));
  }, []);
  const petals = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: 70}).map(() => ({x: (r() - 0.5) * 34, z: -4 + r() * 30, ph: r() * 200, sp: 0.03 + r() * 0.03, pink: r() < 0.4}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#e0e8f0', 50, 140]}>
        <CameraRig keys={keys} />
        <SkyDome top="#5a8ad0" horizon="#e4ecf4" sunDir={[0.4, 0.4, 0.8]} radius={300} />
        <hemisphereLight args={['#f4f8ff', '#6a6a50', 1.0]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[20, 40, 40]} intensity={2.3} color="#fff2e0" />
        {/* 白い玉砂利と参道 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color="#d8d4ca" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 10]}>
          <planeGeometry args={[4, 40]} />
          <meshStandardMaterial color="#a8a49a" roughness={0.9} />
        </mesh>
        {/* 心字池 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 14]}>
          <circleGeometry args={[9, 48]} />
          <meshStandardMaterial color="#3a6a6a" roughness={0.1} metalness={0.3} />
        </mesh>
        <Bridge />
        {/* 奥の森 */}
        {Array.from({length: 22}).map((_, i) => (
          <mesh key={`w${i}`} position={[-40 + i * 4, 6, -18 - (i % 3) * 4]} scale={[3.2, 6 + (i % 4), 3.2]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={i % 2 ? '#2f5a2e' : '#3a6a36'} roughness={1} />
          </mesh>
        ))}
        <Gate k={k} />
        {trees.map((t, i) => (
          <PlumTree key={i} p={[t.x, 0, t.z]} s={t.s} seed={t.seed} k={k(0.2 + (i % 5) * 0.12)} pink={t.pink} />
        ))}
        {/* 舞う花びら → 消えるときは光になって上へ */}
        {petals.map((p, i) => {
          const t = ((f * p.sp + p.ph) % 10) / 10;
          const rise = sm((f - vanishAt) / 60);
          const y = 9 - t * 9 + rise * t * 14;
          return (
            <mesh key={`p${i}`} position={[p.x + Math.sin(f * 0.04 + i) * 1.2, y, p.z]} rotation={[f * 0.05 + i, i, 0]} scale={0.09}>
              <circleGeometry args={[1, 6]} />
              <meshBasicMaterial color={rise > 0.3 ? '#fff4c8' : p.pink ? '#f2a8b8' : '#fbf2f0'} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- オチ：崖の上の受験生。手には合格祈願の絵馬。その先は海 ----------
const EmaTex = () => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 200;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d8b07a';
  g.beginPath();
  g.moveTo(128, 6);
  g.lineTo(250, 60);
  g.lineTo(250, 194);
  g.lineTo(6, 194);
  g.lineTo(6, 60);
  g.closePath();
  g.fill();
  g.strokeStyle = '#8a6a3a';
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = '#c8302a';
  g.font = `900 46px ${SANS}`;
  g.textAlign = 'center';
  g.fillText('合格祈願', 128, 132);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const Sea: React.FC<{f: number}> = ({f}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(600, 600, 120, 120);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, Math.sin(x * 0.1 + f * 0.07) * 0.3 + Math.sin(z * 0.13 - f * 0.06 + x * 0.04) * 0.35);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[0, -14, -300]}>
      <meshStandardMaterial color="#2a6a90" roughness={0.15} metalness={0.25} />
    </mesh>
  );
};
export const StudentShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const walkEnd = 150;
  const zPos = 6 - Math.min(f, walkEnd) * 0.035; // 崖のふち（z = 0）へ歩いていく
  const walking = f < walkEnd;
  const keys: CamKey[] = [
    {f: 0, pos: [0.8, 2.4, 11], look: [0, 1.3, 0], fov: 44},
    {f: 150, pos: [0.7, 2.2, 6.4], look: [0, 1.1, -10], fov: 46, ease: (t) => t},
    {f: d, pos: [0.9, 2.3, 4.6], look: [-0.2, 0.5, -20], fov: 50, ease: (t) => t},
  ];
  const ema = useMemo(() => EmaTex(), []);
  const signTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f4efe2';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#6a4a30';
    g.lineWidth = 10;
    g.strokeRect(5, 5, 502, 118);
    g.fillStyle = '#2a2420';
    g.font = `900 58px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('太宰府天満宮 →', 256, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const grass = useMemo(() => {
    const r = mulberry32(2);
    return Array.from({length: 260}).map(() => ({x: (r() - 0.5) * 30, z: 0.3 + r() * 20, s: 0.15 + r() * 0.2, ph: r() * 6}));
  }, []);
  const outfit = {...OUTFITS[0], shirt: '#1e2a44', pants: '#24242c', hair: '#1a1410'};
  const p = walking ? walkPose(f * 0.16, 0.7) : pose({head: 0.25, rSh: [0.5, 0.1], rEl: 0.9});
  return (
    <AbsoluteFill>
      <Stage bg="#9cc4ea" shadows={false} fog={['#d8e6f0', 60, 320]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3f7fcf" horizon="#e0ecf4" sunDir={[-0.3, 0.3, -0.9]} sunPower={10} radius={460} />
        <hemisphereLight args={['#eaf4ff', '#5a6a48', 1.0]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[-30, 40, -60]} intensity={2.2} color="#fff0d8" />
        {/* 崖の上の草地（z > 0）と崖の面 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 30]}>
          <planeGeometry args={[200, 60]} />
          <meshStandardMaterial color="#6a8a4a" roughness={1} />
        </mesh>
        <mesh position={[0, -7, -0.2]}>
          <boxGeometry args={[200, 14, 0.6]} />
          <meshStandardMaterial color="#7a5a3e" roughness={1} />
        </mesh>
        {grass.map((g, i) => (
          <mesh key={i} position={[g.x, g.s * 0.5, g.z]} rotation={[Math.sin(f * 0.05 + g.ph) * 0.15, 0, 0]}>
            <coneGeometry args={[0.04, g.s, 3]} />
            <meshStandardMaterial color={i % 2 ? '#7a9a52' : '#5f8442'} />
          </mesh>
        ))}
        <Sea f={f} />
        {/* 道しるべ：太宰府天満宮 → （その先は海） */}
        <group position={[-1.8, 0, 1.2]} rotation={[0, 0.3, 0]}>
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[0.12, 1.8, 0.12]} />
            <meshStandardMaterial color="#6a4a30" />
          </mesh>
          {/* 板は海のほうを指している */}
          <mesh position={[0, 1.6, 0.08]} rotation={[0, Math.PI / 2 - 0.3, 0]}>
            <planeGeometry args={[1.4, 0.35]} />
            <meshStandardMaterial map={signTex} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        </group>
        {/* 受験生（顔は描かない）と、背中のリュック */}
        <group position={[0, 0, zPos]} rotation={[0, Math.PI, 0]}>
          <Human outfit={outfit} p={p} />
          <mesh position={[0, 1.22, -0.2]}>
            <boxGeometry args={[0.34, 0.44, 0.18]} />
            <meshStandardMaterial color="#2a4a7a" roughness={0.8} />
          </mesh>
          {/* 手に持った絵馬 */}
          <mesh position={[0.32, walking ? 0.85 : 1.15, walking ? 0.05 : 0.32]} rotation={[walking ? 0 : -0.3, Math.PI, 0]}>
            <planeGeometry args={[0.3, 0.24]} />
            <meshStandardMaterial map={ema} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        </group>
      </Stage>
    </AbsoluteFill>
  );
};
