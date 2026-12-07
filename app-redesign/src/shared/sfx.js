/* Sound and haptics, all made here with Web Audio (no files, no licences): every moment has its own sound, built for
   what it shows. A twinkling star, an arrow thudding into a target, a bell that rings, water that splashes, a can that
   pours. Buttons only "tok" when nothing more specific plays. The Leverage sting (da-da-da-DAAA) opens the app and comes
   back, bigger, for level ups and the trophy. Music is a soft generative ambient bed, never loud, mutable anywhere. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const fx = document.documentElement.dataset.roadfx || '';
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lw = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let muted = ls('lev-mute', '0') === '1', vol = +ls('lev-sfxv', .7), mvol = +ls('lev-musv', .3);
  let ac = null, out = null, mbus = null, verb = null;

  // ---------- the graph: sounds -> out (dry) + a little room; music -> its own quiet bus, wetter ----------
  function impulse(a, sec, decay) {
    const n = Math.floor(a.sampleRate * sec), b = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  const ctx = () => {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = .01; comp.connect(ac.destination);
      verb = ac.createConvolver(); verb.buffer = impulse(ac, 2.6, 3); const vg = ac.createGain(); vg.gain.value = .9; verb.connect(vg); vg.connect(comp);
      out = ac.createGain(); out.gain.value = muted ? 0 : vol; const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 6200; soft.Q.value = .5; const trim = ac.createGain(); trim.gain.value = .75; out.connect(soft); soft.connect(trim); trim.connect(comp);
      const send = ac.createGain(); send.gain.value = .16; out.connect(send); send.connect(verb);
      mbus = ac.createGain(); mbus.gain.value = muted ? 0 : mvol * .5; const mdry = ac.createGain(); mdry.gain.value = .55; mbus.connect(mdry); mdry.connect(comp);
      const msend = ac.createGain(); msend.gain.value = .7; mbus.connect(msend); msend.connect(verb);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  };
  const apply = () => { if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(muted ? 0 : vol, t, .05); mbus.gain.setTargetAtTime(muted ? 0 : mvol * .5, t, .3); };

  // ---------- voices ----------
  function env(g, t, peak, att, dec) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + att + dec); }
  function tone(f, d, { type = 'sine', vol: v = .3, at = 0, to = 0, glide = 0, att = .009, bus = null, lp = 0, vib = 0 } = {}) {
    const a = ac; if (!a) return; const t = a.currentTime + at;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + (glide || d));
    if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib; lg.gain.value = f * .02; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + att + d + .05); }
    env(g, t, v, att, d); let n = o;
    if (lp) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(g); g.connect(bus || out); o.start(t); o.stop(t + att + d + .05);
  }
  let nbuf = null;
  function noise(d, { vol: v = .2, at = 0, f = 1200, to = 0, q = 1, type = 'bandpass', att = .006, bus = null } = {}) {
    const a = ac; if (!a) return; const t = a.currentTime + at;
    if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const c = nbuf.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = nbuf; s.loop = true;
    fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d); fl.Q.value = q;
    env(g, t, v, att, d); s.connect(fl); fl.connect(g); g.connect(bus || out); s.start(t, Math.random()); s.stop(t + att + d + .05);
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // a water drop: a sine whose pitch flies up as the cavity collapses (the real physics of a "bloop")
  const drop = (f = 600, at = 0, v = .3) => { tone(f, .07, { vol: v, to: f * R(2.2, 3), glide: .05, at }); };
  // a bell: inharmonic partials, each fading at its own rate
  const bell = (f, at = 0, v = .2, len = 1.6) => [[.5, .5], [1, 1], [1.19, .4], [1.56, .3], [2, .25], [2.51, .15], [3.01, .1], [4.17, .06]]
    .forEach(([r, a], i) => tone(f * r, len / (1 + i * .35), { vol: v * a, at, att: .002 }));
  // an airy voice that floats across the stereo field into a long space: slow in, slow out
  function airy(f, at = 0, d = 2, pan = 0, v = .05) {
    const a = ac; if (!a) return; const t = a.currentTime + at, g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null, wet = a.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    [[1, 'sine', 0], [2.001, 'sine', .25], [1.003, 'triangle', .4]].forEach(([r, ty, lv], k) => { const o = a.createOscillator(), og = a.createGain(); o.type = ty; o.frequency.value = f * r; og.gain.value = k ? lv : 1; o.connect(og); og.connect(g); o.start(t); o.stop(t + d + .1); });
    let n = g; if (p) { p.pan.setValueAtTime(pan, t); p.pan.linearRampToValueAtTime(-pan * .8, t + d); g.connect(p); n = p; }
    n.connect(out); wet.gain.value = 1.2; n.connect(wet); wet.connect(verb);
  }
  // brass: three detuned saws through a filter that opens, "bwaaa"
  function brass(f, d, at = 0, v = .12) {
    const a = ac; if (!a) return; const t = a.currentTime + at, fl = a.createBiquadFilter(), g = a.createGain();
    fl.type = 'lowpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(300, t); fl.frequency.linearRampToValueAtTime(3200, t + .06); fl.frequency.exponentialRampToValueAtTime(1100, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.setValueAtTime(v * .85, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d + .25);
    [-7, 0, 6].forEach(c => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(fl); o.start(t); o.stop(t + d + .3); });
    fl.connect(g); g.connect(out);
  }
  const timpani = (f = 90, at = 0, v = .55) => { tone(f * 1.6, .5, { vol: v, to: f, glide: .08, at }); noise(.12, { vol: v * .4, f: 350, q: .7, at, type: 'lowpass' }); };
  const coin = (at = 0, v = .1) => { tone(R(1950, 2050), .09, { type: 'square', vol: v * .6, at, lp: 6000 }); tone(2637, .5, { vol: v, at: at + .06 }); tone(3951, .35, { vol: v * .5, at: at + .06 }); };
  const sparkle = (at = 0, n = 7, v = .08) => { const P = [84, 86, 88, 91, 93, 96, 98, 100]; for (let i = 0; i < n; i++) bell(hz(P[(Math.random() * P.length) | 0]), at + i * R(.04, .08), v, .6); };
  const thud = (at = 0, v = .5) => { tone(120, .25, { vol: v, to: 42, glide: .18, at }); noise(.06, { vol: v * .5, f: 500, at, type: 'lowpass' }); };
  const whoosh = (at = 0, v = .12, up = true) => noise(.35, { vol: v, f: up ? 400 : 3500, to: up ? 4200 : 300, q: 1.2, at, att: .12 });
  // the Leverage sting: da-da-da-DAAA
  const sting = (big = false) => {
    timpani(98, 0); brass(hz(55), .12, .02); brass(hz(60), .12, .16); brass(hz(64), .12, .3);
    brass(hz(67), big ? 1.1 : .75, .44, .14); brass(hz(60), big ? 1.1 : .75, .44, .08); timpani(65, .44, .6);
    bell(hz(91), .46, .1, 1.8); sparkle(.6, big ? 12 : 6, .06); if (big) { coin(.9); coin(1.05); coin(1.2); }
  };

  const S = {
    // ui
    tok: () => { tone(R(620, 700), .05, { type: 'triangle', vol: .22, to: 420, glide: .04 }); noise(.018, { vol: .16, f: 2400, q: 3 }); tone(160, .06, { vol: .18, to: 90 }); },
    soft: () => tone(520, .05, { type: 'triangle', vol: .1, to: 380 }),
    tick: () => noise(.012, { vol: .035, f: R(3800, 4600), q: 8 }),
    page: () => whoosh(0, .07),
    reveal: () => { tone(R(780, 880), .18, { type: 'sine', vol: .08 }); noise(.15, { vol: .03, f: 5000, type: 'highpass' }); },
    back: () => whoosh(0, .06, false),
    // brand
    sting: () => sting(false),
    // the loading screen: light. Air rising, soft glints as each line of the mark draws, a warm swell as the name lands
    intro: () => {
      noise(2.2, { vol: .035, f: 600, to: 3800, q: .8, att: 1.6 });
      [79, 84, 86, 91, 88].forEach((n, i) => airy(hz(n), .2 + i * .26, 1.6, (i % 2 ? .5 : -.5), .045));
      [60, 67, 72, 76].forEach((n, i) => airy(hz(n), 1.7 + i * .04, 3, (i - 1.5) * .3, .035));
      sparkle(2, 6, .03);
    },
    // the loading scene, one beat at a time
    spAir: () => { noise(1.4, { vol: .025, f: 500, to: 2400, q: .7, att: .9 }); airy(hz(67), .1, 1.6, -.4, .03); },
    spFall: () => { tone(1500, .5, { vol: .05, to: 520, glide: .5, vib: 6 }); noise(.5, { vol: .04, f: 2800, to: 700, q: 1.4, att: .3 }); },
    spLand: () => { thud(0, .45); tone(180, .28, { type: 'triangle', vol: .12, to: 95, glide: .2, vib: 14 }); },
    spLaunch: () => { tone(380, .55, { vol: .07, to: 1500, glide: .45 }); whoosh(0, .08, true); },
    spPlant: () => { thud(0, .3); noise(.18, { vol: .06, f: 700, q: .6, at: .01, type: 'lowpass' }); },
    spSprout: () => { tone(hz(72), .18, { vol: .09, to: hz(79), glide: .1 }); bell(hz(84), .12, .05, .6); },
    spGrow: () => { [67, 71, 74, 79, 83].forEach((n, i) => bell(hz(n), i * .07, .05, .9)); sparkle(.35, 5, .03); },
    // the signature: short, simple, the same every launch. Three rising plucks and a bright bell
    // the signature, in the spirit of a big mobile-game studio logo: a rolling build, one bold bright hit, a cymbal bloom
    spSig: () => {
      for (let i = 0; i < 9; i++) { const a = .5 * (1 - Math.pow(1 - i / 9, 1.6)); tone(150 + i * 4, .12, { vol: .05 + i * .02, to: 90, glide: .1, at: a }); noise(.05, { vol: .03 + i * .01, f: 900, q: .8, at: a, type: 'lowpass' }); }
      timpani(98, .55, .55); [55, 59, 62, 67].forEach((n, i) => brass(hz(n), .7, .55, i === 3 ? .1 : .075));
      noise(1.6, { vol: .06, f: 6000, q: .4, type: 'highpass', at: .55, att: .03 });
      bell(hz(91), .6, .09, 2); sparkle(.75, 7, .045); airy(hz(67), .6, 2.6, .4, .03); airy(hz(74), .62, 2.6, -.4, .025);
    },
    // the speaker: sound coming on is a little rising blip; dragging a volume slider ticks, higher and louder as it goes up
    soundOn: () => { tone(520, .09, { vol: .12, to: 780, glide: .06 }); tone(1040, .16, { vol: .08, at: .08, to: 1320, glide: .08 }); },
    volTick: () => { tone(380 + vol * 900, .05, { type: 'triangle', vol: .05 + vol * .1 }); },
    musTick: () => { tone(hz(60 + Math.round(mvol * 24)), .18, { vol: .1, bus: mbus, att: .01 }); },
    // onboarding art
    // the star: barely there. A whole-tone shimmer drifting left and right, a thread of wind, a low hum underneath
    twinkle: () => { [86, 90, 94, 98, 92].forEach((n, i) => airy(hz(n), i * .42, 2.4, i % 2 ? .7 : -.7, .03)); noise(3, { vol: .018, f: 5200, q: .5, type: 'highpass', att: 1.4 }); airy(hz(50), 0, 3.2, 0, .03); },
    bullseye: () => { noise(.22, { vol: .1, f: 5000, to: 900, q: 2, att: .15 }); thud(.24, .55); noise(.04, { vol: .3, f: 1800, q: 1.5, at: .24 });
      tone(190, .5, { type: 'triangle', vol: .16, at: .25, vib: 22 }); tone(380, .35, { type: 'sine', vol: .05, at: .25, vib: 22 }); },
    bellring: () => { bell(hz(81), 0, .16, 2); bell(hz(81), .38, .13, 2); bell(hz(81), .76, .1, 2.2); },
    lever: () => { for (let i = 0; i < 6; i++) tone(R(90, 130), .05, { type: 'sawtooth', vol: .05, at: i * .055, lp: 900 }); thud(.4, .35); tone(320, .15, { type: 'triangle', vol: .1, at: .4 }); },
    party: () => { tone(330, .5, { type: 'sawtooth', vol: .06, to: 520, glide: .25, vib: 9, lp: 2200 }); tone(331, .5, { type: 'square', vol: .03, to: 522, glide: .25, lp: 1600 }); noise(.08, { vol: .25, f: 2500, q: .7, at: .55 }); sparkle(.6, 6, .06); },
    crunch: () => { for (let i = 0; i < 4; i++) noise(R(.03, .06), { vol: R(.12, .2), f: R(1400, 3200), q: 1.4, at: i * R(.05, .08) }); },
    seed: () => { thud(0, .25); noise(.2, { vol: .05, f: 900, q: .6, at: .02 }); },
    swoosh: () => { whoosh(0, .14); tone(500, .25, { type: 'sine', vol: .08, to: 1400, at: .05 }); },
    stamp: () => { noise(.3, { vol: .08, f: 600, to: 3000, q: 1, att: .2 }); thud(.32, .6); noise(.05, { vol: .25, f: 1200, at: .32 }); coin(.45, .09); coin(.58, .07); },
    coin: () => coin(0, .12),
    // water
    pour: () => { noise(1.1, { vol: .09, f: 1600, to: 900, q: .9, att: .12 }); noise(1.1, { vol: .05, f: 4200, to: 2600, q: 2, att: .1 }); for (let i = 0; i < 14; i++) drop(R(500, 1400), .15 + i * R(.05, .08), R(.06, .12)); },
    sprouted: () => { tone(hz(60), .6, { type: 'triangle', vol: .15, to: hz(72), glide: .3 }); sparkle(.25, 10, .08); coin(.5); },
    ripple: () => { drop(R(380, 520), 0, .2); drop(R(700, 950), .05, .08); },
    splash: () => { noise(.35, { vol: .2, f: 2400, q: .5, type: 'highpass', att: .004 }); noise(.18, { vol: .14, f: 700, q: .8 }); tone(140, .14, { vol: .22, to: 70 });
      for (let i = 0; i < 7; i++) drop(R(600, 1600), .06 + i * R(.03, .06), R(.06, .14)); },
    day: () => fx === 'ground' ? (tone(300, .12, { type: 'triangle', vol: .2, to: 520 }), noise(.08, { vol: .05, f: 2500 })) : S.splash(),
    // road
    start: () => { brass(hz(60), .1, 0); brass(hz(67), .4, .1, .13); sparkle(.2, 6, .06); },
    land: () => { thud(0, .35); },
    step: () => noise(.035, { vol: .05, f: fx === 'ground' ? 700 : 1500, q: 2 }),
    ding: () => bell(hz(88), 0, .14, 1.2),
    yes: () => { brass(hz(67), .1, 0, .1); brass(hz(72), .35, .1, .12); coin(.18); drop(900, .2, .12); },
    no: () => { tone(hz(55), .3, { type: 'triangle', vol: .16, to: hz(50), glide: .25 }); tone(hz(51), .35, { type: 'sine', vol: .1, at: .12 }); },
    next: () => S.reveal(),
    ack: () => { bell(hz(84), 0, .1, 1); brass(hz(72), .3, .05, .09); },
    sheet: () => whoosh(0, .06),
    // celebrations
    levelup: () => { sting(true); for (let i = 0; i < 10; i++) drop(R(500, 1300), 1.2 + i * .07, .08); },
    trophy: () => { timpani(110, 0); timpani(110, .14); sting(true); sparkle(1.4, 14, .07); },
    cheer: () => { brass(hz(67), .12, 0); brass(hz(72), .12, .13); brass(hz(76), .5, .26, .13); sparkle(.4, 8, .06); },
    fire: () => noise(.9, { vol: .1, f: 380, q: .5, att: .15 }),
    // the gift: it shakes (rattles), the lid pops, a reveal chord and sparkles
    gift: () => { for (let i = 0; i < 5; i++) { noise(.05, { vol: .14, f: R(900, 1500), q: 2, at: i * .09 }); tone(R(180, 240), .06, { type: 'triangle', vol: .1, at: i * .09 }); }
      noise(.12, { vol: .2, f: 2600, q: .8, at: .55 }); tone(300, .1, { vol: .25, to: 900, at: .55 }); brass(hz(60), .5, .62, .1); brass(hz(64), .5, .62, .08); brass(hz(67), .9, .62, .1); bell(hz(91), .65, .12, 1.6); sparkle(.7, 12, .07); coin(1); },
    claim: () => { whoosh(0, .1, false); thud(.32, .35); coin(.36, .1); },
    // releasing a pledge: a gem's cold shimmer, then coins slipping away down the scale
    release: () => { bell(hz(76), 0, .08, 1.6); bell(hz(83), .12, .06, 1.6); tone(hz(64), 1.2, { vol: .05, at: .1, vib: 5 }); },
    coinsOut: () => { for (let i = 0; i < 9; i++) coin(i * .07, .07 * (1 - i / 12)); tone(hz(67), .8, { type: 'triangle', vol: .08, to: hz(55), glide: .7, at: .1 }); },
    // the letter: paper slides out, the wax seal pops, a cheer
    letter: () => { noise(.45, { vol: .06, f: 3000, q: .6, att: .2 }); noise(.04, { vol: .25, f: 1500, at: .5 }); tone(220, .12, { vol: .2, to: 110, at: .5 }); S.cheer && setTimeout(() => S.cheer(), 650); sparkle(.7, 8, .06); },
    streak: () => { noise(.5, { vol: .14, f: 300, to: 2200, q: .8, att: .2 }); for (let i = 0; i < 10; i++) noise(.02, { vol: R(.05, .12), f: R(1500, 4000), q: 3, at: .3 + i * R(.05, .12) }); bell(hz(84), .5, .08, 1); brass(hz(67), .5, .55, .08); },
    kintsugi: () => { for (let i = 0; i < 5; i++) bell(hz([79, 83, 86, 91, 95][i]), i * .1, .07, 1.6); tone(hz(55), 1.6, { vol: .05, at: .2, vib: 4 }); },
    toast: () => tone(R(880, 990), .12, { vol: .05, to: 1200, glide: .08 }),
    popin: () => { tone(400, .09, { vol: .18, to: 900, glide: .06 }); noise(.02, { vol: .1, f: 3000 }); },
    critter: () => tone(R(1800, 2400), .05, { vol: .04, to: 2600 })
  };
  // haptics where the device has them (Android; iOS Safari has none)
  const HAP = { tok: 8, soft: 5, splash: [12, 40, 8], ripple: 6, bullseye: [0, 240, 30], stamp: [0, 320, 40], yes: [10, 60, 20], no: 30, levelup: [20, 60, 20, 60, 40], trophy: [30, 80, 30, 80, 60], sprouted: [15, 50, 15], pour: [6, 80, 6, 80, 6], coin: 6, sting: [0, 440, 50] };

  let lastSound = 0, pendTok = 0;
  const play = n => {
    if (!S[n] || !ctx() || muted) return; lastSound = performance.now();
    if (n !== 'tok' && pendTok) { clearTimeout(pendTok); pendTok = 0; }
    try { S[n](); } catch (e) {}
    if (HAP[n] && navigator.vibrate && vol > 0) try { navigator.vibrate(HAP[n]); } catch (e) {}
  };
  window.SFX = play;
  window.SFX.mute = m => { muted = !!m; lw('lev-mute', muted ? '1' : '0'); apply(); music(); paintMute(); };
  window.SFX.vol = v => { vol = Math.max(0, Math.min(1, +v)); lw('lev-sfxv', vol); apply(); };
  window.SFX.music = v => { mvol = Math.max(0, Math.min(1, +v)); lw('lev-musv', mvol); apply(); music(); };
  window.SFX.state = () => ({ muted, vol, mvol });
  window.SFX.ready = () => { const a = ctx(); return !!a && a.state === 'running'; };
  window.SFX.unlock = () => { const a = ctx(); if (a && a.state !== 'running') a.resume().catch(() => {}); };
  window.SFX._check = () => { ctx(); const bad = []; Object.keys(S).forEach(k => { try { S[k](); } catch (e) { bad.push(k + ': ' + e.message); } }); return { n: Object.keys(S).length, bad }; };
  // a plain button press: a "tok", unless the tap sets off a sound of its own within a moment
  const tok = () => { if (pendTok) clearTimeout(pendTok); const t0 = performance.now(); pendTok = setTimeout(() => { pendTok = 0; if (lastSound < t0) play('tok'); }, 45); };

  // ---------- music: a slow ambient bed (soft pads, a kalimba now and then, a far-off drip on the water road) ----------
  // an adventurous loop, one chord a bar: Am9, Fmaj7#11 (the lift), Cadd9, G6, F, G, Em7, Asus2
  const CH = [[45, 52, 57, 59, 60], [41, 48, 52, 57, 59], [48, 55, 60, 62, 64], [43, 50, 55, 59, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62], [40, 47, 55, 59, 62], [45, 52, 57, 59, 64]];
  const PENT = [69, 72, 74, 76, 79, 81, 84, 86];
  let mOn = false, mTimer = 0, nextChord = 0, ci = 0, nextStep = 0, step = 0;
  const BEAT = 60 / 116, EIGHTH = BEAT / 2, BAR = BEAT * 4, CHLEN = BAR;
  function pad(notes, t0, len) {
    notes.forEach((n, i) => [-5, 5].forEach(dt => {
      const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = hz(n); o.detune.value = dt;
      fl.type = 'lowpass'; fl.frequency.value = 850; const pk = (i ? .04 : .07);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(pk, t0 + 1.6); g.gain.setValueAtTime(pk, t0 + len - .3); g.gain.linearRampToValueAtTime(0, t0 + len + 1.8);
      o.connect(fl); fl.connect(g); g.connect(mbus); o.start(t0); o.stop(t0 + len + 2);
    }));
  }
  // a soft plucked voice for the pulse: rounded attack, filtered, quick fade
  function pluck(n, t0, v, dec = .32, f = 1700) {
    const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz(n);
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(f, t0); fl.frequency.exponentialRampToValueAtTime(500, t0 + dec);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + .012 + dec);
    o.connect(fl); fl.connect(g); g.connect(mbus); o.start(t0); o.stop(t0 + dec + .05);
  }
  function kalimba(n, t0, v = .1) { const at = t0 - ac.currentTime; tone(hz(n), 1.3, { vol: v, at, bus: mbus, att: .01 }); tone(hz(n) * 3.01, .2, { vol: v * .12, at, bus: mbus, att: .01 }); }
  const ARP = [0, 2, 4, 1, 3, 2, 4, 3];
  function sched() {
    if (!ac) return; const now = ac.currentTime;
    if (now + .5 > nextChord) { const t0 = Math.max(nextChord, now + .05); pad(CH[ci % 4], t0, CHLEN); nextChord = t0 + CHLEN; nextStep = Math.max(nextStep, t0); step = 0; ci++; }
    const chord = CH[(ci + CH.length - 1) % CH.length];
    while (nextStep < now + .4) {
      const t0 = Math.max(nextStep, now + .02), s16 = step % 16, swing = (step % 2) ? EIGHTH * .08 : 0;
      // the pulse: chord tones an octave up, eighth notes, a little swing and a little give in the touch
      pluck(chord[ARP[step % 8]] + 12, t0 + swing, (step % 4 === 0 ? .045 : .03) * R(.8, 1.1));
      // a round, soft low note on beats one and three
      // the low end walks: root on one, again on the and of two, the fifth on four; a soft round thump under one and three
      const s8 = step % 8;
      if (s8 === 0 || s8 === 3) pluck(chord[0] - 12, t0, .06, .45, 420); else if (s8 === 6) pluck(chord[1] - 12, t0, .045, .35, 420);
      if (s8 === 0 || s8 === 4) tone(110, .16, { vol: .07, to: 48, glide: .12, at: t0 - now, bus: mbus, att: .004 });
      // a whisper of a shaker on the off-beats, so it moves
      if (step % 2 === 1) noise(.04, { vol: step % 4 === 3 ? .018 : .01, f: 7000, q: .7, type: 'highpass', at: t0 - now + swing, bus: mbus, att: .003 });
      // the first chord of every loop gets a far horn swell, the call to go somewhere
      if (step === 0 && ci % 8 === 1) airy(hz(chord[2] + 12), t0 - now, 3.2, .4, .025);
      // the kalimba answers now and then, on the grid
      // the kalimba plays little rising runs now and then, on the grid
      if (step % 2 === 0 && Math.random() < .2) { const k = (Math.random() * (PENT.length - 2)) | 0; kalimba(PENT[k], t0 + .01, .09); if (Math.random() < .4) { kalimba(PENT[k + 1], t0 + EIGHTH, .07); kalimba(PENT[k + 2], t0 + EIGHTH * 2, .06); } }
      if (fx === 'spatial' && step % 16 === 6 && Math.random() < .25) tone(R(900, 1300), .07, { vol: .03, to: 2400, glide: .05, at: t0 - now + .1, bus: mbus });
      step++; nextStep += EIGHTH;
    }
  }
  function music() {
    const want = !muted && mvol > 0 && !!ac && ac.state === 'running' && !document.hidden;
    if (want && !mOn) { mOn = true; nextChord = ac.currentTime + .1; nextStep = ac.currentTime + .1; step = 0; mTimer = setInterval(sched, 100); }
    if (!want && mOn) { mOn = false; clearInterval(mTimer); }
  }
  document.addEventListener('visibilitychange', music);

  // ---------- the sting: on load if the browser lets us, else on the first tap of the splash ----------
  let stung = false;
  const splash = scr.querySelector('[data-splash]');
  const tryStart = first => {
    const a = ctx(); if (!a) return;
    const go = () => { music(); };
    if (a.state === 'running') go(); else if (first) a.resume().then(go).catch(() => {});
  };
  setTimeout(() => { try { tryStart(false); } catch (e) {} }, 300);
  scr.addEventListener('pointerdown', () => tryStart(true), { capture: true, passive: true });

  // ---------- a small mute button through the onboarding ----------
  const SPK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
  const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'snd-mute'; mb.dataset.sndMute = '';
  function paintMute() { mb.innerHTML = SPK + (muted ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>'); mb.setAttribute('aria-label', muted ? 'Sound off. Tap to turn on' : 'Sound on. Tap to mute'); mb.classList.toggle('off', muted); }
  paintMute(); scr.appendChild(mb);
  mb.addEventListener('click', e => { e.stopPropagation(); ctx(); SFX.mute(!muted); if (!muted) play('soundOn'); });
  const onbShown = () => { const o = scr.querySelector('[data-onb]'); return !!(o && !o.hidden && o.offsetParent !== null); };
  setInterval(() => mb.classList.toggle('on', onbShown()), 400);

  // ---------- taps: the specific sound wins; a bare button only "toks" ----------
  scr.addEventListener('click', e => {
    const T = e.target; if (!T.closest || T.closest('[data-snd-mute]')) return;
    const t = T.closest('button,[role="button"],a,.pnode,[data-dl],label');
    if (T.closest('.pp-map') && !t) return play('ripple');                       // the water itself
    if (!t) { if (T.closest('.warn-sheet.ns-tapwait,[data-ob="pledge"]')) play('reveal'); return; }
    if (t.matches('.pnode.start')) return play('start');
    if (t.matches('[data-dl]')) return play('ding');
    if (t.matches('.pnode.day')) return t.dataset.splashed ? undefined : play('day');
    if (t.matches('.pnode')) return play('soft');
    if (t.matches('[data-pp="yes"],[data-also-a="yes"]')) return play('yes');
    if (t.matches('[data-pp="no"],[data-also-a="no"]')) return play('no');
    if (t.matches('[data-coin]')) return play('coin');
    if (t.matches('[data-ob-shareicon],[data-ob-next="share"]')) return play('swoosh');
    if (t.matches('[data-sprout]')) return;                                      // the watering plays its own pour
    if (t.matches('[data-wsg]')) return play('soft');
    if (t.matches('[data-ws-ok]')) return play(/Acknowledge/.test(t.textContent) ? 'ack' : 'next');
    if (t.matches('.ob-back,[data-mo-back],.pod-back')) return play('back');
    if (t.matches('.pod-go,[data-pod-nav]')) return play('page');
    tok();
  }, true);

  // ---------- things that appear: each onboarding page by its picture, celebrations, cards ----------
  const seen = new WeakSet(), marks = new Map();
  const ART = [[/art-star.*with-arms|with-arms.*art-star|art-bell/, 'bellring'], [/art-star/, 'twinkle'], [/art-target/, 'bullseye'], [/art-saw/, 'lever'], [/art-party/, 'party'], [/art-cookie/, 'crunch'], [/art-seed/, 'seed'], [/art-ios/, 'swoosh']];
  const watch = () => {
    scr.querySelectorAll('.ob-scr.on,.car-slide.on').forEach(el => {
      if (seen.has(el) || el.offsetParent === null) return; seen.add(el);
      const a = el.querySelector('[class^="art-"],[class*=" art-"]'), c = a ? a.className : '', hit = ART.find(([re]) => re.test(c));
      setTimeout(() => play(hit ? hit[1] : 'page'), 160);
    });
    scr.querySelectorAll('.ob-scr:not(.on),.car-slide:not(.on)').forEach(el => seen.delete(el));
    for (const [sel, n] of [['.lvlup.on', 'levelup'], ['.fin-sheet', 'trophy'], ['.cel:not([hidden])', 'letter'], ['.warn-sheet', 'sheet'], ['.streakfx.on', 'streak'], ['.pnode.won', 'cheer'],
      ['.reward.on:not(.pull)', 'gift'], ['.reward.pull', 'claim'], ['.release.on:not(.done)', 'release'], ['.release.done', 'coinsOut'], ['.kin-sheet', 'kintsugi'],
      ['[data-levels-sheet].on', 'sheet'], ['[data-today-sheet].on', 'sheet'], ['[data-stake-sheet].on', 'sheet'], ['.moment:not([hidden])', 'pour'], ['.toast.on,.toast.show', 'toast'], ['[data-name-card].in', 'popin'], ['.fin-cab,.cabinet.on', 'coin']]) {
      const now = new Set([...scr.querySelectorAll(sel)].filter(el => el.getClientRects().length));
      const was = marks.get(sel) || new Set(); now.forEach(el => { if (!was.has(el)) play(n); }); marks.set(sel, now);
    }
  };
  new MutationObserver(() => requestAnimationFrame(watch)).observe(scr, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });

  // footsteps while the stick man walks; a thump when he lands
  let wasWalking = false;
  setInterval(() => {
    const w = scr.querySelector('.pp-man.walking'); if (w && w.offsetParent) play('step');
    if (wasWalking && !w) play('land'); wasWalking = !!w;
  }, 260);
  if (fx === 'ground') setInterval(() => { const m = scr.querySelector('.pp-map'); if (m && m.offsetParent && Math.random() < .35) play('critter'); }, 2400);
})();
