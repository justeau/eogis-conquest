// Every sound can be computed here, without any audio file. makeSound works on any context, so it can also be rendered offline for tests.
const NOTE = m => 440 * 2 ** ((m - 69) / 12);
// Scales in semitones, and chords as degrees of the scale: dorian for the Kingdom, phrygian for the Legions, lydian for the elves.
const TUNES = {
  royaume: { root: 50, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 6, 3, 0, 0, 6, 4, 0] },
  chaos: { root: 47, scale: [0, 1, 3, 5, 7, 8, 10], chords: [0, 1, 0, 6, 0, 1, 5, 0] },
  elfes: { root: 53, scale: [0, 2, 4, 6, 7, 9, 11], chords: [0, 1, 4, 0, 5, 1, 4, 0] },
  neutre: { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 6, 0, 3, 5, 6, 0] },
};
function makeSound(ctx) {
  const node = (n, o = {}) => {
    for (const k in o) n[k] instanceof AudioParam ? (n[k].value = o[k]) : (n[k] = o[k]);
    return n;
  };
  const out = node(ctx.createDynamicsCompressor(), { threshold: -14, ratio: 5, attack: 0.004, release: 0.2 }),
    music = ctx.createGain(),
    fx = ctx.createGain(),
    wet = node(ctx.createGain(), { gain: 0.32 }),
    hall = ctx.createConvolver();
  const N = ctx.sampleRate,
    noiseBuf = ctx.createBuffer(1, N * 2, N),
    nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, N * 2.2, N);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2;
  }
  hall.buffer = ir;
  music.connect(out);
  fx.connect(out);
  music.connect(wet);
  fx.connect(wet);
  wet.connect(hall);
  hall.connect(out);
  out.connect(ctx.destination);
  // A plucked string (Karplus-Strong), computed once and replayed at other speeds.
  const pluckBuf = [45, 57, 69].map(m => {
    const L = Math.round(N / NOTE(m)),
      b = ctx.createBuffer(1, N * 1.8, N),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] =
        i < L ? (Math.random() * 2 - 1) * 0.8 : (d[i - L] + d[i - L + 1 < i ? i - L + 1 : i - L]) * 0.4975;
    return [m, b];
  });
  let boost = 1; // quiet effects are raised one by one
  const LOUD = {
    click: 5,
    steps: 4,
    thorns: 3,
    wings: 3,
    dice: 4,
    fire: 2.8,
    arrow: 3.4,
    coin: 2.4,
    stars: 2.6,
    heal: 1.2,
    bite: 1.4,
    roar: 2,
    fall: 0.9,
    panic: 5,
    rally: 2,
    clash: 1.8,
    clang: 1.3,
    thud: 2,
    gallop: 1.4,
    myturn: 1.3,
    light: 0.9,
    capture: 1.4,
  };
  const env = (t, a, peak, d, to = music) => {
    if (to === fx) peak *= boost;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(to);
    return g;
  };
  function pluck(t, m, v = 0.3, to = music) {
    const [b, buf] = pluckBuf.reduce((x, y) => (Math.abs(y[0] - m) < Math.abs(x[0] - m) ? y : x)),
      s = node(ctx.createBufferSource(), { buffer: buf, playbackRate: 2 ** ((m - b) / 12) }),
      g = node(ctx.createGain(), { gain: v * (to === fx ? boost : 1) }),
      f = node(ctx.createBiquadFilter(), { type: 'lowpass', frequency: 1500 });
    s.connect(f);
    f.connect(g);
    g.connect(to);
    s.start(t);
  }
  function tone(t, f, d, o = {}) {
    const s = node(ctx.createOscillator(), { type: o.type || 'sine' }),
      g = env(t, o.a ?? 0.005, o.v ?? 0.2, d, o.to || fx);
    s.frequency.setValueAtTime(f, t);
    if (o.end) s.frequency.exponentialRampToValueAtTime(o.end, t + (o.a ?? 0.005) + d);
    if (o.lp) {
      const q = node(ctx.createBiquadFilter(), { type: 'lowpass', frequency: o.lp, Q: o.q || 0.7 });
      s.connect(q);
      q.connect(g);
    } else s.connect(g);
    if (o.vib) {
      const l = node(ctx.createOscillator(), { frequency: 5.2 }),
        lg = node(ctx.createGain(), { gain: f * 0.007 });
      l.connect(lg);
      lg.connect(s.frequency);
      l.start(t);
      l.stop(t + d + 0.2);
    }
    s.start(t);
    s.stop(t + (o.a ?? 0.005) + d + 0.05);
  }
  function noise(t, d, o = {}) {
    const s = node(ctx.createBufferSource(), { buffer: noiseBuf, loop: true }),
      q = node(ctx.createBiquadFilter(), { type: o.type || 'bandpass', Q: o.q ?? 1 }),
      g = env(t, o.a ?? 0.003, o.v ?? 0.2, d, o.to || fx);
    q.frequency.setValueAtTime(o.f || 1000, t);
    if (o.end) q.frequency.exponentialRampToValueAtTime(o.end, t + d);
    s.connect(q);
    q.connect(g);
    s.start(t, Math.random());
    s.stop(t + (o.a ?? 0.003) + d + 0.05);
  }
  const drum = (t, v = 0.5, f = 78, to = fx) => {
    tone(t, f * 1.7, 0.34, { end: f * 0.55, v, to });
    noise(t, 0.06, { f: 420, v: v * 0.4, type: 'lowpass', to });
  };
  // Weapons: mostly noise. A blade is a dry crack, a scrape and a body, with partials far too short to ring.
  const rnd = (a, b) => a + Math.random() * (b - a);
  const blade = (t, v = 0.3) => {
    const k = rnd(0.8, 1.2);
    noise(t, 0.022, { f: 3300 * k, q: 0.5, v: v * 1.1 });
    noise(t + 0.004, 0.1, { f: 2300 * k, end: 1300 * k, q: 0.9, v: v * 0.6 });
    noise(t + 0.02, rnd(0.09, 0.17), { a: 0.02, f: 3000 * k, end: 4300 * k, q: 1.6, v: v * 0.22 });
    for (const f of [1, 1.37, 1.83, 2.41]) tone(t, 890 * k * f, 0.035, { v: v * 0.07 });
    wood(t, v * 0.7);
  };
  const wood = (t, v = 0.3) => {
    const k = rnd(0.8, 1.25);
    noise(t, 0.055, { f: 480 * k, q: 1.1, v: v * 1.1 });
    tone(t, 165 * k, 0.07, { end: 80 * k, v: v * 0.8 });
  };
  const flesh = (t, v = 0.3) => {
    noise(t, 0.1, { f: 380, end: 160, type: 'lowpass', v: v * 1.3 });
    tone(t, 110, 0.12, { end: 45, v });
  };
  // A rough throat: a low buzzing voice shaped by two vowel bands.
  const voice = (t, f, d, v = 0.12, down = 0.7) => {
    for (const [b, w] of [
      [560, 1],
      [1050, 0.5],
    ]) {
      const s = node(ctx.createOscillator(), { type: 'sawtooth' }),
        q = node(ctx.createBiquadFilter(), { type: 'bandpass', frequency: b * rnd(0.85, 1.15), Q: 3.5 }),
        g = env(t, 0.04, v * w, d);
      s.frequency.setValueAtTime(f, t);
      s.frequency.linearRampToValueAtTime(f * 1.12, t + d * 0.25);
      s.frequency.linearRampToValueAtTime(f * down, t + d);
      s.connect(q);
      q.connect(g);
      s.start(t);
      s.stop(t + d + 0.1);
    }
    noise(t, d * 0.8, { a: 0.04, f: 900, q: 1, v: v * 0.35 });
  };
  // A breath of magic: moving air and very soft low voices, no bells.
  const breath = (t, d, f, end, v = 0.2) => {
    noise(t, d, { a: d * 0.35, f, end, q: 1.4, v });
    noise(t + 0.1, d, { a: d * 0.4, f: f * 2, end: end * 2, q: 2, v: v * 0.4 });
  };
  const horn = (t, m, d, v = 0.16, to = fx) => {
    for (const c of [-4, 4]) {
      const s = node(ctx.createOscillator(), { type: 'sawtooth', frequency: NOTE(m), detune: c }),
        q = node(ctx.createBiquadFilter(), { type: 'lowpass', Q: 1.2 }),
        g = env(t, 0.07, v, d, to);
      q.frequency.setValueAtTime(300, t);
      q.frequency.linearRampToValueAtTime(1300, t + 0.16);
      q.frequency.linearRampToValueAtTime(500, t + d);
      s.connect(q);
      q.connect(g);
      s.start(t);
      s.stop(t + d + 0.15);
    }
  };
  const S = {
    click: t => noise(t, 0.018, { f: 900, q: 1, v: 0.12 }),
    dice: t => {
      for (let i = 0; i < 8; i++) {
        const u = t + i * 0.045 + rnd(0, 0.025),
          v = 0.3 - i * 0.025;
        noise(u, 0.02, { f: rnd(900, 1500), q: 1.6, v });
        noise(u, 0.035, { f: 320, q: 1.2, v: v * 0.7 });
      }
    },
    steps: t => {
      for (let i = 0; i < 3; i++)
        noise(t + i * 0.06, 0.05, { f: 260 + Math.random() * 120, v: 0.16, type: 'lowpass' });
    },
    gallop: t => {
      [0, 0.055, 0.11].forEach((d, i) => {
        tone(t + d, 150 + i * 22, 0.06, { v: 0.26, end: 70 });
        noise(t + d, 0.03, { f: 900, v: 0.09 });
      });
    },
    wings: t => noise(t, 0.2, { a: 0.06, f: 300, end: 900, v: 0.2, q: 0.8 }),
    clang: t => {
      let u = t;
      for (let i = 0; i < 4; i++) {
        Math.random() < 0.68 || !i ? blade(u, rnd(0.22, 0.34)) : wood(u, 0.4);
        u += rnd(0.06, 0.14);
      }
      if (Math.random() < 0.5) voice(t + 0.05, rnd(95, 135), 0.2, 0.1);
    },
    parry: t => {
      wood(t, 0.5);
      blade(t + 0.01, 0.16);
    },
    thud: t => {
      flesh(t, 0.42);
      wood(t + 0.02, 0.15);
    },
    bite: t => {
      voice(t, 88, 0.32, 0.24, 0.6);
      noise(t + 0.16, 0.05, { f: 1100, v: 0.22, q: 1 });
      flesh(t + 0.17, 0.25);
    },
    roar: t => {
      voice(t, 72, 1.1, 0.34, 0.55);
      voice(t + 0.03, 97, 1, 0.22, 0.5);
      noise(t, 0.9, { a: 0.12, f: 420, end: 180, v: 0.3 });
    },
    arrow: t => {
      for (let i = 0; i < 6; i++) {
        const u = t + i * 0.032 + rnd(0, 0.02);
        noise(u, 0.03, { f: 420, q: 1.5, v: 0.24 });
        noise(u + 0.02, 0.2, { a: 0.03, f: rnd(2300, 3200), end: 1100, v: 0.13, q: 1.6 });
      }
    },
    fire: t => {
      noise(t, 0.75, { a: 0.08, f: 480, end: 1500, v: 0.34, q: 0.5 });
      for (let i = 0; i < 9; i++) noise(t + Math.random() * 0.7, 0.02, { f: 2600, v: 0.16, q: 3 });
    },
    boom: t => {
      tone(t, 120, 0.75, { v: 0.6, end: 30 });
      noise(t, 0.8, { f: 900, end: 110, v: 0.48, type: 'lowpass' });
    },
    light: t => {
      breath(t, 0.5, 700, 3200, 0.24);
      noise(t + 0.28, 0.4, { f: 1600, end: 240, type: 'lowpass', v: 0.4 });
      tone(t + 0.28, 95, 0.4, { end: 38, v: 0.4 });
    },
    heal: t => {
      breath(t, 1, 500, 1300, 0.2);
      [50, 57, 62].forEach(m => tone(t, NOTE(m), 0.9, { a: 0.4, v: 0.06, vib: 1 }));
    },
    bless: t => {
      breath(t, 1.1, 400, 1000, 0.2);
      [45, 52, 57, 60].forEach(m => tone(t, NOTE(m), 0.9, { a: 0.45, v: 0.07, vib: 1 }));
    },
    curse: t => {
      tone(t, 220, 1.1, { type: 'sawtooth', v: 0.13, a: 0.1, end: 58, lp: 700, q: 6 });
      tone(t, 233, 1.1, { type: 'sawtooth', v: 0.1, a: 0.1, end: 61, lp: 700, q: 6 });
    },
    rage: t => {
      drum(t, 0.5);
      drum(t + 0.18, 0.5);
      drum(t + 0.36, 0.65, 88);
      for (let i = 0; i < 4; i++) voice(t + 0.3 + i * 0.04, rnd(95, 150), 0.7, 0.12, 0.85);
    },
    thorns: t => {
      for (let i = 0; i < 7; i++) noise(t + i * 0.06, 0.05, { f: 700 + i * 180, v: 0.22, q: 4 });
    },
    stars: t => {
      for (let i = 0; i < 9; i++)
        noise(t + i * 0.055, 0.22, { a: 0.05, f: rnd(2400, 3800), end: 900, q: 1.8, v: 0.16 });
    },
    fall: t => {
      voice(t, rnd(110, 150), 0.45, 0.15, 0.5);
      flesh(t + 0.2, 0.4);
      for (let i = 0; i < 4; i++) blade(t + 0.25 + i * 0.07, 0.06);
    },
    panic: t => {
      for (let i = 0; i < 4; i++) voice(t + i * 0.13, rnd(150, 230), 0.35, 0.11, 0.7);
      for (let i = 0; i < 7; i++) noise(t + 0.1 + i * 0.11, 0.05, { f: 260, v: 0.2, type: 'lowpass' });
    },
    rally: t => {
      for (let i = 0; i < 6; i++) voice(t + rnd(0, 0.07), rnd(100, 170), 0.6, 0.1, 0.95);
      drum(t, 0.35);
    },
    warhorn: t => {
      horn(t, 38, 1.1, 0.22);
      horn(t, 45, 1.1, 0.1);
      horn(t + 0.95, 45, 1.7, 0.22);
      horn(t + 0.95, 38, 1.7, 0.13);
      drum(t, 0.5);
      drum(t + 0.95, 0.6);
    },
    myturn: t => {
      drum(t, 0.22, 84);
      drum(t + 0.13, 0.16, 98);
    },
    coin: t => {
      for (let i = 0; i < 5; i++) {
        noise(t + i * 0.04 + rnd(0, 0.02), 0.03, { f: rnd(3200, 4600), q: 2.5, v: 0.13 });
      }
      flesh(t, 0.16);
    },
    build: t => {
      for (let i = 0; i < 3; i++) {
        wood(t + i * 0.24, 0.55);
        noise(t + i * 0.24, 0.03, { f: 1700, v: 0.15 });
      }
    },
    clash: t => {
      for (let i = 0; i < 6; i++) blade(t + i * 0.11 + rnd(0, 0.06), 0.1);
      drum(t, 0.3, 60);
      voice(t + 0.1, 120, 0.5, 0.07);
      voice(t + 0.25, 150, 0.4, 0.06);
    },
    capture: t => {
      drum(t, 0.4);
      horn(t + 0.05, 62, 0.5, 0.09);
    },
    level: t => {
      drum(t, 0.4);
      horn(t + 0.02, 50, 0.3, 0.13);
      horn(t + 0.3, 57, 1, 0.14);
    },
    win: t => {
      [
        [0, 62, 0.2],
        [0.18, 62, 0.2],
        [0.36, 62, 0.2],
        [0.54, 69, 0.7],
        [1.1, 66, 0.3],
        [1.36, 69, 0.3],
        [1.62, 74, 1.7],
      ].forEach(([d, m, l]) => {
        horn(t + d, m, l, 0.15);
        horn(t + d, m - 5, l, 0.09);
      });
      [0, 0.54, 1.1, 1.62].forEach(d => drum(t + d, 0.6));
    },
    lose: t => {
      [
        [0, 57, 0.7],
        [0.65, 55, 0.7],
        [1.3, 53, 0.7],
        [1.95, 50, 2],
      ].forEach(([d, m, l]) => horn(t + d, m, l, 0.14));
      drum(t, 0.5, 60);
      drum(t + 1.95, 0.6, 52);
    },
  };
  // ---- Music, written one bar at a time
  let mood = null,
    tune = TUNES.royaume,
    bar = 0,
    next = 0,
    motif = [];
  const deg = (d, o = 0) => {
    const n = tune.scale.length;
    return tune.root + 12 * (o + Math.floor(d / n)) + tune.scale[((d % n) + n) % n];
  };
  const newMotif = () => {
    let d = 4;
    motif = Array.from({ length: 8 }, () => {
      d = Math.max(0, Math.min(9, d + [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)]));
      return Math.random() < 0.22 ? null : d;
    });
  };
  const pad = (t, d, m, v) => {
    for (const c of [-6, 5]) {
      const s = node(ctx.createOscillator(), { type: 'sawtooth', frequency: NOTE(m), detune: c }),
        q = node(ctx.createBiquadFilter(), { type: 'lowpass', frequency: 620, Q: 0.5 }),
        g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + d * 0.35);
      g.gain.linearRampToValueAtTime(0, t + d * 1.15);
      s.connect(q);
      q.connect(g);
      g.connect(music);
      s.start(t);
      s.stop(t + d * 1.2);
    }
  };
  function writeBar(t) {
    const c = tune.chords[bar % 8],
      part = Math.floor(bar / 8) % 4;
    if (bar % 16 === 0) newMotif();
    let len;
    if (mood === 'battle') {
      const b = 0.27;
      len = b * 8;
      [0, 3, 4, 6].forEach(i => drum(t + i * b, i ? 0.3 : 0.5, i === 4 ? 96 : 66, music));
      if (bar % 4 === 3) [6.5, 7, 7.5].forEach(i => drum(t + i * b, 0.32, 110, music));
      for (let i = 0; i < 8; i++)
        tone(t + i * b, NOTE(deg(c, -1) + (i % 4 === 2 ? 7 : i % 4 === 3 ? 12 : 0)), b * 0.8, {
          type: 'sawtooth',
          v: 0.085,
          a: 0.015,
          lp: 760,
          to: music,
        });
      pad(t, len, deg(c), 0.028);
      pad(t, len, deg(c + 2), 0.022);
      pad(t, len, deg(c + 4), 0.022);
      if (part % 2)
        motif.slice(0, 4).forEach((d, i) => {
          if (d != null) horn(t + i * b * 2, deg(d + (bar % 2 ? c % 3 : 0)), b * 2.1, 0.06, music);
        });
    } else {
      const b = 0.3;
      len = b * 12;
      pad(t, len, deg(0, -1), 0.032);
      pad(t, len, deg(4, -1), 0.02);
      pad(t, len, deg(c + 2), 0.012);
      [0, 2, 4, 7, 4, 2, 0, 4, 2, 7, 4, 2].forEach((d, i) => {
        if (i % 6 && Math.random() < 0.16) return;
        pluck(t + i * b + Math.random() * 0.012, deg(c + d), i % 6 ? 0.13 : 0.22);
      });
      pluck(t, deg(c, -1), 0.26);
      if (part)
        motif.forEach((d, i) => {
          if (d == null) return;
          const u = t + i * 1.5 * b;
          if (part === 2) pluck(u, deg(d, 1), 0.22);
          else tone(u, NOTE(deg(d, 1)), b * 1.7, { type: 'triangle', v: 0.05, a: 0.06, vib: 1, to: music });
        });
      if (part === 3) [0, 6, 9].forEach(i => drum(t + i * b, 0.13, 100, music));
    }
    bar++;
    return len;
  }
  return {
    sfx: S,
    play(k, wait = 0) {
      boost = LOUD[k] || 1;
      S[k]?.(ctx.currentTime + 0.01 + wait);
      boost = 1;
    },
    setMood(m, f) {
      const t = TUNES[f] || tune;
      if (m === mood && t === tune) return;
      mood = m;
      tune = t;
      bar = 0;
      next = Math.max(next, 0) && ctx.currentTime + 0.25;
      music.gain.cancelScheduledValues(ctx.currentTime);
      music.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      music.gain.setTargetAtTime(this.level, ctx.currentTime + 0.3, 0.5);
    },
    // Writes the music a little ahead of the clock.
    tick(ahead = 0.6) {
      if (!mood || !this.level) return;
      if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
      while (next < ctx.currentTime + ahead) next += writeBar(next);
    },
    level: 0.5,
    setLevels(m, f) {
      this.level = m * 1.6;
      music.gain.setTargetAtTime(this.level, ctx.currentTime, 0.1);
      fx.gain.setTargetAtTime(f, ctx.currentTime, 0.05);
    },
  };
}
// The page only gets sound after a first tap, as browsers require. Recordings from art/ take the place of the computed sounds.
let engine = null,
  actx = null,
  gainFx = null,
  wish = [null, null],
  vol = [0.5, 0.7],
  track = null,
  trackKey = '';
const takes = {};
const last = {},
  GAP = { gallop: 0.55, clash: 1.6 };
// Without a recording, each weapon and voice falls back on the closest computed sound.
const NEAR = {
  sword: 'clang',
  axe: 'clang',
  spear: 'clang',
  mace: 'clang',
  dagger: 'clang',
  branches: 'thorns',
  claws: 'bite',
  bolt: 'arrow',
  screech: null,
};
// n takes one after the other make a whole troop striking, and not a single soldier.
// Plays a sound after `wait` seconds.
const sfx = (k, wait = 0, n = 1) => {
  if (!engine || !vol[1] || document.hidden) return;
  if (!takes[k]?.length) {
    k = k in NEAR ? NEAR[k] : k.startsWith('die-') ? 'fall' : k;
    if (!takes[k]?.length) {
      if (k) engine.play(k, wait);
      return;
    }
  }
  let t = actx.currentTime + wait;
  if (GAP[k] && Math.abs(t - (last[k] ?? -9)) < GAP[k]) return;
  last[k] = t;
  for (let i = 0, was = -1; i < n; i++) {
    const L = takes[k],
      s = actx.createBufferSource(),
      g = actx.createGain();
    let j = Math.floor(Math.random() * L.length);
    if (j === was) j = (j + 1) % L.length;
    was = j;
    s.buffer = L[j];
    s.playbackRate.value = 0.92 + Math.random() * 0.16;
    g.gain.value = i ? 0.75 - i * 0.1 : 1;
    s.connect(g);
    g.connect(gainFx);
    s.start(t);
    t += 0.08 + Math.random() * 0.1;
  }
};
// Chooses the music: 'battle', 'map' or null for silence.
function mood(m, f) {
  wish = [m, f];
  if (!engine) return;
  const k = m === 'battle' ? 'musique-bataille' : 'musique-carte',
    url = m && SOUNDS[k]?.[0];
  engine.setMood(url ? null : m, f);
  if (!url) {
    track?.pause();
    return;
  }
  track ||= Object.assign(new Audio(), { loop: true });
  if (trackKey !== k) {
    trackKey = k;
    track.src = url;
  }
  track.volume = vol[0] * 0.8;
  track.play().catch(() => {});
}
// Sets the two levels, music and effects, from 0 to 1. Without argument, only gives them.
const volumes = (m, f) => {
  if (m != null) {
    vol = [m, f];
    engine?.setLevels(m, f);
    if (track) track.volume = m * 0.8;
    if (gainFx) gainFx.gain.value = f;
  }
  return vol;
};
function wakeSound() {
  if (!engine) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try {
      actx = new A();
      engine = makeSound(actx);
    } catch {
      return;
    }
    gainFx = actx.createGain();
    gainFx.gain.value = vol[1];
    {
      const c = actx.createDynamicsCompressor();
      c.threshold.value = -12;
      c.ratio.value = 5;
      c.attack.value = 0.003;
      c.release.value = 0.2;
      const m = actx.createGain();
      m.gain.value = 0.68;
      gainFx.connect(c);
      c.connect(m);
      m.connect(actx.destination);
    }
    engine.setLevels(...vol);
    mood(...wish);
    for (const [k, list] of Object.entries(SOUNDS))
      if (!k.startsWith('musique'))
        for (const u of list)
          fetch(u)
            .then(r => r.arrayBuffer())
            .then(b => actx.decodeAudioData(b))
            .then(b => (takes[k] ||= []).push(b))
            .catch(() => {});
    setInterval(() => {
      if (!document.hidden && actx.state === 'running') engine.tick();
    }, 150);
  }
  if (actx.state !== 'running') actx.resume();
}
document.addEventListener?.('visibilitychange', () => {
  if (!actx) return;
  if (document.hidden) {
    actx.suspend();
    track?.pause();
  } else {
    actx.resume();
    mood(...wish);
  }
});
