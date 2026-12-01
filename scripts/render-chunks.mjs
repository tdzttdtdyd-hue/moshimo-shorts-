// 指定フレーム範囲を、約 CHUNK フレームずつに分けて書き出す（失敗したら作り直す・できた分は飛ばす）
// RANGES="a-b,c-d"（b,d は含まない）
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
const COMP = process.env.COMP, OUT = process.env.OUT, CHUNK = Number(process.env.CHUNK ?? 480);
fs.mkdirSync(OUT, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: COMP, browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000});
for (const r of process.env.RANGES.split(',')) {
  const [A, B] = r.split('-').map(Number);
  for (let a = A; a < B; a += CHUNK) {
    const b = Math.min(B, a + CHUNK);
    const out = `${OUT}/seg_${String(a).padStart(5, '0')}_${String(b).padStart(5, '0')}.mp4`;
    if (fs.existsSync(out)) continue;
    for (let tryN = 0; tryN < 3; tryN++) {
      try {
        const t0 = Date.now();
        await renderMedia({serveUrl, composition, codec: 'h264', crf: 14, muted: true, frameRange: [a, b - 1], outputLocation: out + '.tmp.mp4', browserExecutable, chromiumOptions, concurrency: 4, timeoutInMilliseconds: 300000});
        fs.renameSync(out + '.tmp.mp4', out);
        console.log(`seg ${a}-${b} ${((Date.now() - t0) / 1000).toFixed(0)}s ${new Date().toISOString()}`);
        break;
      } catch (e) {
        console.log(`FAIL ${a}-${b} try${tryN} ${String(e).slice(0, 200)}`);
      }
    }
  }
}
console.log('chunks done');
