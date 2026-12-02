// Playwright 検証用（お酒禁止ショート・ナレーションつき）
import React, {useRef, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, PlayerRef} from '@remotion/player';
import {SakesVideo, SAKES_TOTAL} from '../src/sakes/SakesVideo';
import TL from '../src/sakes/timeline.json';
import {FPS, SAFE_BOX} from '../src/theme';

declare global {
  interface Window {
    __seek: (f: number) => void;
    __checks: {frame: number; what: string}[];
    __safe: {x: number; y: number; w: number; h: number};
  }
}
const checks: {frame: number; what: string}[] = [{frame: 30, what: 'title'}, {frame: 1650, what: 'ask'}];
(TL.chapters as {id: string; start: number; title: string; lines: {from: number; to: number}[]}[]).forEach((c) => {
  if (c.title) checks.push({frame: c.start + 45, what: `${c.id} chapter`});
  c.lines.forEach((l, i) => checks.push({frame: Math.round((l.from + l.to) / 2), what: `${c.id} line${i}`}));
});
window.__checks = checks.sort((a, b) => a.frame - b.frame);
window.__safe = SAFE_BOX;

const App: React.FC = () => {
  const ref = useRef<PlayerRef>(null);
  useEffect(() => {
    window.__seek = (f) => ref.current?.seekTo(f);
  }, []);
  return <Player ref={ref} component={SakesVideo} inputProps={{withSfx: false, withBgm: false}} durationInFrames={SAKES_TOTAL} fps={FPS} compositionWidth={1080} compositionHeight={1920} style={{width: 1080, height: 1920}} />;
};
createRoot(document.getElementById('root')!).render(<App />);
