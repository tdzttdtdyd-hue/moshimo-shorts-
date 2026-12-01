import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';

// 喫茶店のモーニング：小倉トースト、ゆで卵、コーヒー。朝の光の中で、お皿から消えていく
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
};
// 木目
const woodTex = () =>
  canvasTex(1024, 512, (g) => {
    const r = mulberry32(5);
    g.fillStyle = '#6a3c22';
    g.fillRect(0, 0, 1024, 512);
    for (let y = 0; y < 512; y += 2) {
      const k = Math.sin(y * 0.05 + Math.sin(y * 0.013) * 4) * 0.5 + 0.5;
      g.fillStyle = `rgba(${40 + k * 50},${20 + k * 25},${10 + k * 12},0.35)`;
      g.fillRect(0, y, 1024, 2);
    }
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(30,14,6,${0.08 + r() * 0.12})`;
      g.lineWidth = 1 + r() * 2;
      g.beginPath();
      const y0 = r() * 512;
      g.moveTo(0, y0);
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.01 + i) * 6);
      g.stroke();
    }
    // 板のつなぎ目
    for (const y of [128, 256, 384]) {
      g.fillStyle = 'rgba(20,10,4,0.6)';
      g.fillRect(0, y, 1024, 3);
    }
  });
// トーストの焼き色（上面）
const toastTex = () =>
  canvasTex(256, 256, (g) => {
    const grd = g.createRadialGradient(128, 128, 20, 128, 128, 150);
    grd.addColorStop(0, '#e8b06a');
    grd.addColorStop(0.75, '#c88a3e');
    grd.addColorStop(1, '#7a4a1e');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const r = mulberry32(2);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${90 + r() * 60},${50 + r() * 30},${20},${0.15 + r() * 0.2})`;
      g.beginPath();
      g.arc(r() * 256, r() * 256, 0.6 + r() * 1.8, 0, Math.PI * 2);
      g.fill();
    }
  });

// 回転体（お皿・カップ）
const lathe = (pts: [number, number][], seg = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

export const MorningShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-2.6, 2.6, 4.6], look: [-0.35, 0.35, 0], fov: 40},
    {f: d, pos: [0.6, 2.0, 4.0], look: [-0.3, 0.3, 0], fov: 36, ease: LIN},
  ];
  const k = (t: number) => sm((f - vanishAt - t * 22) / 18);
  const glow = (t: number) => Math.sin(k(t) * Math.PI) * 2.2;
  const geos = useMemo(
    () => ({
      plate: lathe([
        [0, 0],
        [0.95, 0],
        [1.05, 0.03],
        [1.32, 0.1],
        [1.36, 0.12],
        [1.3, 0.12],
        [1.02, 0.06],
        [0, 0.055],
      ]),
      saucer: lathe([
        [0, 0],
        [0.5, 0],
        [0.68, 0.06],
        [0.7, 0.075],
        [0.66, 0.075],
        [0.5, 0.035],
        [0, 0.035],
      ]),
      cup: lathe([
        [0, 0],
        [0.24, 0],
        [0.27, 0.03],
        [0.33, 0.35],
        [0.36, 0.56],
        [0.345, 0.57],
        [0.32, 0.36],
        [0.25, 0.08],
        [0, 0.07],
      ]),
      eggcup: lathe([
        [0, 0],
        [0.2, 0],
        [0.2, 0.03],
        [0.07, 0.1],
        [0.07, 0.17],
        [0.19, 0.27],
        [0.2, 0.34],
        [0.18, 0.34],
        [0.06, 0.24],
        [0, 0.24],
      ]),
    }),
    [],
  );
  const tex = useMemo(() => ({wood: woodTex(), toast: toastTex()}), []);
  const steam = useMemo(() => Array.from({length: 18}).map((_, i) => ({ph: i * 5.3, x: ((i * 37) % 7 - 3) * 0.03})), []);
  const beans = useMemo(() => {
    const r = mulberry32(17);
    return Array.from({length: 46}).map(() => ({x: (r() - 0.5) * 0.62, z: (r() - 0.5) * 0.5, y: r() * 0.08}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#2a1c14" shadows={false} fog={['#2a1c14', 7, 16]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#fff0dc', '#3a2010', 0.7]} />
        <ambientLight intensity={0.25} />
        {/* 窓からの朝の光 */}
        <directionalLight position={[-4, 5, 2]} intensity={2.6} color="#ffe2b0" />
        <pointLight position={[1.5, 2.5, 2]} intensity={10} distance={8} color="#ffd8a8" />
        {/* テーブル */}
        <mesh position={[0, -0.12, 0]}>
          <boxGeometry args={[9, 0.24, 6]} />
          <meshStandardMaterial map={tex.wood} roughness={0.55} />
        </mesh>
        {/* 奥の壁と窓の光 */}
        <mesh position={[0, 2.5, -3.2]}>
          <planeGeometry args={[12, 6]} />
          <meshStandardMaterial color="#5a3a26" roughness={1} />
        </mesh>
        {[-2.6, -1.2].map((x, i) => (
          <mesh key={i} position={[x, 2.2, -3.18]}>
            <planeGeometry args={[1.1, 1.6]} />
            <meshBasicMaterial color="#ffe8c0" toneMapped={false} transparent opacity={0.75} />
          </mesh>
        ))}
        {/* お皿 */}
        <mesh geometry={geos.plate} position={[0.25, 0, 0.2]}>
          <meshPhysicalMaterial color="#f6f4ee" roughness={0.18} clearcoat={0.8} />
        </mesh>
        {/* 小倉トースト：厚切り、バター、あんこ */}
        {k(0) < 1 && (
          <group position={[0.05, 0.08, 0.35]} rotation={[0, 0.35, 0]} scale={[1 - k(0) * 0.4, 1 - k(0), 1 - k(0) * 0.4]}>
            <mesh position={[0, 0.17, 0]}>
              <boxGeometry args={[1.0, 0.34, 0.9]} />
              <meshStandardMaterial color="#b8783a" roughness={0.85} emissive="#ffd890" emissiveIntensity={glow(0)} />
            </mesh>
            <mesh position={[0, 0.345, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.98, 0.88]} />
              <meshStandardMaterial map={tex.toast} roughness={0.8} />
            </mesh>
            {/* あんこ */}
            <mesh position={[0.12, 0.36, -0.05]} scale={[0.36, 0.09, 0.3]}>
              <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#4a1a1a" roughness={0.55} />
            </mesh>
            {beans.map((b, i) => (
              <mesh key={i} position={[0.12 + b.x * 0.9, 0.38 + b.y, -0.05 + b.z * 0.8]} scale={[0.028, 0.02, 0.022]}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color="#5a1e20" roughness={0.4} />
              </mesh>
            ))}
            {/* とけかけのバター */}
            <mesh position={[-0.25, 0.37, 0.18]} rotation={[0, 0.4, 0]}>
              <boxGeometry args={[0.22, 0.05, 0.18]} />
              <meshStandardMaterial color="#f8e8a0" roughness={0.3} />
            </mesh>
            <mesh position={[-0.22, 0.348, 0.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}>
              <circleGeometry args={[0.22, 24]} />
              <meshStandardMaterial color="#f0d070" roughness={0.2} transparent opacity={0.8} />
            </mesh>
          </group>
        )}
        {/* ゆで卵（エッグスタンド） */}
        {k(1) < 1 && (
          <group position={[1.05, 0.06, -0.15]} scale={1 - k(1)}>
            <mesh geometry={geos.eggcup}>
              <meshPhysicalMaterial color="#f4f2ec" roughness={0.2} clearcoat={0.6} />
            </mesh>
            <mesh position={[0, 0.42, 0]} scale={[0.17, 0.23, 0.17]}>
              <sphereGeometry args={[1, 28, 20]} />
              <meshStandardMaterial color="#f2e8d4" roughness={0.6} emissive="#ffd890" emissiveIntensity={glow(1)} />
            </mesh>
          </group>
        )}
        {/* コーヒー（ソーサーとカップ、湯気） */}
        {k(2) < 1 && (
          <group position={[-1.55, 0, -0.25]} scale={1 - k(2)}>
            <mesh geometry={geos.saucer}>
              <meshPhysicalMaterial color="#f6f4ee" roughness={0.18} clearcoat={0.8} />
            </mesh>
            <mesh geometry={geos.cup} position={[0, 0.035, 0]}>
              <meshPhysicalMaterial color="#f6f4ee" roughness={0.18} clearcoat={0.8} emissive="#ffd890" emissiveIntensity={glow(2)} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.325, 40]} />
              <meshStandardMaterial color="#2a1408" roughness={0.12} />
            </mesh>
            <mesh position={[0, 0.502, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.24, 0.32, 40]} />
              <meshStandardMaterial color="#6a3a1a" roughness={0.3} transparent opacity={0.6} />
            </mesh>
            <mesh position={[0.4, 0.33, 0]}>
              <torusGeometry args={[0.11, 0.035, 10, 20, Math.PI * 1.3]} />
              <meshPhysicalMaterial color="#f6f4ee" roughness={0.18} clearcoat={0.8} />
            </mesh>
            {/* スプーン */}
            <mesh position={[0.15, 0.08, 0.42]} rotation={[-Math.PI / 2, 0, 0.5]}>
              <boxGeometry args={[0.04, 0.6, 0.015]} />
              <meshStandardMaterial color="#d8dce0" metalness={0.9} roughness={0.2} />
            </mesh>
            {steam.map((s, i) => {
              const t = ((f + s.ph) * 0.018) % 1;
              const o = 0.14 * Math.sin(t * Math.PI) * (1 - k(2));
              return (
                <mesh key={i} position={[s.x + Math.sin(f * 0.05 + i) * 0.06 * t, 0.6 + t * 1.3, Math.cos(f * 0.04 + i) * 0.04 * t]} scale={0.05 + t * 0.14}>
                  <sphereGeometry args={[1, 10, 8]} />
                  <meshBasicMaterial color="#ffffff" transparent opacity={o} depthWrite={false} />
                </mesh>
              );
            })}
          </group>
        )}
        {/* 消えるときの光の粒 */}
        {f > vanishAt &&
          Array.from({length: 40}).map((_, i) => {
            const r = mulberry32(i * 13);
            const t = ((f - vanishAt) * (0.012 + r() * 0.01) - r() * 0.5);
            if (t < 0 || t > 1) return null;
            return (
              <mesh key={`p${i}`} position={[-1.6 + r() * 3, 0.3 + t * 2, -0.4 + r() * 0.9]} scale={0.02 * (1 - t)}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshBasicMaterial color="#fff0c0" toneMapped={false} />
              </mesh>
            );
          })}
      </Stage>
    </AbsoluteFill>
  );
};
