# 日本まわりの高解像度テクスチャ（約1km/ピクセル）を作る
#   陸と海の形：scripts/data/globe_land_mask.npz（GLOBE 1km 陸地マスク／global-land-mask パッケージ由来）
#   色：NASA GIBS の Blue Marble（地形の陰影・海底地形つき）と VIIRS Black Marble（夜の灯り）
#        scripts/data/gibs/ にタイル（10度×10度、1200px）を置く。取得は scripts/fetch-gibs.sh
#   出力：public/tex/earth/jp_day.jpg, jp_night.jpg, jp_aux.png（R=陸）
#         消える版：jp_day_<set>.jpg, jp_night_<set>.jpg, jp_aux_<set>.png（R=残った陸, G=消える範囲）
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

D = 'public/tex/earth/'
LON0, LON1, LAT0, LAT1 = 118.0, 158.0, 18.0, 48.0
N = 120  # 1度あたりのピクセル
W, H = int((LON1 - LON0) * N), int((LAT1 - LAT0) * N)
print('size', W, H)

g = np.load('scripts/data/globe_land_mask.npz')
lat, lon, water = g['lat'], g['lon'], g['mask']
i0 = int(np.argmin(abs(lat - LAT1))); j0 = int(np.argmin(abs(lon - LON0)))
land = ~water[i0:i0 + H, j0:j0 + W]

# 画素の中心の経度・緯度
lons = LON0 + (np.arange(W) + 0.5) / N
lats = LAT1 - (np.arange(H) + 0.5) / N


def sample_global(img, order=3):
    """全球画像（正距円筒）を、この範囲・解像度で取り出す"""
    a = np.asarray(img).astype(np.float32)
    gh, gw = a.shape[:2]
    X = (lons + 180) / 360 * gw - 0.5
    Y = (90 - lats) / 180 * gh - 0.5
    YY, XX = np.meshgrid(Y, X, indexing='ij')
    out = np.stack([nd.map_coordinates(a[..., c], [YY, XX], order=order, mode='nearest') for c in range(a.shape[2])], -1)
    return out


def split_fill(img, landfrac_lo):
    """低解像度の全球画像を、陸だけの色・海だけの色にわけて、すき間を近くの色で埋める"""
    a = np.asarray(img).astype(np.float32)
    gh, gw = a.shape[:2]
    # 低解像度の格子ごとの陸の割合（このあたりだけ計算）
    x0 = int((LON0 - 3 + 180) / 360 * gw); x1 = int((LON1 + 3 + 180) / 360 * gw)
    y0 = int((90 - LAT1 - 3) / 180 * gh); y1 = int((90 - LAT0 + 3) / 180 * gh)
    sub = a[y0:y1, x0:x1]
    r0 = int(round(y0 * 180 / gh * 120)); r1 = int(round(y1 * 180 / gh * 120))
    c0 = int(round(x0 * 360 / gw * 120)); c1 = int(round(x1 * 360 / gw * 120))
    big = (~water[r0:r1, c0:c1]).astype(np.float32)
    big = nd.uniform_filter(big, size=int(43200 / gw))
    fr = nd.zoom(big, ((y1 - y0) / big.shape[0], (x1 - x0) / big.shape[1]), order=1)[: y1 - y0, : x1 - x0]
    res = {}
    for name, sel in (('land', fr > landfrac_lo), ('sea', fr < 0.02)):
        idx = nd.distance_transform_edt(~sel, return_distances=False, return_indices=True)
        filled = sub[idx[0], idx[1]]
        full = a.copy()
        full[y0:y1, x0:x1] = filled
        res[name] = sample_global(Image.fromarray(np.clip(full, 0, 255).astype(np.uint8)))
    return res


rng = np.random.default_rng(3)


def noise(scale_px, seed):
    r = np.random.default_rng(seed)
    h, w = H // scale_px + 3, W // scale_px + 3
    z = r.random((h, w)).astype(np.float32)
    return nd.zoom(z, scale_px, order=3)[:H, :W]


def fbm():
    n = noise(64, 1) * 0.45 + noise(16, 2) * 0.3 + noise(5, 3) * 0.17 + noise(2, 4) * 0.08
    return (n - n.mean()) / (n.std() + 1e-6)


def mosaic(layer):
    out = np.zeros((H, W, 3), np.uint8)
    for i in range(4):
        for j in range(3):
            t = np.asarray(Image.open(f'scripts/data/gibs/{layer}_{i}_{j}.jpg').convert('RGB'))
            out[j * 1200:(j + 1) * 1200, i * 1200:(i + 1) * 1200] = t
    return out


DAY = mosaic('BlueMarble_ShadedRelief_Bathymetry').astype(np.float32)
NIGHT = mosaic('VIIRS_Black_Marble').astype(np.float32)


def fill_from_sea(img, cut, seamask, night=False):
    """消えた陸を海にする：近くの海の色（中央値）を使い、ふちは浅く明るく・中ほど深く"""
    near = nd.binary_dilation(cut, iterations=60) & seamask
    deep = np.median(img[near], axis=0) if near.any() else np.array([10, 30, 80], np.float32)
    dist = nd.distance_transform_edt(cut)
    idx = nd.distance_transform_edt(~seamask, return_distances=False, return_indices=True)
    nearest = img[idx[0], idx[1]]
    nearest = np.stack([nd.gaussian_filter(nearest[..., c], 4) for c in range(3)], -1)
    w = (0 if night else 1) * np.exp(-dist / 10.0)[..., None]
    water = nearest * w + deep * (1 - w)
    k = nd.gaussian_filter(cut.astype(np.float32), 1.0)[..., None]
    return img * (1 - k) + water * k


def save(suffix, landm, cutm=None):
    d, n = DAY.copy(), NIGHT.copy()
    if cutm is not None:
        sea = ~nd.binary_dilation(land, iterations=5)
        d = fill_from_sea(d, cutm, sea)
        n = fill_from_sea(n, cutm, ~nd.binary_dilation(land, iterations=12), night=True)
    Image.fromarray(np.clip(d, 0, 255).astype(np.uint8)).save(D + f'jp_day{suffix}.jpg', quality=92)
    Image.fromarray(np.clip(n, 0, 255).astype(np.uint8)).save(D + f'jp_night{suffix}.jpg', quality=92)
    aux = np.zeros((H, W, 3), np.uint8)
    aux[..., 0] = np.clip(nd.gaussian_filter(landm.astype(np.float32), 0.7) * 255, 0, 255)
    if cutm is not None:
        aux[..., 1] = np.clip(nd.gaussian_filter(cutm.astype(np.float32), 1.5) * 255, 0, 255)
    Image.fromarray(aux).save(D + f'jp_aux{suffix}.png')
    print('saved', suffix or 'base')


def poly_mask(polys):
    im = Image.new('L', (W, H), 0)
    dr = ImageDraw.Draw(im)
    for P in polys:
        dr.polygon([((lo - LON0) * N, (LAT1 - la) * N) for lo, la in P], fill=255)
    return np.asarray(im) > 0


def box(lo0, lo1, la0, la1):
    return [(lo0, la0), (lo1, la0), (lo1, la1), (lo0, la1)]


SETS = {
    'hk': [[(139.3, 41.33), (140.3, 41.32), (140.6, 41.45), (140.9, 41.63), (141.3, 41.64), (142.2, 41.6), (143.5, 41.7), (145.0, 42.5), (145.9, 42.9), (145.95, 43.45), (145.45, 43.72), (145.38, 44.0), (145.4, 44.5), (144.5, 44.6), (142.5, 45.6), (141.95, 45.7), (140.6, 45.6), (140.6, 44.8), (139.3, 43.2), (139.2, 42.0)]],
    'oki': [[(122.6, 23.6), (131.7, 23.6), (131.7, 26.3), (128.7, 26.3), (128.7, 27.05), (128.35, 27.3), (128.35, 28.2), (127.3, 28.2), (122.6, 26.3)]],
    'kt': [[(134.86, 35.55), (134.9, 35.72), (135.1, 35.86), (135.35, 35.86), (135.42, 35.62), (135.45, 35.55), (135.47, 35.48), (135.60, 35.42), (135.75, 35.38), (135.85, 35.33), (135.90, 35.28), (135.85, 35.10), (135.88, 35.00), (135.90, 34.92), (135.95, 34.85), (136.05, 34.78), (135.98, 34.72), (135.85, 34.71), (135.70, 34.80), (135.62, 34.88), (135.55, 34.95), (135.48, 35.00), (135.42, 35.02), (135.30, 35.05), (135.20, 35.10), (135.10, 35.20), (135.00, 35.30), (134.95, 35.40)]],
    'os': [[(135.42, 34.69), (135.40, 34.90), (135.45, 35.0), (135.52, 35.05), (135.58, 34.98), (135.62, 34.92), (135.68, 34.88), (135.72, 34.82), (135.68, 34.72), (135.66, 34.62), (135.68, 34.52), (135.65, 34.40), (135.60, 34.35), (135.50, 34.33), (135.40, 34.30), (135.25, 34.28), (135.10, 34.27), (135.15, 34.36), (135.18, 34.40), (135.20, 34.47), (135.30, 34.50), (135.36, 34.56), (135.38, 34.63)]],
    'ai': [[(136.70, 35.03), (136.68, 35.15), (136.72, 35.30), (136.85, 35.40), (137.00, 35.42), (137.10, 35.40), (137.30, 35.35), (137.45, 35.25), (137.60, 35.20), (137.70, 35.15), (137.84, 35.05), (137.75, 34.92), (137.62, 34.85), (137.55, 34.78), (137.48, 34.65), (137.30, 34.60), (137.00, 34.55), (136.83, 34.66), (136.75, 34.85)]],
    'fk': [[(130.05, 33.70), (130.10, 33.55), (130.20, 33.45), (130.35, 33.40), (130.45, 33.33), (130.40, 33.22), (130.36, 33.12), (130.42, 33.00), (130.55, 33.02), (130.75, 33.08), (130.92, 33.18), (130.98, 33.35), (131.05, 33.50), (131.20, 33.62), (131.10, 33.80), (131.00, 33.95), (130.95, 34.02), (130.85, 33.98), (130.70, 33.92), (130.50, 33.85), (130.35, 33.72), (130.20, 33.70)]],
    # 四国4県（徳島・香川・愛媛・高知）と、その島々。淡路島（兵庫）・本州・九州の陸は含めない
    'sk': [[(131.98, 33.38), (132.30, 33.05), (132.42, 32.70), (133.00, 32.62), (133.30, 32.95), (133.60, 33.42), (134.15, 33.18), (134.40, 33.50), (134.72, 33.80), (134.70, 34.05), (134.64, 34.15), (134.63, 34.25), (134.48, 34.32), (134.42, 34.45), (134.38, 34.565), (134.20, 34.575), (134.05, 34.50), (133.95, 34.465), (133.80, 34.42), (133.60, 34.30), (133.40, 34.30), (133.20, 34.21), (133.00, 34.285), (132.80, 34.16), (132.60, 34.02), (132.45, 33.86), (132.20, 33.60)]],
    'tk': [
        [(138.94, 35.75), (139.02, 35.90), (139.15, 35.88), (139.25, 35.85), (139.35, 35.80), (139.45, 35.80), (139.55, 35.78), (139.62, 35.80), (139.68, 35.78), (139.75, 35.82), (139.82, 35.82), (139.88, 35.78), (139.88, 35.70), (139.87, 35.65), (139.83, 35.60), (139.80, 35.55), (139.74, 35.53), (139.70, 35.56), (139.63, 35.60), (139.55, 35.63), (139.47, 35.62), (139.45, 35.55), (139.43, 35.50), (139.33, 35.53), (139.27, 35.60), (139.18, 35.62), (139.08, 35.65), (139.0, 35.70)],
        box(139.15, 140.0, 32.35, 34.85),  # 伊豆諸島
        box(140.6, 142.6, 24.0, 27.9),  # 小笠原諸島
        box(135.9, 136.3, 20.3, 20.6),  # 沖ノ鳥島
        box(153.8, 154.2, 24.1, 24.5),  # 南鳥島
    ],
}

import os
ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]
if not ONLY:
    save('', land)
for k, polys in SETS.items():
    if ONLY and k not in ONLY:
        continue
    pm = poly_mask(polys)
    cut = nd.binary_dilation(pm & land, iterations=3) & pm
    save('_' + k, land & ~cut, cut)
