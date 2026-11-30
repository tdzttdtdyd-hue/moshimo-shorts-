import React, {useMemo} from 'react';
import * as THREE from 'three';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Seg} from '../ka/Fx';
import {Ball, Box} from '../hae/Fx';

// ---------- 羽（こはく色にすける） ----------
const wingTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(200,140,60,0.35)';
    g.beginPath();
    g.ellipse(64, 256, 52, 248, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(90,50,20,0.9)';
    g.lineWidth = 3;
    for (const x of [30, 50, 70, 92]) {
      g.beginPath();
      g.moveTo(64, 500);
      g.quadraticCurveTo(x, 300, x, 30);
      g.stroke();
    }
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(64, 256, 52, 248, 0, 0, Math.PI * 2);
    g.stroke();
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

// ---------- オオスズメバチ：オレンジの頭、黒い目、大きなアゴ、黄色と黒のしまのおなか ----------
// 原点は足先の高さ（y=0）、頭は +z、体長 約1.2
// clack：アゴの開き（0..1）／fly：飛んでいる
const ORANGE = '#e8901e';
const BROWN = '#3a2214';
export const Hornet: React.FC<{position?: V3; rotation?: V3; scale?: number; f?: number; clack?: number; fly?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, f = 0, clack = 0, fly = 0}) => {
  const tex = wingTex();
  const by = 0.4;
  const flap = fly > 0 ? Math.sin(f * 2.2) : 0;
  const ant = Math.sin(f * 0.13) * 0.1;
  const legs: {base: V3; knee: V3; foot: V3}[] = [];
  for (const s of [-1, 1]) {
    legs.push({base: [s * 0.08, by - 0.08, 0.22], knee: [s * 0.3, by + 0.05, 0.42], foot: [s * 0.36, 0, 0.56]});
    legs.push({base: [s * 0.09, by - 0.08, 0.12], knee: [s * 0.44, by + 0.1, 0.1], foot: [s * 0.56, 0, 0.0]});
    legs.push({base: [s * 0.08, by - 0.08, 0.02], knee: [s * 0.4, by + 0.14, -0.3], foot: [s * 0.5, 0, -0.62]});
  }
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, fly * 0.1, 0]}>
        {/* 胸（こげ茶） */}
        <Ball p={[0, by + 0.02, 0.14]} s={[0.17, 0.17, 0.2]} c={BROWN} rough={0.5} />
        <Ball p={[0, by + 0.14, 0.12]} s={[0.12, 0.05, 0.1]} c="#5a3418" rough={0.5} />
        {/* くびれ */}
        <Ball p={[0, by, -0.08]} s={[0.05, 0.05, 0.06]} c={BROWN} />
        {/* おなか：黄色と黒のしま */}
        <group position={[0, by - 0.04, -0.4]} rotation={[0.2, 0, 0]}>
          {[0, 1, 2, 3, 4].map((i) => {
            const z = 0.22 - i * 0.12;
            const w = 0.22 - Math.abs(i - 1.2) * 0.035;
            return (
              <group key={i}>
                <Ball p={[0, 0, z]} s={[w, w * 0.88, 0.09]} c={i % 2 ? ORANGE : '#f4c030'} rough={0.4} />
                <Ball p={[0, 0, z - 0.06]} s={[w * 0.96, w * 0.84, 0.04]} c="#1c120c" rough={0.4} />
              </group>
            );
          })}
          <Seg a={[0, -0.02, -0.38]} b={[0, -0.04, -0.5]} r={0.03} r2={0.005} c="#1c120c" />
        </group>
        {/* 頭：オレンジ、黒い複眼、大きなアゴ */}
        <Ball p={[0, by + 0.04, 0.42]} s={[0.2, 0.19, 0.14]} c={ORANGE} rough={0.35} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Ball p={[s * 0.15, by + 0.08, 0.42]} s={[0.07, 0.13, 0.08]} c="#2a1a10" rough={0.15} />
            <Ball p={[s * 0.17, by + 0.12, 0.45]} s={[0.015, 0.025, 0.01]} c="#ffffff" e="#ffffff" ei={0.5} seg={[6, 4]} />
            {/* 単眼 */}
            <Ball p={[s * 0.04, by + 0.2, 0.44]} s={[0.018, 0.018, 0.018]} c="#1a1008" rough={0.1} seg={[6, 4]} />
            {/* 触角 */}
            <Seg a={[s * 0.05, by + 0.14, 0.52]} b={[s * 0.12, by + 0.32 + ant * s, 0.62]} r={0.014} c="#3a2214" />
            <Seg a={[s * 0.12, by + 0.32 + ant * s, 0.62]} b={[s * 0.2, by + 0.3 + ant * s, 0.82]} r={0.013} r2={0.01} c="#3a2214" />
            {/* アゴ（左右から閉じる） */}
            <group position={[s * 0.07, by - 0.06, 0.52]} rotation={[0, s * (0.35 + clack * 0.55), 0]}>
              <Box p={[-s * 0.04, 0, 0.06]} s={[0.07, 0.05, 0.14]} c="#2a1608" r={0.3} />
              <Box p={[-s * 0.08, 0, 0.12]} s={[0.04, 0.045, 0.05]} c="#120a04" r={0.3} />
            </group>
          </group>
        ))}
        {/* 顔の前の黄色い部分 */}
        <Ball p={[0, by - 0.02, 0.52]} s={[0.1, 0.08, 0.05]} c="#f4b030" rough={0.35} />
        {/* 羽 */}
        {[-1, 1].map((s) => {
          const open = fly > 0 ? 0.8 + 0.5 * flap : 0.2;
          return (
            <group key={s} position={[s * 0.06, by + 0.16, 0.14]} rotation={[0.1, s * (Math.PI - open), fly > 0 ? s * 0.5 * flap : s * 0.08]}>
              <mesh position={[0, 0, 0.38]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.2, 0.76]} />
                <meshStandardMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.25} />
              </mesh>
            </group>
          );
        })}
        {/* 脚 */}
        {legs.map((l, i) => {
          const foot: V3 = [l.foot[0] * (1 - fly * 0.5), l.foot[1] + fly * 0.2, l.foot[2] * (1 - fly * 0.3)];
          return (
            <group key={i}>
              <Seg a={l.base} b={l.knee} r={0.024} r2={0.02} c={BROWN} />
              <Seg a={l.knee} b={foot} r={0.02} r2={0.012} c="#c87a20" />
            </group>
          );
        })}
      </group>
    </group>
  );
};

// ---------- スズメバチの巣（貝がらのようなしま模様の球） ----------
const nestTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d')!;
    const r = mulberry32(3);
    for (let y = 0; y < 256; y += 6) {
      const v = 150 + r() * 70;
      g.fillStyle = `rgb(${v},${v * 0.82},${v * 0.6})`;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3);
      g.lineTo(256, y + 8);
      g.lineTo(0, y + 8);
      g.fill();
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 3);
    return t;
  };
})();
export const HornetNest: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => {
  const tex = nestTex();
  return (
    <group position={p} scale={s}>
      <mesh scale={[1, 1.15, 1]}>
        <sphereGeometry args={[0.5, 32, 24]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {/* 出入り口 */}
      <mesh position={[0, -0.35, 0.33]} rotation={[0.8, 0, 0]}>
        <circleGeometry args={[0.07, 16]} />
        <meshBasicMaterial color="#120c08" />
      </mesh>
    </group>
  );
};

// ---------- 毛虫（体を波打たせて進む） ----------
export const Caterpillar: React.FC<{p: V3; ry?: number; f?: number; s?: number; c?: string; c2?: string; hairy?: boolean; seed?: number}> = ({p, ry = 0, f = 0, s = 1, c = '#5aa03a', c2 = '#e8d040', hairy = true, seed = 1}) => {
  const n = 9;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {Array.from({length: n}).map((_, i) => {
        const wave = Math.max(0, Math.sin(f * 0.18 - i * 0.7 + seed)) * 0.05;
        const z = (n / 2 - i) * 0.075;
        const head = i === 0;
        return (
          <group key={i} position={[0, 0.06 + wave, z]}>
            <Ball p={[0, 0, 0]} s={[0.06, 0.06, 0.055]} c={head ? '#3a2a1a' : i % 2 ? c : c} rough={0.6} seg={[10, 8]} />
            {!head && <Ball p={[0, 0.045, 0]} s={[0.02, 0.012, 0.02]} c={c2} rough={0.6} seg={[6, 4]} />}
            {hairy &&
              !head &&
              [-1, 1].map((k) => <Seg key={k} a={[k * 0.04, 0.03, 0]} b={[k * 0.1, 0.09, 0]} r={0.004} r2={0.002} c="#f0f0e0" seg={3} />)}
          </group>
        );
      })}
    </group>
  );
};

// ---------- 葉っぱ（食べられて欠けていく） ----------
// eaten：0..1（欠けた分だけ小さく・穴があく）
export const Leaf: React.FC<{p: V3; rot?: V3; s?: number; eaten?: number; c?: string}> = ({p, rot = [0, 0, 0], s = 1, eaten = 0, c = '#4a9a3a'}) => {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.5);
    sh.quadraticCurveTo(0.42, -0.1, 0, 0.5);
    sh.quadraticCurveTo(-0.42, -0.1, 0, -0.5);
    return new THREE.ShapeGeometry(sh, 6);
  }, []);
  const k = 1 - eaten * 0.85;
  if (k < 0.12) return null;
  return (
    <mesh geometry={geo} position={p} rotation={rot} scale={[s * k, s * (0.5 + 0.5 * k), s]}>
      <meshStandardMaterial color={c} roughness={0.7} side={THREE.DoubleSide} />
    </mesh>
  );
};

// ---------- キャベツ（外の葉に穴があいていく） ----------
export const Cabbage: React.FC<{p: V3; s?: number; holes?: number; seed?: number}> = ({p, s = 1, holes = 0, seed = 1}) => {
  const outer = useMemo(() => {
    const r = mulberry32(seed + 5);
    return Array.from({length: 7}).map((_, i) => ({a: (i / 7) * Math.PI * 2 + r() * 0.3, tilt: 0.9 + r() * 0.4, d: r()}));
  }, [seed]);
  return (
    <group position={p} scale={s}>
      <Ball p={[0, 0.25, 0]} s={[0.26, 0.24, 0.26]} c="#a8cc70" rough={0.5} />
      {outer.map((o, i) => {
        const k = Math.max(0, Math.min(1, (holes - o.d * 0.5) * 2));
        return (
          <group key={i} rotation={[0, o.a, 0]}>
            <group position={[0, 0.12, 0.2]} rotation={[o.tilt, 0, 0]}>
              <mesh position={[0, 0.28, 0]} scale={[1 - k * 0.5, 1 - k * 0.3, 1]}>
                <circleGeometry args={[0.3, 14]} />
                <meshStandardMaterial color={k > 0.5 ? '#9ab860' : '#7ab04a'} roughness={0.6} side={THREE.DoubleSide} />
              </mesh>
              {/* 食べられた穴 */}
              {k > 0.1 &&
                [0, 1, 2].map((h) => (
                  <group key={h}>
                    {[0.006, -0.006].map((z) => (
                      <mesh key={z} position={[(h - 1) * 0.1, 0.28 + (h % 2) * 0.08, z]} scale={k}>
                        <circleGeometry args={[0.07, 8]} />
                        <meshBasicMaterial color="#4a3a24" side={THREE.DoubleSide} />
                      </mesh>
                    ))}
                  </group>
                ))}
            </group>
          </group>
        );
      })}
    </group>
  );
};

// ---------- 桜の木：bare=1 で葉も花もない丸はげ ----------
export const SakuraTree: React.FC<{p: V3; s?: number; bare?: number; seed?: number}> = ({p, s = 1, bare = 1, seed = 1}) => {
  const br = useMemo(() => {
    const r = mulberry32(seed);
    const out: {a: V3; b: V3; r: number}[] = [];
    const grow = (a: V3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
      const b: V3 = [a[0] + dir.x * len, a[1] + dir.y * len, a[2] + dir.z * len];
      out.push({a, b, r: rad});
      if (depth <= 0) return;
      for (let k = 0; k < 3; k++) {
        const d = dir.clone().add(new THREE.Vector3((r() - 0.5) * 1.4, 0.2 + r() * 0.5, (r() - 0.5) * 1.4)).normalize();
        grow(b, d, len * 0.72, rad * 0.62, depth - 1);
      }
    };
    grow([0, 0, 0], new THREE.Vector3(0, 1, 0), 1.6, 0.2, 3);
    return out;
  }, [seed]);
  const tips = br.filter((b) => b.r < 0.06);
  return (
    <group position={p} scale={s}>
      {br.map((b, i) => (
        <Seg key={i} a={b.a} b={b.b} r={b.r} r2={b.r * 0.7} c="#4a3428" rough={1} seg={6} />
      ))}
      {bare < 1 &&
        tips.map((t, i) => (
          <Ball key={'f' + i} p={t.b} s={[0.45 * (1 - bare), 0.35 * (1 - bare), 0.45 * (1 - bare)]} c="#f4c0d0" rough={0.9} seg={[10, 8]} />
        ))}
    </group>
  );
};
