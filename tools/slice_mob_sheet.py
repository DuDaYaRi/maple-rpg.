#!/usr/bin/env python3
"""ChatGPT가 만든 마젠타 배경 몬스터/보스 스프라이트 시트를 게임용 균일 셀 시트로 변환.

플레이어/NPC 시트 파이프라인(slice_sheet.py, slice_npc_sheet.py)과 같은 계열이되,
몬스터는 실루엣이 제각각(머리 템플릿 매칭 불가)이라 다음 방식으로 정규화한다.

1) 마젠타 배경/프린지 제거 (알파 + 색 복원)
2) 알파 열 투영으로 빈 열(gap)을 찾아 프레임(열) 경계를 스스로 잡는다
3) 프레임 전체에 같은 배율을 적용(최대 높이 -> --body)해 스쿼시/스트레치 연출을 살린다
4) 각 프레임 bbox 가로 중앙을 셀 중앙에, bbox 아래를 공통 발밑 기준선(셀 바닥 - lift)에 맞춘다
   -> 프레임 간 세로/가로 떨림 0
5) 균일 셀 PNG + 검수 격자 + GIF 미리보기 + 기준점 JSON

사용:
  python3 tools/slice_mob_sheet.py SRC OUT_PNG [OUT_GIF] --body=172 --cols=4 --lift=0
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
BODY_H = int(opts.get('body', 170))
LIFT = int(opts.get('lift', 0))      # 셀 바닥에서 몬스터 아래쪽까지 띄우는 픽셀(부유형)
PAD = int(opts.get('pad', 3))
GAP_MIN_FRAC = float(opts.get('gapmin', 0.008))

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
rgba = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)

# ---- 2) 빈 열(gap)로 프레임 경계 찾기 ----
colsum = solid.sum(axis=0)
empty = colsum <= 1
# 너무 짧은 빈 구간은 무시(프레임 내부 구멍)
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
# 앞뒤 여백이 아닌, 프레임 사이 구간만 경계로 사용
inner = [r for r in runs if r[0] > 0 and r[1] < W]
print('gaps', runs, 'inner', len(inner))
if len(inner) >= COLS - 1:
    # 가장 넓은 (COLS-1)개 구간을 경계로 택한다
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

# ---- 3) 프레임별 배율 (면적 기준으로 시각 크기를 맞춰 스쿼시/스트레치를 살린다) ----
ref = frames[0]['img']
ref_a = float(ref.shape[1] * ref.shape[0])
base = BODY_H / float(ref.shape[0])
norm = []
for f in frames:
    img = f['img']
    a_ = float(img.shape[1] * img.shape[0])
    s = base * (ref_a / a_) ** 0.5
    nw, nh = max(1, int(round(img.shape[1] * s))), max(1, int(round(img.shape[0] * s)))
    img = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA)
    norm.append(dict(col=f['col'], img=img, scale=s))
    print('frame', f['col'], 'scale', round(s, 3), '->', nw, 'x', nh)

# ---- 4) 셀 크기 · 기준선 정렬 ----
maxw_s = max(n['img'].shape[1] for n in norm)
maxh_s = max(n['img'].shape[0] for n in norm)
CW = maxw_s + PAD * 2
CH = maxh_s + LIFT + PAD * 2
out = Image.new('RGBA', (CW * COLS, CH), (0, 0, 0, 0))
for n in norm:
    tile = Image.fromarray(np.ascontiguousarray(n['img']), 'RGBA')
    ox = (CW - tile.width) // 2
    oy = CH - PAD - LIFT - tile.height
    out.alpha_composite(tile, (n['col'] * CW + ox, oy))

arr = np.array(out)
# 리샘플 후 남은 1px 차이까지 정수 시프트로 제거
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
print('final bottoms', fb, 'variance', max(fb) - min(fb))
out.save(OUT_PNG)

# ---- 5) 기준점 (셀 좌표: 발밑 y, bbox 가로 중앙 x) ----
anchor_x = CW / 2.0
anchor_y = float(np.median(fb))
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
g[0].save(OUT_GIF, save_all=True, append_images=g[1:], duration=170, loop=0)

report = {
    'image': os.path.basename(OUT_PNG), 'cols': COLS, 'cellW': CW, 'cellH': CH,
    'anchor': [round(anchor_x, 2), round(anchor_y, 2)], 'lift': LIFT,
    'bodySrcMax': maxh if False else int(ref.shape[0]), 'scaleToCell': round(base, 3), 'feetFinal': fb,
}
json.dump(report, open(OUT_PNG.replace('.png', '.json'), 'w'), indent=2)
print('saved', OUT_PNG, out.size)
