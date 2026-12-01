// 音声だけを書き出す（ナレーション＋BGM＋効果音）
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: process.env.COMP, browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000});
await renderMedia({serveUrl, composition, codec: 'wav', outputLocation: process.env.OUT, browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000});
console.log('audio done');
