/* Onboarding, before the seed:
   an intro carousel, then "I will... / N times per... / in order to...", two permission asks,
   your commitment in one sentence, why leverage works, your pledge and the rule, and sharing.
   The words type themselves in, with the app's soft key tick, to lead the way; what you can tap arrives once they're written.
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
  const forced = document.documentElement.dataset.forceTheme; if (forced) stored = forced;   // a colour system that only has one mode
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
  scr.__setTheme = t => { stored = t; setTheme(t, true); };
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
        if (n % 2 && /\S/.test(c.textContent) && window.SFX) SFX('tick');   // the same soft key tick as every typewriter in the app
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
  const ob = { start: null, until: null, goal: '', base: '', neg: false, kind: 'times', days: [0, 1, 2, 3, 4, 5, 6], by: null, on: [], names: {}, times: 3, per: 'week', why: '', pledge: 20, grace: 7, short: 0, tracking: false, reminders: false, share: false };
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
    cta.classList.add('hold'); lbl.textContent = 'Continue'; progress(0);
    s.__onTyped = () => { cta.classList.remove('hold'); progress(0); };
    if (s.__typed) reveal(s); else type(s, progress);
  }
  cta.addEventListener('click', () => {
    if (cta.classList.contains('hold')) return;
    if (si < slides.length - 1) slide(si + 1); else go('will');
  });
  let sx = null;
  track.addEventListener('pointerdown', e => { sx = e.clientX; });
  track.addEventListener('pointerup', e => {
    if (sx === null) return; const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40 && !cta.classList.contains('hold')) { run++; typing = null; slide(si + (dx < 0 ? 1 : -1)); }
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
  const goalIn = q('[data-ob-goal]'), kindBtns = qa('[data-ob-kind]');
  /* I will / I won't: "I won't eat candy" is kept as "Not eat candy". Type or pick "not ..." and it flips on its own. */
  const unNot = () => {};
  const clean = v => v.trim().replace(/\s+/g, ' ');
  function paintCat() {
    q('[data-cat-name]').textContent = CATS[ci][0];
    q('[data-cat-chips]').innerHTML = CATS[ci][1].map((t, k) => `<button type="button" class="sg" style="--k:${k}" data-sg="${esc(t)}">${esc(t)}</button>`).join('');
    syncGoal();
  }
  function syncGoal() {
    const v = clean(goalIn.value).toLowerCase();
    qa('[data-sg]', screens.will).forEach(b => b.classList.toggle('on', b.dataset.sg.toLowerCase() === v));
    // how often only appears once there is a goal to put it to
    screens.will.querySelector('[data-kinds]').classList.toggle('has', !!v);
  }
  goalIn.addEventListener('input', () => { unNot(); syncGoal(); });
  goalIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goalIn.blur(); } });
  paintCat();
  screens.will.__onTyped = () => setTimeout(() => cur === 'will' && !goalIn.value && goalIn.focus({ preventScroll: true }), 500);

  /* ---------- N times per... ---------- */
  const timesIn = q('[data-ob-times]');
  const MAX = { day: 5, week: 7, fortnight: 14, month: 30 };
  const PERW = { day: 'day', week: 'week', fortnight: '2 weeks', month: 'month' };
  const freqT = () => (ob.times === 1 && ob.per !== 'week' ? (ob.per === 'day' ? 'every day' : `every ${PERW[ob.per]}`) : `${ob.times} ${ob.times === 1 ? 'time' : 'times'} per ${PERW[ob.per]}`);
  // the calendar the road runs on (day 0 is Wed, Dec 2), and today on it
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const T0 = new Date(2026, 11, 2), dOf = n => new Date(2026, 11, 2 + n), absOf = dt => Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - T0) / 864e5);
  const now = () => (scr.__pathDay ? scr.__pathDay() : 0), md = n => `${MON[dOf(n).getMonth()]} ${dOf(n).getDate()}`;
  const p2 = n => String(n).padStart(2, '0'), iso = n => { const d = dOf(n); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const fromIso = v => { const [y, m, d] = v.split('-').map(Number); return absOf(new Date(y, m - 1, d)); };
  const andList = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const daysTxt = ds => { const k = ds.slice().sort().join(''); return k === '0123456' ? 'every day' : k === '12345' ? 'every weekday' : k === '06' ? 'on weekends' : 'every ' + andList(ds.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => WD[d])); };
  const onTxt = () => { const ns = ob.on.map(d => ob.names[d] || md(d)); return ns.length > 3 ? `on ${ns.length} dates` : 'on ' + andList(ns); };
  const freq = () => (ob.kind === 'every' ? daysTxt(ob.days) : ob.kind === 'by' ? `${ob.neg ? 'until' : 'by'} ${md(ob.by)}` : ob.kind === 'on' ? onTxt() : freqT());
  const KSCR = { times: 'times', every: 'every', by: 'by', on: 'on' };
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

  /* ---------- When it runs: Starting, Until, and how many times in the first (maybe short) week, two weeks or month ---------- */
  const shortIn = q('[data-ob-short]');
  const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], PW = { week: 'week', fortnight: 'two-week period', month: 'month' };
  const PLN = { pick: null, touched: false, max: 1, i: 0, a: {}, ack: 0, ph: 'start' };   // ph: starting first, then ending   // a: which questions on this page you've answered
  const needShort = () => ob.kind === 'times' && /^(week|fortnight|month)$/.test(ob.per);
  const startDay = () => (ob.start == null ? now() : Math.max(now(), ob.start));
  // the period that holds a day: weeks run Mon-Sun; two-week periods count from one fixed Monday so everyone shares them; months are calendar months
  function perSpan(per, s) {
    if (per === 'week') { const e = s + (7 - dOf(s).getDay()) % 7; return [e - 6, e]; }
    if (per === 'fortnight') { const a0 = absOf(new Date(2025, 11, 29)), e = a0 + 14 * (Math.floor((s - a0) / 14) + 1) - 1; return [e - 13, e]; }
    const d = dOf(s), y = d.getFullYear(), m = d.getMonth(); return [absOf(new Date(y, m, 1)), absOf(new Date(y, m + 1, 0))];
  }
  function setShort(n, touch) {
    if (touch) PLN.touched = true;
    ob.short = Math.max(0, Math.min(PLN.max, isNaN(n) ? 0 : n | 0)); shortIn.value = ob.short; paintPlan();
  }
  const calPlan = makeCal(q('[data-cal="plan"]'), {
    min: () => (PLN.pick === 'start' ? now() + 1 : startDay() + 1),
    isSel: n => (PLN.pick === 'start' ? n === ob.start : n === ob.until),
    pick: n => { if (PLN.pick === 'start') { ob.start = n; PLN.touched = false; if (ob.until != null && ob.until <= n) ob.until = null; setTimeout(() => contPlan(), 360); } else { ob.until = n; setTimeout(planAuto, 360); } PLN.pick = null; paintPlan(); } });
  // the steps of this goal's plan, one at a time. Each answer is its own page; what depends on an answer is worked out when you reach it.
  function planSteps() {
    const k = ob.kind, st = [];
    if (k === 'on') return st;
    if (mode === 'add' || k === 'times' || k === 'every') st.push('when');   // starts and finishes, on one page
    if (k === 'by' && ob.neg) st.push('freq');
    if (!st.length && catchOn()) st.push('when');
    return st;
  }
  const hasPlan = () => planSteps().length > 0;
  // joining part-way through a period: the first one gets its own count, asked on the same page once you've answered
  function catchOn() { if (!needShort()) return false; const s = startDay(); return s > perSpan(ob.per, s)[0]; }
  function paintPlan() {
    const per = ob.per, s = startDay(), [a, b] = perSpan(per, s), left = b - s + 1, len = b - a + 1, w = PW[per] || 'week', now0 = ob.start == null, g = lower(ob.goal || 'do it');
    PLN.max = Math.max(1, Math.min(ob.times, left, per === 'week' ? 6 : 30));
    if (!PLN.touched) ob.short = per === 'week' ? Math.min(ob.times, left) : Math.max(1, Math.min(PLN.max, Math.round(ob.times * left / len)));
    ob.short = Math.max(0, Math.min(PLN.max, ob.short)); shortIn.value = ob.short;
    const sS = ob.kind !== 'on' && (mode === 'add' || ob.kind === 'times' || ob.kind === 'every'), sF = ob.kind === 'times' || ob.kind === 'every';
    const steps = planSteps(); PLN.i = Math.max(0, Math.min(steps.length - 1, PLN.i)); const cs = steps[PLN.i] || 'count';
    qa('[data-pl]', screens.short).forEach(btn => {
      const k = btn.dataset.pl, on = k === 'start' ? PLN.a.start && (btn.dataset.v === 'now') === (ob.start == null) : k === 'until' ? PLN.a.until && (btn.dataset.v === 'end') === (ob.until == null) : btn.dataset.v === (ob.nfreq || 'day');
      btn.classList.toggle('on', !!on); btn.setAttribute('aria-pressed', !!on);
    });
    q('[data-pl-sd]').textContent = ob.start == null ? 'On date' : `${WD[dOf(ob.start).getDay()]}, ${md(ob.start)}`;
    q('[data-pl-ud]').textContent = ob.until == null ? 'Date' : `${WD[dOf(ob.until).getDay()]}, ${md(ob.until)}`;
    const cal = q('[data-cal="plan"]'); cal.hidden = !PLN.pick || cs !== 'when'; if (!cal.hidden) calPlan.render();
    // one at a time: Starting… then, after a tap, Ending…
    if (!sS) PLN.ph = 'until'; else if (!sF) PLN.ph = 'start';
    const ph = PLN.ph, startDone = PLN.a.start && !PLN.pick;
    const H = { when: '', freq: 'How often do you check in?' };   // Starting… and Ending… head their own sections, one under the other
    const hh = q('[data-pl-h]'), ht = H[cs] || ''; if (hh.dataset.t !== ht) { hh.dataset.t = ht; hh.textContent = ht; hh.classList.remove('swap'); void hh.offsetWidth; hh.classList.add('swap'); } hh.hidden = !ht;
    q('[data-pl-cont]').hidden = !(cs === 'when' && ph === 'start' && sF && startDone);
    // the count waits for you: it shows only once every question above it is answered
    const answered = cs !== 'when' || ((!sS || PLN.a.start) && (!sF || (PLN.a.until && ph === 'until'))) && !PLN.pick;
    // the facts (today, the days left) always follow Ending; the count question only when you join part-way through a period
    const showF = cs === 'when' && answered && sF, showQ = showF && catchOn(), ackMax = PLN.ackMax = showQ ? 2 : 1;
    const fp = needShort() ? per : 'week', [, fb] = perSpan(fp, s), fl = fb - s + 1, fw = PW[fp] || 'week';
    qa('[data-pl-s]', screens.short).forEach(e => { const k = e.dataset.plS; e.hidden = k === 'count' ? !showF : k !== cs || (cs === 'when' && ((e.dataset.plP === 'start' && !sS) || (e.dataset.plP === 'until' && (!sF || ph !== 'until')))); });
    // then one short fact at a time, each waiting for your tap: today, the days left, and only then the question
    const qq = q('[data-pl-q]');
    if (PLN.ackK !== s) { PLN.ackK = s; if (PLN.ack < 2 || !showQ) PLN.ack = 0; }
    if (showF) PLN.ack = ackMax;
    PLN.ack = Math.min(PLN.ack, ackMax); qq.classList.toggle('nq', !showQ);   // the facts only change with the start day
    qq.dataset.ack = PLN.ack;
    q('[data-ln="0"]').innerHTML = now0 ? `Today is <b>${WDL[dOf(s).getDay()]}</b>.` : `You start <b>${WD[dOf(s).getDay()]}, ${md(s)}</b>.`;
    q('[data-pl-qt]').textContent = `How many times will you ${g} in ${now0 ? 'those' : 'that'} ${left === 1 ? 'day' : left + ' days'}?`;
    const dots = q('[data-pl-dots]'), dk = PLN.max + ':' + ob.short + ':' + PLN.touched;
    if (dots.dataset.k !== dk) { dots.dataset.k = dk; dots.innerHTML = Array.from({ length: PLN.max }, (_, n) => `<button type="button" class="pl-dot${PLN.touched && n + 1 === ob.short ? ' on' : ''}" data-pl-n="${n + 1}" role="radio" aria-checked="${PLN.touched && n + 1 === ob.short}">${n + 1}</button>`).join('') + `<button type="button" class="pl-zero${PLN.touched && ob.short === 0 ? ' on' : ''}" data-pl-n="0" role="radio" aria-checked="${PLN.touched && ob.short === 0}">None, start next ${w === 'two-week period' ? 'period' : w}</button>`; }
    const everyDay = (ob.kind === 'times' && ob.per === 'day') || (ob.kind === 'every' && ob.days && ob.days.length === 7);
    if (everyDay) q('[data-ln="1"]').innerHTML = now0 ? `Your first check-in is <b>today</b>, then every day after.` : `Then <b>every day</b> after that.`;
    else if (ob.kind === 'every' && ob.days && ob.days.length) {
      const wk = now0 ? 'this' : 'that', rest = [];
      for (let d = s; d <= fb; d++) if (ob.days.includes(dOf(d).getDay())) rest.push(d);
      const names = a => { const n = a.map(d => WD[dOf(d).getDay()]); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; };
      let nx = fb + 1; while (!ob.days.includes(dOf(nx).getDay())) nx++;
      const wkDays = ob.days.length;
      q('[data-ln="1"]').innerHTML = !rest.length ? `None of your days are left ${wk} week. Your first one is <b>${WD[dOf(nx).getDay()]}, ${md(nx)}</b>.`
        : rest.length === wkDays ? `You can still do ${wkDays === 1 ? 'it' : 'all of them'} ${wk} week: <b>${names(rest)}</b>.`
        : `You can only do <b>${names(rest)}</b> ${wk} week.`;
    } else q('[data-ln="1"]').innerHTML = `<b>${fl} day${fl === 1 ? '' : 's'}</b> left in ${now0 ? 'this' : 'that'} ${fw}.`;
    if (showF && !qq.classList.contains('in')) { qq.classList.add('in'); setTimeout(() => qq.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); }
    if (!showF) qq.classList.remove('in');
    q('[data-short-of]').textContent = `0–${PLN.max}`;
    const hint = q('[data-short-hint]'); hint.classList.toggle('ok', PLN.touched); hint.hidden = !PLN.touched;
    hint.innerHTML = !PLN.touched ? '' : ob.short === 0 ? `✓ Got it. You start ${WDL[dOf(b + 1).getDay()]}, ${md(b + 1)}, with the next ${w}.` : `✓ Got it: <b>${ob.short} ${ob.short === 1 ? 'time' : 'times'}</b> by ${WD[dOf(b).getDay()]}, ${md(b)}. Then ${ob.times} ${ob.times === 1 ? 'time' : 'times'} ${per === 'fortnight' ? 'every two weeks' : per === 'month' ? 'a month' : 'a week'}.`;
    q('[data-ob-next="short"]').classList.toggle('dim', !answered || (showF && PLN.ack < ackMax) || (showQ && !PLN.touched));
  }
  screens.short.__enter = () => {
    qa('[data-echo-full]').forEach(e => { e.textContent = `${lower(ob.goal)} ${freq()}`; });   // what you just chose, never a stale sentence
    const back = onb.classList.contains('rev');
    PLN.pick = null; PLN.touched = back; PLN.ph = back ? 'until' : 'start'; PLN.a = back ? { start: true, until: true } : {}; PLN.ack = back ? 2 : 0; PLN.ackK = back ? startDay() : null;
    PLN.i = back ? Math.max(0, planSteps().length - 1) : 0; paintPlan();
  };
  const planHasStart = () => ob.kind !== 'on' && (mode === 'add' || ob.kind === 'times' || ob.kind === 'every');
  const planHasEnd = () => ob.kind === 'times' || ob.kind === 'every';
  // after Starting… is answered, a tap moves on to Ending…
  function contPlan() {
    if (planSteps()[PLN.i] !== 'when' || PLN.ph !== 'start' || !planHasStart() || !planHasEnd() || !PLN.a.start || PLN.pick) return false;
    PLN.ph = 'until'; onb.classList.remove('rev'); paintPlan(); return true;
  }
  const planNext = () => {   // on to the next step, or out of the plan
    const n = planSteps().length;
    if (contPlan()) return;
    if (PLN.i < n - 1) { PLN.i++; PLN.pick = null; paintPlan(); return; }
    if (needShort()) { const s = startDay(), [, pe] = perSpan(ob.per, s), full = s <= perSpan(ob.per, s)[0]; if (full) ob.short = 0; else if (ob.short === 0) ob.start = pe + 1; }
    go('why');
  };
  // Ending answered and nothing else to ask on this page: move on by itself
  function planAuto() {
    if (cur !== 'short' || PLN.pick || PLN.ph !== 'until' || !PLN.a.until) return;
    if (q('[data-pl-q]').classList.contains('in') || q('[data-ob-next="short"]').classList.contains('dim')) return;
    planNext();
  }
  function planPick(el) {
    const w = el.dataset.pl, v = el.dataset.v;
    if (w === 'freq') { ob.nfreq = v; paintPlan(); setTimeout(planNext, 260); return; }
    if (w === 'start' || w === 'until') PLN.a[w] = true;
    if (w === 'start') { if (v === 'now') { ob.start = null; PLN.pick = null; PLN.touched = false; paintPlan(); setTimeout(() => contPlan(), 140); return; } /* Now: straight on to Ending */ PLN.pick = 'start'; calPlan.view(ob.start == null ? now() + 1 : ob.start); }
    else if (v === 'end') { ob.until = null; PLN.pick = null; paintPlan(); setTimeout(planAuto, 180); return; } else { PLN.pick = 'until'; calPlan.view(ob.until == null ? startDay() + 7 : ob.until); }
    paintPlan();
  }
  shortIn.addEventListener('input', () => { shortIn.value = shortIn.value.replace(/\D/g, ''); if (shortIn.value) setShort(+shortIn.value, true); });
  shortIn.addEventListener('blur', () => setShort(+shortIn.value, true));

  /* ---------- Every...: day, weekdays, weekends, or any days you pick ---------- */
  function setDays(ds) {
    ob.days = [...new Set(ds)].sort();
    const k = ob.days.join('');
    qa('[data-dset]', screens.every).forEach(b => { const on = b.dataset.dset === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    qa('[data-wd]', screens.every).forEach(b => { const on = ob.days.includes(+b.dataset.wd); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    q('[data-ob-next="every"]').classList.toggle('dim', !ob.days.length);
    q('[data-every-hint]').textContent = !ob.days.length ? 'Pick at least one day.' : ob.days.length === 7 ? `Every day counts. Miss one and it’s charged.` : `${ob.days.length} day${ob.days.length === 1 ? '' : 's'} a week, and only those count. Miss one and it’s charged.`;
  }
  screens.every.__enter = () => { setDays(ob.days); qa('[data-ev]', screens.every).forEach(b => b.classList.remove('on')); evFoot(); };
  const evDays = () => qa('[data-ev].on', screens.every).map(b => b.dataset.ev).filter(v => /^\d$/.test(v)).map(Number);
  const evFoot = () => { const n = evDays().length; q('[data-ev-foot]').hidden = !n; q('[data-ev-hint]').hidden = !n; };
  function pickEvery(el) {
    const v = el.dataset.ev;
    if (/^\d$/.test(v)) {                                   // a weekday: pick as many as you like (Monday and Tuesday...), then Continue
      qa('[data-ev]', screens.every).forEach(b => { if (!/^\d$/.test(b.dataset.ev)) b.classList.remove('on'); });
      el.classList.toggle('on'); ob.kind = 'every'; const ds = evDays(); if (ds.length) setDays(ds); evFoot(); return;
    }
    qa('[data-ev]', screens.every).forEach(b => b.classList.toggle('on', b === el)); evFoot();
    if (v === 'week' || v === 'fortnight' || v === 'month') { ob.kind = 'times'; setPer(v); ob.per = v; setTimes(1); }
    else if (v === 'year') { ob.kind = 'on'; const t = now(); ob.on = [t, t + 365, t + 730]; ob.names = {}; }   // once a year: the same date, each year
    else { ob.kind = 'every'; setDays(v === 'day' ? [0, 1, 2, 3, 4, 5, 6] : [+v]); }
    setTimeout(() => { if (cur === 'every') go(hasPlan() ? 'short' : 'why'); }, 320);
  }

  /* ---------- By...: one result by a date. "I won't ... by Dec 31" means every day until then. ---------- */
  const byIn = q('[data-ob-by]');
  function byPicks() {
    const t = now(), dt = dOf(t), sun = t + ((7 - dt.getDay()) % 7 || 7);
    let eom = absOf(new Date(dt.getFullYear(), dt.getMonth() + 1, 0)); if (eom - t < 3) eom = absOf(new Date(dt.getFullYear(), dt.getMonth() + 2, 0));
    const m3 = absOf(new Date(dt.getFullYear(), dt.getMonth() + 3, dt.getDate()));
    return [['This Sunday', sun], ['In 2 weeks', t + 14], ['End of month', eom], ['In 3 months', m3]];
  }
  function setBy(n) {
    ob.by = Math.max(now() + 1, n | 0);
    qa('[data-byq]', screens.by).forEach(b => { const on = +b.dataset.byq === ob.by; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    byIn.value = iso(ob.by);
    const left = ob.by - now();
    q('[data-by-hint]').textContent = ob.neg ? `Every day until ${WD[dOf(ob.by).getDay()]}, ${md(ob.by)} (${left + 1} days). Slip once and it’s charged.` : `Done once, any day before ${WD[dOf(ob.by).getDay()]}, ${md(ob.by)}. That’s ${left} days.`;
  }
  screens.by.__enter = () => {
    const h = q('[data-by-h]'), want = 'By...'; h.hidden = ob.neg;      // a "won't" just shows the calendar
    if (h.textContent !== want) { h.textContent = want; h.__tw = null; screens.by.__typed = false; }
    const P = byPicks();
    q('[data-by-picks]').innerHTML = P.map(([w, n]) => `<button type="button" class="ob-per" data-byq="${n}" role="radio" aria-checked="false">${w}<i>${WD[dOf(n).getDay()]}, ${md(n)}</i></button>`).join('');
    byIn.min = iso(now() + 1);
    setBy(ob.by != null && ob.by > now() ? ob.by : P[2][1]);
    calBy.view(ob.by);
  };
  byIn.addEventListener('change', () => { if (byIn.value) setBy(fromIso(byIn.value)); });

  /* ---------- A month calendar: tap a day ---------- */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function makeCal(host, o) {
    let vm = null;
    const first = n => { const d = dOf(n); return new Date(d.getFullYear(), d.getMonth(), 1); };
    const render = () => {
      if (!vm) vm = first(o.min());
      const y = vm.getFullYear(), m = vm.getMonth(), off = vm.getDay(), dim = new Date(y, m + 1, 0).getDate(), rows = Math.ceil((off + dim) / 7), today = now();
      const c0 = first(o.min()), canPrev = vm > c0, canNext = (y - c0.getFullYear()) * 12 + m - c0.getMonth() < 24;
      let cells = '';
      for (let i = 0; i < rows * 7; i++) {
        const dt = new Date(y, m, 1 - off + i), n = absOf(dt), inM = dt.getMonth() === m, ok = inM && n >= o.min(), sel = ok && o.isSel(n);
        cells += `<button type="button" class="cd${inM ? '' : ' out'}${n === today ? ' today' : ''}${sel ? ' on' : ''}" ${ok ? `data-cd="${n}"` : 'disabled'} aria-label="${WD[dt.getDay()]}, ${MONTHS[dt.getMonth()]} ${dt.getDate()}" aria-pressed="${sel}">${dt.getDate()}</button>`;
      }
      host.innerHTML = `<div class="cal-h"><button type="button" class="cal-n" data-cm="-1" aria-label="Previous month"${canPrev ? '' : ' disabled'}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><b>${MONTHS[m]} ${y}</b><button type="button" class="cal-n" data-cm="1" aria-label="Next month"${canNext ? '' : ' disabled'}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>
        <div class="cal-w">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<i>${d}</i>`).join('')}</div><div class="cal-g">${cells}</div>`;
    };
    host.addEventListener('click', e => {
      const t = e.target; let el;
      if ((el = t.closest('[data-cm]'))) { vm = new Date(vm.getFullYear(), vm.getMonth() + +el.dataset.cm, 1); render(); return; }
      if ((el = t.closest('[data-cd]'))) o.pick(+el.dataset.cd);
    });
    return { render, view: n => { vm = first(Math.max(n, o.min())); render(); } };
  }
  const calBy = makeCal(q('[data-cal="by"]'), { min: () => now() + 1, isSel: n => n === ob.by, pick: n => { setBy(n); calBy.render(); setTimeout(() => { if (cur === 'by') go(hasPlan() ? 'short' : 'why'); }, 320); } });
  const calOn = makeCal(q('[data-cal="on"]'), { min: () => now(), isSel: n => ob.on.includes(n), pick: n => toggleOn(n) });

  /* ---------- On...: holidays (the next time each comes round) and any date you add ---------- */
  const onIn = q('[data-ob-on]');
  const HOL = [['Christmas Eve', 11, 24], ['Christmas', 11, 25], ['New Year’s Eve', 11, 31], ['New Year’s Day', 0, 1], ['Valentine’s Day', 1, 14], ['Halloween', 9, 31], ['Independence Day', 6, 4]];
  const holidays = () => HOL.map(([w, m, d]) => { const t = now(); let n = absOf(new Date(dOf(t).getFullYear(), m, d)); if (n < t) n = absOf(new Date(dOf(t).getFullYear() + 1, m, d)); return [w, n]; }).sort((a, b) => a[1] - b[1]).slice(0, 6);
  function paintOn() {
    const H = holidays(), hn = H.map(h => h[1]), own = ob.on.filter(d => !hn.includes(d));
    q('[data-on-chips]').innerHTML = H.map(([w, n], k) => `<button type="button" class="sg${ob.on.includes(n) ? ' on' : ''}" style="--k:${k}" data-onq="${n}" data-onw="${esc(w)}" aria-pressed="${ob.on.includes(n)}">${esc(w)}<i>${md(n)}</i></button>`).join('')
      + own.map(n => `<button type="button" class="sg on" data-onq="${n}" aria-pressed="true">${md(n)}<i>×</i></button>`).join('');
    q('[data-on-n]').textContent = ob.on.length ? `${ob.on.length} picked` : '';
    qa('[data-ob-next="on"]').forEach(b => b.classList.toggle('dim', !ob.on.length));
    calOn.render();
  }
  function toggleOn(n, w) {
    if (ob.on.includes(n)) { ob.on = ob.on.filter(x => x !== n); delete ob.names[n]; }
    else { ob.on = ob.on.concat(n).sort((a, b) => a - b); if (w) ob.names[n] = w; }
    paintOn();
  }
  screens.on.__enter = () => { onIn.min = iso(now()); onIn.value = ''; calOn.view(ob.on[0] || now()); paintOn(); };
  onIn.addEventListener('change', () => { if (!onIn.value) return; const n = fromIso(onIn.value); if (n >= now() && !ob.on.includes(n)) toggleOn(n); onIn.value = ''; });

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
    qa('[data-echo-full]').forEach(e => { e.textContent = `${lower(ob.goal)} ${freq()}`; });
    q('[data-why-chips]').innerHTML = whyList().map((t, k) => `<button type="button" class="sg" style="--k:${k}" data-why="${esc(t)}">${esc(t)}</button>`).join('');
    syncWhy();
  };

  /* ---------- your commitment, in one sentence ---------- */
  screens.quote.__enter = () => {
    const p = q('[data-quote]');
    p.innerHTML = `“I will <button type="button" class="ob-link" data-ob-go="will">${esc(lower(ob.goal))}</button> <button type="button" class="ob-link" data-ob-go="${KSCR[ob.kind]}">${esc(freq())}</button> in order to <button type="button" class="ob-link" data-ob-go="why">${esc(ob.why)}</button>.”`;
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
  const slMax = () => sl.clientWidth - knob.offsetWidth - 2 * knob.offsetLeft;   // the same room on the right as on the left
  const slAt = x => { knob.style.transform = `translateX(${x}px)`; sfill.style.width = (x + knob.offsetWidth + 2 * knob.offsetLeft) + 'px'; };
  function agreed() {
    window.SFX && SFX('stamp');
    if (sl.classList.contains('ok')) return;
    slAt(slMax()); sl.classList.add('ok'); q('.sl-lbl', sl).textContent = 'Agreed';
    UI.burst && UI.burst(sl, 26, 7);
    setTimeout(() => (mode === 'add' ? finishAdd() : go('share')), reduce ? 0 : 700);   // the warning now waits on the road, behind an i
  }
  knob.addEventListener('pointerdown', e => { if (sl.classList.contains('ok')) return; sd = { x: e.clientX, k: scr.getBoundingClientRect().width / scr.offsetWidth || 1 }; sl.classList.remove('snap'); knob.setPointerCapture(e.pointerId); });
  knob.addEventListener('pointermove', e => { if (sd) slAt(Math.max(0, Math.min(slMax(), (e.clientX - sd.x) / sd.k))); });
  const release = e => {
    if (!sd) return; const x = Math.max(0, (e.clientX - sd.x) / sd.k); sd = null;
    if (x > slMax() * .82) agreed(); else { sl.classList.add('snap'); slAt(0); }
  };
  knob.addEventListener('pointerup', release); knob.addEventListener('pointercancel', release);
  knob.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); agreed(); } });
  // the pledge writes itself, slowly, with nothing to tap: the amount slides in, the sentence and your goal type out,
  // the amounts slide in, each promise types out, then the slider slides in. A tap only hurries it along.
  const pzs = () => qa('[data-pz]', screens.pledge);
  let pzRun = 0;
  async function pledgeSeq() {
    const me = ++pzRun, live = () => me === pzRun && cur === 'pledge';
    const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    for (const el of pzs()) {
      if (!live()) return;
      if (el.hasAttribute('data-ptw')) {
        el.__tw = null; const cs = prep(el); el.classList.add('on');
        let prev = null, n = 0;
        for (const c of cs) {
          if (!live()) return;
          if (prev) prev.classList.remove('cur'); c.classList.add('on', 'cur'); prev = c; n++;
          if (n % 2 && /\S/.test(c.textContent) && window.SFX) SFX('tick');
          const ch = c.textContent; await sleep(/[.:!?]/.test(ch) ? 160 : ch === ',' ? 110 : 42);
        }
        if (prev) setTimeout(() => prev.classList.remove('cur'), 500);
        await sleep(260);
      } else { el.classList.add('on'); await sleep(el.matches('.pl-coins') ? 900 : 520); }
    }
  }
  function pledgeAll() { pzRun++; pzs().forEach(el => { el.classList.add('on'); if (el.hasAttribute('data-ptw')) { el.__tw = el.__tw || prep(el); el.__tw.forEach(c => { c.classList.add('on'); c.classList.remove('cur'); }); } }); }
  screens.pledge.addEventListener('pointerdown', e => { if (cur === 'pledge' && screens.pledge.classList.contains('typed') && !e.target.closest('button,input,[data-coin],.ob-slide,a')) pledgeAll(); });
  // "my goal" is a link: a tap shows the goal in a small pop-up, another tap hides it
  const gpop = q('[data-goalpop]'), gbtn = q('[data-mygoal]');
  function goalPop(on) { if (!gpop) return; gpop.hidden = !on; gbtn.setAttribute('aria-expanded', on); gbtn.classList.toggle('on', on); }
  gbtn && gbtn.addEventListener('click', e => { e.stopPropagation(); window.SFX && SFX('soft'); goalPop(gpop.hidden); });
  screens.pledge.__onTyped = () => { if (onb.classList.contains('rev')) pledgeAll(); else pledgeSeq(); };
  screens.pledge.__enter = () => {
    sl.classList.remove('ok', 'snap'); q('.sl-lbl', sl).textContent = 'Slide to Agree'; slAt(0);
    const gq = q('[data-mygoal-q]'); if (gq) { gq.textContent = `${lower(ob.goal || 'my goal')} ${freq()}`; }
    goalPop(false);
    qa('.ob-coin', screens.pledge).forEach((c, i) => c.style.setProperty('--i', i));
    pzRun++; pzs().forEach(el => el.classList.remove('on'));
  };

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
  const pack = () => ({ goal: ob.goal, kind: ob.kind, days: ob.days.slice(), by: ob.by, on: ob.on.slice(), names: Object.assign({}, ob.names),
    times: ob.times, per: ob.per, why: ob.why, pledge: ob.pledge, grace: ob.grace, short: needShort() ? ob.short : 0, start: ob.kind === 'on' ? null : ob.start, until: ob.kind === 'times' || ob.kind === 'every' ? ob.until : null, nfreq: ob.kind === 'by' && ob.neg ? ob.nfreq || 'day' : null });
  function finish() {
    run++;
    scr.__startSeed && scr.__startSeed(pack());
    setTimeout(() => { onb.hidden = true; }, reduce ? 0 : 800);
  }

  /* ---------- clicks ---------- */
  onb.addEventListener('click', async e => {
    const t = e.target; let el;
    if (t.closest('[data-ob-back]')) { if (cur === 'short' && planSteps()[PLN.i] === 'when' && PLN.ph === 'until' && planHasStart() && planHasEnd()) { PLN.ph = 'start'; PLN.pick = null; onb.classList.add('rev'); paintPlan(); return; } if (cur === 'short' && PLN.i > 0) { PLN.i--; PLN.pick = null; onb.classList.add('rev'); paintPlan(); return; } backOne(); return; }
    if (t.closest('[data-ob-close]')) { closeAdd(); return; }
    if ((el = t.closest('[data-cat]'))) { ci = (ci + +el.dataset.cat + CATS.length) % CATS.length; paintCat(); return; }
    if ((el = t.closest('[data-sg]'))) { goalIn.value = el.dataset.sg; syncGoal(); return; }
    if ((el = t.closest('[data-ev]'))) { pickEvery(el); return; }
    if (t.closest('[data-ev-go]')) { if (evDays().length) { setDays(evDays()); go(hasPlan() ? 'short' : 'why'); } return; }
    if ((el = t.closest('[data-dset]'))) { setDays(el.dataset.dset.split('').map(Number)); return; }
    if ((el = t.closest('[data-wd]'))) { const d = +el.dataset.wd; setDays(ob.days.includes(d) ? ob.days.filter(x => x !== d) : ob.days.concat(d)); return; }
    if ((el = t.closest('[data-byq]'))) { setBy(+el.dataset.byq); return; }
    if (t.closest('.ob-datef') && !t.matches('input')) { const d = t.closest('.ob-datef').querySelector('input'); try { d.showPicker(); } catch (err) { d.focus(); } return; }
    if ((el = t.closest('[data-onq]'))) { toggleOn(+el.dataset.onq, el.dataset.onw); return; }
    if ((el = t.closest('[data-why]'))) { whyIn.value = el.dataset.why; syncWhy(); return; }
    if ((el = t.closest('[data-per]'))) { setPer(el.dataset.per); return; }
    if ((el = t.closest('[data-n]'))) { setTimes(ob.times + +el.dataset.n); return; }
    if ((el = t.closest('[data-pl-n]'))) { setShort(+el.dataset.plN, true); return; }
    if ((el = t.closest('[data-sn]'))) { setShort(ob.short + +el.dataset.sn, true); return; }
    if ((el = t.closest('[data-pl]'))) { planPick(el); return; }
    if (cur === 'short' && t.closest('.ob-scr[data-ob="short"]') && !t.closest('[data-ob-back],.ob-echo,.ob-cal,[data-ob-next]') && contPlan()) return;
    if (cur === 'short' && PLN.ack < (PLN.ackMax || 2) && t.closest('.ob-scr[data-ob="short"]') && q('[data-pl-q]').classList.contains('in') && !t.closest('[data-ob-back],.ob-echo')) { PLN.ack++; paintPlan(); const l = q(`[data-ln="${PLN.ack}"]`); if (PLN.ack === 2) q('[data-pl-qt]').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if ((el = t.closest('[data-g]'))) { setGrace(ob.grace + +el.dataset.g); return; }
    if ((el = t.closest('[data-coin]'))) {
      if (el.dataset.coin === 'other') { setPledge(+amtIn.value || 0, 'other'); amtIn.focus(); amtIn.select(); }
      else setPledge(+el.dataset.coin);
      return;
    }
    if (t.closest('[data-ob-howmuch]')) { app && app.toast('Pick an amount that would sting a little to lose, but that you could afford.'); return; }
    if (t.closest('[data-ob-privacy]')) { app && app.toast('We never sell your data. Analytics are anonymized.'); return; }
    if (t.closest('[data-ob-shareicon]')) { ob.share = true; doShare(); return; }   // the icon shares too
    if ((el = t.closest('[data-ob-go]'))) { go(el.dataset.obGo, true); return; }
    if ((el = t.closest('[data-ob-skip]'))) { if (el.dataset.obSkip === 'share') go('cookies'); else go('quote'); return; }
    if (!(el = t.closest('[data-ob-next]'))) return;
    switch (el.dataset.obNext) {
      case 'will': {
        const v = clean(goalIn.value);
        if (!v) { goalIn.classList.remove('bad'); void goalIn.offsetWidth; goalIn.classList.add('bad'); goalIn.focus(); return; }
        ob.neg = /^(not|no|never|don'?t|won'?t|quit|stop|avoid|cut)\b/i.test(v);
        const full = v.replace(/^./, c => c.toUpperCase()), changed = full !== ob.goal;
        ob.goal = full; ob.kind = el.dataset.obKind || 'times';
        if (changed) { if (daily(v) || ob.neg) { ob.per = 'day'; ob.times = 1; } else { ob.per = 'week'; ob.times = 3; } setPer(ob.per); setTimes(ob.times); ob.days = daily(v) || ob.neg ? [0, 1, 2, 3, 4, 5, 6] : [1, 3, 5]; }
        qa('[data-echo-goal]').forEach(e => { e.textContent = lower(ob.goal); });
        goalIn.blur(); go(KSCR[ob.kind]); break;
      }
      case 'times': setTimes(+timesIn.value); go(hasPlan() ? 'short' : 'why'); break;
      case 'short': if (!q('[data-ob-next="short"]').classList.contains('dim')) planNext(); break;
      case 'every': if (!ob.days.length) return; go(hasPlan() ? 'short' : 'why'); break;
      case 'by': if (byIn.value) setBy(fromIso(byIn.value)); go(hasPlan() ? 'short' : 'why'); break;
      case 'on': if (!ob.on.length) { app && app.toast('Pick at least one date.'); return; } go('why'); break;
      case 'why': {
        const v = clean(whyIn.value);
        if (!v) { whyIn.classList.remove('bad'); void whyIn.offsetWidth; whyIn.classList.add('bad'); whyIn.focus(); return; }
        ob.why = lower(v); whyIn.blur();
        go(mode === 'add' || hist.includes('quote') ? 'quote' : 'remind'); break;
      }
      case 'cookies':
        ob.tracking = (await ask('Allow “Leverage” to track your activity across other companies’ apps and websites?', 'Your data will be used to suggest commitments that fit you and to improve the app.', ['Ask App Not to Track', 'Allow'])) === 1;
        finish(); break;                                                     // cookies is the last page now
      case 'remind':
        ob.reminders = (await ask('“Leverage” Would Like to Send You Notifications', 'Notifications may include alerts, sounds and icon badges. These can be configured in Settings.', ['Don’t Allow', 'Allow'])) === 1;
        go('quote'); break;
      case 'quote': go(mode === 'add' ? 'pledge' : 'science'); break;   // "We'll use Leverage" and the video are one page now
      case 'lever': go('science'); break;
      case 'science': vplay++; go('pledge'); break;
      case 'warn': go('share'); break;
      case 'share': ob.share = true; doShare(); go('cookies'); break;
    }
  });
  onb.addEventListener('keydown', e => { if (e.key === 'Escape' && !sysEl.hidden) { const b = qa('[data-sys-b]')[0]; b && b.click(); } });

  // nothing scrolls the frame itself (a focused field can try)
  [scr, onb].forEach(el => el.addEventListener('scroll', () => { if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; } }));
  function doShare() {
    const txt = `I just committed to ${lower(ob.goal || 'a new goal')} with Leverage. Hold me to it!`;
    try { (document.getElementById('wscr') || document).dispatchEvent(new CustomEvent('lev:shared')); } catch (e) {}
    if (navigator.share) navigator.share({ title: 'My commitment', text: txt }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => app && app.toast('Copied. Paste it anywhere to share.'), () => {});
  }
  /* ================= A new commitment, later: the same steps, in a sheet that pulls up from the + button ================= */
  const ADD = ['will', 'times', 'every', 'by', 'on', 'short', 'why', 'quote', 'pledge'];
  const scrim = scr.querySelector('[data-onb-scrim]');
  onb.insertAdjacentHTML('afterbegin', '<span class="onb-grab" aria-hidden="true"></span><button class="onb-x" type="button" data-ob-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>');
  scr.__obAdd = () => {
    if (mode === 'add') return;
    mode = 'add'; run++; typing = null; vplay++;
    Object.assign(ob, { nfreq: null, goal: '', kind: 'times', days: [0, 1, 2, 3, 4, 5, 6], by: null, on: [], names: {}, times: 3, per: 'week', why: '', pledge: 20, grace: 7, short: 0, start: null, until: null });
    goalIn.value = ''; ob.neg = false; syncGoal(); whyIn.value = ''; ci = 0; paintCat(); setPer('week'); setTimes(3); setPledge(20); syncWhy();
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
    const o = pack();
    closeAdd().then(() => scr.__addCommitment && scr.__addCommitment(o));
  }
  if (scrim) scrim.addEventListener('click', closeAdd);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'add' && sysEl.hidden) closeAdd(); });

  // airtight: while the questions are up, nothing behind them can be tapped, focused or pressed
  const syncInert = () => {
    const up = (scr.dataset.phase === 'onb' && !onb.classList.contains('as-sheet')) || (onb.classList.contains('as-sheet') && !onb.hidden);
    [...scr.children].forEach(el => { if (el === onb || el === scrim || el.classList.contains('island') || el.classList.contains('aurora') || el.classList.contains('sys')) return; el.inert = up; });
  };
  new MutationObserver(syncInert).observe(scr, { attributes: true, attributeFilter: ['data-phase'] });
  new MutationObserver(syncInert).observe(onb, { attributes: true, attributeFilter: ['class', 'hidden'] });
  syncInert();

  // demo: skip the questions and go straight to the seed
  scr.__obSkip = () => {
    if (mode !== 'intro' || onb.hidden) return;
    run++; typing = null;
    scr.__startSeed && scr.__startSeed(null);
    onb.hidden = true;
  };
  // start: the first slide writes itself
  const splash = q('[data-splash]');
  if (!skip) {
    cta.classList.add('hold'); screens.car.classList.add('wait');
    // the loading screen runs on its own; a light sound plays with it where the browser allows sound before a tap,
    // and otherwise starts from the first touch while it is still showing
    splash.addEventListener('pointerdown', () => { window.SFX && SFX.unlock && SFX.unlock(); });
    spScene(splash);
    new Promise(r => { const chk = () => splash.classList.contains('go') ? r() : requestAnimationFrame(chk); chk(); }).then(() => wait(6800)).then(() => { slide(0); splash.classList.add('out'); screens.car.classList.remove('wait'); return wait(550); }).then(() => { splash.hidden = true; });
  } else splash.hidden = true;

  // the loading scene, played on a clock: a seed rests on the short end of a seesaw, someone drops out of the sky onto the
  // long end, the seed flies up and over, lands, and grows into a tree. Each beat has its own small sound.
  function spScene(root) {
    const svg = root.querySelector('.sp-scene svg'); if (!svg) return;
    const $ = c => svg.querySelector(c), $$ = c => [...svg.querySelectorAll(c)];
    const ground = $('.sc-ground'), saw = $('.sc-saw'), plank = $('.sc-plank'), seed = $('.sc-seed'), man = $('.sc-man'), arms = $('.sc-arms'), legs = $('.sc-legs'), spd = $('.sc-spd'),
      trail = $('.sc-trail'), mound = $('.sc-mound'), sprout = $('.sc-sprout'), trunk = $('.sc-trunk'), brs = $$('.sc-br'), can = $$('.sc-can circle'), dust = $$('.sc-dust circle');
    const PX = 170, PY = 182, D = Math.PI / 180, A0 = -34.8, A1 = 14.2;
    const at = (a, lx, ly) => { const r = a * D, c = Math.cos(r), n = Math.sin(r); return [PX + lx * c - ly * n, PY + lx * n + ly * c]; };
    const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, seg = (t, a, b) => cl((t - a) / (b - a));
    const eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x, back = x => { const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const S0 = at(A1, -33, -8), E = [70, 202], C = [118, -130];
    const beats = [[.1, 'spAir'], [1.0, 'spFall'], [1.55, 'spLand'], [1.68, 'spLaunch'], [2.72, 'spPlant'], [3.05, 'spSprout'], [4.15, 'spGrow'], [4.35, 'spSig']];
    let fired = 0;
    const draw = t => {
      ground.style.strokeDashoffset = 1 - eo(seg(t, 0, .7));
      saw.style.opacity = seed.style.opacity = eo(seg(t, .3, .8));
      // the plank: resting short-end-down, then slammed the other way with a small bounce
      const k = eo(seg(t, 1.55, 1.68)), bb = seg(t, 1.68, 2.05), a = (t < 1.55 ? A0 : A0 + (A1 - A0) * k) - 5 * Math.sin(bb * Math.PI) * (1 - bb);
      plank.setAttribute('transform', `translate(${PX} ${PY}) rotate(${a.toFixed(2)})`);
      // the person: falls in, rides the end down, hops when the tree is up
      const land = at(A0, 86, -3);
      let mx, my, crouch = 0;
      if (t < 1.55) { const f = ei(seg(t, 1.0, 1.55)); mx = land[0] + 8 * (1 - f); my = land[1] - 230 * (1 - f); }
      else { const e = at(a, 86, -3); mx = e[0]; my = e[1]; crouch = Math.max(0, 1 - seg(t, 1.55, 2.0)) * Math.sin(seg(t, 1.55, 2.0) * Math.PI); }
      const hop = seg(t, 4.75, 5.15); my -= Math.sin(hop * Math.PI) * 14;
      man.style.opacity = t < 1.0 ? 0 : 1;
      man.setAttribute('transform', `translate(${mx.toFixed(1)} ${my.toFixed(1)})`);
      const up = t < 1.55 || (hop > 0 && hop < 1) || t > 5.15;
      arms.setAttribute('d', up ? 'M-11 -39L0 -24L11 -39' : 'M-10 -13L0 -24L10 -13');
      legs.setAttribute('d', crouch > .05 ? `M-9 0L0 ${(-11 + crouch * 5).toFixed(1)}L9 0` : 'M-7 0L0 -11L7 0');
      spd.style.opacity = t > 1.0 && t < 1.55 ? .7 : 0;
      // the seed: rides the short end, then flies the arc and plants itself
      const f = seg(t, 1.68, 2.72);
      let sx, sy, rot = 0, so = 1, sry = 5;
      if (t < 1.68) { const p = at(a, -33, -8); sx = p[0]; sy = p[1]; rot = a; }
      else { const u = f, v = 1 - u; sx = v * v * S0[0] + 2 * v * u * C[0] + u * u * E[0]; sy = v * v * S0[1] + 2 * v * u * C[1] + u * u * E[1]; rot = A1 + u * 540; }
      const sink = seg(t, 2.72, 3.0); sy += sink * 7; so = 1 - sink; sry = 6 - sink * 2;
      seed.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${rot.toFixed(1)})`); seed.setAttribute('ry', sry); if (t > 1) seed.style.opacity = so;
      let td = ''; for (let i = 0; i <= 40 && i / 40 <= f; i++) { const u = i / 40, v = 1 - u; td += (i ? 'L' : 'M') + (v * v * S0[0] + 2 * v * u * C[0] + u * u * E[0]).toFixed(1) + ' ' + (v * v * S0[1] + 2 * v * u * C[1] + u * u * E[1]).toFixed(1); } trail.setAttribute('d', f > 0 ? td : ''); trail.style.opacity = .45 * (1 - seg(t, 2.8, 3.4));
      // landing: dust and a small mound
      const dp = seg(t, 2.72, 3.25);
      dust.forEach((c, i) => { const ang = [-150, -110, -70, -30][i] * D, r = 6 + eo(dp) * 22; c.setAttribute('cx', (E[0] + Math.cos(ang) * r).toFixed(1)); c.setAttribute('cy', (204 + Math.sin(ang) * r * .6).toFixed(1)); c.style.opacity = dp > 0 && dp < 1 ? (1 - dp) * .8 : 0; });
      mound.style.opacity = eo(seg(t, 2.75, 3.0));
      // growth: sprout, then trunk and branches, then the crown pops
      const sp = seg(t, 3.05, 3.45), spOut = seg(t, 3.7, 4.0);
      sprout.style.opacity = (sp > 0 ? 1 : 0) * (1 - spOut);
      sprout.setAttribute('transform', `translate(70 206) scale(${back(sp).toFixed(3)}) translate(-70 -206)`);
      const tk = eo(seg(t, 3.5, 4.3));
      trunk.style.strokeDashoffset = 1 - tk; trunk.style.strokeWidth = 4 + tk * 3;
      brs.forEach((b, i) => { b.style.strokeDashoffset = 1 - eo(seg(t, 3.9 + i * .1, 4.4 + i * .1)); });
      can.forEach((c, i) => { const p = seg(t, 4.15 + i * .09, 4.6 + i * .09); c.style.opacity = p > 0 ? 1 : 0; c.style.transform = `scale(${back(p).toFixed(3)})`; });
      while (fired < beats.length && t >= beats[fired][0]) { const n = beats[fired++][1]; if (t - beats[fired - 1][0] < .25 && window.SFX && SFX.ready && SFX.ready()) SFX(n); }
    };
    svg.__draw = t => { fired = beats.length; draw(t); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { fired = beats.length; draw(6); svg.parentNode.classList.add('go'); root.classList.add('go'); return; }
    // start the clock on the first painted frame, so a slow load never shows a half-built scene or skips the start
    draw(0);
    // the 3D sunset version of the same scene: loads while the home screen shows; if it can't, the line drawing plays
    const i3p = window.LevIntro3D ? window.LevIntro3D(root) : Promise.resolve(null);
    const muted = (() => { try { return sessionStorage.getItem('lev-mute') === '1'; } catch (e) { return false; } })();
    // a phone home screen first: tapping the Leverage icon opens the app (that tap is also what lets the browser play sound)
    if (!navigator.webdriver && !root.__homeShown) {
      root.__homeShown = true;
      const now = new Date(), tm = now.getHours() % 12 || 12, mm = String(now.getMinutes()).padStart(2, '0');
      const hs = document.createElement('div'); hs.className = 'hs';
      hs.innerHTML = `<div class="hs-bar"><b>${tm}:${mm}</b><span><i></i><i></i><i></i><em></em></span></div>
        <div class="hs-grid"><button type="button" class="hs-app hs-lev" aria-label="Open Leverage"><i><svg viewBox="0 0 120 120" width="60" height="60" aria-hidden="true"><defs>
<linearGradient id="lvBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4C86FF"/><stop offset=".55" stop-color="#3A3FC8"/><stop offset="1" stop-color="#1B145E"/></linearGradient>
<radialGradient id="lvGlow" cx=".72" cy=".3" r=".5"><stop offset="0" stop-color="#9FD0FF" stop-opacity=".75"/><stop offset="1" stop-color="#9FD0FF" stop-opacity="0"/></radialGradient>
<linearGradient id="lvPlank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#CFE2FF"/></linearGradient>
<radialGradient id="lvSeed" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#E9FFE0"/><stop offset=".5" stop-color="#7BE38E"/><stop offset="1" stop-color="#1F9A4E"/></radialGradient>
<linearGradient id="lvGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C7B4FF" stop-opacity=".55"/><stop offset=".5" stop-color="#8B5CF6" stop-opacity="0"/></linearGradient></defs>
<rect width="120" height="120" fill="url(#lvBg)"/><rect width="120" height="120" fill="url(#lvGlow)"/>
<path d="M0 0H120V54C80 44 40 64 0 52Z" fill="url(#lvGloss)"/>
<g fill="#fff" opacity=".8"><circle cx="24" cy="22" r="1.4"/><circle cx="96" cy="66" r="1.1"/><circle cx="40" cy="14" r=".9"/><circle cx="104" cy="16" r="1"/></g>
<path d="M28 80 C 40 50, 62 30, 86 30" fill="none" stroke="#BFE0FF" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7" opacity=".9"/>
<path d="M20 94 L100 70" stroke="url(#lvPlank)" stroke-width="7" stroke-linecap="round"/>
<path d="M60 84 L49 102 H71 Z" fill="#8DB8FF"/><path d="M60 84 L49 102 H60 Z" fill="#6E97E8"/>
<rect x="34" y="102" width="52" height="4" rx="2" fill="#0E0B3A" opacity=".45"/>
<circle cx="26" cy="85" r="7" fill="#fff" opacity=".95"/>
<g transform="translate(88 28) rotate(25)"><ellipse rx="8.5" ry="11" fill="url(#lvSeed)"/><path d="M0 -10 C 3 -4, 3 4, 0 10" stroke="#1F7A3E" stroke-width="1.2" fill="none" opacity=".6"/></g>
<circle cx="88" cy="28" r="17" fill="none" stroke="#9FFFB8" stroke-width="1.2" opacity=".35"/></svg></i><b>Leverage</b></button></div>
        <div class="hs-hint">Tap Leverage to open</div>`;
      root.appendChild(hs);
      const lev = hs.querySelector('.hs-lev');
      lev.addEventListener('click', () => {
        if (hs.classList.contains('open')) return;
        try { window.SFX && SFX.ready && !SFX.ready() && SFX('soft'); } catch (e) {}
        // the icon grows into the screen, the way an app opens
        const r = lev.querySelector('i').getBoundingClientRect(), R0 = root.getBoundingClientRect(), z = document.createElement('div'); z.className = 'hs-zoom';
        z.style.cssText = `left:${r.left - R0.left}px;top:${r.top - R0.top}px;width:${r.width}px;height:${r.height}px`; root.appendChild(z);
        hs.classList.add('open');
        requestAnimationFrame(() => requestAnimationFrame(() => { z.style.cssText = 'left:0;top:0;width:100%;height:100%;border-radius:0'; }));
        setTimeout(() => { hs.remove(); z.classList.add('out'); setTimeout(() => z.remove(), 500); begin(); }, 520);
      });
    } else begin();
    function begin() { Promise.race([i3p, new Promise(r => setTimeout(() => r(null), 2500))]).then(i3 => { if (i3) root.classList.add('sp3d'); requestAnimationFrame(() => requestAnimationFrame(t0 => {
      root.__goAt = t0; svg.parentNode.classList.add('go'); root.classList.add('go');
      const loop = now => { const t = (now - t0) / 1000; draw(t); if (i3) i3.render(t); if (t < 7 && !root.hidden) requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    })); }); }
  }
})();

// the 100% Free figure and confetti: the same drawing in the same place, given real depth. Each piece's single
// shadow copy becomes a solid extrusion (layers stepping back, darker as they go), and the figure gets a lit edge.
(() => {
  const svg = document.querySelector('.art-party svg'); if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg', mix = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.substr(i + 1, 2), 16) * (1 - k) + parseInt(b.substr(i + 1, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const extrude = (sh, dx, dy, n, near, far) => {
    const par = sh.parentNode;
    for (let i = n - 1; i >= 1; i--) {
      const k = i / n, c = sh.cloneNode(true); c.setAttribute('transform', `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)})`); c.setAttribute('opacity', '1');
      const col = mix(near, far, k);
      [c, ...c.querySelectorAll('*')].forEach(e => { if (e.getAttribute('stroke')) e.setAttribute('stroke', col); if (e.getAttribute('fill') && e.getAttribute('fill') !== 'none') e.setAttribute('fill', col); e.removeAttribute('opacity'); e.classList && e.classList.remove('pt-sh'); });
      par.insertBefore(c, sh.nextSibling);
    }
    sh.setAttribute('opacity', '1');
    [sh, ...sh.querySelectorAll('*')].forEach(e => { if (e.getAttribute('stroke')) e.setAttribute('stroke', far); if (e.getAttribute('fill') && e.getAttribute('fill') !== 'none') e.setAttribute('fill', far); e.removeAttribute('opacity'); });
  };
  const man = svg.querySelector('.pt-man'), msh = man && man.querySelector('g[transform]');
  if (msh) {
    extrude(msh, 3.5, 4.5, 9, '#7E9BE0', '#0B2266');
    const top = man.lastElementChild, hl = top.cloneNode(true);   // a lit edge along the top-left of every limb
    hl.setAttribute('transform', 'translate(-1.3 -1.6)'); hl.setAttribute('stroke', '#FFFFFF'); hl.setAttribute('stroke-width', '2.2'); hl.setAttribute('opacity', '.7');
    hl.querySelectorAll('[fill]').forEach(e => e.setAttribute('fill', 'none'));
    const clip = document.createElementNS(NS, 'g'); clip.appendChild(hl); man.appendChild(clip);
  }
  svg.querySelectorAll('.pt-cf .pt-sh').forEach(r => {
    const g = r.parentNode, face = g.nextElementSibling, base = r.getAttribute('fill') || '#2A4270';
    const near = face && /url/.test(face.getAttribute('fill') || '') ? mix(base, '#FFFFFF', .35) : base;
    extrude(g, 1.6 * 1.6, 2.2 * 1.6, 5, near, mix(base, '#000000', .35));
  });
})();
