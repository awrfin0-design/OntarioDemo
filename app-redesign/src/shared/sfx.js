/* Sound and haptics, all made here with Web Audio (no files, no licences). Everything is soft and natural: wind in
   leaves, far-off chimes, water. No horns. The road is a pond, so everything on it sounds like water, over a quiet
   lapping bed. Buttons only "tok" when nothing more specific plays. Music is a soft generative bed, mutable anywhere. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const fx = document.documentElement.dataset.roadfx || '';
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lw = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const ss = (k, d) => { try { const v = sessionStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  let muted = ss('lev-mute', '0') === '1', vol = +ls('lev-sfxv', .7), mvol = +ls('lev-musv', .3);
  let ac = null, out = null, mbus = null, verb = null, mlp = null, mduck = null;
  // the loading scene plays alone: only its own sounds, with the music filtering through underneath
  const inOnb = () => { const ob = scr.querySelector('[data-onb]'); if (!ob || ob.hidden) return false; const cs = getComputedStyle(ob); return cs.visibility !== 'hidden' && +cs.opacity > .5 && !(ob.classList.contains('as-sheet') && !ob.classList.contains('up')); };
  const inSplash = () => { const sp = scr.querySelector('[data-splash]'); return !!(sp && !sp.hidden && !sp.classList.contains('out')); };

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
      out = ac.createGain(); out.gain.value = muted ? 0 : vol; const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5000; soft.Q.value = .5; const trim = ac.createGain(); trim.gain.value = .6; out.connect(soft); soft.connect(trim); trim.connect(comp);
      const send = ac.createGain(); send.gain.value = .16; out.connect(send); send.connect(verb);
      mbus = ac.createGain(); mbus.gain.value = muted ? 0 : mvol * .5; mlp = ac.createBiquadFilter(); mlp.type = 'lowpass'; mlp.Q.value = .4; mduck = ac.createGain();
      const sp0 = inSplash(); mlp.frequency.value = sp0 ? 520 : 18000; mduck.gain.value = sp0 ? 0 : 1; mbus.connect(mlp); mlp.connect(mduck);
      const mdry = ac.createGain(); mdry.gain.value = .55; mduck.connect(mdry); mdry.connect(comp);
      const msend = ac.createGain(); msend.gain.value = .7; mduck.connect(msend); msend.connect(verb);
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
  // a felt piano: a soft hammer, a couple of quiet overtones, filtered warm
  const felt = (n, at = 0, v = .03, d = 1.4) => { const f = hz(n); tone(f, d, { vol: v, at, att: .006, lp: 1400 }); tone(f * 2, d * .5, { vol: v * .16, at, att: .006, lp: 1600 }); tone(f * 3, d * .25, { vol: v * .05, at, att: .006, lp: 1800 }); };
  const coin = (at = 0, v = .1) => { tone(R(1950, 2050), .09, { type: 'square', vol: v * .6, at, lp: 6000 }); tone(2637, .5, { vol: v, at: at + .06 }); tone(3951, .35, { vol: v * .5, at: at + .06 }); };
  const sparkle = (at = 0, n = 7, v = .08) => { const P = [84, 86, 88, 91, 93, 96, 98, 100]; for (let i = 0; i < n; i++) bell(hz(P[(Math.random() * P.length) | 0]), at + i * R(.04, .08), v, .6); };
  const thud = (at = 0, v = .5) => { tone(120, .25, { vol: v, to: 42, glide: .18, at }); noise(.06, { vol: v * .5, f: 500, at, type: 'lowpass' }); };
  const whoosh = (at = 0, v = .12, up = true) => noise(.35, { vol: v, f: up ? 400 : 3500, to: up ? 4200 : 300, q: 1.2, at, att: .12 });
  // a wind chime: a bell that rings long and soft, the high partials quieter
  const chime = (f, at = 0, v = .03, len = 2.4) => [[1, 1], [2.76, .3], [5.4, .12], [8.93, .05]].forEach(([r, a]) => tone(f * r, len / (1 + r * .15), { vol: v * a, at, att: .004 }));
  // wind through leaves: a soft, slowly swelling hiss, with little rustles riding on it
  const wind = (d, at = 0, v = .03) => {
    noise(d, { vol: v, f: 900, to: 1600, q: .5, at, att: d * .4 });
    noise(d * .8, { vol: v * .6, f: 2600, to: 1800, q: .6, at: at + d * .15, att: d * .35 });
    for (let i = 0; i < Math.round(d * 2.2); i++) noise(R(.12, .3), { vol: v * R(.35, .7), f: R(2800, 5200), q: R(1.5, 3), at: at + R(.2, d - .3), att: .06 });
  };
  const rustle = (at = 0, v = .03) => { for (let i = 0; i < 6; i++) noise(R(.08, .2), { vol: v * R(.5, 1), f: R(2500, 5000), q: 2, at: at + i * R(.04, .09), att: .03 }); };
  // the Leverage sting, now a little rising chime: no horns
  const sting = (big = false) => { [79, 84, 88, 91].forEach((n, i) => chime(hz(n), i * .14, big ? .045 : .035, 2)); sparkle(.5, big ? 6 : 3, .025); };

  const S = {
    // ui: small and soft
    tok: () => { const f = R(430, 490); tone(f, .055, { vol: .055, to: f * 1.9, glide: .022, att: .003, lp: 2400 }); tone(f * .5, .05, { vol: .02, att: .003 }); noise(.07, { vol: .012, f: 1600, type: 'lowpass', att: .01 }); },   // a soft bubble with a breath of air
    soft: () => tone(520, .05, { type: 'triangle', vol: .06, to: 400 }),
    // a soap bubble popping: a tiny, high, quick blip, never harsh
    bubble: () => tone(900 + Math.random() * 500, .035, { type: 'sine', vol: .045, to: 1800 + Math.random() * 600 }),
    tick: () => { tone(R(560, 640), .055, { vol: .05, to: R(300, 340), att: .004 }); noise(.015, { vol: .012, f: 3000, q: 2, att: .002 }); },   // Dec 15 pick
    // ----- Dec 15 feedback: alternatives (typing, cookie, unlock) -----
    tickOrig: () => noise(.018, { vol: .08, f: 4200, q: 6 }),
    crunchA: () => { noise(.05, { vol: .06, f: 900, type: 'lowpass', att: .004 }); tone(R(560, 620), .09, { vol: .06, to: 420, att: .003 }); tone(hz(84), .35, { vol: .02, at: .06 }); },
    crunchB: () => { noise(.018, { vol: .05, f: 1900, q: 1.2, att: .002 }); noise(.018, { vol: .04, f: 2300, q: 1.2, at: .07, att: .002 }); tone(300, .06, { vol: .07, to: 220, at: .01 }); tone(hz(79), .4, { vol: .02, at: .12 }); },
    crunchC: () => { drop(820, 0, .08); bell(hz(84), .05, .04, .9); bell(hz(88), .13, .03, .8); },
    giftA: () => { [72, 76, 79].forEach((n, i) => bell(hz(n), .05 + i * .1, .028, 1.6)); sparkle(.5, 3, .014); },
    giftB: () => { tone(hz(60), 1.3, { vol: .03, att: .25 }); tone(hz(67), 1.3, { vol: .022, att: .3 }); [79, 83].forEach((n, i) => bell(hz(n), .3 + i * .16, .024, 1.5)); },
    tickB: () => noise(.016, { vol: .06, f: 3000, q: 4 }),
    tickC: () => { noise(.02, { vol: .05, f: 2200, q: 3 }); tone(hz(96), .03, { vol: .012 }); },
    tickD: () => { tone(hz(100), .03, { vol: .05, to: hz(94) }); noise(.012, { vol: .03, f: 5000, q: 5 }); },
    jumpB: () => { [76, 83].forEach((n, i) => tone(hz(n), .22, { vol: .05, at: i * .08, att: .004 })); },
    jumpC: () => { tone(hz(72), .3, { vol: .04, to: hz(84), att: .01 }); bell(hz(91), .18, .03, 1.2); },
    jumpD: () => { [67, 72, 76, 79].forEach((n, i) => bell(hz(n), i * .07, .04, 1.1)); },
    crunchD: () => { noise(.03, { vol: .05, f: 1200, type: 'lowpass', att: .003 }); tone(R(440, 500), .07, { vol: .05, to: 340 }); },
    crunchE: () => { drop(640, 0, .07); noise(.02, { vol: .04, f: 1700, q: 1.5, at: .05 }); },
    crunchF: () => { tone(hz(76), .06, { vol: .05, to: hz(70) }); tone(hz(83), .05, { vol: .035, at: .06, to: hz(76) }); },
    giftD: () => { [72, 79].forEach((n, i) => bell(hz(n), .05 + i * .14, .026, 1.8)); airy(hz(84), .35, 1.6, 0, .012); },
    giftE: () => { tone(hz(55), 1.2, { vol: .03, att: .2 }); [76, 81, 84].forEach((n, i) => bell(hz(n), .2 + i * .13, .022, 1.7)); },
    giftF: () => { [79, 84, 88].forEach((n, i) => chime(hz(n), i * .1, .026, 1.8)); sparkle(.4, 3, .01); },
    giftG: () => { [72, 76, 79, 84].forEach((n, i) => { tone(hz(n), .9, { vol: .05, at: .04 + i * .11, att: .006, lp: 1800 }); tone(hz(n + 12), .35, { vol: .012, at: .04 + i * .11, att: .004, lp: 2400 }); }); },
    giftH: () => { [67, 72, 76].forEach((n, i) => tone(hz(n), 1.5, { type: 'triangle', vol: .035, at: .05 + i * .09, att: .18, lp: 1300 })); tone(hz(48), 1.4, { vol: .03, att: .2, lp: 400 }); },
    giftI: () => { [79, 83, 86].forEach((n, i) => { tone(hz(n), .22, { vol: .06, at: .03 + i * .1, att: .003, to: hz(n) * 1.01, lp: 2200 }); tone(hz(n - 12), .5, { vol: .025, at: .03 + i * .1, att: .004, lp: 900 }); }); airy(hz(84), .4, 1.3, 0, .008); },
    giftC: () => { [76, 79, 84].forEach((n, i) => chime(hz(n), i * .12, .03, 2)); airy(hz(79), .4, 1.8, 0, .015); },
    page: () => noise(.36, { vol: .03, f: 260, to: 900, q: .7, att: .14, type: 'lowpass' }),
    reveal: () => { tone(R(780, 880), .16, { vol: .045 }); noise(.12, { vol: .015, f: 5000, type: 'highpass' }); },
    back: () => noise(.32, { vol: .028, f: 900, to: 260, q: .7, att: .12, type: 'lowpass' }),
    // brand
    sting: () => sting(false),
    intro: () => { [84, 88, 91].forEach((n, i) => chime(hz(n), 1 + i * .5, .015)); },
    // the loading scene: each beat is soft and natural; one gust of air as the seed flies; far-off chimes at the end
    // the intro, scored like a film title: a low warm drone, a few felt-piano notes, a soft sub thump, and a wide Dmaj9 that settles
    spAir: () => { tone(hz(38), 6, { vol: .028, att: 1.6, lp: 500 }); tone(hz(45), 6, { vol: .02, at: .3, att: 1.6, lp: 600 }); tone(hz(50), 5.5, { type: 'triangle', vol: .008, at: .6, att: 1.8, lp: 700 }); },
    spFall: () => felt(57, 0, .028, 1.3),
    spLand: () => tone(72, .4, { vol: .09, to: 44, glide: .25, att: .006 }),
    spLaunch: () => felt(62, .02, .026, 1.4),
    spPlant: () => { tone(66, .32, { vol: .06, to: 44, glide: .2, att: .006 }); felt(64, .04, .024, 1.4); },
    spSprout: () => felt(69, 0, .024, 1.8),
    spGrow: () => { [50, 57, 64, 66, 73].forEach((n, i) => felt(n, i * .07, .018 - i * .001, 2.6)); },
    spSig: () => { [50, 57, 66, 69].forEach((n, i) => tone(hz(n), 3.6, { vol: .011 - i * .0015, at: .1 + i * .05, att: .9, lp: 1500 })); tone(hz(76), 2.6, { vol: .005, at: .7, att: .6, lp: 2400 }); },
    // the speaker
    soundOn: () => { tone(520, .09, { vol: .06, to: 780, glide: .06 }); tone(1040, .14, { vol: .04, at: .08 }); },
    volTick: () => { tone(380 + vol * 900, .05, { type: 'triangle', vol: .04 + vol * .06 }); },
    musTick: () => { tone(hz(60 + Math.round(mvol * 24)), .18, { vol: .07, bus: mbus, att: .01 }); },
    // onboarding art
    // the star: a light twinkle, nothing under it
    // the star: a celesta glissando that settles, with a breath of air above it
    twinkle: () => { [[50, 0], [57, .22], [62, .45], [66, .7]].forEach(([n, t], k) => tone(hz(n), 2.6 - k * .2, { vol: .014 - k * .002, at: t, att: .9, lp: 1500 })); airy(hz(78), 1, 2.8, .2, .005); },   // a warm chord that swells in slowly and fades, nothing sharp
    // the dart: a short breath of air, a woody thock into the board, then the shaft's soft quiver
    bullseye: () => { noise(.2, { vol: .03, f: 3200, to: 1100, q: 1.2, att: .14 }); noise(.05, { vol: .07, f: 900, q: 1.1, at: .2, att: .002 }); tone(190, .16, { vol: .09, at: .2, to: 120, glide: .12, att: .002 }); tone(330, .5, { type: 'triangle', vol: .022, at: .23, vib: 22, lp: 1200 }); },
    // the reminder bell: a small brass desk bell, struck twice, the second softer
    bellring: () => { bell(hz(86), 0, .05, 2.4); bell(hz(86), .34, .03, 2.6); },
    lever: () => { for (let i = 0; i < 5; i++) noise(.03, { vol: .03, f: R(600, 900), q: 2, at: i * .06 }); thud(.36, .2); },
    // the 100% Free page: the original buzzy rising vibrato, only its first part (no click, no coins after it)
    party: () => { tone(240, .5, { vol: .06, to: 420, att: .05, lp: 1400 }); tone(360, .5, { vol: .02, to: 630, att: .06, lp: 1800 }); noise(.5, { vol: .018, f: 600, to: 3200, q: .9, att: .08 }); tone(880, .25, { vol: .02, at: .38, att: .005 }); },   // Dec 15 pick
    // the cookie: one crisp bite (a snap, then fine crumbs), and a soft chew after
    crunch: () => { noise(.03, { vol: .05, f: 1200, type: 'lowpass', att: .003 }); tone(R(440, 500), .07, { vol: .05, to: 340 }); },   // Dec 15 pick
    seed: () => { thud(0, .16); noise(.18, { vol: .03, f: 900, q: .6, at: .02 }); },
    swoosh: () => { noise(.4, { vol: .045, f: 500, to: 3000, q: .9, att: .16 }); bell(hz(88), .25, .025, .8); },
    stamp: () => { noise(.28, { vol: .035, f: 600, to: 2400, q: 1, att: .18 }); thud(.3, .3); drop(700, .34, .08); },
    coin: () => drop(R(700, 900), 0, .1),
    goldcoin: () => { tone(hz(88), .5, { vol: .03, att: .004 }); tone(hz(95), .9, { vol: .035, at: .07, att: .004 }); tone(hz(95) * 2.01, .4, { vol: .008, at: .07 }); },   // a soft gold coin: two bright notes, no buzz
    // water
    pour: () => { noise(1.1, { vol: .06, f: 1600, to: 900, q: .9, att: .12 }); noise(1.1, { vol: .03, f: 4200, to: 2600, q: 2, att: .1 }); for (let i = 0; i < 12; i++) drop(R(500, 1400), .15 + i * R(.05, .08), R(.04, .08)); },
    // the seed comes up: a soft rising breath and three gentle bells, no hit
    sprouted: () => { airy(hz(72), 0, 1.8, 0, .025); [76, 79, 84].forEach((n, i) => bell(hz(n), .15 + i * .16, .03, 1.2)); drop(900, .6, .05); },
    ripple: () => { drop(R(380, 520), 0, .12); drop(R(700, 950), .05, .05); },
    // a bubble touched: a round, low bloop and a soft swirl of water under it, then two small bubbles rising (no hit, no hiss)
    splash: () => { drop(R(240, 300), 0, .13); drop(R(380, 460), .07, .07); noise(.35, { vol: .025, f: 420, q: .6, type: 'lowpass', att: .04 });
      drop(R(600, 720), .2, .03); drop(R(760, 880), .29, .022); },
    day: () => fx === 'ground' ? (tone(300, .12, { type: 'triangle', vol: .08, to: 520 }), noise(.08, { vol: .03, f: 2500 })) : S.splash(),
    // the road is water: everything on it sounds like water
    start: () => { drop(520, 0, .12); drop(780, .1, .09); drop(1040, .2, .07); },
    land: () => { drop(280, 0, .1); noise(.12, { vol: .03, f: 600, type: 'lowpass' }); },
    step: () => { noise(.05, { vol: .025, f: fx === 'ground' ? 700 : 900, q: 1.2, type: 'lowpass' }); if (Math.random() < .35) drop(R(500, 800), .02, .03); },
    ding: () => { drop(R(950, 1150), 0, .1); drop(R(1400, 1600), .07, .05); },
    yes: () => { drop(700, 0, .1); drop(1050, .09, .08); bell(hz(84), .12, .035, 1); },
    no: () => { tone(hz(55), .3, { type: 'triangle', vol: .07, to: hz(50), glide: .25 }); drop(300, .05, .05); },
    next: () => S.reveal(),
    ack: () => { bell(hz(84), 0, .05, 1); bell(hz(88), .1, .03, 1); },
    sheet: () => noise(.32, { vol: .028, f: 280, to: 1000, q: .7, att: .12, type: 'lowpass' }),
    // the project folder: a soft papery lift when it opens, a lower settle when it closes
    folderOpen: () => { noise(.22, { vol: .04, f: 700, to: 2600, q: .9, att: .08 }); tone(330, .14, { type: 'triangle', vol: .05, to: 520, glide: .12 }); },
    folderClose: () => { noise(.2, { vol: .035, f: 2400, to: 600, q: .9, att: .05 }); tone(440, .14, { type: 'triangle', vol: .05, to: 280, glide: .12 }); thud(.12, .1); },
    // XP: a glass filling, the note rising as it fills, a tiny ting at the top
    xp: () => { noise(.55, { vol: .03, f: 700, to: 2800, q: 7, att: .05 }); tone(520, .5, { vol: .025, to: 1500, glide: .5 }); for (let i = 0; i < 5; i++) drop(600 + i * 180, .05 + i * .09, .025); bell(hz(96), .55, .015, .5); },
    // celebrations: all lighter now, and watery
    levelup: () => { for (let i = 0; i < 6; i++) drop(400 + i * 160, i * .08, .06); [72, 76, 79, 84].forEach((n, i) => chime(hz(n), .5 + i * .12, .03, 1.8)); airy(hz(79), .5, 2, 0, .02); },
    trophy: () => { sting(true); for (let i = 0; i < 6; i++) drop(R(600, 1300), .7 + i * .08, .05); },
    cheer: () => { drop(800, 0, .07); [79, 84].forEach((n, i) => bell(hz(n), .06 + i * .1, .03, 1)); },
    fire: () => noise(.8, { vol: .05, f: 380, q: .5, att: .15 }),
    gift: () => { [76, 79, 84].forEach((n, i) => chime(hz(n), i * .12, .03, 2)); airy(hz(79), .4, 1.8, 0, .015); },   // Dec 15 pick
    claim: () => { noise(.26, { vol: .03, f: 2400, to: 600, q: .8, att: .1 }); thud(.3, .15); drop(800, .32, .07); },
    release: () => { bell(hz(76), 0, .05, 1.6); bell(hz(83), .12, .04, 1.6); tone(hz(64), 1.2, { vol: .03, at: .1 }); },
    coinsOut: () => { for (let i = 0; i < 7; i++) drop(1200 - i * 110, i * .08, .05 * (1 - i / 10)); },
    letter: () => { noise(.4, { vol: .03, f: 3000, q: .6, att: .2 }); noise(.04, { vol: .06, f: 1500, at: .5 }); setTimeout(() => S.cheer(), 650); },
    streak: () => { noise(.5, { vol: .04, f: 300, to: 2200, q: .8, att: .2 }); sparkle(.35, 4, .03); bell(hz(84), .5, .04, 1); },
    kintsugi: () => { for (let i = 0; i < 5; i++) bell(hz([79, 83, 86, 91, 95][i]), i * .1, .04, 1.6); },
    toast: () => tone(R(880, 990), .1, { vol: .03, to: 1200, glide: .08 }),
    popin: () => { tone(400, .08, { vol: .06, to: 800, glide: .06 }); noise(.02, { vol: .03, f: 3000 }); },
    critter: () => drop(R(900, 1300), 0, .025)
  };
  // haptics where the device has them (Android; iOS Safari has none)
  const HAP = { tok: 6, soft: 4, splash: [8, 40, 6], ripple: 5, bullseye: [0, 240, 20], stamp: [0, 300, 25], yes: [8, 50, 12], no: 20, levelup: [12, 60, 12], trophy: [20, 80, 20], sprouted: [10, 50, 10], pour: [5, 80, 5], coin: 5 };

  let lastSound = 0, pendTok = 0;
  const play = n => {
    if (window.__sfxLog) window.__sfxLog.push([Math.round(performance.now()), n]);   // for tests
    if (!S[n] || !ctx() || muted) return; lastSound = performance.now();
    if (n !== 'tok' && pendTok) { clearTimeout(pendTok); pendTok = 0; }
    try { S[n](); } catch (e) {}
    if (HAP[n] && navigator.vibrate && vol > 0) try { navigator.vibrate(HAP[n]); } catch (e) {}
  };
  window.SFX = play;
  window.SFX.mute = m => { muted = !!m; try { sessionStorage.setItem('lev-mute', muted ? '1' : '0'); } catch (e) {} apply(); music(); paintMute(); };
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
  let wasSp = null;
  function sched() {
    if (!ac) return; const now = ac.currentTime;
    const sp = inSplash(), ob = !sp && inOnb(), st = sp ? 's' : ob ? 'o' : 'h';   // onboarding: the music sits low, at 30%
    if (st !== wasSp && mlp) { wasSp = st; mlp.frequency.setTargetAtTime(sp ? 520 : 18000, now, sp ? .05 : .9); mduck.gain.setTargetAtTime(sp ? 0 : ob ? .3 : 1, now, sp ? .02 : .9); }
    if (sp) { nextChord = now + .3; nextStep = now + .3; return; }   // the loading scene's own sounds only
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
      if (false) noise(.04, { vol: step % 4 === 3 ? .018 : .01, f: 7000, q: .7, type: 'highpass', at: t0 - now + swing, bus: mbus, att: .003 });
      // the first chord of every loop gets a far horn swell, the call to go somewhere
      if (!sp && step === 0 && ci % 8 === 1) airy(hz(chord[2] + 12), t0 - now, 3.2, .4, .025);
      // the kalimba answers now and then, on the grid
      // the kalimba plays little rising runs now and then, on the grid
      if (!sp && step % 2 === 0 && Math.random() < .2) { const k = (Math.random() * (PENT.length - 2)) | 0; kalimba(PENT[k], t0 + .01, .09); if (Math.random() < .4) { kalimba(PENT[k + 1], t0 + EIGHTH, .07); kalimba(PENT[k + 2], t0 + EIGHTH * 2, .06); } }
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
  // browsers only allow sound after the first touch or key; try at once, then start on the very first one, anywhere on the page
  try { tryStart(false); } catch (e) {}
  setTimeout(() => { try { tryStart(false); } catch (e) {} }, 300);
  const first = () => { tryStart(true); if (ac && ac.state === 'running') ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(n => document.removeEventListener(n, first, true)); };
  ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(n => document.addEventListener(n, first, { capture: true, passive: true }));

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
    if (!t) { if (T.closest('.warn-sheet.ns-tapwait')) play('reveal'); return; }
    if (t.matches('.pnode.start')) return play('start');
    if (t.matches('[data-dl]')) return play('ding');
    if (t.matches('.pnode.day')) return t.dataset.splashed ? undefined : play('day');
    if (t.matches('.pnode')) return play('ripple');
    if (t.matches('[data-pp="yes"],[data-also-a="yes"]')) return play('yes');
    if (t.matches('[data-pp="no"],[data-also-a="no"]')) return play('no');
    if (t.matches('[data-coin]')) return play('coin');
    if (t.matches('[data-ob-shareicon],[data-ob-next="share"]')) return play('swoosh');
    if (t.matches('[data-sprout]')) return;                                      // the watering plays its own pour
    if (t.matches('[data-wsg]')) return play('soft');
    if (t.matches('[data-ws-ok]')) return play(t.closest('.pp-map,.pod,[data-hm-drop]') ? 'ripple' : /Acknowledge/.test(t.textContent) ? 'ack' : 'next');
    if (t.matches('.ob-back,[data-mo-back],.pod-back')) return play('back');
    if (t.matches('.pod-go,[data-pod-nav]')) return play('page');
    tok();
  }, true);

  // ---------- things that appear: each onboarding page by its picture, celebrations, cards ----------
  const seen = new WeakSet(), marks = new Map(); let lastArt = ['', 0];
  const ART = [[/art-star.*with-arms|with-arms.*art-star|art-bell/, 'bellring'], [/art-star/, 'twinkle'], [/art-target/, 'bullseye'], [/art-saw/, 'lever'], [/art-party/, 'party'], [/art-cookie/, 'crunch'], [/art-seed/, 'seed'], [/art-ios/, 'swoosh']];
  const watch = () => {
    const sp = scr.querySelector('[data-splash]'); if (sp && !sp.hidden && !sp.classList.contains('out')) return;   // the loading screen plays alone; the next page waits its turn
    scr.querySelectorAll('.ob-scr.on,.car-slide.on').forEach(el => {
      if (seen.has(el) || el.offsetParent === null) return; seen.add(el);
      const a = el.querySelector('[class^="art-"],[class*=" art-"]'), c = a ? a.className : '', hit = ART.find(([re]) => re.test(c));
      const n = hit ? hit[1] : 'page', now = performance.now(); if (n === lastArt[0] && now - lastArt[1] < 800) return; lastArt = [n, now];   // one page, one sound
      setTimeout(() => play(n), n === 'bullseye' ? 1000 : 160);   // the dart's sound goes with its throw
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

  // the pond: a soft lapping bed and the odd drip, only while the road is in view
  let bed = null;
  function waterBed(on) {
    if (on && !bed && ac && !muted) {
      const a = ac, src = a.createBufferSource(), lp = a.createBiquadFilter(), bp = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const c = nbuf.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
      src.buffer = nbuf; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 360; bp.type = 'peaking'; bp.frequency.value = 220; bp.gain.value = 5;
      g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(.05, a.currentTime + 2);
      lfo.frequency.value = .11; lg.gain.value = 140; lfo.connect(lg); lg.connect(lp.frequency);
      src.connect(lp); lp.connect(bp); bp.connect(g); g.connect(out); src.start(); lfo.start();
      const drip = setInterval(() => { if (Math.random() < .3) { const f = R(200, 380); drop(f, 0, R(.02, .035)); if (Math.random() < .5) drop(f * 1.5, .12, .015); } }, 3600);
      bed = { g, stop: () => { clearInterval(drip); const t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .8); setTimeout(() => { try { src.stop(); lfo.stop(); } catch (e) {} }, 900); } };
    } else if ((!on || muted) && bed) { bed.stop(); bed = null; }
  }
  setInterval(() => { const m = scr.querySelector('.pp-map'); const r = m && m.getBoundingClientRect(), o = scr.getBoundingClientRect(); const obOn = inOnb();   // never under the loading scene or onboarding
    waterBed(!!(m && m.offsetParent && r.bottom > o.top + 40 && r.top < o.bottom - 40 && !document.hidden && !inSplash() && !obOn && !document.querySelector('.hs'))); }, 600);

  // footsteps while the stick man walks; a thump when he lands
  let wasWalking = false;
  setInterval(() => {
    const w = scr.querySelector('.pp-man.walking'); if (w && w.offsetParent) play('step');
    if (wasWalking && !w) play('land'); wasWalking = !!w;
  }, 260);
  if (fx === 'ground') setInterval(() => { const m = scr.querySelector('.pp-map'); if (m && m.offsetParent && Math.random() < .35) play('critter'); }, 2400);
})();
