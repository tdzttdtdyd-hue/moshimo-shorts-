# 日本まわりの高解像度テクスチャ（約1km/ピクセル）を作る
#   陸と海の形：scripts/data/globe_land_mask.npz（GLOBE 1km 陸地マスク／global-land-mask パッケージ由来）
#   色：public/tex/earth/day.jpg・night.jpg（全球 4096px）を、陸は陸の色だけ・海は海の色だけで引き伸ばす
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


day = Image.open(D + 'day.jpg').convert('RGB')
night = Image.open(D + 'night.jpg').convert('RGB')
dc = split_fill(day, 0.5)
nc = split_fill(night, 0.3)
detail = fbm()
landcol = dc['land'] * (1 + 0.09 * detail[..., None])
landcol = np.clip(landcol, 0, 255)
seacol = dc['sea']
lights_land = nc['land']
lights_sea = nc['sea']
sparkle = np.clip(1 + 0.55 * (noise(3, 9) - 0.5) * 2 + 0.25 * (noise(1, 10) - 0.5) * 2, 0.2, 2.0)


def compose(landm, cut=None):
    lf = nd.gaussian_filter(landm.astype(np.float32), 0.7) if landm.dtype == bool else landm
    dist = nd.distance_transform_edt(lf < 0.5)  # 海岸からの距離（km くらい）
    shallow = np.exp(-dist / 5.0)[..., None] * (lf < 0.5)[..., None]
    sea = seacol * (1 - 0.35 * shallow) + np.array([70, 140, 160], np.float32) * 0.35 * shallow
    d = lf[..., None] * landcol + (1 - lf[..., None]) * sea
    lights = lights_land * sparkle[..., None]
    nlf = nd.gaussian_filter(lf, 1.2)[..., None]
    n = nlf * lights + (1 - nlf) * lights_sea * 0.6
    return np.clip(d, 0, 255).astype(np.uint8), np.clip(n, 0, 255).astype(np.uint8), lf


def save(suffix, landm, cutm=None):
    d, n, lf = compose(landm)
    Image.fromarray(d).save(D + f'jp_day{suffix}.jpg', quality=90)
    Image.fromarray(n).save(D + f'jp_night{suffix}.jpg', quality=90)
    aux = np.zeros((H, W, 3), np.uint8)
    aux[..., 0] = np.clip(lf * 255, 0, 255)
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
    'tk': [
        [(138.94, 35.75), (139.02, 35.90), (139.15, 35.88), (139.25, 35.85), (139.35, 35.80), (139.45, 35.80), (139.55, 35.78), (139.62, 35.80), (139.68, 35.78), (139.75, 35.82), (139.82, 35.82), (139.88, 35.78), (139.88, 35.70), (139.87, 35.65), (139.83, 35.60), (139.80, 35.55), (139.74, 35.53), (139.70, 35.56), (139.63, 35.60), (139.55, 35.63), (139.47, 35.62), (139.45, 35.55), (139.43, 35.50), (139.33, 35.53), (139.27, 35.60), (139.18, 35.62), (139.08, 35.65), (139.0, 35.70)],
        box(139.15, 140.0, 32.35, 34.85),  # 伊豆諸島
        box(140.6, 142.6, 24.0, 27.9),  # 小笠原諸島
        box(135.9, 136.3, 20.3, 20.6),  # 沖ノ鳥島
        box(153.8, 154.2, 24.1, 24.5),  # 南鳥島
    ],
}

save('', land)
for k, polys in SETS.items():
    cut = poly_mask(polys) & land
    save('_' + k, land & ~cut, cut)
