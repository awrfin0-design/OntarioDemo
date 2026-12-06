/* Colour-system extras (see themes.css): the sky's clouds, the low sun, the turning sunburst,
   and each theme's own button press: bubbles (sky), sparks and an ember ripple (zap), stars and a wobble (orange). */
(() => {
  const skin = document.documentElement.dataset.skin;
  if (!/^(sky|zap|orange)$/.test(skin || '')) return;
  const scr = document.getElementById('wscr'); if (!scr) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const decor = host => {
    if (!host || host.querySelector(':scope > .th-fx')) return;
    const fx = document.createElement('div'); fx.className = 'th-fx'; fx.setAttribute('aria-hidden', 'true');
    if (skin === 'sky') fx.innerHTML = [[110, 8, 34, 0, .9], [70, 26, 48, -18, .7], [140, 2, 60, -36, .8], [90, 40, 40, -9, .6], [60, 16, 54, -27, .55]]
      .map(([w, y, t, d, o]) => `<i class="th-cloud" style="--w:${w}px;top:${y}%;--t:${t}s;--d:${d}s;--o:${o}"></i>`).join('');
    else if (skin === 'zap') fx.innerHTML = '<i class="th-sun"></i>';
    else fx.innerHTML = '<i class="th-burst"></i><i class="th-osun"></i>';
    host.prepend(fx);
  };
  const decorate = () => { decor(scr.querySelector('.hero')); decor(scr.querySelector('.onb')); };
  decorate(); setTimeout(decorate, 1500); setTimeout(decorate, 5000);
  const hero = scr.querySelector('.hero'); if (hero && getComputedStyle(hero).position === 'static') hero.style.position = 'relative';

  // each theme's press
  const bit = (cls, x, y, css) => { const e = document.createElement('i'); e.className = 'th-bit ' + cls; e.style.cssText = `left:${x}px;top:${y}px;` + css; scr.appendChild(e); setTimeout(() => e.remove(), 1000); return e; };
  scr.addEventListener('pointerdown', ev => {
    const b = ev.target.closest('.btn, .fab.wide, .pod-go, .pod-back'); if (!b || reduce) return;
    const r = scr.getBoundingClientRect(), k = r.width / scr.offsetWidth || 1, x = (ev.clientX - r.left) / k, y = (ev.clientY - r.top) / k;
    b.classList.remove('th-go'); void b.offsetWidth; b.classList.add('th-go'); setTimeout(() => b.classList.remove('th-go'), 600);
    if (skin === 'sky') for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, d = 30 + Math.random() * 46; bit('th-bub', x, y, `--s:${6 + Math.random() * 10}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 20}px;--t:${.7 + Math.random() * .5}s`); }
    else if (skin === 'zap') { bit('th-ripple', x, y, ''); for (let i = 0; i < 12; i++) bit('th-spark', x, y, `--a:${i * 30 + Math.random() * 14}deg;--r:${26 + Math.random() * 22}px`); }
    else { const C = ['#fff', '#000', '#FFE2B8']; for (let i = 0; i < 8; i++) { const a = Math.random() * Math.PI * 2, d = 34 + Math.random() * 30; const e = bit('th-star', x, y, `--s:${12 + Math.random() * 10}px;--c:${C[i % 3]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--rot:${(Math.random() - .5) * 240}deg`); e.textContent = '✦'; } }
  }, true);
})();
