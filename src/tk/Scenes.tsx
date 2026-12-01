import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {StageSize} from '../three/StageSize';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {project} from '../lib/project';
import {mulberry32} from '../lib/rand';
import {EarthView, SurfaceRing, camMove, camOver, SPIN_JP, SUN_NIGHT} from '../hokkaido/EarthShots';
import {surf} from '../hokkaido/HkEarth';
import {CityShot, TunnelShot} from '../hokkaido/Scenes2';
import {OkiIslands, Isle} from '../oki/Islands';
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
const TOKYO: Isle[] = [{name: '東京', lon: 139.45, lat: 35.69, len: 80, wid: 26, deg: 90}];
const FAR: Isle[] = [
  {name: '沖ノ鳥島', lon: 136.08, lat: 20.42, len: 6, wid: 6, deg: 0},
  {name: '南鳥島', lon: 153.98, lat: 24.28, len: 6, wid: 6, deg: 0},
  {name: '父島', lon: 142.2, lat: 27.07, len: 10, wid: 6, deg: 10},
  {name: '母島', lon: 142.16, lat: 26.65, len: 10, wid: 4, deg: 10},
  {name: '八丈島', lon: 139.79, lat: 33.1, len: 14, wid: 8, deg: 130},
  {name: '三宅島', lon: 139.53, lat: 34.08, len: 8, wid: 8, deg: 0},
  {name: '伊豆大島', lon: 139.4, lat: 34.74, len: 15, wid: 9, deg: 0},
];
const night = {set: 'tk' as const, sun: SUN_NIGHT, nightK: 2.6, clouds: 0.12};
const E = {
  a: camOver(139.6, 36.45, 0.36, 5, 40),
  b: camOver(139.6, 36.3, 0.3, 4, 40),
  c: camOver(138.6, 37.2, 0.75, 6, 40),
  d: camOver(138.0, 37.6, 0.95, 7, 40),
};

// 冒頭：東京の灯りが赤く光り（1コマ目から）、消える
export const S0: React.FC = () => (
  <Tall fov={1}>
    <EarthView
      d={dur('s0_cold')}
      keys={camMove(E.a, E.b)}
      look={(f) => ({...night, flash: 1 - sm((f - 34) / 16), gone: sm((f - 24) / 36)})}
      dim={0.2}
      extra={(f, spin) => (
        <>
          <OkiIslands spin={spin} list={TOKYO} flash={1 - sm((f - 30) / 20)} gone={sm((f - 22) / 40)} ex={1} reef={0} landColor="#ffd890" />
          {[0, 1].map((i) => {
            const t = ((f + i * 22) % 44) / 44;
            return <SurfaceRing key={i} lon={139.45} lat={35.69} radiusDeg={0.5 + t * 1.6} spin={spin} color="#ff5a40" opacity={(1 - t) * 0.85 * (1 - sm((f - 44) / 18))} width={0.0011} />;
          })}
        </>
      )}
    />
  </Tall>
);
// 消えたあとの夜の関東：まん中に、ぽっかり暗い穴
export const S1: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s1_gone')} keys={camMove(E.c, E.d)} look={() => ({...night, gone: 1})} dim={0.2} />
  </Tall>
);

// ---------- 国会議事堂（単純化した形）→ 光になって消える ----------
const P: React.FC<{p: [number, number, number]; s: [number, number, number]; c?: string; k: number}> = ({p, s, c = '#ddd6c8', k}) => (
  <mesh position={[p[0], p[1] * (1 - k * 0.3), p[2]]} scale={[s[0] * (1 - k * 0.4), s[1] * (1 - k), s[2] * (1 - k * 0.4)]}>
    <boxGeometry />
    <meshStandardMaterial color={c} roughness={0.8} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 2.2} transparent opacity={1 - k * 0.8} />
  </mesh>
);
export const GovShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-14, 5, 60], look: [0, 8.5, 0], fov: 42},
    {f: d, pos: [10, 4.5, 52], look: [0, 8.5, 0], fov: 40, ease: LIN},
  ];
  const v = (t: number) => sm((f - vanishAt - t * 70) / 26);
  const parts: {p: [number, number, number]; s: [number, number, number]; c?: string; t: number}[] = [
    {p: [-14, 4, 0], s: [12, 8, 8], t: 0.0},
    {p: [14, 4, 0], s: [12, 8, 8], t: 0.1},
    {p: [0, 4.5, 0], s: [16, 9, 10], t: 0.3},
    {p: [-19.5, 5, 0], s: [3, 10, 9], t: 0.05},
    {p: [19.5, 5, 0], s: [3, 10, 9], t: 0.15},
    {p: [0, 11, 0], s: [7, 5, 7], t: 0.5},
    {p: [0, 14.6, 0], s: [5.2, 2.2, 5.2], t: 0.6},
    {p: [0, 16.4, 0], s: [3.8, 1.4, 3.8], t: 0.7},
    {p: [0, 17.7, 0], s: [2.6, 1.2, 2.6], t: 0.8},
    {p: [0, 18.8, 0], s: [1.4, 1.0, 1.4], t: 0.9},
  ];
  const sparks = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: 120}).map(() => ({x: (r() - 0.5) * 42, y: r() * 16, z: (r() - 0.5) * 10, sp: 0.06 + r() * 0.1, t: r()}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#9cc4ea" shadows={false} fog={['#c4dcf0', 50, 160]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#e4f2ff', '#8a9a7a', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 16, 12]} intensity={2.2} color="#fff4e0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#8a9a78" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 14]}>
          <planeGeometry args={[46, 16]} />
          <meshStandardMaterial color="#cfc8b8" roughness={1} />
        </mesh>
        {/* 正面の列柱 */}
        {Array.from({length: 8}).map((_, i) => (
          <P key={`c${i}`} p={[-3.5 + i, 3, 5.4]} s={[0.4, 6, 0.4]} c="#e8e2d4" k={v(0.35)} />
        ))}
        {parts.map((q, i) => (
          <P key={i} p={q.p} s={q.s} c={q.c} k={v(q.t)} />
        ))}
        {/* 窓の列 */}
        {[-1, 1].map((side) =>
          Array.from({length: 10}).map((_, i) => <P key={`w${side}${i}`} p={[side * (8.8 + i * 1.15), 4.6, 4.05]} s={[0.5, 4.5, 0.1]} c="#7a8088" k={v(side < 0 ? 0 : 0.1)} />),
        )}
        {/* 並木 */}
        {Array.from({length: 14}).map((_, i) => (
          <group key={`t${i}`} position={[-26 + i * 4, 0, 24]} scale={0.8}>
            <mesh position={[0, 1, 0]}>
              <cylinderGeometry args={[0.2, 0.25, 2, 6]} />
              <meshStandardMaterial color="#6a5038" />
            </mesh>
            <mesh position={[0, 3, 0]}>
              <sphereGeometry args={[1.6, 10, 8]} />
              <meshStandardMaterial color="#4f7a3e" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* 光の粒が空へ */}
        {f > vanishAt &&
          sparks.map((s, i) => {
            const t = (f - vanishAt) * s.sp - s.t * 4;
            if (t < 0 || t > 14) return null;
            return (
              <mesh key={i} position={[s.x, s.y + t * 1.6, s.z]} scale={0.12 * (1 - t / 14)}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshBasicMaterial color="#fff0c0" toneMapped={false} />
              </mesh>
            );
          })}
      </Stage>
    </AbsoluteFill>
  );
};
export const S2: React.FC = () => <Tall><GovShot d={dur('s2_gov')} vanishAt={124} /></Tall>;
export const S3: React.FC = () => <Tall><CityShot d={dur('s3_money')} mode="vanish" vanishAt={60} /></Tall>;

// ---------- 新幹線の発車案内：行き先「東京」がぜんぶ止まる ----------
const ROWS = [
  ['6:00', 'のぞみ 200号', '東京', '14'],
  ['6:09', 'ひかり 632号', '東京', '15'],
  ['6:21', 'のぞみ 2号', '東京', '14'],
  ['6:30', 'のぞみ 4号', '東京', '16'],
  ['6:42', 'こだま 702号', '東京', '15'],
];
export const S4: React.FC = () => {
  const f = useCurrentFrame();
  const k = sm((f - 4) / 12);
  return (
    <Tall>
      <TunnelShot d={dur('s4_train')} />
      <div style={{position: 'absolute', left: 60, top: 420, width: 960, opacity: k, background: '#0b0e14', border: '3px solid #2a3240', borderRadius: 12, fontFamily: SANS, boxShadow: '0 20px 60px rgba(0,0,0,0.6)', transform: `scale(${1 + f * 0.0006})`, transformOrigin: '50% 0%'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', padding: '14px 26px', background: '#1a2230', color: '#ffd84a', fontWeight: 900, fontSize: 36}}>
          <span>新幹線 上り</span>
          <span style={{color: '#fff'}}>発車時刻</span>
        </div>
        {ROWS.map((r, i) => {
          const t0 = 30 + i * 18;
          const stop = f > t0;
          const blink = stop && f < t0 + 30 ? 0.35 + 0.65 * Math.abs(Math.cos((f - t0) * 0.25)) : 1;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 18, padding: '12px 26px', borderTop: '1px solid #222a36', fontSize: 34, fontWeight: 700, color: '#f4f4f4'}}>
              <span style={{width: 92, color: '#ffd84a'}}>{r[0]}</span>
              <span style={{width: 250}}>{r[1]}</span>
              <span style={{width: 110}}>{r[2]}</span>
              <span style={{flex: 1, textAlign: 'right', fontWeight: 900, color: stop ? '#ff4a3a' : '#6ad08a', opacity: blink, whiteSpace: 'nowrap'}}>{stop ? '運転見合わせ' : `${r[3]}番線`}</span>
            </div>
          );
        })}
      </div>
    </Tall>
  );
};

// ---------- 最南端・最東端：遠くの東京都の島 ----------
const PIN = (x: number, y: number, top: string, name: string, k: number, strike: number, color = '#ffd27a') =>
  k > 0 && (
    <div key={name} style={{position: 'absolute', left: x, top: y, opacity: k}}>
      <div style={{position: 'absolute', left: -11, top: -11, width: 22, height: 22, borderRadius: 11, background: strike > 0.5 ? '#ff4a3a' : '#fff', boxShadow: '0 0 16px rgba(255,255,255,0.8)'}} />
      <div style={{position: 'absolute', left: -3, bottom: 11, width: 6, height: 120 * k, background: '#fff'}} />
      <div data-telop="tag" style={{position: 'absolute', left: Math.max(70, Math.min(1080 - 165 - 280, x - 140)) - x, bottom: 130 * k + 4, width: 280, textAlign: 'center', background: 'rgba(10,14,24,0.82)', border: '2px solid rgba(255,255,255,0.6)', borderRadius: 14, padding: '8px 0 10px', fontFamily: SANS, color: '#fff'}}>
        <div style={{fontSize: 26, fontWeight: 700, color}}>{top}</div>
        <div style={{fontSize: 40, fontWeight: 900, position: 'relative', display: 'inline-block'}}>
          {name}
          <div style={{position: 'absolute', left: -6, top: '54%', height: 6, width: `${strike * 110}%`, background: '#ff4a3a', borderRadius: 3}} />
        </div>
      </div>
    </div>
  );
export const S5: React.FC = () => {
  const f = useCurrentFrame();
  const d = dur('s5_islands');
  const keys = camMove(camOver(144.5, 31.0, 1.55, 6, 40), camOver(144.0, 30.0, 1.35, 6, 40))(d);
  const g = sm((f - 130) / 60);
  const pS = project(keys, f, surf(136.08, 20.42, SPIN_JP, 1.002), 1080, 1920);
  const pE = project(keys, f, surf(153.98, 24.28, SPIN_JP, 1.002), 1080, 1920);
  return (
    <Tall fov={1}>
      <EarthView d={d} keys={() => keys} look={() => ({set: 'tk', gone: 1, clouds: 0.2})} dim={0.2} extra={(ff, spin) => <OkiIslands spin={spin} list={FAR} gone={g} ex={5} reef={0.8} />} />
      {PIN(pS.x, pS.y, '日本の最南端', '沖ノ鳥島', sm((f - 10) / 14), sm((f - 150) / 16))}
      {PIN(pE.x, pE.y, '日本の最東端', '南鳥島', sm((f - 30) / 14), sm((f - 165) / 16))}
    </Tall>
  );
};

// ---------- オチ：首都の印が消えて、次の首都は…京都？ ----------
const CITY: Record<string, {lon: number; lat: number; dx: number; dy: number}> = {
  京都: {lon: 135.77, lat: 35.01, dx: 30, dy: -120},
  大阪: {lon: 135.5, lat: 34.69, dx: -170, dy: 10},
  名古屋: {lon: 136.9, lat: 35.18, dx: 40, dy: 10},
  仙台: {lon: 140.87, lat: 38.27, dx: 30, dy: -40},
  福岡: {lon: 130.4, lat: 33.59, dx: -60, dy: -110},
};
export const S6: React.FC = () => {
  const f = useCurrentFrame();
  const d = dur('s6_end');
  const keys = camMove(camOver(138.2, 33.8, 0.85, 3, 40), camOver(135.9, 33.6, 0.42, 3, 40))(d);
  // 前半は日本全体、京都の場面で寄る
  const zk = sm((f - 200) / 80);
  const mid = camOver(137.6, 33.6, 0.76, 3, 40);
  const kk: CamKey[] = [keys[0], {f: 200, ...mid, ease: LIN}, {...keys[1], f: 290}, {...camOver(135.85, 33.75, 0.36, 3, 40), f: d, ease: LIN}];
  const pT = project(kk, f, surf(139.69, 35.69, SPIN_JP, 1.002), 1080, 1920);
  const gone = sm((f - 40) / 30);
  const q = (k: string, i: number) => {
    const c = CITY[k];
    const p = project(kk, f, surf(c.lon, c.lat, SPIN_JP, 1.002), 1080, 1920);
    const a = sm((f - 120 - i * 10) / 12);
    const isK = k === '京都';
    const fin = isK ? sm((f - 206) / 14) : 1 - sm((f - 196) / 14);
    const o = a * (isK ? 1 : fin);
    if (o <= 0.001) return null;
    const s = isK ? 1 + fin * 0.5 + Math.sin(f * 0.2) * 0.04 * fin : 1;
    return (
      <div key={k} style={{position: 'absolute', left: p.x, top: p.y, opacity: o}}>
        <div style={{position: 'absolute', left: -8, top: -8, width: 16, height: 16, borderRadius: 8, background: isK ? '#ffb070' : '#fff'}} />
        <div data-telop="q" style={{position: 'absolute', left: c.dx, top: c.dy, whiteSpace: 'nowrap', transform: `scale(${s})`, transformOrigin: '0% 100%', background: isK && fin > 0.5 ? 'rgba(200,90,30,0.9)' : 'rgba(10,14,24,0.8)', border: '2px solid rgba(255,255,255,0.7)', borderRadius: 12, padding: '4px 16px 6px', fontFamily: SANS, fontWeight: 900, fontSize: 40, color: '#fff'}}>
          {k}？
        </div>
      </div>
    );
  };
  return (
    <Tall fov={1}>
      <EarthView d={d} keys={() => kk} look={() => ({set: 'tk', gone: 1, clouds: 0})} dim={0.2} />
      {/* 首都の印（◎）：消えていく */}
      {gone < 1 && (
        <div style={{position: 'absolute', left: pT.x, top: pT.y, opacity: 1 - gone}}>
          <div style={{position: 'absolute', left: -26, top: -26, width: 52, height: 52, borderRadius: 26, border: '6px solid #ff4a3a', boxSizing: 'border-box'}} />
          <div style={{position: 'absolute', left: -11, top: -11, width: 22, height: 22, borderRadius: 11, background: '#ff4a3a'}} />
          <div data-telop="tag" style={{position: 'absolute', left: 36, top: -30, whiteSpace: 'nowrap', background: 'rgba(10,14,24,0.82)', borderRadius: 10, padding: '4px 14px', fontFamily: SANS, fontWeight: 900, fontSize: 34, color: '#fff'}}>首都 東京</div>
        </div>
      )}
      {['大阪', '名古屋', '仙台', '福岡', '京都'].map((k, i) => q(k, i))}
      {/* 京都の印（◎）が点滅しながら現れる */}
      {zk > 0 && (() => {
        const p = project(kk, f, surf(135.77, 35.01, SPIN_JP, 1.002), 1080, 1920);
        const b = 0.6 + 0.4 * Math.abs(Math.sin(f * 0.12));
        return (
          <div style={{position: 'absolute', left: p.x, top: p.y, opacity: zk * b}}>
            <div style={{position: 'absolute', left: -30, top: -30, width: 60, height: 60, borderRadius: 30, border: '6px dashed #ffb070', boxSizing: 'border-box'}} />
            <div style={{position: 'absolute', left: -11, top: -11, width: 22, height: 22, borderRadius: 11, background: '#ffb070'}} />
          </div>
        );
      })()}
    </Tall>
  );
};
