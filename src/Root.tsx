import React from 'react';
import {Composition} from 'remotion';
import {VideoV4} from './VideoV4';
import {HumanTest} from './dev/HumanTest';
import {EarthTest} from './dev/EarthTest';
import {Scene3D} from './v4/Scene3D';
import {VolleyVideo} from './volley/VolleyVideo';
import {CoinVideo} from './coin/CoinVideo';
import {SunVideo} from './sun/SunVideo';
import {LineVideo} from './line/LineVideo';
import {HoriVideo} from './hori/HoriVideo';
import {MoonVideo} from './moon/MoonVideo';
import {CubeVideo} from './cube/CubeVideo';
import {PhoneVideo} from './phone/PhoneVideo';
import {IslandVideo} from './island/IslandVideo';
import {PetVideo} from './pet/PetVideo';
import {SwapVideo} from './swap/SwapVideo';
import {SpinVideo} from './spin/SpinVideo';
import {PressureVideo} from './pressure/PressureVideo';
import {BeppanVideo} from './beppan/BeppanVideo';
import {HeartVideo} from './heart/HeartVideo';
import {BhTest, BhMapTest} from './bh/Test';
import {BhVideo} from './bh/BhVideo';
import {FujiVideo} from './fuji/FujiVideo';
import {TOTAL_FRAMES as FUJI_FRAMES} from './fuji/script';
import {DigVideo} from './dig/DigVideo';
import {KaVideo} from './ka/KaVideo';
import {HaeVideo} from './hae/HaeVideo';
import {DaniVideo} from './dani/DaniVideo';
import {SuzuVideo} from './suzu/SuzuVideo';
import {HksVideo} from './hks/HksVideo';
import {OkiVideo} from './oki/OkiVideo';
import {TkVideo} from './tk/TkVideo';
import {KtVideo} from './kt/KtVideo';
import {OsVideo} from './os/OsVideo';
import {AiVideo} from './ai/AiVideo';
import {FkVideo} from './fk/FkVideo';
import {NStarVideo, TOTAL as NSTAR_TOTAL} from './nstar/NStarVideo';
import {HalfPopVideo, TOTAL as HALFPOP_TOTAL} from './halfpop/HalfPopVideo';
import {NoPhoneVideo, TOTAL as NOPHONE_TOTAL} from './nophone/NoPhoneVideo';
import {HiberVideo, TOTAL as HIBER_TOTAL} from './hiber/HiberVideo';
import {Day30Video, TOTAL as DAY30_TOTAL} from './day30/Day30Video';
import {MosqVideo, TOTAL as MOSQ_TOTAL} from './mosq/MosqVideo';
import {FujinVideo, TOTAL as FUJIN_TOTAL} from './fujin/FujinVideo';
import {KonbiniVideo, TOTAL as KONBINI_TOTAL} from './konbini/KonbiniVideo';
import {WeekVideo, TOTAL as WEEK_TOTAL} from './week/WeekVideo';
import {TaxVideo, TOTAL as TAX_TOTAL} from './tax/TaxVideo';
import {ShinVideo, TOTAL as SHIN_TOTAL} from './shin/ShinVideo';
import {BiwaVideo, TOTAL as BIWA_TOTAL} from './biwa/BiwaVideo';
import {SnowVideo} from './snow/SnowVideo';
import {TOTAL_FRAMES as SNOW_FRAMES} from './snow/script';
import {LuxVideo} from './lux/LuxVideo';
import {TOTAL_FRAMES as LUX_FRAMES} from './lux/script';
import {SocVideo} from './soc/SocVideo';
import {TOTAL_FRAMES as SOC_FRAMES} from './soc/script';
import {IsleVideo} from './isle/IsleVideo';
import {TOTAL_FRAMES as ISLE_FRAMES} from './isle/script';
import {CarVideo} from './car/CarVideo';
import {TOTAL_FRAMES as CAR_FRAMES} from './car/script';
import {SkVideo} from './sk/SkVideo';
import {TOTAL_FRAMES as SK_FRAMES} from './sk/script';
import {SakesVideo, SAKES_TOTAL} from './sakes/SakesVideo';
import {TOTAL_FRAMES as FK_FRAMES} from './fk/script';
import {TOTAL_FRAMES as AI_FRAMES} from './ai/script';
import {TOTAL_FRAMES as OS_FRAMES} from './os/script';
import {TOTAL_FRAMES as KT_FRAMES} from './kt/script';
import {TOTAL_FRAMES as TK_FRAMES} from './tk/script';
import {TOTAL_FRAMES as OKI_FRAMES} from './oki/script';
import {TOTAL_FRAMES as HKS_FRAMES} from './hks/script';
import {UmiVideo} from './umi/UmiVideo';
import {RefVideo} from './ref/RefVideo';
import {NenVideo} from './nen/NenVideo';
import {MojiVideo} from './moji/MojiVideo';
import {NemuVideo} from './nemu/NemuVideo';
import {JitenTest} from './jiten/Test';
import {JitenVideo, JITEN_TOTAL} from './jiten/JitenVideo';
import {HokkaidoVideo, HK_TOTAL} from './hokkaido/HokkaidoVideo';
import {SakeVideo, SAKE_TOTAL} from './sake/SakeVideo';
import {TOTAL_FRAMES as NEMU_FRAMES} from './nemu/script';
import {TOTAL_FRAMES as MOJI_FRAMES} from './moji/script';
import {TOTAL_FRAMES as NEN_FRAMES} from './nen/script';
import {TOTAL_FRAMES as REF_FRAMES} from './ref/script';
import {TOTAL_FRAMES as UMI_FRAMES} from './umi/script';
import {TOTAL_FRAMES as KA_FRAMES} from './ka/script';
import {TOTAL_FRAMES as HAE_FRAMES} from './hae/script';
import {TOTAL_FRAMES as DANI_FRAMES} from './dani/script';
import {TOTAL_FRAMES as SUZU_FRAMES} from './suzu/script';
import {TOTAL_FRAMES as DIG_FRAMES} from './dig/script';
import {TOTAL_FRAMES as BH_FRAMES} from './bh/script';
import {TOTAL_FRAMES as HEART_FRAMES} from './heart/script';
import {TOTAL_FRAMES as BEPPAN_FRAMES} from './beppan/script';
import {TOTAL_FRAMES as PRESSURE_FRAMES} from './pressure/script';
import {TOTAL_FRAMES as SPIN_FRAMES} from './spin/script';
import {TOTAL_FRAMES as SWAP_FRAMES} from './swap/script';
import {TOTAL_FRAMES as PET_FRAMES} from './pet/script';
import {TOTAL_FRAMES as ISLAND_FRAMES} from './island/script';
import {TOTAL_FRAMES as PHONE_FRAMES} from './phone/script';
import {TOTAL_FRAMES as CUBE_FRAMES} from './cube/script';
import {TOTAL_FRAMES as MOON_FRAMES} from './moon/script';
import {TOTAL_FRAMES as HORI_FRAMES} from './hori/script';
import {SunLongVideo} from './sunlong/SunLongVideo';
import {TOTAL_L, LW, LH} from './sunlong/script';
import {TOTAL_FRAMES as LINE_FRAMES} from './line/script';
import {TOTAL_FRAMES as SUN_FRAMES} from './sun/script';
import {TOTAL_FRAMES as COIN_FRAMES} from './coin/script';
import {TOTAL_FRAMES as VOLLEY_FRAMES} from './volley/script';
import {F} from './v4/timeline';
import {FPS, HEIGHT, WIDTH} from './theme';

export const Root: React.FC = () => (
  <>
    <Composition id="MoshimoShort" component={VideoV4} durationInFrames={F.END} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HumanTest" component={HumanTest} durationInFrames={2} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="EarthTest" component={EarthTest} durationInFrames={4} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="V4Raw" component={Scene3D} durationInFrames={F.END} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="VolleyShort" component={VolleyVideo} durationInFrames={VOLLEY_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="CoinShort" component={CoinVideo} durationInFrames={COIN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SunShort" component={SunVideo} durationInFrames={SUN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="LineShort" component={LineVideo} durationInFrames={LINE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HoriShort" component={HoriVideo} durationInFrames={HORI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="MoonShort" component={MoonVideo} durationInFrames={MOON_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="CubeShort" component={CubeVideo} durationInFrames={CUBE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="PhoneShort" component={PhoneVideo} durationInFrames={PHONE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="IslandShort" component={IslandVideo} durationInFrames={ISLAND_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="PetShort" component={PetVideo} durationInFrames={PET_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SwapShort" component={SwapVideo} durationInFrames={SWAP_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SpinShort" component={SpinVideo} durationInFrames={SPIN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="PressureShort" component={PressureVideo} durationInFrames={PRESSURE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="BeppanShort" component={BeppanVideo} durationInFrames={BEPPAN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HeartShort" component={HeartVideo} durationInFrames={HEART_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="BhShort" component={BhVideo} durationInFrames={BH_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="FujiShort" component={FujiVideo} durationInFrames={FUJI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="DigShort" component={DigVideo} durationInFrames={DIG_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="KaShort" component={KaVideo} durationInFrames={KA_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="UmiShort" component={UmiVideo} durationInFrames={UMI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="RefShort" component={RefVideo} durationInFrames={REF_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="NenShort" component={NenVideo} durationInFrames={NEN_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="MojiShort" component={MojiVideo} durationInFrames={MOJI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SuzuShort" component={SuzuVideo} durationInFrames={SUZU_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HokkaidoShort" component={HksVideo} durationInFrames={HKS_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="OkinawaShort" component={OkiVideo} durationInFrames={OKI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="TokyoShort" component={TkVideo} durationInFrames={TK_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="KyotoShort" component={KtVideo} durationInFrames={KT_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="OsakaShort" component={OsVideo} durationInFrames={OS_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="AichiShort" component={AiVideo} durationInFrames={AI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SakeShort" component={SakesVideo} durationInFrames={SAKES_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="ShikokuShort" component={SkVideo} durationInFrames={SK_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="CarShort" component={CarVideo} durationInFrames={CAR_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="IsleShort" component={IsleVideo} durationInFrames={ISLE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SocialismShort" component={SocVideo} durationInFrames={SOC_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="LuxuryShort" component={LuxVideo} durationInFrames={LUX_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SnowShort" component={SnowVideo} durationInFrames={SNOW_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="BiwaShort" component={BiwaVideo} durationInFrames={BIWA_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="ShinkansenStopShort" component={ShinVideo} durationInFrames={SHIN_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="TaxZeroShort" component={TaxVideo} durationInFrames={TAX_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="FourDayShort" component={WeekVideo} durationInFrames={WEEK_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="KonbiniNightShort" component={KonbiniVideo} durationInFrames={KONBINI_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="FujiNarrShort" component={FujinVideo} durationInFrames={FUJIN_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="MosquitoShort" component={MosqVideo} durationInFrames={MOSQ_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="Day30Short" component={Day30Video} durationInFrames={DAY30_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HibernateShort" component={HiberVideo} durationInFrames={HIBER_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="NoPhoneShort" component={NoPhoneVideo} durationInFrames={NOPHONE_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HalfPopShort" component={HalfPopVideo} durationInFrames={HALFPOP_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="NeutronStarShort" component={NStarVideo} durationInFrames={NSTAR_TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="FukuokaShort" component={FkVideo} durationInFrames={FK_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="DaniShort" component={DaniVideo} durationInFrames={DANI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HaeShort" component={HaeVideo} durationInFrames={HAE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="NemuShort" component={NemuVideo} durationInFrames={NEMU_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="HokkaidoLong" component={HokkaidoVideo} durationInFrames={HK_TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="SakeLong" component={SakeVideo} durationInFrames={SAKE_TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="JitenLong" component={JitenVideo} durationInFrames={JITEN_TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{withSfx: true, withBgm: true}} />
    <Composition id="JitenTest" component={JitenTest} durationInFrames={60} fps={FPS} width={1920} height={1080} />
    <Composition id="BhTest" component={BhTest} durationInFrames={90} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="BhMapTest" component={BhMapTest} durationInFrames={60} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="SunLong" component={SunLongVideo} durationInFrames={TOTAL_L} fps={FPS} width={LW} height={LH} defaultProps={{withSfx: true, withBgm: true}} />
  </>
);
