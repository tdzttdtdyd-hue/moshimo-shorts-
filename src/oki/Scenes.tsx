import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {StageSize} from '../three/StageSize';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {project} from '../lib/project';
import {mulberry32} from '../lib/rand';
import {EarthView, SurfaceRing, camMove, camOver, SPIN_JP} from '../hokkaido/EarthShots';
import {surf} from '../hokkaido/HkEarth';
import {ShelfShot} from '../hokkaido/Land';
import {AirportShot, BaseShot} from '../hokkaido/Scenes2';
import {OkiIslands} from './Islands';
import {SCENES} from './script';
import {SANS} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const dur = (id: string) => SCENES.find((s) => s.id === id)!.duration;
const Tall: React.FC<{children: React.ReactNode; fov?: number}> = ({children, fov = 1.45}) => (
  <StageSize.Provider value={{w: 1080, h: 1920, fovScale: fov}}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </StageSize.Provider>
);
const Push: React.FC<{d: number; to?: number; origin?: string; children: React.ReactNode}> = ({d, to = 1.22, origin = '50% 45%', children}) => {
  const f = useCurrentFrame();
  const z = 1 + (to - 1) * (f / d);
  return <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: origin}}>{children}</AbsoluteFill>;
};

const E = {
  a: camOver(126.6, 27.4, 0.55, 6, 40),
  b: camOver(126.8, 27.1, 0.45, 5, 40),
  c: camOver(128, 30.5, 0.9, 7, 40),
  d: camOver(129, 31.5, 1.15, 7, 40),
  w0: camOver(123.6, 26.2, 0.2, 4, 40),
  w1: camOver(123.3, 25.6, 0.14, 3, 40),
  r0: camOver(128.4, 27.4, 0.2, 3, 40),
  r1: camOver(127.6, 26.5, 0.12, 2, 40),
};
const ok = {set: 'oki' as const, clouds: 0.15};

// 冒頭：南の島々が赤く光り（1コマ目から）、光の輪の中で消える
export const S0: React.FC = () => (
  <Tall fov={1}>
    <EarthView
      d={dur('s0_cold')}
      keys={camMove(E.a, E.b)}
      look={() => ok}
      dim={0.25}
      extra={(f, spin) => (
        <>
          <OkiIslands spin={spin} flash={1 - sm((f - 30) / 20)} gone={sm((f - 22) / 40)} ex={2.2} />
          {[0, 1].map((i) => {
            const t = ((f + i * 22) % 44) / 44;
            return <SurfaceRing key={i} lon={126.6} lat={25.7} radiusDeg={1.5 + t * 3.5} spin={spin} color="#ff5a40" opacity={(1 - t) * 0.8 * (1 - sm((f - 40) / 20))} width={0.0022} />;
          })}
        </>
      )}
    />
  </Tall>
);
// 消えたあと：九州の南に、もう何もない
export const S1: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s1_gone')} keys={camMove(E.c, E.d)} look={() => ({...ok, gone: 1, clouds: 0.25})} dim={0.25} />
  </Tall>
);
// 最西端：与那国島に旗 → 島が消えて、旗に×
export const S2: React.FC = () => {
  const f = useCurrentFrame();
  const d = dur('s2_west');
  const keys = camMove(E.w0, E.w1)(d);
  const p = project(keys, f, surf(122.99, 24.46, SPIN_JP, 1.002), 1080, 1920);
  const g = sm((f - 70) / 40);
  const tag = sm((f - 6) / 14);
  return (
    <Tall fov={1}>
      <EarthView d={d} keys={() => keys} look={() => ({...ok, gone: 1})} dim={0.25} extra={(ff, spin) => <OkiIslands spin={spin} gone={g} ex={1.3} />} />
      {tag > 0 && (
        <div style={{position: 'absolute', left: p.x, top: p.y, opacity: tag}}>
          <div style={{position: 'absolute', left: -12, top: -12, width: 24, height: 24, borderRadius: 12, background: g > 0.5 ? '#ff4a3a' : '#ffffff', boxShadow: '0 0 18px rgba(255,255,255,0.8)'}} />
          <div style={{position: 'absolute', left: -3, bottom: 12, width: 6, height: 150 * tag, background: '#fff'}} />
          <div data-telop="tag" style={{position: 'absolute', left: -130, bottom: 160 * tag + 4, width: 300, textAlign: 'center', background: 'rgba(10,14,24,0.82)', border: '2px solid rgba(255,255,255,0.6)', borderRadius: 14, padding: '10px 0 12px', fontFamily: SANS, color: '#fff'}}>
            <div style={{fontSize: 26, fontWeight: 700, color: '#ffd27a'}}>日本の最西端</div>
            <div style={{fontSize: 44, fontWeight: 900, position: 'relative', display: 'inline-block'}}>
              与那国島
              <div style={{position: 'absolute', left: -6, top: '54%', height: 6, width: `${sm((f - 100) / 16) * 110}%`, background: '#ff4a3a', borderRadius: 3}} />
            </div>
          </div>
        </div>
      )}
    </Tall>
  );
};

// ---------- パイナップル畑（手前）と、さとうきび畑（奥） ----------
const Pine: React.FC<{p: [number, number, number]; s: number; ry: number}> = ({p, s, ry}) => (
  <group position={p} scale={s} rotation={[0, ry, 0]}>
    {Array.from({length: 9}).map((_, i) => {
      const a = (i / 9) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.32, 0.32, Math.sin(a) * 0.32]} rotation={[Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]}>
          <coneGeometry args={[0.07, 0.9, 4]} />
          <meshStandardMaterial color={i % 2 ? '#4f7a3a' : '#5f8a44'} roughness={0.8} />
        </mesh>
      );
    })}
    <mesh position={[0, 0.62, 0]} scale={[0.2, 0.28, 0.2]}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial color="#d89a3a" roughness={0.6} />
    </mesh>
    {Array.from({length: 6}).map((_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.05, 1.0, Math.sin(a) * 0.05]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]}>
          <coneGeometry args={[0.04, 0.35, 4]} />
          <meshStandardMaterial color="#6a9a48" />
        </mesh>
      );
    })}
  </group>
);
export const PineShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-3, 2.6, 9], look: [0, 0.8, -2], fov: 44},
    {f: d, pos: [2.5, 2.0, 5.5], look: [0, 0.8, -3], fov: 40, ease: LIN},
  ];
  const pines = useMemo(() => {
    const r = mulberry32(5);
    const a: {p: [number, number, number]; s: number; ry: number}[] = [];
    for (let row = 0; row < 6; row++) for (let i = 0; i < 9; i++) a.push({p: [(i - 4) * 1.4 + (row % 2) * 0.7, 0, 4 - row * 1.5], s: 0.9 + r() * 0.25, ry: r() * 6});
    return a;
  }, []);
  const canes = useMemo(() => {
    const r = mulberry32(9);
    return Array.from({length: 140}).map((_, i) => ({x: -16 + (i % 35) * 0.95 + r() * 0.3, z: -7 - Math.floor(i / 35) * 0.9 - r() * 0.3, h: 3 + r() * 1.2, lean: (r() - 0.5) * 0.15, ph: r() * 6}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#8ec8f0" shadows={false} fog={['#bfe0f4', 20, 70]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#dff2ff', '#8a5a3a', 1.1]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 10, 4]} intensity={2.3} color="#fff4e0" />
        {/* 赤土 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]}>
          <planeGeometry args={[80, 60]} />
          <meshStandardMaterial color="#a8573a" roughness={1} />
        </mesh>
        {/* 遠くの海 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -40]}>
          <planeGeometry args={[200, 40]} />
          <meshStandardMaterial color="#2fa8c8" roughness={0.3} />
        </mesh>
        {pines.map((p, i) => (
          <Pine key={i} {...p} />
        ))}
        {canes.map((c, i) => {
          const sway = Math.sin(f * 0.05 + c.ph) * 0.05;
          return (
            <group key={i} position={[c.x, 0, c.z]} rotation={[0, 0, c.lean + sway]}>
              <mesh position={[0, c.h / 2, 0]}>
                <cylinderGeometry args={[0.04, 0.05, c.h, 5]} />
                <meshStandardMaterial color="#8aa850" />
              </mesh>
              {[0, 1, 2].map((k) => (
                <mesh key={k} position={[0, c.h - 0.3 - k * 0.35, 0]} rotation={[0, k * 2.1, 1.0]}>
                  <coneGeometry args={[0.05, 1.3, 3]} />
                  <meshStandardMaterial color="#5f9040" />
                </mesh>
              ))}
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export const S3: React.FC = () => <Tall><PineShot d={dur('s3_pine')} /></Tall>;
export const S4: React.FC = () => (
  <Tall>
    <Push d={dur('s4_shelf')}>
      <ShelfShot d={dur('s4_shelf')} kind="mix" empty={[0.05, 0.75]} />
    </Push>
  </Tall>
);
export const S5: React.FC = () => <Tall><AirportShot d={dur('s5_airport')} /></Tall>;
// サンゴ礁：本島のまわりの浅い海ごと消える
export const S6: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s6_reef')} keys={camMove(E.r0, E.r1)} look={(f) => ({...ok, gone: 1, clouds: 0.25, cloudShift: -f * 0.0002})} dim={0.2} extra={(f, spin) => <OkiIslands spin={spin} gone={sm((f - 60) / 110)} ex={1} reef={1.6} />} />
  </Tall>
);
export const S7: React.FC = () => (
  <Tall>
    <Push d={dur('s7_base')} to={1.3}>
      <BaseShot d={dur('s7_base')} vanishAt={40} />
    </Push>
  </Tall>
);

// ---------- オチ：テレビの天気予報 ----------
const Icon: React.FC<{kind: 'sun' | 'cloud' | 'rain'; size?: number}> = ({kind, size = 64}) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    {kind === 'sun' && (
      <>
        {Array.from({length: 8}).map((_, i) => (
          <rect key={i} x={30} y={2} width={4} height={12} rx={2} fill="#ffb020" transform={`rotate(${i * 45} 32 32)`} />
        ))}
        <circle cx={32} cy={32} r={15} fill="#ff8a1a" />
      </>
    )}
    {kind !== 'sun' && (
      <>
        <ellipse cx={26} cy={30} rx={16} ry={12} fill="#c8ced8" />
        <ellipse cx={40} cy={32} rx={15} ry={11} fill="#b4bcc8" />
        <rect x={12} y={30} width={42} height={12} rx={6} fill="#b4bcc8" />
      </>
    )}
    {kind === 'rain' && [18, 30, 42].map((x) => <rect key={x} x={x} y={46} width={4} height={12} rx={2} fill="#3a8ae8" />)}
  </svg>
);
const CITIES: {name: string; lon: number; lat: number; k: 'sun' | 'cloud' | 'rain'; hi: number; lo: number}[] = [
  {name: '札幌', lon: 141.35, lat: 43.06, k: 'cloud', hi: 9, lo: 2},
  {name: '仙台', lon: 140.87, lat: 38.27, k: 'sun', hi: 14, lo: 6},
  {name: '東京', lon: 139.69, lat: 35.69, k: 'sun', hi: 17, lo: 9},
  {name: '大阪', lon: 135.5, lat: 34.69, k: 'sun', hi: 17, lo: 10},
  {name: '福岡', lon: 130.4, lat: 33.59, k: 'cloud', hi: 17, lo: 11},
];
export const S8: React.FC = () => {
  const f = useCurrentFrame();
  const d = dur('s8_end');
  const keys = camMove(camOver(136.2, 33.6, 0.9, 3, 40), camOver(135.6, 33.2, 0.78, 3, 40))(d);
  // 左下の枠に寄っていく
  const z = 1 + 0.8 * sm((f - 120) / 70) + 0.0015 * Math.max(0, f - 190);
  const hl = f > 60 && f < 126 ? 0.5 + 0.5 * Math.abs(Math.sin((f - 60) * 0.12)) : 0;
  const BOX = {x: 34, y: 1000, w: 220, h: 220};
  return (
    <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: `${BOX.x + BOX.w / 2}px ${BOX.y + BOX.h / 2}px`}}>
      <Tall fov={1}>
        <EarthView d={d} keys={() => keys} look={() => ({...ok, gone: 1, clouds: 0})} dim={0.15} />
      </Tall>
      {/* 見出し */}
      <div style={{position: 'absolute', left: 70, top: 300, padding: '10px 28px', background: 'linear-gradient(90deg,#1858b8,#2a7ae0)', borderRadius: 10, fontFamily: SANS, fontWeight: 900, fontSize: 44, color: '#fff', boxShadow: '0 6px 20px rgba(0,0,0,0.35)'}}>あすの天気</div>
      {CITIES.map((c, i) => {
        const p = project(keys, f, surf(c.lon, c.lat, SPIN_JP, 1.002), 1080, 1920);
        const k = sm((f - 4 - i * 3) / 10) * (1 - sm((f - 116) / 20));
        if (k <= 0.001) return null;
        return (
          <div key={c.name} data-telop="wx" style={{position: 'absolute', left: p.x - 80, top: p.y - 62, width: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: k, transform: `scale(${0.8 + 0.2 * k})`, fontFamily: SANS}}>
            <Icon kind={c.k} size={78} />
            <div style={{background: 'rgba(255,255,255,0.92)', borderRadius: 8, padding: '0 10px', fontSize: 30, fontWeight: 900, color: '#222', whiteSpace: 'nowrap'}}>
              {c.name} <span style={{color: '#e0402e'}}>{c.hi}</span>/<span style={{color: '#2a6ad8'}}>{c.lo}</span>
            </div>
          </div>
        );
      })}
      {/* 左下：いつもの沖縄の枠。中は海だけ */}
      <div style={{position: 'absolute', left: BOX.x, top: BOX.y, width: BOX.w, height: BOX.h, borderRadius: 6, overflow: 'hidden', border: `4px solid rgba(255,255,255,${0.85 + hl * 0.15})`, boxShadow: `0 0 ${10 + hl * 40}px rgba(255,220,120,${0.3 + hl * 0.7})`, background: 'linear-gradient(160deg,#1c74c8 0%,#0f5aa8 60%,#0c4a90 100%)'}}>
        <svg width={BOX.w} height={BOX.h} style={{position: 'absolute', inset: 0}}>
          {Array.from({length: 7}).map((_, i) => {
            const y = 40 + i * 44;
            const ph = f * 0.1 + i;
            const dd = Array.from({length: 12}).map((__, j) => `${j === 0 ? 'M' : 'L'}${j * 30} ${y + Math.sin(ph + j * 0.8) * 9}`).join(' ');
            return <path key={i} d={dd} stroke="rgba(255,255,255,0.26)" strokeWidth={2} fill="none" />;
          })}
        </svg>
        <div style={{position: 'absolute', left: 0, top: 0, padding: '4px 14px', background: 'rgba(255,255,255,0.92)', borderBottomRightRadius: 10, fontFamily: SANS, fontWeight: 900, fontSize: 24, color: '#1a3a6a'}}>沖縄</div>
      </div>
    </AbsoluteFill>
  );
};
