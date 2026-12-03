import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {CarModel, CarKind} from '../three/CarModel';
import {Human, walkPose, pose, Outfit} from '../three/Human';
import {walkAlong} from '../three/Walk';
import {mulberry32} from '../lib/rand';
import {EnvMap} from '../three/EnvMap';
import {Streets, Buildings, RW} from '../car/City';
import {EarthView, camMove, camOver, SurfaceRing} from '../hokkaido/EarthShots';
import {surf} from '../hokkaido/HkEarth';
import {canvasTex} from '../sake/kit';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const ASH = '#8e8a84';

// ---------- 地図：富士山から東へ流れる灰 ----------
const FUJI = {lon: 138.73, lat: 35.36};
export const AshMapShot: React.FC<{d: number; spreadAt: number}> = ({d, spreadAt}) => {
  return (
    <EarthView
      d={d}
      keys={camMove(camOver(139.3, 35.2, 0.12, 2.0, 40), camOver(139.5, 35.3, 0.16, 2.2, 40))}
      look={() => ({set: 'tk', gone: 0, clouds: 0.1, spec: 0.3})}
      dim={0.25}
      extra={(f, spin) => {
        const k = sm((f - spreadAt) / (d - spreadAt - 20));
        const blobs = Array.from({length: 90}).map((_, i) => {
          const r = mulberry32(i + 3);
          const t = r(); // 富士山からの距離の割合
          if (t > k) return null;
          // 西風で東へ。少し北東に曲がりながら、広がる
          const lon = FUJI.lon + t * 2.4 + (r() - 0.5) * (0.08 + t * 0.5);
          const lat = FUJI.lat + t * 0.42 + Math.sin(t * 3) * 0.05 + (r() - 0.5) * (0.06 + t * 0.35);
          const p = surf(lon, lat, spin, 1.0015 + i * 0.000004);
          const n = new THREE.Vector3(...p).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
          const s = 0.0016 + t * 0.0034 + r() * 0.001;
          return (
            <mesh key={i} position={p} quaternion={q} scale={s}>
              <circleGeometry args={[1, 24]} />
              <meshBasicMaterial color={t < 0.15 ? '#5a5450' : '#8a8580'} transparent opacity={0.55 * (1 - t * 0.35)} depthWrite={false} />
            </mesh>
          );
        });
        return (
          <>
            {blobs}
            {[0, 1].map((i) => {
              const t = ((f + i * 22) % 44) / 44;
              return <SurfaceRing key={i} lon={FUJI.lon} lat={FUJI.lat} radiusDeg={0.05 + t * 0.25} spin={spin} color="#ff5a30" opacity={(1 - t) * 0.9} width={0.0004} />;
            })}
            <SurfaceRing lon={139.69} lat={35.69} radiusDeg={0.06} spin={spin} color="#ffd24a" opacity={0.9 * sm((f - spreadAt - 40) / 20)} width={0.0004} />
          </>
        );
      }}
    />
  );
};

// ---------- 灰の降る東京 ----------
// ash: 0〜1（積もり具合）。灰は粒で降り、道・車の屋根・街路樹がだんだん灰色になる
const AshFall: React.FC<{f: number; n?: number; center?: [number, number, number]; area?: [number, number, number]}> = ({f, n = 2500, center = [0, 0, 0], area = [60, 30, 60]}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const seeds = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: n}).map(() => [r(), r(), r(), 0.6 + r() * 0.8]);
  }, [n]);
  const pa = geo.attributes.position as THREE.BufferAttribute;
  seeds.forEach(([a, b, c, s], i) => {
    const y = area[1] - ((((f * 0.05 * s + b * area[1]) % area[1]) + area[1]) % area[1]);
    pa.setXYZ(i, center[0] + (a - 0.5) * area[0] + f * 0.02 * s, center[1] + y, center[2] + (c - 0.5) * area[2]);
  });
  pa.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial color="#b8b2aa" size={0.06} sizeAttenuation transparent opacity={0.85} depthWrite={false} />
    </points>
  );
};

// 高架の線路と、止まった通勤電車（銀色の車体に緑の帯）
const trainTex = () =>
  canvasTex('ash_train', 512, 128, (g) => {
    g.fillStyle = '#d8dce0';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#3aa85a';
    g.fillRect(0, 90, 512, 12);
    g.fillStyle = '#1e2a34';
    for (let x = 20; x < 500; x += 64) g.fillRect(x, 26, 44, 40);
    g.fillStyle = '#8a8e94';
    [100, 260, 420].forEach((x) => g.fillRect(x, 22, 26, 80));
  });
const Viaduct: React.FC<{z: number; ash: number}> = ({z, ash}) => {
  const tex = trainTex();
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 8, 0]} castShadow receiveShadow>
        <boxGeometry args={[300, 1.2, 9]} />
        <meshStandardMaterial color="#b8b4ac" roughness={0.9} />
      </mesh>
      {Array.from({length: 16}).map((_, i) => (
        <mesh key={i} position={[-150 + i * 20, 3.7, 0]} castShadow>
          <boxGeometry args={[1.6, 7.4, 6]} />
          <meshStandardMaterial color="#a8a49c" roughness={0.9} />
        </mesh>
      ))}
      {/* 架線柱 */}
      {Array.from({length: 16}).map((_, i) => (
        <mesh key={`p${i}`} position={[-150 + i * 20, 12, -4]} castShadow>
          <boxGeometry args={[0.3, 7, 0.3]} />
          <meshStandardMaterial color="#6a6e74" metalness={0.5} />
        </mesh>
      ))}
      {/* 止まった電車（10 両のうち見える分） */}
      {Array.from({length: 6}).map((_, i) => (
        <group key={`c${i}`} position={[-40 + i * 20.5, 10.6, -1.5]}>
          <mesh castShadow>
            <boxGeometry args={[20, 3.4, 2.9]} />
            <meshStandardMaterial map={tex} roughness={0.35} metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.75, 0]}>
            <boxGeometry args={[20, 0.1, 2.7]} />
            <meshStandardMaterial color={new THREE.Color('#9a9ea4').lerp(new THREE.Color(ASH), ash)} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const KINDS: CarKind[] = ['sedan', 'kei', 'suv', 'van', 'taxi', 'sedan', 'kei', 'truck'];
const COLS = ['#f4f4f2', '#1a1a1c', '#c8ccd2', '#2a4a8a', '#e8c040', '#b8281e', '#f0f0ec', '#eef0f0'];

export const AshCityShot: React.FC<{d: number; ash0: number; ash1: number; cam: 'street' | 'high' | 'signal'}> = ({d, ash0, ash1, cam}) => {
  const f = useCurrentFrame();
  const ash = ash0 + (ash1 - ash0) * sm(f / d);
  const keys: CamKey[] =
    cam === 'street'
      ? [
          {f: 0, pos: [-3, 1.6, 14], look: [0, 3.0, -10], fov: 54},
          {f: d, pos: [-1.5, 1.7, 9], look: [0, 3.2, -10], fov: 52, ease: LIN},
        ]
      : cam === 'signal'
        ? [
            {f: 0, pos: [10, 4.2, 12], look: [6.5, 4.6, 6.5], fov: 46},
            {f: d, pos: [11, 3.8, 14], look: [6.5, 3.6, 4], fov: 50, ease: LIN},
          ]
        : [
            {f: 0, pos: [4, 26, 50], look: [0, 0, -4], fov: 50},
            {f: d, pos: [2, 34, 58], look: [0, 0, -6], fov: 52, ease: LIN},
          ];
  const cars = useMemo(() => {
    const a: {x: number; z: number; ry: number; k: CarKind; c: string}[] = [];
    for (let i = 0; i < 10; i++) a.push({x: -RW / 2 - 5 - i * 6.4, z: -RW * 0.125 - (i % 2) * RW * 0.25, ry: 0, k: KINDS[i % 8], c: COLS[(i * 3) % 8]});
    for (let i = 0; i < 10; i++) a.push({x: RW / 2 + 5 + i * 6.4, z: RW * 0.125 + (i % 2) * RW * 0.25, ry: Math.PI, k: KINDS[(i + 3) % 8], c: COLS[(i * 5 + 1) % 8]});
    for (let i = 0; i < 8; i++) a.push({x: RW * 0.125 + (i % 2) * RW * 0.25, z: RW / 2 + 5 + i * 6.4, ry: Math.PI / 2, k: KINDS[(i + 5) % 8], c: COLS[(i * 7 + 2) % 8]});
    return a;
  }, []);
  const people = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 26}).map((_, i) => ({x: (i % 2 ? 1 : -1) * (RW / 2 + 1 + r() * 3), z0: -40 + r() * 80, dir: (r() < 0.5 ? 1 : -1) as 1 | -1, sp: 0.8 + r() * 0.4, o: [{shirt: '#2a2c34', pants: '#2a2c34'}, {shirt: '#e8eef5', pants: '#2f3e5c'}, {shirt: '#c8b8a0', pants: '#3a3430'}, {shirt: '#4f7fc9', pants: '#26303d'}][i % 4] as Outfit, umb: ['#1a1a1e', '#f4f4f0', '#2a4a8a', '#c83a3a'][i % 4]}));
  }, []);
  const sky = new THREE.Color('#a8b8c8').lerp(new THREE.Color('#8a8070'), Math.min(1, ash * 1.6));
  const groundAsh = (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial color={ASH} roughness={1} transparent opacity={Math.min(0.92, ash * 1.1)} depthWrite={false} />
    </mesh>
  );
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <AbsoluteFill>
      <Stage bg={`#${sky.getHexString()}`} shadows fog={[`#${sky.getHexString()}`, 20 + (1 - ash) * 60, 120 + (1 - ash) * 160]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.4} />
        <SkyDome top={`#${new THREE.Color('#6a7a8a').lerp(new THREE.Color('#5a5048'), ash).getHexString()}`} horizon={`#${sky.getHexString()}`} sunDir={[0.4, 0.5, -0.6]} sunColor="#ffb070" sunPower={2} radius={380} />
        <hemisphereLight args={['#d8d0c4', '#5a5248', 0.9 - ash * 0.3]} />
        <ambientLight intensity={0.25} />
        <primitive object={tgt} />
        <directionalLight position={[30, 50, 20]} target={tgt} intensity={1.6 * (1 - ash * 0.6)} color="#ffd0a0" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-50} shadow-camera-right={50} shadow-camera-top={50} shadow-camera-bottom={-50} shadow-camera-far={200} shadow-bias={-0.0003} shadow-radius={5} />
        <Streets signalsOff={ash > 0.15} green={false} />
        {groundAsh}
        <Buildings seed={2} />
        <Viaduct z={-30} ash={ash} />
        {/* 止まった車：ハザードランプが点滅し、屋根に灰が積もる */}
        {cars.map((c, i) => {
          const blink = Math.floor(f / 12 + i) % 2 === 0 ? 1 : 0;
          return (
            <group key={i}>
              <CarModel kind={c.k} color={c.c} position={[c.x, 0, c.z]} rotation={[0, c.ry, 0]} lights={0.3 + blink * 0.7} />
              <mesh position={[c.x, c.k === 'truck' ? 2.66 : c.k === 'van' || c.k === 'kei' ? 1.95 : 1.48, c.z]} rotation={[0, c.ry, 0]}>
                <boxGeometry args={[c.k === 'truck' ? 3.4 : 1.6, 0.03 + ash * 0.06, c.k === 'truck' ? 2 : 1.4]} />
                <meshStandardMaterial color={ASH} roughness={1} transparent opacity={Math.min(1, ash * 1.5)} />
              </mesh>
            </group>
          );
        })}
        {/* 傘とマスクで歩く人 */}
        {people.map((p, i) => {
          const w = walkAlong({x: p.x, z0: p.z0, dir: p.dir, speed: p.sp, zMin: -45, zMax: 45}, f);
          return (
            <group key={i} position={[w.pos[0], 0.18, w.pos[2]]} rotation={[0, w.ry, 0]}>
              <Human outfit={p.o} p={{...walkPose(w.phase, 0.7), rSh: [0.9, 0.15], rEl: 1.4, spine: 0.12}} />
              <mesh position={[0.02, 1.66, 0.09]}>
                <boxGeometry args={[0.13, 0.08, 0.04]} />
                <meshStandardMaterial color="#f4f4f2" />
              </mesh>
              <group position={[0.12, 2.15, 0.1]}>
                <mesh castShadow>
                  <coneGeometry args={[0.55, 0.28, 16, 1, true]} />
                  <meshStandardMaterial color={p.umb} roughness={0.5} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, -0.4, 0]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.8, 6]} />
                  <meshStandardMaterial color="#3a3a3e" />
                </mesh>
                <mesh position={[0, 0.12, 0]} scale={[1, 0.18, 1]}>
                  <sphereGeometry args={[0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial color={ASH} roughness={1} transparent opacity={Math.min(1, ash * 1.4)} />
                </mesh>
              </group>
            </group>
          );
        })}
        <AshFall f={f} center={cam === 'high' ? [0, 0, 0] : [0, 0, 0]} area={cam === 'high' ? [120, 40, 120] : [50, 20, 50]} n={cam === 'high' ? 4000 : 2600} />
      </Stage>
    </AbsoluteFill>
  );
};

// オチ：灰で真っ白になった首都圏。遠くに煙を上げる富士山
export const AshEndShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [10, 30, 40], look: [-40, 8, -120], fov: 52},
    {f: d, pos: [8, 40, 52], look: [-40, 10, -120], fov: 54, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#b0aaa2" shadows fog={['#b8b2aa', 60, 340]}>
        <CameraRig keys={keys} />
        <SkyDome top="#7a7470" horizon="#c8c0b4" sunDir={[-0.3, 0.2, -1]} sunColor="#ffb070" sunPower={3} radius={500} />
        <hemisphereLight args={['#e8e4dc', '#8a8478', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-60, 40, -80]} intensity={1.0} color="#ffc890" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-80} shadow-camera-right={80} shadow-camera-top={80} shadow-camera-bottom={-80} shadow-camera-far={300} shadow-bias={-0.0003} />
        <Streets signalsOff />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, 0]}>
          <planeGeometry args={[600, 600]} />
          <meshStandardMaterial color="#a8a39c" roughness={1} />
        </mesh>
        <Buildings seed={4} />
        {/* ビルの屋上も灰色に */}
        {/* 遠くの富士山と噴煙 */}
        <group position={[-60, 0, -260]}>
          <mesh>
            <coneGeometry args={[120, 38, 64, 1, true]} />
            <meshStandardMaterial color="#6a6866" roughness={1} />
          </mesh>
          {Array.from({length: 40}).map((_, i) => {
            const t = ((f * 0.004 + i / 40) % 1);
            return (
              <mesh key={i} position={[t * t * 160, 40 + t * 90, (i % 3) * 6]} scale={8 + t * 30}>
                <icosahedronGeometry args={[1, 2]} />
                <meshStandardMaterial color="#4a4644" transparent opacity={0.7 * (1 - t * 0.5)} depthWrite={false} />
              </mesh>
            );
          })}
        </group>
        <AshFall f={f} area={[160, 50, 160]} n={5000} />
      </Stage>
    </AbsoluteFill>
  );
};
export {pose};
