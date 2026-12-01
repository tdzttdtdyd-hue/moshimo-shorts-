# バージョンの呼び方

以降、完成版を次の名前で呼ぶ。

| 呼び方 | 中身 | コミット | 動画 |
|---|---|---|---|
| **バージョンA** | テイスト変更前の完成版。9シーン構成・37秒（1110フレーム）。明朝体のテーマ／「自転停止から」の経過時間、半透明のデータカード、物を指す吹き出し、画面下の字幕、BGM＋効果音 | `058e975`（Render v3 video） | `git show 058e975:out/moshimo_final.mp4 > version_A.mp4` |
| **バージョンB** | テイスト変更後の完成版。東京に立つ一人称・1カット・38秒（1140フレーム）。ミリ秒まで進む時計と早送り倍率、風・空のバッジ、明朝体の語り、数値カード・表、注意書き、BGM＋効果音。地球パネルなし・電柱は風下へ・縦書き看板の長音記号を修正済み | `7b99fec`（Re-render: no globe panel…） | 現在の `out/moshimo_final.mp4` |

- バージョンAのソースを見るとき：`git checkout 058e975 -- src`（作業後は `git checkout HEAD -- src` で戻す）
- バージョンAを作り直す場合は、別ブランチやフォルダに分けて作業する

## そのほかの作品

| 作品 | テイスト | ソース | 出力 |
|---|---|---|---|
| もしも1回ごとにスパイクの威力が2倍になっていったら？（40秒） | バージョンA | `src/volley/`（コンポジション `VolleyShort`）、企画 `docs/volley-plan.md` | `out/volley/volley_final.mp4` |
| もしも1円玉が毎日2倍に増えていったら？（50秒） | バージョンA | `src/coin/`（コンポジション `CoinShort`）、企画 `docs/coin-plan.md` | `out/coin/coin_final.mp4` |
| もしも太陽が地球からどんどん離れていったら？（42秒） | バージョンA | `src/sun/`（コンポジション `SunShort`）、企画 `docs/sun-plan.md` | `out/sun/sun_final.mp4` |
| もしも全人類が一列に並んだら？（45秒） | バージョンA | `src/line/`（コンポジション `LineShort`）、企画 `docs/line-plan.md` | `out/line/line_final.mp4` |
| もし人類が全員、堀大輔の生活を送ったら（48秒） | バージョンA | `src/hori/`（コンポジション `HoriShort`） | `out/hori/hori_final.mp4` |
| もしも月が地球に少しずつ近づいてきたら？（46秒） | バージョンA | `src/moon/`（コンポジション `MoonShort`） | `out/moon/moon_final.mp4` |
| もしも地球が立方体だったら？（48秒） | バージョンA | `src/cube/`（コンポジション `CubeShort`） | `out/cube/cube_final.mp4` |
| もし全人類のスマホが1日なくなったら（46秒） | バージョンA | `src/phone/`（コンポジション `PhoneShort`） | `out/phone/phone_final.mp4` |
| もしも無人島にワープしたら？（60秒） | バージョンA | `src/island/`（コンポジション `IslandShort`） | `out/island/island_final.mp4` |
| もしも1日だけペットと話せたら（50秒） | バージョンA | `src/pet/`（コンポジション `PetShort`） | `out/pet/pet_final.mp4` |
| もし1日だけ男女が入れ替わったら（45秒） | バージョンA | `src/swap/`（コンポジション `SwapShort`） | `out/swap/swap_final.mp4` |
| もしも地球の自転が徐々に速くなったら？（45秒） | バージョンA | `src/spin/`（コンポジション `SpinShort`） | `out/spin/spin_final.mp4` |
| もしも気圧がどんどん上がっていったら？（45秒） | バージョンA | `src/pressure/`（コンポジション `PressureShort`） | `out/pressure/pressure_final.mp4` |
| もし彼氏が別班だったら（76秒） | バージョンA | `src/beppan/`（コンポジション `BeppanShort`） | `out/beppan/beppan_final.mp4` |
| もしも1日だけ心の声が全部聞こえたら（58秒） | バージョンA | `src/heart/`（コンポジション `HeartShort`） | `out/heart/heart_final.mp4` |
| もしもブラックホールが東京に5秒間現れたら？（64秒） | バージョンA（作り込み版） | `src/bh/`（コンポジション `BhShort`） | `out/bh/bh_final.mp4` |
| もしも富士山が噴火したら？（60秒） | バージョンA（作り込み版） | `src/fuji/`（コンポジション `FujiShort`） | `out/fuji/fuji_final.mp4` |

書き出し：`COMP=VolleyShort OUT=out/volley FINAL=volley_final node scripts/render.mjs`
検証：`APP=verify/app-volley.tsx CHECK=out/volley/check node scripts/verify.mjs out/volley/volley_final.mp4`

### 長尺・横向き（1920×1080）

| 作品 | テイスト | ソース | 出力 |
|---|---|---|---|
| もしも太陽が地球からどんどん離れていったら？ 長尺版（制作中：序章＋第1章 100秒） | バージョンA（横向き） | `src/sunlong/`（コンポジション `SunLong`） | `out/sunlong/sunlong_final.mp4`（git には入れない） |

| もしも地球の自転が突然止まったら？（8分4秒・ナレーション VOICEVOX:青山龍星・字幕は全文） | リアル・緊迫感・少しSF（NASA の地球画像） | `src/jiten/`（コンポジション `JitenLong`） | `out/jiten/jiten_final.mp4`（git には入れない） |

ナレーション：`LD_LIBRARY_PATH=/opt/vv/venv/lib/python3.13/site-packages/voicevox_core /opt/vv/venv/bin/python scripts/make-narration.py src/jiten/narration.json public/narr/jiten src/jiten/timeline.json`
書き出し：`COMP=JitenLong OUT=out/jiten FINAL=jiten_final node scripts/render.mjs`
検証：`RES=1920x1080 MIN_SEC=470 MAX_SEC=500 APP=verify/app-jiten.tsx CHECK=out/jiten/check node scripts/verify.mjs out/jiten/jiten_final.mp4`

書き出し：`COMP=SunLong OUT=out/sunlong FINAL=sunlong_final node scripts/render.mjs`
検証：`RES=1920x1080 MIN_SEC=95 MAX_SEC=105 APP=verify/app-sunlong.tsx CHECK=out/sunlong/check node scripts/verify.mjs out/sunlong/sunlong_final.mp4`
| DigShort | もしも地球の真ん中まで掘り進めたら？ | バージョンA（作り込み版）・冒頭に断面の地球＋タイトル＋フック |
| KaShort | もしも蚊が絶滅したら？ | バージョンA（作り込み版）・冒頭に蚊の大アップ＋タイトル＋フック・オチD |
| UmiShort | もしも海の水が全部消えたら？ | バージョンA（作り込み版）・冒頭に海が引く絵＋タイトル＋フック・オチB |
| RefShort | もしもカップルの喧嘩に審判がつく世界だったら？ | バージョンA・冒頭に審判のイエローカード＋タイトル＋フック・オチA（ノーサイド） |
| NenShort | もしも頭の上に年収が表示される世界だったら？ | バージョンA・冒頭に交差点の年収表示＋金色の2億円・オチA |
| MojiShort | もしも1日の会話に文字数制限がある世界だったら？ | バージョンA・冒頭にあいさつで文字数が減る絵＋タイトル＋フック・オチD |
| NemuShort | もしも人類が眠らなくて良くなったら？ | バージョンA・冒頭に深夜3時の街＋タイトル＋フック・オチA（ずっとスマホ） |
| HaeShort | もしも地球上からハエがいなくなったら？ | バージョンA・冒頭に角砂糖の上のハエの大アップ＋タイトル＋フック（約15万種→0）・オチA（干しいものバレンタイン）・画面のブレなし |
| DaniShort | もしも地球上からダニがいなくなったら？ | バージョンA・冒頭に布団の繊維にしがみつくダニの大アップ＋タイトル＋フック（約5万種→0）・オチD（玄関を開けると落ち葉の山）・画面のブレなし |
| SuzuShort | もしもスズメバチが地球上から消えたら？ | バージョンA・冒頭にオオスズメバチの顔の大アップ（アゴをカチカチ）＋タイトル＋フック（刺されて亡くなる人 年間10人以上）・オチC（お花見の桜が丸はげ）・画面のブレなし |

## もしも北海道が無くなったら？（横・約10分）
- `out/hokkaido/hokkaido_final.mp4`（1920×1080 / 30fps / 611秒、Git LFS）
- 台本：ユーザー提供の構成順（OP→第1〜6章→エンディング）。人も消える設定。食卓の章を補強、流氷の説明を修正
- ナレーション：VOICEVOX:青山龍星（話者13）
- 検証：静止区間は吹雪の冒頭約1秒・基地消滅後の空白・トンネル冒頭のみ（演出上許容）。他は全項目合格
- 全編レンダー後、動きの少なかった地上シーン（畑・棚・食卓・空港・基地・トンネル・夜の街）のカメラ移動を強化し、該当区間だけ再レンダーして差し替え

## もしも北海道が無くなったら？（ショート・オチA：ポテチ売り場）
- `out/hks/hokkaido_short.mp4`（1080×1920 / 30fps / 52.9秒）
- 冒頭：宇宙から見た日本で北海道だけが赤く光って消える。フック「日本の国土の22%が消える」
- 流れ：消滅 → 約500万人 → ジャガイモ7割以上 → 生乳約6割 → 小麦6割以上 → 棚が空に・値上がり → 新千歳行き欠航（4964万人）→ 流氷 → オチ：コンビニのポテチ売り場に「販売休止」の札
- 本編の3D場面を StageSize で縦長に描き直して流用。検証すべて合格

## もしも沖縄県が消えたら？（ショート・オチA：天気予報の左下の枠）
- `out/oki/okinawa_short.mp4`（1080×1920 / 30fps / 54.6秒）
- 冒頭：宇宙から見た南の島々が赤く光って消える。フック「691の島が一瞬で消える」（国土地理院 2023年の数え方）
- 流れ：消滅・約146万人 → 最西端の与那国島 → パイナップル・さとうきび → ゴーヤ・もずく・黒糖 → 那覇行き欠航（2024年度 995万人）→ サンゴ礁 → 在日米軍専用施設の約7割 → オチ：天気予報の左下の「沖縄」の枠が海だけ
- 地球の画像では島が小さすぎるため、おもな島を OkiIslands で描き足し（形は単純化・やや大きめ）
- 検証：基地が消えたあとの霧の場面で約0.5秒の静止判定のみ（許容）。他は合格

## もしも東京都が無くなったら？（ショート・オチC：次の首都は…京都？）
- `out/tk/tokyo_short.mp4`（1080×1920 / 30fps / 46.2秒）
- 冒頭：夜の日本で東京の灯りが赤く光って消える。フック「日本人の約9人に1人が一瞬で消える」
- 流れ：消滅・1428万人（2025年12月）→ 国会・官邸・最高裁（千代田区）が消える → 都内総生産 全国の21.2%（2022年度）→ 新幹線「上り・東京行き」が運転見合わせ → 最南端の沖ノ鳥島・最東端の南鳥島も東京都 → オチ：首都を決めた法律はない → 大阪？名古屋？仙台？福岡？→ 京都？
- 検証すべて合格
- 日本まわりの地図を NASA GIBS の衛星画像（Blue Marble 地形陰影・海底地形つき／VIIRS Black Marble 夜の灯り）で約1km解像度に差し替えて作り直し

## もしも京都府が無くなったら？（ショート・オチC：東京の回の続き「次の首都は…大阪？」）
- `out/kt/kyoto_short.mp4`（1080×1920 / 30fps / 45.2秒）
- 冒頭：衛星画像の近畿で、京都府の形が赤く光って消える。フック「国宝の約2割が一瞬で消える」
- 流れ：消滅・約250万人（2025年国勢調査）→ 千本鳥居（京都市の観光客 5606万人・2024年）→ 国宝 242件／1150件、五重塔が光になって消える → 宇治の茶畑 → 2023年に移転した文化庁 → オチ：東京×・京都× → 名古屋？仙台？福岡？神戸？→ 大阪？
- 地図は NASA GIBS の高解像度画像（京都府の消える版を追加）。検証すべて合格

## もしも大阪府が無くなったら？（ショート・オチA：シリーズの続き「次の首都は…名古屋？」）
- `out/os/osaka_short.mp4`（1080×1920 / 30fps / 45.2秒）
- 冒頭：衛星画像の近畿で、大阪府の形が赤く光って消える。フック「約876万人が一瞬で消える」
- 流れ：消滅・876万人（2025年国勢調査）、面積2番目に小さく人口3番目 → 関西国際空港 → たこ焼きが鉄板から消える → 仁徳天皇陵古墳が堀に沈む → 大阪城が光になって消える → オチ：東京×京都×大阪× → 仙台？福岡？札幌？広島？→ 名古屋？
- 検証：たこ焼きが全部消えたあと約0.5秒の静止判定のみ（許容）。他は合格
