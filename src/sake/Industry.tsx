import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {mulberry32} from '../lib/rand';
import {Human, walkPose} from '../three/Human';
import {LIN, lathe, sm, textTex, canvasTex, woodTex} from './kit';

// ---------- ブドウ畑とワイナリー：丘にならぶブドウの垣根、実の房、石造りの醸造所 ----------
export const VineyardShot: React.FC<{d: number; wither?: number; aerial?: boolean; convert?: boolean}> = ({d, wither = 0, aerial = false, convert = false}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = aerial
    ? [
        {f: 0, pos: [-30, 26, 40], look: [0, 0, -10], fov: 44},
        {f: d, pos: [10, 22, 36], look: [4, 0, -12], fov: 42, ease: LIN},
      ]
    : [
        {f: 0, pos: [-3.5, 1.6, 6], look: [0, 1.0, -6], fov: 44},
        {f: d, pos: [-1.2, 1.45, 3.2], look: [0.4, 1.0, -6], fov: 42, ease: LIN},
      ];
  const W = sm(wither);
  const rows = useMemo(() => Array.from({length: 22}).map((_, i) => -24 + i * 2.2), []);
  const grapes = useMemo(() => {
    const r = mulberry32(7);
    const a: {x: number; z: number; y: number}[] = [];
    for (const x of rows) for (let k = 0; k < 26; k++) if (r() < 0.55) a.push({x: x + (r() - 0.5) * 0.3, z: 8 - k * 1.4 + (r() - 0.5) * 0.5, y: 0.75 + r() * 0.25});
    return a;
  }, [rows]);
  const soil = canvasTex('vsoil', 512, 512, (g) => {
    g.fillStyle = '#8a6a4a';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(2);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(${60 + r() * 60},${40 + r() * 40},${20 + r() * 20},0.35)`;
      g.fillRect(r() * 512, r() * 512, 2 + r() * 4, 2 + r() * 4);
    }
  }, [16, 16]);
  const leaf = new THREE.Color('#4f8a32').lerp(new THREE.Color('#a8803a'), W);
  const stone = canvasTex('winerystone', 512, 256, (g) => {
    g.fillStyle = '#c8b898';
    g.fillRect(0, 0, 512, 256);
    const r = mulberry32(4);
    for (let y = 0; y < 256; y += 28)
      for (let x = (y / 28) % 2 ? -30 : 0; x < 512; x += 60) {
        const c = 170 + r() * 50;
        g.fillStyle = `rgb(${c},${c - 14},${c - 34})`;
        g.fillRect(x + 2, y + 2, 56, 24);
      }
  }, [4, 2]);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#e4dcc8', 30, 120]}>
        <CameraRig keys={keys} />
        <SkyDome top="#4a86d0" horizon="#f2e4c8" sunDir={[0.5, 0.3, -0.8]} sunPower={8} radius={300} />
        <hemisphereLight args={['#fff2dc', '#6a5a3a', 1.0]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[20, 18, -30]} intensity={2.6} color="#ffe0b0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial map={soil} roughness={1} />
        </mesh>
        {/* 遠くのなだらかな丘 */}
        {[-60, -20, 25, 70].map((x, i) => (
          <mesh key={i} position={[x, -6, -80]} scale={[40, 18 + i * 3, 26]}>
            <sphereGeometry args={[1, 24, 12]} />
            <meshStandardMaterial color={i % 2 ? '#7a9a52' : '#8aa45a'} roughness={1} />
          </mesh>
        ))}
        {/* 垣根：支柱、針金、葉の帯 */}
        {rows.map((x) => (
          <group key={x} position={[x, 0, 0]}>
            {Array.from({length: 9}).map((_, k) => (
              <mesh key={k} position={[0, 0.7, 8 - k * 4.5]}>
                <boxGeometry args={[0.06, 1.4, 0.06]} />
                <meshStandardMaterial color="#6a5038" roughness={0.9} />
              </mesh>
            ))}
            {/* 針金 */}
            {[0.6, 1.0].map((y) => (
              <mesh key={y} position={[0, y, -10]}>
                <boxGeometry args={[0.012, 0.012, 37]} />
                <meshStandardMaterial color="#8a8a8a" metalness={0.6} />
              </mesh>
            ))}
            {/* 幹 */}
            {Array.from({length: 26}).map((_, k) => (
              <mesh key={`t${k}`} position={[0, 0.35, 8 - k * 1.4]} rotation={[0, 0, ((k * 7) % 5 - 2) * 0.06]}>
                <cylinderGeometry args={[0.03, 0.05, 0.7, 6]} />
                <meshStandardMaterial color="#5a4030" roughness={0.95} />
              </mesh>
            ))}
            {/* 葉のかたまり */}
            {Array.from({length: 70}).map((_, k) => {
              const rr = mulberry32(k * 13 + Math.round(x * 7));
              return (
                <mesh key={`l${k}`} position={[(rr() - 0.5) * 0.5, 0.75 + rr() * 0.5 - W * 0.2, 8 - k * 0.53 + (rr() - 0.5) * 0.3]} scale={[0.16 + rr() * 0.08, (0.12 + rr() * 0.06) * (1 - W * 0.5), 0.16 + rr() * 0.08]} rotation={[rr() * 3, rr() * 3, 0]}>
                  <icosahedronGeometry args={[1, 0]} />
                  <meshStandardMaterial color={leaf.clone().offsetHSL((rr() - 0.5) * 0.03, 0, (rr() - 0.5) * 0.1)} roughness={0.9} flatShading />
                </mesh>
              );
            })}
          </group>
        ))}
        {/* ブドウの房（しおれると落ちる） */}
        {grapes.map((g, i) => (
          <mesh key={i} position={[g.x, g.y - W * 0.6, g.z]} scale={[0.09, 0.14 * (1 - W * 0.4), 0.09]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={new THREE.Color('#4a1e4a').lerp(new THREE.Color('#3a2a20'), W)} roughness={0.4} />
          </mesh>
        ))}
        {/* 石造りのワイナリー */}
        <group position={[16, 0, -40]}>
          <mesh position={[0, 3, 0]}>
            <boxGeometry args={[16, 6, 9]} />
            <meshStandardMaterial map={stone} roughness={0.95} />
          </mesh>
          <mesh position={[0, 7.2, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]}>
            <cylinderGeometry args={[0.01, 6.5, 2.6, 4, 1]} />
            <meshStandardMaterial color="#a8583a" roughness={0.8} />
          </mesh>
          <mesh position={[-6, 6, 0]}>
            <boxGeometry args={[3, 9, 3]} />
            <meshStandardMaterial map={stone} roughness={0.95} />
          </mesh>
          {/* 樽 */}
          {[-2, 0, 2, 4].map((x) => (
            <mesh key={x} position={[x, 0.6, 5]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.6, 0.6, 1.0, 16]} />
              <meshStandardMaterial color="#7a4a2a" roughness={0.8} />
            </mesh>
          ))}
        </group>
        {/* 作物への切りかえ：手前に野菜の列 */}
        {convert &&
          Array.from({length: 8}).map((_, i) => (
            <group key={`v${i}`} position={[-6 + i * 1.6, 0, 3]}>
              {Array.from({length: 6}).map((__, k) => (
                <mesh key={k} position={[0, 0.25 * sm((f - 20 - i * 6 - k * 4) / 30), -k * 1.2]} scale={0.35 * sm((f - 20 - i * 6 - k * 4) / 30) + 0.001}>
                  <sphereGeometry args={[1, 12, 8]} />
                  <meshStandardMaterial color={i % 2 ? '#5aa03a' : '#7ab84a'} roughness={0.8} />
                </mesh>
              ))}
            </group>
          ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- ウイスキー蒸留所：銅のポットスチルと、樽の熟成庫 ----------
export const DistilleryShot: React.FC<{d: number; stopAt?: number}> = ({d, stopAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-7, 3.2, 8], look: [0, 2.4, -1], fov: 46},
    {f: d, pos: [3, 2.6, 7], look: [1, 2.2, -2], fov: 44, ease: LIN},
  ];
  const still = useMemo(() => lathe([[0, 0], [1.2, 0], [1.35, 0.4], [1.4, 1.2], [1.25, 1.9], [0.8, 2.4], [0.45, 2.8], [0.42, 3.6], [0.36, 4.4], [0, 4.45]], 40), []);
  const on = stopAt === undefined ? 1 : 1 - sm((f - stopAt) / 30);
  const floor = woodTex('distfloor', '#4a3020', [6, 6]);
  const barrels = useMemo(() => {
    const a: [number, number, number][] = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) a.push([-9 + i * 1.5, 0.55 + row * 1.08, -8.5]);
    return a;
  }, []);
  const stencil = textTex('barrelmark', ['2016'], {w: 128, h: 64, bg: '#7a4a2a', fg: '#e8d8b0', size: 40});
  return (
    <AbsoluteFill>
      <Stage bg="#1a120c" shadows={false} fog={['#22180f', 10, 34]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe2b8', '#2a1a10', 0.7]} />
        <ambientLight intensity={0.2} />
        <pointLight position={[0, 6, 2]} intensity={30 * (0.4 + 0.6 * on)} distance={18} color="#ffc890" />
        {/* 高い窓からの光 */}
        <directionalLight position={[-6, 10, 4]} intensity={1.6} color="#ffe8c8" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial map={floor} roughness={0.6} />
        </mesh>
        <mesh position={[0, 5, -10]}>
          <planeGeometry args={[40, 10]} />
          <meshStandardMaterial color="#5a3a26" roughness={0.9} />
        </mesh>
        {/* ポットスチル（銅） */}
        {[-4, 0, 4].map((x, i) => (
          <group key={x} position={[x, 0, -1]} scale={1 - i * 0.06}>
            <mesh geometry={still}>
              <meshStandardMaterial color="#c8743a" metalness={0.55} roughness={0.3} emissive="#3a1a08" emissiveIntensity={0.4} />
            </mesh>
            {/* ラインアーム */}
            <mesh position={[0.9, 4.2, 0]} rotation={[0, 0, -1.2]}>
              <cylinderGeometry args={[0.12, 0.16, 2.2, 14]} />
              <meshStandardMaterial color="#c8743a" metalness={0.55} roughness={0.3} />
            </mesh>
            {/* 窓とバルブ */}
            <mesh position={[0, 1.2, 1.38]}>
              <circleGeometry args={[0.2, 20]} />
              <meshStandardMaterial color="#ffd890" emissive="#ff9a3a" emissiveIntensity={1.2 * on} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <cylinderGeometry args={[1.45, 1.5, 0.3, 32]} />
              <meshStandardMaterial color="#3a3a3a" roughness={0.6} />
            </mesh>
          </group>
        ))}
        {/* 熟成庫の樽 */}
        {barrels.map((p, i) => (
          <group key={i} position={p} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.52, 0.52, 0.95, 18]} />
              <meshStandardMaterial map={woodTex('barrel', '#7a4a2a', [3, 1])} roughness={0.8} />
            </mesh>
            {[-0.3, 0.3].map((y) => (
              <mesh key={y} position={[0, y, 0]}>
                <cylinderGeometry args={[0.535, 0.535, 0.06, 18]} />
                <meshStandardMaterial color="#2a2624" metalness={0.6} roughness={0.5} />
              </mesh>
            ))}
            <mesh position={[0, 0.48, 0]} rotation={[0, 0, 0]}>
              <circleGeometry args={[0.5, 18]} />
              <meshStandardMaterial map={stencil} roughness={0.8} />
            </mesh>
          </group>
        ))}
        {/* 立ちのぼる湯気（止まると消える） */}
        {Array.from({length: 18}).map((_, i) => {
          const t = ((f * 0.012 + i / 18) % 1);
          return (
            <mesh key={`s${i}`} position={[-4 + (i % 3) * 4 + Math.sin(f * 0.03 + i) * 0.3, 4.6 + t * 3, -1]} scale={0.3 + t * 0.8}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.12 * Math.sin(t * Math.PI) * on} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 日本酒の酒蔵：白壁と黒い腰板、杉玉、木の大桶 ----------
export const SakeKuraShot: React.FC<{d: number; shutter?: number}> = ({d, shutter}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-9, 2.2, 12], look: [0, 2.6, 0], fov: 46},
    {f: d, pos: [-3, 1.9, 8.5], look: [0, 2.4, 0], fov: 44, ease: LIN},
  ];
  const closeK = shutter === undefined ? 0 : sm((f - shutter) / 30);
  const plaster = canvasTex('plaster', 256, 256, (g) => {
    g.fillStyle = '#f2eee4';
    g.fillRect(0, 0, 256, 256);
    const r = mulberry32(9);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(160,150,130,${r() * 0.08})`;
      g.fillRect(r() * 256, r() * 256, 4, 4);
    }
  }, [4, 2]);
  const yaki = canvasTex('yakisugi', 256, 256, (g) => {
    g.fillStyle = '#1a1614';
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      g.fillStyle = 'rgba(80,70,60,0.35)';
      g.fillRect(x, 0, 2, 256);
    }
  }, [8, 1]);
  const kanban = textTex('kurasign', ['清酒'], {w: 128, h: 320, bg: '#3a2a1a', fg: '#e8d8b0', size: 96, vertical: true, font: "'Noto Serif JP', serif"});
  const noren = textTex('kuranoren', ['酒'], {w: 256, h: 256, bg: '#1e2a4a', fg: '#f2eee4', size: 160, font: "'Noto Serif JP', serif"});
  return (
    <AbsoluteFill>
      <Stage bg="#b8d0e8" shadows={false} fog={['#d8e0e8', 30, 90]}>
        <CameraRig keys={keys} />
        <SkyDome top="#5a8ad0" horizon="#e8eef4" sunDir={[0.4, 0.5, 0.7]} radius={200} />
        <hemisphereLight args={['#f4f8ff', '#6a6050', 1.0]} />
        <ambientLight intensity={0.28} />
        <directionalLight position={[10, 16, 14]} intensity={2.2} color="#fff2dc" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#a8a294" roughness={1} />
        </mesh>
        {/* 蔵の建物：白壁、焼杉の腰板、瓦屋根 */}
        {[0, -12].map((x, b) => (
          <group key={b} position={[x, 0, -2 - b * 2]}>
            <mesh position={[0, 2.6, 0]}>
              <boxGeometry args={[11, 5.2, 6]} />
              <meshStandardMaterial map={plaster} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.9, 3.01]}>
              <planeGeometry args={[11, 1.8]} />
              <meshStandardMaterial map={yaki} roughness={0.9} />
            </mesh>
            <mesh position={[0, 6.0, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.62]}>
              <coneGeometry args={[8.6, 2.4, 4, 1]} />
              <meshStandardMaterial color="#3a3e46" roughness={0.6} metalness={0.2} />
            </mesh>
            {/* なまこ壁ふうの窓 */}
            {[-3, 3].map((wx) => (
              <mesh key={wx} position={[wx, 3.6, 3.02]}>
                <planeGeometry args={[1.0, 0.8]} />
                <meshStandardMaterial color="#2a2624" roughness={0.6} />
              </mesh>
            ))}
          </group>
        ))}
        {/* 入口：のれん、杉玉、看板 */}
        <group position={[0, 0, 1.05]}>
          <mesh position={[0, 1.3, 0]}>
            <planeGeometry args={[2.0, 2.6]} />
            <meshStandardMaterial color="#1a1410" />
          </mesh>
          {/* シャッター（閉まる） */}
          {closeK > 0 && (
            <mesh position={[0, 2.6 - 1.3 * closeK, 0.02]}>
              <planeGeometry args={[2.0, 2.6 * closeK]} />
              <meshStandardMaterial color="#8a8e94" metalness={0.5} roughness={0.5} />
            </mesh>
          )}
          <mesh position={[0, 2.3, 0.05]} rotation={[0.05 + Math.sin(f * 0.05) * 0.03, 0, 0]}>
            <planeGeometry args={[1.8, 0.9]} />
            <meshStandardMaterial map={noren} side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.4, 0.55]}>
            <icosahedronGeometry args={[0.55, 2]} />
            <meshStandardMaterial color={new THREE.Color('#3a6a2a').lerp(new THREE.Color('#8a6a3a'), 0.3)} roughness={1} flatShading />
          </mesh>
          <mesh position={[1.6, 2.4, 0.05]}>
            <planeGeometry args={[0.5, 1.4]} />
            <meshStandardMaterial map={kanban} roughness={0.8} />
          </mesh>
        </group>
        {/* 木の大桶と、酒樽 */}
        {[-3.6, 3.6].map((x) => (
          <group key={x} position={[x, 0, 4]}>
            <mesh position={[0, 0.7, 0]}>
              <cylinderGeometry args={[0.8, 0.72, 1.4, 20]} />
              <meshStandardMaterial map={woodTex('oke', '#b8905a', [3, 1])} roughness={0.8} />
            </mesh>
            {[0.3, 1.1].map((y) => (
              <mesh key={y} position={[0, y, 0]}>
                <torusGeometry args={[0.78, 0.03, 6, 24]} />
                <meshStandardMaterial color="#5a4a2a" roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
        {/* 歩く人（顔は描かない） */}
        <Human position={[-5 + ((f * 0.03) % 10), 0, 5.5]} rotation={[0, Math.PI / 2, 0]} outfit={{shirt: '#2a3a5a', pants: '#2a2a30', hair: '#1a1410'}} p={walkPose(f * 0.18, 0.7)} />
      </Stage>
    </AbsoluteFill>
  );
};
