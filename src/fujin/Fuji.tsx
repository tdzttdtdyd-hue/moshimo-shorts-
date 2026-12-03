import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {mulberry32, fbm3} from '../lib/rand';
import {EnvMap} from '../three/EnvMap';

// 富士山（1 = 100m）。高さ 37.76、すそ野の半径 約 200。南東の中腹（標高 約2700m）に宝永火口
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const H = 37.76;
// 宝永火口の位置（南東：+x が東、+z が南）
const HOEI = (() => {
  const a = Math.PI * 0.27; // 東から南へ
  const r = 30;
  return {x: Math.cos(a) * r, z: Math.sin(a) * r};
})();
// 山の高さ：すそ野がゆるく、上が急な凹んだ形。頂上は火口でくぼむ
export const fujiH = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  let h = H * Math.pow(Math.max(0, 1 - r / 210), 2.2);
  // 頂上の火口
  h -= 2.2 * Math.exp(-(r * r) / (2 * 2.2 * 2.2));
  // 尾根と谷（放射状のすじ）
  const a = Math.atan2(z, x);
  h += Math.sin(a * 23 + fbm3(x * 0.05, 0, z * 0.05, 3, 2) * 3) * 0.35 * Math.min(1, r / 20) * Math.max(0, 1 - r / 160);
  // 宝永火口（中腹のくぼみと、その下の宝永山のふくらみ）
  const dh = Math.hypot(x - HOEI.x, z - HOEI.z);
  h -= 2.4 * Math.exp(-(dh * dh) / (2 * 3.2 * 3.2));
  const dm = Math.hypot(x - HOEI.x * 1.18, z - HOEI.z * 1.18);
  h += 1.6 * Math.exp(-(dm * dm) / (2 * 3.5 * 3.5));
  // まわりの低い山なみ
  h += Math.max(0, fbm3(x * 0.012, 0, z * 0.012, 5, 4)) * 9 * sm((r - 170) / 120);
  return h;
};

const Mountain: React.FC<{ash: number}> = ({ash}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 900, 360, 360);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const h = fujiH(x, z);
      p.setY(i, h);
      const n = fbm3(x * 0.08, 0, z * 0.08, 7, 3);
      const t = h / H;
      // 低いところは森（緑）→ 中腹は赤茶の溶岩・砂礫 → 上は雪（尾根に沿って筋状）
      c.set('#3e5a32').lerp(new THREE.Color('#4a6a3a'), Math.max(0, n));
      c.lerp(new THREE.Color('#6a4a3a'), sm((t - 0.32) / 0.18));
      const a = Math.atan2(z, x);
      const streak = 0.5 + 0.5 * Math.sin(a * 23 + n * 3);
      const snowLine = 0.6 - streak * 0.12;
      c.lerp(new THREE.Color('#f4f6fa'), sm((t - snowLine) / 0.06));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors roughness={0.95} color={new THREE.Color(1, 1, 1).lerp(new THREE.Color('#8a8a8a'), ash)} />
    </mesh>
  );
};

// 噴煙：火口から立ち上がる柱 → 上空で東へ流れる。黒っぽい灰色、内側は火の明かりで赤い
const Plume: React.FC<{f: number; k: number}> = ({f, k}) => {
  const puffs = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: 300}).map((_, i) => ({ph: i / 300, jx: (r() - 0.5) * 2, jz: (r() - 0.5) * 2, s: 0.55 + r() * 0.7, shade: r()}));
  }, []);
  if (k <= 0) return null;
  const vy = fujiH(HOEI.x, HOEI.z);
  return (
    <group position={[HOEI.x, vy, HOEI.z]}>
      {puffs.map((p, i) => {
        const age = ((f * 0.004 + p.ph) % 1);
        if (age > k * 1.05) return null;
        const up = Math.min(age, 0.55) / 0.55; // 柱の部分
        const drift = Math.max(0, age - 0.4) / 0.6; // 上空で東へ
        const y = up * 120 + drift * 25;
        const x = p.jx * (2 + y * 0.1) + drift * drift * 260;
        const z = p.jz * (2 + y * 0.1) + drift * 30 * p.jz;
        const s = (3.5 + y * 0.2 + drift * 30) * p.s;
        // 根元だけ火の色に照らされ、上は黒っぽい灰色〜明るい灰色のもくもく
        const hot = Math.max(0, 1 - age * 14);
        const c = new THREE.Color('#2a2624').lerp(new THREE.Color('#9a948c'), p.shade * 0.5 + drift * 0.35 + up * 0.15);
        return (
          <mesh key={i} position={[x, y, z]} scale={s}>
            <icosahedronGeometry args={[1, 2]} />
            <meshStandardMaterial color={c} emissive="#ff6a2a" emissiveIntensity={hot * 0.8} roughness={1} transparent opacity={0.92 * (1 - Math.max(0, drift - 0.6) / 0.4)} depthWrite={false} flatShading={false} />
          </mesh>
        );
      })}
      {/* 火口の光と、噴き出す溶岩のしぶき・火山弾（放物線） */}
      <pointLight position={[0, 6, 0]} intensity={4000 * k} distance={200} color="#ff6a20" />
      <mesh position={[0, 0.5, 0]}>
        <sphereGeometry args={[2.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color="#ff8a30" toneMapped={false} />
      </mesh>
      {/* 斜面を流れ下る溶岩（赤く光る筋） */}
      {[0.3, -0.2, 0.7].map((a, i) => (
        <mesh key={`lv${i}`} position={[Math.cos(a + 0.9) * 6, -2 - i, Math.sin(a + 0.9) * 6]} rotation={[0, -a - 0.9, -0.35]}>
          <boxGeometry args={[12 * Math.min(1, k * 1.5), 0.4, 0.9]} />
          <meshBasicMaterial color="#ff5a1a" toneMapped={false} />
        </mesh>
      ))}
      {Array.from({length: 40}).map((_, i) => {
        const r = mulberry32(i + 9);
        const t = ((f * 0.02 + r()) % 1) * 3.2;
        const a = r() * Math.PI * 2, v0 = 14 + r() * 14, vh = 4 + r() * 8;
        const x = Math.cos(a) * vh * t, z = Math.sin(a) * vh * t;
        const y = v0 * t - 4.9 * t * t;
        if (y < -2) return null;
        return (
          <mesh key={`b${i}`} position={[x, y, z]} scale={0.5 + r() * 0.5}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={t < 1.2 ? '#ffb040' : '#ff5a20'} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// 富士山のショット（夜明け前のうすい空。噴火が始まる）
export const FujiShot: React.FC<{d: number; eruptAt: number; cam?: 'wide' | 'close'}> = ({d, eruptAt, cam = 'wide'}) => {
  const f = useCurrentFrame();
  const k = sm((f - eruptAt) / 90);
  const keys: CamKey[] =
    cam === 'wide'
      ? [
          {f: 0, pos: [330, 24, 300], look: [0, 24, 0], fov: 22},
          {f: d, pos: [300, 28, 280], look: [20, 40, 0], fov: 28, ease: LIN},
        ]
      : [
          {f: 0, pos: [260, 16, 260], look: [HOEI.x, 50, HOEI.z], fov: 34},
          {f: d, pos: [240, 18, 250], look: [HOEI.x, 58, HOEI.z], fov: 38, ease: LIN},
        ];
  const flash = k > 0 ? Math.max(0, Math.sin(f * 1.7) * Math.sin(f * 0.43)) * k : 0;
  return (
    <AbsoluteFill>
      <Stage bg="#c8b8a8" shadows fog={['#c8c0b8', 300, 1100]}>
        <CameraRig keys={keys} far={8000} />
        <EnvMap intensity={0.3} />
        <SkyDome top="#3a5a8a" horizon="#f0c8a0" sunDir={[0.9, 0.08, 0.3]} sunColor="#ffd8a0" sunPower={8} radius={1400} />
        <hemisphereLight args={['#c8d8f0', '#4a4030', 0.7]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[500, 120, 200]} intensity={2.2} color="#ffd8a8" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-260} shadow-camera-right={260} shadow-camera-top={260} shadow-camera-bottom={-260} shadow-camera-far={1500} shadow-bias={-0.0006} />
        <Mountain ash={0} />
        {/* 河口湖・山中湖 */}
        {[[-30, -150, 22, 7], [70, -110, 16, 9]].map(([x, z, a, b], i) => (
          <mesh key={i} position={[x, 0.6, z]} rotation={[-Math.PI / 2, 0, i * 0.6]} scale={[a, b, 1]}>
            <circleGeometry args={[1, 40]} />
            <meshStandardMaterial color="#3a6a8a" roughness={0.08} metalness={0.3} />
          </mesh>
        ))}
        {/* すその町の明かり */}
        {Array.from({length: 220}).map((_, i) => {
          const r = mulberry32(i + 40);
          const a = r() * Math.PI * 2, rr = 180 + r() * 220;
          const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
          return (
            <mesh key={`t${i}`} position={[x, fujiH(x, z) + 0.6, z]}>
              <boxGeometry args={[0.5, 0.35, 0.5]} />
              <meshStandardMaterial color="#d8d0c4" emissive="#ffc880" emissiveIntensity={0.4} />
            </mesh>
          );
        })}
        <Plume f={f - eruptAt} k={k} />
        {/* 噴煙の中の雷 */}
        {flash > 0.6 && <pointLight position={[HOEI.x + 20, 90, HOEI.z]} intensity={20000 * (flash - 0.6)} distance={400} color="#c8d8ff" />}
      </Stage>
    </AbsoluteFill>
  );
};
