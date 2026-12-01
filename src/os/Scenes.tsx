import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {StageSize} from '../three/StageSize';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {project} from '../lib/project';
import {mulberry32} from '../lib/rand';
import {EarthView, SurfaceRing, camMove, camOver, SPIN_JP} from '../hokkaido/EarthShots';
import {surf} from '../hokkaido/HkEarth';
import {AirportShot} from '../hokkaido/Scenes2';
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
const OS = {set: 'os' as const, clouds: 0.12, spec: 0.3};

// 冒頭：大阪府の形が赤く光り（1コマ目から）、消える
export const S0: React.FC = () => (
  <Tall fov={1}>
    <EarthView
      d={dur('s0_cold')}
      keys={camMove(camOver(135.5, 35.35, 0.3, 4, 40), camOver(135.5, 35.25, 0.25, 3.5, 40))}
      look={(f) => ({...OS, flash: 1 - sm((f - 34) / 16), gone: sm((f - 24) / 36)})}
      dim={0.2}
      extra={(f, spin) => (
        <>
          {[0, 1].map((i) => {
            const t = ((f + i * 22) % 44) / 44;
            return <SurfaceRing key={i} lon={135.5} lat={34.65} radiusDeg={0.45 + t * 1.3} spin={spin} color="#ff5a40" opacity={(1 - t) * 0.85 * (1 - sm((f - 44) / 18))} width={0.0011} />;
          })}
        </>
      )}
    />
  </Tall>
);
// 消えたあと：大阪湾が、奥までのびた海に
export const S1: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s1_gone')} keys={camMove(camOver(135.4, 35.0, 0.32, 3.5, 40), camOver(135.8, 35.9, 0.7, 6, 40))} look={(f) => ({...OS, gone: 1, cloudShift: -f * 0.00004})} dim={0.2} />
  </Tall>
);
export const S2: React.FC = () => <Tall><AirportShot d={dur('s2_airport')} /></Tall>;

// ---------- たこ焼き：鉄板の丸いくぼみから、ひとつずつ消えていく ----------
export const TakoShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-1.2, 5.2, 5.6], look: [0, 0, 0], fov: 40},
    {f: d, pos: [1.8, 3.4, 3.4], look: [0, 0, 0.2], fov: 34, ease: LIN},
  ];
  const balls = useMemo(() => {
    const r = mulberry32(12);
    const a: {x: number; z: number; t: number}[] = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) a.push({x: (j - 2.5) * 0.72, z: (i - 2) * 0.72, t: r()});
    return a;
  }, []);
  const steam = useMemo(() => {
    const r = mulberry32(3);
    return Array.from({length: 40}).map(() => ({x: (r() - 0.5) * 4, z: (r() - 0.5) * 3, ph: r() * 60, sp: 0.02 + r() * 0.02}));
  }, []);
  const gone = (t: number) => sm(((f - 100) / 80) * 1.4 - t * 0.4);
  return (
    <AbsoluteFill>
      <Stage bg="#2a1a12" shadows={false} fog={['#2a1a12', 8, 22]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe8c8', '#3a2010', 0.8]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 4, 2]} intensity={30} distance={14} color="#ffd8a0" />
        {/* 屋台の台と鉄板 */}
        <mesh position={[0, -0.35, 0]}>
          <boxGeometry args={[6.4, 0.5, 5]} />
          <meshStandardMaterial color="#6a4a30" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <boxGeometry args={[4.8, 0.2, 4.0]} />
          <meshStandardMaterial color="#1c1c1e" metalness={0.6} roughness={0.5} />
        </mesh>
        {balls.map((b, i) => {
          const g = gone(b.t);
          return (
            <group key={i} position={[b.x, 0.06, b.z]}>
              {/* くぼみ */}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
                <circleGeometry args={[0.32, 24]} />
                <meshStandardMaterial color="#0c0c0e" metalness={0.5} roughness={0.6} />
              </mesh>
              {g < 1 && (
                <group scale={1 - g}>
                  <mesh position={[0, 0.16, 0]}>
                    <sphereGeometry args={[0.3, 20, 14]} />
                    <meshStandardMaterial color="#c8862e" roughness={0.75} emissive="#ffd890" emissiveIntensity={Math.sin(g * Math.PI) * 1.6} />
                  </mesh>
                  {/* ソースと青のり */}
                  <mesh position={[0, 0.3, 0]} scale={[1, 0.45, 1]}>
                    <sphereGeometry args={[0.24, 16, 10]} />
                    <meshStandardMaterial color="#4a2410" roughness={0.3} />
                  </mesh>
                  {[0, 1, 2].map((k) => (
                    <mesh key={k} position={[Math.cos(k * 2.1 + i) * 0.08, 0.41, Math.sin(k * 2.1 + i) * 0.08]}>
                      <boxGeometry args={[0.04, 0.01, 0.04]} />
                      <meshStandardMaterial color="#3a7a2a" />
                    </mesh>
                  ))}
                </group>
              )}
            </group>
          );
        })}
        {/* 湯気：消えるほどに少なく */}
        {steam.map((s, i) => {
          const t = ((f + s.ph) * s.sp) % 1;
          const o = 0.16 * Math.sin(t * Math.PI) * (1 - sm((f - 110) / 70));
          if (o <= 0.01) return null;
          return (
            <mesh key={i} position={[s.x + Math.sin(f * 0.05 + i) * 0.2, 0.4 + t * 2.4, s.z]} scale={0.1 + t * 0.28}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={o} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export const S3: React.FC = () => <Tall><TakoShot d={dur('s3_tako')} /></Tall>;

// ---------- 前方後円墳：森におおわれた鍵穴の形と、まわりの堀 ----------
export const KofunShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-8, 78, 40], look: [0, 0, 2], fov: 44},
    {f: d, pos: [8, 62, 32], look: [0, 0, 2], fov: 42, ease: LIN},
  ];
  const g = sm((f - 90) / 80);
  const trees = useMemo(() => {
    const r = mulberry32(21);
    const a: {x: number; z: number; s: number}[] = [];
    for (let i = 0; i < 700; i++) {
      const x = (r() - 0.5) * 30, z = (r() - 0.5) * 44;
      const inRound = x * x + (z + 8) * (z + 8) < 11.5 * 11.5;
      const inFront = z > -2 && z < 17 && Math.abs(x) < 5.5 + (z + 2) * 0.4;
      if (inRound || inFront) a.push({x, z, s: 0.9 + r() * 0.8});
    }
    return a;
  }, []);
  const town = useMemo(() => {
    const r = mulberry32(5);
    const a: {x: number; z: number; w: number; dd: number; h: number; c: string}[] = [];
    for (let i = 0; i < 700; i++) {
      const x = (r() - 0.5) * 200, z = (r() - 0.5) * 200;
      if (x * x / 26 / 26 + (z - 2) * (z - 2) / 34 / 34 < 1) continue;
      a.push({x, z, w: 2 + r() * 3, dd: 2 + r() * 3, h: 0.6 + r() * 2.5, c: ['#d8d4cc', '#c8c4bc', '#e0dcd4', '#b8b4ac'][i % 4]});
    }
    return a;
  }, []);
  const Key: React.FC<{r: number; y: number; c: string; h: number}> = ({r, y, c, h}) => (
    <group position={[0, y, 0]}>
      <mesh position={[0, h / 2, -8]}>
        <cylinderGeometry args={[r, r, h, 48]} />
        <meshStandardMaterial color={c} roughness={c === '#3a6a7a' ? 0.25 : 0.95} />
      </mesh>
      <mesh position={[0, h / 2, 8]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1]}>
        <cylinderGeometry args={[r * 0.95 + 4, r * 0.55, h, 4, 1]} />
        <meshStandardMaterial color={c} roughness={c === '#3a6a7a' ? 0.25 : 0.95} />
      </mesh>
    </group>
  );
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#cfe0ec', 90, 220]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#eaf6ff', '#5a6a3a', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[20, 30, 10]} intensity={2.1} color="#fff4e0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
          <planeGeometry args={[1200, 1200]} />
          <meshStandardMaterial color="#a8a49a" roughness={1} />
        </mesh>
        {town.map((t, i) => (
          <mesh key={`b${i}`} position={[t.x, t.h / 2, t.z]}>
            <boxGeometry args={[t.w, t.h, t.dd]} />
            <meshStandardMaterial color={t.c} roughness={0.9} />
          </mesh>
        ))}
        {/* 外側の緑地と、堀の水 */}
        <Key r={17} y={-0.04} h={0.05} c="#6a8a52" />
        <Key r={15} y={0} h={0.06} c="#3a6a7a" />
        {/* 古墳の本体（森）→ 堀に沈んでいく */}
        <group position={[0, -g * 6.5, 0]}>
          <mesh position={[0, 0, -8]} scale={[11.5, 4, 11.5]}>
            <sphereGeometry args={[1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#35602e" roughness={0.95} />
          </mesh>
          <mesh position={[0, 1.6, 7.5]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[11.5, 7.2, 3.2, 4, 1]} />
            <meshStandardMaterial color="#35602e" roughness={0.95} />
          </mesh>
          {trees.map((t, i) => {
            const rr = Math.sqrt(t.x * t.x + (t.z + 8) * (t.z + 8));
            const y = t.z < -2 ? Math.sqrt(Math.max(0, 1 - (rr / 11.5) ** 2)) * 4 : 3.2;
            return (
              <mesh key={i} position={[t.x, y + 0.3, t.z]} scale={t.s}>
                <sphereGeometry args={[0.8, 6, 5]} />
                <meshStandardMaterial color={i % 3 ? '#2f5a2a' : '#3a6a30'} roughness={0.9} />
              </mesh>
            );
          })}
        </group>
      </Stage>
    </AbsoluteFill>
  );
};
export const S4: React.FC = () => <Tall><KofunShot d={dur('s4_kofun')} /></Tall>;

// ---------- 大阪城：石垣と白い天守 → 光になって消える ----------
export const CastleShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-12, 5, 36], look: [0, 12, 0], fov: 44},
    {f: d, pos: [16, 3, 24], look: [0, 11, 0], fov: 38, ease: LIN},
  ];
  const v = (t: number) => sm((f - vanishAt - t * 40) / 22);
  const tiers = [
    {w: 11, h: 3.2, y: 7.6},
    {w: 9.4, h: 3, y: 10.8},
    {w: 7.8, h: 2.8, y: 13.8},
    {w: 6.2, h: 2.6, y: 16.6},
    {w: 4.6, h: 2.4, y: 19.2},
  ];
  const sparks = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: 90}).map(() => ({x: (r() - 0.5) * 12, y: 6 + r() * 18, z: (r() - 0.5) * 8, sp: 0.06 + r() * 0.1, t: r()}));
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#9cc4ea" shadows={false} fog={['#c8dcec', 50, 140]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#e4f2ff', '#6a7a5a', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 16, 12]} intensity={2.2} color="#fff0d8" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#5a7a48" roughness={1} />
        </mesh>
        {/* 堀 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 12]}>
          <planeGeometry args={[60, 8]} />
          <meshStandardMaterial color="#3a6a7a" roughness={0.3} />
        </mesh>
        {/* 石垣（台形） */}
        <mesh position={[0, 3, 0]} scale={[1, 1 - v(0) * 0.9, 1]}>
          <cylinderGeometry args={[9.5, 12, 6, 4, 1]} />
          <meshStandardMaterial color="#9a9488" roughness={1} />
        </mesh>
        {tiers.map((t, i) => {
          const k = v(0.2 + i * 0.15);
          return (
            <group key={i} position={[0, t.y, 0]} scale={[1 - k * 0.4, 1 - k, 1 - k * 0.4]}>
              <mesh position={[0, -0.3, 0]}>
                <boxGeometry args={[t.w * 0.7, t.h - 0.6, t.w * 0.6]} />
                <meshStandardMaterial color="#f2efe8" roughness={0.8} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 2} />
              </mesh>
              <mesh position={[0, t.h / 2 - 0.2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.86]}>
                <coneGeometry args={[t.w * 0.72, 1.3, 4]} />
                <meshStandardMaterial color="#4a8a7a" roughness={0.6} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 2} />
              </mesh>
              {/* 金の飾り */}
              <mesh position={[0, t.h / 2 - 0.55, t.w * 0.31]}>
                <boxGeometry args={[t.w * 0.5, 0.12, 0.05]} />
                <meshStandardMaterial color="#d8b040" metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          );
        })}
        {[-1.4, 1.4].map((x) => (
          <mesh key={x} position={[x, 21.6, 0]} scale={1 - v(0.95)}>
            <coneGeometry args={[0.25, 0.9, 6]} />
            <meshStandardMaterial color="#e8c040" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {f > vanishAt &&
          sparks.map((s, i) => {
            const t = (f - vanishAt) * s.sp - s.t * 4;
            if (t < 0 || t > 14) return null;
            return (
              <mesh key={i} position={[s.x, s.y + t * 1.4, s.z]} scale={0.14 * (1 - t / 14)}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshBasicMaterial color="#fff0c0" toneMapped={false} />
              </mesh>
            );
          })}
      </Stage>
    </AbsoluteFill>
  );
};
export const S5: React.FC = () => <Tall><CastleShot d={dur('s5_castle')} vanishAt={60} /></Tall>;

// ---------- オチ：東京も京都も大阪もない地図。次の首都は…名古屋？ ----------
const CITY: Record<string, {lon: number; lat: number; dx: number; dy: number}> = {
  名古屋: {lon: 136.9, lat: 35.18, dx: 20, dy: 24},
  仙台: {lon: 140.87, lat: 38.27, dx: 30, dy: -40},
  福岡: {lon: 130.4, lat: 33.59, dx: -60, dy: -110},
  札幌: {lon: 141.35, lat: 43.06, dx: 30, dy: -30},
  広島: {lon: 132.46, lat: 34.39, dx: -60, dy: 30},
};
export const S6: React.FC = () => {
  const f = useCurrentFrame();
  const d = dur('s6_end');
  const keys = camMove(camOver(138.2, 34.6, 0.95, 3, 40), camOver(136.9, 33.6, 0.4, 3, 40))(d);
  const mid = camOver(137.8, 34.2, 0.86, 3, 40);
  const kk: CamKey[] = [keys[0], {f: 210, ...mid, ease: LIN}, {...keys[1], f: 300}, {...camOver(136.85, 33.75, 0.36, 3, 40), f: d, ease: LIN}];
  const mark = (lon: number, lat: number, label: string, at: number, left = false) => {
    const p = project(kk, f, surf(lon, lat, SPIN_JP, 1.002), 1080, 1920);
    const x = sm((f - at) / 16);
    const o = 1 - sm((f - 118) / 20);
    if (o <= 0.001) return null;
    return (
      <div key={label} style={{position: 'absolute', left: p.x, top: p.y, opacity: o}}>
        <div style={{position: 'absolute', left: -24, top: -24, width: 48, height: 48, borderRadius: 24, border: '6px solid #ff4a3a', boxSizing: 'border-box'}} />
        <div data-telop="tag" style={{position: 'absolute', ...(left ? {right: 34} : {left: 34}), top: left ? 4 : -28, whiteSpace: 'nowrap', background: 'rgba(10,14,24,0.82)', borderRadius: 10, padding: '4px 14px', fontFamily: SANS, fontWeight: 900, fontSize: 34, color: '#fff'}}>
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
    const a = sm((f - 130 - i * 10) / 12);
    const isK = k === '名古屋';
    const fin = isK ? sm((f - 216) / 14) : 1 - sm((f - 206) / 14);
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
      <EarthView d={d} keys={() => kk} look={() => ({set: 'os', gone: 1, clouds: 0, spec: 0})} dim={0.2} />
      {mark(139.69, 35.69, '東京', 16)}
      {mark(135.77, 35.01, '京都', 40)}
      {mark(135.5, 34.69, '大阪', 64, true)}
      {['仙台', '福岡', '札幌', '広島', '名古屋'].map((k, i) => q(k, i))}
    </Tall>
  );
};
