import React from 'react';
// 第2章以降のショット（できたものから差し替える）
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export const SHOTS_LATER = (L: (c: string, i: number) => number, CH: Any, K: Any) => {
  const {AlleyShot, EmptyGlassShot, HospitalShot, BottleRowShot} = K;
  return [
    {from: CH.c2.start, to: CH.c3.start, render: (d: number) => <BottleRowShot d={d} />},
    {from: CH.c3.start, to: CH.c4.start, render: (d: number) => <HospitalShot d={d} mode="care" />},
    {from: CH.c4.start, to: CH.c5.start, render: (d: number) => <AlleyShot d={d} />},
    {from: CH.c5.start, to: CH.c6.start, render: (d: number) => <BottleRowShot d={d} />},
    {from: CH.c6.start, to: CH.ed.start, render: (d: number) => <BottleRowShot d={d} neon />},
    {from: CH.ed.start, to: CH.ed.end + 60, render: (d: number) => <EmptyGlassShot d={d} />},
  ];
};
export const LATER_SFX = (_L: (c: string, i: number) => number, _CH: Any): {at: number; file: string; vol?: number; dur?: number}[] => [];
