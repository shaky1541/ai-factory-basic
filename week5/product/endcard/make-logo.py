"""banana-milk.jpg의 병 글자를 평평하게 펴서 투명 PNG(brand.png 로고, name.png 제품명)로 만든다. 사용법: python make-logo.py"""
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
os.chdir(os.path.dirname(os.path.abspath(__file__)))
im = np.asarray(Image.open("../banana-milk.jpg").convert("RGB")).astype(float)
# 병 표면(원뿔대)을 평면으로 편다. 좌표는 원본을 (255,310)에서 잘라 3배 한 기준
v, u = np.mgrid[120:760, -1180:1180]
R = 785 + 0.24 * (v - 400)
th = u / 840
x, y = 861 + R * np.sin(th), v - 0.35 * R * (1 - np.cos(th))
flat = np.stack([nd.map_coordinates(im[..., c], [y / 3 + 310, x / 3 + 255], order=3, mode="nearest") for c in range(3)], -1)
flat = nd.gaussian_filter(flat, (2.0, 2.0, 0))
r, g, b = np.moveaxis(flat, -1, 0)
step = lambda a, lo, hi: np.clip((a - lo) / (hi - lo), 0, 1)
bg = nd.gaussian_filter(nd.maximum_filter(nd.gaussian_filter(r, 4)[::4, ::4], 41), 12).repeat(4, 0).repeat(4, 1)
dark = r / bg                               # 빨강 채널에서 초록 글자만 어둡다
mid = np.interp(np.arange(r.shape[1]), [1690, 1800, 2050, 2200], [.64, .74, .74, .78]) * np.ones_like(r)  # '우유'는 가는 외곽선이라 기준을 느슨하게
mid[:235] = .58                             # 작은 '빙그레'는 획이 붙지 않게 엄격하게
green = 1 - step(dark, mid - .05, mid + .05)
red = step(r - g, 125, 150)                 # 빨간 B 마크
GREEN, RED, WHITE = (62, 155, 28), (230, 32, 24), (255, 255, 255)

def sticker(mask_g, mask_r, out, border=16):
    pad = border + 8
    mg, mr = np.pad(mask_g, pad), np.pad(mask_r, pad)
    ink = np.maximum(mg, mr)
    # 작은 얼룩 제거
    lab, n = nd.label(ink > .5)
    big = np.isin(lab, 1 + np.flatnonzero(nd.sum(ink > .5, lab, range(1, n + 1)) > 500))
    ink = ink * nd.binary_dilation(big, iterations=4)
    ys, xs = np.where(ink > .5)
    s = np.s_[ys.min() - pad:ys.max() + pad, xs.min() - pad:xs.max() + pad]
    # 흰 테두리: 글자를 둥글게 넓히고 안쪽 구멍도 흰색으로 채움
    solid = nd.binary_fill_holes(big)
    edge = np.clip(border + .5 - nd.distance_transform_edt(~solid), 0, 1)
    gaps, k = nd.label(edge < .5)           # 글자 사이 작은 틈도 흰색으로
    edge[np.isin(gaps, 1 + np.flatnonzero(nd.sum(edge < .5, gaps, range(1, k + 1)) < 3000))] = 1
    color = np.where((mr > mg)[..., None], RED, GREEN)
    rgb = color * ink[..., None] + np.array(WHITE) * (1 - ink[..., None])
    a = np.maximum(edge, ink) * 255
    Image.fromarray(np.dstack([rgb, a])[s].clip(0, 255).astype("uint8"), "RGBA").save(out)

if os.environ.get("DBG"): Image.fromarray(flat.clip(0, 255).astype("uint8")).save(os.environ["DBG"] + "/flat.png")
def region(m, y0, y1, x0, x1):
    o = np.zeros_like(m); o[y0:y1, x0:x1] = m[y0:y1, x0:x1]; return o
sticker(region(green, 20, 232, 600, 1420), region(red, 20, 232, 600, 1420), "brand.png")
sticker(region(green, 238, 640, 95, 2322), np.zeros_like(red), "name.png")
