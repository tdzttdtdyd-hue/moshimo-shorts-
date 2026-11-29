import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {COLD, SCENES, TOTAL_FRAMES, sceneStart, DISCLAIMER} from './script';
import {Rich, SceneOverlay, Shades, ThemeTitle} from './Overlay';
import {FontsNen} from './Fonts';
import {N0, N1, N2, N3, N4, N5, N6} from './Scenes';
import {SFX_NEN, SFX_GAIN} from '../sfx';
import {SAFE, SANS} from '../theme';

const COMPS: Record<string, React.FC> = {n0_cold: N0, n1_train: N1, n2_party: N2, n3_office: N3, n4_reunion: N4, n5_hat: N5, n6_baby: N6};
const POS: Record<string, {cardTop?: number; captionBottom?: number}> = {
  n1_train: {cardTop: 540},
};
export const BGM_GAIN = 0.3;

// 冒頭のひと言：1コマ目から出しておき、本編に入るところで消す
const HookLine: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= COLD) return null;
  const o = interpolate(f, [COLD - 8, COLD], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lines = ['すれ違う人の年収が、', '*全部見える*'];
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

export const NenVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <FontsNen />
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
    {withBgm && <Html5Audio src={staticFile('bgm/bgm_nen.wav')} volume={(f) => BGM_GAIN * Math.min(1, f / 15) * Math.min(1, (TOTAL_FRAMES - f) / 10)} />}
    {withSfx &&
      SFX_NEN.map((e, i) => (
        <Sequence key={i} from={e.at} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
          <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * SFX_GAIN} />
        </Sequence>
      ))}
  </AbsoluteFill>
);
