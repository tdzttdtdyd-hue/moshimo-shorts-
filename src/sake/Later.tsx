import React from 'react';
import {VineyardShot, DistilleryShot, SakeKuraShot} from './Industry';
import {YataiShot} from '../fk/Yatai';
import {GovShot} from '../tk/Scenes';
import {LiverShot, AmbulanceShot} from './Health';
import {SpeakeasyShot, BootleggerShot, DarkWebShot, MoonshineShot} from './Dark';
import {OktoberfestShot, WeddingShot, ParkShot} from './Culture';
import {FutureBarShot} from './Future';
import {SERIF, SANS, sm} from './kit';

// エンディングの問いかけ
const Ask: React.FC<{k: number}> = ({k}) =>
  k > 0 ? (
    <div style={{position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', opacity: Math.min(1, k * 3)}}>
      <div data-telop="title" style={{display: 'inline-block', fontFamily: SERIF, fontWeight: 700, fontSize: 74, color: '#fff', lineHeight: 1.45, textShadow: '0 4px 24px rgba(0,0,0,0.85)'}}>
        世界中でお酒を禁止する
        <br />
        <span style={{color: '#7ad8ff'}}>賛成</span>？　<span style={{color: '#ffb84a'}}>反対</span>？
      </div>
      <div style={{marginTop: 26, opacity: sm((k - 0.3) * 3)}}>
        <span data-telop="caption" style={{display: 'inline-block', padding: '12px 34px', borderRadius: 16, background: 'rgba(8,12,22,0.75)', border: '1.5px solid rgba(160,200,255,0.45)', color: '#fff', fontFamily: SANS, fontSize: 40, fontWeight: 900}}>
          コメント欄で教えてください
        </span>
      </div>
    </div>
  ) : null;
// 第2章以降のショット（できたものから差し替える）
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export const SHOTS_LATER = (L: (c: string, i: number) => number, CH: Any, K: Any) => {
  const {AlleyShot, EmptyGlassShot, HospitalShot, BottleRowShot, WithOverlay, TimeStamp, kIn, CARD, BigNumber, Chips, NewsGlobeShot, BreweryShot} = K;
  return [
    // ========== 第2章 世界経済に大打撃 ==========
    {from: CH.c2.start, to: L('c2', 2), render: (d: number) => <WithOverlay bg={<NewsGlobeShot d={d} arcs />} over={(f: number) => <TimeStamp text="禁止から1か月" k={kIn(f, CARD + 4)} />} />},
    {from: L('c2', 2), to: L('c2', 5), render: (d: number) => <WithOverlay bg={<NewsGlobeShot d={d} arcs />} over={(f: number) => <Chips items={['農業', '製造', '物流', '飲食', '観光']} k={kIn(f, L('c2', 3) - L('c2', 2), 50)} y={110} />} />},
    {from: L('c2', 5), to: L('c2', 6), render: (d: number) => <VineyardShot d={d} wither={0} />},
    {from: L('c2', 6), to: L('c2', 7), render: (d: number) => <DistilleryShot d={d} stopAt={110} />},
    {from: L('c2', 7), to: L('c2', 9), render: (d: number) => <SakeKuraShot d={d} shutter={L('c2', 8) - L('c2', 7) + 80} />},
    {from: L('c2', 9), to: L('c2', 10), render: (d: number) => <K.IzakayaShot d={d} dark={0.55} />},
    {from: L('c2', 10), to: L('c2', 13), render: (d: number) => <WithOverlay bg={<GovShot d={d} vanishAt={99999} />} over={(f: number) => <BigNumber label="日本の酒税（令和6年度）" value={11163} unit="億円" sub="約1兆1000億円が、まるごと消える" k={kIn(f, L('c2', 11) - L('c2', 10), 40)} x={1150} y={110} />} />},
    {from: L('c2', 13), to: L('c2', 15), render: (d: number) => <BreweryShot d={d} />},
    {from: L('c2', 15), to: CH.c3.start, render: (d: number) => <VineyardShot d={d} wither={0.85} aerial />},
    // ========== 第3章 人類は健康になる？ ==========
    {from: CH.c3.start, to: L('c3', 3), render: (d: number) => <WithOverlay bg={<HospitalShot d={d} mode="er" />} over={(f: number) => <TimeStamp text="禁止から1年" k={kIn(f, CARD + 4)} />} />},
    {from: L('c3', 3), to: L('c3', 5), render: (d: number) => <WithOverlay bg={<LiverShot d={d} damage={0} />} over={(f: number) => <BigNumber label="お酒が原因で亡くなる人（世界・年間）" value={260} unit="万人" sub="世界保健機関（WHO）・2019年" k={kIn(f, 10, 40)} x={1150} y={110} />} />},
    {from: L('c3', 5), to: L('c3', 7), render: (d: number) => <AmbulanceShot d={d} />},
    {from: L('c3', 7), to: L('c3', 9), render: (d: number) => <LiverShot d={d} damage={1} heal={1} />},
    {from: L('c3', 9), to: CH.c4.start, render: (d: number) => <WithOverlay bg={<HospitalShot d={d} mode="care" />} over={(f: number) => <K.InfoCard title="急にやめるのは危険なことも" lines={['重い依存症の人には、医療の支えが必要', 'お酒の悩みは医療機関へ']} k={kIn(f, L('c3', 10) - L('c3', 9))} x={70} y={90} w={700} />} />},
    // ========== 第4章 闇市場と密造酒 ==========
    {from: CH.c4.start, to: L('c4', 1), render: (d: number) => <AlleyShot d={d} />},
    {from: L('c4', 1), to: L('c4', 4), render: (d: number) => <WithOverlay bg={<SpeakeasyShot d={d} />} over={(f: number) => <K.InfoCard title="アメリカの禁酒法" lines={['1920〜1933年（13年間）', 'お酒の製造・販売・輸送を禁止']} k={kIn(f, L('c4', 2) - L('c4', 1))} x={70} y={90} w={620} />} />},
    {from: L('c4', 4), to: L('c4', 6), render: (d: number) => <BootleggerShot d={d} />},
    {from: L('c4', 6), to: L('c4', 8), render: (d: number) => <DarkWebShot d={d} />},
    {from: L('c4', 8), to: L('c4', 11), render: (d: number) => <MoonshineShot d={d} warn={L('c4', 9) - L('c4', 8) + 30} />},
    {from: L('c4', 11), to: CH.c5.start, render: (d: number) => <MoonshineShot d={d} warn={0} />},
    // ========== 第5章 文化と人間関係はどう変わる？ ==========
    {from: CH.c5.start, to: L('c5', 2), render: (d: number) => <K.IzakayaShot d={d} />},
    {from: L('c5', 2), to: L('c5', 6), render: (d: number) => <K.IzakayaShot d={d} toast cam="counter" />},
    {from: L('c5', 6), to: L('c5', 7), render: (d: number) => <K.IzakayaShot d={d} menuFlipAt={10} />},
    {from: L('c5', 7), to: L('c5', 10), render: (d: number) => <OktoberfestShot d={d} fade={L('c5', 9) - L('c5', 7) + 30} />},
    {from: L('c5', 10), to: L('c5', 11), render: (d: number) => <WeddingShot d={d} swapAt={50} />},
    {from: L('c5', 11), to: L('c5', 13), render: (d: number) => <K.IzakayaShot d={d} menuFlipAt={-200} cam="counter" />},
    {from: L('c5', 13), to: CH.c6.start, render: (d: number) => <ParkShot d={d} />},
    // ========== 第6章 お酒のない世界の未来 ==========
    {from: CH.c6.start, to: L('c6', 1), render: (d: number) => <WithOverlay bg={<FutureBarShot d={d} focus="all" />} over={(f: number) => <TimeStamp text="禁止から10年" k={kIn(f, CARD + 4)} />} />},
    {from: L('c6', 1), to: L('c6', 2), render: (d: number) => <BottleRowShot d={d} neon />},
    {from: L('c6', 2), to: L('c6', 5), render: (d: number) => <FutureBarShot d={d} focus="pan" />},
    {from: L('c6', 5), to: L('c6', 7), render: (d: number) => <VineyardShot d={d} convert />},
    {from: L('c6', 7), to: L('c6', 8), render: (d: number) => <LiverShot d={d} damage={0} />},
    {from: L('c6', 8), to: CH.ed.start, render: (d: number) => <AlleyShot d={d} />},
    // ========== エンディング ==========
    {from: CH.ed.start, to: L('ed', 3), render: (d: number) => <BottleRowShot d={d} />},
    {from: L('ed', 3), to: L('ed', 5), render: (d: number) => <K.IzakayaShot d={d} toast cam="counter" />},
    {from: L('ed', 5), to: L('ed', 7), render: (d: number) => <EmptyGlassShot d={d} />},
    {from: L('ed', 7), to: CH.ed.end + 60, render: (d: number) => <WithOverlay bg={<EmptyGlassShot d={d} />} over={(f: number) => <Ask k={kIn(f, 10, 30)} />} />},
  ];
};
const NewsGlobeShotCalm: React.FC<{d: number; K: Any}> = ({d, K}) => <K.NewsGlobeShot d={d} ringsFrom={99999} />;
export const LATER_SFX = (L: (c: string, i: number) => number, CH: Any): {at: number; file: string; vol?: number; dur?: number}[] => [
  {at: CH.c2.start + 90, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c2', 11) + 20, file: 'coins', vol: 0.3, dur: 40},
  {at: CH.c3.start + 90, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c3', 5), file: 'whistle', vol: 0.15, dur: 60},
  {at: CH.c4.start + 90, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c4', 9) + 30, file: 'hit', vol: 0.35, dur: 15},
  {at: CH.c5.start + 90, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c5', 2) + 50, file: 'glass', vol: 0.3, dur: 30},
  {at: CH.c6.start + 90, file: 'ding', vol: 0.3, dur: 25},
  {at: CH.ed.start + 90, file: 'ding', vol: 0.3, dur: 25},
  {at: L('ed', 3) + 50, file: 'glass', vol: 0.3, dur: 30},
  {at: L('ed', 7) + 10, file: 'pop', vol: 0.3, dur: 12},
];
