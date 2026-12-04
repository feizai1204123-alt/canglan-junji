# Licences & provenance — Azure Banners Shorts v2

## Audio — 100% original, synthesized, no third-party material
All music and sound effects in the five Shorts were generated from scratch by `build-src/synth.py`
(Python + NumPy: sine/saw oscillators, filtered noise, envelopes, drum patterns, a simple reverb).
- **No samples, loops, stock tracks, sound packs or AI-generated audio were used or downloaded.**
- Nothing is derived from any copyrighted recording, so there is nothing for Content ID to match.
  (Content ID is a fingerprint matcher; a fresh synthesized score has no reference match. A claim from
  a coincidental generic chord pattern is theoretically possible but very unlikely; if one appears,
  dispute it with this file and `build-src/synth.py` as proof of origin.)
- Chord progressions are generic minor-key pop/game progressions (i–VI–III–VII style), not
  copyrightable melodies. The lead "motif" is randomly generated from a pentatonic-ish scale (seeded).
- Music bed per clip: 138–150 BPM, kick / snare+clap / hats / taiko / bass / plucks / brass stabs.
- SFX: impact boom, sword-clash (inharmonic sine partials + noise), whoosh and riser (STFT-swept noise),
  snare roll, victory fanfare (additive saw "brass"), sparkle (gacha reveal), UI tick.
- Mastered to **-14 LUFS integrated, -1.5 dBTP** (two-pass ffmpeg `loudnorm`).
- The rights holder of this audio is the project owner (Yifei Sun); generated on 2026-12-04.

Per-file: `audio/clip-0N-*.wav` (final masters, also muxed into the mp4s); `audio/*-raw.wav` pre-master.

## Video
- Gameplay footage: screen capture of the live Azure Banners build
  (`promo/push-dec/source/gameplay-en-1280x720.mp4`), the project's own original game and art.
- The 10-pull screen in clip 4 is a screenshot of the same game
  (`promo/onboarding-shots/desktop-1280x720-en-6-10pull-result.png`).

## Fonts (both SIL Open Font License 1.1 — free for commercial use, embedding in video fine)
- **Lilita One** (Juan Montoreano) — headline / captions. `fonts/LilitaOne-Regular.ttf`, from Google Fonts.
- **Noto Sans CJK SC Bold** (Google / Adobe) — Chinese subtitles. System font `/usr/share/fonts/opentype/noto/`.

## Tools
ffmpeg (LGPL/GPL build, used as a tool only), Python 3, NumPy, Pillow.
