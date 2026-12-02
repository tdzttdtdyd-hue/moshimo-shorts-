import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {Forest, SkyDome, TreeSpec} from '../three/Landscape';

// 無人島の舞台（「もしも無人島にワープしたら？」の島を流用し、影が落ちるようにした）
// ---------- 島 ----------
export type Sky = 'day' | 'noon' | 'sunset' | 'night';
export const SKIES: Record<Sky, {top: string; horizon: string; sun: V3; sunColor: string; light: number; lightColor: string; hemi: number; bg: string}> = {
  day: {top: '#5aa8e8', horizon: '#d8eefa', sun: [0.5, 0.6, -0.6], sunColor: '#fff6dc', light: 2.0, lightColor: '#fff4e0', hemi: 1.0, bg: '#bfe0f5'},
  noon: {top: '#3f95e0', horizon: '#cfeaf8', sun: [0.2, 0.9, -0.3], sunColor: '#ffffff', light: 2.4, lightColor: '#ffffff', hemi: 1.1, bg: '#bfe0f5'},
  sunset: {top: '#4a5a9a', horizon: '#ffa868', sun: [0.0, 0.06, -1], sunColor: '#ffd08a', light: 1.5, lightColor: '#ffb070', hemi: 0.7, bg: '#f0a070'},
  night: {top: '#050a1e', horizon: '#18264a', sun: [0.3, 0.5, -0.8], sunColor: '#cfdcff', light: 0.35, lightColor: '#9fb4ff', hemi: 0.35, bg: '#0a1228'},
};
export const PALMS: {p: V3; h: number; lean: number; ry: number}[] = [
  {p: [-3.2, 0, -2.5], h: 5.2, lean: 0.25, ry: 0.4},
  {p: [-1.4, 0, -4.2], h: 6.0, lean: 0.15, ry: -0.6},
  {p: [2.8, 0, -3.4], h: 5.5, lean: 0.3, ry: 2.6},
  {p: [4.6, 0, -1.2], h: 4.8, lean: 0.2, ry: 2.0},
  {p: [-5.2, 0, 0.6], h: 5.0, lean: 0.35, ry: 0.9},
];
// ヤシの木：しなった幹（節の輪と、ひし形の模様）、葉軸に小葉が並ぶ羽根状の葉（先が垂れる）、枯れ葉、ヤシの実の房
const trunkTex = () => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8a6e4e';
  g.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 512; y += 22) {
    g.fillStyle = '#5e4630';
    g.fillRect(0, y, 128, 4);
    g.fillStyle = 'rgba(180,150,110,0.5)';
    g.fillRect(0, y + 5, 128, 3);
    for (let x = (y / 22) % 2 ? 0 : 16; x < 128; x += 32) {
      g.fillStyle = 'rgba(70,52,34,0.45)';
      g.beginPath();
      g.moveTo(x, y + 6);
      g.lineTo(x + 16, y + 14);
      g.lineTo(x, y + 22);
      g.lineTo(x - 16, y + 14);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let TRUNK_TEX: THREE.Texture | null = null;

// 1 枚の葉：葉軸の曲線に沿って、左右に細い小葉を並べたジオメトリ（頂点カラーで根元は黄緑、先は濃い緑）
const frondGeo = (len: number, droop: number, seed: number, dead = false) => {
  const r = mulberry32(seed);
  const pos: number[] = [];
  const col: number[] = [];
  const cBase = new THREE.Color(dead ? '#a8844a' : '#8ab048');
  const cTip = new THREE.Color(dead ? '#7a5a32' : '#2f6a2a');
  const mid = (t: number) => new THREE.Vector3(t * len, Math.sin(t * Math.PI * 0.6) * len * 0.28 - t * t * droop * len, 0);
  const N = 34;
  for (let i = 1; i < N; i++) {
    const t = i / N;
    const p = mid(t);
    const tan = mid(Math.min(1, t + 0.02)).sub(mid(Math.max(0, t - 0.02))).normalize();
    const L = (0.15 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.05))) * len * 0.36;
    for (const s of [-1, 1]) {
      // 小葉：外へ、少し前へ、そして下へ垂れる細い三角形を 2 枚（表裏）
      const dir = new THREE.Vector3(tan.x * 0.45, -0.35 - r() * 0.2 - t * 0.3, s * 1).normalize();
      const tip = p.clone().add(dir.multiplyScalar(L));
      // 細長い小葉（根元の幅 w、先に向かって細くなる四角形＝三角形 2 枚）
      const w = 0.022 * len * (1 - t * 0.4);
      const a = p.clone().add(tan.clone().multiplyScalar(-w));
      const b = p.clone().add(tan.clone().multiplyScalar(w));
      const mid2 = p.clone().lerp(tip, 0.55);
      const c = mid2.clone().add(tan.clone().multiplyScalar(w * 1.3));
      const d = mid2.clone().add(tan.clone().multiplyScalar(-w * 1.3));
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z, d.x, d.y, d.z, c.x, c.y, c.z, tip.x, tip.y, tip.z);
      const c0 = cBase.clone().lerp(cTip, t * 0.7 + r() * 0.15);
      const c1 = c0.clone().multiplyScalar(0.85);
      const c2 = c0.clone().multiplyScalar(0.7);
      for (const cc of [c0, c0, c1, c0, c1, c1, c1, c1, c2]) col.push(cc.r, cc.g, cc.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const ribPts = Array.from({length: 12}).map((_, i) => mid(i / 11));
  const rib = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 24, 0.025 * len, 5, false);
  return {leaf: g, rib};
};
const FRONDS = Array.from({length: 14}).map((_, i) => ({...frondGeo(2.3 + (i % 3) * 0.25, 0.55 + (i % 4) * 0.12, i + 1, false), dead: false}));
const DEAD = Array.from({length: 3}).map((_, i) => ({...frondGeo(1.8, 0.9, 50 + i, true), dead: true}));

export const Palm: React.FC<{p: V3; h: number; lean: number; ry: number; f: number; coconut?: boolean}> = ({p, h, lean, ry, f, coconut = true}) => {
  if (!TRUNK_TEX) TRUNK_TEX = trunkTex();
  const curve = useMemo(() => {
    const pts = Array.from({length: 9}).map((_, i) => {
      const t = i / 8;
      return new THREE.Vector3(Math.sin(t * lean * 2.2) * h * 0.38, t * h, 0);
    });
    return new THREE.CatmullRomCurve3(pts);
  }, [h, lean]);
  const trunk = useMemo(() => {
    const g = new THREE.TubeGeometry(curve, 40, 1, 14, false);
    // 根元を太く、上へ細く
    const pa = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) {
      const seg = Math.floor(i / 15);
      const t = seg / 40;
      const c = curve.getPoint(t);
      v.fromBufferAttribute(pa, i).sub(c);
      const r = 0.2 * (1 - t * 0.45) + (t < 0.06 ? (0.06 - t) * 2.2 : 0);
      v.normalize().multiplyScalar(r);
      pa.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z);
    }
    g.computeVertexNormals();
    return g;
  }, [curve]);
  const top = curve.getPoint(1);
  const sway = 0.05 * Math.sin(f * 0.05 + p[0]) + 0.02 * Math.sin(f * 0.13 + p[2]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh geometry={trunk} castShadow receiveShadow>
        <meshStandardMaterial map={TRUNK_TEX} roughness={0.95} />
      </mesh>
      <group position={top.toArray() as V3} rotation={[0, 0, sway]}>
        {/* 葉の付け根のふくらみ */}
        <mesh position={[0, -0.15, 0]} scale={[0.26, 0.35, 0.26]} castShadow>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#6a5a32" roughness={1} />
        </mesh>
        {FRONDS.map((fr, i) => {
          const a = (i / FRONDS.length) * Math.PI * 2 + (i % 2) * 0.2;
          const tilt = i % 3 === 0 ? 0.35 : i % 3 === 1 ? 0.05 : -0.2;
          const flutter = Math.sin(f * 0.11 + i * 1.7) * 0.04;
          return (
            <group key={i} rotation={[0, a, tilt + flutter]}>
              <mesh geometry={fr.leaf} castShadow>
                <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.8} />
              </mesh>
              <mesh geometry={fr.rib}>
                <meshStandardMaterial color="#9a8a4a" roughness={0.9} />
              </mesh>
            </group>
          );
        })}
        {DEAD.map((fr, i) => (
          <group key={`d${i}`} position={[0, -0.25, 0]} rotation={[0, i * 2.1 + 0.5, -1.15]}>
            <mesh geometry={fr.leaf} castShadow>
              <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={1} />
            </mesh>
            <mesh geometry={fr.rib}>
              <meshStandardMaterial color="#7a6034" roughness={1} />
            </mesh>
          </group>
        ))}
        {coconut &&
          [0, 1.1, 2.2, 3.3, 4.4, 5.5].map((a, i) => (
            <mesh key={i} position={[Math.cos(a) * 0.2, -0.32 - (i % 2) * 0.1, Math.sin(a) * 0.2]} scale={[1, 1.15, 1]} castShadow>
              <sphereGeometry args={[0.13, 14, 12]} />
              <meshStandardMaterial color={i % 3 ? '#5e4a26' : '#7a8a3a'} roughness={0.85} />
            </mesh>
          ))}
      </group>
    </group>
  );
};

// 島の形：手前の浜（z ≈ 11）から奥へ広がり、奥に山がある
export const IC_Z = -29; // 島の中心（ワールド z）
export const IR = 40; // 島の半径
export const MT: [number, number] = [8, -44]; // 山の位置（ワールド x, z）
export const islandH = (x: number, z: number) => {
  const r = Math.hypot(x, z - IC_Z);
  const n = fbm3(x * 0.15, 0, z * 0.15, 5, 3);
  const beach = Math.min(1, Math.max(0, (IR - r) / 7)) * 0.62 - 0.42;
  const md = Math.hypot(x - MT[0], z - MT[1]);
  const mt = 24 * Math.exp(-(md * md) / (2 * 9 * 9)) + 5 * Math.exp(-((x + 14) ** 2 + (z + 40) ** 2) / (2 * 7 * 7));
  const inland = Math.min(1, Math.max(0, (IR - 14 - r) / 6));
  return beach + (mt + Math.max(0, n) * 1.5) * inland + n * 0.04;
};
const EXTRA_PALMS = (() => {
  const r = mulberry32(77);
  const out: {p: V3; h: number; lean: number; ry: number}[] = [];
  while (out.length < 34) {
    const a = r() * Math.PI * 2, d = IR - 6 - r() * 6;
    const x = Math.sin(a) * d, z = IC_Z + Math.cos(a) * d;
    if (Math.abs(x) < 12 && z > -12) continue; // 撮影している場所はあける
    out.push({p: [x, islandH(x, z) - 0.05, z], h: 4.5 + r() * 2, lean: 0.1 + r() * 0.3, ry: r() * 6});
  }
  return out;
})();
const JUNGLE: TreeSpec[] = (() => {
  const r = mulberry32(91);
  const out: TreeSpec[] = [];
  while (out.length < 260) {
    const x = (r() - 0.5) * 70, z = IC_Z + (r() - 0.5) * 60;
    const rr = Math.hypot(x, z - IC_Z);
    if (rr > IR - 14) continue;
    if (z > -16) continue;
    const h = islandH(x, z);
    if (h > 13) continue;
    out.push({x, z, s: 1.6 + r() * 1.6, type: r() < 0.25 ? 'pine' : 'round', y: h - 0.1});
  }
  return out;
})();
const ROCKS = (() => {
  const r = mulberry32(3);
  return Array.from({length: 26}).map(() => {
    const a = r() * Math.PI * 2, d = 6 + r() * 5;
    return {p: [Math.cos(a) * d, 0.05, Math.sin(a) * d - 2] as V3, s: 0.2 + r() * 0.5};
  });
})();
export const Island: React.FC<{f: number; sky?: Sky; children?: React.ReactNode; water?: number}> = ({f, sky = 'day', children, water = 0}) => {
  const S = SKIES[sky];
  const sand = useMemo(() => {
    const g = new THREE.PlaneGeometry(2 * IR + 6, 2 * IR + 6, 140, 140);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) + IC_Z;
      const r = Math.hypot(x, z - IC_Z);
      const h = islandH(x, z);
      p.setY(i, r > IR + 1 ? -1.5 : h);
      const n = fbm3(x * 0.3, 0, z * 0.3, 5, 3);
      const inland = Math.min(1, Math.max(0, (IR - 14 - r) / 4));
      c.set('#e8d6a8').lerp(new THREE.Color('#c9b27e'), Math.max(0, n * 2));
      c.lerp(new THREE.Color(h > 9 ? '#5a7a3a' : '#5f9a40'), inland);
      if (h > 12) c.lerp(new THREE.Color('#8a8070'), Math.min(1, (h - 12) / 3));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <SkyDome top={S.top} horizon={S.horizon} sunDir={S.sun} sunColor={S.sunColor} sunPower={sky === 'sunset' ? 10 : 30} />
      <hemisphereLight args={[S.horizon, '#8a7a5a', S.hemi]} />
      <ambientLight intensity={sky === 'night' ? 0.15 : 0.3} />
      <directionalLight position={[S.sun[0] * 40, Math.max(6, S.sun[1] * 40), S.sun[2] * 40 + 10]} intensity={S.light} color={S.lightColor} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={45} shadow-camera-bottom={-45} shadow-camera-far={160} shadow-bias={-0.0004} />
      <directionalLight position={[4, 6, 14]} intensity={sky === 'night' ? 0.25 : 0.6} color="#ffffff" />
      <mesh geometry={sand} position={[0, 0, IC_Z]} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      {/* 海（浅瀬は明るく） */}
      <mesh position={[0, -0.12 + water + 0.02 * Math.sin(f * 0.06), 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color={sky === 'night' ? '#0d2a48' : sky === 'sunset' ? '#3a5f8a' : '#2a8fb8'} roughness={0.15} metalness={0.2} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, -0.1, IC_Z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[IR - 0.8, IR + 2.5, 128]} />
        <meshBasicMaterial color={sky === 'night' ? '#20507a' : '#7fe0e0'} transparent opacity={0.35 + 0.1 * Math.sin(f * 0.08)} depthWrite={false} />
      </mesh>
      {PALMS.map((pl, i) => (
        <Palm key={i} {...pl} f={f} />
      ))}
      {EXTRA_PALMS.map((pl, i) => (
        <Palm key={'x' + i} {...pl} f={f} />
      ))}
      <Forest trees={JUNGLE} seed={5} />
      {ROCKS.map((r, i) => (
        <mesh key={i} position={r.p} scale={[r.s, r.s * 0.6, r.s]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#8a8478" roughness={1} flatShading />
        </mesh>
      ))}
      {children}
    </>
  );
};
export const IslandStage: React.FC<{f: number; cam: CamKey[]; sky?: Sky; children?: React.ReactNode; shakes?: {from: number; dur: number; amp: number}[]; water?: number}> = ({f, cam, sky = 'day', children, shakes, water}) => (
  <Stage bg={SKIES[sky].bg} shadows>
    <CameraRig keys={cam} shakes={shakes} />
    <Island f={f} sky={sky} water={water}>
      {children}
    </Island>
  </Stage>
);

// 小物
export const Coconut: React.FC<{p?: V3; s?: number}> = ({p = [0, -0.1, 0.04], s = 1}) => (
  <mesh position={p} scale={s}>
    <sphereGeometry args={[0.14, 12, 10]} />
    <meshStandardMaterial color="#6b4a2a" roughness={0.9} />
  </mesh>
);
// たき火：大小の石の囲い・灰の床・樹皮のある薪（先は焦げて赤く光る）・何層もの炎・おき火・火の粉・煙・ゆらぐ明かり
const barkTex = () => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4a3422';
  g.fillRect(0, 0, 128, 128);
  const r = mulberry32(9);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(30,20,12,0.6)' : 'rgba(120,90,60,0.4)';
    g.fillRect(r() * 128, 0, 1 + r() * 3, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let BARK: THREE.Texture | null = null;
// 炎の形（下がふくらみ、上がとがる）を回転体で
const FLAME = new THREE.LatheGeometry(
  [[0, 0], [0.09, 0.03], [0.14, 0.12], [0.13, 0.24], [0.09, 0.36], [0.045, 0.47], [0, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)),
  14,
);
const STONES = (() => {
  const r = mulberry32(17);
  return Array.from({length: 13}).map((_, i) => {
    const a = (i / 13) * Math.PI * 2 + r() * 0.15;
    const s = 0.09 + r() * 0.07;
    return {x: Math.cos(a) * (0.5 + r() * 0.05), z: Math.sin(a) * (0.5 + r() * 0.05), s, sy: 0.6 + r() * 0.4, ry: r() * 3, c: ['#7a766e', '#6a665e', '#8a847a', '#5e5a54'][i % 4]};
  });
})();
const nz = (t: number, s: number) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.7 + s * 1.7) * 0.3 + Math.sin(t * 5.1 + s * 0.3) * 0.2;

export const Campfire: React.FC<{p: V3; f: number; k: number; smoke?: number}> = ({p, f, k, smoke = 0}) => {
  if (!BARK) BARK = barkTex();
  const t = f * 0.25;
  const flick = 0.85 + 0.15 * nz(t, 1);
  return (
    <group position={p}>
      {/* 灰の床と、焦げた地面 */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.62, 28]} />
        <meshStandardMaterial color="#3a3430" roughness={1} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.38, 24]} />
        <meshStandardMaterial color="#8a8480" roughness={1} />
      </mesh>
      {/* 石の囲い */}
      {STONES.map((s, i) => (
        <mesh key={i} position={[s.x, s.s * s.sy * 0.6, s.z]} rotation={[0, s.ry, 0]} scale={[s.s, s.s * s.sy, s.s * 1.1]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={s.c} roughness={0.95} flatShading />
        </mesh>
      ))}
      {/* 薪（三角すいに組む）：樹皮・焦げた先・光る切り口 */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} rotation={[0, (i / 6) * Math.PI * 2, 0]}>
          <group position={[0.2, 0.17, 0]} rotation={[0, 0, 0.95]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.04, 0.05, 0.62, 10]} />
              <meshStandardMaterial map={BARK} roughness={1} />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <cylinderGeometry args={[0.042, 0.04, 0.09, 10]} />
              <meshStandardMaterial color="#1a1210" emissive="#ff4a10" emissiveIntensity={k * (0.6 + 0.6 * nz(t, i))} roughness={1} />
            </mesh>
          </group>
        </group>
      ))}
      {/* おき火 */}
      {k > 0 &&
        Array.from({length: 14}).map((_, i) => {
          const r = mulberry32(i + 3);
          return (
            <mesh key={`e${i}`} position={[(r() - 0.5) * 0.4, 0.03, (r() - 0.5) * 0.4]} scale={0.03 + r() * 0.03}>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color="#2a1a10" emissive={r() < 0.5 ? '#ff5a10' : '#ff9a30'} emissiveIntensity={k * (1 + nz(t * 1.5, i))} />
            </mesh>
          );
        })}
      {/* 炎：外側の赤橙・中の橙・芯の黄色を、それぞれゆらしながら重ねる */}
      {k > 0 &&
        [
          {c: '#ff4a10', s: 1.25, o: 0.55, n: 5, r: 0.12},
          {c: '#ff8a20', s: 1.0, o: 0.75, n: 4, r: 0.08},
          {c: '#ffd860', s: 0.65, o: 0.9, n: 3, r: 0.04},
        ].map((L, li) =>
          Array.from({length: L.n}).map((_, j) => {
            const a = (j / L.n) * Math.PI * 2 + li;
            const h = L.s * k * (0.85 + 0.3 * nz(t * (1.4 + li * 0.3), j * 3 + li));
            return (
              <mesh key={`${li}${j}`} geometry={FLAME} position={[Math.cos(a) * L.r, 0.06, Math.sin(a) * L.r]} rotation={[nz(t, j) * 0.12, a, nz(t * 1.2, j + 5) * 0.15]} scale={[L.s * k * 0.9, h, L.s * k * 0.9]}>
                <meshBasicMaterial color={L.c} transparent opacity={L.o} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
              </mesh>
            );
          }),
        )}
      {/* 火の粉 */}
      {k > 0 &&
        Array.from({length: 16}).map((_, i) => {
          const ph = ((f * 0.022 + i / 16) % 1);
          const r = mulberry32(i * 7);
          return (
            <mesh key={`s${i}`} position={[(r() - 0.5) * 0.3 + Math.sin(ph * 6 + i) * 0.15 * ph, 0.25 + ph * 2.4 * k, (r() - 0.5) * 0.3]} scale={0.012 * (1 - ph)}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#ffb040" toneMapped={false} />
            </mesh>
          );
        })}
      {/* 煙 */}
      {smoke > 0 &&
        Array.from({length: 12}).map((_, i) => {
          const ph = ((f * 0.008 + i / 12) % 1);
          return (
            <mesh key={'m' + i} position={[Math.sin(i * 2.3 + ph * 3) * 0.3 * ph + ph * 0.6, 0.7 + ph * 3.2, Math.cos(i) * 0.15 * ph]} scale={0.12 + ph * 0.55}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#b8b4b0" transparent opacity={(1 - ph) * 0.32 * smoke} depthWrite={false} />
            </mesh>
          );
        })}
      {/* 明かり（ちらつく）と、地面を照らす輪 */}
      {k > 0 && (
        <>
          <pointLight position={[0, 0.55, 0]} intensity={9 * k * flick} distance={9} color="#ff8a3a" />
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.6, 32]} />
            <meshBasicMaterial color="#ff7a20" transparent opacity={0.12 * k * flick} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  );
};
