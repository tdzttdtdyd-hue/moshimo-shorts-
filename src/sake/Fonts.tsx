import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import TL from './timeline.json';

// 字幕・章タイトル・画面の表示に使う文字を、先に読み込んでおく
const ALL_TEXT =
  (TL.chapters as {title: string; lines: {text: string}[]}[]).map((c) => c.title + c.lines.map((l) => l.text).join('')).join('') +
  'もしも世界中でお酒が禁止されたら？VOICEVOX:青山龍星速報世界中でお酒を全面禁止禁止の当日1か月後1年後10年後製造販売輸入・輸出お店での提供同じ「エタノール」飲むお酒消毒液・薬・工業製品消毒用エタノール生ビール日本酒ハイボール焼酎レモンサワー梅酒ウーロン茶オレンジコーラジンジャーラムネ緑茶居酒屋お酒売り場BARBEER生VINROUGEBRUT純米吟醸本格WHISKY12農業製造物流飲食観光日本の酒税（令和6年度）兆億円お酒が原因で亡くなる人（世界・年間）万人世界保健機関（WHO）2019年肝臓禁酒法アメリカ1920〜1933年13年間メタノール危険密造酒オクトーバーフェストノンアルコール賛成反対コメント欄で教えてお酒の悩みは医療機関へ0123456789%,.→？'

export const FontsSake: React.FC = () => {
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
