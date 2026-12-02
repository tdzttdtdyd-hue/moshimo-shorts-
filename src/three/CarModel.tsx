import React, {useMemo} from 'react';
import * as THREE from 'three';
import {V3} from '../lib/anim';

// 作りこんだ車のモデル（単位 m、前が +x）。
// 車体の横から見た形（断面）を押し出し、窓まわり（キャビン）は細く押し出して黒いガラスに、
// 屋根・ピラー・ホイール（タイヤとリムとスポーク）・ライト・グリル・ミラー・ドアの継ぎ目を足す。
export type CarKind = 'sedan' | 'suv' | 'kei' | 'van' | 'luxury' | 'truck' | 'taxi';

type Spec = {L: number; W: number; clear: number; wheelR: number; wb: number; body: [number, number][]; cabin: [number, number][]; cabinW: number};

// 断面の点は (x, y)。x は前が +、y は地面からの高さ
const SPECS: Record<Exclude<CarKind, 'truck' | 'taxi'>, Spec> = {
  sedan: {
    L: 4.6, W: 1.78, clear: 0.16, wheelR: 0.32, wb: 2.7,
    body: [[2.22, 0.28], [2.31, 0.42], [2.32, 0.58], [2.2, 0.73], [1.6, 0.82], [1.05, 0.88], [0, 0.91], [-1.1, 0.93], [-1.6, 0.94], [-2.05, 0.92], [-2.28, 0.82], [-2.32, 0.6], [-2.3, 0.4], [-2.2, 0.28]],
    cabin: [[1.08, 0.86], [0.45, 1.22], [0.05, 1.38], [-0.65, 1.41], [-1.2, 1.34], [-1.7, 0.92]],
    cabinW: 1.46,
  },
  luxury: {
    L: 5.2, W: 1.95, clear: 0.15, wheelR: 0.37, wb: 3.1,
    body: [[2.52, 0.28], [2.62, 0.42], [2.63, 0.6], [2.5, 0.76], [1.9, 0.85], [1.2, 0.92], [0, 0.95], [-1.2, 0.97], [-1.85, 0.98], [-2.35, 0.95], [-2.58, 0.86], [-2.63, 0.62], [-2.6, 0.4], [-2.5, 0.28]],
    cabin: [[1.22, 0.9], [0.55, 1.28], [0.1, 1.43], [-0.7, 1.47], [-1.35, 1.4], [-1.95, 0.96]],
    cabinW: 1.62,
  },
  suv: {
    L: 4.7, W: 1.86, clear: 0.22, wheelR: 0.37, wb: 2.75,
    body: [[2.33, 0.38], [2.36, 0.72], [2.2, 0.96], [1.15, 1.05], [-2.2, 1.08], [-2.34, 0.95], [-2.34, 0.38]],
    cabin: [[1.15, 1.03], [0.35, 1.68], [-2.05, 1.7], [-2.22, 1.06]],
    cabinW: 1.62,
  },
  kei: {
    L: 3.4, W: 1.47, clear: 0.15, wheelR: 0.28, wb: 2.45,
    body: [[1.7, 0.3], [1.72, 0.62], [1.55, 0.86], [1.05, 0.92], [-1.62, 0.95], [-1.7, 0.85], [-1.7, 0.3]],
    cabin: [[1.08, 0.9], [0.55, 1.68], [-1.55, 1.7], [-1.66, 0.93]],
    cabinW: 1.3,
  },
  van: {
    L: 4.7, W: 1.7, clear: 0.18, wheelR: 0.32, wb: 2.6,
    body: [[2.35, 0.32], [2.37, 0.7], [2.22, 0.98], [1.7, 1.05], [-2.3, 1.08], [-2.35, 0.95], [-2.35, 0.32]],
    cabin: [[1.72, 1.03], [1.05, 1.9], [-2.25, 1.92], [-2.33, 1.06]],
    cabinW: 1.58,
  },
};

// 断面の点をなめらかな曲線でつないで押し出す（角はベベルで丸める）。taper > 0 で上の方ほど内側へ（キャビンのすぼまり）
const extrude = (pts: [number, number][], depth: number, bevel: number, taper = 0, plan = 0) => {
  const s = new THREE.Shape();
  const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
  // 下の辺（最初と最後の点のあいだ）はまっすぐ、上側は曲線
  s.moveTo(v[0].x, v[0].y);
  s.splineThru(v.slice(1));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 32, steps: 1});
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  if (plan > 0) {
    const p = g.attributes.position as THREE.BufferAttribute;
    const xs = pts.map((q) => Math.abs(q[0]));
    const L2 = Math.max(...xs);
    for (let i = 0; i < p.count; i++) {
      const u = Math.max(0, Math.min(1, (Math.abs(p.getX(i)) - (L2 - 0.7)) / 0.7));
      p.setZ(i, p.getZ(i) * (1 - plan * u * u));
    }
    g.computeVertexNormals();
  }
  if (taper > 0) {
    const p = g.attributes.position as THREE.BufferAttribute;
    const ys = pts.map((q) => q[1]);
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let i = 0; i < p.count; i++) {
      const t = Math.max(0, Math.min(1, (p.getY(i) - y0) / (y1 - y0)));
      p.setZ(i, p.getZ(i) * (1 - taper * t));
    }
    g.computeVertexNormals();
  }
  return g;
};

const Wheel: React.FC<{r: number; w: number; p: V3; spin: number; chrome?: boolean}> = ({r, w, p, spin, chrome}) => (
  <group position={p} rotation={[Math.PI / 2, 0, 0]}>
    <group rotation={[0, spin, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r, w, 28]} />
        <meshStandardMaterial color="#1a1a1c" roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, (s * w) / 2 + s * 0.002, 0]}>
          <mesh>
            <cylinderGeometry args={[r * 0.66, r * 0.66, 0.01, 28]} />
            <meshStandardMaterial color={chrome ? '#e4e6ea' : '#b8bcc2'} metalness={0.9} roughness={0.25} />
          </mesh>
          {Array.from({length: 5}).map((_, i) => (
            <mesh key={i} position={[0, s * 0.008, 0]} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
              <boxGeometry args={[r * 1.2, 0.012, r * 0.12]} />
              <meshStandardMaterial color="#5a5e66" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, s * 0.012, 0]}>
            <cylinderGeometry args={[r * 0.14, r * 0.14, 0.012, 16]} />
            <meshStandardMaterial color="#8a8e96" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  </group>
);

export const CarModel: React.FC<{kind?: CarKind; color?: string; position?: V3; rotation?: V3; scale?: number | V3; spin?: number; lights?: number; glow?: number; opacity?: number; label?: React.ReactNode}> = ({
  kind = 'sedan',
  color = '#c8ccd2',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  spin = 0,
  lights = 0,
  glow = 0,
  opacity = 1,
  label,
}) => {
  const base = kind === 'taxi' ? 'sedan' : kind === 'truck' ? 'van' : kind;
  const S = SPECS[base];
  const geo = useMemo(() => ({body: extrude(S.body, S.W, 0.1, 0, 0.12), cabin: extrude(S.cabin, S.cabinW, 0.05, 0.12)}), [S]);
  const tr = opacity < 1;
  const paint = <meshPhysicalMaterial color={color} metalness={0.6} roughness={0.22} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.4} emissive="#ffe0a0" emissiveIntensity={glow} transparent={tr} opacity={opacity} />;
  const fx = S.wb / 2, wz = S.W / 2 - 0.12;
  const wy = S.wheelR;
  // 屋根（キャビンの上の 2 点を少し内側に）
  const roofA = S.cabin[1], roofB = S.cabin[2];
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {kind === 'truck' ? (
        <>
          {/* 2t トラック：運転台と箱の荷台 */}
          <mesh position={[1.6, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.5, 1.75, 1.9]} />
            {paint}
          </mesh>
          <mesh position={[2.36, 1.45, 0]}>
            <boxGeometry args={[0.02, 0.75, 1.7]} />
            <meshPhysicalMaterial color="#1a2430" roughness={0.05} clearcoat={1} metalness={0.3} />
          </mesh>
          <mesh position={[-0.85, 1.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 2.3, 2.0]} />
            <meshStandardMaterial color="#eef0f0" roughness={0.6} metalness={0.2} transparent={tr} opacity={opacity} emissive="#ffe0a0" emissiveIntensity={glow} />
          </mesh>
          {label && <group position={[-0.85, 1.5, 1.011]}>{label}</group>}
          <mesh position={[0.3, 0.42, 0]}>
            <boxGeometry args={[5.0, 0.2, 1.5]} />
            <meshStandardMaterial color="#2a2c30" />
          </mesh>
          {[[1.75, 0.95], [-1.7, 0.95], [1.75, -0.95], [-1.7, -0.95]].map(([x, z], i) => (
            <Wheel key={i} r={0.38} w={0.26} p={[x, 0.38, z]} spin={spin} />
          ))}
          {[-0.75, 0.75].map((z) => (
            <mesh key={z} position={[2.36, 0.72, z]}>
              <boxGeometry args={[0.03, 0.16, 0.3]} />
              <meshStandardMaterial color="#fff6e0" emissive="#fff0c8" emissiveIntensity={0.3 + lights * 2} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh geometry={geo.body} castShadow receiveShadow>
            {paint}
          </mesh>
          {/* キャビン（ガラス） */}
          <mesh geometry={geo.cabin} castShadow>
            <meshPhysicalMaterial color="#121a24" metalness={0.4} roughness={0.04} clearcoat={1} transparent={tr} opacity={opacity} />
          </mesh>
          {/* 屋根 */}
          <mesh position={[(roofA[0] + roofB[0]) / 2, (roofA[1] + roofB[1]) / 2 + 0.035, 0]} castShadow>
            <boxGeometry args={[Math.abs(roofA[0] - roofB[0]) + 0.08, 0.05, S.cabinW + 0.04]} />
            {paint}
          </mesh>
          {/* B ピラー */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[(S.cabin[0][0] + S.cabin[3][0]) / 2 - 0.05, (S.cabin[0][1] + roofA[1]) / 2 + 0.03, (s * (S.cabinW + 0.02)) / 2]}>
              <boxGeometry args={[0.1, roofA[1] - S.cabin[0][1] - 0.02, 0.02]} />
              <meshStandardMaterial color="#141416" roughness={0.5} />
            </mesh>
          ))}
          {/* ドアの継ぎ目と取っ手 */}
          {[-1, 1].map((s) =>
            [S.cabin[0][0] - 0.05, (S.cabin[0][0] + S.cabin[3][0]) / 2 - 0.05].map((x, i) => (
              <group key={`${s}${i}`}>
                <mesh position={[x, 0.6, (s * S.W) / 2 + s * 0.005]}>
                  <boxGeometry args={[0.008, 0.5, 0.004]} />
                  <meshStandardMaterial color="#2a2c30" />
                </mesh>
                <mesh position={[x - 0.3, 0.78, (s * S.W) / 2 + s * 0.01]}>
                  <boxGeometry args={[0.14, 0.025, 0.015]} />
                  <meshStandardMaterial color="#d8dade" metalness={0.9} roughness={0.2} />
                </mesh>
              </group>
            )),
          )}
          {/* 高級車：窓まわりのメッキと、横のキャラクターライン */}
          {kind === 'luxury' &&
            [-1, 1].map((s2) => (
              <group key={`ch${s2}`}>
                <mesh position={[(S.cabin[0][0] + S.cabin[3][0]) / 2, S.cabin[0][1] + 0.02, (s2 * S.cabinW) / 2 + s2 * 0.005]}>
                  <boxGeometry args={[Math.abs(S.cabin[0][0] - S.cabin[3][0]), 0.025, 0.012]} />
                  <meshStandardMaterial color="#f0f2f4" metalness={1} roughness={0.08} />
                </mesh>
                <mesh position={[0, 0.64, (s2 * S.W) / 2 + s2 * 0.004]}>
                  <boxGeometry args={[S.L * 0.82, 0.012, 0.01]} />
                  <meshStandardMaterial color="#d8dce0" metalness={1} roughness={0.1} />
                </mesh>
              </group>
            ))}
          {/* ミラー */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[S.cabin[0][0] - 0.12, S.cabin[0][1] + 0.08, s * (S.W / 2 + 0.07)]} castShadow>
              <boxGeometry args={[0.12, 0.1, 0.14]} />
              {paint}
            </mesh>
          ))}
          {/* 前：グリル（高級車は大きなメッキ）・ライト・下の吸気口・エンブレム */}
          {(() => {
            const fx2 = Math.max(...S.body.map((q) => Math.abs(q[0]))) + 0.1;
            const lux = kind === 'luxury';
            return (
              <group>
                <mesh position={[fx2, 0.5, 0]}>
                  <boxGeometry args={[0.03, lux ? 0.3 : 0.14, lux ? 0.66 : 0.82]} />
                  <meshStandardMaterial color={lux ? '#dfe3e8' : '#1a1c20'} metalness={lux ? 1 : 0.3} roughness={0.15} />
                </mesh>
                {lux &&
                  Array.from({length: 8}).map((_, i) => (
                    <mesh key={i} position={[fx2 + 0.012, 0.5, -0.28 + i * 0.08]}>
                      <boxGeometry args={[0.012, 0.28, 0.014]} />
                      <meshStandardMaterial color="#2a2e34" metalness={0.8} roughness={0.3} />
                    </mesh>
                  ))}
                {lux && (
                  <mesh position={[fx2 + 0.02, 0.68, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <circleGeometry args={[0.05, 20]} />
                    <meshStandardMaterial color="#e8eaee" metalness={1} roughness={0.1} />
                  </mesh>
                )}
                <mesh position={[fx2 - 0.01, 0.3, 0]}>
                  <boxGeometry args={[0.03, 0.1, S.W * 0.62]} />
                  <meshStandardMaterial color="#141518" roughness={0.6} />
                </mesh>
                {[-1, 1].map((sd) => (
                  <group key={sd}>
                    <mesh position={[fx2 - 0.06, 0.64, sd * (S.W / 2 - 0.26)]} rotation={[0, 0, -0.25]}>
                      <boxGeometry args={[0.16, 0.09, 0.4]} />
                      <meshStandardMaterial color="#f4f6f8" emissive="#fff4d8" emissiveIntensity={0.3 + lights * 2.5} metalness={0.5} roughness={0.08} />
                    </mesh>
                    <mesh position={[fx2 - 0.01, 0.31, sd * (S.W / 2 - 0.2)]}>
                      <boxGeometry args={[0.03, 0.05, 0.16]} />
                      <meshStandardMaterial color="#f8f8f0" emissive="#fff8e0" emissiveIntensity={0.2 + lights} />
                    </mesh>
                  </group>
                ))}
                {/* 後ろ：横一文字のテールランプ・トランクの継ぎ目・マフラー */}
                <mesh position={[-fx2 + 0.005, 0.79, 0]}>
                  <boxGeometry args={[0.03, 0.045, S.W * 0.8]} />
                  <meshStandardMaterial color="#6a080c" emissive="#d0101a" emissiveIntensity={0.3 + lights * 0.5} roughness={0.1} />
                </mesh>
                {[-1, 1].map((sd) => (
                  <mesh key={`t${sd}`} position={[-fx2 + 0.01, 0.72, sd * (S.W / 2 - 0.22)]}>
                    <boxGeometry args={[0.03, 0.12, 0.34]} />
                    <meshStandardMaterial color="#7a0a10" emissive="#d0101a" emissiveIntensity={0.4 + lights * 0.6} roughness={0.1} />
                  </mesh>
                ))}
                <mesh position={[-fx2 + 0.003, 0.68, 0]}>
                  <boxGeometry args={[0.02, 0.012, S.W * 0.7]} />
                  <meshStandardMaterial color="#e8eaee" metalness={1} roughness={0.1} />
                </mesh>
                {[-1, 1].map((sd) => (
                  <mesh key={`m${sd}`} position={[-fx2 + 0.02, 0.22, sd * 0.45]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.04, 0.04, 0.08, 14]} />
                    <meshStandardMaterial color="#c8ccd2" metalness={1} roughness={0.2} />
                  </mesh>
                ))}
              </group>
            );
          })()}
          {/* ナンバープレート */}
          {[1, -1].map((s) => (
            <mesh key={s} position={[s > 0 ? Math.max(...S.body.map((q) => q[0])) + 0.12 : Math.min(...S.body.map((q) => q[0])) - 0.12, 0.42, 0]} rotation={[0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
              <planeGeometry args={[0.33, 0.165]} />
              <meshStandardMaterial color={kind === 'kei' ? '#f4e040' : '#f4f4f0'} />
            </mesh>
          ))}
          {/* タクシーの行灯 */}
          {kind === 'taxi' && (
            <mesh position={[(roofA[0] + roofB[0]) / 2, roofA[1] + 0.14, 0]}>
              <boxGeometry args={[0.3, 0.16, 0.5]} />
              <meshStandardMaterial color="#f8f0d0" emissive="#ffd880" emissiveIntensity={0.6 + lights} />
            </mesh>
          )}
          {/* タイヤハウスの影 */}
          {[fx, -fx].map((x) =>
            [-1, 1].map((s) => (
              <mesh key={`${x}${s}`} position={[x, wy + 0.02, s * (S.W / 2 - 0.02)]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[S.wheelR + 0.05, S.wheelR + 0.05, 0.06, 24]} />
                <meshStandardMaterial color="#0a0a0c" />
              </mesh>
            )),
          )}
          {[fx, -fx].map((x) => [wz, -wz].map((z) => <Wheel key={`${x}${z}`} r={S.wheelR} w={0.24} p={[x, wy, z + Math.sign(z) * 0.03]} spin={spin} chrome={kind === 'luxury'} />))}
        </>
      )}
    </group>
  );
};
