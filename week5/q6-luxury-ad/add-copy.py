# ad-raw.mp4의 마지막 2초에 광고 문구를 얇은 흰 글자로 얹어 ad.mp4로 저장해요. (비용 없음, ffmpeg 필요)
import os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont
W, H, CX = 1344, 768, 1090
LINES, GAP, SPACE = ["단추 하나로,", "다른 계절이 된다"], 74, 5
font = ImageFont.truetype("C:/Windows/Fonts/NotoSerifKR-VF.ttf", 42)
font.set_variation_by_axes([300])
im = Image.new("RGBA", (W, H), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
for i, line in enumerate(LINES):
    w = sum(d.textlength(c, font) + SPACE for c in line) - SPACE
    x = CX - w / 2
    for c in line:
        d.text((x, 290 + i * GAP), c, font=font, fill=(255, 255, 255, 240)); x += d.textlength(c, font) + SPACE
with tempfile.TemporaryDirectory() as t:
    png = os.path.join(t, "copy.png"); im.save(png)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "ad-raw.mp4", "-loop", "1", "-framerate", "24", "-i", png,
        "-filter_complex", "[1]fade=in:st=3.1:d=0.8:alpha=1[t];[0][t]overlay=shortest=1,format=yuv420p[v];[0:a]afade=out:st=4.7:d=0.46[a]",
        "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "ad.mp4"], check=True)
