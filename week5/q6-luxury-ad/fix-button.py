# 광고 컷의 단추 자리 고치기: 오른쪽 단추를 떼어 양쪽 고리 끝에 하나씩 달아요. (비용 없음)
# 사용법: python fix-button.py <고칠 그림> <저장할 그림>
import sys
from PIL import Image, ImageDraw, ImageFilter
im = Image.open(sys.argv[1]).convert("RGB"); o = im.copy()

def ellipse_mask(size, box, blur):
    m = Image.new("L", size, 0); ImageDraw.Draw(m).ellipse(box, fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur))

def cover(box, dx, dy=0, blur=3):  # 옆의 털을 가져와 덮기
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle(box, 8, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(blur))
    s = Image.new("RGB", im.size); s.paste(o, (-dx, -dy)); im.paste(s, (0, 0), m)

cx, cy, rx, ry = 686, 322, 14, 18
btn = o.crop((cx-24, cy-24, cx+24, cy+24))
mask = ellipse_mask(btn.size, (24-rx, 24-ry, 24+rx, 24+ry), 0.7)
cover((650, 300, 708, 345), 0, -46)   # 원래 단추
cover((680, 340, 697, 372), -24)   # 남는 끈

def put(x, y, k):
    n = round(48*k); b = btn.resize((n, n), Image.LANCZOS); m = mask.resize((n, n), Image.LANCZOS)
    sh = Image.new("L", im.size, 0); sh.paste(m.point(lambda v: v*0.45), (x-n//2+2, y-n//2+4))
    im.paste((60, 35, 30), (0, 0), sh.filter(ImageFilter.GaussianBlur(3)))
    im.paste(b, (x-n//2, y-n//2), m)
put(467, 369, 1.15)
put(690, 376, 1.0)
im.save(sys.argv[2])
