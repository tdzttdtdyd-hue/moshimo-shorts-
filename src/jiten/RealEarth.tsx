import React, {useMemo} from 'react';
import * as THREE from 'three';
import {continueRender, delayRender, staticFile} from 'remotion';
import {V3} from '../lib/anim';

// ---------- 画像の読み込み：3D を描く前に、全部読み終えておく ----------
export const TEX_FILES = ['tex/earth/day.jpg', 'tex/earth/night.jpg', 'tex/earth/water.png', 'tex/earth/clouds_g.png'];
const cache: Record<string, THREE.Texture> = {};
const NON_SRGB = new Set(['tex/earth/water.png', 'tex/earth/clouds_g.png']);
let loading: Promise<void> | null = null;
const loadAll = () => {
  if (loading) return loading;
  loading = Promise.all(
    TEX_FILES.map(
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
// 動画の一番外側に置く：読み終わるまで書き出しを待つ
export const PreloadEarth: React.FC = () => {
  const [h] = React.useState(() => delayRender('earth textures'));
  React.useEffect(() => {
    loadAll().then(() => continueRender(h));
  }, [h]);
  return null;
};
export const useTex = (file: string, _srgb = true) => cache[file] ?? new THREE.Texture();

// 経度・緯度 → 球の上の向き（three の球の UV と同じ並び）
export const lonLatDir = (lon: number, lat: number): THREE.Vector3 => {
  const phi = ((lon + 180) / 360) * Math.PI * 2;
  const c = Math.cos((lat * Math.PI) / 180);
  return new THREE.Vector3(-Math.cos(phi) * c, Math.sin((lat * Math.PI) / 180), Math.sin(phi) * c);
};
export const JAPAN = {lon: 139.7, lat: 35.7};

const VS = `
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `
uniform sampler2D uDay; uniform sampler2D uNight; uniform sampler2D uWater;
uniform vec3 uSun; uniform float uHeat; uniform float uIce; uniform float uRing; uniform float uNightK; uniform float uDim;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN);
  vec3 l = normalize(uSun);
  float d = dot(n, l);
  vec3 day = texture2D(uDay, vUv).rgb;
  vec3 night = texture2D(uNight, vUv).rgb;
  float water = texture2D(uWater, vUv).r;
  // 灼熱の昼側（茶色くかわく）・凍った夜側（白く凍る）
  vec3 scorched = mix(day, vec3(0.72, 0.52, 0.34) * (0.7 + 0.3 * dot(day, vec3(0.33))), 0.65);
  day = mix(day, scorched, uHeat * smoothstep(0.0, 0.6, d));
  float k = smoothstep(-0.12, 0.22, d);
  vec3 lit = day * (0.012 + max(d, 0.0) * 1.15);
  // 海の照り返し
  vec3 v = normalize(cameraPosition - vW);
  vec3 h = normalize(l + v);
  float sp = pow(max(dot(n, h), 0.0), 140.0) * water * 0.55;
  lit += vec3(1.0, 0.92, 0.78) * sp * k;
  // 夜：街明かり
  vec3 nightCol = night * vec3(1.0, 0.82, 0.55) * 1.5 * uNightK;
  vec3 ice = vec3(0.78, 0.86, 0.95) * 0.16;
  nightCol = mix(nightCol, ice + night * 0.1, uIce * smoothstep(0.1, -0.5, d));
  vec3 col = mix(nightCol, lit, k);
  // 昼と夜の境目のオレンジ
  col += vec3(1.0, 0.45, 0.15) * 0.018 * max(0.0, 1.0 - abs(d) * 12.0);
  // 生きられる帯（昼と夜の境目）
  col += vec3(0.2, 1.0, 0.45) * uRing * smoothstep(0.12, 0.0, abs(d)) * 0.6;
  gl_FragColor = vec4(col * uDim, 1.0);
  #include <colorspace_fragment>
}`;
const CLOUD_FS = `
uniform sampler2D uClouds; uniform vec3 uSun; uniform float uBoost; uniform float uShift;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec2 uv = vec2(vUv.x + uShift, vUv.y);
  float a = texture2D(uClouds, uv).r;
  a = clamp(a * (1.0 + uBoost), 0.0, 1.0);
  a = max(a, uBoost * 0.55 * texture2D(uClouds, uv * vec2(2.0, 1.6) + 0.37).r);
  float d = dot(normalize(vN), normalize(uSun));
  float lit = smoothstep(-0.15, 0.25, d) * (0.15 + 0.95 * max(d, 0.0)) + 0.02;
  vec3 c = mix(vec3(1.0), vec3(0.55, 0.58, 0.64), uBoost * 0.6) * lit;
  gl_FragColor = vec4(c, a * 0.95);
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

export type EarthLook = {
  sun: V3; // 太陽の方向（ワールド）
  spin: number; // 自転の角度（ラジアン）
  tilt?: number;
  heat?: number;
  ice?: number;
  ring?: number;
  storm?: number; // 雲が多く暗い嵐
  cloudShift?: number; // 雲だけ流す
  oblate?: number; // 赤道のふくらみ（大げさに）
  nightK?: number; // 街明かりの強さ
  dim?: number;
};
export const RealEarth: React.FC<EarthLook & {radius?: number; position?: V3; clouds?: boolean; children?: React.ReactNode}> = ({
  radius = 1,
  position = [0, 0, 0],
  sun,
  spin,
  tilt = 0.41,
  heat = 0,
  ice = 0,
  ring = 0,
  storm = 0,
  cloudShift = 0,
  oblate = 0,
  nightK = 1,
  dim = 1,
  clouds = true,
  children,
}) => {
  const day = useTex('tex/earth/day.jpg');
  const night = useTex('tex/earth/night.jpg');
  const water = useTex('tex/earth/water.png', false);
  const cl = useTex('tex/earth/clouds_g.png', false);
  const mats = useMemo(() => {
    const surf = new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: FS, uniforms: {uDay: {value: day}, uNight: {value: night}, uWater: {value: water}, uSun: {value: new THREE.Vector3()}, uHeat: {value: 0}, uIce: {value: 0}, uRing: {value: 0}, uNightK: {value: 1}, uDim: {value: 1}}});
    const cloud = new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: CLOUD_FS, uniforms: {uClouds: {value: cl}, uSun: {value: new THREE.Vector3()}, uBoost: {value: 0}, uShift: {value: 0}}, transparent: true, depthWrite: false});
    const atm = new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: ATM_FS, uniforms: {uSun: {value: new THREE.Vector3()}, uStr: {value: 1.2}}, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide});
    const halo = new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: HALO_FS, uniforms: {uSun: {value: new THREE.Vector3()}, uStr: {value: 0.9}}, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide});
    return {surf, cloud, atm, halo};
  }, [day, night, water, cl]);
  const s = new THREE.Vector3(...sun).normalize();
  mats.surf.uniforms.uSun.value.copy(s);
  mats.surf.uniforms.uHeat.value = heat;
  mats.surf.uniforms.uIce.value = ice;
  mats.surf.uniforms.uRing.value = ring;
  mats.surf.uniforms.uNightK.value = nightK;
  mats.surf.uniforms.uDim.value = dim;
  mats.cloud.uniforms.uSun.value.copy(s);
  mats.cloud.uniforms.uBoost.value = storm;
  mats.cloud.uniforms.uShift.value = cloudShift;
  mats.atm.uniforms.uSun.value.copy(s);
  mats.halo.uniforms.uSun.value.copy(s);
  const sy = 1 - oblate;
  const sxz = 1 + oblate * 0.5;
  return (
    <group position={position} scale={[radius * sxz, radius * sy, radius * sxz]}>
      <group rotation={[0, 0, tilt]}>
        <group rotation={[0, spin, 0]}>
          <mesh material={mats.surf}>
            <sphereGeometry args={[1, 128, 96]} />
          </mesh>
          {clouds && (
            <mesh material={mats.cloud} scale={1.008}>
              <sphereGeometry args={[1, 128, 96]} />
            </mesh>
          )}
          {children}
        </group>
      </group>
      <mesh material={mats.atm} scale={1.025}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
      <mesh material={mats.halo} scale={1.1}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
    </group>
  );
};
