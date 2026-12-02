import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32, fbm3} from '../lib/rand';
import {Tower} from '../three/Landscape';
import {LIN, sm, textTex} from './kit';

// ---------- 肝臓の CG：健康 → 傷ついた肝臓（ゆっくり回る、医療ホログラムの背景） ----------
// 肝臓の形：上から見ると、右（画面左側）の大きな右葉から、細くとがる左葉へ。
// 横隔膜側（上面）はなめらかにふくらみ、下面は平らで少しくぼむ。前のふち（下縁）はうすく鋭い。
// x: 右葉(-) → 左葉(+)、z: 前(+) / 後(-)
const outline = (x: number) => {
  // 前後の幅（z の範囲）：右葉は奥行きが大きく、左葉は細くなる
  const t = (x + 1) / 2; // 0 = 右葉の端, 1 = 左葉の先
  const front = 0.78 - 0.5 * Math.pow(t, 1.4) + 0.08 * Math.sin(t * Math.PI);
  const back = -0.62 + 0.42 * Math.pow(t, 1.8);
  return {front, back};
};
const thick = (x: number, zt: number) => {
  // zt: 0 = 後ろのふち, 1 = 前のふち。後ろが厚く、前へいくほどうすい
  const t = (x + 1) / 2;
  const body = 0.62 * (1 - 0.82 * Math.pow(t, 1.25)) + 0.04;
  const ap = Math.pow(Math.sin(Math.min(1, zt * 1.05 + 0.02) * Math.PI * 0.5 + Math.PI * 0.5), 0.8) * 0.85 + 0.15;
  return body * ap;
};
const liverGeo = (damage: number) => {
  const NU = 140, NV = 70;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const healthy = new THREE.Color('#6e1f1a'), healthy2 = new THREE.Color('#8a2e24'), sick = new THREE.Color('#b8883e'), sick2 = new THREE.Color('#8a5a2a');
  const c = new THREE.Color();
  // 上面と下面を、まわりのふちでつなぐ1枚の面（u: x方向、v: 0〜1 で下面→ふち→上面→ふち）
  for (let j = 0; j <= NV; j++) {
    const v = j / NV; // 0..1 を一周
    const ang = v * Math.PI * 2;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      // 右葉の端と左葉の先を丸くするため、x を端でしぼる
      const x = -1 + 2 * u;
      const {front, back} = outline(x);
      const endK = Math.sin(u * Math.PI); // 両端で 0
      const zc = (front + back) / 2, zr = ((front - back) / 2) * Math.pow(endK, 0.35);
      const z = zc + Math.cos(ang) * zr;
      const zt = (z - back) / Math.max(0.01, front - back);
      const h = thick(x, zt) * Math.pow(endK, 0.45);
      let y = Math.sin(ang);
      // 上面はふくらみ、下面は平らぎみ（右葉の下に少しくぼみ）
      y = y > 0 ? y * h : y * h * 0.38 - (x < 0 ? 0.04 * Math.sin(u * Math.PI * 2) * (1 - zt) : 0);
      // 鎌状間膜のあたり（x≈0.15）で上面がわずかにくぼむ
      if (y > 0) y -= 0.05 * Math.exp(-Math.pow((x - 0.15) / 0.06, 2)) * h * 3;
      // 前のふちの切れこみ（肝円索の切痕）
      let zz = z;
      // 左葉の先は少し上（後ろ）へそり上がる
      const tt = (x + 1) / 2;
      if (tt > 0.55) zz -= 0.16 * Math.pow((tt - 0.55) / 0.45, 2);
      if (zt > 0.85) zz -= 0.07 * Math.exp(-Math.pow((x - 0.12) / 0.05, 2));
      // 表面の小さなゆらぎと、傷んだときの結節（こぶ）
      const n = fbm3(x * 2.4, y * 2.4, zz * 2.4, 3, 3);
      const nod = damage * Math.max(0, fbm3(x * 9, y * 9, zz * 9, 9, 2) - 0.05) * 0.16;
      const sc = (1 + n * 0.02) * (1 - damage * 0.1);
      const nx = x * 1.55, ny = y, nz = zz;
      const len = Math.hypot(nx, ny * 1.4, nz) || 1;
      pos.push(nx * sc + (nx / len) * nod, ny * sc + (ny / len) * nod * 1.4, nz * sc + (nz / len) * nod);
      const k = 0.5 + 0.5 * n * 3;
      c.copy(healthy).lerp(healthy2, Math.max(0, Math.min(1, k)));
      if (damage > 0) {
        const s = sick.clone().lerp(sick2, Math.max(0, Math.min(1, k + nod * 4)));
        c.lerp(s, damage * 0.85);
        c.offsetHSL(0, -0.05 * damage, -nod * 0.5);
      }
      // 前面の鎌状間膜：うすい白いすじ
      if (y > 0) c.lerp(new THREE.Color('#e8c8b8'), 0.55 * Math.exp(-Math.pow((x - 0.15) / 0.012, 2)) * (1 - damage * 0.6));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i, b = a + NU + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// 胆のう（右葉の下面、前のふちから少しのぞく）
const gallGeo = (() => {
  let gg: THREE.LatheGeometry | null = null;
  return () => {
    if (gg) return gg;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * (0.06 + 0.1 * t) + 0.001, t * 0.42));
    }
    gg = new THREE.LatheGeometry(pts, 24);
    return gg;
  };
})();

export const LiverShot: React.FC<{d: number; damage: number; heal?: number}> = ({d, damage, heal = 0}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 0.6, 5.2], look: [0, 0, 0], fov: 38},
    {f: d, pos: [0.6, 0.4, 4.4], look: [0, 0, 0], fov: 36, ease: LIN},
  ];
  const geoA = useMemo(() => liverGeo(0), []);
  const geoB = useMemo(() => liverGeo(1), []);
  void heal;
  const dmg = damage;
  // 正面から見た座標（右葉は画面の左）。血管は肝臓のうしろ・下面の肝門に集まる
  const vessels = useMemo(() => {
    const tube = (pts: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, r, 14, false);
    return [
      // 下大静脈：うしろを縦に通る
      {g: tube([[-0.42, -1.25, -0.42], [-0.4, -0.5, -0.46], [-0.38, 0.3, -0.44], [-0.36, 1.0, -0.36]], 0.085), c: '#3a4ab8', e: '#141c5a'},
      // 門脈：下から肝門へ入り、左右に分かれる
      {g: tube([[0.05, -1.3, -0.12], [0.0, -0.85, -0.2], [-0.08, -0.45, -0.3]], 0.07), c: '#5a4aa8', e: '#1e1a4a'},
      {g: tube([[-0.08, -0.45, -0.3], [-0.5, -0.3, -0.34]], 0.045), c: '#5a4aa8', e: '#1e1a4a'},
      {g: tube([[-0.08, -0.45, -0.3], [0.45, -0.22, -0.28]], 0.04), c: '#5a4aa8', e: '#1e1a4a'},
      // 肝動脈
      {g: tube([[0.25, -1.3, 0.0], [0.15, -0.85, -0.08], [0.02, -0.5, -0.22]], 0.03), c: '#d02a30', e: '#5a0a10'},
      // 総胆管：胆のうの近くから下へ
      {g: tube([[-0.22, -0.5, -0.15], [-0.15, -0.9, -0.05], [-0.1, -1.3, 0.02]], 0.028), c: '#4a8a3a', e: '#14300e'},
    ];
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
        <group position={[0, 0.22, 0]} rotation={[0.08, Math.sin(f * 0.006) * 0.6, 0]} scale={1.15}>
          {dmg < 0.5 ? (
            <mesh geometry={geoA} rotation={[Math.PI / 2, 0, 0]}>
              <meshPhysicalMaterial vertexColors roughness={0.38} clearcoat={0.9} clearcoatRoughness={0.18} sheen={0.6} sheenColor={new THREE.Color('#ff9a8a')} sheenRoughness={0.5} />
            </mesh>
          ) : (
            <mesh geometry={geoB} rotation={[Math.PI / 2, 0, 0]}>
              <meshPhysicalMaterial vertexColors roughness={0.6} clearcoat={0.35} clearcoatRoughness={0.4} />
            </mesh>
          )}
          {/* 肝門の血管と胆管 */}
          {vessels.map((v, i) => (
            <mesh key={i} geometry={v.g}>
              <meshPhysicalMaterial color={v.c} roughness={0.35} clearcoat={0.6} emissive={v.e} emissiveIntensity={0.35} />
            </mesh>
          ))}
          {/* 胆のう */}
          <mesh geometry={gallGeo()} position={[-0.52, -0.95, -0.05]} rotation={[-0.35, 0, -0.25]}>
            <meshPhysicalMaterial color={damage > 0.5 ? '#6a8a3a' : '#4a8a4a'} roughness={0.3} clearcoat={0.8} transparent opacity={0.92} />
          </mesh>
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
