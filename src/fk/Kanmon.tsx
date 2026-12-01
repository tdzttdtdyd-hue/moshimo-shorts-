import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {House} from '../three/Props';
import {mulberry32} from '../lib/rand';

// 関門橋（つり橋）。左（x < 0）が九州側、右が本州側。九州側から崩れて海に落ちる
// 単位：1 = 5m くらい。中央の径間 142、主塔の高さ 40、橋げた 12
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const TOWER = 71, ANCH = 112, DECK = 12, TOP = 40, SAG = 15;
const BRIDGE = '#d4dadc';

// 主ケーブルの高さ（つり下がった形）
const cableY = (x: number) => {
  const ax = Math.abs(x);
  if (ax <= TOWER) return SAG + (TOP - SAG) * Math.pow(ax / TOWER, 2);
  return TOP - ((ax - TOWER) / (ANCH - TOWER)) * (TOP - DECK - 1);
};

const Sea: React.FC<{f: number}> = ({f}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 500, 140, 100);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, Math.sin(x * 0.08 + f * 0.06) * 0.25 + Math.sin(z * 0.11 - f * 0.05 + x * 0.03) * 0.3);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[0, 0, 0]}>
      <meshStandardMaterial color="#2a6488" roughness={0.16} metalness={0.25} />
    </mesh>
  );
};

// 陸：丘（なだらかな山）と町並み。side=-1 九州、+1 本州
const Shore: React.FC<{side: number; k: number}> = ({side, k}) => {
  const hills = useMemo(() => {
    const r = mulberry32(side > 0 ? 3 : 7);
    return Array.from({length: 9}).map((_, i) => {
      const z = -170 + i * 40 + r() * 10;
      return {x: side * (150 + r() * 90 + (Math.abs(z) < 50 ? 40 : 0)), z, sx: 45 + r() * 35, sy: 22 + r() * 26, sz: 36 + r() * 26};
    });
  }, [side]);
  const houses = useMemo(() => {
    const r = mulberry32(side > 0 ? 11 : 19);
    return Array.from({length: 70}).map(() => ({x: side * (118 + r() * 40), z: -60 + r() * 150, s: 1.4 + r() * 0.8, ry: r() * 3, wall: ['#ece6da', '#d8d2c6', '#c8c0b4'][Math.floor(r() * 3)], roof: ['#4a5460', '#6a4a3a', '#3a4a5a'][Math.floor(r() * 3)]}));
  }, [side]);
  if (k >= 1) return null;
  const e = Math.sin(k * Math.PI) * 1.6;
  return (
    <group position={[0, -k * 30, 0]}>
      {/* 平地 */}
      <mesh position={[side * 175, 0.4, 0]}>
        <boxGeometry args={[130, 1.2, 500]} />
        <meshStandardMaterial color="#7a8a5a" roughness={1} emissive="#ffd890" emissiveIntensity={e * 0.4} />
      </mesh>
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, -4, h.z]} scale={[h.sx, h.sy, h.sz]}>
          <sphereGeometry args={[1, 24, 14]} />
          <meshStandardMaterial color={i % 2 ? '#4f6e3e' : '#5a7a46'} roughness={1} emissive="#ffd890" emissiveIntensity={e * 0.5} />
        </mesh>
      ))}
      {houses.map((h, i) => (
        <House key={i} position={[h.x, 1, h.z]} rotation={[0, h.ry, 0]} scale={h.s} wall={h.wall} roof={h.roof} />
      ))}
    </group>
  );
};

// 主塔（2 本の柱と横ばり）
const Tower: React.FC<{x: number; k: number}> = ({x, k}) => {
  if (k >= 1) return null;
  const e = Math.sin(k * Math.PI) * 2.2;
  const mat = <meshStandardMaterial color={BRIDGE} roughness={0.55} metalness={0.25} emissive="#ffd890" emissiveIntensity={e} />;
  return (
    <group position={[x, -k * 20, 0]} rotation={[0, 0, (x < 0 ? 1 : -1) * k * 0.4]}>
      {[-3.2, 3.2].map((z) => (
        <mesh key={z} position={[0, TOP / 2, z]}>
          <boxGeometry args={[1.6, TOP, 1.4]} />
          {mat}
        </mesh>
      ))}
      {[DECK - 1.5, 22, 31, TOP - 0.6].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[1.4, 1.1, 7.8]} />
          {mat}
        </mesh>
      ))}
      {/* 塔の足もと（海の中の基礎） */}
      <mesh position={[0, -1, 0]}>
        <boxGeometry args={[6, 3, 12]} />
        <meshStandardMaterial color="#a8a49a" roughness={1} />
      </mesh>
    </group>
  );
};

export const KanmonShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [104, 26, 30], look: [-30, 24, -4], fov: 44},
    {f: d, pos: [96, 34, 40], look: [-50, 12, -2], fov: 46, ease: (t) => t},
  ];
  // 九州側が消える進み具合：左端から順に
  const gx = (x: number) => sm((f - vanishAt - (x + ANCH) * 0.35) / 26);
  const landK = sm((f - vanishAt - 10) / 70);
  // 橋げたのトラス（上下の弦材と斜材）
  const truss = useMemo(() => {
    const a: {x: number; z: number; y: number; rz: number; len: number; diag: boolean}[] = [];
    for (let x = -ANCH; x < ANCH; x += 4) {
      for (const z of [-2.6, 2.6]) {
        a.push({x: x + 2, z, y: DECK - 1.6, rz: 0, len: 4, diag: false});
        a.push({x: x + 2, z, y: DECK - 0.1, rz: 0, len: 4, diag: false});
        a.push({x: x + 2, z, y: DECK - 0.85, rz: ((x / 4) % 2 === 0 ? 1 : -1) * 0.36, len: 4.3, diag: true});
      }
    }
    return a;
  }, []);
  const hangers = useMemo(() => {
    const a: number[] = [];
    for (let x = -TOWER + 4; x < TOWER; x += 4) a.push(x);
    return a;
  }, []);
  const cars = useMemo(() => Array.from({length: 14}).map((_, i) => ({off: i * 16.3, lane: i % 4, c: ['#d84a3a', '#f0f0f0', '#3a6ab8', '#2a2a30', '#c8c8cc'][i % 5]})), []);
  const ships = useMemo(() => [
    {z: 60, x0: -200, sp: 0.18, s: 1.2},
    {z: -40, x0: 120, sp: -0.12, s: 0.9},
  ], []);
  // 主ケーブル：九州側はたれ下がって海へ落ちる
  const cableGeo = (z: number) => {
    const pts: THREE.Vector3[] = [];
    for (let x = -ANCH; x <= ANCH; x += 2) {
      let y = cableY(x);
      const k = gx(x);
      if (x < 0 && k > 0) y = y * (1 - k) + (-2 - (Math.abs(x) / ANCH) * 4) * k;
      pts.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.32, 6, false);
  };
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#d2e0ec', 140, 460]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3f7fcf" horizon="#d8e8f2" sunDir={[0.6, 0.4, 0.5]} radius={460} />
        <hemisphereLight args={['#eaf4ff', '#5a6a48', 1.0]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[80, 120, 90]} intensity={2.4} color="#fff2dc" />
        <Sea f={f} />
        <Shore side={1} k={0} />
        <Shore side={-1} k={landK} />
        <Tower x={-TOWER} k={gx(-TOWER)} />
        <Tower x={TOWER} k={0} />
        {/* アンカレイジ（ケーブルの根元のかたまり） */}
        {[-ANCH, ANCH].map((x) => {
          const k = x < 0 ? gx(x) : 0;
          if (k >= 1) return null;
          return (
            <mesh key={x} position={[x + (x < 0 ? -4 : 4), DECK / 2 - k * 20, 0]}>
              <boxGeometry args={[12, DECK + 2, 12]} />
              <meshStandardMaterial color="#b8b4aa" roughness={1} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 1.6} />
            </mesh>
          );
        })}
        {/* 主ケーブル */}
        {[-3.2, 3.2].map((z) => (
          <mesh key={z} geometry={cableGeo(z)}>
            <meshStandardMaterial color="#c4cace" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
        {/* ハンガー（つり材） */}
        {hangers.map((x) => {
          const k = x < 0 ? gx(x) : 0;
          if (k > 0.4) return null;
          const top = cableY(x);
          return [-3.2, 3.2].map((z) => (
            <mesh key={`${x}${z}`} position={[x, (top + DECK) / 2, z]}>
              <cylinderGeometry args={[0.07, 0.07, top - DECK, 4]} />
              <meshStandardMaterial color="#9aa2a8" metalness={0.5} />
            </mesh>
          ));
        })}
        {/* 橋げた：路面とトラス。九州側は回転しながら海へ落ちる */}
        {Array.from({length: 28}).map((_, i) => {
          const x0 = -ANCH + i * 8;
          const k = x0 < 0 ? gx(x0) : 0;
          if (k >= 1) return null;
          const fall = Math.pow(k, 1.6);
          return (
            <group key={i} position={[x0 + 4, -fall * 40, 0]} rotation={[fall * 0.5 * (i % 2 ? 1 : -1), 0, fall * 0.8 * (i % 3 ? 1 : -1)]}>
              <mesh position={[0, DECK + 0.2, 0]}>
                <boxGeometry args={[8.05, 0.5, 6.2]} />
                <meshStandardMaterial color="#6a6c70" roughness={0.9} />
              </mesh>
              {/* 中央線 */}
              <mesh position={[0, DECK + 0.46, 0]}>
                <boxGeometry args={[6, 0.02, 0.12]} />
                <meshStandardMaterial color="#e8c020" />
              </mesh>
              {/* 欄干 */}
              {[-3.05, 3.05].map((z) => (
                <mesh key={z} position={[0, DECK + 0.9, z]}>
                  <boxGeometry args={[8.05, 0.9, 0.12]} />
                  <meshStandardMaterial color={BRIDGE} metalness={0.3} roughness={0.5} />
                </mesh>
              ))}
              {truss
                .filter((t) => t.x >= x0 && t.x < x0 + 8)
                .map((t, j) => (
                  <mesh key={j} position={[t.x - x0 - 4, t.y, t.z]} rotation={[0, 0, t.rz]}>
                    <boxGeometry args={[t.len, t.diag ? 0.18 : 0.3, 0.3]} />
                    <meshStandardMaterial color={BRIDGE} roughness={0.55} metalness={0.25} />
                  </mesh>
                ))}
            </group>
          );
        })}
        {/* 橋の上の車（九州側に行けなくなる） */}
        {cars.map((c, i) => {
          const dir = c.lane < 2 ? 1 : -1;
          const z = [-2.1, -0.8, 0.8, 2.1][c.lane];
          let x = ((c.off + f * 0.45 * dir) % 224 + 224) % 224 - ANCH;
          const k = x < 0 ? gx(x) : 0;
          if (k > 0.05) return null;
          return (
            <group key={i} position={[x, DECK + 0.75, z]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
              <mesh>
                <boxGeometry args={[1.0, 0.36, 0.48]} />
                <meshStandardMaterial color={c.c} metalness={0.4} roughness={0.3} />
              </mesh>
              <mesh position={[-0.05, 0.26, 0]}>
                <boxGeometry args={[0.55, 0.2, 0.44]} />
                <meshStandardMaterial color="#2a3444" roughness={0.2} />
              </mesh>
            </group>
          );
        })}
        {/* 船 */}
        {ships.map((s, i) => {
          const x = s.x0 + f * s.sp * 6;
          return (
            <group key={i} position={[x, 0.3, s.z]} scale={s.s} rotation={[0, s.sp > 0 ? 0 : Math.PI, 0]}>
              <mesh position={[0, 1.2, 0]}>
                <boxGeometry args={[22, 2.4, 4.4]} />
                <meshStandardMaterial color="#2a3a5a" roughness={0.7} />
              </mesh>
              <mesh position={[0, 2.6, 0]}>
                <boxGeometry args={[20, 0.4, 4.0]} />
                <meshStandardMaterial color="#b83a2a" roughness={0.8} />
              </mesh>
              {[-6, -2, 2].map((cx) => (
                <mesh key={cx} position={[cx, 3.6, 0]}>
                  <boxGeometry args={[3.6, 1.8, 3.6]} />
                  <meshStandardMaterial color={['#c84a2a', '#2a6aa8', '#e8b030'][(cx + 6) / 4]} roughness={0.7} />
                </mesh>
              ))}
              <mesh position={[8, 4.4, 0]}>
                <boxGeometry args={[3, 3.6, 3.8]} />
                <meshStandardMaterial color="#f0f0ea" roughness={0.6} />
              </mesh>
              {/* 船の白い航跡 */}
              <mesh position={[-14, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[14, 3.4]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
        {/* 落ちた所の水しぶき */}
        {Array.from({length: 30}).map((_, i) => {
          const r = mulberry32(i * 5 + 1);
          const x = -ANCH + r() * (ANCH + 4);
          const t0 = vanishAt + (x + ANCH) * 0.35 + 22;
          const t = (f - t0) / 30;
          if (t < 0 || t > 1) return null;
          return (
            <mesh key={`s${i}`} position={[x, t * 9 - t * t * 9, (r() - 0.5) * 10]} scale={[2 + t * 4, 1.5 + t * 3, 2 + t * 4]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.55 * (1 - t)} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
