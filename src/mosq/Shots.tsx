import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome, Forest, TreeSpec} from '../three/Landscape';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {mulberry32, fbm3} from '../lib/rand';
import {canvasTex} from '../sake/kit';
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
  const keys: CamKey[] = [
    {f: 0, pos: [0.15, 1.05, 0.55], look: [0, 0.0, 0.0], fov: 44},
    {f: d, pos: [-0.1, 1.0, 0.6], look: [0, 0.0, 0.0], fov: 44, ease: LIN},
  ];
  // 机の上のアフリカの立体模型（地形の起伏）と、赤い蚊の群れ
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.8, 0.9, 120, 120);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      // アフリカっぽい形：北が広く、南へすぼまる
      const nz = (z + 0.45) / 0.9; // 0 北 → 1 南
      const half = 0.36 * (nz < 0.45 ? 1 : 1 - (nz - 0.45) * 1.2) + (nz < 0.2 ? 0.02 : 0);
      const off = nz < 0.5 ? -0.05 * (0.5 - nz) : 0.05 * (nz - 0.5);
      const inside = Math.abs(x - off) < half + fbm3(x * 8, 0, z * 8, 3, 3) * 0.04;
      const h = inside ? 0.01 + Math.max(0, fbm3(x * 6, 0, z * 6, 5, 4)) * 0.03 : -0.004;
      p.setY(i, h);
      if (!inside) c.set('#1e4a7a');
      else {
        // 北はサハラ（砂色）、中央は熱帯（濃い緑） → 赤く染まる
        const trop = Math.exp(-Math.pow((nz - 0.55) / 0.22, 2));
        c.set('#d8b878').lerp(new THREE.Color('#2e6a2a'), Math.min(1, trop * 1.4));
        c.lerp(new THREE.Color('#c8282a'), trop * sm((f - 20) / 60) * 0.7);
      }
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [f]);
  return (
    <AbsoluteFill>
      <Stage bg="#101420" shadows>
        <CameraRig keys={keys} near={0.01} />
        <hemisphereLight args={['#c8d8ff', '#2a2018', 0.5]} />
        <ambientLight intensity={0.2} />
        <spotLight position={[0.3, 1.2, 0.5]} angle={0.6} penumbra={0.6} intensity={20} distance={3} color="#fff0d8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <planeGeometry args={[3, 3]} />
          <meshStandardMaterial color="#3a2a1e" roughness={0.6} />
        </mesh>
        <mesh geometry={geo} receiveShadow castShadow>
          <meshStandardMaterial vertexColors roughness={0.8} />
        </mesh>
        {/* 赤い蚊の群れ（中央の熱帯の上を飛ぶ） */}
        {Array.from({length: 30}).map((_, i) => {
          const r = mulberry32(i + 7);
          const a = f * 0.04 * (0.5 + r()) + r() * 6;
          return <Mosquito key={i} position={[Math.cos(a) * (0.05 + r() * 0.2), 0.06 + r() * 0.08, 0.05 + Math.sin(a) * (0.05 + r() * 0.12)]} rotation={[0, -a, 0]} scale={0.012} f={f + i * 3} />;
        })}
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
    }) as TreeSpec[];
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

// ---------- 4. オチ：最後の 1 匹の蚊。手のひらにとまり…（たたく？たたかない？） ----------
export const LastOneShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0.05, 1.24, 0.22], look: [0.0, 0.98, 0.01], fov: 36},
    {f: d, pos: [0.08, 1.27, 0.28], look: [0.0, 0.98, 0.02], fov: 38, ease: LIN},
  ];
  const land = sm((f - 10) / 45);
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
        <group position={[0, 1.0, 0.05]} rotation={[-0.2, 0, 0]}>
          <mesh scale={[0.05, 0.012, 0.055]} castShadow receiveShadow>
            <sphereGeometry args={[1, 20, 12]} />
            <meshStandardMaterial color="#e9b99a" roughness={0.7} />
          </mesh>
          {[-0.032, -0.012, 0.01, 0.03].map((x, i) => (
            <mesh key={i} position={[x, 0.004, -0.07 - (i === 0 || i === 3 ? 0 : 0.008)]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.009, 0.045 - (i === 3 ? 0.012 : 0), 4, 8]} />
              <meshStandardMaterial color="#e9b99a" roughness={0.7} />
            </mesh>
          ))}
          <mesh position={[0.055, 0.002, -0.01]} rotation={[Math.PI / 2, 0, -0.7]} castShadow>
            <capsuleGeometry args={[0.01, 0.035, 4, 8]} />
            <meshStandardMaterial color="#e9b99a" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.01, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.03, 0.08, 14]} />
            <meshStandardMaterial color="#e9b99a" roughness={0.7} />
          </mesh>
        </group>
        <Mosquito position={mp} rotation={[0, 0.6, 0]} scale={0.045} f={f} flap={land < 0.95} />
      </Stage>
    </AbsoluteFill>
  );
};
export {walkPose, Human};
export type {Outfit};
