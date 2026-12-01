import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {COLD, SCENES, TOTAL_FRAMES, sceneStart, DISCLAIMER} from './script';
import {Rich, SceneOverlay, Shades, ThemeTitle} from './Overlay';
import {FontsHks} from './Fonts';
import {S0, S1, S2, S3, S4, S5, S6, S7, S8} from './Scenes';
import {PreloadHk} from '../hokkaido/HkEarth';
import {SFX_HKS, SFX_GAIN} from '../sfx';
import {SAFE, SANS} from '../theme';

const COMPS: Record<string, React.FC> = {s0_cold: S0, s1_gone: S1, s2_potato: S2, s3_milk: S3, s4_wheat: S4, s5_shelf: S5, s6_airport: S6, s7_ice: S7, s8_end: S8};
const POS: Record<string, {cardTop?: number; captionBottom?: number}> = {
  s1_gone: {cardTop: 380},
  s6_airport: {cardTop: 380},
  s2_potato: {cardTop: 380},

};
export const BGM_GAIN = 0.3;

// 冒頭のひと言：1コマ目から出しておき、本編に入るところで消す
const HookLine: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= COLD) return null;
  const o = interpolate(f, [COLD - 8, COLD], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lines = ['日本の国土の', '*22%* が消える'];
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

export const HksVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <FontsHks />
    <PreloadHk />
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
    {withBgm && <Html5Audio src={staticFile('bgm/bgm_hks.wav')} volume={(f) => BGM_GAIN * Math.min(1, f / 15) * Math.min(1, (TOTAL_FRAMES - f) / 10)} />}
    {withSfx &&
      SFX_HKS.map((e, i) => (
        <Sequence key={i} from={e.at} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
          <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * SFX_GAIN} />
        </Sequence>
      ))}
  </AbsoluteFill>
);
