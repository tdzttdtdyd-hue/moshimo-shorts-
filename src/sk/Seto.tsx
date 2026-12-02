import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {House} from '../three/Props';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';

// 瀬戸大橋（つり橋の部分）。左（x < 0）が本州（岡山）側、右が四国（香川・坂出）側。
// 上の段が道路、下の段が鉄道の 2 階建てのトラス。四国側から順に海へ落ちる。
// 単位：1 = 5m くらい
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const TOWER = 60, ANCH = 100, ROAD = 15, RAIL = 9.6, TOP = 44, SAG = 18;
const STEEL = '#d8dcd8';
const cableY = (x: number) => {
  const ax = Math.abs(x);
  if (ax <= TOWER) return SAG + (TOP - SAG) * Math.pow(ax / TOWER, 2);
  return TOP - ((ax - TOWER) / (ANCH - TOWER)) * (TOP - ROAD - 1);
};

// 瀬戸内海：おだやかな波と、日の光のきらめき
const Sea: React.FC<{f: number}> = ({f}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 700, 150, 120);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, Math.sin(x * 0.07 + f * 0.05) * 0.22 + Math.sin(z * 0.09 - f * 0.04 + x * 0.02) * 0.26);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo}>
      <meshPhysicalMaterial color="#2c6a86" roughness={0.12} metalness={0.15} clearcoat={0.6} clearcoatRoughness={0.2} />
    </mesh>
  );
};

// 瀬戸内の小島（緑の丘と、白い砂浜のふち）
const Islands: React.FC = () => {
  const list = useMemo(() => {
    const r = mulberry32(21);
    return Array.from({length: 16}).map(() => {
      const z = -380 + r() * 260;
      return {x: -320 + r() * 640, z, s: 10 + r() * 26, h: 0.35 + r() * 0.35};
    });
  }, []);
  return (
    <>
      {list.map((o, i) => (
        <group key={i} position={[o.x, -1.5, o.z]}>
          <mesh scale={[o.s * 1.15, 1.6, o.s * 1.15]}>
            <cylinderGeometry args={[1, 1.05, 1, 24]} />
            <meshStandardMaterial color="#d8cfae" roughness={1} />
          </mesh>
          <mesh scale={[o.s, o.s * o.h, o.s]}>
            <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={i % 3 ? '#3e6a3a' : '#4a7642'} roughness={1} />
          </mesh>
        </group>
      ))}
    </>
  );
};

// 陸。side=-1 本州（岡山・児島）、+1 四国（坂出の工場と町）
const Shore: React.FC<{side: number; k: number; f: number}> = ({side, k, f}) => {
  const hills = useMemo(() => {
    const r = mulberry32(side > 0 ? 5 : 9);
    return Array.from({length: 10}).map((_, i) => ({x: side * (175 + r() * 110), z: -220 + i * 46 + r() * 12, sx: 50 + r() * 40, sy: 26 + r() * 30, sz: 40 + r() * 30}));
  }, [side]);
  const houses = useMemo(() => {
    const r = mulberry32(side > 0 ? 13 : 17);
    return Array.from({length: 80}).map(() => ({x: side * (124 + r() * 44), z: -80 + r() * 170, s: 1.4 + r() * 0.8, ry: r() * 3, wall: ['#ece6da', '#d8d2c6', '#c8c0b4'][Math.floor(r() * 3)], roof: ['#4a5460', '#6a4a3a', '#3a4a5a'][Math.floor(r() * 3)]}));
  }, [side]);
  if (k >= 1) return null;
  const e = Math.sin(k * Math.PI) * 1.6;
  const glow = <meshStandardMaterial color="#7a8a5a" roughness={1} emissive="#ffd890" emissiveIntensity={e * 0.4} />;
  return (
    <group position={[0, -k * 34, 0]}>
      <mesh position={[side * 185, 0.4, 0]}>
        <boxGeometry args={[130, 1.2, 600]} />
        {glow}
      </mesh>
      {/* 護岸（コンクリートのふち） */}
      <mesh position={[side * 120.5, 0.6, 0]}>
        <boxGeometry args={[1.5, 2.2, 600]} />
        <meshStandardMaterial color="#b8b4aa" roughness={1} emissive="#ffd890" emissiveIntensity={e * 0.4} />
      </mesh>
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, -4, h.z]} scale={[h.sx, h.sy, h.sz]}>
          <sphereGeometry args={[1, 24, 14]} />
          <meshStandardMaterial color={i % 2 ? '#4a6a3a' : '#567a44'} roughness={1} emissive="#ffd890" emissiveIntensity={e * 0.5} />
        </mesh>
      ))}
      {houses.map((h, i) => (
        <House key={i} position={[h.x, 1, h.z]} rotation={[0, h.ry, 0]} scale={h.s} wall={h.wall} roof={h.roof} />
      ))}
      {/* 四国側：海ぞいの工場（タンク・煙突・白い煙） */}
      {side > 0 &&
        [0, 1, 2, 3, 4].map((i) => (
          <group key={i} position={[132 + (i % 2) * 9, 1, 70 + i * 9]}>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[3.4, 3.4, 6, 28]} />
              <meshStandardMaterial color="#e8e6e0" roughness={0.5} metalness={0.3} />
            </mesh>
            <mesh position={[0, 6.1, 0]}>
              <cylinderGeometry args={[2.8, 3.4, 0.6, 28]} />
              <meshStandardMaterial color="#d0cec8" roughness={0.5} metalness={0.3} />
            </mesh>
          </group>
        ))}
      {side > 0 &&
        [0, 1].map((i) => (
          <group key={`c${i}`} position={[150 + i * 8, 1, 40 - i * 14]}>
            <mesh position={[0, 12, 0]}>
              <cylinderGeometry args={[0.9, 1.3, 24, 16]} />
              <meshStandardMaterial color="#e8e4dc" roughness={0.7} />
            </mesh>
            {[19, 22].map((y) => (
              <mesh key={y} position={[0, y, 0]}>
                <cylinderGeometry args={[0.95, 0.95, 1.2, 16]} />
                <meshStandardMaterial color="#c8402a" roughness={0.7} />
              </mesh>
            ))}
            {Array.from({length: 6}).map((_, j) => {
              const t = ((f * 0.012 + j / 6 + i * 0.3) % 1);
              return (
                <mesh key={j} position={[t * 10, 25 + t * 12, -t * 4]} scale={2 + t * 5}>
                  <sphereGeometry args={[1, 10, 8]} />
                  <meshStandardMaterial color="#f4f4f0" transparent opacity={0.45 * (1 - t)} depthWrite={false} />
                </mesh>
              );
            })}
          </group>
        ))}
    </group>
  );
};

// 主塔：2 本の柱（上に行くほど細い）と、X 字のブレース
const Tower: React.FC<{x: number; k: number}> = ({x, k}) => {
  if (k >= 1) return null;
  const e = Math.sin(k * Math.PI) * 2.2;
  const mat = <meshStandardMaterial color={STEEL} roughness={0.5} metalness={0.3} emissive="#ffd890" emissiveIntensity={e} />;
  return (
    <group position={[x, -k * 24, 0]} rotation={[0, 0, (x > 0 ? -1 : 1) * k * 0.45]}>
      {[-4.2, 4.2].map((z) => (
        <mesh key={z} position={[0, TOP / 2, z]}>
          <boxGeometry args={[2.2, TOP, 1.8]} />
          {mat}
        </mesh>
      ))}
      {[ROAD + 3, 27, 35, TOP - 0.8].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[1.8, 1.4, 10]} />
          {mat}
        </mesh>
      ))}
      {[[ROAD + 3.5, 26.4], [27.6, 34.4]].map(([a, b], i) =>
        [1, -1].map((s) => (
          <mesh key={`${i}${s}`} position={[0, (a + b) / 2, 0]} rotation={[s * Math.atan2(8.4, b - a), 0, 0]}>
            <boxGeometry args={[1.0, Math.hypot(8.4, b - a), 0.7]} />
            {mat}
          </mesh>
        )),
      )}
      {/* 海の中の基礎 */}
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[9, 4, 16]} />
        <meshStandardMaterial color="#a8a49a" roughness={1} />
      </mesh>
    </group>
  );
};

// 列車（白い車体に水色の帯、運転席の窓）
const trainTex = () =>
  canvasTex('setotrain', 512, 128, (g) => {
    g.fillStyle = '#e8ecee';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#2a8ad0';
    g.fillRect(0, 84, 512, 14);
    g.fillStyle = '#1a2a3a';
    for (let x = 30; x < 500; x += 58) g.fillRect(x, 30, 40, 34);
    g.fillStyle = '#7a8088';
    [140, 360].forEach((x) => g.fillRect(x, 26, 30, 64));
  });
const Train: React.FC<{x: number; f: number}> = ({x, f}) => {
  const tex = trainTex();
  const nose = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0, 0.78);
    s.quadraticCurveTo(0.55, 0.76, 0.8, 0.3);
    s.lineTo(0.8, 0);
    s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3});
    g.translate(0, 0, -0.3);
    return g;
  }, []);
  return (
    <group position={[x, RAIL + 0.25, 0]}>
      {Array.from({length: 5}).map((_, i) => (
        <group key={i} position={[-i * 4.1, 0, 0]}>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[4, 0.8, 0.62]} />
            <meshStandardMaterial map={tex} roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[3.9, 0.08, 0.5]} />
            <meshStandardMaterial color="#9aa0a6" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* 台車 */}
          {[-1.4, 1.4].map((bx) => (
            <mesh key={bx} position={[bx, -0.04, 0]}>
              <boxGeometry args={[0.7, 0.16, 0.5]} />
              <meshStandardMaterial color="#2a2c30" />
            </mesh>
          ))}
          {/* パンタグラフ */}
          {i === 1 && (
            <group position={[0, 0.9, 0]}>
              <mesh position={[0, 0.2, 0]} rotation={[0, 0, 0.5]}>
                <boxGeometry args={[0.04, 0.5, 0.04]} />
                <meshStandardMaterial color="#3a3c40" />
              </mesh>
              <mesh position={[0, 0.42, 0]}>
                <boxGeometry args={[0.1, 0.03, 0.5]} />
                <meshStandardMaterial color="#3a3c40" />
              </mesh>
            </group>
          )}
        </group>
      ))}
      {/* 先頭の鼻先と前照灯 */}
      <mesh geometry={nose} position={[2, 0.02, 0]}>
        <meshPhysicalMaterial color="#eef0f2" roughness={0.25} clearcoat={1} />
      </mesh>
      <mesh position={[2.35, 0.62, 0]} rotation={[0, 0, -0.9]}>
        <boxGeometry args={[0.42, 0.04, 0.5]} />
        <meshStandardMaterial color="#1a2430" roughness={0.1} metalness={0.5} />
      </mesh>
      {[-0.2, 0.2].map((z) => (
        <mesh key={z} position={[2.81, 0.2, z]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <meshBasicMaterial color="#fff6d8" toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[3.4, 0.3, 0]} intensity={2 + Math.sin(f) * 0} distance={8} color="#fff0c8" />
    </group>
  );
};

export const SetoShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [-78, 13, 34], look: [-20, 12, 0], fov: 50},
    {f: Math.round(d * 0.42), pos: [-66, 16, 44], look: [10, 15, 0], fov: 52, ease: (t) => t},
    {f: d, pos: [-60, 22, 60], look: [40, 12, 0], fov: 56},
  ];
  // 四国側（右）から順に落ちる
  const gx = (x: number) => (x < 0 ? 0 : sm((f - vanishAt - (ANCH + 20 - x) * 0.32) / 26));
  const landK = sm((f - vanishAt) / 70);
  // 列車：四国へ向かって走り、橋が落ちはじめると止まる
  const brakeAt = vanishAt + 6;
  const v0 = 0.62;
  const trainX = (() => {
    const x0 = -112;
    if (f < brakeAt) return x0 + v0 * f;
    const t = Math.min(f - brakeAt, 60);
    return x0 + v0 * brakeAt + v0 * t - (v0 / 120) * t * t;
  })();
  const truss = useMemo(() => {
    const a: {x: number; z: number; y: number; rz: number; len: number; diag: boolean}[] = [];
    for (let x = -ANCH - 20; x < ANCH + 20; x += 4) {
      for (const z of [-4, 4]) {
        a.push({x: x + 2, z, y: RAIL - 0.4, rz: 0, len: 4, diag: false});
        a.push({x: x + 2, z, y: ROAD - 0.2, rz: 0, len: 4, diag: false});
        a.push({x: x + 2, z, y: (RAIL + ROAD) / 2 - 0.3, rz: ((x / 4) % 2 === 0 ? 1 : -1) * Math.atan2(ROAD - RAIL, 4), len: Math.hypot(4, ROAD - RAIL) + 0.2, diag: true});
        a.push({x: x, z, y: (RAIL + ROAD) / 2 - 0.3, rz: Math.PI / 2, len: ROAD - RAIL, diag: true});
      }
    }
    return a;
  }, []);
  const hangers = useMemo(() => {
    const a: number[] = [];
    for (let x = -ANCH + 6; x < ANCH; x += 5) if (Math.abs(Math.abs(x) - TOWER) > 2) a.push(x);
    return a;
  }, []);
  const cars = useMemo(() => Array.from({length: 18}).map((_, i) => ({off: i * 13.7, lane: i % 4, c: ['#d84a3a', '#f0f0f0', '#3a6ab8', '#2a2a30', '#c8c8cc', '#e8c040'][i % 6]})), []);
  const cableGeo = (z: number) => {
    const pts: THREE.Vector3[] = [];
    for (let x = -ANCH; x <= ANCH; x += 2) {
      let y = cableY(x);
      const k = gx(x);
      if (k > 0) y = y * (1 - k) + (-2 - (x / ANCH) * 4) * k;
      pts.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.42, 8, false);
  };
  const SEG = 8;
  const nSeg = Math.ceil((2 * ANCH + 40) / SEG);
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#d6e2ea', 160, 560]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3a78c8" horizon="#dce8f0" sunDir={[0.5, 0.35, 0.6]} radius={560} />
        <hemisphereLight args={['#eaf4ff', '#5a6a48', 1.0]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[90, 110, 120]} intensity={2.4} color="#fff2dc" />
        <Sea f={f} />
        <Islands />
        <Shore side={-1} k={0} f={f} />
        <Shore side={1} k={landK} f={f} />
        <Tower x={-TOWER} k={0} />
        <Tower x={TOWER} k={gx(TOWER)} />
        {[-ANCH, ANCH].map((x) => {
          const k = gx(x);
          if (k >= 1) return null;
          return (
            <mesh key={x} position={[x + (x < 0 ? -6 : 6), ROAD / 2 - k * 24, 0]}>
              <boxGeometry args={[16, ROAD + 3, 16]} />
              <meshStandardMaterial color="#c0bcb2" roughness={1} emissive="#ffd890" emissiveIntensity={Math.sin(k * Math.PI) * 1.6} />
            </mesh>
          );
        })}
        {[-4.2, 4.2].map((z) => (
          <mesh key={z} geometry={cableGeo(z)}>
            <meshStandardMaterial color="#c8ccce" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
        {hangers.map((x) => {
          const k = gx(x);
          if (k > 0.35) return null;
          const top = cableY(x);
          return [-4.2, 4.2].map((z) => (
            <mesh key={`${x}${z}`} position={[x, (top + ROAD) / 2, z]}>
              <cylinderGeometry args={[0.09, 0.09, top - ROAD, 4]} />
              <meshStandardMaterial color="#9aa2a8" metalness={0.5} />
            </mesh>
          ));
        })}
        {/* 橋げた：2 階建てのトラス。上は道路、下は線路 */}
        {Array.from({length: nSeg}).map((_, i) => {
          const x0 = -ANCH - 20 + i * SEG;
          const k = gx(x0);
          if (k >= 1) return null;
          const fall = Math.pow(k, 1.6);
          return (
            <group key={i} position={[x0 + SEG / 2, -fall * 44, 0]} rotation={[fall * 0.5 * (i % 2 ? 1 : -1), 0, -fall * 0.8 * (i % 3 ? 1 : -1)]}>
              <mesh position={[0, ROAD + 0.3, 0]}>
                <boxGeometry args={[SEG + 0.05, 0.5, 8.4]} />
                <meshStandardMaterial color="#5e6064" roughness={0.9} />
              </mesh>
              {[-1.4, 1.4].map((z) => (
                <mesh key={z} position={[0, ROAD + 0.56, z]}>
                  <boxGeometry args={[SEG - 1.5, 0.02, 0.1]} />
                  <meshStandardMaterial color="#f0f0f0" />
                </mesh>
              ))}
              <mesh position={[0, ROAD + 0.56, 0]}>
                <boxGeometry args={[SEG, 0.02, 0.16]} />
                <meshStandardMaterial color="#e8c020" />
              </mesh>
              {[-4.1, 4.1].map((z) => (
                <mesh key={z} position={[0, ROAD + 1.0, z]}>
                  <boxGeometry args={[SEG + 0.05, 0.9, 0.14]} />
                  <meshStandardMaterial color={STEEL} metalness={0.3} roughness={0.5} />
                </mesh>
              ))}
              {/* 線路の段：床・枕木・レール */}
              <mesh position={[0, RAIL - 0.1, 0]}>
                <boxGeometry args={[SEG + 0.05, 0.4, 8.2]} />
                <meshStandardMaterial color="#6a6866" roughness={0.95} />
              </mesh>
              {[-0.3, 0.3].map((z) => (
                <mesh key={z} position={[0, RAIL + 0.16, z]}>
                  <boxGeometry args={[SEG, 0.08, 0.06]} />
                  <meshStandardMaterial color="#8a8c90" metalness={0.8} roughness={0.3} />
                </mesh>
              ))}
              {truss
                .filter((t) => t.x >= x0 && t.x < x0 + SEG)
                .map((t, j) => (
                  <mesh key={j} position={[t.x - x0 - SEG / 2, t.y, t.z]} rotation={[0, 0, t.rz]}>
                    <boxGeometry args={[t.len, t.diag ? 0.3 : 0.5, 0.42]} />
                    <meshStandardMaterial color={STEEL} roughness={0.5} metalness={0.3} />
                  </mesh>
                ))}
            </group>
          );
        })}
        <Train x={trainX} f={f} />
        {/* 上の段の車（四国へは行けなくなる） */}
        {cars.map((c, i) => {
          const dir = c.lane < 2 ? 1 : -1;
          const z = [-2.9, -1.0, 1.0, 2.9][c.lane];
          const span = 2 * ANCH + 40;
          const x = ((c.off + f * 0.42 * dir) % span + span) % span - ANCH - 20;
          if (gx(x + 6) > 0.02) return null;
          return (
            <group key={i} position={[x, ROAD + 0.85, z]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
              <mesh>
                <boxGeometry args={[1.0, 0.36, 0.5]} />
                <meshPhysicalMaterial color={c.c} metalness={0.4} roughness={0.3} clearcoat={1} />
              </mesh>
              <mesh position={[-0.05, 0.26, 0]}>
                <boxGeometry args={[0.55, 0.2, 0.46]} />
                <meshStandardMaterial color="#2a3444" roughness={0.2} />
              </mesh>
            </group>
          );
        })}
        {/* 落ちたところの水しぶき */}
        {Array.from({length: 36}).map((_, i) => {
          const r = mulberry32(i * 7 + 3);
          const x = r() * (ANCH + 20);
          const t0 = vanishAt + (ANCH + 20 - x) * 0.32 + 22;
          const t = (f - t0) / 32;
          if (t < 0 || t > 1) return null;
          return (
            <mesh key={`s${i}`} position={[x, t * 11 - t * t * 11, (r() - 0.5) * 12]} scale={[2.4 + t * 5, 1.8 + t * 4, 2.4 + t * 5]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.55 * (1 - t)} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
