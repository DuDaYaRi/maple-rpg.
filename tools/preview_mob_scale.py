#!/usr/bin/env python3
"""유준·몬스터 10종을 게임과 같은 0.5배로 한 줄에 세워 키·화풍을 검수하는 이미지 생성."""
import sys, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = {
    'slime': 'mob-slime-latale-sheet.png',
    'mushroom': 'mob-mushroom-latale-sheet.png',
    'pig': 'mob-pig-latale-sheet.png',
    'star_sprite': 'mob-star_sprite-latale-sheet.png',
    'crystal_golem': 'mob-crystal_golem-latale-sheet.png',
    'mist_crab': 'mob-mist_crab-latale-sheet.png',
    'wraith_sailor': 'mob-wraith_sailor-latale-sheet.png',
    'boss': 'mob-boss-latale-sheet.png',
    'boss2': 'mob-boss2-latale-sheet.png',
    'boss3': 'mob-boss3-latale-sheet.png',
}
LABEL = {
    'player': '유준', 'slime': '슬라임', 'mushroom': '버섯', 'pig': '돼지',
    'star_sprite': '별빛정령', 'crystal_golem': '수정골렘', 'mist_crab': '소라게',
    'wraith_sailor': '망령선원', 'boss': '킹슬라임', 'boss2': '아르카', 'boss3': '루카',
}
OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp-mob/scale-compare.png'
SCALE = 0.5

items = []
# 플레이어 idle 첫 프레임 (170x186 셀)
p = Image.open(os.path.join(ROOT, 'public/assets/player-latale-sheet.png')).convert('RGBA')
cell = p.crop((0, 0, 170, 186))
items.append(('player', cell))

for key, fn in SHEET.items():
    im = Image.open(os.path.join(ROOT, 'public/assets', fn)).convert('RGBA')
    js = json.load(open(os.path.join(ROOT, 'docs/art', 'mob-%s-sheet.json' % key)))
    cw, ch = js['cellW'], js['cellH']
    items.append((key, im.crop((0, 0, cw, ch))))

scaled = [(k, im.resize((max(1, int(im.width * SCALE)), max(1, int(im.height * SCALE))), Image.LANCZOS))
          for k, im in items]

pad = 26
H = max(im.height for _, im in scaled) + 40
W = sum(im.width + 34 for _, im in scaled) + 30
canvas = Image.new('RGBA', (W, H), (36, 28, 22, 255))
d = ImageDraw.Draw(canvas)
try:
    font = ImageFont.truetype('/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf', 13)
except Exception:
    font = ImageFont.load_default()

x = 15
base_y = H - 24
d.line([(0, base_y), (W, base_y)], fill=(120, 90, 60, 255))
for k, im in scaled:
    canvas.alpha_composite(im, (x, base_y - im.height))
    tw = d.textlength('%s %dpx' % (LABEL[k], im.height), font=font)
    d.text((x + (im.width - tw) / 2, base_y + 4), '%s %dpx' % (LABEL[k], im.height), fill=(235, 220, 200, 255), font=font)
    x += im.width + 34

canvas.convert('RGB').save(OUT)
print('saved', OUT, canvas.size)
