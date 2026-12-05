# -*- coding: utf-8 -*-
"""يولّد أيقونات تطبيق نور — شعار بسيط على شكل الكعبة."""
from PIL import Image, ImageDraw, ImageOps
import math
import os

GOLD = (212, 175, 55, 255)
GOLD_LIGHT = (240, 217, 140, 255)
DEEP = (5, 25, 18, 255)
BODY = (8, 42, 32, 255)
BODY_LIGHT = (11, 58, 44, 255)

SS = 2
S = 1024
W = S * SS


def base_background(size):
    g = Image.radial_gradient('L').resize((size, size), Image.LANCZOS)
    bg = ImageOps.colorize(g, black='#15553f', white='#041a14')
    return bg.convert('RGBA')


def pattern(bg):
    lay = Image.new('RGBA', bg.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cx = cy = W // 2
    for r in range(150, 1000, 85):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(212, 175, 55, 12), width=2)
    step = 150
    for i in range(-W, W * 2, step):
        d.line([(i, 0), (i + W, W)], fill=(212, 175, 55, 7), width=2)
        d.line([(i, W), (i + W, 0)], fill=(212, 175, 55, 7), width=2)
    return Image.alpha_composite(bg, lay)


def make_icon(path, size=1024, scale=1.0, pad=0.0):
    bg = pattern(base_background(W))
    cx = cy = W // 2
    u = (W / 1024) * scale * (1 - pad)

    lay = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)

    hw = 215 * u          # نصف عرض الكعبة
    top = cy - 250 * u
    bottom = cy + 250 * u
    left = cx - hw
    right = cx + hw

    # ظل أرضي
    d.ellipse(
        [left - 34 * u, bottom - 16 * u, right + 34 * u, bottom + 34 * u],
        fill=(0, 0, 0, 95),
    )

    # هالة ذهبية خفيفة حول الكعبة
    d.ellipse(
        [left - 55 * u, top - 55 * u, right + 55 * u, bottom + 55 * u],
        outline=(212, 175, 55, 38),
        width=max(2, int(3 * u)),
    )

    body_radius = 24 * u
    outline_w = max(5, int(10 * u))
    d.rounded_rectangle(
        [left, top, right, bottom],
        radius=body_radius,
        fill=BODY,
        outline=GOLD,
        width=outline_w,
    )

    # لمعة خفيفة على الحافة
    d.rounded_rectangle(
        [left + 9 * u, top + 9 * u, left + 30 * u, bottom - 9 * u],
        radius=8 * u,
        fill=(255, 255, 255, 14),
    )

    # حزام الكسوة الذهبي
    band_top = top + 78 * u
    band_bottom = top + 146 * u
    d.rectangle([left + 3 * u, band_top, right - 3 * u, band_bottom], fill=GOLD)
    # خط رفيع تحت الحزام
    d.rectangle(
        [left + 8 * u, band_bottom + 10 * u, right - 8 * u, band_bottom + 16 * u],
        fill=(212, 175, 55, 150),
    )
    # زخرفة صغيرة داخل الحزام
    n = 9
    gap = (right - left - 44 * u) / (n - 1)
    for i in range(n):
        x = left + 22 * u + i * gap
        d.rectangle(
            [x - 5 * u, band_top + 22 * u, x + 5 * u, band_bottom - 22 * u],
            fill=(8, 42, 32, 120),
        )

    # الباب الذهبي
    door_left = cx + 18 * u
    door_right = cx + 106 * u
    door_top = top + 205 * u
    door_bottom = bottom - 58 * u
    d.rounded_rectangle(
        [door_left, door_top, door_right, door_bottom],
        radius=8 * u,
        fill=GOLD,
    )
    d.rounded_rectangle(
        [door_left + 11 * u, door_top + 13 * u, door_right - 11 * u, door_bottom - 9 * u],
        radius=4 * u,
        fill=BODY_LIGHT,
    )
    d.line(
        [(door_left + 11 * u, door_top + 48 * u), (door_right - 11 * u, door_top + 48 * u)],
        fill=GOLD_LIGHT,
        width=max(2, int(3 * u)),
    )

    # قاعدة ذهبية
    d.rounded_rectangle(
        [left - 16 * u, bottom + 7 * u, right + 16 * u, bottom + 20 * u],
        radius=7 * u,
        fill=GOLD,
    )

    # زاوية علوية ذهبية بسيطة
    d.line(
        [(left + 18 * u, top + 6 * u), (right - 18 * u, top + 6 * u)],
        fill=GOLD_LIGHT,
        width=max(2, int(3 * u)),
    )

    out = Image.alpha_composite(bg, lay).convert('RGB')
    out = out.resize((size, size), Image.LANCZOS)
    out.save(path, 'PNG', optimize=True)
    print(path, out.size)


os.makedirs('icons', exist_ok=True)
make_icon('icons/icon-1024.png', 1024)
make_icon('icons/icon-512.png', 512)
make_icon('icons/icon-192.png', 192)
make_icon('icons/apple-touch-icon.png', 180)
make_icon('icons/icon-maskable-512.png', 512, 0.9, pad=0.04)
make_icon('icons/favicon-64.png', 64)
