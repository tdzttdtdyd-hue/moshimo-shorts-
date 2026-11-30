import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey, sampleCam} from '../lib/CameraRig';
import {V3} from '../lib/anim';
import {project} from '../lib/project';
import {SpaceBackdrop, Stars} from '../three/Earth';
import {CutEarth, Glow} from '../dig/Fx';
import {EarthLook, JAPAN, lonLatDir, RealEarth} from './RealEarth';
import {Hud, HudBar, Vignette} from './Ui';

export const W = 1920, H = 1080;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (t: number) => t;
const sm = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const proj = (keys: CamKey[], f: number, p: V3) => project(keys, f, p, W, H);
// 自転：1日（24時間）を、見やすい速さに縮めて回す
const SPIN0 = 2.5;

const Space: React.FC<{keys: CamKey[]; shakes?: {from: number; dur: number; amp: number}[]; children: React.ReactNode; bg?: string}> = ({keys, shakes, children, bg = '#000'}) => (
  <Stage bg={bg} shadows={false} width={W} height={H}>
    <CameraRig keys={keys} shakes={shakes} />
    <SpaceBackdrop radius={300} />
    <Stars radius={280} count={2200} />
    {children}
  </Stage>
);

// ---------- 宇宙から見た地球（いろいろな場面で使う） ----------
export const EarthShot: React.FC<{d: number; keys: (d: number) => CamKey[]; look: (f: number, d: number) => EarthLook; overlay?: (f: number, keys: CamKey[]) => React.ReactNode; dim?: number}> = ({d, keys, look, overlay, dim = 0.35}) => {
  const f = useCurrentFrame();
  const k = keys(d);
  return (
    <AbsoluteFill>
      <Space keys={k}>
        <RealEarth {...look(f, d)} />
      </Space>
      {overlay?.(f, k)}
      <Vignette strength={dim} />
    </AbsoluteFill>
  );
};

// ---------- 自転が止まる瞬間：回っていた地球が急停止 → 衝撃の輪、大気は東へ流れ続ける ----------
export const StopShot: React.FC<{d: number; stopAt: number}> = ({d, stopAt}) => {
  const f = useCurrentFrame();
  const before = Math.min(f, stopAt);
  const spin = SPIN0 + before * 0.012;
  const t = f - stopAt;
  const keys: CamKey[] = [
    {f: 0, pos: [0, 0.35, 3.6], look: [0, 0, 0], fov: 40},
    {f: d, pos: [0.3, 0.3, 2.9], look: [0, 0, 0], fov: 40, ease: LIN},
  ];
  // 大気の流れ：止まったあとも、地表の上を東（自転の向き）へ流れ続ける筋
  const streaks = Array.from({length: 70}).map((_, i) => {
    const lat = ((i * 37) % 140) - 70;
    const lon0 = (i * 53) % 360;
    return {lat, lon0, len: 10 + (i % 5) * 4};
  });
  return (
    <AbsoluteFill>
      <Space keys={keys} shakes={[{from: stopAt, dur: 18, amp: 0.02}]}>
        <RealEarth sun={[1, 0.25, 0.8]} spin={spin} cloudShift={t > 0 ? -t * 0.0016 : 0} />
        {t > 0 && (
          <group rotation={[0, 0, 0.41]}>
            <group rotation={[0, spin, 0]}>
              {streaks.map((s, i) => {
                const lon = s.lon0 + t * 0.35;
                const pts = Array.from({length: 8}).map((_, j) => lonLatDir(lon - (j * s.len) / 8, s.lat).multiplyScalar(1.03));
                const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0035, 5, false);
                return (
                  <mesh key={i} geometry={g}>
                    <meshBasicMaterial color="#bfe8ff" transparent opacity={Math.min(0.75, t / 20)} toneMapped={false} />
                  </mesh>
                );
              })}
            </group>
          </group>
        )}
        {t >= 0 && t < 40 && (
          <mesh scale={1.05 + t * 0.04}>
            <ringGeometry args={[1, 1.03, 96]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={Math.max(0, 0.7 - t / 40)} side={THREE.DoubleSide} />
          </mesh>
        )}
      </Space>
      <AbsoluteFill style={{background: '#fff', opacity: interpolate(t, [0, 2, 14], [0, 0.55, 0], clamp)}} />
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 赤道と日本の速さ：赤道の線、日本の緯線、速さの表示 ----------
export const SpeedShot: React.FC<{d: number; mode: 'equator' | 'japan' | 'plane'}> = ({d, mode}) => {
  const f = useCurrentFrame();
  const spin = (mode === 'equator' ? 3.9 : 2.15) + f * 0.0016;
  const keys: CamKey[] = [
    {f: 0, pos: [0.0, 0.55, 3.0], look: [0, 0.05, 0], fov: 40},
    {f: d, pos: [0.25, 0.6, 2.6], look: [0, 0.1, 0], fov: 40, ease: LIN},
  ];
  const lat = mode === 'equator' ? 0 : JAPAN.lat;
  const latR = (lat * Math.PI) / 180;
  // 画面上の日本の位置（自転と傾きを反映）
  const jp = lonLatDir(JAPAN.lon, JAPAN.lat).applyEuler(new THREE.Euler(0, spin, 0)).applyEuler(new THREE.Euler(0, 0, 0.41));
  const jpS = proj(keys, f, [jp.x, jp.y, jp.z]);
  const label = mode === 'equator' ? {tag: '赤道', text: '時速 約1,670km'} : {tag: '日本', text: '時速 約1,360km'};
  return (
    <AbsoluteFill>
      <Space keys={keys}>
        <RealEarth sun={[0.9, 0.35, 1.0]} spin={spin}>
          <mesh position={[0, Math.sin(latR) * 1.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[Math.cos(latR) * 1.004, 0.004, 8, 200]} />
            <meshBasicMaterial color={mode === 'equator' ? '#ffcf5a' : '#ff7a5a'} toneMapped={false} />
          </mesh>
          {mode !== 'equator' && (
            <mesh position={lonLatDir(JAPAN.lon, JAPAN.lat).multiplyScalar(1.01)}>
              <sphereGeometry args={[0.018, 16, 12]} />
              <meshBasicMaterial color="#ff5a3a" toneMapped={false} />
            </mesh>
          )}
        </RealEarth>
        {mode !== 'equator' && <Glow p={[jp.x * 1.02, jp.y * 1.02, jp.z * 1.02]} size={0.18} opacity={0.6 + 0.3 * Math.sin(f * 0.2)} color="#ff7a5a" />}
      </Space>
      {mode !== 'plane' ? (
        <Hud x={mode === 'equator' ? 1290 : jpS.x + 60} y={mode === 'equator' ? 520 : jpS.y - 120} tag={label.tag} text={label.text} k={interpolate(f, [10, 24], [0, 1], clamp)} />
      ) : (
        <div style={{position: 'absolute', left: 1180, top: 300, width: 620}}>
          <HudBar label="旅客機（巡航）" value={900} max={1500} k={sm((f - 8) / 30)} color="#8fd0ff" />
          <HudBar label="日本の自転の速さ" value={1360} max={1500} k={sm((f - 30) / 40)} color="#ff7a5a" />
        </div>
      )}
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 嵐におおわれる地球（雲が厚くなり、稲妻が光る） ----------
export const StormShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const storm = sm(f / 60);
  const keys: CamKey[] = [
    {f: 0, pos: [-0.4, 0.4, 3.2], look: [0, 0, 0], fov: 40},
    {f: d, pos: [0.2, 0.2, 2.5], look: [0, 0, 0], fov: 40, ease: LIN},
  ];
  const bolts = [14, 41, 77, 103, 139, 170, 199].map((a, i) => ({a, dir: lonLatDir(((i * 71) % 360) - 180, ((i * 29) % 100) - 50)}));
  return (
    <AbsoluteFill>
      <Space keys={keys}>
        <RealEarth sun={[1, 0.2, 0.9]} spin={2.9} storm={storm * 1.2} cloudShift={-f * 0.0012} dim={1 - storm * 0.25} />
        {bolts.map((b, i) => {
          const t = (f - b.a) % 60;
          const o = t >= 0 && t < 6 ? (6 - t) / 6 : 0;
          if (o <= 0) return null;
          const p = b.dir.clone().applyEuler(new THREE.Euler(0, 2.9, 0)).applyEuler(new THREE.Euler(0, 0, 0.41)).multiplyScalar(1.02);
          return <Glow key={i} p={[p.x, p.y, p.z]} size={0.35} opacity={o} color="#cfe0ff" depthTest />;
        })}
      </Space>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ---------- 地球の形：赤道がふくらんだ形（大げさに）→ ゆっくり丸く ----------
export const OblateShot: React.FC<{d: number; from: number; to: number; arrows?: boolean}> = ({d, from, to, arrows = true}) => {
  const f = useCurrentFrame();
  const ob = interpolate(f, [20, d - 20], [from, to], clamp);
  const keys: CamKey[] = [
    {f: 0, pos: [0, 0, 3.4], look: [0, 0, 0], fov: 40},
    {f: d, pos: [0, 0.1, 3.1], look: [0, 0, 0], fov: 40, ease: LIN},
  ];
  // 本当の球（くらべるための点線の円）
  const circle = Array.from({length: 129}).map((_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI * 2), Math.sin((i / 128) * Math.PI * 2), 0).multiplyScalar(1.0));
  const cg = new THREE.BufferGeometry().setFromPoints(circle);
  return (
    <AbsoluteFill>
      <Space keys={keys}>
        <RealEarth sun={[0.6, 0.3, 1.0]} spin={3.4 + f * 0.002} tilt={0} oblate={ob} />
        <primitive object={new THREE.LineLoop(cg, new THREE.LineDashedMaterial({color: '#ffffff', dashSize: 0.04, gapSize: 0.03, transparent: true, opacity: 0.7}))} onUpdate={(o: THREE.Line) => o.computeLineDistances()} position={[0, 0, 1.2]} scale={0.72} />
        {arrows &&
          [-1, 1].map((s) => (
            <group key={s} position={[s * (1.0 + ob * 0.5) * 1.12, 0, 0]} rotation={[0, 0, (s * -Math.PI) / 2]}>
              <mesh position={[0, 0.06, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.12, 8]} />
                <meshBasicMaterial color="#ffcf5a" toneMapped={false} />
              </mesh>
              <mesh position={[0, 0.15, 0]}>
                <coneGeometry args={[0.035, 0.07, 12]} />
                <meshBasicMaterial color="#ffcf5a" toneMapped={false} />
              </mesh>
            </group>
          ))}
      </Space>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 公転の図：太陽のまわりを、向きを変えずに回る地球 ----------
export const OrbitShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const a = 0.4 + (f / d) * Math.PI * 2 * 0.95; // ほぼ1周
  const R = 6;
  const ep: V3 = [Math.cos(a) * R, 0, Math.sin(a) * R];
  const keys: CamKey[] = [
    {f: 0, pos: [0, 7.5, 10.5], look: [0, -1.4, 0], fov: 52},
    {f: d, pos: [1.0, 7.2, 10.0], look: [0, -1.4, 0], fov: 52, ease: LIN},
  ];
  // 地球から見た太陽の向き
  const sun: V3 = [-ep[0], 0.0, -ep[2]];
  const orbit = Array.from({length: 129}).map((_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI * 2) * R, 0, Math.sin((i / 128) * Math.PI * 2) * R));
  const og = new THREE.BufferGeometry().setFromPoints(orbit);
  const month = Math.floor(((a / (Math.PI * 2)) * 12) % 12) + 1;
  // 地球の固定した向きで、ある地点（印）が昼か夜か
  const mark = new THREE.Vector3(1, 0, 0);
  const dayAtMark = mark.dot(new THREE.Vector3(...sun).normalize()) > 0;
  const es = proj(keys, f, [ep[0], 1.0, ep[2]]);
  return (
    <AbsoluteFill>
      <Space keys={keys}>
        <ambientLight intensity={0.1} />
        <mesh>
          <sphereGeometry args={[0.9, 48, 32]} />
          <meshBasicMaterial color="#fff2c0" toneMapped={false} />
        </mesh>
        <Glow p={[0, 0, 0]} size={5} opacity={0.9} color="#ffd890" />
        <primitive object={new THREE.Line(og, new THREE.LineBasicMaterial({color: '#7f9fd0', transparent: true, opacity: 0.6}))} />
        <RealEarth radius={0.75} position={ep} sun={sun} spin={0} tilt={0} clouds={false} />
        {/* ある地点の印（地球に固定） */}
        <mesh position={[ep[0] + 0.77, ep[1], ep[2]]}>
          <sphereGeometry args={[0.09, 16, 12]} />
          <meshBasicMaterial color={dayAtMark ? '#ffcf5a' : '#5a7aff'} toneMapped={false} />
        </mesh>
      </Space>
      <Hud x={es.x + 70} y={es.y - 40} tag={`${month}か月目`} text={dayAtMark ? 'この地点は 昼' : 'この地点は 夜'} k={1} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};

// ---------- 地球の中心の核は、まだ熱く活動している（断面） ----------
export const CoreShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [96, 62, 142], look: [4, -2, 0], fov: 34},
    {f: d, pos: [70, 46, 110], look: [3, -2, 0], fov: 34, ease: LIN},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#000" shadows={false} width={W} height={H}>
        <CameraRig keys={keys} />
        <SpaceBackdrop radius={400} />
        <Stars radius={380} count={1800} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[120, 80, 140]} intensity={2.4} color="#fff4e0" />
        <CutEarth R={40} f={f} glow={1.2} />
      </Stage>
      <Vignette strength={0.35} />
    </AbsoluteFill>
  );
};

// 地球の上で回り続ける、ある地点の位置（自転をふくめる）
export const surfacePoint = (lon: number, lat: number, spin: number, tilt = 0.41, r = 1): V3 => {
  const v = lonLatDir(lon, lat).applyEuler(new THREE.Euler(0, spin, 0)).applyEuler(new THREE.Euler(0, 0, tilt)).multiplyScalar(r);
  return [v.x, v.y, v.z];
};
export {sampleCam};
