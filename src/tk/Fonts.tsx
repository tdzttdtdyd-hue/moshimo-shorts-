import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {CLOCK_LABEL, DISCLAIMER, SCENES, THEME} from './script';

const ALL_TEXT =
  SCENES.flatMap((s) => [
    ...s.captions.flatMap((c) => c.lines),
    s.clock?.value ?? '',
    s.clock?.ff ?? '',
    s.assumption ?? '',
    ...(s.cards ?? []).flatMap((c) => [c.label, c.prefix ?? '', c.text ?? '', c.unit ?? '', c.note ?? '', c.badge ?? '']),
    ...(s.callouts ?? []).flatMap((c) => [c.tag, c.text]),
  ]).join('') +
  THEME.hook.join('') +
  THEME.top +
  DISCLAIMER +
  '0123456789,.+−-▶%？首都東京京都大阪名古屋沖ノ鳥島南鳥島最南端最東端日本の約9人に1人が一瞬で消える新幹線のぞみ行き運転見合わせ発車時刻番線停車駅品川新横浜' + CLOCK_LABEL;

export const FontsTk: React.FC = () => {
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
