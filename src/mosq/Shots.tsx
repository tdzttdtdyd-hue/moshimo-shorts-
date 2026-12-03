import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, delayRender, continueRender} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome, Forest, TreeSpec} from '../three/Landscape';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {mulberry32, fbm3} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {PreloadEarth, useTex, lonLatDir} from '../jiten/RealEarth';
import {EnvMap} from '../three/EnvMap';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;

// ---------- 蚊のモデル（単位 m だが、アップ用に大きく作って scale で縮める：体長 約 1） ----------
// 細い胴（胸・腹の節）、長い口（口吻）、触角、6 本の長い脚（関節つき）、すけた羽 2 枚（羽ばたき）
export const Mosquito: React.FC<{position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; f: number; flap?: boolean}> = ({position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, f, flap = true}) => {
  const legGeo = useMemo(() => {
    const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25, 0.25, 0), new THREE.Vector3(0.55, -0.1, 0), new THREE.Vector3(0.8, -0.55, 0)];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 5, false);
  }, []);
  const wingGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.12, 0.08, 0.55, 0.05);
    s.quadraticCurveTo(0.62, 0, 0.55, -0.04);
    s.quadraticCurveTo(0.2, -0.05, 0, 0);
    return new THREE.ShapeGeometry(s, 16);
  }, []);
  const w = flap ? Math.sin(f * 2.6) * 0.9 : 0.2;
  const body = <meshStandardMaterial color="#3a3430" roughness={0.6} />;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* 頭・胸・腹（白黒のしま） */}
      <mesh position={[0.32, 0.02, 0]} castShadow>
        <sphereGeometry args={[0.06, 14, 10]} />
        {body}
      </mesh>
      <mesh position={[0.16, 0.03, 0]} scale={[1.2, 1, 0.9]} castShadow>
        <sphereGeometry args={[0.09, 16, 12]} />
        {body}
      </mesh>
      {Array.from({length: 7}).map((_, i) => (
        <mesh key={i} position={[-0.02 - i * 0.07, 0.02 - i * 0.012, 0]} rotation={[0, 0, Math.PI / 2 + 0.15]} castShadow>
          <cylinderGeometry args={[0.05 - i * 0.004, 0.05 - (i + 1) * 0.004, 0.07, 12]} />
          <meshStandardMaterial color={i % 2 ? '#e8e4dc' : '#2a2420'} roughness={0.6} />
        </mesh>
      ))}
      {/* 口吻（細長い針） */}
      <mesh position={[0.48, -0.03, 0]} rotation={[0, 0, Math.PI / 2 + 0.25]}>
        <cylinderGeometry args={[0.006, 0.003, 0.24, 6]} />
        {body}
      </mesh>
      {/* 触角（ふさふさ） */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.36, 0.05, s * 0.02]} rotation={[s * 0.4, 0, -0.5]}>
          <mesh position={[0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.004, 0.003, 0.13, 5]} />
            {body}
          </mesh>
          {Array.from({length: 6}).map((_, k) => (
            <mesh key={k} position={[0.02 + k * 0.02, 0, 0]} rotation={[0, 0, 0.8]}>
              <cylinderGeometry args={[0.001, 0.001, 0.04, 3]} />
              {body}
            </mesh>
          ))}
        </group>
      ))}
      {/* 脚 6 本 */}
      {[0.22, 0.15, 0.08].map((x, i) =>
        [-1, 1].map((s) => (
          <group key={`${i}${s}`} position={[x, -0.03, s * 0.04]} rotation={[s * (1.2 - i * 0.2), (i - 1) * 0.6 * s, -0.3 + i * 0.25]}>
            <mesh geometry={legGeo}>
              <meshStandardMaterial color="#2a2420" roughness={0.6} />
            </mesh>
          </group>
        )),
      )}
      {/* 羽（すけて、虹色に光る） */}
      {[-1, 1].map((s) => (
        <group key={`w${s}`} position={[0.16, 0.08, s * 0.03]} rotation={[s * (0.4 + w), 0, -0.25]}>
          <mesh geometry={wingGeo} rotation={[0, Math.PI, 0]} scale={[-1, 1, 1]}>
            <meshPhysicalMaterial color="#e8f0f8" transparent opacity={0.35} roughness={0.1} iridescence={1} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// ---------- 1. 夏の夜の部屋：ぷーんと飛ぶ蚊、かゆがる人、蚊取り線香 ----------
export const SummerRoomShot: React.FC<{d: number; gone?: number}> = ({d, gone = 0}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.9, 1.0, 1.6], look: [0.0, 0.45, -0.3], fov: 44},
    {f: d, pos: [1.4, 1.4, 2.3], look: [0, 0.35, -0.2], fov: 48, ease: LIN},
  ];
  const tatami = canvasTex('mosq_tatami', 256, 256, (g) => {
    g.fillStyle = '#c8b878';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      g.fillStyle = y % 6 ? 'rgba(120,100,50,0.15)' : 'rgba(255,255,220,0.1)';
      g.fillRect(0, y, 256, 1.5);
    }
    g.fillStyle = '#2a3a2a';
    g.fillRect(0, 0, 256, 8);
  }, [3, 6]);
  const mx = Math.sin(f * 0.07) * 0.3, my = 0.6 + Math.sin(f * 0.11) * 0.12, mz = Math.cos(f * 0.05) * 0.2;
  const scratch = Math.sin(f * 0.6) * 0.15;
  return (
    <AbsoluteFill>
      <Stage bg="#0a1020" shadows>
        <CameraRig keys={keys} />
        <hemisphereLight args={['#5a6a9a', '#3a2a1a', 0.4]} />
        <ambientLight intensity={0.15} />
        {/* 月明かりの窓と、部屋の電気（あかりは低め） */}
        <directionalLight position={[-3, 3, -2]} intensity={0.6} color="#a8b8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <pointLight position={[0.4, 1.6, 0.4]} intensity={4} distance={6} color="#ffd8a0" castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[6, 6]} />
          <meshStandardMaterial map={tatami} roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.2, -1.2]} receiveShadow>
          <planeGeometry args={[6, 2.4]} />
          <meshStandardMaterial color="#d8c8a8" roughness={0.9} />
        </mesh>
        {/* ふすまの窓（月夜） */}
        <mesh position={[-1.2, 1.2, -1.18]}>
          <planeGeometry args={[1.2, 1.0]} />
          <meshStandardMaterial color="#1a2a4a" emissive="#2a3a6a" emissiveIntensity={0.6} />
        </mesh>
        {/* 布団と、寝ている人（腕をかく） */}
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.12, 2.0]} />
          <meshStandardMaterial color="#f4f4f0" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.16, 0.25]} scale={[0.48, 0.08, 0.7]} castShadow>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#6a8ac8" roughness={0.95} />
        </mesh>
        {/* まくら・頭（髪）・布団から出た腕（かゆくてかく） */}
        <mesh position={[0, 0.16, -0.78]} scale={[0.3, 0.06, 0.16]} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#f8f8f4" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.26, -0.72]} scale={[0.1, 0.09, 0.11]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#2a2018" roughness={0.9} />
        </mesh>
        <group position={[0.28, 0.24, -0.35]} rotation={[0, 0.3 + scratch, 0]}>
          <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.035, 0.26, 4, 10]} />
            <meshStandardMaterial color="#e9b99a" roughness={0.7} />
          </mesh>
        </group>
        <mesh position={[0.22, 0.25, -0.1]} rotation={[Math.PI / 2, 0, 0.4]} castShadow>
          <capsuleGeometry args={[0.035, 0.24, 4, 10]} />
          <meshStandardMaterial color="#e9b99a" roughness={0.7} />
        </mesh>
        {/* かゆいところの赤いあと */}
        <mesh position={[0.24, 0.29, -0.05]} scale={[0.02, 0.006, 0.02]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#e86a6a" />
        </mesh>
        {/* 蚊取り線香（うずまきの線香、けむり、豚の入れ物） */}
        <group position={[0.75, 0, -0.4]}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <sphereGeometry args={[0.12, 20, 14]} />
            <meshStandardMaterial color="#d8d0c0" roughness={0.5} />
          </mesh>
          <mesh position={[0.11, 0.07, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 16, 1, true]} />
            <meshStandardMaterial color="#d8d0c0" side={THREE.DoubleSide} />
          </mesh>
          {gone < 0.5 && (
            <>
              <mesh position={[0.13, 0.07, 0]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.04, 0.004, 6, 30]} />
                <meshStandardMaterial color="#2a5a2a" />
              </mesh>
              {Array.from({length: 10}).map((_, i) => {
                const t = ((f * 0.01 + i / 10) % 1);
                return (
                  <mesh key={i} position={[0.15 + Math.sin(t * 8 + i) * 0.03, 0.1 + t * 0.7, Math.cos(t * 6) * 0.03]} scale={0.01 + t * 0.04}>
                    <sphereGeometry args={[1, 8, 6]} />
                    <meshStandardMaterial color="#d8d8d8" transparent opacity={0.3 * (1 - t)} depthWrite={false} />
                  </mesh>
                );
              })}
            </>
          )}
        </group>
        {/* 飛び回る蚊 */}
        {gone < 1 && <Mosquito position={[0.45 + mx * 0.6, 0.75 + (my - 0.6), 0.6 + mz]} rotation={[0, f * 0.05, Math.sin(f * 0.2) * 0.2]} scale={0.09 * (1 - gone)} f={f} />}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 2. 世界地図の上：蚊が運ぶ病気（熱帯の地域が赤く） ----------
export const MalariaShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  // アフリカを正面に、地球のまわりをゆっくり回りこむ
  const camAt = (lon: number, lat: number, r: number): [number, number, number] => {
    const v = lonLatDir(lon, lat).multiplyScalar(r);
    return [v.x, v.y, v.z];
  };
  const keys: CamKey[] = [
    {f: 0, pos: camAt(-5, 18, 3.6), look: [0, 0, 0], fov: 40},
    {f: d, pos: camAt(28, 2, 2.75), look: [0, 0, 0], fov: 40, ease: LIN},
  ];
  // 衛星画像を読み終えるまで書き出しを待ち、読み終えたら描き直す
  const [loaded, setLoaded] = React.useState(useTex('tex/earth/day.jpg').image ? 1 : 0);
  const handle = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (loaded) {
      // 3D が描き終わってから書き出しを再開する
      if (handle.current !== null) {
        const h = handle.current;
        handle.current = null;
        requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h)));
      }
      return;
    }
    handle.current = delayRender('mosq earth');
    const id = setInterval(() => {
      if (useTex('tex/earth/day.jpg').image) {
        clearInterval(id);
        setLoaded(1);
      }
    }, 30);
    return () => clearInterval(id);
  }, [loaded]);
  const day = useTex('tex/earth/day.jpg');
  // マラリアの多い地域（サハラより南のアフリカ・南アジアなど）を赤く示す正距円筒の重ね絵
  const risk = useMemo(
    () =>
      canvasTex('mq_risk', 2048, 1024, (g) => {
        g.clearRect(0, 0, 2048, 1024);
        const P = (lon: number, lat: number) => [((lon + 180) / 360) * 2048, ((90 - lat) / 180) * 1024];
        const spots: [number, number, number, number][] = [
          [-12, 11, 60, 1], [0, 9, 70, 1], [12, 8, 80, 1], [22, 4, 90, 1], [30, -2, 80, 1], [18, -6, 80, 1], [28, -12, 70, 0.9],
          [35, -16, 60, 0.8], [24, -16, 60, 0.7], [38, 0, 50, 0.7], [-5, 6, 50, 1], [8, 13, 50, 0.8], [46, -19, 30, 0.7],
          [78, 21, 50, 0.4], [85, 24, 40, 0.35], [100, 15, 40, 0.35], [140, -5, 40, 0.35], [-62, -5, 60, 0.3],
        ];
        for (const [lon, lat, rad, k] of spots) {
          const [x, y] = P(lon, lat);
          const gr = g.createRadialGradient(x, y, 0, x, y, rad);
          gr.addColorStop(0, `rgba(230,40,40,${0.55 * k})`);
          gr.addColorStop(1, 'rgba(230,40,40,0)');
          g.fillStyle = gr;
          g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
      }),
    [],
  );
  if (!loaded) return <AbsoluteFill style={{background: '#03050c'}} />;
  const glow = sm((f - 15) / 50) * (0.68 + Math.sin(f * 0.12) * 0.1);
  const africa = lonLatDir(20, 2);
  return (
    <AbsoluteFill>
      <PreloadEarth />
      <Stage bg="#03050c">
        <CameraRig keys={keys} near={0.01} far={200} />
        <ambientLight intensity={0.08} />
        <directionalLight position={[3, 1.5, 4]} intensity={2.6} color="#fff4e4" />
        <directionalLight position={[-4, -1, -2]} intensity={0.25} color="#6a8aff" />
        {/* 星 */}
        {Array.from({length: 300}).map((_, i) => {
          const r = mulberry32(i + 40);
          const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(60);
          return (
            <mesh key={`st${i}`} position={[v.x, v.y, v.z]} scale={0.05 + r() * 0.08}>
              <sphereGeometry args={[1, 4, 3]} />
              <meshBasicMaterial color="#dde4ff" toneMapped={false} />
            </mesh>
          );
        })}
        <mesh>
          <sphereGeometry args={[1, 128, 96]} />
          <meshStandardMaterial key={loaded} map={day} roughness={0.85} metalness={0} />
        </mesh>
        <mesh scale={1.004}>
          <sphereGeometry args={[1, 128, 96]} />
          <meshBasicMaterial map={risk} transparent opacity={glow} depthWrite={false} toneMapped={false} />
        </mesh>
        {/* 大気のふち */}
        <mesh scale={1.035}>
          <sphereGeometry args={[1, 64, 48]} />
          <meshBasicMaterial color="#5a9aff" transparent opacity={0.12} side={THREE.BackSide} depthWrite={false} />
        </mesh>
        {/* アフリカの上を飛びまわる蚊の群れ */}
        {Array.from({length: 26}).map((_, i) => {
          const r = mulberry32(i + 7);
          const lon = 20 + Math.cos(f * 0.03 * (0.6 + r()) + r() * 6) * (10 + r() * 18);
          const lat = 2 + Math.sin(f * 0.025 * (0.6 + r()) + r() * 6) * (8 + r() * 14);
          const p = lonLatDir(lon, lat).multiplyScalar(1.05 + r() * 0.08);
          return <Mosquito key={i} position={[p.x, p.y, p.z]} rotation={[0, f * 0.05 + i, 0]} scale={0.03 * sm((f - 10 - i) / 20)} f={f + i * 3} />;
        })}
        <pointLight position={[africa.x * 1.6, africa.y * 1.6, africa.z * 1.6]} intensity={0.6 * glow} distance={2} color="#ff4a3a" />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. 生き物のつながり：池のほとり（魚・カエル・ツバメ・コウモリ）。蚊がいなくなり、えさを探す ----------
export const PondShot: React.FC<{d: number; empty: number}> = ({d, empty}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [3.2, 1.2, 4.2], look: [0, 0.4, 0], fov: 46},
    {f: d, pos: [-2.6, 1.4, 4.4], look: [0, 0.4, 0], fov: 48, ease: LIN},
  ];
  const reeds = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 120}).map(() => {
      const a = r() * Math.PI * 2;
      const rr = 2.3 + r() * 0.8;
      return {x: Math.cos(a) * rr, z: Math.sin(a) * rr * 0.75, h: 0.6 + r() * 0.9, lean: (r() - 0.5) * 0.3};
    });
  }, []);
  const trees: TreeSpec[] = useMemo(() => {
    const r = mulberry32(8);
    return Array.from({length: 30}).map(() => {
      const a = r() * Math.PI * 2, rr = 5 + r() * 6;
      return {x: Math.cos(a) * rr, z: Math.sin(a) * rr - 3, s: 1.2 + r() * 0.8, type: r() < 0.3 ? 'pine' : 'round'};
    }).filter((t) => t.z < 0.5) as TreeSpec[]; // カメラの通り道（手前）には木を置かない
  }, []);
  const swarm = 1 - empty;
  return (
    <AbsoluteFill>
      <Stage bg="#e8a070" shadows fog={['#e8b090', 14, 60]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.3} />
        <SkyDome top="#4a5a9a" horizon="#ffa868" sunDir={[-0.6, 0.12, -0.6]} sunColor="#ffd08a" sunPower={10} radius={200} />
        <hemisphereLight args={['#ffc8a0', '#3a4a2a', 0.7]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[-20, 8, -20]} intensity={2.0} color="#ffb070" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color="#4a6a3a" roughness={1} />
        </mesh>
        {/* 池（水面に夕焼け） */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[1, 0.75, 1]}>
          <circleGeometry args={[2.5, 48]} />
          <meshPhysicalMaterial color="#3a5a6a" roughness={0.05} metalness={0.3} clearcoat={1} />
        </mesh>
        <Forest trees={trees} seed={3} />
        {reeds.map((r, i) => (
          <mesh key={i} position={[r.x, r.h / 2, r.z]} rotation={[0, 0, r.lean + Math.sin(f * 0.04 + i) * 0.04]} castShadow>
            <cylinderGeometry args={[0.008, 0.015, r.h, 4]} />
            <meshStandardMaterial color={i % 5 ? '#6a8a3a' : '#8a6a3a'} />
          </mesh>
        ))}
        {/* 蚊柱（水面の上の群れ） → 消える */}
        {swarm > 0 &&
          Array.from({length: 80}).map((_, i) => {
            const r = mulberry32(i + 2);
            const a = f * 0.1 + r() * 6;
            return (
              <mesh key={i} position={[0.3 + Math.cos(a) * 0.25 * r(), 0.8 + r() * 1.2 + Math.sin(f * 0.2 + i) * 0.05, -0.2 + Math.sin(a) * 0.25 * r()]} scale={0.012 * swarm}>
                <sphereGeometry args={[1, 4, 3]} />
                <meshBasicMaterial color="#1a1a1a" />
              </mesh>
            );
          })}
        {/* 魚（水面にはねる。えさがないと口をぱくぱく） */}
        {[0, 1, 2].map((i) => {
          const t = ((f * 0.02 + i * 0.33) % 1);
          const jump = Math.sin(t * Math.PI) * (swarm > 0.5 ? 0.5 : 0.08);
          return (
            <group key={`fish${i}`} position={[-0.8 + i * 0.7, 0.02 + jump, 0.4 - i * 0.3]} rotation={[0, i, (t - 0.5) * 1.6]}>
              <mesh scale={[0.18, 0.06, 0.05]} castShadow>
                <sphereGeometry args={[1, 16, 10]} />
                <meshStandardMaterial color="#c8b8a0" metalness={0.5} roughness={0.3} />
              </mesh>
              <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]}>
                <coneGeometry args={[0.07, 0.1, 3]} />
                <meshStandardMaterial color="#a89878" />
              </mesh>
            </group>
          );
        })}
        {/* カエル（はすの葉の上） */}
        <group position={[1.4, 0.03, 0.6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.25, 20, 0, Math.PI * 1.85]} />
            <meshStandardMaterial color="#3a7a3a" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.07, 0]} scale={[0.1, 0.07, 0.12]} castShadow>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial color="#5a9a3a" roughness={0.4} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.04, 0.13, 0.07]} scale={0.025}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#d8c040" />
            </mesh>
          ))}
          {/* のどのふくらみ（鳴く） */}
          <mesh position={[0, 0.05, 0.1]} scale={0.03 + Math.max(0, Math.sin(f * 0.4)) * 0.03}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#e8e0b0" />
          </mesh>
        </group>
        {/* ツバメ（えさを探して低く飛ぶ） */}
        {[0, 1, 2].map((i) => {
          const a = f * 0.05 + i * 2.1;
          return (
            <group key={`sw${i}`} position={[Math.cos(a) * 2.4, 1.2 + Math.sin(f * 0.1 + i) * 0.3, Math.sin(a) * 1.6]} rotation={[0, -a + Math.PI, 0]}>
              <mesh scale={[0.12, 0.03, 0.03]}>
                <sphereGeometry args={[1, 10, 6]} />
                <meshStandardMaterial color="#1a1a2a" />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[0, 0, s * 0.08]} rotation={[s * Math.sin(f * 0.8 + i) * 0.6, 0, 0]} scale={[0.06, 0.005, 0.12]}>
                  <boxGeometry args={[1, 1, 1]} />
                  <meshStandardMaterial color="#1a1a2a" />
                </mesh>
              ))}
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};


// 開いた手（手のひら・指・親指・手首）
const SKIN = '#e9b99a';
const OpenHand: React.FC<{position: [number, number, number]; rotation: [number, number, number]}> = ({position, rotation}) => (
  <group position={position} rotation={rotation}>
    <mesh scale={[0.05, 0.013, 0.056]} castShadow receiveShadow>
      <sphereGeometry args={[1, 24, 14]} />
      <meshStandardMaterial color={SKIN} roughness={0.65} />
    </mesh>
    {/* 指：付け根・中・先の3節で、少し曲げる */}
    {[-0.032, -0.011, 0.01, 0.03].map((x, i) => {
      const len = [0.024, 0.027, 0.026, 0.02][i];
      return (
        <group key={i} position={[x, 0.003, -0.052 - (i === 1 || i === 2 ? 0.006 : 0)]} rotation={[0.12, (x) * 1.5, 0]}>
          <mesh position={[0, 0, -len / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.0095, len, 4, 10]} />
            <meshStandardMaterial color={SKIN} roughness={0.65} />
          </mesh>
          <group position={[0, 0, -len]} rotation={[0.25, 0, 0]}>
            <mesh position={[0, 0, -len * 0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.0088, len * 0.8, 4, 10]} />
              <meshStandardMaterial color={SKIN} roughness={0.65} />
            </mesh>
            {/* 爪 */}
            <mesh position={[0, -0.006, -len * 0.95]} rotation={[-0.2, 0, 0]} scale={[0.0065, 0.0015, 0.008]}>
              <sphereGeometry args={[1, 10, 6]} />
              <meshStandardMaterial color="#f4d4c4" roughness={0.3} />
            </mesh>
          </group>
        </group>
      );
    })}
    {/* 親指 */}
    <group position={[0.045, 0.0, -0.005]} rotation={[0, -0.9, 0.2]}>
      <mesh position={[0, 0, -0.018]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.011, 0.028, 4, 10]} />
        <meshStandardMaterial color={SKIN} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.002, -0.045]} rotation={[Math.PI / 2 + 0.2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.0098, 0.02, 4, 10]} />
        <meshStandardMaterial color={SKIN} roughness={0.65} />
      </mesh>
    </group>
    {/* 手のひらのしわ */}
    {[[-0.005, 0.0, 0.35], [0.0, 0.015, -0.25]].map(([x, z, ry], i) => (
      <mesh key={i} position={[x, 0.0128, z]} rotation={[0, ry, 0]} scale={[0.03, 0.0006, 0.0009]}>
        <sphereGeometry args={[1, 10, 4]} />
        <meshStandardMaterial color="#dba88a" />
      </mesh>
    ))}
    {/* 手首と袖 */}
    <mesh position={[0, -0.008, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.034, 0.03, 0.08, 16]} />
      <meshStandardMaterial color={SKIN} roughness={0.65} />
    </mesh>
    <mesh position={[0, -0.008, 0.13]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.042, 0.042, 0.06, 18]} />
      <meshStandardMaterial color="#e8e8ec" roughness={0.9} />
    </mesh>
  </group>
);

// ---------- 4. オチ：最後の 1 匹の蚊。手のひらにとまり…（たたく？たたかない？） ----------
export const LastOneShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.05, 1.24, 0.22], look: [0.0, 0.98, 0.01], fov: 36},
    {f: Math.round(d * 0.45), pos: [0.1, 1.25, 0.25], look: [0.0, 0.99, 0.01], fov: 38, ease: LIN},
    {f: d, pos: [0.2, 1.24, 0.24], look: [-0.01, 1.01, 0.0], fov: 42, ease: LIN},
  ];
  const land = sm((f - 10) / 45);
  const raise = sm((f - d * 0.45) / (d * 0.4));
  const mp: [number, number, number] = [0.14 * (1 - land) - 0.005, 1.018 + 0.12 * (1 - land), 0.02 + 0.06 * (1 - land)];
  return (
    <AbsoluteFill>
      <Stage bg="#1a2440" shadows>
        <CameraRig keys={keys} near={0.01} />
        <hemisphereLight args={['#c8d8ff', '#3a2a1a', 0.5]} />
        <ambientLight intensity={0.2} />
        <spotLight position={[0.4, 2, 0.6]} angle={0.5} penumbra={0.6} intensity={9} distance={4} color="#ffe8d0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} />
        <mesh position={[0, 1.2, -1]}>
          <planeGeometry args={[4, 3]} />
          <meshStandardMaterial color="#2a3458" roughness={0.9} />
        </mesh>
        {/* 開いた手のひら */}
        <OpenHand position={[0, 1.0, 0.05]} rotation={[-0.2, 0, 0]} />
        {/* もう片方の手が、そっと上から近づく（たたく？） */}
        <group position={[-0.03 + 0.05 * (1 - raise), 1.128 + 0.04 * (1 - raise) + Math.sin(f * 0.21) * 0.002, -0.06 - 0.04 * (1 - raise)]} rotation={[Math.PI + 0.35, 0.4, 0.1]}>
          <OpenHand position={[0, 0, 0]} rotation={[0, 0, 0]} />
        </group>
        <Mosquito position={[mp[0], mp[1] + (land > 0.95 ? Math.sin(f * 0.35) * 0.0012 : 0), mp[2]]} rotation={[0, 0.6 + (land > 0.95 ? Math.sin(f * 0.05) * 0.15 : 0), 0]} scale={0.045} f={f} flap={land < 0.95 || Math.sin(f * 0.13) > 0.9} />
      </Stage>
    </AbsoluteFill>
  );
};
export {walkPose, Human};
export type {Outfit};
