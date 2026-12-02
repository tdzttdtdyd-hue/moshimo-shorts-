import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {Human, walkPose, pose} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32} from '../lib/rand';
import {canvasTex, lathe, woodTex, SANS} from '../sake/kit';

// 東京のうどん屋さん。のれん・看板・のぼり・お品書きの「讃岐」の 2 文字だけが消える。
// 前半（〜CUT）：夕方の通りから店の正面へ寄る。後半：店の中、かけうどんの丼と、首をかしげるお客さん。
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const SERIF = "'Noto Serif JP', serif";

// 文字の板（「讃岐」の 2 文字は k に合わせて消える）。k は 12 段階に丸めてキャッシュする
const signTex = (key: string, text: string, k: number, o: {w: number; h: number; bg: string; fg: string; size: number; vertical?: boolean; font?: string; slits?: number; border?: string}) => {
  const q = Math.round(k * 12) / 12;
  return canvasTex(`${key}_${q}`, o.w, o.h, (g) => {
    g.fillStyle = o.bg;
    g.fillRect(0, 0, o.w, o.h);
    if (o.border) {
      g.strokeStyle = o.border;
      g.lineWidth = 10;
      g.strokeRect(10, 10, o.w - 20, o.h - 20);
    }
    g.font = `900 ${o.size}px ${o.font ?? SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const chars = [...text];
    chars.forEach((ch, i) => {
      const fade = i < 2 ? 1 - q : 1;
      if (fade <= 0) return;
      g.globalAlpha = fade;
      g.fillStyle = o.fg;
      const step = (o.vertical ? o.h : o.w) / (chars.length + 0.6);
      const p = step * (i + 0.8);
      g.fillText(ch, o.vertical ? o.w / 2 : p, o.vertical ? p : o.h / 2 + o.size * 0.04);
      g.globalAlpha = 1;
    });
    // のれんの切れ目
    if (o.slits) {
      g.fillStyle = 'rgba(0,0,0,1)';
      g.globalCompositeOperation = 'destination-out';
      for (let i = 1; i < o.slits; i++) g.fillRect((o.w / o.slits) * i - 3, o.h * 0.18, 6, o.h);
      g.globalCompositeOperation = 'source-over';
    }
  });
};

// 消える文字のまわりのきらめき
const Sparkles: React.FC<{p: [number, number, number]; w: number; h: number; k: number; seed: number}> = ({p, w, h, k, seed}) => {
  if (k <= 0 || k >= 1) return null;
  return (
    <group position={p}>
      {Array.from({length: 18}).map((_, i) => {
        const r = mulberry32(seed * 50 + i);
        const t = k;
        return (
          <mesh key={i} position={[(r() - 0.5) * w, (r() - 0.5) * h + t * (0.3 + r() * 0.5), 0.05 + r() * 0.1]} scale={0.03 * Math.sin(t * Math.PI) * (0.6 + r())}>
            <sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color="#fff4c8" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- 前半：店の外 ----------
const Outside: React.FC<{f: number; vk: number}> = ({f, vk}) => {
  const noren = signTex('udnoren', '讃岐うどん', vk, {w: 1024, h: 512, bg: '#1e2c5a', fg: '#f4f0e6', size: 190, slits: 4});
  const kanban = signTex('udkanban', '讃岐うどん', vk, {w: 1024, h: 256, bg: '#4a2e1a', fg: '#f6ecd4', size: 170, border: '#c8a060'});
  const nobori = signTex('udnobori', '讃岐うどん', vk, {w: 128, h: 640, bg: '#e8e0c8', fg: '#1e2c5a', size: 100, vertical: true, font: SANS});
  const glass = canvasTex('udglass', 256, 256, (g) => {
    g.fillStyle = '#ffd8a0';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#3a2210';
    g.fillRect(124, 0, 8, 256);
    g.fillRect(0, 124, 256, 8);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(20, 20, 30, 200);
  });
  const win = canvasTex('udbldg', 256, 512, (g) => {
    g.fillStyle = '#2a2e38';
    g.fillRect(0, 0, 256, 512);
    const r = mulberry32(4);
    for (let y = 16; y < 512; y += 40)
      for (let x = 14; x < 256; x += 40) {
        g.fillStyle = r() < 0.55 ? '#ffd890' : '#3a4050';
        g.fillRect(x, y, 26, 22);
      }
  }, [1, 1]);
  const wood = woodTex('udwood', '#7a5434', [2, 1]);
  const walkers = useMemo(
    () => [
      {x: 2.2, z0: 2, dir: -1 as const, speed: 1.1, c: '#c94f4f'},
      {x: 2.8, z0: -6, dir: 1 as const, speed: 1.0, c: '#4f7fc9'},
      {x: 3.4, z0: -12, dir: -1 as const, speed: 1.2, c: '#e8eef5'},
    ],
    [],
  );
  return (
    <>
      <hemisphereLight args={['#8a9ac8', '#2a2018', 0.55]} />
      <ambientLight intensity={0.18} />
      <directionalLight position={[10, 8, 12]} intensity={0.6} color="#ffb880" />
      <pointLight position={[0, 2.2, 1.8]} intensity={9} distance={8} color="#ffc080" />
      {/* 夕方の空 */}
      <mesh position={[0, 12, -40]}>
        <planeGeometry args={[120, 40]} />
        <meshBasicMaterial color="#3a4a7a" />
      </mesh>
      {/* 歩道と車道 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#5a5856" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[7, 0.01, 0]}>
        <planeGeometry args={[6, 60]} />
        <meshStandardMaterial color="#3a3a3c" roughness={0.7} />
      </mesh>
      {/* 両どなりのビル */}
      {[-7, 7.5].map((x, i) => (
        <mesh key={x} position={[x, 9, -1.5]}>
          <boxGeometry args={[9, 18, 4]} />
          <meshStandardMaterial map={win} emissive="#ffc880" emissiveMap={win} emissiveIntensity={0.5} roughness={0.8} />
        </mesh>
      ))}
      {/* 店の建物：2 階建て、木の正面 */}
      <mesh position={[0, 3.5, -1.6]}>
        <boxGeometry args={[5.2, 7, 3]} />
        <meshStandardMaterial color="#d8d0c0" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.35, -0.08]}>
        <boxGeometry args={[5.2, 2.7, 0.12]} />
        <meshStandardMaterial map={wood} roughness={0.8} />
      </mesh>
      {/* ガラスの引き戸（中の明かり） */}
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} position={[x, 1.1, 0.0]}>
          <planeGeometry args={[1.8, 2.1]} />
          <meshStandardMaterial map={glass} emissive="#ffb060" emissiveMap={glass} emissiveIntensity={1.0} />
        </mesh>
      ))}
      {/* ひさしと看板 */}
      <mesh position={[0, 2.85, 0.35]} rotation={[0.25, 0, 0]}>
        <boxGeometry args={[5.6, 0.08, 0.9]} />
        <meshStandardMaterial color="#2a2c30" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.6, 0.02]}>
        <planeGeometry args={[4.4, 1.1]} />
        <meshStandardMaterial map={kanban} roughness={0.6} emissive="#ffd8a0" emissiveMap={kanban} emissiveIntensity={0.25} />
      </mesh>
      <Sparkles p={[-1.3, 3.6, 0.05]} w={1.8} h={0.9} k={vk} seed={1} />
      {/* のれん（ゆれる） */}
      <group position={[0, 2.2, 0.15]} rotation={[Math.sin(f * 0.07) * 0.05, 0, 0]}>
        <mesh position={[0, -0.5, 0]}>
          <planeGeometry args={[3.6, 1.0, 8, 4]} />
          <meshStandardMaterial map={noren} transparent alphaTest={0.5} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 3.9, 8]} />
          <meshStandardMaterial color="#6a4a2a" />
        </mesh>
      </group>
      <Sparkles p={[-1.05, 1.7, 0.2]} w={1.5} h={0.8} k={vk} seed={2} />
      {/* のぼり（3 本、風でゆれる） */}
      {[-3.4, -4.3, 3.2].map((x, i) => (
        <group key={x} position={[x, 0, 0.6]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 3.2, 6]} />
            <meshStandardMaterial color="#b8b8b0" metalness={0.6} />
          </mesh>
          <mesh position={[0.26, 1.75, 0]} rotation={[0, Math.sin(f * 0.09 + i) * 0.2, 0]}>
            <planeGeometry args={[0.5, 2.5, 2, 8]} />
            <meshStandardMaterial map={nobori} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
          <Sparkles p={[0.26, 2.45, 0.02]} w={0.4} h={0.9} k={vk} seed={3 + i} />
        </group>
      ))}
      {/* 街灯 */}
      {[-5.5, 5].map((x) => (
        <group key={x} position={[x, 0, 2.4]}>
          <mesh position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 4.4, 8]} />
            <meshStandardMaterial color="#3a3c40" metalness={0.5} />
          </mesh>
          <mesh position={[0, 4.4, 0]}>
            <sphereGeometry args={[0.2, 12, 10]} />
            <meshBasicMaterial color="#fff0c8" toneMapped={false} />
          </mesh>
          <pointLight position={[0, 4.2, 0]} intensity={6} distance={9} color="#ffe0b0" />
        </group>
      ))}
      {/* 通りを歩く人 */}
      {walkers.map((w, i) => {
        const {pos, ry, phase} = walkAlong({x: w.x, z0: w.z0, dir: w.dir, speed: w.speed, zMin: -20, zMax: 12}, f);
        return <Human key={i} position={[pos[0], 0, pos[2]]} rotation={[0, ry, 0]} outfit={{shirt: w.c, pants: '#2a2c34'}} p={walkPose(phase)} />;
      })}
    </>
  );
};

// ---------- 後半：店の中 ----------
const Bowl: React.FC<{f: number; lift: number}> = ({f, lift}) => {
  const bowl = useMemo(() => lathe([[0, 0], [0.05, 0], [0.052, 0.012], [0.06, 0.014], [0.1, 0.05], [0.13, 0.1], [0.135, 0.105], [0.128, 0.105], [0.122, 0.098], [0.094, 0.05], [0.05, 0.02], [0, 0.02]], 48), []);
  const rim = canvasTex('udbowl', 512, 128, (g) => {
    g.fillStyle = '#f2f0ea';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#2a4a8a';
    g.lineWidth = 5;
    for (let x = 0; x < 512; x += 64) {
      g.beginPath();
      g.arc(x + 32, 90, 22, Math.PI, 0);
      g.stroke();
    }
    g.fillStyle = '#2a4a8a';
    g.fillRect(0, 10, 512, 8);
  });
  // 丼の中の麺：うずを巻いた太い麺
  const noodles = useMemo(() => {
    const r = mulberry32(6);
    return Array.from({length: 22}).map((_, i) => {
      const pts: THREE.Vector3[] = [];
      const a0 = r() * 6.28, r0 = 0.02 + r() * 0.06;
      for (let j = 0; j < 14; j++) {
        const a = a0 + j * 0.45;
        const rr = Math.min(0.1, r0 + j * 0.005);
        pts.push(new THREE.Vector3(Math.cos(a) * rr, 0.088 + Math.sin(j + i) * 0.003, Math.sin(a) * rr));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0055, 8, false);
    });
  }, []);
  // 箸で持ち上げた麺（たれ下がって、少しゆれる）
  const lifted = useMemo(() => {
    return Array.from({length: 5}).map((_, i) => {
      const sw = Math.sin(f * 0.12 + i) * 0.006 * lift;
      const top = new THREE.Vector3(0.01 + i * 0.004, 0.09 + lift * 0.2, 0.01);
      const pts = [new THREE.Vector3(-0.02 + i * 0.012, 0.088, 0.02 - i * 0.006), new THREE.Vector3(-0.005 + i * 0.006 + sw, 0.09 + lift * 0.09, 0.015), top];
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0055, 8, false);
    });
  }, [f, lift]);
  const negi = useMemo(() => {
    const r = mulberry32(9);
    return Array.from({length: 24}).map(() => ({x: (r() - 0.5) * 0.12, z: (r() - 0.5) * 0.12, ry: r() * 3}));
  }, []);
  return (
    <group>
      <mesh geometry={bowl}>
        <meshPhysicalMaterial map={rim} roughness={0.2} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
      {/* つゆ */}
      <mesh position={[0, 0.087, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.118, 48]} />
        <meshPhysicalMaterial color="#b8823a" roughness={0.05} clearcoat={1} transparent opacity={0.92} />
      </mesh>
      {noodles.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshPhysicalMaterial color="#f6f0e0" roughness={0.35} clearcoat={0.6} sheen={0.5} />
        </mesh>
      ))}
      {lift > 0 &&
        lifted.map((g, i) => (
          <mesh key={`l${i}`} geometry={g}>
            <meshPhysicalMaterial color="#f6f0e0" roughness={0.35} clearcoat={0.6} />
          </mesh>
        ))}
      {/* ねぎ・かまぼこ・天かす */}
      {negi.map((n, i) => (
        <mesh key={i} position={[n.x, 0.094, n.z]} rotation={[Math.PI / 2, 0, n.ry]}>
          <torusGeometry args={[0.005, 0.0018, 6, 12]} />
          <meshStandardMaterial color={i % 3 ? '#5aa83a' : '#c8e8a0'} />
        </mesh>
      ))}
      {[0, 1].map((i) => (
        <group key={i} position={[0.045 + i * 0.012, 0.096, -0.035]} rotation={[-1.2, 0.3, 0]}>
          <mesh>
            <cylinderGeometry args={[0.022, 0.022, 0.007, 24, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#f8f4ee" />
          </mesh>
          <mesh position={[0, 0.0036, 0]}>
            <cylinderGeometry args={[0.0222, 0.0222, 0.0012, 24, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#e86a8a" />
          </mesh>
        </group>
      ))}
      {Array.from({length: 14}).map((_, i) => {
        const r = mulberry32(i + 40);
        return (
          <mesh key={`t${i}`} position={[-0.05 + r() * 0.04, 0.093, 0.03 + r() * 0.04]} scale={0.004 + r() * 0.003}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#e8c070" roughness={0.6} />
          </mesh>
        );
      })}
      {/* 湯気 */}
      {Array.from({length: 10}).map((_, i) => {
        const t = (f * 0.012 + i / 10) % 1;
        return (
          <mesh key={`s${i}`} position={[Math.sin(i * 2.1 + t * 3) * 0.04, 0.12 + t * 0.25, Math.cos(i * 1.3) * 0.04]} scale={0.02 + t * 0.05}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.16 * Math.sin(t * Math.PI)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const Chopsticks: React.FC = () => (
  <group>
    {[-0.006, 0.006].map((z, i) => (
      <mesh key={i} position={[0, 0.11, z]} rotation={[0, 0, 0.08 * (i ? 1 : -1)]}>
        <cylinderGeometry args={[0.0025, 0.0045, 0.23, 8]} />
        <meshStandardMaterial color="#c8a070" roughness={0.6} />
      </mesh>
    ))}
  </group>
);

const Inside: React.FC<{f: number; vk: number; d: number}> = ({f, vk, d}) => {
  const lift = sm((f - 14) / 40);
  const menu = signTex('udmenu', '讃岐うどん', vk, {w: 128, h: 640, bg: '#f4ecd8', fg: '#1a1a1a', size: 96, vertical: true});
  const menus = ['かけ', 'ぶっかけ', '釜玉', 'きつね', '天ぷら'].map((t) => canvasTex(`udm_${t}`, 128, 512, (g) => {
    g.fillStyle = '#f4ecd8';
    g.fillRect(0, 0, 128, 512);
    g.fillStyle = '#1a1a1a';
    g.font = `900 76px ${SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    [...t].forEach((ch, i) => g.fillText(ch, 64, 70 + i * 86));
  }));
  const wood = woodTex('udcounter', '#b8865a', [3, 1]);
  const wall = woodTex('udwall', '#8a6440', [3, 2]);
  // 首をかしげる
  const tilt = sm((f - (d - 120)) / 20);
  return (
    <>
      <hemisphereLight args={['#fff0dc', '#3a2a1a', 0.7]} />
      <ambientLight intensity={0.25} />
      <pointLight position={[0, 2.4, 0.6]} intensity={8} distance={6} color="#ffd8a0" />
      <pointLight position={[0.3, 1.4, 0.5]} intensity={1.5} distance={2} color="#fff0d8" />
      {/* 壁とお品書き */}
      <mesh position={[0, 1.5, -1.2]}>
        <planeGeometry args={[6, 3]} />
        <meshStandardMaterial map={wall} roughness={0.85} />
      </mesh>
      <mesh position={[-0.75, 1.6, -1.18]}>
        <planeGeometry args={[0.24, 1.2]} />
        <meshStandardMaterial map={menu} roughness={0.9} emissive="#fff0d0" emissiveMap={menu} emissiveIntensity={0.15} />
      </mesh>
      <Sparkles p={[-0.75, 1.92, -1.15]} w={0.2} h={0.4} k={vk} seed={9} />
      {menus.map((t, i) => (
        <mesh key={i} position={[-0.45 + i * 0.27, 1.6, -1.18]}>
          <planeGeometry args={[0.22, 0.88]} />
          <meshStandardMaterial map={t} roughness={0.9} emissive="#fff0d0" emissiveMap={t} emissiveIntensity={0.15} />
        </mesh>
      ))}
      {/* カウンター */}
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[4, 0.06, 0.7]} />
        <meshPhysicalMaterial map={wood} roughness={0.35} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 0.47, 0.3]}>
        <boxGeometry args={[4, 0.94, 0.06]} />
        <meshStandardMaterial map={wall} roughness={0.85} />
      </mesh>
      {/* 丼と、持ち上がる箸 */}
      <group position={[0, 0.98, 0.1]}>
        <Bowl f={f} lift={lift} />
        <group position={[0.01, 0.09 + lift * 0.2, 0.01]} rotation={[0, 0, -0.3]}>
          <group position={[0, -0.1, 0]}>
            <Chopsticks />
          </group>
        </group>
        {/* 湯のみと七味 */}
        <mesh position={[0.28, 0.05, -0.05]}>
          <cylinderGeometry args={[0.035, 0.03, 0.1, 24]} />
          <meshPhysicalMaterial color="#6a7a5a" roughness={0.3} clearcoat={0.8} />
        </mesh>
        <mesh position={[-0.3, 0.04, -0.12]}>
          <cylinderGeometry args={[0.018, 0.018, 0.08, 16]} />
          <meshStandardMaterial color="#c8281e" />
        </mesh>
      </group>
      {/* となりのお客さん（首をかしげる）といす */}
      <mesh position={[0.75, 0.37, 0.78]}>
        <cylinderGeometry args={[0.17, 0.15, 0.74, 20]} />
        <meshStandardMaterial color="#5a3a24" roughness={0.7} />
      </mesh>
      <group position={[0.75, -0.13, 0.78]} rotation={[0, Math.PI, 0]}>
        <group position={[0, 1.0, 0]} rotation={[0, 0, tilt * 0.16]}>
          <group position={[0, -1.0, 0]}>
            <Human outfit={{shirt: '#4f7fc9', pants: '#2a2c34'}} p={pose({spine: 0.12, head: 0.05, lHip: [1.5, 0.05], rHip: [1.5, 0.05], lKn: -1.5, rKn: -1.5, rSh: [0.9 + tilt * 0.3, 0.1], rEl: 1.6, lSh: [0.4, 0.15], lEl: 1.4})} rHand={<group rotation={[0.6, 0, 0]}><Chopsticks /></group>} />
          </group>
        </group>
      </group>
      {/* 「？」が浮かぶ */}
      {tilt > 0 && (
        <mesh position={[0.8, 1.95 + tilt * 0.08, 0.7]} scale={0.18 * tilt}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={canvasTex('udq', 128, 128, (g) => {
            g.clearRect(0, 0, 128, 128);
            g.fillStyle = '#ffd24a';
            g.font = `900 110px ${SANS}`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText('？', 64, 70);
          })} transparent toneMapped={false} />
        </mesh>
      )}
    </>
  );
};

export const UdonShot: React.FC<{d: number; vanishAt: number; cut: number}> = ({d, vanishAt, cut}) => {
  const f = useCurrentFrame();
  const vk = sm((f - vanishAt) / 26);
  const outside = f < cut;
  const keys: CamKey[] = outside
    ? [
        {f: 0, pos: [3.5, 1.7, 9.5], look: [0, 2.2, 0], fov: 50},
        {f: cut, pos: [0.6, 1.9, 7.2], look: [0, 2.5, 0], fov: 46, ease: (t) => t},
      ]
    : [
        {f: cut, pos: [0.05, 1.32, 0.62], look: [0, 1.08, 0.08], fov: 46},
        {f: cut + 70, pos: [0.0, 1.38, 0.72], look: [0, 1.15, 0.05], fov: 46, ease: (t) => t},
        {f: cut + 110, pos: [-0.35, 1.8, 4.0], look: [0.12, 1.42, -0.6], fov: 50},
        {f: d, pos: [-0.45, 1.8, 4.4], look: [0.12, 1.45, -0.6], fov: 50, ease: (t) => t},
      ];
  return (
    <AbsoluteFill>
      <Stage bg={outside ? '#2a3458' : '#2a1e14'} shadows={false} fog={outside ? ['#3a4060', 14, 50] : undefined}>
        <CameraRig keys={keys} />
        {outside ? <Outside f={f} vk={vk} /> : <Inside f={f - cut} vk={1} d={d - cut} />}
      </Stage>
    </AbsoluteFill>
  );
};
