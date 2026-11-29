import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {Earth} from '../three/Earth';

const D = Math.PI / 180;

// ---------- 光のにじみ（スプライト） ----------
const glowTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.18, 'rgba(255,255,255,0.65)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.18)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
export const Glow: React.FC<{p: V3; size: number; opacity?: number; color?: string; depthTest?: boolean}> = ({p, size, opacity = 1, color = '#ffffff', depthTest = false}) => (
  <sprite position={p} scale={[size, size, 1]}>
    <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={depthTest} toneMapped={false} fog={false} />
  </sprite>
);

// ---------- 断面の見える地球 ----------
// 日本（北緯35.7° 東経139.7°）が、切り口の面（z=0, x>0）の上に来るように地球を回す。
// 切り取るのは x>0 かつ z>0 のくさび形。穴は日本から中心へ、切り口の面に沿ってのびる。
const JP_LOCAL = new THREE.Vector3(Math.cos(35.7 * D) * Math.sin(139.7 * D), Math.sin(35.7 * D), Math.cos(35.7 * D) * Math.cos(139.7 * D));
export const JP_DIR = new THREE.Vector3(Math.sin(0.62), Math.cos(0.62), 0);
const EARTH_Q = new THREE.Quaternion().setFromUnitVectors(JP_LOCAL, JP_DIR);
const EARTH_ROT = new THREE.Euler().setFromQuaternion(EARTH_Q);
const CLIP = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];

// 断面の模様（中心から：内核・外核・マントル・地殻）。中が見やすいよう地殻だけ少し厚めに描く
const ringTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const S = 1024, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    const C = S / 2;
    const band = (r0: number, r1: number, stops: [number, string][]) => {
      const gr = g.createRadialGradient(C, C, r1 * C, C, C, r0 * C);
      stops.forEach(([o, col]) => gr.addColorStop(o, col));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(C, C, r0 * C, 0, Math.PI * 2);
      g.fill();
    };
    band(1, 0.972, [[0, '#5a4030'], [1, '#8a6a48']]);
    band(0.972, 0.546, [[0, '#7a1e10'], [0.5, '#b8361a'], [1, '#e2642a']]);
    band(0.546, 0.192, [[0, '#ff7a1a'], [1, '#ffb44a']]);
    band(0.192, 0, [[0, '#fffbe8'], [0.6, '#ffe7a0'], [1, '#ffd070']]);
    // マントルの対流のうず、外核の流れ（うすい模様）
    const r = mulberry32(7);
    g.globalAlpha = 0.18;
    for (let i = 0; i < 260; i++) {
      const rr = (0.58 + r() * 0.38) * C, a = r() * Math.PI * 2, l = 0.08 + r() * 0.25;
      g.strokeStyle = r() < 0.5 ? '#ffb070' : '#3a0a04';
      g.lineWidth = 2 + r() * 5;
      g.beginPath();
      g.arc(C, C, rr, a, a + l);
      g.stroke();
    }
    for (let i = 0; i < 140; i++) {
      const rr = (0.22 + r() * 0.31) * C, a = r() * Math.PI * 2, l = 0.1 + r() * 0.4;
      g.strokeStyle = r() < 0.5 ? '#fff0b0' : '#c84a10';
      g.lineWidth = 2 + r() * 4;
      g.beginPath();
      g.arc(C, C, rr, a, a + l);
      g.stroke();
    }
    g.globalAlpha = 1;
    // 層の境目の細い線
    g.strokeStyle = 'rgba(255,240,210,0.55)';
    g.lineWidth = 3;
    [0.972, 0.546, 0.192].forEach((k) => {
      g.beginPath();
      g.arc(C, C, k * C, 0, Math.PI * 2);
      g.stroke();
    });
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
})();

const ClipChildren: React.FC<{children: React.ReactNode}> = ({children}) => {
  const ref = useRef<THREE.Group>(null);
  const {gl} = useThree();
  useLayoutEffect(() => {
    gl.localClippingEnabled = true;
    ref.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m) return;
      (Array.isArray(m) ? m : [m]).forEach((mm) => {
        mm.clippingPlanes = CLIP;
        mm.clipIntersection = true;
        mm.needsUpdate = true;
      });
    });
  });
  return <group ref={ref}>{children}</group>;
};

export const CutEarth: React.FC<{R: number; pod?: number; glow?: number; f: number}> = ({R, pod, glow = 1, f}) => {
  const pulse = 0.85 + 0.15 * Math.sin(f * 0.18);
  const shaftLen = R * 0.995;
  const mid = JP_DIR.clone().multiplyScalar(shaftLen / 2);
  const ang = Math.atan2(JP_DIR.y, JP_DIR.x) - Math.PI / 2;
  const podP = pod !== undefined ? JP_DIR.clone().multiplyScalar(R * (1 - pod)) : null;
  return (
    <group>
      <ClipChildren>
        <group rotation={EARTH_ROT}>
          <Earth real radius={R} tilt={0} spin={0} clouds={false} detail={96} />
        </group>
      </ClipChildren>
      {/* 切り口の2面 */}
      <mesh position={[0, 0, 0.001]}>
        <circleGeometry args={[R * 0.998, 160, -Math.PI / 2, Math.PI]} />
        <meshBasicMaterial map={ringTex()} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0.001, 0, 0]}>
        <circleGeometry args={[R * 0.998, 160, Math.PI / 2, Math.PI]} />
        <meshBasicMaterial map={ringTex()} toneMapped={false} side={THREE.DoubleSide} color="#d8d0c8" />
      </mesh>
      {/* 日本から中心への穴 */}
      <mesh position={[mid.x, mid.y, R * 0.006]} rotation={[0, 0, ang]}>
        <cylinderGeometry args={[R * 0.009, R * 0.009, shaftLen, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <Glow p={[0, 0, R * 0.02]} size={R * 0.9 * pulse} opacity={0.55 * glow} color="#ffd890" />
      {podP && (
        <>
          <mesh position={[podP.x, podP.y, R * 0.012]}>
            <sphereGeometry args={[R * 0.022, 16, 12]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          <Glow p={[podP.x, podP.y, R * 0.03]} size={R * 0.16} opacity={0.9} color="#9fe0ff" />
        </>
      )}
    </group>
  );
};
// 切り口の面（z=0）の上での位置（深さ km → ワールド座標）
export const shaftPoint = (R: number, km: number): V3 => {
  const k = 1 - Math.min(6371, km) / 6371;
  return [JP_DIR.x * R * k, JP_DIR.y * R * k, R * 0.01];
};

// ---------- 掘削カプセル ----------
// 原点がカプセルの中心。全長 約6（ドリル込み）。y=-3.3 が刃先
export const Pod: React.FC<{p: V3; spin: number; heat?: number; light?: number; window?: string}> = ({p, spin, heat = 0, light = 1, window = '#bfe8ff'}) => {
  const bitCol = new THREE.Color('#3a3a40').lerp(new THREE.Color('#ff6a20'), Math.min(1, heat));
  return (
    <group position={p}>
      {/* 胴体 */}
      <mesh>
        <cylinderGeometry args={[1.1, 1.1, 3.0, 40]} />
        <meshStandardMaterial color="#c9ccd2" metalness={0.75} roughness={0.32} />
      </mesh>
      {[-1.2, 0, 1.2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[1.14, 1.14, 0.16, 40]} />
          <meshStandardMaterial color="#3c4048" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {/* 上のふた */}
      <mesh position={[0, 1.5, 0]}>
        <sphereGeometry args={[1.1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d8dbe0" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.65, 0]}>
        <torusGeometry args={[0.28, 0.07, 10, 24]} />
        <meshStandardMaterial color="#5a5e66" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* 丸窓（中の明かり） */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        return (
          <mesh key={i} position={[Math.sin(a) * 1.11, 0.6, Math.cos(a) * 1.11]} rotation={[0, a, 0]}>
            <circleGeometry args={[0.26, 24]} />
            <meshBasicMaterial color={window} toneMapped={false} />
          </mesh>
        );
      })}
      {/* 回るドリル */}
      <group position={[0, -1.5, 0]} rotation={[0, spin, 0]}>
        <mesh position={[0, -0.9, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.08, 1.8, 6]} />
          <meshStandardMaterial color={bitCol} metalness={0.6} roughness={0.35} emissive="#ff5a10" emissiveIntensity={heat * 0.9} flatShading />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.sin((i / 3) * Math.PI * 2) * 0.55, -0.8, Math.cos((i / 3) * Math.PI * 2) * 0.55]} rotation={[0.55 * Math.cos((i / 3) * Math.PI * 2), 0, -0.55 * Math.sin((i / 3) * Math.PI * 2)]}>
            <boxGeometry args={[0.16, 1.7, 0.36]} />
            <meshStandardMaterial color="#8a8e96" metalness={0.8} roughness={0.25} />
          </mesh>
        ))}
      </group>
      {light > 0 && <pointLight position={[0, -4.5, 1.5]} intensity={45 * light} distance={24} color="#e8f4ff" />}
      {light > 0 && <pointLight position={[0, 1, 3]} intensity={18 * light} distance={12} color="#ffffff" />}
    </group>
  );
};

// ---------- 掘ったときに飛び散る岩くず ----------
export const Debris: React.FC<{f: number; at: V3; color: string; hot?: number; count?: number; seed?: number; spread?: number}> = ({f, at, color, hot = 0, count = 60, seed = 3, spread = 1}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: count}).map(() => ({a: r() * Math.PI * 2, v: 0.08 + r() * 0.14, up: 0.18 + r() * 0.3, ph: Math.floor(r() * 40), s: 0.06 + r() * 0.14, rot: r() * 6}));
  }, [count, seed]);
  return (
    <group>
      {items.map((it, i) => {
        const t = (f + it.ph) % 40;
        const x = at[0] + Math.cos(it.a) * it.v * t * spread * 1.6;
        const z = at[2] + Math.sin(it.a) * it.v * t * spread * 0.6 + 0.8;
        const y = at[1] + it.up * t - 0.012 * t * t;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[it.rot + t * 0.2, it.rot, 0]} scale={it.s * (1 - t / 48)}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={color} roughness={0.9} emissive="#ff7a20" emissiveIntensity={hot} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- 地中の断面の壁 ----------
// 壁は z=0 の面。色・光・凹凸は細かい画像（テクスチャ）で描く：地層の縞、小石、ひび。
// color(x, y, n) → [地の色, 光る強さ 0..1, 光の色]
export type RockFn = (x: number, y: number, n: number) => {c: THREE.Color; g: number; gc?: THREE.Color};
export const RockWall: React.FC<{w: number; h: number; top: number; fn: RockFn; relief?: number; seed?: number; glowMul?: number; res?: number}> = ({w, h, top, fn, relief = 0.6, seed = 2, glowMul = 1, res = 600}) => {
  const {geo, map, glow, bump} = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 140, Math.round((140 * h) / w));
    g.translate(0, top - h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, fbm3(p.getX(i) * 0.05, p.getY(i) * 0.05, 0.5, seed + 3, 3) * relief * 3);
    g.computeVertexNormals();
    const W = res, H = Math.round((res * h) / w);
    const mk = () => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      return c;
    };
    const cc = mk(), gc = mk(), bc = mk();
    const cx = cc.getContext('2d')!, gx = gc.getContext('2d')!, bx = bc.getContext('2d')!;
    const ci = cx.createImageData(W, H), gi = gx.createImageData(W, H), bi = bx.createImageData(W, H);
    const glow0 = new THREE.Color('#ff6a1a').convertLinearToSRGB();
    for (let j = 0; j < H; j++) {
      const y = top - (j / H) * h;
      for (let i = 0; i < W; i++) {
        const x = -w / 2 + (i / W) * w;
        const n = fbm3(x * 0.09, y * 0.09, 0.5, seed, 4);
        const grain = fbm3(x * 1.1, y * 1.1, 3.3, seed + 1, 2);
        const r0 = fn(x, y, n);
        const c = r0.c.clone().convertLinearToSRGB();
        const gl = r0.g;
        const gcol = r0.gc ? r0.gc.clone().convertLinearToSRGB() : undefined;
        const k = 0.86 + grain * 0.5;
        const o = (j * W + i) * 4;
        ci.data[o] = Math.min(255, c.r * k * 255);
        ci.data[o + 1] = Math.min(255, c.g * k * 255);
        ci.data[o + 2] = Math.min(255, c.b * k * 255);
        ci.data[o + 3] = 255;
        const gg = Math.max(0, Math.min(1.5, gl * glowMul));
        const col = gcol ?? glow0;
        gi.data[o] = Math.min(255, col.r * gg * 255);
        gi.data[o + 1] = Math.min(255, col.g * gg * 255);
        gi.data[o + 2] = Math.min(255, col.b * gg * 255);
        gi.data[o + 3] = 255;
        const hh = 128 + n * 90 + grain * 60;
        bi.data[o] = bi.data[o + 1] = bi.data[o + 2] = Math.max(0, Math.min(255, hh));
        bi.data[o + 3] = 255;
      }
    }
    cx.putImageData(ci, 0, 0);
    gx.putImageData(gi, 0, 0);
    bx.putImageData(bi, 0, 0);
    // 小石とひび
    const r = mulberry32(seed + 10);
    const pxPerU = W / w;
    for (let k = 0; k < (W * H) / 900; k++) {
      const i = r() * W, j = r() * H;
      const x = -w / 2 + (i / W) * w, y = top - (j / H) * h;
      const base = fn(x, y, fbm3(x * 0.09, y * 0.09, 0.5, seed, 4)).c.clone().convertLinearToSRGB();
      const rad = (0.12 + r() * r() * 0.6) * pxPerU;
      const rot = r() * Math.PI;
      const light = r() < 0.5;
      base.multiplyScalar(light ? 1.25 : 0.7);
      cx.fillStyle = 'rgba(0,0,0,0.35)';
      cx.beginPath();
      cx.ellipse(i + rad * 0.15, j + rad * 0.2, rad, rad * 0.7, rot, 0, Math.PI * 2);
      cx.fill();
      cx.fillStyle = '#' + base.getHexString();
      cx.beginPath();
      cx.ellipse(i, j, rad, rad * 0.7, rot, 0, Math.PI * 2);
      cx.fill();
      bx.fillStyle = 'rgba(255,255,255,0.7)';
      bx.beginPath();
      bx.ellipse(i, j, rad, rad * 0.7, rot, 0, Math.PI * 2);
      bx.fill();
    }
    cx.lineCap = 'round';
    for (let k = 0; k < 70; k++) {
      let i = r() * W, j = r() * H;
      let a = r() * Math.PI * 2;
      cx.strokeStyle = 'rgba(10,6,4,0.55)';
      bx.strokeStyle = 'rgba(0,0,0,0.9)';
      cx.lineWidth = bx.lineWidth = 1 + r() * 2.2;
      cx.beginPath();
      bx.beginPath();
      cx.moveTo(i, j);
      bx.moveTo(i, j);
      const segs = 6 + Math.floor(r() * 14);
      for (let q = 0; q < segs; q++) {
        a += (r() - 0.5) * 1.2;
        i += Math.cos(a) * 9;
        j += Math.sin(a) * 9;
        cx.lineTo(i, j);
        bx.lineTo(i, j);
      }
      cx.stroke();
      bx.stroke();
    }
    const tex = (c: HTMLCanvasElement, srgb: boolean) => {
      const t = new THREE.CanvasTexture(c);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    return {geo: g, map: tex(cc, true), glow: tex(gc, true), bump: tex(bc, false)};
  }, [w, h, top, fn, relief, seed, glowMul, res]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial map={map} emissiveMap={glow} emissive="#ffffff" emissiveIntensity={1} bumpMap={bump} bumpScale={0.25} roughness={0.95} metalness={0} />
    </mesh>
  );
};

// ---------- 掘った縦穴（断面で半分に切った筒）：上から刃先まで ----------
const shaftTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, '#050403');
    gr.addColorStop(0.18, '#2a2420');
    gr.addColorStop(0.5, '#4a423a');
    gr.addColorStop(0.82, '#2a2420');
    gr.addColorStop(1, '#050403');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 512);
    // ドリルが削った、ななめの溝
    const r = mulberry32(5);
    for (let k = 0; k < 60; k++) {
      const y = r() * 560 - 40;
      g.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,0.35)' : 'rgba(255,240,220,0.08)';
      g.lineWidth = 1 + r() * 3;
      g.beginPath();
      g.moveTo(0, y);
      g.quadraticCurveTo(128, y + 18, 256, y);
      g.stroke();
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  };
})();
export const Shaft: React.FC<{top: number; bottom: number; r?: number; tint?: string}> = ({top, bottom, r = 1.75, tint = '#ffffff'}) => {
  const len = Math.max(0.01, top - bottom);
  const map = useMemo(() => {
    const t = shaftTex().clone();
    t.needsUpdate = true;
    return t;
  }, []);
  map.repeat.set(1, len / 6);
  return (
    <mesh position={[0, (top + bottom) / 2, 0.05]}>
      <planeGeometry args={[r * 2, len]} />
      <meshStandardMaterial map={map} color={tint} roughness={1} />
    </mesh>
  );
};

// ---------- 流れるマントル（シェーダー：ゆっくりうずを巻いて流れる、赤く光る岩） ----------
const NOISE = `
vec3 hash3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return -1.0 + 2.0*fract(sin(p)*43758.5453123); }
float noise(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); vec3 u=f*f*(3.0-2.0*f);
  return mix(mix(mix(dot(hash3(i+vec3(0,0,0)),f-vec3(0,0,0)),dot(hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),
                 mix(dot(hash3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
             mix(mix(dot(hash3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),
                 mix(dot(hash3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
`;
const magmaFS = `
uniform float uT; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uShaft; varying vec3 vP;
${NOISE}
void main(){
  vec2 q = vP.xy * 0.055;
  // 対流：ゆっくり回るうず
  vec2 w = vec2(fbm(vec3(q*1.3, uT*0.004)), fbm(vec3(q*1.3+5.2, uT*0.004+3.0)));
  float n = fbm(vec3(q + 1.8*w + vec2(0.0, uT*0.0025), uT*0.003));
  float veins = smoothstep(0.02, 0.0, abs(fbm(vec3(q*2.2 + w, uT*0.005)) ));
  vec3 col = mix(uA, uB, smoothstep(-0.35, 0.4, n));
  col = mix(col, uC, veins*0.85);
  float sh = smoothstep(uShaft, uShaft-0.6, abs(vP.x));
  col *= 1.0 - 0.5*sh;
  gl_FragColor = vec4(col, 1.0);
}`;
const posVS = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export const MagmaWall: React.FC<{f: number; w: number; h: number; top: number; a?: string; b?: string; c?: string; shaftR?: number}> = ({f, w, h, top, a = '#5a0e06', b = '#e0501a', c = '#ffd27a', shaftR = 1.7}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: posVS,
        fragmentShader: magmaFS,
        uniforms: {uT: {value: 0}, uA: {value: new THREE.Color(a)}, uB: {value: new THREE.Color(b)}, uC: {value: new THREE.Color(c)}, uShaft: {value: shaftR}},
        toneMapped: false,
      }),
    [a, b, c, shaftR],
  );
  mat.uniforms.uT.value = f;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 200, 400);
    g.translate(0, top - h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      if (Math.abs(x) < shaftR) p.setZ(i, -Math.sqrt(shaftR * shaftR - x * x));
      else p.setZ(i, fbm3(x * 0.1, p.getY(i) * 0.1, 0, 9, 4) * 0.8);
    }
    return g;
  }, [w, h, top, shaftR]);
  return <mesh geometry={geo} material={mat} />;
};

// ---------- 溶けた鉄の海（外核） ----------
const seaVS = `uniform float uT; varying vec3 vP; varying float vH;
${NOISE}
void main(){ vec3 p = position; float h = fbm(vec3(p.x*0.03, p.z*0.03 - uT*0.012, uT*0.01))*5.0 + sin(p.x*0.12 + uT*0.08)*0.8; p.y += h; vH = h; vP = p; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }`;
const seaFS = `uniform float uT; varying vec3 vP; varying float vH;
${NOISE}
void main(){
  float flow = fbm(vec3(vP.x*0.05 + uT*0.01, vP.z*0.05 - uT*0.02, uT*0.006));
  float streak = smoothstep(0.03, 0.0, abs(flow));
  vec3 col = mix(vec3(0.95,0.32,0.05), vec3(1.0,0.75,0.3), smoothstep(-1.5, 3.0, vH));
  col = mix(col, vec3(1.0,0.95,0.7), streak*0.8);
  gl_FragColor = vec4(col, 1.0);
}`;
export const IronSea: React.FC<{f: number; y: number; size?: number}> = ({f, y, size = 700}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: seaVS, fragmentShader: seaFS, uniforms: {uT: {value: 0}}, toneMapped: false}), []);
  mat.uniforms.uT.value = f;
  const geo = useMemo(() => new THREE.PlaneGeometry(size, size, 220, 220).rotateX(-Math.PI / 2), [size]);
  return <mesh geometry={geo} material={mat} position={[0, y, 0]} />;
};

// ---------- 内核：白く光る固体の鉄の結晶 ----------
export const IronCrystals: React.FC<{y: number; area?: number; count?: number; seed?: number; heat?: number; clear?: number; avoid?: [number, number]}> = ({y, area = 160, count = 520, seed = 4, heat = 1, clear = 0, avoid}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: count}).map(() => {
      const x = (r() - 0.5) * area, z = (r() - 0.5) * area;
      const d = Math.hypot(x, z);
      if (d < clear + 2.4) return null;
      // カメラと中心のあいだ（視線の通り道）には置かない
      if (avoid) {
        const L = Math.hypot(avoid[0], avoid[1]);
        const ux = avoid[0] / L, uz = avoid[1] / L;
        const along = x * ux + z * uz;
        const perp = Math.abs(x * uz - z * ux);
        if (along > 0 && along < L + 6 && perp < 7 + along * 0.25) return null;
      }
      return {x, z, h: 1.5 + r() * 7 * (0.6 + 0.4 * Math.cos(d * 0.05)), w: 1.2 + r() * 2.4, ry: r() * Math.PI, tilt: (r() - 0.5) * 0.4, c: r()};
    }).filter((v): v is NonNullable<typeof v> => !!v);
  }, [area, count, seed, clear, avoid]);
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[area * 2, area * 2]} />
        <meshStandardMaterial color="#4a2410" emissive="#ff6a20" emissiveIntensity={0.3 * heat} roughness={0.6} />
      </mesh>
      {items.map((it, i) => (
        <mesh key={i} position={[it.x, it.h / 2, it.z]} rotation={[it.tilt, it.ry, it.tilt * 0.5]}>
          <cylinderGeometry args={[it.w * 0.55, it.w, it.h, 6]} />
          <meshStandardMaterial color="#5a3018" emissive={it.c < 0.4 ? '#fff0c0' : '#ff9a3a'} emissiveIntensity={(0.15 + it.c * 0.55) * heat} roughness={0.3} metalness={0.6} flatShading />
        </mesh>
      ))}
    </group>
  );
};

// ---------- 地上の掘削やぐら ----------
export const Derrick: React.FC<{h?: number; base?: number}> = ({h = 16, base = 6}) => {
  const steel = '#d0503a';
  const legs = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const top = base * 0.18;
  const at = (s: number, y: number) => (base / 2) * (1 - y / h) + (top / 2) * (y / h) * s;
  const levels = 7;
  return (
    <group>
      {legs.map(([sx, sz], i) => {
        const x0 = (sx * base) / 2, z0 = (sz * base) / 2, x1 = (sx * top) / 2, z1 = (sz * top) / 2;
        const len = Math.hypot(x1 - x0, h, z1 - z0);
        const v = new THREE.Vector3(x1 - x0, h, z1 - z0).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
        return (
          <mesh key={i} position={[(x0 + x1) / 2, h / 2, (z0 + z1) / 2]} quaternion={q}>
            <boxGeometry args={[0.22, len, 0.22]} />
            <meshStandardMaterial color={steel} roughness={0.6} metalness={0.3} />
          </mesh>
        );
      })}
      {Array.from({length: levels}).map((_, k) => {
        const y = ((k + 1) / (levels + 1)) * h;
        const half = (base / 2) * (1 - y / h) + (top / 2) * (y / h);
        return (
          <group key={k} position={[0, y, 0]}>
            {[0, 1, 2, 3].map((j) => (
              <mesh key={j} rotation={[0, (j * Math.PI) / 2, 0]} position={[Math.sin((j * Math.PI) / 2) * half, 0, Math.cos((j * Math.PI) / 2) * half]}>
                <boxGeometry args={[half * 2, 0.12, 0.12]} />
                <meshStandardMaterial color={steel} roughness={0.6} metalness={0.3} />
              </mesh>
            ))}
          </group>
        );
      })}
      {void at}
      {/* てっぺんの滑車 */}
      <mesh position={[0, h + 0.4, 0]}>
        <boxGeometry args={[top * 1.6, 0.8, top * 1.6]} />
        <meshStandardMaterial color="#e8c040" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* 足場 */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[base + 1.6, 0.3, base + 1.6]} />
        <meshStandardMaterial color="#6a6e76" roughness={0.8} />
      </mesh>
    </group>
  );
};

// ヘルメット（人の頭の上に置く：立ち姿のとき y=1.76 付近）
export const HardHat: React.FC<{p: V3; color?: string}> = ({p, color = '#f2c230'}) => (
  <group position={p}>
    <mesh>
      <sphereGeometry args={[0.135, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.005, 0.03]}>
      <cylinderGeometry args={[0.165, 0.165, 0.015, 24]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
  </group>
);
