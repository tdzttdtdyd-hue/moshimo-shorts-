// Playwright 検証用（自転停止の長尺・横長・ナレーションつき）
import React, {useRef, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, PlayerRef} from '@remotion/player';
import {HokkaidoVideo, HK_TOTAL} from '../src/hokkaido/HokkaidoVideo';
import TL from '../src/hokkaido/timeline.json';
import {FPS} from '../src/theme';

declare global {
  interface Window {
    __seek: (f: number) => void;
    __checks: {frame: number; what: string}[];
    __safe: {x: number; y: number; w: number; h: number};
  }
}
const checks: {frame: number; what: string}[] = [{frame: 150, what: 'title'}];
(TL.chapters as {id: string; start: number; title: string; lines: {from: number; to: number}[]}[]).forEach((c) => {
  if (c.title) checks.push({frame: c.start + 45, what: `${c.id} chapter`});
  c.lines.forEach((l, i) => checks.push({frame: Math.round((l.from + l.to) / 2), what: `${c.id} line${i}`}));
});
window.__checks = checks.sort((a, b) => a.frame - b.frame);
window.__safe = {x: 40, y: 20, w: 1920 - 80, h: 1080 - 30};

const App: React.FC = () => {
  const ref = useRef<PlayerRef>(null);
  useEffect(() => {
    window.__seek = (f) => ref.current?.seekTo(f);
  }, []);
  return <Player ref={ref} component={HokkaidoVideo} inputProps={{withSfx: false, withBgm: false}} durationInFrames={HK_TOTAL} fps={FPS} compositionWidth={1920} compositionHeight={1080} style={{width: 1920, height: 1080}} />;
};
createRoot(document.getElementById('root')!).render(<App />);
