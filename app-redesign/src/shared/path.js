/* Project path: a daily tracker laid out as one road.
   Start (dated) -> every day ("Did you go?" Yes / No) -> a checkpoint per period -> deadline -> the next round -> finish line.
   The road is always one stop per day. The goal's period (per day / week / month / year, set at onboarding) only decides
   where the checkpoints sit and what the counter counts. Pick a stop (tap, swipe, arrows) and the board glides to it. */
(() => {
  // runs on its own page (#pscr) or as the path view inside the welcome page (#wscr)
  const scr = document.getElementById('pscr') || (document.querySelector('#wscr [data-pp-map]') && document.getElementById('wscr'));
  if (!scr || !scr.__app) return;
  const app = scr.__app, UI = window.LeverageUI || {};
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const map = q('[data-pp-map]'), plane = q('.pp-plane');
  const blue = !!map.closest('.wtheme');
  const CHK = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const XX = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const STAR = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/></svg>`;
  const LOCK = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;

  /* ---------- Calendar: the project started Wed, Dec 2 (the prototype's "today") ---------- */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const START = new Date(2026, 11, 2);
  const dateOf = n => { const x = new Date(START); x.setDate(x.getDate() + n); return x; };
  const fmt = d => `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const md = d => `${MON[d.getMonth()]} ${d.getDate()}`;
  // read late: the welcome page fills in the goal after this script runs
  const times = () => Math.max(1, +map.dataset.times || 3);
  const money = () => '$' + (scr.dataset.money || 5);
  const goalName = () => ((q('[data-pp-name]') || {}).textContent || 'Hit the gym').trim();
  const ask = d => (map.dataset.ask || `Did you ${goalName().replace(/^./, c => c.toLowerCase())}`) + ` on ${LONG[d.getDay()]}?`;

  /* ---------- The road ---------- */
  const PERIODS = {
    day:   { len: 7,  perRound: 2, label: 'Week',  target: () => 7 },              // every day counts; a weekly summary
    week:  { len: 7,  perRound: 2, label: 'Week',  target: t => Math.min(7, t) },
    fortnight: { len: 14, perRound: 1, label: 'Stretch', unit: '2-week stretch', target: t => Math.min(14, t) },
    month: { len: 30, perRound: 1, label: 'Month', target: t => Math.min(30, t) },
    year:  { len: 7,  perRound: 2, label: 'Week',  target: t => Math.max(1, Math.ceil(t * 7 / 365)) }   // weekly pace toward the yearly total
  };
  const ROUNDS = 2, GAP = 74, PAD = 50, W = 366;
  let per = '', P, STOPS, LAST, H, pos, ROUND1_END, PCOUNT, tag, sel = 1, endDate = '';
  const ans = {};   // day number -> 'yes' | 'no'
  const paid = new Set();   // days that already earned XP (changing an answer doesn't pay twice)
  const xpOut = (n, from, label) => { const r = from.getBoundingClientRect(); scr.dispatchEvent(new CustomEvent('lv:xp', { detail: { xp: n, from: { getBoundingClientRect: () => r }, label } })); };
  const perOf = () => (PERIODS[map.dataset.per] ? map.dataset.per : 'week');
  // more commitments ride along: on any day you can log them here too, so one visit checks in on everything
  const others = () => { try { return JSON.parse(map.dataset.others || '[]'); } catch (e) { return []; } };
  const alsoAns = {};   // 'day:index' -> 'yes' | 'no'
  const alsoPaid = new Set();
  function layout() {
    per = perOf(); P = PERIODS[per];
    STOPS = [{ k: 'start' }]; PCOUNT = ROUNDS * P.perRound;
    for (let pi = 0, n = 0; pi < PCOUNT; pi++) {
      const r = Math.floor(pi / P.perRound);
      for (let i = 0; i < P.len; i++, n++) STOPS.push({ k: 'day', d: n, pi, r });
      STOPS.push({ k: (pi + 1) % P.perRound ? 'week' : 'deadline', pi, r, from: dateOf(pi * P.len), to: dateOf(pi * P.len + P.len - 1) });
    }
    STOPS.push({ k: 'finish' });
    LAST = STOPS.length - 1; H = PAD * 2 + LAST * GAP;
    ROUND1_END = dateOf(P.perRound * P.len - 1);
    pos = STOPS.map((s, i) => ({ x: i === 0 || i === LAST ? 50 : 50 + Math.sin(i * .9) * 30, y: H - PAD - i * GAP }));
  }
  const px = p => (p.x / 100 * W).toFixed(1);
  const seg = (a, b) => `M ${px(a)} ${a.y} C ${px(a)} ${a.y - GAP * .55}, ${px(b)} ${b.y + GAP * .55}, ${px(b)} ${b.y}`;
  const target = () => P.target(times());
  const pName = pi => `${P.label} ${pi + 1}`;
  const unit = () => P.unit || P.label.toLowerCase();
  const daysIn = pi => STOPS.filter(s => s.k === 'day' && s.pi === pi).map(s => s.d);
  const yesIn = pi => daysIn(pi).filter(d => ans[d] === 'yes').length;
  const noIn = pi => daysIn(pi).filter(d => ans[d] === 'no').length;
  const daysLeft = pi => P.len - yesIn(pi) - noIn(pi);
  const yesAll = () => Object.values(ans).filter(v => v === 'yes').length;
  const periodOf = s => { const S = STOPS[s]; return S.pi != null ? S.pi : s === LAST ? PCOUNT - 1 : 0; };
  const firstOpenDay = () => STOPS.findIndex(s => s.k === 'day' && s.r === 0 && !ans[s.d]);

  function build() {
    qa('.pp-plane > svg.trail, .pp-plane > .pnode, .pp-plane > .ptag, .pp-plane > .pgrid').forEach(n => n.remove());
    plane.style.height = H + 'px';
    const segs = pos.slice(1).map((b, i) => seg(pos[i], b));
    // each stretch of road takes the colour of the day it leads to: green done, red missed, a neon line still to come
    const svg = `<svg class="trail" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="gNeon" gradientUnits="userSpaceOnUse" x1="0" y1="${H}" x2="0" y2="0"><stop offset="0" stop-color="#BFF3FF"/><stop offset=".35" stop-color="#5FD7F6"/><stop offset=".7" stop-color="#4C86F7"/><stop offset="1" stop-color="#8DB8FF"/></linearGradient></defs>
      <path class="base" d="${segs.join(' ')}"/>
      ${segs.map((d, i) => `<path class="seg todo" data-seg="${i + 1}" pathLength="100" d="${d}"/><path class="pulse" data-seg-pulse="${i + 1}" pathLength="400" d="${d}"/>`).join('')}</svg>`;
    const nodes = STOPS.map((s, i) => {
      const st = `left:${pos[i].x.toFixed(1)}%;top:${pos[i].y}px`;
      if (s.k === 'start') return `<button class="pnode start" type="button" data-stop="${i}" style="${st}" aria-label="Start, Wed Dec 2"><span class="pstart">Start</span></button>`;
      if (s.k === 'day') return `<button class="pnode day${s.r ? ' locked' : ''}" type="button" data-stop="${i}" style="${st}" aria-label="${fmt(dateOf(s.d))}"><span class="coin3d"></span><i class="wd">${DAYS[dateOf(s.d).getDay()]}</i>${s.r ? `<i class="lk">${LOCK(10)}</i>` : ''}</button>`;
      if (s.k === 'week') return `<button class="pnode week" type="button" data-stop="${i}" style="${st}" aria-label="${pName(s.pi)} check"><span class="wk"><b data-wk-n="${s.pi}"></b><i>${pName(s.pi)}</i></span></button>`;
      if (s.k === 'deadline') return `<button class="pnode milestone" type="button" data-stop="${i}" style="${st}" aria-label="Deadline, ${fmt(s.to)}"><span class="medal">${STAR(22)}</span></button>`;
      return `<button class="pnode goal" type="button" data-stop="${i}" style="${st}" aria-label="Finish line"><span class="gl" data-gl="${blue ? 'trophy-blue' : 'trophy'}" style="display:block"></span></button>`;
    }).join('');
    plane.insertAdjacentHTML('afterbegin', '<span class="pgrid" aria-hidden="true"></span>');
    plane.insertAdjacentHTML('beforeend', svg + nodes + '<span class="ptag" data-ptag aria-hidden="true"></span>');
    // sparks along the whole road, kept flat so they never slice through the stops
    const sp = q('.pp-plane .v3-sparks');
    if (sp) sp.innerHTML = Array.from({ length: Math.round(H / 55) }, () =>
      `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;animation-delay:${(-Math.random() * 6).toFixed(2)}s;animation-duration:${(4 + Math.random() * 4).toFixed(2)}s"></i>`).join('');
    UI.mountGL && UI.mountGL(plane);
    tag = q('[data-ptag]');
  }
  // lay the road out again whenever the goal's period changes (the welcome page sets it after load)
  function ensure() {
    if (STOPS && per === perOf()) return;
    for (const k in ans) delete ans[k];
    layout(); build(); sel = Math.max(1, firstOpenDay());
  }

  /* ---------- What each stop means ---------- */
  function stateOf(s) {
    const S = STOPS[s];
    if (S.k !== 'day') return S.k;
    if (ans[S.d]) return ans[S.d];
    if (S.r) return 'locked';
    return s === firstOpenDay() ? (S.d === 0 ? 'today' : 'next') : 'todo';
  }
  const TAG = { start: ['Start', 'soft'], week: ['Check', 'soft'], deadline: ['Deadline', 'gold-tag'], finish: ['Finish line', 'gold-tag'],
    today: ['Today', ''], next: ['Next up', ''], todo: ['Upcoming', 'soft'], locked: ['Next round', 'soft'], yes: ['Yes', 'green-tag'], no: ['No', 'red-tag'] };
  const tagWord = (s, st) => (st === 'week' ? pName(STOPS[s].pi) : TAG[st][0]);
  const soFar = pi => (per === 'year' ? `${yesAll()} of ${times()} this year so far` : `${pName(pi)} · ${yesIn(pi)} of ${target()} so far`);
  function title(s) {
    const S = STOPS[s];
    if (S.k === 'start') return 'Started Wed, Dec 2';
    if (S.k === 'day') return fmt(dateOf(S.d));
    if (S.k === 'week') return `${pName(S.pi)}: ${yesIn(S.pi)} of ${target()}`;
    if (S.k === 'deadline') return fmt(S.to);
    return endDate ? `Ends ${endDate}` : 'Your finish line';
  }
  function sub(s, st) {
    const S = STOPS[s];
    if (st === 'start') return map.dataset.commit || `You committed to ${times()} a ${per}`;
    if (st === 'week') return `${md(S.from)} – ${md(S.to)}`;
    if (st === 'deadline') return `${S.r ? 'Second' : 'First'} deadline · ${money()} on the line`;
    if (st === 'finish') return endDate ? 'Keep going until then' : 'Keep going until you’re ready';
    if (st === 'locked') return `Opens after ${fmt(ROUND1_END)}`;
    if (st === 'yes' || st === 'no') return soFar(S.pi);
    return ask(dateOf(S.d));
  }
  function periodNote(pi) {
    const t = target(), y = yesIn(pi), left = daysLeft(pi);
    if (per === 'year') return y >= t ? `<b>On pace.</b> ${yesAll()} of ${times()} for the year so far.` : `<b>${t - y} more</b> this week keeps you on pace for ${times()} this year.`;
    if (per === 'day') return `<b>${y} of 7</b> days this week${left ? ` \u00b7 ${left} day${left === 1 ? '' : 's'} left` : ''}. Every day counts.`;
    if (y >= t) return `<b>${pName(pi)} hit.</b> ${y} of ${t} done.`;
    if (y + left < t) return `${pName(pi)} can’t reach ${t} anymore. <b>${y} of ${t}</b> done.`;
    return `<b>${t - y} more</b> to hit ${t} this ${unit()} · ${left} day${left === 1 ? '' : 's'} left`;
  }
  function actions(s, st) {
    const S = STOPS[s];
    if (st === 'start') return `<p class="pp-note">Day 1 was <b>Wed, Dec 2</b>. Every day after it is a stop: just answer <b>yes or no</b>.</p>`;
    if (st === 'week') return `<p class="pp-note">${periodNote(S.pi)}</p>`;
    if (st === 'deadline') {
      if (per === 'year') return `<p class="pp-note"><b>${yesAll()} of ${times()}</b> for the year so far. Stay on pace each week and your <b>${money()} stays yours</b>.</p>`;
      const ps = Array.from({ length: P.perRound }, (_, i) => S.r * P.perRound + i), t = target();
      return `<p class="pp-note">${ps.map(p => `${pName(p)}: <b>${yesIn(p)} of ${t}</b>`).join(' · ')}<br>Hit ${t} every ${unit()} and your <b>${money()} stays yours</b>.</p>`;
    }
    if (st === 'locked') return `<p class="pp-note">This round opens once you reach <b>${fmt(ROUND1_END)}</b>.</p>`;
    if (st === 'finish') return `<label class="act wide ghost pp-date"><span class="face">${endDate ? 'Change end date' : 'Set an end date'}</span><input type="date" data-pp-end min="2026-12-16" max="2027-12-31" aria-label="Pick an end date"></label>
      <button class="act wide" type="button" data-pp="ready"><span class="face">${CHK(18)} I'm ready</span></button>`;
    if (st === 'yes' || st === 'no') {
      return `<span class="pill ${st === 'yes' ? 'met' : 'missed'}">${st === 'yes' ? CHK(12) + ' Yes' : XX(11) + ' No'}</span><span class="pp-note" style="text-align:left">${st === 'yes' ? `Counts toward this ${per === 'year' ? 'year' : unit()}` : 'Doesn’t count, and that’s okay'}</span><button class="undo" type="button" data-pp="undo">Change</button>`;
    }
    const day = DAYS[dateOf(S.d).getDay()];
    return `<button class="act x" type="button" data-pp="no" aria-label="No, not on ${day}"><span class="face">${XX(16)} No</span></button>
      <button class="act" type="button" data-pp="yes" aria-label="Yes, on ${day}"><span class="face">${CHK(18)} Yes</span></button>`;
  }
  const short = s => {
    const S = STOPS[s];
    if (S.k === 'start') return 'Dec 2';
    if (S.k === 'day') return md(dateOf(S.d));
    if (S.k === 'week') return `${yesIn(S.pi)}/${target()}`;
    if (S.k === 'deadline') return md(S.to);
    return endDate ? endDate.replace(/^\w+, /, '') : 'Finish';
  };
  const resolved = i => { const S = STOPS[i]; return S.k === 'start' || (S.k === 'day' ? !!ans[S.d] : (S.k === 'week' || S.k === 'deadline') && daysIn(S.pi).every(d => ans[d])); };

  function render(moved) {
    ensure();
    const t = target();
    qa('[data-stop]').forEach(b => {
      const s = +b.dataset.stop, S = STOPS[s], st = stateOf(s);
      if (S.k === 'day') {
        b.classList.remove('today', 'next', 'todo', 'yes', 'no'); if (st !== 'locked') b.classList.add(st);
        const face = b.querySelector('.coin3d'), d = dateOf(S.d), want = st === 'yes' || st === 'no' ? st : 'date';
        if (face.dataset.face !== want) {
          face.dataset.face = want;
          face.innerHTML = st === 'yes' ? CHK(18) : st === 'no' ? XX(14) : `<b>${d.getDate()}</b>`;
        }
      }
      if (S.k === 'week' || S.k === 'deadline') b.classList.toggle('hit', yesIn(S.pi) >= t);
      b.classList.toggle('sel', s === sel);
      b.setAttribute('aria-pressed', String(s === sel));
    });
    qa('[data-wk-n]').forEach(e => { e.textContent = `${yesIn(+e.dataset.wkN)}/${t}`; });
    // light the road up to the furthest stop you've cleared in a row
    let lit = 0; while (lit < LAST && resolved(lit)) lit++;
    qa('[data-seg]').forEach(p => {
      const i = +p.dataset.seg, S = STOPS[i];
      let k = 'todo';
      if (S.k === 'day' && ans[S.d]) k = ans[S.d];
      else if ((S.k === 'week' || S.k === 'deadline') && resolved(i)) k = yesIn(S.pi) >= target() ? 'yes' : 'no';
      else if (S.k === 'day' && S.r) k = 'todo later';
      if (p.dataset.k !== k) { p.dataset.k = k; p.setAttribute('class', 'seg ' + k); }
    });
    qa('[data-seg-pulse]').forEach(p => p.classList.toggle('on', +p.dataset.segPulse === lit));
    // the counter adapts to the goal: this week / this month for the period you're looking at, the whole year for a yearly goal
    const pi = periodOf(sel), y = per === 'year' ? yesAll() : yesIn(pi), of = per === 'year' ? times() : t;
    qa('[data-wk-done]').forEach(e => { e.textContent = `${y}/${of}`; });
    qa('[data-wk-ring]').forEach(c => c.setAttribute('stroke-dasharray', `${Math.min(1, y / of) * 100} 100`));

    const node = q(`[data-stop="${sel}"]`), st = stateOf(sel);
    tag.style.left = node.style.left; tag.style.top = node.style.top;
    tag.textContent = tagWord(sel, st) + ' · ' + short(sel);
    if (moved) { tag.classList.remove('pop'); void tag.offsetWidth; tag.classList.add('pop'); }
    const tg = q('[data-sel-tag]'); tg.className = 'tag ' + TAG[st][1]; tg.textContent = tagWord(sel, st);
    q('[data-sel-title]').textContent = title(sel);
    q('[data-sel-sub]').textContent = sub(sel, st);
    q('[data-sel-actions]').innerHTML = actions(sel, st);
    renderAlso(st);
    q('[data-sel="-1"]').disabled = sel <= 0;
    q('[data-sel="1"]').disabled = sel >= LAST;
    // the board pivots around the selected stop and glides so that stop sits in the map's sweet spot
    const mh = map.clientHeight || 316, py = pos[sel].y;
    plane.style.setProperty('--oy', py + 'px');
    plane.style.setProperty('--cam', (mh * .6 - py).toFixed(1) + 'px');
  }
  function renderAlso(st) {
    const list = others(), S = STOPS[sel];
    let box = q('[data-pp-also]');
    if (!list.length) { if (box) box.hidden = true; return; }
    if (!box) { box = document.createElement('div'); box.className = 'pp-also'; box.dataset.ppAlso = ''; q('[data-sel-actions]').after(box); }
    const open = S.k === 'day' && st !== 'locked' && st !== 'todo';
    box.hidden = !open;
    list.forEach((g, i) => {            // a running count on each commitment's card
      const n = Object.keys(alsoAns).filter(k2 => k2.endsWith(':' + i) && alsoAns[k2] === 'yes').length;
      qa(`[data-also-done="${i}"]`).forEach(e => { e.textContent = `${n}/7`; });
      qa(`[data-also-ring="${i}"]`).forEach(c => c.setAttribute('stroke-dasharray', `${Math.min(1, n / 7) * 100} 100`));
    });
    if (!open) return;
    const d = dateOf(S.d), done = list.filter((_, i) => alsoAns[`${S.d}:${i}`]).length;
    box.innerHTML = `<div class="pa-h"><span>Also on ${DAYS[d.getDay()]}, ${md(d)}</span><b>${done}/${list.length}</b></div>` + list.map((g, i) => {
      const a = alsoAns[`${S.d}:${i}`];
      const right = a ? `<button class="pa-state ${a}" type="button" data-also-undo="${i}" aria-label="${g}: ${a === 'yes' ? 'done' : 'missed'}. Tap to change.">${a === 'yes' ? CHK(13) + ' Done' : XX(11) + ' Missed'}</button>`
        : `<button class="pa-b x" type="button" data-also="${i}" data-also-a="no" aria-label="${g}: no">${XX(13)}</button><button class="pa-b" type="button" data-also="${i}" data-also-a="yes" aria-label="${g}: yes">${CHK(15)}</button>`;
      return `<div class="pa-row${a ? ' ' + a : ''}"><span class="pa-ico">${(g.replace(/^(under|over|max|no)\s+/i, '').replace(/^[\d,]+\s*/, '').trim() || g).slice(0, 1).toUpperCase()}</span><span class="pa-n">${g}</span>${right}</div>`;
    }).join('');
  }
  function alsoAct(i, a, btn) {
    const S = STOPS[sel]; if (S.k !== 'day') return;
    const key = `${S.d}:${i}`;
    if (a === 'undo') { delete alsoAns[key]; render(false); told(S.d, i, a, streak()); return; }
    alsoAns[key] = a; told(S.d, i, a, streak());
    if (a === 'yes' && UI.burst) UI.burst(btn, 14, 6);
    if (!alsoPaid.has(key)) { alsoPaid.add(key); xpOut(a === 'yes' ? 25 : 10, btn, a === 'yes' ? others()[i] : 'Honest check-in'); }
    const list = others();
    if (ans[S.d] && list.every((_, j) => alsoAns[`${S.d}:${j}`])) {      // everything for this day is in: on to the next
      app.toast && app.toast(`All ${list.length + 1} commitments logged for ${fmt(dateOf(S.d))}.`);
      sel = Math.min(LAST, sel + 1); render(true);
    } else render(false);
  }
  function move(dir) { const n = Math.max(0, Math.min(LAST, sel + dir)); if (n !== sel) { sel = n; render(true); } }

  async function periodHit(pi, btn) {
    const r = btn.getBoundingClientRect(), origin = { getBoundingClientRect: () => r };
    const rd = Math.floor(pi / P.perRound), ps = Array.from({ length: P.perRound }, (_, i) => rd * P.perRound + i);
    const deadline = ps.every(p => yesIn(p) >= target());
    const h = q('.cel h4'), pl = q('.cel .pl2'), nm = q('.cel .nm'), bd = q('.cel .bd');
    const was = [h, pl, nm, bd].map(e => e && e.textContent);
    if (h) h.textContent = deadline ? 'Deadline met!' : per === 'year' ? 'On pace!' : `${pName(pi)} done!`;
    if (pl) pl.textContent = deadline ? `Your ${money()} stays yours` : `${target()} of ${target()} this ${unit()}`;
    if (nm) nm.textContent = goalName();
    if (bd && !deadline) bd.textContent = `One ${per === 'year' ? 'week' : unit()} down. Keep it up all the way to your deadline.`;
    const cel = q('.cel'); if (cel) cel.dataset.toast = per === 'year' ? `${yesAll()} of ${times()} this year. Keep the pace.` : `${pName(pi)} hit: ${target()} of ${target()} for ${goalName()}.`;
    await app.celebrate(origin);
    xpOut(deadline ? 120 : 60, q(`[data-stop="${sel}"]`) || btn, deadline ? 'Deadline met' : per === 'year' ? 'On pace' : `${pName(pi)} hit`);
    [h, pl, nm, bd].forEach((e, i) => { if (e) e.textContent = was[i]; });
  }
  // a logged day sends a pulse of light down the road to the next stop, which flares as it connects
  function link(i, kind) {
    const svg = q('svg.trail'), base = q(`[data-seg="${i + 1}"]`); if (!svg || !base) return;
    qa('[data-seg].charged').forEach(p => p.classList.remove('charged'));
    const next = q(`[data-stop="${i + 1}"]`);
    if (UI.reduce) { base.classList.add('charged'); return; }
    const ns = 'http://www.w3.org/2000/svg', d = base.getAttribute('d');
    const mk = cls => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '100'); p.setAttribute('class', cls); svg.appendChild(p); return p; };
    const tail = mk('comet' + (kind === 'no' ? ' dim' : '')), head = mk('comet-head' + (kind === 'no' ? ' dim' : ''));
    const o = { duration: 950, delay: 420, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'both' };
    tail.animate([{ strokeDashoffset: 42 }, { strokeDashoffset: -100 }], o);
    head.animate([{ strokeDashoffset: 2 }, { strokeDashoffset: -100 }], o).finished.then(() => {
      tail.remove(); head.remove();
      base.classList.add('charged');
      if (next) { next.classList.remove('linked'); void next.offsetWidth; next.classList.add('linked'); setTimeout(() => next.classList.remove('linked'), 1200); }
    }, () => { tail.remove(); head.remove(); });
  }
  const streak = () => { let n = 0; for (let d = 0; ans[d]; d++) n = ans[d] === 'yes' ? n + 1 : 0; return n; };
  const told = (d, j, a, was) => scr.dispatchEvent(new CustomEvent('path:log', { detail: { d, j, a, streak: streak(), was } }));
  function act(kind, btn) {
    if (kind === 'ready') {
      const open = STOPS.filter(s => s.k === 'day' && s.r === 0 && !ans[s.d]).length;
      app.toast(open ? `Finish after your first deadline. ${open} day${open === 1 ? '' : 's'} to go.` : `Finish unlocks on ${fmt(ROUND1_END)}, once this deadline closes.`);
      return;
    }
    const S = STOPS[sel]; if (S.k !== 'day') return;
    if (kind === 'undo') { delete ans[S.d]; render(true); told(S.d, -1, 'undo', streak()); return; }
    const t = target(), before = yesIn(S.pi), was = streak(), at = sel;
    ans[S.d] = kind;
    const node = q(`[data-stop="${sel}"]`);
    if (kind === 'yes' && UI.burst) UI.burst(node, 22, 7);
    if (!paid.has(S.d)) { paid.add(S.d); xpOut(kind === 'yes' ? 25 : 10, btn, kind === 'yes' ? 'Day logged' : 'Honest check-in'); }
    // straight on to the next day, unless other commitments still wait on this one
    const waiting = others().length && !others().every((_, i) => alsoAns[`${S.d}:${i}`]);
    if (!waiting) sel = Math.min(LAST, sel + 1);
    render(true);
    link(at, kind);
    told(S.d, -1, kind, was);
    if (waiting) setTimeout(() => { const box = q('[data-pp-also]'); box && box.scrollIntoView({ block: 'nearest', behavior: UI.reduce ? 'auto' : 'smooth' }); }, 250);
    if (kind === 'yes' && before < t && yesIn(S.pi) >= t) periodHit(S.pi, btn);
    else if (kind === 'no' && per !== 'year' && yesIn(S.pi) + daysLeft(S.pi) === t - 1)
      app.toast(per === 'day' ? 'A missed day. Being honest is what makes the pledge work.' : `${pName(S.pi)} can’t reach ${t} anymore. Being honest is what makes the pledge work.`);
  }

  let p0 = null, swiped = false;
  scr.addEventListener('click', e => {
    if (swiped) { swiped = false; return; }
    const t = e.target; let el;
    if ((el = t.closest('[data-sel]'))) { move(+el.dataset.sel); return; }
    if ((el = t.closest('[data-stop]'))) { const s = +el.dataset.stop; if (s !== sel) { sel = s; render(true); } return; }
    if ((el = t.closest('.pp-date'))) { const d = el.querySelector('input'); if (e.target !== d) { try { d.showPicker(); } catch (err) { d.focus(); } } return; }
    if ((el = t.closest('[data-also]'))) { alsoAct(+el.dataset.also, el.dataset.alsoA, el); return; }
    if ((el = t.closest('[data-also-undo]'))) { alsoAct(+el.dataset.alsoUndo, 'undo', el); return; }
    if ((el = t.closest('[data-pp]'))) { act(el.dataset.pp, el); }
  });
  scr.addEventListener('change', e => {
    if (!e.target.matches('[data-pp-end]') || !e.target.value) return;
    const [y, m, d] = e.target.value.split('-').map(Number), dt = new Date(y, m - 1, d);
    endDate = `${DAYS[dt.getDay()]}, ${MON[m - 1]} ${d}${y !== 2026 ? ', ' + y : ''}`;
    render(true); app.toast(`End date set: ${endDate}.`);
  });
  // swipe along the path: up or left goes forward, down or right goes back
  map.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; swiped = false; });
  map.addEventListener('pointerup', e => {
    if (!p0) return;
    const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
    swiped = true; move((Math.abs(dy) > Math.abs(dx) ? dy : dx) < 0 ? 1 : -1);
  });
  map.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); move(-1); }
  });
  scr.__pathRender = () => render(false);
  // the Today list logs through here, so the road, the rings and the XP all stay in step
  const dayStop = d => STOPS.findIndex(s => s.k === 'day' && s.d === d);
  scr.__pathToday = (want, after = -1) => {     // a given day, or the first day after `after` with something still to log
    ensure();
    const list = others(), i = want != null ? dayStop(want) : STOPS.findIndex(s => s.k === 'day' && s.r === 0 && s.d > after && (!ans[s.d] || list.some((_, j) => !alsoAns[`${s.d}:${j}`])));
    if (i < 0) return null;
    const S = STOPS[i], end = S.pi * P.len + P.len;
    return { d: S.d, date: dateOf(S.d), main: ans[S.d], also: list.map((_, j) => alsoAns[`${S.d}:${j}`]), yes: yesIn(S.pi), target: target(), left: end - S.d, per, unit: unit() };
  };
  scr.__pathLog = (d, j, a, btn) => { const i = dayStop(d); if (i < 0) return; sel = i; if (j < 0) act(a, btn); else alsoAct(j, a, btn); };
  scr.__pathStreak = streak;
  // the road still ahead lights up stretch by stretch, like a neon tube coming on (about 3.5 s, start to finish)
  let igniteT = 0;
  function ignite() {
    const svg = q('svg.trail'); if (!svg) return;
    const todo = qa('[data-seg]').filter(p => p.classList.contains('todo'));
    todo.forEach((p, k) => p.style.setProperty('--d', (UI.reduce ? 0 : Math.round(k / Math.max(1, todo.length) * 3300)) + 'ms'));
    svg.classList.remove('ignited', 'igniting'); void svg.getBBox();
    svg.classList.add('igniting');
    clearTimeout(igniteT); igniteT = setTimeout(() => { svg.classList.remove('igniting'); svg.classList.add('ignited'); }, UI.reduce ? 0 : 3800);
  }
  scr.__pathIgnite = ignite;
  if (scr.id === 'pscr') setTimeout(ignite, 400);
  render(false);
})();
