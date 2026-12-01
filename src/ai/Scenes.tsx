import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {StageSize} from '../three/StageSize';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {project} from '../lib/project';
import {mulberry32} from '../lib/rand';
import {EarthView, SurfaceRing, camMove, camOver, SPIN_JP} from '../hokkaido/EarthShots';
import {surf} from '../hokkaido/HkEarth';
import {ShinkansenShot} from './Shinkansen';
import {FactoryShot as Factory2} from './Factory';
import {MorningShot as Morning2} from './Morning';
import {NagoyaCastleShot} from './NagoyaCastle';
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
const AI = {set: 'ai' as const, clouds: 0.12, spec: 0.3};

// 冒頭：愛知県の形が赤く光り（1コマ目から）、消える
export const S0: React.FC = () => (
  <Tall fov={1}>
    <EarthView
      d={dur('s0_cold')}
      keys={camMove(camOver(137.2, 35.7, 0.32, 4, 40), camOver(137.2, 35.6, 0.27, 3.5, 40))}
      look={(f) => ({...AI, flash: 1 - sm((f - 34) / 16), gone: sm((f - 24) / 36)})}
      dim={0.2}
      extra={(f, spin) => (
        <>
          {[0, 1].map((i) => {
            const t = ((f + i * 22) % 44) / 44;
            return <SurfaceRing key={i} lon={137.2} lat={35.0} radiusDeg={0.55 + t * 1.4} spin={spin} color="#ff5a40" opacity={(1 - t) * 0.85 * (1 - sm((f - 44) / 18))} width={0.0011} />;
          })}
        </>
      )}
    />
  </Tall>
);
export const S1: React.FC = () => (
  <Tall fov={1}>
    <EarthView d={dur('s1_gone')} keys={camMove(camOver(137.1, 35.3, 0.33, 3.5, 40), camOver(137.4, 36.2, 0.72, 6, 40))} look={(f) => ({...AI, gone: 1, cloudShift: -f * 0.00004})} dim={0.2} />
  </Tall>
);

// ---------- 自動車工場：流れてくる車とロボットアーム → ラインごと消える ----------
const Car: React.FC<{x: number; c: string; k: number}> = ({x, c, k}) => {
  if (k >= 1) return null;
  const e = Math.sin(k * Math.PI) * 2;
  return (
    <group position={[x, 0.9, 0]} scale={1 - k}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[3.6, 0.7, 1.7]} />
        <meshStandardMaterial color={c} metalness={0.5} roughness={0.35} emissive="#ffd890" emissiveIntensity={e} />
      </mesh>
      <mesh position={[-0.2, 1.0, 0]}>
        <boxGeometry args={[2.0, 0.6, 1.5]} />
        <meshStandardMaterial color="#2a3444" metalness={0.3} roughness={0.2} />
      </mesh>
      {[-1.2, 1.2].map((wx) =>
        [-0.85, 0.85].map((wz) => (
          <mesh key={`${wx}${wz}`} position={[wx, 0.1, wz]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.25, 16]} />
            <meshStandardMaterial color="#1a1a1c" />
          </mesh>
        )),
      )}
    </group>
  );
};
export const FactoryShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-9, 6, 14], look: [0, 1.5, 0], fov: 46},
    {f: d, pos: [6, 4.5, 11], look: [1, 1.5, 0], fov: 42, ease: LIN},
  ];
  const run = Math.min(f, vanishAt + 20);
  const cols = ['#d84a3a', '#f0f0f0', '#3a6ab8', '#2a2a30', '#c8c8cc'];
  const v = (x: number) => sm((f - vanishAt - (x + 12) * 2.2) / 20);
  return (
    <AbsoluteFill>
      <Stage bg="#d8dce2" shadows={false} fog={['#e0e4ea', 18, 50]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffffff', '#8a8a90', 1.0]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 12, 6]} intensity={1.8} color="#ffffff" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[120, 120]} />
          <meshStandardMaterial color="#9aa0a8" roughness={0.9} />
        </mesh>
        {/* 天井の照明 */}
        {Array.from({length: 10}).map((_, i) => (
          <mesh key={`l${i}`} position={[-18 + i * 4, 9, -2]}>
            <boxGeometry args={[2.4, 0.1, 0.5]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
        {/* ベルトコンベア */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[60, 0.9, 2.6]} />
          <meshStandardMaterial color="#3a3e44" roughness={0.7} />
        </mesh>
        {/* 流れる車 */}
        {Array.from({length: 9}).map((_, i) => {
          const x = ((i * 5.5 + run * 0.06) % 49.5) - 24;
          return <Car key={i} x={x} c={cols[i % cols.length]} k={v(x)} />;
        })}
        {/* ロボットアーム */}
        {[-8, 0, 8].map((x, i) => {
          const a = run * 0.08 + i;
          const g = sm((f - vanishAt - (x + 12) * 2.2) / 20);
          return (
            <group key={x} position={[x, 0, -2.6]} scale={1 - g}>
              <mesh position={[0, 0.6, 0]}>
                <cylinderGeometry args={[0.6, 0.7, 1.2, 16]} />
                <meshStandardMaterial color="#e8a020" />
              </mesh>
              <group position={[0, 1.2, 0]} rotation={[0, Math.sin(a) * 0.5, 0]}>
                <mesh position={[0, 1.1, 0.4]} rotation={[0.5 + Math.sin(a * 1.3) * 0.25, 0, 0]}>
                  <boxGeometry args={[0.4, 2.4, 0.4]} />
                  <meshStandardMaterial color="#f0b020" />
                </mesh>
                <mesh position={[0, 2.1, 1.3]} rotation={[1.4 + Math.sin(a * 1.3) * 0.3, 0, 0]}>
                  <boxGeometry args={[0.3, 1.8, 0.3]} />
                  <meshStandardMaterial color="#f0b020" />
                </mesh>
              </group>
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export const S2: React.FC = () => <Tall><Factory2 d={dur('s2_factory')} vanishAt={106} /></Tall>;

// ---------- 新幹線：走ってきた線路の先が、海で切れている ----------
export const TrainShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-10, 9, 30], look: [-2, 2, 0], fov: 44},
    {f: d, pos: [4, 8, 26], look: [3, 2, 0], fov: 42, ease: LIN},
  ];
  // 列車は線路の切れ目の手前で止まる
  const tx = -20 + (1 - Math.pow(1 - Math.min(1, f / (d * 0.75)), 2)) * 16;
  const cut = 8;
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#cfe0ec', 30, 120]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#eaf6ff', '#6a7a5a', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 14, 8]} intensity={2.1} color="#fff4e0" />
        {/* 手前の陸と、切れ目の先の海 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-40 + cut / 2, 0, 0]}>
          <planeGeometry args={[80 + cut, 120]} />
          <meshStandardMaterial color="#6a8a52" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[60 + cut, -0.6, 0]}>
          <planeGeometry args={[120, 120]} />
          <meshStandardMaterial color="#2f6a8a" roughness={0.25} />
        </mesh>
        {/* 高架と線路 */}
        <mesh position={[-40 + cut / 2, 1.6, 0]}>
          <boxGeometry args={[80 + cut, 0.6, 3.4]} />
          <meshStandardMaterial color="#c8c4bc" roughness={0.9} />
        </mesh>
        {Array.from({length: 18}).map((_, i) => (
          <mesh key={i} position={[cut - 2 - i * 5, 0.8, 0]}>
            <boxGeometry args={[0.8, 1.6, 2.2]} />
            <meshStandardMaterial color="#b8b4ac" />
          </mesh>
        ))}
        {[-0.75, 0.75].map((z) => (
          <mesh key={z} position={[-40 + cut / 2, 2.0, z]}>
            <boxGeometry args={[80 + cut, 0.12, 0.12]} />
            <meshStandardMaterial color="#8a8a90" metalness={0.6} />
          </mesh>
        ))}
        {/* 切れた断面 */}
        <mesh position={[cut + 0.2, 1.2, 0]}>
          <boxGeometry args={[0.4, 1.6, 3.6]} />
          <meshStandardMaterial color="#7a6a5a" roughness={1} />
        </mesh>
        {/* 新幹線（先頭は丸い鼻） */}
        <group position={[tx, 2.9, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[-i * 7.4, 0, 0]}>
              <boxGeometry args={[7.2, 1.7, 1.8]} />
              <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
            </mesh>
          ))}
          {[0, 1, 2].map((i) => (
            <mesh key={`s${i}`} position={[-i * 7.4, -0.35, 0]}>
              <boxGeometry args={[7.22, 0.22, 1.82]} />
              <meshStandardMaterial color="#1a4aa8" />
            </mesh>
          ))}
          <mesh position={[4.6, -0.1, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 1]}>
            <coneGeometry args={[0.95, 2.6, 24]} />
            <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={`w${i}`} position={[-i * 7.4, 0.3, 0.91]}>
              <boxGeometry args={[6.4, 0.32, 0.02]} />
              <meshStandardMaterial color="#2a3444" />
            </mesh>
          ))}
        </group>
      </Stage>
    </AbsoluteFill>
  );
};
export const S3: React.FC = () => <Tall><ShinkansenShot d={dur('s3_train')} /></Tall>;

// ---------- 喫茶店のモーニング：コーヒー・厚切りトースト・ゆで卵 → お皿から消える ----------
export const MorningShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-1.6, 3.2, 4.2], look: [0, 0.4, 0], fov: 40},
    {f: d, pos: [1.4, 2.6, 3.4], look: [0, 0.4, 0], fov: 36, ease: LIN},
  ];
  const k = (t: number) => sm((f - vanishAt - t * 25) / 18);
  const glow = (t: number) => Math.sin(k(t) * Math.PI) * 1.8;
  const steam = useMemo(() => Array.from({length: 14}).map((_, i) => ({ph: i * 7, x: (i % 3 - 1) * 0.08})), []);
  return (
    <AbsoluteFill>
      <Stage bg="#3a2a20" shadows={false} fog={['#3a2a20', 8, 20]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe8c8', '#3a2010', 0.9]} />
        <ambientLight intensity={0.35} />
        <pointLight position={[1, 4, 2]} intensity={26} distance={12} color="#ffe0b0" />
        {/* 木のテーブル */}
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[8, 0.2, 5]} />
          <meshStandardMaterial color="#7a4a2a" roughness={0.7} />
        </mesh>
        {/* お皿 */}
        <mesh position={[0.2, 0.03, 0.2]}>
          <cylinderGeometry args={[1.3, 1.2, 0.06, 40]} />
          <meshStandardMaterial color="#f4f2ec" roughness={0.4} />
        </mesh>
        {/* 厚切りトースト（バター） */}
        {k(0) < 1 && (
          <group position={[0.1, 0.22, 0.3]} rotation={[0, 0.3, 0]} scale={1 - k(0)}>
            <mesh>
              <boxGeometry args={[1.1, 0.34, 1.0]} />
              <meshStandardMaterial color="#c88a3a" roughness={0.8} emissive="#ffd890" emissiveIntensity={glow(0)} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.98, 0.02, 0.88]} />
              <meshStandardMaterial color="#e8c070" roughness={0.6} />
            </mesh>
            <mesh position={[0.1, 0.21, 0.05]}>
              <boxGeometry args={[0.3, 0.06, 0.24]} />
              <meshStandardMaterial color="#f8e8a0" roughness={0.4} />
            </mesh>
          </group>
        )}
        {/* ゆで卵 */}
        {k(1) < 1 && (
          <group position={[0.95, 0.06, -0.2]} scale={1 - k(1)}>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.2, 0.14, 0.24, 20]} />
              <meshStandardMaterial color="#e8e4dc" />
            </mesh>
            <mesh position={[0, 0.38, 0]} scale={[0.22, 0.3, 0.22]}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial color="#f8f2e4" roughness={0.5} emissive="#ffd890" emissiveIntensity={glow(1)} />
            </mesh>
          </group>
        )}
        {/* コーヒー */}
        {k(2) < 1 && (
          <group position={[-1.7, 0, -0.1]} scale={1 - k(2)}>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.6, 0.55, 0.04, 32]} />
              <meshStandardMaterial color="#f4f2ec" />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.36, 0.28, 0.55, 32]} />
              <meshStandardMaterial color="#f4f2ec" roughness={0.35} emissive="#ffd890" emissiveIntensity={glow(2)} />
            </mesh>
            <mesh position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.32, 32]} />
              <meshStandardMaterial color="#3a2010" roughness={0.2} />
            </mesh>
            <mesh position={[0.42, 0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.13, 0.04, 8, 16]} />
              <meshStandardMaterial color="#f4f2ec" />
            </mesh>
            {steam.map((s, i) => {
              const t = ((f + s.ph) * 0.02) % 1;
              const o = 0.18 * Math.sin(t * Math.PI) * (1 - k(2));
              return (
                <mesh key={i} position={[s.x + Math.sin(f * 0.06 + i) * 0.05, 0.7 + t * 1.2, 0]} scale={0.06 + t * 0.12}>
                  <sphereGeometry args={[1, 8, 6]} />
                  <meshBasicMaterial color="#ffffff" transparent opacity={o} depthWrite={false} />
                </mesh>
              );
            })}
          </group>
        )}
      </Stage>
    </AbsoluteFill>
  );
};
export const S4: React.FC = () => <Tall><Morning2 d={dur('s4_morning')} vanishAt={80} /></Tall>;
export const S5: React.FC = () => <Tall><NagoyaCastleShot d={dur('s5_castle')} vanishAt={60} /></Tall>;

// ---------- オチ：東京も京都も大阪もない地図。次の首都は…福岡？ ----------
const CITY: Record<string, {lon: number; lat: number; dx: number; dy: number}> = {
  福岡: {lon: 130.4, lat: 33.59, dx: -30, dy: -96},
  仙台: {lon: 140.87, lat: 38.27, dx: 30, dy: -40},
  札幌: {lon: 141.35, lat: 43.06, dx: 30, dy: -30},
  広島: {lon: 132.46, lat: 34.39, dx: 10, dy: 24},
  金沢: {lon: 136.65, lat: 36.56, dx: -150, dy: -40},
};
export const S6: React.FC = () => {
  const f = useCurrentFrame();
  const d = dur('s6_end');
  const keys = camMove(camOver(137.4, 34.3, 0.62, 3, 40), camOver(130.6, 32.4, 0.4, 3, 40))(d);
  const mid = camOver(136.4, 34.6, 1.0, 3, 40);
  const kk: CamKey[] = [keys[0], {f: 214, ...mid, ease: LIN}, {...keys[1], f: 305}, {...camOver(130.5, 32.55, 0.36, 3, 40), f: d, ease: LIN}];
  const mark = (lon: number, lat: number, label: string, at: number, dx = 34, dy = -28) => {
    const p = project(kk, f, surf(lon, lat, SPIN_JP, 1.002), 1080, 1920);
    const x = sm((f - at) / 16);
    const o = 1 - sm((f - 120) / 20);
    if (o <= 0.001) return null;
    return (
      <div key={label} style={{position: 'absolute', left: p.x, top: p.y, opacity: o}}>
        <div style={{position: 'absolute', left: -24, top: -24, width: 48, height: 48, borderRadius: 24, border: '6px solid #ff4a3a', boxSizing: 'border-box'}} />
        <div data-telop="tag" style={{position: 'absolute', left: dx, top: dy, whiteSpace: 'nowrap', background: 'rgba(10,14,24,0.82)', borderRadius: 10, padding: '4px 14px', fontFamily: SANS, fontWeight: 900, fontSize: 34, color: '#fff'}}>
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
    const isK = k === '福岡';
    const fin = isK ? sm((f - 220) / 14) : 1 - sm((f - 210) / 14);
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
      <EarthView d={d} keys={() => kk} look={() => ({set: 'ai', gone: 1, clouds: 0, spec: 0})} dim={0.2} />
      {mark(139.69, 35.69, '東京', 12, 34, -28)}
      {mark(135.77, 35.01, '京都', 30, -60, -100)}
      {mark(135.5, 34.69, '大阪', 48, -130, 20)}
      {mark(136.9, 35.18, '名古屋', 66, 30, 20)}
      {['仙台', '札幌', '金沢', '広島', '福岡'].map((k, i) => q(k, i))}
    </Tall>
  );
};
