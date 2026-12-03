(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const T = ms => reduce ? 1 : ms;
  const FP = 'M12 2.5c1.2 4.2 5.5 5.8 5.5 10.8a5.5 5.5 0 0 1-11 0c0-2.3 1.1-4 2.2-5 0 2.2 1.1 3.3 2.2 3.3 0-3.3-1.1-5.5 1.1-9.1z';
  const FLAME = n => `<span class="flame"><svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${FP}" fill="url(#gFlame)"/></svg></span>`;
  const CHK = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const XX = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* ---------- Size the phones to the window; the page scrolls if needed ---------- */
  function fit() {
    const narrow = innerWidth <= 500;
    const s = narrow ? innerWidth / 390 : Math.max(.5, Math.min(1, (innerHeight - 40) / 844, (innerWidth - 40) / 390));
    document.documentElement.style.setProperty('--s', s.toFixed(3));
    sizeFx();
  }
  addEventListener('resize', fit);

  /* ---------- Shared chrome: tab bar, day strip ---------- */
  const TABBAR = `
    <button class="tab on" type="button" aria-current="page"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.3 2.6a1 1 0 0 1 1.4 0l8.8 8.1a1 1 0 0 1-.7 1.7H19V20a1 1 0 0 1-1 1h-3.5v-5.5h-5V21H6a1 1 0 0 1-1-1v-7.6H3.2a1 1 0 0 1-.7-1.7z"/></svg>Home</button>
    <button class="tab" type="button"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.4"/><path d="M2.6 19.5c.6-3.4 3.2-5.3 6.4-5.3s5.8 1.9 6.4 5.3z"/><circle cx="16.8" cy="8.6" r="2.6"/><path d="M17.6 14.2c2.2.3 3.6 2 3.9 4.3h-3"/></svg>Co-op</button>
    <div class="fab-slot"><button class="fab" type="button" aria-label="New commitment"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
    <button class="tab" type="button"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3.2 4M16.5 6h3a3 3 0 0 1-3.2 4M12 14v4M8 21h8M9.5 18h5"/></svg>Progress</button>
    <button class="tab" type="button"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>Settings</button>`;
  $$('.tabbar').forEach(n => { n.innerHTML = TABBAR; });
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  $$('[data-days]').forEach(host => {
    let html = '';
    for (let d = 2; d <= 15; d++) {
      const dow = DOW[(d + 1) % 7];   // Dec 2, 2026 is a Wednesday
      const cls = d === 2 ? ' today' : d === 15 ? ' goal' : '';
      html += `<button class="day${cls}" type="button" data-day="${d}" data-dow="${dow}"${d === 2 ? ' aria-current="date"' : ''}><span>${d === 15 ? 'Due' : dow}</span><b>${d}</b></button>`;
    }
    host.innerHTML = html;
  });

  /* ---------- Count-ups ---------- */
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count, pre = el.dataset.prefix || '';
    if (reduce) return;
    const t0 = performance.now() + 500;
    const step = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1300)), e = 1 - Math.pow(1 - k, 4);
      el.textContent = pre + Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = pre + '0';
    requestAnimationFrame(step);
  });

  /* ---------- Tilt + sheen ---------- */
  if (!reduce) $$('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.classList.add('is-tilting');
      el.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      el.style.setProperty('--mx', ((x + .5) * 100) + '%'); el.style.setProperty('--my', ((y + .5) * 100) + '%');
    });
    el.addEventListener('pointerleave', () => { el.classList.remove('is-tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- Confetti (page-level canvas) ---------- */
  const cv = document.getElementById('fx'), ctx = cv.getContext('2d');
  let parts = [], raf = 0, dpr = 1;
  function sizeFx() { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  const COLORS = ['#2F6FED', '#5FD7F6', '#22C55E', '#FBBF24', '#F59E0B', '#A78BFA', '#F472B6'];
  function burst(el, n = 80, power = 10) {
    if (reduce || !el) return;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.3, v = power * (.45 + Math.random() * .75);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6, vr: (Math.random() - .5) * .4, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, c: COLORS[i % COLORS.length], life: 1, g: .32, drag: .985 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function rain(box, n = 140) {
    if (reduce) return;
    const r = box.getBoundingClientRect();
    for (let i = 0; i < n; i++) parts.push({ x: r.left + Math.random() * r.width, y: r.top - Math.random() * 200, vx: (Math.random() - .5) * 1.4, vy: 1.5 + Math.random() * 2.2,
      rot: Math.random() * 6, vr: (Math.random() - .5) * .3, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, c: COLORS[i % COLORS.length], life: 1.3, g: .03, drag: .995, clip: r });
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.y < (p.clip ? p.clip.bottom : innerHeight) + 30 && p.life > 0);
    for (const p of parts) {
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= .006;
      ctx.save();
      if (p.clip) { ctx.beginPath(); ctx.rect(p.clip.left, p.clip.top, p.clip.width, p.clip.height); ctx.clip(); }
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 2.2)); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- One interactive app per phone ---------- */
  const OVERLAYS = `
    <div class="sheet" hidden>
      <div class="sheet-scrim" data-sheet-close></div>
      <div class="sheet-panel" role="dialog" aria-modal="true" aria-label="Details" tabindex="-1">
        <div class="sheet-grab" aria-hidden="true"><span></span></div>
        <button class="sheet-x" type="button" data-sheet-close aria-label="Close">${CLOSE}</button>
        <div class="sheet-body"></div>
      </div>
    </div>
    <div class="cel" role="dialog" aria-modal="true" aria-label="Deadline met" hidden>
      <div class="cel-dim"></div><div class="cel-glow" aria-hidden="true"></div><div class="cel-rays" aria-hidden="true"></div><div class="cel-ring" aria-hidden="true"></div>
      <div class="env">
        <div class="env-back"></div>
        <div class="env-slot"><div class="letter">
          <div class="lc"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
          <h4>Deadline met!</h4><p class="nm">Hit the gym</p><span class="pl2">+$5 Leverage Won</span>
          <p class="bd">You kept your word, so your pledge amount stays with you.</p>
          <button class="btn done" type="button" data-cel-done><span class="face">Done</span></button>
        </div></div>
        <div class="env-front"><i class="tri-l"></i><i class="tri-r"></i><i class="tri-b"></i></div>
        <div class="env-flap"><i></i></div>
        <div class="env-seal" aria-hidden="true">${CHK(26)}</div>
      </div>
    </div>
    <div class="toast" role="status" aria-live="polite"></div>
    <div class="moment" hidden>
      <div class="mo-dim"></div>
      <div class="mo-stage">
        <div class="mo-ring" aria-hidden="true"></div>
        <div class="mo-fire"></div>
        <div class="bucket" aria-hidden="true"><span class="handle"></span><span class="body"></span><span class="rim"></span><span class="lip"></span></div>
      </div>
      <div class="mo-text" role="status" aria-live="polite"><b class="chrome"></b><span></span></div>
    </div>`;

  function App(scr) {
    const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
    scr.insertAdjacentHTML('beforeend', OVERLAYS);
    const items = [1, 2, 3].map(id => ({ id, status: 'ongoing' }));
    let tab = 'ongoing', sheetKind = null, active = 1, busy = false, toastTimer = 0, checked = false;
    const sheet = q('.sheet'), panel = q('.sheet-panel'), body = q('.sheet-body'), toastEl = q('.toast');
    const cel = q('.cel'), env = q('.env'), flap = q('.env-flap'), letter = q('.letter'), seal = q('.env-seal'), dim = q('.cel-dim');
    const k = () => scr.getBoundingClientRect().width / scr.clientWidth;   // phone scale

    /* ---------- Streak: live fire that flares when you check in and gets doused when you miss ---------- */
    let streakN = 1, streakLost = false, bigFire = null;
    const fires = [];
    const fireLevel = () => (streakLost ? 0 : checked ? 1.5 : 1);
    function mountFires(root) {
      root.querySelectorAll('[data-fire]').forEach(h => {
        if (h._fire || !h.clientWidth || !window.Fire) return;
        h._fire = Fire(h, { tall: +h.dataset.fireTall || 2.4, level: fireLevel() }); fires.push(h._fire);
      });
    }
    function setStreak() {
      qa('[data-streak-n]').forEach(e => { e.textContent = streakN; });
      qa('[data-streak-copy]').forEach(e => { e.innerHTML = streakLost ? 'Streak lost. Check in to relight it' : 'Keep your 1&#8209;day streak going'; });
      qa('.content .flame').forEach(f => f.classList.toggle('out', streakLost));
      fires.forEach(f => f.set(fireLevel()));
    }
    function setCheckinButtons() {
      qa('[data-checkin]').forEach(b => {
        b.classList.toggle('done', checked); b.setAttribute('aria-pressed', String(checked));
        const l = b.querySelector('[data-label]'); if (l) l.textContent = checked ? 'Checked in' : 'Check in';
      });
    }
    const MOMENTS = {
      kindle: ['Streak kept', 'Keep your 1&#8209;day streak going'],
      relight: ['Streak relit', 'Keep your 1&#8209;day streak going'],
      douse: ['Streak lost', 'You marked a miss. Check in to relight it.']
    };
    const momentEl = q('.moment');
    async function moment(kind) {
      const m = momentEl, host = m.querySelector('.mo-fire');
      m.querySelector('.mo-text b').innerHTML = MOMENTS[kind][0];
      m.querySelector('.mo-text span').innerHTML = MOMENTS[kind][1];
      m.hidden = false; m.className = 'moment ' + kind; void m.offsetWidth; m.classList.add('on');
      if (!bigFire && window.Fire) bigFire = Fire(host, { tall: 2.3, rate: 1.7 });
      if (bigFire) {
        bigFire.clear();
        if (kind === 'douse') {
          bigFire.set(1.9, true);
          setTimeout(() => {   // pour from wherever the tipped bucket's lip actually is
            const lip = m.querySelector('.bucket .lip').getBoundingClientRect(), c = bigFire.canvas.getBoundingClientRect(), kk = c.width / bigFire.canvas.offsetWidth;
            bigFire.pour((lip.left + lip.width / 2 - c.left) / kk, (lip.top + lip.height / 2 - c.top) / kk, T(1050), () => bigFire.out());
          }, T(1250));
          setTimeout(() => { bigFire.set(0); bigFire.out(); }, T(2500));
        } else {
          bigFire.set(.15, true);
          setTimeout(() => { bigFire.flare(3, 1.7); burst(host, 46, 9); }, T(260));
        }
      }
      await wait(kind === 'douse' ? 3500 : 2400);
      closeMoment();
    }
    function closeMoment() { momentEl.classList.remove('on'); setTimeout(() => { if (!momentEl.classList.contains('on')) momentEl.hidden = true; }, T(380)); }
    momentEl.addEventListener('click', closeMoment);
    function onMiss(it) {
      if (!streakLost) {
        streakLost = true; streakN = 0; checked = false;
        setCheckinButtons(); fires.forEach(f => f.out()); setStreak();
        moment('douse');
      } else toast(`${XX(16)}Check-in ${it.id} marked as missed. Being honest is what makes the pledge work.`);
    }
    function maybeRestore() {
      if (!streakLost || items.some(i => i.status === 'missed')) return false;
      streakLost = false; streakN = 1; setStreak(); fires.forEach(f => f.flare(2, fireLevel()));
      toast(`${FLAME(16)} Miss undone. Your 1-day streak is back.`);
      return true;
    }

    const next = () => items.find(i => i.status === 'ongoing');
    const metN = () => items.filter(i => i.status === 'met').length;

    function toast(html) {
      toastEl.innerHTML = html; toastEl.classList.add('on');
      clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2800);
    }

    /* Everything on screen that shows progress reads from here */
    function update() {
      const done = metN(), nx = next(), resolved = items.filter(i => i.status !== 'ongoing').length;
      const deadlines = Math.min(5, 3 + done);
      qa('[data-done]').forEach(e => { e.textContent = `${done}/3`; });
      qa('[data-done-text]').forEach(e => {
        const f = e.dataset.doneText;
        e.textContent = f === 'slash' ? `${done} / 3 done` : f === 'chk' ? `${done} of 3 check-ins` : `${done} of 3 done`;
      });
      qa('[data-next]').forEach(e => { e.textContent = nx ? `Check-in ${nx.id} of 3` : 'All check-ins done'; });
      qa('[data-next-lc]').forEach(e => { e.textContent = nx ? `check-in ${nx.id} of 3` : 'all check-ins done'; });
      qa('[data-ci-bar]').forEach(bar => [...bar.children].forEach((g, i) => {
        const it = items[i]; g.className = it.status === 'met' ? 'met' : it.status === 'missed' ? 'miss' : it === nx ? 'next' : '';
      }));
      qa('[data-ci-ring]').forEach(c => c.setAttribute('stroke-dasharray', `${done / 3 * 100} 100`));
      qa('[data-met-n]').forEach(e => { e.textContent = deadlines; });
      qa('[data-met-bar]').forEach(bar => [...bar.children].forEach((g, i) => { g.className = i < deadlines ? 'on' : ''; }));
      qa('[data-met-ring]').forEach(c => c.setAttribute('stroke-dasharray', `${deadlines / 5 * 100} 100`));
      qa('[data-node]').forEach(n => {
        const it = items[+n.dataset.node - 1], st = it.status === 'ongoing' ? (it === nx ? 'next' : 'todo') : it.status;
        if (n.dataset.st === st) return;
        n.dataset.st = st;
        n.classList.remove('next', 'todo', 'met', 'missed'); n.classList.add(st);
        n.querySelector('.coin3d').innerHTML = it.status === 'met' ? CHK(20) : it.status === 'missed' ? XX(16) : it.id;
        n.querySelector('.lbl > span').textContent = { next: 'Next up', todo: 'Upcoming', met: 'Done', missed: 'Missed' }[st];
      });
      const jb = q('[data-journey-btn]');
      if (jb) { const spot = q('[data-node].next'); if (spot) { spot.appendChild(jb); jb.hidden = false; } else jb.hidden = true; }
      qa('[data-lit]').forEach(p => p.classList.toggle('on', +p.dataset.lit <= resolved + 1));
      qa('[data-pulse]').forEach(p => p.classList.toggle('on', +p.dataset.pulse <= resolved + 1));
      qa('[data-arc]').forEach(a => {
        const it = items[+a.dataset.arc - 1];
        a.classList.remove('next', 'todo', 'met', 'missed');
        a.classList.add(it.status === 'ongoing' ? (it === nx ? 'next' : 'todo') : it.status);
      });
      qa('[data-next-strip]').forEach(sx => sx.classList.toggle('none', !nx));
      if (sheetKind === 'checkins') renderCheckins();
    }

    /* ---------- Sheets ---------- */
    function openSheet(kind, arg) {
      sheetKind = kind;
      panel.setAttribute('aria-label', kind === 'pledge' ? 'New commitment' : kind === 'checkins' ? 'Hit the gym check-ins' : 'Details');
      body.innerHTML = kind === 'checkins' ? checkinsShell() : kind === 'pledge' ? pledgeHTML() : infoHTML(arg);
      sheet.hidden = false; void sheet.offsetWidth;
      sheet.classList.add('open'); scr.classList.add('sheet-open');
      if (kind === 'checkins') renderCheckins();
      if (kind === 'pledge') bindPledge();
      if (kind === 'info') { mountGL(body); mountFires(body); }
      setTimeout(() => panel.focus({ preventScroll: true }), 60);
    }
    function closeSheet() {
      if (!sheetKind) return;
      sheetKind = null;
      sheet.classList.remove('open'); scr.classList.remove('sheet-open'); panel.style.transform = '';
      setTimeout(() => { if (!sheetKind) { sheet.hidden = true; body.innerHTML = ''; } }, T(450));
    }
    sheet.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
    (() => {   // drag the sheet down by its handle to dismiss
      const grab = q('.sheet-grab');
      let y0 = null, dy = 0;
      grab.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; panel.classList.add('dragging'); grab.setPointerCapture(e.pointerId); });
      grab.addEventListener('pointermove', e => { if (y0 == null) return; dy = (e.clientY - y0) / k(); panel.style.transform = `translateY(${dy > 0 ? dy : dy * .25}px)`; });
      const end = () => { if (y0 == null) return; y0 = null; panel.classList.remove('dragging'); if (dy > 100) closeSheet(); else panel.style.transform = ''; };
      grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
    })();

    /* Check-ins sheet */
    function checkinsShell() {
      return `<div class="sh-head">
          <span class="ring"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/><circle class="val" data-ci-ring cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="0 100"/></svg><b data-done>0/3</b></span>
          <span class="t"><h3>Hit the gym</h3><p>to feel good</p></span>
        </div>
        <div class="sh-meta"><span class="chip gold"><span class="coin">$</span>$5 on the line</span><span class="chip">3x streaks</span><span class="chip">3 times per week</span><span class="chip">Due Tue, Dec 15</span></div>
        <div class="cseg" data-on="${tab}" role="tablist"><span class="thumb" aria-hidden="true"></span>
          <button type="button" role="tab" data-ci-tab="ongoing" aria-selected="${tab === 'ongoing'}">Ongoing</button>
          <button type="button" role="tab" data-ci-tab="resolved" aria-selected="${tab === 'resolved'}">Resolved</button></div>
        <div class="rows" role="tabpanel"></div>`;
    }
    const mini = () => `<span class="mini-date"><span class="b">By Tue</span><span class="m">Dec</span><span class="d">15</span></span>`;
    function renderCheckins() {
      const host = q('.rows'); if (!host) return;
      const done = metN();
      qa('.sheet [data-done]').forEach(e => { e.textContent = `${done}/3`; });
      qa('.sheet [data-ci-ring]').forEach(c => c.setAttribute('stroke-dasharray', `${done / 3 * 100} 100`));
      const cs = q('.cseg'); cs.dataset.on = tab;
      qa('[data-ci-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ciTab === tab)));
      const nx = next();
      const list = items.filter(i => tab === 'ongoing' ? i.status === 'ongoing' : i.status !== 'ongoing');
      if (!list.length) {
        host.innerHTML = `<div class="empty">${tab === 'ongoing' ? CHK(30) + 'All caught up' : 'Nothing resolved yet'}</div>`;
        return;
      }
      host.innerHTML = list.map((it, i) => tab === 'ongoing'
        ? `<div class="srow" style="--i:${i}" data-id="${it.id}">
            <div class="srow-bg" aria-hidden="true"><span class="bg-done">${CHK(18)} Done</span><span class="bg-miss">Missed ${XX(16)}</span></div>
            <div class="srow-face">${mini()}<span class="rtext">${it === nx ? '<span class="tag">Next up</span>' : ''}<b>Check-in ${it.id} of 3</b><span class="s">Due by Tue, Dec 15</span></span>
              <button class="act x" type="button" data-act="missed" aria-label="Mark check-in ${it.id} as missed"><span class="face">${XX(16)}</span></button>
              <button class="act" type="button" data-act="met" aria-label="Mark check-in ${it.id} as done"><span class="face">${CHK(20)}</span></button></div></div>`
        : `<div class="srow" style="--i:${i}" data-id="${it.id}"><div class="srow-face" style="cursor:default">${mini()}
            <span class="rtext"><b>Check-in ${it.id} of 3</b><span class="pill ${it.status}">${it.status === 'met' ? '&#10003; Done' : '&#10005; Missed'}</span></span>
            <button class="undo" type="button" data-act="undo">Undo</button></div></div>`).join('')
        + (tab === 'ongoing' ? `<p class="hint">Swipe right if done, left if missed</p>` : '');
      if (tab === 'ongoing') qa('.rows .srow').forEach(bindSwipe);
    }
    function bindSwipe(row) {
      const face = row.querySelector('.srow-face');
      let x0 = null, dx = 0;
      face.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; dx = 0; face.style.transition = 'none'; face.setPointerCapture(e.pointerId); });
      face.addEventListener('pointermove', e => {
        if (x0 == null) return;
        dx = (e.clientX - x0) / k(); const d = Math.max(-170, Math.min(170, dx));
        face.style.transform = `translateX(${d}px) rotateY(${d * .05}deg)`;
        row.dataset.dir = d > 18 ? 'done' : d < -18 ? 'miss' : '';
      });
      const end = () => {
        if (x0 == null) return;
        x0 = null; face.style.transition = '';
        if (dx > 90) act(row, 'met'); else if (dx < -90) act(row, 'missed');
        else { face.style.transform = ''; row.dataset.dir = ''; }
      };
      face.addEventListener('pointerup', end); face.addEventListener('pointercancel', end);
    }
    async function act(row, a, btn) {
      if (busy) return;
      const it = items.find(x => x.id === +row.dataset.id); if (!it) return;
      busy = true;
      try {
        if (a === 'met') {
          if (btn) btn.classList.add('pop');
          await wait(220);
          it.status = 'met';
          const from = row.getBoundingClientRect().width ? row : null;
          update(); closeSheet();
          celebrate(from);
        } else if (a === 'missed') {
          row.classList.add('shake'); await wait(450);
          it.status = 'missed'; update();
          onMiss(it);
        } else { it.status = 'ongoing'; update(); if (!maybeRestore()) toast(`Check-in ${it.id} moved back to ongoing.`); }
      } finally { busy = false; }
    }

    /* Explainers */
    const INFO = {
      leverage: () => ({ ico: '<span class="gl" data-gl="coin" style="display:block"></span>', title: '$15', sub: 'Lifetime leverage won', body: 'Money you have kept by keeping your word. When you meet a deadline, your pledge stays with you instead of going to the app.' }),
      met: () => ({ ico: '', title: `${Math.min(5, 3 + metN())} of 5`, sub: 'Deadlines met', body: 'Deadlines you have hit across all of your commitments. Each one met is a pledge you kept.' }),
      streak: () => ({ ico: `<span class="info-fire" data-fire data-fire-tall="1.7"></span>`, title: `${streakN}-day streak`, sub: streakLost ? 'Streak lost. Check in to relight it' : 'Keep your 1-day streak going', body: 'Your streak is how many days in a row you have shown up. Check in to keep the fire burning. Marking a miss puts it out.' }),
      level: () => ({ ico: '<span class="gl" data-gl="sprout" style="display:block"></span>', title: 'Level 1', sub: 'Your sprout', body: 'Your sprout grows as you keep your word. Meet deadlines to level it up.' }),
      deadline: () => ({ ico: '<span class="cal3d" style="width:74px;height:84px"><span class="m">Dec</span><span class="d" style="font-size:32px">15</span><span class="w">Tue</span></span>', title: 'In 13 days', sub: 'Tue, Dec 15 · Hit the gym', body: `${3 - items.filter(i => i.status !== 'ongoing').length} check-ins still to go, with $5 on the line. Keep your word and the $5 stays yours. Miss it and you pay your pledge.` })
    };
    function infoHTML(key) {
      const d = (INFO[key] || INFO.leverage)();
      const metIcon = `<span class="ring" style="width:84px;height:84px"><svg width="84" height="84" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/><circle class="val" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="${Math.min(5, 3 + metN()) / 5 * 100} 100"/></svg><b style="font-size:16px">${Math.min(5, 3 + metN())}/5</b></span>`;
      return `<div class="info"><div class="ico">${key === 'met' ? metIcon : d.ico}</div><h3 class="chrome">${d.title}</h3><span class="sub">${d.sub}</span><p>${d.body}</p>
        <button class="btn" type="button" data-sheet-close><span class="face">Got it</span></button></div>`;
    }

    /* New commitment (pledge) */
    let pl = { times: 3, amt: 10, weeks: 2 };
    function pledgeHTML() {
      pl = { times: 3, amt: 10, weeks: 2 };
      return `<div class="pl">
        <h3>New commitment</h3>
        <p>Put money on your word. Keep it and the money stays yours.</p>
        <div class="fld"><label for="g-${uid}">Goal</label><input type="text" id="g-${uid}" data-f="goal" placeholder="e.g. Hit the gym" autocomplete="off"><span class="err" data-err></span></div>
        <div class="fld"><label for="w-${uid}">Why</label><input type="text" id="w-${uid}" data-f="why" placeholder="e.g. to feel good" autocomplete="off"></div>
        <div class="two">
          <div class="fld"><span class="lab">Times per week</span><div class="stepper"><button type="button" data-step="-1" aria-label="Fewer times">&minus;</button><b data-times aria-live="polite">3</b><button type="button" data-step="1" aria-label="More times">+</button></div></div>
          <div class="fld"><span class="lab">Deadline</span><div class="opts" data-weeks>${[1, 2, 4].map(w => `<button type="button" data-w="${w}" aria-pressed="${w === 2}">${w}w</button>`).join('')}</div></div>
        </div>
        <div class="fld"><span class="lab">Your pledge</span>
          <div class="pledge-box"><div class="stack" data-stack aria-hidden="true"></div><div><div class="amt chrome gold" data-amt>$10</div><div class="cap">You pay this only if you miss the deadline.</div></div></div>
          <input type="range" min="1" max="100" value="10" data-range aria-label="Pledge amount in dollars">
          <div class="opts" data-quick>${[5, 10, 15, 25, 50].map(a => `<button type="button" data-a="${a}" aria-pressed="${a === 10}">$${a}</button>`).join('')}</div>
        </div>
        <div class="honest"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M9 12l2 2 4-4"/></svg><span>Be honest with yourself. The app only works if you mark misses as misses.</span></div>
        <button class="btn" type="button" data-pledge><span class="face" data-pledge-label>Pledge $10</span></button>
      </div>`;
    }
    const uid = Math.random().toString(36).slice(2, 7);
    function drawPledge() {
      const n = Math.max(1, Math.min(10, Math.round(pl.amt / 6)));
      const st = q('[data-stack]');
      if (st && st.childElementCount !== n) st.innerHTML = Array.from({ length: n }, (_, i) => `<i style="bottom:${i * 6}px;animation-delay:${i * 30}ms"></i>`).join('');
      q('[data-amt]').textContent = `$${pl.amt}`;
      q('[data-pledge-label]').textContent = `Pledge $${pl.amt}`;
      q('[data-times]').textContent = pl.times;
      q('[data-range]').value = pl.amt;
      qa('[data-quick] button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.a === pl.amt)));
      qa('[data-weeks] button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.w === pl.weeks)));
    }
    function bindPledge() {
      drawPledge();
      q('[data-range]').addEventListener('input', e => { pl.amt = +e.target.value; drawPledge(); });
      const g = q('[data-f="goal"]');
      g.addEventListener('input', () => { g.classList.remove('bad'); q('[data-err]').textContent = ''; });
    }
    function submitPledge(btn) {
      const g = q('[data-f="goal"]'), why = q('[data-f="why"]').value.trim();
      const goal = g.value.trim();
      if (!goal) { g.classList.remove('bad'); void g.offsetWidth; g.classList.add('bad'); q('[data-err]').textContent = 'Add a goal first, like "Read 20 pages".'; g.focus(); return; }
      burst(btn, 90, 11);
      const p = { ...pl };
      closeSheet();
      addCommitment(goal, why, p);
      toast(`${CHK(16)}You're on the hook: <b>${esc(goal)}</b>, ${p.times}x a week, $${p.amt} on the line.`);
    }
    const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function addCommitment(goal, why, p) {
      active++;
      qa('[data-active]').forEach(e => { e.textContent = e.dataset.active === 'card' ? `${active} commitments` : `${active} active`; });
      qa('[data-commit-list]').forEach(list => {
        const html = list.dataset.commitList === 'card'
          ? `<button class="ocard tilt" type="button" data-info="new" style="height:150px;background:linear-gradient(135deg,#7C3AED 0%,#3B2A9E 50%,#151B4F 100%)"><span class="ttl">${esc(goal)}</span><span class="sub">${esc(why || 'Just started')}</span><span class="amt"><b>$${p.amt}</b><span>${p.times}x a week<br>due in ${p.weeks} week${p.weeks > 1 ? 's' : ''}</span></span></button>`
          : `<button class="glass commit hov" type="button" data-info="new"><span class="ring"><svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="19"/></svg><b>0/${p.times}</b></span><span class="t"><b>${esc(goal)}</b><span>${esc(why || 'Just started')}</span></span><span class="r"><b>$${p.amt}</b><span>${p.times}x a week</span></span></button>`;
        list.insertAdjacentHTML('beforeend', html);
        const el = list.lastElementChild;
        el.animate([{ opacity: 0, transform: 'perspective(800px) rotateX(-40deg) translateY(-20px)' }, { opacity: 1, transform: 'none' }], { duration: T(700), easing: 'cubic-bezier(.2,.8,.2,1)' });
        setTimeout(() => el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }), 200);
      });
    }

    /* ---------- Celebration: chrome envelope ---------- */
    const anim = (el, kf, ms, o = {}) => el.animate(kf, { duration: T(ms), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards', ...o }).finished;
    const FLAP_SHUT = 'perspective(700px) rotateX(0deg)', FLAP_OPEN = 'perspective(700px) rotateX(180deg)';
    const L_IN = 'translateY(118px) scale(.62)', L_OUT = 'translateY(-150px) scale(1)';
    let resolveClose = null;
    function offset(el) {
      const s = scr.getBoundingClientRect(), kk = k();
      const cx = scr.clientWidth / 2, cy = scr.clientHeight / 2 - 30;
      if (!el) return { dx: 0, dy: 160 };
      const r = el.getBoundingClientRect();
      return { dx: (r.left + r.width / 2 - s.left) / kk - cx, dy: (r.top + r.height / 2 - s.top) / kk - cy };
    }
    function resetCel() {
      [env, flap, letter, dim].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      cel.classList.remove('glow', 'party'); seal.classList.remove('on'); flap.style.zIndex = 4;
      q('[data-cel-done]').disabled = false;
    }
    async function celebrate(fromEl) {
      resetCel();
      const { dx, dy } = offset(fromEl);
      cel.hidden = false;
      anim(dim, [{ opacity: 0 }, { opacity: 1 }], 450);
      setTimeout(() => cel.classList.add('glow'), T(650));
      await anim(env, [
        { transform: `translate(${dx}px,${dy}px) scale(.36) rotateX(40deg) rotateY(-35deg) rotateZ(-12deg)`, opacity: 0 },
        { opacity: 1, offset: .08 },
        { transform: `translate(${dx * .35}px,${dy * .35 - 50}px) scale(.82) rotateX(-18deg) rotateY(28deg) rotateZ(9deg)`, offset: .5 },
        { transform: 'translate(0px,0px) scale(1.06) rotateX(6deg) rotateY(-8deg) rotateZ(-3deg)', offset: .8 },
        { transform: 'translate(0px,0px) scale(1) rotateX(0deg) rotateY(0deg) rotateZ(0deg)', opacity: 1 }
      ], 1200, { easing: 'cubic-bezier(.3,.7,.25,1)' });
      setTimeout(() => { flap.style.zIndex = 1; }, T(270));
      await anim(flap, [{ transform: FLAP_SHUT }, { transform: FLAP_OPEN }], 540, { easing: 'cubic-bezier(.5,0,.3,1)' });
      cel.classList.add('party');
      anim(env, [{ transform: 'translate(0px,0px)' }, { transform: 'translate(0px,150px)' }], 750);
      setTimeout(() => { rain(scr, 160); burst(letter.querySelector('.lc'), 70, 10); }, T(380));
      await anim(letter, [{ transform: L_IN }, { transform: L_OUT }], 800, { easing: 'cubic-bezier(.34,1.35,.64,1)' });
      q('[data-cel-done]').focus({ preventScroll: true });
      return new Promise(r => { resolveClose = r; });
    }
    async function closeCelebration() {
      const done = q('[data-cel-done]');
      if (!resolveClose || done.disabled) return;
      done.disabled = true;
      cel.classList.remove('party');
      anim(env, [{ transform: 'translate(0px,150px)' }, { transform: 'translate(0px,0px)' }], 650, { easing: 'cubic-bezier(.5,0,.3,1)' });
      await anim(letter, [{ transform: L_OUT }, { transform: L_IN }], 650, { easing: 'cubic-bezier(.5,0,.3,1)' });
      setTimeout(() => { flap.style.zIndex = 4; }, T(230));
      await anim(flap, [{ transform: FLAP_OPEN }, { transform: FLAP_SHUT }], 460, { easing: 'cubic-bezier(.5,0,.3,1)' });
      seal.classList.add('on'); burst(seal, 24, 5);
      await wait(700);
      cel.classList.remove('glow');
      anim(dim, [{ opacity: 1 }, { opacity: 0 }], 600);
      await anim(env, [{ transform: 'translate(0px,0px) scale(1)', opacity: 1 }, { transform: 'translate(0px,60px) scale(.15) rotateZ(14deg)', opacity: 0 }], 600, { easing: 'cubic-bezier(.5,0,.5,1)' });
      cel.hidden = true; resetCel();
      const r = resolveClose; resolveClose = null; r();
      // a page can leave its own closing line on the celebration (the path does, per week or month)
      const note = cel.dataset.toast; delete cel.dataset.toast;
      toast(`${CHK(16)}${note || `${metN()} of 3 check-ins done for Hit the gym.`}`);
    }
    cel.addEventListener('keydown', e => { if (e.key === 'Escape') closeCelebration(); });

    /* ---------- One click handler per phone ---------- */
    scr.addEventListener('click', e => {
      const t = e.target; let el;
      if ((el = t.closest('[data-cel-done]'))) { closeCelebration(); return; }
      if ((el = t.closest('[data-href]'))) {
        const to = el.dataset.href; scr.classList.add('leaving');
        setTimeout(() => { location.href = to; }, T(260)); return;
      }
      if ((el = t.closest('[data-back]'))) {
        scr.classList.add('leaving-back');
        setTimeout(() => { if (document.referrer && history.length > 1) history.back(); else location.href = el.dataset.back || 'screen-a.html'; }, T(260));
        return;
      }
      if ((el = t.closest('[data-sheet-close]'))) { closeSheet(); return; }
      if ((el = t.closest('[data-pledge]'))) { submitPledge(el); return; }
      if ((el = t.closest('[data-step]'))) { pl.times = Math.max(1, Math.min(7, pl.times + +el.dataset.step)); drawPledge(); return; }
      if ((el = t.closest('[data-a]'))) { pl.amt = +el.dataset.a; drawPledge(); return; }
      if ((el = t.closest('[data-w]'))) { pl.weeks = +el.dataset.w; drawPledge(); return; }
      if ((el = t.closest('[data-ci-tab]'))) { tab = el.dataset.ciTab; renderCheckins(); return; }
      if ((el = t.closest('[data-act]'))) { act(el.closest('[data-id]'), el.dataset.act, el); return; }
      if ((el = t.closest('[data-quick]'))) {      // ✓ / ✕ on the next check-in
        const nx = next(); if (!nx || busy) return;
        const r = el.getBoundingClientRect(), origin = { getBoundingClientRect: () => r };
        const box = el.closest('[data-next-strip], .jpair') || el;
        busy = true;
        if (el.dataset.quick === 'met') {
          el.classList.add('pop');
          setTimeout(() => { el.classList.remove('pop'); nx.status = 'met'; update(); busy = false; celebrate(origin); }, T(220));
        } else {
          box.classList.add('shake');
          setTimeout(() => { box.classList.remove('shake'); nx.status = 'missed'; update(); busy = false; onMiss(nx); }, T(450));
        }
        return;
      }
      if ((el = t.closest('[data-checkin]'))) {    // daily Check in keeps the streak (separate from ✓ / ✕)
        checked = !checked;
        setCheckinButtons();
        if (checked) {
          const relit = streakLost;
          if (relit) { streakLost = false; streakN = 1; }
          setStreak();
          fires.forEach(f => f.flare(2.4, fireLevel()));
          qa('.content .flame').forEach(f => { f.classList.remove('boost'); void f.offsetWidth; f.classList.add('boost'); });
          moment(relit ? 'relight' : 'kindle');
        } else { setStreak(); toast("Today's check-in undone."); }
        return;
      }
      if ((el = t.closest('[data-open]'))) { openSheet('checkins'); return; }
      if ((el = t.closest('[data-info="new"]'))) { toast('Your new commitment starts today. Its first check-in shows up here.'); return; }
      if ((el = t.closest('[data-info]'))) { openSheet('info', el.dataset.info); return; }
      if ((el = t.closest('[data-day]'))) {
        const d = +el.dataset.day, left = 15 - d;
        toast(d === 15 ? 'Tue, Dec 15: deadline day for Hit the gym.' : `${el.dataset.dow}, Dec ${d}: ${left} day${left === 1 ? '' : 's'} before the deadline.`);
        return;
      }
      if ((el = t.closest('.fab'))) { el.classList.add('turn'); setTimeout(() => el.classList.remove('turn'), 600); openSheet('pledge'); return; }
      if ((el = t.closest('.tab'))) {
        el.classList.remove('bounce'); void el.offsetWidth; el.classList.add('bounce');
        if (!el.classList.contains('on')) toast(`${el.textContent.trim()} gets designed once we pick a home screen direction.`);
        return;
      }
    });

    update();
    mountFires(scr); setStreak();
    scr.__app = { items, update, celebrate, onMiss, maybeRestore, toast, openSheet, closeSheet, moment, mountFires, setStreak,
      get streakLost() { return streakLost; } };
  }
  $$('.scr').forEach(App);

  /* ---------- Journey: the trail is a tilted 3D board that follows the pointer ---------- */
  $$('.v3-map').forEach(map => {
    const plane = map.querySelector('.v3-plane'); if (!plane) return;
    const sparks = map.querySelector('.v3-sparks');
    if (sparks) sparks.innerHTML = Array.from({ length: 16 }, () =>
      `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 92).toFixed(1)}%;--z:${Math.round(Math.random() * 90 - 20)}px;animation-delay:${(-Math.random() * 6).toFixed(2)}s;animation-duration:${(4 + Math.random() * 4).toFixed(2)}s"></i>`).join('');
    if (reduce) return;
    // Idle: a slow sway. Pointer over the board: it tilts toward the pointer and then holds still, so stops are easy to tap.
    let tx = 0, ty = 0, cx = 0, cy = 0, vis = true, hover = false, amp = 1, lastX = '', lastY = '';
    map.addEventListener('pointermove', e => { const r = map.getBoundingClientRect(); hover = true; tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; });
    map.addEventListener('pointerleave', () => { hover = false; tx = 0; ty = 0; });
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(map);
    const t0 = performance.now();
    const ease = (a, b) => (Math.abs(b - a) < .003 ? b : a + (b - a) * .08);
    const loop = t => {
      if (vis) {
        const sec = (t - t0) / 1000;
        cx = ease(cx, tx * .6); cy = ease(cy, ty * .6); amp = ease(amp, hover ? 0 : 1);
        const px = (22 + cy * 10 + Math.sin(sec * .5) * 2 * amp).toFixed(1), py = (cx * 14 + Math.sin(sec * .35) * 4 * amp).toFixed(1);
        if (px !== lastX) { plane.style.setProperty('--px', px + 'deg'); lastX = px; }
        if (py !== lastY) { plane.style.setProperty('--py', py + 'deg'); lastY = py; }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });

  /* ---------- Live 3D (three.js): sprout with orbiting coins, and a chrome gold coin ---------- */
  const SPROUT_SVG = '<svg class="fallback" viewBox="0 0 80 72" aria-hidden="true"><ellipse cx="40" cy="66" rx="30" ry="4" fill="rgba(0,0,0,.35)"/><path d="M8 62C9 47 71 47 72 62Q40 70 8 62Z" fill="#8a4f2c"/><path d="M40 56C40 46 40 40 41 33" stroke="#5FBF5A" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M41 34C31 20 15 21 9 29C18 40 33 41 41 34Z" fill="#5cc94a"/><path d="M41 32C49 16 65 13 72 21C65 34 50 37 41 32Z" fill="#7bd66f"/></svg>';
  const COIN_SVG = '<svg class="fallback" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="30" fill="#FBBF24" stroke="#B45309" stroke-width="4"/><text x="40" y="51" text-anchor="middle" font-size="30" font-weight="900" fill="#8A4B08" font-family="Inter,sans-serif">$</text></svg>';
  const TROPHY_SVG = '<svg class="fallback" viewBox="0 0 24 24" fill="none" stroke="#FBBF24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3.2 4M16.5 6h3a3 3 0 0 1-3.2 4M12 14v4M8 21h8M9.5 18h5"/></svg>';
  function fallback(root) { $$('[data-gl]', root).forEach(h => { if (!h.firstChild) h.innerHTML = h.dataset.gl === 'coin' ? COIN_SVG : h.dataset.gl === 'trophy' ? TROPHY_SVG : SPROUT_SVG; }); }
  fallback(document);
  let three = null;
  function mountGL(root) {
    fallback(root);
    if (reduce) return;
    if (!three) three = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    three.then(() => $$('[data-gl]', root).forEach(h => { if (!h.dataset.mounted) { try { mount(h); } catch (e) {} } })).catch(() => {});
  }
  function studio(T3, renderer) {
    const env = new T3.Scene(), sky = new T3.SphereGeometry(10, 32, 16);
    const cols = [], pos = sky.attributes.position, c = new T3.Color(), lo = new T3.Color(0x050b1c), hi = new T3.Color(0xbcd4ff);
    for (let i = 0; i < pos.count; i++) { c.copy(lo).lerp(hi, (pos.getY(i) / 10 + 1) / 2); cols.push(c.r, c.g, c.b); }
    sky.setAttribute('color', new T3.Float32BufferAttribute(cols, 3));
    env.add(new T3.Mesh(sky, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide })));
    [[0, 6, 4, 8, 3, 0xffffff], [-6, 2, 3, 2.5, 6, 0x8fc4ff], [6, 1, -2, 2.5, 5, 0xffe2a8], [0, 1.2, 7, 12, .5, 0xffffff]].forEach(([x, y, z, w, h, col]) => {
      const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: col, side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    });
    return new T3.PMREMGenerator(renderer).fromScene(env, .02).texture;
  }
  function mount(host) {
    const T3 = window.THREE, blue = /-blue$/.test(host.dataset.gl), kind = host.dataset.gl.replace(/-blue$/, ''), W = host.clientWidth, H = host.clientHeight;
    const PAL = blue ? { soil: 0x16264f, stem: 0x9cc0ff, leaf: 0x4f86f7, coin: 0xdfe8ff, bloom: 0xffffff, bloomGlow: 0x2f6fed, seed: 0xe6eeff } : { soil: 0x6e3b1f, stem: 0x6b4a2b, leaf: 0x5cc94a, coin: 0xf6c544, bloom: 0xfff1f6, bloomGlow: 0x553344 };
    if (!W || !H) return;
    host.dataset.mounted = '1';
    const renderer = new T3.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H);
    renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping;
    const col = h => new T3.Color(h).convertSRGBToLinear();
    const scene = new T3.Scene(); scene.environment = studio(T3, renderer);
    scene.add(new T3.HemisphereLight(0xcfe3ff, 0x0b1530, .5));
    const key = new T3.DirectionalLight(0xffffff, 1.5); key.position.set(2, 4, 3); scene.add(key);
    const rimL = new T3.DirectionalLight(0x5fd7f6, 1.2); rimL.position.set(-3, 2, -3); scene.add(rimL);
    const camera = new T3.PerspectiveCamera(30, W / H, .1, 50);
    const root = new T3.Group(); scene.add(root);
    let update, tx = 0, cxp = 0;
    const card = host.closest('button, section, .glass') || host;
    card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; });
    card.addEventListener('pointerleave', () => { tx = 0; });
    if (kind === 'coin') {
      camera.position.set(0, 0, 5.2); camera.lookAt(0, 0, 0);
      const face = document.createElement('canvas'); face.width = face.height = 256;
      const g = face.getContext('2d');
      const grd = g.createRadialGradient(100, 90, 10, 128, 128, 128); grd.addColorStop(0, '#FFF3B0'); grd.addColorStop(.6, '#F6C544'); grd.addColorStop(1, '#C98A12');
      g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(120,70,0,.5)'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#8A4B08'; g.font = '900 150px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 128, 140);
      const tex = new T3.CanvasTexture(face); tex.encoding = T3.sRGBEncoding;
      const faceMat = new T3.MeshStandardMaterial({ map: tex, metalness: .85, roughness: .25 });
      const edgeMat = new T3.MeshStandardMaterial({ color: col(0xe0a92a), metalness: 1, roughness: .2 });
      const coin = new T3.Mesh(new T3.CylinderGeometry(1, 1, .18, 64), [edgeMat, faceMat, faceMat]);
      coin.rotation.x = Math.PI / 2; root.add(coin);
      root.add(new T3.Mesh(new T3.TorusGeometry(1, .07, 16, 64), edgeMat));
      let spin = 0;
      update = (s2, dt) => { cxp += (tx - cxp) * .08; spin += dt * (1.1 + Math.abs(cxp) * 6); root.rotation.y = spin; root.position.y = Math.sin(s2 * 1.5) * .08; root.rotation.x = Math.sin(s2 * .8) * .15; };
    } else if (kind === 'trophy') {
      camera.position.set(0, .15, 5); camera.lookAt(0, .1, 0);
      const gold = new T3.MeshStandardMaterial({ color: col(blue ? 0xdfe8ff : 0xf6c544), metalness: 1, roughness: .16, side: T3.DoubleSide });
      const profile = [[0, -1], [.58, -1], [.58, -.86], [.2, -.78], [.13, -.5], [.11, -.22], [.26, -.06], [.6, .24], [.72, .72], [.76, 1], [.68, 1], [.63, .74], [.52, .32], [.22, .06], [0, .03]]
        .map(p => new T3.Vector2(p[0], p[1]));
      root.add(new T3.Mesh(new T3.LatheGeometry(profile, 56), gold));
      [-1, 1].forEach(sd => {
        const hd = new T3.Mesh(new T3.TorusGeometry(.26, .055, 12, 32, Math.PI), gold);
        hd.position.set(sd * .74, .56, 0); hd.rotation.z = -sd * Math.PI / 2; root.add(hd);
      });
      const star = new T3.Mesh(new T3.OctahedronGeometry(.16, 0), new T3.MeshStandardMaterial({ color: col(blue ? 0xffffff : 0xfff2b0), metalness: .6, roughness: .2, emissive: col(blue ? 0x1d4ed8 : 0x7a5200) }));
      star.position.y = 1.3; root.add(star);
      root.scale.setScalar(.82);
      update = s2 => {
        cxp += (tx - cxp) * .06;
        root.rotation.y = s2 * .9 + cxp * 1.6; root.position.y = Math.sin(s2 * 1.6) * .06;
        star.rotation.y = -s2 * 2.4; star.position.y = 1.3 + Math.sin(s2 * 2.2) * .06;
      };
    } else {
      // The plant grows with your level: 0 seed, 1 sprout, 2 seedling, 3 sapling, 4 young tree, 5 tree in bloom.
      const small = kind === 'sprout-sm', lv0 = host.dataset.level;
      let stage = Math.max(0, Math.min(5, lv0 != null && lv0 !== '' ? +lv0 : 1)), stageT = stage;
      const mat = (c, o) => new T3.MeshStandardMaterial(Object.assign({ color: col(c), roughness: .5, envMapIntensity: .6 }, o || {}));
      const soil = new T3.Mesh(new T3.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat(PAL.soil, { roughness: 1, envMapIntensity: .3 }));
      soil.scale.set(.9, .42, .9); root.add(soil);
      const plant = new T3.Group(); plant.position.y = .3; root.add(plant);
      const bark = mat(PAL.stem, { roughness: .55 });
      const trunk = new T3.Mesh(new T3.CylinderGeometry(.055, .085, 1, 14), bark); plant.add(trunk);
      const seed = new T3.Mesh(new T3.SphereGeometry(.26, 36, 24), new T3.MeshPhysicalMaterial({ color: col(PAL.seed || PAL.stem), roughness: .3, clearcoat: 1, clearcoatRoughness: .15, envMapIntensity: .9 }));
      plant.add(seed);
      const leafMat = new T3.MeshPhysicalMaterial({ color: col(PAL.leaf), roughness: .4, clearcoat: .8, clearcoatRoughness: .25, envMapIntensity: .7 });
      const leafGeo = new T3.SphereGeometry(1, 32, 16);
      const mkLeaf = (side, turn) => {
        const pv = new T3.Group(), m = new T3.Mesh(leafGeo, leafMat);
        m.scale.set(.58, .1, .32); m.position.set(side * .52, .14, 0); m.rotation.z = side * .38;
        pv.add(m); pv.rotation.y = turn || 0; plant.add(pv); return pv;
      };
      const L = mkLeaf(-1), R = mkLeaf(1);
      const mid = [mkLeaf(-1, 1.2), mkLeaf(1, 1.2), mkLeaf(-1, 2.4), mkLeaf(1, -.6)];
      const branches = [0, 1, 2, 3].map(i => {
        const g2 = new T3.Group(), m = new T3.Mesh(new T3.CylinderGeometry(.028, .05, 1, 10), bark);
        m.position.y = .5; g2.add(m); g2.rotation.set(0, i * 1.57 + .4, .78 + (i % 2) * .12); plant.add(g2); return g2;
      });
      const crownMat = new T3.MeshPhysicalMaterial({ color: col(PAL.leaf), roughness: .45, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .6, flatShading: true });
      const crown = new T3.Group(); plant.add(crown);
      [[0, 0, 0, .78], [-.6, -.22, .18, .56], [.6, -.18, -.14, .6], [.12, -.28, .6, .52], [-.18, -.24, -.58, .54], [.02, .5, .05, .52], [.42, .3, .35, .42], [-.4, .28, -.3, .44]]
        .forEach(([x, y, z, r]) => { const m = new T3.Mesh(new T3.IcosahedronGeometry(r, 1), crownMat); m.position.set(x, y, z); crown.add(m); });
      const bloomMat = mat(PAL.bloom || 0xffffff, { roughness: .3, emissive: col(PAL.bloomGlow || 0x334477), emissiveIntensity: .35 });
      const blooms = Array.from({ length: 18 }, (_, i) => {
        const m = new T3.Mesh(new T3.SphereGeometry(.065, 10, 8), bloomMat), th = i * 2.4, ph = .25 + (i % 6) * .2;
        m.position.set(Math.cos(th) * Math.sin(ph) * 1.02, Math.cos(ph) * .72 + .05, Math.sin(th) * Math.sin(ph) * 1.02); crown.add(m); return m;
      });
      // what floats around the plant: water droplets on the blue (welcome) plant, coins elsewhere
      const dropGeo = blue ? new T3.LatheGeometry(Array.from({ length: 25 }, (_, i) => {
        const t = Math.PI * (1 - i / 24);                                // teardrop: round at the bottom, pointed at the top
        return new T3.Vector2(Math.sin(t) * Math.sin(t / 2) * .62, Math.cos(t) * .5);
      }), 40) : null;
      const dropMat = blue ? new T3.MeshPhysicalMaterial({ color: col(0xa9c8ff), roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .03,
        envMapIntensity: 1.6, transparent: true, opacity: .85, emissive: col(0x1d4ed8), emissiveIntensity: .2 }) : null;
      const coins = small ? [] : (blue ? [0, 1, 2, 3] : [0, 1, 2]).map(i => {
        const g2 = new T3.Group();
        if (blue) {
          const m = new T3.Mesh(dropGeo, dropMat); m.scale.setScalar(.34 + (i % 2) * .08); g2.add(m);
          const hi = new T3.Mesh(new T3.SphereGeometry(.03, 10, 8), new T3.MeshBasicMaterial({ color: 0xffffff }));   // a glint of light
          hi.position.set(-.06, -.02, .13 + (i % 2) * .02); g2.add(hi);
          scene.add(g2); return { g: g2, ph: i * 1.571, drop: true };
        }
        const cm = new T3.MeshStandardMaterial({ color: col(PAL.coin), metalness: 1, roughness: .2 });
        const m = new T3.Mesh(new T3.CylinderGeometry(.2, .2, .05, 40), cm); m.rotation.x = Math.PI / 2; g2.add(m);
        g2.add(new T3.Mesh(new T3.TorusGeometry(.2, .022, 10, 40), cm)); scene.add(g2); return { g: g2, ph: i * 2.094 };
      });
      const ramp = (x, a2, b2) => Math.max(0, Math.min(1, (x - a2) / (b2 - a2)));
      const smooth = k => k * k * (3 - 2 * k);
      const tiny = v => Math.max(.001, v);
      let topY = 1.6;
      function shape(st) {
        const shoot = smooth(ramp(st, .05, .9));                          // below 1 the seed swells, cracks and sends up a shoot
        const h = st >= 1 ? 1.15 + (st - 1) * .5 : 1.15 * shoot, rf = st >= 1 ? 1 + (st - 1) * .7 : .75 + .25 * shoot;
        const seedK = 1 - smooth(ramp(st, .62, 1)), swell = 1 + Math.min(st, .62) * .35;
        const lift = .5 * seedK;                                         // the shoot pushes out of the top of the seed
        trunk.scale.set(rf, tiny(h), rf); trunk.position.y = lift + h / 2;
        seed.scale.set(tiny(seedK * swell), tiny(seedK * swell * 1.25), tiny(seedK * swell)); seed.position.y = .24 - (1 - seedK) * .14;
        seed.rotation.z = Math.min(st, .62) * .5;
        const sprout = 1 - smooth(ramp(st, 2.7, 3.5));                 // the first two leaves give way to the crown
        const open = smooth(ramp(st, .5, 1));                           // the first leaves unfold as it sprouts
        [L, R].forEach(p => { p.position.set(0, h + lift, 0); p.scale.setScalar(tiny(open * sprout * (1 + Math.max(0, st - 1) * .2))); });
        const leaves = smooth(ramp(st, 1.3, 2.2)) * (1 - smooth(ramp(st, 3.6, 4.4)));   // more leaves along the stem
        mid.forEach((p, i) => { p.position.set(0, h * (.42 + i * .1), 0); p.scale.setScalar(tiny(leaves * .78)); });
        const br = smooth(ramp(st, 2.4, 3.4));                          // branches
        branches.forEach((g2, i) => { g2.position.y = h * (.58 + (i % 2) * .1); g2.scale.set(rf * .75, tiny(br * (.55 + Math.max(0, st - 2.4) * .22)), rf * .75); });
        const cr = smooth(ramp(st, 3, 4.6));                            // leafy crown
        crown.position.y = h + .2 * cr; crown.scale.setScalar(tiny(cr * (.78 + Math.max(0, st - 3) * .2)));
        const bl = smooth(ramp(st, 4.4, 5));                            // blossoms at the top level
        blooms.forEach((m, i) => m.scale.setScalar(tiny(bl * (.8 + (i % 3) * .2))));
        topY = .3 + Math.max(h + lift, .6) + Math.max(.35 * sprout * open, 1.35 * cr * (.78 + Math.max(0, st - 3) * .2));
      }
      host._setStage = v => { stageT = Math.max(0, Math.min(5, v)); };
      host._getStage = () => stageT;
      let spin = 0, spinV = 0, hop = 0, growAt = 0, nowS = 0, dragX = null;
      if (host.hasAttribute('data-interactive')) {
        const tgt = host.closest('[data-sprout]') || host;
        tgt.addEventListener('pointerdown', e => { dragX = e.clientX; });
        tgt.addEventListener('pointermove', e => { if (dragX == null) return; spinV += (e.clientX - dragX) * .005; dragX = e.clientX; });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => tgt.addEventListener(ev, () => { dragX = null; }));
      }
      host._poke = big => { hop = big ? 1.5 : 1; spinV += big ? .35 : .18; };
      host._levelUp = () => { growAt = nowS; hop = 0; };
      const tanF = Math.tan(15 * Math.PI / 180);
      update = (s2, dt) => {
        nowS = s2; cxp += (tx - cxp) * .06;
        stage += (stageT - stage) * Math.min(1, (dt || .016) * 3.2); shape(stage);
        spinV *= .94; spin += spinV; hop = Math.max(0, hop - .028);
        const g = Math.min(1, Math.max(0, s2 - growAt) / 1.1), back = 1 + 2.7 * Math.pow(g - 1, 3) + 1.7 * Math.pow(g - 1, 2);
        const jump = Math.sin(Math.min(1, hop) * Math.PI);
        root.scale.setScalar(Math.max(.01, back) * .8 * (1 + jump * .08));
        root.rotation.y = Math.sin(s2 * .7) * .5 + cxp * 1.4 + spin; root.position.y = Math.sin(s2 * 1.4) * .04 + jump * .32;
        const flap = .09 + jump * .55;
        L.rotation.z = Math.sin(s2 * (1.7 + jump * 14)) * flap; R.rotation.z = -Math.sin(s2 * (1.7 + jump * 14) + .6) * flap;
        crown.rotation.z = Math.sin(s2 * 1.1) * .03 + jump * .08 * Math.sin(s2 * 20); crown.rotation.x = Math.sin(s2 * .9) * .025;
        // keep the whole plant in frame as it grows
        const kz = Math.min(1, stage);                                  // closer in while it's still a seed
        const vis = Math.max(2.3 + kz, topY * .8 * 1.32), d = vis / 2 / tanF * (small ? .87 : 1), look = Math.max(.4 + .22 * kz, topY * .8 * .47);
        camera.position.set(0, look + .28, d); camera.lookAt(0, look, 0);
        coins.forEach((kk, i) => {
          const sg = Math.max(1, stage), a2 = s2 * .8 + kk.ph, rr = .85 + (sg - 1) * .28, yy = .85 + (sg - 1) * .45;
          kk.g.position.set(Math.cos(a2) * rr, yy + Math.sin(a2 * 1.3) * .25, Math.sin(a2) * rr);
          if (kk.drop) {                                                    // droplets bob and wobble like they're about to fall
            kk.g.position.y += Math.sin(s2 * 2.6 + kk.ph * 2) * .08;
            kk.g.rotation.set(Math.sin(s2 * 1.9 + kk.ph) * .12, 0, Math.sin(s2 * 2.3 + kk.ph) * .14);
            const wob = 1 + Math.sin(s2 * 5 + kk.ph) * .04;
            kk.g.scale.set(wob, 2 - wob, wob).multiplyScalar(Math.max(.01, g * smooth(ramp(stage, .8, 1))));
          } else { kk.g.rotation.y = s2 * 2.2 + kk.ph; kk.g.scale.setScalar(Math.max(.01, g * smooth(ramp(stage, .8, 1)))); }
        });
      };
    }
    host.innerHTML = ''; host.appendChild(renderer.domElement);
    let visible = true, t0 = 0, last = 0;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
    const frame = t => {
      if (!host.isConnected) { renderer.dispose(); return; }
      if (!t0) { t0 = t; last = t; }
      if (visible) { update((t - t0) / 1000, (t - last) / 1000); renderer.render(scene, camera); }
      last = t; requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  mountGL(document);
  // Every page starts from scratch: nothing about the user is remembered (and any name older versions saved is cleared).
  try { localStorage.removeItem('lv-name'); } catch (e) {}
  // pages can swap the confetti palette (the welcome flow stays in blue and white)
  const palette = arr => { COLORS.splice(0, COLORS.length, ...arr); };
  window.LeverageUI = { burst, rain, mountGL, reduce, palette };
  fit();
})();
