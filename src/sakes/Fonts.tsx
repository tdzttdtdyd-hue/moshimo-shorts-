import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import TL from './timeline.json';
import {EXTRA} from './text';

// 字幕・章タイトル・画面の表示に使う文字を、先に読み込んでおく
const ALL_TEXT =
  (TL.chapters as {title: string; lines: {text: string}[]}[]).map((c) => c.title + c.lines.map((l) => l.text).join('')).join('') +
  EXTRA;

export const FontsSakes: React.FC = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = staticFile('fonts/fonts.css');
    link.onload = () => {
      Promise.all([...[500, 700, 900].map((w) => document.fonts.load(`${w} 100px 'Noto Sans JP'`, ALL_TEXT)), ...[600, 700].map((w) => document.fonts.load(`${w} 100px 'Noto Serif JP'`, ALL_TEXT))])
        .then(() => document.fonts.ready)
        .then(() => continueRender(handle))
        .catch(() => continueRender(handle));
    };
    document.head.appendChild(link);
  }, [handle]);
  return null;
};
