import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';
import {Streets, Buildings, RW, Pedestrians} from '../car/City';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";
const OUTS: Outfit[] = [
  {shirt: '#2a2c34', pants: '#2a2c34'},
  {shirt: '#e8eef5', pants: '#2f3e5c'},
  {shirt: '#c94f4f', pants: '#3b3b44'},
  {shirt: '#4f7fc9', pants: '#c8b79a'},
  {shirt: '#f2c14e', pants: '#30343f'},
  {shirt: '#5aa36e', pants: '#4a3f35'},
];

// ---------- 1. スクランブル交差点：人が半分ずつ光って消える ----------
export const CrossingShot: React.FC<{d: number; halfAt: number}> = ({d, halfAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [10, 22, 30], look: [0, 0, 0], fov: 46},
    {f: d, pos: [6, 18, 26], look: [0, 0, 0], fov: 46, ease: LIN},
  ];
  const crowd = useMemo(() => {
    const r = mulberry32(3);
    return Array.from({length: 160}).map((_, i) => {
      // 交差点を斜めに渡る人の流れ
      const a = [0.78, -0.78, 2.36, -2.36][i % 4];
      return {x0: (r() - 0.5) * 16, z0: (r() - 0.5) * 16, a, sp: 1.1 + r() * 0.4, o: OUTS[i % OUTS.length], gone: i % 2 === 1, t: r()};
    });
  }, []);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows fog={['#d6e2ec', 80, 260]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.4} />
        <SkyDome top="#3f7fcf" horizon="#d8e6f0" sunDir={[0.5, 0.6, 0.4]} radius={380} />
        <hemisphereLight args={['#dceaff', '#8a8070', 0.85]} />
        <ambientLight intensity={0.2} />
        <primitive object={tgt} />
        <directionalLight position={[40, 60, 30]} target={tgt} intensity={2.4} color="#fff2dc" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-far={200} shadow-bias={-0.0003} />
        <Streets green={false} />
        {/* スクランブルの斜めの横断歩道 */}
        {[0.785, -0.785].map((ry) => (
          <group key={ry} rotation={[0, ry, 0]}>
            {Array.from({length: 12}).map((_, i) => (
              <mesh key={i} position={[-8 + i * 1.45, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.6, 3.6]} />
                <meshStandardMaterial color="#f0eee6" roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
        <Buildings seed={1} />
        {crowd.map((p, i) => {
          const dist = ((p.sp * f) / 30 + p.t * 16) % 16 - 8;
          const x = p.x0 * 0.4 + Math.cos(p.a) * dist, z = p.z0 * 0.4 + Math.sin(p.a) * dist;
          const k = p.gone ? sm((f - halfAt - (i % 20) * 1.5) / 14) : 0;
          if (k >= 1) return null;
          return (
            <group key={i} position={[x, 0.02, z]}>
              <group scale={[1 - k * 0.6, 1 - k, 1 - k * 0.6]}>
                <Human rotation={[0, Math.atan2(Math.cos(p.a), Math.sin(p.a)), 0]} outfit={p.o} p={walkPose((dist / 1.5) * Math.PI * 2)} />
              </group>
              {k > 0 &&
                Array.from({length: 6}).map((_, j) => {
                  const r = mulberry32(i * 7 + j);
                  return (
                    <mesh key={j} position={[(r() - 0.5) * 0.5, 0.5 + r() * 1.2 + k * 1.5, (r() - 0.5) * 0.5]} scale={0.05 * Math.sin(k * Math.PI)}>
                      <sphereGeometry args={[1, 6, 4]} />
                      <meshBasicMaterial color="#fff0c0" toneMapped={false} />
                    </mesh>
                  );
                })}
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 2. 空き家と廃校：草がのびた住宅街、閉じた校門 ----------
export const EmptyTownShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-3, 1.7, 16], look: [2, 2.5, -10], fov: 52},
    {f: d, pos: [-1.5, 1.8, 11], look: [2, 2.5, -10], fov: 50, ease: LIN},
  ];
  const houses = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: 14}).map((_, i) => ({x: (i % 2 ? 1 : -1) * (7 + r() * 2), z: -40 + Math.floor(i / 2) * 9, empty: r() < 0.6, c: ['#d8d0c0', '#c8c4bc', '#e0d8cc'][i % 3]}));
  }, []);
  const weeds = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 260}).map(() => ({x: (r() < 0.5 ? -1 : 1) * (3.5 + r() * 9), z: -45 + r() * 60, h: 0.3 + r() * 0.8}));
  }, []);
  const school = canvasTex('hp_school', 256, 256, (g) => {
    g.fillStyle = '#d8d0c0';
    g.fillRect(0, 0, 256, 256);
    for (let y = 20; y < 256; y += 80)
      for (let x = 16; x < 256; x += 60) {
        g.fillStyle = '#3a4048';
        g.fillRect(x, y, 44, 44);
        g.fillStyle = 'rgba(180,200,210,0.4)';
        g.fillRect(x + 4, y + 4, 16, 36);
      }
    g.fillStyle = 'rgba(80,60,40,0.25)';
    for (let i = 0; i < 20; i++) g.fillRect(i * 13, 0, 3, 256);
  }, [4, 1]);
  return (
    <AbsoluteFill>
      <Stage bg="#c8c0b0" shadows fog={['#d0c8b8', 30, 120]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.3} />
        <SkyDome top="#8a9ab0" horizon="#e8e0d0" sunDir={[-0.4, 0.4, -0.6]} sunColor="#ffd8a8" sunPower={4} radius={300} />
        <hemisphereLight args={['#e8e0d0', '#6a6448', 0.8]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[-30, 30, -20]} intensity={1.8} color="#ffd8a8" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#7a8a5a" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -10]} receiveShadow>
          <planeGeometry args={[5, 120]} />
          <meshStandardMaterial color="#6a6a68" roughness={0.9} />
        </mesh>
        {/* ひび割れた道 */}
        {Array.from({length: 14}).map((_, i) => (
          <mesh key={`c${i}`} position={[(mulberry32(i)() - 0.5) * 3, 0.02, -40 + i * 4]} rotation={[-Math.PI / 2, 0, mulberry32(i + 1)() * 3]}>
            <planeGeometry args={[1.4, 0.04]} />
            <meshBasicMaterial color="#3a3a38" />
          </mesh>
        ))}
        {houses.map((h, i) => (
          <group key={i} position={[h.x, 0, h.z]} rotation={[0, h.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
            <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[6, 5, 6]} />
              <meshStandardMaterial color={h.empty ? new THREE.Color(h.c).multiplyScalar(0.8) : h.c} roughness={0.95} />
            </mesh>
            <mesh position={[0, 5.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[4.6, 1.8, 4]} />
              <meshStandardMaterial color={h.empty ? '#5a5048' : '#4a4e58'} roughness={0.7} />
            </mesh>
            {/* 雨戸が閉まった窓 / ふつうの窓 */}
            {[1.4, 3.6].map((y) =>
              [-1.5, 1.5].map((x) => (
                <mesh key={`${y}${x}`} position={[x, y, 3.01]}>
                  <planeGeometry args={[1.3, 1.0]} />
                  <meshStandardMaterial color={h.empty ? '#8a8478' : '#3a4a5a'} roughness={h.empty ? 0.9 : 0.2} />
                </mesh>
              )),
            )}
            {h.empty && (
              <mesh position={[0, 0.9, 3.05]}>
                <planeGeometry args={[1.6, 0.4]} />
                <meshStandardMaterial map={canvasTex('hp_sign', 256, 64, (g) => {
                  g.fillStyle = '#f4f0e0';
                  g.fillRect(0, 0, 256, 64);
                  g.fillStyle = '#c8202a';
                  g.font = `900 40px ${SANS}`;
                  g.textAlign = 'center';
                  g.fillText('空き家', 128, 46);
                })} />
              </mesh>
            )}
          </group>
        ))}
        {/* 雑草 */}
        {weeds.map((w, i) => (
          <mesh key={`w${i}`} position={[w.x, w.h / 2, w.z]} rotation={[0, i, Math.sin(f * 0.05 + i) * 0.1]} castShadow>
            <coneGeometry args={[0.15, w.h, 5]} />
            <meshStandardMaterial color={i % 3 ? '#6a8a3a' : '#8a9a4a'} roughness={1} />
          </mesh>
        ))}
        {/* 突き当たりの廃校（閉じた門、時計の止まった校舎） */}
        <group position={[3, 0, -52]}>
          <mesh position={[0, 5, 0]} castShadow>
            <boxGeometry args={[24, 10, 7]} />
            <meshStandardMaterial map={school} roughness={0.95} />
          </mesh>
          <mesh position={[0, 11, 0]} castShadow>
            <boxGeometry args={[4, 2.4, 5]} />
            <meshStandardMaterial color="#c8c0b0" roughness={0.95} />
          </mesh>
          {[-2.5, 2.5].map((x) => (
            <mesh key={x} position={[x, 1, 8]} castShadow>
              <boxGeometry args={[0.6, 2, 0.6]} />
              <meshStandardMaterial color="#a8a098" />
            </mesh>
          ))}
          <mesh position={[0, 0.8, 8]}>
            <boxGeometry args={[4.4, 1.6, 0.05]} />
            <meshStandardMaterial color="#6a6c70" metalness={0.6} wireframe />
          </mesh>
        </group>
        {/* 歩くお年寄りが一人 */}
        {(() => {
          const w = walkAlong({x: 0.8, z0: 2, dir: -1, speed: 0.6, zMin: -40, zMax: 10}, f);
          return <Human position={w.pos} rotation={[0, w.ry, 0]} outfit={{shirt: '#8a7a6a', pants: '#4a4a4a', hair: '#d8d8d8'}} p={{...walkPose(w.phase, 0.6), spine: 0.25}} />;
        })()}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. 満員電車 → がらがらの電車（ホームで） ----------
const trainTex = () =>
  canvasTex('hp_train', 512, 128, (g) => {
    g.fillStyle = '#d8dce0';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#e87a2a';
    g.fillRect(0, 88, 512, 12);
    g.fillStyle = '#1e2a34';
    for (let x = 20; x < 500; x += 64) g.fillRect(x, 26, 44, 40);
    g.fillStyle = '#8a8e94';
    [100, 260, 420].forEach((x) => g.fillRect(x, 22, 26, 80));
  });
export const PlatformShot: React.FC<{d: number; crowd: number; trainGoneAt?: number}> = ({d, crowd, trainGoneAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-12, 2.4, 6], look: [6, 1.2, -1], fov: 52},
    {f: d, pos: [-9, 2.6, 6.5], look: [8, 1.2, -1], fov: 52, ease: LIN},
  ];
  const ppl = useMemo(() => {
    const r = mulberry32(crowd > 0.5 ? 2 : 9);
    const n = Math.round(6 + crowd * 70);
    return Array.from({length: n}).map((_, i) => ({x: -14 + r() * 30, z: -0.2 + r() * 3.8, ry: Math.PI + (r() - 0.5) * 0.8, o: OUTS[i % OUTS.length]}));
  }, [crowd]);
  const tex = trainTex();
  // 電車：走り去って、もう来ない（廃線）
  const tx = trainGoneAt === undefined ? 0 : Math.max(0, f - trainGoneAt) ** 2 * 0.006;
  const sign = canvasTex(`hp_sign_${trainGoneAt === undefined ? 0 : 1}`, 512, 160, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 160);
    g.fillStyle = '#1e3a6a';
    g.font = `900 64px ${SANS}`;
    g.textAlign = 'center';
    g.fillText(trainGoneAt === undefined ? 'つぎの電車  7:32' : 'つぎの電車  —', 256, 70);
    if (trainGoneAt !== undefined) {
      g.fillStyle = '#c8202a';
      g.font = `900 40px ${SANS}`;
      g.fillText('この路線は廃止されました', 256, 130);
    }
  });
  return (
    <AbsoluteFill>
      <Stage bg="#c8d8e8" shadows fog={['#d8e2ec', 30, 120]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.5} />
        <SkyDome top="#6a9ad8" horizon="#e8eef4" radius={300} />
        <hemisphereLight args={['#f0f4ff', '#8a8680', 0.8]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[20, 30, 20]} intensity={1.8} color="#fff4e0" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 60]} />
          <meshStandardMaterial color="#6a6864" roughness={1} />
        </mesh>
        {/* ホーム */}
        <mesh position={[0, 0.55, 1.6]} castShadow receiveShadow>
          <boxGeometry args={[60, 1.1, 4.4]} />
          <meshStandardMaterial color="#c8c4bc" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.105, -0.45]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 0.3]} />
          <meshStandardMaterial color="#e8c030" />
        </mesh>
        <mesh position={[0, 4.8, 2]} castShadow>
          <boxGeometry args={[60, 0.2, 5.5]} />
          <meshStandardMaterial color="#e4e4e0" />
        </mesh>
        {Array.from({length: 8}).map((_, i) => (
          <mesh key={i} position={[-26 + i * 8, 2.95, 3.4]} castShadow>
            <boxGeometry args={[0.3, 3.7, 0.3]} />
            <meshStandardMaterial color="#d8d8d4" />
          </mesh>
        ))}
        <mesh position={[2, 3.6, 3.2]} rotation={[0, -0.9, 0]}>
          <planeGeometry args={[3, 0.94]} />
          <meshBasicMaterial map={sign} toneMapped={false} />
        </mesh>
        {/* 電車 */}
        <group position={[tx, 0, -2.2]}>
          {Array.from({length: 4}).map((_, i) => (
            <mesh key={i} position={[-30 + i * 20.5, 2.1, 0]} castShadow>
              <boxGeometry args={[20, 3.4, 2.9]} />
              <meshStandardMaterial map={tex} roughness={0.35} metalness={0.5} />
            </mesh>
          ))}
        </group>
        {[-0.7, 0.7].map((dz) => (
          <mesh key={dz} position={[0, 0.15, -2.2 + dz]}>
            <boxGeometry args={[200, 0.15, 0.08]} />
            <meshStandardMaterial color={trainGoneAt === undefined ? '#9a9ca0' : '#8a5a3a'} metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
        {ppl.map((p, i) => (
          <Human key={i} position={[p.x, 1.1, p.z]} rotation={[0, p.ry, 0]} outfit={p.o} p={pose({head: 0.2, rSh: [0.2, 0.1]})} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 4. 商店街：シャッター通り ----------
export const ShutterShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-1.2, 2.2, 16], look: [0.5, 2.2, -20], fov: 54},
    {f: d, pos: [-0.8, 2.2, 10], look: [0.8, 2.2, -20], fov: 52, ease: LIN},
  ];
  const shutter = canvasTex('hp_shutter', 128, 128, (g) => {
    g.fillStyle = '#9a9ca2';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#7a7c82';
    for (let y = 0; y < 128; y += 8) g.fillRect(0, y, 128, 2);
    g.fillStyle = 'rgba(120,70,40,0.3)';
    g.fillRect(10, 90, 40, 30);
  }, [1, 2]);
  return (
    <AbsoluteFill>
      <Stage bg="#d8d0c0" shadows fog={['#d8d0c0', 20, 70]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#f0e8d8', '#6a6050', 0.8]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[10, 20, 10]} intensity={1.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 100]} />
          <meshStandardMaterial color="#a8a090" roughness={0.9} />
        </mesh>
        {/* アーケードの屋根 */}
        <mesh position={[0, 9.4, -20]}>
          <boxGeometry args={[9, 0.1, 80]} />
          <meshStandardMaterial color="#e8f0f4" transparent opacity={0.7} />
        </mesh>
        {Array.from({length: 10}).map((_, i) => (
          <mesh key={`a${i}`} position={[0, 5.2, -56 + i * 8]}>
            <torusGeometry args={[4.5, 0.07, 6, 24, Math.PI]} />
            <meshStandardMaterial color="#8a8c90" metalness={0.5} />
          </mesh>
        ))}
        {[-1, 1].map((s) =>
          Array.from({length: 10}).map((_, i) => {
            const open = (i * 7 + (s > 0 ? 3 : 0)) % 5 === 0;
            return (
              <group key={`${s}${i}`} position={[s * 4.5, 0, -56 + i * 7.6]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
                <mesh position={[0, 3, -1]} castShadow receiveShadow>
                  <boxGeometry args={[7.4, 6, 2]} />
                  <meshStandardMaterial color={['#d8d0c0', '#c8b8a8', '#e0d8cc'][i % 3]} roughness={0.9} />
                </mesh>
                <mesh position={[0, 1.4, 0.01]}>
                  <planeGeometry args={[6.8, 2.8]} />
                  {open ? <meshStandardMaterial color="#ffe8c0" emissive="#ffc880" emissiveIntensity={0.6} /> : <meshStandardMaterial map={shutter} roughness={0.5} metalness={0.4} />}
                </mesh>
                <mesh position={[0, 3.3, 0.02]}>
                  <planeGeometry args={[6, 0.7]} />
                  <meshStandardMaterial color={open ? '#c8402a' : '#7a7068'} />
                </mesh>
              </group>
            );
          }),
        )}
        {/* 歩く人はまばら */}
        {[0, 1].map((i) => {
          const w = walkAlong({x: -1 + i * 2, z0: -10 + i * 15, dir: i ? 1 : -1, speed: 0.8, zMin: -40, zMax: 10}, f);
          return <Human key={i} position={w.pos} rotation={[0, w.ry, 0]} outfit={OUTS[i + 1]} p={walkPose(w.phase)} />;
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export {Pedestrians, RW};
