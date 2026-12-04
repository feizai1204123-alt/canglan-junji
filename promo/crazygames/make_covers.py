from PIL import Image, ImageDraw, ImageFont, ImageFilter
src = Image.open('launch/images/screenshot-battle-1920x1080.png').convert('RGB')
serif = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
cjk = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def make(w, h, out):
    sw, sh = src.size
    scale = max(w/sw, h/sh)
    bg = src.resize((int(sw*scale)+1, int(sh*scale)+1))
    # bias crop toward battle area (lower-middle)
    x = (bg.width-w)//2; y = max(0, int((bg.height-h)*0.6))
    img = bg.crop((x, y, x+w, y+h))
    ov = Image.new('RGBA', (w, h), (0,0,0,0)); d = ImageDraw.Draw(ov)
    for i in range(h//2):
        a = int(170*(1-i/(h/2)))
        d.line([(0,i),(w,i)], fill=(10,14,30,a))
    img = Image.alpha_composite(img.convert('RGBA'), ov)
    d = ImageDraw.Draw(img)
    def center(text, font, yy, fill, stroke=4):
        tw = d.textlength(text, font=font)
        d.text(((w-tw)/2, yy), text, font=font, fill=fill, stroke_width=stroke, stroke_fill=(30,20,10))
    lines = ['Azure', 'Banners'] if w/h < 1.1 else ['Azure Banners']
    fs = int(w*0.17) if len(lines)==2 else int(w*0.085)
    f = ImageFont.truetype(serif, fs)
    yy = int(h*0.08)
    for ln in lines:
        center(ln, f, yy, (250,226,150)); yy += int(fs*1.1)
    center('苍岚军纪', ImageFont.truetype(cjk, int(fs*0.42)), yy, (235,235,245), 3); yy += int(fs*0.62)
    center('Free browser strategy', ImageFont.truetype(serif, int(fs*0.26)), yy, (230,230,230), 2)
    img.convert('RGB').save(out)
make(800, 800, 'crazygames/cover-square-800x800.png')
make(800, 1200, 'crazygames/cover-portrait-800x1200.png')
make(1920, 1080, 'crazygames/cover-landscape-1920x1080.png')
