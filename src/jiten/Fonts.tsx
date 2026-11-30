import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import TL from './timeline.json';

// 字幕・章タイトル・画面の表示に使う文字を、先に読み込んでおく
const ALL_TEXT =
  (TL.chapters as {title: string; lines: {text: string}[]}[]).map((c) => c.title + c.lines.map((l) => l.text).join('')).join('') +
  'もしも地球の自転が突然止まったら？赤道日本時速約1,670km1,360km旅客機（巡航）日本の自転の速さ車人前へ動き続ける0123456789風の向き：東へ→※仮定にもとづくシミュレーションですふくらみはわかりやすく大げさに表示か月目この地点は昼夜自転しているとき：昼と夜がくり返す自転が止まると：境目が動かない昼側夜側強烈な日差し凍える寒さ昼が続いて夜が続いて植物草食動物肉食動物食物連鎖光が足りない食べ物が減る獲物が減る';

export const FontsJiten: React.FC = () => {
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
