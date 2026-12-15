/* Unlocked as you level up, kept out of the way until then:
   Level 2: the Today list. Every commitment for the day you're on, one tap each, "All done" for the lot.
            Counted goals get a counter, limits count down, sleep and steps fill in from Health.
            Once everything for the day is in: all set, see you tomorrow.
   Level 3: streaks. A 3D fire that catches with every day you show up; an honest "no" puts it out with a bucket of water. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr || !scr.__pathToday) return;
  const app = scr.__app || {}, UI = window.LeverageUI || {};
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const reduce = !!UI.reduce;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayName = d => `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const ico = (p, w = 2.8, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const CHK = ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3), XX = ico('<path d="M7 7l10 10M17 7L7 17"/>', 3, 14);
  const MINUS = ico('<path d="M6 12h12"/>', 3, 14), PLUS = ico('<path d="M12 6v12M6 12h12"/>', 3, 14);
  const HEART = ico('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', 2.4, 12);

  /* ---------- How each commitment is logged, read from its name ---------- */
  function kindOf(name) {
    const n = +(name.match(/\d[\d,]*/) || ['0'])[0].replace(/,/g, '');
    if (/sleep/i.test(name)) return { k: 'auto', val: '7h 42m slept', src: 'Health' };
    if (/steps|walk/i.test(name)) return { k: 'auto', val: '8,214 steps', src: 'Health' };
    if (/smok|cigar|vape|drink|beer|wine|sugar|coffee|under/i.test(name)) return { k: 'limit', max: n || 5 };
    if (n > 1) return { k: 'count', goal: n, step: n >= 20 ? 10 : 1 };
    return { k: 'check' };
  }
  const counts = {};     // 'day:j' -> number counted so far that day
  const letter = n => (n.replace(/^(under|over|max|no)\s+/i, '').replace(/^[\d,]+\s*/, '').trim() || n).slice(0, 1).toUpperCase();

  const on = { today: false, streak: false };
  const sheet = q('[data-today-sheet]');
  let cur = null;

  // every commitment that has started by that day; quick ones (sleep, steps, counts) log their own way, the rest are yes / no
  function items(t) {
    return scr.__commits().map((c, j) => ({ j, name: c.goal, kind: c.dose > 1 ? { k: 'count', goal: c.dose, step: 1, dose: true } : c.quick ? kindOf(c.goal) : { k: 'check' }, main: j === 0 }))
      .filter(it => !t || (t.live[it.j] && (!t.on || t.on[it.j])));
  }
  const stateOf = (t, it) => t.ans[it.j];
  const RING = ico('<circle cx="12" cy="12" r="7.5"/>', 3.4, 14);
  function progress(t) { const its = items(t); return { done: its.filter(it => stateOf(t, it)).length, all: its.length }; }
  // today is today: the road's own calendar (it moves on with the demo's "+1 day")
  const today = () => scr.__pathToday();

  /* ---------- The small button: on home next to your commitments, and the list icon on the road ---------- */
  function paint() {
    const t = today(), p = t ? progress(t) : { done: 0, all: 1 }, all = !!t && p.done === p.all;
    qa('[data-today]').forEach(b => { b.hidden = !on.today; b.classList.toggle('all', all); b.setAttribute('aria-label', all ? 'Today: all set' : `Today: ${p.done} of ${p.all} logged`); });
    qa('[data-today-n]').forEach(e => { e.textContent = all ? '' : `${p.done}/${p.all}`; e.hidden = all; });
    qa('[data-today-mn]').forEach(e => { e.textContent = all ? '✓' : `${p.done}/${p.all}`; });
    qa('[data-today-map]').forEach(b => { b.hidden = !on.today; b.classList.toggle('all', all); });
    const ic = q('.view-path [data-open]'); if (ic) ic.classList.toggle('td-dot', on.today && !!t && !all);
  }
  scr.__todayPaint = paint;

  /* ---------- The sheet ---------- */
  function noteFor(t, it) {         // a weekly goal only asks for today when the week needs it
    const i = t.info[it.j]; if (!i) return '';
    // "Every...", "On..." and "By..." say what today is to them
    if (i.kind === 'every') return i.target === 7 && !(scr.__commits()[it.j] || {}).until ? 'Every day counts' : `One of your days · ${i.yes}/${i.target} this week`;
    if (i.kind === 'on') return `${i.label} · today counts`;
    if (i.kind === 'by') { const n = i.to - t.d; return n <= 0 ? 'Due today' : `Due ${i.label.replace(/^By /, '')} · ${n} day${n === 1 ? '' : 's'} left`; }
    if (i.per === 'day') return 'Every day counts';
    const need = i.target - i.yes, u = i.unit.toLowerCase();
    if (need <= 0) return `${u.replace(/^./, c => c.toUpperCase())} done · a bonus day`;
    if (i.lost && i.per !== 'week') return `${i.yes}/${i.target} this ${u}`;
    if (i.lost) { const p = (scr.__commits()[it.j] || {}).pledge; return `${i.yes}/${i.target} · out of reach this ${u}${p ? ` · each one saves $${p}` : ''}`; }
    if (need >= i.left) return `Needed today · ${i.yes}/${i.target} this ${u}`;
    return `Optional today · ${i.yes}/${i.target} this ${u}`;
  }
  function row(t, it) {
    const st = stateOf(t, it), key = `${t.d}:${it.j}`, K = it.kind, c = K.dose ? (t.cnt[it.j] || 0) : counts[key] || 0;
    let sub = '', ctl = '';
    if (it.kind.k === 'check') sub = noteFor(t, it);
    if (st) {
      const soft = st === 'ny' || (st === 'no' && t.soft && t.soft[it.j]);
      const label = st === 'yes' ? (K.k === 'auto' ? K.val : K.k === 'count' ? `${K.goal}/${K.goal}` : 'Done') : 'No';
      ctl = st === 'ny' ? `<span class="td-state ny">${RING}<span>Not yet</span></span><button class="td-b ok" type="button" data-td-log="${it.j}" data-a="yes" aria-label="${esc(it.name)}: yes">${CHK}</button>`
        : `<button class="td-state ${soft ? 'ny' : st}" type="button" data-td-undo="${it.j}" aria-label="${esc(it.name)}: ${st === 'yes' ? 'done' : 'no'}. Tap to change.">${st === 'yes' ? CHK : RING}<span>${label}</span></button>`;
      if (K.k === 'auto') sub = `${HEART} Synced from ${K.src}`;
    } else if (K.k === 'auto') {
      sub = `${HEART} Syncing from ${K.src}…`; ctl = '<span class="td-sync" aria-hidden="true"><i></i><i></i><i></i></span>';
    } else if (K.k === 'count' || K.k === 'limit') {
      const over = K.k === 'limit' && c > K.max;
      sub = K.k === 'count' ? `${c} of ${K.goal}` : over ? `${c} today · over your ${K.max}` : `${c} today · ${K.max - c} left under ${K.max}`;
      ctl = `<span class="td-ctr"><button type="button" data-td-step="${it.j}" data-n="-1" aria-label="Less">${MINUS}</button><b>${c}</b><button type="button" data-td-step="${it.j}" data-n="1" aria-label="More">${PLUS}</button></span>
        <button class="td-b ok" type="button" data-td-log="${it.j}" data-a="${over ? 'no' : 'yes'}" aria-label="${esc(it.name)}: log it">${over ? RING : CHK}</button>`;
    } else {
      const opt = t.opt && t.opt[it.j] && it.kind.k === 'check', nyd = opt && t.nyet && t.nyet[it.j];
      ctl = `<button class="td-b x ${opt || !(t.due && t.due[it.j] != null && t.d >= t.due[it.j]) ? 'ny' : 'req'}" type="button" data-td-log="${it.j}" data-a="no" aria-label="${esc(it.name)}: no">${RING}</button><button class="td-b ok" type="button" data-td-log="${it.j}" data-a="yes" aria-label="${esc(it.name)}: yes">${CHK}</button>`;
    }
    const pct = K.k === 'count' && !st ? Math.min(100, c / K.goal * 100) : 0;
    return `<li class="td-row ${st || ''} k-${K.k}" data-td-row="${it.j}" style="--p:${pct}%"><span class="td-ico">${esc(letter(it.name))}</span>
      <span class="td-t"><b>${esc(it.name)}</b>${sub ? `<span>${sub}</span>` : ''}</span>${ctl}</li>`;
  }
  function render() {
    const t = scr.__pathToday(cur);
    if (!t) return;
    const its = items(t), p = progress(t), all = p.done === p.all;
    q('[data-td-date]').textContent = dayName(t.date);
    q('[data-td-n]').textContent = `${p.done}/${p.all}`;
    q('[data-td-bar]').style.width = (p.done / p.all * 100) + '%';
    q('[data-td-list]').innerHTML = its.map(it => row(t, it)).join('');
    // what's lined up for tomorrow
    const up = scr.__pathUpcoming && t.today ? scr.__pathUpcoming(1) : null;
    q('[data-td-up]').innerHTML = up ? `<div class="td-uh"><b>Upcoming</b><span>Tomorrow · ${esc(dayName(up.date))}</span></div>` +
      (up.list.length ? `<ul class="td-list up">${up.list.map(o => `<li class="td-row up"><span class="td-ico">${esc(letter(o.name))}</span><span class="td-t"><b>${esc(o.name)}</b><span>${o.kind === 'by' && o.label ? esc(o.label) : 'Tomorrow'}</span></span></li>`).join('')}</ul>` : '<p class="td-none">Nothing lined up for tomorrow yet.</p>') : '';
    // a new commitment goes through the same steps as your first: the + flow
    q('[data-td-add]').innerHTML = its.length >= 10 ? '' : `<button class="td-addb" type="button" data-td-adding>${PLUS}Add a commitment</button>`;
    sheet.classList.toggle('all-set', all);
    q('[data-td-done]').hidden = !all;
    const btn = q('[data-td-all]'), face = btn.querySelector('.face');
    btn.classList.toggle('done', all);
    face.innerHTML = all ? `See you tomorrow` : `All done · ${p.all - p.done} left`;
    // sleep and steps arrive on their own
    its.filter(it => it.kind.k === 'auto' && !stateOf(t, it)).forEach(it => {
      const d = t.d;
      setTimeout(() => { if (cur !== d || sheet.hidden) return; const r = q(`[data-td-row="${it.j}"]`); const now = scr.__pathToday(d); if (now && !stateOf(now, it)) scr.__pathLog(d, it.j, 'yes', r || sheet); }, reduce ? 0 : 1100);
    });
  }
  function open(force) {
    if (!on.today && !force) return;
    const t = today(); if (!t) return;
    cur = t.d; render(); paint();
    sheet.hidden = false; sheet.classList.remove('on'); void sheet.offsetWidth; sheet.classList.add('on');
    setTimeout(() => q('[data-today-close]').focus({ preventScroll: true }), reduce ? 0 : 350);
  }
  async function close() {
    if (sheet.hidden || sheet.classList.contains('out')) return;
    sheet.classList.add('out'); await wait(320); sheet.hidden = true; sheet.classList.remove('on', 'out');
    if (scr.__pathRender) scr.__pathRender();
    paint();
  }
  async function logAll(from) {
    const t = scr.__pathToday(cur); if (!t) return;
    for (const it of items(t).filter(it => !stateOf(t, it))) {
      if (it.kind.k === 'count') counts[`${t.d}:${it.j}`] = it.kind.goal;
      const r = q(`[data-td-row="${it.j}"]`);
      scr.__pathLog(t.d, it.j, 'yes', (r && r.offsetParent) ? r : from);
      await wait(160);
    }
  }
  function unlockToday() {
    if (on.today) return;
    on.today = true; paint();
    qa('[data-today],[data-today-map]').forEach(b => { b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); });
  }

  /* ================= Streaks: a real fire, in 3D ================= */
  function makeFire(host) {
    const T = window.THREE; if (!T || !host) return null;
    const W = 280, H = 280, PR = Math.min(2, window.devicePixelRatio || 1);
    let rd; try { rd = new T.WebGLRenderer({ alpha: true, antialias: true }); } catch (e) { return null; }
    rd.setPixelRatio(PR); rd.setSize(W, H); rd.outputEncoding = T.sRGBEncoding; host.appendChild(rd.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, W / H, .1, 40);
    scene.add(new T.HemisphereLight(0x8db8ff, 0x0b1636, .55));
    const key = new T.DirectionalLight(0xbfd5ff, .35); key.position.set(-2, 3, 2); scene.add(key);
    const fireLight = new T.PointLight(0xff8a3a, 0, 5, 2); fireLight.position.set(0, .45, 0); scene.add(fireLight);
    // a ring of stones and three crossed logs
    const stoneMat = new T.MeshStandardMaterial({ color: 0x3a4766, roughness: .85, flatShading: true });
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, m = new T.Mesh(new T.DodecahedronGeometry(.11 + (i % 3) * .025, 0), stoneMat); m.position.set(Math.cos(a) * .62, .06, Math.sin(a) * .62); m.rotation.set(i, i * 1.7, i * .4); m.scale.y = .7; scene.add(m); }
    const logMat = new T.MeshStandardMaterial({ color: 0x4a2c1c, roughness: .9 });
    const coalMat = new T.MeshStandardMaterial({ color: 0x1a0c06, roughness: .7, emissive: 0xff4d12, emissiveIntensity: 0 });
    for (let i = 0; i < 3; i++) {
      const g = new T.Group(), body = new T.Mesh(new T.CylinderGeometry(.075, .085, .86, 10), logMat);
      body.rotation.z = Math.PI / 2; g.add(body);
      [-.43, .43].forEach(x => { const c = new T.Mesh(new T.CircleGeometry(.078, 12), coalMat); c.position.x = x; c.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; g.add(c); });
      g.rotation.y = i * Math.PI / 3; g.position.y = .08 + i * .055; g.rotation.z = (i - 1) * .12; scene.add(g);
    }
    const bed = new T.Mesh(new T.CircleGeometry(.5, 32), new T.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    bed.rotation.x = -Math.PI / 2; bed.position.y = .02; scene.add(bed);
    // the flame: hundreds of glowing particles rising, cooling from white to orange to red as they go
    const N = 520, geo = new T.BufferGeometry(), seed = new Float32Array(N), off = new Float32Array(N);
    for (let i = 0; i < N; i++) { seed[i] = Math.random(); off[i] = Math.random(); }
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aSeed', new T.BufferAttribute(seed, 1)); geo.setAttribute('aOff', new T.BufferAttribute(off, 1));
    const U = { uTime: { value: 0 }, uPower: { value: 0 }, uPx: { value: PR } };
    const flame = new T.Points(geo, new T.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute float aSeed; attribute float aOff; uniform float uTime, uPower, uPx; varying float vAge;
        void main(){ float age = fract(uTime * (.85 + aSeed * .7) + aOff); vAge = age;
          float ang = aSeed * 6.2831 + uTime * (1. + aSeed);
          float rad = .24 * sqrt(fract(aSeed * 7.13)) * (1. - age * .78);
          vec3 p = vec3(cos(ang) * rad, .14 + age * 1.25 * uPower, sin(ang) * rad);
          p.x += sin(uTime * 4. + aSeed * 20. + age * 7.) * .07 * age; p.z += cos(uTime * 3.3 + aSeed * 13.) * .06 * age;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = pow(1. - age, .7) * (95. + 70. * aSeed) * (.35 + .65 * uPower) * uPx / -mv.z; }`,
      fragmentShader: `varying float vAge; uniform float uPower;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; float a = smoothstep(.5, .0, d);
          vec3 c = mix(vec3(1., .96, .78), vec3(1., .6, .14), smoothstep(.0, .32, vAge));
          c = mix(c, vec3(.92, .2, .06), smoothstep(.32, .75, vAge));
          float al = a * (1. - smoothstep(.5, 1., vAge)) * .5 * min(1., uPower * 1.5);
          gl_FragColor = vec4(c * al, al); }`
    }));
    scene.add(flame);
    // sparks drifting up out of it
    const NE = 46, eg = new T.BufferGeometry(), es = new Float32Array(NE), eo = new Float32Array(NE);
    for (let i = 0; i < NE; i++) { es[i] = Math.random(); eo[i] = Math.random(); }
    eg.setAttribute('position', new T.BufferAttribute(new Float32Array(NE * 3), 3));
    eg.setAttribute('aSeed', new T.BufferAttribute(es, 1)); eg.setAttribute('aOff', new T.BufferAttribute(eo, 1));
    const embers = new T.Points(eg, new T.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute float aSeed; attribute float aOff; uniform float uTime, uPower, uPx; varying float vA;
        void main(){ float age = fract(uTime * (.22 + aSeed * .2) + aOff); vA = (1. - age) * step(.35, uPower);
          vec3 p = vec3(sin(aSeed * 40. + uTime * 1.7) * (.1 + age * .45), .3 + age * 2.1, cos(aSeed * 31. + uTime * 1.3) * (.1 + age * .4));
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = (6. + 6. * aSeed) * uPx * (1.4 - age) / -mv.z * 3.; }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; float a = smoothstep(.5, .1, d) * vA; gl_FragColor = vec4(vec3(1., .72, .3) * a, a); }`
    }));
    scene.add(embers);
    const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,170,80,1)'); gr.addColorStop(.4, 'rgba(255,110,30,.45)'); gr.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }));
    glow.position.y = .55; scene.add(glow);
    // the bucket, the water and the steam
    const metal = new T.MeshStandardMaterial({ color: 0x5e94fa, metalness: .55, roughness: .32, side: T.DoubleSide });
    const bucket = new T.Group(), pail = new T.Group(); bucket.add(pail);
    pail.add(new T.Mesh(new T.CylinderGeometry(.27, .2, .4, 28, 1, true), metal));
    const btm = new T.Mesh(new T.CircleGeometry(.2, 28), metal); btm.rotation.x = Math.PI / 2; btm.position.y = -.2; pail.add(btm);
    const rim = new T.Mesh(new T.TorusGeometry(.27, .018, 8, 32), new T.MeshStandardMaterial({ color: 0xbfd5ff, metalness: .7, roughness: .25 })); rim.rotation.x = Math.PI / 2; rim.position.y = .2; pail.add(rim);
    const handle = new T.Mesh(new T.TorusGeometry(.27, .01, 6, 24, Math.PI), rim.material); handle.position.y = .2; pail.add(handle);
    const surf = new T.Mesh(new T.CircleGeometry(.25, 28), new T.MeshStandardMaterial({ color: 0x8de3ff, roughness: .15, metalness: .1, emissive: 0x1d4ed8, emissiveIntensity: .25 })); surf.rotation.x = -Math.PI / 2; surf.position.y = .14; pail.add(surf);
    bucket.visible = false; scene.add(bucket);
    const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    const ND = 220, dPos = new Float32Array(ND * 3).fill(-99), dVel = new Float32Array(ND * 3), dg = new T.BufferGeometry();
    dg.setAttribute('position', new T.BufferAttribute(dPos, 3));
    const drops = new T.Points(dg, new T.PointsMaterial({ size: .075, map: dotTex, color: 0x9fe8ff, transparent: true, depthWrite: false, opacity: .95 }));
    scene.add(drops);
    const steam = Array.from({ length: 16 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: 0xdce8ff, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return { s, t0: 0, x: 0, z: 0, on: false }; });
    let mode = 'idle', t0 = 0, power = 0, target = 1, raf = 0, last = 0, di = 0;
    const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const back = x => { x = Math.min(1, Math.max(0, x)); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const mouth = new T.Vector3();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const t = (now - t0) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      U.uTime.value = now / 1000;
      if (mode === 'ignite') power = target * back(t / 1.1);
      if (mode === 'douse') {
        // the bucket swings in, tips over the flame, pours, and leaves
        bucket.visible = t < 3;
        const inK = ease(t / .6), tilt = ease((t - .55) / .45), outK = ease((t - 2.1) / .6);
        bucket.position.set(.95 - .3 * inK + 1.2 * outK, 1.95 - .55 * inK + 1 * outK, .1);
        bucket.rotation.z = 2.05 * tilt - .8 * outK;
        surf.visible = t < 1.15;
        if (t > .95 && t < 1.7) for (let k = 0; k < 5; k++) {              // water off the lip
          pail.localToWorld(mouth.set(-.26, .2, (Math.random() - .5) * .3));
          const i = di++ % ND; dPos.set([mouth.x, mouth.y, mouth.z], i * 3);
          dVel.set([-.6 - Math.random() * .9, -.2 - Math.random() * .6, (Math.random() - .5) * .5], i * 3);
        }
        power = t < 1.2 ? 1 : Math.max(0, 1 - ease((t - 1.2) / .8));
        if (t > 1.25 && t < 2.6) steam.forEach(p => { if (!p.on && Math.random() < .08) { p.on = true; p.t0 = t; p.x = (Math.random() - .5) * .5; p.z = (Math.random() - .5) * .5; } });
      }
      for (let i = 0; i < ND; i++) {                                     // drops fall, and fizz out on the fire
        if (dPos[i * 3 + 1] < -50) continue;
        dVel[i * 3 + 1] -= 7 * dt;
        dPos[i * 3] += dVel[i * 3] * dt; dPos[i * 3 + 1] += dVel[i * 3 + 1] * dt; dPos[i * 3 + 2] += dVel[i * 3 + 2] * dt;
        if (dPos[i * 3 + 1] < .12) dPos[i * 3 + 1] = -99;
      }
      dg.attributes.position.needsUpdate = true;
      steam.forEach(p => {
        if (!p.on) { p.s.material.opacity = 0; return; }
        const k = (t - p.t0) / 1.8; if (k > 1) { p.on = false; return; }
        p.s.position.set(p.x * (1 + k), .3 + k * 1.5, p.z * (1 + k)); p.s.scale.setScalar(.18 + k * .55); p.s.material.opacity = Math.sin(k * Math.PI) * .22;
      });
      U.uPower.value = power;
      const flick = .85 + .15 * Math.sin(now / 70) * Math.sin(now / 113);
      fireLight.intensity = 3.2 * power * flick; glow.material.opacity = .9 * power * flick; glow.scale.setScalar(1.2 + power * .9);
      coalMat.emissiveIntensity = mode === 'douse' && t > 1.6 ? Math.max(0, .9 - (t - 1.6)) : .25 + power * .9 * flick;
      bed.material.opacity = .35 * power * flick;
      const a = Math.sin(now / 2600) * .55 + .25;                          // the camera circles slowly: it's a real fire, you see it from all sides
      cam.position.set(Math.sin(a) * 3.3, 1.35, Math.cos(a) * 3.3); cam.lookAt(0, .62, 0);
      rd.render(scene, cam);
    }
    return {
      play(m, pilot) {
        cancelAnimationFrame(raf); t0 = performance.now(); last = 0; mode = m === 'douse' ? 'douse' : 'ignite';
        target = pilot ? .4 : 1; power = mode === 'douse' ? 1 : 0; bucket.visible = false; surf.visible = true;
        dPos.fill(-99); steam.forEach(p => { p.on = false; });
        raf = requestAnimationFrame(frame);
      },
      stop() { cancelAnimationFrame(raf); }
    };
  }

  const fx = q('[data-streakfx]');
  let fire = null, streakN = 0, fxBusy = Promise.resolve();
  const busy = async () => { const l = q('[data-lvlup]'), c = q('.cel'); while ((l && !l.hidden) || (c && !c.hidden)) await new Promise(r => setTimeout(r, 250)); };
  function paintStreak(n) {
    streakN = n;
    qa('[data-streak]').forEach(b => { b.hidden = !on.streak; b.classList.toggle('out', n === 0); b.setAttribute('aria-label', `${n}-day streak`); });
    qa('[data-streak-n]').forEach(e => { e.textContent = n; });
  }
  function count(el, a, b, ms) {
    const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / (reduce ? 1 : ms)); el.textContent = Math.round(a + (b - a) * p); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const TEXT = {
    reveal: to => { const i = scr.__streakInfo ? scr.__streakInfo() : { took: 0 }; return to ? `Caught up: ${to} day${to === 1 ? '' : 's'} in a row${i.took ? `, ${i.took} day${i.took === 1 ? '' : 's'} since you started` : ''}. Keep it lit.` : 'Log your next yes to light it.'; },
    light: () => 'It’s lit. Come back tomorrow to keep it burning.',
    douse: () => 'Doused. Your honest no still counts. Light a new one tomorrow.'
  };
  async function showFx(mode, from, to) {
    await busy();
    const num = q('[data-sf-num]');
    fx.className = 'streakfx'; fx.hidden = false; void fx.offsetWidth;
    if (!fire) fire = makeFire(q('[data-fire3d]'));
    q('[data-sf-t]').textContent = 'day streak';
    q('[data-sf-sub]').textContent = TEXT[mode](to);
    num.textContent = mode === 'douse' ? from : 0;
    fx.classList.add('on', mode);
    fire && fire.play(mode, mode === 'reveal' && !to);
    if (mode === 'douse') { await wait(1500); fx.classList.add('doused'); num.classList.add('shake'); count(num, from, 0, 500); }
    else { await wait(650); count(num, 0, to, 500); }
    await new Promise(r => { const done = () => { fx.removeEventListener('click', done); clearTimeout(tm); r(); }; const tm = setTimeout(done, reduce ? 300 : mode === 'light' ? 2800 : 3600); fx.addEventListener('click', done); });
    fx.classList.add('leave'); await wait(400);
    fire && fire.stop();
    fx.hidden = true; fx.className = 'streakfx'; num.classList.remove('shake');
    paintStreak(to);
    qa('[data-streak]').forEach(b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
  }
  const queueFx = (...a) => { fxBusy = fxBusy.then(() => showFx(...a)).catch(() => {}); };
  function unlockStreak() { if (on.streak) return; on.streak = true; queueFx('reveal', 0, scr.__streakInfo ? scr.__streakInfo().n : scr.__pathStreak()); }

  /* ---------- Wiring ---------- */
  scr.addEventListener('path:day', () => { if (!sheet.hidden) { cur = scr.__pathDay(); render(); } paint(); });
  // the list of today's commitments arrives on your second day, in the corner of Next steps
  let firstD = null;
  const dayCheck = () => { const d = scr.__pathDay ? scr.__pathDay() : 0; if (firstD == null) firstD = d; if (d > firstD) unlockToday(); };
  setTimeout(dayCheck, 0); scr.addEventListener('path:day', dayCheck);
  scr.addEventListener('lv:up', e => { if (e.detail.lv >= 3) unlockStreak(); });
  scr.addEventListener('path:log', e => {
    const { j, a, streak, was } = e.detail;
    if (on.streak && j === 0) {
      if (a === 'no' && was > 0) queueFx('douse', was, 0);
      else if (a === 'yes' && was === 0 && streak === 1) queueFx('light', 0, 1);
      else { paintStreak(streak); if (a === 'yes') qa('[data-streak]').forEach(b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }); }
    }
    paint();
    if (!sheet.hidden && e.detail.d === cur) render();
  });
  scr.addEventListener('click', e => {
    const t = e.target; let el;
    if (on.today && t.closest('.view-path [data-open]')) { e.stopPropagation(); e.preventDefault(); open(); return; }
    if ((el = t.closest('[data-streak]'))) { e.stopPropagation(); app.toast && app.toast(streakN ? `${streakN}-day streak. Miss a day and it goes out.` : 'No streak right now. Log a yes to light it.'); return; }
    if (t.closest('[data-today-map]')) { e.stopPropagation(); open(true); return; }
    if (t.closest('[data-today]')) { e.stopPropagation(); open(); return; }
    if (!t.closest('[data-today-sheet]')) return;
    e.stopPropagation();
    if (t.closest('[data-today-close]') || !t.closest('.lv-sheet')) { close(); return; }
    const T = scr.__pathToday(cur); if (!T) return;
    if ((el = t.closest('[data-td-log]')) && el.dataset.a === 'notyet') { scr.__pathNotYet(+el.dataset.tdLog, el); render(); paint(); return; }
    if ((el = t.closest('[data-td-log]'))) { scr.__pathLog(T.d, +el.dataset.tdLog, el.dataset.a, el); return; }
    if ((el = t.closest('[data-td-undo]'))) { scr.__pathLog(T.d, +el.dataset.tdUndo, 'undo', el); return; }
    if ((el = t.closest('[data-td-step]'))) {
      const j = +el.dataset.tdStep, it = items(T).find(x => x.j === j), key = `${T.d}:${j}`, K = it.kind;
      if (K.dose) { scr.__pathLog(T.d, j, +el.dataset.n > 0 ? 'one' : 'less', el); render(); return; }
      counts[key] = Math.max(0, (counts[key] || 0) + (+el.dataset.n) * (K.step || 1));
      if (K.k === 'count' && counts[key] >= K.goal) { counts[key] = K.goal; scr.__pathLog(T.d, j, 'yes', el); }
      else render();
      return;
    }
    if (t.closest('[data-td-adding]')) { close(); scr.__obAdd && setTimeout(() => scr.__obAdd(), reduce ? 0 : 260); return; }
    if (t.closest('[data-td-all]')) { const p = progress(T); if (p.done === p.all) close(); else logAll(t.closest('[data-td-all]')); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { e.stopPropagation(); close(); } }, true);
  paint();
})();
