#!/usr/bin/env python3
"""단풍 RPG — 바닥·발판·사다리 도트 타일 생성기 (v39 화풍 통일)

캐릭터·배경과 같은 굵은 외곽선 + 셀 셰이딩 + 질감 디테일의 2D 애니메이션 도트
타일을 픽셀 단위로 직접 그려 public/assets/tiles/ 에 PNG로 저장한다.

산출물
  ground-<theme>.png   512x64  바닥 띠 (지면선 기준 위아래, 가로 반복)
  plat-<theme>.png     132x34  공중 발판 3분할 시트 [좌 30 | 가운데 72 | 우 30]
  ladder-wood.png       28x30  사다리 세로 반복 타일
  ladder-rope.png       22x36  밧줄 세로 반복 타일

사용:
  python3 tools/gen_tiles.py            # 생성 + 미리보기
  python3 tools/gen_tiles.py --no-prev  # 생성만
"""
import os
import sys
import math
import random
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets', 'tiles')
PREV = os.path.join(ROOT, 'docs', 'art')

GROUND_W, GROUND_H = 512, 72
GROUND_TOP = 8           # 지면선(플레이어 발) — 이 위로 풀이 솟는다
PLAT_W, PLAT_H = 132, 44
PLAT_MID = 72
PLAT_SY = 8              # 발판 윗면(플레이어 발) — 시트 위 8px는 풀잎


# ---------------------------------------------------------------- 그리기 도구
class Img:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)

    def px(self, x, y, c, al=255):
        x, y = int(x), int(y)
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        if al >= 255:
            self.a[y, x] = (c[0], c[1], c[2], 255)
            return
        d = self.a[y, x].astype(np.float32)
        sa = al / 255.0
        da = d[3] / 255.0
        oa = sa + da * (1 - sa)
        rgb = (np.array([c[0], c[1], c[2]], np.float32) * sa + d[:3] * da * (1 - sa)) / max(oa, 1e-4)
        self.a[y, x] = (int(np.clip(rgb[0], 0, 255)), int(np.clip(rgb[1], 0, 255)),
                        int(np.clip(rgb[2], 0, 255)), int(round(min(255, oa * 255))))

    def rect(self, x0, y0, x1, y1, c, al=255):
        x0, x1 = sorted((int(x0), int(x1)))
        y0, y1 = sorted((int(y0), int(y1)))
        x0, y0 = max(0, x0), max(0, y0)
        x1, y1 = min(self.w - 1, x1), min(self.h - 1, y1)
        if x1 < x0 or y1 < y0:
            return
        if al >= 255:
            self.a[y0:y1 + 1, x0:x1 + 1] = (c[0], c[1], c[2], 255)
            return
        # 알파 블렌딩 (덮어쓰면 구멍이 뚫린다)
        dst = self.a[y0:y1 + 1, x0:x1 + 1].astype(np.float32)
        sa = al / 255.0
        da = dst[:, :, 3:4] / 255.0
        oa = sa + da * (1 - sa)
        rgb = (np.array([c[0], c[1], c[2]], np.float32) * sa + dst[:, :, :3] * da * (1 - sa)) / np.maximum(oa, 1e-4)
        out = np.dstack([np.clip(rgb, 0, 255), np.clip(oa * 255, 0, 255)]).astype(np.uint8)
        self.a[y0:y1 + 1, x0:x1 + 1] = out

    def hline(self, x0, x1, y, c, al=255):
        self.rect(x0, y, x1, y, c, al)

    def ellipse(self, cx, cy, rx, ry, c, al=255):
        for y in range(int(cy - ry), int(cy + ry) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                dx = (x - cx) / max(0.001, rx)
                dy = (y - cy) / max(0.001, ry)
                if dx * dx + dy * dy <= 1.02:
                    self.px(x, y, c, al)

    def save(self, path):
        Image.fromarray(self.a, 'RGBA').save(path)


def shade(c, k):
    return (max(0, min(255, int(c[0] * k))), max(0, min(255, int(c[1] * k))),
            max(0, min(255, int(c[2] * k))))


def mix(a, b, t):
    return (int(a[0] + (b[0] - a[0]) * t), int(a[1] + (b[1] - a[1]) * t),
            int(a[2] + (b[2] - a[2]) * t))


def periodic_profile(w, rng, base, amp, bumps):
    """가로로 이어지는(타일 경계에서 값이 같은) 풀 실루엣."""
    p = []
    for x in range(w):
        v = base
        for k, a, ph in bumps:
            v += a * math.sin(2 * math.pi * k * x / w + ph)
        p.append(v)
    # 정수화 + 살짝 들쭉날쭉 (양 끝이 같아지도록 주기 함수만 사용)
    return [int(round(v)) for v in p]


# ---------------------------------------------------------------- 팔레트
# 굵은 외곽선 · 셀 셰이딩 3~4단 · 질감 디테일. 배경 원화(genshin풍 라테일)와
# 캐릭터 SD 도트 사이의 톤에 맞춘다.
PAL = {
    'town': dict(outline=(44, 62, 34), hi=(206, 232, 132), mid=(150, 200, 96),
                 base=(116, 172, 76), dark=(84, 134, 58), blade=(176, 216, 108),
                 soilHi=(196, 146, 92), soil=(158, 112, 66), soilDark=(112, 76, 44),
                 soilDeep=(76, 50, 30), stoneHi=(216, 196, 160), stone=(172, 150, 118),
                 stoneDark=(116, 98, 72), accent=(255, 246, 190), accent2=(255, 214, 120),
                 edge='soil', sparkle=None),
    'hill': dict(outline=(34, 70, 42), hi=(150, 230, 128), mid=(96, 196, 96),
                 base=(72, 162, 82), dark=(46, 124, 58), blade=(128, 222, 112),
                 soilHi=(170, 118, 75), soil=(134, 90, 54), soilDark=(90, 58, 34),
                 soilDeep=(60, 38, 23), stoneHi=(188, 174, 150), stone=(142, 128, 106),
                 stoneDark=(92, 82, 66), accent=(255, 240, 186), accent2=(255, 200, 110),
                 edge='soil', sparkle=None),
    'boss': dict(outline=(20, 44, 32), hi=(96, 190, 130), mid=(66, 148, 100),
                 base=(47, 118, 78), dark=(31, 84, 56), blade=(92, 184, 124),
                 soilHi=(96, 78, 58), soil=(74, 58, 46), soilDark=(50, 39, 31),
                 soilDeep=(32, 25, 20), stoneHi=(126, 134, 124), stone=(88, 98, 92),
                 stoneDark=(56, 64, 60), accent=(174, 240, 208), accent2=(120, 210, 190),
                 edge='soil', sparkle=(150, 240, 210)),
    'highland': dict(outline=(26, 28, 66), hi=(150, 186, 240), mid=(103, 140, 208),
                     base=(91, 127, 196), dark=(58, 87, 148), blade=(170, 200, 246),
                     soilHi=(96, 96, 138), soil=(74, 74, 114), soilDark=(52, 52, 84),
                     soilDeep=(34, 32, 60), stoneHi=(186, 196, 232), stone=(132, 140, 184),
                     stoneDark=(84, 90, 132), accent=(226, 236, 255), accent2=(168, 190, 255),
                     edge='stone', sparkle=(220, 232, 255)),
    'star_boss': dict(outline=(18, 16, 48), hi=(126, 158, 224), mid=(84, 110, 180),
                      base=(75, 95, 154), dark=(51, 63, 112), blade=(146, 174, 232),
                      soilHi=(78, 74, 108), soil=(60, 56, 88), soilDark=(42, 39, 64),
                      soilDeep=(26, 24, 44), stoneHi=(160, 168, 210), stone=(108, 114, 158),
                      stoneDark=(66, 70, 108), accent=(240, 242, 255), accent2=(150, 176, 255),
                      edge='stone', sparkle=(236, 240, 255)),
    'my_home': dict(outline=(70, 52, 24), hi=(206, 236, 132), mid=(160, 210, 102),
                    base=(126, 182, 88), dark=(96, 146, 66), blade=(196, 232, 132),
                    soilHi=(196, 150, 94), soil=(158, 114, 68), soilDark=(112, 78, 46),
                    soilDeep=(78, 52, 32), stoneHi=(214, 198, 164), stone=(168, 150, 120),
                    stoneDark=(112, 98, 76), accent=(255, 250, 214), accent2=(255, 204, 120),
                    accent3=(244, 120, 88), edge='soil', sparkle=None),
    'coast': dict(outline=(88, 74, 52), hi=(240, 228, 190), mid=(214, 196, 150),
                  base=(190, 170, 126), dark=(158, 138, 100), blade=(232, 220, 176),
                  soilHi=(150, 142, 118), soil=(122, 116, 98), soilDark=(94, 90, 78),
                  soilDeep=(70, 68, 60), stoneHi=(206, 202, 180), stone=(160, 156, 138),
                  stoneDark=(112, 108, 96), accent=(255, 248, 226), accent2=(186, 226, 222),
                  edge='sand', sparkle=(214, 244, 240)),
    'shipwreck': dict(outline=(34, 24, 18), hi=(170, 132, 88), mid=(140, 102, 64),
                      base=(112, 80, 50), dark=(82, 57, 36), blade=(120, 132, 84),
                      soilHi=(104, 76, 48), soil=(82, 59, 38), soilDark=(58, 41, 27),
                      soilDeep=(38, 27, 18), stoneHi=(150, 138, 112), stone=(110, 100, 80),
                      stoneDark=(72, 64, 50), accent=(214, 226, 198), accent2=(150, 176, 140),
                      edge='wood', sparkle=None),
    'cloud_road': dict(outline=(110, 146, 186), hi=(255, 255, 255), mid=(232, 244, 255),
                       base=(198, 224, 244), dark=(160, 196, 226), blade=(255, 255, 255),
                       soilHi=(236, 246, 255), soil=(206, 226, 244), soilDark=(170, 198, 224),
                       soilDeep=(140, 172, 204), stoneHi=(232, 238, 250), stone=(178, 190, 214),
                       stoneDark=(122, 136, 168), accent=(255, 252, 226), accent2=(255, 226, 150),
                       edge='stone', sparkle=(255, 255, 255)),
    'clocktower': dict(outline=(40, 28, 16), hi=(232, 196, 132), mid=(198, 158, 96),
                       base=(160, 120, 68), dark=(118, 86, 48), blade=(214, 176, 116),
                       soilHi=(122, 90, 58), soil=(96, 70, 44), soilDark=(70, 50, 32),
                       soilDeep=(48, 34, 22), stoneHi=(206, 178, 120), stone=(158, 132, 88),
                       stoneDark=(104, 86, 58), accent=(255, 224, 150), accent2=(226, 176, 92),
                       edge='brass', sparkle=(255, 226, 160)),
    'sanctum': dict(outline=(70, 64, 48), hi=(255, 250, 232), mid=(238, 230, 206),
                    base=(214, 204, 176), dark=(180, 170, 142), blade=(250, 244, 222),
                    soilHi=(228, 220, 194), soil=(200, 190, 162), soilDark=(164, 154, 128),
                    soilDeep=(128, 120, 98), stoneHi=(255, 250, 232), stone=(206, 196, 168),
                    stoneDark=(150, 142, 118), accent=(255, 226, 152), accent2=(236, 196, 116),
                    edge='marble', sparkle=(255, 250, 220)),
    'home_room': dict(outline=(58, 38, 20), hi=(226, 176, 116), mid=(196, 146, 92),
                      base=(170, 122, 72), dark=(134, 92, 52), blade=(206, 158, 100),
                      soilHi=(186, 136, 84), soil=(158, 112, 68), soilDark=(120, 82, 48),
                      soilDeep=(88, 58, 34), stoneHi=(214, 190, 152), stone=(170, 148, 114),
                      stoneDark=(112, 96, 72), accent=(255, 236, 190), accent2=(240, 190, 120),
                      edge='wood', sparkle=None),
}


# ---------------------------------------------------------------- 바닥
def grass_profile(rng, base=GROUND_TOP, amp=2):
    bumps = [(1, 1.5, rng.uniform(0, 6.28)), (2, 1.1, rng.uniform(0, 6.28)),
             (3, 1.0, rng.uniform(0, 6.28)), (5, 0.9, rng.uniform(0, 6.28)),
             (11, 0.7, rng.uniform(0, 6.28)), (23, 0.5, rng.uniform(0, 6.28))]
    return periodic_profile(GROUND_W, rng, base, amp, bumps)


def draw_blade(im, x, y, h, p, lean=0, thick=1):
    """풀 한 포기 — 외곽선을 두른 뾰족한 잎."""
    h = max(2, int(h))
    for i in range(h + 1):
        xx = x + int(round(lean * i / max(1, h)))
        im.px(xx, y - i, p['outline'])
        im.px(xx + thick, y - i, p['outline'])
    for i in range(1, h):
        xx = x + int(round(lean * i / max(1, h)))
        c = p['hi'] if i > h * 0.66 else (p['blade'] if i > h * 0.3 else p['mid'])
        im.px(xx, y - i, c)
        if thick > 1:
            im.px(xx + thick - 1, y - i, p['base'])
    im.px(x + int(round(lean)), y - h, p['outline'])


def draw_flower(im, x, y, p, col):
    """작은 들꽃 — 줄기 + 3장 꽃잎 + 수술."""
    im.rect(x, y, x, y + 3, p['dark'])
    im.px(x + 1, y + 3, p['base'])
    im.rect(x - 1, y - 2, x + 1, y - 1, p['outline'])
    im.rect(x - 1, y - 2, x + 1, y - 2, col)
    im.rect(x - 1, y - 1, x + 1, y - 1, mix(col, (255, 255, 255), 0.3))
    im.px(x, y - 2, p['accent2'])
    im.px(x, y + 1, p['base'])
    # 잎
    im.px(x - 1, y + 2, p['mid'])
    im.px(x + 1, y + 2, p['mid'])


def draw_rock(im, x, y, rx, ry, p, moss=False):
    im.ellipse(x, y, rx + 1, ry + 1, p['outline'])
    im.ellipse(x, y, rx, ry, p['stone'])
    im.ellipse(x - 1, y - 1, max(1, rx - 2), max(1, ry - 2), p['stoneHi'])
    im.ellipse(x + 1, y + 1, max(1, rx - 3), max(1, ry - 2), p['stoneDark'])
    if moss:
        im.rect(x - rx + 1, y - ry, x + rx - 2, y - ry + 1, p['base'])
        im.rect(x - rx + 2, y - ry - 1, x + rx - 4, y - ry - 1, p['hi'])
    im.px(x - rx, y, p['outline'])
    im.px(x + rx, y + 1, p['outline'])


def mound_profile(w, rng, base_h=7, mounds=16):
    """가로로 이어지는 풀 언덕 실루엣 — 둥근 더미들이 겹친 모양."""
    centers = []
    for i in range(mounds):
        centers.append((rng.uniform(0, w), rng.uniform(14, 34), rng.uniform(0.55, 1.0)))
    h = []
    for x in range(w):
        best = 0.0
        for c, r, k in centers:
            d = abs(((x - c + w / 2) % w) - w / 2)   # 원형 거리
            if d < r:
                best = max(best, (r - d) / r * k)
        h.append(base_h + best * 7.0)
    return [int(round(v)) for v in h]


def make_ground(theme, rng_seed):
    p = PAL[theme]
    rng = random.Random(rng_seed)
    im = Img(GROUND_W, GROUND_H)
    soil_y = 21
    prof = mound_profile(GROUND_W, rng, 6, 26)
    surf = [soil_y - h for h in prof]

    # --- 집 안 마루: 걸레받이 + 널판 (풀 없음) ---
    if p['edge'] == 'wood':
        im.rect(0, 0, GROUND_W - 1, 8, (58, 36, 20))
        im.rect(0, 0, GROUND_W - 1, 2, (86, 56, 32))
        im.hline(0, GROUND_W - 1, 9, (30, 18, 10))
        im.rect(0, 10, GROUND_W - 1, 12, p['soilHi'])
        im.rect(0, 13, GROUND_W - 1, GROUND_H - 1, p['soil'])
        for i in range(0, GROUND_W, 54):
            im.rect(i, 10, i + 1, GROUND_H - 1, p['outline'], 210)
            im.rect(i + 2, 10, i + 2, GROUND_H - 1, p['soilHi'], 120)
            for k in range(3):
                yy = 16 + k * 12
                im.hline(i + 3, i + 50, yy, shade(p['soil'], 0.8), 120)
                im.hline(i + 5, i + 42, yy + 1, shade(p['soilHi'], 1.12), 70)
            im.px(i + 7, 14, p['stoneHi'])
            im.px(i + 6, 14, p['outline'])
            im.px(i + 46, 30, p['stoneHi'])
            im.px(i + 45, 30, p['outline'])
        for i in range(7):
            x = rng.randrange(0, GROUND_W)
            y = rng.randrange(14, 48)
            im.ellipse(x, y, 2, 1, shade(p['soil'], 0.66))
        im.hline(0, GROUND_W - 1, GROUND_H - 1, (40, 24, 12), 160)
        return im

    # --- 흙 몸체: 셀 셰이딩 4단 ---
    im.rect(0, soil_y, GROUND_W - 1, soil_y + 2, p['soilHi'])
    im.rect(0, soil_y + 3, GROUND_W - 1, soil_y + 9, p['soil'])
    im.rect(0, soil_y + 10, GROUND_W - 1, soil_y + 20, p['soilDark'])
    im.rect(0, soil_y + 21, GROUND_W - 1, GROUND_H - 1, p['soilDeep'])
    im.hline(0, GROUND_W - 1, soil_y, shade(p['soilHi'], 1.16))
    # 흙 덩어리 질감 — 큰 얼룩을 깔아 평평한 띠를 깬다
    for i in range(46):
        x = rng.randrange(-6, GROUND_W + 6)
        y = rng.randrange(soil_y + 2, soil_y + 34)
        rx = rng.choice([5, 7, 9, 12])
        ry = rng.choice([2, 3, 4])
        c = rng.choice([p['soil'], p['soilDark'], shade(p['soil'], 0.86), p['soilHi']])
        im.ellipse(x, y, rx, ry, c, rng.choice([60, 90, 120]))

    if p['edge'] == 'soil':
        # 층진 흙 결 + 따뜻한 자갈
        for i in range(22):
            x = rng.randrange(0, GROUND_W)
            y = soil_y + rng.randrange(1, 30)
            w = rng.choice([6, 10, 14, 18])
            im.hline(x, x + w, y, shade(p['soil'], 0.82), 110)
            im.hline(x + 2, x + w - 2, y - 1, p['soilHi'], 80)
        for i in range(30):
            x = rng.randrange(0, GROUND_W)
            y = soil_y + rng.randrange(2, 32)
            sz = rng.choice([1, 2, 2, 3])
            im.rect(x, y, x + sz, y + 1, p['stoneDark'])
            im.px(x, y, p['stone'])
            im.px(x, y, p['stoneHi'], 200)
            im.px(x + sz, y + 1, p['outline'], 90)
        for i in range(5):
            x = rng.randrange(24, GROUND_W - 24)
            draw_rock(im, x, soil_y + rng.choice([1, 2, 3]), rng.choice([5, 6, 7]),
                      rng.choice([3, 4]), p, moss=True)
        for i in range(16):
            x = rng.randrange(0, GROUND_W)
            ln = rng.randrange(4, 14)
            for j in range(ln):
                im.px(x + (j // 5) * (1 if i % 2 else -1), soil_y + 1 + j,
                      shade(p['soil'], 0.58), 150)
                if j % 4 == 0:
                    im.px(x + 1, soil_y + 1 + j, p['soilHi'], 160)
    elif p['edge'] == 'stone':
        im.hline(0, GROUND_W - 1, soil_y, p['outline'])
        for i in range(0, GROUND_W, 46):
            im.rect(i, soil_y + 1, i + 44, soil_y + 9, p['stone'])
            im.hline(i + 1, i + 43, soil_y + 1, p['stoneHi'])
            im.hline(i + 1, i + 43, soil_y + 9, p['outline'], 150)
            im.rect(i + rng.randrange(6, 30), soil_y + 3, i + rng.randrange(32, 42),
                    soil_y + 7, p['soilDark'], 60)
        for i in range(10):
            x = rng.randrange(0, GROUND_W)
            draw_rock(im, x, soil_y + rng.randrange(2, 10), rng.choice([2, 3, 4]), 2, p)
        for i in range(30):
            x = rng.randrange(0, GROUND_W)
            y = soil_y + rng.randrange(1, 30)
            im.px(x, y, p['sparkle'] or p['accent'], rng.choice([70, 110, 150, 200]))
    elif p['edge'] == 'sand':
        for i in range(30):
            x = rng.randrange(0, GROUND_W)
            y = soil_y + rng.randrange(2, 30)
            w = rng.choice([8, 12, 16, 22])
            im.hline(x, x + w, y, shade(p['soil'], 0.9), 90)
            im.hline(x + 2, x + w - 3, y - 1, p['hi'], 55)
        for i in range(5):
            x = rng.randrange(0, GROUND_W)
            y = soil_y + rng.randrange(3, 14)
            im.ellipse(x, y, 3, 2, p['accent'])
            im.ellipse(x, y - 1, 2, 1, p['accent2'])
            im.px(x - 3, y, p['outline'])
            im.px(x + 3, y + 1, p['outline'])
        for i in range(12):
            x = rng.randrange(0, GROUND_W)
            y = soil_y + rng.randrange(1, 18)
            im.rect(x, y, x + rng.choice([2, 3]), y + 1, p['stone'])
            im.px(x, y, p['stoneHi'])
        im.hline(0, GROUND_W - 1, soil_y, p['hi'])
    elif p['edge'] == 'wood':
        im.hline(0, GROUND_W - 1, soil_y, p['outline'])
        for i in range(0, GROUND_W, 52):
            im.rect(i, soil_y, i + 1, GROUND_H - 1, p['outline'], 200)
            im.rect(i + 2, soil_y, i + 2, GROUND_H - 1, p['soilHi'], 120)
            for k in range(3):
                yy = soil_y + 4 + k * 10
                im.hline(i + 3, i + 48, yy, shade(p['soil'], 0.78), 110)
                im.hline(i + 5, i + 40, yy + 1, shade(p['soilHi'], 1.1), 70)
            im.px(i + 6, soil_y + 4, p['stoneHi'])
            im.px(i + 5, soil_y + 4, p['outline'])
            im.px(i + 44, soil_y + 14, p['stoneHi'])
            im.px(i + 43, soil_y + 14, p['outline'])
        for i in range(6):
            x = rng.randrange(0, GROUND_W)
            y = soil_y + rng.randrange(3, 22)
            im.ellipse(x, y, 2, 1, shade(p['soil'], 0.68))
    elif p['edge'] == 'brass':
        im.hline(0, GROUND_W - 1, soil_y, p['outline'])
        im.rect(0, soil_y + 1, GROUND_W - 1, soil_y + 2, p['accent2'])
        im.hline(0, GROUND_W - 1, soil_y + 3, p['stoneHi'], 160)
        for i in range(0, GROUND_W, 30):
            im.rect(i, soil_y + 4, i + 1, GROUND_H - 1, p['outline'], 150)
            im.px(i + 6, soil_y + 3, p['accent'])
            im.px(i + 6, soil_y + 4, p['stoneHi'], 140)
        for i in range(3):
            x = rng.randrange(20, GROUND_W - 40)
            y = soil_y + 9
            im.ellipse(x + 12, y + 6, 11, 8, p['outline'])
            im.ellipse(x + 12, y + 6, 9, 6, p['accent2'])
            im.ellipse(x + 12, y + 6, 3, 3, p['soilDark'])
            for k in range(8):
                ang = k * math.pi / 4
                im.px(x + 12 + int(math.cos(ang) * 11), y + 6 + int(math.sin(ang) * 8), p['accent'])
    elif p['edge'] == 'marble':
        im.hline(0, GROUND_W - 1, soil_y, p['outline'])
        im.rect(0, soil_y + 1, GROUND_W - 1, soil_y + 5, p['stoneHi'])
        im.rect(0, soil_y + 6, GROUND_W - 1, GROUND_H - 1, p['stone'])
        im.hline(0, GROUND_W - 1, soil_y + 6, p['accent2'])
        for i in range(0, GROUND_W, 64):
            im.rect(i, soil_y + 7, i + 1, GROUND_H - 1, p['stoneDark'], 170)
            im.hline(i + 2, i + 60, soil_y + 12, p['hi'], 90)
        for i in range(4):
            x = rng.randrange(0, GROUND_W - 40)
            y = soil_y + rng.randrange(8, 22)
            for j in range(rng.randrange(8, 16)):
                im.px(x + j, y + (j // 4), p['stoneDark'], 120)

    # --- 풀: 언덕 실루엣 + 얼룩진 잔디 결 ---
    def gh(x, y):
        n = (x * 374761393 + y * 668265263) & 0xffffffff
        n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff
        return ((n ^ (n >> 16)) & 0xffff) / 65535.0
    for x in range(GROUND_W):
        top = surf[x]
        im.rect(x, top, x, soil_y - 1, p['mid'])
        im.px(x, top, p['outline'])
        im.px(x, top + 1, mix(p['hi'], (255, 255, 235), 0.3))
        for y in range(top + 2, soil_y - 1):
            k = (y - top) / max(1, soil_y - top)
            r = gh(x, y)
            if r < 0.12:
                c = p['hi']
            elif r < 0.3:
                c = mix(p['hi'], p['mid'], 0.5)
            elif r < 0.74:
                c = p['mid']
            elif r < 0.9:
                c = p['base']
            else:
                c = p['dark']
            if k > 0.68 and r > 0.34:
                c = mix(c, p['dark'], (k - 0.68) * 1.5)
            im.px(x, y, c)
        im.px(x, soil_y - 1, p['outline'])
    # 세로 잎가닥
    for i in range(90):
        x = rng.randrange(0, GROUND_W)
        top = surf[x]
        y0 = top + rng.randrange(2, max(3, soil_y - top - 2))
        for j in range(rng.randrange(1, 5)):
            if y0 + j < soil_y - 1:
                im.px(x, y0 + j, p['hi'] if j == 0 else p['base'])
    # 언덕마다 왼쪽 하이라이트 / 오른쪽 그늘
    for i in range(34):
        x = rng.randrange(0, GROUND_W)
        top = surf[x]
        ln = rng.randrange(3, 9)
        im.rect(x, top + 2, x + ln, top + 2, p['hi'], 120)
        im.rect(x + 2, top + 5, x + ln, top + 5, shade(p['mid'], 1.06), 90)
    for i in range(24):
        x = rng.randrange(0, GROUND_W)
        top = surf[x]
        im.rect(x, top + 6, x + rng.randrange(3, 7), top + 7, shade(p['dark'], 0.88), 90)

    # --- 풀 다발 (언덕 위로 10px까지) ---
    x = rng.randrange(2, 14)
    while x < GROUND_W - 2:
        n = rng.choice([2, 3, 3, 4])
        h = rng.choice([5, 6, 7, 8, 9, 10])
        base_y = surf[x]
        for b in range(n):
            bx = x + b * 2
            draw_blade(im, bx, base_y + 1, max(2, h - b), p,
                       lean=rng.choice([-2, -1, 0, 1, 2]), thick=2 if h > 7 else 1)
        im.hline(x - 1, x + n * 2, base_y + 1, p['outline'], 110)
        x += rng.randrange(16, 42)

    # --- 들꽃 / 떨어진 단풍잎 ---
    for i in range(3):
        fx = rng.randrange(10, GROUND_W - 10)
        draw_flower(im, fx, surf[fx] - rng.choice([0, 1]), p,
                    p['accent'] if i % 2 else p.get('accent3', p['accent2']))
    for i in range(5):
        lx = rng.randrange(6, GROUND_W - 6)
        ly = surf[lx] + rng.choice([1, 2, 3])
        col = (216, 96, 48) if theme not in ('highland', 'star_boss') else (200, 120, 200)
        im.rect(lx, ly, lx + 2, ly + 1, p['outline'])
        im.rect(lx + 1, ly, lx + 2, ly, col)
        im.px(lx, ly + 1, col)
        im.px(lx + 3, ly + 1, col)

    # --- 테마별 장식 ---
    if theme in ('highland', 'star_boss'):
        for i in range(36):
            x = rng.randrange(0, GROUND_W)
            y = rng.randrange(0, soil_y + 28)
            im.px(x, y, p['sparkle'], rng.choice([70, 120, 170, 220]))
        for i in range(7):
            x = rng.randrange(4, GROUND_W - 4)
            y = surf[x] + rng.randrange(1, 4)
            im.px(x, y, (255, 255, 255), 200)
            im.px(x + 1, y, p['hi'], 130)
            im.px(x - 1, y, p['hi'], 130)
    if theme == 'coast':
        for i in range(4):
            x = rng.randrange(0, GROUND_W - 40)
            w = rng.randrange(24, 60)
            im.hline(x, x + w, surf[x] + 5, (255, 255, 255), 70)
            im.hline(x + 4, x + w - 6, surf[x] + 6, p['accent2'], 50)
    if theme == 'shipwreck':
        for i in range(9):
            x = rng.randrange(0, GROUND_W)
            y = surf[x] + rng.randrange(2, 6)
            im.rect(x, y, x + rng.randrange(2, 5), y + 1, p['blade'])
    if theme == 'cloud_road':
        for i in range(10):
            x = rng.randrange(0, GROUND_W)
            y = surf[x] + rng.randrange(0, 2)
            im.ellipse(x, y, rng.randrange(5, 10), rng.randrange(2, 4), (255, 255, 255))
            im.ellipse(x, y + 2, rng.randrange(4, 8), rng.randrange(1, 3), p['mid'])
    if theme == 'sanctum':
        for i in range(8):
            x = rng.randrange(0, GROUND_W - 20)
            im.px(x, surf[x] + 1, p['accent2'])
    return im


# ---------------------------------------------------------------- 발판
def mask_outline(mask, thick=1):
    """마스크의 가장자리 안쪽을 굵게 두른 외곽선 픽셀 집합."""
    h, w = mask.shape
    edge = np.zeros_like(mask)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
        sh = np.zeros_like(mask)
        ys = slice(max(0, dy), h + min(0, dy))
        xs = slice(max(0, dx), w + min(0, dx))
        ys2 = slice(max(0, -dy), h + min(0, -dy))
        xs2 = slice(max(0, -dx), w + min(0, -dx))
        sh[ys, xs] = mask[ys2, xs2]
        edge |= (mask & ~sh)
    if thick > 1:
        grown = edge.copy()
        for _ in range(thick - 1):
            nxt = np.zeros_like(mask)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                sh = np.zeros_like(mask)
                ys = slice(max(0, dy), h + min(0, dy))
                xs = slice(max(0, dx), w + min(0, dx))
                ys2 = slice(max(0, -dy), h + min(0, -dy))
                xs2 = slice(max(0, -dx), w + min(0, -dx))
                sh[ys, xs] = grown[ys2, xs2]
                nxt |= (mask & sh)
            grown |= nxt
        edge = grown
    return edge & mask


def make_platform(theme, rng_seed):
    """공중 발판 — 풀 상판 + 조각된 흙/돌 아랫면. 가운데 72px는 가로 반복."""
    p = PAL[theme]
    rng = random.Random(rng_seed)
    im = Img(PLAT_W, PLAT_H)
    SY = PLAT_SY
    if p['edge'] == 'stone':
        kind = 'stone'
    elif p['edge'] == 'sand':
        kind = 'dock'
    elif p['edge'] == 'wood':
        kind = 'deck' if theme == 'shipwreck' else 'shelf'
    elif p['edge'] == 'brass':
        kind = 'brass'
    elif p['edge'] == 'marble':
        kind = 'marble'
    else:
        kind = 'grass'

    grass_h = 14 if kind == 'grass' else (8 if kind in ('stone', 'marble') else 7)

    # --- 몸통 마스크: 아래로 볼록한 흙덩이 + 매달린 뿌리 ---
    mask = np.zeros((PLAT_H, PLAT_W), bool)
    bottoms = []
    for x in range(PLAT_W):
        edge = min(x, PLAT_W - 1 - x)
        wave = 4.0 * math.sin(2 * math.pi * ((x - 20) % PLAT_MID) / PLAT_MID)
        b = PLAT_H - 8 + int(round(wave))
        if edge < 5:
            b -= (5 - edge) * 7
        elif edge < 10:
            b -= (10 - edge) * 2
        bottoms.append(max(SY + grass_h + 4, b))
    tops = []
    for x in range(PLAT_W):
        # 윗면을 살짝 들쭉날쭉하게 (풀더미 느낌)
        wave = 1.2 * math.sin(2 * math.pi * x / 19 + 0.7) + 0.8 * math.sin(2 * math.pi * x / 7)
        edge = min(x, PLAT_W - 1 - x)
        t = SY + (1 if wave > 0.5 else 0)
        if edge < 6:
            t += (6 - edge) // 2
        tops.append(t)
    for x in range(PLAT_W):
        mask[tops[x]:bottoms[x] + 1, x] = True
    # 매달린 뿌리 가닥 (마스크 아래로)
    roots = [(18, 5), (34, 8), (52, 4), (66, 7), (86, 6), (108, 5)]
    for rx, ln in roots:
        if 0 <= rx < PLAT_W:
            for j in range(ln):
                x = rx + (1 if j > ln // 2 else 0)
                y = bottoms[min(PLAT_W - 1, x)] + 1 + j
                if y < PLAT_H:
                    mask[y, x] = True
                    mask[y, min(PLAT_W - 1, x + 1)] = True

    # --- 4단 셰이딩 채우기 ---
    for y in range(PLAT_H):
        for x in range(PLAT_W):
            if not mask[y, x]:
                continue
            d = y - tops[x]
            if d < grass_h:
                if d < 1:
                    c = p['outline']
                elif d < 3:
                    c = p['hi']
                elif d < 6:
                    c = p['mid']
                elif d < 9:
                    c = p['base']
                else:
                    c = p['dark']
                if kind == 'stone':
                    c = p['outline'] if d < 1 else (p['stoneHi'] if d < 3 else (p['stone'] if d < 6 else p['stoneDark']))
                elif kind in ('dock', 'deck', 'shelf'):
                    c = p['outline'] if d < 1 else (p['soilHi'] if d < 4 else (shade(p['soilHi'], 0.9) if d < 6 else p['soil']))
                elif kind == 'brass':
                    c = p['outline'] if d < 1 else (p['stoneHi'] if d < 2 else (p['accent2'] if d < 4 else (p['soilHi'] if d < 6 else p['soil'])))
                elif kind == 'marble':
                    c = p['outline'] if d < 1 else (p['hi'] if d < 3 else (p['stone'] if d < 6 else p['stoneDark']))
            else:
                e = d - grass_h
                if e < 2:
                    c = p['outline']
                elif e < 4:
                    c = shade(p['soil'], 0.66)   # 풀 그늘
                elif e < 9:
                    c = p['soilHi']
                elif e < 16:
                    c = p['soil']
                elif e < 24:
                    c = p['soilDark']
                else:
                    c = p['soilDeep']
            im.a[y, x] = (c[0], c[1], c[2], 255)

    # --- 흙 덩어리 / 자갈 / 결 (마스크 안에만) ---
    def put(x, y, c, al=255):
        if 0 <= x < PLAT_W and 0 <= y < PLAT_H and mask[y, x]:
            im.px(x, y, c, al)

    body_top = SY + grass_h + 4
    for i in range(7):
        cx = rng.randrange(6, PLAT_W - 6)
        cy = rng.randrange(body_top + 2, max(body_top + 6, bottoms[cx] - 4))
        rx, ry = rng.choice([(5, 3), (7, 4), (9, 4), (4, 2)])
        for yy in range(cy - ry, cy + ry + 1):
            for xx in range(cx - rx, cx + rx + 1):
                dx = (xx - cx) / max(1, rx)
                dy = (yy - cy) / max(1, ry)
                if dx * dx + dy * dy <= 1.0:
                    put(xx, yy, p['soilDark'] if (dx + dy) > 0.2 else p['soilHi'])
        for xx in range(cx - rx + 1, cx + rx):
            put(xx, cy - ry + 1, shade(p['soilHi'], 1.12))
    for i in range(24):
        x = rng.randrange(4, PLAT_W - 4)
        if bottoms[x] - 2 <= body_top:
            continue
        y = rng.randrange(body_top, bottoms[x] - 1)
        sz = rng.choice([1, 2, 2, 3])
        for k in range(sz):
            put(x + k, y, p['stone'])
        put(x, y, p['stoneHi'])
        put(x + sz, y + 1, p['outline'], 120)
    for i in range(10):
        x = rng.randrange(4, PLAT_W - 4)
        if bottoms[x] - 3 <= body_top:
            continue
        y = rng.randrange(body_top, bottoms[x] - 2)
        put(x, y, shade(p['soil'], 0.62))
        put(x + 1, y + 1, shade(p['soil'], 0.7), 160)

    # --- 상판 장식 ---
    if kind == 'grass':
        # 풀잎 다발 — 촘촘하게
        x = 4
        while x < PLAT_W - 4:
            n = rng.choice([3, 4, 4, 5])
            h = rng.choice([4, 5, 6, 7, 8])
            for b in range(n):
                bx = x + b * 2
                draw_blade(im, bx, SY + 1, max(2, h - (b % 3)), p,
                           lean=rng.choice([-2, -1, 0, 1, 2]), thick=1)
            x += rng.randrange(10, 22)
        # 상판에 깔린 어두운 풀 얼룩
        for i in range(10):
            x = rng.randrange(2, PLAT_W - 8)
            im.rect(x, SY + 6, x + rng.randrange(3, 7), SY + 7, shade(p['dark'], 0.9), 130)
        # 풀밭 얼룩 — 밝은/어두운 덩어리로 평평한 띠를 깬다
        for i in range(22):
            x = rng.randrange(2, PLAT_W - 8)
            w = rng.randrange(3, 9)
            yy = tops[x] + rng.choice([2, 3, 4, 5])
            col = p['hi'] if i % 3 == 0 else shade(p['mid'], 0.86)
            im.rect(x, yy, x + w, yy + 1, col, 130)
        for i in range(14):
            x = rng.randrange(2, PLAT_W - 6)
            yy = tops[x] + rng.choice([7, 8, 9])
            im.rect(x, yy, x + rng.randrange(3, 8), yy + 1, shade(p['dark'], 0.9), 120)
        # 흙 위로 흘러내린 풀 프린지 (들쭉날쭉)
        fr = [2 + int(round(3 * abs(math.sin(2 * math.pi * x / 23 + 1.3)))) for x in range(PLAT_W)]
        for x in range(2, PLAT_W - 2):
            for j in range(fr[x]):
                y = SY + grass_h - 1 + j
                c = p['base'] if j < fr[x] - 2 else p['dark']
                im.px(x, y, c)
            im.px(x, SY + grass_h - 1 + fr[x], p['outline'])
        if PLAT_W > 40:
            fx = rng.randrange(16, PLAT_W - 16)
            draw_flower(im, fx, SY - 1, p, p['accent'])
        # 옆으로 흘러내린 풀
        for side_x, sgn in ((1, 1), (PLAT_W - 2, -1)):
            for i in range(rng.randrange(2, 6)):
                im.px(side_x + sgn * (i // 2), SY + 2 + i, p['mid'])
                im.px(side_x + sgn * (i // 2), SY + 1 + i, p['outline'])
    elif kind == 'stone':
        im.rect(1, SY + 1, PLAT_W - 2, SY + 2, p['stoneHi'])
        im.rect(1, SY + 3, PLAT_W - 2, SY + 4, p['stone'])
        for i in range(18):
            x = rng.randrange(1, PLAT_W - 5)
            im.rect(x, SY + 1, x + rng.randrange(2, 6), SY + 2, p['base'], 200)
            im.rect(x, SY + 4, x + rng.randrange(1, 4), SY + 5, p['dark'], 140)
        for i in range(10):
            x = rng.randrange(3, PLAT_W - 3)
            put(x, rng.randrange(SY + 10, bottoms[x] - 3), p['sparkle'] or p['accent'],
                rng.choice([90, 150, 220]))
        for i in range(0, PLAT_W, 24):
            for y in range(SY + grass_h + 1, PLAT_H - 6):
                put(i, y, p['outline'], 120)
            for xx in range(i + 2, min(PLAT_W, i + 22)):
                put(xx, SY + grass_h + 1, p['stoneHi'], 80)
        x = 5
        while x < PLAT_W - 5:
            draw_blade(im, x, SY + 1, rng.choice([2, 3, 4]), p)
            x += rng.randrange(10, 24)
    elif kind in ('dock', 'deck', 'shelf'):
        im.hline(1, PLAT_W - 2, SY, p['outline'])
        im.rect(1, SY + 1, PLAT_W - 2, SY + 4, p['soilHi'])
        im.hline(1, PLAT_W - 2, SY + 1, shade(p['soilHi'], 1.2))
        for x in range(2, PLAT_W - 2, 13):
            im.rect(x, SY + 1, x + 1, SY + 4, p['outline'], 210)
            im.px(x + 4, SY + 2, p['stoneHi'])
            im.px(x + 4, SY + 2, p['outline'], 130)
        im.hline(1, PLAT_W - 2, SY + 5, p['outline'])
        im.rect(1, SY + 6, PLAT_W - 2, SY + 7, shade(p['soil'], 0.82))
        if kind == 'dock':
            for x in range(6, PLAT_W - 4, 32):
                im.rect(x, SY + 8, x + 4, PLAT_H - 4, p['soilDark'])
                im.rect(x, SY + 8, x, PLAT_H - 4, p['outline'])
                im.rect(x + 4, SY + 8, x + 4, PLAT_H - 4, p['outline'], 180)
                im.px(x + 2, SY + 10, p['stoneHi'])
            im.rect(0, PLAT_H - 5, PLAT_W - 1, PLAT_H - 3, p['accent2'], 110)
        elif kind == 'deck':
            for i in range(12):
                x = rng.randrange(2, PLAT_W - 6)
                y = SY + rng.randrange(1, 5)
                im.rect(x, y, x + rng.randrange(2, 5), y, p['outline'], 110)
            for i in range(8):
                x = rng.randrange(2, PLAT_W - 4)
                im.rect(x, SY + 1, x + rng.randrange(2, 5), SY + 2, p['blade'], 160)
            for x in range(8, PLAT_W - 4, 38):
                im.rect(x, SY + 8, x + 3, PLAT_H - 6, p['soilDark'])
                im.rect(x, SY + 8, x, PLAT_H - 6, p['outline'])
        else:
            for x in range(10, PLAT_W - 6, 36):
                im.rect(x, SY + 8, x + 4, SY + 14, p['soilDark'])
                im.rect(x, SY + 8, x, SY + 14, p['outline'])
                im.px(x + 2, SY + 10, p['soilHi'])
    elif kind == 'brass':
        im.hline(1, PLAT_W - 2, SY, p['outline'])
        im.rect(1, SY + 1, PLAT_W - 2, SY + 2, p['stoneHi'])
        im.rect(1, SY + 3, PLAT_W - 2, SY + 4, p['accent2'])
        im.hline(1, PLAT_W - 2, SY + 5, p['outline'])
        for x in range(2, PLAT_W - 2, 16):
            for y in range(SY + 6, PLAT_H - 8):
                put(x, y, p['outline'], 120)
            im.px(x + 5, SY + 8, p['accent'])
        gx = PLAT_W // 2
        im.ellipse(gx, SY + 18, 9, 8, p['outline'])
        im.ellipse(gx, SY + 18, 7, 6, p['accent2'])
        im.ellipse(gx, SY + 18, 2, 2, p['soilDark'])
        for k in range(10):
            ang = k * math.pi / 5
            im.px(gx + int(math.cos(ang) * 9), SY + 18 + int(math.sin(ang) * 8), p['accent'])
    elif kind == 'marble':
        im.hline(1, PLAT_W - 2, SY, p['outline'])
        im.rect(1, SY + 1, PLAT_W - 2, SY + 2, p['hi'])
        im.rect(1, SY + 3, PLAT_W - 2, SY + 4, p['stone'])
        im.rect(1, SY + 5, PLAT_W - 2, SY + 5, p['accent2'])
        for x in range(0, PLAT_W, 30):
            for y in range(SY + grass_h + 1, PLAT_H - 8):
                put(x, y, p['stoneDark'], 150)
            put(x + 7, SY + grass_h + 3, p['outline'])
        for i in range(8):
            x = rng.randrange(2, PLAT_W - 8)
            y = rng.randrange(SY + 3, PLAT_H - 8)
            for j in range(3):
                put(x + j, y + j // 2, p['stoneDark'], 110)
        x = 8
        while x < PLAT_W - 8:
            draw_blade(im, x, SY + 1, rng.choice([2, 3]), p)
            x += rng.randrange(14, 32)

    # --- 굵은 외곽선 (2px) ---
    edge = mask_outline(mask, 1)
    edge2 = mask_outline(mask, 2) & ~edge
    for y in range(PLAT_H):
        for x in range(PLAT_W):
            if edge[y, x]:
                im.a[y, x] = (p['outline'][0], p['outline'][1], p['outline'][2], 255)
            elif edge2[y, x]:
                c = im.a[y, x]
                k = 0.72
                im.a[y, x] = (int(c[0] * k), int(c[1] * k), int(c[2] * k), 255)
    # 상판 윗면 하이라이트 (외곽선 바로 안쪽) — 외곽선이 먹은 2px 아래부터 다시 칠한다
    if kind == 'grass':
        def h2(x, y):
            n = (x * 374761393 + y * 668265263) & 0xffffffff
            n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff
            return ((n ^ (n >> 16)) & 0xffff) / 65535.0
        for x in range(1, PLAT_W - 1):
            t = tops[x]
            for off in range(2, grass_h + 6):
                y = t + off
                if y >= PLAT_H or not mask[y, x]:
                    continue
                k = (off - 2) / max(1, grass_h + 3)
                r = h2(x, y)
                if off <= 2:
                    c = mix(p['hi'], (255, 255, 235), 0.35)
                elif r < 0.16:
                    c = p['hi']
                elif r < 0.3:
                    c = mix(p['hi'], p['mid'], 0.5)
                elif r < 0.72:
                    c = p['mid']
                elif r < 0.9:
                    c = p['base']
                else:
                    c = p['dark']
                if k > 0.72 and r > 0.36:
                    c = mix(c, p['dark'], (k - 0.72) * 1.6)
                im.a[y, x] = (c[0], c[1], c[2], 255)
        # 잔디 결 — 1px 세로 잎가닥
        for i in range(70):
            x = rng.randrange(2, PLAT_W - 2)
            t = tops[x]
            ln = rng.randrange(2, 6)
            y0 = t + rng.randrange(2, max(3, grass_h - 2))
            for j in range(ln):
                y = y0 + j
                if y < PLAT_H and mask[y, x]:
                    im.a[y, x] = (*(p['hi'] if j == 0 else p['base']), 255)
    else:
        for x in range(3, PLAT_W - 3):
            if mask[SY + 2, x]:
                im.px(x, SY + 2, p['hi'] if kind != 'stone' else p['stoneHi'])
    return im


# ---------------------------------------------------------------- 사다리
def make_ladder(kind):
    if kind == 'wood':
        p = PAL['town']
        im = Img(28, 30)
        # 기둥
        for x0 in (3, 19):
            im.rect(x0, 0, x0 + 5, 29, p['outline'])
            im.rect(x0 + 1, 0, x0 + 4, 29, (168, 112, 60))
            im.rect(x0 + 1, 0, x0 + 1, 29, (206, 146, 84))
            im.rect(x0 + 4, 0, x0 + 4, 29, (120, 78, 42))
            for y in range(3, 30, 11):
                im.px(x0 + 2, y, (120, 78, 42))
                im.px(x0 + 3, y + 1, (206, 146, 84))
        # 발판 (두 개 — 15px 간격)
        for y0 in (5, 20):
            im.rect(5, y0, 22, y0 + 4, p['outline'])
            im.rect(6, y0 + 1, 21, y0 + 3, (196, 138, 76))
            im.hline(6, 21, y0 + 1, (232, 176, 108))
            im.hline(6, 21, y0 + 3, (128, 84, 44))
            im.px(6, y0 + 2, (90, 60, 32))
            im.px(21, y0 + 2, (90, 60, 32))
        # 이끼
        im.rect(3, 24, 4, 27, (80, 150, 84), 120)
        im.px(23, 8, (80, 150, 84), 110)
        return im
    # 밧줄
    im = Img(22, 36)
    for x0 in (3, 15):
        for y in range(36):
            off = 1 if (y // 4) % 2 else 0
            im.px(x0 + off, y, (58, 42, 26))
            im.px(x0 + 1 + off, y, (196, 168, 118))
            im.px(x0 + 2 + off, y, (150, 122, 78))
            im.px(x0 + 3 + off, y, (58, 42, 26))
        for y in range(2, 36, 12):
            im.rect(x0 - 1, y, x0 + 4, y + 2, (92, 68, 40))
            im.px(x0, y, (214, 188, 140))
    for y in (6, 24):
        im.rect(3, y, 18, y + 2, (58, 42, 26))
        im.hline(4, 17, y, (188, 160, 112))
        im.hline(4, 17, y + 1, (128, 104, 66))
    return im


# ---------------------------------------------------------------- 소품
# 굵은 외곽선 + 셀 셰이딩의 손그림 도트 소품. 움직임(불빛·연기)은 art.js가 덧그린다.
WOOD = dict(outline=(44, 28, 14), hi=(214, 162, 100), mid=(172, 118, 66),
            base=(136, 88, 46), dark=(98, 62, 32))
IRON = dict(outline=(28, 32, 38), hi=(150, 162, 176), mid=(104, 116, 130),
            base=(72, 82, 94), dark=(48, 56, 66))
BRASS = dict(outline=(60, 42, 14), hi=(255, 226, 150), mid=(224, 176, 92),
             base=(176, 128, 58), dark=(120, 84, 34))
BRONZE = dict(outline=(46, 30, 18), hi=(168, 132, 92), mid=(120, 90, 60),
              base=(86, 62, 40), dark=(56, 40, 26))
LINEN = dict(outline=(70, 60, 44), hi=(255, 250, 232), mid=(240, 230, 200),
             base=(214, 200, 168), dark=(176, 160, 126))


def post(im, x, y0, y1, w, pal, grain=True):
    """외곽선 있는 나무/쇠 기둥."""
    im.rect(x, y0, x + w, y1, pal['outline'])
    im.rect(x + 1, y0, x + w - 1, y1 - 1, pal['mid'])
    im.rect(x + 1, y0, x + 1, y1 - 1, pal['hi'])
    im.rect(x + w - 1, y0, x + w - 1, y1 - 1, pal['dark'])
    if grain:
        for y in range(y0 + 3, y1 - 2, 7):
            im.rect(x + 2, y, x + w - 2, y, pal['base'], 120)


def make_prop_lamp():
    im = Img(34, 104)
    im.rect(4, 94, 29, 101, BRONZE['outline'])
    im.rect(6, 96, 27, 100, BRONZE['base'])
    im.rect(6, 96, 13, 97, BRONZE['hi'])
    im.rect(9, 88, 24, 95, BRONZE['outline'])
    im.rect(10, 89, 23, 94, BRONZE['mid'])
    im.rect(10, 89, 15, 90, BRONZE['hi'])
    post(im, 14, 26, 90, 6, BRONZE)
    im.rect(11, 62, 23, 65, BRONZE['outline'])
    im.rect(12, 63, 22, 64, BRASS['mid'])
    im.px(16, 63, BRASS['hi'])
    im.rect(5, 8, 28, 15, BRONZE['outline'])
    im.rect(6, 9, 27, 14, BRONZE['base'])
    im.rect(7, 9, 26, 10, BRONZE['hi'])
    im.rect(9, 3, 24, 9, BRONZE['outline'])
    im.rect(10, 4, 23, 8, BRONZE['mid'])
    im.rect(11, 4, 22, 5, BRONZE['hi'])
    im.rect(15, 0, 19, 4, BRASS['outline'])
    im.rect(16, 1, 18, 3, BRASS['mid'])
    im.rect(8, 15, 25, 24, BRONZE['outline'])
    im.rect(9, 16, 24, 23, (60, 44, 24))
    im.rect(10, 17, 23, 22, (255, 226, 150))
    im.rect(11, 18, 22, 20, (255, 246, 210))
    im.rect(14, 18, 14, 21, (255, 190, 96))
    im.rect(19, 18, 19, 21, (255, 190, 96))
    im.px(12, 19, (255, 255, 255))
    im.rect(16, 15, 17, 23, BRONZE['base'])
    im.rect(8, 19, 24, 19, BRONZE['base'], 200)
    im.rect(10, 25, 23, 27, BRONZE['outline'])
    im.rect(11, 25, 22, 26, BRASS['mid'])
    return im


def make_prop_fence():
    im = Img(34, 36)
    for x in (2, 24):
        post(im, x, 4, 33, 7, WOOD)
        im.rect(x, 1, x + 7, 4, WOOD['outline'])
        im.rect(x + 1, 2, x + 6, 3, WOOD['hi'])
    for y in (10, 22):
        im.rect(0, y, 33, y + 5, WOOD['outline'])
        im.rect(1, y + 1, 32, y + 3, WOOD['mid'])
        im.rect(1, y + 1, 32, y + 1, WOOD['hi'])
        im.px(6, y + 2, WOOD['dark'])
        im.px(28, y + 2, WOOD['dark'])
    return im


def make_prop_mailbox():
    im = Img(44, 96)
    post(im, 17, 40, 93, 8, WOOD)
    im.rect(4, 16, 39, 42, WOOD['outline'])
    im.rect(6, 18, 37, 40, (176, 74, 58))
    im.rect(7, 19, 36, 24, (214, 104, 76))
    im.rect(7, 19, 36, 20, (240, 138, 100))
    im.rect(6, 34, 37, 36, (128, 50, 42))
    for i, w in enumerate([8, 14, 22, 30]):
        im.rect(22 - w, 16 - i * 2, 22 + w, 16 - i * 2 + 1, WOOD['outline'])
        im.rect(22 - w + 1, 16 - i * 2 + 1, 22 + w - 1, 16 - i * 2 + 1,
                (176, 74, 58) if i < 2 else (128, 50, 42))
    im.rect(12, 26, 32, 29, (60, 30, 26))
    im.rect(13, 26, 31, 27, (24, 14, 12))
    im.rect(18, 32, 25, 33, BRASS['mid'], 120)
    im.rect(36, 6, 38, 24, WOOD['outline'])
    im.rect(37, 7, 39, 22, (220, 80, 60))
    im.rect(37, 7, 39, 10, (250, 130, 90))
    return im


def make_prop_sign():
    im = Img(108, 92)
    post(im, 18, 44, 90, 8, WOOD)
    post(im, 82, 44, 90, 8, WOOD)
    im.rect(3, 22, 104, 58, WOOD['outline'])
    im.rect(5, 24, 102, 56, WOOD['mid'])
    im.rect(5, 24, 102, 27, WOOD['hi'])
    im.rect(5, 52, 102, 56, WOOD['base'])
    im.rect(9, 29, 98, 52, LINEN['outline'])
    im.rect(10, 30, 97, 51, LINEN['mid'])
    im.rect(11, 31, 96, 34, LINEN['hi'])
    for y in (24, 40, 56):
        im.hline(6, 101, y, WOOD['base'], 140)
    im.rect(14, 26, 17, 28, BRASS['outline'])
    im.rect(15, 26, 16, 27, BRASS['hi'])
    im.rect(90, 26, 93, 28, BRASS['outline'])
    im.rect(91, 26, 92, 27, BRASS['hi'])
    lx, ly = 96, 50
    im.rect(lx - 3, ly - 3, lx + 3, ly - 2, (196, 78, 34))
    im.rect(lx - 2, ly - 2, lx + 2, ly - 1, (232, 110, 46))
    im.rect(lx - 4, ly, lx + 4, ly + 1, (196, 78, 34))
    im.px(lx, ly + 2, (150, 60, 26))
    return im


def make_prop_anchor():
    im = Img(70, 70)
    P = IRON
    # 고리 (위)
    for y in range(4, 20):
        for x in range(28, 42):
            d = math.hypot((x - 35) / 7.0, (y - 11) / 7.0)
            if 0.55 <= d <= 1.0:
                im.px(x, y, P['outline'])
            elif 0.7 <= d <= 0.9:
                im.px(x, y, P['mid'])
    im.px(30, 6, P['hi'])
    # 축
    im.rect(32, 18, 37, 60, P['outline'])
    im.rect(33, 19, 36, 59, P['mid'])
    im.rect(33, 19, 33, 59, P['hi'])
    im.rect(36, 19, 36, 59, P['dark'])
    # 가로 막대 (stock)
    im.rect(10, 24, 59, 30, P['outline'])
    im.rect(11, 25, 58, 29, P['base'])
    im.rect(11, 25, 58, 26, P['hi'])
    im.rect(11, 28, 58, 29, P['dark'])
    im.rect(8, 25, 11, 29, P['outline'])
    im.rect(58, 25, 61, 29, P['outline'])
    # 팔 (곡선)
    for x in range(8, 62):
        t = (x - 35) / 27.0
        y = 54 - int(round(16 * (1 - t * t)))
        th = 6
        im.rect(x, y, x, y + th, P['outline'])
        im.rect(x, y + 1, x, y + th - 2, P['mid'])
        im.px(x, y + 1, P['hi'])
    # 닻 날 (양 끝 삼각)
    for sx, d in ((7, 1), (62, -1)):
        im.rect(sx - 3, 34, sx + 3, 44, P['outline'])
        for i in range(5):
            im.rect(sx - 2 + i * d, 36 + i, sx + 4 + i * d, 36 + i, P['outline'])
            im.rect(sx - 1 + i * d, 36 + i, sx + 3 + i * d, 36 + i, P['mid'])
        im.px(sx, 35, P['hi'])
    # 밧줄 감기
    for i in range(3):
        im.rect(30, 44 + i * 3, 39, 45 + i * 3, (150, 122, 78))
    return im


def make_prop_buoy():
    im = Img(28, 72)
    # 매다는 밧줄
    for y in range(2, 20):
        im.px(8 + (y // 4) % 2, y, (58, 44, 28))
        im.px(9 + (y // 4) % 2, y, (176, 148, 100))
        im.px(17 + (y // 4) % 2, y, (58, 44, 28))
        im.px(18 + (y // 4) % 2, y, (176, 148, 100))
    im.rect(6, 18, 21, 23, (58, 44, 28))
    im.rect(7, 19, 20, 22, (120, 92, 56))
    # 몸통
    im.rect(3, 23, 24, 64, (60, 34, 26))
    im.rect(4, 24, 23, 63, (196, 76, 58))
    im.rect(4, 24, 12, 63, (232, 108, 82))
    im.rect(13, 24, 15, 63, (240, 150, 118))
    im.rect(4, 36, 23, 43, (246, 234, 208))
    im.rect(4, 36, 12, 43, (255, 250, 234))
    im.rect(4, 52, 23, 58, (246, 234, 208))
    im.rect(4, 52, 12, 58, (255, 250, 234))
    # 뚜껑 · 등
    im.rect(5, 19, 22, 24, (60, 34, 26))
    im.rect(6, 20, 21, 23, (150, 60, 46))
    im.rect(10, 8, 17, 20, (60, 34, 26))
    im.rect(11, 9, 16, 19, (86, 76, 68))
    im.rect(12, 10, 15, 18, (255, 214, 120))
    im.rect(13, 11, 14, 16, (255, 250, 210))
    return im


def make_prop_driftwood():
    im = Img(104, 34)
    for x in range(6, 98):
        t = (x - 52) / 46.0
        y = 18 + int(round(3 * math.sin(t * 2.4)))
        r = 7 - int(abs(t) * 3)
        im.rect(x, y - r, x, y + r, WOOD['outline'])
        im.rect(x, y - r + 1, x, y + r - 1, (150, 118, 84))
        im.rect(x, y - r + 1, x, y - r + 2, (196, 162, 120))
        im.rect(x, y + r - 2, x, y + r - 1, (110, 84, 58))
    for i in range(5):
        x = 18 + i * 15
        im.hline(x, x + 9, 17 + (i % 2), (120, 92, 64), 140)
    im.ellipse(64, 16, 3, 2, (98, 74, 50))
    im.ellipse(64, 16, 1, 1, (74, 54, 36))
    for i in range(4):
        im.rect(20 + i * 18, 24, 26 + i * 18, 26, (110, 140, 84), 170)
    return im


def make_prop_lighthouse():
    im = Img(64, 150)
    im.ellipse(32, 142, 26, 8, (70, 64, 52))
    im.ellipse(32, 140, 24, 7, (120, 112, 96))
    im.ellipse(30, 138, 18, 5, (156, 146, 126))
    for y in range(24, 140):
        t = (y - 24) / 116.0
        half = int(11 + t * 9)
        im.rect(32 - half, y, 32 + half, y, (60, 48, 40))
        im.rect(32 - half + 1, y, 32 + half - 1, y, (226, 216, 192))
        im.rect(32 - half + 1, y, 32 - half + 5, y, (244, 238, 220))
        im.rect(32 + half - 4, y, 32 + half - 1, y, (176, 164, 142))
    for y0 in (44, 76, 108):
        for y in range(y0, y0 + 14):
            t = (y - 24) / 116.0
            half = int(11 + t * 9)
            im.rect(32 - half + 1, y, 32 + half - 1, y, (188, 74, 62))
            im.rect(32 - half + 2, y, 32 - half + 6, y, (222, 106, 90))
    im.rect(12, 24, 52, 28, (60, 48, 40))
    im.rect(13, 25, 51, 27, (110, 104, 92))
    for x in range(14, 52, 5):
        im.rect(x, 18, x + 2, 25, (60, 48, 40))
    im.rect(18, 4, 46, 20, (60, 48, 40))
    im.rect(20, 6, 44, 18, (86, 76, 68))
    im.rect(22, 8, 42, 16, (255, 236, 170))
    im.rect(24, 9, 40, 12, (255, 250, 214))
    im.rect(30, 8, 32, 16, (86, 76, 68))
    im.rect(17, 0, 47, 5, (60, 48, 40))
    im.rect(18, 1, 46, 3, (140, 70, 58))
    im.rect(28, 62, 36, 72, (60, 48, 40))
    im.rect(29, 63, 35, 71, (255, 226, 150))
    im.rect(31, 63, 33, 71, (60, 48, 40))
    return im


def make_prop_mast():
    im = Img(184, 236)
    post(im, 88, 6, 232, 9, WOOD)
    im.rect(18, 62, 166, 69, WOOD['outline'])
    im.rect(20, 63, 164, 67, WOOD['mid'])
    im.rect(20, 63, 164, 64, WOOD['hi'])
    for y in range(72, 178):
        t = (y - 72) / 106.0
        x0 = 30 + int(10 * t)
        x1 = 86 - int(6 * t)
        wob = int(2 * math.sin(y / 9.0))
        im.rect(x0, y, x1 + wob, y, (70, 60, 48))
        im.rect(x0 + 1, y, x1 - 1 + wob, y, (226, 220, 200))
        if y < 110:
            im.rect(x0 + 2, y, x0 + 10, y, (240, 236, 218))
    for y in range(80, 190):
        t = (y - 80) / 110.0
        x0 = 100 + int(4 * t)
        x1 = 156 - int(16 * t)
        wob = int(2 * math.sin(y / 8.0 + 1))
        im.rect(x0, y, x1 + wob, y, (70, 60, 48))
        im.rect(x0 + 1, y, x1 - 1 + wob, y, (198, 192, 172))
        if y < 120:
            im.rect(x0 + 2, y, x1 - 6, y, (218, 212, 192))
    for (hx, hy, hr) in ((52, 120, 5), (44, 150, 4), (128, 140, 5), (140, 100, 3)):
        im.ellipse(hx, hy, hr, hr // 2, (0, 0, 0, 0))
        for k in range(hr + 1):
            im.px(hx - hr + k, hy - hr // 2, (70, 60, 48), 160)
    for y in range(6, 220, 4):
        im.px(78 + int(2 * math.sin(y / 20)), y, (90, 72, 48), 190)
        im.px(107 + int(2 * math.cos(y / 18)), y, (90, 72, 48), 190)
    return im


def make_prop_lifeboat():
    im = Img(112, 40)
    for y in range(12, 34):
        t = (y - 12) / 22.0
        inset = int(t * 14)
        im.rect(4 + inset, y, 107 - inset, y, (48, 32, 20))
        im.rect(6 + inset, y, 105 - inset, y, (168, 116, 70))
        im.rect(7 + inset, y, 60, y, (196, 142, 88))
        if y > 26:
            im.rect(9 + inset, y, 102 - inset, y, (120, 80, 46))
    for x in range(20, 100, 18):
        im.rect(x, 4, x + 4, 14, (60, 42, 26))
        im.rect(x + 1, 5, x + 3, 13, (186, 132, 80))
    im.rect(6, 10, 106, 14, (60, 42, 26))
    im.rect(7, 11, 105, 12, (206, 152, 96))
    return im


def make_prop_cauldron():
    im = Img(84, 96)
    for i in range(5):
        x = 12 + i * 13
        im.rect(x, 84, x + 14, 94, (50, 46, 42))
        im.rect(x + 1, 85, x + 13, 93, (124, 126, 120) if i % 2 else (104, 106, 102))
        im.rect(x + 2, 85, x + 12, 87, (156, 158, 150))
    im.rect(16, 76, 66, 82, (48, 32, 20))
    im.rect(18, 77, 64, 80, (120, 82, 48))
    im.ellipse(42, 54, 32, 26, (24, 28, 34))
    im.ellipse(42, 54, 30, 24, (62, 70, 82))
    im.ellipse(38, 48, 20, 14, (86, 96, 110))
    im.rect(10, 34, 74, 44, (24, 28, 34))
    im.rect(12, 35, 72, 42, (74, 84, 96))
    im.rect(12, 35, 72, 37, (118, 130, 144))
    im.rect(14, 44, 70, 50, (44, 52, 62))
    im.rect(6, 44, 14, 50, (24, 28, 34))
    im.rect(70, 44, 78, 50, (24, 28, 34))
    im.rect(7, 45, 12, 48, (84, 94, 108))
    im.rect(71, 45, 76, 48, (84, 94, 108))
    im.ellipse(42, 41, 29, 4, (120, 60, 26))
    im.ellipse(42, 40, 27, 4, (214, 128, 54))
    im.ellipse(37, 39, 12, 2, (244, 168, 84))
    im.px(30, 39, (255, 224, 160))
    im.px(50, 40, (255, 224, 160))
    return im


PROPS = {
    'lamp': make_prop_lamp,
    'fence': make_prop_fence,
    'mailbox': make_prop_mailbox,
    'sign': make_prop_sign,
    'anchor': make_prop_anchor,
    'buoy': make_prop_buoy,
    'driftwood': make_prop_driftwood,
    'lighthouse': make_prop_lighthouse,
    'mast': make_prop_mast,
    'lifeboat': make_prop_lifeboat,
    'cauldron': make_prop_cauldron,
}


# ---------------------------------------------------------------- 미리보기
def preview():
    """실제 배경 위에 타일을 얹은 장면 + 확대 컷."""
    try:
        scene = Image.new('RGBA', (960, 540), (120, 200, 240, 255))
        bg = Image.open(os.path.join(ROOT, 'public', 'assets', 'bg-town.webp')).convert('RGBA')
        bg = bg.resize((960, 540), Image.LANCZOS)
        scene.alpha_composite(bg)
        g = Image.open(os.path.join(OUT, 'ground-town.png'))
        for x in range(0, 960, 512):
            scene.alpha_composite(g, (x, 452 - 8))
        pl = Image.open(os.path.join(OUT, 'plat-town.png'))
        caps, midw = 30, 72
        left = pl.crop((0, 0, caps, PLAT_H))
        mid = pl.crop((caps, 0, caps + midw, PLAT_H))
        right = pl.crop((caps + midw, 0, PLAT_W, PLAT_H))
        for (px_, py_, pw) in ((140, 340, 300), (520, 240, 360), (700, 350, 260)):
            ty = py_ - PLAT_SY
            scene.alpha_composite(left, (px_, ty))
            for mx in range(px_ + caps, px_ + pw - caps, midw):
                scene.alpha_composite(mid, (mx, ty))
            scene.alpha_composite(right, (px_ + pw - caps, ty))
        # 캐릭터를 세워 스케일 비교
        ch = Image.open(os.path.join(PREV, '_player-frame.png'))
        scene.alpha_composite(ch, (600, 452 - 93 + 6))
        lad = Image.open(os.path.join(OUT, 'ladder-wood.png'))
        for yy in range(348, 452, 30):
            scene.alpha_composite(lad, (120, yy))
        scene.save(os.path.join(PREV, 'tiles-preview-town.png'))

        # 확대 컷 (6배)
        crop = scene.crop((0, 300, 320, 480)).resize((320 * 3, 180 * 3), Image.NEAREST)
        scene.crop((380, 210, 900, 480)).resize((1040, 540), Image.NEAREST).save(
            os.path.join(PREV, 'tiles-2x-town.png'))
        crop.save(os.path.join(PREV, 'tiles-zoom-town.png'))
    except Exception as e:  # 배경이 없어도 생성은 성공시키기
        print('preview skipped:', e)


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREV, exist_ok=True)
    seeds = dict(town=11, hill=23, boss=37, highland=41, star_boss=53, my_home=67,
                 coast=71, shipwreck=83, cloud_road=89, clocktower=97, sanctum=101,
                 home_room=107)
    for theme, seed in seeds.items():
        g = make_ground(theme, seed)
        g.save(os.path.join(OUT, 'ground-%s.png' % theme))
        pl = make_platform(theme, seed + 5)
        pl.save(os.path.join(OUT, 'plat-%s.png' % theme))
        print('ground-%s.png / plat-%s.png' % (theme, theme))
    for kind in ('wood', 'rope'):
        make_ladder(kind).save(os.path.join(OUT, 'ladder-%s.png' % kind))
        print('ladder-%s.png' % kind)
    for name, fn in PROPS.items():
        pim = fn()
        pim.save(os.path.join(OUT, 'prop-%s.png' % name))
        print('prop-%s.png %dx%d' % (name, pim.w, pim.h))
    if '--no-prev' not in sys.argv:
        preview()


if __name__ == '__main__':
    main()
