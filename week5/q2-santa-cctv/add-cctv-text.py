# 첫 장면에 CCTV 글자 넣기 (무료). 사용: python add-cctv-text.py
from PIL import Image, ImageDraw, ImageFont
im = Image.open("images/_drafts/first-frame_day_notext_v2.png").convert("RGB")
W, H = im.size
h = W * 9 // 16
im = im.crop((0, H - h, W, H)).resize((1280, 720), Image.LANCZOS)
f = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 26)
d = ImageDraw.Draw(im)
d.text((28, 22), "CAM 01", font=f, fill="white", stroke_width=2, stroke_fill="black")
d.text((1252, 22), "2026.12.25 13:14", font=f, fill="white", stroke_width=2, stroke_fill="black", anchor="ra")
im.save("first-frame.png")
