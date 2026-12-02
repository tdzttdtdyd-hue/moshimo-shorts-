import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mulberry32} from '../lib/rand';

// お酒の動画で使う部品：テクスチャ、ボトル、グラス、照明の玉ボケ など
export const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
export const LIN = (t: number) => t;
export const SANS = "'Noto Sans JP', sans-serif";
export const SERIF = "'Noto Serif JP', serif";

const texCache: Record<string, THREE.Texture> = {};
export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  if (texCache[key]) return texCache[key];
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
  texCache[key] = t;
  return t;
};

// 木目（濃さ違い）
export const woodTex = (key: string, base: string, rep: [number, number] = [1, 1]) =>
  canvasTex(
    'wood' + key,
    1024,
    512,
    (g) => {
      const r = mulberry32(key.length * 13 + 5);
      g.fillStyle = base;
      g.fillRect(0, 0, 1024, 512);
      for (let y = 0; y < 512; y += 2) {
        const k = Math.sin(y * 0.045 + Math.sin(y * 0.011) * 4) * 0.5 + 0.5;
        g.fillStyle = `rgba(${20 + k * 40},${10 + k * 20},${5},${0.18 + k * 0.12})`;
        g.fillRect(0, y, 1024, 2);
      }
      for (let i = 0; i < 70; i++) {
        g.strokeStyle = `rgba(20,10,4,${0.06 + r() * 0.12})`;
        g.lineWidth = 1 + r() * 2;
        g.beginPath();
        const y0 = r() * 512;
        g.moveTo(0, y0);
        for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.01 + i) * 5);
        g.stroke();
      }
      for (const y of [128, 256, 384]) {
        g.fillStyle = 'rgba(10,5,2,0.55)';
        g.fillRect(0, y, 1024, 2);
      }
    },
    rep,
  );

export const lathe = (pts: [number, number][], seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

// ---------- ボトル ----------
export type BottleKind = 'beer' | 'wine' | 'sake' | 'whisky' | 'shochu' | 'champagne';
const bottleProfile: Record<BottleKind, [number, number][]> = {
  beer: [[0, 0], [0.032, 0], [0.034, 0.005], [0.034, 0.14], [0.03, 0.17], [0.014, 0.2], [0.013, 0.225], [0.015, 0.23], [0, 0.23]],
  wine: [[0, 0], [0.037, 0], [0.038, 0.005], [0.038, 0.19], [0.033, 0.22], [0.015, 0.25], [0.014, 0.3], [0.016, 0.305], [0, 0.305]],
  champagne: [[0, 0], [0.042, 0], [0.043, 0.005], [0.043, 0.18], [0.035, 0.22], [0.017, 0.26], [0.016, 0.3], [0.02, 0.305], [0, 0.305]],
  sake: [[0, 0], [0.05, 0], [0.051, 0.006], [0.051, 0.27], [0.045, 0.31], [0.02, 0.35], [0.017, 0.39], [0.02, 0.395], [0, 0.395]],
  shochu: [[0, 0], [0.042, 0], [0.043, 0.005], [0.043, 0.2], [0.037, 0.225], [0.016, 0.255], [0.015, 0.28], [0.018, 0.285], [0, 0.285]],
  whisky: [[0, 0], [0.042, 0], [0.044, 0.006], [0.044, 0.18], [0.04, 0.2], [0.016, 0.215], [0.015, 0.245], [0.019, 0.25], [0, 0.25]],
};
const glassColor: Record<BottleKind, string> = {beer: '#5a2e0e', wine: '#1e3a1e', champagne: '#1a2e16', sake: '#1e4a2a', shochu: '#cfd8d4', whisky: '#c8842a'};
const labelText: Record<BottleKind, string[]> = {
  beer: ['BEER', '生'],
  wine: ['VIN', 'ROUGE'],
  champagne: ['BRUT', ''],
  sake: ['純米', '吟醸'],
  shochu: ['本格', '焼酎'],
  whisky: ['WHISKY', '12'],
};
const labelTex = (kind: BottleKind, hue: number) =>
  canvasTex(`label-${kind}-${hue}`, 256, 256, (g) => {
    const cols = ['#f2ead8', '#1e2a44', '#8a1e1e', '#e8d8a8', '#2a4a3a', '#f4f0e8'];
    const bg = cols[hue % cols.length];
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);
    const dark = bg === '#1e2a44' || bg === '#8a1e1e' || bg === '#2a4a3a';
    g.strokeStyle = dark ? '#d8b860' : '#8a6a3a';
    g.lineWidth = 6;
    g.strokeRect(10, 10, 236, 236);
    g.fillStyle = dark ? '#f0e0b0' : '#2a1a10';
    const vertical = kind === 'sake' || kind === 'shochu';
    if (vertical) {
      g.font = `900 64px ${SERIF}`;
      g.textAlign = 'center';
      [...labelText[kind].join('')].forEach((ch, i) => g.fillText(ch, 128, 70 + i * 60));
    } else {
      g.font = `900 44px ${SERIF}`;
      g.textAlign = 'center';
      g.fillText(labelText[kind][0], 128, 120);
      g.font = `700 32px ${SERIF}`;
      g.fillText(labelText[kind][1], 128, 170);
    }
  });
const bottleGeo: Partial<Record<BottleKind, THREE.LatheGeometry>> = {};
export const Bottle: React.FC<{kind: BottleKind; p: [number, number, number]; s?: number; hue?: number; ry?: number; glow?: number; level?: number}> = ({kind, p, s = 1, hue = 0, ry = 0, glow = 0}) => {
  const geo = (bottleGeo[kind] ??= lathe(bottleProfile[kind], 28));
  const prof = bottleProfile[kind];
  const r = prof[2][0];
  const h = prof[3][1];
  const lt = labelTex(kind, hue);
  return (
    <group position={p} scale={s} rotation={[0, ry, 0]}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color={glassColor[kind]} roughness={0.08} metalness={0.05} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={kind === 'shochu' ? 0.55 : 0.92} emissive="#ffd890" emissiveIntensity={glow} />
      </mesh>
      {/* ラベル */}
      <mesh position={[0, h * 0.45, 0]}>
        <cylinderGeometry args={[r * 1.012, r * 1.012, h * (kind === 'sake' ? 0.62 : 0.42), 28, 1, true, -Math.PI / 2.2, Math.PI / 1.1]} />
        <meshStandardMaterial map={lt} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      {/* キャップ */}
      <mesh position={[0, prof[prof.length - 2][1] + 0.004, 0]}>
        <cylinderGeometry args={[prof[prof.length - 3][0] * 1.15, prof[prof.length - 3][0] * 1.15, 0.03, 16]} />
        <meshStandardMaterial color={kind === 'wine' ? '#6a1a1a' : kind === 'champagne' ? '#d8b860' : '#c8b070'} metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
};

// ---------- ジョッキとグラス ----------
export const Mug: React.FC<{p: [number, number, number]; s?: number; fill?: number; foam?: number; liquid?: string; ry?: number}> = ({p, s = 1, fill = 0.85, foam = 1, liquid = '#e8a420', ry = 0}) => {
  const geo = useMemo(() => lathe([[0, 0], [0.055, 0], [0.058, 0.01], [0.06, 0.16], [0.057, 0.16], [0.052, 0.012], [0, 0.012]], 32), []);
  const h = 0.148 * fill;
  return (
    <group position={p} scale={s} rotation={[0, ry, 0]}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color="#eef4f6" roughness={0.04} clearcoat={1} transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {fill > 0.01 && (
        <mesh position={[0, 0.012 + h / 2, 0]}>
          <cylinderGeometry args={[0.051, 0.05, h, 28]} />
          <meshStandardMaterial color={liquid} roughness={0.2} emissive={liquid} emissiveIntensity={0.25} transparent opacity={0.92} />
        </mesh>
      )}
      {foam > 0.01 && fill > 0.01 && (
        <mesh position={[0, 0.012 + h + 0.012 * foam, 0]} scale={[1, foam, 1]}>
          <cylinderGeometry args={[0.054, 0.051, 0.026, 28]} />
          <meshStandardMaterial color="#fbf6ea" roughness={0.9} />
        </mesh>
      )}
      {/* 取っ手 */}
      <mesh position={[0.072, 0.085, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.035, 0.009, 8, 16, Math.PI]} />
        <meshPhysicalMaterial color="#eef4f6" roughness={0.05} transparent opacity={0.4} />
      </mesh>
    </group>
  );
};

// 背景の玉ボケ（暖かい光の丸）
export const Bokeh: React.FC<{n?: number; seed?: number; z?: number; spread?: [number, number]; y?: [number, number]; colors?: string[]; size?: number; f?: number}> = ({n = 26, seed = 1, z = -4, spread = [-4, 4], y = [0.4, 2.6], colors = ['#ffcc80', '#ffb060', '#ffe0a8'], size = 0.12, f = 0}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: spread[0] + r() * (spread[1] - spread[0]), y: y[0] + r() * (y[1] - y[0]), z: z - r() * 1.5, s: size * (0.6 + r() * 0.9), c: colors[Math.floor(r() * colors.length)], ph: r() * 6}));
  }, [n, seed, z, spread, y, colors, size]);
  return (
    <group>
      {items.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, b.z]}>
          <circleGeometry args={[b.s, 24]} />
          <meshBasicMaterial color={b.c} transparent opacity={0.35 + 0.15 * Math.sin(f * 0.03 + b.ph)} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

// 文字の板（看板・メニュー）
export const textTex = (key: string, lines: string[], opt: {w?: number; h?: number; bg?: string; fg?: string; size?: number; vertical?: boolean; font?: string; border?: string} = {}) =>
  canvasTex('txt' + key, opt.w ?? 512, opt.h ?? 256, (g) => {
    const w = opt.w ?? 512, h = opt.h ?? 256;
    g.fillStyle = opt.bg ?? '#f4efe2';
    g.fillRect(0, 0, w, h);
    if (opt.border) {
      g.strokeStyle = opt.border;
      g.lineWidth = 8;
      g.strokeRect(6, 6, w - 12, h - 12);
    }
    g.fillStyle = opt.fg ?? '#222';
    const size = opt.size ?? 60;
    g.font = `900 ${size}px ${opt.font ?? SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (opt.vertical) {
      // 縦書き：長音・波線・かっこは90度回す。小さい「ゃ」などは右上へ寄せる
      const chars = [...lines[0]];
      const ROT = 'ー－―～〜（）「」『』…';
      const SMALL = 'ぁぃぅぇぉゃゅょっァィゥェォャュョッ';
      chars.forEach((ch, i) => {
        const x = w / 2, y = (h / (chars.length + 0.6)) * (i + 0.8);
        g.save();
        g.translate(x, y);
        if (ROT.includes(ch)) g.rotate(Math.PI / 2);
        else if (SMALL.includes(ch)) g.translate(size * 0.12, -size * 0.12);
        g.fillText(ch, 0, 0);
        g.restore();
      });
    } else lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15));
  });
