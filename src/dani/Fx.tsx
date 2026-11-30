import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {V3} from '../lib/anim';
import {mulberry32} from '../lib/rand';
import {Seg} from '../ka/Fx';
import {Ball} from '../hae/Fx';

// ---------- チリダニ（大アップ用）：白っぽい丸い体、太く短い8本の脚、長い毛 ----------
// 原点は足先の高さ（y=0）、頭は +z、体長 約1.0
export const DustMite: React.FC<{position?: V3; rotation?: V3; scale?: number; f?: number; walk?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, f = 0, walk = 1}) => {
  const by = 0.34;
  const hairs = useMemo(() => {
    const r = mulberry32(9);
    return Array.from({length: 14}).map(() => {
      const a = r() * Math.PI * 2;
      const z = -0.4 + r() * 0.7;
      return {x: Math.cos(a) * 0.3, y: Math.abs(Math.sin(a)) * 0.22, z, dx: Math.cos(a) * 0.4, dz: -0.3 - r() * 0.4, len: 0.3 + r() * 0.5};
    });
  }, []);
  const legs: {base: V3; knee: V3; foot: V3; ph: number}[] = [];
  const defs = [
    {z: 0.3, fx: 0.48, fz: 0.62},
    {z: 0.18, fx: 0.58, fz: 0.32},
    {z: -0.12, fx: 0.58, fz: -0.25},
    {z: -0.24, fx: 0.48, fz: -0.55},
  ];
  defs.forEach((d, i) => {
    for (const s of [-1, 1]) {
      const ph = Math.sin(f * 0.25 * walk + i * 1.6 + (s > 0 ? Math.PI : 0));
      const lift = Math.max(0, ph) * 0.08 * walk;
      legs.push({base: [s * 0.22, by - 0.05, d.z], knee: [s * (d.fx * 0.75), by + 0.06 + lift, d.z + (d.fz - d.z) * 0.5 + ph * 0.04 * walk], foot: [s * d.fx, lift * 0.5, d.fz + ph * 0.06 * walk], ph});
    }
  });
  const breathe = 1 + 0.02 * Math.sin(f * 0.15);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* 体（少しすけた、クリーム色） */}
      <Ball p={[0, by, -0.05]} s={[0.36 * breathe, 0.26, 0.5]} c="#e8dcc4" rough={0.35} />
      <Ball p={[0, by + 0.05, -0.05]} s={[0.3, 0.2, 0.42]} c="#d8c8a8" rough={0.4} opacity={0.55} />
      {/* 背中の筋 */}
      <Ball p={[0, by + 0.2, 0.12]} s={[0.22, 0.04, 0.12]} c="#c8b490" rough={0.5} />
      {/* 頭の口（くちばしのような口器） */}
      <Ball p={[0, by - 0.02, 0.46]} s={[0.1, 0.08, 0.12]} c="#b89a70" rough={0.4} />
      <Seg a={[-0.04, by - 0.02, 0.52]} b={[-0.06, by - 0.08, 0.62]} r={0.025} r2={0.015} c="#a88a60" />
      <Seg a={[0.04, by - 0.02, 0.52]} b={[0.06, by - 0.08, 0.62]} r={0.025} r2={0.015} c="#a88a60" />
      {/* 脚 */}
      {legs.map((l, i) => (
        <group key={i}>
          <Seg a={l.base} b={l.knee} r={0.045} r2={0.035} c="#c8a878" rough={0.4} />
          <Seg a={l.knee} b={l.foot} r={0.035} r2={0.02} c="#c8a878" rough={0.4} />
          <Ball p={l.foot} s={[0.03, 0.02, 0.03]} c="#8a6a48" seg={[6, 4]} />
        </group>
      ))}
      {/* 長い毛 */}
      {hairs.map((h, i) => (
        <Seg key={i} a={[h.x, by + h.y, h.z]} b={[h.x + h.dx * h.len, by + h.y + 0.1, h.z + h.dz * h.len]} r={0.008} r2={0.003} c="#f0e8d8" seg={4} />
      ))}
    </group>
  );
};

// ---------- 布の繊維（大アップの足場） ----------
export const Fibers: React.FC<{n?: number; seed?: number}> = ({n = 40, seed = 2}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: (r() - 0.5) * 8, z: (r() - 0.5) * 8, y: -0.1 - r() * 0.4, ry: r() * Math.PI, r: 0.08 + r() * 0.1, c: r() > 0.5 ? '#e8eef4' : '#c8d4e8'}));
  }, [n, seed]);
  return (
    <>
      {items.map((it, i) => (
        <mesh key={i} position={[it.x, it.y, it.z]} rotation={[Math.PI / 2, 0, it.ry]}>
          <cylinderGeometry args={[it.r, it.r, 12, 10]} />
          <meshStandardMaterial color={it.c} roughness={0.85} />
        </mesh>
      ))}
    </>
  );
};

// ---------- 小さなダニのつぶ（布団の上をはう）：インスタンスでたくさん ----------
export const Crawlers: React.FC<{f: number; n?: number; area: [number, number, number, number]; y?: number; size?: number; vanishAt?: number; spread?: number; seed?: number}> = ({f, n = 400, area, y = 0, size = 0.02, vanishAt, spread = 50, seed = 3}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), a: r() * Math.PI * 2, sp: 0.0004 + r() * 0.0008, v: r()}));
  }, [n, area, seed]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const geo = useMemo(() => new THREE.SphereGeometry(1, 8, 6).scale(1, 0.6, 1.3), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((it, i) => {
      const a = it.a + Math.sin(f * 0.02 + i) * 0.8;
      const x = it.x + Math.cos(a) * f * it.sp;
      const z = it.z + Math.sin(a) * f * it.sp;
      let s = size;
      if (vanishAt !== undefined) s *= 1 - Math.max(0, Math.min(1, (f - (vanishAt + it.v * spread)) / 8));
      m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), new THREE.Vector3(s, s, s));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} frustumCulled={false}>
      <meshStandardMaterial color="#e8dcc4" roughness={0.4} />
    </instancedMesh>
  );
};

// ---------- 落ち葉（インスタンス）：depth で積もった厚さ、spill で横へひろがる ----------
const LEAF_COLORS = ['#b85a2a', '#d88a2a', '#8a5a2a', '#c8a03a', '#a83a2a', '#7a6a3a'];
const leafGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.5);
    sh.quadraticCurveTo(0.45, -0.1, 0, 0.5);
    sh.quadraticCurveTo(-0.45, -0.1, 0, -0.5);
    g = new THREE.ShapeGeometry(sh, 4).rotateX(-Math.PI / 2);
    return g;
  };
})();
export const LeafLitter: React.FC<{n?: number; area: [number, number, number, number]; depth: number; seed?: number; size?: number; heightAt?: (x: number, z: number) => number}> = ({n = 2500, area, depth, seed = 4, size = 0.35, heightAt}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), h: r(), rx: (r() - 0.5) * 0.8, ry: r() * Math.PI * 2, rz: (r() - 0.5) * 0.8, s: 0.7 + r() * 0.6, c: LEAF_COLORS[Math.floor(r() * LEAF_COLORS.length)]}));
  }, [n, area, seed]);
  const colorsSet = useRef(false);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const c = new THREE.Color();
    items.forEach((it, i) => {
      const base = heightAt ? heightAt(it.x, it.z) : 1;
      const yy = it.h * depth * base + 0.02;
      const vis = base > 0.01 ? 1 : 0;
      m.compose(new THREE.Vector3(it.x, yy, it.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(it.rx, it.ry, it.rz)), new THREE.Vector3(it.s * size * vis, it.s * size * vis, it.s * size * vis));
      mesh.setMatrixAt(i, m);
      if (!colorsSet.current) mesh.setColorAt(i, c.set(it.c));
    });
    colorsSet.current = true;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[leafGeo(), undefined, n]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.9} side={THREE.DoubleSide} />
    </instancedMesh>
  );
};
// 落ち葉の山（丸くもりあがった、葉の色のかたまり）：葉のじゅうたんの下地
export const LeafMound: React.FC<{p: V3; s: V3; c?: string}> = ({p, s, c = '#9a5a2a'}) => <Ball p={p} s={s} c={c} rough={1} seg={[20, 12]} />;

// ---------- ひらひら舞う葉（数十枚） ----------
export const FallingLeaves: React.FC<{f: number; n?: number; area: [number, number, number, number]; top?: number; seed?: number; speed?: number}> = ({f, n = 40, area, top = 6, seed = 7, speed = 0.02}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: n}).map(() => ({x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), t0: r(), c: LEAF_COLORS[Math.floor(r() * LEAF_COLORS.length)], ph: r() * 6}));
  }, [n, area, seed]);
  return (
    <>
      {items.map((it, i) => {
        const t = (it.t0 + f * speed) % 1;
        return (
          <mesh key={i} geometry={leafGeo()} position={[it.x + Math.sin(f * 0.05 + it.ph) * 0.6, top * (1 - t), it.z]} rotation={[f * 0.08 + it.ph, f * 0.05, Math.sin(f * 0.07 + it.ph)]} scale={0.3}>
            <meshStandardMaterial color={it.c} side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        );
      })}
    </>
  );
};

// ---------- ミツバチの巣箱 ----------
export const Hive: React.FC<{p: V3; ry?: number; c?: string}> = ({p, ry = 0, c = '#f0ece0'}) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[0.25, 0.75, 1.25].map((y, i) => (
      <mesh key={i} position={[0, y, 0]}>
        <boxGeometry args={[0.9, 0.48, 0.7]} />
        <meshStandardMaterial color={i === 1 ? '#e8d8a8' : c} roughness={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 1.56, 0]}>
      <boxGeometry args={[1.0, 0.1, 0.8]} />
      <meshStandardMaterial color="#8a8a90" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.06, 0.36]}>
      <boxGeometry args={[0.5, 0.05, 0.02]} />
      <meshStandardMaterial color="#1a1410" />
    </mesh>
  </group>
);
