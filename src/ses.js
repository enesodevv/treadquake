// Treadquake ses motoru: tamamı kodla üretilir. Canlı ya da çevrimdışı (test) AudioContext ile çalışır.
function makeSound(ac) {
  const R = Math.random, sr = ac.sampleRate, node = (k, p = {}) => { const n = ac['create' + k](); for (const q in p) n[q] instanceof AudioParam ? n[q].value = p[q] : n[q] = p[q]; return n; };
  const buf = (sec, f, ch = 1) => { const b = ac.createBuffer(ch, sr * sec | 0, sr); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); let s = 0; for (let i = 0; i < d.length; i++) d[i] = s = f(i / d.length, s); } return b; };
  const white = buf(2, () => R() * 2 - 1), brown = buf(3, (t, s) => { s = (s + (R() * 2 - 1) * .06) * .992; return Math.max(-1, Math.min(1, s)); }), hall = buf(1.7, t => (R() * 2 - 1) * (1 - t) ** 3.2, 2);
  // yollar
  const out = node('Gain', { gain: .9 }), lim = node('DynamicsCompressor', { threshold: -10, knee: 6, ratio: 14, attack: .002, release: .16 }), world = node('BiquadFilter', { type: 'lowpass', frequency: 18000, Q: .4 }), fx = node('Gain', { gain: .8 }), mus = node('Gain', { gain: .42 }), duck = node('Gain'), rev = node('Convolver', { buffer: hall }), rg = node('Gain', { gain: .5 });
  fx.connect(world); mus.connect(duck).connect(world); rev.connect(rg).connect(world); world.connect(lim).connect(out).connect(ac.destination);
  const sat = (() => { const w = node('WaveShaper'), c = new Float32Array(511); for (let i = 0; i < 511; i++) c[i] = Math.tanh((i / 255 - 1) * 2.6); w.curve = c; w.connect(fx); return w; })();
  const pulse = d => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) { re[k] = 2 / (k * Math.PI) * Math.sin(2 * Math.PI * k * d); im[k] = 2 / (k * Math.PI) * (1 - Math.cos(2 * Math.PI * k * d)); } return ac.createPeriodicWave(re, im); };
  const P25 = pulse(.25), P12 = pulse(.125);
  const env = (t, a, d, v, to, wet = 0, pan = 0) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); let e = g; if (pan) { e = node('StereoPanner', { pan }); g.connect(e); } e.connect(to); if (wet) { const w = node('Gain', { gain: wet }); e.connect(w).connect(rev); } return g; };
  const tone = (t, w, f0, f1, d, v, o = {}) => { const x = ac.createOscillator(); typeof w === 'string' ? x.type = w : x.setPeriodicWave(w); x.frequency.setValueAtTime(f0, t); if (f1 !== f0) x.frequency.exponentialRampToValueAtTime(f1, t + (o.g || d)); if (o.det) x.detune.value = o.det; x.connect(env(t, o.a || .003, d, v, o.to || fx, o.wet, o.pan)); x.start(t); x.stop(t + (o.a || 0) + d + .02); };
  const hiss = (t, ty, f0, f1, d, v, o = {}) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = o.b || white; s.loop = true; f.type = ty; f.Q.value = o.q || .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f).connect(env(t, o.a || .002, d, v, o.to || fx, o.wet, o.pan)); s.start(t, R() * 1.5); s.stop(t + (o.a || 0) + d + .02); };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  // --- efektler ---
  const SFX = {
    fire(t, o) { const k = .94 + R() * .12; tone(t, 'sine', 210 * k, 46, .2, .75, { to: sat }); hiss(t, 'bandpass', 2600 * k, 500, .11, .5, { wet: .12 }); hiss(t, 'highpass', 5200, 3000, .03, .28); tone(t + .1, 'triangle', 900 * k, 620, .035, .07); tone(t + .15, 'triangle', 640 * k, 430, .04, .06); },
    boom(t, o) { const r = Math.min(20, o.r || 9), q = r / 10, v = Math.min(1, .45 + r * .045) * (o.v ?? 1), k = .9 + R() * .2; tone(t, 'sine', 125 * k, 27, .34 + q * .3, v, { to: sat, pan: o.pan }); hiss(t, 'lowpass', 3400 * k, 90, .32 + q * .34, v * .8, { to: sat, wet: .3, pan: o.pan }); hiss(t, 'highpass', 3800, 1600, .05, v * .32, { pan: o.pan }); for (let i = 0; i < 5 + r / 2; i++) hiss(t + .1 + R() * (.35 + q * .35), 'bandpass', 700 + R() * 2600, 400 + R() * 500, .018 + R() * .035, .10 * v * R() + .02, { q: 4, pan: Math.max(-1, Math.min(1, (o.pan || 0) + R() - .5)) }); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(1 - .5 * Math.min(1, q), t); duck.gain.linearRampToValueAtTime(1, t + .4); },
    cok(t, o) { const v = Math.min(1, o.n / 1400); hiss(t, 'lowpass', 420, 70, 1 + v * .7, .35 + v * .45, { b: brown, a: .05, to: sat, wet: .25 }); for (let i = 0; i < 9 + v * 10; i++) { const u = t + R() * (.8 + v * .5); tone(u, 'sine', 150 + R() * 130, 60, .06, .16 * R() + .04, { pan: R() * 1.4 - .7 }); hiss(u, 'bandpass', 600 + R() * 900, 300, .04, .1, { q: 3 }); } },
    jump(t) { hiss(t, 'bandpass', 500, 3200, .26, .34, { q: 1.4, a: .01 }); tone(t, P25, 190, 520, .15, .13, { a: .005 }); tone(t, 'sine', 120, 60, .1, .35); },
    land(t) { tone(t, 'sine', 115, 42, .13, .55); hiss(t, 'lowpass', 900, 160, .11, .3); for (let i = 0; i < 3; i++) tone(t + .03 + i * .035, 'triangle', 1250 + R() * 700, 900, .03, .05); },
    tepme(t) { hiss(t, 'bandpass', 1500, 350, .2, .5, { q: 1.2 }); },
    civata(t, o) { const s = [0, 2, 4, 7, 9, 12, 14, 16], m = 81 + s[(o.k || 0) % 8]; tone(t, P25, hz(m), hz(m), .05, .2); tone(t + .045, P25, hz(m + 7), hz(m + 7), .15, .18, { wet: .15 }); },
    kill(t, o) { const c = [0, 4, 7, 12], n = Math.min(8, o.n || 1); c.slice(0, 2 + Math.min(2, n)).forEach((q, i) => tone(t + i * .042, P12, hz(62 + n * 2 + q), hz(62 + n * 2 + q), .14 + i * .03, .22, { wet: .2 })); for (let i = 0; i < 3; i++) tone(t + R() * .08, 'square', 500 + R() * 900, 180, .05, .035); },
    ates(t, o) { tone(t, 'triangle', 190, 70, .13, .3, { pan: o.pan }); hiss(t, 'bandpass', 1100, 420, .08, .16, { pan: o.pan }); },
    tink(t, o) { for (const [f, v] of [[1870, .12], [2793, .09], [4210, .07], [5630, .04]]) tone(t, 'sine', f * (.98 + R() * .04), f * .985, .34, v, { wet: .3, pan: o.pan }); hiss(t, 'highpass', 6000, 5000, .02, .2); },
    hurt(t) { tone(t, 'sawtooth', 170, 48, .32, .4, { to: sat }); hiss(t, 'bandpass', 900, 200, .24, .45, { to: sat }); for (const u of [.1, .24]) tone(t + u, P25, 740, 700, .09, .1); },
    can(t) { [72, 76, 79, 84].forEach((m, i) => tone(t + i * .06, 'triangle', hz(m), hz(m), .2, .2, { wet: .3 })); },
    hava(t) { tone(t, 'sine', 1500, 2700, .16, .28, { wet: .4 }); tone(t + .05, P12, 2100, 3100, .12, .06); },
    rage(t) { hiss(t, 'bandpass', 300, 6500, .5, .4, { q: 1.6, a: .3 }); tone(t, 'sawtooth', 110, 440, .5, .22, { a: .2, to: sat }); [50, 57, 62, 69].forEach((m, i) => { tone(t + .42, 'sawtooth', hz(m), hz(m), .95, .15, { to: sat, det: i * 5 - 8, wet: .3 }); }); tone(t + .42, 'sine', 140, 32, .55, .8, { to: sat }); },
    boss(t) { for (const u of [0, .62]) for (const [m, d] of [[38, -9], [38, 9], [45, 0], [50, 4]]) tone(t + u, 'sawtooth', hz(m) * .97, hz(m), u ? 1.15 : .46, .17, { a: .06, g: .1, det: d, to: sat, wet: .4 }); },
    bosshit(t, o) { tone(t, 'square', 330, 110, .12, .17, { pan: o.pan }); for (const f of [610, 1130, 1710]) tone(t, 'sine', f, f * .97, .28, .1, { wet: .3, pan: o.pan }); },
    kart(t) { [67, 71, 74, 79, 83].forEach((m, i) => tone(t + i * .05, P25, hz(m), hz(m), .22, .18, { wet: .35 })); },
    sec(t) { tone(t, 'triangle', 520, 1040, .08, .25); tone(t + .07, P25, 1560, 1560, .16, .1, { wet: .3 }); },
    tik(t) { tone(t, 'triangle', 640, 430, .05, .2); hiss(t, 'highpass', 4000, 3000, .015, .1); },
    olum(t) { [57, 53, 50, 45, 38].forEach((m, i) => tone(t + i * .15, P25, hz(m), hz(m) * .97, .38, .15, { wet: .4 })); hiss(t, 'lowpass', 1400, 60, 1.3, .5, { b: brown, wet: .3 }); },
  };
  // --- sürekli sesler: motor ve fırtına ---
  const eg = node('Gain', { gain: 0 }), ef = node('BiquadFilter', { type: 'lowpass', frequency: 260, Q: 2 }), e1 = node('Oscillator', { type: 'sawtooth', frequency: 42 }), e2 = node('Oscillator', { type: 'square', frequency: 21.3 }), el = node('Oscillator', { type: 'sine', frequency: 11 }), elg = node('Gain', { gain: .25 }), eam = node('Gain', { gain: .75 });
  e1.connect(ef); e2.connect(ef); el.connect(elg).connect(eam.gain); ef.connect(eam).connect(eg).connect(fx); e1.start(); e2.start(); el.start();
  const wg = node('Gain', { gain: 0 }), wf = node('BiquadFilter', { type: 'bandpass', frequency: 420, Q: .8 }), wl = node('Oscillator', { type: 'sine', frequency: .37 }), wlg = node('Gain', { gain: 190 }), wn = ac.createBufferSource(); wn.buffer = brown; wn.loop = true; wl.connect(wlg).connect(wf.frequency); wn.connect(wf).connect(wg).connect(fx); wn.start(); wl.start();
  // --- müzik: bölgeye göre makam, tehlikeye göre katman ---
  const SONG = [
    { bpm: 116, root: 50, sc: [0, 2, 3, 5, 7, 9, 10], ch: [0, 6, 3, 4], mel: [[4, 3], [6, 1], [7, 4], [6, 2], [4, 2], [3, 4], [2, 3], [3, 1], [4, 6], [2, 2], [1, 4]], arp: P25 },   // orman, dorian
    { bpm: 112, root: 52, sc: [0, 1, 4, 5, 7, 8, 10], ch: [0, 1, 0, 6], mel: [[4, 2], [5, 1], [4, 1], [3, 2], [2, 2], [1, 3], [2, 1], [0, 4], [2, 2], [3, 2], [4, 4], [3, 1], [2, 1], [1, 2], [0, 4]], arp: P12 }, // çöl, hicaz
    { bpm: 108, root: 45, sc: [0, 2, 3, 5, 7, 8, 10], ch: [0, 5, 2, 6], mel: [[7, 4], [6, 2], [4, 2], [9, 6], [8, 2], [7, 4], [4, 4], [6, 2], [5, 2], [4, 4]], arp: 'triangle', bell: 1 },     // buzul
    { bpm: 126, root: 48, sc: [0, 2, 3, 5, 7, 8, 11], ch: [0, 0, 5, 4], mel: [[0, 2], [2, 2], [4, 2], [5, 1], [4, 1], [7, 4], [6, 2], [4, 2], [5, 3], [4, 1], [2, 4], [6, 4], [7, 4]], arp: P25 },      // volkan, armonik minör
  ];
  for (const s of SONG) { s.line = Array(32).fill(null); let q = 0; for (const [d, l] of s.mel) { if (q >= 32) break; s.line[q] = [d, l]; q += l; } }
  const M = { step: 0, next: 0, song: 0, lv: 0, on: true, rage: false };
  const deg = (s, d, o = 0) => s.root + o * 12 + s.sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  function bar16(t) {
    const s = SONG[M.song], n = M.step % 64, q = n % 16, c = s.ch[n >> 4], L = M.rage ? 3 : M.lv, st = 60 / s.bpm / 4, big = M.step % 128 >= 64;
    if (q === 0) for (const [i, d] of [0, 2, 4].entries()) for (const z of [-7, 7]) tone(t, 'sawtooth', hz(deg(s, c + d)), hz(deg(s, c + d)), st * 15, .062, { a: st * 3, det: z, to: padF, wet: .3 });
    if (L < 1 ? q % 4 === 0 : (q % 2 === 0 || L > 1)) { const a = [0, 2, 4, 7, 4, 2, 9, 7][(L > 1 ? q : q >> 1) % 8]; tone(t, s.arp, hz(deg(s, c + a, 1)), hz(deg(s, c + a, 1)), s.bell ? .42 : .12, s.bell ? .19 : .1, { to: mus, wet: .22, pan: q % 4 < 2 ? -.35 : .35 }); }
    if (L >= 1) {
      if ([0, 3, 6, 8, 11, 14].includes(q)) { const m = deg(s, c, -1) + (q === 14 ? 12 : 0); tone(t, 'triangle', hz(m), hz(m), st * 1.7, .34, { to: mus }); tone(t, P25, hz(m), hz(m), st * 1.1, .06, { to: mus }); }
      if (q % 8 === 0 || (L > 1 && q === 10) || (L > 2 && q % 4 === 0)) { tone(t, 'sine', 150, 40, .16, .42, { to: mus }); hiss(t, 'highpass', 3000, 2000, .01, .1, { to: mus }); }
      if (q % 8 === 4) { hiss(t, 'bandpass', 1900, 1100, .13, .3, { to: mus, wet: .12 }); tone(t, 'triangle', 220, 130, .08, .16, { to: mus }); }
      if (q % 2 === 0 || L > 1) hiss(t, 'highpass', 8000, 7500, q % 4 === 2 ? .07 : .025, q % 4 === 2 ? .085 : .05, { to: mus });
      const m = s.line[M.step % 32]; if (m && (L > 1 || big)) { const o = M.rage ? 2 : 1; tone(t, L > 1 ? P25 : 'triangle', hz(deg(s, m[0], o)), hz(deg(s, m[0], o)), st * m[1] * .95, L > 1 ? .15 : .22, { to: mus, a: .008, wet: .28 }); if (L > 2) tone(t, P12, hz(deg(s, m[0] + 2, o)), hz(deg(s, m[0] + 2, o)), st * m[1] * .9, .08, { to: mus }); }
      if (L > 1 && M.step % 64 > 59) hiss(t, 'bandpass', 900 + q * 90, 500, .08, .24, { to: mus });
    }
    return st;
  }
  const padF = node('BiquadFilter', { type: 'lowpass', frequency: 1100, Q: .5 }); padF.connect(mus);
  const lastT = {};
  return {
    out, M, SFX,
    play(name, o = {}, t = ac.currentTime + .002) { const gap = { boom: .045, civata: .035, ates: .06, cok: .35, kill: .05 }[name] || .02; if (t - (lastT[name] ?? -1) < gap) return; lastT[name] = t; SFX[name]?.(t, o); },
    pump(until) { if (!M.on) { M.next = 0; return; } if (M.next < ac.currentTime - .2) M.next = ac.currentTime + .05; while (M.next < until) M.next += bar16(M.next, M.step++) / 1; },
    state(o) { const t = ac.currentTime, set = (p, v, k = .12) => p.setTargetAtTime(v, t, k); if (o.song !== M.song && M.step % 16 === 0) M.song = o.song; M.lv = o.lv; M.rage = o.rage; set(eg.gain, o.eng ? .085 : 0); const f = 34 + (o.v || 0) * 1.35; set(e1.frequency, f); set(e2.frequency, f / 2 + .3); set(el.frequency, 7 + (o.v || 0) * .35); set(ef.frequency, 190 + (o.v || 0) * 13 + (o.air ? 260 : 0)); set(wg.gain, (o.storm || 0) ** 1.6 * 1.5, .25); set(world.frequency, o.slow ? 900 : 18000, o.slow ? .05 : .09); set(mus.gain, o.mus ? .42 : 0, .1); set(out.gain, o.mute ? 0 : .9, .03); },
  };
}
