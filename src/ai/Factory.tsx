import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';

// 自動車工場の組み立てライン：流れてくる車、溶接ロボット、天井の照明 → ラインごと消える
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;

// 車体：横から見た形（セダン）を、角を丸めて厚みを出す
const carGeos = (() => {
  let cache: {body: THREE.ExtrudeGeometry; glass: THREE.ExtrudeGeometry} | null = null;
  return () => {
    if (cache) return cache;
    const s = new THREE.Shape();
    s.moveTo(-2.25, 0.32);
    s.lineTo(2.2, 0.32);
    s.quadraticCurveTo(2.42, 0.36, 2.4, 0.62);
    s.quadraticCurveTo(2.35, 0.86, 1.5, 0.9);
    s.quadraticCurveTo(0.95, 1.38, 0.35, 1.42);
    s.lineTo(-0.85, 1.42);
    s.quadraticCurveTo(-1.45, 1.36, -1.8, 0.98);
    s.quadraticCurveTo(-2.3, 0.94, -2.32, 0.6);
    s.quadraticCurveTo(-2.32, 0.34, -2.25, 0.32);
    const body = new THREE.ExtrudeGeometry(s, {depth: 1.5, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 4, curveSegments: 18});
    body.translate(0, 0, -0.75);
    const w = new THREE.Shape();
    w.moveTo(1.38, 0.95);
    w.quadraticCurveTo(0.9, 1.32, 0.35, 1.35);
    w.lineTo(-0.82, 1.35);
    w.quadraticCurveTo(-1.35, 1.3, -1.66, 0.98);
    w.lineTo(1.38, 0.95);
    const glass = new THREE.ExtrudeGeometry(w, {depth: 1.62, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2, curveSegments: 12});
    glass.translate(0, 0.02, -0.81);
    cache = {body, glass};
    return cache;
  };
})();

const Car: React.FC<{x: number; color: string; k: number; painted: boolean}> = ({x, color, k, painted}) => {
  const g = carGeos();
  if (k >= 1) return null;
  const e = Math.sin(k * Math.PI) * 2.4;
  return (
    <group position={[x, 1.05, 0]} scale={[1 - k * 0.3, 1 - k, 1 - k * 0.3]}>
      <mesh geometry={g.body}>
        <meshPhysicalMaterial color={painted ? color : '#a8acb0'} metalness={painted ? 0.4 : 0.8} roughness={painted ? 0.25 : 0.45} clearcoat={painted ? 1 : 0} clearcoatRoughness={0.1} emissive="#ffd890" emissiveIntensity={e} />
      </mesh>
      <mesh geometry={g.glass}>
        <meshStandardMaterial color="#1a2430" metalness={0.6} roughness={0.08} />
      </mesh>
      {/* ライト */}
      {[-0.52, 0.52].map((z) => (
        <mesh key={z} position={[2.38, 0.62, z]} scale={[0.06, 0.1, 0.22]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#f4f8ff" toneMapped={false} />
        </mesh>
      ))}
      {/* タイヤとホイール */}
      {[-1.45, 1.45].map((wx) =>
        [-0.86, 0.86].map((wz) => (
          <group key={`${wx}${wz}`} position={[wx, 0.36, wz]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.36, 0.36, 0.26, 24]} />
              <meshStandardMaterial color="#18181a" roughness={0.9} />
            </mesh>
            <mesh position={[0, wz > 0 ? 0.135 : -0.135, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.02, 16]} />
              <meshStandardMaterial color="#c8ccd2" metalness={0.9} roughness={0.25} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

// 溶接ロボット（台座・肩・上腕・前腕・先端）
const Robot: React.FC<{x: number; z: number; f: number; k: number; side: number}> = ({x, z, f, k, side}) => {
  if (k >= 1) return null;
  const a = f * 0.07 + x;
  const sh = 0.35 + Math.sin(a) * 0.25, el = 1.1 + Math.sin(a * 1.4) * 0.3;
  const e = Math.sin(k * Math.PI) * 2;
  const mat = <meshStandardMaterial color="#f0a818" roughness={0.45} metalness={0.2} emissive="#ffd890" emissiveIntensity={e} />;
  const weld = k < 0.05 && Math.sin(a * 3.1) > 0.2;
  return (
    <group position={[x, 0, z]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} scale={1 - k}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.7, 0.85, 0.7, 24]} />
        <meshStandardMaterial color="#2a2c30" roughness={0.6} />
      </mesh>
      <group position={[0, 0.7, 0]} rotation={[0, Math.sin(a * 0.6) * 0.6, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.5, 0.6, 0.7, 20]} />
          {mat}
        </mesh>
        <group position={[0, 0.75, 0]} rotation={[sh, 0, 0]}>
          <mesh position={[0, 1.1, 0]}>
            <boxGeometry args={[0.42, 2.2, 0.5]} />
            {mat}
          </mesh>
          <group position={[0, 2.2, 0]} rotation={[el, 0, 0]}>
            <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.3, 0.3, 0.6, 16]} />
              <meshStandardMaterial color="#2a2c30" />
            </mesh>
            <mesh position={[0, 0.9, 0]}>
              <boxGeometry args={[0.3, 1.8, 0.34]} />
              {mat}
            </mesh>
            <mesh position={[0, 1.95, 0]}>
              <cylinderGeometry args={[0.08, 0.12, 0.5, 10]} />
              <meshStandardMaterial color="#5a5e64" metalness={0.8} />
            </mesh>
            {/* 溶接の火花 */}
            {weld && (
              <group position={[0, 2.25, 0]}>
                <pointLight intensity={18} distance={5} color="#9ad0ff" />
                {Array.from({length: 16}).map((_, i) => {
                  const r = mulberry32(i * 7 + Math.floor(f));
                  const t = r();
                  return (
                    <mesh key={i} position={[(r() - 0.5) * 1.2 * t, -t * 0.8 + t * t * -0.6, (r() - 0.5) * 1.2 * t]} scale={0.03 + 0.03 * (1 - t)}>
                      <sphereGeometry args={[1, 4, 3]} />
                      <meshBasicMaterial color={i % 2 ? '#ffe9a8' : '#cfe8ff'} toneMapped={false} />
                    </mesh>
                  );
                })}
              </group>
            )}
          </group>
        </group>
      </group>
    </group>
  );
};

const floorTex = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8f969c';
  g.fillRect(0, 0, 512, 512);
  const r = mulberry32(3);
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? 255 : 0},${r() < 0.5 ? 255 : 0},${r() < 0.5 ? 255 : 0},0.03)`;
    g.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 6);
  }
  g.strokeStyle = 'rgba(60,60,60,0.25)';
  g.lineWidth = 2;
  g.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(16, 16);
  return t;
};

export const FactoryShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-11, 4.6, 10], look: [1, 1.8, 0], fov: 46},
    {f: d, pos: [5, 3.4, 8.5], look: [4, 1.6, -0.5], fov: 40, ease: LIN},
  ];
  // ラインは消え始めてから少しずつ止まる
  const run = f < vanishAt ? f : vanishAt + (1 - Math.exp(-(f - vanishAt) / 12)) * 12;
  const cols = ['#c8202a', '#f2f2f0', '#20488a', '#1a1a1e', '#c8ccd2', '#7a1a1e'];
  const v = (x: number) => sm((f - vanishAt - (x + 20) * 1.6) / 22);
  const lightsOff = (i: number) => sm((f - vanishAt - 20 - i * 6) / 8);
  const floor = useMemo(() => floorTex(), []);
  const crates = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: 18}).map(() => ({x: -20 + r() * 40, z: -9 - r() * 5, h: 0.8 + Math.floor(r() * 3) * 0.9}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#2a2e34" shadows={false} fog={['#3a3e46', 16, 46]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#e8eef8', '#4a4e56', 0.7]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[3, 10, 6]} intensity={1.2} color="#ffffff" />
        {/* 床と黄色い安全線 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[120, 120]} />
          <meshStandardMaterial map={floor} roughness={0.55} metalness={0.1} />
        </mesh>
        {[-2.2, 2.2].map((z) => (
          <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, z]}>
            <planeGeometry args={[80, 0.16]} />
            <meshStandardMaterial color="#e8c020" roughness={0.6} />
          </mesh>
        ))}
        {/* 奥の壁と、天井のはり */}
        <mesh position={[0, 6, -14]}>
          <boxGeometry args={[120, 12, 0.4]} />
          <meshStandardMaterial color="#5a6068" roughness={0.9} />
        </mesh>
        {Array.from({length: 14}).map((_, i) => (
          <group key={`t${i}`} position={[-26 + i * 4, 9.5, 0]}>
            <mesh>
              <boxGeometry args={[0.3, 0.5, 30]} />
              <meshStandardMaterial color="#6a7078" metalness={0.5} roughness={0.5} />
            </mesh>
          </group>
        ))}
        {/* 天井の照明（消えていく） */}
        {Array.from({length: 12}).map((_, i) => {
          const on = 1 - lightsOff(i) * 0.85;
          return (
            <group key={`l${i}`} position={[-22 + i * 4, 8.6, 0]}>
              <mesh>
                <boxGeometry args={[2.6, 0.12, 0.6]} />
                <meshBasicMaterial color={new THREE.Color('#ffffff').multiplyScalar(on)} toneMapped={false} />
              </mesh>
              {i % 2 === 0 && <pointLight position={[0, -1, 0]} intensity={14 * on} distance={14} color="#f4f8ff" />}
            </group>
          );
        })}
        {/* コンベア：側板とローラー */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[60, 0.7, 2.6]} />
          <meshStandardMaterial color="#3a3e44" roughness={0.6} metalness={0.4} />
        </mesh>
        {Array.from({length: 60}).map((_, i) => (
          <mesh key={`r${i}`} position={[-30 + i + ((run * 0.06) % 1), 0.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 2.4, 8]} />
            <meshStandardMaterial color="#8a8e94" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {/* 部品の箱 */}
        {crates.map((c, i) => (
          <mesh key={`c${i}`} position={[c.x, c.h / 2, c.z]}>
            <boxGeometry args={[1.6, c.h, 1.2]} />
            <meshStandardMaterial color={i % 3 ? '#4a6a9a' : '#9a7a4a'} roughness={0.8} />
          </mesh>
        ))}
        {/* 流れる車：手前ほど塗装済み */}
        {Array.from({length: 10}).map((_, i) => {
          const x = ((i * 6 + run * 0.06) % 60) - 30;
          return <Car key={i} x={x} color={cols[i % cols.length]} k={v(x)} painted={x > -6} />;
        })}
        {/* 溶接ロボット（コンベアの両側） */}
        {[-12, -4, 4, 12].map((x) => (
          <React.Fragment key={x}>
            <Robot x={x} z={-3.4} f={run} k={v(x)} side={1} />
            <Robot x={x + 2} z={3.4} f={run + 30} k={v(x + 2)} side={-1} />
          </React.Fragment>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};
