import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {mulberry32} from '../lib/rand';

// 鳴門の渦潮：海峡が消えて潮の流れがなくなり、渦がゆっくりほどけていく。
// 奥に大鳴門橋（淡路島側だけが残り、四国側は途切れている）。観潮船が渦のまわりを回る。
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

const VORT = [
  {x: 0, z: 0, R: 26, dir: 1},
  {x: -46, z: -22, R: 12, dir: -1},
  {x: 38, z: -30, R: 10, dir: 1},
];

const VS = /* glsl */ `
uniform float uT; uniform float uS;
uniform vec4 uV[3];
varying vec3 vW; varying float vFoam; varying vec3 vN;
float swirlH(vec2 p){
  float h = 0.0;
  for(int i=0;i<3;i++){
    vec2 d = p - uV[i].xy; float r = length(d); float R = uV[i].z;
    h -= uS * R * 0.32 * exp(-r*r/(R*R*0.35));
  }
  h += sin(p.x*0.09 + uT*0.05)*0.35 + sin(p.y*0.12 - uT*0.04 + p.x*0.03)*0.3 + sin((p.x+p.y)*0.21 + uT*0.08)*0.12;
  return h;
}
void main(){
  vec3 p = position;
  float h = swirlH(p.xz);
  float e = 0.6;
  vec3 n = normalize(vec3(swirlH(p.xz - vec2(e,0.0)) - swirlH(p.xz + vec2(e,0.0)), 2.0*e, swirlH(p.xz - vec2(0.0,e)) - swirlH(p.xz + vec2(0.0,e))));
  p.y += h;
  vN = n;
  vec4 w = modelMatrix * vec4(p,1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */ `
uniform float uT; uniform float uS;
uniform vec4 uV[3];
varying vec3 vW; varying vec3 vN;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 p = vW.xz;
  float foam = 0.0;
  // 渦：らせん状の白い筋
  for(int i=0;i<3;i++){
    vec2 d = p - uV[i].xy; float r = length(d); float R = uV[i].z;
    float a = atan(d.y, d.x);
    float tw = uS * 5.0;
    float s = sin((a*uV[i].w + tw*log(r+1.0) - uT*0.09*uV[i].w*(0.4+uS)) * 5.0 + noise(p*0.15)*2.0);
    float band = smoothstep(0.55, 0.95, s) * exp(-pow(r/(R*1.25),2.0)) * smoothstep(0.0, R*0.12, r);
    foam += band * (0.35 + 0.65*uS);
    // ほどけたあとの白い泡の名残
    foam += (1.0-uS) * 0.35 * smoothstep(0.6, 0.9, noise(p*0.3 + uT*0.01)) * exp(-pow(r/(R*2.2),2.0));
  }
  // 速い潮の流れの白波（海峡の流れ）
  foam += uS * 0.25 * smoothstep(0.72, 0.95, noise(vec2(p.x*0.12 - uT*0.15, p.y*0.5)));
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 deep = vec3(0.06, 0.26, 0.32);
  vec3 shallow = vec3(0.16, 0.46, 0.50);
  vec3 col = mix(deep, shallow, 0.5 + 0.5*n.y*0.0 + 0.25*noise(p*0.05));
  vec3 sky = vec3(0.72, 0.84, 0.94);
  col = mix(col, sky, fr*0.65);
  vec3 L = normalize(vec3(0.4, 0.7, 0.5));
  vec3 H = normalize(L + v);
  col += vec3(1.0,0.96,0.86) * pow(max(dot(n,H),0.0), 120.0) * 0.9;
  col = mix(col, vec3(0.94,0.97,0.98), clamp(foam, 0.0, 0.92));
  float dist = length(vW - cameraPosition);
  col = mix(col, vec3(0.82,0.88,0.92), smoothstep(160.0, 520.0, dist));
  gl_FragColor = vec4(col, 1.0);
}`;

const Water: React.FC<{f: number; s: number}> = ({f, s}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 700, 260, 200);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        uniforms: {uT: {value: 0}, uS: {value: 1}, uV: {value: VORT.map((v) => new THREE.Vector4(v.x, v.z, v.R, v.dir))}},
      }),
    [],
  );
  mat.uniforms.uT.value = f;
  mat.uniforms.uS.value = s;
  return <mesh geometry={geo} material={mat} />;
};

// 大鳴門橋：白い主塔のつり橋。淡路島側（左奥）だけが残り、四国側は途中で切れて海へたれ下がる
const BRIDGE = '#e8ecea';
const Bridge: React.FC = () => {
  const T = 60, DECK = 9, TOP = 30, SAG = 12, END = 18;
  const cy = (x: number) => (Math.abs(x) <= T ? SAG + (TOP - SAG) * Math.pow(Math.abs(x) / T, 2) : TOP - ((Math.abs(x) - T) / 40) * (TOP - DECK));
  const cable = useMemo(() => {
    const mk = (z: number) => {
      const pts: THREE.Vector3[] = [];
      for (let x = -110; x <= END; x += 2) pts.push(new THREE.Vector3(x, cy(x), z));
      // 切れたケーブルが海へたれ下がる
      for (let i = 1; i <= 10; i++) pts.push(new THREE.Vector3(END + i * 1.2, cy(END) - i * i * 0.2, z));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.35, 6, false);
    };
    return [mk(-3), mk(3)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <group position={[-40, 0, -170]} rotation={[0, 0.18, 0]}>
      {/* 主塔（淡路島側だけ） */}
      {[-T].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-3.2, 3.2].map((z) => (
            <mesh key={z} position={[0, TOP / 2, z]}>
              <boxGeometry args={[1.8, TOP, 1.6]} />
              <meshStandardMaterial color={BRIDGE} roughness={0.5} />
            </mesh>
          ))}
          {[DECK - 1, 19, TOP - 0.5].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[1.4, 1.2, 8]} />
              <meshStandardMaterial color={BRIDGE} roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, -0.5, 0]}>
            <boxGeometry args={[7, 3, 12]} />
            <meshStandardMaterial color="#a8a49a" roughness={1} />
          </mesh>
        </group>
      ))}
      {cable.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#c8ccce" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      {/* 橋げた（途中で切れて、先が少し傾いている） */}
      <mesh position={[(-110 + END) / 2, DECK, 0]}>
        <boxGeometry args={[110 + END, 1.6, 7]} />
        <meshStandardMaterial color={BRIDGE} roughness={0.6} />
      </mesh>
      <mesh position={[END + 5, DECK - 3.2, 0]} rotation={[0.1, 0, -0.55]}>
        <boxGeometry args={[12, 1.6, 7]} />
        <meshStandardMaterial color={BRIDGE} roughness={0.6} />
      </mesh>
      {Array.from({length: 30}).map((_, i) => {
        const x = -108 + i * 4;
        if (x > END) return null;
        return [-3, 3].map((z) => (
          <mesh key={`${i}${z}`} position={[x, (cy(x) + DECK) / 2, z]}>
            <cylinderGeometry args={[0.08, 0.08, Math.max(0.1, cy(x) - DECK), 4]} />
            <meshStandardMaterial color="#9aa2a8" />
          </mesh>
        ));
      })}
      {/* 淡路島の山（左奥） */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[-150 - i * 40, -6, -30 - (i % 2) * 40]} scale={[60, 34 + i * 6, 46]}>
          <sphereGeometry args={[1, 24, 14]} />
          <meshStandardMaterial color={i % 2 ? '#3e6236' : '#4a6e3e'} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

// 観潮船（白い船体に青い帯、2 階のデッキ、乗客）
const Boat: React.FC<{f: number; s: number}> = ({f, s}) => {
  const a = f * 0.012 + 2.2;
  const R = 44 - (1 - s) * 6;
  const x = Math.cos(a) * R, z = Math.sin(a) * R * 0.8 + 6;
  const hull = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-5, -1.2);
    sh.lineTo(4, -1.2);
    sh.quadraticCurveTo(6.5, -1.0, 7, 0);
    sh.quadraticCurveTo(6.5, 1.0, 4, 1.2);
    sh.lineTo(-5, 1.2);
    sh.lineTo(-5, -1.2);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 1.6, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2});
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const people = useMemo(() => {
    const r = mulberry32(4);
    return Array.from({length: 10}).map(() => ({x: -3.5 + r() * 7, z: (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.3), c: ['#e84a3a', '#3a6ab8', '#f0d040', '#f4f4f4', '#2a2a2a'][Math.floor(r() * 5)]}));
  }, []);
  return (
    <group position={[x, 0.2 + Math.sin(f * 0.15) * 0.15, z]} rotation={[0, -a - Math.PI / 2 + Math.PI, Math.sin(f * 0.12) * 0.03]}>
      <mesh geometry={hull}>
        <meshPhysicalMaterial color="#f4f6f6" roughness={0.3} clearcoat={1} />
      </mesh>
      <mesh position={[0.5, 0.55, 0]}>
        <boxGeometry args={[11, 0.22, 2.42]} />
        <meshStandardMaterial color="#2a6ab8" />
      </mesh>
      <mesh position={[-0.5, 2.3, 0]}>
        <boxGeometry args={[6, 1.4, 2.0]} />
        <meshStandardMaterial color="#f0f2f2" roughness={0.4} />
      </mesh>
      <mesh position={[-0.5, 2.4, 0]}>
        <boxGeometry args={[6.02, 0.5, 2.02]} />
        <meshStandardMaterial color="#1e2a38" roughness={0.1} metalness={0.4} />
      </mesh>
      {people.map((p, i) => (
        <group key={i} position={[p.x, 1.95, p.z]}>
          <mesh position={[0, 0.3, 0]}>
            <capsuleGeometry args={[0.16, 0.4, 4, 8]} />
            <meshStandardMaterial color={p.c} />
          </mesh>
          <mesh position={[0, 0.78, 0]}>
            <sphereGeometry args={[0.15, 10, 8]} />
            <meshStandardMaterial color="#e8c8a8" />
          </mesh>
        </group>
      ))}
      {/* 航跡 */}
      <mesh position={[-8, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 3]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const NarutoShot: React.FC<{d: number; calmAt: number}> = ({d, calmAt}) => {
  const f = useCurrentFrame();
  const s = 1 - sm((f - calmAt) / 120) * 0.92;
  const keys: CamKey[] = [
    {f: 0, pos: [40, 46, 70], look: [0, -4, 0], fov: 50},
    {f: d, pos: [10, 38, 80], look: [-6, -2, -10], fov: 52, ease: (t) => t},
  ];
  return (
    <AbsoluteFill>
      <Stage bg="#a8c8e8" shadows={false} fog={['#d4e0e8', 200, 600]}>
        <CameraRig keys={keys} />
        <SkyDome top="#3a78c8" horizon="#dce8f0" sunDir={[0.4, 0.45, 0.5]} radius={600} />
        <hemisphereLight args={['#eaf4ff', '#4a5a48', 1.0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[80, 120, 90]} intensity={2.2} color="#fff2dc" />
        <Water f={f} s={s} />
        <Bridge />
        <Boat f={f} s={s} />
        {/* 渦のまわりで、白いしぶきが舞う（ほどけると消える） */}
        {Array.from({length: 24}).map((_, i) => {
          const r = mulberry32(i * 3 + 1);
          const t = ((f * 0.02 + r()) % 1);
          const a = r() * 6.28 + f * 0.04;
          const rr = 10 + r() * 14;
          return (
            <mesh key={i} position={[Math.cos(a) * rr, -3 + t * 3, Math.sin(a) * rr]} scale={(0.8 + t * 1.6) * s}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.5 * (1 - t) * s} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};
