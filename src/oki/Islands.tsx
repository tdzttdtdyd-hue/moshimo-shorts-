import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lonLatDir} from '../hokkaido/HkEarth';

// 沖縄県のおもな島（中心の経度・緯度、長さ・幅 km、長い向き＝北から時計回りの角度）
// 地球の画像では小さすぎて見えないので、形を単純にして描き足す
export const ISLANDS: {name: string; lon: number; lat: number; len: number; wid: number; deg: number}[] = [
  {name: '沖縄本島', lon: 127.85, lat: 26.45, len: 106, wid: 13, deg: 38},
  {name: '伊江島', lon: 127.81, lat: 26.71, len: 8, wid: 4, deg: 80},
  {name: '伊平屋島', lon: 127.98, lat: 27.06, len: 14, wid: 4, deg: 30},
  {name: '久米島', lon: 126.78, lat: 26.34, len: 13, wid: 8, deg: 60},
  {name: '慶良間', lon: 127.32, lat: 26.2, len: 10, wid: 6, deg: 20},
  {name: '宮古島', lon: 125.32, lat: 24.77, len: 24, wid: 11, deg: 40},
  {name: '伊良部島', lon: 125.2, lat: 24.84, len: 8, wid: 6, deg: 30},
  {name: '多良間島', lon: 124.7, lat: 24.66, len: 6, wid: 4, deg: 70},
  {name: '石垣島', lon: 124.2, lat: 24.46, len: 30, wid: 11, deg: 45},
  {name: '西表島', lon: 123.82, lat: 24.33, len: 28, wid: 20, deg: 80},
  {name: '与那国島', lon: 122.99, lat: 24.46, len: 12, wid: 4, deg: 80},
  {name: '波照間島', lon: 123.78, lat: 24.06, len: 6, wid: 3, deg: 80},
  {name: '尖閣諸島', lon: 123.5, lat: 25.75, len: 4, wid: 2.5, deg: 80},
  {name: '北大東島', lon: 131.3, lat: 25.95, len: 5, wid: 4, deg: 0},
  {name: '南大東島', lon: 131.24, lat: 25.84, len: 6, wid: 5, deg: 0},
];

const R = 6371;
const frame = (lon: number, lat: number, deg: number) => {
  const n = lonLatDir(lon, lat);
  const east = lonLatDir(lon + 0.01, lat).sub(n).normalize();
  const north = lonLatDir(lon, lat + 0.01).sub(n).normalize();
  const b = (deg * Math.PI) / 180;
  const X = east.clone().multiplyScalar(Math.sin(b)).add(north.clone().multiplyScalar(Math.cos(b))).normalize();
  const A = new THREE.Vector3().crossVectors(X, n).normalize();
  const m = new THREE.Matrix4().makeBasis(A, X, n);
  return {n, q: new THREE.Quaternion().setFromRotationMatrix(m)};
};
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

// gone：0→1 で島がひとつずつ光って消える。flash：赤く光る強さ。ex：大きさの強調
export type Isle = {name: string; lon: number; lat: number; len: number; wid: number; deg: number};
export const OkiIslands: React.FC<{spin: number; gone?: number; flash?: number; ex?: number; reef?: number; list?: Isle[]; landColor?: string}> = ({spin, gone = 0, flash = 0, ex = 1.6, reef = 1, list = ISLANDS, landColor = '#8fb055'}) => {
  const geo = useMemo(() => new THREE.CircleGeometry(1, 40), []);
  const items = useMemo(() => list.map((it, i) => ({...it, ...frame(it.lon, it.lat, it.deg), order: (i * 7) % list.length})), [list]);
  return (
    <group rotation={[0, spin, 0]}>
      {items.map((it, i) => {
        const t = sm(gone * 1.6 - (it.order / list.length) * 0.6);
        if (t >= 1) return null;
        const a = ((it.len / 2) * ex) / R, b = ((it.wid / 2) * ex) / R;
        const glow = Math.sin(t * Math.PI);
        const land = new THREE.Color(landColor).lerp(new THREE.Color('#ff3a2a'), flash * 0.9).lerp(new THREE.Color('#fff0c0'), glow);
        const s = 1 - t * 0.85;
        return (
          <group key={i} position={it.n.clone().multiplyScalar(1.0016)} quaternion={it.q}>
            {/* サンゴ礁の浅い海 */}
            <mesh geometry={geo} scale={[b * 2.2 + 3 / R, a * 1.25 + 3 / R, 1]} position={[0, 0, -0.0002]}>
              <meshBasicMaterial color="#5fd8d0" transparent opacity={Math.min(0.85, 0.5 * reef) * (1 - t)} depthWrite={false} toneMapped={false} />
            </mesh>
            {/* 赤い光（点滅・消えるときの光） */}
            {(flash > 0.01 || glow > 0.01) && (
              <mesh geometry={geo} scale={[b * 2.4 + 5 / R, a * 1.3 + 5 / R, 1]} position={[0, 0, 0.0001]}>
                <meshBasicMaterial color={glow > flash ? '#ffd890' : '#ff4030'} transparent opacity={Math.max(flash * 0.4, glow * 0.45)} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
              </mesh>
            )}
            <mesh geometry={geo} scale={[b * s, a * s, 1]} position={[0, 0, 0.0002]}>
              <meshBasicMaterial color={land} transparent opacity={1 - t * 0.6} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
