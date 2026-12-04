#!/usr/bin/env python3
"""펫(은동이) 시트와 유준·마리·덕팔 시트를 게임과 같은 0.5배로 나란히 붙여 키·화풍을 검수한다.

사용:
  python3 tools/preview_pet_scale.py OUT_PNG
"""
import sys
from PIL import Image

OUT = sys.argv[1]
S = 0.5

bg = Image.open('public/assets/bg-town.webp').convert('RGB').resize((960, 540))


def load_sheet(path, cell_w, cell_h, anchor_x, anchor_y, col=0):
    im = Image.open(path).convert('RGBA')
    cell = im.crop((col * cell_w, 0, (col + 1) * cell_w, cell_h))
    w = int(round(cell_w * S)); h = int(round(cell_h * S))
    cell = cell.resize((w, h), Image.LANCZOS)
    return cell, anchor_x * S, anchor_y * S


player, pax, pay = load_sheet('public/assets/player-latale-sheet.png', 170, 186, 79.83, 173.22)
mari, max_, may = load_sheet('public/assets/npc-healer-latale-sheet.png', 94, 173, 40.1, 169.0)
shop, sax, say = load_sheet('public/assets/npc-shop-latale-sheet.png', 105, 169, 45.7, 166.0)
pet, tex, tey = load_sheet('public/assets/pet-eundong-latale-sheet.png', 140, 100, 70.04, 95.0)

ground = 452


def place(canvas, spr, ax, ay, x):
    canvas.alpha_composite(spr, (int(round(x - ax)), int(round(ground - ay))))


canvas = bg.convert('RGBA')
place(canvas, mari, max_, may, 270)
place(canvas, player, pax, pay, 370)
place(canvas, pet, tex, tey, 430)
place(canvas, shop, sax, say, 510)
canvas.convert('RGB').save(OUT)
print('saved', OUT)
