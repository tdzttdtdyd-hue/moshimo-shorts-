import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';

// 夜の中洲：川ぞいに並ぶ屋台。赤ちょうちんが川面にゆれて映る → 灯りがひとつずつ消えていく
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const SANS = "'Noto Sans JP', sans-serif";

const textTex = (lines: string[], bg: string, fg: string, w = 256, h = 256, size = 70, vertical = false) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = `900 ${size}px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (vertical) {
    const chars = [...lines[0]];
    chars.forEach((ch, i) => g.fillText(ch, w / 2, (h / (chars.length + 1)) * (i + 1)));
  } else lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.1));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
// のれん（布を数枚にわけて、少しゆれる）
const norenTex = (txt: string, col: string) => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const g = c.getContext('2d')!;
  g.fillStyle = col;
  g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#f4efe4';
  g.font = `900 110px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(txt, 256, 100);
  for (const x of [128, 256, 384]) {
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x - 2, 30, 4, 162);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const Lantern: React.FC<{p: [number, number, number]; on: number; tex: THREE.Texture}> = ({p, on, tex}) => (
  <group position={p}>
    <mesh scale={[0.34, 0.46, 0.34]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial map={tex} color="#ffffff" emissive={new THREE.Color('#ff4a2a').multiplyScalar(on)} emissiveIntensity={1.6} emissiveMap={tex} roughness={0.7} />
    </mesh>
    {[-0.44, 0.44].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 16]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
    ))}
    {on > 0.05 && <pointLight intensity={4 * on} distance={5} color="#ff7a40" />}
  </group>
);

const Stall: React.FC<{x: number; on: number; noren: string; col: string; f: number; k: number; idx: number}> = ({x, on, noren, col, f, k, idx}) => {
  const T = useMemo(() => ({noren: norenTex(noren, col), lantern: textTex(['ら'], '#d8301e', '#1a1a1a', 128, 128, 80)}), [noren, col]);
  if (k >= 1) return null;
  const e = Math.sin(k * Math.PI) * 2;
  const wood = <meshStandardMaterial color="#6a4a30" roughness={0.8} emissive="#ffd890" emissiveIntensity={e} />;
  return (
    <group position={[x, 0, 0]} scale={[1, 1 - k, 1]}>
      {/* 屋台の本体（カウンター） */}
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[3.4, 1.1, 1.6]} />
        {wood}
      </mesh>
      <mesh position={[0, 1.12, 0.55]}>
        <boxGeometry args={[3.6, 0.08, 0.7]} />
        <meshStandardMaterial color="#9a7a52" roughness={0.6} />
      </mesh>
      {/* 柱と屋根 */}
      {[-1.6, 1.6].map((px) =>
        [-0.7, 0.8].map((pz) => (
          <mesh key={`${px}${pz}`} position={[px, 1.6, pz]}>
            <boxGeometry args={[0.1, 2.0, 0.1]} />
            {wood}
          </mesh>
        )),
      )}
      <mesh position={[0, 2.65, 0.1]} rotation={[0.12, 0, 0]}>
        <boxGeometry args={[3.8, 0.1, 2.2]} />
        <meshStandardMaterial color="#c83a2a" roughness={0.7} />
      </mesh>
      {/* のれん（少しゆれる） */}
      <mesh position={[0, 2.3, 1.18]} rotation={[0.08 + Math.sin(f * 0.05 + idx) * 0.04, 0, 0]}>
        <planeGeometry args={[3.4, 0.62]} />
        <meshStandardMaterial map={T.noren} roughness={0.9} side={THREE.DoubleSide} emissive="#ffffff" emissiveIntensity={0.08 * on} emissiveMap={T.noren} />
      </mesh>
      {/* 赤ちょうちん */}
      <Lantern p={[-1.75, 2.05, 1.15]} on={on} tex={T.lantern} />
      <Lantern p={[1.75, 2.05, 1.15]} on={on} tex={T.lantern} />
      {/* 中の明かり */}
      <pointLight position={[0, 2.0, 0]} intensity={8 * on} distance={6} color="#ffc890" />
      {/* 寸胴なべと湯気 */}
      <mesh position={[0.8, 1.35, -0.3]}>
        <cylinderGeometry args={[0.32, 0.32, 0.5, 20]} />
        <meshStandardMaterial color="#b8bcc0" metalness={0.8} roughness={0.3} />
      </mesh>
      {Array.from({length: 8}).map((_, i) => {
        const t = ((f * 0.02 + i / 8) % 1);
        const o = 0.18 * Math.sin(t * Math.PI) * on;
        return (
          <mesh key={i} position={[0.8 + Math.sin(f * 0.05 + i) * 0.1, 1.7 + t * 1.4, -0.3]} scale={0.12 + t * 0.3}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={o} depthWrite={false} />
          </mesh>
        );
      })}
      {/* 丸いす */}
      {[-1.1, 0, 1.1].map((sx) => (
        <mesh key={sx} position={[sx, 0.3, 1.25]}>
          <cylinderGeometry args={[0.18, 0.16, 0.6, 12]} />
          <meshStandardMaterial color="#c83a2a" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
};

export const YataiShot: React.FC<{d: number; offAt: number}> = ({d, offAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-13, 3.6, 13], look: [-1, 1.2, 2], fov: 46},
    {f: d, pos: [3, 4.2, 14], look: [5, 1.0, 2], fov: 44, ease: (t) => t},
  ];
  const stalls = [
    {x: -9, noren: 'らーめん', col: '#2a2a6a'},
    {x: -4.6, noren: 'おでん', col: '#6a1a1a'},
    {x: -0.2, noren: 'やきとり', col: '#1a4a2a'},
    {x: 4.2, noren: 'らーめん', col: '#3a2a1a'},
    {x: 8.6, noren: 'もつ鍋', col: '#2a2a6a'},
    {x: 13, noren: 'らーめん', col: '#6a1a1a'},
  ];
  const on = (i: number) => 1 - sm((f - offAt - i * 14) / 6);
  const gone = (i: number) => sm((f - offAt - i * 14 - 30) / 30);
  const bld = useMemo(() => {
    const r = mulberry32(6);
    return Array.from({length: 30}).map((_, i) => ({x: -40 + i * 3.2 + r() * 2, h: 8 + r() * 20, w: 2.6 + r() * 2, neon: ['#ff4a8a', '#4ad8ff', '#ffd84a', '#ff8a2a', '#8aff6a'][i % 5], lit: r()}));
  }, []);
  const winTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1a1c24';
    g.fillRect(0, 0, 64, 128);
    const r = mulberry32(2);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = r() < 0.55 ? `rgba(255,${200 + r() * 40},${130 + r() * 60},${0.7 + r() * 0.3})` : '#24262e';
        g.fillRect(x * 16 + 3, y * 8 + 2, 10, 5);
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }, []);
  const avgOn = stalls.reduce((a, _, i) => a + on(i), 0) / stalls.length;
  return (
    <AbsoluteFill>
      <Stage bg="#070a16" shadows={false} fog={['#0a0e1c', 20, 80]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#4a5a8a', '#1a1410', 0.35]} />
        <ambientLight intensity={0.12} />
        {/* 川ぞいの歩道（石だたみ） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[80, 6]} />
          <meshStandardMaterial color="#4a4640" roughness={0.6} metalness={0.1} />
        </mesh>
        {/* 川（暗い水面） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 10]}>
          <planeGeometry args={[120, 14]} />
          <meshStandardMaterial color="#0a1220" roughness={0.05} metalness={0.6} />
        </mesh>
        {/* 川面に映る灯り（ゆれる縦の光） */}
        {stalls.map((s, i) =>
          [-1.75, 1.75].map((lx) => (
            <mesh key={`r${i}${lx}`} position={[s.x + lx + Math.sin(f * 0.15 + i + lx) * 0.1, -0.55, 6.6]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.45 + Math.sin(f * 0.2 + i) * 0.1, 5.5]} />
              <meshBasicMaterial color="#ff5a30" transparent opacity={0.55 * on(i)} depthWrite={false} toneMapped={false} />
            </mesh>
          )),
        )}
        {/* 護岸 */}
        <mesh position={[0, -0.3, 3.3]}>
          <boxGeometry args={[80, 0.8, 0.6]} />
          <meshStandardMaterial color="#5a5650" roughness={0.9} />
        </mesh>
        {/* 奥のビルとネオン */}
        {bld.map((b, i) => {
          const tex = winTex.clone();
          tex.repeat.set(1, b.h / 8);
          tex.needsUpdate = true;
          return (
            <group key={`b${i}`} position={[b.x, 0, -26 - (i % 3) * 5]}>
              <mesh position={[0, b.h / 2, 0]}>
                <boxGeometry args={[b.w, b.h, 3]} />
                <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.8} />
              </mesh>
              {b.lit > 0.4 && (
                <mesh position={[0, 3 + b.lit * 4, 1.55]}>
                  <planeGeometry args={[b.w * 0.8, 0.8]} />
                  <meshBasicMaterial color={b.neon} toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        })}
        {stalls.map((s, i) => (
          <Stall key={i} x={s.x} on={on(i)} noren={s.noren} col={s.col} f={f} k={gone(i)} idx={i} />
        ))}
        {/* 消えたあとの、うす暗いあたり全体 */}
        <ambientLight intensity={0.05 * avgOn} />
      </Stage>
    </AbsoluteFill>
  );
};
