/* First-day flow: welcome -> log today -> related goals -> grow your sprout -> Day 1 home */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const app = scr.__app, UI = window.LeverageUI || {};
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const reduce = !!UI.reduce;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const state = { minutes: 40, logged: false, goals: [], waters: 0 };
  const OK = '<span class="ok" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';

  /* ---------- Scenes ---------- */
  const ORDER = ['welcome', 'log', 'more', 'grow'];
  function go(step) {
    const cur = q('.wf.on'), next = q(`.wf[data-scene="${step}"]`);
    if (!next || cur === next) return;
    const fwd = ORDER.indexOf(step) > ORDER.indexOf(cur.dataset.scene);
    cur.classList.remove('on'); cur.classList.toggle('past', fwd);
    // enter from the right going forward, from the left going back
    next.style.transition = 'none'; next.classList.toggle('past', !fwd); void next.offsetWidth;
    next.style.transition = ''; next.classList.remove('past'); next.classList.add('on');
    next.scrollTop = 0;
    onEnter(step);
  }
  let congratsDone = false;
  function onEnter(step) {
    if (step === 'log' && !congratsDone) { congratsDone = true; setTimeout(() => UI.burst && UI.burst(q('.today3d .cal3d'), 70, 10), reduce ? 0 : 450); }
    if (step === 'grow' && state.waters < 3) { const c = q('[data-water]'); c.classList.remove('hint'); void c.offsetWidth; c.classList.add('hint'); }
  }

  /* ---------- Rotating motivation ---------- */
  const QUOTES = [
    'Small promises, kept daily, become who you are.',
    "You don't need more motivation. You need a promise you keep.",
    'Show up today. Future you is counting on it.',
    'Your word is the strongest thing you own.',
    'Start small. Start today. Keep going.'
  ];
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

  /* ---------- Log today ---------- */
  function setMin(v) {
    state.minutes = v;
    const n = q('[data-min]'); n.textContent = v; n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick');
    q('[data-min-btn]').textContent = v;
    q('[data-min-range]').value = v;
    q('[data-dial]').setAttribute('stroke-dasharray', `${Math.min(100, v / 120 * 100)} 100`);
    qa('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.m === v)));
  }
  q('[data-min-range]').addEventListener('input', e => setMin(+e.target.value));

  /* ---------- Related goals ---------- */
  function syncGoals() {
    const n = qa('.gopt[aria-pressed="true"]').length;
    q('[data-more-label]').textContent = n ? `Add ${n} goal${n > 1 ? 's' : ''} and continue` : 'Skip for now';
  }

  /* ---------- Grow your sprout (tap the can 3 times) ---------- */
  const cv = q('.drops'), g = cv.getContext('2d');
  let drops = [], dropRaf = 0;
  function sizeDrops() { const r = cv.getBoundingClientRect(), k = r.width / (cv.offsetWidth || 1); cv.width = cv.offsetWidth * 2; cv.height = cv.offsetHeight * 2; cv._k = k; }
  function pour(ms) {
    if (reduce) return;
    sizeDrops();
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
      const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, 5); gr.addColorStop(0, '#E0F2FE'); gr.addColorStop(1, 'rgba(96,165,250,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(d.x, d.y, 5, 0, Math.PI * 2); g.fill();
    });
    drops = drops.filter(d => d.life > 0 && d.y < H + 10);
    dropRaf = drops.length ? requestAnimationFrame(tick) : 0;
  }
  async function water(can) {
    if (state.waters >= 3) return;
    state.waters++;
    can.classList.remove('hint', 'pour'); void can.offsetWidth; can.classList.add('pour');
    pour(700);
    const n = state.waters;
    qa('.grow-dots i').forEach((d, i) => d.classList.toggle('on', i < n));
    await wait(650);
    q('.grow-stage .gl').style.setProperty('--g', String(.55 + n * .15));
    const msg = q('[data-grow-msg]');
    if (n === 1) msg.textContent = 'Nice. Again!';
    if (n === 2) msg.textContent = 'Almost there...';
    if (n === 3) {
      msg.innerHTML = '<b>Level 1 unlocked.</b> Your sprout grows every time you keep your word.';
      UI.burst && UI.burst(q('.grow-stage .gl'), 90, 11);
      can.disabled = true;
      const f = q('[data-finish]'); f.hidden = false; f.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: reduce ? 1 : 500, easing: 'ease-out' });
    }
    setTimeout(() => can.classList.remove('pour'), reduce ? 0 : 1200);
  }

  /* ---------- Day-1 home ---------- */
  function buildHome() {
    const logged = q('[data-logged]');
    if (state.logged) logged.querySelector('[data-logged-min]').textContent = `${state.minutes} min`;
    else { logged.classList.add('todo'); logged.innerHTML = `${OK}<button class="linkbtn" type="button" data-open>Log today's session</button>`; }
    if (state.goals.length) {
      const li = q('[data-added]'); li.hidden = false;
      li.querySelector('[data-added-list]').textContent = state.goals.map(x => x.name).join(' & ');
      const list = q('[data-commit-list]');
      state.goals.forEach(x => list.insertAdjacentHTML('beforeend',
        `<button class="glass commit hov" type="button" data-info="new"><span class="ring"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/></svg><b>0/${x.times}</b></span><span class="t"><b>${x.name}</b><span>${x.desc}</span></span><span class="r"><b>$5</b><span>${x.times}x a week</span></span></button>`));
      qa('[data-active]').forEach(e => { e.textContent = `${1 + state.goals.length} active`; });
    }
    qa('.rk-done li').forEach((li, i) => li.style.setProperty('--k', i));
    syncRoad();
  }
  function syncRoad() {
    const items = app ? app.items : [];
    const next = items.find(i => i.status === 'ongoing');
    qa('[data-mr]').forEach(c => {
      const it = items[+c.dataset.mr - 1]; if (!it) return;
      c.classList.toggle('met', it.status === 'met'); c.classList.toggle('next', it === next);
      c.textContent = it.status === 'met' ? '✓' : it.id;
    });
    const lines = qa('.mr-line'), done = items.filter(i => i.status === 'met').length;
    lines.forEach((l, i) => l.classList.toggle('on', i < done));
    const left = items.filter(i => i.status === 'ongoing').length;
    qa('[data-left-n]').forEach(e => { e.textContent = left; });
  }
  function reveal() {
    buildHome();
    const cur = q('.wf.on'); if (cur) { cur.classList.remove('on'); cur.classList.add('past'); }
    scr.classList.remove('onboarding'); scr.classList.add('revealed');
    q('.content').scrollTop = 0;
    setTimeout(() => { UI.rain && UI.rain(scr, 120); }, reduce ? 0 : 400);
    startCountdown();
  }
  function startCountdown() {
    const el = q('[data-countdown]');
    const draw = () => {
      const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
      let s = Math.max(0, Math.floor((mid - now) / 1000));
      const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
      el.textContent = `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    };
    draw(); setInterval(draw, 1000);
  }

  /* ---------- Clicks ---------- */
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('[data-go]'))) { go(el.dataset.go); return; }
    if ((el = t.closest('[data-m]'))) { setMin(+el.dataset.m); return; }
    if ((el = t.closest('[data-log]'))) {
      state.logged = true;
      if (app) { app.items[0].status = 'met'; app.update(); }
      UI.burst && UI.burst(el, 70, 10);
      setTimeout(() => go('more'), reduce ? 0 : 450);
      return;
    }
    if ((el = t.closest('[data-skip-log]'))) { state.logged = false; if (app) { app.items[0].status = 'ongoing'; app.update(); } go('more'); return; }
    if ((el = t.closest('.gopt'))) { el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true')); syncGoals(); return; }
    if ((el = t.closest('[data-more-next]'))) {
      state.goals = qa('.gopt[aria-pressed="true"]').map(b => ({ name: b.dataset.goal, desc: b.dataset.desc, times: +b.dataset.times }));
      go('grow'); return;
    }
    if ((el = t.closest('[data-water]'))) { water(el); return; }
    if ((el = t.closest('[data-finish]'))) { reveal(); return; }
    if ((el = t.closest('[data-gift]'))) {
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      app && app.toast('Your Day 2 gift unlocks tomorrow. Check in to open it.');
      return;
    }
    if ((el = t.closest('[data-time]'))) {
      qa('[data-time]').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
      q('[data-remind-lab]').textContent = `Reminder set for ${el.dataset.time}`;
      app && app.toast(`We'll nudge you tomorrow at ${el.dataset.time}.`);
      return;
    }
  });
  // keep the mini road in step with check-ins logged from the check-ins sheet
  const doneEl = q('.content [data-done]');
  if (doneEl) new MutationObserver(syncRoad).observe(doneEl, { childList: true, characterData: true, subtree: true });
  setMin(40); syncGoals();
})();
