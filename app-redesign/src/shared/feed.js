/* Next steps (the feed): as soon as there's a second commitment, it takes the place of "Next steps" (and of the Today list).
   Three parts: Overdue (critical days not logged), Today (critical or optional), Coming up (what's next, soonest first).
   Yes and No right in the row; tap the name to open that day on its road. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr || !scr.__pathDueOn) return;
  const q = s => scr.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const SV = (d, s = 16, w = 3) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const CHK = SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), RING = SV('<circle cx="12" cy="12" r="6.5"/>', 15, 3), CHEV = SV('<path d="M9 6l6 6-6 6"/>', 14, 2.6);
  const day = () => (scr.__pathDay ? scr.__pathDay() : 0), dateOf = n => scr.__pathDate(n);
  const md = d => `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const when = (d, T) => (d === T + 1 ? 'Tomorrow' : d - T < 7 ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dateOf(d).getDay()] : md(dateOf(d)));

  let first = null, on = false;
  const feed = document.createElement('section'); feed.className = 'card3d feed-card'; feed.hidden = true; feed.setAttribute('aria-label', 'Next steps');
  const steps = q('[data-steps-card]'); if (!steps) return;
  steps.parentNode.insertBefore(feed, steps);

  // would a No on day d cost the period? Then it's critical; otherwise it's optional
  // critical: without this day the period's number can't be made any more.
  // Count only what's still possible: today and the days ahead in that period (past days you skipped don't come back)
  const open_ = (j, a, b) => { let n = 0; for (let x = a; x <= b; x++) { const it = scr.__pathDueOn(x).find(y => y.j === j); if (it && !it.a) n++; } return n; };
  function crit(j, d) {
    const i = scr.__pathInfo(j, d); if (!i) return true; const T = day();
    return i.yes + open_(j, d < T ? T : d + 1, i.to) < i.target;
  }
  function data() {
    const T = day(), cs = scr.__commits(), over = [], now = [], next = [];
    cs.forEach((c, j) => {
      const s0 = c.start || 0;
      // overdue: earlier days in a period that's still open, never logged
      for (let d = Math.max(s0, T - 13); d < T; d++) {
        const it = scr.__pathDueOn(d).find(x => x.j === j); if (!it || it.a) continue;
        const i = scr.__pathInfo(j, d); if (!i || i.to < T) continue;
        if (crit(j, d)) over.push({ j, d, goal: c.goal, crit: true });     // overdue only lists the misses that would cost the period
      }
      const td = scr.__pathDueOn(T).find(x => x.j === j);
      if (td) now.push({ j, d: T, goal: c.goal, a: td.a, crit: !td.a && crit(j, T), info: scr.__pathInfo(j, T) });
      for (let d = T + 1; d <= T + 60; d++) { if (scr.__pathDueOn(d).some(x => x.j === j)) { next.push({ j, d, goal: c.goal }); break; } }
    });
    now.sort((a, b) => !!a.a - !!b.a || b.crit - a.crit);
    next.sort((a, b) => a.d - b.d);
    return { T, over, now, next: next.slice(0, 4) };
  }
  // where you stand: 1 of 3 done, 2 more to go (this week, month...)
  const prog = i => { if (!i || i.target == null) return ''; const left = Math.max(0, i.target - i.yes), u = (i.unit || 'week').toLowerCase(); return left ? `${i.yes} of ${i.target} done · ${left} more to go this ${u}` : `${i.yes} of ${i.target} done · this ${u} is made`; };
  const yn = (j, d) => `<span class="fd-yn"><button type="button" class="fd-b no" data-fd-log="no" data-j="${j}" data-d="${d}" aria-label="No">${RING}</button><button type="button" class="fd-b yes" data-fd-log="yes" data-j="${j}" data-d="${d}" aria-label="Yes">${CHK}</button></span>`;
  const open = (j, d, inner) => `<button type="button" class="fd-open" data-cal="${d}" data-cal-j="${j}" data-cal-k="day">${inner}</button>`;
  function paint() {
    if (!on) return;
    const D = data();
    const sec = (k, h, n, body) => `<div class="fd-sec ${k}"><h4>${h}${n ? `<i>${n}</i>` : ''}</h4>${body}</div>`;
    const over = sec('over' + (D.over.length ? '' : ' clear'), 'Overdue', D.over.length, D.over.length ? D.over.map(x => `<div class="fd-row crit">
        ${open(x.j, x.d, `<b>${esc(x.goal)}</b><small>${md(dateOf(x.d))} · not logged · <em>critical</em></small>${prog(scr.__pathInfo(x.j, x.d)) ? `<small class="fd-prog">${prog(scr.__pathInfo(x.j, x.d))}</small>` : ''}`)}${yn(x.j, x.d)}</div>`).join('') : '<p class="fd-none fd-yay">Congrats, you have no overdue business.</p>');
    const now = sec('now', 'Today', D.now.filter(x => !x.a).length, D.now.length ? D.now.map(x => {
      if (x.a) return `<div class="fd-row done">${open(x.j, x.d, `<b>${esc(x.goal)}</b><small>${x.a === 'yes' ? 'Done' : 'Honest no'}${prog(scr.__pathInfo(x.j, x.d)) ? ' · ' + prog(scr.__pathInfo(x.j, x.d)) : ''}</small>`)}<span class="fd-ck ${x.a}">${x.a === 'yes' ? CHK : RING}</span></div>`;
      const i = x.info || {}, left = i.target != null ? Math.max(0, i.target - i.yes) : 0;
      return `<div class="fd-row ${x.crit ? 'crit' : 'opt'}">${open(x.j, x.d, `<b>${esc(x.goal)}</b><small><em>${x.crit ? 'Critical' : 'Optional'}</em> · ${x.crit ? 'a miss costs this period' : 'a miss can still be made up'}</small>${prog(i) ? `<small class="fd-prog">${prog(i)}</small>` : ''}`)}${yn(x.j, x.d)}</div>`;
    }).join('') : '<p class="fd-none">Nothing due today. Enjoy it.</p>');
    const next = D.next.length ? sec('next', 'Coming up', 0, D.next.map(x => `<div class="fd-row up">${open(x.j, x.d, `<span class="fd-when">${when(x.d, D.T)}</span><b>${esc(x.goal)}</b>`)}<span class="fd-go">${CHEV}</span></div>`).join('')) : '';
    feed.innerHTML = `<div class="fd-head"><span class="steps-lbl">Next steps</span><small>${md(dateOf(D.T))}</small></div>${over}${now}${next}`;
  }
  function unlock(silent) {
    if (on) return; on = true; scr.classList.add('feed-on'); feed.hidden = false; paint();
    if (!silent) { feed.classList.add('in'); setTimeout(() => feed.classList.remove('in'), 900); scr.__app && scr.__app.toast && scr.__app.toast('Next steps: overdue, today and coming up, in one place.'); }
  }
  // unlocked once you have two commitments (and only after the welcome is over); with one, home has neither next steps nor a feed
  function check() {
    const T = day(); if (first == null) first = T;
    if (scr.dataset.phase !== 'home' || !steps.classList.contains('acked')) return;
    if (scr.__commits().length >= 2) unlock(false);
  }
  ['path:day', 'path:log', 'path:start', 'lv:up'].forEach(ev => scr.addEventListener(ev, () => setTimeout(() => { check(); paint(); }, 60)));
  new MutationObserver(() => setTimeout(check, 60)).observe(steps, { attributes: true, attributeFilter: ['class'] });
  const mo = new MutationObserver(() => setTimeout(() => { check(); paint(); }, 120)); const slot = q('[data-map-slot]'); slot && mo.observe(slot, { childList: true });
  scr.addEventListener('click', e => {
    const b = e.target.closest('[data-fd-log]'); if (!b || !feed.contains(b)) return;
    e.stopPropagation();
    const row = b.closest('.fd-row'); row.classList.add('logging');
    scr.__pathLog(+b.dataset.d, +b.dataset.j, b.dataset.fdLog, b);
    setTimeout(paint, 450);
  }, true);
  scr.__feedUnlock = () => unlock(true);
})();
