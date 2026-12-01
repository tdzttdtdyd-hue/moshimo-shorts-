import React, {useMemo} from 'react';
import * as THREE from 'three';
import {continueRender, delayRender, staticFile} from 'remotion';
import {V3} from '../lib/anim';

// ---------- 画像の読み込み：3D を描く前に全部読み終えておく ----------
const FILES = ['tex/earth/day.jpg', 'tex/earth/night.jpg', 'tex/earth/water.png', 'tex/earth/clouds_g.png', 'tex/earth/day_nohk.jpg', 'tex/earth/night_nohk.jpg', 'tex/earth/water_nohk.png', 'tex/earth/hk_mask.png', 'tex/earth/day_nooki.jpg', 'tex/earth/night_nooki.jpg', 'tex/earth/water_nooki.png', 'tex/earth/oki_mask.png', 'tex/earth/day_notk.jpg', 'tex/earth/night_notk.jpg', 'tex/earth/water_notk.png', 'tex/earth/tk_mask.png'];
const NON_SRGB = new Set(['tex/earth/water.png', 'tex/earth/clouds_g.png', 'tex/earth/water_nohk.png', 'tex/earth/hk_mask.png', 'tex/earth/water_nooki.png', 'tex/earth/oki_mask.png', 'tex/earth/water_notk.png', 'tex/earth/tk_mask.png']);
const cache: Record<string, THREE.Texture> = {};
let loading: Promise<void> | null = null;
const loadAll = () => {
  if (loading) return loading;
  loading = Promise.all(
    FILES.map(
      (file) =>
        new Promise<void>((res) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const t = new THREE.Texture(img);
            if (!NON_SRGB.has(file)) t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = 8;
            t.needsUpdate = true;
            cache[file] = t;
            res();
          };
          img.onerror = () => res();
          img.src = staticFile(file);
        }),
    ),
  ).then(() => undefined);
  return loading;
};
export const PreloadHk: React.FC = () => {
  const [h] = React.useState(() => delayRender('hokkaido textures'));
  React.useEffect(() => {
    loadAll().then(() => continueRender(h));
  }, [h]);
  return null;
};
const tex = (f: string) => cache['tex/earth/' + f] ?? new THREE.Texture();

// 経度・緯度 → 球の上の向き（three の球の UV と同じ並び）
export const lonLatDir = (lon: number, lat: number): THREE.Vector3 => {
  const phi = ((lon + 180) / 360) * Math.PI * 2;
  const c = Math.cos((lat * Math.PI) / 180);
  return new THREE.Vector3(-Math.cos(phi) * c, Math.sin((lat * Math.PI) / 180), Math.sin(phi) * c);
};
// その経度を正面（+z）に向ける自転角
export const spinToFace = (lon: number) => {
  const d = lonLatDir(lon, 0);
  return -Math.atan2(d.x, d.z);
};
// 自転角をかけたあとの、球の上の点（ワールド座標）
export const surf = (lon: number, lat: number, spin: number, r = 1): V3 => {
  const v = lonLatDir(lon, lat).applyEuler(new THREE.Euler(0, spin, 0)).multiplyScalar(r);
  return [v.x, v.y, v.z];
};
export const PLACES = {
  hokkaido: {lon: 142.8, lat: 43.4},
  sapporo: {lon: 141.35, lat: 43.06},
  hakodate: {lon: 140.73, lat: 41.77},
  asahikawa: {lon: 142.36, lat: 43.77},
  kushiro: {lon: 144.38, lat: 42.98},
  shiretoko: {lon: 145.1, lat: 44.1},
  otaru: {lon: 141.0, lat: 43.19},
  aomori: {lon: 140.74, lat: 40.82},
  tokyo: {lon: 139.69, lat: 35.69},
  sakhalin: {lon: 142.8, lat: 47.5},
  soya: {lon: 141.94, lat: 45.75},
  kuril: {lon: 148.5, lat: 45.3},
  okhotsk: {lon: 146.5, lat: 48.0},
};

const VS = `
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `
uniform sampler2D uDay; uniform sampler2D uNight; uniform sampler2D uWater;
uniform sampler2D uDay2; uniform sampler2D uNight2; uniform sampler2D uWater2; uniform sampler2D uMask;
uniform vec3 uSun; uniform float uNightK; uniform float uDim; uniform float uGone; uniform float uFlash; uniform float uIce; uniform float uTime;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 n = normalize(vN);
  vec3 l = normalize(uSun);
  float d = dot(n, l);
  float m = texture2D(uMask, vUv).r;
  // 消え方：細かいノイズにそって、ばらばらに海へ変わる
  float nz = vnoise(vUv * vec2(2600.0, 1300.0)) * 0.6 + vnoise(vUv * vec2(700.0, 350.0)) * 0.4;
  float gone = clamp((uGone * 1.25 - nz) * 7.0, 0.0, 1.0);
  float edge = m * (1.0 - abs(gone * 2.0 - 1.0)) * step(0.001, uGone) * step(uGone, 0.999);
  vec3 day = mix(texture2D(uDay, vUv).rgb, texture2D(uDay2, vUv).rgb, gone);
  vec3 night = mix(texture2D(uNight, vUv).rgb, texture2D(uNight2, vUv).rgb, gone);
  float water = mix(texture2D(uWater, vUv).r, texture2D(uWater2, vUv).r, gone);
  float k = smoothstep(-0.12, 0.22, d);
  vec3 lit = day * (0.02 + max(d, 0.0) * 1.15);
  vec3 v = normalize(cameraPosition - vW);
  vec3 h = normalize(l + v);
  float sp = pow(max(dot(n, h), 0.0), 260.0) * water * 0.22;
  lit += vec3(1.0, 0.92, 0.78) * sp * k;
  vec3 nightCol = night * vec3(1.0, 0.82, 0.55) * 1.5 * uNightK;
  vec3 col = mix(nightCol, lit, k);
  col += vec3(1.0, 0.45, 0.15) * 0.018 * max(0.0, 1.0 - abs(d) * 12.0);
  // 赤く点滅（北海道だけ）
  col = mix(col, vec3(1.0, 0.18, 0.12), m * uFlash * (1.0 - gone) * 0.75);
  // 消えていくふちの光
  col += vec3(1.0, 0.75, 0.4) * edge * 1.6;
  // 流氷（オホーツク海の白い帯）
  gl_FragColor = vec4(col * uDim, 1.0);
  #include <colorspace_fragment>
}`;
const CLOUD_FS = `
uniform sampler2D uClouds; uniform vec3 uSun; uniform float uShift; uniform float uAmt;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec2 uv = vec2(vUv.x + uShift, vUv.y);
  float a = texture2D(uClouds, uv).r * uAmt;
  float d = dot(normalize(vN), normalize(uSun));
  float lit = smoothstep(-0.15, 0.25, d) * (0.15 + 0.95 * max(d, 0.0)) + 0.02;
  gl_FragColor = vec4(vec3(1.0) * lit, a * 0.9);
  #include <colorspace_fragment>
}`;
const HALO_FS = `
uniform vec3 uSun; uniform float uStr;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float f = pow(max(0.0, 0.55 + dot(n, v) * 1.0), 4.0);
  float lit = smoothstep(-0.4, 0.4, dot(n, normalize(uSun)));
  gl_FragColor = vec4(vec3(0.3, 0.55, 1.0) * f * lit * uStr, f * lit * uStr);
}`;
const ATM_FS = `
uniform vec3 uSun; uniform float uStr;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  float d = dot(n, normalize(uSun));
  float lit = smoothstep(-0.35, 0.35, d);
  vec3 c = mix(vec3(1.0, 0.45, 0.2), vec3(0.35, 0.62, 1.0), smoothstep(-0.1, 0.4, d));
  gl_FragColor = vec4(c * rim * lit * uStr, rim * lit * uStr);
}`;

export type HkLook = {sun: V3; spin: number; gone?: number; flash?: number; nightK?: number; dim?: number; cloudShift?: number; clouds?: number; set?: 'hk' | 'oki' | 'tk'};
// 地球（傾きなし：北が真上）。gone=1 で北海道が消えた地球
export const HkEarth: React.FC<HkLook & {children?: React.ReactNode}> = ({sun, spin, gone = 0, flash = 0, nightK = 1, dim = 1, cloudShift = 0, clouds = 1, set = 'hk', children}) => {
  const sx = {hk: 'nohk', oki: 'nooki', tk: 'notk'}[set];
  const ready = FILES.every((f) => !!cache[f]);
  const mats = useMemo(() => {
    const surfM = new THREE.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: FS,
      uniforms: {
        uDay: {value: tex('day.jpg')},
        uNight: {value: tex('night.jpg')},
        uWater: {value: tex('water.png')},
        uDay2: {value: tex(`day_${sx}.jpg`)},
        uNight2: {value: tex(`night_${sx}.jpg`)},
        uWater2: {value: tex(`water_${sx}.png`)},
        uMask: {value: tex({hk: 'hk_mask.png', oki: 'oki_mask.png', tk: 'tk_mask.png'}[set])},
        uSun: {value: new THREE.Vector3()},
        uNightK: {value: 1},
        uDim: {value: 1},
        uGone: {value: 0},
        uFlash: {value: 0},
        uIce: {value: 0},
        uTime: {value: 0},
      },
    });
    const cloud = new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: CLOUD_FS, uniforms: {uClouds: {value: tex('clouds_g.png')}, uSun: {value: new THREE.Vector3()}, uShift: {value: 0}, uAmt: {value: 1}}, transparent: true, depthWrite: false});
    const atm = new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: ATM_FS, uniforms: {uSun: {value: new THREE.Vector3()}, uStr: {value: 1.2}}, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
    const halo = new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: HALO_FS, uniforms: {uSun: {value: new THREE.Vector3()}, uStr: {value: 0.9}}, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide});
    return {surfM, cloud, atm, halo};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, set]);
  const s = new THREE.Vector3(...sun).normalize();
  const u = mats.surfM.uniforms;
  u.uSun.value.copy(s);
  u.uNightK.value = nightK;
  u.uDim.value = dim;
  u.uGone.value = gone;
  u.uFlash.value = flash;
  mats.cloud.uniforms.uSun.value.copy(s);
  mats.cloud.uniforms.uShift.value = cloudShift;
  mats.cloud.uniforms.uAmt.value = clouds;
  mats.atm.uniforms.uSun.value.copy(s);
  mats.halo.uniforms.uSun.value.copy(s);
  return (
    <group>
      <group rotation={[0, spin, 0]}>
        <mesh material={mats.surfM}>
          <sphereGeometry args={[1, 256, 192]} />
        </mesh>
        {clouds > 0.01 && (
          <mesh material={mats.cloud} scale={1.006}>
            <sphereGeometry args={[1, 192, 128]} />
          </mesh>
        )}
        {children}
      </group>
      <mesh material={mats.atm} scale={1.02}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
      <mesh material={mats.halo} scale={1.08}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
    </group>
  );
};
