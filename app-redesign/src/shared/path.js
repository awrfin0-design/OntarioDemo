/* Project path: a daily tracker laid out as one road.
   Start (dated) -> every day ("Did you go?" Yes / No) -> a checkpoint per period -> deadline -> the next round -> finish line.
   The road is always one stop per day. The goal's period (per day / week / 2 weeks / month) only decides
   where the checkpoints sit and what the counter counts. Pick a stop (tap, swipe, arrows) and the board glides to it.
   Only today and the days before it can be logged: the days ahead are on the road, but not open yet.
   Every commitment has its own road (and its own answers); the others ride along so one visit checks in on everything. */
(() => {
  // runs on its own page (#pscr) or as the path view inside the welcome page (#wscr)
  const scr = document.getElementById('pscr') || (document.querySelector('#wscr [data-pp-map]') && document.getElementById('wscr'));
  if (!scr || !scr.__app) return;
  const app = scr.__app, UI = window.LeverageUI || {};
  let cap1 = null;   // during the first tour: how far (0-100) the first stretch of road is lit
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const map = q('[data-pp-map]'), plane = q('.pp-plane');
  const blue = !!map.closest('.wtheme');
  const CHK = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  // an honest no leaves a quiet ring, not a cross
  const RING = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/></svg>`;
  const XX = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const STAR = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/></svg>`;
  const FLAG = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Calendar: day 0 is Wed, Dec 2 (the prototype's first day). TODAY moves on with the demo's "+1 day". ---------- */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const START = new Date(2026, 11, 2);
  const dateOf = n => { const x = new Date(START); x.setDate(x.getDate() + n); return x; };
  const fmt = d => `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const md = d => `${MON[d.getMonth()]} ${d.getDate()}`;
  let TODAY = 0;

  /* ---------- The commitments: from the welcome page, or (on its own page) the goal plus the daily ones in data-others ---------- */
  const PERIODS = {
    day:   { len: 7,  perRound: 2, label: 'Week',  target: () => 7 },              // every day counts; a weekly summary
    week:  { len: 7,  perRound: 2, label: 'Week',  target: t => Math.min(7, t) },
    fortnight: { len: 14, perRound: 1, label: 'Stretch', unit: '2-week stretch', target: t => Math.min(14, t) },
    month: { len: 30, perRound: 1, label: 'Month', target: t => Math.min(30, t) },
    year:  { len: 7,  perRound: 2, label: 'Week',  target: t => Math.max(1, Math.ceil(t * 7 / 365)) },  // weekly pace toward the yearly total
    on:    { len: 1,  perRound: 1, label: 'Date', unit: 'date', target: () => 1 },             // "On...": each date is its own check-in
    by:    { len: 1,  perRound: 1, label: 'Deadline', unit: 'deadline', target: () => 1 }      // "By...": one result, due by a date
  };
  /* Four kinds of commitment, one engine:
       times  "# times per..."  any days, a number per day / week / month
       every  "Every..."        fixed weekdays (every day, weekdays, weekends, Mon/Wed/Fri...), each one counts
       on     "On..."           one or more dates (a holiday, a birthday...), each one counts
       by     "By..."           one result, due by a date; you can say it's done any day before
     The same days carry a yes or a no, the same miss is charged the moment it's certain. */
  const KIND = c => (c && c.kind) || 'times';
  // is a day one this commitment counts? (a negative "by" - "no candy until Dec 31" - is every day up to that date)
  const isOn = (c, d) => { const k = KIND(c); return k === 'every' ? (c.days || [0, 1, 2, 3, 4, 5, 6]).includes(dateOf(d).getDay()) && (c.until == null || d <= c.until) : k === 'on' ? (c.on || []).includes(d) : k === 'by' ? d === c.by : (c.until == null || d <= c.until); };
  const PKC = c => { const k = KIND(c); return k === 'on' || k === 'by' ? k : k === 'every' ? 'week' : (PERIODS[c.per] ? c.per : 'week'); };
  const nameOf = (c, d) => (c.names && c.names[d]) || '';
  const legacy = () => { try { return JSON.parse(map.dataset.others || '[]'); } catch (e) { return []; } };
  const goalName = () => ((q('[data-pp-name]') || {}).textContent || 'Hit the gym').trim();
  const commits = () => scr.__commits ? scr.__commits()
    : [{ goal: goalName(), per: map.dataset.per, times: +map.dataset.times || 3, start: 0, ask: map.dataset.ask, commit: map.dataset.commit, pledge: +scr.dataset.money || 5 }]
      .concat(legacy().map(g => ({ goal: g, per: 'day', times: 7, start: 0 })));
  const book = [];                       // per commitment: its answers (absolute day -> 'yes' | 'no') and the days that already paid XP
  // started: the road has played its opening (Start ticks itself off). settled: periods already squared up.
  const B = j => book[j] || (book[j] = { ans: {}, paid: new Set(), started: false, settled: new Set(), cnt: {}, sl: {} });
  const PL = per => PERIODS[per] || PERIODS.week;
  const PK = per => (PERIODS[per] ? per : 'week');
  /* How long a period really is. Weeks and 2-week stretches are fixed. Months follow the calendar, so they're 28 to 31 days,
     and the first one runs from your start to the end of that month and only asks for its share. */
  const MLEN = d => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const absOf = dt => Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - START) / 864e5);
  /* Weeks are calendar weeks, Monday to Sunday, for everyone. Start mid-week and the first one is a short week:
     from your start to that Sunday, with its own number (you pick it when you sign up). */
  const MONSUN = per => per === 'week' || per === 'day';
  const fnEnd = s0 => { const a0 = absOf(new Date(2025, 11, 29)); return a0 + 14 * (Math.floor((s0 - a0) / 14) + 1) - 1; };   // the Sunday that ends the fixed two-week period holding s0
  const sun0 = s0 => s0 + (7 - dateOf(s0).getDay()) % 7;           // the Sunday that ends your first week
  function span(per, s0, pi, c) {
    if (KIND(c) === 'on') { const ds = c.on || [s0], d = ds[Math.min(pi, ds.length - 1)]; return [d, d]; }
    if (KIND(c) === 'by') return [s0, Math.max(s0, c.by)];
    if (MONSUN(per)) { const e = sun0(s0), r = pi ? [e + 1 + (pi - 1) * 7, e + pi * 7] : [s0, e]; if (c && c.until != null) r[1] = Math.max(r[0], Math.min(r[1], c.until)); return r; }
    let r;
    if (per === 'fortnight') { const e = fnEnd(s0); r = pi ? [e + 1 + (pi - 1) * 14, e + pi * 14] : [s0, e]; }      // two-week periods run from one fixed Monday, so everyone shares them
    else if (per !== 'month') { const L = PL(per).len, a = s0 + pi * L; r = [a, a + L - 1]; }
    else { const d0 = dateOf(s0), y = d0.getFullYear(), m = d0.getMonth() + pi; r = [pi ? absOf(new Date(y, m, 1)) : s0, absOf(new Date(y, m + 1, 0))]; }
    if (c && c.until != null) r[1] = Math.max(r[0], Math.min(r[1], c.until));
    return r;
  }
  const piOf = (per, s0, d, c) => {
    if (KIND(c) === 'on') { const ds = c.on || [], i = ds.findIndex(x => x >= d); return i < 0 ? Math.max(0, ds.length - 1) : i; }
    if (KIND(c) === 'by') return 0;
    if (d <= s0) return 0;
    if (MONSUN(per)) { const e = sun0(s0); return d <= e ? 0 : 1 + Math.floor((d - e - 1) / 7); }
    if (per === 'fortnight') { const e = fnEnd(s0); return d <= e ? 0 : 1 + Math.floor((d - e - 1) / 14); }
    if (per !== 'month') return Math.floor((d - s0) / PL(per).len);
    const a = dateOf(s0), b = dateOf(d); return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  };
  function tgt(per, t, s0, pi, sh, c) {
    const [a, b] = span(per, s0, pi, c), len = b - a + 1;
    if (KIND(c) === 'on' || KIND(c) === 'by') return 1;
    if (KIND(c) === 'every') { let n = 0; for (let x = Math.max(a, s0); x <= b; x++) if (isOn(c, x)) n++; return n; }   // every scheduled day counts
    if (per === 'day') return len;                                     // every day counts
    if (per === 'week') return Math.max(1, Math.min(len, pi === 0 && len < 7 && sh > 0 ? sh : t));
    if (per === 'fortnight') return Math.max(1, Math.min(len, pi === 0 && len < 14 && sh > 0 ? sh : PL(per).target(t)));
    if (per === 'month' && pi === 0 && sh > 0) return Math.max(1, Math.min(len, sh));
    if (per !== 'month') return PL(per).target(t);
    return Math.max(1, Math.min(len, Math.ceil(Math.min(30, t) * len / MLEN(dateOf(b)))));
  }
  // several times a day: the day only counts once every one is in
  const doseOf = j => Math.max(1, +((commits()[j] || {}).dose) || 1);
  const cntOf = (j, d) => (B(j).ans[d] === 'yes' ? doseOf(j) : B(j).cnt[d] || 0);
  // several times a day: each time slot is its own yes or miss, logged in order. One miss and the day is a miss.
  const slOf = (j, d) => (B(j).sl[d] || (B(j).sl[d] = []));
  const slotsOf = (j, d) => (B(j).ans[d] === 'yes' && !(B(j).sl[d] || []).length ? Array(doseOf(j)).fill('yes') : B(j).sl[d] || []);
  const SLOTS = { 2: ['Morning', 'Evening'], 3: ['Morning', 'Midday', 'Evening'], 4: ['Morning', 'Midday', 'Afternoon', 'Evening'], 5: ['Early', 'Morning', 'Midday', 'Afternoon', 'Evening'] };
  const slots = n => SLOTS[n] || Array.from({ length: n }, (_, i) => `${i + 1}${['st', 'nd', 'rd'][i] || 'th'}`);
  // how a commitment's current period stands on a given day
  function pinfo(j, d) {
    const c = commits()[j]; if (!c) return null;
    if (c.until != null && d > c.until) d = c.until;                     // after "until", it stays on its last week
    const pk = PKC(c), P2 = PL(pk), s0 = c.start || 0, pi = piOf(pk, s0, d, c), [a, b] = span(pk, s0, pi, c), A = B(j).ans;
    let yes = 0, no = 0, n = 0; for (let x = a; x <= b; x++) { if (!isOn(c, x) || x < s0) continue; n++; if (A[x] === 'yes') yes++; else if (A[x] === 'no') no++; }
    const target = tgt(pk, c.times || 1, s0, pi, c.short || B(j).short, c), left = n - yes - no;
    // lost: the number can't be reached anymore (or the period ended short). Only then does it turn red.
    return { j, pi, from: a, to: b, yes, no, left, target, lost: yes < target && (yes + left < target || b < TODAY), per: c.per, kind: KIND(c), unit: P2.unit || P2.label.toLowerCase(), label: KIND(c) === 'on' ? (nameOf(c, a) || md(dateOf(a))) : KIND(c) === 'by' ? `By ${md(dateOf(b))}` : `${P2.label} ${pi + 1}` };
  }

  /* ---------- The road for the commitment you're looking at ---------- */
  let active = 0, ans = B(0).ans, paid = B(0).paid, built = '';
  const C = () => commits()[active] || commits()[0];
  const times = () => Math.max(1, +C().times || 3);
  const money = () => '$' + (C().pledge != null ? C().pledge : scr.dataset.money || 5);
  const ask = (d, n) => { const c = C(), K = KIND(c), base = c.ask || `Did you ${(c.goal || goalName()).replace(/^./, x => x.toLowerCase())}`;
    return K === 'by' ? `${base}?` : K === 'on' ? `${base} on ${nameOf(c, n) || md(d)}?` : `${base} on ${LONG[d.getDay()]}?`; };
  // two prototypes of the road: left to right (default), or bottom to top (<html data-road="v"> or ?road=v)
  const VERT = document.documentElement.dataset.road === 'v' || /[?&]road=v/.test(location.search);
  if (VERT) document.documentElement.dataset.road = 'v';
  // two ways to open a day: 'zoom' (the camera flies in, the question types out beneath it) or 'side' (the day slides left, a card fills the right)
  const POD = VERT ? ((/[?&]pod=(zoom|side)/.exec(location.search) || [])[1] || document.documentElement.dataset.pod || '') : '';
  if (POD) document.documentElement.dataset.pod = POD;
  let podOn = false, podT = 0, typeT = 0, camHold = false;
  // a clear way back out of a zoomed day
  const podBack = document.createElement('button'); podBack.type = 'button'; podBack.className = 'pod-back'; podBack.setAttribute('aria-label', 'Exit');
  podBack.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>Exit</span>';
  // and, top right, step to the day before or after without leaving the zoom
  const podNav = document.createElement('div'); podNav.className = 'pod-nav';
  podNav.innerHTML = '<button type="button" class="pod-go" data-pod-go="-1" aria-label="Previous day"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Back</span></button><button type="button" class="pod-go" data-pod-go="1" aria-label="Next day"><span>Next</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
  const podStep = dir => { for (let i = sel + dir; i >= 0 && i <= LAST; i += dir) if (STOPS[i].k === 'day') return i; return -1; };   // any day, ahead too: you can look at what's coming
  function podGo(dir) { const n = podStep(dir); if (n < 0) { const b = podNav.querySelector(`[data-pod-go="${dir}"]`); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); app.toast(dir < 0 ? 'That’s the first day on this road.' : 'That’s the last day on this road.'); return; } clearTimeout(podT); sel = n; podOn = true; render(true); }
  // scroll the road with the wheel (or a finger): the camera pans without changing the selected stop
  let panY = 0, panSel = -1;
  function podExit() {
    if (!podOn) return; podOn = false; clearTimeout(podT);
    scr.__popQuiet = Date.now() + 1500;          // the ring comes back under your finger: don't pop its week open
    const v = gateView(); if (v && v.classList.contains('pp-gate') && v.dataset.gate === 'card') { v.dataset.gate = 'map'; const n = q(`[data-stop="${sel}"]`); n && n.classList.add('nudge'); }
    render(false);
  }
  const ROUNDS = 2, DLG = VERT ? 84 : 0, GAP = VERT ? 74 : 86, PAD = VERT ? 50 : 60, W = 366, PH = 300;
  let per = '', P, STOPS, LAST, H, pos, PCOUNT, S0 = 0, FIN = 0, tag, sel = 1, endDate = '';
  const xpOut = (n, from, label) => { const r = from.getBoundingClientRect(); scr.dispatchEvent(new CustomEvent('lv:xp', { detail: { xp: n, from: { getBoundingClientRect: () => r }, label, j: active } })); };
  const perOf = () => PKC(C());
  function layout() {
    per = perOf(); P = PERIODS[per]; S0 = C().start || 0;
    const c = C(), K = KIND(c);
    STOPS = [{ k: 'start' }];
    if (K === 'on') {
      // "On...": each date is its own stop, nothing in between
      const ds = (c.on && c.on.length ? c.on : [S0]).slice().sort((x, y) => x - y);
      PCOUNT = ds.length; ds.forEach((d, pi) => STOPS.push({ k: 'day', d, pi, r: 0 }));
      FIN = ds[ds.length - 1];
    } else if (K === 'by') {
      // "By...": a countdown each week, then the one due stop (you can say it's done any day before)
      const due = Math.max(S0, c.by); PCOUNT = 1;
      for (let w = Math.floor((due - S0 - 3) / 7); w >= 1; w--) STOPS.push({ k: 'mark', d: due - 7 * w, pi: 0, r: 0, end: due - 7 * w, due });   // 3 weeks to go, 2 weeks, 1 week
      STOPS.push({ k: 'day', d: due, pi: 0, r: 0, due: true });
      FIN = due;
    } else {
      // "# times per..." and "Every...": calendar periods; "Every..." only puts its own days on the road
      PCOUNT = c.until != null ? piOf(per, S0, c.until, c) + 1 : ROUNDS * P.perRound;
      for (let pi = 0; pi < PCOUNT; pi++) {
        const r = Math.floor(pi / P.perRound), [a, b] = span(per, S0, pi, c);
        // each new period opens with its own marker (the first one opens at Commitment set): Monday is a clean slate
        if (pi) STOPS.push({ k: 'week', pi, r, a, from: dateOf(a), to: dateOf(b), end: b });
        for (let n = a; n <= b; n++) {
          if (isOn(c, n)) STOPS.push({ k: 'day', d: n, pi, r });
          // a month is long: every 7 days a pace check says whether you're on track (none in the last few days)
          if (per === 'month' && (n - a) % 7 === 6 && b - n >= 4) STOPS.push({ k: 'pace', pi, r, a, from: dateOf(a), to: dateOf(n), end: n });
        }
        if ((pi + 1) % P.perRound === 0 || pi === PCOUNT - 1) STOPS.push({ k: 'deadline', pi, r, from: dateOf(a), to: dateOf(b), end: b });
      }
      FIN = span(per, S0, PCOUNT - 1, c)[1];
    }
    STOPS.push({ k: 'finish' });
    LAST = STOPS.length - 1; H = PAD * 2 + LAST * GAP + DLG;   // room for the Deadlines stop after Commitment set
    pos = VERT ? STOPS.map((s, i) => ({ x: i === 0 || i === LAST ? 50 : 50 + Math.sin(i * .9) * 30, y: H - PAD - i * GAP - (i ? DLG : 0) }))
      : STOPS.map((s, i) => ({ x: PAD + i * GAP, y: Math.round(PH / 2 + (i === 0 || i === LAST ? 0 : Math.sin(i * .9) * 52)) }));
  }
  const px = p => (p.x / 100 * W).toFixed(1);
  const seg = (a, b) => VERT ? `M ${px(a)} ${a.y} C ${px(a)} ${a.y - GAP * .55}, ${px(b)} ${b.y + GAP * .55}, ${px(b)} ${b.y}`
    : `M ${a.x} ${a.y} C ${a.x + GAP * .55} ${a.y}, ${b.x - GAP * .55} ${b.y}, ${b.x} ${b.y}`;
  const target = pi => tgt(per, times(), S0, pi == null ? periodOf(sel) : pi, C().short || B(active).short, C());
  const pName = pi => { const c = C(), K = KIND(c); if (K === 'on') { const d = (STOPS.find(s => s.k === 'day' && s.pi === pi) || {}).d; return nameOf(c, d) || md(dateOf(d || 0)); } return K === 'by' ? 'Deadline' : `${P.label} ${pi + 1}`; };
  const unit = () => P.unit || P.label.toLowerCase();
  const daysIn = pi => STOPS.filter(s => s.k === 'day' && s.pi === pi).map(s => s.d);
  const yesIn = pi => daysIn(pi).filter(d => ans[d] === 'yes').length;
  const noIn = pi => daysIn(pi).filter(d => ans[d] === 'no').length;
  const daysLeft = pi => daysIn(pi).length - yesIn(pi) - noIn(pi);
  // where a pace check stands: what you've done so far in the month against the share of it that's gone by
  const paceOf = S => { const [a, b] = span(per, S0, S.pi, C()), y = daysIn(S.pi).filter(d => d <= S.end && ans[d] === 'yes').length; return { y, exp: Math.round(target(S.pi) * (S.end - a + 1) / (b - a + 1)), end: b }; };
  const yesAll = () => Object.values(ans).filter(v => v === 'yes').length;
  // a period that can't reach its number anymore, or ended short: the only time the road turns red
  // would a No on this day cost the period? Yellow if there's still room to make the number, red if not
  const noFatal = S => { if (!S || S.k !== 'day') return true; const t = target(S.pi), y = yesIn(S.pi), l = daysLeft(S.pi) - (ans[S.d] ? 0 : 1); return y + Math.max(0, l) < t; };
  const lostIn = pi => { const t = target(pi), y = yesIn(pi), ds = daysIn(pi); return y < t && (y + daysLeft(pi) < t || ds[ds.length - 1] < TODAY); };
  // a weekly goal that starts mid-week gets a short first week; if its number wasn't picked at sign-up, the road asks first
  let shortPick = 0;
  const shortSpan = () => span(per, S0, 0, C());
  const askShort = S => { if (true) return false; if (per !== 'week' || KIND(C()) !== 'times' || C().short > 0 || B(active).short > 0 || !S || S.k !== 'day' || S.pi !== 0 || ans[S.d]) return false; const [a, b] = shortSpan(); return b - a + 1 < 7 && TODAY <= b; };
  const dn = d => d - S0 + 1;                           // the day's number on this road: Day 1, Day 2, ...
  // what a day stop is called: Day 3 on a "# times" road, the date (or holiday) on the others
  const dayName = S => { const K = KIND(C()); return S.due ? 'Due date' : K === 'on' ? (nameOf(C(), S.d) || md(dateOf(S.d))) : K === 'every' ? `${LONG[dateOf(S.d).getDay()]}` : `Day ${dn(S.d)}`; };
  // Every...: the bubbles count your check-ins in order (the first Thu is 1, the next Tue is 2), not the date
  const coinN = d => (KIND(C()) === 'times' ? dn(d) : KIND(C()) === 'every' ? STOPS.filter(s => s.k === 'day' && s.d <= d).length : dateOf(d).getDate());
  // a countdown stop on a "By..." road: 3 weeks, 2 weeks, 10 days...
  const togo = (S, tiny) => { const n = S.due - S.d; return n % 7 === 0 ? (tiny ? `${n / 7}w` : `${n / 7} week${n > 7 ? 's' : ''} to go`) : (tiny ? `${n}d` : `${n} days to go`); };
  const periodOf = s => { const S = STOPS[s]; return S.pi != null ? S.pi : s === LAST ? PCOUNT - 1 : 0; };
  // a stop is open once its day has come: today and before. Checkpoints open when their last day has come.
  const reach = i => { const S = STOPS[i]; if (!S) return false; if (S.k === 'start') return true; if (S.k === 'day') return S.d <= TODAY || !!S.due; if (S.k === 'mark') return true; if (S.k === 'finish') return FIN <= TODAY; if (S.k === 'week') return S.a <= TODAY; return S.end <= TODAY; };
  const maxSel = () => { let m = 0; while (m < LAST && reach(m + 1)) m++; return m; };
  const dayStop = d => STOPS.findIndex(s => s.k === 'day' && s.d === d);
  const homeSel = () => { const t = dayStop(TODAY); return t >= 0 ? t : Math.max(1, maxSel()); };
  // every commitment that has begun is in for this day
  const allIn = d => commits().every((c, j) => (c.start || 0) > d || !isOn(c, d) || !!B(j).ans[d]);
  // when a stop that isn't open yet opens: the start of its day, on the prototype's calendar with the real time of day
  const opensDay = i => { const S = STOPS[i]; return S.k === 'day' || S.k === 'mark' ? S.d : S.k === 'finish' ? FIN : S.k === 'week' ? S.a : S.end; };
  const msTo = d => { const n = new Date(), mid = new Date(n); mid.setHours(24, 0, 0, 0); return Math.max(0, (d - TODAY - 1) * 864e5 + (mid - n)); };
  const p2 = n => String(n).padStart(2, '0');
  const left = (ms, secs) => { const t = Math.floor(ms / 1000), D = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), sx = t % 60;
    return D ? `${D}d ${h}h${secs ? ' ' + p2(m) + 'm' : ''}` : `${h}h ${p2(m)}m${secs ? ' ' + p2(sx) + 's' : ''}`; };

  // the coin's ring, cut into one arc per time of day
  const doseRing = D => `<svg class="dose" viewBox="0 0 60 60" aria-hidden="true">${Array.from({ length: D }, (_, i) => `<circle cx="30" cy="30" r="27" pathLength="100" stroke-dasharray="${(100 / D - 4).toFixed(2)} ${(100 - 100 / D + 4).toFixed(2)}" stroke-dashoffset="${(-i * 100 / D - 2).toFixed(2)}"/>`).join('')}</svg>`;
  function build() {
    qa('.pp-plane > svg.trail, .pp-plane > .pnode, .pp-plane > .ptag, .pp-plane > .pgrid, .pp-plane > .pband, .pp-plane > .pdl').forEach(n => n.remove());
    if (VERT) plane.style.height = H + 'px'; else { plane.style.width = H + 'px'; plane.style.height = PH + 'px'; }
    const segs = pos.slice(1).map((b, i) => seg(pos[i], b));
    // each stretch of road takes the colour of the stop it leaves (see render). The neon is on from the start: a rebuilt road never comes up dark.
    const svg = `<svg class="trail ignited" viewBox="${VERT ? `0 0 ${W} ${H}` : `0 0 ${H} ${PH}`}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="gNeon" gradientUnits="userSpaceOnUse" ${VERT ? `x1="0" y1="${H}" x2="0" y2="0"` : `x1="0" y1="0" x2="${H}" y2="0"`}><stop offset="0" stop-color="#C9D8FF"/><stop offset=".35" stop-color="#8DB8FF"/><stop offset=".7" stop-color="#4C86F7"/><stop offset="1" stop-color="#8DB8FF"/></linearGradient></defs>
      <path class="base" d="${segs.join(' ')}"/>
      ${segs.map((d, i) => `<path class="seg todo" data-seg="${i + 1}" pathLength="100" d="${d}"/>`).join('')}</svg>`;
    const K = KIND(C());
    const nodes = STOPS.map((s, i) => {
      const st = `left:${VERT ? pos[i].x.toFixed(1) + '%' : pos[i].x + 'px'};top:${pos[i].y}px`;
      if (s.k === 'start') return `<button class="pnode start${B(active).started ? ' set' : ''}" type="button" data-stop="${i}" style="${st}" aria-label="Commitment set, ${fmt(dateOf(S0))}">${VERT ? `<span class="pstart"><i class="ps-i">${FLAG(15)}</i><em class="st-l" data-start-l>${B(active).started ? 'Commitment set' : 'Get started'}</em></span>` : `<span class="pstart"><i class="ps-i">${FLAG(18)}</i></span><i class="wd">Start</i>`}</button>`;
      if (s.k === 'day') return `<button class="pnode day${s.due ? ' due' : ''}" type="button" data-stop="${i}" style="${st}" aria-label="${dayName(s)}, ${fmt(dateOf(s.d))}">${doseOf(active) > 1 ? doseRing(doseOf(active)) : ''}<span class="coin3d"></span><i class="wd">${DAYS[dateOf(s.d).getDay()]} ${dateOf(s.d).getDate()}</i></button>`;
      if (s.k === 'mark') return `<button class="pnode day mark" type="button" data-stop="${i}" style="${st}" aria-label="${togo(s)}, ${fmt(dateOf(s.d))}"><span class="coin3d mk"><b>${togo(s, 1)}</b><small>to go</small></span><i class="wd">${DAYS[dateOf(s.d).getDay()]} ${dateOf(s.d).getDate()}</i></button>`;
      if (s.k === 'pace') return `<button class="pnode day pace" type="button" data-stop="${i}" style="${st}" aria-label="Pace check, ${fmt(s.to)}"><span class="coin3d mk"><b data-pace-n></b><small>pace</small></span><i class="wd">${DAYS[s.to.getDay()]} ${s.to.getDate()}</i></button>`;
      if (s.k === 'week') return `<button class="pnode week" type="button" data-stop="${i}" style="${st}" aria-label="${pName(s.pi)} starts, ${fmt(s.from)}"><span class="wk"><b data-wk-n="${s.pi}"></b><i>${pName(s.pi)}</i></span></button>`;
      if (s.k === 'deadline') return `<button class="pnode milestone" type="button" data-stop="${i}" style="${st}" aria-label="Deadline, ${fmt(s.to)}"><span class="medal">${STAR(22)}</span></button>`;
      return `<button class="pnode goal" type="button" data-stop="${i}" style="${st}" aria-label="Finish line"><span class="gl" data-gl="${blue ? 'trophy-blue' : 'trophy'}" style="display:block"></span></button>`;
    }).join('') + (VERT && pos[1] ? `<button class="pdl${B(active).started ? ' in' : ''}" type="button" data-dl style="left:${((pos[0].x + pos[1].x) / 2).toFixed(1)}%;top:${((pos[0].y + pos[1].y) / 2).toFixed(0)}px" aria-label="Next steps: read this before you start"><span class="dls"><i class="dl-i" aria-hidden="true">i</i>Next steps</span></button>` : '');
    // each week is its own clean slate: a slightly different tint, and a line where the new one begins
    let bands = '';
    if (VERT) {
      const ws = STOPS.map((s, i) => (s.k === 'week' ? i : -1)).filter(i => i >= 0), cuts = [0, ...ws, LAST + 1];
      for (let k = 0; k < cuts.length - 1; k++) {
        const top = cuts[k + 1] > LAST ? -900 : pos[cuts[k + 1]].y, bot = k === 0 ? H + 900 : pos[cuts[k]].y;   // the ends run on past the road, so a zoomed-out camera never finds an edge
        bands += `<span class="pband w${k % 2}" aria-hidden="true" style="top:${top}px;height:${bot - top}px"></span>`;
      }
    }
    plane.insertAdjacentHTML('afterbegin', bands + '<span class="pgrid" aria-hidden="true"></span>');
    plane.insertAdjacentHTML('beforeend', svg + nodes + '<span class="ptag" data-ptag aria-hidden="true"></span>');
    // sparks along the whole road, kept flat so they never slice through the stops
    const sp = q('.pp-plane .v3-sparks');
    if (sp) sp.innerHTML = Array.from({ length: Math.round(H / 55) }, () =>
      `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;animation-delay:${(-Math.random() * 6).toFixed(2)}s;animation-duration:${(4 + Math.random() * 4).toFixed(2)}s"></i>`).join('');
    UI.mountGL && UI.mountGL(plane);
    tag = q('[data-ptag]');
  }
  // lay the road out again when you switch commitments (or one's period changes). Answers live in the book, so nothing is lost.
  function ensure() {
    const cs = commits(), a = Math.max(0, Math.min(cs.length - 1, +map.dataset.active || 0)), c = cs[a];
    const key = `${a}:${c.per}:${KIND(c)}:${c.start || 0}:${c.dose || 1}:${(c.days || []).join('')}:${(c.on || []).join(',')}:${c.by}:${c.until}`;
    if (STOPS && key === built) return;
    built = key; active = a; ans = B(a).ans; paid = B(a).paid;
    layout(); build(); sel = homeSel();
  }

  /* ---------- What each stop means ---------- */
  function stateOf(s) {
    const S = STOPS[s];
    if (S.k !== 'day') return S.k;
    if (ans[S.d]) return ans[S.d];
    if (S.due && S.d > TODAY) return 'early';            // a "By..." goal can be done any day before it's due
    return S.d === TODAY ? 'today' : S.d < TODAY ? 'late' : 'future';
  }
  const TAG = { mark: ['Countdown', 'soft'], early: ['Open', ''], pace: ['Pace check', 'soft'], start: ['Done', 'green-tag'], week: ['New week', 'soft'], deadline: ['Deadline', 'gold-tag'], finish: ['Finish line', 'gold-tag'],
    today: ['Today', ''], late: ['Not logged', 'soft'], future: ['Coming up', 'soft'], yes: ['Yes', 'green-tag'], no: ['No', 'soft'] };
  const wkState = pi => (yesIn(pi) >= target(pi) ? 'hit' : lostIn(pi) ? 'lost' : '');
  const tagWord = (s, st) => (st === 'week' || st === 'deadline' ? ({ hit: 'Hit', lost: 'Missed' }[wkState(STOPS[s].pi)] || (st === 'week' ? `New ${unit()}` : TAG[st][0])) : STOPS[s].k === 'day' && st === 'future' ? dayName(STOPS[s]) : STOPS[s].due && st === 'today' ? 'Due today' : TAG[st][0]);
  const tagCls = (s, st) => (st === 'week' || st === 'deadline' ? ({ hit: 'green-tag', lost: 'soft' }[wkState(STOPS[s].pi)] || TAG[st][1]) : TAG[st][1]);
  const MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ordn = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  const longD = d => { const x = dateOf(d); return `${DAYS[x.getDay()]} ${MON[x.getMonth()]} ${x.getDate()}`; };
  function title(s) {
    const S = STOPS[s];
    if (S.k === 'start') return 'Commitment set';
    if (S.k === 'day') return KIND(C()) === 'times' ? longD(S.d) : S.due ? `Due ${fmt(dateOf(S.d))}` : KIND(C()) === 'on' && nameOf(C(), S.d) ? `${nameOf(C(), S.d)} · ${md(dateOf(S.d))}` : fmt(dateOf(S.d));
    if (S.k === 'mark') return togo(S);
    if (S.k === 'week') return pName(S.pi);
    if (S.k === 'pace') return 'Pace check';
    if (S.k === 'deadline') return fmt(S.to);
    return endDate ? `Ends ${endDate}` : 'Your finish line';
  }
  function sub(s, st) {
    const S = STOPS[s];
    if (st === 'start') return fmt(dateOf(S0));
    if (st === 'mark') return `${fmt(dateOf(S.d))} · due ${md(dateOf(S.due))}`;
    if (st === 'early') return `${ask(dateOf(S.d), S.d)} ${S.d - TODAY === 1 ? 'Due tomorrow' : `${S.d - TODAY} days left`}.`;
    if (!reach(s)) return S.k === 'finish' ? 'Opens after your last deadline' : '';
    if (st === 'week' || st === 'deadline') return `${md(S.from)} – ${md(S.to)}`;
    if (st === 'pace') { const pc = paceOf(S); return `${pc.y} of ${pc.exp} by ${md(S.to)}`; }
    if (st === 'finish') return '';
    if (st === 'yes' || st === 'no') return '';
    if (askShort(S)) return '';
    return ask(dateOf(S.d), S.d);
  }
  // an optional day: the goal doesn't need it yet (X times a week/month/..., or before a due date). Never "on a date", never every day.
  // yellow "Not yet" while there's room to spare; red "No" once a miss would make the goal unreachable.
  const optDay = (j, d) => {
    const i = pinfo(j, d); if (!i || i.kind === 'on' || i.kind === 'every') return false;
    if (i.kind === 'by') return d < i.to;
    if (i.per === 'day') return false;
    return i.target - i.yes < i.left;
  };
  let nyTold = false;
  function nyTip() {
    if (nyTold) return; nyTold = true;
    whenIdle(() => {
      const m = document.createElement('div');
      m.className = 'ny-tip'; m.setAttribute('role', 'status');
      m.innerHTML = `<span class="eod-ico ny" aria-hidden="true">${RING(22)}</span><div><b>Yellow is optional</b><p>Tapping yellow O’s is optional but encouraged. You still have time to complete your commitment. This just keeps it top of mind for you every day to help you succeed</p></div><button type="button" data-ny-ok aria-label="Got it">Got it</button>`;
      scr.appendChild(m);
      const close = () => { clearTimeout(tt); m.classList.add('out'); setTimeout(() => m.remove(), 350); };
      const tt = setTimeout(close, 14000);
      m.querySelector('[data-ny-ok]').addEventListener('click', close);
    });
  }
  const round = (S, st) => S.k === 'day' && (st === 'today' || st === 'late') && doseOf(active) <= 1 && !(per === 'week' && KIND(C()) === 'times' && lostIn(S.pi));
  const qtext = S => { const t = ask(dateOf(S.d), S.d); return KIND(C()) !== 'on' && S.d === TODAY ? t.replace(/ on [^ ?]+\?$/, ' today?') : t; };
  function actions(s, st) {
    const S = STOPS[s];
    if (!reach(s)) return `<span class="pp-lock">${LOCK(14)} Opens in <b data-pp-timer="${opensDay(s)}">${left(msTo(opensDay(s)), true)}</b></span><button class="act wide ghost" type="button" data-pp="today"><span class="face">Back to today</span></button>`;
    if (st === 'start') {
      return `<div class="pp-row"><button class="act wide ghost" type="button" data-pp="pledge"><span class="face">Change pledge</span></button>
        <button class="act wide" type="button" data-pp="today"><span class="face">Go to today ${CHEV}</span></button></div>`;
    }
    if (st === 'week' || st === 'pace' || st === 'deadline' || st === 'mark') return '';
    // before the due date there's nothing to say no to yet: done is the only answer
    if (st === 'early') return `<div class="pp-row"><button class="act" type="button" data-pp="yes"><span class="face">${CHK(18)} It's done</span></button></div>`;
    if (st === 'finish') return `<label class="act wide ghost pp-date"><span class="face">${endDate ? 'Change end date' : 'Set an end date'}</span><input type="date" data-pp-end min="2026-12-16" max="2027-12-31" aria-label="Pick an end date"></label>
      <button class="act wide" type="button" data-pp="ready"><span class="face">${CHK(18)} I'm ready</span></button>`;
    if (st === 'yes' || st === 'no') {
      const lost = st === 'no' && lostIn(S.pi);
      return `${doseOf(active) > 1 ? doseStrip(active, S.d) : ''}<div class="pp-done"><span class="pill ${st === 'yes' ? 'met' : 'skip'}">${st === 'yes' ? CHK(12) + ' Yes' : RING(11) + ' No'}</span><button class="undo" type="button" data-pp="undo">Change</button></div>`;
    }
    if (askShort(S)) {
      const [a, b] = shortSpan(), L = b - a + 1; shortPick = Math.max(1, Math.min(L, shortPick || Math.min(times(), L)));
      return `<div class="pp-short"><p class="pp-sh-t"><b>Short first week</b><span>${DAYS[dateOf(a).getDay()]}–${DAYS[dateOf(b).getDay()]} · how many days?</span></p>
        <div class="pp-sh-row"><button class="pp-sn" type="button" data-pp-sn="-1" aria-label="One fewer"${shortPick <= 1 ? ' disabled' : ''}>−</button><b class="pp-sh-n" aria-live="polite">${shortPick}</b><button class="pp-sn" type="button" data-pp-sn="1" aria-label="One more"${shortPick >= L ? ' disabled' : ''}>+</button></div>
        <button class="act wide" type="button" data-pp="short"><span class="face">Set</span></button>
        <p class="pp-sh-h">Then ${times()} a week from Monday</p></div>`;
    }
    const day = DAYS[dateOf(S.d).getDay()];
    // a period that can't make its number anymore says so, and what each day still logged is worth
    const lostN = per === 'week' && KIND(C()) === 'times' && lostIn(S.pi) ? `<p class="pp-note pp-lostn">Out of reach this ${unit()}. Each one still saves ${money()}</p>` : '';
    if (doseOf(active) > 1) {
      const L = slotsOf(active, S.d), w = slots(doseOf(active))[L.length];
      return `${lostN}${doseStrip(active, S.d)}
        <div class="pp-row"><button class="act x" type="button" data-pp="slot-no" aria-label="${w}: missed it"><span class="face">${XX(16)} Missed</span></button>
        <button class="act" type="button" data-pp="slot-yes" aria-label="${w}: done"><span class="face">${CHK(18)} ${w} done</span></button></div>
        ${L.length ? '<button class="undo pp-slot-undo" type="button" data-pp="slot-undo">Undo last</button>' : ''}`;
    }
    const opt = optDay(active, S.d);
    const nyd = paid.has('ny:' + TODAY);
    if (round(S, st)) return `<button class="act x r rd hot ${noFatal(S) ? 'fatal' : 'warn'}" type="button" data-pp="no" aria-label="No, not on ${day}"><span class="face">${RING(22)}</span><em class="cap">No</em></button>` +
      `<button class="act r" type="button" data-pp="yes" aria-label="Yes, on ${day}"><span class="face">${CHK(30)}</span><em class="cap">Yes</em></button>`;
    const yn = `<button class="act x rd${opt ? '' : ' hot'} ${noFatal(S) ? 'fatal' : 'warn'}" type="button" data-pp="no" aria-label="No, not on ${day}"><span class="face">${RING(16)} No</span></button>
      <button class="act" type="button" data-pp="yes" aria-label="Yes, on ${day}"><span class="face">${CHK(18)} Yes</span></button>`;
    return lostN ? `${lostN}<div class="pp-row">${yn}</div>` : yn;
  }
  // the day's time slots in a row: done, missed, the one that's next, and (after a miss) the ones that no longer matter
  function doseStrip(j, d) {
    const D = doseOf(j), L = slotsOf(j, d), nm = slots(D), over = !!B(j).ans[d], nx = over ? -1 : L.length;
    return `<div class="pp-dose" role="list" aria-label="${L.filter(x => x === 'yes').length} of ${D} done">${nm.map((w, i) => {
      const k = L[i] === 'yes' ? ' on' : L[i] === 'no' ? ' miss' : over ? ' moot' : i === nx ? ' next' : '';
      return `${i ? `<span class="pd-l${L[i - 1] === 'yes' && L[i] === 'yes' ? ' on' : ''}" aria-hidden="true"></span>` : ''}<span class="pd${k}" role="listitem" aria-label="${w}: ${L[i] === 'yes' ? 'done' : L[i] === 'no' ? 'missed' : 'open'}"><b>${L[i] === 'yes' ? CHK(13) : L[i] === 'no' ? RING(12) : over ? '–' : i + 1}</b><i>${w}</i></span>`;
    }).join('')}</div>`;
  }
  // when the day's check-ins are all in: a message in the middle of the screen
  let eodDay = -1, eodT = 0;
  function eodModal() {
    if (B(active).finished || q('.fin-sheet')) { scr.__eodDue = false; return; }
    if (q('.eod') || document.querySelector('.kin-sheet')) { setTimeout(eodModal, 1200); return; }   // after the honesty unlock, if it's up               // one at a time
    const no = commits().some((c, j) => B(j).ans[TODAY] === 'no' && !B(j).paid.has('nn:' + TODAY)), m = document.createElement('div');
    m.className = 'eod'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'That’s it for today');
    m.innerHTML = `<div class="eod-card"><span class="eod-ico" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/></svg></span>
      <h3>That’s it for today</h3><p>${no ? 'Thank you for being honest. Come back tomorrow, or add another commitment' : 'Come back tomorrow, or add another commitment. You’re doing beautifully'}</p>
      <button class="btn" type="button" data-eod-ok><span class="face">Got it</span></button></div>`;
    scr.appendChild(m); scr.__eodDue = false;                              // the card itself now holds the level-up back
    const close = () => { m.classList.add('out'); setTimeout(() => m.remove(), 350); };
    m.querySelector('[data-eod-ok]').addEventListener('click', close);
  }
  ['path:log', 'path:miss'].forEach(ev => scr.addEventListener(ev, () => {
    // "That's it for today" comes first: the level-up and the week's celebration wait for it to be closed
    const due = () => !!map.closest('.mc-drop') && allIn(TODAY) && eodDay !== TODAY;
    if (due()) scr.__eodDue = true;
    clearTimeout(eodT); eodT = setTimeout(() => { if (due()) { eodDay = TODAY; eodModal(); } else scr.__eodDue = false; }, 900);
  }));
  const PLUS = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
  const LOCK = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
  const CHEV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const short = s => {
    const S = STOPS[s];
    if (!reach(s)) return 'opens in ' + left(msTo(opensDay(s)));
    if (S.k === 'start') return md(dateOf(S0));
    if (S.k === 'day') return md(dateOf(S.d));
    if (S.k === 'mark') return togo(S, 1) + ' left';
    if (S.k === 'week') return `${yesIn(S.pi)}/${target(S.pi)}`;
    if (S.k === 'pace') { const pc = paceOf(S); return `${pc.y}/${pc.exp}`; }
    if (S.k === 'deadline') return md(S.to);
    return endDate ? endDate.replace(/^\w+, /, '') : 'Finish';
  };
  const resolved = i => { const S = STOPS[i]; return S.k === 'start' || S.k === 'mark' || (S.k === 'day' ? !!ans[S.d] : S.k === 'pace' ? daysIn(S.pi).every(d => d > S.end || ans[d]) : (S.k === 'week' || S.k === 'deadline') && (daysIn(S.pi).every(d => ans[d]) || S.end < TODAY)); };

  // every commitment card keeps a live count for its current period
  function paintCards() {
    commits().forEach((c, j) => {
      const i = pinfo(j, Math.max(TODAY, c.start || 0)); if (!i) return;
      qa(`[data-c-done="${j}"]`).forEach(e => { e.textContent = `${i.yes}/${i.target}`; });
      qa(`[data-c-ring="${j}"]`).forEach(e => e.setAttribute('stroke-dasharray', `${Math.min(1, i.yes / Math.max(1, i.target)) * 100} 100`));
    });
  }
  // the question pill: its own layer over the map, placed beside the day on whichever side has room, never on the road
  const askEl = document.createElement('div'); askEl.className = 'pp-ask'; askEl.hidden = true; askEl.setAttribute('role', 'group'); map.appendChild(askEl); if (POD) { map.appendChild(podBack); map.appendChild(podNav); }
  let askNode = null, askT = 0;
  function placeAsk() {
    if (askEl.hidden || !askNode || !askNode.isConnected) return;
    const coin = askNode.querySelector('.coin3d') || askNode, m = map.getBoundingClientRect(), k = m.width / (map.offsetWidth || 1) || 1, r = coin.getBoundingClientRect();
    const cx = (r.left + r.width / 2 - m.left) / k, cy = (r.top + r.height / 2 - m.top) / k, gap = r.width / 2 / k + 14, W = map.clientWidth, pad = 8;
    const qq = askEl.querySelector('.pt-q'); if (qq) qq.style.width = '';
    if (askEl.classList.contains('pod')) {
      askEl.classList.remove('l', 'r'); const ph = r.height / 2 / k;
      // placed where the day will land once the camera settles, so the card never chases it mid-flight
      const Hm = map.clientHeight, R0 = 23 * (POD === 'zoom' ? 1.6 : 1.25);
      if (POD === 'zoom') { const w2 = Math.min(W - 32, 300); askEl.style.width = w2 + 'px'; askEl.style.left = (W - w2) / 2 + 'px'; askEl.style.top = (Hm * .3 + R0 + 30) + 'px'; }
      else { const l2 = W * .2 + R0 + 18, w2 = Math.max(150, W - 12 - l2); askEl.style.width = w2 + 'px'; askEl.style.left = (W - 12 - w2) + 'px'; askEl.style.top = Math.max(52, Math.min(Hm - askEl.offsetHeight - 8, Hm * .48 - askEl.offsetHeight / 2)) + 'px'; }
      askEl.style.visibility = ''; if (map.scrollLeft || map.scrollTop) { map.scrollLeft = 0; map.scrollTop = 0; } return;
    }
    askEl.style.width = '';
    let w = askEl.offsetWidth;
    const fits = side => (side === 'l' ? cx - gap - w >= pad : cx + gap + w <= W - pad);
    let side = cx > W / 2 ? 'l' : 'r';
    if (!fits(side)) side = side === 'l' ? 'r' : 'l';
    if (!fits(side)) { side = cx > W / 2 ? 'l' : 'r'; const room = side === 'l' ? cx - gap - pad : W - pad - cx - gap; if (qq) { qq.style.width = Math.max(96, qq.offsetWidth - (w - room)) + 'px'; w = askEl.offsetWidth; } }
    let left = side === 'l' ? cx - gap - w : cx + gap; left = Math.max(pad, Math.min(W - pad - w, left));
    askEl.classList.toggle('l', side === 'l'); askEl.classList.toggle('r', side === 'r');
    askEl.style.left = left + 'px'; askEl.style.top = (cy - askEl.offsetHeight / 2) + 'px';
    askEl.style.visibility = cy < -20 || cy > map.clientHeight + 20 ? 'hidden' : '';
  }
  // follow the day while the camera glides to it
  function followAsk() { const t0 = performance.now(), id = ++askT; const f = () => { if (id !== askT) return; placeAsk(); if (performance.now() - t0 < 1000) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  window.addEventListener('resize', placeAsk);
  const podDay = d => { const x = dateOf(d); return (d === TODAY ? 'Today · ' : '') + `${(POD === 'side' ? DAYS : LONG)[x.getDay()]}, ${md(x)}`; };
  // the question types itself out, then the buttons rise
  function typeAsk() {
    const qe = askEl.querySelector('.pt-q'), bt = askEl.querySelector('.pt-b'); if (!qe) { bt && bt.classList.add('in'); return; }
    const txt = qe.textContent; if (UI.reduce) { bt && bt.classList.add('in'); return; }
    qe.textContent = ''; qe.classList.add('typing'); let i = 0; const id = ++typeT;
    const step = () => { if (id !== typeT || !qe.isConnected) return; i++; qe.textContent = txt.slice(0, i); if (i < txt.length) setTimeout(step, 26 + (/[ ,?]/.test(txt[i - 1]) ? 40 : 0)); else { qe.classList.remove('typing'); bt && bt.classList.add('in'); } };
    setTimeout(step, 380);
  }
  scr.addEventListener('path:refresh', () => { try { render(false); } catch (e) {} });   // the end date moved on the card: redraw the road to it
  function render(moved) { { const c0 = commits()[0]; scr.classList.toggle('fab-live', !!(c0 && B(0).ans && B(0).ans[c0.start || 0])); }
    { const dl = q('[data-dl]'); if (dl) dl.classList.toggle('in', !!B(active).started); }
    ensure();
    const mx = maxSel();
    qa('[data-stop]').forEach(b => {
      const s = +b.dataset.stop, S = STOPS[s], st = stateOf(s), open = reach(s);
      if (S.k === 'day') {
        b.classList.remove('today', 'late', 'future', 'yes', 'no', 'early'); b.classList.add(st);
        b.classList.toggle('lost', st === 'no' && lostIn(S.pi));
        const face = b.querySelector('.coin3d'), want = st === 'yes' || st === 'no' ? st : S.due ? 'due' : 'date';
        if (face.dataset.face !== want) {
          face.dataset.face = want;
          face.innerHTML = st === 'yes' ? CHK(18) : st === 'no' ? RING(15) : S.due ? FLAG(17) : `<b>${coinN(S.d)}</b>`;
        }
      } else b.classList.toggle('future', !open);
      if (S.k === 'start') {
        const on = !!B(active).started, ic = b.querySelector('.ps-i');
        b.classList.toggle('done', on);
        if (ic && ic.dataset.on !== String(on)) { ic.dataset.on = on; ic.innerHTML = on ? CHK(15) : FLAG(15); }
      }
      // the days ahead can be looked at (with a countdown), not logged
      if (!b.dataset.label) b.dataset.label = b.getAttribute('aria-label') || '';
      b.setAttribute('aria-label', b.dataset.label + (open ? '' : ' (not open yet)'));
      if (S.k === 'week' || S.k === 'deadline') b.classList.toggle('hit', yesIn(S.pi) >= target(S.pi));
      if (S.k === 'pace') { const pc = paceOf(S); b.classList.toggle('hit', pc.y >= pc.exp); const n = b.querySelector('[data-pace-n]'); if (n) n.textContent = `${pc.y}/${pc.exp}`; }
      if (S.k === 'day' && doseOf(active) > 1) {
        const L = slotsOf(active, S.d), n = L.filter(x => x === 'yes').length;
        b.querySelectorAll('.dose circle').forEach((c, i) => { c.classList.toggle('on', L[i] === 'yes'); c.classList.toggle('miss', L[i] === 'no'); });
        b.classList.toggle('part', n > 0 && !ans[S.d]);
      }
      b.classList.toggle('sel', s === sel);
      b.setAttribute('aria-pressed', String(s === sel));
    });
    qa('[data-wk-n]').forEach(e => { e.textContent = `${yesIn(+e.dataset.wkN)}/${target(+e.dataset.wkN)}`; });
    // each stretch of road takes the colour of the stop it leaves: green once that stop is done, grey after an honest no,
    // red only once the whole period is lost, neon for what's still ahead
    // the road you've travelled turns a calm dark blue (green checks and quiet rings sit on it); what's ahead stays neon.
    // A new week's stretch starts fresh until its first day is in.
    qa('[data-seg]').forEach(p => {
      const i = +p.dataset.seg, F = STOPS[i - 1], T = STOPS[i];
      let k = 'todo';
      if (F.k === 'start') { if (B(active).started) k = 'done'; }
      else if (F.k === 'day') { if (ans[F.d]) k = 'done'; }
      else if (F.k === 'week') { if (T && T.k === 'day' && ans[T.d]) k = 'done'; }
      else if (F.k === 'deadline' || F.k === 'pace') { if (reach(i - 1) && resolved(i - 1)) k = 'done'; }
      else if (F.k === 'mark') { if (ans[F.due] || (T.k === 'mark' && T.d <= TODAY)) k = 'done'; }
      // a "By..." road is travelled week by week: a countdown stop ahead isn't reached until its date (or until it's done)
      if (T && T.k === 'mark' && T.d > TODAY && !ans[T.due]) k = F.k === 'start' || F.d <= TODAY ? 'todo' : 'todo later';
      if (k === 'todo' && !reach(i)) k = 'todo later';
      if (i === 1 && cap1 != null) k = 'todo';
      if (p.dataset.k !== k) { p.dataset.k = k; p.setAttribute('class', 'seg ' + k); }
    });
    capPaint();
    // the counter adapts to the goal: this week / this month for the period you're looking at, the whole year for a yearly goal
    const pi = periodOf(sel), y = per === 'year' ? yesAll() : yesIn(pi), of = per === 'year' ? times() : target(pi);
    qa('[data-wk-done]').forEach(e => { e.textContent = `${y}/${of}`; });
    qa('[data-wk-ring]').forEach(c => c.setAttribute('stroke-dasharray', `${Math.min(1, y / Math.max(1, of)) * 100} 100`));
    paintCards();

    const sl = q('[data-start-l]'); if (sl) sl.textContent = B(active).started ? 'Commitment set' : 'Get started';
    const node = q(`[data-stop="${sel}"]`), st = stateOf(sel);
    // the label sits beside its stop, on the open side of the road, so it never covers the next one
    // above the stop, clear of its neighbours on either side
    const topY = VERT ? pos[sel].y : Math.min(...[sel - 1, sel, sel + 1].filter(i => pos[i]).map(i => pos[i].y));
    tag.style.left = node.style.left; tag.style.top = topY + 'px';
    if (VERT) { const left = pos[sel].x > 50; tag.classList.toggle('l', left); tag.classList.toggle('r', !left); tag.classList.remove('up', 'dn'); }
    else { tag.classList.add('up'); tag.classList.remove('dn', 'l', 'r'); }
    tag.style.setProperty('--g', Math.round((node.offsetWidth || 46) / 2 + 12) + 'px');
    const rq = round(STOPS[sel], st), dn = STOPS[sel].k === 'day' && (st === 'yes' || st === 'no') && doseOf(active) <= 1 && per !== 'year' || false;
    // the question floats over the map itself (not on the tilted road), beside the day, so every tap lands
    // in the pod versions the map stays clean: the question only appears once a day is tapped and the camera is in
    const podWait = POD && !podOn;
    tag.classList.toggle('hid-ask', rq || dn || !!POD);
    if ((rq || dn) && !podWait) {
      const nm = (rq ? qtext(STOPS[sel]) : ask(dateOf(STOPS[sel].d), STOPS[sel].d)).replace(/ (on [^ ?]+|today)\?$/, '?');
      const k2 = [sel, st, nm, active].join('|');
      const pk = POD && podOn ? 'pod' : '';
      if (askEl.dataset.k !== k2 + pk) {
        askEl.dataset.k = k2 + pk;
        const full = pk ? ask(dateOf(STOPS[sel].d), STOPS[sel].d).replace(/ on ([A-Z][a-z]+)\?$/, (m0, d0) => STOPS[sel].d === TODAY ? ' today?' : ` on ${d0}?`) : nm;
        askEl.innerHTML = `${pk ? `<span class="pod-d">${podDay(STOPS[sel].d)}</span>` : ''}${dn ? '' : `<span class="pt-q">${full}</span>`}<span class="pt-b">${actions(sel, st)}</span>`;
        if (pk) typeAsk();
      }
      askEl.hidden = false; askNode = node; followAsk();
    } else if (POD && podOn && STOPS[sel].k === 'day' && STOPS[sel].d > TODAY) {
      // zoomed into a day ahead: no question yet, just when it opens
      const d = STOPS[sel].d, n = d - TODAY, k2 = 'fut|' + sel + '|' + TODAY;
      if (askEl.dataset.k !== k2) { askEl.dataset.k = k2; askEl.innerHTML = `<span class="pod-d">${podDay(d)}</span><span class="pt-q">${n === 1 ? 'Opens tomorrow' : `Opens in ${n} days`}</span>`; typeAsk(); }
      askEl.hidden = false; askNode = node; followAsk();
    } else { askEl.hidden = true; askEl.dataset.k = ''; tag.textContent = tagWord(sel, st) + ' · ' + short(sel); }
    if (moved) { tag.classList.remove('pop'); void tag.offsetWidth; tag.classList.add('pop'); }
    const tg = q('[data-sel-tag]'), lostSel = STOPS[sel].k === 'day' && st !== 'yes' && st !== 'future' && per !== 'year' && lostIn(STOPS[sel].pi);
    tg.className = 'tag ' + tagCls(sel, st); tg.textContent = tagWord(sel, st);
    tg.hidden = st === 'yes' || st === 'no';   // the answer button below already says it
    q('.pp-panel').classList.toggle('q', rq); q('.pp-panel').classList.toggle('tg', rq || dn);
    q('[data-sel-title]').textContent = rq ? qtext(STOPS[sel]) : title(sel);
    const sb = sub(sel, st), se = q('[data-sel-sub]'); se.textContent = sb; se.hidden = !sb;
    if (rq) { const n = new Date(), h = (new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 36e5, t = STOPS[sel].d === TODAY ? (h >= 2 ? `You have about ${Math.floor(h)} hours left today.` : h >= 1 ? 'You have about an hour left today.' : 'Less than an hour left today.') : ''; se.textContent = t; se.hidden = !t; }
    q('[data-sel-actions]').innerHTML = actions(sel, st);
    q('[data-sel-actions]').classList.toggle('col', st === 'start' || st === 'early' || !reach(sel) || ((st === 'today' || st === 'late') && (doseOf(active) > 1 || lostSel || askShort(STOPS[sel]))));
    q('[data-sel-actions]').classList.toggle('done', st === 'yes' || st === 'no');
    renderAlso(st);
    if (foc) requestAnimationFrame(placeFocus);
    q('[data-sel="-1"]').disabled = sel <= 0;
    const nx = q('[data-sel="1"]'); nx.disabled = sel >= mx;
    nx.setAttribute('aria-label', sel >= mx && sel < LAST ? 'Next stop (not open yet)' : 'Next stop');
    tick();
    syncMan(false);
    if (moved) reveal();
    // the board pivots around the selected stop and glides so that stop sits in the map's sweet spot
    const pod = POD && podOn && !askEl.hidden && STOPS[sel].k === 'day';
    map.classList.toggle('pod', !!pod); askEl.classList.toggle('pod', !!pod);
    if (sel !== panSel || pod) { panY = 0; panSel = sel; map.classList.remove('panning'); }
    if (VERT && camHold) { /* the opening preview is flying the camera */ }
    else if (VERT) {
      // before you commit, the camera sits close on the Commitment set button
      const g0 = gateView(), intro0 = !pod && !introActive && !B(active).started && g0 && g0.classList.contains('pp-intro'), fs = intro0 ? 0 : sel;
      const mh = map.clientHeight || 316, mw = map.clientWidth || 366, py = pos[fs].y, px = pos[fs].x / 100 * mw, z = pod ? (POD === 'zoom' ? 1.6 : 1.25) : intro0 ? 1.75 : 1.1;
      plane.style.setProperty('--oy', py + 'px'); plane.style.setProperty('--cam', (mh * (pod ? (POD === 'zoom' ? .3 : .48) : intro0 ? .52 : .6) - py + panY).toFixed(1) + 'px');
      plane.style.setProperty('--z', z); const sx = mw / 2 + (px - mw / 2) * z;    // where the day lands across, once scaled about the middle
      plane.style.setProperty('--camx', (pod ? (POD === 'zoom' ? mw / 2 - sx : mw * .2 - sx) : intro0 ? mw / 2 - sx : 0).toFixed(1) + 'px');
      if (pod) placeAsk();
    }
    else { const mw = map.clientWidth || 366, pxs = pos[sel].x; plane.style.setProperty('--oy', pxs + 'px'); plane.style.setProperty('--cam', (mw * .45 - pxs).toFixed(1) + 'px'); }
  }
  // the thing to do is always on screen: if the panel's buttons sit under the tab bar, the view slides up just enough
  function reveal(later) {
    setTimeout(() => {
      const view = map.closest('.content'), acts = q('[data-sel-actions]'); if (!view || !acts || !view.clientHeight) return;
      const v = view.getBoundingClientRect(), a = (q('.pp-eod') || acts).getBoundingClientRect(), k = v.height / view.clientHeight || 1;
      const over = a.bottom - (v.bottom - 126 * k);
      if (over > 4) view.scrollBy({ top: over / k, behavior: UI.reduce ? 'auto' : 'smooth' });
    }, UI.reduce ? 0 : later || 60);
  }
  /* Tap today and the screen dims around the card below: Yes or No is the one thing left to do. A tap on the dark lets go. */
  let foc = null;
  function placeFocus() {
    if (!foc) return;
    const o = scr.getBoundingClientRect(), k = o.width / scr.offsetWidth || 1, r = foc.panel.getBoundingClientRect(), W = scr.offsetWidth, H = scr.offsetHeight;
    const x = (r.left - o.left) / k - 6, y = (r.top - o.top) / k - 6, w = r.width / k + 12, h = r.height / k + 12, R = 26;
    const hole = `M${x + R} ${y}H${x + w - R}A${R} ${R} 0 0 1 ${x + w} ${y + R}V${y + h - R}A${R} ${R} 0 0 1 ${x + w - R} ${y + h}H${x + R}A${R} ${R} 0 0 1 ${x} ${y + h - R}V${y + R}A${R} ${R} 0 0 1 ${x + R} ${y}Z`;
    foc.dim.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z${hole}")`;
    Object.assign(foc.ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  }
  function focusPanel() {
    if (!window.__dimPanel) { reveal(0); const y0 = q('[data-pp="yes"]') || q('[data-pp="one"]') || q('[data-pp="slot-yes"]'); y0 && y0.focus({ preventScroll: true }); return; }
    const panel = q('.pp-panel'), view = map.closest('.content'); if (!panel) return;
    if (!foc) {
      const mk = c => { const e = document.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); scr.appendChild(e); return e; };
      foc = { dim: mk('pp-focus'), ring: mk('pp-focus-ring'), panel, view };
      foc.dim.addEventListener('click', e => { e.stopPropagation(); unfocus(); });
      view && view.addEventListener('scroll', placeFocus, { passive: true }); window.addEventListener('resize', placeFocus);
    }
    placeFocus();
    const y = q('[data-pp="yes"]') || q('[data-pp="one"]') || q('[data-pp="slot-yes"]'); y && y.focus({ preventScroll: true });
  }
  function unfocus() {
    if (!foc) return;
    const f = foc; foc = null;
    f.view && f.view.removeEventListener('scroll', placeFocus); window.removeEventListener('resize', placeFocus);
    [f.dim, f.ring].forEach(e => { e.classList.add('out'); setTimeout(() => e.remove(), UI.reduce ? 0 : 260); });
  }
  scr.__pathUnfocus = unfocus;
  const others = d => commits().map((c, j) => ({ c, j })).filter(o => o.j !== active && (o.c.start || 0) <= d && isOn(o.c, d));
  const initial = g => (g.replace(/^(under|over|max|no)\s+/i, '').replace(/^[\d,]+\s*/, '').trim() || g).slice(0, 1).toUpperCase();
  function renderAlso(st) {
    const S = STOPS[sel], list = S.k === 'day' ? others(S.d) : [];
    let box = q('[data-pp-also]');
    if (!list.length) { if (box) box.hidden = true; return; }
    if (!box) { box = document.createElement('div'); box.className = 'pp-also'; box.dataset.ppAlso = ''; q('[data-sel-actions]').after(box); }
    const open = S.k === 'day' && st !== 'future' && S.d <= TODAY;      // a due date ahead: the others can't be logged for it yet
    box.hidden = !open;
    if (!open) return;
    const d = dateOf(S.d), done = list.filter(o => B(o.j).ans[S.d]).length;
    box.innerHTML = `<div class="pa-h"><span>Also on ${DAYS[d.getDay()]}, ${md(d)}</span><b>${done}/${list.length}</b></div>` + list.map(({ c, j }) => {
      const a = B(j).ans[S.d], g = esc(c.goal), D = doseOf(j);
      const right = !a && D > 1 ? `<span class="pa-c">${cntOf(j, S.d)}/${D}</span><button class="pa-b x" type="button" data-also="${j}" data-also-a="no" aria-label="${g}: no">${XX(13)}</button><button class="pa-b" type="button" data-also="${j}" data-also-a="one" aria-label="${g}: log one">${PLUS(15)}</button>` : a ? `<button class="pa-state ${a}" type="button" data-also-undo="${j}" aria-label="${g}: ${a === 'yes' ? 'done' : 'missed'}. Tap to change.">${a === 'yes' ? CHK(13) + ' Done' : RING(11) + ' Missed'}</button>`
        : `<button class="pa-b x" type="button" data-also="${j}" data-also-a="no" aria-label="${g}: no">${XX(13)}</button><button class="pa-b" type="button" data-also="${j}" data-also-a="yes" aria-label="${g}: yes">${CHK(15)}</button>`;
      return `<div class="pa-row${a ? ' ' + a : ''}"><span class="pa-ico">${esc(initial(c.goal))}</span><span class="pa-n">${g}</span>${right}</div>`;
    }).join('');
  }
  /* A period settles once every one of its days is in, or once it has ended. Short of its number, the pledge is released
     once per miss: 3 a week, done once, is 2 misses. Nothing is due before then, and an honest no on its own costs nothing. */
  // a miss is charged the moment it's certain: as soon as what's left of the period can't cover the number anymore
  // (each no after that is one more), and whatever is still short when the period ends
  function settle(j, d) {
    const c = commits()[j], i = pinfo(j, d); if (!c || !i || (c.start || 0) > d) return;
    const bk = B(j), ended = i.to < TODAY, certain = Math.max(0, i.target - i.yes - (ended ? 0 : i.left));
    bk.chg = bk.chg || {}; const done = bk.chg[i.pi] || 0;
    if (ended) bk.settled.add(i.pi);
    if (certain <= done) return;
    bk.chg[i.pi] = certain;
    const pledge = c.pledge != null ? c.pledge : +scr.dataset.money || 5, missed = certain - done;
    scr.dispatchEvent(new CustomEvent('path:miss', { detail: Object.assign({}, i, { d, goal: c.goal, pledge, missed, total: certain, amount: pledge * missed, ended, date: fmt(dateOf(d)) }) }));
  }
  /* Honesty has its own keepsake: a small glass crystal rises off an honest no (and shines big when you keep your word on a release) */
  const GEM = `<svg class="gem" viewBox="0 0 40 46" aria-hidden="true"><path d="M10 3h20l8 12-18 28L2 15z" fill="#E6EDF7"/><path d="M10 3h20l-4 12H14z" fill="#FFFFFF"/><path d="M2 15l8-12 4 12z" fill="#D3DDEC"/><path d="M38 15l-8-12-4 12z" fill="#BCCAE0"/><path d="M2 15h12l6 28z" fill="#DAE3F1"/><path d="M14 15h12l-6 28z" fill="#F5F8FC"/><path d="M26 15h12L20 43z" fill="#A9BAD6"/><path d="M10 3h20l8 12-18 28L2 15z" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
  function honest(from) {
    if (!from || UI.reduce) return;
    const r = from.getBoundingClientRect(), o = scr.getBoundingClientRect(), k = o.width / scr.offsetWidth || 1;
    const el = document.createElement('span'); el.className = 'gem-pop'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = GEM + '<i class="gp-glint"></i>';
    el.style.left = ((r.left - o.left + r.width / 2) / k) + 'px'; el.style.top = ((r.top - o.top) / k) + 'px';
    scr.appendChild(el); setTimeout(() => el.remove(), 2000);
  }
  // log any commitment on any open day
  // one dose in (or back out). True once the day is full.
  function doseStep(j, d, dir, btn) {
    const bk = B(j), D = doseOf(j), L = slOf(j, d);
    if (dir > 0 && L.length < D) L.push('yes'); else if (dir < 0) L.pop();
    const n = L.filter(x => x === 'yes').length; bk.cnt[d] = n; bk.dp = bk.dp || new Set();
    if (dir > 0 && n < D && !bk.dp.has(`${d}:${n}`)) { bk.dp.add(`${d}:${n}`); xpOut(5, btn || map, `${slots(D)[L.length - 1]} done`); }
    return L.length >= D && n >= D;
  }
  function logAny(d, j, a, btn) {
    const c0 = commits()[j]; if (d > TODAY && !(c0 && KIND(c0) === 'by' && d === c0.by)) return false;
    const bk = B(j), key = d; bk.started = true;
    if (a === 'one' || a === 'less') { if (!doseStep(j, d, a === 'one' ? 1 : -1, btn)) { told(d, j, a, streak()); return true; } a = 'yes'; }
    if (a === 'undo') { delete bk.cnt[key]; delete bk.sl[key]; }
    if (a === 'undo') { delete bk.ans[key]; told(d, j, a, streak()); return true; }
    const was = streak();
    const optNo = false;
    bk.ans[key] = a; told(d, j, a, was);
    if (a === 'yes' && UI.burst && btn) UI.burst(btn, 14, 6);
    if (!bk.paid.has(key)) { bk.paid.add(key); xpOut(a === 'yes' ? 25 : optNo ? 1 : 10, btn || map, a === 'yes' ? commits()[j].goal : optNo ? 'Checked in' : 'Honest check-in'); if (!optNo) document.dispatchEvent(new CustomEvent('leverage:honest', { detail: { kind: a, from: btn || map } })); }
    if (optNo) nyTip();
    settle(j, d);
    return true;
  }
  function alsoAct(j, a, btn) {
    const S = STOPS[sel]; if (S.k !== 'day') return;
    if (!logAny(S.d, j, a, btn)) return;
    const list = others(S.d);
    if (a !== 'undo' && ans[S.d] && list.every(o => B(o.j).ans[S.d])) { sel = nextOpen(sel); render(true); }     // everything for this day is in: on to the next
    else render(false);
  }
  // after a day is in: the earliest open day still waiting for an answer, or stay put
  const nextOpen = from => { const i = STOPS.findIndex(s => s.k === 'day' && s.d <= TODAY && !ans[s.d]); return i >= 0 ? i : from; };
  function move(dir) { if (gateOn) return; unfocus(); const n = Math.max(0, sel + dir); if (dir > 0 && n > maxSel()) return; if (n !== sel) { sel = n; render(true); } }
  // the countdown on a stop that isn't open yet ticks every second (in the panel) and every minute (on the tag)
  function tick() {
    const el = q('[data-pp-timer]'); if (el) el.textContent = left(msTo(+el.dataset.ppTimer), true);
    if (tag && STOPS && STOPS[sel] && !reach(sel)) { const st = stateOf(sel), w = tagWord(sel, st) + ' · ' + short(sel); if (tag.textContent !== w) tag.textContent = w; }
  }
  setInterval(() => { if (scr.offsetParent !== null || scr.id === 'pscr') tick(); }, 1000);

  async function periodHit(pi, btn) {
    scr.__celPending = (scr.__celPending || 0) + 1;
    try { await periodHit0(pi, btn); } finally { setTimeout(() => { scr.__celPending--; }, 1200); }
  }
  async function periodHit0(pi, btn) {
    const r = btn.getBoundingClientRect(), origin = { getBoundingClientRect: () => r };
    const rd = Math.floor(pi / P.perRound), ps = Array.from({ length: P.perRound }, (_, i) => rd * P.perRound + i);
    const deadline = ps.every(p => yesIn(p) >= target(p));
    const h = q('.cel h4'), pl = q('.cel .pl2'), nm = q('.cel .nm'), bd = q('.cel .bd');
    const was = [h, pl, nm, bd].map(e => e && e.textContent);
    if (h) h.textContent = KIND(C()) === 'by' ? 'Done on time!' : KIND(C()) === 'on' ? `${pName(pi)}: kept!` : deadline ? 'Deadline met!' : per === 'year' ? 'On pace!' : `${pName(pi)} done!`;
    if (pl) pl.textContent = deadline ? `Your ${money()} stays yours` : `${target(pi)} of ${target(pi)} this ${unit()}`;
    if (nm) nm.textContent = C().goal || goalName();
    if (bd && !deadline) bd.textContent = `One ${per === 'year' ? 'week' : unit()} down. Keep it up all the way to your deadline.`;
    const cel = q('.cel'); if (cel) cel.dataset.toast = per === 'year' ? `${yesAll()} of ${times()} this year. Keep the pace.` : `${pName(pi)} hit: ${target(pi)} of ${target(pi)} for ${C().goal || goalName()}.`;
    for (let w = 0; w < 240 && (scr.__eodDue || q('.eod') || scr.__luBusy || (() => { const l = document.querySelector('[data-lvlup]'); return !!l && !l.hidden; })()); w++) await sleep(250);   // after "that's it for today" and the level-up
    await (scr.__fxGate ? scr.__fxGate(() => app.celebrate(origin)) : app.celebrate(origin));
    xpOut(deadline ? 120 : 60, q(`[data-stop="${sel}"]`) || btn, deadline ? 'Deadline met' : per === 'year' ? 'On pace' : `${pName(pi)} hit`);
    [h, pl, nm, bd].forEach((e, i) => { if (e) e.textContent = was[i]; });
  }
  /* A done stop sends the light on: the stretch out of it fills slowly in its colour, a bright bead riding the front,
     and the next stop flares as it lands. One forward motion, the same for Start -> Day 1 as for any day after. */
  const FILL = 1500;
  function capPaint() {
    const svg = q('svg.trail'), base = q('[data-seg="1"]'); if (!svg || !base) return;
    let o = svg.querySelector('.seg-cap');
    if (cap1 == null) { if (o) o.remove(); return; }
    if (!o) { o = document.createElementNS('http://www.w3.org/2000/svg', 'path'); o.setAttribute('class', 'seg done seg-cap'); o.setAttribute('pathLength', '100'); svg.appendChild(o); }
    o.setAttribute('d', base.getAttribute('d')); o.style.animation = 'none'; o.style.strokeDasharray = `${Math.max(.01, cap1).toFixed(2)} 200`; o.style.strokeDashoffset = '0';
  }
  const capTo = (v, ms) => new Promise(res => {
    if (UI.reduce || cap1 == null) { if (cap1 != null) cap1 = v; capPaint(); return res(); }
    const a = cap1, t0 = performance.now();
    const st = now => { if (cap1 == null) return res(); const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; cap1 = a + (v - a) * e; capPaint(); k < 1 ? requestAnimationFrame(st) : res(); };
    requestAnimationFrame(st);
  });
  function flow(i, kind) {
    const svg = q('svg.trail'), base = q(`[data-seg="${i}"]`), node = q(`[data-stop="${i}"]`);
    if (!svg || !base || UI.reduce) return Promise.resolve();
    const ns = 'http://www.w3.org/2000/svg', d = base.getAttribute('d');
    const mk = cls => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '100'); p.setAttribute('class', cls); svg.appendChild(p); return p; };
    const glow = mk('fill-glow ' + kind), head = mk('comet-head bead ' + kind);
    const o = { duration: FILL, delay: 150, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' };
    base.getAnimations().forEach(a => a.cancel());
    base.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], o);
    glow.animate([{ strokeDashoffset: 100, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: .85 }, { strokeDashoffset: 0, opacity: 0 }], o);
    return head.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: -99 }], o).finished.then(() => {
      glow.remove(); head.remove();
      if (node) { node.classList.remove('linked'); void node.offsetWidth; node.classList.add('linked'); setTimeout(() => node.classList.remove('linked'), 1200); }
    }, () => { glow.remove(); head.remove(); });
  }
  const pop = (el, cls, ms) => { if (!el || UI.reduce) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  // the first visit: you already committed, so Start ticks itself off and the road fills green out to Day 1
  const MAN = `<svg viewBox="0 0 32 46" width="30" height="43" aria-hidden="true" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="16" cy="44" rx="9" ry="2" fill="rgba(0,0,0,.35)" stroke="none"/>
      <path class="m-arm b" d="M26.5 18v10" stroke-width="2.4"/><path class="m-arm a" d="M5.5 18v10" stroke-width="2.4"/>
      <g class="m-leg b"><path d="M19.3 30v10.5h3.6" stroke-width="2.4"/></g>
      <g class="m-leg a"><path d="M12.7 30v10.5H9.2" stroke-width="2.4"/></g>
      <path d="M9 18.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V30H9z"/>
      <circle cx="16" cy="8.5" r="6.5"/></svg>`;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // the little runner lives on the road: he stands at today's stop and walks on to the next one each day
  let man = null, manAt = -1, introActive = false, manBusy = false, manDone = false;
  const manGoal = () => { if (!man) return; man.classList.add('out'); const m = man; setTimeout(() => m.remove(), 600); man = null; manDone = true; };   // he vanishes at the goal
  const manPlace = (x, y) => { man.style.left = VERT ? (x / W * 100).toFixed(2) + '%' : x + 'px'; man.style.top = y + 'px'; };
  const manAtStop = i => { if (pos[i]) { man.style.left = VERT ? pos[i].x.toFixed(2) + '%' : pos[i].x + 'px'; man.style.top = pos[i].y + 'px'; } };
  const manEnter = () => { if (!man) return; const m = man, n = q(`[data-stop="${manAt}"]`); m.classList.remove('walking', 'idle', 'cheer'); m.classList.add('into'); setTimeout(() => { m.remove(); pop(n, 'landed', 1000); }, 520); man = null; };   // he steps into the stop
  async function manWalk(from, to) {
    manBusy = true;
    man = document.createElement('div'); man.className = 'pp-man emerge'; man.innerHTML = MAN; plane.appendChild(man); manAtStop(from);   // he steps out of the stop he is in
    await sleep(450); man.classList.remove('emerge'); man.classList.add('walking');
    for (let i = from + 1; i <= to; i++) {
      const seg = q(`[data-seg="${i}"]`); if (!seg) { manAtStop(i); continue; }
      const L = seg.getTotalLength(), D = Math.min(1100, 2800 / (to - from));
      await new Promise(res => { const t0 = performance.now(), step = now => { const k = Math.min(1, (now - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, p = seg.getPointAtLength(L * e); manPlace(p.x, p.y); k < 1 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
    }
    manAt = to; manEnter(); manBusy = false;
  }
  // he is only out on the road while he travels: each day he steps out, walks to the new stop and goes in
  function syncMan(move) {
    if (introActive || manBusy || !STOPS || !B(active).started) return;
    const target = homeSel();
    if (manAt < 0) manAt = target;
    if (move && target > manAt && !UI.reduce) manWalk(manAt, target); else if (move) manAt = target;
  }
  // the road is met one step at a time: just the map; then (tap a stop) the card; then (first answer) the rest of the page
  const gateView = () => map.closest('[data-hm-drop]') || map.closest('.content');
  const land = () => {
    const v = gateView(); v.classList.remove('pp-intro', 'pp-reveal', 'pp-set'); v.classList.add('pp-gate'); v.dataset.gate = 'map';
    const n = q(`[data-stop="${sel}"]`); n && n.classList.add('nudge'); gateBar(true);
    if (n && STOPS[sel] && STOPS[sel].k === 'day') spotOn(n);
    scr.dispatchEvent(new CustomEvent('path:landed'));
  };
  /* the end of the road: he walks all the way to the trophy, it's yours, and the card turns gold */
  const lastDay = () => { let m = -1; (STOPS || []).forEach(x => { if (x.k === 'day' && x.d > m) m = x.d; }); return m; };
  const TROPHY = `<svg class="fin-cup" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="fcG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4C2"/><stop offset=".45" stop-color="#FFC93C"/><stop offset="1" stop-color="#C98500"/></linearGradient></defs>
    <path d="M30 18h60v22a30 30 0 0 1-60 0z" fill="url(#fcG)" stroke="#8A5A00" stroke-width="3"/><path d="M30 26H16a14 14 0 0 0 16 22M90 26h14a14 14 0 0 1-16 22" fill="none" stroke="#E0A100" stroke-width="7" stroke-linecap="round"/>
    <path d="M52 70h16v14H52z" fill="#E0A100"/><rect x="38" y="84" width="44" height="12" rx="4" fill="url(#fcG)" stroke="#8A5A00" stroke-width="3"/><rect x="32" y="96" width="56" height="10" rx="4" fill="#3A2A0A"/><path d="M42 24c0 14 4 24 12 30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/></svg>`;
  async function finishRun(j, at) {
    if (j !== active || B(j).finished) return; B(j).finished = true;
    while (busyUi()) await sleep(400);
    { const e = q('.eod'); if (e) e.remove(); }                          // the trophy replaces "that's it for today"
    spotOff(true); if (POD && podOn) { podOn = false; render(false); }
    camHold = false; sel = LAST; render(false);
    if (!UI.reduce) { await sleep(500); await manWalk(Math.max(0, manAt >= 0 ? manAt : at), LAST); }
    // how it went, as a share of its check-ins: 100% earns the trophy outright, 40–99% may claim it, under 40% the bubble bursts
    const A = B(j).ans, vals = Object.keys(A).map(k => A[k]).filter(Boolean), yes = vals.filter(v => v === 'yes').length;
    const pct = vals.length ? Math.round(yes / vals.length * 100) : 0;
    const tn = q(`[data-stop="${LAST}"]`); if (tn) { tn.classList.add(pct >= 40 ? 'won' : 'lost'); pop(tn, 'landed', 1300); if (pct >= 100) UI.burst && UI.burst(tn, 40, 10); }
    await sleep(UI.reduce ? 0 : 900);
    if (pct < 100) { await settleShort(j, pct); return; }
    scr.__complete && scr.__complete(j);
    // what finishing earns (XP and a level-up, the week's card, a new plant) goes first; the trophy comes last
    await sleep(1900);
    for (let w = 0; w < 400 && (scr.__luBusy || scr.__celPending > 0); w++) await sleep(300);
    const showTrophy = () => new Promise(done => {
    const c = commits()[j] || {};
    const sh = document.createElement('div'); sh.className = 'fin-sheet';
    sh.innerHTML = `<div class="fin-card" role="dialog" aria-modal="true" aria-labelledby="fin-h"><div class="fin-glow"></div>${TROPHY}<h2 id="fin-h">Commitment complete</h2>
      <p><b>${String(c.goal || 'Your goal').replace(/[&<>]/g, '')}</b> is done</p>
      <button class="btn" type="button" data-fin-ok><span class="face">Claim trophy</span></button></div>`;
    scr.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
    setTimeout(() => { const cup = sh.querySelector('.fin-cup'); UI.burst && cup && UI.burst(cup, 48, 12); }, 450);
    const close = () => { sh.classList.remove('on'); setTimeout(() => { sh.remove(); done(); }, 380); };
    sh.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('[data-fin-new]')) { close(); setTimeout(() => scr.__obAdd && scr.__obAdd(), 420); }
      else if (e.target.closest('[data-fin-hide]')) { close(); setTimeout(() => scr.__hideDone && scr.__hideDone(j), 300); }
      else if (e.target.closest('[data-fin-ok]')) { window.SFX && SFX('claim'); close(); }
    });
    });
    await (scr.__fxGate ? scr.__fxGate(showTrophy) : showTrophy());
  }
  /* a goal that ended short. 40–99%: your call whether it earns the trophy. Under 40%: the trophy greys, breaks into bubbles and they pop, gently */
  const GREYCUP = TROPHY.replace('class="fin-cup"', 'class="fin-cup grey"');
  function settleShort(j, pct) {
    return new Promise(done => {
      const c = commits()[j] || {}, goal = String(c.goal || 'Your goal').replace(/[&<>]/g, ''), opt = pct >= 40;
      const sh = document.createElement('div'); sh.className = 'fin-sheet short';
      sh.innerHTML = `<div class="fin-card grey" role="dialog" aria-modal="true" aria-labelledby="fin-h">${GREYCUP}<div class="fin-bub" aria-hidden="true"></div>
        <h2 id="fin-h">${opt ? 'You finished' : 'Not this time'}</h2>
        <p><b>${goal}</b>: you kept <b>${pct}%</b> of your check-ins.${opt ? ' Do you want to keep the trophy?' : ''}</p>
        <div class="fin-acts">${opt ? `<button class="btn" type="button" data-fin-claim><span class="face">Claim trophy</span></button><button class="btn ghost fin-ghost" type="button" data-fin-pass><span class="face">Let it go</span></button>`
          : `<button class="btn" type="button" data-fin-done><span class="face">Got it</span></button>`}</div></div>`;
      scr.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
      const card = sh.querySelector('.fin-card'), cup = sh.querySelector('.fin-cup'), bub = sh.querySelector('.fin-bub');
      const close = () => { sh.classList.remove('on'); setTimeout(() => { sh.remove(); done(); }, 380); };
      // the cup gives way to a handful of soap bubbles that drift up and pop one by one
      const burst = () => new Promise(res => {
        card.classList.add('bursting'); window.SFX && SFX('soft');
        if (UI.reduce) { cup.style.opacity = 0; return res(); }
        const n = 13; for (let i = 0; i < n; i++) {
          const b = document.createElement('i'), sz = 10 + Math.random() * 22, x = (Math.random() - .5) * 120, y = (Math.random() - .5) * 70;
          Object.assign(b.style, { width: sz + 'px', height: sz + 'px', left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` }); bub.appendChild(b);
          const life = 900 + i * 140 + Math.random() * 200;
          b.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .25 },
            { transform: `translate(-50%,calc(-50% - ${30 + Math.random() * 40}px)) scale(1)`, opacity: 1, offset: .85 },
            { transform: `translate(-50%,calc(-50% - ${40 + Math.random() * 40}px)) scale(1.6)`, opacity: 0 }], { duration: life, easing: 'ease-out', fill: 'forwards' });
          setTimeout(() => { window.SFX && SFX('bubble'); }, life * .86);
        }
        setTimeout(res, 900 + n * 140 + 300);
      });
      const fail = async () => { scr.__fail && scr.__fail(j, pct); await burst(); };
      sh.addEventListener('click', async e => {
        e.stopPropagation();
        if (e.target.closest('[data-fin-claim]')) { window.SFX && SFX('claim'); card.classList.remove('grey'); cup.classList.remove('grey'); UI.burst && UI.burst(cup, 40, 10); scr.__complete && scr.__complete(j, pct); setTimeout(close, 900); }
        else if (e.target.closest('[data-fin-pass]')) { sh.querySelector('.fin-acts').style.visibility = 'hidden'; await fail(); close(); }
        else if (e.target.closest('[data-fin-done]')) close();
      });
      if (!opt) { sh.querySelector('.fin-acts').style.visibility = 'hidden'; setTimeout(async () => { await fail(); sh.querySelector('.fin-acts').style.visibility = ''; }, UI.reduce ? 0 : 900); }
    });
  }
  scr.__settleShort = settleShort;   // for tests
  /* once he's on the day: everything else dims, only that bubble stays lit until it's tapped */
  let spot = null;
  function spotOn(node) {
    spotOff(true);
    const dim = document.createElement('div'); dim.className = 'day-spot'; dim.setAttribute('aria-hidden', 'true');
    const ring = document.createElement('div'); ring.className = 'day-spot-ring'; ring.setAttribute('aria-hidden', 'true');
    scr.appendChild(dim); scr.appendChild(ring);
    dim.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); pop(node, 'peek', 900); });
    node.classList.add('spot-lit'); spot = { dim, ring, node, raf: 0 };
    const place = () => {
      if (!spot) return;
      const o = scr.getBoundingClientRect(), k = o.width / scr.offsetWidth || 1, rr = node.querySelector('.coin3d') || node, b = rr.getBoundingClientRect();
      const cx = (b.left - o.left + b.width / 2) / k, cy = (b.top - o.top + b.height / 2) / k, R = Math.max(b.width, b.height) / k / 2 + 1;   // the hole hugs the bubble: no halo, no gap
      dim.style.clipPath = `path(evenodd, "M0 0H${scr.offsetWidth}V${scr.offsetHeight}H0Z M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z")`;
      Object.assign(ring.style, { left: cx - R + 'px', top: cy - R + 'px', width: 2 * R + 'px', height: 2 * R + 'px' });
      spot.raf = requestAnimationFrame(place);
    };
    place();
  }
  function spotOff(now) {
    if (!spot) return; const s0 = spot; spot = null; cancelAnimationFrame(s0.raf); s0.node.classList.remove('spot-lit');
    if (now) { s0.dim.remove(); s0.ring.remove(); return; }
    s0.dim.classList.add('out'); s0.ring.classList.add('out'); setTimeout(() => { s0.dim.remove(); s0.ring.remove(); }, 260);
  }
  // a quiet guide: one short line at a time, pointing at what to look at
  let coachEl = null, coachT = [];
  const coachOff = () => { coachT.forEach(clearTimeout); coachT = []; if (coachEl) { const e = coachEl; coachEl = null; e.classList.add('out'); setTimeout(() => e.remove(), 350); } };
  let coachSpec = null;
  function placeCoach() {
    const b = coachEl; if (!b || !coachSpec) return;
    const { el, place, dx } = coachSpec, o = scr.getBoundingClientRect(), k = o.width / scr.offsetWidth || 1, r = el.getBoundingClientRect(), bw = b.offsetWidth, bh = b.offsetHeight, Wd = scr.offsetWidth;
    b.style.visibility = el.isConnected && r.width > 0 && r.bottom > o.top + 60 && r.top < o.bottom - 100 ? '' : 'hidden';   // only while what it points at is on screen
    const cx = (r.left + r.width / 2 - o.left) / k, left = Math.max(12, Math.min(Wd - bw - 12, cx - bw / 2 + dx));
    b.style.left = left + 'px'; b.style.top = (place === 'above' ? (r.top - o.top) / k - bh - 12 : (r.bottom - o.top) / k + 12) + 'px';
    b.style.setProperty('--ax', Math.max(18, Math.min(bw - 18, cx - left)) + 'px');
  }
  function coach(text, el, place = 'above', dx = 0) {
    if (!el) return;
    if (coachEl) { coachEl.remove(); coachEl = null; }
    const b = document.createElement('div'); b.className = 'coach ' + place; b.setAttribute('role', 'status'); b.innerHTML = `<span>${text}</span>`; scr.appendChild(b); coachEl = b; coachSpec = { el, place, dx };
    placeCoach();
    const t0 = performance.now(), tick = () => { if (coachEl !== b) return; placeCoach(); if (performance.now() - t0 < 1400) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);                       // settles with the card's own animation
  }
  window.addEventListener('resize', placeCoach);
  // scrolling stays free: the tip fades while you move and settles back beside what it points at, it never slides along
  let scT = 0;
  setTimeout(() => { qa('.content').forEach(v => v.addEventListener('scroll', () => { if (!coachEl) return; coachEl.classList.add('moving'); clearTimeout(scT); scT = setTimeout(() => { placeCoach(); coachEl && coachEl.classList.remove('moving'); }, 170); }, { passive: true })); }, 0);
  scr.__coachOff = () => coachOff();
  const later = (ms, f) => coachT.push(setTimeout(f, ms));
  const busyUi = () => [...document.querySelectorAll('[data-lvlup],[data-streakfx],.cel,[data-release]')].some(e => !e.hidden && e.offsetParent && !/auto/.test(e.className));
  const whenIdle = f => { const go = n => { if (busyUi() && n < 80) setTimeout(() => go(n + 1), 500); else setTimeout(f, 500); }; go(0); };
  // while the road is being taught, taps on anything but the thing being taught are ignored. Scrolling and everything else stays free.
  let gateOn = false;
  scr.__gateBar = on => { gateOn = !!on; };
  const gateBar = on => { gateOn = !!on; };
  document.addEventListener('click', e => {
    if (!gateOn) return;
    const v = gateView();
    if (!v || !scr.contains(v) || !(v.classList.contains('pp-intro') || v.classList.contains('pp-gate'))) { gateOn = false; return; }
    if (!v.closest('.mc-wrap.open')) return;                          // the lesson only holds taps while its folder is open
    const t = e.target; if (!t.closest || !scr.contains(t)) return;
    if (t.closest('.pdl,.pp-calbtn,.pp-cal,.fin-sheet,.warn-sheet,.eod,[data-lvlup],[data-streakfx],.cel,[data-release],[data-reward],.coach,[data-levels-sheet],[data-today-sheet],[data-stake-sheet],.sys,.map-card,.c-stake,.kin-sheet,.zg,.zg-pick,.zg-unl,.hv-arr,.hv-stage')) return;
    const g = v.dataset.gate; let ok = null;
    if (t.closest('.pp-ask, .pod-back, .pod-nav')) return;                      // the question can always be answered, and a zoom always backed out of
    if (v.classList.contains('pp-intro')) { if (!introActive) ok = t.closest('[data-stop="0"]'); }
    else if (g === 'map') ok = t.closest('[data-stop]');           // any day can be opened
    else if (g === 'card') ok = t.closest('.pp-ask, .pp-panel');
    if (!ok) { e.stopImmediatePropagation(); e.preventDefault(); const hint = v.classList.contains('pp-intro') ? q('[data-stop="0"]') : q('.pnode.day.today'); if (hint && !introActive) pop(hint, 'peek', 900); }   // a tap elsewhere points you back at the one thing to do
  }, true);
  function gateTo(s) {
    spotOff();
    const v = gateView(); if (!v.classList.contains('pp-gate')) return false;
    if (s === 'card' && v.dataset.gate === 'map' && POD) { v.dataset.gate = 'full'; v.classList.remove('pp-gate'); v.classList.add('pp-set'); coachOff(); gateBar(false); qa('.nudge').forEach(n => n.classList.remove('nudge')); return true; }   // no card under the road any more: opening a day ends the lesson
    if (s === 'card' && v.dataset.gate === 'map') {                      // 2nd: the question, right under the map
      v.dataset.gate = 'card'; coachOff(); qa('.nudge').forEach(n => n.classList.remove('nudge'));
      setTimeout(() => reveal(0), 350); setTimeout(() => reveal(0), 900);
      
      return true;
    }
    if (s === 'full' && v.dataset.gate === 'card') { v.dataset.gate = 'full'; v.classList.remove('pp-gate'); v.classList.add('pp-set'); coachOff(); gateBar(false); }
    return false;
  }
  ['path:log', 'path:miss'].forEach(ev => scr.addEventListener(ev, () => {
    coachOff(); spotOff();
    const gv = gateView();                                                // any answer ends the tutorial, whichever way it was given
    if (gv && (gv.classList.contains('pp-gate') || gv.classList.contains('pp-intro')) && !introActive) whenIdle(() => { gv.classList.remove('pp-gate', 'pp-intro'); gv.classList.add('pp-set'); gv.dataset.gate = 'full'; coachOff(); gateBar(false); });
  }));
  // the opening fly-over: pull back from the start, glide up the road a week or two ahead, and come back to today
  function camAt(y, xp, z, frac, ms) {
    const mh = map.clientHeight || 316, mw = map.clientWidth || 366, px = xp / 100 * mw, sx = mw / 2 + (px - mw / 2) * z, ez = 'cubic-bezier(.45,0,.2,1)';
    plane.style.transition = ['--cam', '--oy', '--camx', '--z'].map(v => `${v} ${ms}ms ${ez}`).join(',');
    plane.style.setProperty('--oy', y + 'px'); plane.style.setProperty('--cam', (mh * frac - y).toFixed(1) + 'px');
    plane.style.setProperty('--z', z); plane.style.setProperty('--camx', ((mw / 2 - sx) * .8).toFixed(1) + 'px');
  }
  const camTo = (i, z, frac, ms) => camAt(pos[i].y, pos[i].x, z, frac, ms);
  // light the stops up one after another, like a finger running along the road
  const peekRun = (a, b, ms) => { const n = Math.max(1, b - a); for (let i = a; i <= b; i++) setTimeout(() => pop(q(`[data-stop="${i}"]`), 'peek', 900), (i - a) * ms / n); };
  // the opening fly-over, shaped by the road itself:
  //  a short road (one deadline and the trophy, a few dates) is shown whole in one look, each stop lighting up in turn;
  //  a long one pulls back, glides a week or two up the road and comes back to today
  async function preview() {
    camHold = true; map.classList.add('previewing');
    const mh = map.clientHeight || 316, t = Math.max(1, dayStop(TODAY) >= 0 ? dayStop(TODAY) : 1);
    let far = t; while (far < LAST && !(STOPS[far + 1].d != null && STOPS[far + 1].d > TODAY + 13)) far++;
    const whole = pos[0].y - pos[LAST].y;
    if (whole <= mh * 1.25) {
      const z = Math.max(.72, Math.min(1.05, mh * .78 / (whole + GAP))), y = (pos[0].y + pos[LAST].y) / 2;
      camAt(y, 50, z, .5, 1100); await sleep(1000);
      peekRun(0, LAST, Math.min(1800, LAST * 380)); await sleep(Math.min(1800, LAST * 380) + 900);
      camTo(t, .95, .6, 1200); await sleep(1250);
    } else {
      const zf = Math.max(.74, Math.min(.9, mh * .9 / (pos[t].y - pos[far].y + GAP))), glide = Math.max(1500, Math.min(2600, (far - t) * 260));
      camTo(0, .86, .7, 900); await sleep(950);                              // pull back: the start, and the road ahead of it
      peekRun(t, far, glide); camTo(far, zf, .3, glide); await sleep(glide + 150);   // up the road, a week or two ahead
      camTo(t, .92, .62, 1500); await sleep(1550);                           // and back down to today
    }
    plane.style.transition = ''; camHold = false; map.classList.remove('previewing');
  }
  // before the first step: an i bubble (like the info signs on a fly-over). Tap it for the rules; Acknowledge sends him off.
  // the Deadlines stop: the camera closes in on it (as it did on Commitment set); tap it, read, Acknowledge, and he sets off
  let dlWait = null;
  async function infoGate(j, before) {
    const dl = q('[data-dl]'); if (!dl) return;
    camHold = true; plane.style.transition = '';
    camAt((pos[0].y + pos[1].y) / 2, (pos[0].x + pos[1].x) / 2, 1.75, .52, UI.reduce ? 0 : 1000);
    await sleep(UI.reduce ? 0 : 1050);
    if (before) await before();                                          // he walks up to the button and steps inside it
    dl.classList.add('nudge');
    await new Promise(res => { dlWait = res; });
    dl.classList.remove('nudge'); dl.classList.add('read');
    document.dispatchEvent(new CustomEvent('path:life'));
    plane.style.transition = ''; camHold = false;
  }
  function dlOpen() { const w = dlWait; openWarn(active, () => { if (w) { dlWait = null; setTimeout(w, 300); } }); }
  // Next steps: a full-height card, two slides, each line typed out in turn. Slide 1 is the intro, slide 2 the deadline rule.
  const NS_INTRO = ['Check in daily to water your plant.', 'Check-ins keep your commitment top of mind.', 'Missing a check-in doesn’t hurt your progress.'];
  async function typeIn(box, alive, gate) {
    const els = [...box.querySelectorAll('[data-ty]')];
    const nodes = els.map(el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = []; let n; while ((n = w.nextNode())) { list.push([n, n.textContent]); n.textContent = ''; } return list; });
    els.forEach(el => el.classList.add('ty-wait'));
    const all = () => { nodes.forEach(l => l.forEach(([n, full]) => { n.textContent = full; })); els.forEach(el => el.classList.remove('ty-wait', 'ty-on')); };
    for (let e = 0; e < els.length; e++) {
      if (!alive()) return all(); els[e].classList.remove('ty-wait'); els[e].classList.add('ty-on');
      for (const [n, full] of nodes[e]) {
        if (UI.reduce) { n.textContent = full; continue; }
        for (let c = 1; c <= full.length; c++) { if (!alive()) return all(); n.textContent = full.slice(0, c); if (c % 2 && full[c - 1] !== ' ') window.SFX && SFX('tick'); await sleep(full[c - 1] === ' ' ? 14 : 30); }
      }
      els[e].classList.remove('ty-on'); await sleep(UI.reduce ? 0 : 260);
      if (gate && els[e].tagName === 'P' && e < els.length - 1) { await gate(); if (!alive()) return all(); }   // one sentence at a time: tap to go on
    }
  }
  function openWarn(j, done) {
    const c = (scr.__commits && scr.__commits()[j]) || {}; let g = c.grace || 7, slide = 0, run = 0;
    const sh = document.createElement('div'); sh.className = 'warn-sheet ns';
    const S1 = `<div class="ns-slide" data-ns="0"><span class="ns-k" data-ty>Next steps · 1 of 2</span><h2 data-ty>Check-ins</h2>${NS_INTRO.map(t => `<p data-ty>${t}</p>`).join('')}</div>`;
    const S2 = `<div class="ns-slide" data-ns="1"><span class="ns-k" data-ty>Next steps · 2 of 2</span><h2 data-ty>Deadlines</h2>
      <p data-ty>If you miss a deadline that you set for yourself, you’ll have</p>
      <div class="ns-grp ty-wait" data-ty-box><div class="ws-adj"><span class="ws-num"><button type="button" data-wsg="-1" aria-label="Fewer days">&minus;</button><output data-ws-n>${g}</output><button type="button" data-wsg="1" aria-label="More days">+</button></span><b>days</b></div>
      <p>to tap <b>“Success”</b> or <b>“Missed.”</b></p></div>
      <p data-ty>If not, the deadline is considered missed.</p></div>`;
    sh.innerHTML = `<div class="ws-card" role="dialog" aria-modal="true" aria-label="Next steps"><div class="ns-dots"><i class="on"></i><i></i></div><div class="ns-body">${S1}</div><span class="ns-tap" aria-hidden="true">Tap to continue</span>
      <button class="btn ws-ok" type="button" data-ws-ok><span class="face">Next</span></button></div>`;
    scr.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
    const body = sh.querySelector('.ns-body'), ok = sh.querySelector('[data-ws-ok]');
    let tapGo = null; const gate = () => new Promise(res => { sh.classList.add('ns-tapwait'); tapGo = () => { tapGo = null; sh.classList.remove('ns-tapwait'); res(); }; });
    const show = async n => {
      slide = n; const me = ++run; body.classList.add('ns-hold'); body.innerHTML = n ? S2 : S1;   // nothing shows until the typing has emptied it
      sh.querySelectorAll('.ns-dots i').forEach((d, i) => d.classList.toggle('on', i === n));
      ok.querySelector('.face').textContent = n ? 'Acknowledge' : 'Next'; ok.classList.add('ns-wait');
      const box = body.querySelector('[data-ty-box]');
      if (box) { // the days stepper arrives with its line
        const ps = [...body.querySelectorAll('[data-ty]')], at = ps.findIndex(p => p.nextElementSibling === box);
        const mo = new MutationObserver(() => { if (ps[at] && !ps[at].classList.contains('ty-on') && !ps[at].classList.contains('ty-wait')) { box.classList.remove('ty-wait'); box.classList.add('ty-pop'); mo.disconnect(); } });
        mo.observe(ps[at], { attributes: true, attributeFilter: ['class'] });
      }
      await sleep(UI.reduce ? 0 : 380);
      const ty = typeIn(body, () => run === me, gate); body.classList.remove('ns-hold'); await ty;
      if (run === me) { ok.classList.remove('ns-wait'); if (box) { box.classList.remove('ty-wait'); } }
    };
    show(0);
    const paint = () => { const o = sh.querySelector('[data-ws-n]'); if (o) o.textContent = g; };
    sh.addEventListener('click', e => {
      e.stopPropagation(); const b = e.target.closest('[data-wsg]');
      if (b) { g = Math.max(1, Math.min(14, g + +b.dataset.wsg)); paint(); return; }
      if (tapGo && !e.target.closest('[data-ws-ok]')) { tapGo(); return; }
      if (ok.classList.contains('ns-wait') && !e.target.closest('[data-ws-ok]')) { run++; body.classList.remove('ns-hold'); body.querySelectorAll('[data-ty]').forEach(el => el.classList.remove('ty-wait', 'ty-on')); const bx = body.querySelector('[data-ty-box]'); bx && bx.classList.remove('ty-wait'); ok.classList.remove('ns-wait'); return; }   // a tap while it types: show it all
      if (e.target.closest('[data-ws-ok]')) {
        if (ok.classList.contains('ns-wait')) { run++; tapGo && tapGo(); body.querySelectorAll('[data-ty]').forEach(el => el.classList.remove('ty-wait', 'ty-on')); const bx = body.querySelector('[data-ty-box]'); bx && bx.classList.remove('ty-wait'); ok.classList.remove('ns-wait'); return; }   // a tap while it types: show it all
        if (slide === 0) { show(1); return; }
        scr.__setGrace && scr.__setGrace(j, g); sh.classList.remove('on'); setTimeout(() => sh.remove(), 380); done();
      }
    });
    setTimeout(() => ok.focus({ preventScroll: true }), 300);
  }
  function introRun(j) {
    const view = map.closest('.content'), st = q('[data-stop="0"]'), seg = q('[data-seg="1"]');
    if (!seg || !st) { B(j).started = true; render(false); land(); return; }
    introActive = true; map.classList.add('going'); const fig = document.createElement('div'); fig.className = 'pp-man drop'; fig.innerHTML = MAN; plane.appendChild(fig); man = fig;
    const at = (x, y) => { fig.style.left = VERT ? (x / W * 100).toFixed(2) + '%' : x + 'px'; fig.style.top = y + 'px'; };
    const L = seg.getTotalLength(); let p = seg.getPointAtLength(0); at(p.x, p.y);
    (async () => {
      await sleep(1150);                                                   // he lands on the start
      fig.classList.replace('drop', 'stand');
      map.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(7px)' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 420 });
      cap1 = 0; B(j).started = true; render(false); pop(st, 'landed', 1300);
      capTo(q('[data-dl]') ? 50 : 0, 1500);                               // the light runs out to Next steps, and stops there
      if (UI.burst) UI.burst(st, 26, 8);
      xpOut(10, st, 'Committed');
      scr.dispatchEvent(new CustomEvent('path:start', { detail: { j } }));
      await sleep(1100);
      if (VERT && !UI.reduce) await preview();                             // zoom out and fly the next week or two, then back
      // he walks along the road to the Next steps button and goes in; once it's acknowledged he comes back out and walks on to 1
      const walkPart = (a, b, ms) => new Promise(res => {
        if (UI.reduce) { p = seg.getPointAtLength(L * b); at(p.x, p.y); return res(); }
        const t0 = performance.now();
        const step = now => {
          const k = Math.min(1, Math.max(0, (now - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          p = seg.getPointAtLength(L * (a + (b - a) * e)); at(p.x, p.y);
          k < 1 ? requestAnimationFrame(step) : res();
        };
        requestAnimationFrame(step);
      });
      const hasDl = !!q('[data-dl]');
      await infoGate(j, async () => {
        fig.classList.remove('stand', 'cheer'); fig.classList.add('walking');
        await walkPart(0, .5, 1100);
        fig.classList.replace('walking', 'into'); window.SFX && SFX('ripple');
        await sleep(UI.reduce ? 0 : 520); fig.style.visibility = 'hidden';
      });
      if (hasDl) { fig.style.visibility = ''; fig.classList.remove('into'); fig.classList.add('emerge'); await sleep(UI.reduce ? 0 : 420); fig.classList.remove('emerge'); }
      const open1 = STOPS[1] && STOPS[1].k === 'day' && STOPS[1].d <= TODAY;   // the light only runs onto a day that's already open
      sel = 1; render(false);                                              // the camera follows him up the road
      fig.classList.remove('stand'); fig.classList.add('walking');
      const walkMs = hasDl ? FILL * .7 : FILL;
      await Promise.all([walkPart(hasDl ? .5 : 0, 1, walkMs), capTo(100, walkMs)]);   // the light keeps pace with him, on to 1
      { const s1 = q('[data-seg="1"]'); if (s1) s1.style.animation = 'none'; cap1 = null; render(false); }
      if (open1) { const n1 = q('[data-stop="1"]'); n1 && pop(n1, 'linked', 1200); }
      fig.classList.replace('walking', 'cheer');
      await sleep(850);
      sel = homeSel(); render(false);
      manAt = 1; man = fig; manEnter(); introActive = false; setTimeout(() => map.classList.remove('going'), 2600);
      land();
    })();
  }
  function kickoff() {
    const j = active, view = gateView(), intro = view.classList.contains('pp-intro');
    if (intro && !UI.reduce) { gateBar(true); const n = q('[data-stop="0"]'); n && n.classList.add('nudge'); return; }
    setTimeout(() => {
      if (j !== active || B(j).started) return;
      B(j).started = true;
      const st = q('[data-stop="0"]');
      render(false); pop(st, 'landed', 1300);
      if (UI.burst && st) UI.burst(st, 22, 7);
      xpOut(10, st || map, 'Committed');
      scr.dispatchEvent(new CustomEvent('path:start', { detail: { j } }));
      flow(1, 'yes');
      if (intro) land();
    }, UI.reduce ? 0 : 700);
  }
  // the streak follows your first commitment, day by day up to today
  const streak = () => { const a = B(0).ans; let n = 0; for (let d = commits()[0] ? commits()[0].start || 0 : 0; a[d]; d++) n = a[d] === 'yes' ? n + 1 : 0; return n; };
  const told = (d, j, a, was) => scr.dispatchEvent(new CustomEvent('path:log', { detail: { d, j, a, streak: streak(), was } }));
  function act(kind, btn) {
    if (kind === 'ready') {
      app.toast(`Finish opens once your last deadline, ${fmt(dateOf(FIN))}, has passed.`);
      return;
    }
    if (kind === 'today') { const i = homeSel(); if (i !== sel) { sel = i; render(true); } return; }
    if (kind === 'short') {
      B(active).short = shortPick;                                      // remembered on the road too (pages without a commitments store)
      if (scr.__setShort) scr.__setShort(active, shortPick);
      render(true); const node = q(`[data-stop="${sel}"]`); pop(node, 'landed', 1300); return;
    }
    unfocus();
    if (kind === 'pledge') { scr.dispatchEvent(new CustomEvent('path:pledge', { detail: { j: active } })); return; }
    const S = STOPS[sel]; if (S.k !== 'day' || (S.d > TODAY && !S.due)) return;
    B(active).started = true;
    if (kind === 'undo') { delete ans[S.d]; delete B(active).cnt[S.d]; delete B(active).sl[S.d]; render(true); told(S.d, active, 'undo', streak()); return; }
    // "Not yet" before a due date: nothing is logged, checking in is worth a point
    if (kind === 'notyet') {
      const key = 'ny:' + TODAY, first = !paid.has(key);
      if (first) { paid.add(key); xpOut(1, btn || map, 'Checked in'); UI.burst && btn && UI.burst(btn, 10, 5); nyTip(); render(false); }
      const b2 = q('[data-pp="notyet"]'); if (b2) { b2.classList.remove('bump'); void b2.offsetWidth; b2.classList.add('bump'); }   // every tap answers, the point is counted once a day
      return;
    }
    // a time slot: done moves on to the next one; a miss decides the day
    if (kind === 'slot-yes') kind = 'one';
    if (kind === 'slot-undo') kind = 'less';
    if (kind === 'slot-no') { slOf(active, S.d).push('no'); B(active).cnt[S.d] = slOf(active, S.d).filter(x => x === 'yes').length; kind = 'no'; }
    if (kind === 'one' || kind === 'less') {
      const node = q(`[data-stop="${sel}"]`), full = doseStep(active, S.d, kind === 'one' ? 1 : -1, btn);
      if (!full) {
        if (kind === 'one' && node && !UI.reduce) { node.classList.remove('dosed'); void node.offsetWidth; node.classList.add('dosed'); UI.burst && UI.burst(node, 10, 5); }
        render(false); told(S.d, active, kind, streak()); return;
      }
      kind = 'yes';                                                      // the last one fills the day
    }
    const t = target(S.pi), before = yesIn(S.pi), was = streak(), at = sel, stopsNow = STOPS;
    const optNo = false;
    ans[S.d] = kind;
    if (!paid.has(S.d)) { paid.add(S.d); xpOut(kind === 'yes' ? 25 : optNo ? 1 : 10, btn, kind === 'yes' ? 'Day logged' : optNo ? 'Checked in' : 'Honest check-in'); if (!optNo) document.dispatchEvent(new CustomEvent('leverage:honest', { detail: { kind, from: btn } })); }
    if (optNo) nyTip();
    // the coin turns right away, then the light runs out of it to the next stop; after that, on to the next open day
    // (unless other commitments still wait on this one)
    const list = others(S.d), waiting = list.length && !list.every(o => B(o.j).ans[S.d]);
    render(false);
    const node = q(`[data-stop="${at}"]`);
    pop(node, 'landed', 1300);
    if (kind === 'yes' && UI.burst && node) UI.burst(node, 24, 8);
    flow(at + 1, kind === 'yes' ? 'yes' : 'skip').then(() => {
      if (waiting || sel !== at || STOPS !== stopsNow) return;
      const n = nextOpen(at); if (n !== sel) { sel = n; render(true); }
    });
    told(S.d, active, kind, was);
    reveal(700);
    if (waiting) setTimeout(() => { const box = q('[data-pp-also]'); box && box.scrollIntoView({ block: 'nearest', behavior: UI.reduce ? 'auto' : 'smooth' }); }, 250);
    // the big moments wait for the light to land
    const later = UI.reduce ? 0 : FILL + 300, j0 = active, d0 = S.d;
    if (kind === 'yes' && before < t && yesIn(S.pi) >= t) setTimeout(() => periodHit(S.pi, node || btn), later);
    setTimeout(() => settle(j0, d0), later);
    if (S.d === lastDay()) setTimeout(() => finishRun(j0, at), later + 1500);   // the last day is in: on to the trophy
  }

  let p0 = null, swiped = false;
  scr.addEventListener('click', e => {
    if (swiped) { swiped = false; return; }
    const t = e.target; let el;
    if ((el = t.closest('[data-sel]'))) { move(+el.dataset.sel); return; }
    if (t.closest('.pod-back')) { podExit(); return; }
    if ((el = t.closest('[data-pod-go]'))) { podGo(+el.dataset.podGo); return; }
    if (t.closest('[data-dl]')) { if (!introActive || dlWait) dlOpen(); return; }
    if ((el = t.closest('[data-stop]'))) {
      const s = +el.dataset.stop;
      if (STOPS[s].k === 'start' && gateView().classList.contains('pp-intro') && !B(active).started && !introActive) { qa('.nudge').forEach(n => n.classList.remove('nudge')); coachOff(); introRun(active); return; }
      const gated = gateView().classList.contains('pp-gate'); gateTo('card');
      if (STOPS[s].k === 'start' && UI.burst) UI.burst(el, 14, 6);           // the start flag waves you on
      if (POD && STOPS[s].k === 'day' && (reach(s) || s === STOPS.findIndex(x => x.k === 'day'))) {   // the first bubble always opens, even before its day
        const was = podOn && s === sel; podOn = !was; clearTimeout(podT); if (s === sel) render(false); }
      if (s !== sel) { sel = s; render(true); }
      const st = stateOf(s);
      if (POD) return;
      if (STOPS[s].k === 'day' && (st === 'today' || st === 'late' || st === 'early') && !askShort(STOPS[s]) && !gated) { reveal(0); setTimeout(focusPanel, UI.reduce ? 0 : 380); }
      return;
    }
    if ((el = t.closest('.pp-date'))) { const d = el.querySelector('input'); if (e.target !== d) { try { d.showPicker(); } catch (err) { d.focus(); } } return; }
    if ((el = t.closest('[data-also]'))) { alsoAct(+el.dataset.also, el.dataset.alsoA, el); return; }
    if ((el = t.closest('[data-also-undo]'))) { alsoAct(+el.dataset.alsoUndo, 'undo', el); return; }
    if ((el = t.closest('[data-pp-sn]'))) { const [a, b] = shortSpan(); shortPick = Math.max(1, Math.min(b - a + 1, shortPick + +el.dataset.ppSn)); render(false); q(`[data-pp-sn="${el.dataset.ppSn}"]`)?.focus({ preventScroll: true }); return; }
    if ((el = t.closest('[data-pp]'))) {
      act(el.dataset.pp, el);
      // once it's answered, the camera eases back out
      if (POD && podOn && /^(yes|no|slot-yes|slot-no)$/.test(el.dataset.pp)) { clearTimeout(podT); podT = setTimeout(() => { podOn = false; render(false); }, UI.reduce ? 300 : 1900); }
      return;
    }
    // a tap on the open map lets the day go
    if (POD && podOn && t.closest('.pp-map') && !t.closest('.pp-ask, .pp-ring, .today-sq, button')) podExit();
  });
  scr.addEventListener('change', e => {
    if (!e.target.matches('[data-pp-end]') || !e.target.value) return;
    const [y, m, d] = e.target.value.split('-').map(Number), dt = new Date(y, m - 1, d);
    endDate = `${DAYS[dt.getDay()]}, ${MON[m - 1]} ${d}${y !== 2026 ? ', ' + y : ''}`;
    render(true); app.toast(`End date set: ${endDate}.`);
  });
  // pan the vertical road: kept within the first and last stop
  function panBy(dy) {
    if (!VERT || !pos || (POD && podOn)) return false;
    const ys = pos.map(p => p.y), py = pos[sel].y, lo = py - Math.max(...ys), hi = py - Math.min(...ys);
    const n = Math.max(lo, Math.min(hi, panY + dy)); if (n === panY) return false;
    panY = n; panSel = sel; map.classList.add('panning');
    const mh = map.clientHeight || 316; plane.style.setProperty('--cam', (mh * .6 - py + panY).toFixed(1) + 'px');
    return true;
  }
  let wheelT = 0, wheelAt = 0;
  // zoomed onto a button that waits for its tap (Get started / Commitment set, Next steps): the map holds still
  const camLocked = () => !!map.querySelector('.pdl.nudge') || !!map.closest('.pp-intro');
  map.addEventListener('wheel', e => {
    if (!VERT) return;
    e.preventDefault();
    if (camLocked()) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    // zoomed into a day: the wheel steps to the day before or after
    if (POD && podOn) { const now = Date.now(); if (now - wheelAt > 450 && Math.abs(dy) > 4) { wheelAt = now; podGo(dy > 0 ? -1 : 1); } return; }
    panBy(-dy);
    clearTimeout(wheelT); wheelT = setTimeout(() => map.classList.remove('panning'), 220);
  }, { passive: false });
  // swipe along the path: up or left goes forward, down or right goes back (on the vertical road a finger pans it)
  let drag = null;
  map.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; swiped = false; drag = VERT && !(POD && podOn) && !camLocked() ? { y: e.clientY, on: false } : null; });
  map.addEventListener('pointermove', e => {
    if (!drag || !p0) return;
    const dy = e.clientY - drag.y;
    if (!drag.on && Math.abs(e.clientY - p0.y) > 8 && Math.abs(e.clientY - p0.y) > Math.abs(e.clientX - p0.x)) drag.on = true;
    if (drag.on) { panBy(dy); drag.y = e.clientY; }
  });
  map.addEventListener('pointerup', e => {
    if (!p0) return;
    if (drag && drag.on) { drag = null; p0 = null; swiped = true; setTimeout(() => map.classList.remove('panning'), 60); return; }
    drag = null;
    const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
    swiped = true; move((Math.abs(dy) > Math.abs(dx) ? dy : dx) < 0 ? 1 : -1);
  });
  map.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); move(-1); }
  });

  /* ---------- For the rest of the page ---------- */
  scr.__pathRender = () => render(false);
  // open a commitment's road on today
  scr.__pathOpen = () => {
    unfocus(); built = ''; ensure();
    const view = gateView(), intro = view.classList.contains('pp-intro') && !B(active).started;
    if (!intro) view.classList.remove('pp-intro');
    sel = intro ? 0 : homeSel(); render(false); if (!intro) { reveal(650); setTimeout(() => syncMan(true), 800); }
    if (!B(active).started) kickoff();
  };
  // the Today list logs through here, so the road, the rings and the XP all stay in step
  scr.__pathToday = (want = TODAY) => {
    ensure();
    if (want < 0 || want > TODAY) return null;
    const cs = commits();
    return { d: want, date: dateOf(want), today: want === TODAY, on: cs.map(c => isOn(c, want) || (KIND(c) === 'by' && want <= c.by)), due: cs.map(c => (KIND(c) === 'by' ? c.by : null)), ans: cs.map((c, j) => B(j).ans[KIND(c) === 'by' && want <= c.by ? c.by : want]), live: cs.map(c => (c.start || 0) <= want), started: cs.map((c, j) => !!B(j).started), dose: cs.map((c, j) => doseOf(j)), cnt: cs.map((c, j) => cntOf(j, want)), info: cs.map((c, j) => pinfo(j, want)), opt: cs.map((c, j) => optDay(j, want)), soft: cs.map((c, j) => B(j).paid.has('nn:' + want)), nyet: cs.map((c, j) => B(j).paid.has('ny:' + want)) };
  };
  scr.__pathNotYet = (j, btn) => {
    ensure(); const bk = B(j), key = 'ny:' + TODAY; bk.started = true;
    if (!bk.paid.has(key)) { bk.paid.add(key); xpOut(1, btn || map, 'Checked in'); }
    nyTip();
  };
  // what is lined up for the next day(s): for the Today sheet's Upcoming
  scr.__pathUpcoming = (n = 1) => {
    ensure(); const d = TODAY + n, cs = commits();
    return { d, date: dateOf(d), list: cs.map((c, j) => ({ c, j })).filter(({ c }) => (c.start || 0) <= d && (isOn(c, d) || (KIND(c) === 'by' && d <= c.by)))
      .map(({ c, j }) => { const i = pinfo(j, d) || {}; return { j, name: c.goal, kind: KIND(c), label: i.label || '' }; }) };
  };
  scr.__pathLog = (d, j, a, btn) => {
    ensure(); B(j).started = true;
    const c = commits()[j]; if (c && KIND(c) === 'by' && d <= c.by) d = c.by;        // a "By..." goal is logged on its due day, whenever it's done
    if (j === active) { const i = dayStop(d); if (i < 0 || (d > TODAY && !STOPS[i].due)) return; sel = i; act(a, btn); }
    else if (logAny(d, j, a, btn)) render(false);
  };
  scr.__pathInfo = (j, d) => pinfo(j, d);
  scr.__pathFinish = j => finishRun(j == null ? active : j, Math.max(0, manAt));   // demo: jump to the trophy
  scr.__pathPeriod = j => pinfo(j, Math.max(TODAY, (commits()[j] || {}).start || 0));
  scr.__pathStreak = streak;
  // the real run so far, across every commitment: consecutive days with a yes, and how many days since you began
  scr.__streakInfo = () => {
    const cs = commits(), days = {}; let first = Infinity, last = -1;
    cs.forEach((c, j) => { const a = B(j).ans || {}; first = Math.min(first, c.start || 0); Object.keys(a).forEach(k => { const d = +k; if (a[k] === 'yes') days[d] = 1; else if (!(d in days)) days[d] = 0; if (d > last) last = d; }); });
    let n = 0; for (let d = last; d >= 0 && days[d]; d--) n++;
    return { n: Math.max(n, streak()), took: last < 0 ? 0 : last - (isFinite(first) ? first : 0) + 1 };
  };
  // jump to a day (or the check-in that ends on it) on the open road
  /* ---------- Each project's calendar: top right of the map ----------
     past days grey, a yes green, a no amber (red once the period is lost), a check-in still to do pastel orange,
     and a dot under each deadline (the end of a period, a "By" date, an "On" date). Tap a day to go to it. */
  const calBtn = q('[data-pcal]'); let calEl = null, calM = null;
  const dIdx = dt => Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - new Date(dateOf(0).getFullYear(), dateOf(0).getMonth(), dateOf(0).getDate())) / 864e5);
  function calState(j, d) {
    const c = commits()[j]; if (!c) return '';
    const s0 = c.start || 0, on = d >= s0 && (isOn(c, d) || (KIND(c) === 'by' && d === c.by)), a = B(j).ans[d];
    if (a === 'yes') return 'yes';
    if (a === 'no') { const i = pinfo(j, d); return i && i.lost ? 'lost' : 'no'; }
    if (on && d <= TODAY) { const i = pinfo(j, d); return d === TODAY || (i && i.to >= TODAY) ? 'due' : 'past'; }
    if (on) return 'ahead';
    return d < TODAY ? 'past' : '';
  }
  function calDot(j, d) {
    const c = commits()[j]; if (!c || d < (c.start || 0)) return false;
    const K = KIND(c); if (K === 'by') return d === c.by; if (K === 'on') return (c.on || []).includes(d);
    const i = pinfo(j, d); return !!i && i.to === d && (c.until == null || d <= c.until);
  }
  function calPaint() {
    if (!calEl) return;
    const j = active, y = calM.getFullYear(), m = calM.getMonth(), first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate();
    let cells = '';
    for (let k = 0; k < lead; k++) cells += '<i></i>';
    for (let n = 1; n <= nd; n++) {
      const d = dIdx(new Date(y, m, n)), st = calState(j, d), dot = calDot(j, d);
      cells += `<button type="button" class="pc-d ${st}${d === TODAY ? ' today' : ''}" data-pc-d="${d}" aria-label="${MON[m]} ${n}${st ? ', ' + ({ yes: 'done', no: 'honest no', lost: 'missed', due: 'check in', past: 'past', ahead: 'coming up' }[st]) : ''}${dot ? ', deadline' : ''}">${n}${dot ? '<b></b>' : ''}</button>`;
    }
    calEl.innerHTML = `<div class="pc-h"><button type="button" class="pc-nav" data-pc-m="-1" aria-label="Previous month">‹</button><b>${MONF[m]} ${y}</b><button type="button" class="pc-nav" data-pc-m="1" aria-label="Next month">›</button></div>
      <div class="pc-w">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div><div class="pc-g">${cells}</div>
      <div class="pc-k"><span><i class="yes"></i>Done</span><span><i class="no"></i>No</span><span><i class="due"></i>Check in</span><span><i class="dl"></i>Deadline</span></div>`;
  }
  function calToggle(force) {
    const open = force != null ? force : !calEl;
    if (!open) { if (calEl) { const e = calEl; calEl = null; e.classList.add('out'); setTimeout(() => e.remove(), 200); } calBtn && calBtn.classList.remove('on'); return; }
    calEl = document.createElement('div'); calEl.className = 'pp-cal'; calEl.setAttribute('role', 'dialog'); calEl.setAttribute('aria-label', 'Calendar');
    const t = dateOf(TODAY); calM = new Date(t.getFullYear(), t.getMonth(), 1);
    map.appendChild(calEl); calBtn.classList.add('on'); calPaint();
  }
  if (calBtn) map.appendChild(calBtn);
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if (t.closest('[data-pcal]')) { e.stopPropagation(); calToggle(); return; }
    if (!calEl) return;
    if ((el = t.closest('[data-pc-m]'))) { e.stopPropagation(); calM = new Date(calM.getFullYear(), calM.getMonth() + +el.dataset.pcM, 1); calPaint(); return; }
    if ((el = t.closest('[data-pc-d]'))) { e.stopPropagation(); const d = +el.dataset.pcD; calToggle(false); const i = dayStop(d); if (i >= 0 && i !== sel) { sel = i; render(true); } return; }
    if (t.closest('.pp-cal')) { e.stopPropagation(); return; }
    calToggle(false);
  }, true);
  ['path:log', 'path:day'].forEach(ev => scr.addEventListener(ev, () => setTimeout(calPaint, 40)));

  scr.__pathGo = (d, kind) => {
    ensure();
    let i = kind === 'end' ? STOPS.findIndex(s2 => s2.end === d && s2.k !== 'pace') : dayStop(d);
    if (i < 0) i = homeSel();
    if (i !== sel) { sel = i; render(true); }
  };
  // one period, day by day: for the ring's breakdown. j = commitment; on the open road, the period of the selected stop
  scr.__pathWeek = j => {
    ensure();
    const c = commits()[j]; if (!c) return null;
    const onRoad = j === active && STOPS && STOPS[sel] && STOPS[sel].k !== 'start';
    const i = pinfo(j, onRoad ? (STOPS[sel].d != null ? STOPS[sel].d : (STOPS[sel].end != null ? STOPS[sel].end : TODAY)) : Math.max(TODAY, c.start || 0));
    const A = B(j).ans, s0 = c.start || 0, days = [];
    for (let d = i.from; d <= i.to; d++) { const x = dateOf(d), off = !isOn(c, d) || d < s0; if (off && KIND(c) !== 'every') continue; days.push({ d, off, n: d - s0 + 1, wd: DAYS[x.getDay()], date: md(x), a: A[d] || '', today: d === TODAY, future: d > TODAY }); }
    return Object.assign({}, i, { days, goal: c.goal, pledge: c.pledge != null ? c.pledge : 5, label: i.label, range: `${md(dateOf(i.from))} – ${md(dateOf(i.to))}`, failed: i.lost, started: !!B(j).started });
  };
  // demo: a new day comes round
  scr.__pathDay = n => {
    if (n != null && n !== TODAY) {
      const was = TODAY; TODAY = Math.max(0, n); ensure(); sel = homeSel(); render(true);
      // a new week just opened: its marker lights and the road runs on into the first day, fresh
      const wk = STOPS.findIndex(s2 => s2.k === 'week' && s2.a === TODAY);
      if (wk > 0 && TODAY > was) { pop(q(`[data-stop="${wk}"]`), 'landed', 1300); flow(wk + 1, 'fresh'); }
      scr.dispatchEvent(new CustomEvent('path:day', { detail: { d: TODAY, date: dateOf(TODAY) } }));
      // a period that just ended settles up, logged or not
      commits().forEach((c, j) => { for (let d = Math.max(was, c.start || 0); d < TODAY; d++) { const i = pinfo(j, d); if (i && i.to === d) settle(j, d); } });
    }
    return TODAY;
  };
  scr.__pathDate = n => dateOf(n == null ? TODAY : n);
  // every answer so far, newest first: for Leverage History, streaks and achievements
  scr.__pathHistory = () => {
    ensure(); const out = [];
    commits().forEach((c, j) => { const A = B(j).ans; Object.keys(A).forEach(k => { const d = +k; if (!isNaN(d) && A[k]) out.push({ j, goal: c.goal, d, date: dateOf(d), a: A[k] }); }); });
    return out.sort((x, y) => y.d - x.d || x.j - y.j);
  };
  // what is due on a day, and how it went: for the Deadlines calendar
  scr.__pathDueOn = d => { ensure(); return commits().map((c, j) => ({ c, j })).filter(({ c }) => (c.start || 0) <= d && (isOn(c, d) || (KIND(c) === 'by' && d === c.by))).map(({ c, j }) => ({ j, goal: c.goal, a: B(j).ans[d] || '' })); };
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
  if (scr.id === 'pscr') kickoff();
  // Dec 15: the first day bubble is the only thing tappable until it is logged: point at it so the screen never looks frozen
  let arw = null;
  const arrowTick = () => {
    const t = scr.querySelector('.pnode.day.today');
    const on = t && !scr.querySelector('.pnode.day.yes, .pnode.day.no') && !scr.querySelector('.pp-intro') && t.offsetWidth > 0;
    if (on) {
      if (!arw) { arw = document.createElement('div'); arw.className = 'pn-arrow'; arw.setAttribute('aria-hidden', 'true'); arw.innerHTML = '<i class="pn-ring"></i><i class="pn-ring" style="animation-delay:.7s"></i><svg class="pn-hand" width="44" height="52" viewBox="0 0 44 52"><path d="M16 4c3 0 5 2 5 5v14l3-1c3-1 6 1 6 4l3-1c3-1 6 1 6 4v12c0 7-5 12-12 12h-6c-5 0-8-3-11-8L6 33c-1-3 1-6 4-6l2 2V9c0-3 1-5 4-5z" fill="#fff" stroke="#8DB8FF" stroke-width="2.5" stroke-linejoin="round"/></svg>'; scr.appendChild(arw); }
      const r = t.getBoundingClientRect(), s = scr.getBoundingClientRect(), k = s.width ? scr.offsetWidth / s.width : 1;
      arw.style.left = ((r.left - s.left + r.width / 2) * k) + 'px'; arw.style.top = ((r.top - s.top + r.height / 2) * k - 35) + 'px';
    } else if (arw) { arw.remove(); arw = null; }
    requestAnimationFrame(arrowTick);
  };
  requestAnimationFrame(arrowTick);
})();
