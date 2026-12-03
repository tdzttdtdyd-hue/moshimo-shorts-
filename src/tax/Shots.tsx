import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig, CamKey} from '../lib/CameraRig';
import {SkyDome} from '../three/Landscape';
import {Human, pose, walkPose, Outfit} from '../three/Human';
import {mulberry32} from '../lib/rand';
import {canvasTex} from '../sake/kit';
import {EnvMap} from '../three/EnvMap';
import {GovShot} from '../tk/Scenes';

const sm = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LIN = (t: number) => t;
const SANS = "'Noto Sans JP', sans-serif";
const OUTS: Outfit[] = [
  {shirt: '#e8eef5', pants: '#2f3e5c'},
  {shirt: '#c94f4f', pants: '#3b3b44'},
  {shirt: '#4f7fc9', pants: '#c8b79a'},
  {shirt: '#f2c14e', pants: '#30343f'},
  {shirt: '#5aa36e', pants: '#4a3f35'},
  {shirt: '#9b6fc9', pants: '#26303d'},
];

// レジの表示（合計金額が 1,100 円 → 1,000 円に下がる）
const regiTex = (k: number) => {
  const q = Math.round(k * 10) / 10;
  return canvasTex(`tax_regi_${q}`, 512, 256, (g) => {
    g.fillStyle = '#0a1a12';
    g.fillRect(0, 0, 512, 256);
    g.font = `700 40px ${SANS}`;
    g.fillStyle = '#7aff9a';
    g.textAlign = 'left';
    g.fillText('合計', 30, 70);
    g.font = `700 32px ${SANS}`;
    g.fillStyle = q > 0.5 ? '#ffd84a' : '#7aff9a';
    g.fillText(q > 0.5 ? '消費税  0円' : '消費税  100円', 30, 230);
    g.font = `900 120px ${SANS}`;
    g.textAlign = 'right';
    g.fillStyle = q > 0.5 ? '#ffd84a' : '#7aff9a';
    const v = Math.round(1100 - 100 * q);
    g.fillText(`¥${v.toLocaleString('ja-JP')}`, 490, 180);
  });
};

// 商品（スーパーのかごの中身）
const Groceries: React.FC = () => (
  <group>
    {/* 牛乳パック */}
    <group position={[-0.12, 0.12, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.07, 0.19, 0.07]} />
        <meshStandardMaterial color="#f4f4f0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.11, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.05, 0.05, 0.07]} />
        <meshStandardMaterial color="#f4f4f0" />
      </mesh>
      <mesh position={[0, 0.02, 0.036]}>
        <planeGeometry args={[0.065, 0.07]} />
        <meshStandardMaterial color="#2a6ac8" />
      </mesh>
    </group>
    {/* パン */}
    <mesh position={[0.05, 0.06, -0.03]} scale={[0.11, 0.06, 0.07]} castShadow>
      <sphereGeometry args={[1, 16, 10]} />
      <meshStandardMaterial color="#d8a060" roughness={0.6} />
    </mesh>
    {/* りんご */}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0.1 + i * 0.07, 0.05, 0.06]} castShadow>
        <sphereGeometry args={[0.04, 16, 12]} />
        <meshStandardMaterial color="#c8202a" roughness={0.35} />
      </mesh>
    ))}
    {/* たまごパック */}
    <mesh position={[-0.02, 0.03, 0.08]} castShadow>
      <boxGeometry args={[0.18, 0.05, 0.09]} />
      <meshPhysicalMaterial color="#f0f0e8" transparent opacity={0.6} roughness={0.2} />
    </mesh>
  </group>
);

// ---------- 1. スーパーのレジ：合計金額が下がって喜ぶ ----------
export const RegiShot: React.FC<{d: number; dropAt: number}> = ({d, dropAt}) => {
  const f = useCurrentFrame();
  const k = sm((f - dropAt) / 20);
  // 冒頭（値下げ前）は、店の奥から レジへ ゆっくり寄っていく
  const keys: CamKey[] =
    dropAt > d
      ? [
          {f: 0, pos: [-1.3, 1.85, 2.4], look: [0.15, 1.15, -0.2], fov: 48},
          {f: d, pos: [-0.55, 1.5, 1.3], look: [0.1, 1.2, -0.2], fov: 42, ease: LIN},
        ]
      : [
          {f: 0, pos: [-0.55, 1.5, 1.3], look: [0.1, 1.2, -0.2], fov: 42},
          {f: dropAt + 30, pos: [-0.35, 1.42, 0.95], look: [0.1, 1.28, -0.2], fov: 36, ease: LIN},
          {f: d, pos: [-1.4, 1.9, 2.8], look: [0.2, 1.1, -0.1], fov: 50, ease: LIN},
        ];
  const joy = sm((f - dropAt - 10) / 12);
  const floor = canvasTex('tax_floor', 256, 256, (g) => {
    g.fillStyle = '#e8e6e0';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#c8c4bc';
    g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
  }, [10, 10]);
  return (
    <AbsoluteFill>
      <Stage bg="#f0f0ec" shadows fog={['#eef0f2', 10, 30]}>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.6} />
        <hemisphereLight args={['#ffffff', '#c8c4bc', 0.8]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[2, 5, 3]} intensity={1.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial map={floor} roughness={0.25} />
        </mesh>
        <mesh position={[0, 2.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial color="#f4f4f0" />
        </mesh>
        {[-2, 0, 2].map((x) => (
          <mesh key={x} position={[x, 2.88, -1]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.6, 0.16]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        ))}
        {/* 奥の棚（色とりどりの商品） */}
        {Array.from({length: 4}).map((_, row) => (
          <group key={row} position={[0, 0.3 + row * 0.42, -3]}>
            <mesh>
              <boxGeometry args={[8, 0.03, 0.5]} />
              <meshStandardMaterial color="#e8e8ea" metalness={0.4} />
            </mesh>
            {Array.from({length: 30}).map((_, i) => {
              const r = mulberry32(row * 40 + i);
              return (
                <mesh key={i} position={[-3.8 + i * 0.26, 0.15, 0]} castShadow>
                  <boxGeometry args={[0.2, 0.26 + r() * 0.08, 0.2]} />
                  <meshStandardMaterial color={['#c8281e', '#2a6ac8', '#f0c030', '#2a8a4a', '#f4f4f0', '#e87a2a'][Math.floor(r() * 6)]} roughness={0.5} />
                </mesh>
              );
            })}
          </group>
        ))}
        <mesh position={[0, 1.0, -3.3]}>
          <planeGeometry args={[8, 2]} />
          <meshStandardMaterial color="#f4f4f2" />
        </mesh>
        {/* レジ台：ベルト・レジ本体・お客さん向けの表示 */}
        <group position={[0, 0, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 0.9, 0.7]} />
            <meshStandardMaterial color="#e8ecef" roughness={0.4} />
          </mesh>
          <mesh position={[-0.3, 0.91, 0]}>
            <boxGeometry args={[1.1, 0.02, 0.5]} />
            <meshStandardMaterial color="#2a2c30" roughness={0.8} />
          </mesh>
          <group position={[-0.5, 0.92, 0]}>
            <Groceries />
          </group>
          {/* 買い物かご */}
          <mesh position={[0.55, 1.03, 0]} castShadow>
            <boxGeometry args={[0.45, 0.24, 0.32]} />
            <meshStandardMaterial color="#d8282a" roughness={0.5} wireframe />
          </mesh>
          <group position={[0.1, 0.92, -0.2]} rotation={[0, -0.35, 0]}>
            <mesh position={[0, 0.12, -0.04]} castShadow>
              <boxGeometry args={[0.3, 0.24, 0.2]} />
              <meshStandardMaterial color="#3a3c42" roughness={0.5} />
            </mesh>
            {/* お客さん向けの表示（こちら向き） */}
            <mesh position={[0, 0.42, 0.02]} rotation={[-0.1, 0, 0]} castShadow>
              <boxGeometry args={[0.34, 0.2, 0.03]} />
              <meshStandardMaterial color="#2a2c30" />
            </mesh>
            <mesh position={[0, 0.42, 0.037]} rotation={[-0.1, 0, 0]}>
              <planeGeometry args={[0.32, 0.16]} />
              <meshBasicMaterial map={regiTex(k)} toneMapped={false} />
            </mesh>
          </group>
        </group>
        {/* 店員さん（奥）と、喜ぶお客さん（手前・両手を上げる） */}
        <Human position={[0.1, 0, -0.75]} outfit={{shirt: '#3a8ac8', pants: '#2a2c34', hair: '#1a1410'}} p={pose({lSh: [0.8, 0.1], rSh: [0.8, 0.1], lEl: 0.7, rEl: 0.7})} />
        <Human position={[0.75, 0, 0.75]} rotation={[0, Math.PI, 0]} outfit={OUTS[0]} p={pose({lSh: [0.4 + joy * 2.4, 0.25 + joy * 0.3], rSh: [0.4 + joy * 2.4, 0.25 + joy * 0.3], lEl: 0.3, rEl: 0.3, head: -0.2 * joy})} />
        {/* うしろに並ぶ人 */}
        {[0, 1, 2].map((i) => (
          <Human key={i} position={[1.1 + i * 0.2, 0, 1.6 + i * 0.8]} rotation={[0, Math.PI, 0]} outfit={OUTS[i + 2]} p={pose({rSh: [0.3, 0.1], head: -0.1})} />
        ))}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 2. 国の税収のグラフ（3D の棒グラフ：消費税・所得税・法人税） ----------
export const BarsShot: React.FC<{d: number; emptyAt?: number}> = ({d, emptyAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [2.5, 5.0, 15], look: [0, 3.2, 0], fov: 46},
    {f: d, pos: [-2.0, 4.6, 14.5], look: [0, 3.0, 0], fov: 46, ease: LIN},
  ];
  // 令和6年度 決算（財務省）：消費税 25.0兆円、所得税 21.2兆円、法人税 17.9兆円
  const bars = [
    {t: '消費税', v: 25.0, c: '#ffb84a'},
    {t: '所得税', v: 21.2, c: '#7ad8ff'},
    {t: '法人税', v: 17.9, c: '#9aff9a'},
  ];
  const grow = (i: number) => sm((f - 10 - i * 8) / 30);
  const gone = emptyAt === undefined ? 0 : sm((f - emptyAt) / 30);
  const lbl = (t: string, v: number) =>
    canvasTex(`tax_lbl_${t}`, 512, 256, (g) => {
      g.clearRect(0, 0, 512, 256);
      g.fillStyle = '#ffffff';
      g.font = `900 92px ${SANS}`;
      g.textAlign = 'center';
      g.fillText(t, 256, 100);
      g.font = `900 70px ${SANS}`;
      g.fillText(`${v.toFixed(1)}兆円`, 256, 200);
    });
  return (
    <AbsoluteFill>
      <Stage bg="#0c1428" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.6} />
        <hemisphereLight args={['#8aa8ff', '#1a1a2a', 0.5]} />
        <ambientLight intensity={0.25} />
        <spotLight position={[0, 14, 8]} angle={0.6} penumbra={0.6} intensity={500} distance={40} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshPhysicalMaterial color="#141c34" roughness={0.2} metalness={0.4} clearcoat={1} />
        </mesh>
        {/* 床の格子 */}
        {Array.from({length: 21}).map((_, i) => (
          <group key={i}>
            <mesh position={[-10 + i, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.02, 20]} />
              <meshBasicMaterial color="#2a3a6a" />
            </mesh>
            <mesh position={[0, 0.005, -10 + i]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[20, 0.02]} />
              <meshBasicMaterial color="#2a3a6a" />
            </mesh>
          </group>
        ))}
        {bars.map((b, i) => {
          const h = (b.v / 25) * 5.2 * grow(i) * (i === 0 ? 1 - gone : 1);
          const x = -2.4 + i * 2.4;
          return (
            <group key={i} position={[x, 0, 0]}>
              <mesh position={[0, Math.max(0.01, h) / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.5, Math.max(0.01, h), 1.5]} />
                <meshPhysicalMaterial color={b.c} roughness={0.25} clearcoat={1} emissive={b.c} emissiveIntensity={0.15} />
              </mesh>
              {/* 消える消費税の棒：上からくずれる光の粒 */}
              {i === 0 && gone > 0 && gone < 1 &&
                Array.from({length: 30}).map((_, k) => {
                  const r = mulberry32(k + 3);
                  return (
                    <mesh key={k} position={[(r() - 0.5) * 1.6, 5.2 * (1 - gone) + r() * 2 * gone, (r() - 0.5) * 1.6]} scale={0.06 * (1 - gone)}>
                      <boxGeometry args={[1, 1, 1]} />
                      <meshBasicMaterial color="#ffd88a" toneMapped={false} />
                    </mesh>
                  );
                })}
              <mesh position={[0, Math.max(0.01, h) + 0.8, 0.8]}>
                <planeGeometry args={[2.1, 1.05]} />
                <meshBasicMaterial map={lbl(b.t, b.v)} transparent toneMapped={false} opacity={grow(i) * (i === 0 ? 1 - gone * 0.6 : 1)} />
              </mesh>
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 3. 消費税が使われている先：年金・医療・介護・子育て（4 つの建物の模型） ----------
export const UsesShot: React.FC<{d: number; crackAt: number}> = ({d, crackAt}) => {
  const f = useCurrentFrame();
  const keys: CamKey[] = [
    {f: 0, pos: [0, 5.5, 11], look: [0, 1.8, 0], fov: 44},
    {f: d, pos: [1.6, 5.2, 10.5], look: [0, 1.8, 0], fov: 46, ease: LIN},
  ];
  const items = [
    {t: '年金', c: '#ffb84a', x: -1.3, z: -1.3},
    {t: '医療', c: '#7ad8ff', x: 1.3, z: -1.3},
    {t: '介護', c: '#9aff9a', x: -1.3, z: 1.3},
    {t: '子育て', c: '#ff9ac8', x: 1.3, z: 1.3},
  ];
  const crack = sm((f - crackAt) / 30);
  const lbl = (t: string, c: string) =>
    canvasTex(`tax_use_${t}`, 256, 128, (g) => {
      g.fillStyle = c;
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#1a1a2a';
      g.font = `900 68px ${SANS}`;
      g.textAlign = 'center';
      g.fillText(t, 128, 88);
    });
  return (
    <AbsoluteFill>
      <Stage bg="#0c1428" shadows>
        <CameraRig keys={keys} />
        <EnvMap intensity={0.5} />
        <hemisphereLight args={['#8aa8ff', '#1a1a2a', 0.6]} />
        <ambientLight intensity={0.3} />
        <spotLight position={[0, 12, 6]} angle={0.7} penumbra={0.6} intensity={500} distance={40} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
        {/* 土台：大きなお金の台座（消費税）。ひびが入り、沈む */}
        <mesh position={[0, 0.35 - crack * 0.25, 0]} rotation={[0, 0, crack * 0.04]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 0.7, 5.4]} />
          <meshPhysicalMaterial color="#c8a040" metalness={0.7} roughness={0.25} clearcoat={1} />
        </mesh>
        {crack > 0 &&
          [-1.6, 0.2, 1.8].map((x, i) => (
            <mesh key={i} position={[x, 0.71 - crack * 0.25, 2.71]} rotation={[0, 0, 0.6 - i * 0.5]}>
              <planeGeometry args={[0.04, 0.7 * crack]} />
              <meshBasicMaterial color="#1a1208" />
            </mesh>
          ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshPhysicalMaterial color="#141c34" roughness={0.3} metalness={0.3} />
        </mesh>
        {items.map((it, i) => {
          const tilt = crack * (i % 2 ? 0.12 : -0.1);
          return (
            <group key={i} position={[it.x, 0.7 - crack * 0.25 * (1 - Math.abs(it.x) / 6), it.z]} rotation={[0, 0, tilt]} scale={[1, it.z < 0 ? 1.45 : 1, 1]}>
              <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.6, 2, 1.6]} />
                <meshPhysicalMaterial color="#f0f0ec" roughness={0.4} clearcoat={0.6} />
              </mesh>
              <mesh position={[0, 2.25, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[1.25, 0.6, 4]} />
                <meshStandardMaterial color={it.c} roughness={0.5} />
              </mesh>
              {/* 窓 */}
              {[0.6, 1.3].map((y) =>
                [-0.4, 0.4].map((x) => (
                  <mesh key={`${y}${x}`} position={[x, y, 0.81]}>
                    <planeGeometry args={[0.35, 0.4]} />
                    <meshStandardMaterial color="#ffe0a0" emissive="#ffc060" emissiveIntensity={0.6 * (1 - crack * 0.7)} />
                  </mesh>
                )),
              )}
              <mesh position={[0, 3.0, 0.82]}>
                <planeGeometry args={[1.2, 0.6]} />
                <meshBasicMaterial map={lbl(it.t, it.c)} toneMapped={false} />
              </mesh>
            </group>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

// ---------- 4. オチ：国会の前で「じゃあ、そのぶんは誰が払う？」と見上げる人たち ----------
export const WhoPaysShot: React.FC<{d: number}> = ({d}) => <GovShot d={d} vanishAt={99999} />;

export {walkPose, SkyDome, THREE, useMemo};
