/* First-day flow: welcome -> name -> goal + start date -> log today -> related goals -> grow your sprout -> Day 1 home.
   Everything after the name adapts to the goal: how it's tracked, what we ask today, and which goals we suggest. */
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
  const R = (name, desc, times, icon) => ({ name, desc, times, icon });

  /* ---------- The goal brain: what kind of goal is it, how do we track it, what helps it ---------- */
  // metric types: 'duration' (minutes), 'count' (a number with a unit), 'abstain' (did you stay free today?), 'done' (did you do it?)
  const TYPES = [
    { id: 'smoke', re: /smok|cigar|vap(e|ing)|nicotine|tobacco/i, icon: 'nosmoke', times: 7, noun: 'smoke-free days',
      metric: { type: 'abstain', q: 'Smoke-free today?', yes: 'Yes, smoke-free', no: 'I slipped' },
      related: [R('Clean up your diet', 'Whole foods, less sugar', 5, 'food'), R('Cut back on drinking', 'Alcohol-free weeknights', 5, 'noglass'),
        R('Cardio 3x a week', 'Rebuild your lungs, 20 minutes', 3, 'run'), R('Talk to a therapist', 'Calm the anxiety behind cravings', 2, 'chat')] },
    { id: 'drink', re: /alcohol|beer|wine|sober|booze|drinking|\bquit drink/i, icon: 'noglass', times: 7, noun: 'alcohol-free days',
      metric: { type: 'abstain', q: 'Alcohol-free today?', yes: 'Yes, alcohol-free', no: 'I slipped' },
      related: [R('Sleep 7+ hours', 'In bed by 11 pm', 5, 'moon'), R('Evening walk', '20 minutes after dinner', 5, 'walk'),
        R('Find a support group', 'Meet people on the same path', 1, 'chat'), R('Cook at home', 'Fewer nights out', 4, 'food')] },
    { id: 'climb', re: /climb|mountain|hik(e|ing)|trek|summit|everest|kilimanjaro|peak|trail/i, icon: 'mountain', times: 4, noun: 'training sessions',
      metric: { type: 'duration', q: 'How long did you train for it today?', unit: 'min', def: 45, max: 240, step: 5, chips: [30, 45, 60, 90, 120] },
      related: [R('Cardio 4x a week', 'Stairs or incline walking', 4, 'run'), R('Leg strength 2x a week', 'Squats, lunges, step-ups', 2, 'dumbbell'),
        R('Weekend practice hike', 'Carry your full pack', 1, 'mountain'), R('Build your gear checklist', 'One item a week', 1, 'list')] },
    { id: 'run', re: /\brun|jog|marathon|\b(5|10)k\b|cycl|bik(e|ing)|swim|cardio/i, icon: 'run', times: 3, noun: 'runs',
      metric: { type: 'count', q: 'How far did you go today?', unit: 'km', def: 5, max: 42, step: 1, chips: [3, 5, 8, 10, 21] },
      related: [R('Strength train 2x a week', 'Fewer injuries, faster times', 2, 'dumbbell'), R('Sleep 7+ hours', 'In bed by 11 pm', 5, 'moon'),
        R('Mobility 10 minutes', 'Hips, calves, ankles', 4, 'stretch'), R('Drink 2L of water', 'Every day', 7, 'drop')] },
    { id: 'gym', re: /gym|work ?out|lift|weights|strength|muscle|fitness|crossfit|train|exercise/i, icon: 'dumbbell', times: 3, noun: 'sessions',
      metric: { type: 'duration', q: 'How long did you train today?', unit: 'min', def: 40, max: 180, step: 5, chips: [15, 30, 45, 60, 90] },
      related: [R('Dial in your nutrition', 'Protein with every meal', 5, 'food'), R('Sleep 7+ hours', 'In bed by 11 pm', 5, 'moon'),
        R('Walk 8,000 steps', 'On rest days too', 7, 'walk'), R('Stretch 10 minutes', 'Recover faster', 3, 'stretch')] },
    { id: 'sleep', re: /sleep|bed ?time|insomnia|wake up|rest/i, icon: 'moon', times: 7, noun: 'good nights',
      metric: { type: 'count', q: 'How many hours did you sleep last night?', unit: 'h', def: 7, max: 12, step: .5, chips: [5, 6, 7, 8, 9] },
      related: [R('No screens after 10 pm', 'Phone out of the bedroom', 5, 'phone'), R('No caffeine after 2 pm', 'Easier to fall asleep', 5, 'drop'),
        R('Morning sunlight walk', '10 minutes outside', 5, 'sun'), R('Exercise 3x a week', 'Deeper sleep', 3, 'dumbbell')] },
    { id: 'mind', re: /meditat|anxi|stress|therap|journal|mindful|mental|calm|breath/i, icon: 'heart', times: 5, noun: 'sessions',
      metric: { type: 'duration', q: 'How long did you practice today?', unit: 'min', def: 10, max: 60, step: 5, chips: [5, 10, 15, 20, 30] },
      related: [R('Journal 5 minutes', 'Clear your head', 5, 'book'), R('See a therapist', 'Twice a month', 1, 'chat'),
        R('Walk outside daily', '20 minutes', 7, 'walk'), R('Sleep 7+ hours', 'In bed by 11 pm', 5, 'moon')] },
    { id: 'diet', re: /diet|weight|eat|nutrition|sugar|calori|meal|food|vegan|keto|protein/i, icon: 'food', times: 5, noun: 'on-plan days',
      metric: { type: 'done', q: 'Did you stick to your plan today?', yes: 'Yes, on plan', no: 'Not today' },
      related: [R('Walk 8,000 steps', 'Every day', 7, 'walk'), R('Meal prep on Sundays', 'Plan the week ahead', 1, 'list'),
        R('Drink 2L of water', 'Every day', 7, 'drop'), R('Sleep 7+ hours', 'Fewer cravings', 5, 'moon')] },
    { id: 'learn', re: /read|book|study|learn|language|spanish|french|german|course|exam|school|degree/i, icon: 'book', times: 5, noun: 'study sessions',
      metric: { type: 'duration', q: 'How long did you study today?', unit: 'min', def: 30, max: 180, step: 5, chips: [15, 30, 45, 60, 90] },
      related: [R('No phone for the first hour', 'Start the day focused', 5, 'phone'), R('Flashcards 10 minutes', 'Remember more', 5, 'list'),
        R('Sleep 7+ hours', 'Memory needs it', 5, 'moon'), R('Teach someone weekly', 'Explain what you learned', 1, 'chat')] },
    { id: 'money', re: /sav(e|ing)|money|budget|debt|invest|spend|financ/i, icon: 'wallet', times: 7, noun: 'saving days',
      metric: { type: 'count', q: 'How much did you set aside today?', unit: '$', def: 10, max: 500, step: 5, chips: [5, 10, 20, 50, 100] },
      related: [R('Track spending daily', '2 minutes each night', 7, 'list'), R('No-spend weekends', 'Twice a month', 1, 'wallet'),
        R('Cook at home', '5 nights a week', 5, 'food'), R('Review your budget', 'Every Sunday', 1, 'clock')] },
    { id: 'create', re: /writ|code|coding|business|side project|startup|music|guitar|piano|paint|draw|practice|launch|design/i, icon: 'bolt', times: 5, noun: 'sessions',
      metric: { type: 'duration', q: 'How long did you work on it today?', unit: 'min', def: 45, max: 240, step: 5, chips: [15, 30, 45, 60, 120] },
      related: [R('Protect a focus hour', 'No notifications', 5, 'clock'), R('Sleep 7+ hours', 'Sharper ideas', 5, 'moon'),
        R('Weekly review', 'Every Sunday', 1, 'list'), R('Share progress with a friend', 'Once a week', 1, 'chat')] }
  ];
  const DEFAULT = { id: 'other', icon: 'star', times: 3, noun: 'check-ins',
    metric: { type: 'done', q: 'Did you make progress today?', yes: 'Yes, I did', no: 'Not yet' },
    related: [R('Sleep 7+ hours', 'Energy for everything else', 5, 'moon'), R('Walk 20 minutes daily', 'Clear your head', 7, 'walk'),
      R('Weekly review', 'Every Sunday', 1, 'list'), R('Tell a friend your goal', 'Accountability works', 1, 'chat')] };
  const classify = text => TYPES.find(t => t.re.test(text)) || DEFAULT;
  const SUGGEST = ['Hit the gym', 'Quit smoking', 'Climb a mountain', 'Read more', 'Sleep better', 'Save money', 'Learn Spanish', 'Meditate daily'];

  /* ---------- Dates (the prototype's "today" is Wed, Dec 2) ---------- */
  const TODAY = new Date(2026, 11, 2);
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmt = d => `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const dayDiff = (a, b) => Math.round((b - a) / 86400000);

  /* ---------- State ---------- */
  let savedName = ''; try { savedName = localStorage.getItem('lv-name') || ''; } catch (e) {}
  const state = { name: savedName, goal: 'Hit the gym', why: 'to feel good', type: TYPES.find(t => t.id === 'gym'), times: 3, start: 0,
    value: null, logged: false, slipped: false, yes: true, picks: [], waters: 0 };
  const timesLabel = t => (t >= 7 ? 'Every day' : `${t}x a week`);

  /* ---------- Scenes ---------- */
  const ORDER = ['welcome', 'name', 'goal', 'log', 'more', 'grow'];
  function go(step) {
    const cur = q('.wf.on'), next = q(`.wf[data-scene="${step}"]`);
    if (!next || cur === next) return;
    const fwd = ORDER.indexOf(step) > ORDER.indexOf(cur.dataset.scene);
    cur.classList.remove('on'); cur.classList.toggle('past', fwd);
    next.style.transition = 'none'; next.classList.toggle('past', !fwd); void next.offsetWidth;
    next.style.transition = ''; next.classList.remove('past'); next.classList.add('on');
    next.scrollTop = 0;
    onEnter(step);
  }
  let congrats = false;
  function onEnter(step) {
    if (step === 'name') setTimeout(() => q('[data-name]').focus({ preventScroll: true }), reduce ? 0 : 500);
    if (step === 'goal') {
      q('[data-hi]').textContent = `Hi there, ${state.name}.`;
      q('[data-goal-bubble]').classList.remove('activated');
      q('[data-goal-meta]').innerHTML = `${timesLabel(state.times)} &middot; $5 on the line`;
    }
    if (step === 'log') { buildLog(); if (!congrats) { congrats = true; setTimeout(() => UI.burst && UI.burst(q('.today3d .cal3d'), 70, 10), reduce ? 0 : 450); } }
    if (step === 'more') buildMore();
    if (step === 'grow' && state.waters < 3) { const c = q('[data-water]'); c.classList.remove('hint'); void c.offsetWidth; c.classList.add('hint'); }
  }

  /* ---------- Welcome: rotating motivation ---------- */
  const QUOTES = ['Small promises, kept daily, become who you are.', "You don't need more motivation. You need a promise you keep.",
    'Show up today. Future you is counting on it.', 'Your word is the strongest thing you own.', 'Start small. Start today. Keep going.'];
  const bq = q('[data-quote]'), dots = q('[data-qdots]');
  dots.innerHTML = QUOTES.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('');
  let qi = 0;
  if (!reduce) setInterval(() => {
    if (document.hidden || !q('.wf[data-scene="welcome"].on')) return;
    bq.classList.add('out');
    setTimeout(() => {
      qi = (qi + 1) % QUOTES.length; bq.textContent = QUOTES[qi];
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === qi));
      bq.classList.remove('out'); bq.classList.add('in'); void bq.offsetWidth; bq.classList.remove('in');
    }, 460);
  }, 4600);
  if (savedName) { q('[data-welcome-h]').textContent = `Welcome back, ${savedName}.`; q('[data-name]').value = savedName; }

  /* ---------- Name ---------- */
  const nameIn = q('[data-name]');
  const cleanName = v => v.trim().replace(/\s+/g, ' ').replace(/^./, c => c.toUpperCase());
  const syncName = () => q('[data-name-next]').classList.toggle('dim', !cleanName(nameIn.value));
  const fitName = () => { nameIn.style.width = Math.max(3, nameIn.value.length + 1) + 'ch'; };
  nameIn.addEventListener('input', () => { syncName(); fitName(); });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitName(); } });
  function submitName() {
    const n = cleanName(nameIn.value);
    if (!n) { nameIn.classList.remove('bad'); void nameIn.offsetWidth; nameIn.classList.add('bad'); nameIn.focus(); return; }
    state.name = n; try { localStorage.setItem('lv-name', n); } catch (e) {}
    qa('[data-name-inline]').forEach(e => { e.textContent = n; });
    go('goal');
  }

  /* ---------- Goal + start date ---------- */
  function setGoal(text) {
    const t = classify(text);
    state.goal = text; state.type = t; state.times = t.times;
    state.why = /^hit the gym$/i.test(text) ? 'to feel good' : 'Just started';
    q('[data-goal-name]').textContent = text;
    q('[data-goal-meta]').innerHTML = `${timesLabel(t.times)} &middot; $5 on the line`;
    q('[data-goal-ico]').innerHTML = ic(t.icon, 24, 2.4);
    const b = q('[data-goal-bubble]'); b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap');
  }
  q('[data-sugg]').innerHTML = SUGGEST.map(s => `<button type="button" data-sugg-v="${esc(s)}">${esc(s)}</button>`).join('');
  const goalIn = q('[data-goal-input]');
  goalIn.addEventListener('input', () => { const v = goalIn.value.trim(); if (v.length > 1) setGoal(v.replace(/^./, c => c.toUpperCase())); });
  goalIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goalIn.blur(); } });
  function setStart(v, label) {
    state.start = v;
    qa('[data-start] [data-start-v]').forEach(b => b.setAttribute('aria-pressed', String(
      (b.dataset.startV === 'pick' && v > 1) || String(v) === b.dataset.startV)));
    if (label) q('[data-pick-lbl]').textContent = label;
    const d = addDays(TODAY, v);
    q('[data-goal-cta]').textContent = v === 0 ? 'Activate today' : v === 1 ? 'Activate from tomorrow' : `Activate from ${MON[d.getMonth()]} ${d.getDate()}`;
  }
  q('[data-date]').addEventListener('change', e => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split('-').map(Number), dt = new Date(y, m - 1, d);
    const diff = Math.max(0, dayDiff(TODAY, dt));
    if (diff <= 1) { setStart(diff); q('[data-pick-lbl]').textContent = 'Choose'; } else setStart(diff, fmt(dt));
  });

  /* ---------- Log today: the question depends on the goal ---------- */
  function buildLog() {
    const m = state.type.metric, card = q('[data-logcard]');
    if (m.type === 'duration' || m.type === 'count') {
      if (state.value == null) state.value = m.def;
      card.innerHTML = `<span class="wf-q">${esc(m.q)}</span>
        <div class="dial" aria-hidden="true"><svg viewBox="0 0 160 160"><defs><linearGradient id="gDial" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#BFD5FF"/><stop offset="1" stop-color="#2F6FED"/></linearGradient></defs>
          <circle class="d-track" cx="80" cy="80" r="66"/><circle class="d-val" data-dial cx="80" cy="80" r="66" pathLength="100" stroke-dasharray="0 100"/></svg>
          <span class="d-num"><b class="chrome" data-val></b><span>${m.unit === '$' ? 'dollars' : m.unit === 'h' ? 'hours' : m.unit}</span></span></div>
        <input type="range" min="${m.step}" max="${m.max}" step="${m.step}" value="${state.value}" data-val-range aria-label="${esc(m.q)}">
        <div class="opts" role="group" aria-label="Quick picks">${m.chips.map(c => `<button type="button" data-v="${c}">${m.unit === '$' ? '$' + c : c}</button>`).join('')}</div>`;
      card.querySelector('[data-val-range]').addEventListener('input', e => setVal(+e.target.value));
      setVal(state.value, true);
    } else {
      card.innerHTML = `<span class="wf-q">${esc(m.q)}</span>
        <div class="yn" role="group" aria-label="${esc(m.q)}">
          <button class="yn-b" type="button" data-yn="1" aria-pressed="${state.yes}">${ic('check', 22, 3)}<span>${esc(m.yes)}</span></button>
          <button class="yn-b no" type="button" data-yn="0" aria-pressed="${!state.yes}"><span>${esc(m.no)}</span></button>
        </div>
        <p class="yn-note" data-yn-note></p>`;
      setYes(state.yes);
    }
  }
  const valText = v => { const u = state.type.metric.unit; return u === '$' ? `$${v}` : u === 'h' ? `${v} h` : `${v} ${u}`; };
  function setVal(v, quiet) {
    const m = state.type.metric; state.value = v;
    const n = q('[data-val]'); n.textContent = m.unit === '$' ? '$' + v : v;
    if (!quiet) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }
    q('[data-dial]').setAttribute('stroke-dasharray', `${Math.min(100, v / m.max * 100)} 100`);
    q('[data-val-range]').value = v;
    qa('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === v)));
    q('[data-log-label]').textContent = `Log ${valText(v)}`;
  }
  function setYes(y) {
    const m = state.type.metric; state.yes = y;
    qa('[data-yn]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.yn === '1') === y)));
    q('[data-yn-note]').textContent = y ? '' : (m.type === 'abstain' ? "That's okay. Logging it honestly is the first step." : 'No problem. Day one is about starting.');
    q('[data-log-label]').textContent = y ? 'Log today' : 'Log it honestly';
  }

  /* ---------- Related goals: suggested from the goal itself ---------- */
  function buildMore() {
    const t = state.type;
    q('[data-more-p]').innerHTML = `<b>${esc(state.goal)}</b> is ${state.start === 0 ? 'live' : 'activated'}. These make it easier. Want to activate any of them too?`;
    q('[data-more-icons]').innerHTML = [t.icon, t.related[0].icon, t.related[1].icon].map((k, i) => `<span class="ic3d ${'abc'[i]}">${ic(k, 24, 2.3)}</span>`).join('');
    q('[data-gopts]').innerHTML = t.related.map((r, i) => `<button class="gopt" type="button" aria-pressed="${state.picks.includes(i)}" data-rel="${i}">
        <span class="go-ico" aria-hidden="true">${ic(r.icon, 22, 2.3)}</span>
        <span class="go-t"><b>${esc(r.name)}</b><span>${esc(r.desc)} &middot; ${timesLabel(r.times)}</span></span>
        <span class="go-check" aria-hidden="true">${ic('check', 15, 3.4)}</span></button>`).join('');
    syncPicks();
  }
  function syncPicks() {
    state.picks = qa('.gopt[aria-pressed="true"]').map(b => +b.dataset.rel);
    const n = state.picks.length;
    q('[data-more-label]').textContent = n ? `Activate ${n} more and continue` : 'Skip for now';
  }

  /* ---------- Grow your sprout (tap the can 3 times) ---------- */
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
  async function water(can) {
    if (state.waters >= 3) return;
    const n = ++state.waters;
    can.classList.remove('hint', 'pour'); void can.offsetWidth; can.classList.add('pour');
    pour(700);
    qa('.grow-dots i').forEach((d, i) => d.classList.toggle('on', i < n));
    await wait(650);
    q('.grow-stage .gl').style.setProperty('--g', String(.55 + n * .15));
    const msg = q('[data-grow-msg]');
    if (n === 1) msg.textContent = 'Nice. Again!';
    if (n === 2) msg.textContent = 'Almost there...';
    if (n === 3) {
      msg.innerHTML = `<b>Planted. Level 1 unlocked.</b> ${esc(state.goal)} is ${state.start === 0 ? 'live' : 'set to go live ' + fmt(addDays(TODAY, state.start)).split(',')[0]}. Your sprout grows every time you keep your word.`;
      UI.burst && UI.burst(q('.grow-stage .gl'), 90, 11);
      can.disabled = true;
      const f = q('[data-finish]'); f.hidden = false;
      f.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: reduce ? 1 : 500, easing: 'ease-out' });
    }
    setTimeout(() => can.classList.remove('pour'), reduce ? 0 : 1200);
  }

  /* ---------- Day-1 home, built from everything they told us ---------- */
  const OK = `<span class="ok" aria-hidden="true">${ic('check', 12, 3.6)}</span>`;
  function buildHome() {
    const t = state.type, start = addDays(TODAY, state.start), deadline = addDays(start, 13), today = state.start === 0;
    const done = today && state.logged ? 1 : 0, n = Math.min(7, state.times), left = n - done;
    const firstDay = today ? addDays(TODAY, 1) : start, firstWord = state.start <= 1 ? 'tomorrow' : fmt(firstDay).split(',')[0];
    q('[data-hello-home]').textContent = `Hi there, ${state.name}`;
    q('[data-day-chip]').textContent = today ? 'Day 1' : `Starts ${fmt(start).split(',')[0]}`;
    q('[data-hero-tag]').textContent = today ? (state.logged ? 'Active · Day 1 complete' : 'Active · Day 1') : `Activated · live ${fmt(start)}`;
    q('[data-hero-title]').textContent = today ? `Your goal is live, ${state.name}` : `Activated, ${state.name}`;
    q('[data-hero-meta]').innerHTML = `<b>${esc(state.goal)}</b> &middot; ${timesLabel(state.times).toLowerCase()} &middot; $5 on the line`;

    // next steps: what's done, what's next, and the deadline
    const steps = [];
    if (today && state.logged) steps.push({ st: 'done', when: 'Today', title: `Logged ${esc(t.metric.type === 'duration' || t.metric.type === 'count' ? valText(state.value) : 'Day 1')}`, sub: 'Day 1 is in the books' });
    else if (today) steps.push({ st: 'now', when: 'Today', title: 'Log today', sub: esc(t.metric.q), action: '<button class="step-btn" type="button" data-quicklog>Log it</button>' });
    else steps.push({ st: 'done', when: 'Today', title: 'Activated', sub: `${esc(state.goal)} goes live ${fmt(start)}` });
    steps.push({ st: today && !state.logged ? 'later' : 'next', when: state.start <= 1 ? `Tomorrow, ${fmt(firstDay)}` : fmt(firstDay),
      title: today ? 'Check in to light your streak' : `Day 1 of ${esc(state.goal)}`, sub: today ? 'and open your Day 2 gift' : 'Log it to light your streak and open your first gift',
      action: '<button class="gift mini" type="button" data-gift aria-label="Your next gift"><span class="cube" aria-hidden="true"><i class="f"></i><i class="b"></i><i class="l"></i><i class="r"></i><i class="t"></i></span></button>' });
    steps.push({ st: 'later', when: `By ${fmt(deadline)}`, title: `${left} more ${esc(t.noun)}`, sub: 'Keep your word and your $5 stays yours' });
    q('[data-steps]').innerHTML = steps.map((x, i) => `<li class="step ${x.st}" style="--k:${i}">
        <span class="step-dot" aria-hidden="true">${x.st === 'done' ? ic('check', 13, 3.4) : i + 1}</span>
        <span class="step-t"><span class="step-when">${x.when}</span><b>${x.title}</b><span>${x.sub}</span></span>${x.action || ''}</li>`).join('');

    // streak row + stats
    q('[data-streak-title]').textContent = `Your streak starts ${firstWord}`;
    q('[data-count-lbl]').textContent = today ? 'Unlocks in' : 'Starts in';
    q('[data-stake-lbl]').textContent = `On the line by ${MON[deadline.getMonth()]} ${deadline.getDate()}`;
    countdownDays = Math.max(0, state.start - 1);

    // commitments: the main goal (with its road to the deadline) plus any related goals they added
    const coins = Array.from({ length: n }, (_, i) => `<i class="mr-coin${i < done ? ' met' : i === done ? ' next' : ''}">${i < done ? '✓' : i + 1}</i>`)
      .join('<i class="mr-line"></i>').replace(/(<i class="mr-coin met">✓<\/i>)<i class="mr-line"><\/i>/g, '$1<i class="mr-line on"></i>');
    const isDemoGym = t.id === 'gym' && /^hit the gym$/i.test(state.goal);
    let html = `<button class="glass commit road hov" type="button" ${isDemoGym ? 'data-href="project.html"' : 'data-goal-open'}>
        <span class="commit-row">
          <span class="ring"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/><circle class="val" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="${done / n * 100} 100"/></svg><b>${done}/${n}</b></span>
          <span class="t"><b>${esc(state.goal)}</b><span>${esc(state.why)}</span></span>
          <span class="r"><b>$5 <svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></b><span>${timesLabel(state.times)}</span></span>
        </span>
        <span class="mini-road" aria-hidden="true">${coins}<i class="mr-line"></i><i class="mr-coin mr-goal">${ic('star', 16, 2.4)}</i></span>
        <span class="road-sub">${left} more ${esc(t.noun)} by ${fmt(deadline)} &middot; $5 stays yours</span>
      </button>`;
    state.picks.forEach(i => {
      const r = t.related[i];
      html += `<button class="glass commit hov" type="button" data-info="new"><span class="ring"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/></svg><b>0/${Math.min(7, r.times)}</b></span><span class="t"><b>${esc(r.name)}</b><span>${esc(r.desc)}</span></span><span class="r"><b>$5</b><span>${timesLabel(r.times)}</span></span></button>`;
    });
    q('[data-commit-list]').innerHTML = html;
    q('[data-active]').textContent = `${1 + state.picks.length} active`;
    buildLadder();
  }

  /* ---------- Growth: the sprout becomes a tree as the goal matures ----------
     Every goal grows on its own clock, counted in its own unit: a smoke-free day, a gym session, a study session. */
  const STAGES = ['Sprout', 'Seedling', 'Sapling', 'Young tree', 'Tree'];
  const STAGE_IC = [
    '<path d="M12 21v-7"/><path d="M12 14c-1-3-4-4-7-3 1 3 4 4 7 3zM12 13c1-3 4-5 7-4-1 3-4 5-7 4z"/>',
    '<path d="M12 21V9"/><path d="M12 13c-1-2-4-3-6-2 1 2 4 3 6 2zM12 11c1-2 4-4 6-3-1 2-4 4-6 3zM12 9c-1-2-1-4 0-6 1 2 1 4 0 6z"/>',
    '<path d="M12 21v-9M12 15l-4-3M12 13l4-3"/><circle cx="12" cy="8" r="4"/>',
    '<path d="M12 21v-7M12 17l-3-2M12 16l3-2"/><path d="M7 14a4 4 0 0 1-1-7 5 5 0 0 1 9-2 4 4 0 0 1 3 7 4 4 0 0 1-5 2 4 4 0 0 1-6 0z"/>',
    '<path d="M12 21v-6M12 18l-3-2M12 17l3-2"/><path d="M6 15a4 4 0 0 1-2-6 5 5 0 0 1 6-5 5 5 0 0 1 8 2 4 4 0 0 1 1 7 4 4 0 0 1-6 2 4 4 0 0 1-7 0z"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="14" cy="8" r=".9" fill="currentColor"/><circle cx="16" cy="12" r=".9" fill="currentColor"/>'
  ];
  // checkpoints in the goal's own unit: one week, the first deadline (two weeks), one month, three months
  function growPlan() {
    const t = state.type, w = Math.min(7, state.times);
    const at = [0, w, w * 2, w * 4, w * 12];
    const when = ['Today', 'Week 1', 'First deadline', 'Month 1', 'Month 3'];
    return STAGES.map((name, i) => ({ name, n: at[i], when: when[i], req: i ? `${at[i]} ${t.noun}` : 'Your first step' }));
  }
  function growth() {   // 1 = sprout … 5 = tree; fractional while you work toward the next level
    const plan = growPlan(), have = state.start === 0 && state.logged ? 1 : 0;
    let lv = 1; while (lv < 5 && have >= plan[lv].n) lv++;
    const next = plan[lv] || plan[4], prev = plan[lv - 1];
    const frac = lv >= 5 ? 0 : Math.min(.95, (have - prev.n) / Math.max(1, next.n - prev.n));
    return { lv, frac, have, plan };
  }
  let peekTimer = 0, lapseTimers = [];
  function setBadge(lv, label) {
    const b = q('[data-lvl]'), svg = b.querySelector('svg').outerHTML;
    b.innerHTML = `${svg}${label || 'Level ' + lv}<span class="lvl-name">&nbsp;&middot; ${STAGES[lv - 1]}</span>`;
  }
  function showStage(v, label) {
    const gl = sproutGl(); if (gl) { gl.dataset.level = v; gl._setStage && gl._setStage(v); }
    const lv = Math.max(1, Math.min(5, Math.floor(v + .001)));
    setBadge(lv, label);
    scr.querySelectorAll('.rung').forEach((r, i) => r.classList.toggle('peek', label != null && i === lv - 1));
  }
  function restStage() { const g = growth(); showStage(g.lv + g.frac); }
  function buildLadder() {
    const g = growth(), box = q('[data-ladder]');
    box.innerHTML = g.plan.map((p, i) => `<button class="rung${i + 1 === g.lv ? ' now' : ''}" type="button" data-stage="${i + 1}" aria-label="Level ${i + 1}, ${p.name}: ${p.req}">
        <span class="rung-dot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STAGE_IC[i]}</svg></span><b>${p.name}</b><small>${i ? p.when : 'Now'}</small></button>`).join('');
    box.style.setProperty('--fill', ((g.lv - 1 + g.frac) / 4).toFixed(3));
    q('[data-sprout]').setAttribute('aria-label', `Your plant, level ${g.lv}, ${STAGES[g.lv - 1].toLowerCase()}. Tap or drag to play with it.`);
    q('[data-sprout-chip]').lastChild.textContent = `Level ${g.lv}`;
    restStage();
  }
  function stopLapse() { lapseTimers.forEach(clearTimeout); lapseTimers = []; clearTimeout(peekTimer); }
  function peek(k) {           // preview a level on the real 3D plant, then grow back to where you are
    stopLapse(); q('[data-sprout-hint]').classList.add('gone');
    const p = growPlan()[k - 1], g = growth();
    showStage(k, k === g.lv ? `Level ${k}` : `Level ${k} preview`);
    const msg = k === 1 ? `Level 1 · Sprout. This is where every goal starts, ${state.name}.`
      : k <= g.lv ? `Level ${k} · ${p.name}. You're here.`
      : `Level ${k} · ${p.name}: ${p.req}. ${k === 5 ? 'Your tree blossoms.' : 'Keep your word to get here.'}`;
    app && app.toast(msg);
    peekTimer = setTimeout(restStage, reduce ? 1500 : 3400);
  }
  function timelapse() {       // the whole journey in a few seconds: sprout → tree → back to today
    stopLapse(); q('[data-sprout-hint]').classList.add('gone');
    const step = reduce ? 500 : 1100;
    [2, 3, 4, 5].forEach((k, i) => lapseTimers.push(setTimeout(() => {
      showStage(k, `Level ${k}`);
      if (k === 5) UI.burst && UI.burst(q('[data-sprout]'), 70, 10);
    }, i * step)));
    lapseTimers.push(setTimeout(() => { restStage(); levelUp(); }, 4 * step + (reduce ? 400 : 1400)));
    const plan = growPlan();
    app && app.toast(`Keep your word and your sprout grows into a tree, ${state.name}. ${plan[4].req} gets you there.`);
  }

  /* ---------- The sprout: levels up when you arrive, and plays when you tap or drag it ---------- */
  const sproutGl = () => q('[data-sprout] .gl');
  let pokes = 0, downAt = null, moved = false;
  function levelUp() {
    const gl = sproutGl(); if (gl && gl._levelUp) gl._levelUp();
    const badge = q('[data-lvl]'); badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
    setTimeout(() => { UI.burst && UI.burst(q('[data-sprout]'), 80, 10); }, reduce ? 0 : 700);
  }
  function pokeSprout(big) {
    const gl = sproutGl(); if (gl && gl._poke) gl._poke(big);
    UI.burst && UI.burst(q('[data-sprout]'), big ? 40 : 18, big ? 8 : 6);
    q('[data-sprout-hint]').classList.add('gone');
    pokes++;
    const g = growth(), nx = g.plan[Math.min(4, g.lv)];
    const lines = [`Level ${g.lv} · ${STAGES[g.lv - 1]}. ${nx.req} and it becomes a ${nx.name.toLowerCase()}, ${state.name}.`, 'Wheee!', `Every one of your ${state.type.noun} grows it a little.`, 'It likes you.'];
    if (pokes === 1 || pokes % 4 === 0) app && app.toast(lines[pokes === 1 ? 0 : (pokes / 4) % lines.length | 0]);
  }
  q('[data-sprout]').addEventListener('pointerdown', e => { downAt = e.clientX; moved = false; });
  q('[data-sprout]').addEventListener('pointermove', e => { if (downAt != null && Math.abs(e.clientX - downAt) > 8) { moved = true; q('[data-sprout-hint]').classList.add('gone'); } });
  q('[data-sprout]').addEventListener('pointerup', () => { downAt = null; });

  let countdownDays = 0, countdownTimer = 0;
  function startCountdown() {
    const el = q('[data-countdown]');
    const draw = () => {
      const now = new Date(), target = new Date(now); target.setHours(24, 0, 0, 0); target.setDate(target.getDate() + countdownDays);
      let s = Math.max(0, Math.floor((target - now) / 1000));
      const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
      el.textContent = `${d ? d + 'd ' : ''}${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    };
    draw(); clearInterval(countdownTimer); countdownTimer = setInterval(draw, 1000);
  }
  function reveal() {
    buildHome();
    const cur = q('.wf.on'); if (cur) { cur.classList.remove('on'); cur.classList.add('past'); }
    scr.classList.remove('onboarding'); scr.classList.add('revealed');
    q('.content').scrollTop = 0;
    setTimeout(() => { UI.rain && UI.rain(scr, 120); }, reduce ? 0 : 400);
    setTimeout(levelUp, reduce ? 0 : 900);
    setTimeout(() => scr.classList.add('settled'), reduce ? 0 : 2200);
    startCountdown();
  }

  /* ---------- Clicks ---------- */
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('[data-go]'))) { go(el.dataset.go); return; }
    if ((el = t.closest('[data-name-next]'))) { submitName(); return; }
    if ((el = t.closest('[data-change-goal]'))) {
      const box = q('[data-goal-edit]'), open = box.hidden;
      box.hidden = !open; el.setAttribute('aria-expanded', String(open));
      if (open) setTimeout(() => goalIn.focus({ preventScroll: true }), 50);
      return;
    }
    if ((el = t.closest('[data-sugg-v]'))) { goalIn.value = el.dataset.suggV; setGoal(el.dataset.suggV); return; }
    if ((el = t.closest('[data-goal-bubble]'))) { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); return; }
    if ((el = t.closest('[data-start-v]'))) {
      if (el.dataset.startV === 'pick') { const d = q('[data-date]'); if (e.target !== d) { try { d.showPicker(); } catch (err) { d.focus(); } } return; }
      setStart(+el.dataset.startV); q('[data-pick-lbl]').textContent = 'Choose'; return;
    }
    if ((el = t.closest('[data-goal-next]'))) {   // the activation moment: stamp the goal, then move on
      state.value = null; state.yes = true; state.logged = false; state.slipped = false; state.picks = [];
      const bub = q('[data-goal-bubble]'); bub.classList.remove('activated'); void bub.offsetWidth; bub.classList.add('activated');
      q('[data-goal-meta]').textContent = state.start === 0 ? 'Activated · live today' : `Activated · goes live ${fmt(addDays(TODAY, state.start))}`;
      UI.burst && UI.burst(bub, 70, 10);
      setTimeout(() => go(state.start === 0 ? 'log' : 'more'), reduce ? 0 : 900);
      return;
    }
    if ((el = t.closest('[data-v]'))) { setVal(+el.dataset.v); return; }
    if ((el = t.closest('[data-yn]'))) { setYes(el.dataset.yn === '1'); return; }
    if ((el = t.closest('[data-log]'))) {
      const m = state.type.metric;
      state.logged = (m.type === 'duration' || m.type === 'count') ? true : state.yes;
      state.slipped = !state.logged;
      if (state.logged) UI.burst && UI.burst(el, 70, 10);
      setTimeout(() => go('more'), reduce ? 0 : 450);
      return;
    }
    if ((el = t.closest('[data-skip-log]'))) { state.logged = false; state.slipped = false; go('more'); return; }
    if ((el = t.closest('[data-more-back]'))) { go(state.start === 0 ? 'log' : 'goal'); return; }
    if ((el = t.closest('.gopt'))) { el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true')); syncPicks(); return; }
    if ((el = t.closest('[data-more-next]'))) { go('grow'); return; }
    if ((el = t.closest('[data-water]'))) { water(el); return; }
    if ((el = t.closest('[data-finish]'))) { reveal(); return; }
    if ((el = t.closest('[data-quicklog]'))) {
      const m = state.type.metric; state.logged = true; state.slipped = false;
      if (state.value == null) state.value = m.def;
      UI.burst && UI.burst(el, 50, 8); buildHome();
      const gl = sproutGl(); gl && gl._poke && gl._poke(true);
      app && app.toast(`Logged for today. Your sprout grew a little, ${state.name}.`); return;
    }
    if ((el = t.closest('[data-goal-open]'))) { app && app.toast(`Your ${state.goal} path fills in as you log each day.`); return; }
    if ((el = t.closest('[data-stage]'))) { peek(+el.dataset.stage); return; }
    if ((el = t.closest('[data-lvl]'))) { timelapse(); moved = false; return; }
    if ((el = t.closest('[data-sprout]'))) { if (!moved) pokeSprout(false); moved = false; return; }
    if ((el = t.closest('[data-sprout-chip]'))) { timelapse(); return; }
    if ((el = t.closest('[data-remind-toggle]'))) {
      const row = q('[data-remind-row]'), open = row.hidden; row.hidden = !open; el.setAttribute('aria-expanded', String(open)); return;
    }
    if ((el = t.closest('[data-tip]'))) {
      const dl = addDays(addDays(TODAY, state.start), 13);
      app && app.toast(el.dataset.tip === 'stake' ? `Keep your word by ${fmt(dl)} and your $5 stays yours.` : `Your first deadline is ${fmt(dl)}. Meet it to score your first one.`);
      return;
    }
    if ((el = t.closest('[data-gift]'))) {
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      app && app.toast(state.start === 0 ? 'Your Day 2 gift unlocks tomorrow. Check in to open it.' : 'Your first gift unlocks after your first check-in.');
      return;
    }
    if ((el = t.closest('[data-time]'))) {
      qa('[data-time]').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
      q('[data-remind-btn]').textContent = el.dataset.time;
      setTimeout(() => { q('[data-remind-row]').hidden = true; q('[data-remind-toggle]').setAttribute('aria-expanded', 'false'); }, reduce ? 0 : 700);
      app && app.toast(`We'll nudge you at ${el.dataset.time}, ${state.name}.`);
    }
  });
  syncName(); fitName();
})();
