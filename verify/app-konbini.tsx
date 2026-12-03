// Playwright 検証用（ナレーションつきショート）
import React, {useRef, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, PlayerRef} from '@remotion/player';
import {KonbiniVideo, TOTAL} from '../src/konbini/KonbiniVideo';
import TL from '../src/konbini/timeline.json';
import {FPS, SAFE_BOX} from '../src/theme';

declare global {
  interface Window {
    __seek: (f: number) => void;
    __checks: {frame: number; what: string}[];
    __safe: typeof SAFE_BOX;
  }
}
const checks: {frame: number; what: string}[] = [{frame: 30, what: 'title'}, {frame: TOTAL - 20, what: 'end'}];
(TL.chapters as {id: string; lines: {from: number; to: number}[]}[]).forEach((c) => c.lines.forEach((l, i) => checks.push({frame: Math.round((l.from + l.to) / 2), what: c.id + ' line' + i})));
window.__checks = checks.sort((a, b) => a.frame - b.frame);
window.__safe = SAFE_BOX;
const App: React.FC = () => {
  const ref = useRef<PlayerRef>(null);
  useEffect(() => {
    window.__seek = (f) => ref.current?.seekTo(f);
  }, []);
  return <Player ref={ref} component={KonbiniVideo} inputProps={{withSfx: false, withBgm: false}} durationInFrames={TOTAL} fps={FPS} compositionWidth={1080} compositionHeight={1920} style={{width: 1080, height: 1920}} />;
};
createRoot(document.getElementById('root')!).render(<App />);
