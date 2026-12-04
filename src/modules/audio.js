// ===== 程序化音效与背景音乐（WebAudio，无外部文件） =====
const Sound = (() => {
  let ctx = null, master = null, sfxBus = null, bgmBus = null, noiseBuf = null, comp = null;
  let muted = false;
  let unlocked = false;
  const settings = { sfx: 0.8, bgm: 0.5, sfxOn: true, bgmOn: true };
  const last = Object.create(null);
  function ensure() {
    if (ctx) return ctx;
    const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master = ctx.createGain();
    sfxBus = ctx.createGain();
    bgmBus = ctx.createGain();
    sfxBus.connect(comp);
    bgmBus.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
    const len = ctx.sampleRate * 1.2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    apply(true);
    return ctx;
  }
  function apply(instant) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const k = instant ? 0.001 : 0.04;
    master.gain.setTargetAtTime(muted ? 0 : 1, t, k);
    sfxBus.gain.setTargetAtTime(settings.sfxOn ? settings.sfx : 0, t, k);
    bgmBus.gain.setTargetAtTime(settings.bgmOn ? settings.bgm * 0.42 : 0, t, k);
  }
  function unlock() {
    const c = ensure();
    if (!c) return;
    if (c.state === "suspended" || c.state === "interrupted") c.resume().catch(() => {});
    if (!unlocked) {
      unlocked = true;
      // iOS：首次触摸时播放一段静音缓冲来解锁音频。
      const b = c.createBuffer(1, 1, 22050);
      const s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(0);
    }
    Music.kick();
  }
  function setMuted(value) {
    muted = !!value;
    apply();
    if (muted) Music.pause();
    else Music.kick();
  }
  function configure(next) {
    Object.assign(settings, next || {});
    apply();
    Music.kick();
  }
  function ready() {
    return ctx && ctx.state === "running" && !muted;
  }
  function throttle(name, ms) {
    const t = performance.now();
    if (last[name] && t - last[name] < ms) return false;
    last[name] = t;
    return true;
  }
  // 基本音元
  function tone(freq, dur, opts = {}) {
    if (!ready()) return;
    const t = ctx.currentTime + (opts.delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opts.type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + opts.slide), t + dur);
    if (opts.detune) o.detune.value = opts.detune;
    const vol = opts.vol ?? 0.2;
    const att = opts.attack ?? 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opts.lp) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = opts.lp;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(opts.bus || sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function noise(dur, opts = {}) {
    if (!ready()) return;
    const t = ctx.currentTime + (opts.delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = opts.filter || "bandpass";
    f.frequency.setValueAtTime(opts.freq || 1200, t);
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, opts.sweep), t + dur);
    f.Q.value = opts.q ?? 1;
    const g = ctx.createGain();
    const vol = opts.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (opts.attack ?? 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(opts.bus || sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }
  const sfx = {
    click() {
      tone(880, 0.05, { type: "triangle", vol: 0.08 });
      tone(1320, 0.04, { type: "sine", vol: 0.04, delay: 0.012 });
    },
    bow() {
      if (!throttle("bow", 70)) return;
      // 弓弦“嘣”一声 + 箭羽破风
      tone(190 + Math.random() * 30, 0.12, { type: "triangle", vol: 0.1, slide: -90 });
      noise(0.14, { freq: 2600, sweep: 900, q: 0.8, vol: 0.05, delay: 0.01 });
    },
    crossbow() {
      if (!throttle("xbow", 80)) return;
      noise(0.04, { filter: "highpass", freq: 2200, vol: 0.12 });
      tone(120, 0.08, { type: "square", vol: 0.06, slide: -50, lp: 900 });
      noise(0.09, { freq: 3400, sweep: 1600, q: 1.2, vol: 0.05, delay: 0.02 });
    },
    arrowHit() {
      if (!throttle("ahit", 55)) return;
      noise(0.06, { freq: 900, q: 1.4, vol: 0.12 });
      tone(240, 0.06, { type: "triangle", vol: 0.05, slide: -120 });
    },
    sword(crit) {
      if (!throttle("sword", 60)) return;
      // 金属碰撞：两个不协和的高频 + 短噪声
      const base = 1500 + Math.random() * 500;
      tone(base, 0.16, { type: "square", vol: 0.035, lp: 5000 });
      tone(base * 1.41, 0.12, { type: "sine", vol: 0.05 });
      noise(0.05, { filter: "highpass", freq: 3000, vol: 0.09 });
      tone(160, 0.07, { type: "triangle", vol: 0.08, slide: -60 });
      if (crit) tone(base * 2.02, 0.22, { type: "sine", vol: 0.05, delay: 0.01 });
    },
    magic() {
      if (!throttle("magic", 90)) return;
      tone(520, 0.3, { type: "sine", vol: 0.07, slide: 520 });
      tone(780, 0.28, { type: "triangle", vol: 0.04, slide: 600, delay: 0.03 });
      noise(0.25, { freq: 4000, q: 4, vol: 0.03 });
    },
    magicHit() {
      if (!throttle("mhit", 80)) return;
      tone(900, 0.18, { type: "sine", vol: 0.06, slide: -500 });
      noise(0.12, { freq: 1800, q: 2, vol: 0.05 });
    },
    heal() {
      if (!throttle("heal", 150)) return;
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.35, { type: "sine", vol: 0.05, delay: i * 0.06 }));
    },
    death(boss) {
      if (!throttle("death", 90)) return;
      noise(0.28, { filter: "lowpass", freq: 900, sweep: 120, vol: 0.12 });
      tone(200, 0.3, { type: "sawtooth", vol: 0.04, slide: -140, lp: 700 });
      if (boss) {
        tone(110, 0.9, { type: "sawtooth", vol: 0.08, slide: -70, lp: 600 });
        noise(0.8, { filter: "lowpass", freq: 400, sweep: 60, vol: 0.18 });
      }
    },
    skill(kind) {
      if (kind === "heal") return sfx.heal();
      if (kind === "lightning") {
        noise(0.5, { filter: "lowpass", freq: 6000, sweep: 200, vol: 0.2 });
        tone(80, 0.5, { type: "sawtooth", vol: 0.08, slide: -40, lp: 400 });
        return;
      }
      if (kind === "charge") {
        // 号角 + 马蹄
        tone(294, 0.4, { type: "sawtooth", vol: 0.06, lp: 1400 });
        tone(392, 0.45, { type: "sawtooth", vol: 0.05, lp: 1400, delay: 0.12 });
        for (let i = 0; i < 4; i++) noise(0.06, { filter: "lowpass", freq: 300, vol: 0.16, delay: 0.05 + i * 0.09 });
        return;
      }
      if (kind === "stomp") {
        tone(70, 0.5, { type: "sine", vol: 0.25, slide: -35 });
        noise(0.4, { filter: "lowpass", freq: 500, sweep: 80, vol: 0.2 });
        return;
      }
      if (kind === "polymorph") {
        tone(600, 0.4, { type: "sine", vol: 0.06, slide: 900 });
        tone(300, 0.2, { type: "square", vol: 0.03, delay: 0.25, lp: 1200 });
        return;
      }
      if (kind === "arrowRain") {
        for (let i = 0; i < 5; i++) noise(0.18, { freq: 3000 - i * 300, sweep: 800, q: 1, vol: 0.05, delay: i * 0.05 });
        return;
      }
      tone(330, 0.18, { type: "square", vol: 0.06, lp: 1600 });
      noise(0.12, { freq: 700, vol: 0.12 });
    },
    victory() {
      Music.stinger();
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, i === 3 ? 0.7 : 0.18, { type: "triangle", vol: 0.12, delay: i * 0.12 }));
      [523, 659, 784].forEach((f) => tone(f, 0.9, { type: "sine", vol: 0.05, delay: 0.48 }));
    },
    defeat() {
      Music.stinger();
      [392, 349, 311, 262].forEach((f, i) => tone(f, i === 3 ? 0.8 : 0.26, { type: "triangle", vol: 0.1, delay: i * 0.2, lp: 1800 }));
    },
    gold() {
      if (!throttle("gold", 120)) return;
      [1319, 1760, 2093].forEach((f, i) => tone(f, 0.16, { type: "square", vol: 0.03, delay: i * 0.05, lp: 4000 }));
    },
    gem() {
      if (!throttle("gem", 120)) return;
      [1568, 2349, 3136].forEach((f, i) => tone(f, 0.3, { type: "sine", vol: 0.05, delay: i * 0.06 }));
    },
    recruit() {
      tone(660, 0.14, { type: "triangle", vol: 0.08 });
      tone(990, 0.2, { type: "triangle", vol: 0.07, delay: 0.09 });
    },
    flip(stars = 3) {
      noise(0.08, { freq: 2400, q: 0.7, vol: 0.06 });
      tone(400 + stars * 160, 0.12, { type: "triangle", vol: 0.05 });
    },
    rumble() {
      tone(60, 1.0, { type: "sine", vol: 0.2, slide: 30, attack: 0.3 });
      noise(1.0, { filter: "lowpass", freq: 300, vol: 0.08, attack: 0.4 });
    },
    fanfare4() {
      [587, 740, 880, 1175].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.16, { type: "triangle", vol: 0.1, delay: i * 0.09 }));
      noise(0.5, { freq: 6000, q: 3, vol: 0.03, delay: 0.3 });
    },
    fanfare5() {
      // 金色号角：主和弦 + 上行 + 闪光
      const seq = [523, 659, 784, 1047, 1319];
      seq.forEach((f, i) => tone(f, 0.2, { type: "sawtooth", vol: 0.06, delay: i * 0.08, lp: 3000 }));
      [523, 659, 784, 1047].forEach((f) => tone(f, 1.6, { type: "triangle", vol: 0.07, delay: 0.42, attack: 0.05 }));
      [2093, 2637, 3136, 4186].forEach((f, i) => tone(f, 0.5, { type: "sine", vol: 0.03, delay: 0.5 + i * 0.07 }));
      noise(1.0, { freq: 7000, q: 2, vol: 0.03, delay: 0.42 });
    },
    chest() {
      tone(300, 0.2, { type: "square", vol: 0.05, lp: 900 });
      [988, 1319, 1568, 1976].forEach((f, i) => tone(f, 0.3, { type: "sine", vol: 0.06, delay: 0.15 + i * 0.06 }));
    },
    train() {
      tone(220, 0.08, { type: "square", vol: 0.05, lp: 1200 });
      noise(0.06, { filter: "highpass", freq: 2500, vol: 0.06, delay: 0.04 });
      tone(440, 0.14, { type: "triangle", vol: 0.06, delay: 0.08 });
    },
    decree() {
      // 落印 + 短号角
      tone(90, 0.22, { type: "sine", vol: 0.2, slide: -30 });
      noise(0.12, { filter: "lowpass", freq: 400, vol: 0.16 });
      [392, 523, 659].forEach((f, i) => tone(f, i === 2 ? 0.55 : 0.18, { type: "triangle", vol: 0.09, delay: 0.08 + i * 0.1 }));
    },
    boss() {
      tone(110, 0.8, { type: "sawtooth", vol: 0.07, lp: 700 });
      tone(104, 0.8, { type: "sawtooth", vol: 0.07, lp: 700 });
    },
  };
  function battleEvent(p) {
    if (!ready()) return;
    if (p.type === "shoot") {
      if (p.kind === "arrow") sfx.bow();
      else if (p.kind === "bolt") sfx.crossbow();
      else if (p.kind === "magic") sfx.magic();
    } else if (p.type === "hit") {
      if (p.skill) return void (throttle("skillhit", 120) && noise(0.1, { freq: 800, vol: 0.08 }));
      const troop = p.troop;
      if (troop === "archer" || troop === "horseArcher" || troop === "crossbow") sfx.arrowHit();
      else if (troop === "priest") sfx.magicHit();
      else sfx.sword(p.crit);
    } else if (p.type === "die") sfx.death(p.boss);
    else if (p.type === "skill") sfx.skill(p.skill);
    else if (p.type === "heal") sfx.heal();
  }

  // ---- 背景音乐：简单的步进音序器 ----
  const Music = (() => {
    let track = null;
    let want = "menu";
    let step = 0;
    let nextTime = 0;
    let timer = 0;
    let holdUntil = 0;
    const TRACKS = {
      menu: {
        bpm: 84,
        // Am - F - C - G（每小节 16 步）
        chords: [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]],
        arp: [0, 1, 2, 1, 0, 2, 1, 2],
        play(t, s, chord, beatLen) {
          const i = s % 16;
          if (i === 0) chord.forEach((f) => pad(f, beatLen * 16, t));
          if (i % 2 === 0) {
            const f = chord[this.arp[(i / 2) % 8]] * 2;
            pluck(f, beatLen * 2.4, t, 0.05);
          }
          if (i === 0) pluck(chord[0] / 2, beatLen * 8, t, 0.08, "triangle");
          if (i === 8) pluck(chord[0] / 2, beatLen * 6, t, 0.05, "triangle");
        },
      },
      battle: {
        bpm: 132,
        // Dm - Bb - C - A
        chords: [[146.8, 174.6, 220], [116.5, 146.8, 174.6], [130.8, 164.8, 196], [110, 138.6, 164.8]],
        bass: [0, 0, 12, 0, 0, 0, 10, 0, 0, 0, 12, 0, 7, 0, 5, 0],
        lead: [null, null, null, null, 0, null, 3, null, 5, null, 3, null, 7, null, 5, null],
        play(t, s, chord, beatLen) {
          const i = s % 16;
          if (i % 4 === 0) kick(t);
          if (i % 8 === 4) snare(t);
          if (i % 2 === 1) hat(t, 0.025);
          const b = this.bass[i];
          if (b !== null) bassNote(chord[0] / 2 * Math.pow(2, b / 12), beatLen * 0.9, t);
          const bar = Math.floor(s / 16) % 4;
          if (bar % 2 === 1) {
            const l = this.lead[i];
            if (l !== null) lead(chord[0] * 2 * Math.pow(2, l / 12), beatLen * 1.6, t);
          }
          if (i === 0) chord.forEach((f) => pad(f, beatLen * 16, t, 0.025));
        },
      },
    };
    function pad(f, dur, t, vol = 0.035) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = "triangle"; o2.type = "sawtooth";
      o.frequency.value = f; o2.frequency.value = f; o2.detune.value = 7;
      lp.type = "lowpass"; lp.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(bgmBus);
      o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    }
    function pluck(f, dur, t, vol, type = "sine") {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(bgmBus); o.start(t); o.stop(t + dur + 0.05);
    }
    function kick(t) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.16);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(bgmBus); o.start(t); o.stop(t + 0.25);
    }
    function snare(t) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.7;
      g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      s.connect(f); f.connect(g); g.connect(bgmBus); s.start(t, Math.random() * 0.5); s.stop(t + 0.2);
    }
    function hat(t, vol) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 7000;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(f); f.connect(g); g.connect(bgmBus); s.start(t, Math.random() * 0.5); s.stop(t + 0.07);
    }
    function bassNote(f, dur, t) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.value = 420;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(bgmBus); o.start(t); o.stop(t + dur + 0.05);
    }
    function lead(f, dur, t) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = "square"; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.value = 1600;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(bgmBus); o.start(t); o.stop(t + dur + 0.05);
    }
    function tick() {
      if (!ctx || ctx.state !== "running" || muted || !settings.bgmOn || document.hidden) return;
      if (performance.now() < holdUntil) return;
      if (track !== want) {
        track = want;
        step = 0;
        nextTime = ctx.currentTime + 0.1;
      }
      const def = TRACKS[track];
      if (!def) return;
      const beatLen = 60 / def.bpm / 4;
      if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.05;
      while (nextTime < ctx.currentTime + 0.15) {
        const chord = def.chords[Math.floor(step / 16) % def.chords.length];
        def.play(nextTime, step, chord, beatLen);
        nextTime += beatLen;
        step++;
      }
    }
    function kick_() {
      if (!timer && ctx) timer = setInterval(tick, 40);
    }
    return {
      set(name) {
        want = name;
      },
      kick: kick_,
      pause() {},
      stinger() {
        holdUntil = performance.now() + 2600;
        track = null;
      },
    };
  })();
  if (typeof document !== "undefined")
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else if (unlocked) ctx.resume().catch(() => {});
    });
  return { unlock, setMuted, configure, settings, sfx, battleEvent, music: Music, ensure };
})();
// 旧的提示音接口改用新的音效引擎。
Object.assign(F, {
  click: () => Sound.sfx.click(),
  hit: () => Sound.sfx.sword(false),
  skill: () => Sound.sfx.skill(),
  heal: () => Sound.sfx.heal(),
  win: () => Sound.sfx.victory(),
  lose: () => Sound.sfx.defeat(),
  recruit: () => Sound.sfx.recruit(),
});
// iOS 需要在真实触摸事件里恢复音频。
if (typeof window !== "undefined")
  ["touchend", "pointerdown", "click", "keydown"].forEach((name) =>
    window.addEventListener(name, () => Sound.unlock(), { passive: true, capture: true }),
  );
