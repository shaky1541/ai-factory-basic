# 5차 그림에서 교수님 머리 부분만 낮추고 옆머리를 살짝 안으로 모아 짧은 머리로 만들어요. (그림값 없음)
from pathlib import Path
import numpy as np
from PIL import Image

def sample(c, y, x):  # 이웃한 네 점을 섞어 읽기
    y = y.clip(0, c.shape[0] - 1.001); x = x.clip(0, c.shape[1] - 1.001)
    i, j = y.astype(int), x.astype(int); a, b = y - i, x - j
    return (c[i, j] * (1 - b) + c[i, j + 1] * b) * (1 - a) + (c[i + 1, j] * (1 - b) + c[i + 1, j + 1] * b) * a

d = Path(__file__).parent / "시안"
im = np.array(Image.open(d / "5차.png").convert("RGB")).astype(float)
H, W = im.shape[:2]
for cx, cy, r in [(205, 451, 10), (400, 436, 14)]:  # 늘어나 보이는 눈송이는 미리 지우기
    side = -1 if cx < 300 else 1
    im[cy - r:cy + r, cx - r:cx + r] = np.median(im[cy - r:cy + r, cx + side * 2 * r - r:cx + side * 2 * r + r], axis=(0, 1))
yy, xx = np.mgrid[0:H, 0:W].astype(float)
top, new, keep, sky = 406, 438, 500, 300        # 머리 꼭대기, 낮춘 꼭대기, 그대로 둘 눈썹 위, 하늘 시작
ymap = np.interp(np.arange(H), [0, sky, new, keep, H], [0, sky, top, keep, H])[:, None]
fade = np.clip(np.minimum((xx - 190) / 22, (415 - xx) / 22), 0, 1)
sy = yy + (ymap - yy) * fade
# 옆머리: 가운데(302)에서 바깥으로 갈수록 조금 더 안쪽으로
v = np.clip((yy - 400) / 35, 0, 1) * np.clip((512 - yy) / 30, 0, 1)
r = np.abs(xx - 302)
w = np.clip((r - 45) / 35, 0, 1) * np.clip((112 - r) / 25, 0, 1)
sx = xx + np.sign(xx - 302) * 6 * v * w
out = np.stack([sample(im[..., c], sy, sx) for c in range(3)], -1)
Image.fromarray(out.clip(0, 255).astype("uint8")).save(d / "8차.png")
a = Image.open(d / "5차.png").crop((170, 370, 440, 640)); b = Image.open(d / "8차.png").crop((170, 370, 440, 640))
c = Image.new("RGB", (1100, 540)); c.paste(a.resize((540, 540)), (0, 0)); c.paste(b.resize((540, 540)), (560, 0)); c.save(d / "머리비교.png")
