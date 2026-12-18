/* Welcome, as one journey:
   1. Full screen: a seed. Tap it 3 times, the can sprays it each time, and it germinates into a sprout.
   2. The screen settles into the home: the sprout stands on its own above the cards, then "Congratulations, you have a sprout! My name is ..."
   3. The next steps appear. "Let's do it" opens a gift: the Commitment hub,
      which unlocks the whole project path (one stop per day).
   Every action earns XP that flies into the bar; a full bar is a new level (1 to 99), celebrated once, wherever you are. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const app = scr.__app, UI = window.LeverageUI || {};
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const reduce = !!UI.reduce;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (UI.palette) UI.palette(['#2F6FED', '#5E94FA', '#8DB8FF', '#BFD5FF', '#FFFFFF', '#1D4ED8']);   // blue and white only
  const CHEV = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  /* ---------- The goal comes from app onboarding (Hit the gym by default; try ?goal=Quit%20smoking,
     and ?per=day|week|month|year&times=N for the goal's period). ---------- */
  const TYPES = [
    { id: 'smoke', ask: 'Were you smoke-free', re: /smok|cigar|vap(e|ing)|nicotine|tobacco/i, times: 7, noun: ['smoke-free day', 'smoke-free days'] },
    { id: 'drink', ask: 'Were you alcohol-free', re: /alcohol|beer|wine|sober|booze|drinking/i, times: 7, noun: ['alcohol-free day', 'alcohol-free days'] },
    { id: 'climb', ask: 'Did you train', re: /climb|mountain|hik(e|ing)|trek|summit|peak|trail/i, times: 4, noun: ['training session', 'training sessions'] },
    { id: 'run', ask: 'Did you get your run in', re: /\brun|jog|marathon|\b(5|10)k\b|cycl|bik(e|ing)|swim|cardio/i, times: 3, noun: ['run', 'runs'] },
    { id: 'gym', re: /gym|work ?out|lift|weights|strength|fitness|exercise|train/i, times: 3, noun: ['session', 'sessions'] },
    { id: 'sleep', ask: 'Did you sleep well', re: /sleep|bed ?time|insomnia|wake up/i, times: 7, noun: ['night', 'nights'] },
    { id: 'mind', ask: 'Did you do your session', re: /meditat|anxi|stress|journal|mindful|calm|breath/i, times: 5, noun: ['session', 'sessions'] },
    { id: 'diet', ask: 'Did you stay on plan', re: /diet|weight|eat|nutrition|sugar|calori|meal|food/i, times: 5, noun: ['on-plan day', 'on-plan days'] },
    { id: 'learn', ask: 'Did you study', re: /read|book|study|learn|language|spanish|french|course|exam/i, times: 5, noun: ['study session', 'study sessions'] },
    { id: 'money', ask: 'Did you stick to your budget', re: /sav(e|ing)|money|budget|debt|invest|spend/i, times: 7, noun: ['saving day', 'saving days'] },
    { id: 'create', re: /writ|code|coding|business|music|guitar|piano|paint|draw|practice|design/i, times: 5, noun: ['session', 'sessions'] }
  ];
  const DEFAULT = { id: 'other', times: 3, noun: ['check-in', 'check-ins'] };
  const classify = text => TYPES.find(t => t.re.test(text)) || DEFAULT;

  /* ---------- State: nothing is remembered between visits ---------- */
  const PERS = /^(day|week|fortnight|month|year)$/;
  const NEG = /^(not|no|never|don'?t|won'?t|quit|stop|avoid|cut)\b/i;
  const capMax = p => (p === 'week' ? 7 : p === 'fortnight' ? 14 : p === 'month' ? 30 : 365);
  const state = { goal: 'Hit the gym', type: DEFAULT, per: 'week', times: 3, why: 'to feel good', pledge: 5, grace: 7, waters: 0, phase: scr.dataset.phase || 'seed', busy: false };
  // every commitment you make: the first one is the goal you watered; more come from the + button
  const commits = [];
  let folders = [];
  const noun = (n, c = state) => c.type.noun[n === 1 ? 0 : 1];
  const PERW = { day: 'day', week: 'week', fortnight: '2 weeks', month: 'month', year: 'year' };
  // the calendar the road runs on: day 0 is Wed, Dec 2
  const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dOf = n => new Date(2026, 11, 2 + n), mdOf = n => `${MON3[dOf(n).getMonth()]} ${dOf(n).getDate()}`;
  const HOLN = { '11-24': 'Christmas Eve', '11-25': 'Christmas', '11-31': 'New Year’s Eve', '0-1': 'New Year’s Day', '1-14': 'Valentine’s Day', '9-31': 'Halloween', '6-4': 'Independence Day' };
  const andList = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  // which weekdays: every day, weekdays, weekends, or the days by name (Monday first)
  const daysTxt = (ds, long) => { const k = ds.slice().sort().join(''); return k === '0123456' ? (long ? 'every day' : 'Every day') : k === '12345' ? (long ? 'every weekday' : 'Weekdays') : k === '06' ? (long ? 'on weekends' : 'Weekends')
    : long ? 'every ' + andList(ds.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DAY3[d])) : ds.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DAY3[d]).join(', '); };
  const yearly = c => c.on && c.on.length > 1 && c.on.every((d, i) => !i || d - c.on[i - 1] === 365);
  const onTxt = c => { if (yearly(c)) return `${mdOf(c.on[0])}, every year`; const ns = c.on.map(d => (c.names && c.names[d]) || mdOf(d)); return ns.length > 2 ? `${ns[0]} + ${ns.length - 1} more` : andList(ns); };
  // what the card and header say about how often: the four kinds read differently
  const often = c => c.kind === 'every' ? (c.until != null ? `${c.days.length === 7 ? 'Daily' : daysTxt(c.days)} until ${mdOf(c.until)}` : daysTxt(c.days)) : c.kind === 'by' ? `By ${mdOf(c.by)}` : c.kind === 'on' ? `On ${onTxt(c)}` : oftenT(c);
  const oftenT = c => (c.per === 'day' ? (c.dose > 1 ? `${c.dose} times a day` : 'Every day') : c.per === 'week' ? `${c.times} ${c.times === 1 ? 'day' : 'days'} a week`
    : c.per === 'fortnight' ? `${c.times} ${c.times === 1 ? 'day' : 'days'} every 2 weeks` : `${c.times} ${c.times === 1 ? 'time' : 'times'} a ${c.per}`);
  const money = (c = state) => '$' + c.pledge;
  const map = q('[data-pp-map]');
  // one commitment, from onboarding answers (or the link)
  function mk(o, start) {
    const goal = (o.goal || 'Hit the gym').trim().slice(0, 90).replace(/^./, c => c.toUpperCase());
    const type = classify(goal);
    // "Every...", "By..." and "On..." keep their own calendar; "# times per..." keeps the counts below
    const kind = /^(every|by|on)$/.test(o.kind) ? o.kind : 'times', s0 = start || 0, extra = { kind, plant: o.plant || null };
    if (kind === 'every') extra.days = (o.days && o.days.length ? o.days : [0, 1, 2, 3, 4, 5, 6]).slice();
    if (kind === 'by') extra.by = Math.max(s0, o.by != null ? o.by | 0 : s0 + 29);
    if (kind === 'on') {
      extra.on = (o.on && o.on.length ? o.on : [s0]).filter(d => d >= s0).sort((a, b) => a - b); if (!extra.on.length) extra.on = [s0];
      extra.names = Object.assign({}, o.names || {});
      extra.on.forEach(d => { const x = dOf(d), h = HOLN[`${x.getMonth()}-${x.getDate()}`]; if (h && !extra.names[d]) extra.names[d] = h; });   // a holiday knows its name
    }
    // a "won't" with a date is every day up to it: "not eat candy until Dec 31"
    // (checked every day, once a week on that weekday, or just once at the end, as picked)
    if (kind === 'by' && NEG.test(goal) && o.nfreq !== 'end') { extra.kind = 'every'; extra.days = o.nfreq === 'week' ? [dOf(extra.by).getDay()] : [0, 1, 2, 3, 4, 5, 6]; extra.until = extra.by; delete extra.by; }
    if (kind === 'every' && o.until != null) extra.until = o.until | 0;
    if (kind !== 'times') {
      const n = extra.kind === 'every' ? extra.days.length : 1;
      return Object.assign({ goal, type, per: extra.kind === 'every' ? 'week' : extra.kind, start: s0, folder: '', quick: false, due: [], dose: 1, times: n,
        why: o.why ? (/^(to|so)\b/i.test(o.why) ? o.why : 'to ' + o.why) : 'Just started', pledge: o.pledge != null && o.pledge !== '' ? Math.max(0, o.pledge | 0) : 5, grace: o.grace || 7, short: 0 }, extra);
    }
    const per = PERS.test(o.per) ? o.per : type.times >= 7 ? 'day' : 'week';
    const t = parseInt(o.times, 10) > 0 ? Math.min(capMax(per), parseInt(o.times, 10)) : 0;
    return { kind: 'times', goal, type, per, start: start || 0, folder: '', quick: !!o.quick, due: [], dose: per === 'day' ? Math.max(1, Math.min(12, t || 1)) : 1,
      times: per === 'day' ? 7 : t || (per === 'week' ? type.times : per === 'fortnight' ? type.times * 2 : per === 'month' ? 12 : 100),
      why: o.why ? (/^(to|so)\b/i.test(o.why) ? o.why : 'to ' + o.why) : /^hit the gym$/i.test(goal) ? 'to feel good' : 'Just started',
      pledge: o.pledge != null && o.pledge !== '' ? Math.max(0, o.pledge | 0) : 5, grace: o.grace || 7, short: /^(week|fortnight|month)$/.test(per) && o.short > 0 ? o.short | 0 : 0, until: o.until != null ? o.until | 0 : null };
  }
  // the daily question asks about exactly what you committed to: "Sleep by 10pm" -> "Did you sleep by 10pm"
  function askFor(c) {
    const g = c.goal.trim(), low = g.replace(/^./, x => x.toLowerCase()).replace(/\bmy\b/g, 'your').replace(/\bmyself\b/g, 'yourself'), w = low.split(/\s+/)[0];
    // "Not eat candy": a yes means you kept away from it
    if (/^not\b/i.test(g)) return `Did you manage to ${low}`;
    if (/^(quit|stop|no|don'?t|never|avoid|cut)\b/i.test(g)) return c.type.ask && /free$/.test(c.type.ask) ? c.type.ask : `Did you stick to “${low}”`;
    if (/^be$/.test(w)) return 'Were you ' + low.replace(/^be\s+/, '');
    if (/^(more|less|daily|better)$/.test(w) || /(ing|tion|ment|ness)$/.test(w)) return `Did you stick to ${low}`;
    return 'Did you ' + low;
  }
  const commitText = c => c.kind !== 'times' ? `You committed to ${c.goal.replace(/^./, x => x.toLowerCase())} ${often(c).replace(/^./, x => x.toLowerCase())}` : `You committed to ${c.per === 'day' ? (c.dose > 1 ? `${c.dose} times a day, every day` : 'every day') : c.times + ' ' + noun(c.times, c) + (c.per === 'fortnight' ? ' every 2 weeks' : ' a ' + c.per)}`;
  // what the road, the Today list and the cards read
  scr.__setGrace = (j, g) => { const c = commits[j]; if (c) c.grace = g; if (j === 0) state.grace = g; };
  scr.__commits = () => commits.map(c => ({ goal: c.goal, per: c.per, times: c.times, short: c.short, start: c.start, pledge: c.pledge, grace: c.grace, why: c.why, quick: c.quick, dose: c.dose || 1, kind: c.kind, days: c.days, by: c.by, on: c.on, until: c.until, names: c.names, ask: askFor(c), commit: commitText(c), plant: c.plant, care: c.care || (c.care = { pts: 0, run: 0, lastD: null, droop: false }) }));
  // the short first week's number, picked on the road when it wasn't asked at sign-up
  scr.__setShort = (j, n) => { const c = commits[j]; if (c && c.per === 'week') c.short = Math.max(1, n | 0); };
  // the road's header shows whichever commitment it's open on
  function showHeader(i) {
    const c = commits[i] || commits[0];
    q('[data-pp-name]').textContent = c.goal;
    q('[data-pp-name]').classList.toggle('long', c.goal.length > 20);          // a long name steps down a size, so it fits in three lines
    q('[data-pp-sub]').textContent = c.why;
    q('[data-pp-times]').textContent = often(c);
    qa('[data-stake]').forEach(e => { e.textContent = c.pledge ? `${money(c)} per miss` : 'No money on the line'; });
    scr.dataset.money = c.pledge;
    map.dataset.active = commits.indexOf(c); map.dataset.per = c.per; map.dataset.times = c.times;
    map.dataset.ask = askFor(c);
    map.dataset.commit = commitText(c);
  }
  // the goal comes from onboarding (or the link: ?goal=Quit%20smoking&per=day|week|month|year&times=N&also=A,B)
  function setGoal(o) {
    const keep = commits[0], t0 = scr.__pathDay ? scr.__pathDay() : 0, c = mk(Object.assign({ pledge: keep ? keep.pledge : 5 }, o), o.start != null ? Math.max(t0, o.start) : 0);   // today, unless you picked a later start
    commits[0] = c;
    Object.assign(state, { goal: c.goal, type: c.type, per: c.per, times: c.times, why: c.why, pledge: c.pledge, grace: c.grace });
    q('[data-intro-goal]').textContent = state.goal;
    showHeader(0);
  }
  try {
    const sp = new URLSearchParams(location.search);
    // the four kinds from the link too: ?kind=every&days=135, ?kind=by&by=29, ?kind=on&on=23,29
    setGoal({ goal: sp.get('goal') || '', per: sp.get('per'), times: sp.get('times'), short: sp.get('short'), kind: sp.get('kind'),
      days: (sp.get('days') || '').split('').filter(x => /[0-6]/.test(x)).map(Number), by: sp.get('by') != null ? +sp.get('by') : null,
      on: (sp.get('on') || '').split(',').filter(Boolean).map(Number), pledge: sp.get('pledge') != null ? +sp.get('pledge') : undefined });
    (sp.get('also') || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 3).forEach(x => commits.push(mk({ goal: x.slice(0, 32), per: 'day', quick: true, pledge: state.pledge }, 0)));
  } catch (e) { setGoal({}); }
  document.title = 'Welcome';
  const setPhase = p => { state.phase = p; scr.dataset.phase = p; };
  // onboarding hands over here: your answers become the seed you water
  scr.__startSeed = o => { if (o) setGoal(o); setPhase('seed'); };
  const k = () => scr.getBoundingClientRect().width / scr.offsetWidth || 1;          // the phone frame may be scaled
  const local = el => { const r = el.getBoundingClientRect(), s = scr.getBoundingClientRect(), kk = k(); return { x: (r.left - s.left) / kk, y: (r.top - s.top) / kk, w: r.width / kk, h: r.height / kk }; };

  /* ================= XP and levels (1 to 99) ================= */
  const need = lv => 100 + (lv - 1) * 35;
  const NAMES = [[1, 'Sprout'], [5, 'Seedling'], [15, 'Sapling'], [30, 'Young tree'], [60, 'Tree']];
  const stageOf = lv => NAMES.filter(n => lv >= n[0]).length;          // the plant grows a stage at 5, 15, 30 and 60
  const nameOf = lv => NAMES[stageOf(lv) - 1][1];
  // every level grows the plant a little; a new tier is a new kind of plant
  const stageFor = lv => { const i = stageOf(lv), a = NAMES[i - 1][0], b = (NAMES[i] || [100])[0]; return Math.min(5, i + (lv - a) / (b - a) * .9); };
  const GROWTH = [[2.4, 'Its first branches'], [3, 'A leafy crown'], [4.4, 'Its first blossoms']];
  function modText(lv) {
    if (stageOf(lv) !== stageOf(lv - 1)) return `It grew into a ${nameOf(lv).toLowerCase()}`;
    const a = stageFor(lv - 1), b = stageFor(lv), g = GROWTH.find(([t]) => a < t && b >= t);
    if (g) return '+ ' + g[1];
    const leaf = [0, 1, 2, 3, 4, 5, 6, 7].some(i => a < 1.18 + i * .2 && b >= 1.18 + i * .2);
    return '+ ' + (leaf && b < 3.6 ? 'A new leaf and a taller stem' : ['A thicker stem', 'Bigger leaves', 'A taller stem', 'Deeper green'][lv % 4]);
  }
  const TIER_ICO = [
    '<path d="M12 21v-8"/><path d="M12 14c-1-3-4-4-6.5-3 1 2.8 4 3.8 6.5 3zM12 13c1-3 4-4.5 6.5-3.5-1 2.8-4 4.3-6.5 3.5z"/>',
    '<path d="M12 21V8"/><path d="M12 16c-1-2.5-3.5-3.5-6-2.6 1 2.5 3.6 3.4 6 2.6zM12 15c1-2.5 3.5-3.5 6-2.6-1 2.5-3.6 3.4-6 2.6zM12 10c-.8-2.3-3-3.2-5-2.5.8 2.2 3 3 5 2.5zM12 9.5c.8-2.3 3-3.2 5-2.5-.8 2.2-3 3-5 2.5z"/>',
    '<path d="M12 21v-7"/><path d="M12 15l-3-3M12 17l3-3"/><circle cx="12" cy="9" r="4.5"/>',
    '<path d="M12 21v-6"/><path d="M12 16l-3.5-3M12 17.5l3.5-3"/><path d="M6.5 13a4 4 0 0 1 .8-7.9A5 5 0 0 1 16.7 5 4 4 0 0 1 17.5 13z"/>',
    '<path d="M12 21v-5"/><path d="M5.5 15.5a4.2 4.2 0 0 1 .3-8.3 6 6 0 0 1 12.4 0 4.2 4.2 0 0 1 .3 8.3z"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="14.5" cy="8.5" r=".9" fill="currentColor"/><circle cx="15" cy="12" r=".9" fill="currentColor"/>'];
  const tierSvg = i => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TIER_ICO[i]}</svg>`;
  const xp = { lv: 1, cur: 0, celebrated: new Set([1]) };
  function paintXP(animate) {
    const LV = xp.hold ? xp.lv - 1 : xp.lv, pct = xp.hold ? 100 : Math.min(100, xp.cur / need(xp.lv) * 100);
    const mo = q('[data-motto]'); if (mo) { const show = xp.lv >= 4; if (mo.hidden && show && animate) { mo.hidden = false; mo.classList.remove('pop'); void mo.offsetWidth; mo.classList.add('pop'); } else mo.hidden = !show; }
    qa('[data-lv]').forEach(e => { e.textContent = LV; });
    qa('[data-lv-name]').forEach(e => { e.textContent = nameOf(LV); });
    qa('[data-xp-need]').forEach(e => { e.textContent = need(LV); });
    qa('.xp-bar').forEach(b => b.setAttribute('aria-valuenow', Math.round(pct)));
    qa('[data-xp-fill]').forEach(f => {
      const back = f._pct != null && pct < f._pct - .01;   // the bar only ever moves forward: a lower value snaps instead of sliding back
      if (!animate || back) f.style.transition = 'none';
      f.style.width = pct + '%'; f._pct = pct;
      if (!animate || back) { void f.offsetWidth; f.style.transition = ''; }
    });
  }
  function countUp(a, b) {
    const els = qa('[data-xp-now]'), t0 = performance.now(), d = reduce ? 1 : 650;
    const step = t => { const p = Math.min(1, (t - t0) / d), v = Math.round(a + (b - a) * (1 - Math.pow(1 - p, 3))); els.forEach(e => { e.textContent = v; }); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // the bar in whichever view is on screen
  const liveBar = () => qa('.xp-bar').find(b => { const v = b.closest('[data-view]'); return v && v.getAttribute('aria-hidden') !== 'true' && b.offsetParent; });
  function fly(n, label, from, bar) {
    const chip = document.createElement('span');
    chip.className = 'xp-fly'; chip.innerHTML = `<b>+${n} XP</b>${label ? `<span>${esc(label)}</span>` : ''}`;
    scr.appendChild(chip);
    const a = local(from), f = local(bar), fill = bar.querySelector('[data-xp-fill]'), fw = fill ? local(fill).w : 0;
    const x0 = a.x + a.w / 2, y0 = a.y + Math.min(a.h / 2, 60), x1 = f.x + Math.max(16, fw), y1 = f.y + f.h / 2;
    const cw = chip.offsetWidth, ch = chip.offsetHeight;
    const at = (x, y, s, o) => ({ transform: `translate(${x - cw / 2}px,${y - ch / 2}px) scale(${s})`, opacity: o });
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 70;
    const an = chip.animate([at(x0, y0, .6, 0), at(x0, y0 - 26, 1.08, 1), at(x0, y0 - 30, 1, 1), at(mx, my, .9, 1), at(x1, y1, .35, .9)],
      { duration: 1250, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' });
    return an.finished.then(() => chip.remove(), () => chip.remove());
  }
  let xpChain = Promise.resolve();
  // XP still on its way in: if it will fill the bar, a level-up is coming, and the week's celebration waits behind it
  let xpQueued = 0;
  function award(n, from, label) {
    xpQueued += n; if (xp.cur + xpQueued >= need(xp.lv) && !xp.celebrated.has(xp.lv + 1)) scr.__luBusy = true;
    xpChain = xpChain.then(() => grant(n, from, label)).catch(() => {}); return xpChain;
  }
  /* When you earn XP far down the page (the plant out of sight), a small bar drops in from the top:
     your plant turning, the bar filling. Then it tucks itself away again. */
  let peekEl = null, peekBack = null;
  const plantHidden = () => { const h = q('[data-hero-slot]'); if (!h || state.phase !== 'home') return false; const r = h.getBoundingClientRect(), o = scr.getBoundingClientRect(); return !h.offsetParent || r.bottom < o.top + 70 || r.top > o.bottom - 90; };
  function peekOpen() {
    if (!peekEl) {
      peekEl = document.createElement('div'); peekEl.className = 'xp-peek'; peekEl.setAttribute('aria-hidden', 'true');
      peekEl.innerHTML = '<span class="pk-plant"></span><div class="pk-mid"><b>Level <span data-lv>1</span> · <span data-lv-name>Sprout</span></b><div class="xp-bar"><i class="xp-fill" data-xp-fill></i></div></div><span class="pk-num"><b data-xp-now>0</b>/<span data-xp-need>100</span></span>';
      scr.appendChild(peekEl);
    }
    paintXP(false); qa('[data-xp-now]').forEach(e => { e.textContent = xp.cur; });
    const gl = sproutGl();
    if (gl && !peekBack) { peekBack = gl.parentNode; peekEl.querySelector('.pk-plant').appendChild(gl); gl._poke && gl._poke(true); }
    peekEl.classList.remove('out'); void peekEl.offsetWidth; peekEl.classList.add('on');
    return wait(380);
  }
  async function peekClose() {
    if (!peekEl || !peekEl.classList.contains('on')) return;
    peekEl.classList.add('out'); await wait(380);
    peekEl.classList.remove('on', 'out');
    const gl = sproutGl(); if (gl && peekBack) { if (gl.parentNode === peekEl.querySelector('.pk-plant')) peekBack.appendChild(gl); } peekBack = null;
  }
  async function grant(n, from, label) {
    const peek = !reduce && plantHidden();
    if (peek) await peekOpen();
    try { await grant0(n, from, label, peek); } finally { if (peek) { await wait(900); await peekClose(); } }
  }
  /* Level-up lead-in. A pipe is revealed between the full XP bar and the level chip: its water is sucked out of the bar's right end, through the pipe,
     and fills the chip, which swells and wobbles. The chip then turns into the NEW level number and the level screen opens out of it as a circle of water.
     The bar only ever fills afterwards. */
  async function drainToChip() {
    const bar = liveBar(), view = bar && bar.closest('[data-view]');
    const chip = bar && qa('[data-lvl-chip]').find(c => c.offsetParent && (!view || view.contains(c) || !c.closest('[data-view]')));
    if (!bar || !chip || reduce) return;
    const NS = 'http://www.w3.org/2000/svg';
    // the bar itself gets shorter, and the pipe stems from its new end: same height, same colours, flush
    const SH = 64, w0 = bar.getBoundingClientRect().width, numEl = bar.nextElementSibling;
    bar.style.flex = 'none'; bar.style.width = w0 + 'px'; void bar.offsetWidth;
    bar.classList.add('stem'); bar.style.width = (w0 - SH) + 'px';
    if (numEl) { numEl.style.transition = 'margin-left .5s cubic-bezier(.3,.7,.3,1)'; numEl.style.marginLeft = SH + 'px'; }
    await wait(520);
    const s0 = scr.getBoundingClientRect(), k = s0.width ? scr.offsetWidth / s0.width : 1, rb = bar.getBoundingClientRect(), rc = chip.getBoundingClientRect();
    const x0 = (rb.left - s0.left) * k + 6, xe = (rb.right - s0.left) * k, by = (rb.top + rb.height / 2 - s0.top) * k;
    const cx = (rc.left + rc.width / 2 - s0.left) * k, cb = (rc.bottom - s0.top) * k - 3, cy = (rc.top + rc.height / 2 - s0.top) * k;
    const px = (rc.left + 42 - s0.left) * k;                              // it enters the chip's lower left, clear of the XP number
    const dBar = `M${x0} ${by} H${xe}`, dPipe = `M${xe - 3} ${by} H${xe} C${xe + 40} ${by} ${px} ${cb + 40} ${px} ${cb}`, dAll = `M${x0} ${by} H${xe} C${xe + 40} ${by} ${px} ${cb + 40} ${px} ${cb}`;
    const nextLv = Math.min(99, xp.lv + 1);
    const pipe = document.createElement('div'); pipe.className = 'xp-pipe'; pipe.setAttribute('aria-hidden', 'true');
    const W = scr.offsetWidth, H = scr.offsetHeight;
    pipe.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <path class="pp-rim pp-bar" d="${dBar}"/><path class="pp-rim pp-pip" d="${dPipe}" pathLength="1"/>
      <path class="pp-track pp-bar" d="${dBar}"/><path class="pp-track pp-pip" d="${dPipe}" pathLength="1"/>
      <path class="pp-fill" d="${dAll}"/></svg>`;
    scr.appendChild(pipe);
    // one single stroke of liquid: it starts exactly where the bar's fill is, then is pushed along the bar and up the pipe, so old and new are the same body
    const fillP = pipe.querySelector('.pp-fill'), total = fillP.getTotalLength() || 1;
    const fr = xe - x0 + 26;                                             // the liquid is exactly as long as the bar was full
    fillP.style.strokeDasharray = `${fr} ${total * 3}`; fillP.style.strokeDashoffset = '0';
    qa('[data-xp-fill]').forEach(f => { f.style.opacity = '0'; });
    const water = document.createElement('i'); water.className = 'chip-water'; chip.appendChild(water);
    void pipe.offsetWidth; pipe.classList.add('show');                                   // the pipe is revealed
    bar.classList.add('rumble');
    await wait(520);
    window.SFX && SFX('xp');
    chip.classList.add('swell'); water.classList.add('rise'); // the water starts to move; the chip swells as it fills
    fillP.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(.45,0,.6,1)'; fillP.style.strokeDashoffset = String(-(total + fr + 8));
    await wait(1560);
    bar.classList.remove('rumble'); qa('.xp-bar').forEach(b => b.classList.remove('full'));
    chip.classList.add('brim'); await wait(420);                                          // the chip is full to the brim and holds its swell: only now does it tip over into the next level
    // the chip turns into the new level number, and the screen will open out of it
    const m = document.createElement('div'); m.className = 'xp-morph'; m.textContent = nextLv; m.setAttribute('aria-hidden', 'true');
    m.style.left = cx + 'px'; m.style.top = cy + 'px'; scr.appendChild(m);
    chip.style.visibility = 'hidden'; scr.__coverFrom = { x: cx, y: cy };
    pipe.classList.add('away');
    await wait(560);
    pipe.remove();
    bar.style.width = w0 + 'px'; bar.classList.remove('stem'); if (numEl) numEl.style.marginLeft = '';
    setTimeout(() => { bar.style.flex = ''; bar.style.width = ''; if (numEl) numEl.style.transition = ''; }, 600);
    qa('[data-xp-fill]').forEach(f => { f.style.transition = 'none'; f.style.transform = ''; f.style.opacity = ''; f.style.width = '0%'; f._pct = 0; void f.offsetWidth; f.style.transition = ''; });
  }
  // the chip comes back once the level screen covers it
  const restoreChip = () => qa('[data-lvl-chip]').forEach(c => { c.style.visibility = ''; c.classList.remove('swell'); c.querySelectorAll('.chip-water').forEach(w => w.remove()); });
  async function grant0(n, from, label, peek) {
    const bar = peek ? peekEl.querySelector('.xp-bar') : liveBar();
    if (bar && from && !reduce) await fly(n, label, from, bar);
    let left = n;
    while (left > 0) {
      const add = Math.min(need(xp.lv) - xp.cur, left), was = xp.cur;
      xp.cur += add; left -= add; xpQueued = Math.max(0, xpQueued - add);
      paintXP(true); countUp(was, xp.cur); window.SFX && SFX('xp');            // a glass filling up
      const b = peek ? peekEl.querySelector('.xp-bar') : liveBar(); if (b) { b.classList.remove('gain'); void b.offsetWidth; b.classList.add('gain'); }
      await wait(750);
      if (xp.cur >= need(xp.lv)) {
        qa('.xp-bar').forEach(b => { b.classList.remove('full'); void b.offsetWidth; b.classList.add('full'); });   // the bar is full: a little shine before the new level
        await wait(reduce ? 0 : 900);
        if (!peek) await drainToChip();
        xp.lv = Math.min(99, xp.lv + 1); xp.hold = true;                              // the screen keeps showing the full old level until the popup is done
        { const m = window.__xpMode || 'B'; let c = 0;                                // the XP you earned past the top carries into the new level: the bar never drops to empty
          if (m !== 'A') { c = Math.min(left, need(xp.lv) - 1); left -= c; xpQueued = Math.max(0, xpQueued - c); } xp.cur = c; }
        { const L = xp.lv; await (scr.__fxGate ? scr.__fxGate(() => levelUp(L)) : levelUp(L)); }
        xp.hold = false; qa('.xp-bar').forEach(b => b.classList.remove('full'));
        paintXP(true); qa('[data-lvl-chip]').forEach(c => { c.classList.remove('lvhot'); void c.offsetWidth; c.classList.add('lvhot'); setTimeout(() => c.classList.remove('lvhot'), 2600); });   // the new level number pops in the corner
    qa('[data-xp-now]').forEach(e => { e.textContent = xp.cur; });   // the new level starts with what you carried over
      }
    }
  }
  /* A new level pours into the screen, once per level, on whichever screen you're on.
     Your plant rises out of the liquid and visibly grows: every level adds something to it. */
  const lvl = q('[data-lvlup]'), luStage = q('[data-lu-stage]');
  const UNLOCKS = { 2: 'your Today list', 3: 'streaks' };   // new tools arrive as you level up
  async function levelUp(lv) {
    if (xp.celebrated.has(lv)) return;
    xp.celebrated.add(lv);
    // one at a time, in this order: "That's it for today" first, then the level-up, then the week's celebration
    const cel = q('.cel');
    while (scr.__eodDue || q('.eod') || (cel && !cel.hidden)) await wait(250);
    q('[data-lu-num]').textContent = lv;
    q('[data-lu-name]').textContent = nameOf(lv);
    q('[data-lu-mod]').textContent = modText(lv);
    q('[data-lu-note]').textContent = `${need(lv)} XP to level ${lv + 1}`;
    if (!lvl.querySelector('.lu-go')) { const h = document.createElement('button'); h.type = 'button'; h.className = 'lu-go'; h.textContent = 'Continue'; lvl.appendChild(h); }
    const cf = scr.__coverFrom; scr.__coverFrom = null;
    lvl.classList.toggle('fromchip', !!cf); if (cf) { lvl.style.setProperty('--cx', cf.x + 'px'); lvl.style.setProperty('--cy', cf.y + 'px'); setTimeout(() => { qa('.xp-morph').forEach(m => m.remove()); restoreChip(); }, 1100); }
    lvl.hidden = false; lvl.classList.remove('on', 'out', 'grown'); void lvl.offsetWidth; lvl.classList.add('on');
    const gl = sproutGl(), home = gl ? gl.parentNode : q('[data-hero-slot]');
    await wait(1050);                                                       // the screen has filled
    qa('[data-xp-fill]').forEach(f => { f.style.transition = 'none'; f.style.width = '0%'; f._pct = 0; void f.offsetWidth; f.style.transition = ''; }); qa('.xp-bar').forEach(b => b.classList.remove('full'));   // under the level-up screen the bar quietly empties, so it only ever fills forward
    if (gl) { luStage.appendChild(gl); gl.classList.remove('lu-in'); void gl.offsetWidth; gl.classList.add('lu-in'); }
    await wait(900);
    if (gl) { gl._setStage && gl._setStage(stageFor(lv)); gl._poke && gl._poke(true); }
    lvl.classList.add('grown');
    // rings ripple out from the plant, like a drop landing in still water
    if (!reduce) [0, .35, .7].forEach(d => { const r = document.createElement('span'); r.className = 'lu-rip'; r.style.setProperty('--d', d + 's'); luStage.appendChild(r); setTimeout(() => r.remove(), 2700); });
    qa('[data-lvl-chip]').forEach(c => { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); });
    await new Promise(r => { const done = () => { lvl.removeEventListener('click', done); clearTimeout(t); r(); }; const t = reduce ? setTimeout(done, 300) : 0; lvl.addEventListener('click', done); });   // waits for a tap
    lvl.classList.add('out');
    await wait(650);
    if (gl) { gl.classList.remove('lu-in'); home.appendChild(gl); gl.classList.remove('settle'); void gl.offsetWidth; gl.classList.add('settle'); }
    lvl.hidden = true; lvl.classList.remove('on', 'out', 'grown');
    paintXP(true);                                                          // the emptied bar fills forward to where you really are
    if (xp.cur + xpQueued < need(xp.lv)) scr.__luBusy = false;
    scr.dispatchEvent(new CustomEvent('lv:up', { detail: { lv } }));
  }

  /* ---------- All the levels: tap "Level N · Name" ---------- */
  const sheet = q('[data-levels-sheet]');
  function openLevels() {
    const cur = stageOf(xp.lv) - 1;
    q('[data-tiers]').innerHTML = NAMES.map(([a, n], i) => {
      const b = (NAMES[i + 1] || [100])[0] - 1, st = i < cur ? 'done' : i === cur ? 'cur' : 'locked';
      const right = st === 'cur' ? '<span class="ti-here">You’re here</span>' : st === 'done'
        ? '<span class="ti-ok"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>'
        : '<span class="ti-lock"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>';
      return `<li class="tier ${st}" style="--k:${i}"><span class="ti-ico">${tierSvg(i)}</span><b>${n}</b><span class="ti-lv">Level ${a}–${b}</span>${right}</li>`;
    }).join('');
    paintXP(false); qa('[data-xp-now]').forEach(e => { e.textContent = xp.cur; });
    { const la = q('[data-lv-achs]'); if (la && scr.__achHTML) la.innerHTML = cabinetHTML() + statsHTML(); }   // your trophies and a few stats, right under the levels (achievements now live in the garden, as seeds)
    sheet.hidden = false; sheet.classList.remove('on'); void sheet.offsetWidth; sheet.classList.add('on'); { const ls = sheet.querySelector('.lv-sheet'); if (ls) ls.scrollTop = 0; }
    setTimeout(() => q('[data-levels-close]').focus({ preventScroll: true }), reduce ? 0 : 350);
  }
  function statsHTML() {
    const st = scr.__streaks ? scr.__streaks() : { check: 0, bestCheck: 0 }, h = scr.__pathHistory ? scr.__pathHistory() : [], days = new Set(h.map(e => e.d)).size, n = scr.__commits ? scr.__commits().length : 0;
    const row = (l, v) => `<div class="mo-stat"><span>${l}</span><b>${v}</b></div>`, pl = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
    return `<div class="lv-stats">${row('Check-in streak', pl(st.check || 0, 'day'))}${row('Best streak', pl(st.bestCheck || 0, 'day'))}${row('Days of use', pl(days, 'day'))}${row('Commitments made', n)}${row('Check-ins', h.filter(e => e.a === 'yes').length)}</div>`;
  }
  async function closeLevels() {
    if (sheet.hidden || sheet.classList.contains('out')) return;
    sheet.classList.add('out'); await wait(320); sheet.hidden = true; sheet.classList.remove('on', 'out');
  }

  /* ---------- Cards are slabs that tilt toward your finger ---------- */
  function tilt3d(el) {
    if (reduce || el.__tilt) return; el.__tilt = true;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * 11).toFixed(2) + 'deg');
      el.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); el.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
      el.classList.add('tilting');
    });
    el.addEventListener('pointerleave', () => { el.classList.remove('tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  }
  qa('[data-tilt3d]').forEach(tilt3d);
  /* ---------- A short line under the bar to keep you coming back ---------- */
  const MOTTOS = ['Better than yesterday.', 'Small steps, big growth.', 'Show up. Grow up.', 'Keep your word today.', 'Progress, not perfection.', 'One day at a time.', 'Your future self is watching.', 'Consistency beats intensity.'];
  let mi = 0;
  const motto = q('[data-motto]');
  function nextMotto() {
    if (!motto) return;
    motto.classList.add('swap');
    setTimeout(() => { mi = (mi + 1) % MOTTOS.length; motto.textContent = MOTTOS[mi]; motto.classList.remove('swap'); }, reduce ? 0 : 380);
  }
  if (!reduce) setInterval(() => { if (state.phase === 'home' && !scr.classList.contains('on-path')) nextMotto(); }, 7000);
  paintXP(false);
  // the path reports what you did there (a day logged, a week hit)
  scr.addEventListener('lv:xp', e => {
    award(e.detail.xp, e.detail.from, e.detail.label);
    // the commitment's own plant grows too (the first one is the Giant Sequoia, which grows with the main level)
    if (e.detail.j > 0 && scr.__plantXP) scr.__plantXP(e.detail.j, e.detail.xp, e.detail.from);
  });

  /* ================= 1. Water the seed ================= */
  const sproutGl = () => q('.gl[data-gl="sprout-blue"]');
  const intro = q('[data-intro]'), can = q('.can'), cv = q('.drops'), g = cv.getContext('2d');
  let drops = [], rings = [], raf = 0;
  function seedPoint() {   // where the water should land: the top of the seed
    const r = local(sproutGl()), i = local(intro);
    return { x: r.x - i.x + r.w * .5, y: r.y - i.y + r.h * .42 };
  }
  function placeCan() {
    const s = seedPoint();
    can.style.left = (s.x + 26) + 'px'; can.style.top = (s.y - 150) + 'px';
  }
  function spray(ms) {
    if (reduce) return;
    cv.width = cv.offsetWidth * 2; cv.height = cv.offsetHeight * 2;
    const end = performance.now() + ms;
    const emit = () => {
      const rose = local(q('[data-rose]')), i = local(intro), s = seedPoint();
      const x = rose.x - i.x + rose.w * .3, y = rose.y - i.y + rose.h * .75;
      for (let n = 0; n < 5; n++) {
        const T = 22 + Math.random() * 8, tx = s.x + (Math.random() - .5) * 46, ty = s.y + (Math.random() - .2) * 18, gv = .32;
        drops.push({ x: x + (Math.random() - .5) * 6, y, vx: (tx - x) / T, vy: (ty - y) / T - .5 * gv * T, g: gv, ty, life: 1, r: 1.4 + Math.random() * 1.4 });
      }
      if (performance.now() < end) setTimeout(emit, 28);
    };
    emit();
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    const W = cv.offsetWidth, H = cv.offsetHeight;
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H);
    g.lineCap = 'round';
    drops.forEach(d => {
      d.vy += d.g; d.x += d.vx; d.y += d.vy;
      if (!d.hit && d.y >= d.ty) {                                           // it lands: splash and ripple
        d.hit = true; d.life = 0;
        if (Math.random() < .35) drops.push({ x: d.x, y: d.ty, vx: (Math.random() - .5) * 3, vy: -1.5 - Math.random() * 2, g: .3, ty: d.ty + 8, life: .8, r: 1, hit: false, spl: true });
        if (Math.random() < .06) rings.push({ x: d.x, y: d.ty + 4, r: 2, a: .5 });
      }
      if (d.spl && d.y >= d.ty) d.life = 0;
      if (d.life <= 0) return;
      const sp = Math.hypot(d.vx, d.vy), len = Math.min(14, sp * 1.6);
      g.globalAlpha = d.life * .95; g.strokeStyle = d.spl ? '#DCE8FF' : 'rgba(220,234,255,.95)'; g.lineWidth = d.r * 1.6;
      g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.vx / sp * len, d.y - d.vy / sp * len); g.stroke();
      g.globalAlpha = d.life; g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(d.x, d.y, d.r * .9, 0, Math.PI * 2); g.fill();
    });
    rings.forEach(r => { r.r += .7; r.a -= .04; g.globalAlpha = Math.max(0, r.a); g.strokeStyle = '#8DB8FF'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(r.x, r.y, r.r * 1.8, r.r * .5, 0, 0, Math.PI * 2); g.stroke(); });
    drops = drops.filter(d => d.life > 0 && d.y < H + 10); rings = rings.filter(r => r.a > 0);
    g.globalAlpha = 1;
    raf = drops.length || rings.length ? requestAnimationFrame(tick) : 0;
  }
  const MSG = ['Nice. Two more.', 'One more...', 'It sprouted!'];
  async function water() {
    if (state.waters >= 3 || state.busy) return;
    state.busy = true;
    const n = ++state.waters, gl = sproutGl();
    placeCan();
    can.classList.remove('in'); void can.offsetWidth; can.classList.add('in');      // the can swings in and tips
    await wait(320);
    window.SFX && SFX('pour');
    spray(620);
    await wait(420);
    gl && gl._water && gl._water();
    gl && gl._setStage && gl._setStage(n === 1 ? .33 : n === 2 ? .66 : 1);
    gl && gl._poke && gl._poke(n === 3);
    qa('.grow-dots i').forEach((d, i) => d.classList.toggle('on', i < n));
    q('[data-water-msg]').textContent = n < 3 ? MSG[n - 1] : 'Your goal is live';
    await wait(380);
    can.classList.remove('in');
    state.busy = false;
    if (n < 3) return;
    q('[data-water-title]').textContent = MSG[2];
    intro.classList.add('sprouted'); window.SFX && SFX('sprouted');
    setTimeout(() => UI.burst && UI.burst(q('.intro-stage'), 90, 11), reduce ? 0 : 150);
    await wait(1700);
    toHome();
  }

  /* ================= 2. Into the card, then the next steps ================= */
  const homeView = q('[data-view="home"]'), pathView = q('[data-view="path"]'), drop = q('[data-hm-drop]');
  let openJ = -1;                                                           // which commitment has its map open
  async function toHome() {
    const gl = sproutGl(), slot = q('[data-hero-slot]');
    const F = gl.getBoundingClientRect();
    setPhase('home');
    slot.appendChild(gl); gl.dataset.zoom = '.74';                  // closer in now that it stands on its own
    const L = gl.getBoundingClientRect(), kk = k();
    if (!reduce && L.width) {
      const s = F.height / L.height, dx = (F.left + F.width / 2 - L.left - L.width / 2) / kk, dy = (F.top + F.height / 2 - L.top - L.height / 2) / kk;
      gl.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: 'none' }], { duration: 1050, easing: 'cubic-bezier(.6,0,.2,1)' });
    }
    q('[data-sprout]').setAttribute('aria-label', 'Your sprout, level 1');
    await wait(1100);
    intro.hidden = true;
    award(30, slot, 'Seed watered');
    await wait(500);
    const nc = q('[data-name-card]'); nc.hidden = false; nc.classList.add('in');
    setTimeout(() => nameIn.focus({ preventScroll: true }), reduce ? 0 : 500);
  }

  /* ---------- Your name ---------- */
  const nameIn = q('[data-name]');
  const NAME_MAX = 12;   // a name always fits on one line
  const cleanName = v => v.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX).trim().replace(/^./, c => c.toUpperCase());
  const syncName = () => { const b = q('[data-name-next]'), has = !!cleanName(nameIn.value), was = !b.hidden; b.hidden = !has; if (has && !was) { b.classList.remove('rise'); void b.offsetWidth; b.classList.add('rise'); nameIn.closest('.name-card').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); } };
  const fitName = () => { nameIn.style.width = Math.max(3, nameIn.value.length + 1) + 'ch'; };
  nameIn.addEventListener('input', () => { syncName(); fitName(); });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitName(); } });
  async function submitName() {
    const n = cleanName(nameIn.value), nc = q('[data-name-card]');
    if (!n || nc.classList.contains('out')) { if (!n) { nameIn.classList.remove('bad'); void nameIn.offsetWidth; nameIn.classList.add('bad'); nameIn.focus(); } return; }
    state.name = n; nameIn.blur();
    paintHello();
    nc.classList.add('out');
    await wait(420);
    nc.hidden = true; homeView.classList.remove('bare'); homeView.classList.add('seq');   // first the welcome, then the day and level, then the next steps
    award(15, q('[data-hello]'), 'Name added');
    await wait(2100);
    showSteps(); const sc = q('[data-steps-card]'); sc.classList.add('fx'); setTimeout(() => { sc.classList.remove('fx'); homeView.classList.remove('seq'); }, 4200);
  }
  fitName(); syncName();
  // mistyped it? Tap your name in the greeting to fix it
  // the name always fits: the greeting steps its size down instead of cutting the name off
  function fitHello() { const h = q('[data-hello]'); if (!h || !h.parentElement) return; h.style.fontSize = ''; let f = parseFloat(getComputedStyle(h).fontSize) || 30; const w = h.parentElement.clientWidth; if (!w) return; while (h.scrollWidth > w && f > 14) { f -= 1; h.style.fontSize = f + 'px'; } }
  addEventListener('resize', () => fitHello());
  // and again whenever the header changes size (shown, fonts loaded, the level pill grows)
  if (window.ResizeObserver) { const hh = q('[data-hello]'); if (hh && hh.parentElement) { let fr = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(fr); fr = requestAnimationFrame(fitHello); }); [hh.parentElement, hh.parentElement.parentElement, hh.parentElement.nextElementSibling].forEach(el => el && ro.observe(el)); } }
  document.fonts && document.fonts.ready.then(() => fitHello());
  function paintHello() { requestAnimationFrame(fitHello); const h = q('[data-hello]'); h.innerHTML = ''; h.append('Hi, '); const b = document.createElement('button'); b.type = 'button'; b.className = 'hello-name'; b.dataset.nameEdit = ''; b.setAttribute('aria-label', `Your name, ${state.name}. Tap to edit`); b.textContent = state.name; h.append(b); }
  scr.addEventListener('click', e => {
    const b = e.target.closest('[data-name-edit]'); if (!b) return;
    const inp = document.createElement('input'); inp.type = 'text'; inp.className = 'hello-in'; inp.value = state.name; inp.maxLength = NAME_MAX; inp.setAttribute('aria-label', 'Your first name'); inp.enterKeyHint = 'done';
    inp.style.width = Math.max(3, inp.value.length + 1) + 'ch';
    b.replaceWith(inp); inp.focus(); inp.select();
    let done = false;
    const save = () => { if (done) return; done = true; const n = cleanName(inp.value); if (n && n !== state.name) { state.name = n; app && app.toast(`Got it, ${n}.`); } paintHello(); };
    inp.addEventListener('input', () => { inp.style.width = Math.max(3, inp.value.length + 1) + 'ch'; });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); inp.blur(); } if (ev.key === 'Escape') { inp.value = state.name; inp.blur(); } });
    inp.addEventListener('blur', save);
  });
  /* ---------- Next steps: during the welcome, today and tomorrow. Once your hub is yours, the card stays as a quiet
     "Up next": today, tomorrow, then your next check-in. There is always a next thing to do, and every date is tappable. ---------- */
  let stepsMode = 'intro', stepsSig = '', loggedOnce = false, startedOnce = false;
  scr.addEventListener('path:start', () => { startedOnce = true; });
  scr.addEventListener('path:log', e => { if (e.detail.a !== 'undo') loggedOnce = true; });
  const WD3 = DAY3;
  const TICK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const dayDate = n => (scr.__pathDate ? scr.__pathDate(n) : new Date(2026, 11, 2 + n));
  function stepsData() {
    const T = scr.__pathDay ? scr.__pathDay() : 0;
    if (stepsMode === 'intro') {
      const unit = state.per === 'day' ? 'day' : noun(1);
      // the first one is already behind you: you just made your commitment
      return [{ d: T, top: 'Today', text: 'Create your first commitment', cls: 'done', done: true, j: 0 },
        { d: T, top: 'Today', text: 'Unlock your project folder', cls: 'next', xp: '+30 XP', j: 0 }];
    }
    const t = scr.__pathToday && scr.__pathToday(), cs = scr.__commits(); if (!t || !cs.length) return [];
    // today: head over and check in (done once everything is in), then tomorrow's check-in. Always two, always something next.
    const todo = cs.map((c, j) => j).filter(j => t.live[j] && t.on[j] && !t.ans[j]);
    if (todo.length && startedOnce && !loggedOnce) return [{ d: T, top: 'Today', text: 'Get started', cls: 'done', done: true, j: todo[0] },
      { d: T, top: 'Today', text: 'Check in for today', cls: 'next', xp: `+${25 * todo.length} XP`, j: todo[0] }];
    return [todo.length ? { d: T, top: 'Today', text: `Head over to your commitments and ${loggedOnce ? 'check in' : 'get started'}`, cls: 'next', xp: `+${25 * todo.length} XP`, j: todo[0] }
        : { d: T, top: 'Today', text: 'All done for today', cls: 'next done', done: true, j: 0 },
      { d: T + 1, top: 'Tomorrow', text: 'Come back tomorrow for your daily check-in', cls: 'later', xp: '+25 XP', j: 0 }];
  }
  function paintSteps() {
    const card = q('[data-steps-card]'); if (!card || card.hidden) return;
    const rows = stepsData(), sig = stepsMode + JSON.stringify(rows);
    if (sig === stepsSig) return; stepsSig = sig;
    card.classList.toggle('settled', stepsMode === 'live');
    const lb = card.querySelector('[data-steps-lbl]'); if (lb) lb.hidden = stepsMode !== 'live';      // the label comes once the welcome is over
    q('[data-steps]').innerHTML = rows.map((o, i) => {
      // while the hub is still to unlock, step 2 carries the button
      const go = stepsMode === 'intro' && i === 1 ? '<button class="btn ack" type="button" data-ack><span class="face"><span>Go to project folder</span></span></button>' : '';
      return `<li class="step3 ${o.cls}${go ? ' has-go' : ''}" style="--k:${i}">
        <button class="cal" type="button" data-cal="${o.d}" data-cal-j="${o.j}" data-cal-k="${o.kind || 'day'}" aria-label="Step ${i + 1}: ${esc(o.text)}. Open on your path"><b>${i + 1}</b></button>
        <div class="s-body">${go || (stepsMode === 'intro' ? `<span class="st-pill${o.done ? ' done' : ''}"><span>${esc(o.text)}</span>${o.done ? `<i class="st-ck" aria-label="Done">${TICK}</i>` : ''}</span>` : `<b class="s-t">${esc(o.text)}</b>`)}</div>${o.done && stepsMode !== 'intro' ? `<span class="s-ck" aria-label="Done">${TICK}</span>` : ''}</li>`;
    }).join('');
  }
  function showSteps() {
    const c = q('[data-steps-card]'); c.hidden = false; c.classList.add('in');
    stepsSig = ''; paintSteps();
  }
  scr.__paintSteps = () => { stepsSig = ''; paintSteps(); };
  ['path:log', 'path:start', 'path:day', 'lv:up'].forEach(ev => scr.addEventListener(ev, () => setTimeout(paintSteps, 30)));
  // a date on the card opens that day on your road (tomorrow shows its countdown)
  function calOpen(el) {
    if (!ready()) { app && app.toast(stepsMode === 'intro' ? 'Tap “Let’s do it” to unlock your project folder.' : 'Tap “Got it” to unlock your project folder.'); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; }
    const j = +el.dataset.calJ || 0;
    openPath(j);
    setTimeout(() => scr.__pathGo && scr.__pathGo(+el.dataset.cal, el.dataset.calK), reduce ? 0 : 80);
  }
  const obUp = () => state.phase === 'onb' || !!document.querySelector('.onb.as-sheet.up');   // the questions are showing
  async function ack(btn) {
    if (btn.disabled || obUp()) return;
    btn.disabled = true;
    // the step ticks itself off in place: the button turns into its own done line, nothing blinks or comes back
    const li = btn.closest('.step3'), body = li && li.querySelector('.s-body');
    if (li && body) {
      li.classList.remove('next', 'has-go'); li.classList.add('done');
      const cal = li.querySelector('.cal'); if (cal) cal.hidden = false;
      // the same done pill as step 1, ticked off with the same pop
      body.innerHTML = `<span class="st-pill done st-new"><span>Go to project folder</span><i class="st-ck" aria-label="Done">${TICK}</i></span>`;
    }
    q('[data-steps-card]').classList.add('acked');
    await award(20, li || btn, 'Next steps');
    await wait(500);
    openReward();
  }

  /* ================= 3. Reward unlocked: your commitment hub ================= */
  // nothing opens on its own: claim it, the reward drops into your home, the page runs down to it and it shines until you tap it
  const reward = q('[data-reward]');
  let hubNew = false;
  function openReward() {
    { const rb = q('[data-reward-body]'); rb.textContent = 'Your whole path for '; const gb = document.createElement('b'); gb.textContent = (state.goal || '').replace(/^(\w)(?![A-Z])/, m => m.toLowerCase()); rb.append(gb, ', one day at a time'); }
    reward.hidden = false; reward.classList.remove('on', 'out', 'pull'); void reward.offsetWidth; reward.classList.add('on');
    setTimeout(() => { UI.burst && UI.burst(q('.rw-box'), 70, 10); }, reduce ? 0 : 1000);
    setTimeout(() => q('[data-reward-go]').focus({ preventScroll: true }), reduce ? 0 : 600);
  }
  async function claimReward() {
    if (reward.hidden || reward.classList.contains('pull')) return;
    reward.classList.add('pull');                                          // the card is pulled down, into the page
    await wait(560);
    reward.hidden = true; reward.classList.remove('on', 'out', 'pull');
    hubNew = true;
    const card = buildMapCard(), home = q('[data-view="home"]');
    stepsMode = 'live'; const sc = q('[data-steps-card]'); if (sc) { sc.classList.remove('acked'); sc.classList.add('acked'); sc.hidden = true; }   // next steps is done once the hub is yours; the feed comes with a second commitment
    homeView.classList.remove('bare');                                         // the rest of home arrives once you are back from the road
    drop.classList.add('pp-intro');                                         // the folder stays shut; opening it shows just the road
    setTimeout(() => { const w = q('[data-wrap="0"]'); if (!w) return; w.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); setTimeout(() => spotlight(w.querySelector('.map-card')), reduce ? 0 : 650); }, reduce ? 0 : 250);
    scr.addEventListener('path:landed', () => award(10, q('[data-pp-map]'), 'Project folder'), { once: true });
  }
  /* ---------- Then it's obvious where to go: everything dims but your commitment, and an arrow says "Go to hub" ---------- */
  let spot = null;
  const DOWN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15M6 13l6 6 6-6"/></svg>';
  function spotlight(card) {
    if (!card || spot || card.closest('.mc-wrap.open')) return;            // already opened it: nothing to point at
    const mk2 = cls => { const e = document.createElement('div'); e.className = cls; scr.appendChild(e); return e; };
    spot = { card, dim: mk2('spot'), ring: mk2('spot-ring'), tip: mk2('spot-tip') };
    spot.dim.setAttribute('aria-hidden', 'true'); spot.ring.setAttribute('aria-hidden', 'true');
    spot.tip.innerHTML = `<span>Open your project folder</span>${DOWN}`; card.classList.add('spot-on');
    placeSpot();
    homeView.addEventListener('scroll', placeSpot, { passive: true });
    window.addEventListener('resize', placeSpot);
    // while it's dark there is one way through: any tap, anywhere on the screen, opens the commitment hub
    // (nothing underneath, like the $5 chip, can open on top of it)
    setTimeout(() => card.focus({ preventScroll: true }), reduce ? 0 : 300);
  }
  scr.addEventListener('click', e => {
    if (!spot || e.target.closest('.onb')) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    openPath(+spot.card.dataset.openPath || 0);
  }, true);
  function placeSpot() {
    if (!spot) return;
    const r = local(spot.card), W = scr.offsetWidth, H = scr.offsetHeight, x = r.x - 12, y = r.y - 12, w = r.w + 24, h = r.h + 24, R = 28;
    const hole = `M${x + R} ${y}H${x + w - R}A${R} ${R} 0 0 1 ${x + w} ${y + R}V${y + h - R}A${R} ${R} 0 0 1 ${x + w - R} ${y + h}H${x + R}A${R} ${R} 0 0 1 ${x} ${y + h - R}V${y + R}A${R} ${R} 0 0 1 ${x + R} ${y}Z`;
    spot.dim.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z${hole}")`;
    Object.assign(spot.ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    const below = y < 110;
    spot.tip.classList.toggle('below', below);
    Object.assign(spot.tip.style, { left: (x + w / 2) + 'px', top: (below ? y + h + 10 : y - 10) + 'px' });
  }
  function unspot() {
    if (!spot) return;
    const s2 = spot; spot = null; s2.card.classList.remove('spot-on');
    homeView.removeEventListener('scroll', placeSpot); window.removeEventListener('resize', placeSpot);
    [s2.dim, s2.ring, s2.tip].forEach(e => { e.classList.add('out'); setTimeout(() => e.remove(), reduce ? 0 : 320); });
  }
  const TODAY_BTN = `<button class="today-btn" type="button" data-today hidden aria-label="Today: log all your commitments"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Today <b data-today-n>0/1</b></button>`;
  const ORG_BTN = `<button class="org-btn" type="button" data-org aria-label="Organize your commitments into folders"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>Organize</button>`;
  scr.__lv = () => xp.lv;
  scr.__xp = () => ({ lv: xp.lv, cur: xp.cur, need: need(xp.lv), name: nameOf(xp.lv) });
  scr.__openLevels = () => openLevels();
  // demo build: a shortcut to level 2 (Today list), 3 (streaks) and 4 (folders), and a new day
  const demo = document.querySelector('[data-demo-xp]'), demoDay = document.querySelector('[data-demo-day]');
  const ready = () => state.phase === 'home' && !!q('.map-card');
  if (demo) demo.addEventListener('click', () => {
    if (!ready()) { app && app.toast('Finish the welcome first, then boost.'); return; }
    demo.classList.remove('hit'); void demo.offsetWidth; demo.classList.add('hit');
    award(200, liveBar() || demo, 'Demo boost');
  });
  const demoSkip = document.querySelector('[data-demo-skip]');
  const syncSkip = () => { if (demoSkip) demoSkip.hidden = state.phase !== 'onb'; };
  if (demoSkip) demoSkip.addEventListener('click', () => { if (state.phase === 'onb' && scr.__obSkip) scr.__obSkip(); syncSkip(); });
  new MutationObserver(syncSkip).observe(scr, { attributes: true, attributeFilter: ['data-phase'] }); syncSkip();
  if (demoDay) demoDay.addEventListener('click', () => {
    if (!ready()) { app && app.toast('Finish the welcome first, then skip ahead.'); return; }
    demoDay.classList.remove('hit'); void demoDay.offsetWidth; demoDay.classList.add('hit');
    scr.__pathDay && scr.__pathDay(scr.__pathDay() + 1);
  });
  const LONGD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  scr.addEventListener('path:day', e => {
    const d = e.detail.date;
    qa('.h-date').forEach(h => { h.textContent = `${LONGD[d.getDay()]}, ${MONS[d.getMonth()]} ${d.getDate()}`; h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); });
    if (scr.__todayPaint) scr.__todayPaint();
  });

  /* ---------- Your commitments: one card each, its kind at a glance ---------- */
  const KG = {
    day: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    week: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 14h9"/>',
    fortnight: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 13.5h9M7.5 16.5h9"/>',
    month: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.5h.01M12 16.5h.01"/>'
  };
  KG.year = KG.month;
  KG.every = '<path d="M4 9a8 8 0 0 1 14-3l2 2"/><path d="M20 4v4h-4"/><path d="M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M4 20v-4h4"/>';
  KG.by = '<path d="M6 21V4"/><path d="M6 4h11l-2 4 2 4H6"/>';
  KG.on = '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M12 12.6l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="currentColor" stroke="none"/>';
  const kindIco = per => `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KG[per] || KG.week}</svg>`;
  const target = c => (c.per === 'day' ? 7 : c.per === 'week' ? Math.min(7, c.times) : c.per === 'fortnight' ? Math.min(14, c.times) : c.per === 'month' ? Math.min(30, c.times) : c.times);
  // the ring's track is cut into one notch per check-in the period asks for: 7 for a daily goal, 3 for 3x a week...
  function ring(j, c) {
    const now = scr.__pathPeriod ? scr.__pathPeriod(j) : null, y = now ? now.yes : 0, tg = now ? now.target : target(c);
    const n = Math.min(14, tg), g = n > 1 ? 3 : 0, d = 100 / n - g;
    return `<span class="ring kr"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="${d.toFixed(2)} ${g}"/><circle class="val" data-c-ring="${j}" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="${Math.min(1, y / tg) * 100} 100"/></svg><b data-c-done="${j}">${y}/${tg}</b></span>`;
  }
  function card(c, j, k) {
    const due = c.due.reduce((n, x) => n + x.amount, 0);
    return `<div class="mc-wrap" data-wrap="${j}"><div class="card3d commit map-card k-${c.kind === 'times' ? c.per : c.kind}${hubNew && j === 0 ? ' shine' : ''}${c.fresh ? ' shine fresh' : ''}${c.done ? (c.failed ? ' failed' : ' gold') : ''}" role="button" tabindex="0" data-open-path="${j}" data-tilt3d style="--k:${k}" aria-expanded="false" aria-label="Show the path for ${esc(c.goal)}">
        <span class="t">${c.done ? (c.failed ? `<i class="gold-k fail-k">Not completed · ${c.pct}%</i>` : '<i class="gold-k">🏆 Completed</i>') : ''}<b>${esc(c.goal)}</b>${c.why && c.why !== 'Just started' ? `<i class="why">${esc(c.why)}</i>` : ''}<span class="kind kstrip${due ? ' hasdue' : ''}"><span class="ks ks-sch"><i class="kd">${esc(often(c))}</i></span>${(() => { const e = endChip(c, j, 1); return e ? `<span class="ks ks-act"><small>${c.kind === 'by' ? 'Due' : 'Ends'}</small>${e}</span>` : ''; })()}<span class="ks ks-act${due ? ' ks-due' : ''}"><small>${due ? 'Due' : 'Pledge'}</small>${due ? `<button class="c-due" type="button" data-release-open="${j}" aria-label="Release $${due} for ${esc(c.goal)}">$${due}</button>` : `<button class="c-stake" type="button" data-edit-pledge="${j}" aria-label="Pledge for ${esc(c.goal)}: $${c.pledge}. Tap to change.">$${c.pledge}</button>`}</span></span>
        <span class="r">${CHEV}</span>
      </div><div class="mc-drop"></div></div>`;
  }
  const open = new Set();                                                  // folders you've opened
  /* finished goals: a trophy for the cabinet, a golden card, and a Completed folder if you'd rather tuck it away */
  const trophies = [];
  // the end date, on the card: tap it to move it. "Every..." and "# times..." end on c.until, "By..." is due on c.by
  const isoOf = n => { const d = dOf(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function endChip(c, j, short) {
    if (c.done || c.kind === 'on') return '';
    const n = c.kind === 'by' ? c.by : c.until, today = scr.__pathDay ? scr.__pathDay() : 0, min = isoOf(Math.max(today, c.start || 0) + 1);
    const lbl = n == null ? 'No end date' : `${c.kind === 'by' ? 'Due' : 'Ends'} ${mdOf(n)}${dOf(n).getFullYear() !== 2026 ? ', ' + dOf(n).getFullYear() : ''}`;
    const shown = !short ? lbl : n == null ? 'No end date' : `${mdOf(n)}${dOf(n).getFullYear() !== 2026 ? ', ' + dOf(n).getFullYear() : ''}`;
    return `<label class="c-end" aria-label="${esc(lbl)}. Tap to change the end date."><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>${esc(shown)}<input type="date" data-end-pick="${j}" min="${min}" max="2028-12-31"${n != null ? ` value="${isoOf(n)}"` : ''}></label>`;
  }
  scr.addEventListener('change', e => {
    const el = e.target.closest && e.target.closest('[data-end-pick]'); if (!el || !el.value) return;
    const c = commits[+el.dataset.endPick]; if (!c) return;
    const [y, m, d] = el.value.split('-').map(Number), n = Math.round((new Date(y, m - 1, d) - dOf(0)) / 864e5);
    if (c.kind === 'by') c.by = n; else c.until = n;
    window.SFX && SFX('soft'); buildMapCard(); scr.dispatchEvent(new CustomEvent('path:refresh'));
  });
  scr.__complete = (j, pct) => { const c = commits[j]; if (!c || c.done) return; c.done = true; c.pct = pct == null ? 100 : pct; trophies.unshift(Object.assign(trophyRec(c, j), { pct: c.pct })); buildMapCard(); };
  scr.__fail = (j, pct) => { const c = commits[j]; if (!c || c.done) return; c.done = true; c.failed = true; c.pct = pct; buildMapCard(); };
  // everything the trophy remembers: when, how it went, what grew
  function trophyRec(c, j) {
    const h = (scr.__pathHistory ? scr.__pathHistory() : []).filter(e => e.j === j).sort((x, y) => x.d - y.d), DAY = 864e5;
    const yes = h.filter(e => e.a === 'yes').length, no = h.filter(e => e.a === 'no').length;
    let best = 0, run = 0, prev = null; h.forEach(e => { if (e.a === 'yes') { run = prev != null && e.d === prev + 1 && run ? run + 1 : 1; best = Math.max(best, run); } else run = 0; prev = e.d; });
    const today = scr.__pathDay ? scr.__pathDay() : 0, start = new Date(Date.now() - (today - (c.start || 0)) * DAY);
    const g = scr.__garden && scr.__garden.roster ? scr.__garden.roster().find(o => o.j === j) : null;
    return { goal: c.goal, at: new Date(), start, commit: commitText(c), why: c.why, pledge: c.pledge, yes, no, best, days: Math.max(1, today - (c.start || 0) + 1), plant: g ? g.sp : c.plant || null, stage: g && scr.__garden.stage ? scr.__garden.stage(g.lv) : null };
  }
  const fmtD = d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  function trophySheet(i) {
    const t = trophies[i]; if (!t) return; q('.cab-sheet') && q('.cab-sheet').remove();
    const pl = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`, row = (l, v) => `<div class="cs-row"><span>${l}</span><b>${v}</b></div>`;
    const el = document.createElement('div'); el.className = 'cab-sheet';
    el.innerHTML = `<div class="cs-card" role="dialog" aria-modal="true" aria-label="Trophy"><button type="button" class="cs-x" data-cs-x aria-label="Close">×</button>
      <div class="cs-cup">🏆</div><h3>${esc(t.goal)}</h3><p class="cs-sub">Completed ${fmtD(t.at)}</p>
      ${t.commit ? `<p class="cs-what">${esc(t.commit)}</p>` : ''}
      <div class="cs-grid">${row('Started', t.start ? fmtD(t.start) : '—')}${row('Finished', fmtD(t.at))}${row('Lasted', pl(t.days || 1, 'day'))}
        ${t.pct != null ? row('Success', t.pct + '%') : ''}${row('Check-ins', t.yes != null ? t.yes : '—')}${row('Misses', t.no != null ? t.no : '—')}${row('Best streak', t.best != null ? pl(t.best, 'day') : '—')}
        ${t.pledge != null ? row('Pledge', '$' + t.pledge + ' per miss') : ''}${t.plant ? row('Grew', esc((window.__speciesName && window.__speciesName(t.plant)) || t.plant) + (t.stage ? ' · ' + t.stage : '')) : ''}</div>
      ${t.why ? `<p class="cs-why">Why: ${esc(t.why)}</p>` : ''}</div>`;
    document.querySelector('#wscr').appendChild(el); window.SFX && SFX('sheet'); requestAnimationFrame(() => el.classList.add('on'));
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-cs-x]')) { el.classList.remove('on'); setTimeout(() => el.remove(), 260); } });
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-trophy]'); if (t) { e.stopPropagation(); trophySheet(+t.dataset.trophy); } }, true);
  scr.__hideDone = j => { const c = commits[j]; if (!c) return; if (!folders.includes('Completed')) { folders.push('Completed'); fcol.Completed = '#F5B301'; } c.folder = 'Completed'; open.delete('Completed'); buildMapCard(); app.toast('Moved to Completed.'); };
  const cabinetHTML = () => `<div class="cab"><h4>Trophy cabinet</h4>${trophies.length ? `<div class="cab-row">${trophies.map((t, i) => `<div class="cab-t" data-trophy="${i}" role="button" tabindex="0" aria-label="See this trophy"><span class="cab-cup">🏆</span><b>${esc(t.goal)}</b><small>${t.at.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div>`).join('')}</div>` : '<p class="cab-none">Finish a commitment and its trophy lands here.</p>'}</div>`;
  function buildMapCard() {
    if (drop.closest('[data-map-slot]')) pathView.appendChild(drop);      // the map steps out while the list is redrawn
    if (org) { paintOrgMode(); return q('.map-card'); }
    const lv4 = true, byOrd = (a, b) => ord(a[1]) - ord(b[1]), loose = commits.map((c, j) => [c, j]).filter(([c]) => !c.folder || !folders.includes(c.folder)).sort(byOrd);
    let k = 0;
    q('[data-map-slot]').innerHTML = `<div class="sec commit-sec"><h3>Commitments</h3><span data-active>${commits.length}</span>${ORG_BTN}</div>
      <div class="commit-stack">
      ${loose.map(([c, j]) => card(c, j, k++)).join('')}
      ${lv4 ? folders.map(f => {
        const inside = commits.map((c, j) => [c, j]).filter(([c]) => c.folder === f).sort(byOrd), on = open.has(f);
        return `<div class="fold cat${on ? ' open' : ''}" style="--k:${k++};--fc:${fcol[f] || FCOL[0]}"><div class="fold-h"><button class="fold-tg" type="button" data-fold="${esc(f)}" aria-expanded="${on}"><b>${esc(f)}</b><small>${inside.length} commitment${inside.length === 1 ? '' : 's'}</small></button><button class="fold-more" type="button" data-org aria-label="Organize ${esc(f)}">${DOTS}</button><button class="fold-chev" type="button" data-fold="${esc(f)}" aria-label="Open or close ${esc(f)}">${CHEV}</button></div>
          <div class="fold-b">${inside.length ? inside.map(([c, j]) => card(c, j, 0)).join('') : '<p class="fold-empty">Empty. Move commitments here from Organize.</p>'}</div></div>`;
      }).join('') : ''}
      </div>`;
    qa('.map-card').forEach(tilt3d);
    if (openJ >= 0) { const w = q(`[data-wrap="${openJ}"]`); if (w) { w.querySelector('.mc-drop').appendChild(drop); w.classList.add('open'); w.querySelector('.map-card').setAttribute('aria-expanded', 'true'); } else openJ = -1; }
    if (scr.__pathRender) scr.__pathRender();                          // the hub is ready with your goal before it opens
    if (scr.__todayPaint) scr.__todayPaint();
    return q('.map-card');
  }
  /* ---------- Organize, in place: drag commitments between categories, colour, rename, reorder, delete ---------- */
  const FCOL = ['#3B82F6', '#8B5CF6', '#EC4899', '#EF4444', '#F97316', '#F59E0B', '#22C55E', '#14B8A6', '#06B6D4'];
  const fcol = {};                                                          // a category's colour
  const ord = j => (commits[j].ord != null ? commits[j].ord : j);           // display order; the list underneath keeps its indices
  const SV = (d, w = 18) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const DOTS = SV('<circle cx="12" cy="5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/>');
  const O_PEN = SV('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>'), O_UP = SV('<path d="M12 19V5M6 11l6-6 6 6"/>'), O_DN = SV('<path d="M12 5v14M6 13l6 6 6-6"/>');
  const O_DEL = SV('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), O_GRIP = SV('<path d="M5 8h14M5 12h14M5 16h14"/>'), O_ADD = SV('<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M12 9.5v6M9 12.5h6"/>', 15);
  let org = null;
  function enterOrg() {
    closePath();
    org = { f: folders.map(n => ({ id: n, n, c: fcol[n] || FCOL[0] })), items: commits.map((c, j) => ({ j, f: c.folder && folders.includes(c.folder) ? c.folder : '' })).sort((a, b) => ord(a.j) - ord(b.j)), edit: null, n: 0 };
    buildMapCard();
    q('[data-map-slot]').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }
  function paintOrgMode() {
    const row = it => { const c = commits[it.j]; return `<div class="o-row" data-o-j="${it.j}"><span class="o-t"><b>${esc(c.goal)}</b>${c.why && c.why !== 'Just started' ? `<small>to ${esc(c.why.replace(/^to\s+/i, ''))}</small>` : ''}</span><b class="o-amt">$${c.pledge}</b><button class="o-grip" type="button" data-o-grip aria-label="Drag ${esc(c.goal)}">${O_GRIP}</button></div>`; };
    const loose = org.items.filter(it => !it.f || !org.f.some(f => f.id === it.f));
    q('[data-map-slot]').innerHTML = `<div class="org-mode"><h3 class="o-kick">Drag items to reorder</h3>
      <div class="o-bar"><button type="button" class="o-b add" data-o-add>${O_ADD}Add category</button><button type="button" class="o-b cancel" data-o-cancel>Cancel</button><button type="button" class="o-b save" data-o-save>Save</button></div>
      <div class="o-stack" data-o-stack>
        <div class="o-items o-loose${loose.length ? '' : ' empty'}" data-o-f="">${loose.map(row).join('')}</div>
        ${org.f.map((f, i) => { const inside = org.items.filter(it => it.f === f.id), ed = org.edit === f.id;
          return `<div class="o-cat" style="--fc:${f.c}" data-o-cat="${i}"><div class="o-h">
            <span class="o-t">${ed ? `<input class="o-in" data-o-name value="${esc(f.n)}" maxlength="24" aria-label="Category name">` : `<b>${esc(f.n)}</b>`}<small>${inside.length} commitment${inside.length === 1 ? '' : 's'}</small></span>
            ${ed ? `<button type="button" class="o-done" data-o-done>Done</button>` : `<button type="button" class="o-dot" data-o-col="${i}" aria-label="Colour"><i></i></button><button type="button" class="o-ic" data-o-ren="${i}" aria-label="Rename">${O_PEN}</button>`}
            <button type="button" class="o-ic" data-o-mv="${i}" data-dir="-1"${i ? '' : ' disabled'} aria-label="Move up">${O_UP}</button><button type="button" class="o-ic" data-o-mv="${i}" data-dir="1"${i < org.f.length - 1 ? '' : ' disabled'} aria-label="Move down">${O_DN}</button>
            <button type="button" class="o-ic del" data-o-del="${i}" aria-label="Delete">${O_DEL}</button></div>
            <div class="o-items" data-o-f="${esc(f.id)}">${inside.map(row).join('')}</div></div>`; }).join('')}
      </div></div>`;
    const inp = q('[data-o-name]'); if (inp) { inp.focus(); inp.select(); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); orgDone(); } }); }
  }
  function orgRead() {                                                     // what the list looks like now, after any drags
    if (!org) return; const items = [];
    qa('[data-o-stack] .o-items').forEach(box => box.querySelectorAll('[data-o-j]').forEach(r => items.push({ j: +r.dataset.oJ, f: box.dataset.oF })));
    if (items.length === org.items.length) org.items = items;
  }
  function orgDone() { const inp = q('[data-o-name]'), f = org.f.find(x => x.id === org.edit); if (f && inp) { const v = inp.value.trim().replace(/\s+/g, ' ').slice(0, 24); if (v) f.n = v; } org.edit = null; orgRead(); paintOrgMode(); }
  function orgSave() {
    if (org.edit) orgDone();
    orgRead();
    const nm = {}; org.f.forEach(f => { nm[f.id] = f.n; });
    folders = org.f.map(f => f.n);
    Object.keys(fcol).forEach(k => delete fcol[k]); org.f.forEach(f => { fcol[f.n] = f.c; });
    org.items.forEach((it, i) => { const c = commits[it.j]; c.ord = i; c.folder = it.f && nm[it.f] ? nm[it.f] : ''; });
    [...open].forEach(f => { if (!folders.includes(f)) open.delete(f); }); folders.forEach(f => open.add(f));
    org = null; buildMapCard();
  }
  function orgCancel() { org = null; buildMapCard(); }
  // a small card on top of everything: a colour, or "are you sure?"
  function orgModal(html, onClick) {
    const m = document.createElement('div'); m.className = 'o-modal'; m.innerHTML = `<div class="o-card" role="dialog" aria-modal="true">${html}</div>`; scr.appendChild(m);
    requestAnimationFrame(() => m.classList.add('on'));
    const close = () => { m.classList.remove('on'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('click', e => { e.stopPropagation(); if (e.target === m) return close(); onClick(e, close); });
    return m;
  }
  function orgColor(i) {
    const f = org.f[i];
    orgModal(`<b>Category Color</b><p>Choose a color</p><div class="o-sw">${FCOL.map(c => `<button type="button" data-sw="${c}" style="--c:${c}" aria-label="Colour"${c === f.c ? ' class="on"' : ''}>${c === f.c ? SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16) : ''}</button>`).join('')}</div>`, (e, close) => {
      const b = e.target.closest('[data-sw]'); if (!b) return; orgRead(); f.c = b.dataset.sw; paintOrgMode(); close();
    });
  }
  function orgDelete(i) {
    const f = org.f[i];
    orgModal(`<b>Delete Category</b><p>Are you sure you want to delete “${esc(f.n)}”? The commitments inside will become uncategorized.</p><div class="o-alert"><button type="button" data-oa="no">Cancel</button><button type="button" class="bad" data-oa="yes">Delete</button></div>`, (e, close) => {
      const b = e.target.closest('[data-oa]'); if (!b) return; close(); if (b.dataset.oa !== 'yes') return;
      orgRead(); org.items.forEach(it => { if (it.f === f.id) it.f = ''; }); org.f.splice(i, 1); paintOrgMode();
    });
  }
  scr.addEventListener('click', e => {
    if (!org) return; const t = e.target; let el;
    if (!t.closest('.org-mode')) return;
    e.stopPropagation();
    if (t.closest('[data-o-save]')) return orgSave();
    if (t.closest('[data-o-cancel]')) return orgCancel();
    if (t.closest('[data-o-done]')) return orgDone();
    if (t.closest('[data-o-add]')) { orgRead(); if (org.edit) orgDone(); const n = folders.length + (++org.n), id = 'new:' + org.n; org.f.unshift({ id, n: `New Category ${n}`, c: FCOL[0] }); org.edit = id; paintOrgMode(); return; }
    if ((el = t.closest('[data-o-col]'))) return orgColor(+el.dataset.oCol);
    if ((el = t.closest('[data-o-ren]'))) { orgRead(); if (org.edit) orgDone(); org.edit = org.f[+el.dataset.oRen].id; paintOrgMode(); return; }
    if ((el = t.closest('[data-o-del]'))) return orgDelete(+el.dataset.oDel);
    if ((el = t.closest('[data-o-mv]'))) { orgRead(); const i = +el.dataset.oMv, k2 = i + +el.dataset.dir; if (k2 < 0 || k2 >= org.f.length) return; [org.f[i], org.f[k2]] = [org.f[k2], org.f[i]]; paintOrgMode(); return; }
  }, true);
  // drag a commitment into a category: by its handle straight away, or anywhere on the row (a short drag with a mouse,
  // a press-and-hold on touch). It follows your finger, the list makes room, and the category it's over lights up.
  let drag = null;
  function dragStart(rowEl, x, y) {
    if (org.edit) { const inp = q('[data-o-name]'), f = org.f.find(z => z.id === org.edit); if (f && inp && inp.value.trim()) f.n = inp.value.trim().replace(/\s+/g, ' ').slice(0, 24); org.edit = null; }
    const stack = q('[data-o-stack]'), r = rowEl.getBoundingClientRect();
    drag = { rowEl, stack, dy: y - r.top, view: rowEl.closest('.content'), raf: 0, y };
    rowEl.classList.add('lift'); stack.classList.add('dragging');
    navigator.vibrate && navigator.vibrate(8);
  }
  function dragMove(x, y) {
    const d = drag; if (!d) return; d.y = y;
    const rowEl = d.rowEl; rowEl.style.pointerEvents = 'none';
    const under = document.elementFromPoint(x, y); rowEl.style.pointerEvents = '';
    qa('.o-cat.over, .o-loose.over').forEach(c => c.classList.remove('over'));
    if (!under || !d.stack.contains(under)) return;
    const other = under.closest('.o-row'), cat = under.closest('.o-cat'), box = under.closest('.o-items') || (cat && cat.querySelector('.o-items'));
    (cat || under.closest('.o-loose'))?.classList.add('over');
    if (other && other !== rowEl) { const r = other.getBoundingClientRect(); other.parentNode.insertBefore(rowEl, y < r.top + r.height / 2 ? other : other.nextSibling); }
    else if (box && !other && box !== rowEl.parentNode) box.appendChild(rowEl);
    // near the top or bottom of the screen, the page scrolls along
    if (d.view && !d.raf) { const tick = () => { if (drag !== d) return; const v = d.view.getBoundingClientRect(), e2 = 70; const sp = d.y < v.top + e2 ? -(v.top + e2 - d.y) / 5 : d.y > v.bottom - 120 ? (d.y - (v.bottom - 120)) / 5 : 0; if (sp) { d.view.scrollTop += sp; d.raf = requestAnimationFrame(tick); } else d.raf = 0; }; d.raf = requestAnimationFrame(tick); }
  }
  function dragEnd() {
    const d = drag; if (!d) return; drag = null; cancelAnimationFrame(d.raf);
    d.rowEl.classList.remove('lift'); d.stack.classList.remove('dragging'); qa('.o-cat.over, .o-loose.over').forEach(c => c.classList.remove('over'));
    orgRead(); paintOrgMode();
    const moved = q(`[data-o-j="${d.rowEl.dataset.oJ}"]`); if (moved) { moved.classList.add('dropped'); setTimeout(() => moved.classList.remove('dropped'), 600); }
  }
  // while a drag is on, the page doesn't scroll under your finger
  document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  scr.addEventListener('pointerdown', e => {
    if (!org) return;
    const rowEl = e.target.closest('.org-mode .o-row'); if (!rowEl || (e.target.closest('button, input') && !e.target.closest('[data-o-grip]'))) return;
    const grip = !!e.target.closest('[data-o-grip]'), touch = e.pointerType === 'touch', x0 = e.clientX, y0 = e.clientY;
    if (grip) e.preventDefault();
    let hold = 0, started = false;
    const begin = (x, y) => { if (started) return; started = true; clearTimeout(hold); dragStart(rowEl, x, y); };
    if (grip) begin(x0, y0);
    else if (touch) hold = setTimeout(() => begin(x0, y0), 280);              // press and hold to pick it up
    const move = ev => {
      if (!started) {
        const far = Math.hypot(ev.clientX - x0, ev.clientY - y0);
        if (touch) { if (far > 10) cleanup(); return; }                      // a swipe is a scroll, not a drag
        if (far > 5) begin(ev.clientX, ev.clientY); else return;
      }
      ev.preventDefault(); dragMove(ev.clientX, ev.clientY);
    };
    const cleanup = () => { clearTimeout(hold); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); };
    const up = () => { cleanup(); if (started) dragEnd(); };
    document.addEventListener('pointermove', move, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  const FOLDER = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
  // a new commitment from the + flow
  scr.__addCommitment = async o => {
    // every new commitment is a new seed: from the second on, you choose what it grows into
    if (!o.plant && commits.length >= 1 && scr.__pickSeed) o.plant = await scr.__pickSeed(commits.length + 1);
    const today = scr.__pathDay ? scr.__pathDay() : 0, c = mk(o, o.start != null ? Math.max(today, o.start) : today);
    if (o.plant) c.plant = o.plant;
    c.fresh = true; commits.push(c);
    closePath();
    const el = buildMapCard(), mine = q(`[data-open-path="${commits.length - 1}"]`) || el;
    mine.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    await wait(700);
    UI.burst && UI.burst(mine, 30, 8);
    award(40, mine, 'New commitment');
  };


  /* ---------- Change a pledge: tap the $ on a card, or the chip on the road ---------- */
  const stakeSheet = q('[data-stake-sheet]'), stakeIn = q('[data-stake-in]');
  const COINS = [1, 5, 10, 20, 50, 100];
  let stakeJ = 0, stakeV = 5;
  function paintStake() {
    qa('[data-stake-coin]').forEach(b => { const on = +b.dataset.stakeCoin === stakeV; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    const sv = q('[data-stake-save] .face'), was = commits[stakeJ].pledge;
    sv.textContent = stakeV === was ? 'Keep $' + was : `Change to $${stakeV}`;
  }
  function openStake(j) {
    stakeJ = Math.max(0, Math.min(commits.length - 1, j | 0)); const c = commits[stakeJ]; stakeV = c.pledge;
    q('[data-stake-goal]').textContent = c.goal;
    q('[data-stake-coins]').innerHTML = COINS.map(v => `<button type="button" class="ob-coin" data-stake-coin="${v}" role="radio" aria-checked="false">$${v}</button>`).join('');
    stakeIn.value = stakeV; paintStake();
    showSheet(stakeSheet);
  }
  async function saveStake() {
    const c = commits[stakeJ], was = c.pledge;
    c.pledge = stakeV; if (stakeJ === 0) state.pledge = stakeV;
    await hideSheet(stakeSheet);
    if (stakeV === was) return;
    if (+map.dataset.active === stakeJ) showHeader(stakeJ);
    buildMapCard();
    const chip = scr.classList.contains('on-path') ? q('.pp-chips .chip.gold') : q(`[data-edit-pledge="${stakeJ}"]`);
    if (chip) { chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop'); }
  }
  stakeIn.addEventListener('input', () => { stakeIn.value = stakeIn.value.replace(/\D/g, '').slice(0, 5); stakeV = +stakeIn.value || 0; paintStake(); });
  scr.addEventListener('path:pledge', e => openStake(e.detail.j));

  /* ---------- Sheets that rise from the bottom ---------- */
  function showSheet(el) { el.hidden = false; el.classList.remove('on', 'out'); void el.offsetWidth; el.classList.add('on'); setTimeout(() => { const x = el.querySelector('.lv-x'); x && x.focus({ preventScroll: true }); }, reduce ? 0 : 350); }
  async function hideSheet(el) { if (el.hidden || el.classList.contains('out')) return; el.classList.add('out'); await wait(320); el.hidden = true; el.classList.remove('on', 'out'); }

  /* ---------- Organize: folders for your commitments (level 4) ---------- */
  const orgSheet = q('[data-org-sheet]');
  function paintOrg() {
    const UP = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
    const DN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const XS = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    q('[data-org-folders]').innerHTML = folders.length ? folders.map((f, i) => {
      const n = commits.filter(c => c.folder === f).length;
      return `<div class="org-f" data-org-row="${i}">${FOLDER}<b>${esc(f)}</b><span class="org-n">${n}</span>
        <button type="button" data-org-mv="${i}" data-dir="-1"${i ? '' : ' disabled'} aria-label="Move ${esc(f)} up">${UP}</button><button type="button" data-org-mv="${i}" data-dir="1"${i < folders.length - 1 ? '' : ' disabled'} aria-label="Move ${esc(f)} down">${DN}</button>
        <button type="button" class="org-del" data-org-del="${i}" aria-label="Delete folder ${esc(f)}">${XS}</button></div>`;
    }).join('') : '<p class="org-none">No folders yet. Try “Health” or “Morning”.</p>';
    q('[data-org-list]').innerHTML = commits.map((c, j) => `<li><span class="pa-ico">${esc(c.goal.slice(0, 1).toUpperCase())}</span><b>${esc(c.goal)}</b>
      <label class="org-sel"><span class="sr">Folder for ${esc(c.goal)}</span><select data-org-pick="${j}"${folders.length ? '' : ' disabled'}><option value="">No folder</option>${folders.map(f => `<option${c.folder === f ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label></li>`).join('');
  }
  function addFolder() {
    const inp = q('[data-org-name]'), v = inp.value.trim().replace(/\s+/g, ' ').slice(0, 20).replace(/^./, c => c.toUpperCase());
    if (!v || folders.some(f => f.toLowerCase() === v.toLowerCase())) { inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); return; }
    folders.push(v); open.add(v); inp.value = ''; paintOrg(); buildMapCard();
  }
  orgSheet.addEventListener('submit', e => { e.preventDefault(); addFolder(); });
  function moveFolder(i, dir) {
    const k2 = i + dir; if (k2 < 0 || k2 >= folders.length) return;
    [folders[i], folders[k2]] = [folders[k2], folders[i]];
    paintOrg(); buildMapCard();
    const row = q(`[data-org-row="${k2}"]`); if (row) { row.classList.add('moved'); const b = row.querySelector(`[data-dir="${dir}"]`); (b && !b.disabled ? b : row.querySelector('[data-org-mv]:not(:disabled)') || row).focus(); }
  }
  orgSheet.addEventListener('change', e => {
    const s2 = e.target.closest('[data-org-pick]'); if (!s2) return;
    commits[+s2.dataset.orgPick].folder = s2.value; if (s2.value) open.add(s2.value); buildMapCard();
  });

  /* ---------- An X that costs you: release the funds ---------- */
  const rel = q('[data-release]'), rlSlide = q('[data-rl-slide]'), rlKnob = rlSlide.querySelector('.sl-knob'), rlFill = rlSlide.querySelector('.sl-fill');
  const relQ = [];
  let relCur = null;
  const relMax = () => rlSlide.clientWidth - rlKnob.offsetWidth - 2 * rlKnob.offsetLeft;
  const relAt = x => { rlKnob.style.transform = `translateX(${x}px)`; rlFill.style.width = (x + rlKnob.offsetWidth + 2 * rlKnob.offsetLeft) + 'px'; };
  function relMode(m) { rel.dataset.mode = m; q('[data-rl-ok]').hidden = m === 'due'; rlSlide.hidden = m !== 'due'; q('[data-rl-later]').hidden = m !== 'due'; }
  // the pledge goes once per miss: 3 days a week, done once, is 2 misses
  const did = n => (n === 0 ? 'didn’t get to it' : `did it ${n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'}`);
  function relShow(it) {
    relCur = it; const c = commits[it.j] || commits[0], amt = it.amount, g = esc(c.goal.replace(/^./, x => x.toLowerCase()));
    q('[data-rl-kick]').textContent = `${it.label} · ${c.goal}`;
    if (amt > 0) {
      q('[data-rl-h]').textContent = `Release $${amt}`;
      // charged the moment a miss is certain: say what made it certain
      const lft = it.ended ? 0 : it.left, dys = n => `${n} day${n === 1 ? '' : 's'}`;
      q('[data-rl-p]').innerHTML = (c.kind === 'every' ? `You pledged to ${g} ${daysTxt(c.days, 1)}${c.until != null ? ` until ${mdOf(c.until)}` : ''}${it.missed === 1 && !it.ended ? ` and missed ${esc(it.date)}` : ` and missed ${dys(it.missed)}`}.`
        : c.kind === 'on' ? `You pledged to ${g} on ${esc(it.label)}, and it didn’t happen.`
        : c.kind === 'by' ? `You pledged to ${g} by ${mdOf(c.by)}, and it didn’t get done.`
        : c.per === 'day' ? `You pledged to ${g} every day${it.missed === 1 && !it.ended ? ` and missed ${esc(it.date)}` : ` and missed ${dys(it.missed)}`}.`
        : lft ? `You pledged to ${g} ${it.target}x this ${it.unit}. ${did(it.yes).replace(/^./, x => x.toUpperCase())}, with only ${dys(lft)} left.` : `You pledged to ${g} ${it.target}x this ${it.unit} and ${did(it.yes)}.`)
        + `<span class="rl-math">${it.missed} missed × $${it.pledge} = <b>$${amt}</b></span>`;
      q('[data-rl-later]').textContent = `Not now · you have ${c.grace} day${c.grace === 1 ? '' : 's'}`;
      rlSlide.classList.remove('ok', 'snap'); rlSlide.querySelector('.sl-lbl').textContent = `Slide to release $${amt}`; relMode('due');
    } else {
      q('[data-rl-h]').textContent = 'Nothing to release';
      q('[data-rl-p]').innerHTML = `${it.missed} missed, and no money was on the line this time. Being honest still counts.`;
      relMode('ok');
    }
    rel.hidden = false; rel.classList.remove('on', 'out', 'done'); void rel.offsetWidth; rel.classList.add('on');
    requestAnimationFrame(() => relAt(0));
    setTimeout(() => { const f = rel.dataset.mode === 'due' ? rlKnob : q('[data-rl-ok]'); f.focus({ preventScroll: true }); }, reduce ? 0 : 400);
  }
  async function relClose() {
    if (rel.hidden || rel.classList.contains('out')) return;
    rel.classList.add('out'); await wait(320); rel.hidden = true; rel.classList.remove('on', 'out', 'done'); relCur = null;
    if (relQ.length) setTimeout(() => relShow(relQ.shift()), reduce ? 0 : 200);
  }
  function relDone() {
    if (rlSlide.classList.contains('ok') || !relCur) return;
    const c = commits[relCur.j], amt = relCur.amount;
    relAt(relMax()); rlSlide.classList.add('ok'); rlSlide.querySelector('.sl-lbl').textContent = 'Released';
    if (relCur.fromDue) c.due.splice(c.due.indexOf(relCur.src), 1);
    rel.classList.add('done');
    q('[data-rl-h]').textContent = `$${amt} released`;
    q('[data-rl-p]').textContent = 'Great job keeping your word.';
    UI.burst && setTimeout(() => UI.burst(q('.rl-ico'), 40, 9), reduce ? 0 : 350);
    setTimeout(() => { relMode('ok'); q('[data-rl-ok]').focus({ preventScroll: true }); }, reduce ? 0 : 700);
    award(15, q('.rl-card'), 'Kept your word');
    document.dispatchEvent(new CustomEvent('leverage:honest', { detail: { kind: 'paid', amount: amt, goal: c.goal, from: q('.rl-card') } }));
    buildMapCard();
  }
  function relLater() {
    if (!relCur) return;
    const c = commits[relCur.j]; if (!relCur.fromDue) c.due.push(relCur);
    buildMapCard(); relClose();
  }
  let rd = null;
  rlKnob.addEventListener('pointerdown', e => { if (rlSlide.classList.contains('ok')) return; rd = { x: e.clientX, k: k() }; rlSlide.classList.remove('snap'); rlKnob.setPointerCapture(e.pointerId); });
  rlKnob.addEventListener('pointermove', e => { if (rd) relAt(Math.max(0, Math.min(relMax(), (e.clientX - rd.x) / rd.k))); });
  const relUp = e => { if (!rd) return; const x = Math.max(0, (e.clientX - rd.x) / rd.k); rd = null; if (x > relMax() * .82) relDone(); else { rlSlide.classList.add('snap'); relAt(0); } };
  rlKnob.addEventListener('pointerup', relUp); rlKnob.addEventListener('pointercancel', relUp);
  rlKnob.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); relDone(); } });
  // it waits its turn: a level-up, a celebration or the streak being doused plays out first
  const busyFx = () => scr.__eodDue || !!q('.eod') || ['[data-lvlup]', '[data-streakfx]', '.cel'].some(sl => { const el = q(sl); return el && !el.hidden; });
  // a period that settled short: its release waits its turn
  scr.addEventListener('path:miss', async e => {
    const it = Object.assign({}, e.detail);
    await wait(1100); while (busyFx()) await wait(250); await wait(450);   // after "That's it for today" is closed, with a breath between
    if (rel.hidden) relShow(it); else relQ.push(it);
  });

  /* ---------- The ring: hover (or tap the one on the road) to see the period day by day, and what a miss costs ---------- */
  const pop = document.createElement('div'); pop.className = 'ring-pop'; pop.hidden = true; pop.setAttribute('role', 'tooltip'); pop.id = 'ringPop'; scr.appendChild(pop);
  let popFor = null, popT = 0;
  const PCK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const PXX = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/></svg>';   // an honest no: a quiet ring
  function popHTML(w) {
    const hit = w.yes >= w.target, dead = !hit && w.yes + w.left < w.target, daily = w.per === 'day';
    const head = `<div class="rp-h"><span>${esc(w.label)} <i>${esc(w.range)}</i></span><b>${w.yes}/${w.target}</b></div>`;
    const days = `<div class="rp-days${w.days.length > 7 ? ' many' : ''}">${w.days.map(x => `<span class="rp-d ${x.off ? 'off' : x.a || (x.future ? 'fut' : x.today ? 'now' : 'open')}" title="${x.off ? 'Not one of your days' : `${x.wd} ${x.date}`}"><i>${x.wd.slice(0, 2)}</i><b>${x.a === 'yes' ? PCK : x.a === 'no' ? PXX : x.off ? '' : w.kind === 'times' ? x.n : +x.date.split(' ')[1]}</b></span>`).join('')}</div>`;
    const status = hit ? `<p class="rp-s ok">${daily ? 'Perfect week' : esc(w.label) + ' hit'}. Your $${w.pledge} stays yours</p>`
      : dead || w.failed ? `<p class="rp-s bad">${esc(w.label)} can’t reach ${w.target} · ${w.yes} of ${w.target}</p>`
      : `<p class="rp-s"><b>${w.target - w.yes} more</b> to hit ${w.target} · ${w.left} day${w.left === 1 ? '' : 's'} left</p>`;
    const cost = hit || !w.pledge ? '' : `<p class="rp-c"><span class="rp-w" aria-hidden="true">!</span><span><b>$${w.pledge}</b> for each one short of ${w.target}, charged as soon as it can’t be made up.</span></p>`;
    return head + days;
  }
  function popShow(el) {
    const card = el.closest('[data-open-path]'), j = card ? +card.dataset.openPath : +(map.dataset.active || 0);
    const w = scr.__pathWeek && scr.__pathWeek(j); if (!w) return;
    clearTimeout(popT); popFor = el;
    pop.innerHTML = popHTML(w); pop.hidden = false; el.setAttribute('aria-describedby', 'ringPop');
    const r = local(el), sw = scr.clientWidth, pw = Math.min(272, sw - 24);
    pop.style.width = pw + 'px';
    const x = Math.max(12, Math.min(sw - pw - 12, r.x + r.w / 2 - pw / 2)), below = r.y + r.h + 10, ph = pop.offsetHeight;
    const y = below + ph > scr.clientHeight - 8 ? r.y - ph - 10 : below;
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
    pop.style.setProperty('--ax', (r.x + r.w / 2 - x) + 'px'); pop.classList.toggle('up', y < r.y);
    pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in');
  }
  function popHide(now) { clearTimeout(popT); popT = setTimeout(() => { pop.hidden = true; if (popFor) popFor.removeAttribute('aria-describedby'); popFor = null; }, now ? 0 : 120); }
  const ringEl = t => t && t.closest && t.closest('.pp-ring, .map-card .ring.kr');
  scr.addEventListener('pointerover', e => { const el = ringEl(e.target); if (el && e.pointerType !== 'touch' && el !== popFor && !(scr.__popQuiet > Date.now())) popShow(el); });
  scr.addEventListener('pointerout', e => { const el = ringEl(e.target); if (el && !el.contains(e.relatedTarget)) popHide(); });
  scr.addEventListener('focusin', e => { const el = ringEl(e.target); if (el) popShow(el); });
  scr.addEventListener('focusout', e => { if (ringEl(e.target)) popHide(); });
  scr.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) popHide(true); });
  scr.addEventListener('path:log', () => { if (popFor && !pop.hidden) setTimeout(() => popFor && popShow(popFor), 60); });
  const ppRing = q('.pp-ring'); if (ppRing) { ppRing.tabIndex = 0; ppRing.setAttribute('role', 'button'); ppRing.setAttribute('aria-label', 'This period, day by day'); }

  /* ================= The map (project path): opens in place, Back returns home ================= */
  // a commitment's map drops down inside its card on the home page; tap the card again to fold it away
  function openPath(i = 0, keep) {
    const c = commits[i]; if (!c) return;
    unspot();
    if (c.fresh || (i === 0 && hubNew)) { c.fresh = false; if (i === 0) hubNew = false; buildMapCard(); }
    if (openJ === i) { if (!keep) closePath(); return; }
    closePath();
    const w = q(`[data-wrap="${i}"]`); if (!w) return;
    openJ = i; showHeader(i);
    window.SFX && SFX('folderOpen'); clearTimeout(closeT); w.querySelector('.mc-drop').appendChild(drop); void w.offsetHeight; w.classList.add('open'); w.querySelector('.map-card').setAttribute('aria-expanded', 'true');
    if (!drop.classList.contains('pp-intro')) drop.classList.remove('pp-set');
    if (scr.__pathOpen) scr.__pathOpen(i); else if (scr.__pathRender) scr.__pathRender();
    const toFolder = smooth => { const o = homeView.getBoundingClientRect(), r = w.getBoundingClientRect(), k = o.width / homeView.offsetWidth || 1; homeView.scrollBy({ top: (r.top - o.top) / k - 74, behavior: smooth && !reduce ? 'smooth' : 'auto' }); };
    toFolder(false); setTimeout(() => toFolder(true), reduce ? 0 : 560);                            // up to the folder, and again once it has opened
    setTimeout(() => scr.__pathIgnite && scr.__pathIgnite(), reduce ? 0 : 650);
  }
  let closeT = 0;
  function closePath() {
    scr.__coachOff && scr.__coachOff();
    popHide(true); scr.__pathUnfocus && scr.__pathUnfocus();
    scr.__gateBar && scr.__gateBar(false); drop.classList.remove('pp-gate'); if (!drop.classList.contains('pp-intro')) drop.classList.add('pp-set');   // folding it shut ends the lesson
    if (openJ < 0) return;
    const w = q(`[data-wrap="${openJ}"]`); if (w) { window.SFX && SFX('folderClose'); w.classList.remove('open'); const mc = w.querySelector('.map-card'); mc && mc.setAttribute('aria-expanded', 'false'); }
    openJ = -1; clearTimeout(closeT);
    closeT = setTimeout(() => { if (openJ < 0) pathView.appendChild(drop); }, reduce ? 0 : 520);      // the folder folds shut first, then the map goes back to its shelf
  }

  /* ---------- Taken before the shared screens get them: the + makes a new commitment, the $ chip edits the pledge ---------- */
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('.pp-ring'))) { e.stopPropagation(); if (popFor === el && !pop.hidden) popHide(true); else popShow(el); return; }
    if (!pop.hidden && !t.closest('.ring-pop')) popHide(true);
    if ((el = t.closest('.fab'))) {
      e.stopPropagation(); e.preventDefault();
      el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn'); setTimeout(() => el.classList.remove('turn'), 600);
      if (!ready()) { app && app.toast('Unlock your project folder first. It’s right after your next steps.'); return; }
      scr.__obAdd && scr.__obAdd();
      return;
    }
    if ((el = t.closest('[data-info="deadline"]'))) { e.stopPropagation(); e.preventDefault(); openStake(+map.dataset.active || 0); }
  }, true);

  /* ---------- Clicks ---------- */
  let pokes = 0;
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if (t.closest('[data-lvlup]')) return;
    if ((el = t.closest('[data-levels-close]'))) { closeLevels(); return; }
    if (t.closest('[data-levels-sheet]')) { if (!t.closest('.lv-sheet')) closeLevels(); return; }
    if ((el = t.closest('[data-levels]'))) { openLevels(); return; }
    if (t.closest('[data-reward]')) { if (t.closest('[data-reward-go]') || !t.closest('.rw-card')) claimReward(); return; }
    if (t.closest('[data-stake-sheet]')) {
      if (t.closest('[data-stake-close]') || !t.closest('.lv-sheet')) { hideSheet(stakeSheet); return; }
      if ((el = t.closest('[data-stake-coin]'))) { stakeV = +el.dataset.stakeCoin; stakeIn.value = stakeV; paintStake(); return; }
      if (t.closest('[data-stake-save]')) saveStake();
      return;
    }
    if (t.closest('[data-org-sheet]')) {
      if (t.closest('[data-org-close]') || t.closest('[data-org-done]') || !t.closest('.lv-sheet')) { hideSheet(orgSheet); return; }
      if ((el = t.closest('[data-org-mv]'))) { moveFolder(+el.dataset.orgMv, +el.dataset.dir); return; }
      if ((el = t.closest('[data-org-del]'))) { const f = folders[+el.dataset.orgDel]; folders.splice(+el.dataset.orgDel, 1); commits.forEach(c => { if (c.folder === f) c.folder = ''; }); paintOrg(); buildMapCard(); }
      return;
    }
    if (t.closest('[data-release]')) {
      if (t.closest('[data-rl-ok]')) { relClose(); return; }
      if (t.closest('[data-rl-later]')) { relLater(); return; }
      return;
    }
    if ((el = t.closest('[data-path-close]'))) { closePath(); return; }
    if ((el = t.closest('[data-pp-hero]'))) { const gl = sproutGl(); gl && gl._poke && gl._poke(false); UI.burst && UI.burst(el, 12, 5); return; }
    if (scr.classList.contains('on-path')) { if (t.closest('.tabbar .tab:first-child')) closePath(); return; }
    if ((el = t.closest('[data-sprout]'))) {
      if (state.phase === 'seed') { water(); return; }
      const gl = sproutGl(); gl && gl._poke && gl._poke(false);
      UI.burst && UI.burst(el, 16, 6);
      if (++pokes % 3 === 1) app && app.toast(`Level ${xp.lv} · ${nameOf(xp.lv)}. Every level grows it a little.`);
      return;
    }
    if ((el = t.closest('[data-name-next]'))) { submitName(); return; }
    if ((el = t.closest('[data-ack]'))) { ack(el); return; }
    if ((el = t.closest('[data-org]'))) { el.classList.remove('new'); enterOrg(); return; }
    if ((el = t.closest('[data-cal][data-cal-j]'))) { calOpen(el); return; }
    if ((el = t.closest('[data-fold]'))) { const f = el.dataset.fold; if (open.has(f)) open.delete(f); else open.add(f); const box = el.closest('.fold'); box.classList.toggle('open', open.has(f)); el.setAttribute('aria-expanded', open.has(f)); return; }
    if ((el = t.closest('[data-edit-pledge]'))) { openStake(+el.dataset.editPledge); return; }
    if ((el = t.closest('[data-release-open]'))) { const j = +el.dataset.releaseOpen, c = commits[j]; if (c.due.length) relShow(Object.assign({}, c.due[0], { fromDue: true, src: c.due[0] })); return; }
    if ((el = t.closest('[data-open-path]'))) { openPath(+el.dataset.openPath || 0); return; }
  });
  scr.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-open-path]')) { e.preventDefault(); openPath(+e.target.dataset.openPath || 0); }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!rel.hidden) { if (rel.dataset.mode === 'due') relLater(); else relClose(); }
    else if (!stakeSheet.hidden) hideSheet(stakeSheet);
    else if (!orgSheet.hidden) hideSheet(orgSheet);
    else if (!sheet.hidden) closeLevels(); else if (!reward.hidden) claimReward(); else if (scr.classList.contains('on-path')) closePath();
  });

  /* ---------- The phone's keyboard: the layout keeps its size, and the field you are typing in stays on screen ---------- */
  const vv = window.visualViewport;
  if (vv) {
    const keys = () => {
      const h = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      scr.style.setProperty('--kb', h + 'px'); scr.classList.toggle('kb', h > 80);
      const f = document.activeElement;
      if (h > 80 && f && f.matches && f.matches('input,textarea')) setTimeout(() => f.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }), 80);
    };
    vv.addEventListener('resize', keys); vv.addEventListener('scroll', keys);
  }
})();

// every key gets a full push, even on a quick tap: the face goes down, holds a beat, and springs back
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  scr.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('.btn, .pod-back, .pod-go, .fd-b, .fab.wide'); if (!b || b.disabled) return;
    const t0 = Date.now(); b.classList.add('press');
    const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setTimeout(() => b.classList.remove('press'), Math.max(0, 110 - (Date.now() - t0))); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
})();
