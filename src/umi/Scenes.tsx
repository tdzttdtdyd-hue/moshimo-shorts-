import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {fbm3, mulberry32} from '../lib/rand';
import {project} from '../lib/project';
import {Human, pose, walkPose, shockPose} from '../three/Human';
import {SkyDome} from '../three/Landscape';
import {Earth, SpaceBackdrop, Stars} from '../three/Earth';
import {Boat, blueMapTexture, CrackedGround, DrySeaShell, dryMapTexture, FlopFish, mapXY, Plankton, Seabed, seabedY, TitanicBow, Water} from './Fx';
import {SCENES} from './script';
import {CalloutView, Vignette} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString();
const spec = (id: string) => SCENES.find((s) => s.id === id)!;
const Box: React.FC<{p: V3; s: V3; c: string; r?: number; rot?: V3}> = ({p, s, c, r = 0.8, rot = [0, 0, 0]}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} />
  </mesh>
);

// ---------- 船：海面に浮かび、水が引くと海底に乗って傾く ----------
const BOATS = (() => {
  const r = mulberry32(31);
  return Array.from({length: 16})
    .map((_, i) => ({x: (r() - 0.5) * 70, z: -14 - r() * 70, ry: r() * Math.PI * 2, c: ['#f2f2ee', '#e8eef4', '#f4e8d8', '#3a6a9a'][i % 4], roll: (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.25)}))
    // 岸壁の先（魚がはねる場所）にはとめない
    .filter((b) => !(b.x > -22 && b.x < -2 && b.z > -32));
})();
const boatPose = (b: (typeof BOATS)[number], level: number) => {
  const ground = seabedY(b.x, b.z) + 0.7;
  const floating = level - 0.2 > ground;
  const y = floating ? level - 0.2 : ground;
  const k = floating ? 0 : sm((ground - (level - 0.2)) / 1.2);
  return {y, roll: b.roll * k, pitch: 0.06 * k};
};
const CoastSky: React.FC<{dark?: number}> = ({dark = 0}) => (
  <>
    <SkyDome top={mix('#4a86d0', '#3a4a6a', dark)} horizon={mix('#dceaf4', '#9aa8b8', dark)} sunDir={[0.3, 0.35, -1]} sunColor="#fff4dc" sunPower={10} radius={450} />
    <hemisphereLight args={['#e8f2ff', '#8a7a60', 1.0]} />
    <directionalLight position={[60, 80, -40]} intensity={2.0} color="#fff2dc" />
    <ambientLight intensity={0.25} />
  </>
);

// ---------- 0. 冒頭：海が一気に引いていく ----------
const CAM_0: CamKey[] = [
  {f: 0, pos: [8, 26, 34], look: [0, -6, -50], fov: 52},
  {f: 66, pos: [6, 30, 40], look: [0, -9, -60], fov: 52, ease: LIN},
];
export const U0: React.FC = () => {
  const f = useCurrentFrame();
  const level = interpolate(f, [0, 66], [-0.5, -9], {easing: (t) => t * (1.4 - 0.4 * t)});
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#c8dcec', 120, 420]}>
        <CameraRig keys={CAM_0} shakes={[{from: 0, dur: 2000, amp: 0.12}]} />
        <CoastSky />
        <Seabed />
        <Water level={level} f={f} />
        {BOATS.map((b, i) => {
          const q = boatPose(b, level);
          return <Boat key={i} p={[b.x, q.y, b.z]} ry={b.ry} roll={q.roll} pitch={q.pitch} c={b.c} />;
        })}
        <Pier />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// 港の岸壁と、見下ろす人
const Pier: React.FC = () => (
  <group>
    <Box p={[0, 0.6, 4]} s={[60, 1.6, 6]} c="#b8b8b4" />
    <Box p={[-12, -4.6, -6]} s={[5, 12, 20]} c="#b0b0ac" />
    {[-14, -10].map((x) => (
      <mesh key={x} position={[x, 1.6, -15]}>
        <cylinderGeometry args={[0.25, 0.3, 0.6, 10]} />
        <meshStandardMaterial color="#3a3a3e" />
      </mesh>
    ))}
  </group>
);

// ---------- 1. 1分：港の船が海の底に置き去り／魚がはねる ----------
const CAM_1: CamKey[] = [
  {f: 0, pos: [-16, 12, -2], look: [-9, -3.5, -30], fov: 50},
  {f: 120, pos: [-15, 11, -5], look: [-9, -3.5, -30], fov: 50},
  {f: 240, pos: [-14, 10, -8], look: [-9, -3.5, -30], fov: 50},
];
const FISHES = (() => {
  const r = mulberry32(41);
  return Array.from({length: 22}).map(() => {
    const x = -14 + r() * 10, z = -24 - r() * 10;
    return {x, z, seed: r() * 10};
  });
})();
export const U1: React.FC = () => {
  const f = useCurrentFrame();
  const level = -40;
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#c8dcec', 80, 380]}>
        <CameraRig keys={CAM_1} />
        <CoastSky />
        <Seabed />
        <Water level={level} f={f} />
        {BOATS.map((b, i) => {
          const q = boatPose(b, level);
          return <Boat key={i} p={[b.x, q.y, b.z]} ry={b.ry} roll={q.roll} pitch={q.pitch} c={b.c} />;
        })}
        <Pier />
        {/* 岸壁の上から、海の底をのぞきこむ人 */}
        <Human position={[-12.5, 1.4, -14.4]} rotation={[0, Math.PI + 0.3, 0]} outfit={{shirt: '#e8c040', pants: '#3a4458', skin: '#e3b08e', hair: '#1c1714'}} p={f < 60 ? pose({head: 0.4, spine: 0.15}) : shockPose(f * 0.3)} />
        {FISHES.map((fi, i) => (
          <FlopFish key={i} p={[fi.x, seabedY(fi.x, fi.z) + 0.25, fi.z]} f={f} seed={fi.seed} s={1.5} />
        ))}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 2. 1日：日本は大陸と陸続き（地図） ----------
const MW = 120, MH = 120 * ((39.5 - 29.5) / ((136.5 - 124.5) * Math.cos((34.5 * Math.PI) / 180)));
const FUKUOKA = mapXY(130.4, 33.59, MW, MH);
const BUSAN = mapXY(129.04, 35.1, MW, MH);
const CAM_2: CamKey[] = [
  {f: 0, pos: [8, 92, 52], look: [4, 0, 4], fov: 46},
  {f: 210, pos: [-10, 50, 20], look: [-8, 0, -4], fov: 46, ease: LIN},
];
export const U2: React.FC = () => {
  const f = useCurrentFrame();
  const dry = sm((f - 10) / 60);
  const walk = sm((f - 90) / 110);
  const wx = FUKUOKA[0] + (BUSAN[0] - FUKUOKA[0]) * walk, wz = -(FUKUOKA[1] + (BUSAN[1] - FUKUOKA[1]) * walk);
  const ry = Math.atan2(BUSAN[0] - FUKUOKA[0], -(BUSAN[1] - FUKUOKA[1]));
  const dist = Math.hypot(BUSAN[0] - FUKUOKA[0], BUSAN[1] - FUKUOKA[1]) * walk;
  return (
    <AbsoluteFill>
      <Stage bg="#1a2030" shadows={false}>
        <CameraRig keys={CAM_2} />
        <hemisphereLight args={['#ffffff', '#5a5040', 1.1]} />
        <directionalLight position={[30, 60, 40]} intensity={1.4} />
        <ambientLight intensity={0.35} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[MW, MH]} />
          <meshStandardMaterial map={dryMapTexture()} roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <planeGeometry args={[MW, MH]} />
          <meshStandardMaterial map={blueMapTexture()} roughness={0.6} transparent opacity={1 - dry} depthWrite={false} />
        </mesh>
        {/* 福岡 → 釜山 を歩く人（足あとの点線） */}
        {f > 90 &&
          Array.from({length: 16}).map((_, i) => {
            const t = i / 15;
            if (t > walk) return null;
            return (
              <mesh key={i} position={[FUKUOKA[0] + (BUSAN[0] - FUKUOKA[0]) * t, 0.15, -(FUKUOKA[1] + (BUSAN[1] - FUKUOKA[1]) * t)]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.35, 12]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
            );
          })}
        {f > 86 && <Human position={[wx, 0.05, wz]} rotation={[0, ry, 0]} scale={2.4} outfit={{shirt: '#e8402a', pants: '#2a3a5a', skin: '#e3b08e', hair: '#1c1714'}} p={walkPose((dist / (1.5 * 2.4)) * Math.PI * 2, 0.9)} />}
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 3. 1週間：マリアナ海溝の断面に、エベレストを入れてみる ----------
// 1単位 = 100m。もとの海面が y=0。海溝の底 y=-109、エベレスト 88.49
const TRENCH_BOTTOM = -109;
const EVE_H = 88.49;
const trenchProfile = (x: number) => {
  const plain = -58 + fbm3(x * 0.03, 0.5, 0.5, 2, 3) * 3;
  const v = TRENCH_BOTTOM + Math.abs(x) * 2.2;
  return Math.min(plain, v);
};
const Section: React.FC = () => {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    const xs: number[] = [];
    for (let x = -150; x <= 150; x += 1) xs.push(x);
    sh.moveTo(-150, -170);
    xs.forEach((x) => sh.lineTo(x, trenchProfile(x)));
    sh.lineTo(150, -170);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 60, bevelEnabled: false, steps: 1});
    g.translate(0, 0, -60);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = fbm3(x * 0.05, y * 0.05, z * 0.05, 5, 3);
      const band = Math.sin(y * 0.35 + n * 3) * 0.5 + 0.5;
      c.set('#5a4a3a').lerp(new THREE.Color('#7a6650'), band * 0.6).lerp(new THREE.Color('#3a3028'), clamp01(-(y + 110) / 60));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} flatShading />
    </mesh>
  );
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// エベレスト：ぎざぎざの山の形（断面の手前に、半透明で重ねる）
const Everest: React.FC<{grow: number}> = ({grow}) => {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    const pts: [number, number][] = [
      [-30, 0],
      [-22, 18],
      [-17, 30],
      [-12, 44],
      [-8, 58],
      [-5, 70],
      [-2, 82],
      [0, EVE_H],
      [3, 80],
      [7, 72],
      [10, 60],
      [14, 46],
      [19, 32],
      [24, 16],
      [30, 0],
    ];
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  }, []);
  const snow = useMemo(() => {
    const sh = new THREE.Shape();
    const pts: [number, number][] = [
      [-6, 66],
      [-5, 70],
      [-2, 82],
      [0, EVE_H],
      [3, 80],
      [7, 72],
      [8, 66],
      [4, 69],
      [1, 65],
      [-3, 68],
    ];
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  }, []);
  const y0 = TRENCH_BOTTOM - EVE_H * (1 - grow);
  return (
    <group position={[0, y0, 1]}>
      <mesh geometry={geo}>
        <meshBasicMaterial color="#9ab0c8" transparent opacity={0.85} />
      </mesh>
      <mesh geometry={snow} position={[0, 0, 0.1]}>
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
};
const CAM_3: CamKey[] = [
  {f: 0, pos: [-10, 24, 165], look: [0, -36, 0], fov: 50},
  {f: 130, pos: [-16, -34, 118], look: [0, -66, 0], fov: 52, ease: LIN},
  {f: 270, pos: [10, -30, 160], look: [0, -46, 0], fov: 54},
];
const EVE_TOP: V3 = [0, TRENCH_BOTTOM + EVE_H, 1];
export const U3: React.FC = () => {
  const f = useCurrentFrame();
  const grow = sm((f - 136) / 50);
  const c = spec('u3_trench').callouts![0];
  const pt = project(CAM_3, f, EVE_TOP);
  return (
    <AbsoluteFill>
      <Stage bg="#9cc4e8" shadows={false}>
        <CameraRig keys={CAM_3} />
        <SkyDome top="#3a76c8" horizon="#d8e8f4" sunDir={[0.4, 0.5, 0.6]} sunColor="#fff4dc" sunPower={8} radius={450} />
        <hemisphereLight args={['#e8f2ff', '#6a5a48', 1.0]} />
        <directionalLight position={[60, 120, 80]} intensity={1.8} color="#fff2dc" />
        <ambientLight intensity={0.3} />
        <Section />
        {/* もとの海面の線 */}
        <mesh position={[0, 0, 0.5]}>
          <boxGeometry args={[300, 0.5, 0.2]} />
          <meshBasicMaterial color="#7fc8ff" toneMapped={false} />
        </mesh>
        {/* 深さのものさし（2,000mごと） */}
        {Array.from({length: 6}).map((_, i) => (
          <mesh key={i} position={[-38, -i * 20, 1]}>
            <boxGeometry args={[6, 0.5, 0.2]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
        <mesh position={[-38, -55, 1]}>
          <boxGeometry args={[0.4, 110, 0.2]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        {grow > 0 && <Everest grow={grow} />}
        {/* 山頂と海面のすきま（2,000m以上）を示す矢印 */}
        {grow >= 1 && (
          <mesh position={[0, (EVE_TOP[1] + 0) / 2, 1.2]}>
            <boxGeometry args={[0.6, -EVE_TOP[1], 0.2]} />
            <meshBasicMaterial color="#ffb060" toneMapped={false} />
          </mesh>
        )}
      </Stage>
      <CalloutView x={pt.x} y={pt.y} tag={c.tag} text={c.text} from={c.from} to={c.to} dx={c.dx} dy={c.dy} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 4. 2週間：日の光の下に、タイタニック号 ----------
const CAM_4: CamKey[] = [
  {f: 0, pos: [200, 64, 225], look: [0, 6, 0], fov: 40},
  {f: 210, pos: [110, 22, 175], look: [0, 10, 20], fov: 40, ease: LIN},
];
export const U4: React.FC = () => {
  const f = useCurrentFrame();
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 900, 160, 160).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const n = fbm3(x * 0.008, z * 0.008, 3, 4, 4);
      p.setY(i, n * 14 + fbm3(x * 0.05, z * 0.05, 1, 5, 2) * 1.2);
      c.set('#6a6258').lerp(new THREE.Color('#8a8070'), clamp01(n + 0.4));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#b8cce0" shadows={false} fog={['#c8d4e0', 150, 480]}>
        <CameraRig keys={CAM_4} />
        <SkyDome top="#4a7ab8" horizon="#d8e2ea" sunDir={[-0.5, 0.45, 0.5]} sunColor="#fff4dc" sunPower={10} radius={470} />
        <hemisphereLight args={['#e8f0ff', '#5a5040', 1.0]} />
        <directionalLight position={[-120, 120, 120]} intensity={2.0} color="#fff2dc" />
        <ambientLight intensity={0.3} />
        <mesh geometry={ground} position={[0, -2, 0]}>
          <meshStandardMaterial vertexColors roughness={1} />
        </mesh>
        <TitanicBow p={[0, -3, 0]} ry={0.35} />
        {/* まわりに散らばる残骸 */}
        {Array.from({length: 26}).map((_, i) => {
          const r = mulberry32(i + 70);
          return <Box key={i} p={[(r() - 0.5) * 120, -1 + r(), -80 - r() * 60]} s={[1 + r() * 4, 0.6 + r() * 2, 1 + r() * 5]} rot={[r(), r() * 3, r()]} c="#5a3a2a" />;
        })}
        {/* 大きさがわかるよう、船首の前に立つ人 */}
        <Human position={[30 - (f / 30) * 1.2 * 0.5, -1.2, 110 - (f / 30) * 1.2 * 0.85]} rotation={[0, Math.PI + 0.53, 0]} outfit={{shirt: '#e8c040', pants: '#3a4458', skin: '#e3b08e', hair: '#1c1714'}} p={walkPose(((f / 30) * 1.2 / 1.5) * Math.PI * 2, 0.9)} scale={1.0} />
        {/* 風に流される砂ぼこり */}
        {Array.from({length: 90}).map((_, i) => {
          const r = mulberry32(i + 800);
          const x = ((r() * 300 + f * (0.6 + r() * 0.6)) % 300) - 150;
          return (
            <mesh key={i} position={[x, 0.5 + r() * 10, 40 + r() * 140]} scale={0.25 + r() * 0.35}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#c8b8a0" transparent opacity={0.45} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 5. 1か月：雨が降らない。昼は灼熱、夜は凍える（早回し） ----------
const CAM_5: CamKey[] = [
  {f: 0, pos: [0, 3.2, 14], look: [0, 1.6, -2], fov: 50},
  {f: 210, pos: [3, 2.6, 10], look: [0, 1.8, -2], fov: 50},
];
export const U5: React.FC = () => {
  const f = useCurrentFrame();
  // 210フレームで 2日分（太陽が2周）
  const a = (f / 210) * Math.PI * 4 - Math.PI / 2;
  const sun: V3 = [Math.cos(a) * 0.6, Math.sin(a), -0.8];
  const day = clamp01(sun[1] * 3 + 0.4);
  return (
    <AbsoluteFill>
      <Stage bg={mix('#0a0e1c', '#9ac4ec', day)} shadows={false} fog={[mix('#0a0e1c', '#e8d8c0', day), 120, 440]}>
        <CameraRig keys={CAM_5} />
        <SkyDome top={mix('#060914', '#3a7ad0', day)} horizon={mix('#1a2030', '#f0dcc0', day)} sunDir={sun} sunColor="#fff0c8" sunPower={day * 16} radius={450} />
        {day < 0.6 && <Stars radius={420} count={900} />}
        <hemisphereLight args={[mix('#3a4a7a', '#fff0e0', day), '#5a4030', 0.4 + day * 0.8]} />
        <directionalLight position={[sun[0] * 100, Math.max(5, sun[1] * 100), sun[2] * 100]} intensity={0.3 + day * 2.4} color={mix('#8aa0d8', '#fff0d0', day)} />
        <ambientLight intensity={0.2} />
        <CrackedGround />
        {/* 枯れた木 */}
        <group position={[-3.5, 0, -4]}>
          {[
            [0, 0, 0, 0, 3, 0, 0.18],
            [0, 2.2, 0, -1.3, 3.6, 0.3, 0.08],
            [0, 2.6, 0, 1.2, 4.2, -0.2, 0.07],
            [0, 3, 0, 0.3, 4.8, 0.4, 0.06],
          ].map(([x1, y1, z1, x2, y2, z2, r], i) => {
            const a1 = new THREE.Vector3(x1, y1, z1), b1 = new THREE.Vector3(x2, y2, z2);
            const d = b1.clone().sub(a1);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
            return (
              <mesh key={i} position={a1.clone().add(b1).multiplyScalar(0.5)} quaternion={q}>
                <cylinderGeometry args={[r * 0.6, r, d.length(), 6]} />
                <meshStandardMaterial color="#7a5a3a" roughness={1} />
              </mesh>
            );
          })}
        </group>
        {/* 夜は霜が白く光る */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <planeGeometry args={[400, 400]} />
          <meshBasicMaterial color="#d8e8ff" transparent opacity={(1 - day) * 0.22} depthWrite={false} />
        </mesh>
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 6. 1年：酸素をつくっていた植物プランクトンが消える ----------
const CAM_6: CamKey[] = [
  {f: 0, pos: [0, 0, 9], look: [0, 0, -2], fov: 50},
  {f: 210, pos: [0.8, -0.5, 6.5], look: [0, 0, -2], fov: 50},
];
export const U6: React.FC = () => {
  const f = useCurrentFrame();
  const fade = (i: number) => 1 - sm((f - 116 - (i % 17) * 5) / 20);
  const water = 1 - sm((f - 116) / 80);
  return (
    <AbsoluteFill>
      <Stage bg={mix('#1a1410', '#0e3a5a', water)} shadows={false} fog={[mix('#1a1410', '#0e3a5a', water), 4, 18]}>
        <CameraRig keys={CAM_6} />
        <hemisphereLight args={['#9ae0ff', '#0a2030', 0.9]} />
        <directionalLight position={[2, 10, 5]} intensity={1.4} color="#e0fff4" />
        <ambientLight intensity={0.3} />
        <Plankton f={f} alive={fade} />
        {/* 植物プランクトンが出す酸素のあわ */}
        {Array.from({length: 60}).map((_, i) => {
          const r = mulberry32(i + 600);
          const born = Math.floor(r() * 80);
          const y = -6 + (((f + born * 3) * 0.05) % 13);
          const k = fade(i);
          if (k <= 0.05) return null;
          return (
            <mesh key={i} position={[(r() - 0.5) * 8 + Math.sin(f * 0.05 + i) * 0.1, y, -r() * 6]} scale={(0.05 + r() * 0.08) * k}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#e8fbff" transparent opacity={0.6} roughness={0.05} metalness={0.3} />
            </mesh>
          );
        })}
      </Stage>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 7. オチB：宇宙から見た地球。青い星が、茶色の星に ----------
const CAM_7: CamKey[] = [
  {f: 0, pos: [0, 1.2, 13], look: [0, 0.2, 0], fov: 42},
  {f: 270, pos: [2.2, 1.8, 10.5], look: [0, 0.1, 0], fov: 42},
];
export const U7: React.FC = () => {
  const f = useCurrentFrame();
  const k = sm((f - 100) / 90);
  const spin = 2.4 + f * 0.004;
  return (
    <AbsoluteFill>
      <Stage bg="#02030a" shadows={false}>
        <CameraRig keys={CAM_7} />
        <SpaceBackdrop radius={300} />
        <Stars radius={280} count={1800} />
        <ambientLight intensity={0.18} />
        <directionalLight position={[-12, 5, 10]} intensity={2.6} color="#fff6e8" />
        <Earth real radius={3} spin={spin} clouds cloudOpacity={1 - k} />
        <DrySeaShell radius={3} k={k} spin={spin} />
      </Stage>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};
