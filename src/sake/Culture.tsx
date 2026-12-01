import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {mulberry32} from '../lib/rand';
import {Human, OUTFITS, walkPose, pose} from '../three/Human';
import {Mug, LIN, lathe, sm, canvasTex, woodTex, textTex} from './kit';

const sit = (rSh = 0.6, rEl = 1.0) => pose({lHip: [1.45, 0.05], rHip: [1.45, 0.05], lKn: -1.45, rKn: -1.45, rSh: [rSh, 0.1], rEl, lSh: [0.3, 0.1], lEl: 0.6});

// ---------- オクトーバーフェストのテント：長いテーブル、ジョッキ、青白の飾り ----------
export const OktoberfestShot: React.FC<{d: number; fade?: number}> = ({d, fade}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-4.5, 2.3, 4.6], look: [0, 1.2, -4], fov: 50},
    {f: d, pos: [1.5, 2.1, 4.0], look: [1, 1.1, -5], fov: 46, ease: LIN},
  ];
  const k = fade === undefined ? 0 : sm((f - fade) / 50);
  const flags = canvasTex('bavaria', 256, 256, (g) => {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        g.fillStyle = (x + y) % 2 ? '#2a6ad8' : '#f4f4f4';
        g.save();
        g.translate(x * 32 + 16, y * 32 + 16);
        g.rotate(Math.PI / 4);
        g.fillRect(-16, -16, 32, 32);
        g.restore();
      }
  }, [8, 1]);
  const people = useMemo(() => {
    const r = mulberry32(3);
    const a: {x: number; z: number; side: number; o: number; ph: number}[] = [];
    for (let t = 0; t < 4; t++) for (let i = 0; i < 7; i++) for (const side of [-1, 1]) if (r() < 0.7) a.push({x: -6 + i * 1.7 + (r() - 0.5) * 0.3, z: -t * 3.2 + side * 0.7, side, o: Math.floor(r() * 6), ph: r() * 6});
    return a;
  }, []);
  const wood = woodTex('bench', '#9a6a3a', [4, 1]);
  return (
    <AbsoluteFill>
      <Stage bg="#2a1a10" shadows={false} fog={['#3a2414', 10, 34]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe8c0', '#3a2010', 0.75 * (1 - k * 0.5)]} />
        <ambientLight intensity={0.22} />
        {/* テントの天井（布のたわみ）と柱 */}
        {Array.from({length: 8}).map((_, i) => (
          <mesh key={i} position={[-14 + i * 4, 7.2, -5]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[2.2, 2.2, 22, 24, 1, true, Math.PI / 2, Math.PI]} />
            <meshStandardMaterial color="#f4efe4" side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        ))}
        {[-12, -6, 0, 6, 12].map((x) => (
          <mesh key={x} position={[x, 3.5, -5]}>
            <cylinderGeometry args={[0.15, 0.15, 7, 10]} />
            <meshStandardMaterial map={wood} />
          </mesh>
        ))}
        {/* 青白の飾り（ガーランド） */}
        {Array.from({length: 7}).map((_, i) => (
          <mesh key={`g${i}`} position={[-12 + i * 4, 6.0 - Math.sin((i / 6) * Math.PI) * 0.3, -5]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[22, 0.4]} />
            <meshStandardMaterial map={flags} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {/* 吊りランプ */}
        {Array.from({length: 10}).map((_, i) => (
          <group key={`l${i}`} position={[-12 + (i % 5) * 6, 5.2, -1 - Math.floor(i / 5) * 7]}>
            <mesh>
              <sphereGeometry args={[0.25, 14, 10]} />
              <meshBasicMaterial color={new THREE.Color('#ffd890').multiplyScalar(1 - k * 0.7)} toneMapped={false} />
            </mesh>
            <pointLight intensity={8 * (1 - k * 0.7)} distance={9} color="#ffc070" />
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial map={woodTex('tentfloor', '#7a5a3a', [8, 8])} roughness={0.9} />
        </mesh>
        {/* 長いテーブルとベンチ */}
        {[0, 1, 2, 3].map((t) => (
          <group key={t} position={[0, 0, -t * 3.2]}>
            <mesh position={[0, 0.75, 0]}>
              <boxGeometry args={[13, 0.06, 0.9]} />
              <meshStandardMaterial map={wood} roughness={0.6} />
            </mesh>
            {[-0.7, 0.7].map((z) => (
              <mesh key={z} position={[0, 0.45, z]}>
                <boxGeometry args={[13, 0.05, 0.3]} />
                <meshStandardMaterial map={wood} roughness={0.6} />
              </mesh>
            ))}
            {/* ジョッキ（大きなマス）とプレッツェル */}
            {Array.from({length: 12}).map((_, i) => (
              <Mug key={i} p={[-5.8 + i * 1.05, 0.78, (i % 2 ? 0.2 : -0.2)]} s={1.6} fill={0.9 * (1 - k)} foam={1 - k} />
            ))}
            {Array.from({length: 5}).map((_, i) => (
              <mesh key={`p${i}`} position={[-4.6 + i * 2.4, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.1, 0.035, 8, 16]} />
                <meshStandardMaterial color="#8a4a1a" roughness={0.6} />
              </mesh>
            ))}
          </group>
        ))}
        {/* 座っている人々（顔は描かない） */}
        {people.map((p, i) => (
          <Human key={i} position={[p.x, 0, p.z]} rotation={[0, p.side > 0 ? Math.PI : 0, 0]} outfit={OUTFITS[p.o]} p={sit(0.7 + Math.sin(f * 0.06 + p.ph) * 0.3 * (1 - k), 1.0)} scale={0.95} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 結婚式：シャンパンタワー → 乾杯はジュースのグラスに ----------
export const WeddingShot: React.FC<{d: number; swapAt?: number}> = ({d, swapAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 1.9, 3.2], look: [0, 1.2, 0], fov: 40},
    {f: d, pos: [-0.6, 1.75, 2.5], look: [0, 1.2, 0], fov: 36, ease: LIN},
  ];
  const sw = swapAt === undefined ? 0 : sm((f - swapAt) / 30);
  const coupe = useMemo(() => lathe([[0, 0], [0.04, 0], [0.04, 0.005], [0.006, 0.012], [0.006, 0.08], [0.012, 0.085], [0.05, 0.1], [0.055, 0.115], [0.052, 0.115], [0.045, 0.1], [0, 0.092]], 28), []);
  const glasses = useMemo(() => {
    const a: [number, number, number][] = [];
    const levels = [4, 3, 2, 1];
    levels.forEach((n, lv) => {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a.push([(i - (n - 1) / 2) * 0.11, 0.95 + lv * 0.115, (j - (n - 1) / 2) * 0.11]);
    });
    return a;
  }, []);
  const liquid = new THREE.Color('#f4d870').lerp(new THREE.Color('#ff8a3a'), sw);
  return (
    <AbsoluteFill>
      <Stage bg="#f4ece0" shadows={false} fog={['#f2e8dc', 6, 18]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#fff6ea', '#c8b8a0', 1.0]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 3, 1.5]} intensity={14} distance={8} color="#fff0d8" />
        {/* 会場：白いカーテンと花、シャンデリアの光 */}
        <mesh position={[0, 2, -2.5]}>
          <planeGeometry args={[12, 5]} />
          <meshStandardMaterial color="#f8f4ee" roughness={0.9} />
        </mesh>
        {Array.from({length: 14}).map((_, i) => (
          <mesh key={i} position={[-3.6 + i * 0.55, 2.2, -2.45]}>
            <cylinderGeometry args={[0.18, 0.22, 4.4, 10, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color="#fbf8f2" side={THREE.DoubleSide} roughness={0.95} />
          </mesh>
        ))}
        {Array.from({length: 30}).map((_, i) => {
          const r = mulberry32(i + 3);
          return (
            <mesh key={`fl${i}`} position={[-2 + r() * 4, 0.95 + r() * 0.1, -1 + r() * 0.3]} scale={0.06 + r() * 0.04}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color={['#f4c8d0', '#ffffff', '#f8e0a8'][i % 3]} roughness={0.8} />
            </mesh>
          );
        })}
        {/* テーブル */}
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 0.9, 40]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </mesh>
        {/* シャンパンタワー（中身はジュースに変わる） */}
        {glasses.map((p, i) => (
          <group key={i} position={p}>
            <mesh geometry={coupe}>
              <meshPhysicalMaterial color="#f4fafc" roughness={0.03} clearcoat={1} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.098, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.046, 24]} />
              <meshStandardMaterial color={liquid} emissive={liquid} emissiveIntensity={0.3} transparent opacity={0.85} />
            </mesh>
          </group>
        ))}
        {/* 新郎新婦（うしろ姿・顔は描かない） */}
        <Human position={[-1.05, 0, 0.55]} rotation={[0, Math.PI - 0.6, 0]} outfit={{shirt: '#1a1a1e', pants: '#1a1a1e', hair: '#1a1410'}} p={pose({rSh: [1.6, 0.2], rEl: 0.4})} />
        <Human position={[1.05, 0, 0.55]} rotation={[0, Math.PI + 0.6, 0]} outfit={{shirt: '#fbf8f2', pants: '#fbf8f2', hair: '#2a1a10'}} longHair p={pose({lSh: [1.6, 0.2], lEl: 0.4})} />
        {/* 舞う光の粒 */}
        {Array.from({length: 30}).map((_, i) => {
          const r = mulberry32(i + 50);
          return (
            <mesh key={`s${i}`} position={[-2 + r() * 4, 0.6 + ((f * 0.01 + r()) % 1) * 2.4, -1.5 + r() * 2]} scale={0.012}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#fff4d0" toneMapped={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 公園：バーベキューとフリスビーを楽しむ友人たち（お酒なしのつきあい） ----------
export const ParkShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-5, 1.9, 6.5], look: [0.5, 1.0, 0], fov: 46},
    {f: d, pos: [-1.5, 1.8, 6.0], look: [1.5, 1.0, 0], fov: 44, ease: LIN},
  ];
  const grass = canvasTex('parkgrass', 512, 512, (g) => {
    g.fillStyle = '#6a9a4a';
    g.fillRect(0, 0, 512, 512);
    const r = mulberry32(4);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(${40 + r() * 60},${100 + r() * 60},${30 + r() * 30},0.4)`;
      g.fillRect(r() * 512, r() * 512, 2, 4);
    }
  }, [20, 20]);
  const t = (f % 70) / 70;
  const discX = -3 + t * 6, discY = 1.4 + Math.sin(t * Math.PI) * 1.2;
  const trees = useMemo(() => {
    const r = mulberry32(6);
    return Array.from({length: 16}).map(() => ({x: -30 + r() * 60, z: -12 - r() * 16, s: 2 + r() * 1.6}));
  }, []);
  const banner = textTex('parkdrinks', ['ソフトドリンク'], {w: 512, h: 96, bg: '#f4efe2', fg: '#2a6a3a', size: 54});
  return (
    <AbsoluteFill>
      <Stage bg="#a8cce8" shadows={false} fog={['#d8e6ee', 30, 90]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3f7fcf" horizon="#e0ecf4" sunDir={[0.4, 0.5, 0.6]} radius={200} />
        <hemisphereLight args={['#f4faff', '#5a7a3a', 1.05]} />
        <ambientLight intensity={0.28} />
        <directionalLight position={[10, 16, 10]} intensity={2.2} color="#fff4e0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial map={grass} roughness={1} />
        </mesh>
        {trees.map((tr, i) => (
          <group key={i} position={[tr.x, 0, tr.z]}>
            <mesh position={[0, tr.s * 0.8, 0]}>
              <cylinderGeometry args={[0.2, 0.3, tr.s * 1.6, 8]} />
              <meshStandardMaterial color="#5a4030" />
            </mesh>
            <mesh position={[0, tr.s * 2, 0]} scale={tr.s}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color={i % 2 ? '#4a7a3a' : '#5a8a42'} roughness={0.9} flatShading />
            </mesh>
          </group>
        ))}
        {/* レジャーシートとバーベキュー */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0.01, 1.5]}>
          <planeGeometry args={[3, 2.2]} />
          <meshStandardMaterial color="#3a8ad8" roughness={0.8} />
        </mesh>
        <group position={[4.8, 0, -0.4]}>
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[1.0, 0.25, 0.5]} />
            <meshStandardMaterial color="#2a2a2a" metalness={0.5} roughness={0.5} />
          </mesh>
          {[-0.4, 0.4].map((x) => (
            <mesh key={x} position={[x, 0.35, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.7, 6]} />
              <meshStandardMaterial color="#3a3a3a" />
            </mesh>
          ))}
          {Array.from({length: 10}).map((_, i) => {
            const tt = ((f * 0.02 + i / 10) % 1);
            return (
              <mesh key={i} position={[Math.sin(i) * 0.2, 0.9 + tt * 2, 0]} scale={0.1 + tt * 0.3}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.18 * Math.sin(tt * Math.PI)} depthWrite={false} />
              </mesh>
            );
          })}
          <Human position={[0, 0, 0.8]} rotation={[0, Math.PI, 0]} outfit={OUTFITS[2]} p={pose({rSh: [0.9, 0.1], rEl: 0.8, lSh: [0.6, 0.1], lEl: 0.9})} />
        </group>
        {/* ドリンクのクーラーボックス */}
        <group position={[2.2, 0, 1.2]}>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.6, 0.4, 0.4]} />
            <meshStandardMaterial color="#d8402a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <planeGeometry args={[1.2, 0.22]} />
            <meshStandardMaterial map={banner} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {/* フリスビー */}
        <Human position={[-3.2, 0, 0]} rotation={[0, Math.PI / 2, 0]} outfit={OUTFITS[0]} p={walkPose(f * 0.2, 0.6)} />
        <Human position={[3.2, 0, 0.2]} rotation={[0, -Math.PI / 2, 0]} outfit={OUTFITS[1]} p={pose({rSh: [1.4, 0.3], rEl: 0.3})} />
        <mesh position={[discX, discY, 0.1]} rotation={[0.2, f * 0.4, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.03, 20]} />
          <meshStandardMaterial color="#ffd24a" roughness={0.4} />
        </mesh>
        {/* シートに座る友人 */}
        {[2.4, 3.6].map((x, i) => (
          <Human key={x} position={[x, -0.45, 1.8]} rotation={[0, Math.PI * (i ? 0.8 : 1.2), 0]} outfit={OUTFITS[3 + i]} p={sit(0.8, 1.2)} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};
