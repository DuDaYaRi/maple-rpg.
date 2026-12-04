#!/usr/bin/env python3
"""ChatGPT가 만든 마젠타 배경 스프라이트 시트를 게임용 균일 셀 시트로 변환.

1) 마젠타 배경/프린지 제거 (알파 + 색 복원)
2) 연결요소로 프레임 분리 (프레임끼리 섞임 없음, 잡음 제거)
3) 모자/머리 실루엣 멀티스케일 템플릿 매칭 -> 머리 크기·위치 통일 (지터 방지)
4) 균일 셀 PNG + 검증 격자 이미지 + GIF 미리보기 + 정렬 리포트
"""
import sys, json, os
import numpy as np
import cv2
from PIL import Image, ImageDraw

SRC, OUT_PNG, OUT_GIF = sys.argv[1], sys.argv[2], sys.argv[3]
OUT_W, OUT_H = int(sys.argv[4]), int(sys.argv[5])
ROWS, COLS = 4, 5
ROW_NAMES = ['idle', 'run', 'jump', 'attack']

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
H, W = a.shape[:2]
R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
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
order = sorted(range(1, n), key=lambda i: -stats[i, 4])
big = [i for i in order if stats[i, 4] >= 4000]
small = [i for i in order if 120 <= stats[i, 4] < 4000]
print('big components', len(big), 'small', len(small))

# 행 경계 (centroid y 기준으로 4개 행에 5개씩)
big_sorted = sorted(big, key=lambda i: cent[i][1])
rows = [big_sorted[i * COLS:(i + 1) * COLS] for i in range(ROWS)]
print('per-row counts', [len(r) for r in rows])

frames = []
for r, ids in enumerate(rows):
    ids = sorted(ids, key=lambda i: cent[i][0])
    for c, i in enumerate(ids):
        x, y, w, h, area = stats[i]
        # 같은 프레임에 속한 작은 이펙트 조각 붙이기 (중심이 bbox 근처)
        extra = []
        for s in small:
            sx, sy, sw, sh, sa = stats[s]
            ccx, ccy = cent[s]
            if x - 70 <= ccx <= x + w + 70 and y - 40 <= ccy <= y + h + 40:
                extra.append(s)
        keep = np.zeros((h, w), bool)
        keep |= (lab[y:y + h, x:x + w] == i)
        for s in extra:
            sx, sy, sw, sh, sa = stats[s]
            sub = (lab[sy:sy + sh, sx:sx + sw] == s)
            gx0, gy0 = sx - x, sy - y
            tgt = np.zeros((h, w), bool)
            xs0, ys0 = max(0, gx0), max(0, gy0)
            xs1, ys1 = min(w, gx0 + sw), min(h, gy0 + sh)
            if xs1 <= xs0 or ys1 <= ys0:
                continue
            tgt[ys0:ys1, xs0:xs1] = sub[ys0 - gy0:ys1 - gy0, xs0 - gx0:xs1 - gx0]
            keep |= tgt
        cell = rgba[y:y + h, x:x + w].copy()
        cell[:, :, 3] = np.where(keep, cell[:, :, 3], 0)
        yy, xx = np.where(cell[:, :, 3] > 24)
        cbx0, cbx1, cby0, cby1 = xx.min(), xx.max() + 1, yy.min(), yy.max() + 1
        cell = cell[cby0:cby1, cbx0:cbx1]
        frames.append(dict(row=r, col=c, img=cell, extras=len(extra)))

# ---- 머리 템플릿 ----
ref = frames[0]
h0, w0 = ref['img'].shape[:2]
tpl_h = max(24, int(h0 * 0.34))
bw = max(20, int(w0 * 0.50))
band = ref['img'][:tpl_h, :, 3].astype(np.float32)
cwts = np.convolve(band.sum(axis=0), np.ones(11) / 11, 'same')
cx0 = int(np.argmax(cwts))
bx = int(np.clip(cx0 - bw // 2, 0, w0 - bw))
tpl = cv2.cvtColor(np.ascontiguousarray(ref['img'][:tpl_h, bx:bx + bw]), cv2.COLOR_RGBA2BGRA)

for f in frames:
    img = cv2.cvtColor(np.ascontiguousarray(f['img']), cv2.COLOR_RGBA2BGRA)
    best = (-1, 1.0, 0, 0)
    for s in np.arange(0.80, 1.21, 0.01):
        t = tpl if abs(s - 1) < 1e-6 else cv2.resize(tpl, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        th, tw = t.shape[:2]
        if th > img.shape[0] or tw > img.shape[1]:
            continue
        res = cv2.matchTemplate(img, t, cv2.TM_CCOEFF_NORMED)
        _, mxv, _, mxloc = cv2.minMaxLoc(res)
        if mxv > best[0]:
            best = (mxv, float(s), mxloc[0], mxloc[1])
    f['score'], f['scale'], f['tx'], f['ty'] = best

canon_tx, canon_ty = frames[0]['tx'], frames[0]['ty']
norm = []
for f in frames:
    k = 1.0 / f['scale']
    img = f['img']
    if abs(k - 1.0) > 1e-3:
        nw, nh = max(1, int(round(img.shape[1] * k))), max(1, int(round(img.shape[0] * k)))
        img = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA)
    norm.append(dict(row=f['row'], col=f['col'], img=img,
                     ox=int(round(canon_tx - f['tx'] * k)), oy=int(round(canon_ty - f['ty'] * k)),
                     score=f['score'], scale=f['scale']))

minx = min(n['ox'] for n in norm); miny = min(n['oy'] for n in norm)
maxx = max(n['ox'] + n['img'].shape[1] for n in norm)
maxy = max(n['oy'] + n['img'].shape[0] for n in norm)
PAD = 3
SW, SH = maxx - minx + PAD * 2, maxy - miny + PAD * 2
print('normalized tile', SW, SH)

sheet = Image.new('RGBA', (SW * COLS, SH * ROWS), (0, 0, 0, 0))
for n_ in norm:
    tile = Image.fromarray(np.ascontiguousarray(n_['img']), 'RGBA')
    sheet.alpha_composite(tile, (n_['col'] * SW + n_['ox'] - minx + PAD,
                                 n_['row'] * SH + n_['oy'] - miny + PAD))

out = sheet.resize((OUT_W * COLS, OUT_H * ROWS), Image.LANCZOS)
out.save(OUT_PNG)

# ---- idle 행 발바닥 정렬: 몸통이 흔들려도 발은 땅에 붙어 있도록 ----
arr = np.array(out)
CW, CH = OUT_W, OUT_H
Rc, Gc, Bc, Ac = arr[:, :, 0].astype(int), arr[:, :, 1].astype(int), arr[:, :, 2].astype(int), arr[:, :, 3].astype(int)
boot = (Ac > 150) & (Rc > 55) & (Rc < 170) & (Gc > 30) & (Gc < 115) & (Bc < 95) & (Rc > Gc) & (Gc >= Bc) & ((Rc - Bc) > 30)
bottoms = []
for c in range(COLS):
    ys_, _ = np.where(boot[0:CH, c * CW:(c + 1) * CW])
    bottoms.append(int(ys_.max()) if len(ys_) else None)
valid = [b for b in bottoms if b is not None]
if valid:
    target = int(np.median(valid))
    fixed = out.copy()
    for c, b in enumerate(bottoms):
        if b is None or b == target:
            continue
        dy = target - b
        cell = out.crop((c * CW, 0, (c + 1) * CW, CH))
        blank = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
        blank.alpha_composite(cell, (0, dy))
        fixed.paste(blank, (c * CW, 0))
    fixed.save(OUT_PNG)
    out = fixed
    print('idle 발바닥 정렬 보정 bottoms', bottoms, '-> target', target)

prev = out.copy()
d = ImageDraw.Draw(prev)
for r in range(ROWS + 1):
    d.line([(0, r * OUT_H), (prev.width, r * OUT_H)], fill=(0, 170, 255, 150))
for c in range(COLS + 1):
    d.line([(c * OUT_W, 0), (c * OUT_W, prev.height)], fill=(0, 170, 255, 150))
prev.resize((prev.width * 4, prev.height * 4), Image.NEAREST).save(OUT_PNG.replace('.png', '-grid.png'))

# 정렬 검증: 각 행 프레임의 몸통 마스크 바운딩박스(머리 기준 상대 좌표) 분산 리포트
rep = {}
for r in range(ROWS):
    hs = []
    for n_ in norm:
        if n_['row'] != r:
            continue
        ys_, xs_ = np.where(n_['img'][:, :, 3] > 40)
        hs.append((int(xs_.min()) + n_['ox'], int(xs_.max()) + n_['ox'],
                   int(ys_.min()) + n_['oy'], int(ys_.max()) + n_['oy']))
    rep[ROW_NAMES[r]] = {'x0': [h[0] for h in hs], 'x1': [h[1] for h in hs],
                         'y0': [h[2] for h in hs], 'y1': [h[3] for h in hs],
                         'scale': [round(n_['scale'], 3) for n_ in norm if n_['row'] == r],
                         'score': [round(n_['score'], 3) for n_ in norm if n_['row'] == r]}

tiles = []
for r in range(ROWS):
    for c in range(COLS):
        t = out.crop((c * OUT_W, r * OUT_H, (c + 1) * OUT_W, (r + 1) * OUT_H))
        bg = Image.new('RGBA', t.size, (74, 60, 42, 255))
        bg.alpha_composite(t)
        tiles.append(bg.convert('RGB'))
g = [t.resize((t.width * 3, t.height * 3), Image.NEAREST) for t in tiles]
g[0].save(OUT_GIF, save_all=True, append_images=g[1:], duration=110, loop=0)

# ---- 게임용 기준점: 셀 좌표계에서 발밑(anchorY)·몸 중심(anchorX) ----
kx, ky = OUT_W / SW, OUT_H / SH
idle = [n_ for n_ in norm if n_['row'] == 0]
legs_x, feet_y = [], []
for n_ in idle:
    img = n_['img']
    al_m = img[:, :, 3] > 40
    ys_, xs_ = np.where(al_m)
    bottom = ys_.max()
    top = ys_.min()
    hh = max(1, bottom - top)
    band = al_m[int(bottom - hh * 0.16):bottom + 1, :]
    cw = band.sum(axis=0).astype(np.float64)
    legs_x.append(float((cw * np.arange(len(cw))).sum() / cw.sum()) + n_['ox'] - minx + PAD)
    feet_y.append(float(bottom + n_['oy'] - miny + PAD))
anchor_x = float(np.median(legs_x)) * kx
anchor_y = float(np.median(feet_y)) * ky
print('anchor cell coords %.1f,%.1f (legs_x %s feet_y %s)' % (anchor_x, anchor_y, [round(v, 1) for v in legs_x], [round(v, 1) for v in feet_y]))

json.dump({'image': os.path.basename(OUT_PNG), 'rows': ROW_NAMES, 'cols': COLS,
           'cellW': OUT_W, 'cellH': OUT_H, 'tile': [SW, SH],
           'anchor': [round(anchor_x, 2), round(anchor_y, 2)], 'align': rep},
          open(OUT_PNG.replace('.png', '.json'), 'w'), indent=2)
print('saved', OUT_PNG, out.size)
for r in ROW_NAMES:
    print(r, 'scale', rep[r]['scale'], 'score', rep[r]['score'])
    print('   y0', rep[r]['y0'], 'y1', rep[r]['y1'], 'x0', rep[r]['x0'], 'x1', rep[r]['x1'])
