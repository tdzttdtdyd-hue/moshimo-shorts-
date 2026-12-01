import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome, Tower} from '../three/Landscape';
import {mulberry32} from '../lib/rand';

// 福岡空港：ビル街のすぐ上をかすめて降りてくる旅客機。滑走路が消え、機体はやり直し（上昇）
const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

// ---------- 旅客機（胴体＝回転体、後退翼、エンジン、尾翼、窓と帯の塗装） ----------
const planeParts = (() => {
  let c: {body: THREE.LatheGeometry; wing: THREE.ExtrudeGeometry; tail: THREE.ExtrudeGeometry; stab: THREE.ExtrudeGeometry; tex: THREE.Texture} | null = null;
  return () => {
    if (c) return c;
    // 胴体の断面半径（機首 → 機尾）。長さ 36
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      let r = 1.9;
      if (t < 0.12) r = 1.9 * Math.sqrt(1 - Math.pow(1 - t / 0.12, 2));
      if (t > 0.78) r = 1.9 * (1 - Math.pow((t - 0.78) / 0.22, 1.6) * 0.82);
      prof.push(new THREE.Vector2(Math.max(0.001, r), t * 36));
    }
    const body = new THREE.LatheGeometry(prof, 40);
    body.rotateZ(Math.PI / 2); // 機首が +x
    body.translate(18, 0, 0);
    // 塗装：白、窓の列、青い帯
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 256;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#f4f5f6';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#1c3e8a';
    g.fillRect(0, 150, 1024, 22);
    g.fillRect(0, 106, 1024, 6);
    for (let x = 120; x < 880; x += 15) {
      g.fillStyle = '#1e2834';
      g.beginPath();
      g.roundRect(x, 118, 8, 12, 3);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    // 主翼（後退角つき）
    const w = new THREE.Shape();
    w.moveTo(0, 0);
    w.lineTo(-7, 17);
    w.lineTo(-9, 17);
    w.lineTo(-6.5, 0);
    w.lineTo(0, 0);
    const wing = new THREE.ExtrudeGeometry(w, {depth: 0.35, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2});
    wing.rotateX(Math.PI / 2);
    const t = new THREE.Shape();
    t.moveTo(0, 0);
    t.lineTo(-4, 7);
    t.lineTo(-6.5, 7);
    t.lineTo(-6, 0);
    t.lineTo(0, 0);
    const tail = new THREE.ExtrudeGeometry(t, {depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2});
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(-2.6, 6);
    s.lineTo(-4.2, 6);
    s.lineTo(-3.6, 0);
    s.lineTo(0, 0);
    const stab = new THREE.ExtrudeGeometry(s, {depth: 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2});
    stab.rotateX(Math.PI / 2);
    c = {body, wing, tail, stab, tex};
    return c;
  };
})();

export const Airliner: React.FC<{gear?: boolean}> = ({gear = true}) => {
  const P = planeParts();
  const white = <meshStandardMaterial color="#f2f3f4" roughness={0.3} metalness={0.2} />;
  return (
    <group>
      <mesh geometry={P.body}>
        <meshStandardMaterial map={P.tex} roughness={0.3} metalness={0.2} />
      </mesh>
      {/* 操縦席の窓 */}
      <mesh position={[16.6, 0.75, 0]} scale={[0.9, 0.35, 1.2]}>
        <sphereGeometry args={[1, 16, 8]} />
        <meshStandardMaterial color="#1a2430" roughness={0.1} metalness={0.5} />
      </mesh>
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh geometry={P.wing} position={[3.5, -0.8, side * 1.4]} scale={[1, 1, side]}>
            {white}
          </mesh>
          {/* エンジン */}
          <group position={[-0.2, -1.9, side * 6.4]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[1.05, 0.9, 4.2, 24]} />
              <meshStandardMaterial color="#e4e6e8" roughness={0.3} metalness={0.4} />
            </mesh>
            <mesh position={[2.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <circleGeometry args={[0.95, 24]} />
              <meshStandardMaterial color="#2a2c30" metalness={0.6} roughness={0.4} side={THREE.DoubleSide} />
            </mesh>
          </group>
          <mesh geometry={P.stab} position={[-14.5, 0.6, side * 0.6]} scale={[1, 1, side]}>
            {white}
          </mesh>
        </group>
      ))}
      <mesh geometry={P.tail} position={[-12.5, 1.2, -0.15]}>
        <meshStandardMaterial color="#1c3e8a" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* 脚 */}
      {gear &&
        [
          [12, 0],
          [0.5, 1.6],
          [0.5, -1.6],
        ].map(([x, z], i) => (
          <group key={i} position={[x, -2.6, z]}>
            <mesh>
              <cylinderGeometry args={[0.12, 0.12, 1.6, 8]} />
              <meshStandardMaterial color="#c8ccd0" metalness={0.7} />
            </mesh>
            <mesh position={[0, -0.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.45, 0.45, 0.5, 16]} />
              <meshStandardMaterial color="#1c1c1e" roughness={0.9} />
            </mesh>
          </group>
        ))}
      {/* 着陸灯 */}
      <pointLight position={[18, -1, 0]} intensity={20} distance={30} color="#ffffff" />
      {[1, -1].map((s) => (
        <mesh key={s} position={[2, -1.2, s * 4]} scale={0.25}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

export const FukuokaAirportShot: React.FC<{d: number; vanishAt: number}> = ({d, vanishAt}) => {
  const f = useCurrentFrame();
  // 地上から見上げる → 機体を追ってふり返る
  const keys: CamKey[] = [
    {f: 0, pos: [-8, 3, 30], look: [46, 46, -6], fov: 52},
    {f: d, pos: [-4, 3.5, 26], look: [-46, 30, -4], fov: 52, ease: (t) => t},
  ];
  // 機体：右上から降下 → 消えてから機首を上げて上昇
  const t = f / d;
  const goAround = sm((f - vanishAt - 10) / 50);
  const px = 75 - t * 190;
  const py = 58 - t * 38 + goAround * goAround * 40;
  const pitch = -0.06 + goAround * 0.28;
  const cityK = (x: number) => sm((f - vanishAt - (x + 80) * 0.25) / 22);
  const towers = useMemo(() => {
    const r = mulberry32(14);
    const a: {x: number; z: number; w: number; dd: number; h: number; c: string; seed: number}[] = [];
    for (let i = 0; i < 90; i++) {
      const x = -120 + r() * 240, z = -110 + r() * 100;
      if (Math.abs(z + 8) < 12) continue;
      a.push({x, z, w: 6 + r() * 8, dd: 6 + r() * 8, h: 10 + r() * 34, c: ['#c8ccd2', '#b8c0c8', '#d8d4cc', '#a8b4c0'][i % 4], seed: i});
    }
    // 手前の高いビル（見上げる構図用）
    a.push({x: 30, z: 10, w: 9, dd: 9, h: 34, c: '#c0c8d0', seed: 91});
    a.push({x: -34, z: 8, w: 9, dd: 9, h: 26, c: '#d0ccc4', seed: 92});
    return a;
  }, []);
  return (
    <AbsoluteFill>
      <Stage bg="#9cc4ea" shadows={false} fog={['#cfe0ee', 120, 420]}>
        <CameraRig keys={keys} />
        <SkyDome top="#2f6fc8" horizon="#d4e6f2" sunDir={[0.3, 0.6, 0.6]} radius={460} />
        <hemisphereLight args={['#eaf4ff', '#7a7a70', 1.0]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[60, 120, 80]} intensity={2.4} color="#fff2dc" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[900, 900]} />
          <meshStandardMaterial color="#8a8c88" roughness={1} />
        </mesh>
        {/* 道路 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, -8]}>
          <planeGeometry args={[900, 18]} />
          <meshStandardMaterial color="#4a4c50" roughness={0.9} />
        </mesh>
        {/* 奥の滑走路（消える） */}
        {cityK(-120) < 1 && (
          <group position={[-160, 0.06 - cityK(-120) * 4, -60]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[300, 40]} />
              <meshStandardMaterial color="#3a3c40" roughness={0.9} emissive="#ffd890" emissiveIntensity={Math.sin(cityK(-120) * Math.PI) * 1.4} />
            </mesh>
            {Array.from({length: 18}).map((_, i) => (
              <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-140 + i * 16, 0.02, 0]}>
                <planeGeometry args={[8, 0.8]} />
                <meshBasicMaterial color="#f0f0f0" />
              </mesh>
            ))}
          </group>
        )}
        {towers.map((b, i) => {
          const k = cityK(b.x);
          if (k >= 1) return null;
          return (
            <group key={i} position={[0, -k * b.h, 0]}>
              <Tower position={[b.x, 0, b.z]} w={b.w} d={b.dd} h={b.h} color={b.c} seed={b.seed} />
            </group>
          );
        })}
        <group position={[px, py, -6]} rotation={[0, Math.PI, pitch]}>
          <Airliner />
        </group>
      </Stage>
    </AbsoluteFill>
  );
};
