import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32, fbm3} from '../lib/rand';
import {Tower} from '../three/Landscape';
import {LIN, sm, textTex} from './kit';

// ---------- 肝臓の CG：健康 → 傷ついた肝臓（ゆっくり回る、医療ホログラムの背景） ----------
const liverGeo = (damage: number) => {
  const g = new THREE.SphereGeometry(1, 96, 64);
  const p = g.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(p.count * 3);
  const healthy = new THREE.Color('#8a2a22'), sick = new THREE.Color('#b8863a'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // 右葉は大きく、左葉は細くとがる。下面は平ら、上面はふくらむ
    const right = x > 0 ? 1.0 : 0.62 + 0.38 * Math.max(0, 1 + x);
    x *= 1.75;
    y *= 0.72 * right * (y > 0 ? 1 : 0.55);
    z *= 0.95 * right;
    y -= (x / 1.75) * 0.18;
    // 表面のうねり。傷つくと、こぶ（結節）が増える
    const n = fbm3(x * 1.6, y * 1.6, z * 1.6, 3, 3);
    const nod = damage * Math.max(0, fbm3(x * 6, y * 6, z * 6, 9, 2)) * 0.22;
    const s = 1 + n * 0.04 + nod;
    p.setXYZ(i, x * s, y * s, z * s);
    c.copy(healthy).lerp(sick, damage * (0.7 + 0.3 * Math.max(0, n * 3)));
    c.offsetHSL(0, 0, n * 0.06 - nod * 0.4);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
};

export const LiverShot: React.FC<{d: number; damage: number; heal?: number}> = ({d, damage, heal = 0}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 0.6, 5.2], look: [0, 0, 0], fov: 38},
    {f: d, pos: [0.6, 0.4, 4.4], look: [0, 0, 0], fov: 36, ease: LIN},
  ];
  const geoA = useMemo(() => liverGeo(0), []);
  const geoB = useMemo(() => liverGeo(1), []);
  const dmg = Math.max(0, damage - heal * sm(f / d) * 0.25);
  const vessels = useMemo(() => {
    const r = mulberry32(3);
    const a: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 7; i++) {
      const pts = [new THREE.Vector3(-0.2, -0.3, 0.2)];
      let p = pts[0].clone();
      for (let k = 0; k < 5; k++) {
        p = p.clone().add(new THREE.Vector3((r() - 0.3) * 0.7, (r() - 0.4) * 0.25, (r() - 0.5) * 0.5));
        pts.push(p);
      }
      a.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035 - i * 0.003, 8, false));
    }
    return a;
  }, []);
  const label = textTex(`liverlabel${damage > 0.5 ? 1 : 0}`, [damage > 0.5 ? '傷ついた肝臓' : '健康な肝臓'], {w: 512, h: 96, bg: 'rgba(0,0,0,0)', fg: damage > 0.5 ? '#ffc86a' : '#9ae8ff', size: 56});
  return (
    <AbsoluteFill>
      <Stage bg="#04101c" shadows={false}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#bfe8ff', '#1a0a0a', 0.7]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} color="#ffffff" />
        <pointLight position={[-3, -1, 2]} intensity={10} distance={10} color="#3ab8ff" />
        {/* ホログラムの床の格子と輪 */}
        <gridHelper args={[14, 28, '#1f6a9a', '#0f3a5a']} position={[0, -1.3, 0]} />
        {[1.8, 2.3, 2.8].map((r, i) => (
          <mesh key={r} position={[0, -1.28, 0]} rotation={[-Math.PI / 2, 0, f * 0.004 * (i % 2 ? 1 : -1)]}>
            <ringGeometry args={[r, r + 0.02, 96, 1, 0, Math.PI * 1.6]} />
            <meshBasicMaterial color="#3ab8ff" transparent opacity={0.5} toneMapped={false} />
          </mesh>
        ))}
        <group rotation={[0.1, f * 0.008, 0.05]}>
          <mesh geometry={geoA}>
            <meshPhysicalMaterial vertexColors roughness={0.32} clearcoat={0.7} clearcoatRoughness={0.25} transparent opacity={1 - dmg} sheen={0.5} sheenColor={new THREE.Color('#ff8a7a')} />
          </mesh>
          {dmg > 0.01 && (
            <mesh geometry={geoB}>
              <meshPhysicalMaterial vertexColors roughness={0.55} clearcoat={0.3} transparent opacity={dmg} />
            </mesh>
          )}
          {/* 血管 */}
          {vessels.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshStandardMaterial color={i % 2 ? '#3a5ad8' : '#c82a3a'} roughness={0.4} emissive={i % 2 ? '#1a2a8a' : '#6a0a1a'} emissiveIntensity={0.4} />
            </mesh>
          ))}
        </group>
        {/* スキャンの光の帯 */}
        <mesh position={[0, -1.3 + ((f * 0.02) % 2.6), 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0, 2.2, 64]} />
          <meshBasicMaterial color="#3ab8ff" transparent opacity={0.06} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.4, 0]}>
          <planeGeometry args={[2.2, 0.42]} />
          <meshBasicMaterial map={label} transparent toneMapped={false} />
        </mesh>
        {/* 背景の浮遊する粒 */}
        {Array.from({length: 60}).map((_, i) => {
          const r = mulberry32(i + 2);
          return (
            <mesh key={`p${i}`} position={[(r() - 0.5) * 12, (r() - 0.5) * 6 + Math.sin(f * 0.02 + i) * 0.2, -3 - r() * 4]} scale={0.02 + r() * 0.03}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#5ac8ff" transparent opacity={0.5} toneMapped={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 夜の道路と救急車：赤い回転灯が、ぬれた路面に映る ----------
export const AmbulanceShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [10, 2.6, 15], look: [2, 1.4, 0], fov: 44},
    {f: d, pos: [5, 2.4, 13], look: [-1, 1.3, 0], fov: 42, ease: LIN},
  ];
  const ax = 9 - Math.min(f, d * 0.8) * 0.09;
  const flash = Math.sin(f * 0.6) > 0 ? 1 : 0.15;
  const flash2 = Math.sin(f * 0.6 + Math.PI) > 0 ? 1 : 0.15;
  const towers = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: 26}).map((_, i) => ({x: -40 + i * 3.4, z: -12 - r() * 8, h: 8 + r() * 22, w: 2.6 + r() * 2, seed: i + 30}));
  }, []);
  const sign = textTex('ambulance', ['救急'], {w: 256, h: 96, bg: '#f4f4f4', fg: '#d8281e', size: 64});
  return (
    <AbsoluteFill>
      <Stage bg="#05070e" shadows={false} fog={['#080c18', 18, 70]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#6a7aaa', '#141010', 0.9]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[-10, 20, 10]} intensity={0.8} color="#8aa0d8" />
        {/* ぬれた路面 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[120, 14]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.12} metalness={0.6} />
        </mesh>
        {Array.from({length: 24}).map((_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-46 + i * 4, 0.01, 0]}>
            <planeGeometry args={[2, 0.15]} />
            <meshBasicMaterial color="#d8d8d0" />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -10]}>
          <planeGeometry args={[120, 10]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.8} />
        </mesh>
        {towers.map((t, i) => (
          <Tower key={i} position={[t.x, 0, t.z]} w={t.w} d={3} h={t.h} color="#6a7080" seed={t.seed} />
        ))}
        {/* 街灯 */}
        {[-24, -12, 0, 12, 24].map((x) => (
          <group key={x} position={[x, 0, -6]}>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 6, 8]} />
              <meshStandardMaterial color="#5a5e64" metalness={0.6} />
            </mesh>
            <mesh position={[0, 6, 0.6]}>
              <boxGeometry args={[0.5, 0.12, 1.4]} />
              <meshBasicMaterial color="#ffe8b0" toneMapped={false} />
            </mesh>
            <pointLight position={[0, 5.6, 1]} intensity={8} distance={12} color="#ffd8a0" />
          </group>
        ))}
        {/* 救急車 */}
        <group position={[ax, 0, 2]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 1.3, 0]}>
            <boxGeometry args={[4.6, 2.0, 2.0]} />
            <meshStandardMaterial color="#f2f2f0" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[2.6, 0.95, 0]}>
            <boxGeometry args={[1.1, 1.3, 1.95]} />
            <meshStandardMaterial color="#f2f2f0" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[2.9, 1.3, 0]}>
            <boxGeometry args={[0.6, 0.55, 1.9]} />
            <meshStandardMaterial color="#1a2430" roughness={0.1} metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.0, 1.01]}>
            <boxGeometry args={[4.6, 0.18, 0.01]} />
            <meshStandardMaterial color="#d8281e" />
          </mesh>
          <mesh position={[0, 1.65, 1.012]}>
            <planeGeometry args={[1.4, 0.52]} />
            <meshStandardMaterial map={sign} />
          </mesh>
          {/* 回転灯 */}
          {[-0.6, 0.6].map((z, i) => (
            <group key={z} position={[1.6, 2.4, z]}>
              <mesh>
                <boxGeometry args={[0.3, 0.16, 0.4]} />
                <meshBasicMaterial color={new THREE.Color('#ff2a1a').multiplyScalar(i ? flash : flash2)} toneMapped={false} />
              </mesh>
              <pointLight intensity={30 * (i ? flash : flash2)} distance={14} color="#ff2a1a" />
            </group>
          ))}
          {[-1.6, 1.6].map((x) =>
            [-0.95, 0.95].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 0.38, z]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.38, 0.38, 0.25, 16]} />
                <meshStandardMaterial color="#141416" />
              </mesh>
            )),
          )}
          <pointLight position={[3.4, 0.9, 0]} intensity={14} distance={12} color="#ffffff" />
        </group>
        {/* 路面に映る赤い光 */}
        <mesh position={[ax, 0.012, 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6, 4]} />
          <meshBasicMaterial color="#ff2a1a" transparent opacity={0.18 * Math.max(flash, flash2)} depthWrite={false} toneMapped={false} />
        </mesh>
      </Stage>
    </AbsoluteFill>
  );
};
