#!/usr/bin/env python3
"""생성 이미지(마젠타 배경)를 게임용 투명 스프라이트로 자른다.

슬라이스 시트 도구(tools/slice_*.py)와 같은 마젠타 키잉을 쓰되, 단일 오브젝트용.

사용:
  python3 tools/slice_prop.py SRC OUT_PNG [--w 132] [--pad 2]
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opts = {}
for a in sys.argv[1:]:
    if a.startswith('--'):
        k, _, v = a[2:].partition('=')
        opts[k] = v

src, out = args[0], args[1]
target_w = int(opts.get('w', 0))
pad = int(opts.get('pad', 2))

im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32)
R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]

# 마젠타 키잉 (프린지 제거 포함)
magenta = np.array([250.0, 2.0, 252.0], dtype=np.float32)
m = np.minimum(R, B) - G
alpha = np.clip(1.0 - m / 240.0, 0.0, 1.0)
alpha[alpha < 0.08] = 0.0
al = np.clip(alpha, 1e-4, 1.0)[:, :, None]
rgb = np.clip((a - (1.0 - al) * magenta.reshape(1, 1, 3)) / al, 0, 255)
rgb = np.where(al > 0.999, a, rgb)
rgba = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)

img = Image.fromarray(rgba, 'RGBA')
bbox = img.getbbox()
if bbox:
    img = img.crop(bbox)
# 살짝 축소하며 생기는 계단을 부드럽게
if target_w and img.width != target_w:
    h = max(1, round(img.height * target_w / img.width))
    img = img.resize((target_w, h), Image.LANCZOS)
    # 알파 가장자리 정리
    r, g, b, al2 = img.split()
    al2 = al2.point(lambda v: 0 if v < 40 else (255 if v > 210 else v))
    img = Image.merge('RGBA', (r, g, b, al2))
    img = img.filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))

canvas = Image.new('RGBA', (img.width + pad * 2, img.height + pad * 2), (0, 0, 0, 0))
canvas.alpha_composite(img, (pad, pad))
canvas.save(out)
print('saved', out, canvas.size)
