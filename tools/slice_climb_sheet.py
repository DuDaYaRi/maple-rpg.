#!/usr/bin/env python3
"""
라테일풍 '로프/사다리 타기' 전용 시트 슬라이서 (v37)

AI로 만든 1행 × 4프레임 원본(마젠타 배경)을 게임용 균일 셀 PNG로 바꾼다.
- 마젠타 키잉 + 프린지 제거
- 알파 열 투영으로 4프레임 경계를 스스로 잡는다 (균등 분할 아님)
- 프레임마다 머리(모자) 무게중심을 셀 가로 중앙에, 발밑(실루엣 바닥)을 공통 기준선에 맞춘다
- 세 프레임 모두 같은 배율 → 재생할 때 키가 변하지 않는다

사용:
  python3 tools/slice_climb_sheet.py RAW.png OUT.png \
      --cell-w 190 --cell-h 210 --anchor-y 202 --body 170 [--preview out.gif]
"""
import argparse
import numpy as np
from PIL import Image


def key_magenta(im):
    a = np.array(im.convert('RGBA')).astype(np.float32)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    # 마젠타 정도: G가 R/B보다 확실히 낮으면 배경
    mag = np.clip((np.minimum(r, b) - g) / 90.0, 0, 1)
    alpha = 1.0 - mag
    # 반투명 가장자리의 마젠타 성분 제거
    spill = mag
    a[:, :, 0] = a[:, :, 0] * (1 - spill * 0.85) + 255 * spill * 0.0
    a[:, :, 2] = a[:, :, 2] * (1 - spill * 0.85) + 255 * spill * 0.0
    a[:, :, 3] = np.array(im.convert('RGBA'))[:, :, 3] * alpha
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def column_groups(mask, gap=8, min_w=12):
    cols = mask.any(axis=0)
    idx = np.where(cols)[0]
    if len(idx) == 0:
        return []
    groups, start, prev = [], idx[0], idx[0]
    for i in idx[1:]:
        if i - prev > gap:
            groups.append((start, prev))
            start = i
        prev = i
    groups.append((start, prev))
    return [g for g in groups if g[1] - g[0] + 1 >= min_w]


def head_center_x(mask, x0, x1):
    """실루엣 위쪽 35%의 무게중심 — 모자가 손보다 면적이 커서 머리 위치를 잘 잡는다."""
    sub = mask[:, x0:x1 + 1]
    ys = np.where(sub.any(axis=1))[0]
    if len(ys) == 0:
        return (x0 + x1) / 2
    top = ys[0]
    band = sub[top:top + max(10, int((ys[-1] - top) * 0.35)), :]
    xs = np.where(band.any(axis=0))[0]
    # 열별 픽셀 수 가중 평균
    weights = band.sum(axis=0).astype(np.float64)
    if weights.sum() <= 0:
        return (x0 + x1) / 2
    return x0 + float((weights * np.arange(len(weights))).sum() / weights.sum())


def trim_border(mask, x0, x1):
    """테두리에 붙은 1px 잡티(모서리 안티에일리어싱) 제거용 — 안쪽 여백만 남긴다."""
    sub = mask[:, x0:x1 + 1]
    ys = np.where(sub.any(axis=1))[0]
    return x0, x1, (ys[0] if len(ys) else 0), (ys[-1] if len(ys) else 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('raw')
    ap.add_argument('out')
    ap.add_argument('--cell-w', type=int, default=190)
    ap.add_argument('--cell-h', type=int, default=210)
    ap.add_argument('--anchor-y', type=float, default=202)
    ap.add_argument('--body', type=float, default=170, help='기준(1번) 프레임의 목표 높이(셀 픽셀)')
    ap.add_argument('--preview', default=None)
    args = ap.parse_args()

    im = key_magenta(Image.open(args.raw))
    a = np.array(im)
    mask = a[:, :, 3] > 24
    groups = column_groups(mask)
    if len(groups) != 4:
        print(f'경고: 프레임 {len(groups)}개 감지 (4개 기대) → 균등 분할로 대체')
        w = a.shape[1]
        groups = [(int(w * i / 4), int(w * (i + 1) / 4) - 1) for i in range(4)]

    frames = []
    for (x0, x1) in groups:
        fx0, fx1, y0, y1 = trim_border(mask, x0, x1)
        if y1 <= y0:
            continue
        crop = im.crop((fx0, y0, fx1 + 1, y1 + 1))
        frames.append({
            'img': crop,
            'h': y1 - y0 + 1,
            'w': fx1 - fx0 + 1,
            'head': head_center_x(mask, fx0, fx1) - fx0
        })

    base = max(f['h'] for f in frames)
    scale = args.body / float(base)
    print(f'프레임 {len(frames)}개 · 원본 최대 높이 {base}px · 배율 {scale:.3f}')

    cell_w, cell_h = args.cell_w, args.cell_h
    sheet = Image.new('RGBA', (cell_w * len(frames), cell_h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        nw = max(1, int(round(f['w'] * scale)))
        nh = max(1, int(round(f['h'] * scale)))
        fr = f['img'].resize((nw, nh), Image.LANCZOS)
        # 머리 무게중심을 셀 가로 중앙으로, 발밑을 공통 기준선으로
        head = f['head'] * scale
        dx = i * cell_w + int(round(cell_w / 2 - head))
        dy = int(round(args.anchor_y - nh))
        sheet.alpha_composite(fr, (dx, dy))
        print(f'  frame {i}: {nw}x{nh} → x{dx} y{dy}')

    sheet.save(args.out)
    print('저장', args.out, sheet.size)

    if args.preview:
        frames_p = []
        for i in range(len(frames)):
            cell = sheet.crop((i * cell_w, 0, (i + 1) * cell_w, cell_h))
            bg = Image.new('RGBA', (cell_w, cell_h), (18, 26, 34, 255))
            # 기준선 표시
            px = bg.load()
            for x in range(cell_w):
                px[x, int(args.anchor_y)] = (255, 90, 90, 255)
            bg.alpha_composite(cell)
            frames_p.append(bg)
        frames_p[0].save(args.preview, save_all=True, append_images=frames_p[1:], duration=140, loop=0)
        print('미리보기', args.preview)


if __name__ == '__main__':
    main()
