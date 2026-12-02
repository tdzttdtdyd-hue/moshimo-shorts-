import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {Human, walkPose} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32} from '../lib/rand';
import {canvasTex, textTex} from '../sake/kit';

// 道後温泉本館（夜）：木造 3 層の建物。障子の明かり、朱の手すり、何重にも重なる屋根、
// 屋上の振鷺閣（赤いガラスと白い鷺）、正面の唐破風。浴衣の人が歩き、屋根から湯気。
// 消えるとき：湯気がふくらんで建物を包み、建物は光りながら薄れていく。
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

const shojiTex = () =>
  canvasTex('dogoshoji', 512, 256, (g) => {
    g.fillStyle = '#ffe2a8';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#4a2e1a';
    for (let x = 0; x <= 512; x += 64) g.fillRect(x - 3, 0, 6, 256);
    g.fillRect(0, 0, 512, 10);
    g.fillRect(0, 246, 512, 10);
    g.fillStyle = 'rgba(74,46,26,0.55)';
    for (let x = 0; x < 512; x += 16) g.fillRect(x, 0, 1.5, 256);
    for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 512, 1.5);
  });

// 寄棟の屋根（四角すい台）：下の幅 w×d、高さ h
const Roof: React.FC<{y: number; w: number; d: number; h: number; top?: number; op: number; glow: number}> = ({y, w, d, h, top = 0.55, op, glow}) => (
  <group position={[0, y, 0]}>
    <mesh position={[0, h / 2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[w / Math.SQRT2, 1, d / Math.SQRT2]}>
      <cylinderGeometry args={[top, 1, h, 4, 1]} />
      <meshStandardMaterial color="#3a3e44" roughness={0.55} metalness={0.2} transparent opacity={op} emissive="#ffd8a0" emissiveIntensity={glow} />
    </mesh>
    {/* 軒先の白い線（瓦のふち） */}
    <mesh position={[0, 0.02, 0]}>
      <boxGeometry args={[w * 1.0, 0.06, d * 1.0]} />
      <meshStandardMaterial color="#8a8a86" transparent opacity={op} />
    </mesh>
  </group>
);

// 1 つの階：障子の壁、柱、朱の手すりのある縁側
const Floor: React.FC<{y: number; w: number; d: number; h: number; op: number; glow: number; light: number}> = ({y, w, d, h, op, glow, light}) => {
  const shoji = shojiTex();
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial map={shoji} emissive="#ffb050" emissiveMap={shoji} emissiveIntensity={0.85 * light + glow} roughness={0.9} transparent opacity={op} />
      </mesh>
      {/* 柱 */}
      {Array.from({length: Math.round(w / 1.6) + 1}).map((_, i) => {
        const x = -w / 2 + (i * w) / Math.round(w / 1.6);
        return [d / 2 + 0.02, -d / 2 - 0.02].map((z) => (
          <mesh key={`${i}${z}`} position={[x, h / 2, z]}>
            <boxGeometry args={[0.18, h, 0.18]} />
            <meshStandardMaterial color="#4a2a18" roughness={0.8} transparent opacity={op} />
          </mesh>
        ));
      })}
      {/* 縁側の手すり（朱） */}
      {[d / 2 + 0.5, -d / 2 - 0.5].map((z) => (
        <group key={z}>
          <mesh position={[0, 0.75, z]}>
            <boxGeometry args={[w + 1, 0.08, 0.08]} />
            <meshStandardMaterial color="#a8321e" roughness={0.6} transparent opacity={op} />
          </mesh>
          <mesh position={[0, 0.35, z]}>
            <boxGeometry args={[w + 1, 0.05, 0.05]} />
            <meshStandardMaterial color="#a8321e" roughness={0.6} transparent opacity={op} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[w + 1.1, 0.12, d + 1.1]} />
        <meshStandardMaterial color="#5a3a24" roughness={0.8} transparent opacity={op} />
      </mesh>
    </group>
  );
};

export const DogoShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [10, 3.2, 36], look: [0, 7.2, 0], fov: 50},
    {f: d, pos: [-7, 3.8, 31], look: [0, 7.6, 0], fov: 50, ease: (t) => t},
  ];
  const k = sm((f - vanishAt) / 70);
  const op = 1 - sm((f - vanishAt - 20) / 50);
  const glow = Math.sin(Math.min(1, k * 1.4) * Math.PI) * 0.9;
  const light = 1 - k * 0.5;
  const sign = useMemo(() => textTex('dogosign', ['道後温泉'], {w: 512, h: 128, bg: '#2a1a10', fg: '#f0d8a0', size: 84, border: '#c8a060'}), []);
  const steam = useMemo(() => {
    const r = mulberry32(12);
    return Array.from({length: 46}).map(() => ({x: (r() - 0.5) * 16, z: (r() - 0.5) * 10, y0: 3 + r() * 10, ph: r(), sp: 0.004 + r() * 0.004, s: 1.2 + r() * 2}));
  }, []);
  const walkers = useMemo(
    () => [
      {x: 3.5, z0: 4, dir: 1 as const, speed: 0.9, c: '#2a3a8a'},
      {x: -2.5, z0: 14, dir: -1 as const, speed: 0.8, c: '#e8e8f0'},
      {x: -3.3, z0: 8, dir: 1 as const, speed: 0.85, c: '#2a4a7a'},
      {x: 5.0, z0: 18, dir: -1 as const, speed: 0.75, c: '#d0d8e8'},
    ],
    [],
  );
  const W = 16, D = 11;
  return (
    <AbsoluteFill>
      <Stage bg="#0c1020" shadows={false} fog={['#10141e', 30, 90]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#3a4a7a', '#1a120a', 0.4]} />
        <ambientLight intensity={0.15} />
        <pointLight position={[0, 4, 12]} intensity={30} distance={30} color="#ffb870" />
        <pointLight position={[0, 14, 9]} intensity={16} distance={24} color="#ffc890" />
        {/* 石だたみの広場 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 8]}>
          <planeGeometry args={[60, 40]} />
          <meshStandardMaterial map={canvasTex('dogostone', 256, 256, (g) => {
            g.fillStyle = '#4a4440';
            g.fillRect(0, 0, 256, 256);
            g.strokeStyle = '#2a2624';
            g.lineWidth = 3;
            for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) g.strokeRect(x, y, 64, 32);
          }, [12, 8])} roughness={0.6} metalness={0.15} />
        </mesh>
        <group>
          {/* 石垣の土台 */}
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[W + 2, 1, D + 2]} />
            <meshStandardMaterial color="#6a645c" roughness={1} transparent opacity={op} />
          </mesh>
          <Floor y={1} w={W} d={D} h={3.0} op={op} glow={glow} light={light} />
          <Roof y={4.0} w={W + 3} d={D + 3} h={1.2} top={0.78} op={op} glow={glow * 0.4} />
          <Floor y={5.0} w={W - 2} d={D - 2} h={2.6} op={op} glow={glow} light={light} />
          <Roof y={7.6} w={W + 0.6} d={D + 0.6} h={1.1} top={0.76} op={op} glow={glow * 0.4} />
          <Floor y={8.6} w={W - 4.5} d={D - 4} h={2.4} op={op} glow={glow} light={light} />
          <Roof y={11.0} w={W - 1.8} d={D - 1.2} h={2.0} top={0.45} op={op} glow={glow * 0.4} />
          {/* 振鷺閣：赤いガラスの小さな楼と、てっぺんの白い鷺 */}
          <group position={[0, 12.9, 0]}>
            <mesh position={[0, 0.7, 0]}>
              <boxGeometry args={[2.2, 1.4, 2.2]} />
              <meshStandardMaterial color="#c8281e" emissive="#ff3020" emissiveIntensity={1.2 * light + glow} roughness={0.2} transparent opacity={op} />
            </mesh>
            {[-1.1, 1.1].map((x) =>
              [-1.1, 1.1].map((z) => (
                <mesh key={`${x}${z}`} position={[x, 0.7, z]}>
                  <boxGeometry args={[0.14, 1.5, 0.14]} />
                  <meshStandardMaterial color="#3a2010" transparent opacity={op} />
                </mesh>
              )),
            )}
            <Roof y={1.4} w={3.4} d={3.4} h={1.0} top={0.15} op={op} glow={glow * 0.4} />
            <group position={[0, 2.6, 0]} rotation={[0, f * 0.004, 0]}>
              <mesh scale={[0.18, 0.12, 0.42]}>
                <sphereGeometry args={[1, 12, 8]} />
                <meshStandardMaterial color="#f4f4f0" transparent opacity={op} />
              </mesh>
              <mesh position={[0, 0.2, 0.32]} rotation={[0.6, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.04, 0.35, 6]} />
                <meshStandardMaterial color="#f4f4f0" transparent opacity={op} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.3, 0.06, -0.05]} rotation={[0, 0, s * 0.5]} scale={[0.42, 0.03, 0.26]}>
                  <sphereGeometry args={[1, 10, 6]} />
                  <meshStandardMaterial color="#f4f4f0" transparent opacity={op} />
                </mesh>
              ))}
            </group>
          </group>
          {/* 正面の唐破風（反りのある玄関屋根）と、看板 */}
          <group position={[0, 1, D / 2 + 1.4]}>
            <mesh position={[0, 3.35, 0]} rotation={[0, 0, 0]} scale={[1, 0.55, 1]}>
              <torusGeometry args={[2.4, 0.22, 8, 32, Math.PI]} />
              <meshStandardMaterial color="#3a3e44" roughness={0.5} transparent opacity={op} />
            </mesh>
            <mesh position={[0, 3.2, -0.9]} scale={[1, 0.55, 1]}>
              <cylinderGeometry args={[2.4, 2.4, 1.8, 32, 1, false, -Math.PI / 2, Math.PI]} />
              <meshStandardMaterial color="#3a3e44" roughness={0.5} transparent opacity={op} side={THREE.DoubleSide} />
            </mesh>
            {[-2.2, 2.2].map((x) => (
              <mesh key={x} position={[x, 1.6, 0]}>
                <boxGeometry args={[0.24, 3.2, 0.24]} />
                <meshStandardMaterial color="#4a2a18" transparent opacity={op} />
              </mesh>
            ))}
            <mesh position={[0, 2.85, 0.15]}>
              <planeGeometry args={[2.6, 0.65]} />
              <meshStandardMaterial map={sign} emissive="#ffd8a0" emissiveMap={sign} emissiveIntensity={0.3 + glow} transparent opacity={op} />
            </mesh>
            {/* のれん */}
            <mesh position={[0, 1.95, 0.1]}>
              <planeGeometry args={[3.6, 0.9]} />
              <meshStandardMaterial color="#2a3a6a" roughness={0.9} transparent opacity={op} side={THREE.DoubleSide} />
            </mesh>
          </group>
          {/* 入口の灯ろう */}
          {[-4.5, 4.5].map((x) => (
            <group key={x} position={[x, 0, D / 2 + 3.5]}>
              <mesh position={[0, 0.9, 0]}>
                <cylinderGeometry args={[0.12, 0.18, 1.8, 10]} />
                <meshStandardMaterial color="#6a645c" roughness={1} />
              </mesh>
              <mesh position={[0, 2.0, 0]}>
                <boxGeometry args={[0.6, 0.5, 0.6]} />
                <meshStandardMaterial color="#fff0c8" emissive="#ffc070" emissiveIntensity={1.4 * light} />
              </mesh>
              <mesh position={[0, 2.4, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[0.6, 0.4, 4]} />
                <meshStandardMaterial color="#5a5450" roughness={1} />
              </mesh>
            </group>
          ))}
        </group>
        {/* 浴衣の人（建物が消えると立ち止まる） */}
        {walkers.map((w, i) => {
          const fs = Math.min(f, vanishAt + 20);
          const {pos, ry, phase} = walkAlong({x: w.x, z0: w.z0, dir: w.dir, speed: w.speed, zMin: 2, zMax: 26}, fs);
          return <Human key={i} position={pos} rotation={[0, ry, 0]} outfit={{shirt: w.c, pants: w.c, skin: '#efcdb0', hair: '#1a1410', shoes: '#8a6a4a'}} p={f > vanishAt + 20 ? walkPose(0, 0) : walkPose(phase, 0.8)} />;
        })}
        {/* 湯気：いつも屋根から立ちのぼり、消えるときは大きくふくらむ */}
        {steam.map((s, i) => {
          const t = (f * s.sp + s.ph) % 1;
          const boost = k;
          const y = s.y0 + t * (6 + boost * 8);
          const sc = s.s * (0.6 + t * 1.4) * (1 + boost * 1.6);
          const o = (0.12 + boost * 0.35) * Math.sin(t * Math.PI) * (i < 16 || boost > 0.05 ? 1 : 0);
          if (o <= 0.001) return null;
          return (
            <mesh key={i} position={[s.x * (1 + boost * 0.3), y, s.z]} scale={sc}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color="#f4ece4" emissive="#ffd8b0" emissiveIntensity={0.25} transparent opacity={o} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
