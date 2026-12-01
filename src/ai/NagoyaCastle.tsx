import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {mulberry32} from '../lib/rand';

// 名古屋城：反りのある石垣、白壁と銅板の緑の屋根（5 重）、てっぺんに金のしゃちほこ
// 天守は下から光になって消え、最後に金のしゃちほこだけが残って、消える
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;

const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number]) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...rep);
  t.anisotropy = 8;
  return t;
};
const stoneTex = () =>
  tex(512, 512, (g) => {
    const r = mulberry32(4);
    g.fillStyle = '#7a756c';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 40) {
      let x = -r() * 60;
      while (x < 512) {
        const w = 50 + r() * 60;
        const c = 120 + r() * 50;
        g.fillStyle = `rgb(${c},${c - 6},${c - 14})`;
        g.beginPath();
        g.roundRect(x + 2, y + 2, w - 4, 36, 6);
        g.fill();
        x += w;
      }
    }
  }, [4, 2]);
const wallTex = () =>
  tex(256, 128, (g) => {
    g.fillStyle = '#f2efe6';
    g.fillRect(0, 0, 256, 128);
    // 窓（格子）
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#2a2a28';
      g.fillRect(18 + i * 60, 40, 30, 46);
      g.fillStyle = '#5a5a56';
      for (let k = 1; k < 4; k++) g.fillRect(18 + i * 60 + k * 7.5, 40, 2, 46);
    }
    g.fillStyle = '#d8d2c4';
    g.fillRect(0, 118, 256, 10);
  }, [3, 1]);

// 反りのある石垣（四角い回転体）
const stoneGeo = () => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = 15.5 - 3.2 * Math.pow(t, 0.55); // 下はゆるく、上へいくほど垂直に（扇の勾配）
    pts.push(new THREE.Vector2(r, t * 9));
  }
  pts.push(new THREE.Vector2(0, 9));
  const g = new THREE.LatheGeometry(pts, 4);
  g.rotateY(Math.PI / 4);
  return g;
};
// 反った屋根：四角すいの下の縁を外へはね上げる
export const roofGeo = (w: number, d: number, h: number) => {
  const g = new THREE.ConeGeometry(1, 1, 4, 3, true);
  g.rotateY(Math.PI / 4);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5; // 0（下）〜 1（上）
    const x = p.getX(i) / 0.7071, z = p.getZ(i) / 0.7071;
    const lift = Math.pow(1 - y, 3) * 0.25; // 軒先のはね上がり
    p.setXYZ(i, x * w * 0.5, y * h + lift * h, z * d * 0.5);
  }
  g.computeVertexNormals();
  return g;
};

const Shachi: React.FC<{x: number; flip: number}> = ({x, flip}) => (
  <group position={[x, 0, 0]} scale={[flip, 1, 1]}>
    {/* 胴（頭が下、尾が上にそり返る） */}
    <mesh position={[0, 0.5, 0]} rotation={[0, 0, 0.35]} scale={[0.42, 0.75, 0.32]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#f0c040" metalness={0.55} roughness={0.25} emissive="#a87810" emissiveIntensity={0.85} />
    </mesh>
    <mesh position={[-0.35, 1.35, 0]} rotation={[0, 0, 0.9]} scale={[0.22, 0.5, 0.2]}>
      <sphereGeometry args={[1, 16, 10]} />
      <meshStandardMaterial color="#f0c040" metalness={0.55} roughness={0.25} emissive="#a87810" emissiveIntensity={0.85} />
    </mesh>
    {/* 尾びれ */}
    <mesh position={[-0.75, 1.75, 0]} rotation={[0, 0, 1.2]}>
      <coneGeometry args={[0.32, 0.6, 3]} />
      <meshStandardMaterial color="#f8d050" metalness={0.55} roughness={0.22} emissive="#a87810" emissiveIntensity={0.85} />
    </mesh>
  </group>
);

export const NagoyaCastleShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const top = 9 + 5 * 4.2 + 1.2;
  // 前半は天守全体 → 後半はてっぺんのしゃちほこへ寄る
  const keys: CamKey[] = [
    {f: 0, pos: [-26, 8, 52], look: [0, 17, 0], fov: 42},
    {f: Math.round(d * 0.55), pos: [-10, 16, 40], look: [0, 21, 0], fov: 40, ease: LIN},
    {f: d, pos: [-4, top + 2, 14], look: [0, top + 0.6, 0], fov: 36},
  ];
  const v = (t: number) => sm((f - vanishAt - t * 46) / 20);
  const shachiK = sm((f - vanishAt - 82) / 16);
  const T = useMemo(() => ({stone: stoneTex(), wall: wallTex(), stoneGeo: stoneGeo()}), []);
  const tiers = useMemo(() => [0, 1, 2, 3, 4].map((i) => ({w: 22 - i * 3.6, d: 18 - i * 3.0, y: 9 + i * 4.2, h: 3.0, roof: roofGeo(22 - i * 3.6 + 4.6, 18 - i * 3.0 + 4.6, i === 4 ? 2.6 : 1.7)})), []);
  const trees = useMemo(() => {
    const r = mulberry32(9);
    return Array.from({length: 70}).map(() => {
      const a = r() * Math.PI * 2, rr = 26 + r() * 22;
      return {x: Math.cos(a) * rr, z: Math.sin(a) * rr, s: 2.2 + r() * 1.6};
    });
  }, []);
  const sparks = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: 120}).map(() => ({x: (r() - 0.5) * 20, y: 9 + r() * 22, z: (r() - 0.5) * 16, sp: 0.06 + r() * 0.1, t: r()}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#d4e2ee', 90, 260]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3f7fcf" horizon="#dbe8f2" sunDir={[0.4, 0.5, 0.7]} radius={450} />
        <hemisphereLight args={['#eaf4ff', '#5a6a48', 1.0]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[40, 60, 50]} intensity={2.4} color="#fff2dc" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[800, 800]} />
          <meshStandardMaterial color="#6a8a52" roughness={1} />
        </mesh>
        {/* 堀 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[19, 25, 4, 1, Math.PI / 4]} />
          <meshStandardMaterial color="#3a6a7a" roughness={0.2} metalness={0.2} />
        </mesh>
        {trees.map((t, i) => (
          <mesh key={i} position={[t.x, t.s, t.z]} scale={t.s}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color={i % 3 ? '#3f6a34' : '#4f7a3c'} roughness={0.95} />
          </mesh>
        ))}
        {/* 遠くのビル */}
        {Array.from({length: 26}).map((_, i) => {
          const r = mulberry32(i + 50);
          const a = -0.9 + (i / 26) * 1.8 + Math.PI;
          const h = 15 + r() * 40;
          return (
            <mesh key={`b${i}`} position={[Math.sin(a) * 160, h / 2, Math.cos(a) * 160]}>
              <boxGeometry args={[10 + r() * 8, h, 10]} />
              <meshStandardMaterial color="#b8c0c8" roughness={0.8} />
            </mesh>
          );
        })}
        {/* 石垣 */}
        <mesh geometry={T.stoneGeo} scale={[1, 1 - v(0) * 0.6, 1]}>
          <meshStandardMaterial map={T.stone} roughness={1} />
        </mesh>
        {/* 天守 5 重 */}
        {tiers.map((t, i) => {
          const k = v(0.15 + i * 0.17);
          if (k >= 1) return null;
          const e = Math.sin(k * Math.PI) * 2.2;
          return (
            <group key={i} position={[0, t.y, 0]} scale={[1 - k * 0.3, 1 - k, 1 - k * 0.3]}>
              <mesh position={[0, t.h / 2, 0]}>
                <boxGeometry args={[t.w, t.h, t.d]} />
                <meshStandardMaterial map={T.wall} roughness={0.85} emissive="#ffd890" emissiveIntensity={e} />
              </mesh>
              <mesh geometry={t.roof} position={[0, t.h - 0.2, 0]}>
                <meshStandardMaterial color="#6fae9c" roughness={0.55} metalness={0.15} side={THREE.DoubleSide} emissive="#ffd890" emissiveIntensity={e} />
              </mesh>
              {/* 破風（三角の飾り屋根） */}
              {i < 4 &&
                [-1, 1].map((sgn) => (
                  <mesh key={sgn} position={[0, t.h + 0.9, sgn * (t.d / 2 + 0.9)]} rotation={[0, 0, 0]}>
                    <coneGeometry args={[2.2, 1.6, 3]} />
                    <meshStandardMaterial color="#6fae9c" roughness={0.55} metalness={0.25} />
                  </mesh>
                ))}
            </group>
          );
        })}
        {/* てっぺんの棟と金のしゃちほこ */}
        {shachiK < 1 && (
          <group position={[0, top, 0]} scale={1 - shachiK}>
            <mesh position={[0, -0.2, 0]}>
              <boxGeometry args={[6, 0.4, 0.5]} />
              <meshStandardMaterial color="#4a8a78" roughness={0.5} />
            </mesh>
            <Shachi x={-2.6} flip={1} />
            <Shachi x={2.6} flip={-1} />
            <pointLight position={[0, 2, 4]} intensity={8} distance={12} color="#ffe0a0" />
          </group>
        )}
        {f > vanishAt &&
          sparks.map((s, i) => {
            const t = (f - vanishAt) * s.sp - s.t * 4;
            if (t < 0 || t > 14) return null;
            return (
              <mesh key={i} position={[s.x, s.y + t * 1.5, s.z]} scale={0.16 * (1 - t / 14)}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshBasicMaterial color="#fff0c0" toneMapped={false} />
              </mesh>
            );
          })}
      </Stage>
    </AbsoluteFill>
  );
};
