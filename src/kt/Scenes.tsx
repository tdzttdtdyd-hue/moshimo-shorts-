import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {StageSize} from '../three/StageSize';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {project} from '../lib/project';
import {mulberry32} from '../lib/rand';
import {Human, OUTFITS, walkPose} from '../three/Human';
import {EarthView, SurfaceRing, camMove, camOver, SPIN_JP} from '../hokkaido/EarthShots';
import {surf} from '../hokkaido/HkEarth';
import {CityShot} from '../hokkaido/Scenes2';
import {SCENES} from './script';
import {SANS} from '../theme';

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
const KT = {set: 'kt' as const, clouds: 0.12, spec: 0.3};

// 冒頭：京都府の形が赤く光り（1コマ目から）、消える
export const S0: React.FC = () => (
  <Tall fov={1}>
    <EarthView
      d={dur('s0_cold')}
      keys={camMove(camOver(135.5, 36.0, 0.32, 4, 40), camOver(135.5, 35.9, 0.27, 3.5, 40))}
      look={(f) => ({...KT, flash: 1 - sm((f - 34) / 16), gone: sm((f - 24) / 36)})}
      dim={0.2}
      extra={(f, spin) => (
        <>
          {[0, 1].map((i) => {
            const t = ((f + i * 22) % 44) / 44;
            return <SurfaceRing key={i} lon={135.45} lat={35.25} radiusDeg={0.6 + t * 1.6} spin={spin} color="#ff5a40" opacity={(1 - t) * 0.85 * (1 - sm((f - 44) / 18))} width={0.0011} />;
          })}
        </>
      )}
    />
  </Tall>
);
// 消えたあと：近畿のまん中に、日本海から入りこんだ海
export const S1: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s1_gone')} keys={camMove(camOver(135.6, 35.6, 0.4, 4, 40), camOver(136.0, 36.4, 0.75, 6, 40))} look={(f) => ({...KT, gone: 1, cloudShift: -f * 0.00004})} dim={0.2} />
  </Tall>
);

// ---------- 千本鳥居：朱色の鳥居のトンネルを進む ----------
const Torii: React.FC<{z: number; k: number}> = ({z, k}) => {
  const c = '#d8401e';
  const s = 1 - k;
  if (s <= 0.01) return null;
  return (
    <group position={[0, 0, z]} scale={[1, s, 1]}>
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, 1.4, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 2.8, 12]} />
          <meshStandardMaterial color={c} roughness={0.55} emissive="#ffd080" emissiveIntensity={Math.sin(k * Math.PI) * 2} />
        </mesh>
      ))}
      {[-1.15, 1.15].map((x) => (
        <mesh key={`b${x}`} position={[x, 0.12, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.24, 12]} />
          <meshStandardMaterial color="#1c1c1c" />
        </mesh>
      ))}
      <mesh position={[0, 2.55, 0]}>
        <boxGeometry args={[2.6, 0.14, 0.22]} />
        <meshStandardMaterial color={c} roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.88, 0]}>
        <boxGeometry args={[3.1, 0.2, 0.3]} />
        <meshStandardMaterial color="#1c1814" roughness={0.6} />
      </mesh>
    </group>
  );
};
export const ToriiShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.35, 1.5, 10], look: [0, 1.6, -20], fov: 50},
    {f: d, pos: [-0.25, 1.45, -8], look: [0, 1.7, -40], fov: 50, ease: LIN},
  ];
  const walkers = useMemo(() => {
    const r = mulberry32(6);
    return Array.from({length: 10}).map((_, i) => ({z0: 6 - i * 4.5 - r() * 2, x: (r() - 0.5) * 1.2, dir: i % 3 === 0 ? 1 : -1, sp: 0.012 + r() * 0.01}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#2a3a2a" shadows={false} fog={['#3a4a3a', 6, 34]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#f0f4e0', '#3a3020', 0.9]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[3, 10, 4]} intensity={1.6} color="#fff0d0" />
        {/* 石畳と苔 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}>
          <planeGeometry args={[30, 90]} />
          <meshStandardMaterial color="#4a5a3a" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -20]}>
          <planeGeometry args={[1.8, 90]} />
          <meshStandardMaterial color="#8a8478" roughness={1} />
        </mesh>
        {Array.from({length: 120}).map((_, i) => (
          <Torii key={i} z={12 - i * 0.55} k={0} />
        ))}
        {/* 両わきの木々 */}
        {Array.from({length: 40}).map((_, i) => (
          <mesh key={`t${i}`} position={[(i % 2 ? 1 : -1) * (3.2 + (i % 5) * 0.6), 3, 10 - i * 1.6]}>
            <sphereGeometry args={[1.8, 8, 6]} />
            <meshStandardMaterial color={i % 3 ? '#2f5a2a' : '#3f6a30'} roughness={0.9} />
          </mesh>
        ))}
        {walkers.map((w, i) => {
          const z = w.z0 + f * w.sp * w.dir * 3;
          return <Human key={i} position={[w.x * 0.6, 0, z]} rotation={[0, w.dir > 0 ? 0 : Math.PI, 0]} outfit={OUTFITS[i % OUTFITS.length]} p={walkPose(f * 0.16 + i, 0.6)} scale={0.62} />;
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export const S2: React.FC = () => <Tall><ToriiShot d={dur('s2_torii')} /></Tall>;

// ---------- 五重塔と紅葉 → 光になって消える ----------
export const PagodaShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-9, 4, 34], look: [0, 13, 0], fov: 44},
    {f: d, pos: [8, 3.5, 29], look: [0, 13, 0], fov: 42, ease: LIN},
  ];
  const v = (t: number) => sm((f - vanishAt - t * 50) / 24);
  const maples = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: 26}).map((_, i) => ({x: (i % 2 ? 1 : -1) * (6 + r() * 12), z: -6 + r() * 16, s: 1.6 + r() * 1.4, c: ['#d8502a', '#e8782a', '#c8382a', '#e8a030'][i % 4]}));
  }, []);
  const sparks = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: 90}).map(() => ({x: (r() - 0.5) * 8, y: r() * 18, z: (r() - 0.5) * 8, sp: 0.06 + r() * 0.1, t: r()}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#9cc4ea" shadows={false} fog={['#c8dcec', 40, 120]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#e4f2ff', '#7a6a4a', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[8, 14, 10]} intensity={2.2} color="#fff0d8" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#8a7a5a" roughness={1} />
        </mesh>
        {/* 五重塔：5つの屋根と、てっぺんの相輪 */}
        <mesh position={[0, 0.5 * (1 - v(0)), 0]} scale={[1, 1 - v(0), 1]}>
          <boxGeometry args={[6, 1, 6]} />
          <meshStandardMaterial color="#9a9080" />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const k = v(i * 0.18);
          const w = 4.4 - i * 0.45;
          const y = 2.2 + i * 2.8;
          return (
            <group key={i} position={[0, y, 0]} scale={[1 - k * 0.5, 1 - k, 1 - k * 0.5]}>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[w * 0.78, 2.2, w * 0.78]} />
                <meshStandardMaterial color="#5a3a2a" roughness={0.8} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 2} />
              </mesh>
              <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[w * 0.79, 0.5, w * 0.79]} />
                <meshStandardMaterial color="#e8e2d4" roughness={0.9} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 2} />
              </mesh>
              <mesh position={[0, 1.2, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[w * 1.1, 0.75, 4]} />
                <meshStandardMaterial color="#2e2a28" roughness={0.8} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 2} />
              </mesh>
              <mesh position={[0, 0.95, 0]} rotation={[0, Math.PI / 4, 0]}>
                <cylinderGeometry args={[w * 1.1, w * 1.1, 0.12, 4]} />
                <meshStandardMaterial color="#3a3430" roughness={0.8} />
              </mesh>
            </group>
          );
        })}
        <mesh position={[0, 17, 0]} scale={[1, 1 - v(0.9), 1]}>
          <cylinderGeometry args={[0.12, 0.18, 4, 8]} />
          <meshStandardMaterial color="#b8a060" metalness={0.5} roughness={0.4} />
        </mesh>
        {maples.map((m, i) => (
          <group key={i} position={[m.x, 0, m.z]}>
            <mesh position={[0, m.s * 0.7, 0]}>
              <cylinderGeometry args={[0.18, 0.24, m.s * 1.4, 6]} />
              <meshStandardMaterial color="#5a4030" />
            </mesh>
            <mesh position={[0, m.s * 1.8, 0]} scale={m.s * (1 - v(0.3) * 0.0)}>
              <sphereGeometry args={[1.1, 10, 8]} />
              <meshStandardMaterial color={m.c} roughness={0.9} />
            </mesh>
          </group>
        ))}
        {f > vanishAt &&
          sparks.map((s, i) => {
            const t = (f - vanishAt) * s.sp - s.t * 4;
            if (t < 0 || t > 14) return null;
            return (
              <mesh key={i} position={[s.x, s.y + t * 1.4, s.z]} scale={0.12 * (1 - t / 14)}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshBasicMaterial color="#fff0c0" toneMapped={false} />
              </mesh>
            );
          })}
      </Stage>
    </AbsoluteFill>
  );
};
export const S3: React.FC = () => <Tall><PagodaShot d={dur('s3_pagoda')} vanishAt={108} /></Tall>;

// ---------- 宇治の茶畑：丸く刈りこんだ茶の木の列 ----------
export const TeaShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-6, 4.5, 14], look: [0, 0.5, -6], fov: 44},
    {f: d, pos: [5, 3.6, 10], look: [0, 0.5, -8], fov: 42, ease: LIN},
  ];
  const fade = sm((f - 70) / 90);
  return (
    <AbsoluteFill>
      <Stage bg="#a8cce8" shadows={false} fog={['#cfe0ec', 20, 70]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#eaf6ff', '#5a6a3a', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 10, 6]} intensity={2.1} color="#fff4e0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -15]}>
          <planeGeometry args={[100, 80]} />
          <meshStandardMaterial color="#7a6448" roughness={1} />
        </mesh>
        {/* 奥の山 */}
        {[-30, -10, 12, 32].map((x, i) => (
          <mesh key={i} position={[x, 0, -45]} scale={[18, 9 + i * 2, 10]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial color="#3f6040" roughness={1} />
          </mesh>
        ))}
        {Array.from({length: 14}).map((_, r) => (
          <group key={r} position={[0, 0, 6 - r * 2.2]}>
            {Array.from({length: 9}).map((__, i) => {
              const k = sm(fade * 1.6 - ((r * 9 + i) % 17) / 17 * 0.6);
              return (
                <mesh key={i} position={[(i - 4) * 4.2, 0.55 * (1 - k), 0]} scale={[2.0, 0.6 * (1 - k) + 0.001, 0.75]}>
                  <sphereGeometry args={[1, 14, 8]} />
                  <meshStandardMaterial color={(r + i) % 3 ? '#3f7a32' : '#4a8a38'} roughness={0.85} />
                </mesh>
              );
            })}
          </group>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};
export const S4: React.FC = () => <Tall><TeaShot d={dur('s4_tea')} /></Tall>;
// 文化庁：建物ごと消える（看板つき）
export const S5: React.FC = () => {
  const f = useCurrentFrame();
  const o = 1 - sm((f - 60) / 40);
  return (
    <Tall>
      <CityShot d={dur('s5_agency')} mode="vanish" vanishAt={60} />
      {o > 0 && (
        <div data-telop="sign" style={{position: 'absolute', left: 340, top: 520, width: 400, padding: '14px 0', textAlign: 'center', background: '#f4f0e6', border: '6px solid #3a3a3a', borderRadius: 6, fontFamily: SANS, fontWeight: 900, fontSize: 64, color: '#222', letterSpacing: '0.2em', opacity: o, transform: `translateY(${(1 - o) * 30}px)`, boxShadow: '0 10px 30px rgba(0,0,0,0.4)'}}>
          文化庁
        </div>
      )}
    </Tall>
  );
};

// ---------- オチ：東京も京都もない地図。次の首都は…大阪？ ----------
const CITY: Record<string, {lon: number; lat: number; dx: number; dy: number}> = {
  大阪: {lon: 135.5, lat: 34.69, dx: -40, dy: 30},
  名古屋: {lon: 136.9, lat: 35.18, dx: 30, dy: 10},
  仙台: {lon: 140.87, lat: 38.27, dx: 30, dy: -40},
  福岡: {lon: 130.4, lat: 33.59, dx: -60, dy: -110},
  神戸: {lon: 135.19, lat: 34.69, dx: -150, dy: -70},
};
export const S6: React.FC = () => {
  const f = useCurrentFrame();
  const d = dur('s6_end');
  const keys = camMove(camOver(138.2, 33.8, 0.85, 3, 40), camOver(135.6, 33.4, 0.4, 3, 40))(d);
  const mid = camOver(137.6, 33.6, 0.76, 3, 40);
  const kk: CamKey[] = [keys[0], {f: 200, ...mid, ease: LIN}, {...keys[1], f: 290}, {...camOver(135.55, 33.55, 0.36, 3, 40), f: d, ease: LIN}];
  const mark = (lon: number, lat: number, label: string, at: number) => {
    const p = project(kk, f, surf(lon, lat, SPIN_JP, 1.002), 1080, 1920);
    const x = sm((f - at) / 16);
    const o = 1 - sm((f - 100) / 20);
    if (o <= 0.001) return null;
    return (
      <div key={label} style={{position: 'absolute', left: p.x, top: p.y, opacity: o}}>
        <div style={{position: 'absolute', left: -24, top: -24, width: 48, height: 48, borderRadius: 24, border: '6px solid #ff4a3a', boxSizing: 'border-box'}} />
        <div data-telop="tag" style={{position: 'absolute', left: 34, top: -28, whiteSpace: 'nowrap', background: 'rgba(10,14,24,0.82)', borderRadius: 10, padding: '4px 14px', fontFamily: SANS, fontWeight: 900, fontSize: 34, color: '#fff'}}>
          <span style={{position: 'relative'}}>
            {label}
            <span style={{position: 'absolute', left: -4, top: '52%', height: 5, width: `${x * 108}%`, background: '#ff4a3a', borderRadius: 3}} />
          </span>
        </div>
        {/* × */}
        <div style={{position: 'absolute', left: -40, top: -52, fontFamily: SANS, fontWeight: 900, fontSize: 80, color: '#ff4a3a', opacity: x, transform: `scale(${1.6 - x * 0.6})`}}>×</div>
      </div>
    );
  };
  const q = (k: string, i: number) => {
    const c = CITY[k];
    const p = project(kk, f, surf(c.lon, c.lat, SPIN_JP, 1.002), 1080, 1920);
    const a = sm((f - 120 - i * 10) / 12);
    const isK = k === '大阪';
    const fin = isK ? sm((f - 206) / 14) : 1 - sm((f - 196) / 14);
    const o = a * (isK ? 1 : fin);
    if (o <= 0.001) return null;
    const s = isK ? 1 + fin * 0.5 + Math.sin(f * 0.2) * 0.04 * fin : 1;
    return (
      <div key={k} style={{position: 'absolute', left: p.x, top: p.y, opacity: o}}>
        <div style={{position: 'absolute', left: -8, top: -8, width: 16, height: 16, borderRadius: 8, background: isK ? '#ffb070' : '#fff'}} />
        <div data-telop="q" style={{position: 'absolute', left: c.dx, top: c.dy, whiteSpace: 'nowrap', transform: `scale(${s})`, transformOrigin: '0% 0%', background: isK && fin > 0.5 ? 'rgba(200,90,30,0.9)' : 'rgba(10,14,24,0.8)', border: '2px solid rgba(255,255,255,0.7)', borderRadius: 12, padding: '4px 16px 6px', fontFamily: SANS, fontWeight: 900, fontSize: 40, color: '#fff'}}>
          {k}？
        </div>
      </div>
    );
  };
  return (
    <Tall fov={1}>
      <EarthView d={d} keys={() => kk} look={() => ({set: 'kt', gone: 1, clouds: 0, spec: 0})} dim={0.2} />
      {mark(139.69, 35.69, '東京', 20)}
      {mark(135.77, 35.01, '京都', 50)}
      {['名古屋', '仙台', '福岡', '神戸', '大阪'].map((k, i) => q(k, i))}
    </Tall>
  );
};
