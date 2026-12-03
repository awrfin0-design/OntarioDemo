/* Onboarding, before the seed:
   an intro carousel, then "I will... / N times per... / in order to...", two permission asks,
   your commitment in one sentence, why leverage works, your pledge and the rule, and sharing.
   The words type themselves in (no sound) to lead the way; what you can tap arrives once they're written.
   Everything you choose here becomes the goal you water next.
   Also here: light and dark mode. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const onb = scr.querySelector('[data-onb]'); if (!onb) return;
  const app = scr.__app, UI = window.LeverageUI || {};
  const q = (s, r = onb) => r.querySelector(s), qa = (s, r = onb) => [...r.querySelectorAll(s)];
  const reduce = !!UI.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lower = s => s.replace(/^./, c => c.toLowerCase());

  /* ================= Light and dark ================= */
  const tg = document.querySelector('[data-theme-tg]');
  let stored = null;
  try { stored = localStorage.getItem('lev-theme'); } catch (e) {}
  try { const t = new URLSearchParams(location.search).get('theme'); if (/^(light|dark)$/.test(t)) stored = t; } catch (e) {}
  const sys = matchMedia('(prefers-color-scheme: light)');
  function setTheme(t, save) {
    const light = t === 'light';
    scr.classList.toggle('light', light);
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = light ? '#EEF3FE' : '#060D22';
    if (tg) { tg.setAttribute('aria-label', `Switch to ${light ? 'dark' : 'light'} mode`); tg.querySelector('[data-theme-lbl]').textContent = light ? 'Dark' : 'Light'; }
    if (UI.palette) UI.palette(light ? ['#2F6FED', '#5E94FA', '#8DB8FF', '#1D4ED8', '#BFD5FF', '#0B1A45'] : ['#2F6FED', '#5E94FA', '#8DB8FF', '#BFD5FF', '#FFFFFF', '#1D4ED8']);
    if (save) try { localStorage.setItem('lev-theme', t); } catch (e) {}
    scr.dispatchEvent(new CustomEvent('theme', { detail: { light } }));
  }
  setTheme(stored || (sys.matches ? 'light' : 'dark'));
  sys.addEventListener && sys.addEventListener('change', e => { if (!stored) setTheme(e.matches ? 'light' : 'dark'); });
  if (tg) tg.addEventListener('click', () => { stored = scr.classList.contains('light') ? 'dark' : 'light'; setTheme(stored, true); });

  /* ================= Skip straight to the seed? (?start=seed, or a goal in the link) ================= */
  let skip = false;
  try { const sp = new URLSearchParams(location.search); skip = sp.get('start') === 'seed' || sp.has('goal'); } catch (e) {}
  if (skip) { onb.hidden = true; scr.__startSeed && scr.__startSeed(null); }   // the steps still stand by for the + button

  /* ================= The typewriter ================= */
  function prep(el) {
    if (el.__tw) return el.__tw;
    const out = [];
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        for (const ch of c.textContent) { const s = document.createElement('span'); s.className = 'tw-c'; s.textContent = ch; f.appendChild(s); out.push(s); }
        c.replaceWith(f);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(el);
    el.__tw = out; return out;
  }
  let run = 0, typing = null;
  function reveal(sc) {                       // everything at once
    qa('[data-tw],[data-tw-html]', sc).forEach(el => prep(el).forEach(c => c.classList.add('on')));
    qa('.tw-c.cur', sc).forEach(c => c.classList.remove('cur'));
    typed(sc);
  }
  function typed(sc) {
    sc.__typed = true; sc.classList.add('typed');
    qa('.ob-late', sc).forEach((el, i) => el.style.setProperty('--k', i));
    if (sc.__onTyped) sc.__onTyped();
  }
  async function type(sc, onProgress) {
    const me = ++run;
    const els = qa('[data-tw],[data-tw-html]', sc), all = els.map(prep), total = all.reduce((n, a) => n + a.length, 0) || 1;
    all.flat().forEach(c => c.classList.remove('on', 'cur'));
    sc.classList.remove('typed');
    if (reduce) { reveal(sc); onProgress && onProgress(1); return; }
    typing = { sc, onProgress };
    await wait(260);
    let n = 0, prev = null;
    for (let e = 0; e < all.length; e++) {
      for (const c of all[e]) {
        if (me !== run) return;
        if (prev) prev.classList.remove('cur');
        c.classList.add('on', 'cur'); prev = c; n++;
        onProgress && onProgress(n / total);
        const ch = c.textContent, big = c.closest('.huge,.mega');
        await new Promise(r => setTimeout(r, /[!?]/.test(ch) ? 140 : ch === '.' ? 70 : ch === ',' ? 90 : big ? 60 : 22));
      }
      if (me !== run) return;
      await new Promise(r => setTimeout(r, 160));
    }
    typing = null;
    typed(sc);
    setTimeout(() => { if (me === run && prev) prev.classList.remove('cur'); }, 1400);
  }
  // a tap while it writes finishes the sentence
  onb.addEventListener('pointerdown', e => {
    if (!typing || e.target.closest('button,input,a,label')) return;
    run++; const { sc, onProgress } = typing; typing = null; reveal(sc); onProgress && onProgress(1);
  });

  /* ================= Screens ================= */
  const ob = { goal: '', times: 3, per: 'week', why: '', pledge: 20, grace: 7, short: 0, tracking: false, reminders: false, share: false };
  const screens = {}; qa('[data-ob]').forEach(s => { screens[s.dataset.ob] = s; });
  let cur = 'car', mode = 'intro';
  const hist = [];
  function go(id, back) {
    if (id === cur) return;
    const from = screens[cur], to = screens[id];
    if (!back) hist.push(cur);
    onb.classList.toggle('rev', !!back);
    from.classList.remove('on'); from.classList.add('gone');
    to.classList.remove('gone'); to.classList.add('on');
    cur = id;
    if (to.__enter) to.__enter();
    if (id === 'car') slide(si); else if (to.__typed) reveal(to); else type(to);
  }
  function backOne() { const p = hist.pop(); if (p) go(p, true); else if (mode === 'add') closeAdd(); }

  /* ---------- the intro carousel ---------- */
  const car = screens.car, track = q('[data-car-track]'), slides = qa('.car-slide'), dots = qa('[data-car-dots] i');
  const cta = q('[data-car-next]'), fill = q('[data-fill]'), lbl = q('[data-car-lbl]');
  let si = 0;
  const progress = p => { fill.style.width = (p * 100).toFixed(1) + '%'; };
  function slide(i) {
    si = Math.max(0, Math.min(slides.length - 1, i));
    track.style.transform = `translateX(${-si * 100}%)`;
    slides.forEach((s, k) => s.classList.toggle('on', k === si));
    dots.forEach((d, k) => d.classList.toggle('on', k === si));
    const s = slides[si];
    lbl.textContent = 'Skip'; progress(0);
    s.__onTyped = () => { lbl.textContent = 'Continue'; progress(0); };
    if (s.__typed) reveal(s); else type(s, progress);
  }
  cta.addEventListener('click', () => {
    if (lbl.textContent === 'Skip') { run++; typing = null; go('will'); return; }
    if (si < slides.length - 1) slide(si + 1); else go('will');
  });
  let sx = null;
  track.addEventListener('pointerdown', e => { sx = e.clientX; });
  track.addEventListener('pointerup', e => {
    if (sx === null) return; const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) { run++; typing = null; slide(si + (dx < 0 ? 1 : -1)); }
  });

  /* ---------- I will... ---------- */
  const CATS = [
    ['Health', ['Sleep by 10pm', 'Hit the gym', 'Not eat candy']],
    ['Fitness', ['Run 3 miles', 'Walk 10k steps', 'Do 50 crunches']],
    ['Mind', ['Meditate 10 min', 'Read 20 pages', 'Journal']],
    ['Habits', ['Quit smoking', 'No phone in bed', 'Wake up at 6am']],
    ['Money', ['Save $20', 'No takeout', 'Track my spending']]
  ];
  let ci = 0;
  const goalIn = q('[data-ob-goal]'), goalBtn = q('[data-ob-next="will"]');
  const clean = v => v.trim().replace(/\s+/g, ' ');
  function paintCat() {
    q('[data-cat-name]').textContent = CATS[ci][0];
    q('[data-cat-chips]').innerHTML = CATS[ci][1].map((t, k) => `<button type="button" class="sg" style="--k:${k}" data-sg="${esc(t)}">${esc(t)}</button>`).join('');
    syncGoal();
  }
  function syncGoal() {
    const v = clean(goalIn.value).toLowerCase();
    qa('[data-sg]', screens.will).forEach(b => b.classList.toggle('on', b.dataset.sg.toLowerCase() === v));
    goalBtn.classList.toggle('dim', !v);
  }
  goalIn.addEventListener('input', syncGoal);
  goalIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goalBtn.click(); } });
  paintCat();
  screens.will.__onTyped = () => setTimeout(() => cur === 'will' && !goalIn.value && goalIn.focus({ preventScroll: true }), 500);

  /* ---------- N times per... ---------- */
  const timesIn = q('[data-ob-times]');
  const MAX = { day: 5, week: 7, fortnight: 14, month: 30 };
  const PERW = { day: 'day', week: 'week', fortnight: '2 weeks', month: 'month' };
  const freq = () => (ob.per === 'day' && ob.times === 1 ? 'every day' : `${ob.times} ${ob.times === 1 ? 'time' : 'times'} per ${PERW[ob.per]}`);
  const daily = g => /sleep|smok|candy|wake|phone|journal|meditat|steps|takeout|spending|sugar|alcohol|drink|vape/i.test(g);
  function setTimes(n) {
    ob.times = Math.max(1, Math.min(MAX[ob.per], n | 0 || 1));
    timesIn.value = ob.times;
    const h = q('.ob-times .ob-h', screens.times);
    if (screens.times.__typed) h.textContent = ob.times === 1 ? 'time per...' : 'times per...';
  }
  function setPer(p) {
    ob.per = p;
    qa('[data-per]', screens.times).forEach(b => { const on = b.dataset.per === p; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    setTimes(ob.times);
  }
  timesIn.addEventListener('input', () => { timesIn.value = timesIn.value.replace(/\D/g, ''); if (timesIn.value) setTimes(+timesIn.value); });
  timesIn.addEventListener('blur', () => setTimes(+timesIn.value));
  screens.times.__onTyped = () => setTimes(ob.times);

  /* ---------- A short first week: every week runs Monday to Sunday, so starting mid-week asks for this one's number ---------- */
  const shortIn = q('[data-ob-short]');
  const daysToSun = () => { const d = scr.__pathDate ? scr.__pathDate() : new Date(2026, 11, 2); return (7 - d.getDay()) % 7 + 1; };   // today included
  const needShort = () => ob.per === 'week' && daysToSun() < 7;
  function setShort(n) { ob.short = Math.max(1, Math.min(daysToSun(), n | 0 || 1)); shortIn.value = ob.short; }
  screens.short.__enter = () => {
    const L = daysToSun();
    q('[data-short-of]', screens.short).textContent = `of ${L} day${L === 1 ? '' : 's'}`;
    q('[data-short-hint]', screens.short).textContent = `After that, ${ob.times} ${ob.times === 1 ? 'day' : 'days'} every week.`;
    setShort(ob.short && hist.includes('short') ? ob.short : Math.min(ob.times, L));
  };
  shortIn.addEventListener('input', () => { shortIn.value = shortIn.value.replace(/\D/g, ''); if (shortIn.value) setShort(+shortIn.value); });
  shortIn.addEventListener('blur', () => setShort(+shortIn.value));

  /* ---------- in order to ---------- */
  const whyIn = q('[data-ob-why]'), whyBtn = q('[data-ob-next="why"]');
  const WHYS = [
    [/gym|lift|crunch|run|walk|steps|fit|workout|exercise|train/i, ['get ripped', 'feel stronger', 'look better', 'build muscle', 'feel confident', 'fit clothes better', 'get in shape', 'feel good']],
    [/sleep|wake|bed/i, ['wake up rested', 'have more energy', 'think clearer', 'be in a better mood', 'feel good']],
    [/smok|vape|candy|sugar|alcohol|drink/i, ['breathe easier', 'save money', 'live longer', 'feel in control', 'feel good']],
    [/read|meditat|journal|phone|mind/i, ['feel calmer', 'focus better', 'learn more', 'sleep better', 'feel good']],
    [/save|money|takeout|spend|budget|debt/i, ['build my savings', 'get out of debt', 'feel secure', 'stop stressing about money']]
  ];
  const whyList = () => (WHYS.find(([re]) => re.test(ob.goal)) || [0, ['become healthier', 'feel good', 'feel confident', 'be proud of myself', 'have more energy']])[1];
  function syncWhy() {
    const v = clean(whyIn.value).toLowerCase();
    qa('[data-why]', screens.why).forEach(b => b.classList.toggle('on', b.dataset.why === v));
    whyBtn.classList.toggle('dim', !v);
  }
  whyIn.addEventListener('input', syncWhy);
  whyIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); whyBtn.click(); } });
  screens.why.__enter = () => {
    q('[data-echo-full]').textContent = `${lower(ob.goal)} ${freq()}`;
    q('[data-why-chips]').innerHTML = whyList().map((t, k) => `<button type="button" class="sg" style="--k:${k}" data-why="${esc(t)}">${esc(t)}</button>`).join('');
    syncWhy();
  };

  /* ---------- your commitment, in one sentence ---------- */
  screens.quote.__enter = () => {
    const p = q('[data-quote]');
    p.innerHTML = `“I will <button type="button" class="ob-link" data-ob-go="will">${esc(lower(ob.goal))}</button> <button type="button" class="ob-link" data-ob-go="times">${freq()}</button> in order to <button type="button" class="ob-link" data-ob-go="why">${esc(ob.why)}</button>.”`;
    p.__tw = null; screens.quote.__typed = false;
  };

  /* ---------- the science (a short explainer plays in the card) ---------- */
  const video = q('[data-ob-video]'), cap = q('[data-vd-cap]'), vbar = q('[data-vd-bar]'), vtime = q('[data-vd-time]');
  const CAPS = ['We work harder to avoid a loss than to chase a gain.', 'Losing $20 feels about twice as strong as winning $20.', 'So your pledge tips the scale: skipping now costs more than showing up.', 'That’s leverage.'];
  let vplay = 0;
  async function play() {
    const me = ++vplay, D = reduce ? 0 : 12000, t0 = performance.now();
    video.classList.remove('ended'); video.classList.add('playing');
    const step = () => {
      if (me !== vplay) return;
      const p = D ? Math.min(1, (performance.now() - t0) / D) : 1;
      vbar.style.width = (p * 100) + '%';
      cap.textContent = CAPS[Math.min(CAPS.length - 1, Math.floor(p * CAPS.length))];
      vtime.textContent = `0:${String(Math.round(12 * (1 - p))).padStart(2, '0')}`;
      if (p < 1) requestAnimationFrame(step); else { video.classList.remove('playing'); video.classList.add('ended'); }
    };
    requestAnimationFrame(step);
  }
  video.addEventListener('click', () => { if (!video.classList.contains('playing')) play(); });

  /* ---------- the pledge ---------- */
  const COINS = [1, 5, 20, 50, 100, 250, 1000, 'other', 0];
  const amt = q('.ob-amt');
  amt.innerHTML = '<span>$</span><input type="text" inputmode="numeric" data-amt value="20" maxlength="5" aria-label="Pledge amount in dollars">';
  const amtIn = q('[data-amt]');
  q('[data-coins]').innerHTML = COINS.map(v => `<button type="button" class="ob-coin${v === 20 ? ' on' : ''}" data-coin="${v}" role="radio" aria-checked="${v === 20}">${v === 'other' ? '$__' : '$' + v}</button>`).join('');
  function setPledge(v, from) {
    ob.pledge = Math.max(0, Math.min(99999, v | 0));
    if (from !== 'input') amtIn.value = ob.pledge;
    qa('[data-coin]', screens.pledge).forEach(b => { const on = from === 'other' ? b.dataset.coin === 'other' : +b.dataset.coin === ob.pledge && b.dataset.coin !== 'other'; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    amt.classList.remove('pop'); void amt.offsetWidth; amt.classList.add('pop');
  }
  amtIn.addEventListener('input', () => { amtIn.value = amtIn.value.replace(/\D/g, ''); setPledge(+amtIn.value || 0, 'input'); });
  // slide to agree
  const sl = q('[data-slide-agree]'), knob = q('.sl-knob', sl), sfill = q('.sl-fill', sl);
  let sd = null;
  const slMax = () => sl.clientWidth - knob.offsetWidth - 12;
  const slAt = x => { knob.style.transform = `translateX(${x}px)`; sfill.style.width = (x + knob.offsetWidth + 6) + 'px'; };
  function agreed() {
    if (sl.classList.contains('ok')) return;
    slAt(slMax()); sl.classList.add('ok'); q('.sl-lbl', sl).textContent = 'Agreed';
    UI.burst && UI.burst(sl, 26, 7);
    setTimeout(() => (mode === 'add' ? finishAdd() : go('warn')), reduce ? 0 : 700);
  }
  knob.addEventListener('pointerdown', e => { if (sl.classList.contains('ok')) return; sd = { x: e.clientX, k: scr.getBoundingClientRect().width / scr.offsetWidth || 1 }; sl.classList.remove('snap'); knob.setPointerCapture(e.pointerId); });
  knob.addEventListener('pointermove', e => { if (sd) slAt(Math.max(0, Math.min(slMax(), (e.clientX - sd.x) / sd.k))); });
  const release = e => {
    if (!sd) return; const x = Math.max(0, (e.clientX - sd.x) / sd.k); sd = null;
    if (x > slMax() * .82) agreed(); else { sl.classList.add('snap'); slAt(0); }
  };
  knob.addEventListener('pointerup', release); knob.addEventListener('pointercancel', release);
  knob.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); agreed(); } });
  screens.pledge.__enter = () => { sl.classList.remove('ok', 'snap'); q('.sl-lbl', sl).textContent = 'Slide to Agree'; slAt(0); };

  /* ---------- the rule: how long you have to report ---------- */
  const graceIn = q('[data-ob-grace]');
  function setGrace(n) { ob.grace = Math.max(1, Math.min(14, n | 0 || 1)); graceIn.value = ob.grace; q('[data-grace-txt]').textContent = ob.grace; }
  graceIn.addEventListener('input', () => { graceIn.value = graceIn.value.replace(/\D/g, ''); if (graceIn.value) setGrace(+graceIn.value); });
  graceIn.addEventListener('blur', () => setGrace(+graceIn.value));

  /* ---------- the phone's own permission prompts ---------- */
  const sysEl = q('[data-sys]');
  function ask(title, body, btns) {
    q('[data-sys-t]').textContent = title; q('[data-sys-p]').textContent = body;
    q('[data-sys-btns]').innerHTML = btns.map((b, i) => `<button type="button" data-sys-b="${i}"${i === btns.length - 1 ? ' class="b"' : ''}>${esc(b)}</button>`).join('');
    sysEl.hidden = false;
    setTimeout(() => q('[data-sys-b]').focus({ preventScroll: true }), 50);
    return new Promise(r => { sysEl.onclick = e => { const b = e.target.closest('[data-sys-b]'); if (!b) return; sysEl.hidden = true; sysEl.onclick = null; r(+b.dataset.sysB); }; });
  }

  /* ---------- done: into the seed ---------- */
  function finish() {
    run++;
    scr.__startSeed && scr.__startSeed({ goal: ob.goal, times: ob.times, per: ob.per, why: ob.why, pledge: ob.pledge, grace: ob.grace, short: needShort() ? ob.short : 0 });
    setTimeout(() => { onb.hidden = true; }, reduce ? 0 : 800);
  }

  /* ---------- clicks ---------- */
  onb.addEventListener('click', async e => {
    const t = e.target; let el;
    if (t.closest('[data-ob-back]')) { backOne(); return; }
    if (t.closest('[data-ob-close]')) { closeAdd(); return; }
    if ((el = t.closest('[data-cat]'))) { ci = (ci + +el.dataset.cat + CATS.length) % CATS.length; paintCat(); return; }
    if ((el = t.closest('[data-sg]'))) { goalIn.value = el.dataset.sg; syncGoal(); return; }
    if ((el = t.closest('[data-why]'))) { whyIn.value = el.dataset.why; syncWhy(); return; }
    if ((el = t.closest('[data-per]'))) { setPer(el.dataset.per); return; }
    if ((el = t.closest('[data-n]'))) { setTimes(ob.times + +el.dataset.n); return; }
    if ((el = t.closest('[data-sn]'))) { setShort(ob.short + +el.dataset.sn); return; }
    if ((el = t.closest('[data-g]'))) { setGrace(ob.grace + +el.dataset.g); return; }
    if ((el = t.closest('[data-coin]'))) {
      if (el.dataset.coin === 'other') { setPledge(+amtIn.value || 0, 'other'); amtIn.focus(); amtIn.select(); }
      else setPledge(+el.dataset.coin);
      return;
    }
    if (t.closest('[data-ob-howmuch]')) { app && app.toast('Pick an amount that would sting a little to lose, but that you could afford.'); return; }
    if (t.closest('[data-ob-privacy]')) { app && app.toast('We never sell your data. Analytics are anonymized.'); return; }
    if ((el = t.closest('[data-ob-go]'))) { go(el.dataset.obGo, true); return; }
    if ((el = t.closest('[data-ob-skip]'))) { if (el.dataset.obSkip === 'share') finish(); else go('quote'); return; }
    if (!(el = t.closest('[data-ob-next]'))) return;
    switch (el.dataset.obNext) {
      case 'will': {
        const v = clean(goalIn.value);
        if (!v) { goalIn.classList.remove('bad'); void goalIn.offsetWidth; goalIn.classList.add('bad'); goalIn.focus(); return; }
        const changed = v !== ob.goal;
        ob.goal = v.replace(/^./, c => c.toUpperCase());
        if (changed) { if (daily(v)) { ob.per = 'day'; ob.times = 1; } else { ob.per = 'week'; ob.times = 3; } setPer(ob.per); setTimes(ob.times); }
        q('[data-echo-goal]').textContent = lower(ob.goal);
        goalIn.blur(); go('times'); break;
      }
      case 'times': setTimes(+timesIn.value); go(needShort() ? 'short' : 'why'); break;
      case 'short': setShort(+shortIn.value); go('why'); break;
      case 'why': {
        const v = clean(whyIn.value);
        if (!v) { whyIn.classList.remove('bad'); void whyIn.offsetWidth; whyIn.classList.add('bad'); whyIn.focus(); return; }
        ob.why = lower(v); whyIn.blur();
        go(mode === 'add' || hist.includes('quote') ? 'quote' : 'cookies'); break;
      }
      case 'cookies':
        ob.tracking = (await ask('Allow “Leverage” to track your activity across other companies’ apps and websites?', 'Your data will be used to suggest commitments that fit you and to improve the app.', ['Ask App Not to Track', 'Allow'])) === 1;
        go('remind'); break;
      case 'remind':
        ob.reminders = (await ask('“Leverage” Would Like to Send You Notifications', 'Notifications may include alerts, sounds and icon badges. These can be configured in Settings.', ['Don’t Allow', 'Allow'])) === 1;
        go('quote'); break;
      case 'quote': go(mode === 'add' ? 'pledge' : 'lever'); break;
      case 'lever': go('science'); break;
      case 'science': vplay++; go('pledge'); break;
      case 'warn': go('share'); break;
      case 'share': ob.share = true; finish(); break;
    }
  });
  onb.addEventListener('keydown', e => { if (e.key === 'Escape' && !sysEl.hidden) { const b = qa('[data-sys-b]')[0]; b && b.click(); } });

  // nothing scrolls the frame itself (a focused field can try)
  [scr, onb].forEach(el => el.addEventListener('scroll', () => { if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; } }));
  /* ================= A new commitment, later: the same steps, in a sheet that pulls up from the + button ================= */
  const ADD = ['will', 'times', 'short', 'why', 'quote', 'pledge'];
  const scrim = scr.querySelector('[data-onb-scrim]');
  onb.insertAdjacentHTML('afterbegin', '<span class="onb-grab" aria-hidden="true"></span><button class="onb-x" type="button" data-ob-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>');
  scr.__obAdd = () => {
    if (mode === 'add') return;
    mode = 'add'; run++; typing = null; vplay++;
    Object.assign(ob, { goal: '', times: 3, per: 'week', why: '', pledge: 20, grace: 7, short: 0 });
    goalIn.value = ''; whyIn.value = ''; ci = 0; paintCat(); setPer('week'); setTimes(3); setPledge(20); syncWhy();
    hist.length = 0;
    ADD.forEach(id => {
      const sc = screens[id]; sc.__typed = false; sc.classList.remove('typed');
      // a heading rewritten by hand (e.g. "time per...") gets wrapped for the typewriter again
      qa('[data-tw],[data-tw-html]', sc).forEach(el => { if (el.__tw && !el.contains(el.__tw[0])) el.__tw = null; });
    });
    Object.values(screens).forEach(sc => sc.classList.remove('on', 'gone'));
    onb.classList.remove('rev'); onb.classList.add('as-sheet'); onb.hidden = false;
    onb.setAttribute('role', 'dialog'); onb.setAttribute('aria-modal', 'true'); onb.setAttribute('aria-label', 'New commitment');
    if (scrim) { scrim.hidden = false; void scrim.offsetWidth; scrim.classList.add('on'); }
    cur = 'will'; screens.will.classList.add('on');
    void onb.offsetWidth; onb.classList.add('up');
    setTimeout(() => { if (mode === 'add' && cur === 'will') type(screens.will); }, reduce ? 0 : 380);
  };
  async function closeAdd() {
    if (mode !== 'add') return;
    mode = 'intro'; run++; typing = null;
    onb.classList.remove('up');
    if (scrim) scrim.classList.remove('on');
    await wait(480);
    if (mode === 'add') return;
    onb.hidden = true; onb.classList.remove('as-sheet'); onb.removeAttribute('role'); onb.removeAttribute('aria-modal');
    if (scrim) scrim.hidden = true;
    Object.values(screens).forEach(sc => sc.classList.remove('on', 'gone'));
    cur = 'car'; screens.car.classList.add('on');
  }
  function finishAdd() {
    const o = { goal: ob.goal, times: ob.times, per: ob.per, why: ob.why, pledge: ob.pledge, grace: ob.grace, short: needShort() ? ob.short : 0 };
    closeAdd().then(() => scr.__addCommitment && scr.__addCommitment(o));
  }
  if (scrim) scrim.addEventListener('click', closeAdd);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'add' && sysEl.hidden) closeAdd(); });

  // demo: skip the questions and go straight to the seed
  scr.__obSkip = () => {
    if (mode !== 'intro' || onb.hidden) return;
    run++; typing = null;
    scr.__startSeed && scr.__startSeed(null);
    onb.hidden = true;
  };
  // start: the first slide writes itself
  if (!skip) slide(0);
})();
