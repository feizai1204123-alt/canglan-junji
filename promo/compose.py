#!/usr/bin/env python3
"""Compose promo images for 苍岚军纪 / Azure Banners."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
import math, random

RAW = Path("/workspace/canglan-playtest/promo/raw")
OUT = Path("/workspace/canglan-playtest/promo")

SERIF_B = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
SERIF_R = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc"
SANS_B = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
SANS_R = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
LATIN_SERIF = "/usr/share/fonts/truetype/sand-box/google/Noto Serif Display/NotoSerifDisplay-VariableFont_wdth,wght.ttf"
LATIN_SANS = "/usr/share/fonts/truetype/sand-box/google/Noto Sans/NotoSans-VariableFont_wdth,wght.ttf"

NAVY = (11, 16, 32)
NAVY2 = (20, 28, 52)
NAVY3 = (28, 36, 62)
GOLD = (232, 197, 106)
GOLD2 = (201, 161, 90)
GOLD3 = (245, 226, 163)
CREAM = (247, 240, 220)
CREAM_DIM = (210, 200, 170)
CRIMSON = (138, 42, 48)
CRIMSON2 = (92, 24, 30)
INK = (26, 20, 12)

def font(path, size, index=2, weight=None):
    kw = {"size": size}
    if path.endswith(".ttc"):
        kw["index"] = index
    f = ImageFont.truetype(path, **kw)
    if weight and hasattr(f, "set_variation_by_axes"):
        try:
            f.set_variation_by_axes([weight] if "Display" in path or "NotoSans-Variable" in path or "NotoSerif" in path else [weight])
        except Exception:
            try:
                f.set_variation_by_name("Bold")
            except Exception:
                pass
    return f

def f_serif_b(s): return font(SERIF_B, s, 2)
def f_serif_r(s): return font(SERIF_R, s, 2)
def f_sans_b(s): return font(SANS_B, s, 2)
def f_sans_r(s): return font(SANS_R, s, 2)
def f_latin_serif(s, w=700):
    f = ImageFont.truetype(LATIN_SERIF, s)
    try:
        f.set_variation_by_axes([w])
    except Exception:
        pass
    return f
def f_latin_sans(s, w=600):
    f = ImageFont.truetype(LATIN_SANS, s)
    try:
        f.set_variation_by_axes([w])
    except Exception:
        pass
    return f

def rounded_mask(size, radius):
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((0, 0, size[0]-1, size[1]-1), radius=radius, fill=255)
    return m

def gradient(size, top, bottom, horizontal=False):
    w, h = size
    im = Image.new("RGB", size, top)
    px = im.load()
    steps = w if horizontal else h
    for i in range(steps):
        t = i / max(1, steps - 1)
        col = tuple(int(top[c] + (bottom[c] - top[c]) * t) for c in range(3))
        if horizontal:
            for y in range(h):
                px[i, y] = col
        else:
            for x in range(w):
                px[x, i] = col
    return im

def radial_glow(base, cx, cy, radius, color, strength=0.45):
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for i in range(12, 0, -1):
        r = int(radius * i / 12)
        a = int(255 * strength * (i / 12) ** 2 * 0.28)
        d.ellipse((cx-r, cy-r, cx+r, cy+r), fill=(*color, a))
    if base.mode != "RGBA":
        base = base.convert("RGBA")
    return Image.alpha_composite(base, overlay)

def starfield(im, n=90, seed=7):
    rng = random.Random(seed)
    d = ImageDraw.Draw(im)
    w, h = im.size
    for _ in range(n):
        x, y = rng.randint(0, w-1), rng.randint(0, int(h*0.62))
        r = rng.choice([1, 1, 1, 2, 2, 3])
        a = rng.randint(40, 160)
        col = (*GOLD3, a) if im.mode == "RGBA" else GOLD3
        if im.mode == "RGBA":
            d.ellipse((x-r, y-r, x+r, y+r), fill=col)
        else:
            # dim gold on navy
            d.ellipse((x-r, y-r, x+r, y+r), fill=(min(255, GOLD3[0]), min(255, GOLD3[1]), min(255, GOLD3[2])))

def draw_moon(im, cx, cy, r=46):
    """Soft glowing moon — no hard halo ring."""
    if im.mode != "RGBA":
        im = im.convert("RGBA")
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((cx-int(r*2.4), cy-int(r*2.4), cx+int(r*2.4), cy+int(r*2.4)), fill=(255, 232, 170, 255))
    glow = glow.filter(ImageFilter.GaussianBlur(max(6, int(r * 0.85))))
    a = glow.split()[-1].point(lambda p: int(p * 0.28))
    glow.putalpha(a)
    disk = Image.new("RGBA", im.size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(disk)
    dd.ellipse((cx-r, cy-r, cx+r, cy+r), fill=(252, 247, 228, 255))
    # feather the disk edge slightly so it sits in the glow
    disk = disk.filter(ImageFilter.GaussianBlur(1.1))
    return Image.alpha_composite(Image.alpha_composite(im, glow), disk)

def seal(size=96):
    im = Image.new("RGBA", (size, size), (0,0,0,0))
    d = ImageDraw.Draw(im)
    pad = 2
    d.rounded_rectangle((pad, pad, size-1-pad, size-1-pad), radius=int(size*0.18), fill=CRIMSON, outline=GOLD, width=max(3, size//28))
    inner = pad + max(3, size//20)
    d.rounded_rectangle((inner, inner, size-1-inner, size-1-inner), radius=int(size*0.12), outline=GOLD3, width=1)
    f = f_serif_b(int(size * 0.52))
    d.text((size/2, size/2-1), "岚", font=f, fill=CREAM, anchor="mm")
    return im

def drop_shadow(canvas, img, xy, blur=18, opacity=140, offset=(0, 10)):
    x, y = xy
    sh = Image.new("RGBA", canvas.size, (0,0,0,0))
    mask = img.split()[-1] if img.mode == "RGBA" else Image.new("L", img.size, 255)
    shadow = Image.new("RGBA", img.size, (0,0,0, opacity))
    shadow.putalpha(mask.point(lambda p: int(p * opacity / 255)))
    sh.paste(shadow, (x+offset[0], y+offset[1]), shadow)
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    out = Image.alpha_composite(canvas.convert("RGBA"), sh)
    out.paste(img, (x, y), img if img.mode == "RGBA" else None)
    return out

def frame_shot(src, tw, th, radius=22, bezel=10, gold=5):
    """Scale-cover a screenshot into tw x th and wrap a gold device frame."""
    im = src.convert("RGB")
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left, top = (nw - tw) // 2, (nh - th) // 2
    im = im.crop((left, top, left+tw, top+th))
    # rounded screenshot
    inner_r = max(8, radius - 4)
    shot = Image.new("RGBA", (tw, th), (0,0,0,0))
    shot.paste(im)
    shot.putalpha(rounded_mask((tw, th), inner_r))

    fw, fh = tw + (bezel+gold)*2, th + (bezel+gold)*2
    frame = Image.new("RGBA", (fw, fh), (0,0,0,0))
    d = ImageDraw.Draw(frame)
    d.rounded_rectangle((0, 0, fw-1, fh-1), radius=radius+gold, fill=(18, 16, 14, 255))
    d.rounded_rectangle((2, 2, fw-3, fh-3), radius=radius+gold-2, outline=GOLD, width=gold)
    d.rounded_rectangle((2+gold-1, 2+gold-1, fw-3-(gold-1), fh-3-(gold-1)), radius=radius, outline=GOLD3, width=1)
    frame.paste(shot, (bezel+gold, bezel+gold), shot)
    return frame

def text_size(draw, text, font):
    b = draw.textbbox((0, 0), text, font=font)
    return b[2]-b[0], b[3]-b[1]

def draw_outlined(d, xy, text, font, fill, stroke, sw=3, anchor="mm"):
    d.text(xy, text, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)

def pills(draw, items, cx, y, font, gap=16):
    # measure
    pads_x, pads_y = 22, 10
    widths = []
    for t in items:
        w, h = text_size(draw, t, font)
        widths.append(w + pads_x*2)
        height = h + pads_y*2
    total = sum(widths) + gap*(len(items)-1)
    x = cx - total/2
    for t, w in zip(items, widths):
        draw.rounded_rectangle((x, y, x+w, y+height), radius=height/2, outline=GOLD2, width=2, fill=(20, 24, 40, 180))
        draw.text((x+w/2, y+height/2-1), t, font=font, fill=GOLD3, anchor="mm")
        x += w + gap
    return height

def make_background(w, h, moon=True):
    bg = gradient((w, h), (8, 12, 26), (16, 20, 38)).convert("RGBA")
    bg = radial_glow(bg, int(w*0.22), int(h*0.18), int(h*0.7), (80, 90, 140), 0.55)
    bg = radial_glow(bg, int(w*0.78), int(h*0.1), int(h*0.55), (200, 170, 90), 0.22)
    starfield(bg, n=int(w*h/18000), seed=11)
    if moon:
        bg = draw_moon(bg, int(w*0.9), int(h*0.12), r=max(36, w//36))
    # bottom vignette
    vig = Image.new("RGBA", (w, h), (0,0,0,0))
    vd = ImageDraw.Draw(vig)
    for i, a in enumerate(range(0, 140, 8)):
        vd.rectangle((0, h - i*8, w, h), fill=(0, 0, 0, 8))
    bg = Image.alpha_composite(bg, vig)
    return bg

def compose_banner(lang="zh", path=None):
    W, H = 2400, 1350
    canvas = make_background(W, H)
    d = ImageDraw.Draw(canvas)

    s = seal(118)
    canvas.paste(s, (W//2 - 59, 62), s)

    if lang == "zh":
        title = "苍岚军纪"
        sub = "点开就能带兵出征"
        pills_txt = ["免费网页游戏", "不用下载", "可加到主屏幕", "中英文"]
        url = "feizai1204123-alt.github.io/canglan-junji/"
        tf, sf = f_serif_b(128), f_sans_r(42)
        draw_outlined(d, (W/2, 270), title, tf, GOLD3, (40, 28, 10), sw=4, anchor="mm")
        d.text((W/2, 360), sub, font=sf, fill=CREAM, anchor="mm")
    else:
        title = "Azure Banners"
        sub = "Command your army in the browser."
        pills_txt = ["Free to play", "No download", "Add to Home Screen", "中文 / English"]
        url = "feizai1204123-alt.github.io/canglan-junji/"
        # slightly smaller Chinese subtitle
        d.text((W/2, 212), "苍岚军纪", font=f_serif_r(36), fill=GOLD2, anchor="mm")
        draw_outlined(d, (W/2, 280), title, f_latin_serif(110, 700), GOLD3, (40, 28, 10), sw=3, anchor="mm")
        d.text((W/2, 360), sub, font=f_latin_sans(40, 500), fill=CREAM, anchor="mm")

    # three framed shots
    shots = [
        Image.open(RAW / "03-home.png"),
        Image.open(RAW / "04-gacha.png"),
        Image.open(RAW / "06-battle.png"),
    ]
    # landscape frames, slightly smaller for gacha (already landscape)
    fw, fh = 680, 330
    frames = [frame_shot(im, fw, fh, radius=20, bezel=8, gold=4) for im in shots]
    gap = 36
    total = sum(f.width for f in frames) + gap*2
    x = (W - total) // 2
    y = 430
    for fr in frames:
        canvas = drop_shadow(canvas, fr, (x, y), blur=22, opacity=150, offset=(0, 14))
        x += fr.width + gap

    d = ImageDraw.Draw(canvas)
    pill_font = f_sans_r(26)
    pills(d, pills_txt, W/2, 980, pill_font, gap=18)
    url_font = f_latin_sans(30, 500)
    d.text((W/2, 1100), "https://" + url, font=url_font, fill=GOLD, anchor="mm")
    hint = "现在开放测试，欢迎来玩、来挑毛病。" if lang == "zh" else "Open playtest — come play, and tell us what breaks."
    hint_font = f_sans_r(28) if lang == "zh" else f_latin_sans(26, 400)
    d.text((W/2, 1168), hint, font=hint_font, fill=CREAM_DIM, anchor="mm")

    out = canvas.convert("RGB")
    path = path or (OUT / ("promo-banner-zh.png" if lang == "zh" else "promo-banner-en.png"))
    out.save(path, "PNG", optimize=True)
    print("wrote", path, out.size, path.stat().st_size//1024, "KB")

def compose_features(path=None):
    W, H = 2400, 1760
    canvas = make_background(W, H, moon=True)
    d = ImageDraw.Draw(canvas)
    s = seal(100)
    canvas.paste(s, (W//2 - 50, 48), s)
    draw_outlined(d, (W/2, 210), "苍岚军纪", f_serif_b(96), GOLD3, (40, 28, 10), sw=3, anchor="mm")
    d.text((W/2, 285), "玩法一览", font=f_sans_r(40), fill=CREAM, anchor="mm")

    items = [
        (RAW/"02-lordname.png", "写下你的领主之名"),
        (RAW/"03-home.png", "校场整军，一键出征"),
        (RAW/"04-gacha.png", "酒馆招募，十连必出五星"),
        (RAW/"06-battle.png", "横屏指挥，战场特效"),
        (RAW/"05-map.png", "三十关征程，三章首领"),
        (RAW/"07-arena.png", "竞技场对战，每周争榜"),
    ]
    cols, rows = 3, 2
    # each cell
    margin_x, top, bottom = 70, 330, 110
    gap_x, gap_y = 36, 52
    cell_w = (W - margin_x*2 - gap_x*(cols-1)) // cols
    # frame aspect ~ 932/430 ≈ 2.17
    inner_w = cell_w - 8
    inner_h = int(inner_w * 430 / 932)
    caption_h = 48

    for i, (src, cap) in enumerate(items):
        c, r = i % cols, i // cols
        im = Image.open(src)
        fr = frame_shot(im, inner_w, inner_h, radius=18, bezel=7, gold=4)
        x = margin_x + c * (cell_w + gap_x) + (cell_w - fr.width)//2
        y = top + r * (inner_h + 28 + caption_h + gap_y)
        canvas = drop_shadow(canvas, fr, (x, y), blur=16, opacity=130, offset=(0, 10))
        d = ImageDraw.Draw(canvas)
        d.text((x + fr.width/2, y + fr.height + 28), cap, font=f_sans_b(32), fill=CREAM, anchor="mt")

    d = ImageDraw.Draw(canvas)
    d.text((W/2, H-78), "https://feizai1204123-alt.github.io/canglan-junji/", font=f_latin_sans(28, 500), fill=GOLD, anchor="mm")
    d.text((W/2, H-40), "免费 · 不用下载 · 可加到主屏幕", font=f_sans_r(24), fill=CREAM_DIM, anchor="mm")

    out = canvas.convert("RGB")
    path = path or (OUT / "promo-features-zh.png")
    out.save(path, "PNG", optimize=True)
    print("wrote", path, out.size, path.stat().st_size//1024, "KB")

def compose_square(path=None):
    W = H = 1080
    canvas = make_background(W, H, moon=True)
    d = ImageDraw.Draw(canvas)
    s = seal(92)
    canvas.paste(s, (W//2 - 46, 36), s)
    draw_outlined(d, (W/2, 176), "苍岚军纪", f_serif_b(86), GOLD3, (40, 28, 10), sw=3, anchor="mm")
    d.text((W/2, 238), "Azure Banners", font=f_latin_serif(28, 600), fill=GOLD2, anchor="mm")
    d.text((W/2, 282), "点开就能带兵出征", font=f_sans_r(30), fill=CREAM, anchor="mm")

    # large home
    home = frame_shot(Image.open(RAW/"03-home.png"), 900, 400, radius=18, bezel=7, gold=4)
    home_y = 310
    canvas = drop_shadow(canvas, home, ((W-home.width)//2, home_y), blur=16, opacity=140, offset=(0, 10))

    # two smaller, with room for the footer underneath
    gacha = frame_shot(Image.open(RAW/"04-gacha.png"), 430, 188, radius=14, bezel=6, gold=3)
    battle = frame_shot(Image.open(RAW/"06-battle.png"), 430, 188, radius=14, bezel=6, gold=3)
    y = home_y + home.height + 16
    gap = 20
    total = gacha.width + battle.width + gap
    x0 = (W - total)//2
    canvas = drop_shadow(canvas, gacha, (x0, y), blur=12, opacity=120, offset=(0, 8))
    canvas = drop_shadow(canvas, battle, (x0 + gacha.width + gap, y), blur=12, opacity=120, offset=(0, 8))

    footer_y = y + gacha.height + 28
    d = ImageDraw.Draw(canvas)
    d.text((W/2, footer_y), "免费 · 不用下载 · 可加到主屏幕", font=f_sans_r(24), fill=CREAM, anchor="mm")
    d.text((W/2, footer_y + 36), "https://feizai1204123-alt.github.io/canglan-junji/", font=f_latin_sans(20, 500), fill=GOLD, anchor="mm")

    out = canvas.convert("RGB")
    path = path or (OUT / "promo-square-1080.png")
    out.save(path, "PNG", optimize=True)
    print("wrote", path, out.size, path.stat().st_size//1024, "KB")

if __name__ == "__main__":
    # canonical named copies of the six shots
    mapping = {
        "shot-lang.png": "01-lang.png",
        "shot-lordname.png": "02-lordname.png",
        "shot-home.png": "03-home.png",
        "shot-gacha.png": "04-gacha.png",
        "shot-battle.png": "06-battle.png",
        "shot-map.png": "05-map.png",
        "shot-arena.png": "07-arena.png",
    }
    for dst, src in mapping.items():
        im = Image.open(RAW/src)
        im.save(OUT/dst, "PNG")
        print("copy", dst, im.size)
    compose_banner("zh")
    compose_banner("en")
    compose_features()
    compose_square()
