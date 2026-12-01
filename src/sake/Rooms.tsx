import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';
import {Human, OUTFITS, walkPose, pose} from '../three/Human';
import {Bottle, LIN, lathe, sm, textTex, canvasTex, woodTex} from './kit';

// ---------- ビール工場：ステンレスの発酵タンク、配管、びん詰めライン → 止まる ----------
export const BreweryShot: React.FC<{d: number; stopAt?: number}> = ({d, stopAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-6, 2.6, 6.5], look: [0, 1.6, -1], fov: 48},
    {f: d, pos: [3, 2.2, 6.0], look: [1, 1.4, -1], fov: 44, ease: LIN},
  ];
  const run = stopAt === undefined || f < stopAt ? f : stopAt + (1 - Math.exp(-(f - stopAt) / 10)) * 10;
  const lightsOff = (i: number) => (stopAt === undefined ? 0 : sm((f - stopAt - 20 - i * 7) / 8));
  const tankGeo = useMemo(() => lathe([[0, 0], [0.9, 0.6], [1.0, 1.1], [1.0, 4.2], [0.9, 4.6], [0.4, 4.9], [0, 4.95]], 40), []);
  const floor = canvasTex('brewfloor', 512, 512, (g) => {
    g.fillStyle = '#7a8088';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(5);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.04})`;
      g.fillRect(r() * 512, r() * 512, 3, 3);
    }
  }, [12, 12]);
  return (
    <AbsoluteFill>
      <Stage bg="#20242a" shadows={false} fog={['#2a2e36', 12, 40]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#e8eef8', '#4a4e56', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[4, 12, 8]} intensity={1.8} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial map={floor} roughness={0.35} metalness={0.2} />
        </mesh>
        {/* 発酵タンクの列 */}
        {Array.from({length: 7}).map((_, i) => (
          <group key={i} position={[-9 + i * 3, 1.3, -6]}>
            <mesh geometry={tankGeo}>
              <meshStandardMaterial color="#d8dce2" metalness={0.45} roughness={0.28} emissive="#20242a" emissiveIntensity={0.3} />
            </mesh>
            {[1.2, 2.6, 3.8].map((y) => (
              <mesh key={y} position={[0, y, 0]}>
                <torusGeometry args={[1.0, 0.025, 6, 40]} />
                <meshStandardMaterial color="#9aa0a8" metalness={0.9} roughness={0.3} />
              </mesh>
            ))}
            {/* 脚とバルブ */}
            {[0, 1, 2].map((k) => (
              <mesh key={k} position={[Math.cos(k * 2.1) * 0.85, -0.25, Math.sin(k * 2.1) * 0.85]}>
                <cylinderGeometry args={[0.05, 0.05, 2.6, 8]} />
                <meshStandardMaterial color="#8a9098" metalness={0.8} />
              </mesh>
            ))}
            <mesh position={[0, 5.2, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.6, 10]} />
              <meshStandardMaterial color="#b8bcc2" metalness={0.9} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {/* 配管 */}
        {[6.9, 7.3].map((y, k) => (
          <mesh key={y} position={[0, y, -6 + k * 0.4]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 30, 12]} />
            <meshStandardMaterial color={k ? '#b8bcc2' : '#c87a3a'} metalness={0.85} roughness={0.3} />
          </mesh>
        ))}
        {/* 天井の照明 */}
        {Array.from({length: 8}).map((_, i) => {
          const on = 1 - lightsOff(i) * 0.85;
          return (
            <group key={`l${i}`} position={[-12 + i * 3.6, 7.2, 0]}>
              <mesh>
                <boxGeometry args={[2.4, 0.1, 0.5]} />
                <meshBasicMaterial color={new THREE.Color('#ffffff').multiplyScalar(on)} toneMapped={false} />
              </mesh>
              {i % 2 === 0 && <pointLight position={[0, -1, 0]} intensity={14 * on} distance={14} />}
            </group>
          );
        })}
        {/* びん詰めライン */}
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[30, 0.12, 0.6]} />
          <meshStandardMaterial color="#9aa0a8" metalness={0.7} roughness={0.3} />
        </mesh>
        {[-0.32, 0.32].map((z) => (
          <mesh key={z} position={[0, 0.96, z]}>
            <boxGeometry args={[30, 0.1, 0.04]} />
            <meshStandardMaterial color="#c8ccd2" metalness={0.8} />
          </mesh>
        ))}
        {Array.from({length: 26}).map((_, i) => (
          <mesh key={`leg${i}`} position={[-14 + i * 1.12, 0.42, 0]}>
            <boxGeometry args={[0.06, 0.84, 0.5]} />
            <meshStandardMaterial color="#6a7078" metalness={0.6} />
          </mesh>
        ))}
        {Array.from({length: 70}).map((_, i) => {
          const x = ((i * 0.42 + run * 0.035) % 29.4) - 14.7;
          return <Bottle key={`b${i}`} kind="beer" p={[x, 0.91, 0]} s={1.25} hue={1} />;
        })}
        {/* 打栓機 */}
        <group position={[2, 0, 0]}>
          <mesh position={[0, 1.8, 0]}>
            <boxGeometry args={[1.6, 1.6, 1.2]} />
            <meshStandardMaterial color="#d8dce0" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.8, 0.61]}>
            <planeGeometry args={[1.2, 0.5]} />
            <meshBasicMaterial color={stopAt !== undefined && f > stopAt ? '#ff3a2a' : '#3aff8a'} toneMapped={false} />
          </mesh>
        </group>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 病院：消毒用アルコールのボトル、ベッド、点滴 ----------
export const HospitalShot: React.FC<{d: number; mode: 'sanitizer' | 'care' | 'er'}> = ({d, mode}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] =
    mode === 'sanitizer'
      ? [
          {f: 0, pos: [0.5, 1.25, 0.9], look: [0, 1.0, 0], fov: 36},
          {f: d, pos: [-0.35, 1.2, 0.75], look: [0, 0.98, 0], fov: 32, ease: LIN},
        ]
      : mode === 'care'
        ? [
            {f: 0, pos: [-2.9, 1.9, 3.4], look: [0.3, 0.9, -0.6], fov: 44},
            {f: Math.round(d / 2), pos: [-1.2, 1.5, 3.0], look: [0.4, 0.95, -0.6], fov: 40, ease: LIN},
            {f: d, pos: [0.9, 1.7, 3.1], look: [0.3, 0.9, -0.6], fov: 40, ease: LIN},
          ]
        : [
            {f: 0, pos: [0.6, 1.7, 7.5], look: [-0.3, 1.2, -6], fov: 50},
            {f: d, pos: [-0.5, 1.5, 2.6], look: [0.3, 1.25, -6], fov: 48, ease: LIN},
          ];
  const label = textTex('sanitizer', ['消毒用', 'エタノール'], {w: 256, h: 256, bg: '#ffffff', fg: '#1a5a9a', size: 44, border: '#1a5a9a'});
  const pump = useMemo(() => lathe([[0, 0], [0.05, 0], [0.055, 0.01], [0.055, 0.17], [0.03, 0.2], [0.012, 0.21], [0, 0.21]], 28), []);
  const floor = canvasTex('hospfloor', 512, 512, (g) => {
    g.fillStyle = '#c8d4d8';
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(90,110,120,0.25)';
    g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
    }
  }, [10, 10]);
  const beat = (f * 0.12) % 1;
  return (
    <AbsoluteFill>
      <Stage bg="#dce6ea" shadows={false} fog={['#e4ecee', 6, 24]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffffff', '#a8b4b8', 1.05]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-3, 5, 3]} intensity={1.4} color="#f4f8ff" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial map={floor} roughness={0.3} metalness={0.05} />
        </mesh>
        {/* 壁と手すり */}
        {[-2.2, 2.2].map((x) => (
          <group key={x}>
            <mesh position={[x, 1.5, -4]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
              <planeGeometry args={[20, 3]} />
              <meshStandardMaterial color="#eef2f2" roughness={0.9} />
            </mesh>
            <mesh position={[x * 0.98, 0.9, -4]}>
              <boxGeometry args={[0.05, 0.06, 20]} />
              <meshStandardMaterial color="#9ab8c8" roughness={0.5} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.5, -2.2]}>
          <planeGeometry args={[6, 3]} />
          <meshStandardMaterial color="#e8eef0" roughness={0.9} />
        </mesh>
        {/* 天井の照明 */}
        {Array.from({length: 5}).map((_, i) => (
          <mesh key={i} position={[0, 2.98, 2 - i * 3]}>
            <boxGeometry args={[0.6, 0.04, 1.2]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        ))}
        {/* 消毒用アルコールの台 */}
        <group position={[0, 0, mode === 'er' ? -2 : 0]}>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[0.8, 0.9, 0.4]} />
            <meshStandardMaterial color="#f4f6f6" roughness={0.5} />
          </mesh>
          {[-0.2, 0.15].map((x, i) => (
            <group key={i} position={[x, 0.9, 0]}>
              <mesh geometry={pump}>
                <meshPhysicalMaterial color="#e8f4fa" roughness={0.05} clearcoat={1} transparent opacity={0.7} />
              </mesh>
              <mesh position={[0, 0.085, 0]}>
                <cylinderGeometry args={[0.0555, 0.0555, 0.09, 24, 1, true, -1.2, 2.4]} />
                <meshStandardMaterial map={label} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 0.24, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.06, 10]} />
                <meshStandardMaterial color="#f4f4f4" />
              </mesh>
              <mesh position={[0.025, 0.27, 0]}>
                <boxGeometry args={[0.06, 0.015, 0.025]} />
                <meshStandardMaterial color="#f4f4f4" />
              </mesh>
            </group>
          ))}
        </group>
        {/* ベッドと点滴、心電図モニター */}
        {(mode === 'care' || mode === 'er') && (
          <group position={[mode === 'er' ? -1.2 : 0.6, 0, -1.0]}>
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[0.95, 0.18, 2.0]} />
              <meshStandardMaterial color="#f4f6f8" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.66, 0.1]}>
              <boxGeometry args={[0.9, 0.06, 1.7]} />
              <meshStandardMaterial color="#9ac0d8" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.7, -0.78]}>
              <boxGeometry args={[0.6, 0.12, 0.35]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
            {[-0.45, 0.45].map((x) => (
              <mesh key={x} position={[x, 0.28, 0]}>
                <boxGeometry args={[0.04, 0.5, 1.9]} />
                <meshStandardMaterial color="#b8c0c8" metalness={0.6} />
              </mesh>
            ))}
            <group position={[0.75, 0, -0.5]}>
              <mesh position={[0, 0.9, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 1.8, 8]} />
                <meshStandardMaterial color="#c8ccd0" metalness={0.8} />
              </mesh>
              <mesh position={[0, 1.65, 0]}>
                <boxGeometry args={[0.14, 0.22, 0.04]} />
                <meshPhysicalMaterial color="#e8f4fa" transparent opacity={0.6} roughness={0.1} />
              </mesh>
            </group>
            <group position={[-0.8, 1.2, -0.9]}>
              <mesh>
                <boxGeometry args={[0.42, 0.32, 0.06]} />
                <meshStandardMaterial color="#2a2e34" />
              </mesh>
              {/* 心電図の波 */}
              {Array.from({length: 24}).map((_, i) => {
                const x = -0.18 + i * 0.016;
                const ph = (i / 24 - beat + 1) % 1;
                const y = ph < 0.05 ? 0.07 : ph < 0.08 ? -0.04 : 0;
                return (
                  <mesh key={i} position={[x, y, 0.035]}>
                    <boxGeometry args={[0.014, 0.008, 0.005]} />
                    <meshBasicMaterial color="#3aff8a" toneMapped={false} />
                  </mesh>
                );
              })}
            </group>
          </group>
        )}
        {mode === 'care' && (
          <group position={[0.6, 0.74, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <Human position={[0, -0.85, 0]} outfit={{shirt: '#9ab8d0', pants: '#9ab8d0', hair: '#2a2018'}} p={pose({head: -0.2})} />
          </group>
        )}
        {mode === 'care' && <Human position={[-0.4, 0, -0.3]} rotation={[0, 0.9, 0]} outfit={{shirt: '#f4f6f8', pants: '#3a6a8a', hair: '#1a1410'}} p={pose({rSh: [0.6, 0.1], rEl: 0.9, head: 0.2})} />}
        {mode === 'er' && <Human position={[0.8, 0, 2 - ((f * 0.04) % 9)]} rotation={[0, Math.PI, 0]} outfit={{shirt: '#3a8a8a', pants: '#3a8a8a', hair: '#1a1410'}} p={walkPose(f * 0.22, 1)} />}
        {mode === 'er' && <Human position={[-1.0, 0, -7 + ((f * 0.035) % 9)]} rotation={[0, 0, 0]} outfit={{shirt: '#f4f6f8', pants: '#3a6a8a', hair: '#2a1a10'}} p={walkPose(f * 0.2 + 2, 1)} />}
        {(mode === 'care' || mode === 'er') && (
          <Human position={[1.6 - ((f * 0.025) % 4), 0, -1.9]} rotation={[0, -Math.PI / 2, 0]} outfit={{shirt: '#8ac0d8', pants: '#8ac0d8', hair: '#1a1410'}} p={walkPose(f * 0.2, 0.8)} />
        )}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 夜の裏通り：明かりのもれる扉、運びこまれるケース ----------
export const AlleyShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.9, 1.7, 7.5], look: [0.2, 1.2, -4], fov: 46},
    {f: d, pos: [-0.5, 1.35, 2.6], look: [0.4, 1.3, -4], fov: 42, ease: LIN},
  ];
  const flick = Math.sin(f * 0.9) * Math.sin(f * 0.23) > -0.2 ? 1 : 0.25;
  const brick = canvasTex('brick', 512, 512, (g) => {
    g.fillStyle = '#3a2620';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(3);
    for (let y = 0; y < 512; y += 32)
      for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
        const c = 70 + r() * 40;
        g.fillStyle = `rgb(${c + 30},${c * 0.55},${c * 0.4})`;
        g.fillRect(x + 2, y + 2, 60, 28);
      }
  }, [6, 2]);
  const sign = textTex('alleysign', ['BAR'], {w: 256, h: 96, bg: '#140a06', fg: '#ff8a3a', size: 70});
  const walkerZ = 2 - (f % 160) * 0.035;
  return (
    <AbsoluteFill>
      <Stage bg="#05070c" shadows={false} fog={['#070a12', 6, 22]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#4a5a8a', '#1a1410', 0.3]} />
        <ambientLight intensity={0.08} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6, 40]} />
          <meshStandardMaterial color="#2a2a2e" roughness={0.3} metalness={0.3} />
        </mesh>
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, 3, -6]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[30, 6]} />
            <meshStandardMaterial map={brick} roughness={0.9} />
          </mesh>
        ))}
        {/* 少し開いた扉と、もれる明かり */}
        <group position={[1.58, 0, -3]}>
          <mesh position={[-0.02, 1.05, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.9, 2.1]} />
            <meshBasicMaterial color="#ffb060" toneMapped={false} />
          </mesh>
          <mesh position={[-0.35, 1.05, 0.35]} rotation={[0, -Math.PI / 2 + 0.7, 0]}>
            <boxGeometry args={[0.9, 2.1, 0.05]} />
            <meshStandardMaterial color="#3a2a1e" roughness={0.8} />
          </mesh>
          <pointLight position={[-0.6, 1.4, 0]} intensity={8} distance={6} color="#ffa050" />
          <mesh position={[-0.03, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.7, 0.26]} />
            <meshBasicMaterial map={sign} toneMapped={false} color={new THREE.Color(flick, flick, flick)} />
          </mesh>
          <pointLight position={[-0.3, 2.5, 0]} intensity={3 * flick} distance={4} color="#ff8a3a" />
        </group>
        {/* 木箱とボトル */}
        {[0, 1].map((i) => (
          <group key={i} position={[1.1, 0.25 + i * 0.5, -1.8]}>
            <mesh>
              <boxGeometry args={[0.6, 0.48, 0.45]} />
              <meshStandardMaterial map={woodTex('crate', '#7a5a3a')} roughness={0.9} />
            </mesh>
            {i === 1 && [-0.18, 0, 0.18].map((x) => <Bottle key={x} kind="whisky" p={[x, 0.2, 0]} hue={2} />)}
          </group>
        ))}
        {/* 街灯 */}
        <pointLight position={[-1.2, 3.2, 0]} intensity={5} distance={8} color="#8aa0d0" />
        <mesh position={[-1.4, 3.3, 0]}>
          <sphereGeometry args={[0.12, 12, 8]} />
          <meshBasicMaterial color="#d8e0ff" toneMapped={false} />
        </mesh>
        {/* 歩いていく人（顔は描かない） */}
        <Human position={[0.3, 0, walkerZ]} rotation={[0, Math.PI, 0]} outfit={{shirt: '#1a1c24', pants: '#141418', hair: '#0a0a0a'}} p={walkPose(f * 0.18, 0.8)} />
        {/* 雨 */}
        {Array.from({length: 220}).map((_, i) => {
          const r = mulberry32(i * 3 + 1);
          const x = (r() - 0.5) * 3.2, z = 4 - r() * 14;
          const y = 4.5 - ((f * 0.35 + r() * 4.5) % 4.5);
          return (
            <mesh key={`rn${i}`} position={[x, y, z]} rotation={[0, 0, 0.08]}>
              <boxGeometry args={[0.006, 0.28, 0.006]} />
              <meshBasicMaterial color="#9ab0d8" transparent opacity={0.45} depthWrite={false} />
            </mesh>
          );
        })}
        {/* 水たまりの波紋 */}
        {Array.from({length: 14}).map((_, i) => {
          const r = mulberry32(i * 11 + 5);
          const t = ((f * 0.04 + r()) % 1);
          return (
            <mesh key={`rp${i}`} position={[(r() - 0.5) * 2.6, 0.006, 2 - r() * 10]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.02 + t * 0.18, 0.03 + t * 0.18, 20]} />
              <meshBasicMaterial color="#c8d4f0" transparent opacity={0.35 * (1 - t)} depthWrite={false} />
            </mesh>
          );
        })}
        {/* 濡れた路面のきらめき */}
        {Array.from({length: 20}).map((_, i) => {
          const r = mulberry32(i + 7);
          return (
            <mesh key={i} position={[(r() - 0.5) * 2.4, 0.005, -r() * 12]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.05 + r() * 0.12, 12]} />
              <meshBasicMaterial color="#ffb070" transparent opacity={0.08 + r() * 0.12} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export {OUTFITS};
