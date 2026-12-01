// 指定フレーム範囲だけ書き出す（部分差し替え用）。RANGES="a-b,c-d"（b,d は含まない）
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
const COMP = process.env.COMP, OUT = process.env.OUT;
fs.mkdirSync(OUT, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: COMP, browserExecutable, chromiumOptions});
for (const r of process.env.RANGES.split(',')) {
  const [a, b] = r.split('-').map(Number);
  const out = `${OUT}/seg_${a}_${b}.mp4`;
  if (fs.existsSync(out)) continue;
  await renderMedia({serveUrl, composition, codec: 'h264', crf: 14, muted: true, frameRange: [a, b - 1], outputLocation: out + '.tmp.mp4', browserExecutable, chromiumOptions, concurrency: 4, onProgress: ({progress}) => {
    const p = Math.floor(progress * 20);
    if (p !== globalThis.__lastP) {
      globalThis.__lastP = p;
      console.log(`progress ${a}-${b} ${Math.round(progress * 100)}% ${new Date().toISOString()}`);
    }
  }});
  fs.renameSync(out + '.tmp.mp4', out);
  console.log(`seg ${a}-${b} ${new Date().toISOString()}`);
}
console.log('segments done');
