# -*- coding: utf-8 -*-
"""يولّد أيقونات تطبيق نور — شعار فراشة ناعمة بلمسة ذهبية وردية."""
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import os

GOLD = (230, 196, 106, 255)
GOLD_LIGHT = (247, 235, 196, 255)
ROSE = (182, 116, 158, 255)
DEEP = (4, 18, 13, 255)

SS = 2
S = 1024
W = S * SS


def base_background(size):
    g = Image.radial_gradient("L").resize((size, size), Image.LANCZOS)
    bg = ImageOps.colorize(g, black="#175843", white="#03120d")
    return bg.convert("RGBA")


def pattern(bg):
    lay = Image.new("RGBA", bg.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cx = cy = W // 2
    for r in range(190, 1050, 96):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(212, 175, 55, 10), width=2)
    return Image.alpha_composite(bg, lay)


def bezier(p0, p1, p2, p3, n=48):
    pts = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
        y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def wing_path(u, cx, cy):
    """حدود الأجنحة الأربعة في إحداثيات الصورة."""
    def P(x, y):
        return (cx + x * u, cy + y * u)

    right_upper = []
    right_upper += bezier(P(8, -26), P(84, -208), P(252, -292), P(360, -232))
    right_upper += bezier(P(360, -232), P(448, -188), P(456, -64), P(344, -6))
    right_upper += bezier(P(344, -6), P(258, 44), P(126, 38), P(16, 12))
    right_upper.append(P(8, -26))

    right_lower = []
    right_lower += bezier(P(10, 22), P(96, 26), P(252, 48), P(312, 132))
    right_lower += bezier(P(312, 132), P(362, 206), P(326, 300), P(232, 300))
    right_lower += bezier(P(232, 300), P(138, 300), P(54, 214), P(12, 110))
    right_lower.append(P(10, 22))

    left_upper = [(2 * cx - x, y) for x, y in right_upper]
    left_lower = [(2 * cx - x, y) for x, y in right_lower]
    return [right_upper, right_lower, left_upper, left_lower]


def make_icon(path, size=1024, scale=1.0, pad=0.0):
    bg = pattern(base_background(W))
    cx = cy = W // 2
    u = (W / 1024) * scale * (1 - pad)

    paths = wing_path(u, cx, cy)

    mask = Image.new("L", (W, W), 0)
    md = ImageDraw.Draw(mask)
    for pts in paths:
        md.polygon(pts, fill=255)
    # نعومة خفيفة على الحدود
    mask = mask.filter(ImageFilter.GaussianBlur(max(1, int(1.6 * u))))

    # هالة ناعمة خلف الشعار
    glow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        [cx - 340 * u, cy - 320 * u, cx + 340 * u, cy + 320 * u],
        fill=(230, 196, 106, 34),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(int(76 * u)))
    bg = Image.alpha_composite(bg, glow)

    # ظل ناعم تحت الفراشة
    shadow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    smask = mask.filter(ImageFilter.GaussianBlur(int(16 * u)))
    shadow.paste((0, 0, 0, 120), (0, int(16 * u)), smask)
    bg = Image.alpha_composite(bg, shadow)

    # تدرّج ذهبي وردي داخل الأجنحة
    grad = ImageOps.colorize(
        Image.linear_gradient("L").resize((W, W), Image.LANCZOS),
        black=GOLD_LIGHT,
        white=ROSE,
        mid=GOLD,
        midpoint=110,
    ).convert("RGBA")

    wings = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    wings.paste(grad, (0, 0), mask)

    # لمعة ناعمة أعلى الأجنحة
    sheen = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sheen)
    sd.ellipse(
        [cx - 250 * u, cy - 250 * u, cx - 30 * u, cy - 70 * u],
        fill=(255, 255, 255, 46),
    )
    sd.ellipse(
        [cx + 30 * u, cy - 250 * u, cx + 250 * u, cy - 70 * u],
        fill=(255, 255, 255, 38),
    )
    sheen = sheen.filter(ImageFilter.GaussianBlur(int(34 * u)))
    sheen_masked = Image.composite(sheen, Image.new("RGBA", (W, W), (0, 0, 0, 0)), mask)
    wings = Image.alpha_composite(wings, sheen_masked)

    # نقاط زخرفية خفيفة على الأجنحة
    dots = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    for sx in (-1, 1):
        for (dx, dy, r) in ((215, -150, 15), (270, -85, 11), (315, -25, 8), (205, 190, 12), (255, 235, 9)):
            x = cx + sx * dx * u
            y = cy + dy * u
            dd.ellipse([x - r * u, y - r * u, x + r * u, y + r * u], fill=(255, 255, 255, 40))
    dots = dots.filter(ImageFilter.GaussianBlur(max(1, int(3 * u))))
    dots = Image.composite(dots, Image.new("RGBA", (W, W), (0, 0, 0, 0)), mask)
    wings = Image.alpha_composite(wings, dots)

    # خطوط حدود ناعمة
    outline = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    od = ImageDraw.Draw(outline)
    for pts in paths:
        od.line(pts, fill=(250, 242, 212, 175), width=max(2, int(3 * u)), joint="curve")
    outline = outline.filter(ImageFilter.GaussianBlur(max(1, int(0.7 * u))))
    wings = Image.alpha_composite(wings, outline)

    bg = Image.alpha_composite(bg, wings)

    # جسم الفراشة
    body = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    bd.rounded_rectangle(
        [cx - 17 * u, cy - 150 * u, cx + 17 * u, cy + 168 * u],
        radius=17 * u,
        fill=(248, 236, 199, 255),
        outline=(168, 133, 42, 210),
        width=max(2, int(2.4 * u)),
    )
    bd.ellipse(
        [cx - 22 * u, cy - 190 * u, cx + 22 * u, cy - 140 * u],
        fill=(247, 235, 196, 255),
        outline=(168, 133, 42, 210),
        width=max(2, int(2.4 * u)),
    )
    for i in range(5):
        y = cy - 96 * u + i * 46 * u
        bd.line(
            [(cx - 12 * u, y), (cx + 12 * u, y)],
            fill=(168, 133, 42, 120),
            width=max(1, int(1.4 * u)),
        )
    # قرون الاستشعار
    for sx in (-1, 1):
        pts = bezier(
            (cx + sx * 7 * u, cy - 182 * u),
            (cx + sx * 28 * u, cy - 244 * u),
            (cx + sx * 52 * u, cy - 282 * u),
            (cx + sx * 82 * u, cy - 300 * u),
            n=24,
        )
        bd.line(pts, fill=(247, 235, 196, 255), width=max(2, int(2.6 * u)), joint="curve")
        tip = pts[-1]
        rr = 5 * u
        bd.ellipse([tip[0] - rr, tip[1] - rr, tip[0] + rr, tip[1] + rr], fill=(247, 235, 196, 255))

    body = body.filter(ImageFilter.GaussianBlur(max(1, int(0.5 * u))))
    bg = Image.alpha_composite(bg, body)

    out = bg.convert("RGB").resize((size, size), Image.LANCZOS)
    out.save(path, "PNG", optimize=True)
    print(path, out.size)


os.makedirs("icons", exist_ok=True)
make_icon("icons/icon-1024.png", 1024)
make_icon("icons/icon-512.png", 512)
make_icon("icons/icon-192.png", 192)
make_icon("icons/apple-touch-icon.png", 180)
make_icon("icons/icon-maskable-512.png", 512, 0.82, pad=0.05)
make_icon("icons/favicon-64.png", 64)
