# 2차 시안에서 교수님 머리를 지우고, 같은 그림 속 제자 캐릭터의 머리를 그 자리에 붙여 밑그림을 만들어요.
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
d = Path(__file__).parent / "시안"
im = np.array(Image.open(d / "2차_뾰족.png").convert("RGB")).astype(float)
src = im.copy()
for y in range(300, 572):                      # 하늘색으로 지우기
    im[y, 203:395] = np.median(src[y, 405:425], axis=0)
y0, y1, x0, x1 = 444, 622, 472, 660            # 제자 머리
h = src[y0:y1, x0:x1]
blue = (h[..., 2] > h[..., 0] + 35) & (h[..., 2] > 90)
m = Image.fromarray(((~blue) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1))
m = np.array(m)[..., None] / 255.0
ty, tx = 412, 206
im[ty:ty + h.shape[0], tx:tx + h.shape[1]] = h * m + im[ty:ty + h.shape[0], tx:tx + h.shape[1]] * (1 - m)
Image.fromarray(im.astype("uint8")).save(d / "밑그림.png")
