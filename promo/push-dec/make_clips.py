#!/usr/bin/env python3
"""Compose 1080x1920 short clips for Azure Banners / 苍岚军纪."""
from __future__ import annotations
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path("/workspace/canglan-playtest/promo/push-dec")
SRC = ROOT / "source/gameplay-en-1280x720.mp4"
STILL_10PULL = Path("/workspace/canglan-playtest/promo/onboarding-shots/desktop-1280x720-en-6-10pull-result.png")
STILL_5STAR = Path("/workspace/canglan-playtest/promo/shot-gacha.png")  # 逐日 card, CJK verified later
STILL_TAVERN = None  # unused
TMP = ROOT / "_tmp"
OUT = ROOT
W, H = 1080, 1920
FG_H = 820  # gameplay window height
FG_Y = 500

CJK = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
GOLD = (232, 197, 106)
CREAM = (250, 242, 220)
WHITE = (255, 255, 255)
STROKE = (20, 14, 8)


def font_cjk(size):
    return ImageFont.truetype(CJK, size=size, index=2)


def font_serif(size):
    return ImageFont.truetype(SERIF, size=size)


def font_sans(size):
    return ImageFont.truetype(SANS, size=size)


def center_text(d, text, font, y, fill, stroke=5, stroke_fill=STROKE):
    tw = d.textlength(text, font=font)
    d.text(((W - tw) / 2, y), text, font=font, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)


def make_caption(path: Path, en: str, zh: str):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # soft top veil so text stays readable over any sky
    veil = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    vd = ImageDraw.Draw(veil)
    for i in range(0, 520):
        a = int(160 * (1 - i / 520) ** 1.15)
        vd.line([(0, i), (W, i)], fill=(8, 10, 18, a))
    im = Image.alpha_composite(im, veil)
    d = ImageDraw.Draw(im)
    # wrap English if needed
    f_en = font_sans(70)
    # shrink if too wide
    while d.textlength(en, font=f_en) > W - 80 and f_en.size > 44:
        f_en = font_sans(f_en.size - 2)
    center_text(d, en, f_en, 200, WHITE, 6)
    f_zh = font_cjk(48)
    center_text(d, zh, f_zh, 200 + int(f_en.size * 1.25), CREAM, 4)
    # gold rule under Chinese
    yy = 200 + int(f_en.size * 1.25) + 64
    d.rounded_rectangle((W // 2 - 70, yy, W // 2 + 70, yy + 6), radius=3, fill=GOLD)
    im.save(path)
    return path


def make_endcard(path: Path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # dark veil
    d.rectangle((0, 0, W, H), fill=(8, 10, 20, 200))
    # gold seal-ish diamond line
    f1 = font_serif(86)
    f2 = font_cjk(64)
    f3 = font_serif(42)
    # measure block and center vertically
    y = 760
    center_text(d, "Azure Banners", f1, y, GOLD, 4)
    y += 110
    center_text(d, "苍岚军纪", f2, y, CREAM, 4)
    y += 110
    d.rounded_rectangle((W // 2 - 80, y, W // 2 + 80, y + 6), radius=3, fill=GOLD)
    y += 36
    center_text(d, "Free in your browser", f3, y, WHITE, 3)
    im.save(path)
    return path


def run(cmd, label="ffmpeg"):
    print("+", " ".join(str(c) if len(str(c)) < 80 else str(c)[:70] + "…" for c in cmd), flush=True)
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if r.returncode != 0:
        print(r.stderr[-2000:])
        raise RuntimeError(f"{label} failed ({r.returncode})")
    return r


def still_to_mp4(img: Path, seconds: float, out: Path, zoom=1.08):
    """Ken-burns a still into a 1280x720 mp4 (same language as source)."""
    # fit still into 1280x720 cover
    raw = TMP / (out.stem + "-fit.jpg")
    im = Image.open(img).convert("RGB")
    tw, th = 1280, 720
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale) + 1, int(im.height * scale) + 1
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    x, y = (nw - tw) // 2, (nh - th) // 2
    im.crop((x, y, x + tw, y + th)).save(raw, quality=95)
    # slow zoom
    run([
        "ffmpeg", "-y", "-loop", "1", "-t", f"{seconds:.2f}", "-i", str(raw),
        "-vf", f"scale=iw*{zoom}:ih*{zoom},zoompan=z='min(1.0+0.0015*on,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=25,format=yuv420p",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-t", f"{seconds:.2f}",
        str(out),
    ], "still")


def verticalize(src: Path, out: Path, caption_png: Path, end_png: Path, end_dur=2.8, zoom=1.14, fg_y=FG_Y):
    """Take a 1280x720 clip (already trimmed) and make 1080x1920 with caption + end card."""
    # Get duration
    probe = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=nk=1:nw=1", str(src),
    ], text=True).strip()
    dur = float(probe)
    end_start = max(0, dur - end_dur)
    # zoom: scale width to 1080*zoom then crop 1080 x FG_H, bias down to battlefield
    sw = int(1080 * zoom)
    sh = int(720 * sw / 1280)
    # crop window inside scaled frame
    cw, ch = 1080, min(FG_H, sh)
    cx = max(0, (sw - cw) // 2)
    # bias crop toward lower battlefield (units sit in lower half of 16:9)
    cy = max(0, min(sh - ch, int((sh - ch) * 0.55)))
    fc = (
        f"[0:v]scale={sw}:{sh}:flags=lanczos,crop={cw}:{ch}:{cx}:{cy},split[fg][bg0];"
        f"[bg0]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
        f"gblur=sigma=26,eq=brightness=-0.20:saturation=0.95[bg];"
        f"[bg][fg]overlay=0:{fg_y}[framed];"
        f"[framed]drawbox=x=0:y={fg_y}:w={W}:h={ch}:c=0xE8C56A@0.90:t=5[scene];"
        f"[1:v]format=rgba[cap];"
        f"[2:v]format=rgba,fade=t=in:st=0:d=0.5:alpha=1[ec];"
        f"[scene][cap]overlay=0:0:enable='lt(t,{end_start:.3f})'[mid];"
        f"[mid][ec]overlay=0:0:enable='gte(t,{end_start:.3f})'[vout]"
    )
    run([
        "ffmpeg", "-y",
        "-i", str(src),
        "-loop", "1", "-i", str(caption_png),
        "-loop", "1", "-i", str(end_png),
        "-filter_complex", fc,
        "-map", "[vout]",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-profile:v", "high",
        "-crf", "20", "-preset", "medium", "-movflags", "+faststart",
        "-t", f"{dur:.3f}",
        str(out),
    ], "verticalize")


def cut(src: Path, ss: float, dur: float, out: Path):
    run([
        "ffmpeg", "-y", "-ss", f"{ss:.3f}", "-t", f"{dur:.3f}", "-i", str(src),
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-an",
        str(out),
    ], "cut")


def concat(parts: list[Path], out: Path):
    lst = TMP / (out.stem + "-list.txt")
    lst.write_text("".join(f"file '{p.resolve()}'\n" for p in parts))
    run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-an",
        str(out),
    ], "concat")


def extract_frame(vid: Path, t: float, out: Path):
    run([
        "ffmpeg", "-y", "-ss", f"{t:.3f}", "-i", str(vid), "-frames:v", "1", "-q:v", "2",
        str(out),
    ], "frame")


def main():
    TMP.mkdir(parents=True, exist_ok=True)
    end_png = make_endcard(TMP / "endcard.png")

    clips = []

    # 1. Clash — open already in battle ("Battle begins" + marching armies)
    cap1 = make_caption(TMP / "cap1.png", "Two armies collide.", "两军对撞")
    cut1 = TMP / "cut1.mp4"
    cut(SRC, 6.35, 17.2, cut1)
    out1 = OUT / "clip-01-clash.mp4"
    verticalize(cut1, out1, cap1, end_png, end_dur=2.8, zoom=1.12)
    clips.append((out1, 3.0, "clash"))

    # 2. Mid-fight melee
    cap2 = make_caption(TMP / "cap2.png", "Watch the line break.", "一击打崩战线")
    cut2 = TMP / "cut2.mp4"
    cut(SRC, 14.0, 15.5, cut2)
    out2 = OUT / "clip-02-break.mp4"
    verticalize(cut2, out2, cap2, end_png, end_dur=2.8, zoom=1.28, fg_y=480)
    clips.append((out2, 4.0, "break"))

    # 3. Victory — late fight into the English victory card
    cap3 = make_caption(TMP / "cap3.png", "Victory in 21 seconds.", "二十一秒，取胜")
    battle3 = TMP / "cut3a.mp4"
    # 18.0 -> 29.95 is late battle; 29.95 -> 33.6 is victory
    cut(SRC, 18.0, 15.6, battle3)
    out3 = OUT / "clip-03-victory.mp4"
    verticalize(battle3, out3, cap3, end_png, end_dur=2.8, zoom=1.12)
    clips.append((out3, 13.2, "victory"))  # frame during victory card (~12s into 15.6s clip)

    # 4. Recruit — battle then starter 10-pull still (English)
    cap4 = make_caption(TMP / "cap4.png", "A 5★ on your first 10-pull.", "新手十连，必出五星")
    b4 = TMP / "cut4a.mp4"
    s4 = TMP / "cut4b.mp4"
    cut(SRC, 6.35, 8.0, b4)
    still_to_mp4(STILL_10PULL, 9.2, s4)
    cat4 = TMP / "cut4.mp4"
    concat([b4, s4], cat4)
    out4 = OUT / "clip-04-recruit.mp4"
    verticalize(cat4, out4, cap4, end_png, end_dur=2.8, zoom=1.10)
    clips.append((out4, 11.0, "recruit"))  # during 10-pull

    # 5. No download hook — different in/out point
    cap5 = make_caption(TMP / "cap5.png", "No download. Open and fight.", "不用下载，打开就打")
    cut5 = TMP / "cut5.mp4"
    cut(SRC, 8.5, 16.8, cut5)
    out5 = OUT / "clip-05-nodownload.mp4"
    verticalize(cut5, out5, cap5, end_png, end_dur=2.8, zoom=1.16)
    clips.append((out5, 5.0, "nodownload"))

    # Extract preview frames and print sizes
    for vid, t, name in clips:
        frame = OUT / f"{vid.stem}-frame.jpg"
        extract_frame(vid, t, frame)
        sz = vid.stat().st_size
        dur = subprocess.check_output([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=nk=1:nw=1", str(vid),
        ], text=True).strip()
        print(f"DONE {vid.name} {float(dur):.2f}s {sz/1024/1024:.2f}MB frame@{t}s -> {frame.name}")


if __name__ == "__main__":
    main()
