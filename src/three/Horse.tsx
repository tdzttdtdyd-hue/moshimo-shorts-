import React, {useMemo} from 'react';
import * as THREE from 'three';
import {V3} from '../lib/anim';

// 馬（単位 m、前が +x、き甲の高さ 約1.6m）。ph は歩く周期（2π で一歩ずつ四肢が一巡）
// 胴・胸・首・頭・耳・たてがみ・尾・4 本の脚（上と下の 2 節＋ひづめ）。脚は対角の組で動く（並足）
const Leg: React.FC<{p: V3; a: number; k: number; color: string; sock?: boolean}> = ({p, a, k, color, sock}) => (
  <group position={p} rotation={[0, 0, a]}>
    <mesh position={[0, -0.28, 0]} castShadow>
      <cylinderGeometry args={[0.085, 0.06, 0.56, 12]} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
    <group position={[0, -0.56, 0]} rotation={[0, 0, k]}>
      <mesh position={[0, -0.24, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.04, 0.48, 10]} />
        <meshStandardMaterial color={sock ? '#f0ece4' : color} roughness={0.7} />
      </mesh>
      <mesh position={[0.01, -0.5, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.065, 0.08, 12]} />
        <meshStandardMaterial color="#2a2420" roughness={0.6} />
      </mesh>
    </group>
  </group>
);

export const Horse: React.FC<{position?: V3; rotation?: V3; scale?: number; ph?: number; amp?: number; color?: string; mane?: string; head?: number}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  ph = 0,
  amp = 1,
  color = '#7a4a2a',
  mane = '#2a1a12',
  head = 0,
}) => {
  const tail = useMemo(() => {
    const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.12, -0.2, 0), new THREE.Vector3(-0.16, -0.55, 0), new THREE.Vector3(-0.12, -0.85, 0)];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.06, 8, false);
  }, []);
  const s = Math.sin(ph), c = Math.cos(ph);
  const sw = 0.32 * amp;
  // 対角の組：左前と右後ろ、右前と左後ろ
  const fl = s * sw, rr = s * sw, fr = -s * sw, rl = -s * sw;
  const kneeF = (v: number) => Math.max(0, -v) * 1.2 * amp + 0.05;
  const kneeH = (v: number) => -Math.max(0, v) * 1.0 * amp - 0.05;
  const bob = Math.abs(c) * 0.03 * amp;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, bob, 0]}>
        {/* 胴 */}
        <mesh position={[0, 1.3, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.92]} castShadow>
          <capsuleGeometry args={[0.36, 1.0, 8, 20]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
        {/* 胸とお尻のふくらみ */}
        <mesh position={[0.62, 1.28, 0]} scale={[0.42, 0.44, 0.36]} castShadow>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
        <mesh position={[-0.62, 1.34, 0]} scale={[0.44, 0.42, 0.38]} castShadow>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
        {/* 首と頭 */}
        <group position={[0.78, 1.5, 0]} rotation={[0, 0, -0.95 + head + Math.sin(ph * 2) * 0.03 * amp]}>
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.26, 0.8, 16]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
          {/* たてがみ */}
          <mesh position={[-0.13, 0.4, 0]} rotation={[0, 0, 0.08]}>
            <boxGeometry args={[0.07, 0.82, 0.06]} />
            <meshStandardMaterial color={mane} roughness={0.9} />
          </mesh>
          <group position={[0.04, 0.76, 0]} rotation={[0, 0, -1.25]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.15, 0.55, 14]} />
              <meshStandardMaterial color={color} roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.48, 0]} scale={[1, 0.6, 0.9]}>
              <sphereGeometry args={[0.105, 14, 10]} />
              <meshStandardMaterial color="#3a2a22" roughness={0.7} />
            </mesh>
            {[-1, 1].map((z) => (
              <mesh key={z} position={[-0.1, 0.0, z * 0.07]} rotation={[z * 0.3, 0, 2.0]}>
                <coneGeometry args={[0.035, 0.14, 8]} />
                <meshStandardMaterial color={color} roughness={0.6} />
              </mesh>
            ))}
            {/* 手綱の輪（はみ） */}
            <mesh position={[0, 0.34, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.13, 0.012, 6, 20]} />
              <meshStandardMaterial color="#3a2418" />
            </mesh>
          </group>
        </group>
        {/* 尾 */}
        <group position={[-0.98, 1.45, 0]} rotation={[0, 0, -0.3 + Math.sin(ph * 0.7) * 0.15]}>
          <mesh geometry={tail} castShadow>
            <meshStandardMaterial color={mane} roughness={0.9} />
          </mesh>
        </group>
        {/* 脚 */}
        <Leg p={[0.6, 1.05, 0.2]} a={fl} k={kneeF(fl)} color={color} />
        <Leg p={[0.6, 1.05, -0.2]} a={fr} k={kneeF(fr)} color={color} sock />
        <Leg p={[-0.62, 1.08, 0.2]} a={rl} k={kneeH(rl)} color={color} sock />
        <Leg p={[-0.62, 1.08, -0.2]} a={rr} k={kneeH(rr)} color={color} />
      </group>
    </group>
  );
};

// 馬車（2 輪の荷車ではなく、4 輪の箱型の客車）。前が +x。馬は別に置く
export const Carriage: React.FC<{position?: V3; rotation?: V3; spin?: number; color?: string}> = ({position = [0, 0, 0], rotation = [0, 0, 0], spin = 0, color = '#2a1e1a'}) => {
  const wheel = (x: number, z: number, r: number) => (
    <group key={`${x}${z}`} position={[x, r, z]} rotation={[Math.PI / 2, 0, 0]}>
      <group rotation={[0, spin * (0.6 / r), 0]}>
        <mesh castShadow>
          <torusGeometry args={[r, 0.035, 8, 32]} />
          <meshStandardMaterial color="#3a2a1e" roughness={0.6} />
        </mesh>
        {Array.from({length: 12}).map((_, i) => (
          <mesh key={i} rotation={[0, (i / 12) * Math.PI, 0]}>
            <boxGeometry args={[r * 2, 0.02, 0.025]} />
            <meshStandardMaterial color="#6a4a2e" roughness={0.6} />
          </mesh>
        ))}
        <mesh>
          <cylinderGeometry args={[0.07, 0.07, 0.1, 12]} />
          <meshStandardMaterial color="#8a6a3e" metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
  return (
    <group position={position} rotation={rotation}>
      {/* 客車の箱（窓・扉・金の縁） */}
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 1.25, 1.35]} />
        <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 2.12, 0]} castShadow>
        <boxGeometry args={[1.95, 0.1, 1.45]} />
        <meshStandardMaterial color="#1a1412" roughness={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0.35, 1.62, s * 0.68]}>
            <planeGeometry args={[0.55, 0.5]} />
            <meshPhysicalMaterial color="#20303a" roughness={0.05} clearcoat={1} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-0.35, 1.45, s * 0.681]}>
            <planeGeometry args={[0.6, 0.95]} />
            <meshStandardMaterial color="#c8a050" metalness={0.7} roughness={0.3} wireframe />
          </mesh>
        </group>
      ))}
      {/* 御者台 */}
      <mesh position={[1.15, 1.5, 0]} castShadow>
        <boxGeometry args={[0.5, 0.12, 1.2]} />
        <meshStandardMaterial color="#3a2a1e" />
      </mesh>
      {/* ながえ（馬とつなぐ 2 本の棒） */}
      {[-0.35, 0.35].map((z) => (
        <mesh key={z} position={[2.2, 0.95, z]} rotation={[0, 0, Math.PI / 2 - 0.08]}>
          <cylinderGeometry args={[0.03, 0.03, 2.2, 8]} />
          <meshStandardMaterial color="#5a3e26" />
        </mesh>
      ))}
      {wheel(0.65, 0.72, 0.55)}
      {wheel(0.65, -0.72, 0.55)}
      {wheel(-0.65, 0.75, 0.7)}
      {wheel(-0.65, -0.75, 0.7)}
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[1.6, 0.08, 1.5]} />
        <meshStandardMaterial color="#2a2018" />
      </mesh>
    </group>
  );
};
