import React, {useMemo} from 'react';
import * as THREE from 'three';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Seg} from '../ka/Fx';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const Ball: React.FC<{p: V3; s: V3; c: string; rough?: number; metal?: number; e?: string; ei?: number; rot?: V3; opacity?: number; seg?: [number, number]}> = ({p, s, c, rough = 0.45, metal = 0, e, ei = 0, rot = [0, 0, 0], opacity = 1, seg = [24, 16]}) => (
  <mesh position={p} scale={s} rotation={rot}>
    <sphereGeometry args={[1, seg[0], seg[1]]} />
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={e ?? '#000'} emissiveIntensity={ei} transparent={opacity < 1} opacity={opacity} />
  </mesh>
);
export const Box: React.FC<{p: V3; s: V3; c: string; r?: number; e?: string; ei?: number; rot?: V3}> = ({p, s, c, r = 0.8, e, ei = 0, rot = [0, 0, 0]}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} emissive={e ?? '#000'} emissiveIntensity={ei} />
  </mesh>
);

// ---------- ハエの羽（すけた膜と翅脈） ----------
const flyWingTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(215,225,235,0.30)';
    g.beginPath();
    g.ellipse(128, 256, 110, 245, 0, 0, Math.PI * 2);
    g.fill();
    // 虹色の光沢
    const gr = g.createLinearGradient(0, 0, 256, 512);
    gr.addColorStop(0, 'rgba(160,120,255,0.10)');
    gr.addColorStop(0.5, 'rgba(120,255,200,0.08)');
    gr.addColorStop(1, 'rgba(255,200,120,0.10)');
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = 'rgba(50,42,36,0.85)';
    g.lineWidth = 4;
    for (const x of [40, 80, 128, 176, 214]) {
      g.beginPath();
      g.moveTo(128, 505);
      g.quadraticCurveTo(x, 300, x * 0.9 + 12, 30);
      g.stroke();
    }
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(60, 200);
    g.lineTo(190, 230);
    g.stroke();
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(128, 256, 110, 245, 0, 0, Math.PI * 2);
    g.stroke();
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

// ---------- ハエ（クロバエ風：赤い複眼・灰色の胸・青く光るおなか） ----------
// 原点は足先の高さ（y=0）、頭は +z、体長 約1.0
// rub：前脚をすり合わせる動き（0..1）／fly：飛んでいる（脚をたたみ、羽ばたく）
export const Fly: React.FC<{position?: V3; rotation?: V3; scale?: number; f?: number; rub?: number; fly?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, f = 0, rub = 0, fly = 0}) => {
  const tex = flyWingTex();
  const by = 0.36;
  const hairs = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 46}).map(() => {
      const a = r() * Math.PI * 2, b = r() * 1.1;
      const z = -0.05 + r() * 0.34;
      return {x: Math.cos(a) * 0.24 * Math.sin(b + 0.4), y: 0.2 + 0.08 * Math.cos(b), z, len: 0.03 + r() * 0.035, lean: (r() - 0.5) * 0.6};
    });
  }, []);
  const rubA = rub * Math.sin(f * 0.55);
  const legs: {s: number; base: V3; knee: V3; foot: V3}[] = [];
  for (const s of [-1, 1]) {
    // 前脚：すり合わせるときは持ち上げて内側へ
    legs.push({s, base: [s * 0.09, by - 0.06, 0.24], knee: [s * (0.24 - rub * 0.12), by + 0.06 + rub * 0.08, 0.42 + rub * 0.05], foot: rub > 0 ? [s * (0.04 + 0.03 * rubA), by + 0.1, 0.62] : [s * 0.3, 0, 0.58]});
    legs.push({s, base: [s * 0.1, by - 0.07, 0.12], knee: [s * 0.42, by + 0.08, 0.14], foot: [s * 0.56, 0, 0.02]});
    legs.push({s, base: [s * 0.09, by - 0.07, 0.0], knee: [s * 0.36, by + 0.12, -0.24], foot: [s * 0.44, 0, -0.52]});
  }
  const flap = fly > 0 ? Math.sin(f * 2.3) : 0;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, fly * 0.08, 0]}>
        {/* 胸（灰色に黒いすじ） */}
        <Ball p={[0, by + 0.04, 0.12]} s={[0.22, 0.2, 0.26]} c="#5a5a60" rough={0.6} />
        {[-0.08, 0, 0.08].map((x, i) => (
          <Ball key={i} p={[x, by + 0.2, 0.13]} s={[0.025, 0.035, 0.2]} c="#1c1c20" rough={0.6} />
        ))}
        {/* おなか（金属のように青く光る） */}
        <Ball p={[0, by - 0.01, -0.26]} s={[0.24, 0.19, 0.3]} c="#22344e" rough={0.25} metal={0.7} />
        <Ball p={[0, by + 0.02, -0.2]} s={[0.2, 0.16, 0.12]} c="#2a4262" rough={0.25} metal={0.7} opacity={0.9} />
        {/* 頭と、大きな赤い複眼 */}
        <Ball p={[0, by + 0.04, 0.4]} s={[0.17, 0.17, 0.12]} c="#3a3a40" />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Ball p={[s * 0.12, by + 0.08, 0.43]} s={[0.12, 0.16, 0.12]} c="#8c2216" rough={0.2} e="#3a0804" ei={0.4} seg={[32, 24]} />
            {/* 複眼の小さな目のつぶ */}
            {Array.from({length: 18}).map((_, i) => {
              const a = (i / 18) * Math.PI * 2, rr = 0.6 + (i % 3) * 0.15;
              const n = new THREE.Vector3(s * 0.75, Math.sin(a) * rr * 0.7, 0.4 + Math.cos(a) * rr * 0.3).normalize();
              return <Ball key={i} p={[s * 0.12 + n.x * 0.12, by + 0.08 + n.y * 0.16, 0.43 + n.z * 0.12]} s={[0.012, 0.012, 0.012]} c="#c8483a" rough={0.15} seg={[6, 4]} />;
            })}
            <Ball p={[s * 0.15, by + 0.15, 0.48]} s={[0.025, 0.02, 0.02]} c="#ffffff" e="#ffffff" ei={0.6} seg={[8, 6]} />
          </group>
        ))}
        {/* 口（スポンジのような先） */}
        <Seg a={[0, by - 0.06, 0.46]} b={[0, by - 0.2, 0.52]} r={0.025} c="#2a2420" />
        <Ball p={[0, by - 0.22, 0.53]} s={[0.05, 0.025, 0.04]} c="#3a3028" />
        {/* 剛毛 */}
        {hairs.map((h, i) => (
          <Seg key={i} a={[h.x, by + h.y - 0.02, h.z]} b={[h.x * 1.3 + h.lean * 0.05, by + h.y + h.len, h.z - 0.02]} r={0.006} r2={0.002} c="#141414" seg={4} />
        ))}
        {/* 羽 */}
        {[-1, 1].map((s) => {
          const open = fly > 0 ? 0.7 + 0.55 * flap : 0.32;
          return (
            <group key={s} position={[s * 0.08, by + 0.2, 0.12]} rotation={[0.08, s * (Math.PI - open), fly > 0 ? s * 0.5 * flap : s * 0.12]}>
              <mesh position={[0, 0, 0.36]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.32, 0.72]} />
                <meshStandardMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.2} />
              </mesh>
            </group>
          );
        })}
        {/* 脚 */}
        {legs.map((l, i) => {
          const tuck = fly;
          const foot: V3 = [l.foot[0] * (1 - tuck * 0.5), l.foot[1] + tuck * 0.2, l.foot[2] * (1 - tuck * 0.3)];
          return (
            <group key={i}>
              <Seg a={l.base} b={l.knee} r={0.022} r2={0.018} c="#16161a" />
              <Seg a={l.knee} b={foot} r={0.016} r2={0.01} c="#16161a" />
            </group>
          );
        })}
      </group>
    </group>
  );
};

// 消えるときの光の粒（その場で上へふわっと）
export const Sparks: React.FC<{f: number; at: number; center: V3; n?: number; spread?: number; size?: number; radius?: number; seed?: number}> = ({f, at, center, n = 40, spread = 10, size = 0.05, radius = 0.6, seed = 1}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed + 31);
    return Array.from({length: n}).map(() => ({x: (r() - 0.5) * 2 * radius, y: (r() - 0.5) * radius, z: (r() - 0.5) * 2 * radius, t: at + r() * spread, up: 0.5 + r()}));
  }, [n, at, spread, radius, seed]);
  return (
    <group position={center}>
      {items.map((it, i) => {
        const k = (f - it.t) / 16;
        if (k < 0 || k > 1) return null;
        return (
          <mesh key={i} position={[it.x * (1 + k * 0.6), it.y + k * it.up * radius, it.z * (1 + k * 0.6)]} scale={size * (1 - k)}>
            <sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color="#fff2c0" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- ゴミ袋（ネットつき） ----------
export const TrashBag: React.FC<{p: V3; s?: number; c?: string; ry?: number}> = ({p, s = 1, c = '#3a3a40', ry = 0}) => (
  <group position={p} scale={s} rotation={[0, ry, 0]}>
    <Ball p={[0, 0.3, 0]} s={[0.4, 0.32, 0.36]} c={c} rough={0.3} />
    <Ball p={[0, 0.62, 0]} s={[0.08, 0.1, 0.08]} c={c} rough={0.3} />
    <Ball p={[0.06, 0.72, 0]} s={[0.07, 0.05, 0.04]} c={c} rough={0.3} />
  </group>
);

// ---------- 牛（白黒）：草を食べる ----------
export const Cow: React.FC<{p: V3; ry?: number; s?: number; graze?: number; f?: number; seed?: number}> = ({p, ry = 0, s = 1, graze = 0, f = 0, seed = 1}) => {
  const spots = useMemo(() => {
    const r = mulberry32(seed + 3);
    return Array.from({length: 6}).map(() => ({a: r() * Math.PI * 2, y: (r() - 0.5) * 0.5, z: (r() - 0.5) * 1.4, sx: 0.18 + r() * 0.16}));
  }, [seed]);
  const head = 0.2 + graze * (0.7 + 0.08 * Math.sin(f * 0.15 + seed));
  const tail = Math.sin(f * 0.08 + seed) * 0.4;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Ball p={[0, 1.15, 0]} s={[0.48, 0.48, 0.95]} c="#f2f0ea" rough={0.8} />
      {spots.map((sp, i) => (
        <Ball key={i} p={[Math.cos(sp.a) * 0.4, 1.15 + sp.y * 0.6, sp.z * 0.62]} s={[sp.sx, sp.sx * 0.8, sp.sx * 1.2]} c="#1c1c1e" rough={0.8} />
      ))}
      {/* 首と頭（下げて草を食べる） */}
      <group position={[0, 1.3, 0.8]} rotation={[head, 0, 0]}>
        <Ball p={[0, 0, 0.25]} s={[0.22, 0.24, 0.32]} c="#f2f0ea" rough={0.8} />
        <Ball p={[0, -0.05, 0.6]} s={[0.2, 0.22, 0.28]} c="#1c1c1e" rough={0.8} />
        <Ball p={[0, -0.12, 0.84]} s={[0.16, 0.13, 0.1]} c="#e8b0a8" rough={0.7} />
        {[-1, 1].map((k) => (
          <group key={k}>
            <Ball p={[k * 0.24, 0.08, 0.5]} s={[0.12, 0.05, 0.07]} c="#1c1c1e" />
            <Seg a={[k * 0.1, 0.16, 0.55]} b={[k * 0.2, 0.3, 0.5]} r={0.03} r2={0.015} c="#e8e0c8" />
          </group>
        ))}
      </group>
      {/* 脚 */}
      {[[-0.28, 0.55], [0.28, 0.55], [-0.28, -0.55], [0.28, -0.55]].map(([x, z], i) => (
        <group key={i}>
          <Seg a={[x, 0.95, z]} b={[x, 0.08, z]} r={0.1} r2={0.08} c={i % 2 ? '#1c1c1e' : '#f2f0ea'} />
          <Box p={[x, 0.05, z]} s={[0.15, 0.1, 0.18]} c="#2a2420" />
        </group>
      ))}
      <Ball p={[0, 0.78, 0.15]} s={[0.18, 0.12, 0.2]} c="#f0c8c0" />
      {/* しっぽ */}
      <group position={[0, 1.4, -0.92]} rotation={[0.3, 0, tail]}>
        <Seg a={[0, 0, 0]} b={[0, -0.75, -0.08]} r={0.025} c="#e8e4dc" />
        <Ball p={[0, -0.8, -0.08]} s={[0.05, 0.1, 0.05]} c="#1c1c1e" />
      </group>
    </group>
  );
};

// ---------- 牧場のフン（もりあがった茶色のかたまり） ----------
export const Dung: React.FC<{p: V3; s?: number; k?: number}> = ({p, s = 1, k = 1}) =>
  k <= 0.01 ? null : (
    <group position={p} scale={s * (0.4 + 0.6 * k)}>
      <Ball p={[0, 0.06, 0]} s={[0.42, 0.09, 0.38]} c="#4a3622" rough={0.9} />
      <Ball p={[0.04, 0.14, -0.02]} s={[0.28, 0.08, 0.26]} c="#553e26" rough={0.9} />
      <Ball p={[0.02, 0.21, 0]} s={[0.15, 0.06, 0.14]} c="#5e4428" rough={0.9} />
    </group>
  );

// ---------- カエル（ハスの葉の上） ----------
export const Frog: React.FC<{p: V3; ry?: number; s?: number; f?: number; tongue?: number; look?: number}> = ({p, ry = 0, s = 1, f = 0, tongue = 0, look = 0}) => {
  const throat = 1 + 0.12 * Math.max(0, Math.sin(f * 0.25));
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group rotation={[-0.35, look, 0]}>
        <Ball p={[0, 0.32, 0]} s={[0.42, 0.28, 0.5]} c="#5a9a3a" rough={0.35} />
        <Ball p={[0, 0.4, 0.38]} s={[0.36, 0.2, 0.3]} c="#5a9a3a" rough={0.35} />
        <Ball p={[0, 0.26, 0.42]} s={[0.28 * throat, 0.14 * throat, 0.22]} c="#e8e0a8" rough={0.5} />
        {[-1, 1].map((k) => (
          <group key={k}>
            <Ball p={[k * 0.2, 0.58, 0.42]} s={[0.12, 0.12, 0.12]} c="#5a9a3a" rough={0.35} />
            <Ball p={[k * 0.22, 0.62, 0.5]} s={[0.07, 0.07, 0.05]} c="#1a1a14" rough={0.1} />
            <Ball p={[k * 0.24, 0.65, 0.54]} s={[0.018, 0.018, 0.01]} c="#ffffff" e="#ffffff" ei={0.6} seg={[6, 4]} />
            {/* 後ろ脚 */}
            <Ball p={[k * 0.38, 0.16, -0.2]} s={[0.16, 0.14, 0.34]} c="#4a8a32" rough={0.4} />
            <Ball p={[k * 0.44, 0.04, 0.08]} s={[0.12, 0.04, 0.2]} c="#4a8a32" rough={0.4} />
            {/* 前脚 */}
            <Seg a={[k * 0.22, 0.24, 0.42]} b={[k * 0.28, 0.02, 0.56]} r={0.05} r2={0.04} c="#4a8a32" />
          </group>
        ))}
        {/* 舌：のばしても、空ぶり */}
        {tongue > 0.02 && <Seg a={[0, 0.34, 0.66]} b={[0, 0.5 + tongue * 0.5, 0.66 + tongue * 1.6]} r={0.035} r2={0.05} c="#e86a7a" />}
      </group>
    </group>
  );
};
export const LilyPad: React.FC<{p: V3; r?: number; rot?: number}> = ({p, r = 1, rot = 0}) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, rot]}>
    <circleGeometry args={[r, 32, 0.2, Math.PI * 2 - 0.4]} />
    <meshStandardMaterial color="#3a7a32" roughness={0.6} side={THREE.DoubleSide} />
  </mesh>
);

// ---------- 花（白い小花の集まり：ニンジンの花のような形） ----------
// wilt：しおれる（0..1）
export const Umbel: React.FC<{p: V3; s?: number; wilt?: number; f?: number; seed?: number; c?: string}> = ({p, s = 1, wilt = 0, f = 0, seed = 1, c = '#f4f2ea'}) => {
  const sway = Math.sin(f * 0.04 + seed) * 0.05;
  const col = '#' + new THREE.Color(c).lerp(new THREE.Color('#8a7a4a'), wilt).getHexString();
  return (
    <group position={p} scale={s} rotation={[sway, 0, sway * 0.6 + wilt * 0.5 * (seed % 2 ? 1 : -1)]}>
      <Seg a={[0, 0, 0]} b={[0, 1.1, 0]} r={0.018} c="#5a8a3a" />
      <group position={[0, 1.1, 0]} rotation={[wilt * 0.9, 0, 0]}>
        {Array.from({length: 9}).map((_, i) => {
          const a = (i / 9) * Math.PI * 2;
          const rr = i === 0 ? 0 : 0.16;
          const pos: V3 = [Math.cos(a) * rr, 0.04 - wilt * 0.05, Math.sin(a) * rr];
          return (
            <group key={i}>
              <Seg a={[0, -0.08, 0]} b={pos} r={0.006} c="#6a9a4a" seg={4} />
              <Ball p={pos} s={[0.09 * (1 - wilt * 0.4), 0.035, 0.09 * (1 - wilt * 0.4)]} c={col} rough={0.8} seg={[10, 6]} />
            </group>
          );
        })}
      </group>
    </group>
  );
};

// ---------- ミツバチ（数匹だけ） ----------
export const Bee: React.FC<{p: V3; ry?: number; s?: number; f?: number}> = ({p, ry = 0, s = 1, f = 0}) => {
  const flap = Math.sin(f * 2.1);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Ball p={[0, 0, -0.1]} s={[0.12, 0.12, 0.18]} c="#e8b020" rough={0.5} />
      {[-0.14, -0.04, 0.04].map((z, i) => (
        <Ball key={i} p={[0, 0, z - 0.06]} s={[0.125, 0.125, 0.03]} c="#1a1410" />
      ))}
      <Ball p={[0, 0.02, 0.1]} s={[0.1, 0.1, 0.1]} c="#4a3a20" rough={0.7} />
      <Ball p={[0, 0.02, 0.22]} s={[0.07, 0.07, 0.06]} c="#1a1410" />
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.12, 0.12, 0.05]} rotation={[-Math.PI / 2 + 0.3, 0, k * (0.5 + 0.5 * flap)]}>
          <planeGeometry args={[0.2, 0.12]} />
          <meshStandardMaterial color="#e8f0ff" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- カカオの木（幹に直接、花と実がつく） ----------
const CACAO = (() => {
  const r = mulberry32(81);
  const pods = Array.from({length: 11}).map((_, i) => ({y: 0.6 + r() * 2.0, a: r() * Math.PI * 2, s: 0.75 + r() * 0.4, c: ['#d88a2a', '#c8a030', '#b8502a', '#e0b040'][i % 4], order: r()}));
  const flowers = Array.from({length: 18}).map(() => ({y: 0.5 + r() * 2.2, a: r() * Math.PI * 2}));
  const leaves = Array.from({length: 70}).map(() => ({a: r() * Math.PI * 2, y: 3.2 + r() * 1.8, rr: 0.4 + r() * 1.6, tilt: r() * 0.8, s: 0.8 + r() * 0.5}));
  return {pods, flowers, leaves};
})();
// pods：実の残りぐあい（1 → 0 で、ひとつずつ消える）
export const CacaoTree: React.FC<{p: V3; s?: number; pods?: number; f?: number}> = ({p, s = 1, pods = 1, f = 0}) => (
  <group position={p} scale={s}>
    <Seg a={[0, 0, 0]} b={[0.1, 3.4, 0]} r={0.2} r2={0.14} c="#6a5038" rough={1} />
    <Seg a={[0.08, 2.9, 0]} b={[0.9, 4.0, 0.3]} r={0.09} r2={0.05} c="#6a5038" rough={1} />
    <Seg a={[0.08, 3.1, 0]} b={[-0.8, 4.1, -0.2]} r={0.09} r2={0.05} c="#6a5038" rough={1} />
    {CACAO.leaves.map((l, i) => (
      <mesh key={i} position={[Math.cos(l.a) * l.rr, l.y, Math.sin(l.a) * l.rr]} rotation={[l.tilt - 0.4 + 0.04 * Math.sin(f * 0.04 + i), l.a, 0.3]} scale={l.s}>
        <circleGeometry args={[0.32, 10]} />
        <meshStandardMaterial color={i % 3 ? '#2e6a2a' : '#4a8a36'} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
    ))}
    {CACAO.flowers.map((fl, i) => (
      <Ball key={i} p={[Math.cos(fl.a) * (0.2 - fl.y * 0.018), fl.y, Math.sin(fl.a) * (0.2 - fl.y * 0.018)]} s={[0.035, 0.035, 0.035]} c="#f4ecd8" seg={[8, 6]} />
    ))}
    {CACAO.pods.map((pd, i) => {
      const k = clamp01((pods - pd.order * 0.9) * 6);
      if (k <= 0.01) return null;
      return (
        <group key={i} position={[Math.cos(pd.a) * (0.2 - pd.y * 0.018), pd.y, Math.sin(pd.a) * (0.2 - pd.y * 0.018)]} rotation={[0, -pd.a, 0.15]} scale={pd.s * k}>
          <Seg a={[0, 0.12, 0]} b={[0.08, 0.02, 0]} r={0.02} c="#5a4a2a" />
          <mesh position={[0.18, -0.1, 0]}>
            <sphereGeometry args={[0.14, 12, 10]} />
            <meshStandardMaterial color={pd.c} roughness={0.55} />
          </mesh>
          {/* たてのみぞ（くびれた細長い実） */}
          <mesh position={[0.18, -0.1, 0]} scale={[1, 1.9, 1]}>
            <sphereGeometry args={[0.14, 10, 12]} />
            <meshStandardMaterial color={pd.c} roughness={0.55} flatShading />
          </mesh>
        </group>
      );
    })}
  </group>
);

// ---------- プレゼントの箱（ふたが開いて、中から干しいも） ----------
export const GiftBox: React.FC<{position?: V3; rotation?: V3; s?: number; open?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0], s = 1, open = 0}) => (
  <group position={position} rotation={rotation} scale={s}>
    {/* 箱 */}
    <Box p={[0, 0.06, 0]} s={[0.3, 0.12, 0.22]} c="#f08aa8" r={0.5} />
    <Box p={[0, 0.06, 0]} s={[0.04, 0.125, 0.225]} c="#d8303a" r={0.4} />
    {/* 干しいも（平たい金色の切り身、白い粉） */}
    {open > 0.05 &&
      [-0.08, 0, 0.08].map((x, i) => (
        <group key={i} position={[x, 0.12 + open * 0.02, 0]} rotation={[0, 0, (i - 1) * 0.15]}>
          <Box p={[0, 0, 0]} s={[0.07, 0.03, 0.18]} c="#e8a030" r={0.6} e="#a85a10" ei={0.15} />
          <Box p={[0, 0.016, 0]} s={[0.06, 0.004, 0.16]} c="#f8e8c0" r={0.9} />
        </group>
      ))}
    {/* ふた */}
    <group position={[0, 0.12, -0.11]} rotation={[-open * 1.9, 0, 0]}>
      <Box p={[0, 0.02, 0.11]} s={[0.32, 0.04, 0.24]} c="#f08aa8" r={0.5} />
      <Box p={[0, 0.02, 0.11]} s={[0.045, 0.045, 0.245]} c="#d8303a" r={0.4} />
      <Ball p={[-0.04, 0.06, 0.11]} s={[0.05, 0.03, 0.03]} c="#d8303a" />
      <Ball p={[0.04, 0.06, 0.11]} s={[0.05, 0.03, 0.03]} c="#d8303a" />
    </group>
  </group>
);

// ---------- ハート（ぽんと出る） ----------
export const heartShape = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.5);
  sh.bezierCurveTo(-0.1, -0.35, -0.6, -0.1, -0.5, 0.2);
  sh.bezierCurveTo(-0.42, 0.45, -0.1, 0.5, 0, 0.25);
  sh.bezierCurveTo(0.1, 0.5, 0.42, 0.45, 0.5, 0.2);
  sh.bezierCurveTo(0.6, -0.1, 0.1, -0.35, 0, -0.5);
  return sh;
})();
export const Heart: React.FC<{p: V3; s?: number; c?: string}> = ({p, s = 1, c = '#ff5a7a'}) =>
  s <= 0.01 ? null : (
    <mesh position={p} scale={s}>
      <extrudeGeometry args={[heartShape, {depth: 0.15, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3}]} />
      <meshStandardMaterial color={c} roughness={0.35} emissive={c} emissiveIntensity={0.3} />
    </mesh>
  );
