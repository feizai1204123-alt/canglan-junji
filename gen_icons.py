# 生成 PWA 图标：python3 gen_icons.py → src/pwa/icons/*.png
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random
FONT = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
def font(px, idx=2):
    try: return ImageFont.truetype(FONT, px, index=idx)   # idx 2 = SC
    except Exception: return ImageFont.truetype(FONT, px)
def draw(size, safe=1.0, rounded=False):
    S = size * 2  # 超采样
    img = Image.new('RGB', (S, S), '#101820')
    d = ImageDraw.Draw(img)
    top, bot = (31, 48, 68), (10, 15, 22)
    for y in range(S):
        t = y / S
        d.line([(0, y), (S, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    # 远山
    rnd = random.Random(7)
    for base, col, amp in ((0.72, (28, 42, 58), 0.16), (0.82, (18, 28, 40), 0.12)):
        pts = [(0, S)]
        x = 0
        while x <= S:
            pts.append((x, S * (base - amp * abs(((x / S) * 3.1 + rnd.random() * 0.08) % 1 - 0.5))))
            x += S // 18
        pts += [(S, S)]
        d.polygon(pts, fill=col)
    # 月光
    glow = Image.new('RGB', (S, S), (0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse([S * 0.55, S * 0.08, S * 0.95, S * 0.48], fill=(70, 100, 130))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.08))
    img = Image.blend(img, Image.composite(glow, img, glow.convert('L')), 0.55)
    d = ImageDraw.Draw(img)
    # 印章
    c = S / 2
    seal = S * 0.46 * safe
    cy = c - S * 0.04 * safe
    box = [c - seal / 2, cy - seal / 2, c + seal / 2, cy + seal / 2]
    shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0)); sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle([box[0], box[1] + S * 0.012, box[2], box[3] + S * 0.012], radius=seal * 0.16, fill=(0, 0, 0, 150))
    shadow = shadow.filter(ImageFilter.GaussianBlur(S * 0.012))
    img.paste(shadow, (0, 0), shadow)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(box, radius=seal * 0.16, fill=(166, 50, 47), outline=(240, 214, 150), width=max(2, int(S * 0.012)))
    inner = seal * 0.07
    d.rounded_rectangle([box[0] + inner, box[1] + inner, box[2] - inner, box[3] - inner], radius=seal * 0.11, outline=(240, 214, 150, 120), width=max(1, int(S * 0.005)))
    f = font(int(seal * 0.74))
    d.text((c, cy), '岚', font=f, fill=(250, 238, 205), anchor='mm')
    # 标题
    f2 = font(int(S * 0.115 * safe))
    ty = cy + seal / 2 + S * 0.10 * safe
    d.text((c, ty), '苍岚军纪', font=f2, fill=(230, 195, 106), anchor='mm', stroke_width=max(1, int(S * 0.004)), stroke_fill=(20, 14, 6))
    out = img.resize((size, size), Image.LANCZOS)
    if rounded:
        mask = Image.new('L', (size * 4, size * 4), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size * 4 - 1, size * 4 - 1], radius=size * 4 * 0.2, fill=255)
        mask = mask.resize((size, size), Image.LANCZOS)
        rgba = out.convert('RGBA'); rgba.putalpha(mask); return rgba
    return out
out = 'src/pwa/icons/'
draw(192, 1.0, True).save(out + 'icon-192.png')
draw(512, 1.0, True).save(out + 'icon-512.png')
draw(512, 0.78, False).save(out + 'icon-512-maskable.png')   # 安全区内缩，全出血
draw(180, 1.0, False).save(out + 'apple-touch-icon.png')       # iOS 自己加圆角，不能带透明
print('icons ok')
