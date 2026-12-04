#!/usr/bin/env python3
"""ChatGPT가 만든 마젠타 배경 NPC 대기(idle) 시트를 게임용 균일 셀 시트로 변환.

플레이어 시트(tools/slice_sheet.py)와 같은 파이프라인이되, NPC 시트는 1행 × N열
(idle 전용)이라 열 단위로 프레임을 모은다.

1) 마젠타 배경/프린지 제거 (알파 + 색 복원)
2) 큰 연결요소를 열(프레임) 단위로 묶고, 같은 프레임의 작은 조각(지팡이 끝 빛 등)을 붙인다
3) 머리 실루엣 멀티스케일 템플릿 매칭 -> 프레임마다 머리 크기·위치 통일 (지터 방지)
4) 발바닥(가장 아래 알파 행)을 공통 기준선에 맞춘다
5) 균일 셀 PNG + 검증 격자 이미지 + GIF 미리보기 + 기준점 JSON

사용:
  python3 tools/slice_npc_sheet.py SRC OUT_PNG [OUT_GIF] [--body 170] [--cols 5] [--pad 4]
"""
import sys, os, json
import numpy as np
import cv2
from PIL import Image, ImageDraw

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opts = {}
for a in sys.argv[1:]:
    if a.startswith('--'):
        k, _, v = a[2:].partition('=')
        opts[k] = v

SRC = args[0]
OUT_PNG = args[1]
OUT_GIF = args[2] if len(args) > 2 else OUT_PNG.replace('.png', '-preview.gif')
COLS = int(opts.get('cols', 5))
BODY_H = int(opts.get('body', 170))   # 프레임별 캐릭터 높이(셀 픽셀) — 게임에서 0.5배로 그린다
PAD = int(opts.get('pad', 4))

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
H, W = a.shape[:2]
R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]

# ---- 1) 마젠타 키잉 + 프린지 제거 ----
magenta = np.array([250.0, 2.0, 252.0], dtype=np.float32)
m = np.minimum(R, B) - G
alpha = np.clip(1.0 - m / 248.0, 0.0, 1.0)
alpha[alpha < 0.06] = 0.0
al = np.clip(alpha, 1e-4, 1.0)[:, :, None]
rgb = np.clip((a - (1.0 - al) * magenta.reshape(1, 1, 3)) / al, 0, 255)
rgb = np.where(al > 0.999, a, rgb)
rgba = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)
mask = (alpha > 0.15).astype(np.uint8)

n, lab, stats, cent = cv2.connectedComponentsWithStats(mask, 8)
areas = [(stats[i, 4], i) for i in range(1, n)]
areas.sort(reverse=True)
big_thr = max(900, int(0.0025 * W * H))
big = [i for ar, i in areas if ar >= big_thr]
small = [i for ar, i in areas if 100 <= ar < big_thr]
print('components big', len(big), 'small', len(small), 'big_thr', big_thr)

# ---- 2) 열 단위로 프레임 묶기 ----
cellw = W / COLS
columns = [[] for _ in range(COLS)]
for i in big:
    cx, cy = cent[i]
    k = int(min(COLS - 1, max(0, round(cx / cellw - 0.5))))
    columns[k].append(i)
missing = [k for k, v in enumerate(columns) if not v]
print('per-column big counts', [len(v) for v in columns])
if missing:
    raise SystemExit('프레임을 %d개 열에서 찾지 못했습니다: %s' % (COLS, missing))

frames = []
for c, ids in enumerate(columns):
    keep = np.zeros(mask.shape, bool)
    x0 = min(stats[i, 0] for i in ids)
    y0 = min(stats[i, 1] for i in ids)
    x1 = max(stats[i, 0] + stats[i, 2] for i in ids)
    y1 = max(stats[i, 1] + stats[i, 3] for i in ids)
    # 이 프레임에 속한 큰 조각 전부
    for i in ids:
        keep |= (lab == i)
    # 작은 조각: 중심이 프레임 bbox 근처(열 경계 안)면 붙인다
    extras = 0
    for s in small:
        sx, sy, sw, sh, sa = stats[s]
        ccx, ccy = cent[s]
        if not (x0 - 60 <= ccx <= x1 + 60 and y0 - 60 <= ccy <= y1 + 60):
            continue
        if abs(ccx - cent[ids[0]][0]) > cellw * 0.62 and len(ids) == 1:
            continue
        keep |= (lab == s)
        extras += 1
    cell = rgba.copy()
    cell[:, :, 3] = np.where(keep, cell[:, :, 3], 0)
    ys, xs = np.where(cell[:, :, 3] > 24)
    bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    frames.append(dict(col=c, img=cell[by0:by1, bx0:bx1].copy(), extras=extras))
    print('frame', c, 'bbox', bx1 - bx0, 'x', by1 - by0, 'extras', extras)

# ---- 3) 머리 템플릿 정렬 ----
ref = frames[0]
h0, w0 = ref['img'].shape[:2]
tpl_h = max(24, int(h0 * 0.32))
band = ref['img'][:tpl_h, :, 3].astype(np.float32)
cwts = np.convolve(band.sum(axis=0), np.ones(11) / 11, 'same')
cx0 = int(np.argmax(cwts))
bw = max(16, int(w0 * 0.46))
bx = int(np.clip(cx0 - bw // 2, 0, w0 - bw))
tpl = cv2.cvtColor(np.ascontiguousarray(ref['img'][:tpl_h, bx:bx + bw]), cv2.COLOR_RGBA2BGRA)

for f in frames:
    img = cv2.cvtColor(np.ascontiguousarray(f['img']), cv2.COLOR_RGBA2BGRA)
    best = (-1.0, 1.0, 0, 0)
    for s in np.arange(0.90, 1.111, 0.01):
        t = tpl if abs(s - 1) < 1e-6 else cv2.resize(tpl, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        th, tw = t.shape[:2]
        if th > img.shape[0] or tw > img.shape[1]:
            continue
        res = cv2.matchTemplate(img, t, cv2.TM_CCOEFF_NORMED)
        _, mxv, _, mxloc = cv2.minMaxLoc(res)
        if mxv > best[0]:
            best = (mxv, float(s), mxloc[0], mxloc[1])
    f['score'], f['scale'], f['tx'], f['ty'] = best
    print('frame', f['col'], 'head match score', round(best[0], 3), 'scale', best[1], 't', best[2], best[3])

canon_tx, canon_ty = frames[0]['tx'], frames[0]['ty']
norm = []
for f in frames:
    k = 1.0 / f['scale']
    img = f['img']
    if abs(k - 1.0) > 1e-3:
        nw, nh = max(1, int(round(img.shape[1] * k))), max(1, int(round(img.shape[0] * k)))
        img = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA)
    norm.append(dict(col=f['col'], img=img,
                     ox=int(round(canon_tx - f['tx'] * k)), oy=int(round(canon_ty - f['ty'] * k)),
                     score=f['score'], scale=f['scale']))

minx = min(n['ox'] for n in norm)
miny = min(n['oy'] for n in norm)
maxx = max(n['ox'] + n['img'].shape[1] for n in norm)
maxy = max(n['oy'] + n['img'].shape[0] for n in norm)
SW, SH = maxx - minx + PAD * 2, maxy - miny + PAD * 2
print('normalized tile', SW, SH)

# 세로 기준선 정렬용: 정규화 타일 위에서 발바닥 위치를 찾아 공통선에 맞춘다
sheet0 = Image.new('RGBA', (SW * COLS, SH), (0, 0, 0, 0))
for n_ in norm:
    tile = Image.fromarray(np.ascontiguousarray(n_['img']), 'RGBA')
    sheet0.alpha_composite(tile, (n_['col'] * SW + n_['ox'] - minx + PAD, n_['oy'] - miny + PAD))

arr0 = np.array(sheet0)
bottoms = []
for c in range(COLS):
    col = arr0[:, c * SW:(c + 1) * SW, 3]
    ys, _ = np.where(col > 60)
    bottoms.append(int(ys.max()) if len(ys) else None)
print('feet bottoms', bottoms)
target = int(np.median([b for b in bottoms if b is not None]))

fixed = Image.new('RGBA', sheet0.size, (0, 0, 0, 0))
for c in range(COLS):
    cell = sheet0.crop((c * SW, 0, (c + 1) * SW, SH))
    dy = 0 if bottoms[c] is None else target - bottoms[c]
    fixed.alpha_composite(cell, (c * SW, dy))

# ---- 4) 균일 셀로 리샘플 (높이 BODY_H 기준) ----
# 캐릭터(모자/머리 꼭대기 ~ 발바닥) 실제 높이를 재서 셀 높이를 정한다
ys, _ = np.where(np.array(fixed)[:, :, 3] > 60)
char_top, char_bottom = int(ys.min()), int(ys.max())
char_h = char_bottom - char_top + 1
scale = BODY_H / float(char_h)
CW = int(round(SW * scale))
CH = int(round(SH * scale))
out = fixed.resize((CW * COLS, CH), Image.LANCZOS)
print('char height', char_h, '-> scale', round(scale, 3), 'cell', CW, CH)

arr = np.array(out)
# 최종 발바닥 기준선 — 리샘플 후 남은 1px 차이까지 정수 시프트로 없앤다
fb = []
for c in range(COLS):
    ys_, _ = np.where(arr[:, c * CW:(c + 1) * CW, 3] > 60)
    fb.append(int(ys_.max()))
ftarget = int(np.median(fb))
if max(fb) != min(fb):
    shifted = Image.new('RGBA', out.size, (0, 0, 0, 0))
    for c in range(COLS):
        cell = out.crop((c * CW, 0, (c + 1) * CW, CH))
        shifted.alpha_composite(cell, (c * CW, ftarget - fb[c]))
    out = shifted
    arr = np.array(out)
    fb = []
    for c in range(COLS):
        ys_, _ = np.where(arr[:, c * CW:(c + 1) * CW, 3] > 60)
        fb.append(int(ys_.max()))
print('final feet', fb, 'variance', max(fb) - min(fb))
out.save(OUT_PNG)

# ---- 5) 기준점 (셀 좌표계: 발밑 y, 다리 중심 x) ----
legs_x, feet_y = [], []
for c in range(COLS):
    cell = arr[:, c * CW:(c + 1) * CW, 3] > 40
    ys_, xs_ = np.where(cell)
    bottom = ys_.max()
    top = ys_.min()
    hh = max(1, bottom - top)
    bandm = cell[int(bottom - hh * 0.16):bottom + 1, :]
    cw = bandm.sum(axis=0).astype(np.float64)
    legs_x.append(float((cw * np.arange(len(cw))).sum() / cw.sum()))
    feet_y.append(float(bottom))
anchor_x = float(np.median(legs_x))
anchor_y = float(np.median(feet_y))
print('anchor cell %.1f,%.1f' % (anchor_x, anchor_y))

# ---- 6) 검수 격자 / GIF ----
prev = out.copy()
d = ImageDraw.Draw(prev)
for c in range(COLS + 1):
    d.line([(c * CW, 0), (c * CW, prev.height)], fill=(0, 170, 255, 150))
d.line([(0, int(anchor_y)), (prev.width, int(anchor_y))], fill=(255, 80, 80, 180))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save(OUT_PNG.replace('.png', '-grid.png'))

tiles = []
for c in range(COLS):
    t = out.crop((c * CW, 0, (c + 1) * CW, CH))
    bg = Image.new('RGBA', t.size, (74, 60, 42, 255))
    bg.alpha_composite(t)
    tiles.append(bg.convert('RGB'))
g = [t.resize((t.width * 2, t.height * 2), Image.NEAREST) for t in tiles]
g[0].save(OUT_GIF, save_all=True, append_images=g[1:], duration=140, loop=0)

report = {
    'image': os.path.basename(OUT_PNG), 'cols': COLS, 'cellW': CW, 'cellH': CH,
    'anchor': [round(anchor_x, 2), round(anchor_y, 2)],
    'charHeight': char_h, 'scaleToCell': round(scale, 3),
    'feetFinal': fb, 'headScales': [round(n['scale'], 3) for n in norm],
    'headScores': [round(n['score'], 3) for n in norm],
    'extras': [f['extras'] for f in frames]
}
json.dump(report, open(OUT_PNG.replace('.png', '.json'), 'w'), indent=2)
print('saved', OUT_PNG, out.size)
