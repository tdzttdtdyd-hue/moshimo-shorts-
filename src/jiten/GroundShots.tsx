import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {Human, OUTFITS, pose} from '../three/Human';
import {SkyDome, Tower} from '../three/Landscape';
import {Stars} from '../three/Earth';
import {Glow} from '../dig/Fx';
import {RealEarth} from './RealEarth';
import {Hud, Note, Vignette} from './Ui';
import {SANS} from '../theme';

const W = 1920, H = 1080;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString();
const Box: React.FC<{p: V3; s: V3; c: string; r?: number; e?: string; ei?: number; rot?: V3; m?: number}> = ({p, s, c, r = 0.8, e, ei = 0, rot = [0, 0, 0], m = 0}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} />
  </mesh>
);
const Tree: React.FC<{p: V3; s?: number; bend?: number; leaf?: string; leafK?: number}> = ({p, s = 1, bend = 0, leaf = '#3a6a2a', leafK = 1}) => (
  <group position={p} scale={s} rotation={[0, 0, -bend]}>
    <mesh position={[0, 0.9, 0]}>
      <cylinderGeometry args={[0.1, 0.16, 1.8, 7]} />
      <meshStandardMaterial color="#4a3424" roughness={1} />
    </mesh>
    {leafK > 0.02 && (
      <mesh position={[bend * 0.6, 2.4, 0]} scale={[1.1 * leafK + 0.1, 1.4 * leafK + 0.1, 1.1 * leafK + 0.1]}>
        <coneGeometry args={[1, 2.2, 9]} />
        <meshStandardMaterial color={leaf} roughness={1} flatShading />
      </mesh>
    )}
  </group>
);
const Ground: React.FC<{color: string; size?: number; amp?: number; seed?: number}> = ({color, size = 400, amp = 0.5, seed = 3}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 160, 160).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, fbm3(p.getX(i) * 0.02, p.getZ(i) * 0.02, 1, seed, 4) * amp * (1 + Math.max(0, -p.getZ(i) - 40) * 0.08));
    g.computeVertexNormals();
    return g;
  }, [size, amp, seed]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
};

// ---------- 車の衝突：車は止まっても、乗っている人は前へ ----------
export const CarShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const HIT = 70;
  // 衝突のあとはスローモーション
  const t = f < HIT ? f : HIT + (f - HIT) * 0.25;
  const v = 0.55; // 1フレームあたりの移動（画面上の時速100km）
  const carX = f < HIT ? -v * (HIT - f) : 0;
  const after = Math.max(0, t - HIT);
  const crush = Math.min(1, after / 3);
  // 人の体：車が止まっても前へ（シートベルトで止まる）
  const lean = Math.min(0.85, after * 0.12) * (1 - Math.max(0, after - 9) * 0.04);
  const loose = after * 0.22;
  const keys: CamKey[] = [
    {f: 0, pos: [-8, 2.2, 9], look: [-3, 1, 0], fov: 40},
    {f: HIT, pos: [-2, 1.9, 7.4], look: [-1.2, 1.0, 0], fov: 38, ease: LIN},
    {f: d, pos: [-1.2, 1.7, 5.6], look: [-1.0, 1.0, 0], fov: 36, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#b8c8d8" shadows={false} width={W} height={H}>
        <CameraRig keys={keys} shakes={[{from: HIT, dur: 10, amp: 0.05}]} />
        <hemisphereLight args={['#e8f0ff', '#6a6a60', 1.1]} />
        <directionalLight position={[10, 20, 10]} intensity={1.6} />
        <ambientLight intensity={0.3} />
        <Box p={[-20, -0.05, 0]} s={[80, 0.1, 30]} c="#8a8a88" />
        <Box p={[-20, 0.005, 0]} s={[80, 0.01, 4]} c="#4a4a50" />
        {Array.from({length: 16}).map((_, i) => (
          <Box key={i} p={[-38 + i * 2.5, 0.012, 0]} s={[1.2, 0.01, 0.12]} c="#e8e8e8" />
        ))}
        {/* コンクリートの壁 */}
        <Box p={[0.95, 1.2, 0]} s={[0.6, 2.4, 5]} c="#b8b4ac" />
        {Array.from({length: 5}).map((_, i) => (
          <Box key={i} p={[0.64, 0.3 + i * 0.45, 0]} s={[0.02, 0.2, 5]} c={i % 2 ? '#f2c230' : '#2a2a2e'} />
        ))}
        {/* 車（前がつぶれる） */}
        <group position={[carX - 1.5, 0, 0]}>
          <Box p={[0.1 - crush * 0.35, 0.55, 0]} s={[3.6 - crush * 0.7, 0.6, 1.7]} c="#c83a2a" m={0.3} r={0.4} />
          <mesh position={[-0.3, 1.12, 0]}>
            <boxGeometry args={[1.8, 0.6, 1.55]} />
            <meshStandardMaterial color="#9ac0d8" transparent opacity={0.3} roughness={0.1} metalness={0.3} depthWrite={false} />
          </mesh>
          <Box p={[-0.3, 1.43, 0]} s={[1.8, 0.04, 1.55]} c="#c83a2a" m={0.3} r={0.4} />
          {[-1.1, 1.0].map((x) =>
            [-0.8, 0.8].map((z) => (
              <mesh key={x + '' + z} position={[x - (x > 0 ? crush * 0.3 : 0), 0.32, z]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.32, 0.32, 0.22, 18]} />
                <meshStandardMaterial color="#1a1a1e" />
              </mesh>
            )),
          )}
          {/* 運転席の人（ダミー人形） */}
          <group position={[-0.45, 0.2, 0.35]} rotation={[0, Math.PI / 2, 0]}>
            <Human outfit={{shirt: '#f2c230', pants: '#f2c230', skin: '#f2c230', hair: '#d8a820'}} p={pose({lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKn: 1.3, rKn: 1.3, spine: lean, head: lean * 0.6, lSh: [1.2 + lean, 0.1], rSh: [1.2 + lean, 0.1], lEl: 0.3, rEl: 0.3})} scale={0.72} />
          </group>
          {/* 車の中の荷物：前へ飛ぶ */}
          <Box p={[-0.9 + loose, 1.0 + Math.max(0, Math.sin(Math.min(loose, 3))) * 0.2, -0.3]} s={[0.3, 0.25, 0.3]} c="#c8a878" rot={[0, 0, -loose * 0.6]} />
        </group>
      </Stage>
      <Hud x={180} y={140} tag="車" text={f < HIT ? '時速 100km' : '時速 0km'} k={interpolate(f, [6, 18], [0, 1], clamp)} />
      {f >= HIT && <Hud x={180} y={240} tag="人" text="前へ動き続ける" k={interpolate(f, [HIT + 6, HIT + 18], [0, 1], clamp)} />}
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 東へ吹く猛烈な風：建物と森がこわれ、あらゆる物が飛ばされる ----------
const CITY = (() => {
  const r = mulberry32(4);
  return Array.from({length: 46}).map((_, i) => ({x: -60 + (i % 12) * 11 + r() * 4, z: -20 - Math.floor(i / 12) * 14 - r() * 4, w: 5 + r() * 4, h: 8 + r() * 26, c: ['#9aa2ac', '#8a8e96', '#a8a49c', '#7a828c'][i % 4], fall: r() < 0.35 ? 20 + r() * 200 : -1, seed: i}));
})();
export const WindCityShot: React.FC<{d: number; calm?: boolean}> = ({d, calm = false}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = calm
    ? [
        {f: 0, pos: [-12, 5, 26], look: [0, 6, -20], fov: 44},
        {f: d, pos: [-4, 4, 20], look: [2, 6, -20], fov: 44, ease: LIN},
      ]
    : [
        {f: 0, pos: [-24, 6, 22], look: [0, 7, -20], fov: 46},
        {f: d, pos: [-10, 5, 18], look: [6, 7, -20], fov: 46, ease: LIN},
      ];
  const debris = useMemo(() => {
    const r = mulberry32(9);
    return Array.from({length: 260}).map(() => ({y: r() * 22, z: -40 + r() * 52, v: 1.2 + r() * 2.2, s: 0.15 + r() * 0.6, ph: r() * 400, rot: r() * 6, c: r() < 0.5 ? '#6a6058' : '#8a7a68'}));
  }, []);
  const trees = useMemo(() => {
    const r = mulberry32(12);
    return Array.from({length: 40}).map(() => ({x: -50 + r() * 100, z: -6 - r() * 10, s: 0.8 + r() * 0.6, ph: r() * 6}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg={calm ? '#5a5048' : '#6a6460'} shadows={false} fog={[calm ? '#5a5048' : '#7a7068', 30, 160]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top={calm ? '#2a2a34' : '#3a3a42'} horizon={calm ? '#8a6a4a' : '#9a8a7a'} sunDir={[0.4, 0.1, -1]} sunColor="#ffb070" sunPower={calm ? 6 : 2} radius={300} />
        <hemisphereLight args={['#c8c4c0', '#4a4440', 1.0]} />
        <directionalLight position={[30, 40, 20]} intensity={1.0} />
        <ambientLight intensity={0.3} />
        <Ground color="#5a5a4e" amp={0.3} />
        {CITY.map((b) => {
          const k = !calm && b.fall > 0 ? sm((f - b.fall) / 50) : calm && b.fall > 0 ? 1 : 0;
          return (
            <group key={b.seed} position={[b.x, -k * b.h * 0.35, b.z]} rotation={[0, 0, -k * 0.5]}>
              <Tower w={b.w} d={b.w} h={b.h * (1 - k * 0.4)} color={b.c} seed={b.seed} />
            </group>
          );
        })}
        {trees.map((t, i) => (
          <Tree key={i} p={[t.x, 0, t.z]} s={t.s} bend={calm ? 1.2 : 0.5 + 0.25 * Math.sin(f * 0.6 + t.ph)} leaf="#4a5a2a" leafK={calm ? 0.2 : Math.max(0.2, 1 - f / 300)} />
        ))}
        {!calm &&
          debris.map((p, i) => {
            const x = ((p.ph + f * p.v) % 140) - 70;
            return (
              <mesh key={i} position={[x, p.y + Math.sin(f * 0.2 + i) * 0.5, p.z]} rotation={[f * 0.2 + p.rot, f * 0.13, p.rot]} scale={p.s}>
                <boxGeometry args={[1, 0.15, 0.7]} />
                <meshStandardMaterial color={p.c} roughness={1} />
              </mesh>
            );
          })}
        {/* 砂ぼこりの筋 */}
        {!calm &&
          Array.from({length: 60}).map((_, i) => {
            const r = mulberry32(i + 300);
            const x = ((r() * 160 + f * (2.5 + r() * 2)) % 160) - 80;
            return (
              <mesh key={'s' + i} position={[x, 1 + r() * 14, -2 - r() * 40]}>
                <boxGeometry args={[6 + r() * 10, 0.05, 0.05]} />
                <meshBasicMaterial color="#d8c8b0" transparent opacity={0.35} />
              </mesh>
            );
          })}
        {/* 生き残った人たち（静かな場面） */}
        {calm &&
          [-3, -1.6, 0.2].map((x, i) => (
            <Human key={i} position={[x, 0, 8 - i * 0.6]} rotation={[0, Math.PI + 0.2 * i, 0]} outfit={{...OUTFITS[i], shirt: '#5a5a5e', pants: '#3a3a40'}} p={pose({head: -0.1, lSh: [0.1, 0.1], rSh: [0.1, 0.1]})} />
          ))}
      </Stage>
      {!calm && <Note text="風の向き：東へ →" k={interpolate(f, [10, 24], [0, 1], clamp)} />}
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 沿岸を襲う大量の水 ----------
const WATER_VS = `uniform float uT; varying float vH; void main(){ vec3 p = position; float h = sin(p.x*0.15 + uT*0.12)*0.4 + sin(p.z*0.21 - uT*0.1)*0.35; p.y += h; vH = h; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }`;
const WATER_FS = `uniform vec3 uC; varying float vH; void main(){ vec3 c = uC * (0.85 + vH*0.25); c += vec3(0.8,0.85,0.9)*smoothstep(0.55,0.8,vH)*0.5; gl_FragColor = vec4(c, 0.95);
#include <colorspace_fragment>
}`;
const Water: React.FC<{f: number; level: number; color?: string; size?: [number, number]; pos?: V3}> = ({f, level, color = '#3a5a6a', size = [400, 400], pos = [0, 0, 0]}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: WATER_VS, fragmentShader: WATER_FS, uniforms: {uT: {value: 0}, uC: {value: new THREE.Color(color)}}, transparent: true}), [color]);
  mat.uniforms.uT.value = f;
  const geo = useMemo(() => new THREE.PlaneGeometry(size[0], size[1], 160, 160).rotateX(-Math.PI / 2), [size]);
  return <mesh geometry={geo} material={mat} position={[pos[0], level, pos[2]]} />;
};
const WAVE_GEO = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(8, 0);
  sh.quadraticCurveTo(4, 0.5, 1.5, 3);
  sh.quadraticCurveTo(0.2, 5.5, -1.5, 6.6);
  sh.quadraticCurveTo(-3.2, 7.0, -3.4, 5.6);
  sh.quadraticCurveTo(-2.0, 6.2, -0.8, 4.8);
  sh.quadraticCurveTo(0.0, 2.5, -0.5, 0);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: 160, bevelEnabled: false, curveSegments: 16});
  g.translate(0, 0, -80);
  return g;
})();
export const SurgeShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  // 波の先頭：右（海）から左（陸）へ進む
  const front = interpolate(f, [0, d], [45, -38]);
  const keys: CamKey[] = [
    {f: 0, pos: [-62, 4, 16], look: [10, 8, -14], fov: 50},
    {f: d, pos: [-66, 4.5, 20], look: [0, 9, -14], fov: 52, ease: LIN},
  ];
  const bld = useMemo(() => {
    const r = mulberry32(31);
    return Array.from({length: 40}).map((_, i) => ({x: -70 + (i % 10) * 9 + r() * 3, z: -6 - Math.floor(i / 10) * 9 - r() * 3, w: 4 + r() * 3, h: 4 + r() * 12, seed: i}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#5a6470" shadows={false} fog={['#6a7480', 40, 200]} width={W} height={H}>
        <CameraRig keys={keys} />
        <SkyDome top="#3a424e" horizon="#8a929a" sunDir={[0.3, 0.3, -1]} sunColor="#c8d0d8" sunPower={2} radius={300} />
        <hemisphereLight args={['#c8d0d8', '#4a4a48', 1.0]} />
        <directionalLight position={[30, 40, 30]} intensity={1.0} />
        <ambientLight intensity={0.3} />
        <Ground color="#6a6a5e" amp={0.2} />
        {bld.map((b) => (
          <Tower key={b.seed} position={[b.x, 0, b.z]} w={b.w} d={b.w} h={b.h} color="#a8acb2" seed={b.seed} />
        ))}
        {/* 海（右側） */}
        <Water f={f} level={0.6} size={[200, 300]} pos={[130, 0, 0]} />
        {/* 押し寄せた水：先頭より右は水びたし */}
        <Water f={f} level={4.5} size={[200, 300]} pos={[front + 101, 0, 0]} color="#4a5a5a" />
        {/* 波の壁：巻きこむ形の断面を、海岸に沿ってのばす */}
        <group position={[front, 0, -20]} scale={[1.5, 2.4, 1]}>
          <mesh geometry={WAVE_GEO}>
            <meshStandardMaterial color="#4a6a72" roughness={0.25} metalness={0.1} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-1.6, 6.3, 0]}>
            <boxGeometry args={[1.6, 0.5, 160]} />
            <meshStandardMaterial color="#e8eef0" roughness={0.6} />
          </mesh>
        </group>
        {Array.from({length: 120}).map((_, i) => {
          const r = mulberry32(i + 50);
          const t = (f * 0.8 + r() * 30) % 30;
          return (
            <mesh key={i} position={[front - 4.5 - t * 0.3, 15 + t * 0.3 - 0.03 * t * t, -100 + r() * 160]} scale={0.5 + r() * 0.6}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshStandardMaterial color="#f0f4f6" transparent opacity={Math.max(0, 1 - t / 30)} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// 枯れ木：葉のない幹と枝
const DeadTree: React.FC<{p: V3; s?: number; rot?: number; c?: string}> = ({p, s = 1, rot = 0, c = '#5a4430'}) => (
  <group position={p} scale={s} rotation={[0, rot, 0]}>
    <mesh position={[0, 1.1, 0]}>
      <cylinderGeometry args={[0.07, 0.15, 2.2, 6]} />
      <meshStandardMaterial color={c} roughness={1} />
    </mesh>
    {[[0.5, 1.5, 0.7], [-0.6, 1.9, -0.8], [0.3, 2.2, 0.4], [-0.25, 1.2, -1.0]].map(([z, y, r], i) => (
      <mesh key={i} position={[Math.sin(r) * 0.35, y + 0.25, z * 0.2]} rotation={[z * 0.6, 0, r]}>
        <cylinderGeometry args={[0.025, 0.06, 0.9, 5]} />
        <meshStandardMaterial color={c} roughness={1} />
      </mesh>
    ))}
  </group>
);
// 雪におおわれた木
const SnowTree: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.5, 0]}>
      <cylinderGeometry args={[0.08, 0.12, 1, 6]} />
      <meshStandardMaterial color="#3a3a44" roughness={1} />
    </mesh>
    {[0, 1, 2].map((k) => (
      <mesh key={k} position={[0, 1.2 + k * 0.7, 0]} scale={1 - k * 0.25}>
        <coneGeometry args={[0.9, 1.3, 8]} />
        <meshStandardMaterial color={k % 2 ? '#e8f0fa' : '#d0dcea'} roughness={0.9} flatShading />
      </mesh>
    ))}
  </group>
);
const SCENE_TREES = (() => {
  const r = mulberry32(44);
  return Array.from({length: 26}).map(() => ({x: -26 + r() * 52, z: -6 - r() * 40, s: 0.8 + r() * 0.8, rot: r() * 6}));
})();
// 漂う粒（昼は砂ぼこり、夜は雪）
const Drift: React.FC<{f: number; n: number; snow?: boolean; seed?: number; area?: number}> = ({f, n, snow = false, seed = 300, area = 30}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const r = mulberry32(i + seed);
      const x0 = (r() - 0.5) * area, z = 6 - r() * 26, h = 8;
      const sp = 0.6 + r() * 0.6;
      const x = snow ? x0 + Math.sin(f * 0.03 + i) * 0.6 : ((x0 + f * 0.05 * sp + area * 10) % area) - area / 2;
      const y = snow ? h - ((r() * h + f * 0.03 * sp) % h) : 0.3 + r() * 3 + Math.sin(f * 0.04 + i) * 0.3;
      return (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[snow ? 0.045 : 0.03, 5, 4]} />
          <meshBasicMaterial color={snow ? '#f4f8ff' : '#fff0d0'} transparent opacity={snow ? 0.9 : 0.55} />
        </mesh>
      );
    })}
  </>
);

// ---------- 沈まない太陽／明けない夜（地上の早回し） ----------
export const LongDayShot: React.FC<{d: number; night?: boolean}> = ({d, night = false}) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [0, d], night ? [0.2, 0.6] : [-0.9, 0.9]);
  const sun: V3 = night ? [Math.sin(a), -0.6, -Math.cos(a)] : [Math.sin(a), 0.22, -Math.cos(a)];
  const keys: CamKey[] = [
    {f: 0, pos: [-5, 2.4, 15], look: [0, 2.6, -4], fov: 50},
    {f: d, pos: [4, 2.0, 10.5], look: [0, 2.6, -4], fov: 50, ease: LIN},
  ];
  const k = f / d;
  const months = Math.min(6, 1 + Math.floor(k * 6));
  return (
    <AbsoluteFill>
      <Stage bg={night ? '#04060e' : '#e8c890'} shadows={false} fog={[night ? '#0a1020' : '#e8d0a8', 40, 220]} width={W} height={H}>
        <CameraRig keys={keys} />
        {night ? <Stars radius={280} count={2500} /> : <SkyDome top="#3a7ad0" horizon="#ffe0b0" sunDir={sun} sunColor="#fff0c8" sunPower={18} radius={300} />}
        <hemisphereLight args={[night ? '#5a6a9a' : '#fff0d8', night ? '#141420' : '#8a6a40', night ? 0.6 : 1.1]} />
        <directionalLight position={night ? [10, 30, 10] : [sun[0] * 80, sun[1] * 80 + 5, sun[2] * 80]} intensity={night ? 0.5 : 2.4} color={night ? '#8aa0ff' : '#fff0d0'} />
        <ambientLight intensity={night ? 0.12 : 0.25} />
        <Ground color={night ? '#c8d4e0' : mix('#9a8a50', '#b08a58', k)} amp={1.4} seed={7} />
        {SCENE_TREES.map((t, i) =>
          night ? <SnowTree key={i} p={[t.x, 0, t.z]} s={t.s} /> : <Tree key={i} p={[t.x, 0, t.z]} s={t.s} leaf={mix('#5a7a3a', '#8a6a30', k * 1.3 - (i % 4) * 0.1)} leafK={1 - 0.5 * k} />,
        )}
        <Drift f={f} n={night ? 260 : 120} snow={night} />
      </Stage>
      <Note text={night ? `夜が続いて ${months}か月` : `昼が続いて ${months}か月`} k={interpolate(f, [8, 20], [0, 1], clamp)} />
      <Vignette strength={night ? 0.5 : 0.3} />
    </AbsoluteFill>
  );
};

// ---------- 灼熱の昼側と、凍える夜側（左右に並べる） ----------
export const HotColdShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-3, 2.2, 14], look: [0, 2.2, -4], fov: 50},
    {f: d, pos: [2.5, 1.8, 9], look: [0, 2.2, -4], fov: 50, ease: LIN},
  ];
  const half = (hot: boolean) => (
    <Stage bg={hot ? '#f0c080' : '#06080f'} shadows={false} fog={[hot ? '#f0c890' : '#0a1020', 30, 200]} width={960} height={H}>
      <CameraRig keys={keys} />
      {hot ? <SkyDome top="#6a8ac0" horizon="#ffd8a0" sunDir={[0.2, 0.5, -1]} sunColor="#fff0c0" sunPower={24} radius={300} /> : <Stars radius={280} count={1800} />}
      <hemisphereLight args={[hot ? '#fff0d8' : '#6a7aaa', hot ? '#a07040' : '#1a1a2a', hot ? 1.2 : 0.9]} />
      <directionalLight position={hot ? [10, 40, -20] : [10, 30, 10]} intensity={hot ? 2.6 : 0.4} color={hot ? '#fff0c8' : '#9ab0ff'} />
      <Ground color={hot ? '#c89a5a' : '#d8e4f0'} amp={1.6} seed={hot ? 8 : 9} />
      {SCENE_TREES.map((t, i) => (hot ? <DeadTree key={i} p={[t.x, 0, t.z]} s={t.s * 1.1} rot={t.rot} /> : <SnowTree key={i} p={[t.x, 0, t.z]} s={t.s} />))}
      <Drift f={f} n={hot ? 140 : 240} snow={!hot} seed={hot ? 500 : 700} />
      {!hot && (
        <mesh position={[0, 30, -120]} rotation={[0, 0, 0.1 * Math.sin(f * 0.01)]}>
          <planeGeometry args={[220, 30]} />
          <meshBasicMaterial color="#3aff9a" transparent opacity={0.12 + 0.05 * Math.sin(f * 0.05)} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
    </Stage>
  );
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, top: 0, width: 960, height: H, overflow: 'hidden'}}>{half(true)}</div>
      <div style={{position: 'absolute', left: 960, top: 0, width: 960, height: H, overflow: 'hidden'}}>{half(false)}</div>
      <div style={{position: 'absolute', left: 958, top: 0, width: 4, height: H, background: 'rgba(255,255,255,0.7)'}} />
      <Hud x={70} y={70} tag="昼側" text="強烈な日差し" k={interpolate(f, [8, 20], [0, 1], clamp)} />
      <Hud x={1030} y={70} tag="夜側" text="凍える寒さ" k={interpolate(f, [16, 28], [0, 1], clamp)} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 光が届かず、枯れていく森 ----------
export const ForestShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const wither = sm(f / d);
  const keys: CamKey[] = [
    {f: 0, pos: [-5, 3.2, 20], look: [0, 2.5, -4], fov: 46},
    {f: d, pos: [4, 2.6, 11], look: [0, 2.5, -4], fov: 46, ease: LIN},
  ];
  const trees = useMemo(() => {
    const r = mulberry32(17);
    return Array.from({length: 70}).map(() => ({x: -24 + r() * 48, z: -2 - r() * 30, s: 0.8 + r() * 0.7, d: r()}));
  }, []);
  const light = 1 - wither * 0.6;
  return (
    <AbsoluteFill>
      <Stage bg={mix('#9ab8d0', '#2a3240', wither)} shadows={false} fog={[mix('#b8c8d0', '#2a3240', wither), 20, 90]} width={W} height={H}>
        <CameraRig keys={keys} />
        <hemisphereLight args={[mix('#e8f0ff', '#2a3040', wither), '#3a3020', 1.0 * light + 0.2]} />
        <directionalLight position={[10, 30, 10]} intensity={1.8 * light} />
        <ambientLight intensity={0.2} />
        <Ground color={mix('#4a6a3a', '#5a4a3a', wither)} amp={0.6} />
        {trees.map((t, i) => {
          const k = sm((wither - t.d * 0.5) * 2);
          return <Tree key={i} p={[t.x, 0, t.z]} s={t.s} leaf={mix('#3a6a2a', '#6a5030', k)} leafK={1 - k * 0.85} />;
        })}
        {/* 散る葉 */}
        {Array.from({length: 120}).map((_, i) => {
          const r = mulberry32(i + 70);
          const y = 6 - ((r() * 6 + f * 0.04) % 6);
          return (
            <mesh key={i} position={[-20 + r() * 40 + Math.sin(f * 0.05 + i) * 0.5, y, -r() * 25]} rotation={[f * 0.1 + i, f * 0.07, 0]}>
              <planeGeometry args={[0.15, 0.1]} />
              <meshStandardMaterial color="#8a6a3a" side={THREE.DoubleSide} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 食物連鎖がくずれる（図） ----------
export const FoodChainShot: React.FC<{d: number; steps: number[]}> = ({d, steps}) => {
  const f = useCurrentFrame();
  const nodes = [
    {label: '植物', sub: '光が足りない', c: '#5ab86a'},
    {label: '草食動物', sub: '食べ物が減る', c: '#d8a84a'},
    {label: '肉食動物', sub: '獲物が減る', c: '#d8603a'},
  ];
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #1a2a24 0%, #06080a 75%)'}}>
      {Array.from({length: 110}).map((_, i) => {
        const r = mulberry32(i + 1200);
        const x = (r() * W + f * (1.5 + 2 * r())) % W;
        const y = (r() * H - f * (0.3 + r() * 0.5) + H * 10) % H;
        return <div key={'m' + i} style={{position: 'absolute', left: x, top: y, width: 6 + r() * 10, height: 6 + r() * 10, borderRadius: 10, background: `rgba(160,220,180,${0.25 + 0.3 * r()})`}} />;
      })}
      <AbsoluteFill style={{transform: `scale(${1 + 0.14 * (f / d)}) translateX(${-30 + 60 * (f / d)}px)`}}>
      {nodes.map((n, i) => {
        const show = interpolate(f, [steps[i] ?? 0, (steps[i] ?? 0) + 14], [0, 1], clamp);
        const broken = interpolate(f, [(steps[i] ?? 0) + 30, (steps[i] ?? 0) + 60], [0, 1], clamp);
        const x = 330 + i * 630;
        const bob = Math.sin(f * 0.06 + i * 2) * 18;
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x - 170, top: 300 + bob, width: 340, height: 340, borderRadius: 170, background: n.c, opacity: show * (1 - broken * 0.45), filter: `grayscale(${broken * 0.8})`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.85 + 0.15 * show}) rotate(${broken * (i % 2 ? 4 : -4)}deg)`, boxShadow: '0 10px 40px rgba(0,0,0,0.5)'}}>
              <span style={{fontFamily: SANS, fontWeight: 900, fontSize: 56, color: '#fff', textShadow: '0 3px 10px rgba(0,0,0,0.6)', position: 'relative', zIndex: 2}}>{n.label}</span>
            </div>
            <div style={{position: 'absolute', left: x - 200, top: 670, width: 400, textAlign: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 34, color: '#ff8a6a', opacity: broken}}>{n.sub}</div>
            {i < 2 && (
              <div style={{position: 'absolute', left: x + 190, top: 450, width: 250, height: 8, background: 'rgba(255,255,255,0.7)', opacity: show, transform: `scaleX(${show})`, transformOrigin: 'left'}}>
                <div style={{position: 'absolute', right: -14, top: -12, width: 0, height: 0, borderTop: '16px solid transparent', borderBottom: '16px solid transparent', borderLeft: '24px solid rgba(255,255,255,0.7)'}} />
              </div>
            )}
            {/* ひび */}
            {broken > 0 && <div style={{position: 'absolute', left: x + 70, top: 320, width: 8, height: 300 * broken, background: 'rgba(0,0,0,0.6)', transform: 'rotate(22deg)', transformOrigin: 'top'}} />}
          </React.Fragment>
        );
      })}
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: 160, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 50, color: '#fff', opacity: interpolate(f, [4, 18], [0, 1], clamp)}}>食物連鎖</div>
    </AbsoluteFill>
  );
};

// ---------- 育たない畑 ----------
export const FarmShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const wilt = sm(f / d);
  const keys: CamKey[] = [
    {f: 0, pos: [-6, 3.5, 14], look: [0, 0.6, 0], fov: 46},
    {f: d, pos: [-2, 2.6, 10], look: [0, 0.6, 0], fov: 46, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg={mix('#c8d8e8', '#8a7a6a', wilt)} shadows={false} fog={[mix('#d8e0e8', '#8a7a6a', wilt), 30, 120]} width={W} height={H}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#fff4e0', '#6a5a40', 1.1]} />
        <directionalLight position={[10, 30, 10]} intensity={1.6 - wilt * 0.6} />
        <ambientLight intensity={0.25} />
        <Ground color={mix('#6a5a3a', '#8a7a5a', wilt)} amp={0.2} />
        {Array.from({length: 12}).map((_, row) =>
          Array.from({length: 22}).map((__, i) => (
            <group key={row + '-' + i} position={[-16 + i * 1.5, 0, 4 - row * 1.6]} rotation={[0, 0, (i % 2 ? 1 : -1) * wilt * 0.6]}>
              <mesh position={[0, 0.45 * (1 - wilt * 0.5), 0]}>
                <coneGeometry args={[0.25, 0.9 * (1 - wilt * 0.5), 5]} />
                <meshStandardMaterial color={mix('#5a9a3a', '#8a6a3a', wilt)} roughness={1} />
              </mesh>
            </group>
          )),
        )}
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 地下の施設：人工の光で育てる野菜 ----------
export const BunkerShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 1.8, 10], look: [0, 1.4, -6], fov: 50},
    {f: d, pos: [0.4, 1.7, 5.5], look: [0, 1.4, -6], fov: 50, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#0a0c10" shadows={false} fog={['#0e1016', 8, 40]} width={W} height={H}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#c8d0e0', '#2a2a30', 0.6]} />
        <ambientLight intensity={0.25} />
        <Box p={[0, -0.05, -8]} s={[8, 0.1, 30]} c="#5a5e66" />
        <Box p={[0, 3.2, -8]} s={[8, 0.1, 30]} c="#3a3e46" />
        {[-1, 1].map((s) => (
          <Box key={s} p={[s * 4, 1.6, -8]} s={[0.1, 3.2, 30]} c="#4a4e56" />
        ))}
        {/* 天井の照明 */}
        {Array.from({length: 8}).map((_, i) => (
          <group key={i}>
            <Box p={[0, 3.12, 2 - i * 3.5]} s={[1.6, 0.05, 0.25]} c="#ffffff" e="#ffffff" ei={2} />
            <pointLight position={[0, 2.8, 2 - i * 3.5]} intensity={6} distance={6} color="#e8f0ff" />
          </group>
        ))}
        {/* 両側の水耕栽培の棚（ピンク色のLED） */}
        {[-1, 1].map((s) =>
          Array.from({length: 7}).map((_, i) =>
            [0.5, 1.3, 2.1].map((y, j) => (
              <group key={s + '-' + i + '-' + j} position={[s * 3.0, y, 1 - i * 3.5]}>
                <Box p={[0, 0, 0]} s={[1.2, 0.08, 3]} c="#d8dce2" />
                <Box p={[0, 0.62, 0]} s={[1.0, 0.03, 2.8]} c="#ff5ad8" e="#ff5ad8" ei={1.6} />
                {Array.from({length: 6}).map((__, k) => (
                  <mesh key={k} position={[0, 0.18, -1.2 + k * 0.48]}>
                    <sphereGeometry args={[0.16, 8, 6]} />
                    <meshStandardMaterial color="#5ac85a" emissive="#3a8a3a" emissiveIntensity={0.3} />
                  </mesh>
                ))}
              </group>
            )),
          ),
        )}
        {[-1.4, 1.2].map((x, i) => (
          <Human key={i} position={[x, 0, -3 - i * 4]} rotation={[0, i ? -1.2 : 1.3, 0]} outfit={{...OUTFITS[i + 2], shirt: '#f0f2f4'}} p={pose({rSh: [1.2 + 0.1 * Math.sin(f * 0.1 + i), 0.2], rEl: 0.8, head: 0.2})} />
        ))}
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- おだやかな海と夕日 ----------
const SEA_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SEA_FS = `uniform float uT; uniform sampler2D uGrad; varying vec3 vW;
float wv(vec2 p){ return sin(p.x*0.21 + p.y*0.9 + uT*0.09)*0.5 + sin(p.x*-0.37 + p.y*1.3 + uT*0.13)*0.3 + sin(p.x*0.83 + p.y*2.1 + uT*0.21)*0.2; }
void main(){
  float dist = clamp((-vW.z + 100.0) / 400.0, 0.0, 1.0);
  vec3 base = texture2D(uGrad, vec2(0.5, dist)).rgb;
  float w = wv(vW.xz);
  float fade = 1.0 - smoothstep(0.35, 0.8, dist);
  vec3 col = base * (0.88 + 0.22 * w * fade);
  // 夕日の光の道：太陽の方向にきらめく
  float path = exp(-abs(vW.x) / (1.5 + (-vW.z) * 0.07));
  float glint = pow(max(0.0, w), 6.0);
  col += vec3(1.0, 0.78, 0.5) * path * (0.18 + glint * 1.6);
  // 波頭のうすい光
  col += vec3(0.55, 0.5, 0.75) * pow(max(0.0, w), 10.0) * 0.35 * fade;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
export const CalmSeaShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-3, 3.4, 24], look: [0, 4.5, -60], fov: 46},
    {f: d, pos: [3, 2.6, 10], look: [0, 4.2, -60], fov: 46, ease: LIN},
  ];
  const sea = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 256;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#c87a6a');
    gr.addColorStop(0.08, '#6a4a7a');
    gr.addColorStop(0.4, '#2a2a5a');
    gr.addColorStop(1, '#141a3a');
    g.fillStyle = gr;
    g.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const sky = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 256;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#2a3a78');
    gr.addColorStop(0.45, '#8a6aa8');
    gr.addColorStop(0.75, '#f08a6a');
    gr.addColorStop(1, '#ffd08a');
    g.fillStyle = gr;
    g.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const seaMat = useMemo(() => new THREE.ShaderMaterial({vertexShader: SEA_VS, fragmentShader: SEA_FS, uniforms: {uT: {value: 0}, uGrad: {value: sea}}}), [sea]);
  seaMat.uniforms.uT.value = f;
  return (
    <AbsoluteFill>
      <Stage bg="#2a3a78" shadows={false} width={W} height={H}>
        <CameraRig keys={keys} />
        <mesh position={[0, 80, -200]}>
          <planeGeometry args={[900, 170]} />
          <meshBasicMaterial map={sky} toneMapped={false} fog={false} />
        </mesh>
        <hemisphereLight args={['#ffc8a8', '#1a2a4a', 1.0]} />
        <directionalLight position={[0, 6, -40]} intensity={1.4} color="#ffc890" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -100]} material={seaMat}>
          <planeGeometry args={[900, 400]} />
        </mesh>
        {/* 夕日 */}
        <mesh position={[0, 7, -190]}>
          <circleGeometry args={[9, 48]} />
          <meshBasicMaterial color="#ffe6b0" toneMapped={false} fog={false} />
        </mesh>
        <Glow p={[0, 7, -188]} size={60} opacity={0.6} color="#ffb070" />
        {/* 太陽の光の道 */}
        {Array.from({length: 70}).map((_, i) => {
          const r = mulberry32(i + 900);
          const z = -8 - ((r() * 170 + 500 - f * 0.35) % 170);
          return (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(r() - 0.5) * (2 + (-z) * 0.06), 0.5, z]}>
              <planeGeometry args={[1.2 + r() * 3, 0.18]} />
              <meshBasicMaterial color="#ffd890" transparent opacity={0.45 + 0.4 * Math.sin(f * 0.15 + i)} toneMapped={false} />
            </mesh>
          );
        })}
        {/* 遠くを飛ぶ鳥 */}
        {Array.from({length: 5}).map((_, i) => {
          const x = -30 + ((f * 0.15 + i * 9) % 60);
          const flap = Math.sin(f * 0.35 + i) * 0.6;
          return (
            <group key={'b' + i} position={[x, 14 + (i % 3) * 2, -70 - i * 4]}>
              {[-1, 1].map((sd) => (
                <mesh key={sd} rotation={[0, 0, sd * flap]} position={[sd * 0.5, 0, 0]}>
                  <boxGeometry args={[1.0, 0.06, 0.25]} />
                  <meshBasicMaterial color="#1a1a28" />
                </mesh>
              ))}
            </group>
          );
        })}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 宇宙から見る日の出（地球のふちから太陽が昇る） ----------
export const SunriseShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const rise = 1 - Math.pow(1 - Math.min(1, f / (d * 0.75)), 2);
  const keys: CamKey[] = [
    {f: 0, pos: [-0.25, 0.95, 2.2], look: [0, 0.7, -2], fov: 44},
    {f: d, pos: [0.3, 1.02, 1.6], look: [0, 0.75, -2], fov: 44, ease: LIN},
  ];
  // 太陽は地球の向こう側から、ふちの上へ
  const sunPos: V3 = [0.0, 0.82 + rise * 0.28, -6];
  return (
    <AbsoluteFill>
      <Stage bg="#000" shadows={false} width={W} height={H}>
        <CameraRig keys={keys} />
        <Stars radius={280} count={2200} />
        <RealEarth sun={[0, 0.2 + rise * 0.3, -1]} spin={2.3 + f * 0.002} nightK={1.2} />
        <Glow p={sunPos} size={2.2 + rise * 1.2} opacity={0.5 + rise * 0.5} color="#fff0c8" />
        <Glow p={sunPos} size={0.4} opacity={0.6 + rise * 0.4} color="#ffffff" />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};
