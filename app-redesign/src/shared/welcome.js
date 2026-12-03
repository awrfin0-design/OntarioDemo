/* Welcome, as one journey:
   1. Full screen: a seed. Tap it 3 times, the can sprays it each time, and it germinates into a sprout.
   2. The screen settles into the home: the sprout stands on its own above the cards, then "Congratulations, you have a sprout! My name is ..."
   3. The next steps appear. "Got it" opens a gift: the Project hub,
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
  const capMax = p => (p === 'week' ? 7 : p === 'fortnight' ? 14 : p === 'month' ? 30 : 365);
  const state = { goal: 'Hit the gym', type: DEFAULT, per: 'week', times: 3, why: 'to feel good', pledge: 5, grace: 7, waters: 0, phase: scr.dataset.phase || 'seed', busy: false };
  // every commitment you make: the first one is the goal you watered; more come from the + button
  const commits = [];
  let folders = [];
  const noun = (n, c = state) => c.type.noun[n === 1 ? 0 : 1];
  const PERW = { day: 'day', week: 'week', fortnight: '2 weeks', month: 'month', year: 'year' };
  const timesLabel = (t, c = state) => (c.per === 'day' ? (c.dose > 1 ? `${c.dose}x a day` : 'Every day') : c.per === 'fortnight' ? `${t}x every 2 weeks` : `${t}x a ${c.per}`);
  const money = (c = state) => '$' + c.pledge;
  const map = q('[data-pp-map]');
  // one commitment, from onboarding answers (or the link)
  function mk(o, start) {
    const goal = (o.goal || 'Hit the gym').trim().slice(0, 40).replace(/^./, c => c.toUpperCase());
    const type = classify(goal);
    const per = PERS.test(o.per) ? o.per : type.times >= 7 ? 'day' : 'week';
    const t = parseInt(o.times, 10) > 0 ? Math.min(capMax(per), parseInt(o.times, 10)) : 0;
    return { goal, type, per, start: start || 0, folder: '', quick: !!o.quick, due: [], dose: per === 'day' ? Math.max(1, Math.min(12, t || 1)) : 1,
      times: per === 'day' ? 7 : t || (per === 'week' ? type.times : per === 'fortnight' ? type.times * 2 : per === 'month' ? 12 : 100),
      why: o.why ? (/^(to|so)\b/i.test(o.why) ? o.why : 'to ' + o.why) : /^hit the gym$/i.test(goal) ? 'to feel good' : 'Just started',
      pledge: o.pledge != null && o.pledge !== '' ? Math.max(0, o.pledge | 0) : 5, grace: o.grace || 7 };
  }
  // the daily question asks about exactly what you committed to: "Sleep by 10pm" -> "Did you sleep by 10pm"
  function askFor(c) {
    const g = c.goal.trim(), low = g.replace(/^./, x => x.toLowerCase()), w = low.split(/\s+/)[0];
    if (/^(quit|stop|no|don'?t|never|avoid|cut)\b/i.test(g)) return c.type.ask && /free$/.test(c.type.ask) ? c.type.ask : `Did you stick to “${low}”`;
    if (/^be$/.test(w)) return 'Were you ' + low.replace(/^be\s+/, '');
    if (/^(more|less|daily|better)$/.test(w) || /(ing|tion|ment|ness)$/.test(w)) return `Did you stick to ${low}`;
    return 'Did you ' + low;
  }
  const commitText = c => `You committed to ${c.per === 'day' ? (c.dose > 1 ? `${c.dose} times a day, every day` : 'every day') : c.times + ' ' + noun(c.times, c) + (c.per === 'fortnight' ? ' every 2 weeks' : ' a ' + c.per)}`;
  // what the road, the Today list and the cards read
  scr.__commits = () => commits.map(c => ({ goal: c.goal, per: c.per, times: c.times, start: c.start, pledge: c.pledge, grace: c.grace, why: c.why, quick: c.quick, dose: c.dose || 1, ask: askFor(c), commit: commitText(c) }));
  // the road's header shows whichever commitment it's open on
  function showHeader(i) {
    const c = commits[i] || commits[0];
    q('[data-pp-name]').textContent = c.goal;
    q('[data-pp-sub]').textContent = c.why;
    q('[data-pp-times]').textContent = c.per === 'day' ? (c.dose > 1 ? `${c.dose} times a day` : 'Every day') : `${c.times} times per ${PERW[c.per]}`;
    qa('[data-stake]').forEach(e => { e.textContent = c.pledge ? `${money(c)} on the line` : 'No money on the line'; });
    scr.dataset.money = c.pledge;
    map.dataset.active = commits.indexOf(c); map.dataset.per = c.per; map.dataset.times = c.times;
    map.dataset.ask = askFor(c);
    map.dataset.commit = commitText(c);
  }
  // the goal comes from onboarding (or the link: ?goal=Quit%20smoking&per=day|week|month|year&times=N&also=A,B)
  function setGoal(o) {
    const keep = commits[0], c = mk(Object.assign({ pledge: keep ? keep.pledge : 5 }, o), 0);
    commits[0] = c;
    Object.assign(state, { goal: c.goal, type: c.type, per: c.per, times: c.times, why: c.why, pledge: c.pledge, grace: c.grace });
    q('[data-intro-goal]').textContent = state.goal;
    showHeader(0);
  }
  try {
    const sp = new URLSearchParams(location.search);
    setGoal({ goal: sp.get('goal') || '', per: sp.get('per'), times: sp.get('times') });
    (sp.get('also') || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 3).forEach(x => commits.push(mk({ goal: x.slice(0, 32), per: 'day', quick: true, pledge: state.pledge }, 0)));
  } catch (e) { setGoal({}); }
  document.title = 'Welcome';
  const setPhase = p => { state.phase = p; scr.dataset.phase = p; };
  // onboarding hands over here: your answers become the seed you water
  scr.__startSeed = o => { if (o) setGoal(o); setPhase('seed'); };
  const k = () => scr.getBoundingClientRect().width / scr.offsetWidth || 1;          // the phone frame may be scaled
  const local = el => { const r = el.getBoundingClientRect(), s = scr.getBoundingClientRect(), kk = k(); return { x: (r.left - s.left) / kk, y: (r.top - s.top) / kk, w: r.width / kk, h: r.height / kk }; };

  /* ================= XP and levels (1 to 99) ================= */
  const need = lv => 100 + (lv - 1) * 25;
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
    const pct = Math.min(100, xp.cur / need(xp.lv) * 100);
    qa('[data-lv]').forEach(e => { e.textContent = xp.lv; });
    qa('[data-lv-name]').forEach(e => { e.textContent = nameOf(xp.lv); });
    qa('[data-xp-need]').forEach(e => { e.textContent = need(xp.lv); });
    qa('.xp-bar').forEach(b => b.setAttribute('aria-valuenow', Math.round(pct)));
    qa('[data-xp-fill]').forEach(f => {
      if (!animate) f.style.transition = 'none';
      f.style.width = pct + '%';
      if (!animate) { void f.offsetWidth; f.style.transition = ''; }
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
    chip.className = 'xp-fly' + (n < 0 ? ' neg' : ''); chip.innerHTML = `<b>${n < 0 ? '−' + -n : '+' + n} XP</b>${label ? `<span>${esc(label)}</span>` : ''}`;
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
  function award(n, from, label) { xpChain = xpChain.then(() => grant(n, from, label)).catch(() => {}); return xpChain; }
  // a failed week costs XP: a red chip flies in and the bar drains (never below 0, never a level down)
  function lose(n, from, label) { xpChain = xpChain.then(() => drain(n, from, label)).catch(() => {}); return xpChain; }
  async function drain(n, from, label) {
    const bar = liveBar();
    if (bar && from && !reduce) await fly(-n, label, from, bar);
    const was = xp.cur; xp.cur = Math.max(0, xp.cur - n);
    paintXP(true); countUp(was, xp.cur);
    qa('.xp-bar').forEach(b => { b.classList.remove('gain', 'loss'); void b.offsetWidth; b.classList.add('loss'); });
    await wait(reduce ? 0 : 900);
  }
  async function grant(n, from, label) {
    const bar = liveBar();
    if (bar && from && !reduce) await fly(n, label, from, bar);
    let left = n;
    while (left > 0) {
      const add = Math.min(need(xp.lv) - xp.cur, left), was = xp.cur;
      xp.cur += add; left -= add;
      paintXP(true); countUp(was, xp.cur);
      const b = liveBar(); if (b) { b.classList.remove('gain'); void b.offsetWidth; b.classList.add('gain'); }
      await wait(750);
      if (xp.cur >= need(xp.lv)) {
        xp.lv = Math.min(99, xp.lv + 1); xp.cur = 0;
        await levelUp(xp.lv);
        paintXP(false); qa('[data-xp-now]').forEach(e => { e.textContent = 0; });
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
    const cel = q('.cel');
    while (cel && !cel.hidden) await wait(250);                            // let a week's celebration finish first
    q('[data-lu-num]').textContent = lv;
    q('[data-lu-name]').textContent = nameOf(lv);
    q('[data-lu-mod]').textContent = modText(lv);
    q('[data-lu-note]').textContent = UNLOCKS[lv] ? `Unlocked: ${UNLOCKS[lv]}` : `${need(lv)} XP to level ${lv + 1}`;
    lvl.hidden = false; lvl.classList.remove('on', 'out', 'grown'); void lvl.offsetWidth; lvl.classList.add('on');
    const gl = sproutGl(), home = gl ? gl.parentNode : q('[data-hero-slot]');
    await wait(1050);                                                       // the screen has filled
    if (gl) { luStage.appendChild(gl); gl.classList.remove('lu-in'); void gl.offsetWidth; gl.classList.add('lu-in'); }
    await wait(900);
    if (gl) { gl._setStage && gl._setStage(stageFor(lv)); gl._poke && gl._poke(true); }
    lvl.classList.add('grown');
    UI.burst && UI.burst(luStage, 60, 10);
    setTimeout(() => { UI.rain && UI.rain(scr, 120); }, reduce ? 0 : 200);
    qa('[data-lvl-chip]').forEach(c => { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); });
    await new Promise(r => { const done = () => { lvl.removeEventListener('click', done); clearTimeout(t); r(); }; const t = setTimeout(done, reduce ? 300 : 3400); lvl.addEventListener('click', done); });
    lvl.classList.add('out');
    await wait(650);
    if (gl) { gl.classList.remove('lu-in'); home.appendChild(gl); gl.classList.remove('settle'); void gl.offsetWidth; gl.classList.add('settle'); }
    lvl.hidden = true; lvl.classList.remove('on', 'out', 'grown');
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
    sheet.hidden = false; sheet.classList.remove('on'); void sheet.offsetWidth; sheet.classList.add('on');
    setTimeout(() => q('[data-levels-close]').focus({ preventScroll: true }), reduce ? 0 : 350);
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
    intro.classList.add('sprouted');
    setTimeout(() => UI.burst && UI.burst(q('.intro-stage'), 90, 11), reduce ? 0 : 150);
    await wait(1700);
    toHome();
  }

  /* ================= 2. Into the card, then the next steps ================= */
  const homeView = q('[data-view="home"]'), pathView = q('[data-view="path"]');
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
  const cleanName = v => v.trim().replace(/\s+/g, ' ').replace(/^./, c => c.toUpperCase());
  const syncName = () => q('[data-name-next]').classList.toggle('dim', !cleanName(nameIn.value));
  const fitName = () => { nameIn.style.width = Math.max(3, nameIn.value.length + 1) + 'ch'; };
  nameIn.addEventListener('input', () => { syncName(); fitName(); });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitName(); } });
  async function submitName() {
    const n = cleanName(nameIn.value), nc = q('[data-name-card]');
    if (!n || nc.classList.contains('out')) { if (!n) { nameIn.classList.remove('bad'); void nameIn.offsetWidth; nameIn.classList.add('bad'); nameIn.focus(); } return; }
    state.name = n; nameIn.blur();
    q('[data-hello]').textContent = `Hi, ${n}`;
    nc.classList.add('out');
    await wait(420);
    nc.hidden = true;
    award(15, q('[data-hello]'), 'Name added');
    await wait(700);
    showSteps();
  }
  fitName();
  /* ---------- Next steps: during the welcome, today and tomorrow. Once your hub is yours, the card stays as a quiet
     "Up next": today, tomorrow, then your next check-in. There is always a next thing to do, and every date is tappable. ---------- */
  let stepsMode = 'intro', stepsSig = '';
  const WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const TICK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const dayDate = n => (scr.__pathDate ? scr.__pathDate(n) : new Date(2026, 11, 2 + n));
  function stepsData() {
    const T = scr.__pathDay ? scr.__pathDay() : 0;
    if (stepsMode === 'intro') {
      const unit = state.per === 'day' ? 'day' : noun(1);
      return [{ d: T, top: 'Today', text: `Log your first ${unit}`, cls: 'next', xp: '+25 XP', j: 0 },
        { d: T + 1, top: 'Tomorrow', text: 'Check in again', cls: 'later', xp: '+25 XP', j: 0 }];
    }
    const t = scr.__pathToday && scr.__pathToday(), cs = scr.__commits(); if (!t || !cs.length) return [];
    const live = cs.map((c, j) => j).filter(j => t.live[j]), rows = [];
    const c0 = cs[0], dayN = (c, d) => d - (c.start || 0) + 1;
    // today
    const unstarted = live.filter(j => !t.started[j]), todo = live.filter(j => t.started[j] && !t.ans[j]);
    if (unstarted.length) rows.push({ d: T, top: 'Today', text: `Press Start on “${cs[unstarted[0]].goal}”`, cls: 'next', xp: '+10 XP', j: unstarted[0] });
    else if (todo.length) rows.push({ d: T, top: 'Today', text: todo.length === 1 ? `Log ${cs[todo[0]].goal}` : `Log ${todo.length} commitments`, cls: 'next', xp: `+${25 * todo.length} XP`, j: todo[0] });
    else rows.push({ d: T, top: 'Today', text: 'All logged for today', cls: 'next done', done: true, j: 0 });
    // tomorrow: what still needs doing this period, or simply the next day on the road
    const short = live.map(j => ({ j, i: t.info[j] })).filter(o => cs[o.j].per !== 'day' && o.i && o.i.yes < o.i.target && o.i.to >= T + 1 && o.i.yes + o.i.left >= o.i.target);
    if (short.length) { const o = short[0], n = o.i.target - o.i.yes; rows.push({ d: T + 1, top: 'Tomorrow', text: `${cs[o.j].goal}: ${n} more this ${o.i.unit}`, cls: 'later', xp: '+25 XP', j: o.j }); }
    else rows.push({ d: T + 1, top: 'Tomorrow', text: `Check in for Day ${dayN(c0, T + 1)}`, cls: 'later', xp: '+25 XP', j: 0 });
    // then: the next check-in on the first road (never on today or tomorrow)
    const i0 = t.info[0];
    if (i0) {
      let nx = i0;
      while (nx.to <= T + 1 && scr.__pathInfo) nx = scr.__pathInfo(0, nx.to + 1);
      const end = nx.to, lab = nx.label || `Week ${nx.pi + 1}`;
      rows.push({ d: end, top: lab, text: `${lab} check-in${c0.pledge ? ` · $${c0.pledge} on the line` : ''}`, cls: 'later end', xp: '+60 XP', j: 0, kind: 'end' });
    }
    return rows;
  }
  function paintSteps() {
    const card = q('[data-steps-card]'); if (!card || card.hidden) return;
    const rows = stepsData(), sig = stepsMode + JSON.stringify(rows);
    if (sig === stepsSig) return; stepsSig = sig;
    card.classList.toggle('settled', stepsMode === 'live');
    card.querySelector('.steps-lbl').textContent = stepsMode === 'live' ? 'Up next' : 'Your next steps';
    q('[data-steps]').innerHTML = rows.map((o, i) => {
      const dt = dayDate(o.d), wd = WD3[dt.getDay()];
      return `<li class="step3 ${o.cls}" style="--k:${i}">
        <button class="cal" type="button" data-cal="${o.d}" data-cal-j="${o.j}" data-cal-k="${o.kind || 'day'}" aria-label="${o.top}, ${wd} ${MON3[dt.getMonth()]} ${dt.getDate()}: open on your path"><i>${esc(o.top)}</i><b>${dt.getDate()}</b><em>${wd}</em></button>
        <b class="s-t">${esc(o.text)}</b><span class="s-xp">${o.done ? TICK : o.xp}</span></li>`;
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
    if (!ready()) { app && app.toast(stepsMode === 'intro' ? 'Tap “Got it” to unlock your path first.' : 'Claim your project hub first.'); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; }
    const j = +el.dataset.calJ || 0;
    openPath(j);
    setTimeout(() => scr.__pathGo && scr.__pathGo(+el.dataset.cal, el.dataset.calK), reduce ? 0 : 80);
  }
  async function ack(btn) {
    if (btn.disabled) return;
    btn.disabled = true; btn.classList.add('ok');
    btn.querySelector('.face').innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg> Got it';
    await award(20, btn, 'Next steps');
    q('[data-steps-card]').classList.add('acked');
    await wait(500);
    openReward();
  }

  /* ================= 3. Reward unlocked: your project hub ================= */
  // nothing opens on its own: claim it, the reward drops into your home, the page runs down to it and it shines until you tap it
  const reward = q('[data-reward]');
  let hubNew = false;
  function openReward() {
    q('[data-reward-body]').textContent = `Your whole path for ${state.goal}, one day at a time.`;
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
    stepsMode = 'live'; const sc = q('[data-steps-card]'); if (sc) { sc.classList.remove('acked'); sc.classList.add('acked'); } showSteps();
    home.scrollTo({ top: home.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    await wait(700);
    await award(30, card, 'Project hub');
  }
  const TODAY_BTN = `<button class="today-btn" type="button" data-today hidden aria-label="Today: log all your commitments"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Today <b data-today-n>0/1</b></button>`;
  const ORG_BTN = `<button class="org-btn" type="button" data-org aria-label="Organize your commitments into folders"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>Organize</button>`;
  scr.__lv = () => xp.lv;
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
  const KIND = { day: 'Daily', week: 'Weekly', fortnight: 'Every 2 weeks', month: 'Monthly', year: 'Yearly' };
  const kindIco = per => `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KG[per] || KG.week}</svg>`;
  // what the kind means for you: how many days out of the period
  const desc = c => (c.per === 'day' ? (c.dose > 1 ? `${c.dose}x every day` : 'Every day counts') : c.per === 'week' ? `${c.times} of 7 days` : c.per === 'fortnight' ? `${c.times} of 14 days` : c.per === 'month' ? `${c.times}x a month` : `${c.times} a year`);
  const target = c => (c.per === 'day' ? 7 : c.per === 'week' ? Math.min(7, c.times) : c.per === 'fortnight' ? Math.min(14, c.times) : c.per === 'month' ? Math.min(30, c.times) : c.times);
  // the ring's track is cut into one notch per check-in the period asks for: 7 for a daily goal, 3 for 3x a week...
  function ring(j, c) {
    const now = scr.__pathPeriod ? scr.__pathPeriod(j) : null, y = now ? now.yes : 0, tg = now ? now.target : target(c);
    const n = Math.min(14, tg), g = n > 1 ? 3 : 0, d = 100 / n - g;
    return `<span class="ring kr"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="${d.toFixed(2)} ${g}"/><circle class="val" data-c-ring="${j}" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="${Math.min(1, y / tg) * 100} 100"/></svg><b data-c-done="${j}">${y}/${tg}</b></span>`;
  }
  function card(c, j, k) {
    const due = c.due.reduce((n, x) => n + x.pledge, 0);
    return `<div class="card3d commit map-card k-${c.per}${hubNew && j === 0 ? ' shine' : ''}${c.fresh ? ' shine fresh' : ''}" role="button" tabindex="0" data-open-path="${j}" data-tilt3d style="--k:${k}" aria-label="Open the path for ${esc(c.goal)}">
        ${ring(j, c)}
        <span class="t"><b>${esc(c.goal)}</b><span class="kind"><i class="kd">${kindIco(c.per)}${KIND[c.per]}</i><em>${esc(desc(c))}</em></span></span>
        <span class="r">${due ? `<button class="c-due" type="button" data-release-open="${j}" aria-label="Release $${due} for ${esc(c.goal)}">$${due} due</button>` : `<button class="c-stake" type="button" data-edit-pledge="${j}" aria-label="Pledge for ${esc(c.goal)}: $${c.pledge}. Tap to change.">$${c.pledge}</button>`}${CHEV}</span>
        ${hubNew && j === 0 ? '<span class="c-hint" aria-hidden="true">Tap to explore your path</span>' : ''}
      </div>`;
  }
  const open = new Set();                                                  // folders you've opened
  function buildMapCard() {
    const lv4 = true, loose = commits.map((c, j) => [c, j]).filter(([c]) => !c.folder || !folders.includes(c.folder));
    let k = 0;
    q('[data-map-slot]').innerHTML = `<div class="sec commit-sec"><h3>Commitments</h3><span data-active>${commits.length}</span>${ORG_BTN}${TODAY_BTN}</div>
      <div class="commit-stack">
      ${loose.map(([c, j]) => card(c, j, k++)).join('')}
      ${lv4 ? folders.map(f => {
        const inside = commits.map((c, j) => [c, j]).filter(([c]) => c.folder === f), on = open.has(f);
        return `<div class="fold${on ? ' open' : ''}" style="--k:${k++}"><button class="fold-h" type="button" data-fold="${esc(f)}" aria-expanded="${on}">${FOLDER}<b>${esc(f)}</b><span>${inside.length}</span>${CHEV}</button>
          <div class="fold-b">${inside.length ? inside.map(([c, j]) => card(c, j, 0)).join('') : '<p class="fold-empty">Empty. Move commitments here from Organize.</p>'}</div></div>`;
      }).join('') : ''}
      </div>`;
    qa('.map-card').forEach(tilt3d);
    if (scr.__pathRender) scr.__pathRender();                          // the hub is ready with your goal before it opens
    if (scr.__todayPaint) scr.__todayPaint();
    return q('.map-card');
  }
  const FOLDER = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
  // a new commitment from the + flow
  scr.__addCommitment = async o => {
    const today = scr.__pathDay ? scr.__pathDay() : 0, c = mk(o, today);
    c.fresh = true; commits.push(c);
    if (scr.classList.contains('on-path')) closePath();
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
  const relMax = () => rlSlide.clientWidth - rlKnob.offsetWidth - 12;
  const relAt = x => { rlKnob.style.transform = `translateX(${x}px)`; rlFill.style.width = (x + rlKnob.offsetWidth + 6) + 'px'; };
  function relMode(m) { rel.dataset.mode = m; q('[data-rl-ok]').hidden = m === 'due'; rlSlide.hidden = m !== 'due'; q('[data-rl-later]').hidden = m !== 'due'; }
  function relShow(it) {
    relCur = it; const c = commits[it.j] || commits[0], amt = it.pledge;
    q('[data-rl-kick]').textContent = it.missed ? `Missed · ${c.goal}` : `${c.goal} · ${it.date}`;
    if (it.missed && amt > 0) {
      q('[data-rl-h]').textContent = `Release $${amt}`;
      q('[data-rl-p]').innerHTML = (c.per === 'day' ? `You didn’t ${esc(c.goal.replace(/^./, x => x.toLowerCase()))} on ${it.date}. On your honor, release the <b>$${amt}</b> you pledged.`
        : `This ${it.unit} ${it.ended ? 'ended short of' : 'can’t reach'} <b>${it.target}</b> (${it.yes} of ${it.target}). On your honor, release the <b>$${amt}</b> you pledged.`)
        + (it.first ? `<span class="rl-cost">−${PENALTY} XP · your plant wilts a little</span>` : '');
      q('[data-rl-later]').textContent = `Not now · you have ${c.grace} day${c.grace === 1 ? '' : 's'}`;
      rlSlide.classList.remove('ok', 'snap'); rlSlide.querySelector('.sl-lbl').textContent = `Slide to release $${amt}`; relMode('due');
    } else {
      const need = Math.max(0, it.target - it.yes);
      q('[data-rl-h]').textContent = it.missed ? 'Nothing to release' : 'Still in reach';
      q('[data-rl-p]').innerHTML = it.missed ? 'No money was on the line for this one. Being honest still counts.' + (it.first ? `<span class="rl-cost">−${PENALTY} XP · your plant wilts a little</span>` : '')
        : `No funds due. <b>${need} more</b> this ${it.unit} and your <b>$${amt}</b> stays yours · ${it.left} day${it.left === 1 ? '' : 's'} left.`;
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
    const c = commits[relCur.j], amt = relCur.pledge;
    relAt(relMax()); rlSlide.classList.add('ok'); rlSlide.querySelector('.sl-lbl').textContent = 'Released';
    if (relCur.fromDue) c.due.splice(c.due.indexOf(relCur.src), 1);
    rel.classList.add('done');
    q('[data-rl-h]').textContent = `$${amt} released`;
    q('[data-rl-p]').innerHTML = 'Thank you for keeping your word. That’s what makes the pledge work, and your next one count.';
    setTimeout(() => { relMode('ok'); q('[data-rl-ok]').focus({ preventScroll: true }); }, reduce ? 0 : 700);
    award(15, q('.rl-card'), 'Kept your word');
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
  const busyFx = () => ['[data-lvlup]', '[data-streakfx]', '.cel'].some(sl => { const el = q(sl); return el && !el.hidden; });
  /* ---------- Your plant's health: every failed period wilts it a little more; days you show up bring it back ---------- */
  const PENALTY = 30;
  let wilt = 0;
  function setWilt(v, show) {
    wilt = Math.max(0, Math.min(1, v));
    qa('[data-gl="sprout-blue"]').forEach(g => g._wilt && g._wilt(wilt));
    scr.dataset.wilt = wilt > .5 ? 'bad' : wilt > 0 ? 'some' : '';
    if (show) qa('[data-pp-hero], [data-hero-slot]').forEach(h => { h.classList.remove('wither'); void h.offsetWidth; h.classList.add('wither'); setTimeout(() => h.classList.remove('wither'), 2600); });
  }
  scr.__wilt = v => (v == null ? wilt : setWilt(v, true));
  scr.addEventListener('path:log', e => { if (e.detail.a === 'yes' && wilt > 0) setWilt(wilt - .06); });
  async function penalize(it) {
    const from = q('[data-pp-hero]') && q('[data-pp-hero]').offsetParent ? q('[data-pp-hero]') : (q('[data-hero-slot]') || scr);
    setWilt(wilt + .25, true);
    await lose(PENALTY, from, it.per === 'day' ? 'Missed a day' : `${it.unit.replace(/^./, x => x.toUpperCase())} missed`);
  }
  scr.addEventListener('path:miss', async e => {
    const it = Object.assign({}, e.detail);
    await wait(150); while (busyFx()) await wait(250);
    if (it.first) await penalize(it);
    if (rel.hidden) relShow(it); else relQ.push(it);
  });

  /* ---------- The ring: hover (or tap the one on the road) to see the period day by day, and what a miss costs ---------- */
  const pop = document.createElement('div'); pop.className = 'ring-pop'; pop.hidden = true; pop.setAttribute('role', 'tooltip'); pop.id = 'ringPop'; scr.appendChild(pop);
  let popFor = null, popT = 0;
  const PCK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const PXX = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function popHTML(w) {
    const hit = w.yes >= w.target, dead = !hit && w.yes + w.left < w.target, daily = w.per === 'day';
    const head = `<div class="rp-h"><span>${esc(w.label)} <i>${esc(w.range)}</i></span><b>${w.yes}/${w.target}</b></div>`;
    const days = `<div class="rp-days${w.days.length > 7 ? ' many' : ''}">${w.days.map(x => `<span class="rp-d ${x.a || (x.future ? 'fut' : x.today ? 'now' : 'open')}" title="Day ${x.n} · ${x.wd} ${x.date}"><i>${x.wd.slice(0, 2)}</i><b>${x.a === 'yes' ? PCK : x.a === 'no' ? PXX : x.n}</b></span>`).join('')}</div>`;
    const status = hit ? `<p class="rp-s ok">${daily ? 'Perfect week' : esc(w.label) + ' hit'}. Your $${w.pledge} stays yours.</p>`
      : dead || w.failed ? `<p class="rp-s bad">${esc(w.label)} missed · ${w.yes} of ${w.target}</p>`
      : `<p class="rp-s"><b>${w.target - w.yes} more</b> to hit ${w.target} · ${w.left} day${w.left === 1 ? '' : 's'} left</p>`;
    const cost = hit ? '' : `<p class="rp-c"><span class="rp-w" aria-hidden="true">!</span><span>${daily ? 'Miss a day' : `Miss ${w.target}`}: ${w.pledge ? `<b>$${w.pledge}</b> released, ` : ''}<b>−${PENALTY} XP</b> and your plant wilts.</span></p>`;
    return head + days + status + cost;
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
  scr.addEventListener('pointerover', e => { const el = ringEl(e.target); if (el && e.pointerType !== 'touch' && el !== popFor) popShow(el); });
  scr.addEventListener('pointerout', e => { const el = ringEl(e.target); if (el && !el.contains(e.relatedTarget)) popHide(); });
  scr.addEventListener('focusin', e => { const el = ringEl(e.target); if (el) popShow(el); });
  scr.addEventListener('focusout', e => { if (ringEl(e.target)) popHide(); });
  scr.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) popHide(true); });
  scr.addEventListener('path:log', () => { if (popFor && !pop.hidden) setTimeout(() => popFor && popShow(popFor), 60); });
  const ppRing = q('.pp-ring'); if (ppRing) { ppRing.tabIndex = 0; ppRing.setAttribute('role', 'button'); ppRing.setAttribute('aria-label', 'This period, day by day'); }

  /* ================= The map (project path): opens in place, Back returns home ================= */
  function openPath(i = 0) {
    const c = commits[i]; if (!c) return;
    if (c.fresh || (i === 0 && hubNew)) { c.fresh = false; if (i === 0) hubNew = false; buildMapCard(); }
    showHeader(i);
    scr.classList.add('on-path'); pathView.setAttribute('aria-hidden', 'false'); homeView.setAttribute('aria-hidden', 'true');
    pathView.scrollTop = 0;
    const gl = sproutGl(); if (gl && !gl.closest('[data-lu-stage]')) { q('[data-pp-hero]').appendChild(gl); gl.dataset.zoom = '.55'; gl.dataset.mini = '1'; }   // your plant comes along, at the top of the road
    if (scr.__pathOpen) scr.__pathOpen(i); else if (scr.__pathRender) scr.__pathRender();
    setTimeout(() => scr.__pathIgnite && scr.__pathIgnite(), reduce ? 0 : 350);
    setTimeout(() => { const m = q('[data-pp-map]'); m && m.focus({ preventScroll: true }); }, reduce ? 0 : 500);
  }
  function closePath() {
    popHide(true);
    scr.classList.remove('on-path'); pathView.setAttribute('aria-hidden', 'true'); homeView.setAttribute('aria-hidden', 'false');
    const gl = sproutGl(); if (gl && gl.closest('[data-pp-hero]')) { q('[data-hero-slot]').appendChild(gl); gl.dataset.zoom = '.74'; gl.dataset.mini = ''; }
  }

  /* ---------- Taken before the shared screens get them: the + makes a new commitment, the $ chip edits the pledge ---------- */
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('.pp-ring'))) { e.stopPropagation(); if (popFor === el && !pop.hidden) popHide(true); else popShow(el); return; }
    if (!pop.hidden && !t.closest('.ring-pop')) popHide(true);
    if ((el = t.closest('.fab'))) {
      e.stopPropagation(); e.preventDefault();
      el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn'); setTimeout(() => el.classList.remove('turn'), 600);
      if (!ready()) { app && app.toast('Unlock your project hub first. It’s right after your next steps.'); return; }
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
    if ((el = t.closest('[data-org]'))) { el.classList.remove('new'); paintOrg(); showSheet(orgSheet); return; }
    if ((el = t.closest('[data-cal]'))) { calOpen(el); return; }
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
})();
