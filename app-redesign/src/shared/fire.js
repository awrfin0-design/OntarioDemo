/* Streak fire: a small canvas particle system (flames, embers, smoke, steam, water).
   new Fire(host, { tall, level, rate }) draws into a canvas anchored to the bottom of `host`
   and overflowing upward, so a 44px icon can carry a fire twice its height. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sprite = (r, g, b) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.4, `rgba(${r},${g},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c;
  };
  const SPR = {
    core: sprite(255, 246, 200), yel: sprite(251, 191, 36), org: sprite(249, 115, 22), red: sprite(220, 38, 38),
    ember: sprite(255, 214, 140), smoke: sprite(120, 130, 150), steam: sprite(226, 236, 250), water: sprite(96, 165, 250), foam: sprite(214, 234, 255)
  };

  function Fire(host, opts = {}) {
    const cv = document.createElement('canvas');
    cv.className = 'fire-cv'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv); host.classList.add('has-fire');
    const w = host.clientWidth || 40, h = host.clientHeight || 40;
    const W = Math.round(w * 1.8), H = Math.round(h * (opts.tall || 2.4)), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const bx = W / 2, by = H - h * .2, S = h / 100;
    let P = [], level = opts.level ?? 1, target = level, raf = 0, visible = true, pours = [], t = 0, onDone = null;

    function spawn() {
      const n = level < .04 ? 0 : Math.max(1, Math.round(Math.min(level, 2.2) * 1.5 * (opts.rate || 1)));
      for (let i = 0; i < n; i++) P.push({ k: 'f', x: bx + (Math.random() - .5) * w * .36 * Math.min(1.5, .6 + level * .5), y: by, vx: (Math.random() - .5) * .6 * S,
        vy: -(1.3 + Math.random() * 1.5) * S * (.65 + level * .4), life: 1, d: .02 + Math.random() * .02, s: (20 + Math.random() * 18) * S * (.6 + Math.min(level, 2.4) * .28) });
      if (level > .5 && Math.random() < .07 * level) P.push({ k: 'e', x: bx + (Math.random() - .5) * w * .3, y: by - h * .15, vx: (Math.random() - .5) * 1.4 * S, vy: -(2 + Math.random() * 2.4) * S, life: 1, d: .011, s: 5 * S });
      if (level < .2 && Math.random() < .06) P.push({ k: 'smoke', x: bx + (Math.random() - .5) * w * .2, y: by - h * .05, vx: (Math.random() - .5) * .3 * S, vy: -(.45 + Math.random() * .45) * S, life: 1, d: .007, s: 18 * S });
      const now = performance.now();
      pours = pours.filter(p => now < p.end);
      pours.forEach(p => {
        for (let i = 0; i < 6; i++) {
          const fall = Math.max(10, by - p.y), frames = Math.sqrt(2 * fall / (.35 * S));
          P.push({ k: 'w', x: p.x + (Math.random() - .5) * 8 * S, y: p.y + (Math.random() - .5) * 6 * S, vx: (bx - p.x) / frames + (Math.random() - .5) * .9 * S, vy: (Math.random() - .3) * S, life: 1, d: .004, s: (7 + Math.random() * 6) * S });
        }
      });
    }
    function frame() {
      t += .016;
      level += (target - level) * .06;
      spawn();
      g.clearRect(0, 0, W, H);
      if (level > .05) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.35, level * .18); g.drawImage(SPR.org, bx - w * .65, by - h * .5, w * 1.3, h); }
      for (const p of P) {
        if (p.k === 'f') {
          p.vx += Math.sin(p.y * .06 + t * 6) * .03 * S; p.x += p.vx + (bx - p.x) * .025 * (1 - p.life); p.y += p.vy; p.vy *= .99; p.life -= p.d;
          const spr = p.life > .84 ? SPR.core : p.life > .58 ? SPR.yel : p.life > .32 ? SPR.org : SPR.red, sz = p.s * (.3 + p.life * .7);
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, p.life) * .5; g.drawImage(spr, p.x - sz / 2, p.y - sz / 2, sz, sz);
        } else if (p.k === 'e') {
          p.x += p.vx + Math.sin(t * 9 + p.y) * .3 * S; p.y += p.vy; p.vy *= .985; p.life -= p.d;
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, p.life) * (.6 + Math.random() * .4); g.drawImage(SPR.ember, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
        } else if (p.k === 'smoke' || p.k === 'steam') {
          p.x += p.vx + Math.sin(t * 2 + p.y * .05) * .2 * S; p.y += p.vy; p.s += .35 * S; p.life -= p.d;
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.max(0, p.life) * (p.k === 'steam' ? .5 : .32); g.drawImage(p.k === 'steam' ? SPR.steam : SPR.smoke, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
        } else if (p.k === 'w') {
          p.vy += .35 * S; p.x += p.vx; p.y += p.vy;
          if (p.y >= by - h * .12) {   // water hits the fire: splash, steam, and the flame shrinks
            p.life = 0; target = Math.max(0, target - .018);
            for (let i = 0; i < 2; i++) P.push({ k: 'd', x: p.x, y: p.y, vx: (Math.random() - .5) * 3 * S, vy: -(1 + Math.random() * 2.4) * S, life: 1, d: .05, s: 4 * S });
            if (Math.random() < .5) P.push({ k: 'steam', x: p.x, y: p.y - h * .1, vx: (Math.random() - .5) * .6 * S, vy: -(.8 + Math.random()) * S, life: 1, d: .012, s: 22 * S });
          }
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = .85; g.drawImage(SPR.water, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
          g.globalAlpha = .6; g.drawImage(SPR.foam, p.x - p.s / 4, p.y - p.s / 4, p.s / 2, p.s / 2);
        } else if (p.k === 'd') {
          p.vy += .3 * S; p.x += p.vx; p.y += p.vy; p.life -= p.d;
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.max(0, p.life); g.drawImage(SPR.water, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
        }
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      P = P.filter(p => p.life > 0 && p.y > -40 && p.y < H + 40);
      if (onDone && !pours.length && level < .05) { const f = onDone; onDone = null; f(); }
      raf = visible ? requestAnimationFrame(frame) : 0;
    }
    if (!reduce) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(cv);
      raf = requestAnimationFrame(frame);
    } else host.classList.remove('has-fire');

    return {
      set(l, instant) { target = l; if (instant) level = l; },
      flare(peak = 2.4, settle = 1) {
        target = peak;
        for (let i = 0; i < 26; i++) P.push({ k: 'e', x: bx + (Math.random() - .5) * w * .5, y: by - h * .2, vx: (Math.random() - .5) * 4 * S, vy: -(2.5 + Math.random() * 4) * S, life: 1, d: .012, s: 5 * S });
        setTimeout(() => { target = settle; }, 800);
      },
      pour(x, y, ms, done) { pours.push({ x, y, end: performance.now() + ms }); onDone = done || null; },
      out() { target = 0; for (let i = 0; i < 16; i++) P.push({ k: 'smoke', x: bx + (Math.random() - .5) * w * .4, y: by - h * .1, vx: (Math.random() - .5) * .8 * S, vy: -(.6 + Math.random()) * S, life: 1, d: .006, s: 26 * S }); },
      clear() { P = []; pours = []; },
      canvas: cv
    };
  }
  window.Fire = Fire;
})();
