#!/usr/bin/env python3
"""단풍마을 건물 시트(마젠타 배경) → 투명 PNG 건물 3종.

ChatGPT(6 Luna·Max)로 한 장에 생성한 마을 건물 3종을
마젠타 키잉 → 프린지 제거 → 빈 열 검출로 개체 분리 → 목표 높이로 리샘플.
"""
import argparse
import os
import sys

from PIL import Image


def key_magenta(im, thr=90, soft=140):
    """#FF00FF 배경을 투명하게. 가장자리의 마젠타 번짐은 알파와 색 보정으로 걷어낸다."""
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # 마젠타 성분: R·B가 모두 높고 G가 낮다
            m = min(r, b) - g
            if m >= thr:
                # 완전 배경
                px[x, y] = (0, 0, 0, 0)
            elif m > 25:
                # 경계: 마젠타가 섞인 픽셀 — 알파를 깎고 마젠타 기운을 덜어낸다
                k = (m - 25) / max(1, thr - 25)
                na = int(a * (1.0 - k * 0.92))
                nr = int(max(0, r - m * 0.55))
                ng = int(min(255, g + m * 0.10))
                nb = int(max(0, b - m * 0.55))
                px[x, y] = (nr, ng, nb, na)
    return im


def column_spans(im, min_gap=14):
    a = im.getchannel('A')
    w, h = im.size
    cols = []
    for x in range(w):
        has = False
        for y in range(0, h, 2):
            if a.getpixel((x, y)) > 12:
                has = True
                break
        cols.append(has)
    spans, start, gap = [], None, 0
    for x, has in enumerate(cols):
        if has:
            if start is None:
                start = x
            gap = 0
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                spans.append((start, x - gap + 1))
                start = None
    if start is not None:
        spans.append((start, w))
    return [s for s in spans if s[1] - s[0] > 60]


def trim(im):
    box = im.getbbox()
    return im.crop(box) if box else im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('--out-dir', default='public/assets')
    ap.add_argument('--names', default='town-healer-hut,town-shop,town-arch')
    ap.add_argument('--heights', default='205,200,190')
    ap.add_argument('--preview', default='docs/art/town-buildings-preview.png')
    args = ap.parse_args()

    names = args.names.split(',')
    heights = [int(v) for v in args.heights.split(',')]
    im = key_magenta(Image.open(args.src).convert('RGB'))
    spans = column_spans(im)
    if len(spans) != len(names):
        print(f'[warn] 개체 {len(spans)}개 검출 (기대 {len(names)}개): {spans}', file=sys.stderr)

    outs = []
    for i, (x0, x1) in enumerate(spans[:len(names)]):
        obj = trim(im.crop((x0, 0, x1, im.height)))
        if i < len(heights):
            sc = heights[i] / obj.height
            obj = obj.resize((max(1, round(obj.width * sc)), heights[i]), Image.LANCZOS)
        path = os.path.join(args.out_dir, names[i] + '.png')
        obj.save(path)
        outs.append((names[i], obj))
        print(f'{names[i]}: {obj.width}x{obj.height} → {path}')

    # 검수용: 체크무늬 위에 나란히
    if outs and args.preview:
        os.makedirs(os.path.dirname(args.preview), exist_ok=True)
        pad = 16
        W = sum(o.width for _, o in outs) + pad * (len(outs) + 1)
        H = max(o.height for _, o in outs) + pad * 2
        canvas = Image.new('RGBA', (W, H), (44, 36, 28, 255))
        for yy in range(0, H, 16):
            for xx in range(0, W, 16):
                if (xx // 16 + yy // 16) % 2 == 0:
                    canvas.paste((54, 45, 35, 255), (xx, yy, min(xx + 16, W), min(yy + 16, H)))
        x = pad
        for _, o in outs:
            canvas.alpha_composite(o, (x, H - pad - o.height))
            x += o.width + pad
        canvas.convert('RGB').save(args.preview)
        print('preview:', args.preview)


if __name__ == '__main__':
    main()
