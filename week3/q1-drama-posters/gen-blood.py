# 제목 「삼재」에 튄 핏방울 그림(posters/blood.svg)을 만들어요: python gen-blood.py
import random, math
random.seed(33); R = random.random
def drop(x, y, r, a=0, st=1):
    # 튄 방향으로 꼬리가 가늘어지는 물방울
    L = r * st * 2.2; c, s = math.cos(a), math.sin(a)
    return f'<path d="M{x-c*L:.1f} {y-s*L:.1f}Q{x-s*r:.1f} {y+c*r:.1f} {x+c*r:.1f} {y+s*r:.1f}Q{x+s*r:.1f} {y-c*r:.1f} {x-c*L:.1f} {y-s*L:.1f}Z"/>' if st > 1.25 else f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}"/>'
def splat(cx, cy, size, n, d0, spread):
    k = 34; pts = []
    for i in range(k):
        a = i / k * 2 * math.pi; rr = size * (.55 + .25 * R()) * (1.9 if R() < .16 else 1)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    d = f'M{(pts[-1][0]+pts[0][0])/2:.1f} {(pts[-1][1]+pts[0][1])/2:.1f}'
    for i, (x, y) in enumerate(pts):
        nx, ny = pts[(i + 1) % k]; d += f'Q{x:.1f} {y:.1f} {(x+nx)/2:.1f} {(y+ny)/2:.1f}'
    out = [f'<path d="{d}Z"/>']
    for _ in range(n):
        a = d0 + (R() + R() - 1) * spread; dist = size * (.9 + 8 * R() ** 1.7)
        out.append(drop(cx + math.cos(a) * dist, cy + math.sin(a) * dist, max(.5, size * (.03 + .2 * R() ** 4)), a, 1 + R() * 1.6))
    return out
def drip(x, y, l, w):
    return f'<path d="M{x-w*1.5} {y}Q{x-w*.5} {y+5} {x-w*.45} {y+l}A{w*.75} {w*1.1} 0 1 0 {x+w*.45} {y+l}Q{x+w*.5} {y+5} {x+w*1.5} {y}Z"/>'
dark = splat(333, 116, 14, 130, -.5, 2) + splat(176, 166, 11, 100, 2.6, 1.8) + splat(252, 128, 5, 46, -1.2, 3)
red = [drip(*d) for d in [(337, 168, 44, 2.3), (332, 168, 22, 1.5), (207, 172, 33, 2), (225, 172, 20, 1.5)]]
open("posters/blood.svg", "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 280"><g fill="#8f120a">' + "".join(dark) + '</g><g fill="#d63a24">' + "".join(red) + '</g></svg>')
