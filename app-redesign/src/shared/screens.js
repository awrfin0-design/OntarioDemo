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
  // the bar: Home on the left, a long Create key in the middle, Settings on the right (progress lives on Home now)
  const TABBAR = `
    <button class="tab on" type="button" data-tab="home" aria-current="page"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.3 2.6a1 1 0 0 1 1.4 0l8.8 8.1a1 1 0 0 1-.7 1.7H19V20a1 1 0 0 1-1 1h-3.5v-5.5h-5V21H6a1 1 0 0 1-1-1v-7.6H3.2a1 1 0 0 1-.7-1.7z"/></svg>Home</button>
    <div class="fab-slot"><button class="fab wide" type="button" aria-label="Commit to something new"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Commit…</span></button></div>
    <button class="tab" type="button" data-tab="settings"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>Settings</button>`;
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
      // no confetti: water drops, stretched along their fall, with a glint
      const sp = Math.hypot(p.vx, p.vy), r0 = Math.max(2.4, p.w * .5), st = Math.min(2.2, 1 + sp * .08);
      ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)) * .9;
      const gd = ctx.createRadialGradient(-r0 * .35, -r0 * .2, r0 * .1, 0, 0, r0 * 1.2); gd.addColorStop(0, 'rgba(255,255,255,.95)'); gd.addColorStop(.35, 'rgba(160,215,255,.75)'); gd.addColorStop(1, 'rgba(47,111,237,.55)');
      ctx.fillStyle = gd; ctx.beginPath(); ctx.moveTo(0, -r0 * st * 1.3); ctx.bezierCurveTo(r0 * .9, -r0 * st * .3, r0, r0 * .5, 0, r0); ctx.bezierCurveTo(-r0, r0 * .5, -r0 * .9, -r0 * st * .3, 0, -r0 * st * 1.3); ctx.fill(); ctx.restore();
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
    // the project path holds still: a fixed tilt, no sway and no pointer tilt, so the stops never shift under your finger
    if (reduce || map.classList.contains('pp-map')) return;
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
  function fallback(root) { $$('[data-gl]', root).forEach(h => { if (!h.firstChild && h.dataset.gl !== 'sprout-blue') h.innerHTML = h.dataset.gl === 'coin' ? COIN_SVG : h.dataset.gl === 'trophy' ? TROPHY_SVG : SPROUT_SVG; }); }
  fallback(document);
  let three = null;
  function mountGL(root) {
    fallback(root);
    if (reduce) return;
    if (!three) three = window.THREE ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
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
    const pano = kind === 'sprout' && blue;                       // the welcome plant: green, in a wide field, the camera sways
    if (pano) Object.assign(PAL, { stem: 0x28b33c, leaf: 0x17b23a, soil: 0x1a2a52 });
    if (!W || !H) return;
    host.dataset.mounted = '1';
    const renderer = new T3.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); renderer.setSize(W, H);          // 1.5 is plenty for a plant, and half the pixels of 2x
    renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping;
    const col = h => new T3.Color(h).convertSRGBToLinear();
    const scene = new T3.Scene(); scene.environment = studio(T3, renderer);
    scene.add(new T3.HemisphereLight(0xcfe3ff, 0x0b1530, .5));
    const key = new T3.DirectionalLight(0xffffff, 1.5); key.position.set(2, 4, 3); scene.add(key);
    const rimL = new T3.DirectionalLight(pano ? 0x7dff9a : 0x5fd7f6, pano ? .35 : 1.2); rimL.position.set(-3, 2, -3); scene.add(rimL);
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
      // Below 1 it germinates like a real seed: it swells and splits along its seam, a root slips into the soil,
      // the stem pushes up as a hook, then straightens, pulls its first two leaves free and leaves the husk behind.
      const small = kind === 'sprout-sm', lv0 = host.dataset.level, PI = Math.PI;
      let stage = Math.max(0, Math.min(5, lv0 != null && lv0 !== '' ? +lv0 : 1)), stageT = stage, wet = 0, wetT = 0;
      const mat = (c, o) => new T3.MeshStandardMaterial(Object.assign({ color: col(c), roughness: .5, envMapIntensity: .6 }, o || {}));
      const soilMat = mat(PAL.soil, { roughness: 1, envMapIntensity: .3 }), soilDry = col(PAL.soil), soilWet = col(blue ? 0x0c1838 : 0x3b1d0c);
      // the ground: on the welcome page a wide field that fades into the night; elsewhere a mound in a card
      const groundY = (x, z) => { const r = Math.hypot(x, z); return .3 + .12 * Math.exp(-r * r / .5) + .035 * Math.sin(x * 1.3 + .5) * Math.cos(z * 1.1) * Math.min(1, r / 2.5); };
      if (pano) {
        const G = new T3.PlaneGeometry(18, 18, 120, 120); G.rotateX(-PI / 2);
        const gp = G.attributes.position;
        for (let i = 0; i < gp.count; i++) gp.setY(i, groundY(gp.getX(i), gp.getZ(i)));
        G.computeVertexNormals();
        const tex = (draw, n) => { const cv = document.createElement('canvas'); cv.width = cv.height = n; draw(cv.getContext('2d'), n); return new T3.CanvasTexture(cv); };
        const earth = (base, dk, lt) => (g, n) => {                       // fine earth: specks and soft patches
          g.fillStyle = base; g.fillRect(0, 0, n, n);
          for (let i = 0; i < 260; i++) { const x = Math.random() * n, y = Math.random() * n, r = 6 + Math.random() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${Math.random() < .5 ? dk : lt},.16)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
          for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .55 ? dk : lt},${(.12 + Math.random() * .25).toFixed(2)})`; g.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6); }
        };
        const soilTex = tex(earth('#4a5878', '12,18,40', '150,165,200'), 1024);
        soilTex.encoding = T3.sRGBEncoding;
        // light mode: the same field in daylight (pale blue-grey earth)
        let dayTex = null, isDay = null;
        const darkDry = soilDry.clone(), darkWet = soilWet.clone();
        host._day = on => {
          if (on === isDay) return; isDay = on;
          if (on && !dayTex) { dayTex = tex(earth('#c3cfe9', '70,88,140', '240,245,255'), 1024); dayTex.encoding = T3.sRGBEncoding; }
          soilMat.map = on ? dayTex : soilTex; soilMat.needsUpdate = true;
          soilDry.copy(on ? col(0xb4c2e4) : darkDry); soilWet.copy(on ? col(0x7d90c2) : darkWet);
          pebbleMat.color.copy(col(on ? 0x8a9bc6 : 0x2a3a66)); crumbMatP().color.copy(col(on ? 0x6f82b5 : 0x0d1937));
        };
        const fade = tex((g, n) => { const gr = g.createRadialGradient(n / 2, n / 2, n * .06, n / 2, n / 2, n / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.45, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, n, n); }, 256);
        soilMat.map = soilTex; soilMat.alphaMap = fade; soilMat.transparent = true;
        const field = new T3.Group(); root.add(field); field.add(new T3.Mesh(G, soilMat));
        // a small mound for when the plant is shown on its own (the header of the road), spinning slowly
        const mound = new T3.Mesh(new T3.SphereGeometry(.62, 40, 12, 0, PI * 2, 0, PI / 2), soilMat); mound.scale.y = .32; mound.position.y = .27; mound.visible = false; root.add(mound);
        host._mini = on => { field.visible = !on; mound.visible = on; };
        const pebbleMat = mat(0x2a3a66, { roughness: .8, envMapIntensity: .35, flatShading: true });
        for (let i = 0; i < 70; i++) {                                    // crumbs near the plant, stones further out
          const near = i < 34, a2 = i * 2.39996 + Math.random() * .4, rr = near ? .16 + Math.random() * 1.1 : 1.3 + Math.random() * 5.2;
          const x = Math.cos(a2) * rr, z = Math.sin(a2) * rr, sz = near ? .018 + Math.random() * .03 : .03 + Math.random() * .07;
          if (!near && z > .6 && Math.abs(x) < 3) continue;           // nothing big right in front of the lens
          const m = new T3.Mesh(new T3.IcosahedronGeometry(sz, 0), near ? crumbMatP() : pebbleMat);
          m.position.set(x, groundY(x, z) + sz * .3, z); m.rotation.set(i, i * .7, i * 1.3); m.scale.y = .7; field.add(m);
        }
        function crumbMatP() { return crumbMatP.m || (crumbMatP.m = mat(0x0d1937, { roughness: .9, envMapIntensity: .25, flatShading: true })); }
        // tufts of young grass across the field
        const grassMat = mat(0x3f9c4a, { roughness: .6, envMapIntensity: .5 });
        const blade = new T3.ConeGeometry(.01, .13, 4); blade.translate(0, .065, 0);
        const grass = new T3.InstancedMesh(blade, grassMat, 240), M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), V = new T3.Vector3(), S3 = new T3.Vector3();
        for (let i = 0; i < 240; i++) {
          const t = Math.floor(i / 4), a2 = t * 2.39996 + 1.1, rr = 1.5 + (t * 37 % 60) / 60 * 5.5, x = Math.cos(a2) * rr + (i % 4 - 1.5) * .03, z = Math.sin(a2) * rr + ((i * 7) % 4 - 1.5) * .03;
          E.set((Math.random() - .5) * .6, Math.random() * PI, (Math.random() - .5) * .6); Q.setFromEuler(E);
          const h = z > .8 && Math.abs(x) < 2.5 ? 0 : .6 + Math.random() * .9; S3.set(h ? 1 : 0, h, h ? 1 : 0); V.set(x, groundY(x, z) - .01, z);
          M4.compose(V, Q, S3); grass.setMatrixAt(i, M4);
        }
        field.add(grass);
      } else {
        const soil = new T3.Mesh(new T3.SphereGeometry(1, 64, 24, 0, PI * 2, 0, PI / 2), soilMat);
        soil.scale.set(.9, .42, .9); root.add(soil);
        const crumbMat = mat(blue ? 0x0d1937 : 0x4a2712, { roughness: .9, envMapIntensity: .25, flatShading: true });
        for (let i = 0; i < 30; i++) {                                    // crumbs of soil on the mound
          const a2 = i * 2.39996, rr = .16 + (i % 10) / 10 * .66, m = new T3.Mesh(new T3.IcosahedronGeometry(.022 + (i % 4) * .011, 0), crumbMat);
          m.position.set(Math.cos(a2) * rr, .42 * Math.sqrt(Math.max(0, 1 - (rr / .9) ** 2)), Math.sin(a2) * rr); m.rotation.set(i, i * .7, i * 1.3); root.add(m);
        }
      }
      const plant = new T3.Group(); plant.position.y = .3; root.add(plant);
      const gloss = new T3.PointLight(0xf4fff0, 0, 1.6, 2); root.add(gloss);
      const bark = mat(PAL.stem, { roughness: .55, envMapIntensity: pano ? .2 : .6 });
      const trunk = new T3.Mesh(new T3.CylinderGeometry(.042, .068, 1, 14), bark); plant.add(trunk);

      // the seed: a striped, flattened teardrop in two halves that split along the seam
      const seedTex = (() => {
        const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
        const dark = blue ? '#0d1a3a' : '#2a2018', light = blue ? 'rgba(196,214,252,.5)' : 'rgba(239,230,212,.55)';
        const bg = g.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, blue ? '#152a5a' : '#3a2c20'); bg.addColorStop(.5, dark); bg.addColorStop(1, blue ? '#0a1530' : '#1f1711');
        g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 14; i++) {                                    // fine, broken pale streaks from tip to tail, like a real seed coat
          const x = (i + .5) * 256 / 14 + Math.sin(i * 3.1) * 5, w = 1.6 + (i % 3) * 1.1, gr = g.createLinearGradient(x - w, 0, x + w, 0);
          gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, light); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; for (let y = 0; y < 256;) { const h = 30 + Math.random() * 90; g.fillRect(x - w, y, w * 2, h); y += h + Math.random() * 14; }
        }
        for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${blue ? '190,213,255' : '240,225,200'},${(Math.random() * .14).toFixed(3)})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1, 2 + Math.random() * 6); }
        const t = new T3.CanvasTexture(cv); t.encoding = T3.sRGBEncoding; return t;
      })();
      const coatMat = new T3.MeshPhysicalMaterial({ map: seedTex, bumpMap: seedTex, bumpScale: .004, roughness: .5, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .5, side: T3.DoubleSide });
      const fleshMat = new T3.MeshPhysicalMaterial({ color: col(pano ? 0x8fdc6a : blue ? 0xb8ccf2 : 0xf6efe0), roughness: .55, clearcoat: pano ? .1 : .3, envMapIntensity: pano ? .25 : .6, side: T3.DoubleSide });
      const prof = Array.from({ length: 41 }, (_, i) => { const y = -1 + i / 20; return new T3.Vector2(Math.max(.0005, Math.sqrt(Math.max(0, 1 - y * y)) * (1 - .45 * ((y + 1) / 2) ** 2)), y); });
      const SX = .13, SY = .34, SZ = .25, HZ = .2;
      const seedG = new T3.Group(), seedIn = new T3.Group(); seedIn.rotation.y = PI / 2; seedG.add(seedIn); plant.add(seedG);
      const SEED_POS = new T3.Vector3(-.04, .3, .05), SEED_TILT = -.55;
      const halves = [0, 1].map(k => {
        const hinge = new T3.Group(); hinge.position.z = -HZ; seedIn.add(hinge);
        const shellG = new T3.LatheGeometry(prof, 30, k * PI, PI); shellG.scale(SX, SY, SZ);
        const sh = new T3.Shape(); prof.forEach((p, i) => (i ? sh.lineTo(p.x, p.y) : sh.moveTo(p.x, p.y))); for (let i = prof.length - 1; i >= 0; i--) sh.lineTo(-prof[i].x, prof[i].y);
        const capG = new T3.ShapeGeometry(sh, 3); capG.rotateY(PI / 2); capG.scale(SX, SY * .97, SZ * .97);
        const shell = new T3.Mesh(shellG, coatMat), cap = new T3.Mesh(capG, fleshMat);
        shell.position.z = cap.position.z = HZ; cap.position.x = k ? -.004 : .004;
        hinge.add(shell, cap); return hinge;
      });
      seedG.position.copy(SEED_POS); seedG.rotation.z = SEED_TILT; seedG.updateMatrixWorld(true);
      const toPlant = v => v.applyMatrix4(seedIn.matrix).applyMatrix4(seedG.matrix);
      const TIP = toPlant(new T3.Vector3(0, SY * .96, 0)), TAIL = toPlant(new T3.Vector3(0, -SY * .9, 0));

      // the young stem and root are tubes rebuilt only while they're still changing
      const stemTube = new T3.Mesh(new T3.BufferGeometry(), bark); plant.add(stemTube);
      const rootMat = mat(pano ? 0xc9e6b0 : blue ? 0xdfe9ff : 0xf3ead6, { roughness: .6, envMapIntensity: pano ? .25 : .6 });
      const rootTube = new T3.Mesh(new T3.BufferGeometry(), rootMat); plant.add(rootTube);
      let stemKey = '', rootKey = '', stemTop = 0;
      const tubeFrom = (pts, r) => new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 30, r, 10, false);

      // leaves: a real leaf outline, cupped and curving up toward the tip
      const lf = new T3.Shape(); lf.moveTo(0, 0); lf.bezierCurveTo(.2, .5, .72, .5, 1.1, 0); lf.bezierCurveTo(.72, -.5, .2, -.5, 0, 0);
      const leafGeo = new T3.ShapeGeometry(lf, 16), lp = leafGeo.attributes.position;
      for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i); lp.setXYZ(i, x, .16 * x * x + .42 * y * y, y); }
      leafGeo.computeVertexNormals();
      const leafTex = (() => {                                           // a darker base, a pale midrib and fine side veins
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
        const c0 = blue && !pano ? '#1d4ed8' : pano ? '#06761B' : '#1f7a2c', c1 = blue && !pano ? '#6fa0ff' : pano ? '#24D23C' : '#86dc69', vein = blue && !pano ? 'rgba(220,232,255,.55)' : pano ? 'rgba(96,232,104,.34)' : 'rgba(230,252,214,.6)';
        const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
        g.strokeStyle = vein; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(128, 62, 240, 64); g.stroke();
        g.lineWidth = 1.4; for (let i = 1; i < 6; i++) { const x = i * 38; [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 18, 64 + sd * 22, x + 40, 64 + sd * 44); g.stroke(); }); }
        const t = new T3.CanvasTexture(cv); t.encoding = T3.sRGBEncoding; t.repeat.set(1 / 1.1, 1); t.offset.set(0, .5); return t;
      })();
      const leafMat = new T3.MeshPhysicalMaterial({ map: leafTex, roughness: .5, clearcoat: pano ? .03 : .35, clearcoatRoughness: .35, envMapIntensity: pano ? .15 : .35, side: T3.DoubleSide });
      const cot = new T3.Group(); plant.add(cot);                       // the first two leaves ride on the stem's tip
      const mkLeaf = (side, turn, parent) => {
        const pv = new T3.Group(), m = new T3.Mesh(leafGeo, leafMat);
        m.position.y = .03; m.rotation.set(.55, side < 0 ? PI : 0, .38);   // rolled a little toward the viewer
        pv.add(m); pv.rotation.y = turn || 0; (parent || plant).add(pv); return pv;
      };
      const L = mkLeaf(-1, 0, cot), R = mkLeaf(1, 0, cot);
      const mid = [0, 1, 2, 3, 4, 5, 6, 7].map(i => mkLeaf(i % 2 ? -1 : 1, .6 + i * 2.4));   // spiralling up the stem: one more with every level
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
      // coins orbit the plant on the other screens; the welcome plant keeps its space clear
      const coins = (small || blue) ? [] : [0, 1, 2].map(i => {
        const g2 = new T3.Group(), cm = new T3.MeshStandardMaterial({ color: col(PAL.coin), metalness: 1, roughness: .2 });
        const m = new T3.Mesh(new T3.CylinderGeometry(.2, .2, .05, 40), cm); m.rotation.x = PI / 2; g2.add(m);
        g2.add(new T3.Mesh(new T3.TorusGeometry(.2, .022, 10, 40), cm)); scene.add(g2); return { g: g2, ph: i * 2.094 };
      });
      const ramp = (x, a2, b2) => Math.max(0, Math.min(1, (x - a2) / (b2 - a2)));
      const smooth = k => k * k * (3 - 2 * k);
      const tiny = v => Math.max(.001, v);
      let topY = 1.6;
      // walk a stem from its base: it leans with the seed's tip, then bends over into a hook near the top
      function stemPts(base, len, lean, hook) {
        const N = 16, pts = [base.clone()]; let x = base.x, y = base.y, ang = lean;
        for (let i = 1; i <= N; i++) {
          const t = i / N; ang = lean * (1 - t) + hook * smooth(ramp(t, .4, 1));
          x += Math.sin(ang) * len / N; y += Math.cos(ang) * len / N; pts.push(new T3.Vector3(x, y, base.z));
        }
        return { pts, ang };
      }
      function shape(st) {
        const e1 = smooth(ramp(st, .02, .33)), e2 = smooth(ramp(st, .3, .66)), u = smooth(ramp(st, .62, 1));
        const sprouted = st >= .999;
        // the husk: swells, cracks, opens wide as the stem pulls free, then drops back and fades as the plant grows
        const gone = smooth(ramp(st, .9, 1));
        seedG.visible = gone < .999;
        seedIn.scale.setScalar(tiny((1 + .08 * e1 - .1 * u) * (1 - gone)));
        const a2 = .11 * e1 + .1 * e2 + 1.1 * u;
        halves[0].rotation.y = a2; halves[1].rotation.y = -a2;
        seedG.position.set(SEED_POS.x - .24 * u, SEED_POS.y - .1 * u - .12 * gone, SEED_POS.z + .12 * u); seedG.rotation.z = SEED_TILT - .7 * u;
        // the root: out of the tail end and down into the soil
        const rl = .26 * e1 + .14 * e2 + .1 * u, rk = rl.toFixed(3);
        rootTube.visible = rl > .01 && gone < .999;
        if (rootTube.visible && rk !== rootKey) {
          rootKey = rk; const rp = stemPts(TAIL, rl, PI * .82, .5).pts; rootTube.geometry.dispose(); rootTube.geometry = tubeFrom(rp, .02);
        }
        // the stem: first a hook pushing through, then upright on the spot where the plant will grow
        let h, tip, tipAng = 0;
        if (!sprouted) {
          const len = .5 * e2 + .65 * u, base = TIP.clone().lerp(new T3.Vector3(0, 0, 0), u);
          const lean = (.55 * (1 - u)), hook = PI * .92 * (1 - u) * e2;
          stemTube.visible = len > .01;
          const sk = `${len.toFixed(3)}|${u.toFixed(3)}`;
          const w = stemPts(base, Math.max(.001, len), lean, hook);
          if (stemTube.visible && sk !== stemKey) { stemKey = sk; stemTube.geometry.dispose(); stemTube.geometry = tubeFrom(w.pts, .045); }
          tip = w.pts[w.pts.length - 1]; tipAng = w.ang; h = tip.y;
          stemTop = Math.max(...w.pts.map(p => p.y));
          trunk.visible = false;
        } else {
          stemTube.visible = false; trunk.visible = true;
          h = 1.15 + Math.min(st - 1, 1.5) * .62 + Math.max(0, st - 2.5) * .3; tip = new T3.Vector3(0, h, 0); stemTop = h;
          const rf = 1 + (st - 1) * .38; trunk.scale.set(rf, h, rf); trunk.position.y = h / 2;
        }
        const rf = sprouted ? 1 + (st - 1) * .38 : 1;
        // the first two leaves: folded tight inside the hook, then they open
        const fold = 1 - smooth(ramp(st, .78, 1)), sprout = 1 - smooth(ramp(st, 2.7, 3.5));
        cot.position.copy(tip); cot.rotation.z = -tipAng;
        const cs = .6 * (sprouted ? 1 + Math.min(st - 1, 1.5) * .45 : .42 * smooth(ramp(st, .4, .66)) + .58 * u);   // the first leaves fill out level by level
        [L, R].forEach(p => { p.scale.setScalar(tiny(cs * sprout)); p.children[0].rotation.z = .3 + fold * 1.2; p.children[0].rotation.x = .55 * (1 - fold); });
        const leaves = 1 - smooth(ramp(st, 3.6, 4.4));                 // a new leaf for every level, low on the stem first
        mid.forEach((p, i) => { p.position.set(0, h * (.24 + i * .085), 0); p.scale.setScalar(tiny(leaves * (.6 - i * .035) * smooth(ramp(st, 1.12 + i * .2, 1.24 + i * .2)))); });
        const br = smooth(ramp(st, 2.4, 3.4));                          // branches
        branches.forEach((g2, i) => { g2.position.y = h * (.58 + (i % 2) * .1); g2.scale.set(rf * .75, tiny(br * (.55 + Math.max(0, st - 2.4) * .22)), rf * .75); });
        const cr = smooth(ramp(st, 3, 4.6));                            // leafy crown
        crown.position.y = h + .2 * cr; crown.scale.setScalar(tiny(cr * (.78 + Math.max(0, st - 3) * .2)));
        const bl = smooth(ramp(st, 4.4, 5));                            // blossoms at the top level
        blooms.forEach((m, i) => m.scale.setScalar(tiny(bl * (.8 + (i % 3) * .2))));
        topY = .3 + Math.max(stemTop, .6) + Math.max(.35 * sprout * (1 - fold), 1.35 * cr * (.78 + Math.max(0, st - 3) * .2));
      }
      host._water = () => { wetT = Math.min(1, wetT + .4); };
      host._setStage = v => { stageT = Math.max(0, Math.min(5, v)); };
      host._getStage = () => stageT;
      let spin = 0, spinV = 0, hop = 0, growAt = 0, nowS = 0, dragX = null, zoom = +host.dataset.zoom || 1;
      if (host.hasAttribute('data-interactive')) {
        const tgt = host;
        tgt.addEventListener('pointerdown', e => { dragX = e.clientX; });
        tgt.addEventListener('pointermove', e => { if (dragX == null) return; spinV += (e.clientX - dragX) * .005; dragX = e.clientX; });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => tgt.addEventListener(ev, () => { dragX = null; }));
      }
      host._poke = big => { hop = big ? 1.5 : 1; if (!pano) spinV += big ? .35 : .18; };
      host._levelUp = () => { growAt = nowS; hop = 0; };
      // the carousel at home: another plant stands where the sprout grows; the field, grass and pebbles stay the same
      let alt = null;
      host._swap = obj => {
        bits.splice(0).forEach(p => root.remove(p.m));
        if (alt) { root.remove(alt); alt = null; }
        if (obj) { const bx = new THREE.Box3().setFromObject(obj), wd = Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z), h = Math.max(.5, obj.userData.h || 2, wd * .78), k = Math.min(2.1 / h, 1.4); obj.scale.setScalar(k * .6); obj.position.y = .3; obj.userData.k = k; obj.userData.fitH = h * k; obj.userData.born = nowS; alt = obj; root.add(obj); }
        plant.visible = !alt;
      };
      // tap a plant at home and it answers in its own way: petals, falling leaves, a fruit, a coconut, a snap, gold dust
      const bits = [], BG = {
        petal: new T3.CircleGeometry(.05, 6), leaf: (() => { const sh = new T3.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.05, .04, .1, 0); sh.quadraticCurveTo(.05, -.035, 0, 0); return new T3.ShapeGeometry(sh, 5); })(),
        fruit: new T3.SphereGeometry(.07, 12, 9), nut: new T3.SphereGeometry(.11, 12, 9), spark: new T3.OctahedronGeometry(.035), drop: new T3.SphereGeometry(.03, 8, 6), needle: new T3.CylinderGeometry(.006, .006, .09, 3)
      };
      const KIND = {
        cherry: ['petal', [0xFFC2D6, 0xFFE0EA], 14], magnolia: ['petal', [0xF7D7E8, 0xFFFFFF], 12], jacaranda: ['petal', [0xA98BE8, 0xC7B2F5], 16], peach: ['fruit', [0xF6A66B], 1, 'petal', [0xFFC9C0]],
        apple: ['fruit', [0xD8343A], 1, 'leaf', [0x5DA53A]], orange: ['fruit', [0xF28A1C], 1, 'leaf', [0x3E8A2E]], blackcherry: ['fruit', [0x5A0F1E], 2, 'leaf', [0x3E7A2C]],
        banana: ['fruit', [0xF2D24A], 1, 'leaf', [0x6FB34A]], palm: ['nut', [0x6B4A2A], 1, 'leaf', [0x4F9A3A]],
        maple: ['leaf', [0xD8431E, 0xF07A2A], 12], ginkgo: ['leaf', [0xF2C838, 0xE8B020], 12], oak: ['leaf', [0x6A9A3A, 0x9A7A30], 10], birch: ['leaf', [0xC8D84A, 0x8AB83A], 10],
        willow: ['leaf', [0x8AC05A, 0xB0D070], 14], olive: ['leaf', [0x8A9A6A, 0x6A7A50], 10], baobab: ['leaf', [0x7AA04A], 8], bonsai: ['leaf', [0x4F8A3A, 0x6FA34A], 8], bamboo: ['leaf', [0x7FBF4A, 0xA0D060], 12],
        pine: ['needle', [0x2F6A3A], 14], fir: ['needle', [0x2A5A36], 14], cypress: ['needle', [0x2E5E3A], 12], sequoia: ['leaf', [0x4F8A3A], 8],
        sunflower: ['petal', [0xF2C230, 0xFFD84A], 10], succulent: ['drop', [0xBFE6FF], 10], cactus: ['petal', [0xFF6FA0, 0xFFD0E0], 8], saguaro: ['petal', [0xFFFFFF, 0xFFF2B0], 8], joshua: ['petal', [0xF4F0C8], 8],
        flytrap: ['snap', [], 0], honesty: ['spark', [0xFFD86A, 0xFFF1B8], 22]
      };
      function spawn(type, cols, n, topH) {
        for (let i = 0; i < n; i++) {
          const m = new T3.Mesh(BG[type], new T3.MeshStandardMaterial({ color: cols[i % cols.length], roughness: .6, side: T3.DoubleSide, transparent: true, emissive: type === 'spark' ? cols[0] : 0, emissiveIntensity: type === 'spark' ? .9 : 0 }));
          const a = Math.random() * 6.283, r = Math.random() * .45, y = topH * (type === 'fruit' || type === 'nut' ? .62 + Math.random() * .2 : .5 + Math.random() * .45);
          m.scale.setScalar(type === "fruit" || type === "nut" ? 1.3 : 1.8); m.position.set(Math.cos(a) * r, y + .3, Math.sin(a) * r); m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
          const heavy = type === 'fruit' || type === 'nut' || type === 'drop', up = type === 'spark';
          bits.push({ m, v: new T3.Vector3((Math.random() - .5) * (heavy ? .3 : .6), up ? .5 + Math.random() * .6 : heavy ? .4 : .1 + Math.random() * .3, (Math.random() - .5) * (heavy ? .3 : .6)),
            g: up ? -.15 : heavy ? 5 : 1.1, drag: heavy ? 0 : 1.6, spin: (Math.random() - .5) * 8, life: up ? 1.6 : heavy ? 2.4 : 2.6, t: 0, heavy, b: 0 });
          root.add(m);
        }
      }
      let react = 0;
      host._react = sp => {
        if (!alt) return; const k = KIND[sp] || ['leaf', [0x5DA53A], 8], topH = alt.userData.fitH || 1.5;
        react = 1; hop = sp === 'flytrap' ? .9 : .6; spinV += .12;
        if (k[0] === 'snap') { alt.userData.snap = nowS; window.SFX && SFX('crunch'); return; }
        spawn(k[0], k[1], k[2], topH); if (k[3]) spawn(k[3], k[4], 4, topH);
        window.SFX && SFX(sp === 'honesty' ? 'goldcoin' : k[0] === 'fruit' || k[0] === 'nut' ? 'land' : k[0] === 'drop' ? 'ripple' : 'soft');
      };
      function stepBits(dt) {
        for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.t += dt;
          if (!p.heavy) p.v.x += Math.sin(p.t * 3 + i) * dt * .4;
          p.v.y -= p.g * dt; p.v.multiplyScalar(1 - Math.min(.5, p.drag * dt)); p.m.position.addScaledVector(p.v, dt);
          if (p.m.position.y < .32 && p.v.y < 0) { p.m.position.y = .32; if (p.heavy && p.b < 2) { p.v.y *= -.35; p.v.x *= .6; p.v.z *= .6; p.b++; if (p.b === 1 && window.SFX) SFX('tok'); } else { p.v.set(0, 0, 0); p.spin = 0; } }
          p.m.rotation.x += p.spin * dt; p.m.rotation.z += p.spin * .7 * dt;
          const fade = Math.min(1, (p.life - p.t) / .6); p.m.material.opacity = Math.max(0, fade);
          if (p.t >= p.life) { root.remove(p.m); p.m.material.dispose(); bits.splice(i, 1); }
        }
      }
      const tanF = Math.tan(15 * Math.PI / 180);
      update = (s2, dt) => {
        nowS = s2; cxp += (tx - cxp) * .06;
        stage += (stageT - stage) * Math.min(1, (dt || .016) * 3.2); shape(stage);
        if (alt) {
          topY = .3 + alt.userData.fitH; const a = Math.min(1, (s2 - alt.userData.born) / .45);
          alt.rotation.y += (dt || .016) * .35; alt.scale.setScalar(alt.userData.k * (.6 + .4 * (1 - Math.pow(1 - a, 3))));
          alt.traverse(m => { if (m.userData.spark) m.children.forEach((q2, n) => q2.scale.setScalar(.6 + Math.sin(s2 * 3 + n) * .4)); if (m.userData.petals) m.children.forEach(q2 => { q2.position.y -= q2.userData.v * (dt || .016); if (q2.position.y < 0) q2.position.y = q2.userData.top; }); });
        }
        if (bits.length) stepBits(Math.min(.05, dt || .016));
        if (alt && alt.userData.snap != null) { const q = (s2 - alt.userData.snap) / .5; if (q < 1) { const sq = Math.sin(q * Math.PI); alt.scale.set(alt.userData.k * (1 + sq * .25), alt.userData.k * (1 - sq * .3), alt.userData.k * (1 + sq * .25)); } else alt.userData.snap = null; }
        wet += (wetT - wet) * Math.min(1, (dt || .016) * 2.5);
        soilMat.color.copy(soilDry).lerp(soilWet, wet); soilMat.roughness = pano ? 1 : 1 - .55 * wet; coatMat.clearcoatRoughness = .3 - .22 * wet;
        spinV *= .94; spin += spinV; hop = Math.max(0, hop - .028);
        const g = Math.min(1, Math.max(0, s2 - growAt) / 1.1), back = 1 + 2.7 * Math.pow(g - 1, 3) + 1.7 * Math.pow(g - 1, 2);
        const jump = Math.sin(Math.min(1, hop) * Math.PI);
        if (pano) {                                                     // the plant stays still; only a breath of wind moves it
          root.scale.setScalar(.8);
          plant.scale.setScalar(Math.max(.01, back) * (1 + jump * .06)); plant.position.y = .3 + jump * .1;
          plant.rotation.z = Math.sin(s2 * .9) * .025 * Math.min(1, stage); plant.rotation.x = Math.sin(s2 * .7 + 1) * .015 * Math.min(1, stage);
          const mini = host.dataset.mini === '1'; if (host._mini && host._mini.on !== mini) { host._mini.on = mini; host._mini(mini); }
          plant.rotation.y = mini ? plant.rotation.y + (dt || .016) * .9 : plant.rotation.y * .9;
          spin *= .97;                                                  // a drag swings the camera, then it settles back
          gloss.intensity = 0;
          const gp2 = (s2 % 7) / 1.4;                                    // every few seconds a sheen glides across the plant
          if (gp2 < 1) { gloss.position.set(-.9 + 1.8 * gp2, .7 + topY * .6, .6); gloss.intensity = Math.sin(gp2 * PI) * 2.6; }
          leafMat.clearcoat = .35 + gloss.intensity * .15;
        } else {
          root.scale.setScalar(Math.max(.01, back) * .8 * (1 + jump * .08));
          root.rotation.y = (Math.sin(s2 * .7) * .5 + cxp * 1.4) * (.3 + .7 * Math.min(1, stage)) + spin; root.position.y = Math.sin(s2 * 1.4) * .04 + jump * .32;
        }
        const flap = .09 + jump * .55;
        L.rotation.z = Math.sin(s2 * (1.7 + jump * 14)) * flap; R.rotation.z = -Math.sin(s2 * (1.7 + jump * 14) + .6) * flap;
        crown.rotation.z = Math.sin(s2 * 1.1) * .03 + jump * .08 * Math.sin(s2 * 20); crown.rotation.x = Math.sin(s2 * .9) * .025;
        // keep the whole plant in frame as it grows
        const kz = Math.min(1, stage);                                  // closer in while it's still a seed
        zoom += ((+host.dataset.zoom || 1) - zoom) * .06;                 // the page can frame it closer (eased, so moves stay smooth)
        const vis = Math.max(2.3 + kz, topY * .8 * 1.32), d = vis / 2 / tanF * (small ? .87 : 1) * (zoom + (1 - zoom) * Math.min(1, Math.max(0, stage - 1.5) / 2)), look = Math.max(.4 + .22 * kz, topY * .8 * .47);
        if (pano) {
          const sway = host.dataset.mini === '1' ? 0 : Math.sin(s2 * .23) * .34 + Math.max(-.7, Math.min(.7, spin)) + cxp * .25;
          camera.position.set(Math.sin(sway) * d, look + .34, Math.cos(sway) * d); camera.lookAt(0, look, 0);
        } else { camera.position.set(0, look + .28, d); camera.lookAt(0, look, 0); }
        coins.forEach(kk => {
          const sg = Math.max(1, stage), a2 = s2 * .8 + kk.ph, rr = .85 + (sg - 1) * .28, yy = .85 + (sg - 1) * .45;
          kk.g.position.set(Math.cos(a2) * rr, yy + Math.sin(a2 * 1.3) * .25, Math.sin(a2) * rr);
          kk.g.rotation.y = s2 * 2.2 + kk.ph; kk.g.scale.setScalar(Math.max(.01, g * smooth(ramp(stage, .8, 1))));
        });
      };
    }
    host.innerHTML = ''; host.appendChild(renderer.domElement);
    // follow the host's size (the welcome seed moves from full screen into a card)
    if (window.ResizeObserver) new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    }).observe(host);
    let visible = true, t0 = 0, last = 0, lastR = 0;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
    const frame = t => {
      if (!host.isConnected) { renderer.dispose(); return; }
      if (!t0) { t0 = t; last = t; lastR = t; }
      // the plant draws at about 30 frames a second, and not at all while it can't be seen: the buttons always get the rest of the time
      if (visible && !document.hidden && t - lastR >= 30 && !host.closest('[data-phase="onb"]')) {
        if (host._day) host._day(!!host.closest('.light'));
        update((t - t0) / 1000, (t - lastR) / 1000); renderer.render(scene, camera); lastR = t;
      }
      last = t; requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  // heavy 3D waits until the loading scene is over, so it plays smoothly
  window.__afterSplash = fn => { const chk = () => { const sp = document.querySelector('[data-splash]'); if (!sp || sp.hidden) setTimeout(fn, 60); else setTimeout(chk, 200); }; chk(); };
  window.__afterSplash(() => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(() => mountGL(document), { timeout: 1500 }) : mountGL(document)), 4800));
  // the big moments (a level-up, a week done, a new plant, the trophy) take turns: each waits for the one before to be closed
  {
    const sl = ms => new Promise(r => setTimeout(r, ms));
    const big = () => [...document.querySelectorAll('[data-lvlup],.cel,.fin-sheet,.zg-unl')].some(e => !e.hidden && e.isConnected && e.getClientRects().length);
    let chain = Promise.resolve();
    const W0 = document.getElementById('wscr') || {};
    W0.__fxBusy = big;
    W0.__fxGate = fn => { const run = chain.then(async () => { while (big()) await sl(300); try { await fn(); } catch (e) {} await sl(150); while (big()) await sl(300); await sl(400); }); chain = run.catch(() => {}); return run; };
  }
  // Every page starts from scratch: nothing about the user is remembered (and any name older versions saved is cleared).
  try { localStorage.removeItem('lv-name'); } catch (e) {}
  // pages can swap the confetti palette (the welcome flow stays in blue and white)
  const palette = arr => { COLORS.splice(0, COLORS.length, ...arr); };
  window.LeverageUI = { burst, rain, mountGL, reduce, palette };
  fit();
})();
