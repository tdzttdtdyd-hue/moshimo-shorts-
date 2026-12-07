import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, delayRender, continueRender} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey, sampleCam} from '../lib/CameraRig';

// 寄りでは近く、引きでは遠くに near を置いて深度の精度を保つ（道路のちらつき対策）
const autoNear = (keys: CamKey[], f: number) => {
  const {pos, look} = sampleCam(keys, f);
  const d = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);
  return Math.min(1, Math.max(0.01, d * 0.06));
};
import {SkyDome} from '../three/Landscape';
import {Human, pose, Outfit} from '../three/Human';
import {mulberry32, fbm3} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';
import {Streets, Buildings} from '../car/City';
import {Stars} from '../three/Earth';
import {RealEarth, useTex, lonLatDir, TEX_FILES} from '../jiten/RealEarth';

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
const TOKYO = {lon: 139.7, lat: 35.7};

// 衛星画像を読み終えるまで書き出しを待ち、読み終えてから 3D を組み立てる
const useEarthReady = () => {
  const ready = () => TEX_FILES.every((f) => !!useTex(f).image);
  const [ok, setOk] = React.useState(ready());
  const handle = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (ok) {
      if (handle.current !== null) {
        const h = handle.current;
        handle.current = null;
        requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h)));
      }
      return;
    }
    handle.current = delayRender('nstar earth');
    const id = setInterval(() => {
      if (ready()) {
        clearInterval(id);
        setOk(true);
      }
    }, 30);
    return () => clearInterval(id);
  }, [ok]);
  return ok;
};

// 文字の札（3D の中に置く）
const Label: React.FC<{text: string; position: [number, number, number]; scale?: number; color?: string}> = ({text, position, scale = 1, color = '#ffffff'}) => {
  const tex = canvasTex(`ns_lbl_${text}_${color}`, 512, 128, (g) => {
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = 'rgba(8,12,22,0.72)';
    g.beginPath();
    g.roundRect(8, 14, 496, 100, 26);
    g.fill();
    g.fillStyle = color;
    g.font = `900 64px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, 66);
  });
  return (
    <sprite position={position} scale={[scale * 4, scale, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} depthTest={false} toneMapped={false} />
    </sprite>
  );
};

// ---------- スプーン：金属のスプーンと、すくった中性子星のかけら（青白く光る） ----------
const Spoon: React.FC<{f: number; glow?: number; shake?: number; swell?: number}> = ({f, glow = 1, shake = 0, swell = 0}) => {
  const bowl = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    return g;
  }, []);
  const handle = useMemo(() => {
    // 先が少し広がり、ゆるく反った柄
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.006);
    shape.quadraticCurveTo(0.07, -0.005, 0.14, -0.011);
    shape.quadraticCurveTo(0.155, 0, 0.14, 0.011);
    shape.quadraticCurveTo(0.07, 0.005, 0, 0.006);
    shape.lineTo(0, -0.006);
    const g = new THREE.ExtrudeGeometry(shape, {depth: 0.003, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 12});
    g.rotateX(Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setY(i, p.getY(i) + Math.pow(x / 0.15, 2) * 0.022);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const jitter = shake * 0.004;
  const pulse = 0.85 + Math.sin(f * 0.35) * 0.08 + Math.sin(f * 1.7) * 0.04;
  return (
    <group position={[Math.sin(f * 2.1) * jitter, 0, Math.cos(f * 2.7) * jitter]}>
      {/* つぼ（くぼんだ部分） */}
      <mesh geometry={bowl} position={[0, 0.016, 0]} scale={[0.048, 0.016, 0.034]} castShadow>
        <meshStandardMaterial color="#d8dce2" metalness={1} roughness={0.18} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={handle} position={[0.044, 0.014, 0]} castShadow>
        <meshStandardMaterial color="#d8dce2" metalness={1} roughness={0.2} />
      </mesh>
      {/* すくった中性子星のかけら */}
      <mesh position={[0, 0.017, 0]} scale={[0.036 * (1 + swell * 0.4), 0.008 * (1 + swell * 1.5), 0.025 * (1 + swell * 0.4)]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color={new THREE.Color('#dff0ff').multiplyScalar(1.2 * glow)} toneMapped={false} />
      </mesh>
      {/* 光のにじみ */}
      {[0.03, 0.055, 0.1].map((r, i) => (
        <mesh key={i} position={[0, 0.02, 0]} scale={r * (1 + swell * 1.6) * pulse}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshBasicMaterial color="#8ac4ff" transparent opacity={(0.26 - i * 0.08) * glow} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[0, 0.12, 0]} intensity={2.5 * glow * pulse * (1 + swell * 2)} distance={4} color="#a8d0ff" />
    </group>
  );
};

// 地面のひび（中心から放射状に・細く枝分かれするデカール）
const Cracks: React.FC<{k: number; seed?: number}> = ({k, seed = 3}) => {
  const tex = canvasTex(`ns_crack_${seed}`, 1024, 1024, (g) => {
    const r = mulberry32(seed);
    g.clearRect(0, 0, 1024, 1024);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const branch = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
      let cx = x, cy = y, ca = a;
      const steps = Math.max(3, Math.floor(len / 14));
      for (let i = 0; i < steps; i++) {
        ca += (r() - 0.5) * 0.5;
        const nx = cx + Math.cos(ca) * (len / steps), ny = cy + Math.sin(ca) * (len / steps);
        const ww = w * (1 - i / steps) + 0.5;
        g.strokeStyle = 'rgba(18,15,12,0.85)';
        g.lineWidth = ww;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(nx, ny); g.stroke();
        g.strokeStyle = 'rgba(120,110,100,0.25)';
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(cx + 1.5, cy + 1.5); g.lineTo(nx + 1.5, ny + 1.5); g.stroke();
        if (depth < 2 && r() < 0.07) branch(nx, ny, ca + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.6), len * (0.2 + r() * 0.25), ww * 0.55, depth + 1);
        cx = nx; cy = ny;
      }
    };
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + (r() - 0.5) * 0.25;
      const r0 = 40 + r() * 20;
      branch(512 + Math.cos(a) * r0, 512 + Math.sin(a) * r0, a, 140 + r() * 340, 2.5 + r() * 2, 0);
    }
  });
  if (k <= 0) return null;
  const R = 3.4 * k;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.021, 0]} scale={R}>
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
};

// 穴（奥ほど暗いすり鉢）
const Hole: React.FC<{r: number; glow: number}> = ({r, glow}) => {
  const tex = canvasTex('ns_hole', 256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    gr.addColorStop(0, '#000000');
    gr.addColorStop(0.55, '#0a0806');
    gr.addColorStop(0.8, '#2a2016');
    gr.addColorStop(0.93, '#4a3a2a');
    gr.addColorStop(1, 'rgba(60,50,40,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });
  if (r <= 0.001) return null;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]} scale={r * 1.25}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} />
      </mesh>
      {/* 穴の奥から漏れる青い光 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.026, 0]} scale={r * 0.5}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#6aa8ff" transparent opacity={0.5 * glow} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* ふちのめくれたアスファルト */}
      {Array.from({length: 18}).map((_, i) => {
        const rr = mulberry32(i + 50);
        const a = (i / 18) * Math.PI * 2 + rr() * 0.2;
        const s = 0.08 + rr() * 0.12;
        return (
          <mesh key={i} position={[Math.cos(a) * r * 1.1, 0.03 + s * 0.2, Math.sin(a) * r * 1.1]} rotation={[rr() * 0.8, a, -0.5 - rr() * 0.4]} scale={[s * 1.6, s * 0.35, s]} castShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#3a3a3c" roughness={0.95} flatShading />
          </mesh>
        );
      })}
    </group>
  );
};

// 引き寄せられる物（コーン・自転車・空き缶・立て看板）
const Cone: React.FC = () => (
  <group>
    <mesh position={[0, 0.02, 0]} castShadow>
      <boxGeometry args={[0.36, 0.04, 0.36]} />
      <meshStandardMaterial color="#e2541e" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.36, 0]} castShadow>
      <coneGeometry args={[0.14, 0.66, 20]} />
      <meshStandardMaterial color="#ee6424" roughness={0.5} />
    </mesh>
    {[0.26, 0.44].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <cylinderGeometry args={[0.14 - y * 0.2 + 0.002, 0.14 - (y - 0.06) * 0.2 + 0.002, 0.07, 20, 1, true]} />
        <meshStandardMaterial color="#f4f4f0" roughness={0.4} />
      </mesh>
    ))}
  </group>
);
const Bike: React.FC = () => (
  <group>
    {[-0.42, 0.42].map((x) => (
      <mesh key={x} position={[x, 0.33, 0]} castShadow>
        <torusGeometry args={[0.31, 0.022, 8, 28]} />
        <meshStandardMaterial color="#1a1a1c" roughness={0.6} />
      </mesh>
    ))}
    {[
      [[-0.42, 0.33, 0], [0.0, 0.33, 0]],
      [[0.0, 0.33, 0], [0.28, 0.72, 0]],
      [[-0.42, 0.33, 0], [-0.12, 0.7, 0]],
      [[-0.12, 0.7, 0], [0.28, 0.72, 0]],
      [[0.0, 0.33, 0], [-0.12, 0.7, 0]],
      [[0.28, 0.72, 0], [0.42, 0.33, 0]],
    ].map(([a, b], i) => {
      const A = new THREE.Vector3(...(a as [number, number, number]));
      const B = new THREE.Vector3(...(b as [number, number, number]));
      const mid = A.clone().add(B).multiplyScalar(0.5);
      const len = A.distanceTo(B);
      const ang = Math.atan2(B.y - A.y, B.x - A.x);
      return (
        <mesh key={i} position={mid.toArray()} rotation={[0, 0, ang - Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, len, 8]} />
          <meshStandardMaterial color="#2a6ab8" metalness={0.4} roughness={0.35} />
        </mesh>
      );
    })}
    <mesh position={[-0.12, 0.76, 0]} castShadow>
      <boxGeometry args={[0.2, 0.04, 0.09]} />
      <meshStandardMaterial color="#1a1a1c" />
    </mesh>
    <mesh position={[0.3, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.014, 0.014, 0.46, 8]} />
      <meshStandardMaterial color="#9a9ca0" metalness={0.8} roughness={0.3} />
    </mesh>
  </group>
);
const Board: React.FC = () => {
  const tex = canvasTex('ns_board', 256, 320, (g) => {
    g.fillStyle = '#f4f0e6';
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = '#c8282a';
    g.fillRect(0, 0, 256, 70);
    g.fillStyle = '#fff';
    g.font = `900 46px ${SANS}`;
    g.textAlign = 'center';
    g.fillText('本日', 128, 52);
    g.fillStyle = '#2a2a2a';
    g.font = `900 52px ${SANS}`;
    g.fillText('ランチ', 128, 150);
    g.fillText('900円', 128, 230);
  });
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.42, s * 0.1]} rotation={[s * 0.24, 0, 0]} castShadow>
          <boxGeometry args={[0.5, 0.84, 0.02]} />
          <meshStandardMaterial map={tex} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- 1. 夕方の渋谷の交差点：スプーンが置かれ、人が遠まきに見る → 地面が抜ける → 物が引き寄せられる ----------
export const SpoonShot: React.FC<{d: number; phase: 'hook' | 'sink' | 'pull' | 'swell'}> = ({d, phase}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] =
    phase === 'hook'
      ? [
          {f: 0, pos: [14, 20, 24], look: [0, 0, 0], fov: 46},
          {f: Math.round(d * 0.55), pos: [3.2, 2.6, 4.4], look: [0, 0.2, 0], fov: 44},
          {f: d, pos: [0.36, 0.26, 0.42], look: [0.03, 0.02, 0], fov: 38, ease: LIN},
        ]
      : phase === 'sink'
        ? [
            {f: 0, pos: [1.6, 1.4, 2.0], look: [0, 0, 0], fov: 44},
            {f: d, pos: [2.6, 2.6, 3.4], look: [0, -0.1, 0], fov: 46, ease: LIN},
          ]
        : phase === 'pull'
          ? [
              {f: 0, pos: [6.5, 3.4, 7.5], look: [0, 0.3, 0], fov: 46},
              {f: d, pos: [4.6, 2.6, 6.2], look: [0, 0.2, 0], fov: 46, ease: LIN},
            ]
          : [
              {f: 0, pos: [0.42, 0.3, 0.5], look: [0.03, 0.02, 0], fov: 38},
              {f: d, pos: [0.3, 0.22, 0.36], look: [0.03, 0.025, 0], fov: 36, ease: LIN},
            ];
  const sinkK = phase === 'sink' ? sm(f / (d * 0.8)) : phase === 'pull' ? 1 : 0;
  const holeR = phase === 'sink' ? 0.05 + sinkK * 0.55 : phase === 'pull' ? 0.6 + sm(f / d) * 0.25 : 0;
  const crackK = phase === 'hook' ? 0.08 + sm((f - d * 0.5) / (d * 0.5)) * 0.08 : phase === 'swell' ? 0.09 + sm(f / d) * 0.07 : 1;
  const spoonY = phase === 'sink' ? -sinkK * 0.25 : 0;
  const spoonS = phase === 'sink' ? 1 - sm((f - d * 0.45) / (d * 0.45)) : 1;
  const swell = phase === 'swell' ? sm((f - d * 0.35) / (d * 0.65)) : 0;
  const crowd = useMemo(() => {
    const r = mulberry32(12);
    return Array.from({length: 26}).map((_, i) => {
      const a = (i / 26) * Math.PI * 2 + r() * 0.15;
      const rr = 3.6 + r() * 2.2;
      return {a, rr, o: OUTS[i % OUTS.length], ph: r() * 6, s: 0.92 + r() * 0.12};
    });
  }, []);
  // 引き寄せられる物：最初の距離・向き・種類
  const things = useMemo(() => {
    const r = mulberry32(31);
    const kinds = ['cone', 'cone', 'bike', 'board', 'can', 'can', 'can', 'cone', 'paper', 'paper', 'paper', 'paper'];
    return kinds.map((k, i) => ({k, a: (i / kinds.length) * Math.PI * 2 + r() * 0.4, r0: 2.0 + r() * 1.6, ry: r() * 6, delay: r() * 0.3}));
  }, []);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <AbsoluteFill>
      <Stage bg="#d89a78" shadows fog={['#c89a88', 60, 240]}>
        <CameraRig keys={keys} near={autoNear(keys, f)} far={600} />
        <EnvMap intensity={0.35} />
        <SkyDome top="#3a4a8a" horizon="#ffb27a" sunDir={[-0.7, 0.08, -0.5]} sunColor="#ffcf8a" sunPower={8} radius={380} />
        <hemisphereLight args={['#ffd8b8', '#5a5060', 0.7]} />
        <ambientLight intensity={0.18} />
        <primitive object={tgt} />
        <directionalLight position={[-36, 52, -26]} target={tgt} intensity={2.0} color="#ffc890" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={200} shadow-bias={-0.0006} shadow-normalBias={0.04} />
        <Streets green={false} />
        <Buildings />
        <Cracks k={crackK} />
        <Hole r={holeR} glow={phase === 'pull' ? 0.6 : sinkK} />
        {spoonS > 0.02 && (
          <group position={[0, spoonY, 0]} scale={spoonS} rotation={[0, 0.6, phase === 'sink' ? sinkK * 0.4 : 0]}>
            <Spoon f={f} shake={phase === 'swell' ? 0.3 + swell * 1.5 : phase === 'hook' ? 0.05 : 0.2} swell={swell} />
          </group>
        )}
        {/* まわりで見ている人（引き寄せの場面では、のけぞってこらえる） */}
        {crowd.map((c, i) => {
          const lean = phase === 'pull' ? 0.25 + Math.sin(f * 0.2 + c.ph) * 0.05 : 0;
          const slide = phase === 'pull' ? sm(f / d) * 0.35 : 0;
          const rr = c.rr - slide;
          const p: [number, number, number] = [Math.cos(c.a) * rr, 0, Math.sin(c.a) * rr];
          const face = Math.atan2(-p[0], -p[2]);
          const pp =
            phase === 'pull'
              ? pose({spine: -lean, head: -0.2, lSh: [1.2, 0.5], rSh: [1.2, 0.5], lEl: 0.3, rEl: 0.3, lHip: [-0.3, 0.1], rHip: [0.35, 0.1], rKn: 0.4})
              : pose({head: 0.35, spine: 0.08, lSh: [0.2, 0.1], rSh: i % 3 === 0 ? [1.0, 0.1] : [0.2, 0.1], rEl: i % 3 === 0 ? 1.6 : 0.2});
          return <Human key={i} position={p} rotation={[0, face, 0]} scale={c.s} outfit={c.o} p={pp} />;
        })}
        {/* 引き寄せられる物 */}
        {phase === 'pull' &&
          things.map((t, i) => {
            const u = sm((f / d - t.delay) / (0.9 - t.delay));
            const rr = t.r0 * (1 - u) + 0.15 * u;
            const fall = sm((u - 0.8) / 0.2);
            const p: [number, number, number] = [Math.cos(t.a) * rr, -fall * 0.4, Math.sin(t.a) * rr];
            const ry = t.ry + u * 3;
            const tilt = u * 0.9;
            const s = 1 - fall;
            if (s <= 0.02) return null;
            return (
              <group key={i} position={p} rotation={[tilt * 0.3, ry, tilt]} scale={s}>
                {t.k === 'cone' && <Cone />}
                {t.k === 'bike' && <Bike />}
                {t.k === 'board' && <Board />}
                {t.k === 'can' && (
                  <mesh position={[0, 0.06, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[0.033, 0.033, 0.12, 16]} />
                    <meshStandardMaterial color={['#c8282a', '#2a6ab8', '#e8c83a'][i % 3]} metalness={0.7} roughness={0.3} />
                  </mesh>
                )}
                {t.k === 'paper' && (
                  <mesh position={[0, 0.05 + Math.abs(Math.sin(f * 0.3 + i)) * 0.25, 0]} rotation={[f * 0.2 + i, i, f * 0.13]}>
                    <planeGeometry args={[0.21, 0.3]} />
                    <meshStandardMaterial color="#f4f2ea" side={THREE.DoubleSide} />
                  </mesh>
                )}
              </group>
            );
          })}
        {/* 穴に吸いこまれる砂ぼこり */}
        {(phase === 'sink' || phase === 'pull') &&
          Array.from({length: 60}).map((_, i) => {
            const r = mulberry32(i + 300);
            const t = ((f * 0.02 + r()) % 1);
            const a = r() * Math.PI * 2 + t * 2;
            const rr = (1 - t) * (1.2 + r() * 2.5) + 0.1;
            return (
              <mesh key={`d${i}`} position={[Math.cos(a) * rr, 0.05 + (1 - t) * r() * 0.4, Math.sin(a) * rr]} scale={0.02 + r() * 0.03}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshStandardMaterial color="#8a7a68" transparent opacity={0.6 * (1 - t)} />
              </mesh>
            );
          })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 2. 宇宙：燃えつきた星の芯 ＝ 中性子星（高速で回り、光のビームを出す） ----------
export const PulsarShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 2, 16], look: [0, 0, 0], fov: 44},
    {f: d, pos: [6, 3, 9], look: [0, 0, 0], fov: 44, ease: LIN},
  ];
  const blast = sm(f / 30);
  const spin = f * 0.22;
  // 磁力線（双極子の形 r = L sin²θ）
  const lines = useMemo(
    () =>
      [2.2, 3.2, 4.4].flatMap((L) =>
        [0, 1, 2, 3].map((k) => {
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 60; i++) {
            const th = 0.12 + (i / 60) * (Math.PI - 0.24);
            const r = L * Math.pow(Math.sin(th), 2);
            pts.push(new THREE.Vector3(r * Math.sin(th), r * Math.cos(th), 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), (k / 4) * Math.PI * 2));
          }
          return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.02, 6, false);
        }),
      ),
    [],
  );
  const star = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {uT: {value: 0}},
        vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
          void main(){ float fr = pow(1.0 - max(dot(vN, vV), 0.0), 2.0);
            float n = h(floor(vP*9.0 + vec3(uT*0.4,0.0,0.0)));
            vec3 c = mix(vec3(0.78,0.88,1.0), vec3(0.35,0.6,1.0), fr) * (1.4 + n*0.25) + vec3(0.6,0.8,1.0)*fr*1.5;
            gl_FragColor = vec4(c, 1.0); }`,
        toneMapped: false,
      }),
    [],
  );
  star.uniforms.uT.value = f;
  const tilt = 0.45;
  return (
    <AbsoluteFill>
      <Stage bg="#02030a">
        <CameraRig keys={keys} far={400} />
        <Stars count={2200} radius={150} seed={9} />
        {/* 星の最期の爆発の名残（ガスの殻） */}
        {Array.from({length: 220}).map((_, i) => {
          const r = mulberry32(i + 7);
          const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
          const R = 3 + blast * (6 + r() * 3) + f * 0.01;
          const c = ['#ff7a4a', '#ffb06a', '#8a6aff', '#5aa0ff'][i % 4];
          return (
            <mesh key={i} position={v.multiplyScalar(R).toArray()} scale={0.25 + r() * 0.5}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color={c} transparent opacity={0.18 * (1 - blast * 0.4)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          );
        })}
        <group rotation={[0, 0, tilt]}>
          <group rotation={[0, spin, 0]}>
            <mesh material={star}>
              <sphereGeometry args={[1, 64, 48]} />
            </mesh>
            {lines.map((g, i) => (
              <mesh key={i} geometry={g}>
                <meshBasicMaterial color="#7ab0ff" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
              </mesh>
            ))}
            {/* 磁極から出る光のビーム（少し傾いて回る） */}
            <group rotation={[0, 0, 0.5]}>
              {[1, -1].map((s) => (
                <group key={s}>
                  {[0.6, 1.0].map((w, k) => (
                    <mesh key={k} position={[0, s * 7, 0]} rotation={[s > 0 ? Math.PI : 0, 0, 0]}>
                      <coneGeometry args={[w * (k ? 1.1 : 0.5), 12, 24, 1, true]} />
                      <meshBasicMaterial color={k ? '#6aa0ff' : '#e8f4ff'} transparent opacity={k ? 0.12 : 0.28} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
                    </mesh>
                  ))}
                </group>
              ))}
            </group>
          </group>
        </group>
        {/* まわりのにじみ */}
        {[1.4, 2.0, 3.0].map((r, i) => (
          <mesh key={`g${i}`} scale={r}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshBasicMaterial color="#6aa0ff" transparent opacity={0.16 - i * 0.04} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
        <Label text="直径 約20km" position={[0, 2.3, 0]} scale={0.7} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. てんびん：スプーン1杯 vs 世界中の人 ----------
export const ScaleShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 3.6, 17], look: [0, 2.7, 0], fov: 44},
    {f: d, pos: [-1.6, 3.4, 15.5], look: [0, 2.6, 0], fov: 44, ease: LIN},
  ];
  // 人の山の側が先に下がっていて、スプーンを置いた瞬間にスプーン側へ一気に傾く
  const drop = sm((f - 18) / 14);
  const tilt = -0.18 + 0.5 * drop - Math.sin(Math.max(0, f - 32) * 0.5) * Math.exp(-Math.max(0, f - 32) * 0.12) * 0.04 * drop;
  const arm = 2.1;
  const pan = (side: number) => {
    const x = Math.cos(tilt) * arm * side;
    const y = 4.2 + Math.sin(tilt) * arm * side;
    return [x, y] as const;
  };
  const people = useMemo(() => {
    const r = mulberry32(5);
    const cols = ['#c94f4f', '#4f7fc9', '#f2c14e', '#5aa36e', '#e8eef5', '#2a2c34', '#9a6ab8', '#e88a4a'];
    return Array.from({length: 520}).map(() => {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * 0.85;
      const h = (0.85 - rad) * 1.4 * r() + 0.05;
      return {x: Math.cos(a) * rad, y: h, z: Math.sin(a) * rad * 0.7, c: cols[Math.floor(r() * cols.length)], ry: r() * 6, lean: (r() - 0.5) * 0.6};
    });
  }, []);
  const body = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.035, 0.07, 3, 8), new THREE.MeshStandardMaterial({roughness: 0.7}), people.length);
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({color: '#e9c4a4', roughness: 0.6}), people.length);
    const o = new THREE.Object3D();
    people.forEach((p, i) => {
      o.position.set(p.x, p.y + 0.07, p.z);
      o.rotation.set(p.lean, p.ry, p.lean * 0.5);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(p.c));
      o.position.set(p.x, p.y + 0.16, p.z);
      o.updateMatrix();
      head.setMatrixAt(i, o.matrix);
    });
    m.castShadow = true;
    head.castShadow = true;
    return {m, head};
  }, [people]);
  const [lx, ly] = pan(-1);
  const [rx, ry] = pan(1);
  const Pan: React.FC<{x: number; y: number; children?: React.ReactNode}> = ({x, y, children}) => (
    <group position={[x, y, 0]}>
      {[0, 1, 2].map((k) => {
        const a = (k / 3) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.5, -0.9, Math.sin(a) * 0.5]} rotation={[Math.sin(a) * 0.48, 0, -Math.cos(a) * 0.48]}>
            <cylinderGeometry args={[0.012, 0.012, 2.1, 6]} />
            <meshStandardMaterial color="#c8a868" metalness={0.9} roughness={0.25} />
          </mesh>
        );
      })}
      <mesh position={[0, -1.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.0, 0.85, 0.12, 48]} />
        <meshStandardMaterial color="#d8b878" metalness={0.9} roughness={0.25} />
      </mesh>
      <group position={[0, -1.78, 0]}>{children}</group>
    </group>
  );
  return (
    <AbsoluteFill>
      <Stage bg="#1a1f2e" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.6} />
        <hemisphereLight args={['#c8d8ff', '#2a2a3a', 0.6]} />
        <ambientLight intensity={0.2} />
        <spotLight position={[0, 14, 6]} angle={0.55} penumbra={0.6} intensity={260} distance={30} color="#fff0dc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[14, 64]} />
          <meshStandardMaterial color="#2a3040" roughness={0.5} metalness={0.2} />
        </mesh>
        {/* 台と柱 */}
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.1, 1.3, 0.3, 40]} />
          <meshStandardMaterial color="#b8985a" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.2, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.16, 4.0, 20]} />
          <meshStandardMaterial color="#c8a868" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0, 4.4, 0]}>
          <sphereGeometry args={[0.22, 24, 16]} />
          <meshStandardMaterial color="#d8b878" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* さお */}
        <mesh position={[0, 4.2, 0]} rotation={[0, 0, tilt]} castShadow>
          <boxGeometry args={[arm * 2 + 0.3, 0.14, 0.14]} />
          <meshStandardMaterial color="#c8a868" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* 左：スプーン1杯（拡大して見せる） */}
        <Pan x={lx} y={ly}>
          <group scale={7} position={[0, 0.02, 0]} rotation={[0, 0.4, 0]}>
            {f > 16 && <Spoon f={f} />}
          </group>
        </Pan>
        {/* 右：世界中の人の山 */}
        <Pan x={rx} y={ry}>
          <primitive object={body.m} />
          <primitive object={body.head} />
        </Pan>
        <Label text="スプーン1杯" position={[lx, ly - 2.25, 0.9]} scale={0.55} color="#bfe0ff" />
        <Label text="世界中の人" position={[rx, ry - 2.25, 0.9]} scale={0.55} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 4. 地球の断面：東京から中心を突き抜け、反対側へ（約42分） ----------
export const TunnelShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const ok = useEarthReady();
  const keys: CamKey[] = [
    {f: 0, pos: [3.6, 0.6, 2.4], look: [0, 0, 0], fov: 44},
    {f: d, pos: [3.0, 0.3, 3.2], look: [0, -0.05, 0], fov: 44, ease: LIN},
  ];
  // 東京が真上（+y）に来るように回した地球を、手前 1/4 だけ切り取る
  const rotQ = useMemo(() => new THREE.Quaternion().setFromUnitVectors(lonLatDir(TOKYO.lon, TOKYO.lat), new THREE.Vector3(0, 1, 0)), []);
  const mat = useMemo(() => {
    const m3 = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(rotQ.clone().invert()));
    return new THREE.ShaderMaterial({
      uniforms: {uDay: {value: null}, uRot: {value: m3}, uSun: {value: new THREE.Vector3(1, 0.6, 0.8).normalize()}},
      vertexShader: `varying vec3 vN; varying vec3 vL; void main(){ vL = normalize(position); vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform sampler2D uDay; uniform mat3 uRot; uniform vec3 uSun; varying vec3 vN; varying vec3 vL;
        void main(){ vec3 d = normalize(uRot * vL);
          float lat = asin(clamp(d.y,-1.0,1.0)); float phi = atan(d.z, -d.x);
          vec2 uv = vec2(phi/(2.0*3.14159265), 0.5 + lat/3.14159265); uv.x = fract(uv.x);
          vec3 c = texture2D(uDay, uv).rgb; float l = 0.25 + 0.95*max(dot(normalize(vN), uSun), 0.0);
          gl_FragColor = vec4(c*l, 1.0); }`,
      side: THREE.FrontSide,
    });
  }, [rotQ]);
  mat.uniforms.uDay.value = useTex('tex/earth/day.jpg');
  const face = canvasTex('ns_layers', 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    const C = 256;
    const ring = (r: number, c0: string, c1: string) => {
      const gr = g.createRadialGradient(C, C, 0, C, C, r);
      gr.addColorStop(0, c0);
      gr.addColorStop(1, c1);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(C, C, r, 0, Math.PI * 2);
      g.fill();
    };
    ring(256, '#c8502a', '#7a2a1a'); // マントル
    ring(252 * 0.546, '#ffb03a', '#e8742a'); // 外核
    ring(252 * 0.19, '#fff8c8', '#ffd060'); // 内核
    g.strokeStyle = '#5a4a3a';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(C, C, 253, 0, Math.PI * 2);
    g.stroke();
  });
  if (!ok) return <AbsoluteFill style={{background: '#02030a'}} />;
  // 東京（上）→ 中心 → 反対側（下）へ光の点が落ちていく
  const t = sm(f / (d * 0.82));
  const y = 1 - t * 2;
  return (
    <AbsoluteFill>
      <Stage bg="#02030a">
        <CameraRig keys={keys} far={400} />
        <Stars count={1800} radius={150} seed={4} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[4, 3, 3]} intensity={1.2} />
        {/* 地表（手前の 1/4 を切り取り） */}
        <mesh material={mat}>
          <sphereGeometry args={[1, 128, 96, Math.PI, Math.PI * 1.5]} />
        </mesh>
        {/* 切り口（層） */}
        {[0, -Math.PI * 0.5].map((ry, i) => (
          <mesh key={i} rotation={[0, ry, 0]} position={[0, 0, 0]}>
            <circleGeometry args={[0.999, 96, -Math.PI / 2, Math.PI]} />
            <meshBasicMaterial map={face} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        ))}
        {/* 通り道と、落ちていく光 */}
        <mesh position={[0, (1 + y) / 2, 0.001]}>
          <cylinderGeometry args={[0.006, 0.006, Math.max(0.001, 1 - y), 8]} />
          <meshBasicMaterial color="#bfe0ff" transparent opacity={0.85} toneMapped={false} />
        </mesh>
        <group position={[0, y, 0]}>
          {[0.025, 0.06, 0.12].map((r, i) => (
            <mesh key={i} scale={r}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshBasicMaterial color={i ? '#7ab8ff' : '#ffffff'} transparent opacity={i ? 0.35 - i * 0.1 : 1} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
        <Label text="東京" position={[0.25, 1.18, 0.1]} scale={0.22} />
        <Label text="地球の反対側" position={[0.3, -1.2, 0.1]} scale={0.22} />
        <Label text="中心" position={[0.32, 0.02, 0.25]} scale={0.16} color="#fff2b0" />
      </Stage>
      {/* 経過時間 */}
      <div style={{position: 'absolute', right: 120, top: 520, fontFamily: SANS, fontWeight: 900, fontSize: 96, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,0.8)', fontVariantNumeric: 'tabular-nums'}}>
        {Math.round(t * 42)}
        <span style={{fontSize: 52, marginLeft: 6}}>分</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 5. 宇宙から見た日本：東京で大爆発（白い光と衝撃波） ----------
export const BlastShot: React.FC<{d: number; at: number}> = ({d, at}) => {
  const f = useCurrentFrame();
  const ok = useEarthReady();
  const dir = lonLatDir(TOKYO.lon, TOKYO.lat);
  const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
  const cam = (dist: number, up: number, sideK: number): [number, number, number] => {
    const p = dir.clone().multiplyScalar(dist).add(new THREE.Vector3(0, up, 0)).add(side.clone().multiplyScalar(sideK));
    return [p.x, p.y, p.z];
  };
  const keys: CamKey[] = [
    {f: 0, pos: cam(1.5, -0.12, 0.05), look: dir.clone().multiplyScalar(0.98).toArray() as [number, number, number], fov: 36},
    {f: d, pos: cam(2.3, -0.2, 0.15), look: dir.clone().multiplyScalar(0.85).toArray() as [number, number, number], fov: 38, ease: LIN},
  ];
  const k = Math.max(0, f - at);
  const flash = k > 0 ? Math.exp(-k * 0.06) : 0;
  const wave = sm(k / 70);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir), []);
  if (!ok) return <AbsoluteFill style={{background: '#02030a'}} />;
  return (
    <AbsoluteFill>
      <Stage bg="#02030a">
        <CameraRig keys={keys} near={0.01} far={400} />
        <Stars count={2200} radius={150} seed={2} />
        <RealEarth sun={[-0.45, 0.75, -0.2]} spin={0} tilt={0} nightK={1 - wave * 0.6} />
        {k > 0 && (
          <group position={dir.clone().multiplyScalar(1.004).toArray()} quaternion={q}>
            {/* 火の玉 */}
            {[0.02, 0.05, 0.1].map((r, i) => (
              <mesh key={i} scale={r * (0.4 + Math.min(1, k / 12) * (1 + wave * 1.8))}>
                <sphereGeometry args={[1, 24, 16]} />
                <meshBasicMaterial color={i ? '#ffb070' : '#ffffff'} transparent opacity={(i ? 0.5 - i * 0.12 : 1) * (0.35 + flash * 0.65 + (1 - wave) * 0.2)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
              </mesh>
            ))}
            {/* 地表を広がる衝撃波の輪 */}
            {[0, 1].map((i) => {
              const w = sm((k - i * 14) / 80);
              if (w <= 0) return null;
              return (
                <mesh key={`w${i}`} scale={0.02 + w * 0.32}>
                  <ringGeometry args={[0.86, 1, 96]} />
                  <meshBasicMaterial color="#fff0d8" transparent opacity={(1 - w) * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
              );
            })}
            {/* 黒い煙のかさ */}
            <mesh position={[0, 0, 0.002]} scale={0.02 + wave * 0.16}>
              <circleGeometry args={[1, 48]} />
              <meshBasicMaterial color="#3a2a22" transparent opacity={0.45 * wave} depthWrite={false} />
            </mesh>
          </group>
        )}
        <pointLight position={dir.clone().multiplyScalar(1.2).toArray()} intensity={k > 0 ? 3 * flash + 0.6 : 0} distance={2} color="#ffd8a8" />
      </Stage>
      {/* 白い閃光 */}
      <AbsoluteFill style={{background: '#fff', opacity: flash * 0.85, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};

// ---------- 6. 中性子星どうしがぶつかる（重力の波 → 衝突 → 金のつぶが飛び散る） ----------
export const MergerShot: React.FC<{d: number; at: number}> = ({d, at}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 5.5, 11], look: [0, 0, 0], fov: 44},
    {f: d, pos: [3, 3.4, 9], look: [0, 0.3, 0], fov: 46, ease: LIN},
  ];
  const k = Math.max(0, f - at);
  const pre = Math.min(f, at);
  const r = Math.max(0.0, 2.2 * Math.pow(1 - pre / (at + 1), 0.6));
  const ang = pre * 0.08 + Math.pow(pre / (at + 1), 3) * 14;
  const grid = useMemo(() => {
    const g = new THREE.PlaneGeometry(26, 26, 120, 120);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  {
    const p = grid.attributes.position;
    const ox = Math.cos(ang) * r, oz = Math.sin(ang) * r;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const d1 = Math.hypot(x - ox, z - oz), d2 = Math.hypot(x + ox, z + oz);
      const R = Math.hypot(x, z);
      let y = -1.2 / (1 + d1 * d1 * 0.8) - 1.2 / (1 + d2 * d2 * 0.8);
      // らせん状に広がる重力の波
      y += Math.sin(R * 2.2 - f * 0.35 + Math.atan2(z, x) * 2) * 0.12 * Math.exp(-R * 0.08) * (k > 0 ? Math.exp(-k * 0.02) + 0.3 : 1);
      p.setY(i, y - 1.6);
    }
    p.needsUpdate = true;
  }
  const NS: React.FC<{p: [number, number, number]}> = ({p}) => (
    <group position={p}>
      <mesh scale={0.35}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshBasicMaterial color="#e8f4ff" toneMapped={false} />
      </mesh>
      {[0.6, 1.0].map((s, i) => (
        <mesh key={i} scale={s}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color="#7ab0ff" transparent opacity={0.25 - i * 0.1} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
  const gold = useMemo(() => {
    const rr = mulberry32(17);
    return Array.from({length: 420}).map(() => {
      const v = new THREE.Vector3(rr() - 0.5, (rr() - 0.5) * 0.6, rr() - 0.5).normalize();
      return {v, sp: 0.04 + rr() * 0.08, s: 0.03 + rr() * 0.06, c: rr() < 0.7 ? '#ffd46a' : rr() < 0.5 ? '#ff9a4a' : '#fff2c0'};
    });
  }, []);
  const flash = k > 0 ? Math.exp(-k * 0.08) : 0;
  return (
    <AbsoluteFill>
      <Stage bg="#03040c">
        <CameraRig keys={keys} far={400} />
        <Stars count={2400} radius={150} seed={11} />
        <mesh geometry={grid}>
          <meshBasicMaterial color="#3a5a9a" wireframe transparent opacity={0.35} />
        </mesh>
        {k <= 0 && (
          <>
            <NS p={[Math.cos(ang) * r, 0, Math.sin(ang) * r]} />
            <NS p={[-Math.cos(ang) * r, 0, -Math.sin(ang) * r]} />
          </>
        )}
        {k > 0 && (
          <>
            {[0.3, 0.8, 1.6].map((s, i) => (
              <mesh key={i} scale={s * (1 + flash * 2 + k * 0.01)}>
                <sphereGeometry args={[1, 32, 24]} />
                <meshBasicMaterial color={i ? '#ffb46a' : '#ffffff'} transparent opacity={(i ? 0.4 - i * 0.1 : 1) * (0.3 + flash * 0.7)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
              </mesh>
            ))}
            {gold.map((g, i) => {
              const dist = g.sp * k * (1 - Math.min(0.5, k * 0.002));
              return (
                <mesh key={i} position={g.v.clone().multiplyScalar(dist + 0.2).toArray()} scale={g.s}>
                  <icosahedronGeometry args={[1, 0]} />
                  <meshBasicMaterial color={g.c} toneMapped={false} />
                </mesh>
              );
            })}
          </>
        )}
      </Stage>
      <AbsoluteFill style={{background: '#fff8e8', opacity: flash * 0.8, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};

// ---------- 7. 金の指輪：宝石箱の中で光る（宇宙から降る金のつぶ） ----------
export const RingShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.08, 0.2, 0.42], look: [0, 0.075, 0], fov: 34},
    {f: d, pos: [0.2, 0.15, 0.3], look: [0, 0.08, 0], fov: 32, ease: LIN},
  ];
  const velvet = canvasTex('ns_velvet', 256, 256, (g) => {
    g.fillStyle = '#3a0e1e';
    g.fillRect(0, 0, 256, 256);
    const r = mulberry32(3);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(${120 + r() * 60},${30 + r() * 20},${50 + r() * 30},0.12)`;
      g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
  });
  return (
    <AbsoluteFill>
      <Stage bg="#08060a" shadows>
        <CameraRig keys={keys} near={0.005} />
        <EnvMap intensity={1.2} />
        <ambientLight intensity={0.15} />
        <spotLight position={[0.3, 1.2, 0.5]} angle={0.35} penumbra={0.7} intensity={14} distance={3} color="#fff2dc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} />
        <pointLight position={[-0.3, 0.3, 0.2]} intensity={0.6} color="#ffc88a" distance={1.5} />
        {/* 宝石箱（ふた・台座） */}
        <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.04, 0.2]} />
          <meshStandardMaterial map={velvet} roughness={1} />
        </mesh>
        <mesh position={[0, 0.045, -0.01]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.2, 24]} />
          <meshStandardMaterial map={velvet} roughness={1} />
        </mesh>
        <mesh position={[0, 0.13, -0.11]} rotation={[-0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.2, 0.03]} />
          <meshStandardMaterial map={velvet} roughness={1} />
        </mesh>
        {/* 金の指輪（くぼみに差しこんで立つ） */}
        <group position={[0, 0.085, -0.004]} rotation={[0, Math.sin(f * 0.02) * 0.15, 0]}>
          <mesh castShadow>
            <torusGeometry args={[0.032, 0.0055, 32, 96]} />
            <meshStandardMaterial color="#ffcf6a" metalness={1} roughness={0.14} envMapIntensity={1.6} />
          </mesh>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3, 3]} />
          <meshStandardMaterial color="#1a1214" roughness={0.6} />
        </mesh>
        {/* 上から降ってくる金のつぶ（星くず） */}
        {Array.from({length: 70}).map((_, i) => {
          const r = mulberry32(i + 90);
          const t = ((f * 0.006 + r()) % 1);
          const p: [number, number, number] = [(r() - 0.5) * 0.4, 0.5 - t * 0.45, (r() - 0.5) * 0.3 - 0.02];
          const tw = 0.5 + 0.5 * Math.sin(f * 0.4 + i);
          return (
            <mesh key={i} position={p} scale={0.0015 + tw * 0.0018}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#ffe6a0" transparent opacity={(1 - t) * 0.9} toneMapped={false} />
            </mesh>
          );
        })}
        {/* 指輪のきらめき */}
        {[0, 1, 2].map((i) => {
          const tw = Math.max(0, Math.sin(f * 0.12 + i * 2.1));
          const a = i * 2.2 + 0.6;
          return (
            <mesh key={`s${i}`} position={[Math.cos(a) * 0.036, 0.085 + Math.sin(a) * 0.036, 0.004]} scale={0.006 * tw}>
              <octahedronGeometry args={[1, 0]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
export {SkyDome, fbm3};
