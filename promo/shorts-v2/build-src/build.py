#!/usr/bin/env python3
"""Azure Banners / 苍岚军纪 — Shorts v2 builder. Run: python3 build-src/build.py [n ...]"""
import subprocess, sys, json, re
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(Path(__file__).parent))
import synth as S

ROOT = Path("/workspace/canglan-playtest/promo/shorts-v2")
SRC = Path("/workspace/canglan-playtest/promo/push-dec/source/gameplay-en-1280x720.mp4")
STILL = Path("/workspace/canglan-playtest/promo/onboarding-shots/desktop-1280x720-en-6-10pull-result.png")
TMP = ROOT / "_tmp"; AUD = ROOT / "audio"
FONT = str(ROOT / "fonts/LilitaOne-Regular.ttf")
CJK = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
W, H = 1080, 1920
CX = 480            # text centre: shifted left to stay clear of the Shorts right-edge buttons
MAXW = 840          # text spans x 60..900
WIN_Y, WIN_H = 500, 860
CROP_W, CROP_H, CROP_Y = 640, 510, 210
FPS = 30
END = 1.6
GOLD = (255, 214, 102); WHITE = (255, 255, 255); INK = (18, 12, 28)

def lilita(s): return ImageFont.truetype(FONT, s)
def cjk(s): return ImageFont.truetype(CJK, s, index=2)

def txt(d, text, font, cx, y, fill, stroke):
    w = d.textlength(text, font=font)
    d.text((cx - w / 2, y), text, font=font, fill=fill, stroke_width=stroke, stroke_fill=INK)

def fit(d, text, size, maxw=MAXW, minsize=40):
    f = lilita(size)
    while d.textlength(text, font=f) > maxw and size > minsize:
        size -= 2; f = lilita(size)
    return f

def hook_png(path, l1, l2, zh):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f1 = fit(d, l1, 150); f2 = fit(d, l2, 150)
    s = max(f1.size, f2.size)
    y = 205
    # dark soft plate behind headline for legibility over any sky
    plate = Image.new("RGBA", (W, H), (0, 0, 0, 0)); pd = ImageDraw.Draw(plate)
    pd.rounded_rectangle((30, y - 14, 930, y + int(s * 2.25) + 78), radius=36, fill=(10, 8, 22, 150))
    im = Image.alpha_composite(im, plate); d = ImageDraw.Draw(im)
    txt(d, l1, f1, CX, y + (s - f1.size) // 2, WHITE, 9)
    txt(d, l2, f2, CX, y + int(s * 1.12) + (s - f2.size) // 2, GOLD, 9)
    txt(d, zh, cjk(46), CX, y + int(s * 2.25), (255, 240, 205), 5)
    im.save(path)

def cap_png(path, text, zh=None):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = fit(d, text, 96, MAXW - 40)
    y = 1395
    tw = d.textlength(text, font=f)
    th = f.size
    plate = Image.new("RGBA", (W, H), (0, 0, 0, 0)); pd = ImageDraw.Draw(plate)
    ph = th + 40 + (56 if zh else 0)
    pd.rounded_rectangle((CX - tw / 2 - 36, y - 14, CX + tw / 2 + 36, y - 14 + ph), radius=30, fill=(10, 8, 22, 165))
    im = Image.alpha_composite(im, plate); d = ImageDraw.Draw(im)
    txt(d, text, f, CX, y, WHITE, 7)
    if zh: txt(d, zh, cjk(38), CX, y + th + 12, GOLD, 4)
    im.save(path)

def end_png(path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, H), fill=(8, 8, 22, 205))
    txt(d, "AZURE BANNERS", lilita(96), CX, 640, GOLD, 8)
    txt(d, "苍岚军纪", cjk(56), CX, 770, (255, 240, 205), 5)
    d.rounded_rectangle((CX - 90, 860, CX + 90, 868), radius=4, fill=GOLD)
    txt(d, "PLAY FREE", lilita(150), CX, 905, WHITE, 10)
    txt(d, "IN YOUR BROWSER", fit(d, "IN YOUR BROWSER", 100), CX, 1070, WHITE, 8)
    d.rounded_rectangle((CX - 330, 1225, CX + 330, 1325), radius=50, fill=(200, 48, 52, 255), outline=INK, width=6)
    txt(d, "LINK IN DESCRIPTION", lilita(62), CX, 1243, WHITE, 5)
    im.save(path)

def badge_png(path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    txt(d, "AZURE BANNERS", lilita(78), CX, 300, GOLD, 7)
    txt(d, "苍岚军纪 · FREE BROWSER STRATEGY", cjk(34), CX, 395, (255, 240, 205), 4)
    im.save(path)

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-3000:]); raise SystemExit("ffmpeg failed")
    return r

# ------------------------------------------------------------------ clip definitions
# segs: (src_start, src_dur, speed) on SRC (or "still" for the 10-pull still)
CLIPS = {
 1: dict(name="clip-01-nodownload", bpm=140, root=57, prog=[0, -4, 3, -2], seed=11,
         segs=[("v", 16.6, 13.35, 1.25), ("v", 30.05, 2.0, 1.0)],
         hook=("NO DOWNLOAD.", "OPEN & FIGHT.", "不用下载，打开就打"),
         caps=[(3.2, 5.9, "FREE. NO ACCOUNT.", "免费 · 无需注册"), (6.1, 8.4, "30-STAGE CAMPAIGN", "30 关战役"),
               (8.6, 9.85, "TAP SKILLS!", None), (10.8, 12.5, "VICTORY!", "胜利")],
         pan=[(0, 150), (5, 260), (10.5, 262), (12.1, 262)],
         ypan=[(0, 210), (10.63, 210), (10.73, 140)],
         flash=[(10.68, .30)],
         ev=[("impact", 0.0), ("clash", 0.55), ("clash", 2.2), ("clash", 4.1), ("clash", 6.5), ("clash", 7.6),
             ("riser", (8.3, 9.92)), ("impact", 9.92), ("victory", 10.68)]),
 2: dict(name="clip-02-line", bpm=146, root=50, prog=[0, -2, 3, 5], seed=22,
         segs=[("v", 13.0, 12.0, 1.2), ("v", 28.6, 3.4, 1.0)],
         hook=("CAN YOU BREAK", "THIS LINE?", "你能攻破这道防线吗？"),
         caps=[(3.0, 5.9, "PLACE YOUR FORMATION", "排好阵型"), (6.1, 9.4, "TIME YOUR SKILLS", "把握技能时机"),
               (10.3, 11.35, "BREAK THROUGH!", None), (11.65, 13.45, "VICTORY!", "胜利")],
         pan=[(0, 60), (4, 150), (9.9, 330), (10.05, 262), (13.4, 262)],
         ypan=[(0, 210), (11.3, 210), (11.45, 140)],
         flash=[(10.4, .12), (11.4, .30)],
         ev=[("impact", 0.0), ("clash", 0.7), ("clash", 2.3), ("clash", 4.0), ("clash", 5.9), ("clash", 7.6), ("clash", 9.3),
             ("riser", (8.6, 10.4)), ("impact", 10.4), ("clash", 10.9), ("victory", 11.4)]),
 3: dict(name="clip-03-tap", bpm=150, root=52, prog=[0, -4, -2, 3], seed=33,
         segs=[("v", 19.0, 13.0, 1.0)],
         hook=("ONE TAP CAN", "TURN THE BATTLE", "一键翻盘"),
         caps=[(3.0, 5.2, "ARROW RAIN!", "箭雨"), (5.4, 8.5, "SHIELDS UP. HEAL ON TAP.", "举盾 · 一键治疗"),
               (8.7, 10.8, "HOLD THE LINE!", "守住阵线"), (11.15, 13.0, "VICTORY!", "胜利")],
         pan=[(0, 150), (5, 250), (9.9, 230), (11.0, 262), (13, 262)],
         ypan=[(0, 210), (10.95, 210), (11.1, 140)],
         flash=[(2.0, .12), (11.0, .30)],
         ev=[("impact", 0.0), ("whoosh", 1.7), ("clash", 2.0), ("clash", 3.7), ("clash", 5.5), ("clash", 7.3), ("clash", 9.1),
             ("riser", (8.7, 10.0)), ("impact", 10.0), ("clash", 10.4), ("victory", 11.0)]),
 4: dict(name="clip-04-5star", bpm=138, root=55, prog=[0, -4, 3, -2], seed=44,
         segs=[("v", 11.0, 5.0, 1.0), ("still", 0, 7.2, 1.0)],
         hook=("FREE 10-PULL.", "GUARANTEED 5-STAR", "新手十连，必出五星"),
         caps=[(3.0, 4.9, "WIN A FIGHT...", None), (5.3, 8.3, "A 5-STAR HERO. ON US.", "五星英雄，免费送"),
               (8.5, 10.6, "COLLECT THEM ALL", "集齐你的军团")],
         pan=[(0, 130), (4.9, 230), (5.0, 280), (12.2, 280)],
         ypan=[(0, 210), (4.95, 210), (5.0, 150)],
         flash=[(5.0, .35)],
         ev=[("impact", 0.0), ("clash", 0.6), ("clash", 2.1), ("clash", 3.5), ("clash", 4.3), ("riser", (3.7, 5.0)),
             ("gacha", 5.0), ("sparkle", 6.4), ("sparkle", 8.6)]),
 5: dict(name="clip-05-21s", bpm=144, root=53, prog=[0, -4, 3, -2], seed=55,
         segs=[("v", 7.0, 23.0, 1.9), ("v", 30.05, 2.0, 1.0)],
         hook=("WIN A BATTLE", "IN 21 SECONDS", "二十一秒，一场胜利"),
         caps=[(3.0, 5.9, "FAST FIGHTS. BIG SWINGS.", "节奏飞快"), (6.1, 9.6, "30 STAGES. FREE TO PLAY.", "30 关 · 免费"),
               (9.85, 11.7, "FINAL BLOW!", None), (12.3, 14.0, "VICTORY!", "胜利")],
         pan=[(0, 90), (4, 160), (8, 260), (11.5, 262), (12.2, 262)],
         ypan=[(0, 210), (12.0, 210), (12.15, 140)],
         flash=[(11.58, .15), (12.1, .30)],
         ev=[("impact", 0.0), ("clash", 0.6), ("clash", 1.9), ("clash", 3.3), ("clash", 4.9), ("clash", 6.4), ("clash", 8.2), ("clash", 9.7),
             ("riser", (9.6, 11.6)), ("impact", 11.6), ("victory", 12.1)],
         timer=True),
}

def seg_lengths(c):
    return [s[2] / s[3] for s in c["segs"]]

def total_len(c):
    return sum(seg_lengths(c)) + (END if not c.get("overlap_end") else 0)

def render_audio(n, c, dur):
    rng = np.random.default_rng(c["seed"] + 100)
    vic = next((e[1] for e in c["ev"] if e[0] == "victory"), None)
    mus = S.music(dur, c["bpm"], c["root"], c["prog"], c["seed"], vic_t=vic)
    buf = np.zeros((int(dur * S.SR) + S.SR, 2))
    step = 60 / c["bpm"] / 2
    def q(t): return round(t / step) * step
    for kind, t in c["ev"]:
        if kind == "impact":
            S.place(buf, S.impact(rng), t, 1.1)
            S.place(buf, S.clash(rng), t, 0.8)
        elif kind == "clash":
            tq = q(t); S.place(buf, S.clash(rng), tq, 0.55, pan=float(rng.uniform(-.4, .4)))
            S.place(buf, S.taiko(rng, 110), tq, 0.35)
        elif kind == "whoosh":
            S.place(buf, S.stft_sweep(rng, 0.6, 400, 6000, 0.8), t, 0.7)
        elif kind == "riser":
            a, b = t; S.place(buf, S.stft_sweep(rng, b - a, 250, 9000, 0.9, rev=True), a, 0.75)
            # snare roll accelerating into the hit
            tt_, gap = a, 0.25
            while tt_ < b - 0.05:
                S.place(buf, S.snare(rng), tt_, 0.18 + 0.45 * (tt_ - a) / (b - a)); gap = max(gap * 0.82, 0.045); tt_ += gap
        elif kind == "victory":
            r = c["root"]
            S.place(buf, S.impact(rng, 1.6), t, 1.2)
            S.place(buf, S.fft_filter(S.noise(1.6, rng), 5000) * np.exp(-S.tt(1.6) / 0.5), t, 0.5)
            for k, m in enumerate((0, 4, 7, 12, 16)):
                for oct_ in (0,):
                    S.place(buf, S.brass(S.hz(r + 12 + m), 1.5 - k * 0.12, 1.0), t + 0.09 * k, 0.16)
            for m in (0, 7, 16):
                S.place(buf, S.brass(S.hz(r + 24 + m), 1.4, 1.0), t + 0.3, 0.1)
            S.place(buf, S.sparkle(rng), t + 0.25, 0.8)
        elif kind == "gacha":
            S.place(buf, S.stft_sweep(rng, 0.5, 600, 9000, 0.8), t - 0.25, 0.6)
            S.place(buf, S.impact(rng, 1.3), t, 1.0)
            S.place(buf, S.sparkle(rng, 1.2), t + 0.05, 1.0)
            for k, m in enumerate((0, 4, 7, 12)):
                S.place(buf, S.brass(S.hz(c["root"] + 12 + m), 1.2, 1.0), t + 0.07 * k, 0.15)
        elif kind == "sparkle":
            S.place(buf, S.sparkle(rng), t, 0.7)
    # caption ticks / whooshes
    hook_t = 0.0
    for a, b, *_ in c["caps"]:
        S.place(buf, S.tick(1320, 0.08), a, 0.35); S.place(buf, S.stft_sweep(rng, 0.25, 800, 5000, .7), a - 0.1, 0.35)
    # end card sting
    es = dur - END
    S.place(buf, S.sparkle(rng, 1.0), es, 0.7); S.place(buf, S.tick(1760, .1), es, 0.4)
    mix = mus[:len(buf) - S.SR] * 0.62 + buf[:len(mus)] * 0.95
    mix = S.reverb(mix, rng, 1.3, 0.14)
    # tail fade so the loop restarts cleanly
    n_ = len(mix); f = int(0.35 * S.SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
    a = 0.0 if False else 1
    mix = np.tanh(mix * 0.9) * 1.05
    wav = AUD / f"{c['name']}-raw.wav"; S.write_wav(wav, mix)
    # two-pass loudnorm to -14 LUFS, TP -1.5
    p = run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"])
    j = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p.stderr, re.S).group(0))
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
          f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    out = AUD / f"{c['name']}.wav"
    run(["ffmpeg", "-y", "-i", str(wav), "-af", af, "-ar", "44100", "-c:a", "pcm_s16le", str(out)])
    return out

def pan_expr(pan):
    # piecewise-linear crop-x over clip time
    e = str(pan[-1][1])
    for (t0, x0), (t1, x1) in reversed(list(zip(pan[:-1], pan[1:]))):
        seg = f"{x0}+({x1}-{x0})*(t-{t0})/{t1 - t0}" if t1 > t0 else str(x1)
        e = f"if(lt(t,{t1}),{seg},{e})"
    return e

def build(n):
    c = CLIPS[n]; TMP.mkdir(exist_ok=True)
    seglen = seg_lengths(c); body = sum(seglen); total = body + END
    # still segment source (zoom-in on the 10-pull cards)
    inputs = ["-i", str(SRC)]
    has_still = any(s[0] == "still" for s in c["segs"])
    if has_still:
        sl = [s for s in c["segs"] if s[0] == "still"][0][2]
        run(["ffmpeg", "-y", "-loop", "1", "-framerate", "30", "-t", f"{sl + 0.5:.2f}", "-i", str(STILL),
             "-vf", ("scale=2560:1440:flags=lanczos,zoompan=z='1.0+0.0014*on':x='iw/2-(iw/zoom/2)':y='ih*0.50-(ih/zoom/2)':d=1:s=1280x720:fps=30,format=yuv420p"),
             "-c:v", "libx264", "-crf", "16", str(TMP / "still.mp4")])
        inputs += ["-i", str(TMP / "still.mp4")]
    # caption pngs
    pngs = []
    hook_png(TMP / f"c{n}-hook.png", *c["hook"]); pngs.append((TMP / f"c{n}-hook.png", 0.0, 2.85))
    badge_png(TMP / 'badge.png'); pngs.append((TMP / 'badge.png', 3.0, body - 0.4))
    for i, (a, b, e, z) in enumerate(c["caps"]):
        p = TMP / f"c{n}-cap{i}.png"; cap_png(p, e, z); pngs.append((p, a, b))
    ep = TMP / "endcard.png"; end_png(ep); pngs.append((ep, body, total))
    first_png_idx = 2 if has_still else 1
    for p, a, b in pngs:
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{total:.2f}", "-i", str(p)]
    aud = render_audio(n, c, total)
    inputs += ["-i", str(aud)]
    aud_idx = first_png_idx + len(pngs)

    g = []
    labels = []
    for i, s in enumerate(c["segs"]):
        kind, ss, d, sp = s
        idx = 1 if kind == "still" else 0
        if kind == "still":
            g.append(f"[{idx}:v]trim=start=0:duration={d},setpts=PTS-STARTPTS,fps={FPS},format=yuv420p[s{i}]")
        else:
            g.append(f"[{idx}:v]trim=start={ss}:duration={d},setpts=(PTS-STARTPTS)/{sp},fps={FPS},format=yuv420p[s{i}]")
        labels.append(f"[s{i}]")
    g.append("".join(labels) + f"concat=n={len(labels)}:v=1:a=0[cat]")
    g.append(f"[cat]tpad=stop_mode=clone:stop_duration={END + 0.5}[base]")
    g.append("[base]split=2[b1][b2]")
    px = pan_expr([(t, x + 40) for t, x in c["pan"]])
    g.append(f"[b1]crop={CROP_W}:{CROP_H}:x='{px}':y='{pan_expr(c.get('ypan', [(0, CROP_Y)]))}',scale=1080:860:flags=lanczos,unsharp=5:5:0.6[fg]")
    g.append("[b2]scale=-2:640,crop=360:640,gblur=sigma=7,scale=1080:1920,eq=brightness=-0.28:saturation=0.9:contrast=1.05[bg]")
    g.append(f"[bg][fg]overlay=0:{WIN_Y}[fr]")
    cur = "fr"
    g.append(f"[{cur}]drawbox=x=0:y={WIN_Y}:w=1080:h={WIN_H}:color=0xFFD666@0.95:t=6[v0]"); cur = "v0"
    # in-window tags
    if c.get("timer"):
        g.append(f"[{cur}]drawtext=fontfile={FONT}:text='%{{eif\\:min(21\\,floor(t*21/{body - 2.0:.2f}))\\:d}}s':x=60:y={WIN_Y + 92}:fontsize=84:fontcolor=white:borderw=6:bordercolor=0x120C1C:enable='lt(t,{body:.2f})'[v1]")
        cur = "v1"
        g.append(f"[{cur}]drawtext=fontfile={FONT}:text='2x SPEED':x=60:y={WIN_Y + 186}:fontsize=36:fontcolor=0xFFD666:borderw=4:bordercolor=0x120C1C:enable='lt(t,{body - 2.0:.2f})'[v2]")
        cur = "v2"
    for k, (a, b) in enumerate(c["flash"]):
        g.append(f"[{cur}]drawbox=x=0:y={WIN_Y}:w=1080:h={WIN_H}:color=white@0.45:t=fill:enable='between(t,{a},{a + 0.07})'[f{k}]"); cur = f"f{k}"
    for k, (p, a, b) in enumerate(pngs):
        pi = first_png_idx + k
        is_end = (k == len(pngs) - 1)
        fi = 0.18 if is_end else 0.10
        fo = f",fade=t=out:st={b - 0.12:.2f}:d=0.12:alpha=1" if not is_end else f",fade=t=out:st={b - 0.12:.2f}:d=0.12:alpha=1"
        g.append(f"[{pi}:v]format=rgba,fade=t=in:st={a}:d={fi}:alpha=1{fo}[p{k}]")
        g.append(f"[{cur}][p{k}]overlay=0:0:enable='between(t,{a},{b})'[o{k}]"); cur = f"o{k}"
    g.append(f"[{cur}]trim=duration={total:.3f},setpts=PTS-STARTPTS,format=yuv420p[vout]")
    script = TMP / f"c{n}.filter"; script.write_text(";\n".join(g))
    out = ROOT / f"{c['name']}.mp4"
    run(["ffmpeg", "-y", *inputs, "-filter_complex_script", str(script),
         "-map", "[vout]", "-map", f"{aud_idx}:a",
         "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", str(FPS),
         "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-movflags", "+faststart", "-t", f"{total:.3f}", str(out)])
    return out, total

if __name__ == "__main__":
    which = [int(a) for a in sys.argv[1:]] or list(CLIPS)
    for n in which:
        o, t = build(n); print("BUILT", o.name, f"{t:.2f}s")
