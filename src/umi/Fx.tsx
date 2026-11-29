import React, {useMemo} from 'react';
import * as THREE from 'three';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {mapTexture, polys} from '../bh/Map';
import {sampleLand, worldMask} from '../three/worldMask';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ---------- 海岸と海底の地形 ----------
// z>0 が陸（岸）、z<0 が沖。沖へ行くほど深くなる。y は高さ（海面 = 0）
export const seabedY = (x: number, z: number) => {
  if (z > 2) return 1.2 + fbm3(x * 0.03, z * 0.03, 1, 3, 3) * 0.6; // 陸
  const d = -z;
  const base = -(d < 12 ? d * 0.18 : 2.16 + (d - 12) * 0.075);
  const n = fbm3(x * 0.04, z * 0.04, 2, 5, 4) * (1.2 + d * 0.012) + fbm3(x * 0.2, z * 0.2, 4, 6, 2) * 0.25;
  // 岸と海底をなめらかにつなぐ
  const k = clamp01((2 - z) / 6);
  return (1.2) * (1 - k) + (base + n) * k;
};
const COL = {
  land: new THREE.Color('#8a8a84'),
  sand: new THREE.Color('#d8c49a'),
  wet: new THREE.Color('#9a8a6a'),
  mud: new THREE.Color('#6a6050'),
  deep: new THREE.Color('#4a4438'),
  weed: new THREE.Color('#3a5a2a'),
};
export const Seabed: React.FC<{size?: number; seg?: number; z0?: number}> = ({size = 420, seg = 260, z0 = -170}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(0, 0, z0);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const y = seabedY(x, z);
      p.setY(i, y);
      const n = fbm3(x * 0.05, z * 0.05, 7, 8, 3);
      if (z > 3) c.copy(COL.land).lerp(new THREE.Color('#6a7a4a'), clamp01(n + 0.3));
      else if (y > -0.6) c.copy(COL.sand);
      else {
        const t = clamp01(-y / 26);
        c.copy(COL.wet).lerp(COL.mud, t * 1.2).lerp(COL.deep, clamp01(t * 1.6 - 0.6));
        if (n > 0.18 && y > -8) c.lerp(COL.weed, 0.7);
        c.multiplyScalar(0.9 + n * 0.3);
      }
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [size, seg, z0]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={0.75} metalness={0.05} />
    </mesh>
  );
};
// 海面（level の高さまで下がっていく）
export const Water: React.FC<{level: number; f: number; size?: number; z0?: number}> = ({level, f, size = 420, z0 = -172}) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(size, size, 120, 120).rotateX(-Math.PI / 2).translate(0, 0, z0), [size, z0]);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, Math.sin(x * 0.15 + f * 0.12) * 0.12 + Math.sin(z * 0.11 - f * 0.1) * 0.15);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[0, level, 0]}>
      <meshStandardMaterial color="#2a6a98" roughness={0.12} metalness={0.25} transparent opacity={0.93} />
    </mesh>
  );
};

// ---------- 漁船 ----------
export const Boat: React.FC<{p: V3; ry: number; roll?: number; pitch?: number; c?: string; s?: number}> = ({p, ry, roll = 0, pitch = 0, c = '#f2f2ee', s = 1}) => {
  const hull = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-1.4, -4);
    sh.lineTo(1.4, -4);
    sh.lineTo(1.5, 1.5);
    sh.quadraticCurveTo(1.2, 3.6, 0, 4.6);
    sh.quadraticCurveTo(-1.2, 3.6, -1.5, 1.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 1.6, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2});
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  return (
    <group position={p} rotation={[pitch, ry, roll]} scale={s}>
      <mesh geometry={hull} position={[0, -0.6, 0]}>
        <meshStandardMaterial color={c} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.45, 0.2]}>
        <boxGeometry args={[3.0, 0.35, 8.2]} />
        <meshStandardMaterial color="#c83a2a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.6, -1.6]}>
        <boxGeometry args={[2.2, 1.6, 2.2]} />
        <meshStandardMaterial color="#e8eaee" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.8, -0.48]}>
        <boxGeometry args={[1.9, 0.5, 0.05]} />
        <meshStandardMaterial color="#2a3a4a" roughness={0.2} />
      </mesh>
      <mesh position={[0, 3.4, -1.6]}>
        <cylinderGeometry args={[0.06, 0.08, 2.2, 6]} />
        <meshStandardMaterial color="#d8d8d8" />
      </mesh>
    </group>
  );
};

// ---------- はねる魚 ----------
export const FlopFish: React.FC<{p: V3; f: number; seed?: number; s?: number}> = ({p, f, seed = 0, s = 1}) => {
  const ph = (f * 0.22 + seed * 1.7) % (Math.PI * 2);
  const hop = Math.max(0, Math.sin(ph)) * 0.35;
  const bend = Math.sin(f * 0.6 + seed) * 0.5;
  return (
    <group position={[p[0], p[1] + 0.12 + hop, p[2]]} rotation={[0, seed * 2, Math.PI / 2 + bend * 0.3]} scale={s}>
      <mesh scale={[0.12, 0.22, 0.55]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color="#c8d4e0" metalness={0.15} roughness={0.3} />
      </mesh>
      <group position={[0, 0, -0.5]} rotation={[0, bend, 0]}>
        <mesh position={[0, 0, -0.15]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.3, 0.32]} />
          <meshStandardMaterial color="#7a8a98" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

// ---------- 海がなくなった日本付近の地図 ----------
export const MAPB = {lon0: 124.5, lon1: 136.5, lat0: 29.5, lat1: 39.5};
const dryCache: Record<string, THREE.CanvasTexture> = {};
export const dryMapTexture = (W = 2048, H = 2048) => {
  const key = `${W}`;
  if (dryCache[key]) return dryCache[key];
  const b = MAPB;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const X = (lon: number) => ((lon - b.lon0) / (b.lon1 - b.lon0)) * W;
  const Y = (lat: number) => ((b.lat1 - lat) / (b.lat1 - b.lat0)) * H;
  // 海の底（深いほど暗い茶色）：まず全体を深い底の色に
  g.fillStyle = '#5a4634';
  g.fillRect(0, 0, W, H);
  const path = new Path2D();
  for (const poly of polys())
    for (const ring of poly) {
      ring.forEach(([lon, lat], i) => (i === 0 ? path.moveTo(X(lon), Y(lat)) : path.lineTo(X(lon), Y(lat))));
      path.closePath();
    }
  // 陸のまわりの浅い海（大陸だな）：ぼかした明るい砂色
  g.save();
  g.filter = 'blur(40px)';
  g.strokeStyle = '#a88a62';
  g.lineWidth = 140;
  g.stroke(path);
  g.filter = 'blur(14px)';
  g.strokeStyle = '#c8aa7a';
  g.lineWidth = 50;
  g.stroke(path);
  g.restore();
  // 海底の模様
  const n = document.createElement('canvas');
  n.width = n.height = 256;
  const ng = n.getContext('2d')!;
  const img = ng.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const v = fbm3(x * 0.03, y * 0.03, 0.5, 9, 4);
      const i4 = (y * 256 + x) * 4;
      img.data[i4] = img.data[i4 + 1] = img.data[i4 + 2] = v > 0 ? 255 : 0;
      img.data[i4 + 3] = Math.min(255, Math.abs(v) * 160);
    }
  ng.putImageData(img, 0, 0);
  g.globalAlpha = 0.25;
  g.drawImage(n, 0, 0, W, H);
  g.globalAlpha = 1;
  // 陸（いまの日本・朝鮮半島など）
  g.fillStyle = '#7f9e5a';
  g.fill(path, 'evenodd');
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 3;
  g.stroke(path);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  dryCache[key] = t;
  return t;
};
export const blueMapTexture = () => mapTexture(MAPB, 2048, 2048, 0, false, true).tex;
// 経度・緯度 → 地図の上の座標（地図の幅 W 単位、中心が原点）
export const mapXY = (lon: number, lat: number, W: number, H: number): [number, number] => [((lon - MAPB.lon0) / (MAPB.lon1 - MAPB.lon0) - 0.5) * W, -((MAPB.lat1 - lat) / (MAPB.lat1 - MAPB.lat0) - 0.5) * H];

// ---------- タイタニック号（船首側の残骸） ----------
// 1単位 = 1m。船首は +z。船体の長さ 約140m・幅 約28m
export const TitanicBow: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => {
  const hull = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-14, -70);
    sh.lineTo(14, -70);
    sh.lineTo(14, 30);
    sh.quadraticCurveTo(12, 58, 0, 72);
    sh.quadraticCurveTo(-12, 58, -14, 30);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 19, bevelEnabled: false, curveSegments: 24, steps: 6});
    // 形の +y（船首）がワールドの +z、押し出し方向が下向きになるので、上へずらす
    g.rotateX(Math.PI / 2);
    g.translate(0, 19, 0);
    // 船らしく：下へ行くほど細く、船首は上へそり上がる
    {
      const q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const y = q.getY(i), z = q.getZ(i);
        q.setX(i, q.getX(i) * (0.55 + 0.45 * Math.min(1, y / 12)));
        if (z > 30 && y > 2) q.setY(i, y + ((z - 30) / 42) * 4 * (y / 19));
      }
    }
    // 高さで色分け：下は赤さび、上は黒い船体、ところどころに流れたさび
    const pp = g.attributes.position;
    const cols = new Float32Array(pp.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pp.count; i++) {
      const y = pp.getY(i), z = pp.getZ(i), x = pp.getX(i);
      const n = fbm3(x * 0.1, y * 0.2, z * 0.05, 3, 3);
      if (y < 7) c.set('#7a3a22').lerp(new THREE.Color('#5a2a1a'), clamp01(n + 0.4));
      else c.set('#1e1c1c').lerp(new THREE.Color('#7a4a2a'), clamp01(n * 1.4 + 0.1));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const portholes = useMemo(() => {
    const out: V3[] = [];
    for (let z = -60; z < 40; z += 4) for (const y of [10, 13]) out.push([14.05, y, z]);
    return out;
  }, []);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {/* 海底の泥に少しうまって、前に傾いている */}
      <group rotation={[0.05, 0, 0.04]}>
        <mesh geometry={hull}>
          <meshStandardMaterial vertexColors roughness={0.9} />
        </mesh>
        {/* 甲板 */}
        <mesh position={[0, 19.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[27, 138]} />
          <meshStandardMaterial color="#5a4030" roughness={1} />
        </mesh>
        {/* 上部の構造物（白い部屋がさびている） */}
        <mesh position={[0, 23, -30]}>
          <boxGeometry args={[20, 8, 50]} />
          <meshStandardMaterial color="#a89a88" roughness={0.9} />
        </mesh>
        <mesh position={[0, 28, -38]}>
          <boxGeometry args={[16, 3, 26]} />
          <meshStandardMaterial color="#9a8a78" roughness={0.9} />
        </mesh>
        {/* 船橋とたおれたマスト */}
        <mesh position={[0, 28.5, -8]}>
          <boxGeometry args={[18, 2.2, 4]} />
          <meshStandardMaterial color="#8a7a68" roughness={0.9} />
        </mesh>
        <mesh position={[3, 21.5, 30]} rotation={[0, 0, 1.35]}>
          <cylinderGeometry args={[0.5, 0.6, 26, 10]} />
          <meshStandardMaterial color="#6a3a22" roughness={0.8} />
        </mesh>
        {/* 船首の手すり */}
        <mesh position={[0, 20.2, 50]} rotation={[0, 0, 0]}>
          <torusGeometry args={[11, 0.25, 6, 30, Math.PI]} />
          <meshStandardMaterial color="#5a3a22" />
        </mesh>
        {/* 丸窓 */}
        {portholes.map((q, i) => (
          <mesh key={i} position={q} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.45, 10]} />
            <meshStandardMaterial color="#0a0a0a" />
          </mesh>
        ))}
        {/* 切れた後ろ側（ぎざぎざの断面） */}
        <mesh position={[0, 9, -70.5]}>
          <boxGeometry args={[27, 18, 1]} />
          <meshStandardMaterial color="#3a2218" roughness={1} />
        </mesh>
      </group>
    </group>
  );
};

// ---------- ひび割れた大地 ----------
const crackTex = (() => {
  let t: {map: THREE.CanvasTexture; bump: THREE.CanvasTexture} | null = null;
  return () => {
    if (t) return t;
    const S = 768;
    const r = mulberry32(21);
    const pts = Array.from({length: 220}).map(() => [r() * S, r() * S]);
    const cc = document.createElement('canvas');
    const bc = document.createElement('canvas');
    cc.width = cc.height = bc.width = bc.height = S;
    const cx = cc.getContext('2d')!, bx = bc.getContext('2d')!;
    const ci = cx.createImageData(S, S), bi = bx.createImageData(S, S);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        let d1 = 1e9, d2 = 1e9;
        for (const [px, py] of pts) {
          // 端でつながるように（くり返し模様）
          let dx = Math.abs(x - px), dy = Math.abs(y - py);
          dx = Math.min(dx, S - dx);
          dy = Math.min(dy, S - dy);
          const d = dx * dx + dy * dy;
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) d2 = d;
        }
        const edge = Math.sqrt(d2) - Math.sqrt(d1);
        const crack = edge < 2.2 ? 1 : 0;
        const n = fbm3(x * 0.02, y * 0.02, 1, 4, 3);
        const o = (y * S + x) * 4;
        const base = crack ? [70, 52, 38] : [196 + n * 30, 164 + n * 26, 122 + n * 20];
        ci.data[o] = base[0];
        ci.data[o + 1] = base[1];
        ci.data[o + 2] = base[2];
        ci.data[o + 3] = 255;
        const h = crack ? 0 : Math.min(255, 150 + edge * 6);
        bi.data[o] = bi.data[o + 1] = bi.data[o + 2] = h;
        bi.data[o + 3] = 255;
      }
    cx.putImageData(ci, 0, 0);
    bx.putImageData(bi, 0, 0);
    const map = new THREE.CanvasTexture(cc);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(bc);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    t = {map, bump};
    return t;
  };
})();
export const CrackedGround: React.FC<{size?: number; rep?: number}> = ({size = 400, rep = 40}) => {
  const {map, bump} = useMemo(() => {
    const t = crackTex();
    const m = t.map.clone();
    const b = t.bump.clone();
    m.repeat.set(rep, rep);
    b.repeat.set(rep, rep);
    m.needsUpdate = b.needsUpdate = true;
    return {map: m, bump: b};
  }, [rep]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={map} bumpMap={bump} bumpScale={0.8} roughness={1} />
    </mesh>
  );
};

// ---------- 植物プランクトン（けい藻） ----------
const diatomTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const S = 256;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    const C = S / 2;
    const gr = g.createRadialGradient(C, C, 10, C, C, C);
    gr.addColorStop(0, 'rgba(200,255,200,0.95)');
    gr.addColorStop(0.7, 'rgba(110,210,140,0.85)');
    gr.addColorStop(0.92, 'rgba(220,255,230,0.95)');
    gr.addColorStop(1, 'rgba(220,255,230,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(C, C, C - 2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(40,120,70,0.6)';
    g.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.beginPath();
      g.moveTo(C + Math.cos(a) * 24, C + Math.sin(a) * 24);
      g.lineTo(C + Math.cos(a) * (C - 10), C + Math.sin(a) * (C - 10));
      g.stroke();
    }
    for (let k = 1; k <= 4; k++) {
      g.beginPath();
      g.arc(C, C, 24 + k * 24, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = 'rgba(60,160,90,0.9)';
    g.beginPath();
    g.arc(C, C, 18, 0, Math.PI * 2);
    g.fill();
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
export const Plankton: React.FC<{f: number; n?: number; alive: (i: number) => number; seed?: number}> = ({f, n = 70, alive, seed = 3}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: (r() - 0.5) * 9, y: (r() - 0.5) * 14, z: -r() * 8, s: 0.3 + r() * 0.6, rx: r() * 6, ry: r() * 6, chain: r() < 0.35 ? 2 + Math.floor(r() * 4) : 1, v: r()}));
  }, [n, seed]);
  return (
    <group>
      {items.map((it, i) => {
        const k = alive(i);
        if (k <= 0) return null;
        return (
          <group key={i} position={[it.x + Math.sin(f * 0.01 + it.rx) * 0.3, it.y + Math.sin(f * 0.013 + it.ry) * 0.25, it.z]} rotation={[it.rx + f * 0.004, it.ry + f * 0.006, 0]} scale={it.s * k}>
            {Array.from({length: it.chain}).map((_, j) => (
              <group key={j} position={[0, j * 0.42, 0]}>
                <mesh scale={[1, 1, 0.45]}>
                  <cylinderGeometry args={[0.5, 0.5, 0.4, 32]} />
                  <meshStandardMaterial color="#9ae0b0" transparent opacity={0.55} roughness={0.15} metalness={0.1} emissive="#3a9a5a" emissiveIntensity={0.4} />
                </mesh>
                <mesh position={[0, 0.205, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.5, 32]} />
                  <meshBasicMaterial map={diatomTex()} transparent toneMapped={false} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
};

// ---------- 海がなくなった地球の海底（宇宙から見たときの茶色の模様） ----------
const seabedEquirect = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const W = 1024, H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    const img = g.createImageData(W, H);
    const col = new THREE.Color();
    const mask = worldMask();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const lon = (x / W) * Math.PI * 2, lat = (0.5 - y / H) * Math.PI;
        const vx = Math.cos(lat) * Math.sin(lon), vy = Math.sin(lat), vz = Math.cos(lat) * Math.cos(lon);
        const n = fbm3(vx * 2.5, vy * 2.5, vz * 2.5, 12, 5);
        const ridge = 1 - Math.abs(fbm3(vx * 1.6 + 3, vy * 1.6, vz * 1.6, 13, 4)) * 4;
        col.set('#7a5a3e').lerp(new THREE.Color('#b8946a'), clamp01(n + 0.4)).lerp(new THREE.Color('#d8c0a0'), clamp01(ridge) * 0.5).lerp(new THREE.Color('#5a4434'), clamp01(-n * 1.5));
        const o = (y * W + x) * 4;
        img.data[o] = col.r * 255;
        img.data[o + 1] = col.g * 255;
        img.data[o + 2] = col.b * 255;
        // 陸のところは透明に（いまの大陸はそのまま見せる）
        let lonD = (x / W) * 360 - 90;
        if (lonD > 180) lonD -= 360;
        const latD = 90 - (y / H) * 180;
        img.data[o + 3] = sampleLand(mask, lonD, latD) > 0.5 ? 0 : 255;
      }
    g.putImageData(img, 0, 0);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
export const DrySeaShell: React.FC<{radius: number; k: number; tilt?: number; spin?: number}> = ({radius, k, tilt = 0.41, spin = 0}) => {
  if (k <= 0) return null;
  return (
    <group rotation={[0, 0, tilt]}>
      <mesh rotation={[0, spin, 0]} scale={radius * 1.0025}>
        <sphereGeometry args={[1, 96, 64]} />
        <meshStandardMaterial map={seabedEquirect()} roughness={0.95} transparent opacity={k} alphaTest={0.5} depthWrite={false} />
      </mesh>
    </group>
  );
};
