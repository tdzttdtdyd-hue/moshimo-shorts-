import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {mulberry32} from '../lib/rand';
import {Human, OUTFITS, walkPose, pose} from '../three/Human';
import {Bottle, BottleKind, Mug, LIN, sm, textTex, woodTex, canvasTex, SANS} from './kit';

// ---------- スーパーのお酒売り場：棚いっぱいのボトル → 人が殺到して空になる ----------
const AISLE_KINDS: BottleKind[] = ['beer', 'wine', 'sake', 'whisky', 'shochu', 'champagne'];
const Shelf: React.FC<{x: number; z: number; ry: number; empty: number; seed: number}> = ({x, z, ry, empty, seed}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    const a: {x: number; y: number; kind: BottleKind; hue: number; t: number}[] = [];
    for (let row = 0; row < 5; row++) {
      const kind = AISLE_KINDS[(row + seed) % AISLE_KINDS.length];
      for (let i = 0; i < 30; i++) a.push({x: -2.9 + i * 0.2, y: 0.12 + row * 0.42, kind, hue: Math.floor(r() * 6), t: r()});
    }
    return a;
  }, [seed]);
  const tag = textTex(`pop${seed}`, ['お酒', '売り場'], {w: 256, h: 128, bg: '#c8281e', fg: '#fff', size: 44});
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      {/* 棚の骨組み */}
      <mesh position={[0, 1.15, -0.28]}>
        <boxGeometry args={[6.2, 2.3, 0.04]} />
        <meshStandardMaterial color="#e8eaec" roughness={0.6} />
      </mesh>
      {[0, 1, 2, 3, 4].map((row) => (
        <group key={row}>
          <mesh position={[0, 0.1 + row * 0.42, -0.05]}>
            <boxGeometry args={[6.2, 0.03, 0.5]} />
            <meshStandardMaterial color="#f4f4f2" roughness={0.4} metalness={0.2} />
          </mesh>
          {/* 値札レール */}
          <mesh position={[0, 0.085 + row * 0.42, 0.21]}>
            <boxGeometry args={[6.2, 0.05, 0.01]} />
            <meshStandardMaterial color="#ffffff" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {items.map((b, i) => (b.t < empty ? null : <Bottle key={i} kind={b.kind} p={[b.x, b.y, 0]} hue={b.hue} s={b.kind === 'sake' ? 0.85 : 1} />))}
      {/* 天井からの POP */}
      <mesh position={[0, 2.6, 0]}>
        <planeGeometry args={[0.9, 0.45]} />
        <meshStandardMaterial map={tag} side={THREE.DoubleSide} roughness={0.7} />
      </mesh>
    </group>
  );
};

export const AisleShot: React.FC<{d: number; emptyFrom?: number; rush?: boolean}> = ({d, emptyFrom, rush = false}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.4, 1.55, 5.2], look: [0, 1.0, -2], fov: 46},
    {f: d, pos: [-0.3, 1.45, 3.4], look: [0, 0.95, -3], fov: 44, ease: LIN},
  ];
  const empty = emptyFrom === undefined ? 0 : sm((f - emptyFrom) / (d - emptyFrom - 10)) * 0.97;
  const floor = canvasTex('aislefloor', 512, 512, (g) => {
    g.fillStyle = '#d8d8d4';
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(120,120,120,0.35)';
    g.lineWidth = 3;
    for (let i = 0; i <= 512; i += 128) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
    }
  }, [20, 20]);
  const people = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: rush ? 12 : 3}).map((_, i) => ({x: (r() - 0.5) * 2.2, z0: 4 - r() * 8, sp: (0.012 + r() * 0.02) * (r() < 0.5 ? 1 : -1), o: OUTFITS[i % OUTFITS.length], ph: r() * 6}));
  }, [rush]);
  return (
    <AbsoluteFill>
      <Stage bg="#e8ecf0" shadows={false} fog={['#eef0f2', 8, 26]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffffff', '#b8b8b0', 1.1]} />
        <ambientLight intensity={0.35} />
        {/* 天井の照明 */}
        {Array.from({length: 7}).map((_, i) => (
          <group key={i} position={[0, 3.1, 4 - i * 3]}>
            <mesh>
              <boxGeometry args={[0.3, 0.05, 2.2]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            <pointLight position={[0, -0.3, 0]} intensity={6} distance={7} color="#f4f8ff" />
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial map={floor} roughness={0.25} metalness={0.1} />
        </mesh>
        <mesh position={[0, 3.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#f4f4f2" />
        </mesh>
        <Shelf x={-1.7} z={-1.5} ry={Math.PI / 2} empty={empty} seed={1} />
        <Shelf x={1.7} z={-1.5} ry={-Math.PI / 2} empty={empty} seed={2} />
        <Shelf x={-1.7} z={-7.6} ry={Math.PI / 2} empty={empty} seed={3} />
        <Shelf x={1.7} z={-7.6} ry={-Math.PI / 2} empty={empty} seed={4} />
        <Shelf x={0} z={-11} ry={0} empty={empty} seed={5} />
        {people.map((p, i) => {
          const z = ((p.z0 + f * p.sp * 3 + 12) % 12) - 8;
          return (
            <group key={i}>
              <Human position={[p.x, 0, z]} rotation={[0, p.sp > 0 ? 0 : Math.PI, 0]} outfit={p.o} p={walkPose(f * 0.2 + p.ph, rush ? 1 : 0.6)} scale={0.95} />
              {/* 買い物かご */}
              <mesh position={[p.x + 0.25, 0.75, z]}>
                <boxGeometry args={[0.25, 0.18, 0.4]} />
                <meshStandardMaterial color="#c8281e" roughness={0.6} />
              </mesh>
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 居酒屋：カウンター、ちょうちん、お品書き ----------
const MENU_DRINK = ['生ビール', '日本酒', 'ハイボール', '焼酎', 'レモンサワー', '梅酒'];
const MENU_SOFT = ['ウーロン茶', 'オレンジ', 'コーラ', 'ジンジャー', 'ラムネ', '緑茶'];
export const IzakayaShot: React.FC<{d: number; menuFlipAt?: number; toast?: boolean; dark?: number; cam?: 'wide' | 'counter'}> = ({d, menuFlipAt, toast = false, dark = 0, cam = 'wide'}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] =
    cam === 'wide'
      ? [
          {f: 0, pos: [-2.0, 1.95, 4.4], look: [0.2, 1.25, -1], fov: 44},
          {f: d, pos: [1.2, 1.9, 4.1], look: [0.2, 1.2, -1], fov: 42, ease: LIN},
        ]
      : [
          {f: 0, pos: [0.7, 1.42, 1.7], look: [0, 1.1, 0], fov: 38},
          {f: d, pos: [-0.4, 1.36, 1.5], look: [0, 1.1, 0], fov: 36, ease: LIN},
        ];
  const wood = woodTex('izakaya', '#8a5a34', [2, 1]);
  const dark2 = woodTex('izakaya2', '#3a2216', [2, 2]);
  const flip = (i: number) => (menuFlipAt === undefined ? 0 : sm((f - menuFlipAt - i * 8) / 10));
  const lanternTex = textTex('izalantern', ['居酒屋'], {w: 128, h: 256, bg: '#e8402a', fg: '#1a1a1a', size: 64, vertical: true});
  // 乾杯：ジョッキが寄ってきて当たる
  const tk = toast ? sm((f - 30) / 25) - sm((f - 62) / 20) * 0.35 : 0;
  const light = 1 - dark;
  return (
    <AbsoluteFill>
      <Stage bg="#1a100a" shadows={false} fog={['#1a100a', 5, 14]}>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#ffe8c8', '#2a1408', 0.55 * light]} />
        <ambientLight intensity={0.2 * light + 0.04} />
        <pointLight position={[0, 2.4, 0.6]} intensity={14 * light} distance={7} color="#ffcf98" />
        {/* カウンター */}
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[5, 0.08, 0.7]} />
          <meshStandardMaterial map={wood} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.47, 0.3]}>
          <boxGeometry args={[5, 0.94, 0.1]} />
          <meshStandardMaterial map={dark2} roughness={0.6} />
        </mesh>
        {/* 奥の壁とお品書き（木の札） */}
        <mesh position={[0, 1.6, -1.6]}>
          <planeGeometry args={[6, 3.2]} />
          <meshStandardMaterial color="#c8b08a" roughness={0.9} />
        </mesh>
        {MENU_DRINK.map((m, i) => {
          const k = flip(i);
          const showSoft = k > 0.5;
          const tex = showSoft ? textTex(`soft${i}`, [MENU_SOFT[i]], {w: 96, h: 384, bg: '#f4f0e4', fg: '#1a4a8a', size: 60, vertical: true, font: "'Noto Serif JP', serif"}) : textTex(`drink${i}`, [m], {w: 96, h: 384, bg: '#f2e8d0', fg: '#1a1410', size: 60, vertical: true, font: "'Noto Serif JP', serif"});
          return (
            <mesh key={i} position={[-1.35 + i * 0.54, 1.85, -1.58]} rotation={[0, Math.PI * (showSoft ? 1 - k : k) * 0 + (k > 0 && k < 1 ? Math.sin(k * Math.PI) * 1.2 : 0), 0]}>
              <planeGeometry args={[0.3, 1.0]} />
              <meshStandardMaterial map={tex} roughness={0.8} side={THREE.DoubleSide} />
            </mesh>
          );
        })}
        {/* ちょうちん */}
        {[-2, 2].map((x) => (
          <group key={x} position={[x, 2.35, -1.2]}>
            <mesh scale={[0.28, 0.42, 0.28]}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial map={lanternTex} emissive="#ff6a3a" emissiveMap={lanternTex} emissiveIntensity={1.4 * light} roughness={0.8} />
            </mesh>
            <pointLight intensity={3 * light} distance={3} color="#ff8a4a" />
          </group>
        ))}
        {/* 一升瓶の棚 */}
        {Array.from({length: 9}).map((_, i) => (
          <Bottle key={i} kind={i % 3 === 0 ? 'shochu' : 'sake'} p={[-1.9 + i * 0.25, 1.15, -1.45]} hue={i} s={1} />
        ))}
        <mesh position={[0, 1.13, -1.45]}>
          <boxGeometry args={[2.6, 0.03, 0.3]} />
          <meshStandardMaterial map={dark2} />
        </mesh>
        {/* つまみの小皿 */}
        {[-0.8, 0.5].map((x, i) => (
          <group key={i} position={[x, 0.995, 0.05]}>
            <mesh>
              <cylinderGeometry args={[0.09, 0.07, 0.02, 24]} />
              <meshStandardMaterial color="#e8e2d4" roughness={0.3} />
            </mesh>
            {Array.from({length: 6}).map((__, k) => (
              <mesh key={k} position={[Math.cos(k) * 0.035, 0.02, Math.sin(k * 1.7) * 0.035]} scale={[0.022, 0.012, 0.012]}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color={i ? '#6a9a3a' : '#c8802a'} roughness={0.6} />
              </mesh>
            ))}
          </group>
        ))}
        {/* ジョッキ（乾杯） */}
        {[-1, 0, 1].map((s) => (
          <Mug key={s} p={[s * (0.22 - tk * 0.12), 0.99 + tk * 0.1, 0.1 - Math.abs(s) * 0.05]} s={1.1} ry={s * 0.4} fill={menuFlipAt !== undefined && flip(0) > 0.5 ? 0.8 : 0.85} liquid={menuFlipAt !== undefined && flip(0) > 0.5 ? '#3a1e0e' : '#e8a020'} foam={menuFlipAt !== undefined && flip(0) > 0.5 ? 0 : 1} />
        ))}
        {/* 乾杯の泡しぶき */}
        {toast &&
          tk > 0.6 &&
          Array.from({length: 14}).map((_, i) => {
            const r = mulberry32(i + 3);
            const t = (f - 52) / 20;
            if (t < 0 || t > 1) return null;
            return (
              <mesh key={i} position={[(r() - 0.5) * 0.1 * (1 + t * 3), 1.17 + t * 0.12 - t * t * 0.2, 0.08 + (r() - 0.5) * 0.08]} scale={0.006}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshBasicMaterial color="#fff8e0" toneMapped={false} />
              </mesh>
            );
          })}
        {/* カウンターの客（うしろ姿・顔は描かない）と丸いす */}
        {cam === 'wide' &&
          [-1.5, -0.4, 0.9, 1.9].map((x, i) => (
            <group key={`c${i}`}>
              <mesh position={[x, 0.33, 0.85]}>
                <cylinderGeometry args={[0.17, 0.15, 0.66, 14]} />
                <meshStandardMaterial color="#6a3a22" roughness={0.6} />
              </mesh>
              <Human position={[x, 0.2, 0.78]} rotation={[0, Math.PI, 0]} outfit={OUTFITS[(i + 1) % OUTFITS.length]} p={pose({lHip: [1.45, 0.05], rHip: [1.45, 0.05], lKn: -1.45, rKn: -1.45, rSh: [0.8 + Math.sin(f * 0.05 + i) * 0.15, 0.1], rEl: 1.1, head: Math.sin(f * 0.03 + i) * 0.1})} scale={0.95} />
            </group>
          ))}
        {/* 暖簾ごしの外の明かり */}
        <mesh position={[0, 1.6, 3.4]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[6, 3.2]} />
          <meshBasicMaterial color="#2a1a10" />
        </mesh>
      </Stage>
    </AbsoluteFill>
  );
};

// 「立ち飲みの客」など人を置きたいとき用の静かなポーズ
export const standPose = pose({});
export {SANS};
