/* Progress and Settings: the other two tabs.
   Progress: your level, this week, your streaks and achievements, and how it all works.
   Settings: account, actions, your data (history, deadlines, money moved, archive), preferences and support.
   Everything reads the same books the road keeps, so it always matches Home. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = m => scr.__app && scr.__app.toast ? scr.__app.toast(m) : null;
  const SV = (d, w = 20, sw = 2.2) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    chev: SV('<path d="M9 6l6 6-6 6"/>', 18, 2.4), back: SV('<path d="M15 6l-6 6 6 6"/>', 24, 2.6), x: SV('<path d="M6 6l12 12M18 6L6 18"/>', 18, 2.6), help: SV('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7"/><path d="M12 17.2h.01"/>', 22, 2),
    plus: SV('<path d="M12 5v14M5 12h14"/>'), star: SV('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'),
    clock: SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'), cal: SV('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    card: SV('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>'), box: SV('<rect x="3.5" y="4" width="17" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>'),
    speaker: SV('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'), note: SV('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
    bell: SV('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'), globe: SV('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>'),
    dollar: SV('<path d="M12 3v18M16.5 7.5c-.8-1.3-2.4-2-4.5-2-2.6 0-4.3 1.3-4.3 3.2 0 4.6 9 2.4 9 7 0 1.9-1.9 3.3-4.7 3.3-2.3 0-4-.8-4.8-2.2"/>'),
    moon: SV('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'), lock: SV('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    play: SV('<circle cx="12" cy="12" r="8.5"/><path d="M10.2 8.8l5 3.2-5 3.2z"/>'), mail: SV('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/>'),
    gift: SV('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18M12 9v11M12 9c-1.5-3.5-5-4-5-1.5S10 9 12 9zM12 9c1.5-3.5 5-4 5-1.5S14 9 12 9z"/>'),
    doc: SV('<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z"/><path d="M13.5 3.5V8h4.5M9.5 12.5h5M9.5 16h5"/>'),
    shield: SV('<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/>'), share: SV('<path d="M12 15V4M8 7.5L12 4l4 3.5"/><path d="M6 11v8.5h12V11"/>', 18),
    login: SV('<path d="M14 4h4.5a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M4 12h11M11 8l4 4-4 4"/>', 22, 2.4),
    check: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16, 3), ring: SV('<circle cx="12" cy="12" r="7.5"/>', 16, 3.2), flag: SV('<path d="M6 21V4"/><path d="M6 4h11l-2 4 2 4H6"/>'),
    trend: SV('<path d="M4 17l5.5-5.5 3.5 3.5L20 8"/><path d="M15 8h5v5"/>'), sun: SV('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
  };
  const PLANT = '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="41" rx="14" ry="3.2" fill="#1C2B52" opacity=".5"/><path d="M24 40V22" stroke="#86EFAC" stroke-width="3.2" stroke-linecap="round"/><path d="M24 26c-1-6-6-9-12-8 1 6 6 9 12 8z" fill="#4ADE80"/><path d="M24 22c1-7 7-10 13-9-1 7-7 10-13 9z" fill="#22C55E"/><path d="M24 26c-1-6-6-9-12-8" stroke="#16A34A" stroke-width="1.2" fill="none"/><rect x="15" y="38" width="18" height="6" rx="3" fill="#7C4A2D"/></svg>';
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WL = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmt = d => `${WD[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------- what the road knows ---------- */
  const today = () => (scr.__pathDay ? scr.__pathDay() : 0);
  const dateOf = n => (scr.__pathDate ? scr.__pathDate(n) : new Date());
  const history = () => (scr.__pathHistory ? scr.__pathHistory() : []);
  const dueOn = d => (scr.__pathDueOn && d >= 0 ? scr.__pathDueOn(d) : []);
  const commits = () => (scr.__commits ? scr.__commits() : []);
  const dayIdx = date => { const a = dateOf(0); return Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
  // a day counts as checked in when everything due that day has an answer; "no-miss" when every answer was a yes
  function dayState(d) {
    const due = dueOn(d); if (!due.length) return 'none';
    if (due.every(x => x.a === 'yes')) return 'yes';
    if (due.every(x => x.a)) return 'mixed';
    return due.some(x => x.a) ? 'part' : 'open';
  }
  function streaks() {
    const t = today(); let check = 0, clean = 0, bestCheck = 0, bestClean = 0, runC = 0, runK = 0;
    for (let d = 0; d <= t; d++) {
      const s = dayState(d); if (s === 'none') continue;
      if (s === 'yes' || s === 'mixed') { runC++; } else if (d < t) runC = 0;
      if (s === 'yes') runK++; else if (s !== 'open' || d < t) { if (!(d === t && s === 'open')) runK = 0; }
      bestCheck = Math.max(bestCheck, runC); bestClean = Math.max(bestClean, runK);
    }
    check = runC; clean = runK;
    return { check, clean, bestCheck, bestClean };
  }

  /* ---------- achievements ---------- */
  const ACH = [
    ['first', '🌱', 'First Steps', 'Log your first 3 check-ins.', 3, s => s.yes],
    ['honest', '✋', 'Honesty', 'Be honest about your first miss.', 1, s => s.no],
    ['serious', '🎯', 'Getting Serious', 'Complete 10 check-ins.', 10, s => s.yes],
    ['week', '📅', 'Perfect Week', 'Go 7 days without a miss.', 7, s => s.bestClean],
    ['allin', '🤝', 'All In', 'Make 3 commitments.', 3, s => s.commits],
    ['stakes', '💰', 'High Stakes', 'Pledge $20 or more on a commitment.', 20, s => s.maxPledge],
    ['steady', '📈', 'Consistency', 'Check in 14 days in a row.', 14, s => s.bestCheck],
    ['brick', '🧱', 'Brick by Brick', 'Complete 50 check-ins.', 50, s => s.yes],
    ['momentum', '🚀', 'Momentum', 'Complete 100 check-ins.', 100, s => s.yes],
    ['diamond', '💎', 'Diamond', 'Complete 250 check-ins.', 250, s => s.yes],
    ['relentless', '⚡', 'The Relentless', 'Check in 90 days in a row.', 90, s => s.bestCheck],
    ['master', '🏆', 'The Master', 'Complete 500 check-ins.', 500, s => s.yes],
    ['immortal', '👑', 'Immortal', 'Complete 1,000 check-ins.', 1000, s => s.yes],
  ];
  const got = {};                                                         // id -> the day it was won
  function stats() {
    const h = history(), st = streaks(), cs = commits();
    return Object.assign({ yes: h.filter(x => x.a === 'yes').length, no: h.filter(x => x.a === 'no').length, commits: cs.length, maxPledge: Math.max(0, ...cs.map(c => c.pledge || 0)) }, st);
  }
  function achList() {
    const s = stats();
    return ACH.map(([id, ico, name, desc, n, fn]) => {
      const v = Math.min(n, fn(s) || 0);
      if (v >= n && !got[id]) got[id] = dateOf(today());
      return { id, ico, name, desc, n, v, done: !!got[id], when: got[id] };
    });
  }
  // a new one arrives quietly, as a toast
  let seen = null;
  function checkNew() {
    const won = achList().filter(a => a.done).map(a => a.id);
    if (seen) won.filter(id => !seen.includes(id)).forEach((id, i) => { const a = ACH.find(x => x[0] === id); setTimeout(() => toast(`${a[1]} Achievement: ${a[2]}`), 1600 + i * 1800); });
    seen = won;
  }
  // (achievement toasts are off: milestones now unlock seeds in the garden instead)

  /* ---------- money that moved, and preferences (kept for the session) ---------- */
  const txns = [];
  document.addEventListener('leverage:honest', e => { const d = e.detail || {}; if (d.kind === 'paid') txns.unshift({ goal: d.goal || 'Commitment', amount: d.amount || 0, date: dateOf(today()) }); });
  const prefs = { lang: 'English', cur: 'USD', pin: false, morning: true, evening: true, mt: '08:00', et: '20:00', sound: 'Chime' };
  const LANGS = [['🇺🇸', 'English'], ['🇪🇸', 'Español'], ['🇵🇭', 'Filipino'], ['🇫🇷', 'Français'], ['🇩🇪', 'Deutsch'], ['🇮🇹', 'Italiano'], ['🇧🇷', 'Português']];
  const CURS = [['USD', 'US dollar', '$'], ['CAD', 'Canadian dollar', '$'], ['EUR', 'Euro', '€'], ['GBP', 'British pound', '£'], ['MXN', 'Mexican peso', '$'], ['AUD', 'Australian dollar', '$']];
  const t12 = v => { const [h, m] = v.split(':').map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

  /* ---------- the two pages, and pages that slide over them ---------- */
  const page = document.createElement('div'); page.className = 'mo-page'; page.hidden = true; page.setAttribute('role', 'region');
  const sub = document.createElement('div'); sub.className = 'mo-sub'; sub.hidden = true; sub.setAttribute('role', 'dialog'); sub.setAttribute('aria-modal', 'true');
  const tabbar = q('.tabbar'); scr.insertBefore(page, tabbar); scr.appendChild(sub);
  let tab = 'home', subKey = null, calView = null, calSel = null, calMode = 'cal', pinBuf = '', pinFirst = null;

  function setTab(t) {
    tab = t;
    qa('.tabbar [data-tab]').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (t === 'home') { closeSub(true); page.classList.remove('on'); setTimeout(() => { if (tab === 'home') page.hidden = true; }, reduce ? 0 : 260); return; }
    paintPage(); page.hidden = false; page.scrollTop = 0; page.classList.remove('on'); void page.offsetWidth; page.classList.add('on');
  }
  const head = (h, p, extra = '') => `<header class="mo-h"><div><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>${extra}</header>`;
  function paintPage() {
    page.dataset.tab = tab; page.setAttribute('aria-label', tab === 'progress' ? 'Progress' : 'Settings');
    page.innerHTML = tab === 'progress' ? progressHTML() : settingsHTML();
  }

  /* ---------- Progress ---------- */
  function progressHTML() {
    const x = scr.__xp ? scr.__xp() : { lv: 1, cur: 0, need: 100, name: 'Sprout' }, st = streaks(), t = today(), td = dateOf(t);
    const mon = t - ((td.getDay() + 6) % 7), achs = achList(), won = achs.filter(a => a.done);
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = mon + i, dt = dateOf(d), s = d > t ? 'future' : dayState(d);
      return `<span class="mo-wd ${s}${d === t ? ' today' : ''}"><i>${WL[dt.getDay()]}</i><b>${dt.getDate()}</b></span>`;
    }).join('');
    return head('Progress', 'Keep building your leverage.', `<button class="mo-help" type="button" data-mo-how aria-label="How progress works">${I.help}</button>`) + `
      <button class="mo-card mo-level" type="button" data-mo-levels>
        <span class="mo-plant">${PLANT}</span>
        <span class="mo-lt"><small>Level ${x.lv}</small><b>${esc(x.name)}</b><i>Every level grows your plant a little.</i></span>${I.chev}
        <span class="mo-xp"><span class="mo-xn"><b>${x.cur}</b> / ${x.need} XP</span><span class="mo-bar"><i style="width:${Math.min(100, x.cur / x.need * 100)}%"></i></span><small>Tap to view all levels</small></span>
      </button>
      <section class="mo-card">
        <div class="mo-ch"><div><b>Weekly Activity</b><small>Your check-ins this week</small></div></div>
        <div class="mo-week">${week}</div>
        <div class="mo-legend"><span><i class="yes"></i>All done</span><span><i class="mixed"></i>Honest no</span><span><i class="open"></i>Not logged</span></div>
        <div class="mo-stat"><span>“No-miss” streak</span><b>${plural(st.clean, 'day')}</b></div>
        <div class="mo-stat"><span>Check-in streak</span><b>${plural(st.check, 'day')}</b></div>
      </section>
      <button class="mo-card mo-achc" type="button" data-mo-ach>
        <div class="mo-ch"><div><b>Achievements</b><small>${won.length} of ${achs.length} unlocked</small></div>${I.chev}</div>
        <div class="mo-badges">${won.length ? won.map(a => `<span class="mo-badge" title="${esc(a.name)}">${a.ico}</span>`).join('') : `<span class="mo-none">Your first one is ${plural(3 - achs[0].v, 'check-in')} away.</span>`}</div>
      </button>`;
  }
  function achHTML() {
    const list = achList(), order = a => (a.done ? 0 : a.v > 0 ? 1 : 2);
    return list.slice().sort((a, b) => order(a) - order(b)).map(a => {
      const s = a.done ? ['done', 'Completed'] : a.v > 0 ? ['go', 'In progress'] : ['not', 'Not started'];
      return `<div class="mo-ach ${s[0]}"><span class="mo-ai">${a.ico}</span><div class="mo-at"><div class="mo-ar"><b>${esc(a.name)}</b><em>${s[1]}</em></div><p>${esc(a.desc)}</p>
        <span class="mo-bar sm"><i style="width:${a.v / a.n * 100}%"></i></span><small>${a.v.toLocaleString()} / ${a.n.toLocaleString()}</small>${a.done ? `<small class="mo-when">Completed ${fmt(a.when)}</small>` : ''}</div></div>`;
    }).join('');
  }
  const HOW = [
    [I.flag, 'Commitments', 'A commitment is a promise you make in Leverage, like “hit the gym 3 times a week”. Each one has its own road.'],
    [I.cal, 'Check-ins', 'Every day on your road is a check-in. Tap Yes when you did it, No when you didn’t. Both count: honesty is the point.'],
    [I.check, 'Deadlines', 'Each week (or month) is a deadline. Hit your number and nothing happens. Miss it and the pledge you set is charged.'],
    [I.trend, 'How you progress', 'Every check-in earns XP. XP grows your level, and every level grows your plant a little.'],
    [I.shield, 'Honesty', 'An honest no still earns XP. Owning up is never wasted.'],
  ];
  function howOpen() {
    const m = document.createElement('div'); m.className = 'mo-modal';
    m.innerHTML = `<div class="mo-mcard" role="dialog" aria-modal="true" aria-labelledby="mo-how-h"><div class="mo-mh"><div><h2 id="mo-how-h">How Progress Works</h2><p>How commitments, check-ins and levels fit together.</p></div><button type="button" class="mo-x" data-mo-close aria-label="Close">${I.x}</button></div>
      <div class="mo-mb">${HOW.map(([ic, h, p]) => `<div class="mo-hw"><span class="mo-hi">${ic}</span><div><b>${h}</b><p>${p}</p></div></div>`).join('')}
      <div class="mo-tip"><b>Tip</b><p>Check in every day, even when the answer is no. Your activity, streaks and achievements build as you keep showing up.</p></div></div>
      <button type="button" class="btn mo-got" data-mo-close><span class="face">Got it</span></button></div>`;
    scr.appendChild(m); requestAnimationFrame(() => m.classList.add('on'));
    const close = () => { m.classList.remove('on'); setTimeout(() => m.remove(), 220); };
    m.addEventListener('click', e => { e.stopPropagation(); if (e.target === m || e.target.closest('[data-mo-close]')) close(); });
    setTimeout(() => m.querySelector('.mo-got').focus({ preventScroll: true }), 50);
  }

  /* ---------- Settings ---------- */
  const row = (key, ico, label, val = '') => `<button type="button" class="mo-row" data-mo-go="${key}"><span class="mo-ri">${ico}</span><b>${label}</b>${val ? `<em>${esc(val)}</em>` : ''}${I.chev}</button>`;
  const group = (h, rows) => `<section class="mo-group"><h3>${h}</h3>${rows.join('')}</section>`;
  function settingsHTML() {
    const light = scr.classList.contains('light');
    return head('Settings', '') + `
      ${group('Actions', [row('create', I.plus, 'Commit to something'), row('rate', I.star, 'Rate App')])}
      ${group('Data', [row('history', I.clock, 'Leverage History'), row('deadlines', I.cal, 'Deadlines'), row('tx', I.card, 'Transactions'), row('archived', I.box, 'Archived')])}
      ${group('Preferences', [row('notif', I.bell, 'Notifications', prefs.morning || prefs.evening ? 'On' : 'Off'), row('sound', I.speaker, 'Sound & Music', window.SFX && SFX.state ? (SFX.state().muted ? 'Off' : 'On') : 'On'), row('lang', I.globe, 'Language', prefs.lang), row('cur', I.dollar, 'Currency', prefs.cur), row('theme', I.moon, 'Theme', light ? 'Light' : 'Dark'), row('pin', I.lock, 'Use PIN', prefs.pin ? 'On' : 'Off')])}
      ${group('Support', [row('tutorial', I.play, 'Watch the Tutorial'), row('support', I.mail, 'Support & Feedback'), row('tip', I.gift, 'Give Tip'), row('terms', I.doc, 'Terms of Use'), row('privacy', I.shield, 'Privacy Policy')])}
      <p class="mo-ver">Leverage · prototype</p>`;
  }
  const TITLES = { sound: 'Sound & Music', login: 'Log in', history: 'Leverage History', deadlines: 'Deadlines', tx: 'Transactions', archived: 'Archived', notif: 'Notifications', lang: 'Language', cur: 'Currency', theme: 'Theme', pin: 'Use PIN', support: 'Support & Feedback', tip: 'Give Tip', terms: 'Terms of Use', privacy: 'Privacy Policy', ach: 'Achievements' };
  const empty = (ico, h, p) => `<div class="mo-empty"><span>${ico}</span><b>${h}</b><p>${p}</p></div>`;
  const radio = (key, v, on, left, label, sub2 = '') => `<button type="button" class="mo-opt${on ? ' on' : ''}" data-mo-pick="${key}" data-v="${esc(v)}" role="radio" aria-checked="${on}">${left ? `<span class="mo-flag">${left}</span>` : ''}<span class="mo-ot"><b>${label}</b>${sub2 ? `<small>${sub2}</small>` : ''}</span>${on ? `<span class="mo-ck">${I.check}</span>` : ''}</button>`;
  function subHTML(k) {
    if (k === 'ach') return `<p class="mo-lead">Keep progressing to unlock them all.</p><div class="mo-achs">${achHTML()}</div>`;
    if (k === 'history') {
      const h = history();
      return h.length ? `<div class="mo-list">${h.map((x, i) => `<div class="mo-hrow"><span class="mo-hs ${x.a}">${x.a === 'yes' ? I.check : I.ring}</span><div><b>${esc(x.goal)}</b><small>${fmt(x.date)} · ${x.a === 'yes' ? 'Done' : 'Honest no'}</small></div><button type="button" class="mo-shr" data-mo-share="${i}" aria-label="Share">${I.share}</button></div>`).join('')}</div>`
        : empty('📜', 'No history yet', 'Every check-in you log lands here, newest first.');
    }
    if (k === 'deadlines') return deadlinesHTML();
    if (k === 'tx') return txns.length ? `<div class="mo-list">${txns.map(x => `<div class="mo-hrow"><span class="mo-hs paid">$</span><div><b>${esc(x.goal)}</b><small>${fmt(x.date)} · Pledge released</small></div><b class="mo-amt">−$${x.amount}</b></div>`).join('')}</div>`
      : empty('💸', 'No money has moved', 'Money only moves when you miss a deadline and release your pledge.');
    if (k === 'archived') return empty('🗄️', 'Nothing archived', 'Commitments you finish or end are kept here.');
    if (k === 'notif') return `<p class="mo-lead">Choose when Leverage should remind you to check in.</p>
      ${[['morning', '☀️', 'Morning notifications', 'Start your day with a reminder', 'mt'], ['evening', '🌙', 'Evening notifications', 'Reflect on your commitments', 'et']].map(([key, ic, h, p, tk]) => `
      <div class="mo-ncard"><div class="mo-nh"><span class="mo-ne">${ic}</span><div><b>${h}</b><small>${p}</small></div><button type="button" class="mo-sw${prefs[key] ? ' on' : ''}" data-mo-tog="${key}" role="switch" aria-checked="${prefs[key]}" aria-label="${h}"><i></i></button></div>
        <label class="mo-time${prefs[key] ? '' : ' off'}">${I.clock}<span>Reminder time</span><b>${t12(prefs[tk])}</b><input type="time" value="${prefs[tk]}" data-mo-time="${tk}" aria-label="${h} time"></label></div>`).join('')}
      <h4 class="mo-sh4">Notification sound</h4><div class="mo-opts" role="radiogroup">${['Chime', 'Glass', 'Pop', 'None'].map(s => radio('sound', s, prefs.sound === s, '', s)).join('')}</div>`;
    if (k === 'sound') { const st = (window.SFX && SFX.state) ? SFX.state() : { muted: false, vol: .7, mvol: .35 };
      return `<p class="mo-lead">Game sounds on every tap, and a little music in the background.</p>
      <div class="mo-ncard"><div class="mo-nh"><span class="mo-ne">🔊</span><div><b>Sound</b><small>Effects and music</small></div><button type="button" class="mo-sw${st.muted ? '' : ' on'}" data-snd-tog role="switch" aria-checked="${!st.muted}" aria-label="Sound"></button></div>
        <label class="mo-snd${st.muted ? ' off' : ''}">${I.speaker}<span>Effects</span><input type="range" min="0" max="100" value="${Math.round(st.vol * 100)}" data-snd-v="vol" aria-label="Effects volume"></label>
        <label class="mo-snd${st.muted ? ' off' : ''}">${I.note}<span>Music</span><input type="range" min="0" max="100" value="${Math.round(st.mvol * 100)}" data-snd-v="music" aria-label="Music volume"></label></div>
      <p class="mo-lead sm">The music is made for Leverage, free of copyright.</p>`; }
    if (k === 'lang') return `<div class="mo-opts" role="radiogroup">${LANGS.map(([f, n]) => radio('lang', n, prefs.lang === n, f, n)).join('')}</div>`;
    if (k === 'cur') return `<p class="mo-lead">The currency your pledges are set in.</p><div class="mo-opts" role="radiogroup">${CURS.map(([c, n, sy]) => radio('cur', c, prefs.cur === c, `<i class="mo-sym">${sy}</i>`, c, n)).join('')}</div>`;
    if (k === 'theme') { const light = scr.classList.contains('light');
      return `<div class="mo-themes">${[['light', 'Light', 'Bright and airy.', I.sun], ['dark', 'Dark', 'Deep blue, easy at night.', I.moon]].map(([v, n, p, ic]) => { const on = (v === 'light') === light;
        return `<button type="button" class="mo-th ${v}${on ? ' on' : ''}" data-mo-theme="${v}" role="radio" aria-checked="${on}"><span class="mo-prev"><i></i><i></i><i></i></span><span class="mo-tt"><span class="mo-ti">${ic}</span><span><b>${n}</b><small>${p}</small></span><span class="mo-rd"></span></span>${on ? `<em>${I.check} Selected</em>` : ''}</button>`; }).join('')}</div>`; }
    if (k === 'pin') return `<div class="mo-ncard"><div class="mo-nh"><span class="mo-ne">🔒</span><div><b>Ask for a PIN</b><small>When Leverage opens</small></div><button type="button" class="mo-sw${prefs.pin ? ' on' : ''}" data-mo-tog="pin" role="switch" aria-checked="${prefs.pin}" aria-label="Use PIN"><i></i></button></div></div>
      <div class="mo-pin" data-mo-pinpad hidden></div>`;
    if (k === 'login') return `<div class="mo-auth"><span class="mo-plant big">${PLANT}</span><h2>Save your progress</h2><p>Keep your plant, streaks and pledges safe on every device.</p>
      <button type="button" class="mo-ab apple" data-mo-auth>  Continue with Apple</button><button type="button" class="mo-ab" data-mo-auth>Continue with Google</button><button type="button" class="mo-ab" data-mo-auth>Continue with email</button></div>`;
    if (k === 'support') return `<p class="mo-lead">Found a bug or have an idea? We read everything.</p><textarea class="mo-ta" data-mo-msg rows="6" maxlength="600" placeholder="Tell us what’s on your mind…"></textarea><button type="button" class="btn mo-got" data-mo-send><span class="face">Send</span></button>`;
    if (k === 'tip') return `<p class="mo-lead">Leverage is free. If it helps you, a tip keeps it growing.</p><div class="mo-tips">${[1, 3, 5, 10].map(v => `<button type="button" class="mo-tipc${v === 3 ? ' on' : ''}" data-mo-tipv="${v}">$${v}</button>`).join('')}</div><button type="button" class="btn mo-got" data-mo-tipgo><span class="face">Send $3 tip</span></button>`;
    if (k === 'terms' || k === 'privacy') return `<div class="mo-doc"><p><b>${k === 'terms' ? 'Terms of Use' : 'Privacy Policy'}</b></p><p>This is the prototype. The final ${k === 'terms' ? 'terms' : 'policy'} will be published here before launch.</p><p>${k === 'terms' ? 'Pledges are only charged when you miss a deadline you set, and only up to the amount you chose.' : 'Your commitments and check-ins stay on your device unless you sign in to back them up. We never sell your data.'}</p></div>`;
    return '';
  }
  function deadlinesHTML() {
    const t = today(), td = dateOf(t);
    if (!calView) calView = new Date(td.getFullYear(), td.getMonth(), 1);
    const seg = `<div class="mo-seg" role="tablist"><button type="button" class="${calMode === 'cal' ? 'on' : ''}" data-mo-mode="cal" role="tab">Calendar</button><button type="button" class="${calMode === 'list' ? 'on' : ''}" data-mo-mode="list" role="tab">List</button></div>`;
    const item = (x, d) => `<div class="mo-hrow"><span class="mo-hs ${x.a || (d < t ? 'missed' : 'due')}">${x.a === 'yes' ? I.check : x.a === 'no' ? I.ring : I.cal}</span><div><b>${esc(x.goal)}</b><small>${x.a === 'yes' ? 'Done' : x.a === 'no' ? 'Honest no' : d < t ? 'Not logged' : d === t ? 'Due today' : 'Coming up'}</small></div></div>`;
    if (calMode === 'list') {
      const days = []; for (let d = t; d < t + 14; d++) { const due = dueOn(d); if (due.length) days.push(`<h4 class="mo-sh4">${d === t ? 'Today' : fmt(dateOf(d))}</h4><div class="mo-list">${due.map(x => item(x, d)).join('')}</div>`); }
      return seg + (days.join('') || empty('🗓️', 'Nothing due', 'No check-ins in the next two weeks.'));
    }
    const y = calView.getFullYear(), m = calView.getMonth(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
    let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let dd = 1; dd <= n; dd++) {
      const d = dayIdx(new Date(y, m, dd)), due = dueOn(d), s = d > t ? (due.length ? 'future' : '') : dayState(d), isT = d === t;
      cells += `<button type="button" class="mo-cd ${s}${isT ? ' today' : ''}${calSel === d ? ' sel' : ''}" data-mo-day="${d}"><b>${dd}</b>${due.length ? `<i>${due.length}</i>` : ''}</button>`;
    }
    const sel = calSel != null ? `<h4 class="mo-sh4">${fmt(dateOf(calSel))}</h4>${dueOn(calSel).length ? `<div class="mo-list">${dueOn(calSel).map(x => item(x, calSel)).join('')}</div>` : '<p class="mo-lead">Nothing due that day.</p>'}` : '<h4 class="mo-sh4">Select a date</h4><p class="mo-lead">Tap a day to see what’s due.</p>';
    return seg + `<div class="mo-cal"><div class="mo-calh"><button type="button" data-mo-cm="-1" aria-label="Previous month">${I.back}</button><b>${MONTHS[m]} ${y}</b><button type="button" data-mo-cm="1" aria-label="Next month" class="nx">${I.back}</button></div>
      <div class="mo-calw">${WL.map(d => `<i>${d}</i>`).join('')}</div><div class="mo-calg">${cells}</div><p class="mo-calk"><i>2</i> Number of check-ins due</p></div>` + sel;
  }
  function openSub(k) {
    subKey = k; calSel = null; pinBuf = ''; pinFirst = null; if (k === 'deadlines') calView = null;
    paintSub(); sub.hidden = false; sub.classList.remove('on', 'up'); if (k === 'ach') sub.classList.add('up'); void sub.offsetWidth; sub.classList.add('on');
    setTimeout(() => { const b = sub.querySelector('.mo-back'); b && b.focus({ preventScroll: true }); }, reduce ? 0 : 300);
  }
  function paintSub() {
    const keep = sub.querySelector('.mo-sb') ? sub.querySelector('.mo-sb').scrollTop : 0;
    sub.setAttribute('aria-label', TITLES[subKey] || '');
    sub.innerHTML = `<header class="mo-sh">${subKey === 'ach' ? '' : `<button type="button" class="mo-back" data-mo-back aria-label="Back">${I.back}</button>`}<h2>${TITLES[subKey] || ''}</h2>${subKey === 'ach' ? `<button type="button" class="mo-x mo-back" data-mo-back aria-label="Close">${I.x}</button>` : ''}</header><div class="mo-sb">${subHTML(subKey)}</div>`;
    sub.querySelector('.mo-sb').scrollTop = keep;
    if (subKey === 'pin' && pinFirst !== null) pinPad();
  }
  function closeSub(now) {
    if (sub.hidden) return; sub.classList.remove('on'); subKey = null;
    setTimeout(() => { if (!subKey) sub.hidden = true; }, now || reduce ? 0 : 280);
    if (!page.hidden) paintPage();
  }
  // a PIN: four digits, twice
  function pinPad() {
    const pad = sub.querySelector('[data-mo-pinpad]'); if (!pad) return; pad.hidden = false;
    pad.innerHTML = `<p>${pinFirst ? 'Enter it once more' : 'Choose a 4-digit PIN'}</p><div class="mo-dots">${[0, 1, 2, 3].map(i => `<i${i < pinBuf.length ? ' class="on"' : ''}></i>`).join('')}</div>
      <div class="mo-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button type="button" data-mo-key="${k}">${k}</button>`).join('')}</div>`;
  }
  function pinKey(k) {
    if (k === '⌫') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 4) pinBuf += k;
    pinPad();
    if (pinBuf.length < 4) return;
    setTimeout(() => {
      if (!pinFirst) { pinFirst = pinBuf; pinBuf = ''; pinPad(); return; }
      if (pinFirst === pinBuf) { prefs.pin = true; pinFirst = null; pinBuf = ''; paintSub(); toast('PIN is on.'); }
      else { pinBuf = ''; pinFirst = ''; const p = sub.querySelector('.mo-dots'); p && p.classList.add('bad'); toast('Those didn’t match. Try again.'); setTimeout(() => { pinFirst = null; pinPad(); }, 500); }
    }, 180);
  }

  /* ---------- taps ---------- */
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('.tabbar [data-tab]'))) {
      if (el.dataset.tab === 'home' && tab === 'home') return;          // Home's own handlers (fold the road away) take it
      e.stopPropagation(); e.preventDefault();
      el.classList.remove('bounce'); void el.offsetWidth; el.classList.add('bounce');
      if (scr.dataset.phase !== 'home') { toast('Finish setting up first.'); return; }
      if (el.dataset.tab !== tab || el.dataset.tab === 'home') setTab(el.dataset.tab); else page.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    if (t.closest('.fab') && tab !== 'home') setTab('home');          // the + always works from Home
    if (!t.closest('.mo-page, .mo-sub')) return;
    e.stopPropagation();
    if (t.closest('[data-mo-how]')) return howOpen();
    if (t.closest('[data-mo-levels]')) return scr.__openLevels && scr.__openLevels();
    if (t.closest('[data-mo-ach]')) return openSub('ach');
    if (t.closest('[data-mo-back]')) return closeSub();
    if ((el = t.closest('[data-snd-tog]'))) { const on = !el.classList.contains('on'); el.classList.toggle('on', on); el.setAttribute('aria-checked', on); window.SFX && SFX.mute(!on); el.closest('.mo-ncard').querySelectorAll('.mo-snd').forEach(r => r.classList.toggle('off', !on)); if (on) SFX('soundOn'); return; }
    if ((el = t.closest('[data-mo-go]'))) {
      const k = el.dataset.moGo;
      if (k === 'create') { setTab('home'); setTimeout(() => scr.__obAdd && scr.__obAdd(), reduce ? 0 : 280); return; }
      if (k === 'rate') return toast('Thanks! This opens the App Store rating in the real app.');
      if (k === 'tutorial') return toast('The tutorial replays here in the real app.');
      return openSub(k);
    }
    if ((el = t.closest('[data-mo-share]'))) {
      const x = history()[+el.dataset.moShare]; if (!x) return;
      const txt = `${x.goal}: ${x.a === 'yes' ? 'done' : 'an honest no'} on ${fmt(x.date)}. Built with Leverage.`;
      scr.dispatchEvent(new CustomEvent('lev:shared')); if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else { try { navigator.clipboard && navigator.clipboard.writeText(txt).catch(() => {}); } catch (err) {} toast('Copied to share.'); }
      return;
    }
    if ((el = t.closest('[data-mo-mode]'))) { calMode = el.dataset.moMode; paintSub(); return; }
    if ((el = t.closest('[data-mo-cm]'))) { calView = new Date(calView.getFullYear(), calView.getMonth() + +el.dataset.moCm, 1); paintSub(); return; }
    if ((el = t.closest('[data-mo-day]'))) { calSel = +el.dataset.moDay; paintSub(); return; }
    if ((el = t.closest('[data-mo-tog]'))) {
      const k = el.dataset.moTog;
      if (k === 'pin') { if (prefs.pin) { prefs.pin = false; paintSub(); toast('PIN is off.'); } else { pinFirst = ''; pinBuf = ''; pinPad(); el.classList.add('on'); } return; }
      prefs[k] = !prefs[k]; paintSub(); return;
    }
    if ((el = t.closest('[data-mo-key]'))) return pinKey(el.dataset.moKey);
    if ((el = t.closest('[data-mo-pick]'))) {
      const k = el.dataset.moPick, v = el.dataset.v; prefs[k] = v; paintSub();
      if (k === 'lang' && v !== 'English') toast(`${v} arrives with the first translations.`);
      if (k === 'cur' && v !== 'USD') toast(`Pledges will show in ${v} in the real app.`);
      return;
    }
    if ((el = t.closest('[data-mo-theme]'))) { scr.__setTheme && scr.__setTheme(el.dataset.moTheme); paintSub(); return; }
    if (t.closest('[data-mo-auth]')) return toast('Sign-in comes with the real app.');
    if (t.closest('[data-mo-send]')) { const ta = sub.querySelector('[data-mo-msg]'); if (!ta.value.trim()) { ta.focus(); return; } ta.value = ''; toast('Sent. Thank you!'); return; }
    if ((el = t.closest('[data-mo-tipv]'))) { sub.querySelectorAll('[data-mo-tipv]').forEach(b => b.classList.toggle('on', b === el)); sub.querySelector('[data-mo-tipgo] .face').textContent = `Send $${el.dataset.moTipv} tip`; return; }
    if (t.closest('[data-mo-tipgo]')) return toast('Thank you! Tips go through the App Store in the real app.');
  }, true);
  sub.addEventListener('change', e => { const el = e.target.closest('[data-mo-time]'); if (el && el.value) { prefs[el.dataset.moTime] = el.value; paintSub(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sub.hidden) closeSub(); });
  // the theme can change from elsewhere: keep the row honest
  scr.addEventListener('theme', () => { if (tab === 'settings' && !page.hidden) paintPage(); if (subKey === 'theme') paintSub(); });
  scr.addEventListener('path:day', () => { if (!page.hidden) paintPage(); });
  scr.__moTab = setTab; scr.__achHTML = achHTML; scr.__achList = achList; scr.__streaks = streaks;

  /* ---------- Achievements live on Home now, right under your plant: a row of badges, tap to see them all ---------- */
  /* (moved into the Level sheet: the home card is off) */
  const hero = null;
  if (hero) {
    const ah = document.createElement('section'); ah.className = 'card3d ach-home'; ah.setAttribute('aria-label', 'Achievements');
    hero.after(ah);
    let open = false;
    const paintAch = () => {
      const achs = achList(), won = achs.filter(a => a.done);
      ah.classList.toggle('open', open);
      ah.innerHTML = `<button type="button" class="ah-head" data-ah-toggle aria-expanded="${open}"><span class="ah-t"><b>Achievements</b><small>${won.length} of ${achs.length} unlocked</small></span>
        <span class="ah-badges">${achs.slice().sort((a, b) => b.done - a.done).slice(0, 5).map(a => `<span class="ah-b${a.done ? ' won' : ''}" title="${esc(a.name)}">${a.ico}</span>`).join('')}</span><span class="ah-chev">${I.chev}</span></button>
        ${open ? `<div class="ah-list mo-achs">${achHTML()}</div>` : ''}`;
    };
    paintAch();
    ah.addEventListener('click', e => { if (!e.target.closest('[data-ah-toggle]')) return; e.stopPropagation(); open = !open; paintAch(); if (open) setTimeout(() => ah.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }), 60); });
    ['path:log', 'path:day', 'lv:up', 'path:start'].forEach(ev => scr.addEventListener(ev, () => setTimeout(paintAch, 80)));
    scr.__achOpen = () => { open = true; paintAch(); ah.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); };
  }
  let sndT = 0;
  scr.addEventListener('input', e => { const r = e.target.closest && e.target.closest('[data-snd-v]'); if (!r || !window.SFX) return; const v = r.value / 100, fx = r.dataset.sndV === 'vol'; if (fx) SFX.vol(v); else SFX.music(v);
    const now = performance.now(); if (now - sndT > 70) { sndT = now; SFX(fx ? 'volTick' : 'musTick'); } });
})();
