import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {Human, walkPose, Outfit} from '../three/Human';
import {walkAlong} from '../three/Walk';

// 東京の交差点（単位 m）。道路は x 方向と z 方向に交わる（幅 RW）。角ごとに街区：ビル・店の看板・街路樹・信号・横断歩道
export const RW = 13; // 車道の幅（片側 2 車線）
export const SW = 4.5; // 歩道の幅
const EDGE = RW / 2 + SW; // 建物の正面の位置

const SANS = "'Noto Sans JP', sans-serif";

// ---------- テクスチャ ----------
const asphalt = () =>
  canvasTex('cityasphalt', 512, 512, (g) => {
    g.fillStyle = '#4a4c50';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(3);
    for (let i = 0; i < 9000; i++) {
      const c = 60 + r() * 40;
      g.fillStyle = `rgba(${c},${c},${c + 4},0.5)`;
      g.fillRect(r() * 512, r() * 512, 2, 2);
    }
    // つぎはぎ
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(40,42,46,0.35)';
      g.fillRect(r() * 512, r() * 512, 40 + r() * 80, 20 + r() * 40);
    }
  }, [8, 8]);
const tiles = () =>
  canvasTex('citytiles', 256, 256, (g) => {
    g.fillStyle = '#b8b2a8';
    g.fillRect(0, 0, 256, 256);
    const r = mulberry32(5);
    for (let y = 0; y < 256; y += 32)
      for (let x = 0; x < 256; x += 32) {
        const c = 168 + r() * 24;
        g.fillStyle = `rgb(${c},${c - 6},${c - 14})`;
        g.fillRect(x + 1, y + 1, 30, 30);
      }
    // 点字ブロック
    g.fillStyle = '#e8c030';
    g.fillRect(96, 0, 32, 256);
  }, [6, 6]);
type Facade = 'office' | 'glass' | 'apart' | 'shop';
const facadeTex = (kind: Facade, seed: number) =>
  canvasTex(`facade_${kind}_${seed}`, 256, 512, (g) => {
    const r = mulberry32(seed * 13 + 1);
    if (kind === 'glass') {
      const grd = g.createLinearGradient(0, 0, 256, 512);
      grd.addColorStop(0, '#9ab8d0');
      grd.addColorStop(1, '#4a6a88');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 512);
      g.fillStyle = 'rgba(30,40,50,0.8)';
      for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 3, 512);
      for (let y = 0; y < 512; y += 40) g.fillRect(0, y, 256, 4);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.beginPath();
      g.moveTo(40, 0);
      g.lineTo(120, 0);
      g.lineTo(20, 512);
      g.lineTo(-60, 512);
      g.fill();
    } else if (kind === 'office') {
      const base = ['#d8d4cc', '#c8ccd0', '#b8b0a4', '#e4e0d8'][seed % 4];
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 512);
      for (let y = 12; y < 512; y += 42)
        for (let x = 12; x < 256; x += 40) {
          g.fillStyle = r() < 0.2 ? '#e8dcb8' : '#3a4a5c';
          g.fillRect(x, y, 30, 26);
          g.fillStyle = 'rgba(255,255,255,0.25)';
          g.fillRect(x, y, 30, 4);
        }
    } else {
      const base = ['#e8e2d6', '#d8c8b0', '#c8b8a8', '#f0ece4'][seed % 4];
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 512);
      for (let y = 8; y < 512; y += 64) {
        for (let x = 10; x < 256; x += 82) {
          g.fillStyle = '#4a5a6a';
          g.fillRect(x, y + 6, 60, 36);
          g.fillStyle = r() < 0.4 ? '#d8e8f0' : '#a8b8c4';
          g.fillRect(x + 4, y + 10, 24, 28);
        }
        // ベランダの手すり
        g.fillStyle = 'rgba(80,80,84,0.8)';
        g.fillRect(0, y + 44, 256, 4);
        g.fillStyle = 'rgba(200,200,204,0.7)';
        for (let x = 0; x < 256; x += 8) g.fillRect(x, y + 44, 2, 16);
      }
    }
  });
const SHOPS = [
  {t: 'カフェ', bg: '#2a5a3a', fg: '#f4f0e0'},
  {t: '薬局', bg: '#e8f0f8', fg: '#2a5aa8'},
  {t: 'ラーメン', bg: '#c8281e', fg: '#fff4d8'},
  {t: '本屋', bg: '#f0e8d0', fg: '#3a2a1a'},
  {t: '不動産', bg: '#1e4a8a', fg: '#ffffff'},
  {t: 'パン', bg: '#f4d8a8', fg: '#6a3a1a'},
  {t: '花屋', bg: '#e8f0e0', fg: '#3a7a3a'},
  {t: '銀行', bg: '#2a6a8a', fg: '#ffffff'},
];
const signTex = (i: number) => {
  const s = SHOPS[i % SHOPS.length];
  return canvasTex(`shopsign${i % SHOPS.length}`, 512, 128, (g) => {
    g.fillStyle = s.bg;
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = s.fg;
    g.font = `900 78px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s.t, 256, 68);
  });
};
const shopFront = () =>
  canvasTex('shopfront', 256, 128, (g) => {
    g.fillStyle = '#3a3c40';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#c8dce8';
    g.fillRect(10, 10, 110, 110);
    g.fillRect(136, 10, 110, 110);
    g.fillStyle = 'rgba(255,240,210,0.6)';
    g.fillRect(14, 70, 102, 46);
    g.fillRect(140, 70, 102, 46);
  });

// ---------- 建物 ----------
type Bld = {x: number; z: number; w: number; d: number; h: number; kind: Facade; seed: number; ry: number; shop: number};
const Building: React.FC<{b: Bld}> = ({b}) => {
  const tex = useMemo(() => {
    const t = facadeTex(b.kind, b.seed % 6).clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(b.w / 8)), Math.max(1, Math.round(b.h / 14)));
    t.needsUpdate = true;
    return t;
  }, [b]);
  return (
    <group position={[b.x, 0, b.z]} rotation={[0, b.ry, 0]}>
      <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.w, b.h, b.d]} />
        <meshStandardMaterial map={tex} roughness={b.kind === 'glass' ? 0.15 : 0.75} metalness={b.kind === 'glass' ? 0.5 : 0.05} />
      </mesh>
      {/* 屋上：パラペット・設備 */}
      <mesh position={[0, b.h + 0.4, 0]} castShadow>
        <boxGeometry args={[b.w + 0.2, 0.8, b.d + 0.2]} />
        <meshStandardMaterial color="#cfcac2" roughness={0.9} />
      </mesh>
      <mesh position={[b.w * 0.2, b.h + 1.2, 0]} castShadow>
        <boxGeometry args={[b.w * 0.3, 1.6, b.d * 0.3]} />
        <meshStandardMaterial color="#a8aab0" roughness={0.8} />
      </mesh>
      {/* 1 階の店：ガラス・ひさし・看板（正面は +z） */}
      <mesh position={[0, 1.7, b.d / 2 + 0.01]}>
        <planeGeometry args={[b.w * 0.9, 3.2]} />
        <meshStandardMaterial map={shopFront()} roughness={0.3} metalness={0.2} />
      </mesh>
      <mesh position={[0, 3.5, b.d / 2 + 0.5]} castShadow>
        <boxGeometry args={[b.w * 0.9, 0.1, 1.0]} />
        <meshStandardMaterial color={SHOPS[b.shop % SHOPS.length].bg} roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.15, b.d / 2 + 0.06]}>
        <planeGeometry args={[Math.min(b.w * 0.8, 7), 1.1]} />
        <meshStandardMaterial map={signTex(b.shop)} roughness={0.5} emissive="#ffffff" emissiveMap={signTex(b.shop)} emissiveIntensity={0.15} />
      </mesh>
      {/* 縦の袖看板 */}
      {b.h > 18 && (
        <mesh position={[b.w / 2 - 0.6, 9, b.d / 2 + 0.6]} castShadow>
          <boxGeometry args={[0.3, 7, 1.0]} />
          <meshStandardMaterial color={['#e8402a', '#2a6ab8', '#f0c030'][b.seed % 3]} roughness={0.5} />
        </mesh>
      )}
    </group>
  );
};

// 街区（交差点の 4 つの角）
export const useBlocks = (seed = 1) =>
  useMemo(() => {
    const r = mulberry32(seed);
    const out: Bld[] = [];
    let n = 0;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        // x 方向の道に面した並び（正面は道の方を向く）
        let x = EDGE + 0.5;
        while (x < 90) {
          const w = 8 + r() * 10;
          const h = 10 + r() * 40 + (r() < 0.2 ? 30 : 0);
          const kind: Facade = h > 40 ? (r() < 0.6 ? 'glass' : 'office') : r() < 0.5 ? 'apart' : 'office';
          out.push({x: sx * (x + w / 2), z: sz * (EDGE + 7), w, d: 14, h, kind, seed: n, ry: sz > 0 ? Math.PI : 0, shop: n});
          x += w + 0.6;
          n++;
        }
        // z 方向の道に面した並び
        let z = EDGE + 15;
        while (z < 90) {
          const w = 8 + r() * 10;
          const h = 10 + r() * 36;
          const kind: Facade = h > 38 ? 'glass' : r() < 0.5 ? 'apart' : 'office';
          out.push({x: sx * (EDGE + 7), z: sz * (z + w / 2), w, d: 14, h, kind, seed: n, ry: sx > 0 ? -Math.PI / 2 : Math.PI / 2, shop: n});
          z += w + 0.6;
          n++;
        }
      }
    return out;
  }, [seed]);

// ---------- 道路まわり ----------
const Crosswalk: React.FC<{p: [number, number, number]; ry: number}> = ({p, ry}) => (
  <group position={p} rotation={[0, ry, 0]}>
    {Array.from({length: 9}).map((_, i) => (
      <mesh key={i} position={[-RW / 2 + 0.9 + i * 1.4, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.6, 3.6]} />
        <meshStandardMaterial color="#f0eee6" roughness={0.8} />
      </mesh>
    ))}
  </group>
);

const Signal: React.FC<{p: [number, number, number]; ry: number; green: boolean; off?: boolean}> = ({p, ry, green, off}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 3, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.12, 6, 12]} />
      <meshStandardMaterial color="#8a8c90" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 5.6, -2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 4, 8]} />
      <meshStandardMaterial color="#8a8c90" metalness={0.5} roughness={0.4} />
    </mesh>
    <group position={[0, 5.6, -3.6]}>
      <mesh castShadow>
        <boxGeometry args={[0.35, 0.45, 1.5]} />
        <meshStandardMaterial color="#8a8c90" metalness={0.4} roughness={0.5} />
      </mesh>
      {[-0.45, 0, 0.45].map((z, i) => (
        <mesh key={i} position={[0.19, 0, z]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.17, 20]} />
          <meshStandardMaterial color={['#3ad0a0', '#f0c030', '#f04030'][i]} emissive={['#3ad0a0', '#f0c030', '#f04030'][i]} emissiveIntensity={off ? 0.02 : (i === 0 && green) || (i === 2 && !green) ? 2.2 : 0.05} />
        </mesh>
      ))}
    </group>
    {/* 歩行者用信号 */}
    <mesh position={[0.25, 2.6, 0]} castShadow>
      <boxGeometry args={[0.3, 0.7, 0.35]} />
      <meshStandardMaterial color="#5a5c60" />
    </mesh>
  </group>
);

const Tree: React.FC<{p: [number, number, number]; s?: number; seed: number}> = ({p, s = 1, seed}) => {
  const r = mulberry32(seed);
  const blobs = useMemo(() => Array.from({length: 6}).map(() => [(r() - 0.5) * 1.6, 3.4 + r() * 1.4, (r() - 0.5) * 1.6, 0.9 + r() * 0.6] as const), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 3.2, 10]} />
        <meshStandardMaterial color="#5a4030" roughness={0.9} />
      </mesh>
      {blobs.map(([x, y, z, rr], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[rr, 1]} />
          <meshStandardMaterial color={i % 2 ? '#4a7a3a' : '#3e6e32'} roughness={0.9} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0, 0.6, 16]} />
        <meshStandardMaterial color="#5a4a3a" />
      </mesh>
    </group>
  );
};

// 交差点まわりの地面・道路・歩道・横断歩道・信号・木・街灯・ガードレール
export const Streets: React.FC<{green?: boolean; noMarks?: boolean; signalsOff?: boolean}> = ({green = true, noMarks = false, signalsOff = false}) => {
  const asp = asphalt();
  const tl = tiles();
  const trees: [number, number][] = [];
  for (let d = 14; d < 80; d += 9) for (const s of [-1, 1]) for (const t of [-1, 1]) {
    trees.push([s * d, t * (RW / 2 + 1.6)]);
    trees.push([t * (RW / 2 + 1.6), s * d]);
  }
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#8a8680" roughness={1} />
      </mesh>
      {/* 車道 */}
      {[0, Math.PI / 2].map((ry) => (
        <mesh key={ry} rotation={[-Math.PI / 2, 0, ry]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[400, RW]} />
          <meshStandardMaterial map={asp} roughness={0.85} polygonOffset polygonOffsetFactor={ry ? -2 : -1} polygonOffsetUnits={ry ? -2 : -1} />
        </mesh>
      ))}
      {/* 歩道（縁石つき） */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`}>
            <mesh position={[sx * (RW / 2 + 100), 0.09, sz * (RW / 2 + SW / 2)]} receiveShadow>
              <boxGeometry args={[200, 0.18, SW]} />
              <meshStandardMaterial map={tl} roughness={0.9} />
            </mesh>
            <mesh position={[sx * (RW / 2 + SW / 2), 0.09, sz * (RW / 2 + 100)]} receiveShadow>
              <boxGeometry args={[SW, 0.18, 200]} />
              <meshStandardMaterial map={tl} roughness={0.9} />
            </mesh>
            <mesh position={[sx * (RW / 2 + 100), 0.1, sz * (RW / 2 + 0.08)]} receiveShadow>
              <boxGeometry args={[200, 0.2, 0.18]} />
              <meshStandardMaterial color="#d8d6d0" roughness={0.8} />
            </mesh>
          </group>
        )),
      )}
      {!noMarks && (
        <>
          {/* 車線と中央線 */}
          {[0, Math.PI / 2].map((ry) => (
            <group key={ry} rotation={[0, ry, 0]}>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 60, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[96, 0.18]} />
                  <meshStandardMaterial color="#f0c030" roughness={0.8} />
                </mesh>
              ))}
              {Array.from({length: 26}).map((_, i) => {
                const x = (i < 13 ? -1 : 1) * (14 + (i % 13) * 6);
                return [-1, 1].map((s) => (
                  <mesh key={`${i}${s}`} position={[x, 0.02, s * RW * 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[3, 0.14]} />
                    <meshStandardMaterial color="#eeece4" roughness={0.8} />
                  </mesh>
                ));
              })}
            </group>
          ))}
          <Crosswalk p={[0, 0, RW / 2 + 2.4]} ry={0} />
          <Crosswalk p={[0, 0, -RW / 2 - 2.4]} ry={0} />
          <Crosswalk p={[RW / 2 + 2.4, 0, 0]} ry={Math.PI / 2} />
          <Crosswalk p={[-RW / 2 - 2.4, 0, 0]} ry={Math.PI / 2} />
        </>
      )}
      <Signal p={[RW / 2 + 0.8, 0.18, RW / 2 + 0.8]} ry={0} green={green} off={signalsOff} />
      <Signal p={[-RW / 2 - 0.8, 0.18, -RW / 2 - 0.8]} ry={Math.PI} green={green} off={signalsOff} />
      <Signal p={[-RW / 2 - 0.8, 0.18, RW / 2 + 0.8]} ry={-Math.PI / 2} green={!green} off={signalsOff} />
      <Signal p={[RW / 2 + 0.8, 0.18, -RW / 2 - 0.8]} ry={Math.PI / 2} green={!green} off={signalsOff} />
      {trees.map(([x, z], i) => (
        <Tree key={i} p={[x, 0.18, z]} s={0.9 + (i % 3) * 0.1} seed={i + 3} />
      ))}
      {/* ガードレール */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`g${sx}${sz}`} position={[sx * 50, 0.75, sz * (RW / 2 + 0.4)]} castShadow>
            <boxGeometry args={[70, 0.25, 0.05]} />
            <meshStandardMaterial color="#f0f0ec" metalness={0.4} roughness={0.4} />
          </mesh>
        )),
      )}
    </>
  );
};

export const Buildings: React.FC<{seed?: number}> = ({seed = 1}) => {
  const bl = useBlocks(seed);
  return (
    <>
      {bl.map((b, i) => (
        <Building key={i} b={b} />
      ))}
    </>
  );
};

// 歩道を歩く人
const OUT: Outfit[] = [
  {shirt: '#e8eef5', pants: '#2f3e5c'},
  {shirt: '#2a2c34', pants: '#2a2c34'},
  {shirt: '#c94f4f', pants: '#3b3b44'},
  {shirt: '#4f7fc9', pants: '#c8b79a'},
  {shirt: '#f2c14e', pants: '#30343f'},
  {shirt: '#9cab8a', pants: '#3a3430'},
  {shirt: '#d8c8b8', pants: '#5a4a3a'},
];
export const Pedestrians: React.FC<{f: number; n?: number; onRoad?: boolean; seed?: number}> = ({f, n = 24, onRoad = false, seed = 2}) => {
  const list = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map((_, i) => {
      const alongX = i % 2 === 0;
      const side = r() < 0.5 ? -1 : 1;
      const lane = onRoad ? (r() - 0.5) * (RW + 4) : side * (RW / 2 + 1 + r() * (SW - 1.6));
      return {alongX, lane, z0: -60 + r() * 120, dir: (r() < 0.5 ? 1 : -1) as 1 | -1, speed: 1.1 + r() * 0.4, o: OUT[i % OUT.length]};
    });
  }, [n, onRoad, seed]);
  return (
    <>
      {list.map((p, i) => {
        const w = walkAlong({x: p.lane, z0: p.z0, dir: p.dir, speed: p.speed, zMin: -60, zMax: 60}, f);
        const pos: [number, number, number] = p.alongX ? [w.pos[2], 0.18, w.pos[0]] : [w.pos[0], 0.18, w.pos[2]];
        const ry = p.alongX ? w.ry + Math.PI / 2 * (p.dir > 0 ? 1 : 1) - (p.dir > 0 ? 0 : 0) : w.ry;
        return <Human key={i} position={pos} rotation={[0, p.alongX ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : ry, 0]} outfit={p.o} p={walkPose(w.phase)} />;
      })}
    </>
  );
};
