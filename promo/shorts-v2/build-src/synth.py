#!/usr/bin/env python3
"""Original audio synthesis for Azure Banners Shorts v2. Pure numpy, no samples, no third-party audio."""
import numpy as np, wave

SR = 44100

def tt(d): return np.arange(int(d * SR)) / SR

def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x))

def noise(d, rng): return rng.standard_normal(int(d * SR))

def place(buf, sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= buf.shape[0]: return
    if i < 0: sig = sig[-i:]; i = 0
    n = min(len(sig), buf.shape[0] - i)
    l = gain * (1 - max(pan, 0)); r = gain * (1 + min(pan, 0))
    buf[i:i + n, 0] += sig[:n] * l
    buf[i:i + n, 1] += sig[:n] * r

def kick(rng):
    t = tt(0.45); f = 48 + 120 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / 0.16)
    s += 0.35 * fft_filter(noise(0.45, rng), 2000, 6000) * np.exp(-t / 0.006)
    return s

def snare(rng):
    t = tt(0.32)
    n = fft_filter(noise(0.32, rng), 900, 9000) * np.exp(-t / 0.09)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.06)
    return 0.8 * n + 0.5 * tone

def clap(rng):
    t = tt(0.3); n = fft_filter(noise(0.3, rng), 1100, 7000)
    env = sum(np.exp(-np.maximum(t - o, 0) / 0.025) * (t >= o) for o in (0, .012, .024)) * 0.5 + np.exp(-t / 0.12) * 0.5
    return n * env

def hat(rng, open_=False):
    d = 0.22 if open_ else 0.06; t = tt(d)
    return fft_filter(noise(d, rng), 6500) * np.exp(-t / (0.09 if open_ else 0.018))

def taiko(rng, f0=95):
    t = tt(0.9); f = f0 * 0.6 + f0 * 0.5 * np.exp(-t / 0.05)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.28)
    s += 0.5 * fft_filter(noise(0.9, rng), 150, 1800) * np.exp(-t / 0.05)
    return s

def saw(f, d, nh=24, det=(0,)):
    t = tt(d); s = np.zeros_like(t)
    for c in det:
        ff = f * 2 ** (c / 1200)
        for h in range(1, nh + 1):
            if ff * h > SR / 2.2: break
            s += np.sin(2 * np.pi * ff * h * t + h) / h
    return s / len(det)

def bass_note(f, d):
    s = saw(f, d, 14) * 0.7 + np.sin(2 * np.pi * f * tt(d)) * 0.8
    t = tt(d); return fft_filter(s, hi=700) * np.minimum(t / 0.004, 1) * np.exp(-t / (d * 0.9))

def pluck(f, d=0.5, bright=1.0):
    t = tt(d); s = saw(f, d, 20, (-9, 0, 9))
    s = fft_filter(s, hi=1500 + 4500 * bright)
    return s * np.minimum(t / 0.003, 1) * np.exp(-t / 0.16)

def brass(f, d, vol=1.0):
    t = tt(d); s = saw(f, d, 16, (-7, 0, 7))
    s = fft_filter(s, hi=900 + 2600 * np.clip(1, 0, 1))
    env = np.minimum(t / 0.05, 1) * np.exp(-np.maximum(t - d * 0.6, 0) / (d * 0.25))
    return s * env * vol

def clash(rng):
    t = tt(0.55); s = np.zeros_like(t)
    for f, a in ((1830, 1), (2570, .8), (3330, .7), (4410, .5), (5870, .35)):
        s += a * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / (0.11 + 0.00001 * f))
    s += 1.2 * fft_filter(noise(0.55, rng), 3000) * np.exp(-t / 0.03)
    s += 0.8 * np.sin(2 * np.pi * (140 * np.exp(-t / .05) + 70) * t) * np.exp(-t / 0.08)
    return s * 0.55

def impact(rng, d=1.2):
    t = tt(d); f = 32 + 90 * np.exp(-t / 0.09)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.5)
    s += 0.9 * fft_filter(noise(d, rng), 60, 2500) * np.exp(-t / 0.18)
    s += 0.4 * fft_filter(noise(d, rng), 4000) * np.exp(-t / 0.04)
    return s

def stft_sweep(rng, d, f_start, f_end, width=0.5, rev=False):
    """band-limited noise whose centre frequency sweeps exponentially: whoosh / riser."""
    n = int(d * SR); x = noise(d, rng); win = 2048; hop = 512
    out = np.zeros(n + win); w = np.hanning(win); fr = np.fft.rfftfreq(win, 1 / SR)
    for i in range(0, n, hop):
        p = i / n; fc = f_start * (f_end / f_start) ** p
        m = np.exp(-0.5 * (np.log2(np.maximum(fr, 20) / fc) / width) ** 2)
        seg = x[i:i + win]
        if len(seg) < win: seg = np.pad(seg, (0, win - len(seg)))
        out[i:i + win] += np.fft.irfft(np.fft.rfft(seg * w) * m, win) * w
    out = out[:n]
    t = np.arange(n) / n
    env = np.sin(np.pi * np.clip(t, 0, 1)) ** 1.5 if not rev else t ** 2.0
    return out * env

def sparkle(rng, d=0.9):
    t = tt(d); s = np.zeros_like(t)
    for k, f in enumerate((1568, 1975, 2349, 2637, 3136, 3951)):
        o = k * 0.045; m = t >= o
        s += m * np.sin(2 * np.pi * f * np.maximum(t - o, 0)) * np.exp(-np.maximum(t - o, 0) / 0.2) * 0.5
    return s

def tick(f=1100, d=0.07):
    t = tt(d); return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.02) * np.minimum(t / 0.001, 1)

def reverb(x, rng, secs=1.4, wet=0.18, lo=300, hi=7000):
    ir = fft_filter(noise(secs, rng), lo, hi) * np.exp(-tt(secs) / (secs / 5))
    ir[:int(0.012 * SR)] *= 0.2
    out = np.zeros_like(x)
    n = len(x) + len(ir)
    N = 1 << (n - 1).bit_length()
    IR = np.fft.rfft(ir, N)
    for c in range(2):
        y = np.fft.irfft(np.fft.rfft(x[:, c], N) * IR, N)[:len(x)]
        out[:, c] = y
    return x + wet * out / (np.max(np.abs(ir)) * 12)

def hz(m): return 440 * 2 ** ((m - 69) / 12)

def write_wav(path, x):
    x = np.clip(x, -1, 1); a = (x * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(a.tobytes())

def music(dur, bpm, root, prog, seed, vic_t=None, drop_t=0.0, style='battle', riser=None):
    """Return (stereo music bus). prog: list of chord roots in semitones relative to root, 1 chord per bar.
    vic_t: time of victory fanfare (music switches to major resolve, drums crash)."""
    rng = np.random.default_rng(seed)
    buf = np.zeros((int(dur * SR) + SR, 2))
    beat = 60 / bpm; step = beat / 4
    K, S, C, H, HO, T = kick(rng), snare(rng), clap(rng), hat(rng), hat(rng, True), taiko(rng)
    nsteps = int(dur / step)
    minor = (0, 3, 7, 10); scale = (0, 3, 5, 7, 10, 12, 15, 17, 19)
    motif_rng = np.random.default_rng(seed + 7)
    # arp pattern
    arp_pat = [0, 2, 1, 2, 0, 3, 2, 1]
    for i in range(nsteps):
        t0 = i * step; bar = i // 16; s16 = i % 16
        if t0 < drop_t - 1e-6: continue
        chord = prog[bar % len(prog)]
        vic = vic_t is not None and t0 >= vic_t - 1e-6
        # drums
        if s16 % 4 == 0: place(buf, K, t0, 1.0)
        if s16 in (4, 12): place(buf, S, t0, 0.7); place(buf, C, t0, 0.5)
        if s16 % 2 == 0: place(buf, H, t0, 0.35 if s16 % 4 else 0.28)
        if s16 in (14,): place(buf, HO, t0, 0.3)
        if s16 in (0, 6, 10) and not vic: place(buf, T, t0, 0.55 if s16 == 0 else 0.32)
        if style == 'battle' and s16 in (3, 11, 15): place(buf, K, t0, 0.35)
        # bass: 8th notes on root, octave jumps
        if s16 % 2 == 0:
            m = root - 24 + chord + (12 if s16 in (6, 14) else 0)
            place(buf, bass_note(hz(m), step * 2.1), t0, 0.62)
        # arp (16ths, minor chord tones)
        ct = [chord + x for x in minor] + [chord + 12]
        m = root + 12 + ct[arp_pat[s16 % 8] % 4] + (12 if s16 % 8 == 7 else 0)
        if vic: m = root + 12 + chord + (0, 4, 7, 12)[arp_pat[s16 % 8] % 4]
        place(buf, pluck(hz(m), 0.32, 0.8 if bar % 2 else 0.5), t0, 0.16, pan=0.35 if s16 % 2 else -0.35)
        # stab pad on beat 1 of each bar
        if s16 == 0:
            third = 4 if vic else 3
            for x in (0, third, 7):
                place(buf, brass(hz(root + chord + x), beat * 3.6, 0.55), t0, 0.07)
        # lead motif every 2nd bar (bars 1,3) 8th notes
        if bar % 2 == 1 and s16 % 2 == 0 and not vic and style == 'battle':
            m = root + 24 + scale[motif_rng.integers(0, len(scale))]
            place(buf, brass(hz(m), beat * 0.55, 0.45), t0, 0.07, pan=0.1)
    if riser:
        a, b = riser
        r = stft_sweep(rng, b - a, 300, 7000, 0.7, rev=True)
        place(buf, r, a, 0.5)
        place(buf, impact(rng, 1.4), b, 0.0)
    out = buf[:int(dur * SR)]
    # sidechain-ish duck from kicks
    duck = np.ones(len(out))
    if True:
        tk = tt(dur)
        for i in range(0, nsteps, 4):
            t0 = i * step
            if t0 < drop_t: continue
            a = int(t0 * SR); e = min(a + int(0.14 * SR), len(duck))
            duck[a:e] = np.minimum(duck[a:e], 1 - 0.45 * np.exp(-np.arange(e - a) / (0.05 * SR)))
    return out * duck[:, None]
