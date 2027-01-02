"""photos/01~07.jpg 와 captions.md 를 엮어 highlight.mp4 를 만든다. (AI 생성 없음, 편집만)

실행: python make_video.py   (필요: ffmpeg, pip install pillow numpy)
자막과 길이는 captions.md 의 표만 고치고 다시 실행하면 바뀐다.
"""
import math, os, random, re, subprocess
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

HERE = Path(__file__).parent
W, H, FPS, FADE = 1080, 1920, 30, 0.5      # 세로 영상, 겹쳐 넘어가는 시간(초)
LINE1, LINE2 = 84, 112                     # 자막 글자 크기 (첫 줄, 둘째 줄)
CARD_W, CARD_H, CARD_Y = 1000, 1340, 760   # 사진이 가장 커졌을 때 크기, 사진 가운데 높이
TEXT_Y = 1590                              # 자막 가운데 높이
WHITE, GOLD = (255, 255, 255), (255, 208, 92)
# 배경에 찍힌 모르는 사람 얼굴은 흐리게 (사진 크기에 대한 비율: 왼쪽, 위, 오른쪽, 아래)
BLUR = {"02": (0.855, 0.245, 0.935, 0.305)}

# 마지막 장면에 떼로 나오는 음식: 사진에서 음식만 오려낼 테두리 (긴 변이 2000일 때의 좌표)
FOODS = [
    ("01", [(260,700),(350,540),(420,470),(520,350),(700,240),(830,0),(1090,0),(1020,180),(950,300),(1100,295),
            (1300,390),(1440,520),(1480,650),(1520,740),(1560,870),(1650,1150),(1600,1250),(1400,1320),(1330,1500),
            (600,1500),(400,1430),(260,1270),(250,1050),(330,900),(260,790)]),
    ("02", [(400,320),(560,300),(715,330),(720,480),(800,760),(810,880),(790,1500),(740,1620),(550,1660),(350,1610),
            (285,1500),(275,820),(340,640),(395,470)]),
    ("03", [(0,700),(100,600),(250,530),(450,465),(560,475),(760,600),(900,700),(985,850),(950,1000),(940,1230),
            (800,1370),(540,1535),(440,1510),(250,1480),(100,1410),(0,1310)]),
    ("04", [(215,1130),(250,990),(380,930),(600,860),(740,840),(850,790),(1140,835),(1165,900),(1300,1000),(1420,1090),
            (1425,1290),(1300,1450),(1100,1530),(850,1570),(600,1540),(400,1450),(260,1320)]),
    ("05", [(20,1330),(30,1180),(180,930),(330,760),(500,650),(700,625),(980,640),(1130,690),(1200,820),(1420,1000),
            (1500,1060),(1500,1400),(1350,1530),(1100,1600),(850,1640),(600,1600),(330,1630),(280,1560),(300,1300),
            (250,1270),(120,1405)]),
    ("06", [(600,480),(690,450),(950,475),(1060,470),(1210,495),(1280,560),(1295,760),(1270,1000),(1260,1200),
            (1200,1340),(1030,1425),(850,1405),(720,1320),(650,1230),(610,1000),(570,820),(548,640),(560,560)]),
    ("07", [(560,390),(680,430),(800,580),(880,780),(905,950),(870,1160),(780,1310),(640,1365),(500,1320),(400,1170),
            (330,970),(310,780),(340,580),(430,440)]),
    ("08", [(75,850),(110,770),(200,735),(400,700),(680,690),(880,740),(1000,820),(1065,930),(1030,1040),(900,1120),
            (700,1180),(450,1210),(250,1180),(170,1100),(155,1000),(180,960),(100,930)]),
    ("08", [(1000,760),(1040,640),(1130,560),(1250,515),(1400,500),(1510,515),(1630,600),(1700,680),(1715,760),
            (1670,870),(1600,910),(1490,1000),(1370,1000),(1180,990),(1150,940),(1060,900),(1010,840)]),
]

# 마지막 장면을 여는 사진 (극장 화면만 남기고 위아래 검은 부분은 뺀다). 안 쓰려면 MOVIE = None
MOVIE, MOVIE_CROP, MOVIE_SEC = "_extra/movie1", (0, 0.215, 1, 0.765), 1.7

FONT = next(p for p in [
    Path.home() / "AppData/Local/Microsoft/Windows/Fonts/Freesentation-9Black.ttf",
    Path("C:/Windows/Fonts/malgunbd.ttf")] if p.exists())


def read_captions():
    rows = []
    for line in (HERE / "captions.md").read_text(encoding="utf-8").splitlines():
        m = re.match(r"\|\s*(제목|마지막|\d\d)\s*\|(.+)\|\s*([\d.]+)\s*\|", line)
        if m:
            rows.append((m[1], [s.strip() for s in m[2].split("/")], float(m[3])))
    return rows


def load(name):
    img = ImageOps.exif_transpose(Image.open(HERE / "photos" / f"{name}.jpg")).convert("RGB")
    if name in BLUR:
        w, h = img.size
        l, t, r, b = BLUR[name]
        mask = Image.new("L", img.size, 0)
        ImageDraw.Draw(mask).ellipse((l * w, t * h, r * w, b * h), fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(w * 0.006))
        img.paste(img.filter(ImageFilter.GaussianBlur(w * 0.02)), (0, 0), mask)
    return img


def text_layer(lines, sizes, colors, cy):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fonts = []
    for s, size in zip(lines, sizes):      # 화면 밖으로 나가면 글자를 줄인다
        f = ImageFont.truetype(str(FONT), size)
        while f.getlength(s) > W - 110:
            size -= 2
            f = ImageFont.truetype(str(FONT), size)
        fonts.append(f)
    heights = [f.size * 1.18 for f in fonts]
    def draw(target, dy=0, **kw):
        d, y = ImageDraw.Draw(target), cy - sum(heights) / 2
        for s, f, h, c in zip(lines, fonts, heights, colors):
            d.text((W / 2, y + h / 2 + dy), s, font=f, anchor="mm", **(kw or
                   dict(fill=c, stroke_width=7, stroke_fill=(20, 14, 8))))
            y += h
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw(shadow, 8, fill=(0, 0, 0, 220), stroke_width=12, stroke_fill=(0, 0, 0, 220))
    layer.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))
    draw(layer)
    return layer


def backdrop(img, dark):
    bg = ImageOps.fit(img, (W // 4, H // 4)).filter(ImageFilter.GaussianBlur(14))
    bg = bg.resize((W, H), Image.BICUBIC)
    return Image.blend(bg, Image.new("RGB", (W, H), (12, 8, 6)), dark)


def ease(x):
    x = min(max(x, 0), 1)
    return x * x * (3 - 2 * x)


class PhotoScene:
    def __init__(self, name, lines, grow):
        img = load(name)
        k = min(CARD_W / img.width, CARD_H / img.height)
        self.card = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
        self.bg, self.grow = backdrop(img, 0.45), grow
        shade = np.zeros((H, W), np.uint8)
        shade[1300:] = (np.clip((np.arange(1300, H) - 1300) / 250, 0, 1) * 150).astype(np.uint8)[:, None]
        self.bg.paste((0, 0, 0), (0, 0), Image.fromarray(shade))
        self.text = text_layer(lines, [LINE1, LINE2], [WHITE, GOLD], TEXT_Y)

    def frame(self, t, dur):
        p = t / dur
        s = 0.90 + 0.10 * (p if self.grow else 1 - p)   # 천천히 다가가거나 멀어지기
        cw, ch = self.card.size
        ox, oy = W / 2 - cw * s / 2, CARD_Y - ch * s / 2
        # 소수점 단위로 옮겨서 떨림이 없게 한다
        m = (1 / s, 0, -ox / s, 0, 1 / s, -oy / s)
        out = self.bg.copy()
        moved = self.card.transform((W, H), Image.AFFINE, m, Image.BICUBIC)
        mask = Image.new("L", (cw, ch), 255).transform((W, H), Image.AFFINE, m, Image.BILINEAR)
        out.paste(moved, (0, 0), mask)
        a = ease((t - 0.25) / 0.35)
        dy = round(36 * (1 - a))
        out.paste(self.text, (0, dy), self.text.getchannel("A").point(lambda v: int(v * a)))
        return out


class TitleScene:
    def __init__(self, photo, lines, sizes):
        self.bg = backdrop(load(photo), 0.62)
        d = ImageDraw.Draw(self.bg)
        for y in (H / 2 - 235, H / 2 + 235):
            d.line((190, y, W - 190, y), fill=GOLD, width=5)
        self.text = text_layer(lines, sizes, [WHITE, GOLD], H / 2)
        rnd = random.Random(7)
        self.dots = [(rnd.random() * W, rnd.random() * H, rnd.uniform(4, 11),
                      rnd.uniform(60, 190), rnd.random() * 6) for _ in range(70)]

    def frame(self, t, dur):
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for x, y, r, v, ph in self.dots:   # 금색 꽃가루
            yy, xx = (y + v * t) % H, x + 18 * math.sin(t * 2 + ph)
            d.ellipse((xx - r, yy - r, xx + r, yy + r), fill=GOLD + (int(120 + 90 * math.sin(t * 5 + ph)),))
        out = self.bg.copy()
        out.paste(layer, (0, 0), layer)
        out.paste(self.text, (0, 0), self.text)
        return out


def sticker(name, pts, size=430, border=9):
    """사진에서 음식만 오려 흰 테두리 스티커로 만든다."""
    img = load(name)
    k = max(img.size) / 2000
    pts = [(x * k, y * k) for x, y in pts]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    box = (int(min(xs)), int(min(ys)), int(max(xs)), int(max(ys)))
    z = size / max(box[2] - box[0], box[3] - box[1])
    w, h = round((box[2] - box[0]) * z), round((box[3] - box[1]) * z)
    pad = border * 2
    food = Image.new("RGB", (w + pad * 2, h + pad * 2), "white")
    food.paste(img.crop(box).resize((w, h), Image.LANCZOS), (pad, pad))
    mask = Image.new("L", food.size, 0)
    ImageDraw.Draw(mask).polygon([((x - box[0]) * z + pad, (y - box[1]) * z + pad) for x, y in pts], fill=255)
    # 모서리를 둥글린 뒤, 바깥으로 넓힌 만큼을 흰 테두리로 쓴다
    mask = mask.filter(ImageFilter.GaussianBlur(7)).point(lambda v: min(255, max(0, (v - 118) * 12)))
    outer = mask.filter(ImageFilter.MaxFilter(border * 2 + 1)).filter(ImageFilter.GaussianBlur(1.2))
    out = Image.new("RGBA", food.size, (255, 255, 255, 0))
    out.paste((255, 255, 255, 255), (0, 0), outer)
    out.paste(food, (0, 0), mask)
    return out


class CreditsScene:
    """음식 스티커가 엔딩크레딧처럼 아래에서 떼로 올라온다."""
    ROW, COLS = 235, 4

    def __init__(self, lines, sizes, dur):
        self.bg, self.wait, self.movie = backdrop(load("01"), 0.7), 0.0, None
        if MOVIE:
            m = load(MOVIE)
            l, t, r, b = MOVIE_CROP
            m = m.crop((round(l * m.width), round(t * m.height), round(r * m.width), round(b * m.height)))
            self.bg, self.wait = backdrop(m, 0.6), MOVIE_SEC
            self.movie = m.resize((W, round(m.height * W / m.width)), Image.LANCZOS)
        self.text = text_layer(lines, sizes, [WHITE, GOLD], H / 2)
        stickers = [sticker(n, pts) for n, pts in FOODS]
        rnd, bag, self.items = random.Random(26), [], []
        for r in range(int((self.scroll(dur - self.wait) + 300) / self.ROW) + 1):
            for c in range(self.COLS):
                if not bag:
                    bag = rnd.sample(range(len(stickers)), len(stickers))
                img = stickers[bag.pop()]
                z = rnd.uniform(0.78, 1.0)
                img = img.resize((round(img.width * z), round(img.height * z)), Image.LANCZOS)
                x = (c + 0.5 + (0.25 if r % 2 else -0.25)) * W / self.COLS + rnd.uniform(-30, 30)
                self.items.append((img, x, H + 260 + r * self.ROW + rnd.uniform(-50, 50),
                                   rnd.uniform(-18, 18), rnd.uniform(5, 8), rnd.random() * 6))
        rnd.shuffle(self.items)

    @staticmethod
    def scroll(t):                         # 처음엔 우르르, 그다음엔 크레딧처럼 천천히
        return 2100 * (1 - (1 - min(t / 1.5, 1)) ** 3) + 260 * t

    def frame(self, t, dur):
        out = self.bg.copy()
        if self.movie:                     # 사진이 먼저 나오고, 음식들이 그 위를 덮는다
            z = 0.92 + 0.08 * min(t / (self.wait + 0.8), 1)
            m = self.movie.resize((round(self.movie.width * z), round(self.movie.height * z)), Image.BICUBIC)
            out.paste(m, ((W - m.width) // 2, (H - m.height) // 2))
        t -= self.wait
        up = self.scroll(max(0, t - 0.2))
        for img, x, y, tilt, speed, ph in self.items:
            yy = y - up
            if -330 < yy < H + 330:
                im = img.rotate(tilt + 9 * math.sin(t * speed + ph), Image.BICUBIC, expand=True)
                out.paste(im, (round(x - im.width / 2), round(yy - im.height / 2)), im)
        a = ease((t - 0.5) / 0.25)         # 글자는 쾅 하고 나타난다
        if a > 0:
            z = 1 + 0.5 * (1 - a)
            tx = self.text
            if z > 1:
                tx = tx.resize((round(W * z), round(H * z)), Image.BICUBIC)
                l, u = (tx.width - W) // 2, (tx.height - H) // 2
                tx = tx.crop((l, u, l + W, u + H))
            out.paste(tx, (0, 0), tx.getchannel("A").point(lambda v: int(v * a)))
        return out


def build():
    """captions.md 를 읽어 장면 목록 [(장면, 길이, 시작 시각)] 과 전체 길이를 만든다."""
    scenes, n, start = [], 0, 0.0
    for key, lines, dur in read_captions():
        if key == "제목":
            s = TitleScene("01", lines, [190, 124])
        elif key == "마지막":
            s = CreditsScene(lines, [176, 270], dur)
        else:
            s = PhotoScene(key, lines, n % 2 == 0)
            n += 1
        scenes.append((s, dur, start))
        start += dur - FADE
    return scenes, start + FADE


def setup():
    global SCENES, TOTAL
    SCENES, TOTAL = build()


def render(i):
    t, img = i / FPS, None
    for s, dur, st in SCENES:
        if st <= t < st + dur:
            f = s.frame(t - st, dur)
            img = f if img is None else Image.blend(img, f, ease((t - st) / FADE))
    if t > TOTAL - 0.4:                    # 끝에서 서서히 어두워지기
        img = Image.blend(img, Image.new("RGB", (W, H)), ease((t - TOTAL + 0.4) / 0.4))
    return img.tobytes()


def main():
    rows = read_captions()
    total = sum(r[2] for r in rows) - FADE * (len(rows) - 1)
    print(f"장면 {len(rows)}개, {total:.1f}초")
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
         "-c:v", "libx264", "-crf", "23", "-preset", "medium", "-colorspace", "bt709", "-color_primaries", "bt709",
         "-color_trc", "bt709", "-movflags", "+faststart", str(HERE / "highlight.mp4")], stdin=subprocess.PIPE)
    workers = max(1, min(6, (os.cpu_count() or 2) // 2))   # 여러 장면을 동시에 그려서 빨리 끝낸다
    with Pool(workers, initializer=setup) as pool:
        for frame in pool.imap(render, range(round(total * FPS)), chunksize=4):
            ff.stdin.write(frame)
    ff.stdin.close()
    if ff.wait():
        raise SystemExit("ffmpeg 오류")


if __name__ == "__main__":
    main()
