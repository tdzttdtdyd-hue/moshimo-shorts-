import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {CarModel, CarKind} from '../three/CarModel';
import {Horse, Carriage} from '../three/Horse';
import {Human, walkPose, runPose, pose, Outfit} from '../three/Human';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {Streets, Buildings, Pedestrians, RW} from './City';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const COLORS = ['#f4f4f2', '#1a1a1c', '#c8ccd2', '#2a4a8a', '#b8281e', '#e8e4dc', '#3a3e44', '#6a8aa8', '#d8c8a0'];
const KINDS: CarKind[] = ['sedan', 'kei', 'suv', 'van', 'sedan', 'taxi', 'kei', 'truck', 'suv'];

// 昼の光（太陽の影がはっきり落ちる）
const Daylight: React.FC<{target?: [number, number, number]; size?: number}> = ({target = [0, 0, 0], size = 45}) => {
  const tgt = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...target);
    return o;
  }, [target]);
  return (
    <>
      <SkyDome top="#3f7fcf" horizon="#d8e6f0" sunDir={[0.5, 0.6, 0.4]} radius={380} />
      <hemisphereLight args={['#dceaff', '#8a8070', 0.85]} />
      <ambientLight intensity={0.2} />
      <primitive object={tgt} />
      <directionalLight
        position={[target[0] + 40, 60, target[2] + 30]}
        target={tgt}
        intensity={2.6}
        color="#fff2dc"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-size}
        shadow-camera-right={size}
        shadow-camera-top={size}
        shadow-camera-bottom={-size}
        shadow-camera-far={200}
        shadow-bias={-0.0003}
      />
    </>
  );
};

// 消える光の粒
const Dust: React.FC<{p: [number, number, number]; k: number; seed: number; n?: number; spread?: number; color?: string}> = ({p, k, seed, n = 16, spread = 2.4, color = '#fff0c0'}) => {
  if (k <= 0 || k >= 1) return null;
  return (
    <group position={p}>
      {Array.from({length: n}).map((_, i) => {
        const r = mulberry32(seed * 97 + i);
        return (
          <mesh key={i} position={[(r() - 0.5) * spread * 2, 0.3 + r() * 1.4 + k * (1.5 + r() * 2.5), (r() - 0.5) * spread]} scale={0.06 * Math.sin(k * Math.PI) * (0.5 + r())}>
            <sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- 交差点の車の流れ ----------
type Flow = {axis: 'x' | 'z'; lane: number; dir: 1 | -1; off: number; kind: CarKind; color: string; moving: boolean};
const useFlows = () =>
  useMemo(() => {
    const r = mulberry32(7);
    const a: Flow[] = [];
    // 日本は左側通行：+x へ進む車は z < 0 の車線
    const lanes: {axis: 'x' | 'z'; lane: number; dir: 1 | -1; moving: boolean}[] = [
      {axis: 'x', lane: -RW * 0.125, dir: 1, moving: true},
      {axis: 'x', lane: -RW * 0.375, dir: 1, moving: true},
      {axis: 'x', lane: RW * 0.125, dir: -1, moving: true},
      {axis: 'x', lane: RW * 0.375, dir: -1, moving: true},
      {axis: 'z', lane: RW * 0.125, dir: 1, moving: false},
      {axis: 'z', lane: RW * 0.375, dir: 1, moving: false},
      {axis: 'z', lane: -RW * 0.125, dir: -1, moving: false},
      {axis: 'z', lane: -RW * 0.375, dir: -1, moving: false},
    ];
    let i = 0;
    for (const l of lanes) {
      for (let k = 0; k < (l.moving ? 9 : 6); k++) {
        a.push({...l, off: l.moving ? k * 13 + r() * 5 : RW / 2 + 5 + k * 6.6, kind: KINDS[(i * 5 + k) % KINDS.length], color: COLORS[(i * 3 + k * 7) % COLORS.length]});
        i++;
      }
    }
    return a;
  }, []);

const Traffic: React.FC<{f: number; vanishAt?: number; flows: Flow[]}> = ({f, vanishAt, flows}) => (
  <>
    {flows.map((c, i) => {
      const v = 9; // m/s
      let s: number;
      if (c.moving) {
        const span = 120;
        s = (((c.off + (v * f) / 30) % span) + span) % span - span / 2;
      } else s = -c.off; // 赤信号で止まって並ぶ
      const along = c.dir * s;
      const pos: [number, number, number] = c.axis === 'x' ? [along, 0, c.lane] : [c.lane, 0, along];
      const ry = c.axis === 'x' ? (c.dir > 0 ? 0 : Math.PI) : c.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      const k = vanishAt === undefined ? 0 : sm((f - vanishAt - (i % 9) * 2) / 16);
      if (k >= 1) return null;
      return (
        <group key={i}>
          <CarModel kind={c.kind} color={c.color} position={pos} rotation={[0, ry, 0]} scale={[1, 1 - k * 0.9, 1] as unknown as number} spin={c.moving ? -(v * f) / 30 / 0.32 : 0} glow={Math.sin(k * Math.PI) * 2.5} />
          <Dust p={pos} k={k} seed={i} />
        </group>
      );
    })}
  </>
);

export const IntersectionShot: React.FC<{d: number; keys: (d: number) => CamKey[]; vanishAt?: number; gone?: boolean; peds?: number; pedsOnRoad?: number; green?: boolean}> = ({d, keys, vanishAt, gone = false, peds = 30, pedsOnRoad = 0, green = true}) => {
  const f = useCurrentFrame();
  const flows = useFlows();
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 80, 260]}>
        <CameraRig keys={keys(d)} />
        <Daylight />
        <Streets green={green} />
        <Buildings />
        {!gone && <Traffic f={f} vanishAt={vanishAt} flows={flows} />}
        <Pedestrians f={f} n={peds} />
        {pedsOnRoad > 0 && <Pedestrians f={f} n={pedsOnRoad} onRoad seed={9} />}
        {gone && <Wonder f={f} />}
      </Stage>
    </AbsoluteFill>
  );
};

// 車が消えた交差点のまん中で、立ち止まってきょろきょろする人たち
const Wonder: React.FC<{f: number}> = ({f}) => {
  const list = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: 9}).map((_, i) => ({x: (r() - 0.5) * 10, z: (r() - 0.5) * 10, ry: r() * 6, o: [{shirt: '#2a2c34', pants: '#2a2c34'}, {shirt: '#e8eef5', pants: '#2f3e5c'}, {shirt: '#c94f4f', pants: '#3b3b44'}][i % 3] as Outfit}));
  }, []);
  return (
    <>
      {list.map((w, i) => (
        <Human key={i} position={[w.x, 0.02, w.z]} rotation={[0, w.ry + Math.sin(f * 0.03 + i) * 0.8, 0]} outfit={w.o} p={pose({head: -0.1, lSh: [0.2, 0.25], rSh: [i % 2 ? 1.3 : 0.2, 0.2], rEl: i % 2 ? 0.3 : 0.2})} />
      ))}
    </>
  );
};

// ---------- 高架の高速道路：車が消えて歩行者天国 ----------
export const HighwayShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const Y = 12;
  const keys: CamKey[] = [
    {f: 0, pos: [-14, Y + 1.7, 2.5], look: [20, Y + 1.5, -1], fov: 52},
    {f: d, pos: [-7, Y + 1.9, 3.0], look: [24, Y + 1.4, -1], fov: 50, ease: LIN},
  ];
  const concrete = canvasTex('hwconcrete', 256, 256, (g) => {
    g.fillStyle = '#b8b6b0';
    g.fillRect(0, 0, 256, 256);
    const r = mulberry32(2);
    for (let i = 0; i < 3000; i++) {
      const c = 160 + r() * 40;
      g.fillStyle = `rgba(${c},${c},${c - 4},0.5)`;
      g.fillRect(r() * 256, r() * 256, 2, 2);
    }
    g.fillStyle = 'rgba(90,90,90,0.25)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 256);
  }, [4, 1]);
  const sign = canvasTex('hwsign', 512, 192, (g) => {
    g.fillStyle = '#1e6a3a';
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = '#f4f4f0';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 496, 176);
    g.fillStyle = '#f4f4f0';
    g.font = "900 64px 'Noto Sans JP', sans-serif";
    g.textAlign = 'center';
    g.fillText('出口  EXIT', 256, 90);
    g.font = "700 40px 'Noto Sans JP', sans-serif";
    g.fillText('都心環状線  1km', 256, 150);
  });
  const people = useMemo(() => {
    const r = mulberry32(12);
    return Array.from({length: 30}).map((_, i) => ({lane: -4.5 + r() * 9, z0: r() * 50, dir: (r() < 0.6 ? 1 : -1) as 1 | -1, sp: 0.9 + r() * 0.6, run: i % 7 === 3, kid: i % 5 === 2, o: [{shirt: '#e8eef5', pants: '#2f3e5c'}, {shirt: '#f2c14e', pants: '#30343f'}, {shirt: '#4f7fc9', pants: '#c8b79a'}, {shirt: '#c94f4f', pants: '#3b3b44'}, {shirt: '#5aa36e', pants: '#4a3f35'}][i % 5] as Outfit}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 70, 240]}>
        <CameraRig keys={keys} />
        <Daylight target={[20, Y, 0]} size={40} />
        <Streets />
        <Buildings seed={5} />
        {/* 高架の道路：床・橋脚・防音壁・照明 */}
        <mesh position={[40, Y - 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[200, 1.2, 12]} />
          <meshStandardMaterial map={concrete} roughness={0.9} />
        </mesh>
        <mesh position={[40, Y + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 11]} />
          <meshStandardMaterial color="#4a4c50" roughness={0.85} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[40, Y + 0.02, s * 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[200, 0.15]} />
            <meshStandardMaterial color="#eeece4" />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={`w${s}`}>
            <mesh position={[40, Y + 0.6, s * 5.8]} castShadow receiveShadow>
              <boxGeometry args={[200, 1.2, 0.4]} />
              <meshStandardMaterial map={concrete} roughness={0.9} />
            </mesh>
            <mesh position={[40, Y + 2.2, s * 5.85]}>
              <boxGeometry args={[200, 2.0, 0.05]} />
              <meshPhysicalMaterial color="#c8dce8" roughness={0.05} transparent opacity={0.3} />
            </mesh>
            {Array.from({length: 40}).map((_, i) => (
              <mesh key={i} position={[-60 + i * 5, Y + 2.2, s * 5.85]} castShadow>
                <boxGeometry args={[0.12, 2.0, 0.12]} />
                <meshStandardMaterial color="#8a8c90" metalness={0.5} />
              </mesh>
            ))}
          </group>
        ))}
        {Array.from({length: 12}).map((_, i) => (
          <group key={`p${i}`} position={[-40 + i * 18, 0, 0]}>
            <mesh position={[0, (Y - 1.2) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.2, Y - 1.2, 2.2]} />
              <meshStandardMaterial map={concrete} roughness={0.9} />
            </mesh>
            <mesh position={[0, Y - 1.6, 0]} castShadow>
              <boxGeometry args={[2.6, 1.0, 11]} />
              <meshStandardMaterial map={concrete} roughness={0.9} />
            </mesh>
          </group>
        ))}
        {Array.from({length: 10}).map((_, i) => (
          <group key={`l${i}`} position={[-20 + i * 16, Y, -5.4]}>
            <mesh position={[0, 4, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.1, 8, 8]} />
              <meshStandardMaterial color="#9a9ca0" metalness={0.5} />
            </mesh>
            <mesh position={[0, 8, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 2.4, 6]} />
              <meshStandardMaterial color="#9a9ca0" metalness={0.5} />
            </mesh>
            <mesh position={[0, 7.9, 2.4]}>
              <boxGeometry args={[0.3, 0.15, 0.7]} />
              <meshStandardMaterial color="#e8e8e0" />
            </mesh>
          </group>
        ))}
        {/* 案内標識 */}
        <group position={[44, Y, 0]}>
          {[-5.5, 5.5].map((z) => (
            <mesh key={z} position={[0, 3.5, z]} castShadow>
              <boxGeometry args={[0.3, 7, 0.3]} />
              <meshStandardMaterial color="#8a8c90" metalness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 7, 0]} castShadow>
            <boxGeometry args={[0.3, 0.4, 11.4]} />
            <meshStandardMaterial color="#8a8c90" metalness={0.5} />
          </mesh>
          <mesh position={[-0.2, 5.9, -2.2]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[5.4, 2.0]} />
            <meshStandardMaterial map={sign} roughness={0.5} />
          </mesh>
        </group>
        {/* 歩く人・走る子ども・すわって休む家族 */}
        {people.map((p, i) => {
          const dist = (p.sp * (p.run ? 2.4 : 1) * f) / 30;
          let x = p.z0 + p.dir * dist;
          x = ((x % 50) + 50) % 50 - 6;
          const ph = (dist / 1.5) * Math.PI * 2;
          return <Human key={i} position={[x, Y, p.lane]} rotation={[0, p.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} scale={p.kid ? 0.7 : 1} outfit={p.o} p={p.run ? runPose(ph) : walkPose(ph)} />;
        })}
        {[0, 1, 2].map((i) => (
          <Human key={`s${i}`} position={[18 + i * 0.9, Y, -3.6]} rotation={[0, 0.4, 0]} scale={i === 2 ? 0.7 : 1} outfit={[{shirt: '#f2c14e', pants: '#30343f'}, {shirt: '#e8eef5', pants: '#2f3e5c'}, {shirt: '#c94f4f', pants: '#3b3b44'}][i] as Outfit} p={pose({lHip: [1.5, 0.2], rHip: [1.5, 0.2], lKn: -1.5, rKn: -1.5, spine: 0.1, lSh: [0.5, 0.2], rSh: [0.6, 0.2], lEl: 0.6, rEl: 0.6})} />
        ))}
        <mesh position={[18.9, Y + 0.01, -3.2]} rotation={[-Math.PI / 2, 0, 0.2]} receiveShadow>
          <planeGeometry args={[3, 2]} />
          <meshStandardMaterial color="#3a7ac8" roughness={0.9} />
        </mesh>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 宅配のトラックが消えて、荷物が道に落ちる ----------
export const TruckShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-8, 2.2, 9], look: [4, 1.6, -3], fov: 52},
    {f: d, pos: [-6, 2.6, 8], look: [2, 0.8, -3.2], fov: 50, ease: LIN},
  ];
  const v = 6;
  const tf = Math.min(f, vanishAt);
  const tx = -16 + (v * tf) / 30;
  const k = sm((f - vanishAt) / 14);
  const label = <mesh><planeGeometry args={[2.6, 1.0]} /><meshStandardMaterial map={canvasTex('trucklabel', 512, 192, (g) => {
    g.fillStyle = '#eef0f0';
    g.fillRect(0, 0, 512, 192);
    g.fillStyle = '#1e6ac8';
    g.font = "900 96px 'Noto Sans JP', sans-serif";
    g.textAlign = 'center';
    g.fillText('宅配便', 256, 120);
  })} /></mesh>;
  // 荷物：トラックの荷台から落ちて、はねて、止まる（重力 9.8）
  const boxes = useMemo(() => {
    const r = mulberry32(3);
    return Array.from({length: 18}).map(() => ({dx: -2.4 + r() * 3.2, dz: -0.8 + r() * 1.6, y0: 0.7 + r() * 1.8, vx: 1.5 + r() * 2.5, vz: (r() - 0.5) * 2, s: 0.35 + r() * 0.3, rs: (r() - 0.5) * 6}));
  }, []);
  const t = Math.max(0, (f - vanishAt - 4) / 30);
  const cardboard = canvasTex('cardboard', 128, 128, (g) => {
    g.fillStyle = '#c89a5a';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#a87a3a';
    g.fillRect(0, 56, 128, 16);
    g.fillStyle = '#f4f0e8';
    g.fillRect(20, 20, 40, 24);
  });
  const tz = -RW * 0.125;
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 80, 260]}>
        <CameraRig keys={keys} />
        <Daylight target={[0, 0, -3]} size={30} />
        <Streets />
        <Buildings seed={3} />
        <Pedestrians f={f} n={14} seed={6} />
        {k < 1 && (
          <group>
            <CarModel kind="truck" color="#f4f4f2" position={[tx, 0, tz]} scale={[1, 1 - k * 0.9, 1] as unknown as number} spin={-(v * tf) / 30 / 0.38} glow={Math.sin(k * Math.PI) * 2.5} label={label} />
            <Dust p={[tx, 0, tz]} k={k} seed={3} n={30} spread={3.5} />
          </group>
        )}
        {f >= vanishAt &&
          boxes.map((b, i) => {
            const vx0 = (v * 0.7) / 1 + b.vx * 0.2;
            let y = b.y0 - 4.9 * t * t;
            let tt = t;
            let bounce = 0;
            if (y < b.s / 2) {
              const tl = Math.sqrt((b.y0 - b.s / 2) / 4.9);
              const vy = 9.8 * tl * 0.3;
              const t2 = t - tl;
              y = Math.max(b.s / 2, b.s / 2 + vy * t2 - 4.9 * t2 * t2);
              tt = tl + Math.min(t2, 0.5);
              bounce = 1;
            }
            const x = tx + b.dx + vx0 * Math.min(tt, 0.8) * 0.6;
            const z = tz + b.dz + b.vz * Math.min(tt, 0.8) * 0.4;
            const rot = b.rs * Math.min(tt, 0.7) * (bounce ? 1 : 1);
            return (
              <mesh key={i} position={[x, y, z]} rotation={[rot * 0.3, rot, rot * 0.2]} castShadow receiveShadow>
                <boxGeometry args={[b.s * 1.3, b.s, b.s]} />
                <meshStandardMaterial map={cardboard} roughness={0.9} />
              </mesh>
            );
          })}
        {/* 運転手：座ったまま道に落ちる */}
        {f >= vanishAt && (
          <Human position={[tx + 1.6, Math.max(0, 1.2 - 4.9 * t * t) - 0.45, tz + 0.5]} rotation={[0, Math.PI / 2, 0]} outfit={{shirt: '#3a5a8a', pants: '#2a3040', hair: '#1a1410'}} p={pose({lHip: [1.5, 0.2], rHip: [1.5, 0.2], lKn: -1.4, rKn: -1.4, lSh: [1.0 + Math.min(1, t) * 0.6, 0.3], rSh: [1.0 + Math.min(1, t) * 0.6, 0.3], lEl: 0.4, rEl: 0.4})} />
        )}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 救急隊が担架を持って走る ----------
export const StretcherShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const sp = 3.2;
  const x = -24 + (sp * f) / 30;
  const keys: CamKey[] = [
    {f: 0, pos: [x + 1.2, 1.8, 7.6], look: [x - 0.2, 1.0, -1.5], fov: 54},
    {f: d, pos: [x + 1.2, 1.8, 7.6], look: [x - 0.2, 1.0, -1.5], fov: 54, ease: LIN},
  ];
  const ph = ((sp * f) / 30 / 2.2) * Math.PI * 2;
  const crew: Outfit = {shirt: '#e8ecf0', pants: '#2a3a5a', hair: '#1a1410', shoes: '#1a1a1c'};
  const carry = (p: ReturnType<typeof runPose>) => ({...p, lSh: [0.35, 0.12] as [number, number], rSh: [0.35, 0.12] as [number, number], lEl: 0.15, rEl: 0.15, spine: 0.15});
  const bob = Math.abs(Math.sin(ph)) * 0.05;
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 80, 260]}>
        <CameraRig keys={keys} />
        <Daylight target={[x, 0, 0]} size={25} />
        <Streets noMarks={false} />
        <Buildings seed={8} />
        <Pedestrians f={f} n={12} seed={11} />
        <group position={[x, 0, -1.5]}>
          <Human position={[1.6, 0, 0]} rotation={[0, Math.PI / 2, 0]} outfit={crew} p={carry(runPose(ph))} />
          <Human position={[-1.6, 0, 0]} rotation={[0, Math.PI / 2, 0]} outfit={crew} p={carry(runPose(ph + Math.PI))} />
          {/* オレンジのベスト */}
          {[1.6, -1.6].map((px) => (
            <mesh key={px} position={[px, 1.25, 0]} scale={[0.82, 1, 0.56]}>
              <cylinderGeometry args={[0.21, 0.17, 0.4, 16]} />
              <meshStandardMaterial color="#f07020" roughness={0.6} />
            </mesh>
          ))}
          {/* 担架と、横たわる人 */}
          <group position={[0, 0.78 + bob, 0]}>
            <mesh castShadow>
              <boxGeometry args={[2.1, 0.06, 0.6]} />
              <meshStandardMaterial color="#d8dce0" metalness={0.5} roughness={0.4} />
            </mesh>
            {[-0.32, 0.32].map((z) => (
              <mesh key={z} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.025, 0.025, 3.2, 8]} />
                <meshStandardMaterial color="#c8ccd0" metalness={0.8} roughness={0.3} />
              </mesh>
            ))}
            <mesh position={[0.06, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.55]} castShadow>
              <capsuleGeometry args={[0.24, 1.25, 6, 12]} />
              <meshStandardMaterial color="#f4f4f6" roughness={0.9} />
            </mesh>
            <mesh position={[-0.92, 0.14, 0]}>
              <sphereGeometry args={[0.11, 14, 12]} />
              <meshStandardMaterial color="#e9b99a" />
            </mesh>
          </group>
        </group>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- オチ：街に馬が戻ってくる ----------
export const HorseShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-4, 1.7, 4.5], look: [-16, 1.8, -2], fov: 50},
    {f: Math.round(d * 0.5), pos: [-2, 3.5, 7], look: [-16, 1.6, -2], fov: 52, ease: LIN},
    {f: d, pos: [4, 13, 18], look: [-16, 1.0, -2], fov: 52},
  ];
  // 馬車の渋滞（+x へ向かう車線に並ぶ。先頭は赤信号で止まる）、ときどき少し進む
  const creep = (i: number) => Math.max(0, Math.sin((f - i * 9) * 0.05)) * 0.25;
  const jam = useMemo(() => Array.from({length: 7}).map((_, i) => ({x: -RW / 2 - 6 - i * 7.2, z: -RW * 0.18 - (i % 2) * 0.6, c: ['#2a1e1a', '#3a2a1e', '#1a1a2a', '#4a2a22'][i % 4], horse: ['#7a4a2a', '#3a2a22', '#a87a4a', '#f0ece4', '#5a3a22'][i % 5]})), []);
  const other = useMemo(() => Array.from({length: 5}).map((_, i) => ({x: RW / 2 + 6 + i * 7.5, z: RW * 0.2, horse: ['#5a3a22', '#a87a4a', '#3a2a22'][i % 3]})), []);
  // 馬に乗った人（車線の間を進む）
  const riders = [0, 1, 2].map((i) => {
    const x = -40 + ((f * 0.06 + i * 14) % 60);
    return {x, z: -RW * 0.4 + i * 0.4, ph: f * 0.12 + i, c: ['#7a4a2a', '#3a2a22', '#f0ece4'][i]};
  });
  const dung = useMemo(() => {
    const r = mulberry32(21);
    return Array.from({length: 26}).map(() => ({x: -40 + r() * 70, z: (r() - 0.5) * RW * 0.9, s: 0.12 + r() * 0.12}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 80, 260]}>
        <CameraRig keys={keys} />
        <Daylight target={[-8, 0, 0]} size={40} />
        <Streets green={false} />
        <Buildings />
        <Pedestrians f={f} n={30} seed={4} />
        {jam.map((c, i) => {
          const x = c.x + creep(i);
          const ph = creep(i) > 0.05 ? f * 0.15 : 0;
          return (
            <group key={i}>
              <Carriage position={[x, 0, c.z]} color={c.c} spin={x} />
              <Horse position={[x + 3.4, 0, c.z]} color={c.horse} ph={ph} amp={creep(i) > 0.05 ? 0.6 : 0} head={Math.sin(f * 0.04 + i) * 0.1} />
              {/* 御者（シルクハット） */}
              <Human position={[x + 1.15, 1.0, c.z]} rotation={[0, Math.PI / 2, 0]} outfit={{shirt: '#1a1a1e', pants: '#2a2a30'}} p={pose({lHip: [1.4, 0.1], rHip: [1.4, 0.1], lKn: -1.3, rKn: -1.3, lSh: [0.9, 0.1], rSh: [0.9, 0.1], lEl: 0.6, rEl: 0.6})} />
              <mesh position={[x + 1.15, 2.93, c.z]} castShadow>
                <cylinderGeometry args={[0.11, 0.11, 0.22, 16]} />
                <meshStandardMaterial color="#141416" />
              </mesh>
              <mesh position={[x + 1.15, 2.83, c.z]}>
                <cylinderGeometry args={[0.18, 0.18, 0.02, 16]} />
                <meshStandardMaterial color="#141416" />
              </mesh>
            </group>
          );
        })}
        {other.map((c, i) => (
          <Horse key={`o${i}`} position={[c.x, 0, c.z]} rotation={[0, Math.PI, 0]} color={c.horse} ph={f * 0.15 + i} amp={0.6} />
        ))}
        {riders.map((r, i) => (
          <group key={`r${i}`}>
            <Horse position={[r.x, 0, r.z]} color={r.c} ph={r.ph} amp={0.8} />
            <Human position={[r.x - 0.05, 0.95, r.z]} rotation={[0, Math.PI / 2, 0]} outfit={{shirt: ['#4f7fc9', '#c94f4f', '#e8eef5'][i], pants: '#2a2c34'}} p={pose({lHip: [1.2, 0.5], rHip: [1.2, 0.5], lKn: -1.2, rKn: -1.2, lSh: [0.8, 0.1], rSh: [0.8, 0.1], lEl: 0.7, rEl: 0.7})} />
          </group>
        ))}
        {/* 道に落ちた馬のフン */}
        {dung.map((p, i) => (
          <mesh key={`d${i}`} position={[p.x, p.s * 0.4, p.z]} scale={[p.s, p.s * 0.6, p.s]} castShadow>
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#5a4226" roughness={0.9} />
          </mesh>
        ))}
        {/* ほうきで掃除する人 */}
        <Human position={[-12, 0, -RW * 0.45]} rotation={[0, 0.6, 0]} outfit={{shirt: '#f4f4f0', pants: '#3a3a40'}} p={pose({spine: 0.35, lSh: [1.0 + Math.sin(f * 0.2) * 0.3, 0.1], rSh: [0.8 + Math.sin(f * 0.2) * 0.3, 0.1], lEl: 0.3, rEl: 0.5})} rHand={<mesh position={[0, -0.6, 0]}><cylinderGeometry args={[0.02, 0.02, 1.5, 6]} /><meshStandardMaterial color="#a8804a" /></mesh>} />
      </Stage>
    </AbsoluteFill>
  );
};
