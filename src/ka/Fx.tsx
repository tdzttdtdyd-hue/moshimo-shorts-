import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ---------- 2点を結ぶ細い筒（脚・触角・針など） ----------
const UP = new THREE.Vector3(0, 1, 0);
export const Seg: React.FC<{a: V3; b: V3; r: number; r2?: number; c: string; rough?: number; seg?: number}> = ({a, b, r, r2, c, rough = 0.5, seg = 8}) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const m = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={m} quaternion={q}>
      <cylinderGeometry args={[r2 ?? r, r, len, seg]} />
      <meshStandardMaterial color={c} roughness={rough} />
    </mesh>
  );
};
const Ball: React.FC<{p: V3; s: V3; c: string; rough?: number; e?: string; ei?: number; rot?: V3; opacity?: number}> = ({p, s, c, rough = 0.45, e, ei = 0, rot = [0, 0, 0], opacity = 1}) => (
  <mesh position={p} scale={s} rotation={rot}>
    <sphereGeometry args={[1, 24, 16]} />
    <meshStandardMaterial color={c} roughness={rough} emissive={e ?? '#000'} emissiveIntensity={ei} transparent={opacity < 1} opacity={opacity} />
  </mesh>
);

// ---------- 羽（すけた膜と翅脈） ----------
const wingTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(220,230,240,0.28)';
    g.beginPath();
    g.ellipse(64, 256, 52, 250, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(40,40,46,0.85)';
    g.lineWidth = 3;
    for (const x of [30, 48, 64, 80, 96]) {
      g.beginPath();
      g.moveTo(64, 500);
      g.quadraticCurveTo(x, 300, x, 20);
      g.stroke();
    }
    g.strokeStyle = 'rgba(40,40,46,0.9)';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(64, 256, 52, 250, 0, 0, Math.PI * 2);
    g.stroke();
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

// ---------- 蚊（ヒトスジシマカ風：黒地に白いしま） ----------
// 原点は肌の表面（足先の高さ y=0）。頭は +z。体長 約1.0。
// feed：0..1 針を刺して血を吸う（おなかが赤くふくらむ）／fly：飛んでいる（脚をたたみ、羽ばたく）
const BLACK = '#17171b';
const WHITE = '#e8e8ec';
export const Mosquito: React.FC<{position?: V3; rotation?: V3; scale?: number; f?: number; feed?: number; blood?: number; fly?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, f = 0, feed = 0, blood = 0, fly = 0}) => {
  // 体の高さと傾き（吸うときは頭を下げる）
  const bodyY = 0.3 + fly * 0.05;
  const pitch = 0.18 + feed * 0.16;
  // 脚（左右×前・中・後）。根元は胸の下、足先は肌の上（y=0）
  const legs = useMemo(() => {
    const out: {pts: V3[]}[] = [];
    const defs = [
      // [根元z, 足先の横, 足先z, ひざの高さ]
      {bz: 0.27, fx: 0.42, fz: 0.62, kh: 0.62, lift: 0},
      {bz: 0.2, fx: 0.58, fz: 0.05, kh: 0.55, lift: 0},
      {bz: 0.14, fx: 0.4, fz: -0.62, kh: 0.72, lift: 1}, // 後ろ脚は上へ持ち上げる（シマカの特徴）
    ];
    for (const s of [-1, 1]) {
      for (const d of defs) {
        const base: V3 = [s * 0.05, 0, d.bz];
        const knee: V3 = [s * d.fx * 0.45, d.kh * 0.55, d.bz + (d.fz - d.bz) * 0.35];
        const ankle: V3 = [s * d.fx * 0.85, d.lift ? 0.62 : 0.22, d.bz + (d.fz - d.bz) * 0.8];
        const foot: V3 = [s * d.fx, d.lift ? 0.85 : 0, d.fz + (d.lift ? -0.25 : 0)];
        out.push({pts: [base, knee, ankle, foot]});
      }
    }
    return out;
  }, []);
  const flap = Math.sin(f * 3.1);
  const wingOpen = fly;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* 脚（飛んでいるときは体の下にたらす） */}
      {legs.map((l, i) => {
        const pts = l.pts.map((p) => {
          // 体の座標（bodyY の高さ）へ。飛ぶときは下へたらす
          const hang: V3 = [p[0] * 0.5, -0.35 - Math.abs(p[2]) * 0.4, p[2] * 0.6];
          const y = p[1] - bodyY;
          return [p[0] + (hang[0] - p[0]) * fly, y + (hang[1] - y) * fly, p[2] + (hang[2] - p[2]) * fly] as V3;
        });
        return (
          <group key={i} position={[0, bodyY, 0]}>
            <Seg a={[pts[0][0], -0.04, pts[0][2]]} b={pts[1]} r={0.013} r2={0.011} c={BLACK} />
            <Seg a={pts[1]} b={pts[2]} r={0.011} r2={0.008} c={BLACK} />
            <Seg a={pts[2]} b={pts[3]} r={0.008} r2={0.005} c={BLACK} />
            {/* 白いしま */}
            {[0.3, 0.6].map((k) => (
              <Ball key={k} p={[pts[2][0] + (pts[3][0] - pts[2][0]) * k, pts[2][1] + (pts[3][1] - pts[2][1]) * k, pts[2][2] + (pts[3][2] - pts[2][2]) * k]} s={[0.011, 0.011, 0.011]} c={WHITE} />
            ))}
            <Ball p={pts[1]} s={[0.015, 0.015, 0.015]} c={BLACK} />
          </group>
        );
      })}
      {/* 体（胸・頭・おなか） */}
      <group position={[0, bodyY, 0]} rotation={[pitch, 0, 0]}>
        {/* 胸 */}
        <Ball p={[0, 0.04, 0.2]} s={[0.1, 0.1, 0.13]} c={BLACK} />
        <Ball p={[0, 0.12, 0.22]} s={[0.018, 0.03, 0.1]} c={WHITE} rough={0.3} />
        <Ball p={[0.06, 0.09, 0.2]} s={[0.012, 0.02, 0.06]} c={WHITE} rough={0.3} />
        <Ball p={[-0.06, 0.09, 0.2]} s={[0.012, 0.02, 0.06]} c={WHITE} rough={0.3} />
        {/* 頭・目・触角・針 */}
        <Ball p={[0, 0.0, 0.37]} s={[0.065, 0.065, 0.06]} c={BLACK} rough={0.2} />
        <Ball p={[0.035, 0.01, 0.39]} s={[0.04, 0.05, 0.045]} c="#2a2a34" rough={0.1} />
        <Ball p={[-0.035, 0.01, 0.39]} s={[0.04, 0.05, 0.045]} c="#2a2a34" rough={0.1} />
        {[-1, 1].map((s) => (
          <Seg key={s} a={[s * 0.02, 0.03, 0.42]} b={[s * 0.09, 0.2, 0.62]} r={0.006} r2={0.003} c={BLACK} />
        ))}
        <Seg a={[0, -0.03, 0.42]} b={[0, -0.33 - feed * 0.06, 0.66 - feed * 0.06]} r={0.011} r2={0.005} c="#24242a" />
        {/* おなか（8つの節）：血を吸うと赤くふくらむ */}
        {Array.from({length: 8}).map((_, i) => {
          const t = i / 7;
          const z = 0.06 - t * 0.6;
          const y = 0.02 + t * 0.04;
          const swell = 1 + blood * 0.9 * Math.sin(Math.PI * (0.2 + t * 0.7));
          const r = (0.085 - t * 0.035) * swell;
          const col = new THREE.Color(BLACK).lerp(new THREE.Color('#b0141a'), blood * 0.85 * (0.5 + 0.5 * Math.sin(Math.PI * (0.15 + t * 0.7))));
          return (
            <group key={i}>
              <Ball p={[0, y, z]} s={[r, r * 0.9, 0.082]} c={'#' + col.getHexString()} rough={0.35} e="#5a0008" ei={blood * 0.6} opacity={blood > 0 ? 0.95 : 1} />
              <Ball p={[0, y - r * 0.35, z + 0.035]} s={[r * 0.8, r * 0.55, 0.007]} c="#c8c8ce" rough={0.4} />
            </group>
          );
        })}
        {/* 羽：とまっているときは背中にたたむ／飛ぶときは開いて羽ばたく */}
        {[-1, 1].map((s) => {
          const open = wingOpen * (0.9 + 0.5 * flap);
          return (
            <group key={s} position={[s * 0.04, 0.12, 0.2]} rotation={[0.08 - wingOpen * 0.3 * flap, s * (0.12 + open * 1.1), s * (0.05 + wingOpen * 0.3)]}>
              <mesh position={[0, 0, -0.34]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.15, 0.7]} />
                <meshBasicMaterial map={wingTex()} transparent depthWrite={false} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

// ---------- 肌（毛穴としわ） ----------
const skinTex = (() => {
  let t: {map: THREE.CanvasTexture; bump: THREE.CanvasTexture} | null = null;
  return () => {
    if (t) return t;
    const S = 1024;
    const mk = () => {
      const c = document.createElement('canvas');
      c.width = c.height = S;
      return c;
    };
    const cc = mk(), bc = mk();
    const cx = cc.getContext('2d')!, bx = bc.getContext('2d')!;
    const ci = cx.createImageData(S, S), bi = bx.createImageData(S, S);
    for (let j = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        const n = fbm3(i * 0.006, j * 0.006, 0.3, 3, 4);
        const fine = fbm3(i * 0.05, j * 0.05, 1.7, 4, 2);
        const o = (j * S + i) * 4;
        ci.data[o] = 228 + n * 30 + fine * 10;
        ci.data[o + 1] = 176 + n * 26 + fine * 8;
        ci.data[o + 2] = 148 + n * 22 + fine * 8;
        ci.data[o + 3] = 255;
        // しわ（細い溝の網目）
        const w = Math.abs(fbm3(i * 0.012, j * 0.012, 5.1, 6, 3));
        const v = 150 + fine * 60 - (w < 0.03 ? 90 : 0);
        bi.data[o] = bi.data[o + 1] = bi.data[o + 2] = Math.max(0, Math.min(255, v));
        bi.data[o + 3] = 255;
      }
    cx.putImageData(ci, 0, 0);
    bx.putImageData(bi, 0, 0);
    const r = mulberry32(8);
    for (let k = 0; k < 900; k++) {
      const x = r() * S, y = r() * S, rad = 1.2 + r() * 2.2;
      cx.fillStyle = 'rgba(150,90,70,0.35)';
      cx.beginPath();
      cx.arc(x, y, rad, 0, Math.PI * 2);
      cx.fill();
      bx.fillStyle = 'rgba(0,0,0,0.8)';
      bx.beginPath();
      bx.arc(x, y, rad, 0, Math.PI * 2);
      bx.fill();
    }
    const map = new THREE.CanvasTexture(cc);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(bc);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    t = {map, bump};
    return t;
  };
})();
export const Skin: React.FC<{size?: number; hairs?: number}> = ({size = 12, hairs = 60}) => {
  const {map, bump} = skinTex();
  const hs = useMemo(() => {
    const r = mulberry32(9);
    return Array.from({length: hairs}).map(() => ({x: (r() - 0.5) * size, z: (r() - 0.5) * size, a: r() * Math.PI * 2, l: 0.5 + r() * 0.9}));
  }, [size, hairs]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size, size, 1, 1]} />
        <meshStandardMaterial map={map} bumpMap={bump} bumpScale={0.6} roughness={0.55} color="#ffffff" />
      </mesh>
      {hs.map((h, i) => {
        if (Math.hypot(h.x, h.z) < 1.1) return null;
        const tip: V3 = [h.x + Math.cos(h.a) * h.l * 0.8, h.l * 0.3, h.z + Math.sin(h.a) * h.l * 0.8];
        return <Seg key={i} a={[h.x, 0, h.z]} b={tip} r={0.012} r2={0.006} c="#4a3226" />;
      })}
    </group>
  );
};

// ---------- 蚊の大群（小さな蚊のかたまりが、うずを巻いて飛ぶ） ----------
// vanish：各個体が消える時刻（フレーム）。f がその時刻を過ぎると小さくなって消える
const swarmGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const body = new THREE.CapsuleGeometry(0.06, 0.5, 2, 6).rotateX(Math.PI / 2);
    const head = new THREE.SphereGeometry(0.06, 6, 4).translate(0, 0, 0.36);
    const legs: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1])
      for (const z of [-0.1, 0.05, 0.2]) {
        const l = new THREE.CylinderGeometry(0.008, 0.008, 0.6, 3);
        l.rotateZ(s * 0.5).rotateX(z * 2).translate(s * 0.14, -0.22, z);
        legs.push(l);
      }
    const wingL = new THREE.PlaneGeometry(0.12, 0.45).rotateX(-Math.PI / 2).rotateY(0.6).translate(0.13, 0.06, 0.02);
    const wingR = new THREE.PlaneGeometry(0.12, 0.45).rotateX(-Math.PI / 2).rotateY(-0.6).translate(-0.13, 0.06, 0.02);
    const parts = [body, head, ...legs, wingL, wingR].map((p) => p.toNonIndexed());
    const pos: number[] = [];
    parts.forEach((p) => pos.push(...(p.attributes.position.array as Float32Array)));
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
})();
export const Swarm: React.FC<{f: number; n?: number; center?: V3; radius?: number; height?: number; scale?: number; seed?: number; vanishAt?: number; vanishSpread?: number; color?: string}> = ({
  f,
  n = 1500,
  center = [0, 0, 0],
  radius = 6,
  height = 4,
  scale = 1,
  seed = 1,
  vanishAt,
  vanishSpread = 60,
  color = '#141418',
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({a: r() * Math.PI * 2, rr: Math.sqrt(r()) * radius, y: (r() - 0.5) * height, sp: (0.01 + r() * 0.03) * (r() < 0.5 ? 1 : -1), ph: r() * 100, v: r()}));
  }, [n, radius, height, seed]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((it, i) => {
      const a = it.a + f * it.sp;
      const wob = Math.sin(f * 0.21 + it.ph) * 0.4;
      const x = center[0] + Math.cos(a) * (it.rr + wob) + fbm3(it.ph, f * 0.01, 0, 2, 2) * 1.2;
      const z = center[2] + Math.sin(a) * (it.rr + wob) + fbm3(it.ph, f * 0.01, 3, 2, 2) * 1.2;
      const y = center[1] + it.y + Math.sin(f * 0.3 + it.ph) * 0.25;
      let s = scale;
      if (vanishAt !== undefined) s *= 1 - clamp01((f - (vanishAt + it.v * vanishSpread)) / 8);
      e.set(0.2 * Math.sin(f * 0.4 + it.ph), a + (it.sp > 0 ? Math.PI : 0), 0);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[swarmGeo(), undefined, n]} frustumCulled={false}>
      <meshStandardMaterial color={color} roughness={0.6} side={THREE.DoubleSide} />
    </instancedMesh>
  );
};
// 消えるときの小さな光の粒
export const VanishSparks: React.FC<{f: number; n?: number; center: V3; radius: number; height: number; at: number; spread?: number; seed?: number}> = ({f, n = 300, center, radius, height, at, spread = 60, seed = 1}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed + 77);
    return Array.from({length: n}).map(() => ({x: (r() - 0.5) * 2 * radius, y: (r() - 0.5) * height, z: (r() - 0.5) * 2 * radius, t: at + r() * spread}));
  }, [n, radius, height, at, spread, seed]);
  return (
    <group position={center}>
      {items.map((it, i) => {
        const k = (f - it.t) / 14;
        if (k < 0 || k > 1) return null;
        return (
          <mesh key={i} position={[it.x, it.y + k * 0.6, it.z]} scale={0.06 * (1 - k)}>
            <sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color="#fff2c0" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- ちょうちん ----------
export const Chochin: React.FC<{p: V3; c?: string; glow?: number}> = ({p, c = '#e8402a', glow = 1}) => (
  <group position={p}>
    <mesh scale={[1, 1.25, 1]}>
      <sphereGeometry args={[0.22, 20, 14]} />
      <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.4 * glow} roughness={0.7} toneMapped={false} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[0, s * 0.27, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.05, 16]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
    ))}
  </group>
);

// ---------- 屋台 ----------
export const Yatai: React.FC<{p: V3; ry?: number; awning: string; sign?: string}> = ({p, ry = 0, awning}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry args={[2.4, 1.0, 1.1]} />
      <meshStandardMaterial color="#8a5a3a" roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.02, 0.1]}>
      <boxGeometry args={[2.5, 0.05, 1.3]} />
      <meshStandardMaterial color="#d8c8a8" roughness={0.6} />
    </mesh>
    {[-1.15, 1.15].map((x) => (
      <mesh key={x} position={[x, 1.5, -0.45]}>
        <boxGeometry args={[0.08, 2.0, 0.08]} />
        <meshStandardMaterial color="#5a3a24" />
      </mesh>
    ))}
    {Array.from({length: 6}).map((_, i) => (
      <mesh key={i} position={[-1.05 + i * 0.42, 2.45, 0.05]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[0.42, 0.04, 1.3]} />
        <meshStandardMaterial color={i % 2 ? '#f4f0e8' : awning} roughness={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 1.9, 0.62]}>
      <planeGeometry args={[2.3, 0.4]} />
      <meshStandardMaterial color="#fff6e0" emissive="#ffe8b0" emissiveIntensity={0.8} />
    </mesh>
    <pointLight position={[0, 1.8, 1.0]} intensity={6} distance={6} color="#ffd8a0" />
  </group>
);

// ---------- 打ち上げ花火 ----------
export const Firework: React.FC<{f: number; at: number; p: V3; c: string; n?: number; seed?: number; size?: number}> = ({f, at, p, c, n = 80, seed = 1, size = 10}) => {
  const dirs = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => {
      const u = r() * 2 - 1, a = r() * Math.PI * 2;
      return new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(a), u, Math.sqrt(1 - u * u) * Math.sin(a));
    });
  }, [n, seed]);
  const t = f - at;
  if (t < 0 || t > 60) return null;
  const k = 1 - Math.pow(1 - Math.min(1, t / 22), 3);
  const fade = 1 - clamp01((t - 30) / 30);
  return (
    <group position={p}>
      {dirs.map((d, i) => (
        <mesh key={i} position={[d.x * size * k, d.y * size * k - 0.004 * t * t, d.z * size * k]} scale={0.22 * fade + 0.05}>
          <sphereGeometry args={[1, 6, 4]} />
          <meshBasicMaterial color={c} transparent opacity={fade} toneMapped={false} fog={false} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- アフリカの家（土の壁と、かやぶきの円すい屋根） ----------
export const Hut: React.FC<{p: V3; r?: number; ry?: number}> = ({p, r = 1.6, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.9, 0]}>
      <cylinderGeometry args={[r, r * 1.03, 1.8, 28]} />
      <meshStandardMaterial color="#b0704a" roughness={1} />
    </mesh>
    <mesh position={[0, 2.5, 0]}>
      <coneGeometry args={[r * 1.35, 1.9, 28]} />
      <meshStandardMaterial color="#c8a45a" roughness={1} />
    </mesh>
    <mesh position={[0, 0.7, r * 1.0]}>
      <boxGeometry args={[0.7, 1.3, 0.1]} />
      <meshStandardMaterial color="#2a1a10" />
    </mesh>
  </group>
);
// アカシアの木（平らに広がる枝葉）
export const Acacia: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <mesh position={[0, 1.6, 0]} rotation={[0, 0, 0.12]}>
      <cylinderGeometry args={[0.12, 0.2, 3.2, 8]} />
      <meshStandardMaterial color="#5a3e2a" roughness={1} />
    </mesh>
    {[
      [0, 3.4, 0, 2.4],
      [1.2, 3.2, 0.4, 1.6],
      [-1.1, 3.3, -0.3, 1.7],
    ].map(([x, y, z, w], i) => (
      <mesh key={i} position={[x, y, z]} scale={[w, 0.35, w * 0.8]}>
        <sphereGeometry args={[1, 14, 8]} />
        <meshStandardMaterial color="#5a7a2e" roughness={1} />
      </mesh>
    ))}
  </group>
);

// ---------- 池の生き物 ----------
export const Medaka: React.FC<{p: V3; ry: number; f: number; s?: number; c?: string}> = ({p, ry, f, s = 1, c = '#d8b878'}) => {
  const wag = Math.sin(f * 0.5) * 0.4;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh scale={[0.18, 0.2, 0.6]}>
        <sphereGeometry args={[1, 18, 12]} />
        <meshStandardMaterial color={c} roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh position={[0.08, 0.04, 0.4]}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <meshStandardMaterial color="#101018" roughness={0.1} />
      </mesh>
      <mesh position={[-0.08, 0.04, 0.4]}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <meshStandardMaterial color="#101018" roughness={0.1} />
      </mesh>
      <group position={[0, 0, -0.55]} rotation={[0, wag, 0]}>
        <mesh position={[0, 0, -0.2]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.42, 0.36]} />
          <meshStandardMaterial color={c} transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};
// ヤゴ（トンボの幼虫）
export const Yago: React.FC<{p: V3; ry: number; f: number; s?: number}> = ({p, ry, f, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <Ball p={[0, 0.18, 0.55]} s={[0.26, 0.16, 0.2]} c="#5a5030" rough={0.8} />
    {[-1, 1].map((k) => (
      <Ball key={k} p={[k * 0.2, 0.24, 0.62]} s={[0.09, 0.09, 0.09]} c="#2a2818" rough={0.3} />
    ))}
    <Ball p={[0, 0.2, 0.25]} s={[0.24, 0.16, 0.22]} c="#62583a" rough={0.8} />
    {Array.from({length: 6}).map((_, i) => (
      <Ball key={i} p={[0, 0.18, -0.02 - i * 0.16]} s={[0.26 - i * 0.025, 0.14, 0.1]} c={i % 2 ? '#5a5030' : '#6a6040'} rough={0.8} />
    ))}
    {[-1, 1].map((k) =>
      [0.35, 0.22, 0.08].map((z, j) => <Seg key={k + '' + j} a={[k * 0.15, 0.15, z]} b={[k * 0.55, 0.0, z + 0.25 - j * 0.25 + Math.sin(f * 0.1 + j) * 0.03]} r={0.025} r2={0.015} c="#4a4228" />),
    )}
  </group>
);
// アカムシ（ユスリカの幼虫）：底でくねくね動く赤い虫
export const RedWorm: React.FC<{p: V3; f: number; seed?: number}> = ({p, f, seed = 1}) => {
  const pts = Array.from({length: 7}).map((_, i) => [Math.sin(f * 0.25 + i * 0.9 + seed) * 0.08, 0.04 + i * 0.07, Math.cos(f * 0.2 + i * 0.7 + seed) * 0.05] as V3);
  return (
    <group position={p} scale={0.4}>
      {pts.slice(1).map((b, i) => (
        <Seg key={i} a={pts[i]} b={b} r={0.025} c="#c8281e" />
      ))}
    </group>
  );
};

// ---------- トナカイ（カリブー） ----------
export const Caribou: React.FC<{p: V3; ry: number; phase: number; s?: number; head?: number}> = ({p, ry, phase, s = 1, head = 0}) => {
  const leg = (x: number, z: number, ph: number) => {
    const a = Math.sin(phase + ph) * 0.45;
    const knee = Math.max(0, Math.sin(phase + ph + 1.2)) * 0.6;
    return (
      <group position={[x, 1.05, z]} rotation={[a, 0, 0]}>
        <Seg a={[0, 0, 0]} b={[0, -0.55, 0]} r={0.07} r2={0.05} c="#6a5440" />
        <group position={[0, -0.55, 0]} rotation={[-knee, 0, 0]}>
          <Seg a={[0, 0, 0]} b={[0, -0.5, 0]} r={0.045} r2={0.04} c="#e8e0d0" />
        </group>
      </group>
    );
  };
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Ball p={[0, 1.25, 0]} s={[0.36, 0.38, 0.85]} c="#7a6248" rough={1} />
      <Ball p={[0, 1.3, 0.5]} s={[0.34, 0.34, 0.3]} c="#e8e0d0" rough={1} />
      <group position={[0, 1.45, 0.75]} rotation={[-0.6 + head, 0, 0]}>
        <Seg a={[0, 0, 0]} b={[0, 0.45, 0.1]} r={0.14} r2={0.1} c="#e8e0d0" />
        <group position={[0, 0.5, 0.15]} rotation={[1.1, 0, 0]}>
          <Ball p={[0, 0.12, 0]} s={[0.12, 0.25, 0.14]} c="#6a5440" rough={1} />
          {[-1, 1].map((k) => (
            <group key={k}>
              <Seg a={[k * 0.08, -0.02, -0.05]} b={[k * 0.35, -0.2, -0.55]} r={0.025} c="#d8c8a8" />
              <Seg a={[k * 0.35, -0.2, -0.55]} b={[k * 0.25, -0.15, -0.95]} r={0.02} c="#d8c8a8" />
              <Seg a={[k * 0.3, -0.18, -0.4]} b={[k * 0.5, 0.05, -0.55]} r={0.018} c="#d8c8a8" />
            </group>
          ))}
        </group>
      </group>
      {leg(0.2, 0.55, 0)}
      {leg(-0.2, 0.55, Math.PI)}
      {leg(0.2, -0.55, Math.PI)}
      {leg(-0.2, -0.55, 0)}
    </group>
  );
};

// ---------- 鳥（羽ばたく） ----------
export const Bird: React.FC<{p: V3; ry: number; f: number; s?: number; c?: string}> = ({p, ry, f, s = 1, c = '#3a3a40'}) => {
  const flap = Math.sin(f * 0.5) * 0.7;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Ball p={[0, 0, 0]} s={[0.12, 0.12, 0.4]} c={c} />
      <Ball p={[0, 0.04, 0.38]} s={[0.09, 0.09, 0.1]} c={c} />
      {[-1, 1].map((k) => (
        <group key={k} rotation={[0, 0, k * flap]}>
          <mesh position={[k * 0.45, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.85, 0.3]} />
            <meshStandardMaterial color={c} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// ---------- 実験用の虫かご（網の箱） ----------
const netTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    g.strokeStyle = 'rgba(240,240,245,0.75)';
    g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 12) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
    t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
})();
export const Cage: React.FC<{p: V3; s?: number; f: number; seed?: number}> = ({p, s = 0.6, f, seed = 1}) => (
  <group position={p}>
    <mesh position={[0, s / 2, 0]}>
      <boxGeometry args={[s, s, s]} />
      <meshStandardMaterial map={netTex()} transparent depthWrite={false} side={THREE.DoubleSide} color="#ffffff" />
    </mesh>
    {[-1, 1].map((x) =>
      [-1, 1].map((z) => (
        <mesh key={x + '' + z} position={[(x * s) / 2, s / 2, (z * s) / 2]}>
          <boxGeometry args={[0.02, s, 0.02]} />
          <meshStandardMaterial color="#e0e0e4" />
        </mesh>
      )),
    )}
    <Swarm f={f} n={40} center={[0, s / 2, 0]} radius={s * 0.35} height={s * 0.6} scale={s * 0.06} seed={seed} />
  </group>
);

// ---------- 光るDNAのらせん ----------
export const Helix: React.FC<{p: V3; f: number; h?: number; r?: number}> = ({p, f, h = 2.2, r = 0.45}) => {
  const n = 22;
  return (
    <group position={p} rotation={[0, f * 0.03, 0]}>
      {Array.from({length: n}).map((_, i) => {
        const y = (i / (n - 1)) * h - h / 2;
        const a = i * 0.55;
        const pa: V3 = [Math.cos(a) * r, y, Math.sin(a) * r];
        const pb: V3 = [-Math.cos(a) * r, y, -Math.sin(a) * r];
        return (
          <group key={i}>
            <mesh position={pa}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshBasicMaterial color="#7fe0ff" toneMapped={false} />
            </mesh>
            <mesh position={pb}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshBasicMaterial color="#ff9ad8" toneMapped={false} />
            </mesh>
            <Seg a={pa} b={pb} r={0.012} c="#bfefff" />
          </group>
        );
      })}
    </group>
  );
};
