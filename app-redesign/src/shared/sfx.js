/* Sound effects, all synthesised with Web Audio (no files): taps, the road intro, every kind of object on the road,
   the cards, level up and the trophy. Sound starts on the first tap (browsers need a gesture). */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const fx = document.documentElement.dataset.roadfx || '';
  let ac = null, master = null, mbus = null, muted = false, vol = .7, mvol = .35;
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lw = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  muted = ls('lev-mute', '0') === '1'; vol = +ls('lev-sfxv', .7); mvol = +ls('lev-musv', .35);
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A();
      const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = muted ? 0 : vol * .8; master.connect(comp);
      mbus = ac.createGain(); mbus.gain.value = muted ? 0 : mvol * .22; mbus.connect(comp); }
    if (ac.state === 'suspended') ac.resume(); return ac; };
  const apply = () => { if (!ac) return; const t = ac.currentTime; master.gain.setTargetAtTime(muted ? 0 : vol * .8, t, .05); mbus.gain.setTargetAtTime(muted ? 0 : mvol * .22, t, .2); };
  // one voice: an oscillator with a quick envelope and an optional pitch glide
  function tone(f, d = .15, { type = 'sine', vol = .3, at = 0, to = 0, att = .005, bus = null } = {}) {
    const a = ctx(); if (!a || (muted && !bus)) return; const t = a.currentTime + at;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(bus || master); o.start(t); o.stop(t + d + .02);
  }
  function noise(d = .1, { vol = .2, at = 0, f = 1200, q = 1, type = 'bandpass' } = {}) {
    const a = ctx(); if (!a || muted) return; const t = a.currentTime + at, n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = vol;
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t);
  }
  const arp = (fs, step = .07, o = {}) => fs.forEach((f, i) => tone(f, o.d || .22, { ...o, at: (o.at || 0) + i * step }));
  const bloop = (f = 520, at = 0) => { tone(f * .6, .16, { type: 'sine', vol: .32, to: f * 1.6, at }); };
  // game feel: a chunky "bwop" for buttons (a low thump, a bright pop, a wood click), coin chimes, a brass-ish fanfare
  const bwop = (f = 330, at = 0) => { tone(f * .5, .09, { type: 'sine', vol: .35, to: f * .32, at }); tone(f, .11, { type: 'square', vol: .07, to: f * 1.9, at }); tone(f * 1.5, .08, { type: 'triangle', vol: .16, to: f * 2.6, at: at + .01 }); noise(.025, { vol: .18, f: 2600, q: 3, at }); };
  const coin = (at = 0) => { tone(988, .08, { type: 'square', vol: .06, at }); tone(1319, .35, { type: 'square', vol: .06, at: at + .07 }); tone(2637, .3, { vol: .05, at: at + .07 }); };
  const brass = (f, d, at) => { tone(f, d, { type: 'sawtooth', vol: .07, at, att: .03 }); tone(f * 1.005, d, { type: 'square', vol: .04, at, att: .03 }); tone(f / 2, d, { type: 'triangle', vol: .12, at, att: .02 }); };
  const drum = (at = 0, f = 140) => { tone(f, .22, { vol: .5, to: 45, at }); noise(.08, { vol: .18, f: 900, at }); };
  const S = {
    tap: () => bwop(392),
    page: () => { noise(.22, { vol: .1, f: 1400, q: .8 }); tone(523, .1, { type: 'triangle', vol: .12, to: 784, at: .05 }); },
    intro: () => { drum(0); drum(.18, 120); brass(392, .18, .32); brass(523, .18, .5); brass(659, .5, .68); coin(1.1); },
    sparkle: () => { for (let i = 0; i < 6; i++) tone(1568 + i * 220 + Math.random() * 120, .14, { type: 'triangle', vol: .09, at: i * .06 }); },
    thunk: () => { noise(.12, { vol: .12, f: 3000, q: .7 }); tone(110, .16, { vol: .5, to: 60, at: .14 }); noise(.05, { vol: .25, f: 600, at: .14 }); tone(220, .3, { type: 'triangle', vol: .12, to: 210, at: .16 }); },
    seesaw: () => { tone(300, .2, { type: 'triangle', vol: .16, to: 420 }); tone(420, .2, { type: 'triangle', vol: .16, to: 300, at: .25 }); },
    bell: () => { [0, .32].forEach(at => { tone(1175, 1, { vol: .14, at }); tone(2350, .6, { vol: .05, at }); tone(587, 1.2, { vol: .08, at }); }); },
    crunch: () => { for (let i = 0; i < 3; i++) noise(.05, { vol: .2, f: 1800 + i * 600, q: 1.5, at: i * .07 }); },
    sprout: () => { tone(300, .3, { type: 'triangle', vol: .2, to: 700 }); coin(.25); },
    pop: () => { tone(500, .07, { vol: .3, to: 1100 }); noise(.03, { vol: .15, f: 3500 }); },
    drip: () => { const f = 700 + Math.random() * 500; tone(f, .12, { vol: .22, to: f * 2.1 }); tone(f * .5, .05, { vol: .08, at: .02 }); },
    coin: () => coin(),
    soft: () => tone(440, .07, { type: 'sine', vol: .14 }),
    click: () => noise(.03, { vol: .25, f: 3000, q: 4 }),
    tick: () => noise(.018, { vol: .08, f: 4200, q: 6 }),
    start: () => { arp([392, 523, 659, 784], .08, { type: 'triangle', vol: .22, d: .35 }); noise(.5, { vol: .05, f: 6000, at: .1, type: 'highpass' }); },
    whoosh: () => noise(.45, { vol: .14, f: 900, q: .7 }),
    land: () => { tone(180, .18, { vol: .35, to: 90 }); noise(.06, { vol: .12, f: 500 }); },
    step: () => noise(.04, { vol: .07, f: fx === 'ground' ? 700 : 1500, q: 2 }),
    ding: () => { tone(988, .5, { vol: .2 }); tone(1480, .4, { vol: .08, at: .01 }); },
    day: () => fx === 'ground' ? (tone(300, .12, { type: 'triangle', vol: .25, to: 520 }), noise(.08, { vol: .06, f: 2500 })) : bloop(560),
    splash: () => { bloop(700); for (let i = 0; i < 5; i++) bloop(900 + Math.random() * 900, .05 + i * .045); noise(.25, { vol: .08, f: 2200, q: .8, at: .02 }); },
    yes: () => { bwop(523); arp([659, 784, 1047], .06, { type: 'triangle', vol: .18, d: .3, at: .06 }); coin(.24); },
    no: () => { tone(220, .22, { type: 'sine', vol: .28, to: 160 }); },
    next: () => bwop(494),
    ack: () => { bwop(440); coin(.1); },
    levelup: () => { drum(0); drum(.15); brass(392, .14, .3); brass(523, .14, .44); brass(659, .14, .58); brass(784, .6, .72); coin(1.2); coin(1.4); for (let i = 0; i < 10; i++) bloop(500 + Math.random() * 700, 1 + i * .08); },
    levelupOld: () => fx === 'spatial'
      ? (() => { for (let i = 0; i < 16; i++) bloop(400 + i * 60 + Math.random() * 120, i * .07); arp([523, 659, 784, 1047, 1319], .1, { vol: .16, d: .5, at: .9 }); })()
      : (() => { noise(.9, { vol: .1, f: 800, q: .6 }); arp([392, 523, 659, 784, 1047], .1, { type: 'triangle', vol: .2, d: .5, at: .5 }); })(),
    trophy: () => { arp([523, 659, 784], .12, { type: 'square', vol: .08, d: .25 }); arp([1047, 1047, 1319, 1568], .14, { type: 'triangle', vol: .2, d: .5, at: .4 }); noise(1, { vol: .05, f: 7000, at: .4, type: 'highpass' }); },
    cheer: () => { brass(523, .12, 0); brass(659, .12, .12); brass(784, .45, .24); coin(.5); },
    fire: () => noise(.8, { vol: .12, f: 400, q: .5 }),
    sheet: () => tone(330, .2, { vol: .14, to: 495 }),
    critter: () => tone(1800 + Math.random() * 600, .05, { vol: .05, to: 2600 })
  };
  window.SFX = n => { try { S[n] && S[n](); } catch (e) {} };
  window.SFX.mute = m => { muted = !!m; lw('lev-mute', muted ? '1' : '0'); apply(); music(); };
  window.SFX.vol = v => { vol = Math.max(0, Math.min(1, +v)); lw('lev-sfxv', vol); apply(); };
  window.SFX.music = v => { mvol = Math.max(0, Math.min(1, +v)); lw('lev-musv', mvol); apply(); music(); };
  window.SFX.state = () => ({ muted, vol, mvol });

  // background music: written here, note by note (so it is ours, no licence needed): a light village loop in C, 100 bpm
  const BPM = 100, B8 = 60 / BPM / 2;
  const MEL = [72, 0, 76, 79, 76, 0, 74, 72, 69, 0, 72, 74, 76, 0, 0, 0, 72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 76, 74, 72, 0, 0, 0];
  const BAS = [48, 55, 45, 52, 41, 48, 43, 50];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  let mOn = false, mNext = 0, mStep = 0, mTimer = 0;
  function music() {
    const want = !muted && mvol > 0 && !!ac && !document.hidden;
    if (want && !mOn) { mOn = true; mNext = ac.currentTime + .1; mTimer = setInterval(sched, 120); }
    if (!want && mOn) { mOn = false; clearInterval(mTimer); }
  }
  function sched() {
    while (mNext < ac.currentTime + .35) {
      const at = mNext - ac.currentTime, i = mStep % 32, n = MEL[i];
      if (n) tone(hz(n), B8 * 1.6, { type: 'triangle', vol: .5, at, bus: mbus }), tone(hz(n + 12), B8 * .6, { type: 'sine', vol: .08, at, bus: mbus });
      if (i % 4 === 0) { const b = BAS[(i / 4) % 8]; tone(hz(b), B8 * 3.4, { type: 'sine', vol: .7, at, bus: mbus }); tone(hz(b + 7), B8 * 3, { type: 'triangle', vol: .12, at: at + .02, bus: mbus }); }
      if (i % 2 === 1) tone(hz(84), .03, { type: 'square', vol: .025, at, bus: mbus });
      mNext += B8; mStep++;
    }
  }
  document.addEventListener('visibilitychange', () => music());
  scr.addEventListener('pointerdown', () => { ctx(); music(); }, { capture: true, passive: true });

  // taps: each kind of object has its own sound
  scr.addEventListener('pointerdown', () => ctx(), { capture: true, once: false, passive: true });
  scr.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('button,[role="button"],a,.pnode,[data-dl]'); if (!t) return;
    if (t.matches('.pnode.start')) return SFX('start');
    if (t.matches('[data-dl]')) return SFX('ding');
    if (t.matches('.pnode.day')) return SFX(fx === 'spatial' && t.matches('.today') ? 'splash' : 'day');
    if (t.matches('.pnode')) return SFX('soft');
    if (t.matches('[data-pp="yes"],[data-also-a="yes"],.yes')) return SFX('yes');
    if (t.matches('[data-pp="no"],[data-also-a="no"]')) return SFX('no');
    if (t.matches('[data-wsg]')) return SFX('click');
    if (t.matches('[data-ws-ok]')) return SFX(/Acknowledge/.test(t.textContent) ? 'ack' : 'next');
    if (t.matches('[data-fin-new],[data-fin-hide],[data-fin-ok]')) return SFX('tap');
    if (t.matches('.pod-go,.pod-back')) return SFX('whoosh');
    if (t.matches('[data-sprout]')) return (tone(300, .2, { vol: .25, to: 600 }), noise(.2, { vol: .06, f: 2000 }));
    SFX('tap');
  }, true);
  // tapping between sentences in the Next steps card
  scr.addEventListener('click', e => { if (e.target.closest && e.target.closest('.warn-sheet.ns-tapwait') && !e.target.closest('button')) SFX('next'); }, true);

  // things that appear: level up, the trophy, celebrations, cards, the streak fire
  const seen = new WeakSet();
  const watch = () => {
    scr.querySelectorAll('.ob-scr.on,.car-slide.on').forEach(el => { if (seen.has(el) || el.offsetParent === null) return; seen.add(el);
      const a = el.querySelector('[class^="art-"],[class*=" art-"]'), c = a ? a.className : '';
      SFX(/art-star/.test(c) && /with-arms/.test(c) ? 'bell' : /art-star/.test(c) ? 'sparkle' : /art-target/.test(c) ? 'thunk' : /art-saw/.test(c) ? 'seesaw' : /art-party/.test(c) ? 'cheer' : /art-cookie/.test(c) ? 'crunch' : /art-seed/.test(c) ? 'sprout' : /art-ios/.test(c) ? 'pop' : 'page'); });
    scr.querySelectorAll('.ob-scr:not(.on),.car-slide:not(.on)').forEach(el => seen.delete(el));
    for (const [sel, n] of [['.lvlup.on', 'levelup'], ['.fin-sheet', 'trophy'], ['.cel:not([hidden])', 'cheer'], ['.warn-sheet', 'sheet'], ['.streakfx.on', 'fire'], ['.pnode.won', 'cheer']]) {
      scr.querySelectorAll(sel).forEach(el => { if (!seen.has(el) && el.offsetParent !== null) { seen.add(el); SFX(n); } });
    }
    scr.querySelectorAll('.lvlup:not(.on),.streakfx:not(.on)').forEach(el => seen.delete(el));
  };
  new MutationObserver(() => requestAnimationFrame(watch)).observe(scr, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });

  // footsteps while the stick man walks; a thump when he lands
  let wasWalking = false;
  setInterval(() => {
    const w = scr.querySelector('.pp-man.walking'); if (w && w.offsetParent) SFX('step');
    if (wasWalking && !w) SFX('land'); wasWalking = !!w;
  }, 260);
  // the 3D road: now and then a critter chirps
  if (fx === 'ground') setInterval(() => { const m = scr.querySelector('.pp-map'); if (m && m.offsetParent && Math.random() < .35) SFX('critter'); }, 2400);
})();
