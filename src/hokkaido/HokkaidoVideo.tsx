import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline.json';
import {ChapterCard, Note, Subtitle} from '../jiten/Ui';
import {SurgeShot} from '../jiten/GroundShots';
import {PreloadHk, PLACES} from './HkEarth';
import {EarthView, SurfaceArrow, SurfacePatch, SurfaceRing, at, camMove, camOver, SPIN_JP, SUN_NIGHT} from './EarthShots';
import {Bars, BigNumber, Chips, DepartureBoard, DotGrid, Donut, InfoCard, NewsBanner, Pin, PriceTags, QuestionCard, TitleHk, sm} from './Graphics';
import {CargoShot, FoodTableShot, HillsShot, PastureShot, PortShot, PotatoShot, ShelfShot, SnowFestShot, TourQuad, TriplePanel, WheatShot} from './Land';
import {AirportShot, BaseShot, CityShot, DriftIceShot, NightStreetShot, TunnelShot, VoidShot} from './Scenes2';
import {FontsHk} from './Fonts';
import {surf} from './HkEarth';

type Ch = {id: string; title: string; start: number; end: number; lines: {text: string; from: number; to: number}[]};
const CH: Record<string, Ch> = Object.fromEntries((TL.chapters as Ch[]).map((c) => [c.id, c]));
const L = (ch: string, i: number) => CH[ch].lines[i].from;
export const HK_TOTAL = TL.total as number;
const CARD = 90;
const FADE = 12;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------- カメラの位置（地球） ----------
const V = {
  hkClose: camOver(142.6, 43.0, 0.3, 5),
  hkClose2: camOver(142.9, 43.4, 0.26, 4),
  jpWide: camOver(139, 38.5, 0.95, 8),
  jpWide2: camOver(140, 39.5, 0.85, 7),
  jpMed: camOver(141, 41.5, 0.55, 7),
  jpMed2: camOver(141.6, 42.2, 0.48, 6),
  north: camOver(144, 46, 0.75, 7),
  north2: camOver(145, 47, 0.7, 6),
  okhotsk: camOver(146, 46.5, 0.6, 8),
  currents: camOver(143, 39, 0.9, 8),
  globe: {pos: surf(150, 20, SPIN_JP, 3.3), look: [0, 0.1, 0] as [number, number, number], fov: 40},
  globe2: {pos: surf(141, 30, SPIN_JP, 2.7), look: [0, 0.2, 0] as [number, number, number], fov: 40},
};
const kIn = (f: number, a: number, len = 14) => sm((f - a) / len);

type Shot = {from: number; to: number; render: (d: number, from: number) => React.ReactNode};
const SHOTS: Shot[] = [
  // ========== オープニング ==========
  {from: 0, to: L('op', 2), render: (d) => <HillsShot d={d} mode="dawn" />},
  {
    from: L('op', 2),
    to: L('op', 3),
    render: (d, s) => (
      <EarthView
        d={d}
        keys={camMove(V.hkClose, V.hkClose2)}
        look={() => ({})}
        overlay={(f, k) => {
          const names: [keyof typeof PLACES, string, number][] = [['sapporo', '札幌', 6], ['hakodate', '函館', 26], ['asahikawa', '旭川', 46]];
          return names.map(([p, t, a]) => {
            const q = at(k, f, PLACES[p].lon, PLACES[p].lat);
            return <Pin key={t} x={q.x} y={q.y} text={t} k={kIn(f, a, 8)} strike={sm((f - a - 18) / 12)} color="#ff6a4a" />;
          });
        }}
      />
    ),
  },
  {from: L('op', 3), to: L('op', 4), render: (d) => <TriplePanel d={d} />},
  {
    from: L('op', 4),
    to: L('op', 5),
    render: (d) => <EarthView d={d} keys={camMove(V.jpWide, V.jpWide2)} look={(f) => ({flash: 0.5 + 0.5 * Math.sin(f * 0.18)})} overlay={(f) => <Donut pct={22} label="日本の面積に占める北海道" k={kIn(f, 20, 40)} x={1340} y={170} />} />,
  },
  {from: L('op', 5), to: L('op', 6), render: (d) => <EarthView d={d} keys={camMove(V.jpMed, V.jpMed2)} look={(f, dd) => ({gone: sm((f - 20) / (dd - 40)), flash: 0.3 * (1 - sm(f / 30))})} />},
  {
    from: L('op', 6),
    to: L('op', 9),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.jpMed2, V.jpWide)}
        look={(f) => ({gone: 1, cloudShift: -f * 0.00004})}
        overlay={(f) => <Chips items={['食料', '経済', '気候', '安全保障']} k={kIn(f, L('op', 7) - L('op', 6), 40)} y={110} />}
      />
    ),
  },
  {from: L('op', 9), to: CH.c1.start, render: (d) => <EarthView d={d} keys={camMove(V.globe2, V.globe)} look={(f) => ({gone: 1, cloudShift: -f * 0.00005})} overlay={(f) => <Note text="※ 想像にもとづくシミュレーションです" k={kIn(f, 20)} />} />},

  // ========== 第1章 日本はどう変わる？ ==========
  {from: CH.c1.start, to: L('c1', 1), render: (d) => <EarthView d={d} keys={camMove(V.globe, V.jpWide)} look={(f) => ({cloudShift: -f * 0.00005})} />},
  {
    from: L('c1', 1),
    to: L('c1', 4),
    render: (d) => {
      const b = L('c1', 1);
      return (
        <EarthView
          d={d}
          keys={camMove(V.jpWide, V.jpWide2)}
          look={(f) => ({flash: 0.55 + 0.45 * Math.sin(f * 0.15)})}
          overlay={(f) => (
            <>
              <BigNumber label="北海道の面積" value={83422} unit="km²" k={kIn(f, 10, 50)} x={1240} y={110} />
              <Donut pct={22} label="日本の国土に占める割合" k={kIn(f, L('c1', 2) - b, 40)} x={1330} y={400} note={f > L('c1', 3) - b ? '国土の 5分の1以上' : undefined} />
            </>
          )}
        />
      );
    },
  },
  {
    from: L('c1', 4),
    to: L('c1', 7),
    render: (d) => {
      const b = L('c1', 4);
      return (
        <EarthView
          d={d}
          keys={camMove(V.jpMed, V.jpWide)}
          look={(f) => ({sun: SUN_NIGHT, nightK: 1.6, clouds: 0.3, gone: sm((f - (L('c1', 6) - b)) / 60)})}
          overlay={(f) => (
            <>
              <BigNumber label="北海道に住む人" value={500} unit="万人" k={kIn(f, 10, 40)} x={1220} y={110} sub="（約498万人・2025年）" />
              <DotGrid red={4} label="日本の人口を100とすると" k={kIn(f, L('c1', 5) - b, 30)} x={80} y={150} />
            </>
          )}
        />
      );
    },
  },
  {from: L('c1', 7), to: L('c1', 9), render: (d) => <CityShot d={d} mode="vanish" vanishAt={50} />},
  {from: L('c1', 9), to: CH.c2.start, render: (d) => <EarthView d={d} keys={camMove(V.jpWide2, V.jpMed)} look={() => ({gone: 1})} dim={0.6} />},

  // ========== 第2章 日本の食卓が危ない？ ==========
  {from: CH.c2.start, to: L('c2', 2), render: (d) => <HillsShot d={d} mode="day" />},
  {
    from: L('c2', 2),
    to: L('c2', 5),
    render: (d) => (
      <AbsoluteFill>
        <WheatShot d={d} />
        <BarsOverlay
          title="カロリーベース食料自給率（2024年度概算）"
          items={[
            {label: '北海道', value: 227, color: '#ffb84a'},
            {label: '日本全体', value: 38, color: '#8fc0ff'},
          ]}
          max={240}
        />
      </AbsoluteFill>
    ),
  },
  {from: L('c2', 5), to: L('c2', 6), render: (d) => <WithOverlay d={d} bg={<FoodTableShot d={d} />} over={(f) => <Chips items={['ジャガイモ', '小麦', '乳製品']} k={kIn(f, 10, 40)} y={90} />} />},
  {from: L('c2', 6), to: L('c2', 7), render: (d) => <WithOverlay d={d} bg={<PotatoShot d={d} />} over={(f) => <Donut pct={75} big="7割+" label="国産ジャガイモのうち北海道産" k={kIn(f, 10, 40)} x={1330} y={150} color="#e8b04a" />} />},
  {from: L('c2', 7), to: L('c2', 9), render: (d) => <WithOverlay d={d} bg={<ShelfShot d={d} kind="chips" empty={[0.1, 0.7]} />} over={(f) => <InfoCard title="2017年　ポテトチップス販売休止" lines={['2016年の台風で、北海道の', 'ジャガイモが不作に']} k={kIn(f, 20)} x={70} y={90} w={720} />} />},
  {from: L('c2', 9), to: L('c2', 10), render: (d) => <WithOverlay d={d} bg={<PastureShot d={d} />} over={(f) => <Donut pct={58} big="約6割" label="生乳の生産　全国のうち北海道" k={kIn(f, 10, 40)} x={1330} y={150} color="#8fc0ff" />} />},
  {
    from: L('c2', 10),
    to: L('c2', 11),
    render: (d) => (
      <AbsoluteFill>
        <WheatShot d={d} />
        <BarsOverlay
          title="全国のうち北海道でつくられる割合"
          items={[
            {label: '国産小麦', value: 62, color: '#ffd27a', text: '6割以上'},
            {label: 'てんさい（砂糖の原料）', value: 100, color: '#ff9a7a', text: 'すべて'},
          ]}
          max={100}
        />
      </AbsoluteFill>
    ),
  },
  {from: L('c2', 11), to: L('c2', 14), render: (d) => <FoodTableShotGrey d={d} greyAt={L('c2', 13) - L('c2', 11)} />},
  {
    from: L('c2', 14),
    to: L('c2', 16),
    render: (d) => (
      <WithOverlay
        d={d}
        bg={<ShelfShot d={d} kind="mix" empty={[0.05, 0.9]} />}
        over={(f) => (
          <PriceTags
            k={kIn(f, 30, 200)}
            items={[
              {name: 'ジャガイモ 1袋', from: 298, to: 980},
              {name: '牛乳 1L', from: 248, to: 620},
              {name: 'バター 200g', from: 498, to: 1480},
              {name: '食パン 1斤', from: 198, to: 420},
            ]}
          />
        )}
      />
    ),
  },
  {from: L('c2', 16), to: L('c2', 17), render: (d) => <CargoShot d={d} />},
  {from: L('c2', 17), to: CH.c3.start, render: (d) => <EarthView d={d} keys={camMove(V.jpMed, V.jpWide2)} look={() => ({gone: 1})} dim={0.55} />},

  // ========== 第3章 日本経済と観光への打撃 ==========
  {from: CH.c3.start, to: L('c3', 1), render: (d) => <CityShot d={d} mode="skyline" />},
  {from: L('c3', 1), to: L('c3', 3), render: (d) => <TourQuad d={d} />},
  {from: L('c3', 3), to: L('c3', 4), render: (d) => <WithOverlay d={d} bg={<SnowFestShot d={d} />} over={(f) => <BigNumber label="北海道を訪れた観光客" value={4964} unit="万人" sub="（2024年度）" k={kIn(f, 10, 50)} x={1240} y={110} />} />},
  {from: L('c3', 4), to: L('c3', 6), render: (d) => <WithOverlay d={d} bg={<AirportShot d={d} />} over={(f) => <DepartureBoard k={kIn(f, 10)} cancelAt={60} dur={d} />} />},
  {from: L('c3', 6), to: L('c3', 8), render: (d) => <WithOverlay d={d} bg={<PortShot d={d} />} over={(f) => <Chips items={['水産業', '食品加工業', '製造業', 'エネルギー']} k={kIn(f, L('c3', 7) - L('c3', 6), 40)} y={90} />} />},
  {from: L('c3', 8), to: L('c3', 9), render: (d) => <WithOverlay d={d} bg={<CityShot d={d} mode="vanish" vanishAt={20} />} over={(f) => <InfoCard title="国内の雇用・企業活動にも打撃" lines={['観光・物流・製造…', 'つながる産業に影響が広がる']} k={kIn(f, 10)} />} />},
  {from: L('c3', 9), to: CH.c4.start, render: (d) => <EarthView d={d} keys={camMove(V.jpWide2, V.jpMed)} look={(f) => ({flash: 0.4 + 0.3 * Math.sin(f * 0.15)})} />},

  // ========== 第4章 日本の気候はどう変わる？ ==========
  {from: CH.c4.start, to: L('c4', 2), render: (d) => <EarthView d={d} keys={camMove(V.globe, V.jpWide)} look={(f) => ({cloudShift: -f * 0.00012})} />},
  {from: L('c4', 2), to: L('c4', 3), render: (d) => <HillsShot d={d} mode="blizzard" />},
  {
    from: L('c4', 3),
    to: L('c4', 4),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.north, V.okhotsk)}
        look={(f) => ({cloudShift: -f * 0.00005})}
        overlay={(f, k) => {
          const q = at(k, f, PLACES.okhotsk.lon, PLACES.okhotsk.lat);
          return <Pin x={q.x} y={q.y} text="オホーツク海" k={kIn(f, 10)} color="#8fd0ff" size={46} />;
        }}
      />
    ),
  },
  {from: L('c4', 4), to: L('c4', 6), render: (d) => <DriftIceShot d={d} shore />},
  {
    from: L('c4', 6),
    to: L('c4', 8),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.okhotsk, V.jpMed2)}
        look={() => ({gone: 1, clouds: 0.5})}
        extra={(f, spin) => <SurfacePatch lon0={137} lon1={152} lat0={44.6 - 0.6 * sm(f / 120)} lat1={54} spin={spin} color="#f4f8fc" opacity={0.42} />}
        overlay={(f) => <InfoCard title="流氷は生まれ続ける" lines={['でも、流れ着く日本の海岸はもうない']} k={kIn(f, L('c4', 7) - L('c4', 6))} x={70} y={90} w={680} />}
      />
    ),
  },
  {from: L('c4', 8), to: L('c4', 9), render: (d) => <DriftIceShot d={d} shore={false} />},
  {
    from: L('c4', 9),
    to: L('c4', 11),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.currents, V.jpWide2)}
        look={(f) => ({clouds: 0.35, gone: sm((f - (L('c4', 10) - L('c4', 9))) / 60)})}
        extra={(f, spin) => (
          <>
            <SurfaceArrow pts={[[160, 54], [155, 49], [149, 45], [145, 42], [142.5, 39.5]]} spin={spin} color="#4ab0ff" f={f} k={sm(f / 50)} />
            <SurfaceArrow pts={[[124, 24], [129, 29], [134, 32.6], [139.5, 34.6], [142, 36], [147, 38]]} spin={spin} color="#ff5a4a" f={f} k={sm((f - 20) / 50)} />
          </>
        )}
        overlay={(f, k) => {
          const o = at(k, f, 152, 47.5);
          const ku = at(k, f, 134, 30.5);
          return (
            <>
              <Pin x={o.x} y={o.y} text="親潮（つめたい）" k={kIn(f, 30)} color="#4ab0ff" />
              <Pin x={ku.x} y={ku.y} text="黒潮（あたたかい）" k={kIn(f, 50)} color="#ff5a4a" />
            </>
          );
        }}
      />
    ),
  },
  {
    from: L('c4', 11),
    to: L('c4', 13),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.jpWide, V.globe2)}
        look={(f) => ({gone: 1, cloudShift: -f * 0.0002})}
        overlay={(f) => <InfoCard title="気候への影響は" lines={['海と大気をくわしく', 'シミュレーションしないと分からない']} k={kIn(f, 10)} x={70} y={90} w={640} />}
      />
    ),
  },
  {from: L('c4', 13), to: CH.c5.start, render: (d) => <EarthView d={d} keys={camMove(V.jpWide2, V.jpMed)} look={(f) => ({gone: 1, cloudShift: -f * 0.0001})} />},

  // ========== 第5章 日本の安全保障はどうなる？ ==========
  {from: CH.c5.start, to: L('c5', 2), render: (d) => <EarthView d={d} keys={camMove(V.jpMed, V.north)} look={() => ({clouds: 0.4})} />},
  {
    from: L('c5', 2),
    to: L('c5', 4),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.north, V.north2)}
        look={() => ({clouds: 0.3})}
        overlay={(f, k) => {
          const pins: [number, number, string, number][] = [
            [135, 52, 'ロシア', 6],
            [142.8, 48.5, 'サハリン', 20],
            [141.9, 45.75, '宗谷海峡', 34],
            [149, 45.8, '千島列島', 48],
            [142.8, 43.4, '北海道', 0],
          ];
          return pins.map(([lo, la, t, a]) => {
            const q = at(k, f, lo, la);
            return <Pin key={t} x={q.x} y={q.y} text={t} k={kIn(f, a, 10)} color={t === '北海道' ? '#ff6a4a' : '#ffffff'} />;
          });
        }}
      />
    ),
  },
  {from: L('c5', 4), to: L('c5', 5), render: (d) => <BaseShot d={d} />},
  {from: L('c5', 5), to: L('c5', 7), render: (d) => <BaseShot d={d} vanishAt={30} />},
  {
    from: L('c5', 7),
    to: L('c5', 9),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.jpMed2, V.north)}
        look={(f) => ({gone: sm((f - 20) / 40), clouds: 0.3})}
        extra={(f, spin) => (
          <>
            {[3, 5, 7].map((r, i) => (
              <SurfaceRing key={i} lon={143} lat={43.6} radiusDeg={r} spin={spin} color="#7fe0ff" opacity={0.7 * (1 - sm((f - 50 - i * 12) / 30))} />
            ))}
            {[2.5, 4].map((r, i) => (
              <SurfaceRing key={'a' + i} lon={140.8} lat={40.8} radiusDeg={r} spin={spin} color="#ffd27a" opacity={0.8 * sm((f - 110 - i * 12) / 30)} />
            ))}
          </>
        )}
        overlay={(f) => <InfoCard title="北を見守る範囲が変わる" lines={['監視・警戒の拠点が南へ下がる']} k={kIn(f, 100)} x={70} y={90} w={620} />}
      />
    ),
  },
  {from: L('c5', 9), to: CH.c6.start, render: (d) => <EarthView d={d} keys={camMove(V.north, V.jpWide2)} look={() => ({gone: 1})} />},

  // ========== 第6章 北海道が消えた、その瞬間 ==========
  {
    from: CH.c6.start,
    to: L('c6', 2),
    render: (d) => {
      const b = CH.c6.start;
      return <EarthView d={d} keys={camMove(V.jpMed, V.hkClose)} look={(f, dd) => ({gone: sm((f - (dd - 70)) / 60), flash: 0.4 + 0.4 * Math.sin(f * 0.3)})} overlay={(f) => <NewsBanner text="北海道が突然消滅　周辺の海で大きな変化" k={kIn(f, L('c6', 0) - b)} />} />;
    },
  },
  {from: L('c6', 2), to: L('c6', 3), render: (d) => <VoidShot d={d} phase="open" />},
  {from: L('c6', 3), to: L('c6', 4), render: (d) => <VoidShot d={d} phase="pour" />},
  {
    from: L('c6', 4),
    to: L('c6', 5),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.jpWide2, V.jpWide)}
        look={() => ({gone: 1, clouds: 0.4})}
        extra={(f, spin) => (
          <>
            {[0, 1, 2, 3].map((i) => {
              const t = ((f + i * 40) % 160) / 160;
              return <SurfaceRing key={i} lon={142.8} lat={43.4} radiusDeg={1 + t * 9} spin={spin} color="#ffffff" opacity={0.75 * (1 - t)} width={0.005} />;
            })}
          </>
        )}
        overlay={(f) => <Note text="※ 波の大きさは、消え方や海底の形で変わります" k={kIn(f, 10)} />}
      />
    ),
  },
  {from: L('c6', 5), to: L('c6', 6), render: (d) => <SurgeShot d={d} />},
  {from: L('c6', 6), to: L('c6', 8), render: (d) => <TunnelShot d={d} />},
  {from: L('c6', 8), to: L('c6', 9), render: (d) => <CityShot d={d} mode="night" />},
  {from: L('c6', 9), to: L('c6', 11), render: (d) => <NightStreetShot d={d} />},
  {from: L('c6', 11), to: CH.ed.start, render: (d) => <EarthView d={d} keys={camMove(V.jpMed, V.jpWide)} look={(f, dd) => ({sun: SUN_NIGHT, nightK: 1.6, clouds: 0.25, gone: sm((f - 20) / (dd * 0.6))})} dim={0.5} />},

  // ========== エンディング ==========
  {from: CH.ed.start, to: L('ed', 2), render: (d) => <HillsShot d={d} mode="dawn" />},
  {from: L('ed', 2), to: L('ed', 3), render: (d) => <WheatShot d={d} />},
  {from: L('ed', 3), to: L('ed', 4), render: (d) => <SnowFestShot d={d} />},
  {from: L('ed', 4), to: L('ed', 5), render: (d) => <DriftIceShot d={d} shore />},
  {from: L('ed', 5), to: L('ed', 6), render: (d) => <BaseShot d={d} />},
  {
    from: L('ed', 6),
    to: L('ed', 9),
    render: (d) => (
      <EarthView
        d={d}
        keys={camMove(V.jpWide, V.jpWide2)}
        look={() => ({clouds: 0.5})}
        extra={(f, spin) => (
          <>
            {[
              [[142.5, 43.2], [141.5, 39], [139.8, 35.7]],
              [[142, 43], [139, 39.5], [135.5, 34.7]],
              [[142, 42.8], [136, 38], [130.4, 33.6]],
              [[141.3, 43.0], [138.5, 41.0], [136.9, 35.2]],
            ].map((pts, i) => (
              <SurfaceArrow key={i} pts={pts as [number, number][]} spin={spin} color="#ffd27a" f={f} k={sm((f - 10 - i * 14) / 50)} width={0.004} r={1.02} />
            ))}
          </>
        )}
      />
    ),
  },
  {from: L('ed', 9), to: L('ed', 11), render: (d) => <EarthView d={d} keys={camMove(V.jpWide2, V.jpMed)} look={(f, dd) => ({gone: sm(f / (dd * 0.5))})} />},
  {from: L('ed', 11), to: HK_TOTAL, render: (d) => <EarthView d={d} keys={camMove(V.jpMed, V.globe2)} look={() => ({gone: 1})} dim={0.55} overlay={(f) => <QuestionCard k={kIn(f, 10, 20) * (1 - sm((f - (d - 40)) / 30))} />} />},
];

// 背景の場面の上に、表やカードを重ねる
const WithOverlay: React.FC<{d: number; bg: React.ReactNode; over: (f: number) => React.ReactNode}> = ({bg, over}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {bg}
      {over(f)}
    </AbsoluteFill>
  );
};
const BarsOverlay: React.FC<{title: string; items: {label: string; value: number; color: string; text?: string}[]; max: number}> = ({title, items, max}) => {
  const f = useCurrentFrame();
  return <Bars title={title} items={items} max={max} k={kIn(f, 10, 60)} x={1060} y={150} w={780} />;
};
const FoodTableShotGrey: React.FC<{d: number; greyAt: number}> = ({d, greyAt}) => {
  const f = useCurrentFrame();
  return <FoodTableShot d={d} grey={0.6 * sm((f - greyAt) / 60)} />;
};

const SFX: {at: number; file: string; vol?: number; dur?: number}[] = [
  {at: 0, file: 'wind', vol: 0.25, dur: L('op', 2)},
  {at: L('op', 2) + 24, file: 'hit', vol: 0.35, dur: 20},
  {at: L('op', 2) + 44, file: 'hit', vol: 0.35, dur: 20},
  {at: L('op', 2) + 64, file: 'hit', vol: 0.35, dur: 20},
  {at: L('op', 5) + 20, file: 'rumble', vol: 0.6, dur: 160},
  {at: L('op', 5) + 20, file: 'whoosh', vol: 0.5, dur: 30},
  {at: L('op', 8), file: 'boom', vol: 0.45, dur: 60},
  {at: L('c1', 1) + 10, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c1', 6), file: 'rumble', vol: 0.4, dur: 120},
  {at: L('c1', 7) + 50, file: 'whoosh', vol: 0.45, dur: 30},
  {at: L('c1', 7) + 50, file: 'rumble', vol: 0.45, dur: 200},
  {at: L('c2', 2) + 10, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c2', 7) + 20, file: 'pop', vol: 0.35, dur: 10},
  {at: L('c2', 14) + 30, file: 'coin', vol: 0.3, dur: 30},
  {at: L('c3', 4) + 60, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c3', 4) + 70, file: 'ding', vol: 0.3, dur: 25},
  {at: L('c4', 2), file: 'wind', vol: 0.55, dur: L('c4', 3) - L('c4', 2)},
  {at: L('c4', 4), file: 'wind', vol: 0.25, dur: L('c4', 6) - L('c4', 4)},
  {at: L('c5', 5) + 30, file: 'whoosh', vol: 0.4, dur: 30},
  {at: CH.c6.start + CARD, file: 'whistle', vol: 0.25, dur: 40},
  {at: L('c6', 1) + 20, file: 'boom', vol: 0.8, dur: 60},
  {at: L('c6', 1) + 20, file: 'rumble', vol: 0.7, dur: 200},
  {at: L('c6', 2), file: 'rumble', vol: 0.6, dur: L('c6', 4) - L('c6', 2)},
  {at: L('c6', 2), file: 'wind', vol: 0.5, dur: L('c6', 4) - L('c6', 2)},
  {at: L('c6', 5), file: 'whoosh', vol: 0.5, dur: 30},
  {at: L('c6', 5), file: 'rumble', vol: 0.55, dur: L('c6', 6) - L('c6', 5)},
  {at: L('c6', 9), file: 'wind', vol: 0.18, dur: L('c6', 11) - L('c6', 9)},
  {at: L('ed', 0), file: 'wind', vol: 0.2, dur: L('ed', 2) - L('ed', 0)},
];
export const BGM_GAIN = 0.12;

export const HokkaidoVideo: React.FC<{withSfx?: boolean; withBgm?: boolean}> = ({withSfx = true, withBgm = true}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <FontsHk />
    <PreloadHk />
    {SHOTS.map((s, i) => {
      const len = s.to - s.from + (i < SHOTS.length - 1 ? FADE : 0);
      return (
        <Sequence key={i} from={s.from} durationInFrames={len} name={`shot${i}`}>
          <FadeIn first={i === 0}>{s.render(len, s.from)}</FadeIn>
        </Sequence>
      );
    })}
    <TitleHk from={0} to={L('op', 2) - 6} />
    {(TL.chapters as Ch[])
      .filter((c) => c.title)
      .map((c) => (
        <ChapterCard key={c.id} title={c.title} from={c.start} dur={CARD} />
      ))}
    {(TL.chapters as Ch[])
      .flatMap((c) => c.lines)
      .map((l, i) => (
        <Subtitle key={i} text={l.text} from={l.from} to={l.to} />
      ))}
    <Html5Audio src={staticFile('narr/hokkaido/full.wav')} volume={1} />
    {withBgm && <Html5Audio src={staticFile('bgm/bgm_hokkaido.mp3')} volume={(f) => BGM_GAIN * Math.min(1, f / 30) * Math.min(1, (HK_TOTAL - f) / 60)} />}
    {withSfx &&
      SFX.map((e, i) => (
        <Sequence key={i} from={e.at} durationInFrames={e.dur ?? 60} name={`sfx:${e.file}`}>
          <Html5Audio src={staticFile(`sfx/${e.file}.wav`)} volume={(e.vol ?? 0.8) * 0.5} />
        </Sequence>
      ))}
  </AbsoluteFill>
);
const FadeIn: React.FC<{first: boolean; children: React.ReactNode}> = ({first, children}) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, FADE], [0, 1], clamp);
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
