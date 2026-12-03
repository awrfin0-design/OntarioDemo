/* Welcome: you land on your home with a seed. Water it three times, it sprouts and your goal goes live,
   tell us your name, and the home fills in. Tap your goal to open its path; Back brings you home. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const app = scr.__app, UI = window.LeverageUI || {};
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const reduce = !!UI.reduce;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (UI.palette) UI.palette(['#2F6FED', '#5E94FA', '#8DB8FF', '#BFD5FF', '#FFFFFF', '#1D4ED8']);   // blue and white only

  /* ---------- Icons (all drawn in the same blue style) ---------- */
  const P = {
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    food: '<path d="M7 3v8a3 3 0 0 0 3 3v7M10 3v8M4 3v8a3 3 0 0 0 3 3M17 3c-2 2-3 5-3 8h3v10"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 2v4M7 12l3-4 4 1 2 3 3 1M12 9l-1 6"/>',
    stretch: '<circle cx="12" cy="4" r="2"/><path d="M4 9l8 2 8-2M12 11v5l-4 5M12 16l4 5"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
    drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
    wallet: '<path d="M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2"/>',
    mountain: '<path d="M3 20l6-10 4 6 2-3 6 7z"/><path d="M9 10l1.5 2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    nosmoke: '<path d="M3 15h12v3H3zM18 15v3M21 15v3M3 3l18 18"/>',
    noglass: '<path d="M7 3h10l-1 9a4 4 0 0 1-8 0zM12 16v5M8 21h8M3 3l18 18"/>',
    run: '<circle cx="15" cy="4" r="2"/><path d="M6 21l3-6 3 2 1 4M5 11l4-3 4 1 2 3h4M10 8l-1 7"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  const ic = (k, n = 22, w = 2.2) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || P.star}</svg>`;
  P.lock = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';

  /* ---------- The goal comes from app onboarding (Hit the gym by default; try ?goal=Quit%20smoking).
     The app reads what kind of goal it is so it counts progress in the right unit. ---------- */
  const TYPES = [
    { id: 'smoke', ask: 'Were you smoke-free', re: /smok|cigar|vap(e|ing)|nicotine|tobacco/i, times: 7, noun: ['smoke-free day', 'smoke-free days'] },
    { id: 'drink', ask: 'Were you alcohol-free', re: /alcohol|beer|wine|sober|booze|drinking/i, times: 7, noun: ['alcohol-free day', 'alcohol-free days'] },
    { id: 'climb', ask: 'Did you train', re: /climb|mountain|hik(e|ing)|trek|summit|peak|trail/i, times: 4, noun: ['training session', 'training sessions'] },
    { id: 'run', ask: 'Did you get your run in', re: /\brun|jog|marathon|\b(5|10)k\b|cycl|bik(e|ing)|swim|cardio/i, times: 3, noun: ['run', 'runs'] },
    { id: 'gym', re: /gym|work ?out|lift|weights|strength|fitness|exercise|train/i, times: 3, noun: ['session', 'sessions'] },
    { id: 'sleep', ask: 'Did you sleep well', re: /sleep|bed ?time|insomnia|wake up/i, times: 7, noun: ['good night', 'good nights'] },
    { id: 'mind', ask: 'Did you do your session', re: /meditat|anxi|stress|journal|mindful|calm|breath/i, times: 5, noun: ['session', 'sessions'] },
    { id: 'diet', ask: 'Did you stay on plan', re: /diet|weight|eat|nutrition|sugar|calori|meal|food/i, times: 5, noun: ['on-plan day', 'on-plan days'] },
    { id: 'learn', ask: 'Did you study', re: /read|book|study|learn|language|spanish|french|course|exam/i, times: 5, noun: ['study session', 'study sessions'] },
    { id: 'money', ask: 'Did you stick to your budget', re: /sav(e|ing)|money|budget|debt|invest|spend/i, times: 7, noun: ['saving day', 'saving days'] },
    { id: 'create', re: /writ|code|coding|business|music|guitar|piano|paint|draw|practice|design/i, times: 5, noun: ['session', 'sessions'] }
  ];
  const DEFAULT = { id: 'other', times: 3, noun: ['check-in', 'check-ins'] };
  const classify = text => TYPES.find(t => t.re.test(text)) || DEFAULT;

  /* ---------- Dates (the prototype's "today" is Wed, Dec 2) ---------- */
  const TODAY = new Date(2026, 11, 2);
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmt = d => `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  // the goal's period comes from onboarding: per day, week, month or year
  const timesLabel = t => (state.per === 'day' ? 'Every day' : `${t}x a ${state.per}`);

  /* ---------- State: nothing is remembered between visits ---------- */
  let goalText = 'Hit the gym';
  try { const g = new URLSearchParams(location.search).get('goal'); if (g && g.trim()) goalText = g.trim().slice(0, 40).replace(/^./, c => c.toUpperCase()); } catch (e) {}
  const type = classify(goalText);
  let per = type.times >= 7 ? 'day' : 'week', perTimes = 0;
  try {
    const sp = new URLSearchParams(location.search), p = sp.get('per'), t = parseInt(sp.get('times'), 10);
    if (/^(day|week|month|year)$/.test(p)) per = p;
    if (t > 0) perTimes = Math.min(per === 'week' ? 7 : per === 'month' ? 30 : 365, t);
  } catch (e) {}
  const state = { name: '', goal: goalText, type, per, times: per === 'day' ? 7 : perTimes || (per === 'week' ? type.times : per === 'month' ? 12 : 100), why: /^hit the gym$/i.test(goalText) ? 'to feel good' : 'Just started', waters: 0, phase: 'seed' };
  const noun = n => type.noun[n === 1 ? 0 : 1];

  /* ---------- Fill in the goal everywhere it shows ---------- */
  const meta = `<b>${esc(state.goal)}</b> &middot; ${timesLabel(state.times).toLowerCase()} &middot; $5 on the line`;
  q('[data-goal-meta]').innerHTML = meta;
  q('[data-pp-name]').textContent = state.goal;
  q('[data-pp-sub]').innerHTML = `${esc(state.why)} &middot; ${timesLabel(state.times).toLowerCase()}`;
  q('[data-pp-times]').textContent = state.per === 'day' ? 'Every day' : `${state.times} times per ${state.per}`;
  q('[data-pp-map]').dataset.per = state.per;
  q('[data-pp-map]').dataset.times = state.times;
  if (state.type.ask) q('[data-pp-map]').dataset.ask = state.type.ask;
  q('[data-pp-map]').dataset.commit = `You committed to ${state.per === 'day' ? 'every day' : state.times + ' ' + noun(state.times) + ' a ' + state.per}`;
  document.title = 'Welcome';
  // the counter shown for the current period: this week for daily/weekly goals, this month, or the whole year
  const n7 = state.per === 'week' || state.per === 'day' ? Math.min(7, state.times) : state.times;
  function pendingCard(sub) {
    q('[data-commit-list]').innerHTML = `<button class="glass commit hov pending" type="button" data-pending>
      <span class="ring"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/></svg><b>0/${n7}</b></span>
      <span class="t"><b>${esc(state.goal)}</b><span>${sub}</span></span>
      <span class="r"><b>$5</b><span>${timesLabel(state.times)}</span></span></button>`;
  }
  pendingCard('Waiting to be activated');

  /* ---------- Water drops from the can ---------- */
  const cv = q('.drops'), g = cv.getContext('2d');
  let drops = [], dropRaf = 0;
  function pour(ms) {
    if (reduce) return;
    cv.width = cv.offsetWidth * 2; cv.height = cv.offsetHeight * 2;
    const end = performance.now() + ms;
    const emit = () => {
      const rose = q('[data-rose]').getBoundingClientRect(), c = cv.getBoundingClientRect(), k = c.width / cv.offsetWidth;
      const x = (rose.left + rose.width / 2 - c.left) / k, y = (rose.top + rose.height - c.top) / k;
      for (let i = 0; i < 4; i++) drops.push({ x: x + (Math.random() - .5) * 8, y, vx: -1.6 - Math.random() * 1.6, vy: .5 + Math.random(), life: 1 });
      if (performance.now() < end) setTimeout(emit, 30);
    };
    setTimeout(emit, 260);
    if (!dropRaf) dropRaf = requestAnimationFrame(tick);
  }
  function tick() {
    const W = cv.offsetWidth, H = cv.offsetHeight;
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H);
    drops.forEach(d => {
      d.vy += .28; d.x += d.vx; d.y += d.vy;
      if (d.y > H - 46) { d.life -= .2; d.vy *= -.25; d.vx *= .6; }
      g.globalAlpha = Math.max(0, d.life) * .9;
      const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, 5); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, 'rgba(94,148,250,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(d.x, d.y, 5, 0, Math.PI * 2); g.fill();
    });
    drops = drops.filter(d => d.life > 0 && d.y < H + 10);
    dropRaf = drops.length ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- 1. Water the seed three times: it sprouts and the goal goes live ---------- */
  const sproutGl = () => q('[data-sprout] .gl');
  const setPhase = p => { state.phase = p; scr.dataset.phase = p; };
  const showPanel = p => qa('[data-panel]').forEach(el => { el.hidden = el.dataset.panel !== p; });
  const can = q('.can');
  can.classList.add('hint');
  async function water() {
    if (state.waters >= 3) return;
    const n = ++state.waters;
    q('[data-sprout-hint]').classList.add('gone');
    can.classList.remove('hint', 'pour'); void can.offsetWidth; can.classList.add('pour');
    pour(700);
    qa('.grow-dots i').forEach((d, i) => d.classList.toggle('on', i < n));
    const gl = sproutGl(), msg = q('[data-water-msg]');
    await wait(650);
    if (n < 3) {
      gl && gl._setStage && gl._setStage(n === 1 ? .3 : .6);
      gl && gl._poke && gl._poke(false);
      msg.textContent = n === 1 ? 'Nice. Two more' : 'One more...';
      setTimeout(() => can.classList.remove('pour'), reduce ? 0 : 700);
      return;
    }
    // third drop: it sprouts
    gl && gl._setStage && gl._setStage(1);
    gl && gl._poke && gl._poke(true);
    msg.innerHTML = '<b>It sprouted!</b>';
    setTimeout(() => showCare(), reduce ? 0 : 700);
    setTimeout(() => can.classList.remove('pour'), reduce ? 0 : 700);
    q('[data-chip-lbl]').textContent = 'Level 1';
    q('[data-sprout]').setAttribute('aria-label', 'Your sprout, level 1. Tap or drag to play with it.');
    setTimeout(() => UI.burst && UI.burst(q('[data-sprout]'), 90, 11), reduce ? 0 : 350);
    pendingCard('Activated &middot; add your name to finish');
    await wait(1500);
    setPhase('name'); showPanel('name');
    setTimeout(() => nameIn.focus({ preventScroll: true }), reduce ? 0 : 400);
  }

  /* ---------- The caretaker bubble: pops up from the sprout ---------- */
  let careTimer = 0;
  function showCare(ms) {
    const b = q('[data-care]'); clearTimeout(careTimer);
    b.hidden = false; b.classList.remove('out', 'pop'); void b.offsetWidth; b.classList.add('pop');
    if (ms) careTimer = setTimeout(() => { b.classList.add('out'); careTimer = setTimeout(() => { b.hidden = true; }, reduce ? 0 : 400); }, ms);
  }

  /* ---------- 2. Your name ---------- */
  const nameIn = q('[data-name]');
  const cleanName = v => v.trim().replace(/\s+/g, ' ').replace(/^./, c => c.toUpperCase());
  const syncName = () => q('[data-name-next]').classList.toggle('dim', !cleanName(nameIn.value));
  const fitName = () => { nameIn.style.width = Math.max(3, nameIn.value.length + 1) + 'ch'; };
  nameIn.addEventListener('input', () => { syncName(); fitName(); });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitName(); } });
  function submitName() {
    const n = cleanName(nameIn.value);
    if (!n) { nameIn.classList.remove('bad'); void nameIn.offsetWidth; nameIn.classList.add('bad'); nameIn.focus(); return; }
    state.name = n; nameIn.blur();
    reveal();
  }

  /* ---------- 3. The home: what's next, and what you unlock as you grow ---------- */
  const STAGES = ['Sprout', 'Seedling', 'Sapling', 'Young tree', 'Tree'];
  const UNLOCK = ['', 'your streak', 'more goals', 'your stats', 'full bloom'];
  const UNLOCK_SHORT = ['Now', 'Streak', 'More goals', 'Stats', 'Full bloom'];
  const STAGE_IC = [
    '<path d="M12 21v-7"/><path d="M12 14c-1-3-4-4-7-3 1 3 4 4 7 3zM12 13c1-3 4-5 7-4-1 3-4 5-7 4z"/>',
    '<path d="M12 21V9"/><path d="M12 13c-1-2-4-3-6-2 1 2 4 3 6 2zM12 11c1-2 4-4 6-3-1 2-4 4-6 3zM12 9c-1-2-1-4 0-6 1 2 1 4 0 6z"/>',
    '<path d="M12 21v-9M12 15l-4-3M12 13l4-3"/><circle cx="12" cy="8" r="4"/>',
    '<path d="M12 21v-7M12 17l-3-2M12 16l3-2"/><path d="M7 14a4 4 0 0 1-1-7 5 5 0 0 1 9-2 4 4 0 0 1 3 7 4 4 0 0 1-5 2 4 4 0 0 1-6 0z"/>',
    '<path d="M12 21v-6M12 18l-3-2M12 17l3-2"/><path d="M6 15a4 4 0 0 1-2-6 5 5 0 0 1 6-5 5 5 0 0 1 8 2 4 4 0 0 1 1 7 4 4 0 0 1-6 2 4 4 0 0 1-7 0z"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="14" cy="8" r=".9" fill="currentColor"/><circle cx="16" cy="12" r=".9" fill="currentColor"/>'
  ];
  // levels are earned by keeping pledges, counted in the goal's own unit
  function growPlan() {
    const at = [0, 2, 6, 14, 30];
    return STAGES.map((name, i) => ({ name, n: at[i], req: i ? `${at[i]} ${noun(at[i])} kept` : 'Your first step', unlock: UNLOCK[i], short: UNLOCK_SHORT[i] }));
  }
  const growth = () => ({ lv: 1, frac: 0, plan: growPlan() });
  function buildHome() {
    const tomorrow = addDays(TODAY, 1), plan = growPlan();
    q('[data-hello-home]').textContent = `Hi there, ${state.name}`;
    q('[data-hero-tag]').textContent = 'Active · Day 1';
    q('[data-hero-title]').textContent = `Your goal is live, ${state.name}`;
    q('[data-hero-meta]').innerHTML = meta;
    const steps = [
      { st: 'done', when: 'Today', title: 'Sprout planted', sub: `${esc(state.goal)} is live` },
      { st: 'next', when: `Tomorrow, ${fmt(tomorrow)}`, title: 'Keep your first pledge', sub: 'Check in to grow your sprout',
        action: '<button class="gift mini" type="button" data-gift aria-label="Your next gift"><span class="cube" aria-hidden="true"><i class="f"></i><i class="b"></i><i class="l"></i><i class="r"></i><i class="t"></i></span></button>' }
    ];
    q('[data-steps]').innerHTML = steps.map((x, i) => `<li class="step ${x.st}" style="--k:${i}">
        <span class="step-dot" aria-hidden="true">${x.st === 'done' ? ic('check', 13, 3.4) : x.st === 'locked' ? ic('lock', 13, 2.6) : i + 1}</span>
        <span class="step-t"><span class="step-when">${x.when}</span><b>${x.title}</b><span>${x.sub}</span></span>${x.action || ''}</li>`).join('');
    const coins = Array.from({ length: Math.min(7, n7) }, (_, i) => `<i class="mr-coin${i === 0 ? ' next' : ''}">${i + 1}</i>`).join('<i class="mr-line"></i>');
    q('[data-commit-list]').innerHTML = `<button class="glass commit road hov" type="button" data-open-path aria-label="Open the path for ${esc(state.goal)}">
        <span class="commit-row">
          <span class="ring"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/><circle class="val" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="0 100"/></svg><b>0/${n7}</b></span>
          <span class="t"><b>${esc(state.goal)}</b><span>${esc(state.why)}</span></span>
          <span class="r"><b>$5 <svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></b><span>${timesLabel(state.times)}</span></span>
        </span>
        <span class="mini-road" aria-hidden="true">${coins}<i class="mr-line"></i><i class="mr-coin mr-goal">${ic('star', 16, 2.4)}</i></span>
        <span class="road-sub">First check-in tomorrow &middot; tap to see your path</span>
      </button>`;
    q('[data-active]').textContent = '1 active';
    buildLadder();
  }
  function reveal() {
    buildHome();
    setPhase('home'); showPanel('home');
    scr.classList.add('revealed');
    setTimeout(() => { UI.rain && UI.rain(scr, 120); }, reduce ? 0 : 250);
    setTimeout(levelUp, reduce ? 0 : 700);
    setTimeout(() => showCare(5000), reduce ? 0 : 1500);
    setTimeout(() => scr.classList.add('settled'), reduce ? 0 : 2200);
    app && setTimeout(() => app.toast(`Welcome, ${state.name}. Your goal is live.`), reduce ? 0 : 900);
  }

  /* ---------- Growth ladder: preview each level on the 3D plant ---------- */
  let peekTimer = 0, lapseTimers = [];
  function setBadge(lv, label) {
    const b = q('[data-lvl]'), svg = b.querySelector('svg').outerHTML;
    b.innerHTML = `${svg}${label || 'Level ' + lv}<span class="lvl-name">&nbsp;&middot; ${STAGES[lv - 1]}</span>`;
  }
  function showStage(v, label) {
    const gl = sproutGl(); if (gl) { gl.dataset.level = v; gl._setStage && gl._setStage(v); }
    const lv = Math.max(1, Math.min(5, Math.floor(v + .001)));
    setBadge(lv, label);
    qa('.rung').forEach((r, i) => r.classList.toggle('peek', label != null && i === lv - 1));
  }
  const restStage = () => showStage(1);
  function buildLadder() {
    const g = growth(), box = q('[data-ladder]');
    box.innerHTML = g.plan.map((p, i) => `<button class="rung${i + 1 === g.lv ? ' now' : ''}" type="button" data-stage="${i + 1}" aria-label="Level ${i + 1}, ${p.name}: ${p.req}${p.unlock ? ', unlocks ' + p.unlock : ''}">
        <span class="rung-dot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STAGE_IC[i]}</svg></span><b>${p.name}</b><small>${p.short}</small></button>`).join('');
    box.style.setProperty('--fill', '0');
    restStage();
  }
  function stopLapse() { lapseTimers.forEach(clearTimeout); lapseTimers = []; clearTimeout(peekTimer); }
  function peek(k) {
    stopLapse(); q('[data-sprout-hint]').classList.add('gone');
    const p = growPlan()[k - 1];
    showStage(k, k === 1 ? 'Level 1' : `Level ${k} preview`);
    app && app.toast(k === 1 ? `Level 1 · Sprout. You're here, ${state.name}.` : `Level ${k} · ${p.name}: ${p.req}. Unlocks ${p.unlock}.`);
    peekTimer = setTimeout(restStage, reduce ? 1500 : 3400);
  }
  function timelapse() {
    stopLapse(); q('[data-sprout-hint]').classList.add('gone');
    const step = reduce ? 500 : 1100;
    [2, 3, 4, 5].forEach((k, i) => lapseTimers.push(setTimeout(() => {
      showStage(k, `Level ${k}`);
      if (k === 5) UI.burst && UI.burst(q('[data-sprout]'), 70, 10);
    }, i * step)));
    lapseTimers.push(setTimeout(() => { restStage(); levelUp(); }, 4 * step + (reduce ? 400 : 1400)));
    app && app.toast(`Keep your word and your sprout grows into a tree, ${state.name}.`);
  }
  function levelUp() {
    const gl = sproutGl(); if (gl && gl._levelUp) gl._levelUp();
    const badge = q('[data-lvl]'); badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
    setTimeout(() => { UI.burst && UI.burst(q('[data-sprout]'), 80, 10); }, reduce ? 0 : 700);
  }
  let pokes = 0, downAt = null, moved = false;
  function pokeSprout() {
    const gl = sproutGl(); if (gl && gl._poke) gl._poke(false);
    UI.burst && UI.burst(q('[data-sprout]'), 18, 6);
    pokes++;
    const nx = growPlan()[1];
    const lines = [`Level 1 · Sprout. Keep ${nx.n} pledges and it becomes a seedling.`, 'Wheee!', 'It likes you.', `Every ${noun(1)} you keep grows it a little.`];
    if (pokes === 1 || pokes % 4 === 0) app && app.toast(lines[pokes === 1 ? 0 : (pokes / 4) % lines.length | 0]);
  }
  q('[data-sprout]').addEventListener('pointerdown', e => { downAt = e.clientX; moved = false; });
  q('[data-sprout]').addEventListener('pointermove', e => { if (downAt != null && Math.abs(e.clientX - downAt) > 8) moved = true; });
  q('[data-sprout]').addEventListener('pointerup', () => { downAt = null; });

  /* ---------- The project path: opens in place, Back returns home with everything as it was ---------- */
  const homeView = q('[data-view="home"]'), pathView = q('[data-view="path"]');
  function openPath() {
    scr.classList.add('on-path'); pathView.setAttribute('aria-hidden', 'false'); homeView.setAttribute('aria-hidden', 'true');
    pathView.scrollTop = 0;
    if (scr.__pathRender) scr.__pathRender();   // picks up the goal's weekly target and question
    setTimeout(() => { const m = q('[data-pp-map]'); m && m.focus({ preventScroll: true }); }, reduce ? 0 : 500);
  }
  function closePath() {
    scr.classList.remove('on-path'); pathView.setAttribute('aria-hidden', 'true'); homeView.setAttribute('aria-hidden', 'false');
  }

  /* ---------- Clicks ---------- */
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('[data-path-close]'))) { closePath(); return; }
    if (scr.classList.contains('on-path')) { if (t.closest('.tabbar .tab:first-child')) closePath(); return; }
    if ((el = t.closest('[data-name-next]'))) { submitName(); return; }
    if ((el = t.closest('[data-stage]'))) { peek(+el.dataset.stage); return; }
    if ((el = t.closest('[data-lvl]'))) { timelapse(); moved = false; return; }
    if ((el = t.closest('[data-sprout]'))) {
      if (moved) { moved = false; return; }
      if (state.phase === 'seed') water(); else pokeSprout();
      return;
    }
    if ((el = t.closest('[data-sprout-chip]'))) {
      if (state.phase === 'home') timelapse();
      else app && app.toast(state.phase === 'seed' ? 'Tap the seed 3 times to water it.' : 'Add your name to finish.');
      return;
    }
    if ((el = t.closest('[data-pending]'))) {
      app && app.toast(state.phase === 'seed' ? `Water your seed to activate ${state.goal}.` : 'Add your name to finish.');
      if (state.phase === 'name') nameIn.focus({ preventScroll: true });
      return;
    }
    if ((el = t.closest('[data-open-path]'))) { openPath(); return; }
    if ((el = t.closest('[data-gift]'))) {
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      app && app.toast('Your first gift unlocks tomorrow. Check in to open it.');
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && scr.classList.contains('on-path')) closePath(); });
  syncName(); fitName();
})();
