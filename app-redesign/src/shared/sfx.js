/* Sound effects, all synthesised with Web Audio (no files): taps, the road intro, every kind of object on the road,
   the cards, level up and the trophy. Sound starts on the first tap (browsers need a gesture). */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const fx = document.documentElement.dataset.roadfx || '';
  let ac = null, master = null, muted = false;
  try { muted = localStorage.getItem('lev-mute') === '1'; } catch (e) {}
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; };
  // one voice: an oscillator with a quick envelope and an optional pitch glide
  function tone(f, d = .15, { type = 'sine', vol = .3, at = 0, to = 0, att = .005 } = {}) {
    const a = ctx(); if (!a || muted) return; const t = a.currentTime + at;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .02);
  }
  function noise(d = .1, { vol = .2, at = 0, f = 1200, q = 1, type = 'bandpass' } = {}) {
    const a = ctx(); if (!a || muted) return; const t = a.currentTime + at, n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = vol;
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t);
  }
  const arp = (fs, step = .07, o = {}) => fs.forEach((f, i) => tone(f, o.d || .22, { ...o, at: (o.at || 0) + i * step }));
  const bloop = (f = 520, at = 0) => { tone(f * .6, .16, { type: 'sine', vol: .32, to: f * 1.6, at }); };
  const S = {
    tap: () => tone(660, .06, { type: 'triangle', vol: .18 }),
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
    yes: () => arp([523, 659, 784, 1047], .06, { type: 'triangle', vol: .22, d: .3 }),
    no: () => { tone(220, .22, { type: 'sine', vol: .28, to: 160 }); },
    next: () => tone(587, .09, { type: 'triangle', vol: .18, to: 784 }),
    ack: () => arp([523, 784], .09, { type: 'triangle', vol: .22, d: .3 }),
    levelup: () => fx === 'spatial'
      ? (() => { for (let i = 0; i < 16; i++) bloop(400 + i * 60 + Math.random() * 120, i * .07); arp([523, 659, 784, 1047, 1319], .1, { vol: .16, d: .5, at: .9 }); })()
      : (() => { noise(.9, { vol: .1, f: 800, q: .6 }); arp([392, 523, 659, 784, 1047], .1, { type: 'triangle', vol: .2, d: .5, at: .5 }); })(),
    trophy: () => { arp([523, 659, 784], .12, { type: 'square', vol: .08, d: .25 }); arp([1047, 1047, 1319, 1568], .14, { type: 'triangle', vol: .2, d: .5, at: .4 }); noise(1, { vol: .05, f: 7000, at: .4, type: 'highpass' }); },
    cheer: () => arp([659, 784, 988, 1319], .07, { type: 'triangle', vol: .18, d: .35 }),
    fire: () => noise(.8, { vol: .12, f: 400, q: .5 }),
    sheet: () => tone(330, .2, { vol: .14, to: 495 }),
    critter: () => tone(1800 + Math.random() * 600, .05, { vol: .05, to: 2600 })
  };
  window.SFX = n => { try { S[n] && S[n](); } catch (e) {} };
  window.SFX.mute = m => { muted = !!m; try { localStorage.setItem('lev-mute', muted ? '1' : '0'); } catch (e) {} };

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
