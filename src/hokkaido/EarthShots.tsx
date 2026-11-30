import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {project} from '../lib/project';
import {V3} from '../lib/anim';
import {Stars} from '../three/Earth';
import {SpaceBackdrop} from '../three/Earth';
import {HkEarth, HkLook, PLACES, lonLatDir, spinToFace, surf} from './HkEarth';
import {Vignette} from '../jiten/Ui';

export const W = 1920, H = 1080;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const LIN = (t: number) => t;
// 日本を正面にした自転角
export const SPIN_JP = spinToFace(141);
// 昼の太陽：日本の少し東の上空
export const SUN_DAY: V3 = (() => {
  const v = lonLatDir(150, 15).applyEuler(new THREE.Euler(0, SPIN_JP, 0));
  return [v.x, v.y + 0.25, v.z + 0.6];
})();
export const SUN_NIGHT: V3 = (() => {
  const v = lonLatDir(-40, 0).applyEuler(new THREE.Euler(0, SPIN_JP, 0));
  return [v.x, v.y, v.z];
})();

// 地表の点を、少し南から見下ろすカメラ
export const camOver = (lon: number, lat: number, alt: number, tiltLat = 6, fov = 40, spin = SPIN_JP): {pos: V3; look: V3; fov: number} => ({
  pos: surf(lon, lat - tiltLat, spin, 1 + alt),
  look: surf(lon, lat, spin, 1),
  fov,
});
// 2つの視点のあいだを、まっすぐ動くカメラ
export const camMove = (a: {pos: V3; look: V3; fov: number}, b: {pos: V3; look: V3; fov: number}) => (d: number): CamKey[] => [
  {f: 0, ...a},
  {f: d, ...b, ease: LIN},
];

export const Space: React.FC<{keys: CamKey[]; children: React.ReactNode}> = ({keys, children}) => (
  <Stage bg="#000" shadows={false} width={W} height={H}>
    <CameraRig keys={keys} />
    <SpaceBackdrop radius={300} />
    <Stars radius={280} count={2200} />
    {children}
  </Stage>
);

// ---------- 宇宙から見た地球（日本まわり）：いちばん使う場面 ----------
export const EarthView: React.FC<{
  d: number;
  keys: (d: number) => CamKey[];
  look: (f: number, d: number) => Partial<HkLook>;
  overlay?: (f: number, keys: CamKey[], spin: number) => React.ReactNode;
  extra?: (f: number, spin: number) => React.ReactNode;
  dim?: number;
}> = ({d, keys, look, overlay, extra, dim = 0.35}) => {
  const f = useCurrentFrame();
  const k = keys(d);
  const lk = {sun: SUN_DAY, spin: SPIN_JP, ...look(f, d)} as HkLook;
  return (
    <AbsoluteFill>
      <Space keys={k}>
        <HkEarth {...lk} />
        {extra?.(f, lk.spin)}
      </Space>
      {overlay?.(f, k, lk.spin)}
      <Vignette strength={dim} />
    </AbsoluteFill>
  );
};

// 地名などを画面座標に
export const at = (keys: CamKey[], f: number, lon: number, lat: number, spin = SPIN_JP, r = 1.003) => project(keys, f, surf(lon, lat, spin, r), W, H);

// ---------- 球面上の帯（矢印・海流） ----------
// pts（経度・緯度）をなめらかにつないだ管。dash で流れて見える
export const SurfaceArrow: React.FC<{pts: [number, number][]; spin: number; color: string; f: number; k?: number; r?: number; width?: number}> = ({pts, spin, color, f, k = 1, r = 1.012, width = 0.006}) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map(([lo, la]) => lonLatDir(lo, la).multiplyScalar(r))), [pts, r]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 120, width, 8, false), [curve, width]);
  const tip = curve.getPoint(Math.min(1, k));
  const tan = curve.getTangent(Math.min(1, k)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
  const n = Math.floor(120 * Math.min(1, k)) * 8 * 6;
  geo.setDrawRange(0, n);
  return (
    <group rotation={[0, spin, 0]}>
      <mesh geometry={geo}>
        <meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
      </mesh>
      {/* 流れる光の粒 */}
      {Array.from({length: 10}).map((_, i) => {
        const t = ((f * 0.006 + i / 10) % 1) * Math.min(1, k);
        const p = curve.getPoint(t);
        return (
          <mesh key={i} position={p} scale={width * 1.8}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        );
      })}
      {k > 0.05 && (
        <mesh position={tip} quaternion={q}>
          <coneGeometry args={[width * 3.2, width * 7, 12]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

// ---------- 球面上の円（波の輪・レーダーの範囲） ----------
export const SurfaceRing: React.FC<{lon: number; lat: number; radiusDeg: number; spin: number; color: string; opacity?: number; width?: number; fill?: number}> = ({lon, lat, radiusDeg, spin, color, opacity = 0.9, width = 0.004, fill = 0}) => {
  const c = lonLatDir(lon, lat);
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const up = Math.abs(c.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const a = new THREE.Vector3().crossVectors(c, up).normalize();
    const b = new THREE.Vector3().crossVectors(c, a).normalize();
    const rr = (radiusDeg * Math.PI) / 180;
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      pts.push(c.clone().multiplyScalar(Math.cos(rr)).add(a.clone().multiplyScalar(Math.sin(rr) * Math.cos(t))).add(b.clone().multiplyScalar(Math.sin(rr) * Math.sin(t))).multiplyScalar(1.008));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, width, 6, true);
  }, [lon, lat, radiusDeg, width]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  void fill;
  return (
    <group rotation={[0, spin, 0]}>
      <mesh geometry={geo}>
        <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

// ---------- 球面上のうすい面（流氷の帯など） ----------
export const SurfacePatch: React.FC<{lon0: number; lon1: number; lat0: number; lat1: number; spin: number; color: string; opacity: number; seed?: number}> = ({lon0, lon1, lat0, lat1, spin, color, opacity}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1.004, 64, 32, ((lon0 + 180) / 360) * Math.PI * 2 - Math.PI / 2 + Math.PI / 2, ((lon1 - lon0) / 360) * Math.PI * 2, ((90 - lat1) / 180) * Math.PI, ((lat1 - lat0) / 180) * Math.PI);
    return g;
  }, [lon0, lon1, lat0, lat1]);
  const alpha = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const img = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const ex = Math.min(x, 255 - x) / 60, ey = Math.min(y, 255 - y) / 40;
        const edge = Math.min(1, Math.min(ex, ey));
        const n = 0.7 + 0.3 * Math.sin(x * 0.045 + Math.sin(y * 0.03) * 2) * Math.sin(y * 0.06 + Math.sin(x * 0.025) * 2);
        const v = Math.max(0, Math.min(1, edge * n)) * 255;
        const i = (y * 256 + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <group rotation={[0, spin, 0]}>
      <mesh geometry={geo}>
        <meshBasicMaterial color={color} alphaMap={alpha} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export {PLACES, surf, spinToFace, interpolate, clamp};
