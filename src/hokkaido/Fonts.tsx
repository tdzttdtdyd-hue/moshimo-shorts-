import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import TL from './timeline.json';

// 字幕・章タイトル・画面の表示に使う文字を、先に読み込んでおく
const ALL_TEXT =
  (TL.chapters as {title: string; lines: {text: string}[]}[]).map((c) => c.title + c.lines.map((l) => l.text).join('')).join('') +
  'もしも北海道が無くなったら？札幌函館旭川日本の面積に占める北海道国土に占める割合北海道の面積km²北海道に住む人万人（約498万人・2025年）日本の人口を100とすると赤 = 北海道に住む人（約4％）国土の5分の1以上食料経済気候安全保障※ 想像にもとづくシミュレーションですカロリーベース食料自給率（2024年度概算）日本全体ジャガイモ小麦乳製品7割+国産ジャガイモのうち北海道産2017年　ポテトチップス販売休止2016年の台風で、北海道のジャガイモが不作に約6割生乳の生産　全国のうち北海道全国のうち北海道でつくられる割合国産小麦6割以上てんさい（砂糖の原料）すべて店頭価格（イメージ）ジャガイモ 1袋牛乳 1Lバター 200g食パン 1斤円▲札幌雪まつり小樽運河富良野のラベンダー畑ニセコのスキー場北海道を訪れた観光客（2024年度）出発 Departures羽田空港新千歳大阪（伊丹）函館福岡旭川那覇欠航定刻JLNH水産業食品加工業製造業エネルギー国内の雇用・企業活動にも打撃観光・物流・製造…つながる産業に影響が広がるオホーツク海流氷は生まれ続けるでも、流れ着く日本の海岸はもうない親潮（つめたい）黒潮（あたたかい）気候への影響は海と大気をくわしくシミュレーションしないと分からないロシアサハリン宗谷海峡千島列島北を見守る範囲が変わる監視・警戒の拠点が南へ下がるニュース速報北海道が突然消滅　周辺の海で大きな変化※ 波の大きさは、消え方や海底の形で変わります次に日本から無くなったら困るものは？コメント欄で教えてください広大な農地牧場豊かな漁場0123456789%,.';

export const FontsHk: React.FC = () => {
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
