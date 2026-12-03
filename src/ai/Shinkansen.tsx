import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {House} from '../three/Props';
import {mulberry32} from '../lib/rand';
import {V3} from '../lib/anim';

// 単位はメートル。線路は x 方向。x = 0 で地面ごと切れていて、その先は海
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const DECK = 9; // 高架の上面の高さ
export const RAIL = DECK + 0.9; // 車両の床下（レール面＋α）
export const TRACK_Z = -2.4; // 列車が走る線路（手前側）
const CAR = 25; // 1両の長さ
const NOSE = 11; // 先頭の鼻の長さ
const HALF_W = 1.69, HALF_H = 1.8;

// ---------- 車体：断面（角の丸い四角）を x 方向に並べた筒 ----------
type Ring = {x: number; sz: number; sy: number; yc: number};
const RN = 56;
const ringPt = (th: number, a: number, b: number) => {
  const c = Math.cos(th), s = Math.sin(th);
  const n = 2 / 4.2;
  let z = a * Math.sign(c) * Math.pow(Math.abs(c), n);
  const y = b * Math.sign(s) * Math.pow(Math.abs(s), n);
  // 屋根はすこしすぼまる
  if (y > 0) z *= 1 - 0.1 * (y / b) * (y / b);
  return [y, z];
};
const tubeGeo = (rings: Ring[], uScale: number, capEnd = false) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  rings.forEach((r) => {
    for (let i = 0; i <= RN; i++) {
      const th = (i / RN) * Math.PI * 2;
      const [y, z] = ringPt(th, HALF_W * r.sz, HALF_H * r.sy);
      pos.push(r.x, r.yc + y, z);
      uv.push(r.x / uScale, i / RN);
    }
  });
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < RN; i++) {
      const a = k * (RN + 1) + i, b = a + RN + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  if (capEnd) {
    const last = rings[rings.length - 1];
    const c = pos.length / 3;
    pos.push(last.x + 0.05, last.yc, 0);
    uv.push(last.x / uScale, 0.5);
    const base = (rings.length - 1) * (RN + 1);
    for (let i = 0; i < RN; i++) idx.push(base + i, c, base + i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
// 塗装：白地に青い太線と細線、窓の列（v は断面の一周。0=手前の横、0.25=屋根）
const liveryTex = (windows: boolean) => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f3f4f2';
  g.fillRect(0, 0, 128, 1024);
  const band = (v0: number, v1: number, col: string) => {
    for (const side of [0, 0.5]) {
      const a = side === 0 ? v0 : 0.5 - v1;
      const b = side === 0 ? v1 : 0.5 - v0;
      const y0 = (1 - b) * 1024, y1 = (1 - a) * 1024;
      g.fillStyle = col;
      // 手前側は v が 0 付近（負の側は 1 付近にまたがる）
      g.fillRect(0, ((y0 % 1024) + 1024) % 1024, 128, y1 - y0);
    }
  };
  // 青い太線（窓の下）と細線
  band(-0.03, 0.005, '#1c4ea6');
  band(0.012, 0.018, '#1c4ea6');
  if (windows) {
    for (const side of [0, 0.5]) {
      const a = side === 0 ? 0.045 : 0.5 - 0.085;
      const y0 = (1 - (a + 0.04)) * 1024;
      g.fillStyle = '#1e2834';
      g.beginPath();
      g.roundRect(22, y0, 84, 0.04 * 1024, 8);
      g.fill();
      g.fillStyle = 'rgba(150,190,230,0.25)';
      g.fillRect(26, y0 + 4, 76, 8);
    }
  }
  // 下まわり（スカート）は灰色
  g.fillStyle = '#c8cacc';
  g.fillRect(0, (1 - 0.8) * 1024, 128, 0.1 * 1024);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

const Bogie: React.FC<{x: number; spark: number; f: number}> = ({x, spark, f}) => (
  <group position={[x, RAIL - 0.55, 0]}>
    <mesh>
      <boxGeometry args={[3.2, 0.6, 2.4]} />
      <meshStandardMaterial color="#2a2c30" roughness={0.6} metalness={0.4} />
    </mesh>
    {[-1.25, 1.25].map((wx) =>
      [-0.78, 0.78].map((wz) => (
        <mesh key={`${wx}${wz}`} position={[wx, -0.25, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.43, 0.43, 0.16, 20]} />
          <meshStandardMaterial color="#3a3c40" metalness={0.7} roughness={0.35} />
        </mesh>
      )),
    )}
    {/* ブレーキの火花 */}
    {spark > 0.01 &&
      Array.from({length: 14}).map((_, i) => {
        const r = mulberry32(i * 31 + Math.floor(x));
        const t = ((f * 0.9 + i * 3.7) % 9) / 9;
        const vx = -2 - r() * 4, vy = 1 + r() * 2, vz = (r() - 0.5) * 2;
        return (
          <mesh key={i} position={[-1.25 + vx * t, -0.6 + vy * t - 4 * t * t, (i % 2 ? 0.8 : -0.8) + vz * t]} scale={0.05 * (1 - t)}>
            <sphereGeometry args={[1, 5, 4]} />
            <meshBasicMaterial color={i % 3 ? '#ffd27a' : '#fff4d0'} toneMapped={false} transparent opacity={spark} />
          </mesh>
        );
      })}
  </group>
);

const Pantograph: React.FC<{x: number}> = ({x}) => {
  const top = RAIL + HALF_H * 2 + 0.1;
  return (
    <group position={[x, top, 0]}>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[2.4, 0.3, 1.4]} />
        <meshStandardMaterial color="#8a8e94" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0.4, 0.95, 0]} rotation={[0, 0, 0.6]}>
        <cylinderGeometry args={[0.05, 0.05, 1.8, 6]} />
        <meshStandardMaterial color="#5a5e64" metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <boxGeometry args={[0.12, 0.08, 1.9]} />
        <meshStandardMaterial color="#3a3e44" metalness={0.6} />
      </mesh>
    </group>
  );
};

// 列車：先頭車（鼻つき）＋中間車 3 両。x は先頭の鼻先の位置
export const Train: React.FC<{x: number; spark: number; f: number; cars?: number}> = ({x, spark, f, cars = 4}) => {
  const {noseGeo, bodyGeo, noseMat, bodyMat} = useMemo(() => {
    const rings: Ring[] = [];
    const yb = RAIL; // 車体の床面
    const n = 36;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      // 屋根は低く、横幅は細く。先端は丸くすぼめる
      let sy = 1 - 0.72 * Math.pow(t, 1.35);
      let sz = 1 - 0.38 * Math.pow(t, 2.2);
      if (t > 0.9) {
        const q = Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.9) / 0.1, 2)));
        sy *= 0.35 + 0.65 * q;
        sz *= 0.2 + 0.8 * q;
      }
      rings.push({x: t * NOSE, sz, sy, yc: yb + 0.15 + HALF_H * sy});
    }
    const body: Ring[] = [0, CAR].map((xx) => ({x: xx, sz: 1, sy: 1, yc: yb + 0.15 + HALF_H}));
    const bt = liveryTex(true);
    bt.repeat.set(1, 1);
    const nt = liveryTex(false);
    return {
      noseGeo: tubeGeo(rings, 1.1, true),
      bodyGeo: tubeGeo(body, 1.1),
      noseMat: new THREE.MeshStandardMaterial({map: nt, roughness: 0.28, metalness: 0.15}),
      bodyMat: new THREE.MeshStandardMaterial({map: bt, roughness: 0.32, metalness: 0.12}),
    };
  }, []);
  // 鼻先 = x。先頭車の車体は鼻の後ろ
  return (
    <group position={[x - NOSE, 0, TRACK_Z]}>
      <mesh geometry={noseGeo} material={noseMat} />
      {/* 運転席の窓（黒いガラス） */}
      <mesh position={[NOSE * 0.36, RAIL + 0.15 + HALF_H * 2 * (1 - 0.72 * Math.pow(0.36, 1.35)) - 0.25, 0]} scale={[2.6, 0.45, 1.05]}>
        <sphereGeometry args={[1, 24, 12]} />
        <meshStandardMaterial color="#141a22" roughness={0.08} metalness={0.6} />
      </mesh>
      {/* 前照灯 */}
      {[-0.75, 0.75].map((z) => (
        <mesh key={z} position={[NOSE * 0.82, RAIL + 0.75, z]} scale={[0.5, 0.12, 0.22]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color="#fff6e0" toneMapped={false} />
        </mesh>
      ))}
      {Array.from({length: cars}).map((_, i) => {
        const x0 = -(i + 1) * (CAR + 0.7);
        return (
          <group key={i} position={[x0, 0, 0]}>
            <mesh geometry={bodyGeo} material={bodyMat} />
            {/* 連結部のほろ */}
            <mesh position={[CAR + 0.35, RAIL + 0.15 + HALF_H, 0]}>
              <boxGeometry args={[0.75, HALF_H * 1.7, HALF_W * 1.7]} />
              <meshStandardMaterial color="#2a2c30" roughness={0.9} />
            </mesh>
            <Bogie x={2.8} spark={spark} f={f + i * 5} />
            <Bogie x={CAR - 2.8} spark={spark} f={f + i * 7} />
            {i === 1 && <Pantograph x={CAR / 2} />}
          </group>
        );
      })}
      <Bogie x={NOSE * 0.55} spark={spark} f={f} />
    </group>
  );
};

// ---------- 高架橋：ラーメン橋脚、床版、防音壁、架線柱と電線 ----------
const Viaduct: React.FC = () => {
  const piers = useMemo(() => Array.from({length: 46}).map((_, i) => -4 - i * 10), []);
  const poles = useMemo(() => Array.from({length: 10}).map((_, i) => -20 - i * 50), []);
  const L = 470;
  return (
    <group>
      {/* 床版 */}
      <mesh position={[-L / 2 + 0.5, DECK - 0.6, 0]}>
        <boxGeometry args={[L, 1.2, 11.8]} />
        <meshStandardMaterial color="#c9c6be" roughness={0.95} />
      </mesh>
      {/* 防音壁 */}
      {[-5.75, 5.75].map((z) => (
        <mesh key={z} position={[-L / 2 + 0.5, DECK + 0.7, z]}>
          <boxGeometry args={[L, 1.6, 0.3]} />
          <meshStandardMaterial color="#d8d5ce" roughness={0.9} />
        </mesh>
      ))}
      {/* 道床とレール（2 線） */}
      {[TRACK_Z, -TRACK_Z].map((tz) => (
        <group key={tz}>
          <mesh position={[-L / 2 + 0.5, DECK + 0.15, tz]}>
            <boxGeometry args={[L, 0.3, 2.6]} />
            <meshStandardMaterial color="#9c9a94" roughness={1} />
          </mesh>
          {[-0.72, 0.72].map((rz) => (
            <mesh key={rz} position={[-L / 2 + 0.5, DECK + 0.38, tz + rz]}>
              <boxGeometry args={[L, 0.16, 0.08]} />
              <meshStandardMaterial color="#b8bcc2" metalness={0.8} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 橋脚：2 本柱＋はり */}
      {piers.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-3.6, 3.6].map((z) => (
            <mesh key={z} position={[0, (DECK - 1.2) / 2, z]}>
              <boxGeometry args={[1.0, DECK - 1.2, 1.0]} />
              <meshStandardMaterial color="#bdbab2" roughness={0.95} />
            </mesh>
          ))}
          <mesh position={[0, DECK - 1.7, 0]}>
            <boxGeometry args={[1.2, 1.0, 9.0]} />
            <meshStandardMaterial color="#c4c1b9" roughness={0.95} />
          </mesh>
        </group>
      ))}
      {/* 架線柱 */}
      {poles.map((x) => (
        <group key={x} position={[x, DECK, 0]}>
          {[-6.2, 6.2].map((z) => (
            <mesh key={z} position={[0, 4.2, z]}>
              <boxGeometry args={[0.35, 8.4, 0.35]} />
              <meshStandardMaterial color="#7a8088" metalness={0.5} roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 8.2, 0]}>
            <boxGeometry args={[0.3, 0.35, 12.8]} />
            <meshStandardMaterial color="#7a8088" metalness={0.5} roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* 電線（トロリ線とちょう架線） */}
      {[TRACK_Z, -TRACK_Z].map((tz) =>
        [5.95, 7.3].map((h) => (
          <mesh key={`${tz}${h}`} position={[-L / 2 + 0.5, DECK + h, tz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, L, 4]} />
            <meshStandardMaterial color="#3a3e44" metalness={0.6} roughness={0.4} />
          </mesh>
        )),
      )}
    </group>
  );
};

// ---------- 切れた端：がれき、はみ出した鉄筋、たれ下がったレール、落ちていく破片 ----------
const BrokenEnd: React.FC<{f: number}> = ({f}) => {
  const rubble = useMemo(() => {
    const r = mulberry32(77);
    return Array.from({length: 26}).map(() => ({x: -r() * 2.2, y: DECK - 0.2 - r() * 1.6, z: (r() - 0.5) * 11.5, s: [0.4 + r() * 1.2, 0.3 + r() * 0.9, 0.4 + r() * 1.3] as V3, ry: r() * 3, rz: (r() - 0.5) * 0.6}));
  }, []);
  const rebar = useMemo(() => {
    const r = mulberry32(13);
    return Array.from({length: 22}).map(() => ({y: DECK - 0.3 - r() * 0.9, z: (r() - 0.5) * 11, len: 0.8 + r() * 1.8, bend: (r() - 0.3) * 0.9, ry: (r() - 0.5) * 0.5}));
  }, []);
  const falling = useMemo(() => {
    const r = mulberry32(41);
    return Array.from({length: 18}).map(() => ({z: (r() - 0.5) * 11, ph: r() * 80, s: 0.15 + r() * 0.4, vx: 0.4 + r() * 1.4}));
  }, []);
  return (
    <group>
      {rubble.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, b.z]} rotation={[0, b.ry, b.rz]} scale={b.s}>
          <dodecahedronGeometry args={[0.6, 0]} />
          <meshStandardMaterial color={i % 3 ? '#a8a49a' : '#8a8478'} roughness={1} flatShading />
        </mesh>
      ))}
      {rebar.map((b, i) => (
        <mesh key={`r${i}`} position={[b.len / 2 * Math.cos(b.bend), b.y - (b.len / 2) * Math.sin(b.bend), b.z]} rotation={[0, b.ry, -Math.PI / 2 - b.bend]}>
          <cylinderGeometry args={[0.03, 0.03, b.len, 5]} />
          <meshStandardMaterial color="#6a4a36" metalness={0.5} roughness={0.6} />
        </mesh>
      ))}
      {/* たれ下がったレール */}
      {[TRACK_Z - 0.72, TRACK_Z + 0.72, -TRACK_Z - 0.72, -TRACK_Z + 0.72].map((z, i) => (
        <mesh key={`l${i}`} position={[1.4, DECK - 0.4 - i * 0.1, z]} rotation={[0, 0, -0.75 - i * 0.08]}>
          <boxGeometry args={[3.4, 0.14, 0.08]} />
          <meshStandardMaterial color="#9a9ea4" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {falling.map((p, i) => {
        const t = ((f + p.ph) % 80) / 80;
        const y = DECK - 0.8 - 0.5 * 9.8 * Math.pow(t * 2.6, 2);
        if (y < -6) return null;
        return (
          <mesh key={`f${i}`} position={[0.5 + p.vx * t * 2.6, y, p.z]} rotation={[t * 6, t * 4, 0]} scale={p.s}>
            <dodecahedronGeometry args={[0.6, 0]} />
            <meshStandardMaterial color="#9a968c" roughness={1} flatShading />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- 田んぼの模様 ----------
const paddyTex = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  const r = mulberry32(9);
  g.fillStyle = '#6a7a4a';
  g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 8; x++) {
      const cols = ['#7f9a4a', '#8aa452', '#6f8c44', '#9aa85a', '#7a9050', '#a8a066'];
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(x * 128 + 3, y * 64 + 3, 122, 58);
      // 稲の列
      g.strokeStyle = 'rgba(40,60,30,0.18)';
      for (let k = 0; k < 10; k++) {
        g.beginPath();
        g.moveTo(x * 128 + 4, y * 64 + 6 + k * 5.5);
        g.lineTo(x * 128 + 124, y * 64 + 6 + k * 5.5);
        g.stroke();
      }
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.anisotropy = 8;
  return t;
};

// ---------- 海：小さな波を CPU で動かす ----------
const Sea: React.FC<{f: number}> = ({f}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(500, 900, 120, 160);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, Math.sin(x * 0.12 + f * 0.09) * 0.25 + Math.sin(z * 0.09 - f * 0.07 + x * 0.05) * 0.3 + Math.sin((x + z) * 0.3 + f * 0.15) * 0.08);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[250, -6, 0]}>
      <meshStandardMaterial color="#2a6e92" roughness={0.18} metalness={0.25} />
    </mesh>
  );
};

// ---------- 地面の切れ目：土の断面の崖と、波打ちぎわの白い泡 ----------
const Cliff: React.FC<{f: number}> = ({f}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 8, 360, 16);
    g.rotateY(Math.PI / 2); // x 方向（海側）を向く面
    const p = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), y = p.getY(i) - 3.5; // y: -7.5 〜 0.5
      p.setY(i, y);
      const n = Math.sin(z * 0.21) * 0.6 + Math.sin(z * 0.73 + y) * 0.35 + Math.sin(z * 1.9 + y * 2.1) * 0.15;
      p.setX(i, n * 1.2 + (y > 0 ? -0.6 : 0));
      // 地層：上は黒っぽい土、中は赤茶、下は灰色の岩
      const layer = y > -0.6 ? '#3e3a2a' : y > -2.6 ? '#8a6040' : y > -4.2 ? '#a07a52' : '#6e6a62';
      c.set(layer).multiplyScalar(0.85 + 0.3 * (Math.sin(z * 3.1 + y * 5) * 0.5 + 0.5));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo} position={[0, 0, 0]}>
        <meshStandardMaterial vertexColors roughness={1} flatShading side={THREE.DoubleSide} />
      </mesh>
      {/* 波打ちぎわの白い泡 */}
      {Array.from({length: 70}).map((_, i) => {
        const z = -350 + i * 10;
        const o = 0.45 + 0.35 * Math.sin(f * 0.12 + i * 1.7);
        return (
          <mesh key={`w${i}`} position={[2.2 + Math.sin(f * 0.1 + i) * 0.7, -5.7, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3, 10.5]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={o * 0.6} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- 場面 ----------
export const ShinkansenShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  // 列車：はじめは時速 200km ほど → 強いブレーキで、切れ目の 6m 手前に止まる
  const T = d * 0.78;
  const v0 = 1.9; // m / frame
  const xStop = -6;
  const nose = (fr: number) => (fr < T ? xStop - (v0 * Math.pow(T - fr, 2)) / (2 * T) : xStop);
  const spark = sm((f - 30) / 12) * (1 - sm((f - T + 10) / 14));
  // カメラ：並走（低い位置・横から）→ 上へ引いて切れ目と海を見せる
  const keys: CamKey[] = useMemo(() => {
    const ks: CamKey[] = [];
    for (let fr = 0; fr <= d; fr += 6) {
      const xn = nose(fr);
      const k = sm((fr - 60) / 100);
      const near: {pos: V3; look: V3} = {pos: [xn + 15, RAIL + 3.2, TRACK_Z + 9], look: [xn - 6, RAIL + 1.4, TRACK_Z]};
      const far: {pos: V3; look: V3} = {pos: [34, DECK + 5, 24], look: [-12, RAIL - 0.5, TRACK_Z]};
      const lerp = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      ks.push({f: fr, pos: lerp(near.pos, far.pos), look: lerp(near.look, far.look), fov: 46 - k * 6, ease: fr === 0 ? undefined : (t: number) => t});
    }
    return ks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);
  const tex = useMemo(() => paddyTex(), []);
  const houses = useMemo(() => {
    const r = mulberry32(31);
    const a: {x: number; z: number; s: number; ry: number; wall: string; roof: string}[] = [];
    for (let i = 0; i < 170; i++) {
      const cx = -60 - Math.floor(r() * 6) * 60 + (r() - 0.5) * 30;
      const cz = (r() < 0.5 ? -1 : 1) * (22 + r() * 160);
      a.push({x: cx, z: cz, s: 5 + r() * 2.5, ry: Math.floor(r() * 4) * (Math.PI / 2) + (r() - 0.5) * 0.2, wall: ['#ece6da', '#d8d2c6', '#c8c0b4', '#e4dccc'][i % 4], roof: ['#4a5460', '#6a4a3a', '#3a4a5a', '#7a7470'][i % 4]});
    }
    return a.filter((h) => h.x < -8);
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#cfdfec', 160, 620]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3f7fcf" horizon="#d4e6f2" sunDir={[0.5, 0.35, 0.6]} radius={460} />
        <hemisphereLight args={['#eaf4ff', '#6a7a4a', 1.05]} />
        <ambientLight intensity={0.22} />
        <directionalLight position={[60, 90, 70]} intensity={2.4} color="#fff2dc" />
        {/* 遠くのなだらかな山 */}
        {[-320, -200, -80, 40, 140].map((z, i) => (
          <mesh key={i} position={[-420 + (i % 2) * 40, -10, z * 1.6]} scale={[120, 40 + (i % 3) * 14, 90]}>
            <sphereGeometry args={[1, 24, 12]} />
            <meshStandardMaterial color="#7f96a8" roughness={1} />
          </mesh>
        ))}
        {/* 陸（x < 0）：田んぼ */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-500, 0, 0]}>
          <planeGeometry args={[1000, 1400]} />
          <meshStandardMaterial map={tex} roughness={1} />
        </mesh>
        {/* 道路 */}
        {[-80, -200, -330].map((x) => (
          <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, 0]}>
            <planeGeometry args={[7, 1400]} />
            <meshStandardMaterial color="#6a6c70" roughness={0.9} />
          </mesh>
        ))}
        {houses.map((h, i) => (
          <House key={i} position={[h.x, 0, h.z]} rotation={[0, h.ry, 0]} scale={h.s} wall={h.wall} roof={h.roof} h={i % 3 === 0 ? 2 : 1} />
        ))}
        <Cliff f={f} />
        <Sea f={f} />
        <Viaduct />
        <BrokenEnd f={f} />
        <Train x={nose(f)} spark={spark} f={f} />
        {/* 反対側の線路の電線のゆれ表現は省略 */}
      </Stage>
    </AbsoluteFill>
  );
};
