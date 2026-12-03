/* Unlocked as you level up, kept out of the way until then:
   Level 2: the Today list. Every commitment due today in one place, one tap each, "All done" for the lot.
            Counted goals get a counter, limits count down, sleep and steps fill in from Health.
            A check-in reminder can log everything straight from the notification.
   Level 3: streaks. A flame that grows with every day you show up; an honest "no" puts it out with a bucket of water. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr || !scr.__pathToday) return;
  const app = scr.__app || {}, UI = window.LeverageUI || {};
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const reduce = !!UI.reduce;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayName = d => `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const ico = (p, w = 2.8, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const CHK = ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3), XX = ico('<path d="M7 7l10 10M17 7L7 17"/>', 3, 14);
  const MINUS = ico('<path d="M6 12h12"/>', 3, 14), PLUS = ico('<path d="M12 6v12M6 12h12"/>', 3, 14);
  const HEART = ico('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', 2.4, 12);

  /* ---------- How each commitment is logged, read from its name ---------- */
  function kindOf(name) {
    const n = +(name.match(/\d[\d,]*/) || ['0'])[0].replace(/,/g, '');
    if (/sleep/i.test(name)) return { k: 'auto', val: '7h 42m slept', src: 'Health' };
    if (/steps|walk/i.test(name)) return { k: 'auto', val: '8,214 steps', src: 'Health' };
    if (/smok|cigar|vape|drink|beer|wine|sugar|coffee|under/i.test(name)) return { k: 'limit', max: n || 5 };
    if (n > 1) return { k: 'count', goal: n, step: n >= 20 ? 10 : 1 };
    return { k: 'check' };
  }
  const SUGGEST = ['Sleep 8 hours', 'Walk 8,000 steps', '50 crunches', 'Under 5 cigarettes', 'Read 20 pages', 'Drink 8 glasses of water'];
  const counts = {};
  const letter = n => (n.replace(/^(under|over|max|no)\s+/i, '').replace(/^[\d,]+\s*/, '').trim() || n).slice(0, 1).toUpperCase();     // 'day:j' -> number counted so far today

  const on = { today: false, streak: false };
  const sheet = q('[data-today-sheet]');
  let cur = null, adding = false;
  // the list keeps its own day: it starts where the road is and only ever moves forward
  let day = null;
  function today() {
    if (day == null) { const t = scr.__pathToday(); if (!t) return null; day = t.d; }
    let t = scr.__pathToday(day);
    return t;
  }
  const complete = t => { const p = progress(t); return p.done === p.all; };
  const nextAfter = d => scr.__pathToday(null, d);

  function items() {
    const g = scr.__goal();
    return [{ j: -1, name: g.goal, kind: { k: 'check' }, main: true }].concat(g.also.map((n, j) => ({ j, name: n, kind: kindOf(n) })));
  }
  const stateOf = (t, it) => it.j < 0 ? t.main : t.also[it.j];
  function progress(t) { const its = items(); return { done: its.filter(it => stateOf(t, it)).length, all: its.length }; }

  /* ---------- The small button: on home next to your commitments, and the list icon on the road ---------- */
  function paint() {
    let t = today(); if (t && complete(t) && sheet.hidden) { const n = nextAfter(t.d); if (n) { day = n.d; t = n; } }
    const p = t ? progress(t) : { done: 0, all: items().length };
    qa('[data-today]').forEach(b => { b.hidden = !on.today; b.classList.toggle('all', !!t && p.done === p.all); });
    qa('[data-today-n]').forEach(e => { e.textContent = `${p.done}/${p.all}`; });
    const ic = q('.view-path [data-open]'); if (ic) { ic.classList.toggle('td-dot', on.today && !!t && p.done < p.all); }
  }
  scr.__todayPaint = paint;

  /* ---------- The sheet ---------- */
  function noteFor(t) {             // a weekly goal only asks for today when the week needs it
    const g = scr.__goal();
    if (g.per === 'day') return 'Every day counts';
    const need = t.target - t.yes;
    if (need <= 0) return `${t.unit} done · a bonus day`;
    if (need >= t.left) return `Needed today · ${t.yes}/${t.target} this ${t.unit.toLowerCase()}`;
    return `Optional today · ${t.yes}/${t.target} this ${t.unit.toLowerCase()}`;
  }
  function row(t, it) {
    const st = stateOf(t, it), key = `${t.d}:${it.j}`, K = it.kind, c = counts[key] || 0;
    let sub = '', ctl = '';
    if (it.main) sub = noteFor(t);
    if (st) {
      const label = st === 'yes' ? (K.k === 'auto' ? K.val : K.k === 'count' ? `${K.goal}/${K.goal}` : 'Done') : 'Missed';
      ctl = `<button class="td-state ${st}" type="button" data-td-undo="${it.j}" aria-label="${esc(it.name)}: ${st === 'yes' ? 'done' : 'missed'}. Tap to change.">${st === 'yes' ? CHK : XX}<span>${label}</span></button>`;
      if (K.k === 'auto') sub = `${HEART} Synced from ${K.src}`;
    } else if (K.k === 'auto') {
      sub = `${HEART} Syncing from ${K.src}…`; ctl = '<span class="td-sync" aria-hidden="true"><i></i><i></i><i></i></span>';
    } else if (K.k === 'count' || K.k === 'limit') {
      const over = K.k === 'limit' && c > K.max;
      sub = K.k === 'count' ? `${c} of ${K.goal}` : over ? `${c} today · over your ${K.max}` : `${c} today · ${K.max - c} left under ${K.max}`;
      ctl = `<span class="td-ctr"><button type="button" data-td-step="${it.j}" data-n="-1" aria-label="Less">${MINUS}</button><b>${c}</b><button type="button" data-td-step="${it.j}" data-n="1" aria-label="More">${PLUS}</button></span>
        <button class="td-b ok" type="button" data-td-log="${it.j}" data-a="${over ? 'no' : 'yes'}" aria-label="${esc(it.name)}: log it">${over ? XX : CHK}</button>`;
    } else {
      ctl = `<button class="td-b x" type="button" data-td-log="${it.j}" data-a="no" aria-label="${esc(it.name)}: no">${XX}</button><button class="td-b ok" type="button" data-td-log="${it.j}" data-a="yes" aria-label="${esc(it.name)}: yes">${CHK}</button>`;
    }
    const pct = K.k === 'count' && !st ? Math.min(100, c / K.goal * 100) : 0;
    return `<li class="td-row ${st || ''} k-${K.k}" data-td-row="${it.j}" style="--p:${pct}%"><span class="td-ico">${esc(letter(it.name))}</span>
      <span class="td-t"><b>${esc(it.name)}</b>${sub ? `<span>${sub}</span>` : ''}</span>${ctl}</li>`;
  }
  function render() {
    const t = scr.__pathToday(cur);
    if (!t) { sheet.querySelector('[data-td-list]').innerHTML = '<li class="td-empty">Your first two weeks are all logged.</li>'; return; }
    cur = t.d;
    const its = items(), p = progress(t), all = p.done === p.all;
    q('[data-td-date]').textContent = dayName(t.date);
    q('[data-td-n]').textContent = `${p.done}/${p.all}`;
    q('[data-td-bar]').style.width = (p.done / p.all * 100) + '%';
    q('[data-td-list]').innerHTML = its.map(it => row(t, it)).join('');
    const next = nextAfter(t.d);
    const left = SUGGEST.filter(s => !its.some(it => it.name.toLowerCase() === s.toLowerCase()));
    q('[data-td-add]').innerHTML = its.length >= 10 ? '' : adding
      ? `<div class="td-sug">${left.map(s => `<button class="chip" type="button" data-td-new="${esc(s)}">${PLUS}${esc(s)}</button>`).join('')}</div>`
      : `<button class="td-addb" type="button" data-td-adding>${PLUS}Add a commitment</button>`;
    const btn = q('[data-td-all]'), face = btn.querySelector('.face');
    btn.classList.toggle('done', all);
    face.innerHTML = all ? (next && next.d !== t.d ? `All logged ${CHK} &nbsp;Next: ${DAYS[next.date.getDay()]} →` : `All logged ${CHK}`) : `All done · ${p.all - p.done} left`;
    // sleep and steps arrive on their own
    its.filter(it => it.kind.k === 'auto' && !stateOf(t, it)).forEach(it => {
      const d = t.d;
      setTimeout(() => { if (cur !== d || sheet.hidden) return; const r = q(`[data-td-row="${it.j}"]`); const now = scr.__pathToday(d); if (now && !stateOf(now, it)) scr.__pathLog(d, it.j, 'yes', r || sheet); }, reduce ? 0 : 1100);
    });
  }
  function open() {
    if (!on.today) return;
    let t = today(); if (t && complete(t)) { const n = nextAfter(t.d); if (n) day = n.d; }
    cur = day; adding = false; render(); paint();
    sheet.hidden = false; sheet.classList.remove('on'); void sheet.offsetWidth; sheet.classList.add('on');
    setTimeout(() => q('[data-today-close]').focus({ preventScroll: true }), reduce ? 0 : 350);
  }
  async function close() {
    if (sheet.hidden || sheet.classList.contains('out')) return;
    sheet.classList.add('out'); await wait(320); sheet.hidden = true; sheet.classList.remove('on', 'out');
    if (scr.__pathRender) scr.__pathRender();
  }
  async function logAll(from) {
    const t = scr.__pathToday(cur); if (!t) return;
    const todo = items().filter(it => !stateOf(t, it));
    for (const it of todo) {
      if (it.kind.k === 'count') counts[`${t.d}:${it.j}`] = it.kind.goal;
      const r = q(`[data-td-row="${it.j}"]`);
      scr.__pathLog(t.d, it.j, 'yes', (r && r.offsetParent) ? r : from);
      await wait(160);
    }
  }

  /* ---------- Unlocks ---------- */
  function unlockToday() {
    if (on.today) return;
    on.today = true; paint();
    qa('[data-today]').forEach(b => { b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); });
    app.toast && app.toast('Unlocked: your Today list. Log every commitment in one place.');
    // and the reminder that does the logging for you
    setTimeout(() => {
      const t = today(); if (!t) return;
      const p = progress(t); if (p.done >= p.all) return;
      scr.__notify && scr.__notify('Evening check-in', `${p.all - p.done} of ${p.all} still to log for ${dayName(t.date)}.`, [['logall', `${CHK.replace('16', '14').replace('16', '14')} Log all`, true], ['open', 'Open list']]);
    }, reduce ? 0 : 5200);
  }

  /* ---------- Streaks: a flame you keep lit ---------- */
  const fx = q('[data-streakfx]');
  let streakN = 0, fxBusy = Promise.resolve();
  const lvlBusy = async () => { const l = q('[data-lvlup]'), c = q('.cel'); while ((l && !l.hidden) || (c && !c.hidden)) await new Promise(r => setTimeout(r, 250)); };
  function paintStreak(n) {
    streakN = n;
    qa('[data-streak]').forEach(b => { b.hidden = !on.streak; b.classList.toggle('out', n === 0); b.setAttribute('aria-label', `${n}-day streak`); });
    qa('[data-streak-n]').forEach(e => { e.textContent = n; });
  }
  function count(el, a, b, ms) {
    const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / (reduce ? 1 : ms)); el.textContent = Math.round(a + (b - a) * p); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  async function showFx(mode, from, to) {
    await lvlBusy();
    const num = q('[data-sf-num]');
    fx.className = 'streakfx'; fx.hidden = false; void fx.offsetWidth;
    if (mode === 'reveal') {
      num.textContent = 0; q('[data-sf-t]').textContent = to === 1 ? 'day streak' : 'day streak';
      q('[data-sf-sub]').textContent = to ? 'Unlocked: streaks. Show up every day to keep it lit.' : 'Unlocked: streaks. Log your next yes to light it.';
      fx.classList.add('on', 'reveal'); fx.classList.toggle('pilot', !to);
      await wait(700); count(num, 0, to, 700);
    } else if (mode === 'light') {             // a new streak catches
      num.textContent = 0; q('[data-sf-t]').textContent = 'day streak';
      q('[data-sf-sub]').textContent = 'It’s lit. Come back tomorrow to keep it burning.';
      fx.classList.add('on', 'light');
      await wait(650); count(num, 0, to, 400);
    } else {
      num.textContent = from; q('[data-sf-t]').textContent = 'day streak';
      q('[data-sf-sub]').textContent = 'Doused. Your honest no still counts. Light a new one tomorrow.';
      fx.classList.add('on', 'douse');
      await wait(1500); fx.classList.add('doused'); num.classList.add('shake'); count(num, from, 0, 500);
    }
    await new Promise(r => { const done = () => { fx.removeEventListener('click', done); clearTimeout(tm); r(); }; const tm = setTimeout(done, reduce ? 300 : mode === 'reveal' ? 3400 : mode === 'light' ? 2600 : 3600); fx.addEventListener('click', done); });
    fx.classList.add('leave'); await wait(400);
    fx.hidden = true; fx.className = 'streakfx'; num.classList.remove('shake');
    paintStreak(to);
    qa('[data-streak]').forEach(b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
  }
  const queueFx = (...a) => { fxBusy = fxBusy.then(() => showFx(...a)).catch(() => {}); };
  function unlockStreak() {
    if (on.streak) return;
    on.streak = true; queueFx('reveal', 0, scr.__pathStreak());
  }

  /* ---------- Wiring ---------- */
  scr.addEventListener('lv:up', e => { if (e.detail.lv >= 2) unlockToday(); if (e.detail.lv >= 3) unlockStreak(); });
  scr.addEventListener('path:log', e => {
    const { j, a, streak, was } = e.detail;
    if (on.streak && j < 0) {
      if (a === 'no' && was > 0) queueFx('douse', was, 0);
      else if (a === 'yes' && was === 0 && streak === 1) queueFx('light', 0, 1);
      else { paintStreak(streak); if (a === 'yes') qa('[data-streak]').forEach(b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }); }
    }
    paint();
    if (!sheet.hidden) { if (cur != null && e.detail.d !== cur) return; render(); }
  });
  scr.addEventListener('notif:act', e => {
    if (e.detail === 'open') open();
    if (e.detail === 'logall') { const t = today(); cur = t && t.d; logAll(q('[data-notif]')); }
  });
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if (on.today && t.closest('.view-path [data-open]')) { e.stopPropagation(); e.preventDefault(); open(); return; }
    if ((el = t.closest('[data-streak]'))) { e.stopPropagation(); app.toast && app.toast(streakN ? `${streakN}-day streak. Miss a day and it goes out.` : 'No streak right now. Log a yes to light it.'); return; }
    if (t.closest('[data-today]')) { e.stopPropagation(); open(); return; }
    if (!t.closest('[data-today-sheet]')) return;
    e.stopPropagation();
    if (t.closest('[data-today-close]') || !t.closest('.lv-sheet')) { close(); return; }
    const T = scr.__pathToday(cur); if (!T) return;
    if ((el = t.closest('[data-td-log]'))) { scr.__pathLog(T.d, +el.dataset.tdLog, el.dataset.a, el); return; }
    if ((el = t.closest('[data-td-undo]'))) { scr.__pathLog(T.d, +el.dataset.tdUndo, 'undo', el); return; }
    if ((el = t.closest('[data-td-step]'))) {
      const j = +el.dataset.tdStep, it = items().find(x => x.j === j), key = `${T.d}:${j}`, K = it.kind;
      counts[key] = Math.max(0, (counts[key] || 0) + (+el.dataset.n) * (K.step || 1));
      if (K.k === 'count' && counts[key] >= K.goal) { counts[key] = K.goal; scr.__pathLog(T.d, j, 'yes', el); }
      else render();
      return;
    }
    if (t.closest('[data-td-adding]')) { adding = true; render(); return; }
    if ((el = t.closest('[data-td-new]'))) { adding = false; scr.__addAlso(el.dataset.tdNew); render(); paint(); return; }
    if (t.closest('[data-td-all]')) {
      const p = progress(T);
      if (p.done === p.all) { const n = nextAfter(T.d); if (n) { day = cur = n.d; render(); paint(); } else close(); return; }
      logAll(t.closest('[data-td-all]'));
    }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { e.stopPropagation(); close(); } }, true);
  paint();
})();
