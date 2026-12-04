#!/usr/bin/env python3
"""ChatGPT가 만든 마젠타 배경 펫(강아지 은동이) 스프라이트 시트를 게임용 균일 셀 시트로 변환.

NPC/몬스터 파이프라인(slice_npc_sheet.py, slice_mob_sheet.py)과 같은 계열이되,
펫은 꼬리 흔들림 때문에 프레임마다 bbox 폭이 달라지므로 다음처럼 정렬한다.

1) 마젠타 배경/프린지 제거 (알파 + 색 복원)
2) 알파 열 투영으로 빈 열(gap)을 찾아 프레임(열) 경계를 스스로 잡는다
3) 네 프레임에 같은 배율을 적용(프레임 높이 중앙값 -> --body)해 몸 크기를 고정한다
4) 가로는 bbox 중심이 아니라 '발밑 띠(feet band)'의 무게중심에 맞춘다
   -> 꼬리가 좌우로 흔들려도 몸통이 흔들리지 않는다 (가로 지터 0)
5) 발밑(가장 아래 알파 행)을 공통 기준선에 맞춘다 (세로 지터 0)
6) 균일 셀 PNG + 검수 격자 + GIF 미리보기 + 기준점 JSON

사용:
  python3 tools/slice_pet_sheet.py SRC OUT_PNG [OUT_GIF] --body=196 --cols=4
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
COLS = int(opts.get('cols', 4))
BODY_H = int(opts.get('body', 196))    # 프레임별 캐릭터 높이(셀 픽셀) — 게임에서 0.5배로 그린다
PAD = int(opts.get('pad', 4))
FEET_BAND = float(opts.get('feetband', 0.18))   # 가로 정렬에 쓰는 발밑 띠 비율(프레임 높이 기준)
GAP_MIN_FRAC = float(opts.get('gapmin', 0.008))

im = Image.open(SRC).convert('RGB')

# 생성 원본에 섞여 들어온 붉은 얼룩(혀/번짐) 한 곳만 지운다: 마젠타로 덮으면 키잉 단계에서 사라진다.
# --wipe-red=X0,Y0,X1,Y1 (원본 픽셀 좌표). 갈색 털(G>=52)은 건드리지 않는다.
wipe = opts.get('wipe-red')
if wipe:
    x0, y0, x1, y1 = [int(v) for v in wipe.split(',')]
    w = np.array(im).astype(np.int32)
    reg = w[y0:y1, x0:x1]
    R_, G_, B_ = reg[:, :, 0], reg[:, :, 1], reg[:, :, 2]
    hit = (R_ - G_ > 85) & (R_ > 100) & (B_ < 150)
    reg[hit] = [248, 8, 248]
    w[y0:y1, x0:x1] = reg
    im = Image.fromarray(w.astype(np.uint8), 'RGB')
    print('wiped red blemish in', (x0, y0, x1, y1), 'pixels', int(hit.sum()))

a = np.asarray(im).astype(np.float32)
H, W = a.shape[:2]
R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]

# ---- 1) 마젠타 키잉 + 프린지 제거 ----
magenta = np.array([250.0, 2.0, 252.0], dtype=np.float32)
m = np.minimum(R, B) - G
alpha = np.clip(1.0 - m / 248.0, 0.0, 1.0)
alpha[alpha < 0.06] = 0.0
al = np.clip(alpha, 1e-4, 1.0)[:, :, None]
solid = (alpha > 0.15).astype(np.uint8)

# 테두리에 붙은 작은 잡티(모서리 안티에일리어싱 등) 제거
nlab, lab, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
speck = max(120, int(1e-5 * W * H))
for i in range(1, nlab):
    x, y, w_, h_, area = stats[i]
    touches = x <= 2 or y <= 2 or x + w_ >= W - 2 or y + h_ >= H - 2
    if area < speck and (touches or area < 40):
        solid[lab == i] = 0
solid = solid.astype(bool)
alpha = np.where(solid, alpha, 0.0)

rgb = np.clip((a - (1.0 - al) * magenta.reshape(1, 1, 3)) / al, 0, 255)
rgb = np.where(al > 0.999, a, rgb)

# 프린지 제거: 반투명 가장자리의 색을 가장 가까운 불투명 픽셀 색으로 바꿔
# 마젠타·이상한 색(녹색 잡티 등)이 테두리에 남지 않게 한다.
opaque = alpha > 0.985
if opaque.any() and (~opaque).any():
    inv = (~opaque).astype(np.uint8)
    _, labels = cv2.distanceTransformWithLabels(
        inv, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys_o, xs_o = np.where(opaque)
    order = np.zeros(int(labels.max()) + 1, dtype=np.int32)
    flat_idx = ys_o.astype(np.int64) * W + xs_o.astype(np.int64)
    # distanceTransformWithLabels의 라벨은 1부터 불투명 픽셀 순서와 대응한다
    lut = np.zeros(int(labels.max()) + 1, dtype=np.int64)
    lab_of_opaque = labels[ys_o, xs_o]
    lut[lab_of_opaque] = flat_idx
    fill = lut[labels]
    fy, fx = (fill // W).astype(np.int32), (fill % W).astype(np.int32)
    rgb = np.where(inv[:, :, None] > 0, rgb[fy, fx], rgb)

rgba = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)

# ---- 2) 빈 열(gap)로 프레임 경계 찾기 ----
colsum = solid.sum(axis=0)
empty = colsum <= 1
runs = []
i = 0
gap_min = max(6, int(GAP_MIN_FRAC * W))
while i < W:
    if empty[i]:
        j = i
        while j < W and empty[j]:
            j += 1
        runs.append((i, j))
        i = j
    else:
        i += 1
runs = [r for r in runs if r[1] - r[0] >= gap_min]
inner = [r for r in runs if r[0] > 0 and r[1] < W]
print('gaps', runs, 'inner', len(inner))
if len(inner) >= COLS - 1:
    inner_sorted = sorted(inner, key=lambda r: (r[1] - r[0]), reverse=True)[:COLS - 1]
    cuts = sorted([(r[0] + r[1]) // 2 for r in inner_sorted])
else:
    print('!! 빈 구간이 부족해 균등 분할로 대체합니다')
    cuts = [int(W * k / COLS) for k in range(1, COLS)]
bounds = [0] + cuts + [W]
print('frame bounds', bounds)

frames = []
for c in range(COLS):
    x0, x1 = bounds[c], bounds[c + 1]
    cell = rgba[:, x0:x1].copy()
    ys, xs = np.where(cell[:, :, 3] > 24)
    if not len(ys):
        raise SystemExit('frame %d is empty' % c)
    bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    frames.append(dict(col=c, img=cell[by0:by1, bx0:bx1].copy()))
    print('frame', c, 'x', x0, x1, 'size', bx1 - bx0, 'x', by1 - by0)

# ---- 3) 네 프레임 공통 배율 (프레임 높이 중앙값 -> BODY_H) ----
# 강아지는 프레임마다 몸을 스쿼시/스트레치하지 않으므로 같은 배율을 쓴다.
heights = [f['img'].shape[0] for f in frames]
ref_h = float(np.median(heights))
s = BODY_H / ref_h
print('frame heights', heights, 'median', ref_h, 'uniform scale', round(s, 4))
norm = []
for f in frames:
    img = f['img']
    nw, nh = max(1, int(round(img.shape[1] * s))), max(1, int(round(img.shape[0] * s)))
    img = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA)
    norm.append(dict(col=f['col'], img=img))
    print('frame', f['col'], '->', nw, 'x', nh)

# ---- 4) 가로 정렬: 발밑 띠 무게중심 ----
ref_x = []
for n in norm:
    mask = n['img'][:, :, 3] > 40
    ys, xs = np.where(mask)
    bottom = ys.max()
    h = bottom - ys.min() + 1
    band_top = int(bottom - max(2, h * FEET_BAND))
    band = mask[band_top:bottom + 1, :]
    bw = band.sum(axis=0).astype(np.float64)
    if bw.sum() <= 0:
        bw = mask.sum(axis=0).astype(np.float64)
    cx = float((bw * np.arange(len(bw))).sum() / bw.sum())
    ref_x.append(cx)
print('feet-band centers', [round(v, 1) for v in ref_x])

max_half_l = max(ref_x[i] for i in range(COLS))
max_half_r = max(norm[i]['img'].shape[1] - ref_x[i] for i in range(COLS))
CW = int(np.ceil(max(max_half_l, max_half_r))) * 2 + PAD * 2
CH = max(n['img'].shape[0] for n in norm) + PAD * 2
ax = CW / 2.0
out = Image.new('RGBA', (CW * COLS, CH), (0, 0, 0, 0))
for i, n in enumerate(norm):
    tile = Image.fromarray(np.ascontiguousarray(n['img']), 'RGBA')
    ox = int(round(ax - ref_x[i]))
    oy = CH - PAD - tile.height
    out.alpha_composite(tile, (i * CW + ox, oy))

arr = np.array(out)
# 가로: 리샘플 후 남은 1px 차이까지, 세로: 발밑 1px 차이까지 정수 시프트로 제거
fx, fb = [], []
for c in range(COLS):
    mask = arr[:, c * CW:(c + 1) * CW, 3] > 60
    ys_, xs_ = np.where(mask)
    bottom = ys_.max()
    hh = bottom - ys_.min() + 1
    band = mask[int(bottom - max(2, hh * FEET_BAND)):bottom + 1, :]
    bw = band.sum(axis=0).astype(np.float64)
    fx.append(float((bw * np.arange(len(bw))).sum() / bw.sum()))
    fb.append(int(bottom))
print('after place: x', [round(v, 1) for v in fx], 'bottom', fb)
xt = float(np.median(fx))
if max(fx) - min(fx) > 0.49:
    shifted = Image.new('RGBA', out.size, (0, 0, 0, 0))
    for c in range(COLS):
        cell = out.crop((c * CW, 0, (c + 1) * CW, CH))
        shifted.alpha_composite(cell, (c * CW + int(round(xt - fx[c])), 0))
    out = shifted
    arr = np.array(out)
ftarget = int(np.median(fb))
if max(fb) != min(fb):
    shifted = Image.new('RGBA', out.size, (0, 0, 0, 0))
    for c in range(COLS):
        cell = out.crop((c * CW, 0, (c + 1) * CW, CH))
        shifted.alpha_composite(cell, (c * CW, ftarget - fb[c]))
    out = shifted
    arr = np.array(out)


def measure():
    res = []
    for c in range(COLS):
        mask = arr[:, c * CW:(c + 1) * CW, 3] > 60
        ys_, xs_ = np.where(mask)
        bottom = int(ys_.max()); top = int(ys_.min())
        hh = bottom - top + 1
        band = mask[int(bottom - max(2, hh * FEET_BAND)):bottom + 1, :]
        bw = band.sum(axis=0).astype(np.float64)
        res.append(dict(bottom=bottom, top=top, x=float((bw * np.arange(len(bw))).sum() / bw.sum())))
    return res


mm = measure()
print('final bottoms', [r['bottom'] for r in mm], 'variance', max(r['bottom'] for r in mm) - min(r['bottom'] for r in mm))
print('final tops', [r['top'] for r in mm], 'spread', max(r['top'] for r in mm) - min(r['top'] for r in mm))
print('final feet x', [round(r['x'], 2) for r in mm], 'spread', round(max(r['x'] for r in mm) - min(r['x'] for r in mm), 2))
out.save(OUT_PNG)

# ---- 5) 기준점 (셀 좌표: 발밑 y, 발밑 띠 중심 x) ----
anchor_x = float(np.median([r['x'] for r in mm]))
anchor_y = float(np.median([r['bottom'] for r in mm]))
print('cell %dx%d anchor %.2f,%.2f' % (CW, CH, anchor_x, anchor_y))

# ---- 6) 검수 격자 / GIF ----
prev = out.copy()
d = ImageDraw.Draw(prev)
for c in range(COLS + 1):
    d.line([(c * CW, 0), (c * CW, prev.height)], fill=(0, 170, 255, 150))
d.line([(0, int(anchor_y)), (prev.width, int(anchor_y))], fill=(255, 80, 80, 180))
d.line([(int(anchor_x), 0), (int(anchor_x), prev.height)], fill=(255, 200, 60, 120))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save(OUT_PNG.replace('.png', '-grid.png'))

tiles = []
for c in range(COLS):
    t = out.crop((c * CW, 0, (c + 1) * CW, CH))
    bg = Image.new('RGBA', t.size, (74, 60, 42, 255))
    bg.alpha_composite(t)
    tiles.append(bg.convert('RGB'))
g = [t.resize((t.width * 3, t.height * 3), Image.NEAREST) for t in tiles]
g[0].save(OUT_GIF, save_all=True, append_images=g[1:], duration=150, loop=0)

report = {
    'image': os.path.basename(OUT_PNG), 'cols': COLS, 'cellW': CW, 'cellH': CH,
    'anchor': [round(anchor_x, 2), round(anchor_y, 2)],
    'bodySrcMedian': round(ref_h, 2), 'scaleToCell': round(s, 4),
    'feetFinal': [r['bottom'] for r in mm], 'topFinal': [r['top'] for r in mm],
    'feetX': [round(r['x'], 2) for r in mm],
}
json.dump(report, open(OUT_PNG.replace('.png', '.json'), 'w'), indent=2)
print('saved', OUT_PNG, out.size)
