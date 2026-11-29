import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {COLD, SCENES, TOTAL_FRAMES, sceneStart, DISCLAIMER} from './script';
import {Rich, SceneOverlay, Shades, ThemeTitle} from './Overlay';
import {FontsUmi} from './Fonts';
import {U0, U1, U2, U3, U4, U5, U6, U7} from './Scenes';
import {SFX_UMI, SFX_GAIN} from '../sfx';
import {SAFE, SANS} from '../theme';

const COMPS: Record<string, React.FC> = {u0_cold: U0, u1_port: U1, u2_japan: U2, u3_trench: U3, u4_titanic: U4, u5_dry: U5, u6_oxygen: U6, u7_end: U7};
const POS: Record<string, {cardTop?: number; captionBottom?: number}> = {
  u2_japan: {cardTop: 560},
  u3_trench: {cardTop: 560},
};
export const BGM_GAIN = 0.3;

// 冒頭のひと言：1コマ目から出しておき、本編に入るところで消す
const HookLine: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= COLD) return null;
  const o = interpolate(f, [COLD - 8, COLD], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lines = ['地球の水の *約97%* が', '一瞬で消える'];
  return (
    <div style={{position: 'absolute', left: SAFE.left, width: 1080 - SAFE.left - SAFE.right, bottom: 505, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, opacity: o}}>
      {lines.map((l, i) => (
        <div key={i} data-telop="caption" style={{fontFamily: SANS, fontWeight: 900, fontSize: 64, lineHeight: 1.22, color: '#fff', letterSpacing: '0.03em', textShadow: '0 3px 14px rgba(0,0,0,0.7), 0 1px 3px rgba(0,0,0,0.7)', whiteSpace: 'pre'}}>
          <Rich text={l} />
        </div>
      ))}
    </div>
  );
};

export const UmiVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <FontsUmi />
    {SCENES.map((s) => {
      const C = COMPS[s.id];
      return (
        <Sequence key={s.id} from={sceneStart(s.id)} durationInFrames={s.duration} name={s.id}>
          <C />
        </Sequence>
      );
    })}
    <Shades />
    {SCENES.map((s, i) => {
      const prev = SCENES[i - 1]?.clock;
      const pop = !!s.clock && (!prev || !!s.clock.seq || s.clock.value !== prev.value);
      return (
        <Sequence key={`ui-${s.id}`} from={sceneStart(s.id)} durationInFrames={s.duration} name={`ui:${s.id}`}>
          <SceneOverlay spec={s} start={sceneStart(s.id)} popClock={pop} {...(POS[s.id] ?? {})} />
        </Sequence>
      );
    })}
    <ThemeTitle />
    <HookLine />
    <div data-telop="note" style={{position: 'absolute', left: SAFE.left, width: 1080 - SAFE.left - SAFE.right, top: 1440, textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 21, lineHeight: 1.4, color: 'rgba(255,255,255,0.65)', textShadow: '0 1px 4px rgba(0,0,0,0.7)', whiteSpace: 'pre'}}>
      {DISCLAIMER}
    </div>
    {withBgm && <Html5Audio src={staticFile('bgm/bgm_umi.wav')} volume={(f) => BGM_GAIN * Math.min(1, f / 15) * Math.min(1, (TOTAL_FRAMES - f) / 10)} />}
    {withSfx &&
      SFX_UMI.map((e, i) => (
        <Sequence key={i} from={e.at} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
          <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * SFX_GAIN} />
        </Sequence>
      ))}
  </AbsoluteFill>
);
