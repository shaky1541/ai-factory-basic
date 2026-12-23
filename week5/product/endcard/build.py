"""광고 + 미소 장면 + 빙그레 로고·제품명 오버레이 -> ../banana-milk-ad-logo.mp4. 사용법: python build.py (ffmpeg 필요)"""
import os, subprocess, math
from PIL import Image, ImageFilter
os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1344, 768, 24
MAIN, TOTAL = 12.25, 15.0
T_LOGO, T_NAME = 12.3, 12.55                # 대사가 끝난 직후 등장
def load(f, w):
    im = Image.open(f); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    pad = 24; c = Image.new("RGBA", (im.width + 2*pad, im.height + 2*pad))
    sh = Image.new("RGBA", c.size, (20, 40, 20, 0)); sh.putalpha(Image.new("L", c.size, 0))
    a = Image.new("L", c.size, 0); a.paste(im.getchannel("A"), (pad, pad + 5))
    sh.putalpha(a.filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * .45)))
    c.alpha_composite(sh); c.alpha_composite(im, (pad, pad)); return c
brand, name = load("brand.png", 300), load("name.png", 760)
def pop(t, d=.45):                          # 살짝 커졌다 제자리로 돌아오는 등장
    if t <= 0: return 0, 0
    x = min(t / d, 1); s = 1 + 2.2 * (x - 1)**3 + 1.2 * (x - 1)**2
    return max(.01, s), min(t / .12, 1)
def put(fr, im, cx, cy, t):
    s, a = pop(t)
    if a == 0: return
    g = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    if a < 1: g.putalpha(g.getchannel("A").point(lambda v: int(v * a)))
    fr.alpha_composite(g, (round(cx - g.width / 2), round(cy - g.height / 2)))
f = [f"[0:v]fps={FPS},setsar=1,format=yuv420p[m]",
     f"[1:v]scale={W}:{H},fps={FPS},trim=start_frame=1,setpts=PTS-STARTPTS,setsar=1,format=yuv420p[t]",
     f"[m][t]concat=n=2:v=1:a=0,trim=0:{TOTAL}[b];[b][2:v]overlay=format=auto,format=yuv420p[v]",
     # 이어지는 음악: 1컷에서 대사·효과음 없는 구간(3.3초~)을 가져와 끝에서 줄인다
     f"[0:a]asplit[a0][a1];[a0]atrim=0:{MAIN}[x];[a1]atrim=3.3:6.1,asetpts=PTS-STARTPTS[y]",
     f"[x][y]acrossfade=d=0.05,apad,atrim=0:{TOTAL},afade=out:st={TOTAL-1}:d=1,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]"]
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-i", "../banana-milk-ad.mp4", "-i", "tail.mp4",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
    "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-preset", "medium",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "../banana-milk-ad-logo.mp4"], stdin=subprocess.PIPE)
blank = Image.new("RGBA", (W, H)).tobytes()
for i in range(round(TOTAL * FPS)):
    t = i / FPS
    if t < T_LOGO: p.stdin.write(blank); continue
    fr = Image.new("RGBA", (W, H))
    put(fr, name, W / 2, 668, t - T_NAME)
    put(fr, brand, W / 2, 550, t - T_LOGO)
    p.stdin.write(fr.tobytes())
p.stdin.close(); assert p.wait() == 0; print("완료 banana-milk-ad-logo.mp4")
