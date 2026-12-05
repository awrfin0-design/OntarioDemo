/* Honesty XP and the kintsugi bowl. Honesty XP comes only from owning up:
   an honest "no" (+15) and paying what you pledged (+25). A yes earns plant XP, not this.
   It works like the plant: a bar fills, and each level mends the bowl a little more.
   You start at level 1 with one shard. The chip on Home opens the bowl. */
(() => {
  const chips = [...document.querySelectorAll('[data-kin]')]; if (!chips.length) return;
  let chip = chips[0];
  const scr = chip.closest('.scr') || document.body;
  // the chip on whichever screen is showing (Home or the road)
  const live = () => chips.find(c => c.offsetParent && !c.closest('[aria-hidden="true"]')) || chip;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const need = lv => 10 + Math.floor(lv / 5) * 2;          // much quicker than the plant: 10 XP at first, 48 at the top
  const hx = { lv: 1, cur: 0 };
  let sheet = null, view = null, three = null, chain = Promise.resolve(), unlocked = false;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const css = document.createElement('style');
  css.textContent = `
.kin-chip{position:relative;flex-shrink:0;display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 10px 0 8px;border:0;border-radius:99px;font:inherit;font-size:13px;font-weight:800;color:#DCE8FF;background:rgba(141,184,255,.14);box-shadow:inset 0 0 0 1px rgba(141,184,255,.28);cursor:pointer;overflow:hidden;transition:transform .25s}
.kin-chip::after{content:"";position:absolute;left:0;bottom:0;height:3px;width:var(--p,0%);background:linear-gradient(90deg,#8DB8FF,#fff);transition:width .7s}
.kin-chip:active{transform:scale(.94)}.kin-chip.pulse{animation:kinp .9s}
@keyframes kinp{40%{transform:scale(1.15);box-shadow:inset 0 0 0 1px #BFD5FF,0 0 16px rgba(141,184,255,.7)}}
.scr.light .kin-chip{color:#1D3A80;background:rgba(47,111,237,.1);box-shadow:inset 0 0 0 1px rgba(47,111,237,.22)}
.kin-fly{position:absolute;left:0;top:0;z-index:90;pointer-events:none;padding:6px 11px;border-radius:99px;background:linear-gradient(135deg,#F4F7FF,#AFC6EE);color:#0A1638;font-size:13px;font-weight:900;white-space:nowrap;box-shadow:0 0 18px rgba(141,184,255,.8)}
.kin-sheet{position:absolute;inset:0;z-index:58;display:flex;flex-direction:column;background:radial-gradient(120% 70% at 50% 25%,#1A3270,#050B1E 70%);color:#fff;opacity:0;transition:opacity .3s}
.kin-sheet.on{opacity:1}
.kin-sheet.auto{pointer-events:none}   /* a level-up shows itself and never gets in the way of what you tap */
.kin-top{display:flex;align-items:center;justify-content:space-between;padding:58px 16px 0}
.kin-top span{font-size:11px;font-weight:800;letter-spacing:.14em;color:#8DB8FF}
.kin-x{width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:20px;line-height:1;cursor:pointer}
.kin-view{flex:1;min-height:0;position:relative}
.kin-cap{text-align:center;padding:0 24px}.kin-cap b{display:block;font-size:26px;font-weight:900}
.kin-up{display:block;font-size:11px;font-weight:900;letter-spacing:.16em;color:#BFD5FF;margin-bottom:4px;opacity:0;transform:translateY(6px);transition:.4s}.kin-sheet.up .kin-up{opacity:1;transform:none}
.kin-cap i{display:block;font-style:normal;font-size:11px;font-weight:800;letter-spacing:.14em;color:#8DB8FF;text-transform:uppercase;margin-top:2px}
.kin-cap p{margin:8px auto 0;max-width:300px;font-size:13px;line-height:1.45;color:#B9C8E6}
.kin-xp{padding:16px 24px 6px}.kin-bar{height:10px;border-radius:99px;background:rgba(141,184,255,.16);overflow:hidden}
.kin-bar i{display:block;height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,#5F94FA,#DCE8FF);box-shadow:0 0 12px rgba(191,213,255,.8);transition:width .7s cubic-bezier(.3,.8,.3,1)}
.kin-num{display:flex;justify-content:space-between;margin-top:7px;font-size:12px;font-weight:700;color:#8DB8FF}.kin-num b{color:#fff}
.kin-how{padding:4px 24px 26px;font-size:12px;line-height:1.5;color:#8DB8FF;text-align:center}
.kin-go{display:block;margin:0 24px 28px;height:54px;border:0;border-radius:18px;font:inherit;font-size:17px;font-weight:900;color:#0A1638;background:linear-gradient(160deg,#FFFFFF,#BFD5FF);box-shadow:0 5px 0 #6E8BC4;cursor:pointer}
.kin-sheet.unl .kin-how{display:none}
.kin-demo{margin-left:6px;border:0;border-radius:99px;padding:3px 9px;font:inherit;font-size:11px;font-weight:800;color:#DCE8FF;background:rgba(141,184,255,.16);cursor:pointer}`;
  document.head.appendChild(css);
  const COPY = { Shard: 'One honest answer is where it starts.', Fragments: 'Every time you own up, a piece comes back.', Mending: 'Silver fills every crack you own up to.', Whole: 'Whole again, and stronger where it broke.', 'Silver-veined': 'The mended places are now the strongest part.', Unbreakable: 'Honesty this steady does not break.' };
  const load = () => window.THREE ? Promise.resolve() : three || (three = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  function paint() {
    const seen = unlocked;
    chips.forEach(c => {
      c.hidden = !seen;
      c.querySelector('[data-kin-n]').textContent = hx.lv;
      c.style.setProperty('--p', Math.min(100, hx.cur / need(hx.lv) * 100) + '%');
      c.setAttribute('aria-label', `Honesty level ${hx.lv}, ${hx.cur} of ${need(hx.lv)} honesty XP`);
    });
    if (!sheet) return;
    const name = LeverageKintsugi.nameFor(hx.lv);
    sheet.querySelector('[data-kc-l]').textContent = 'Level ' + hx.lv;
    sheet.querySelector('.kin-up').textContent = 'LEVEL UP';
    sheet.querySelector('[data-kc-n]').textContent = name;
    sheet.querySelector('[data-kc-p]').textContent = COPY[name];
    sheet.querySelector('.kin-bar i').style.width = Math.min(100, hx.cur / need(hx.lv) * 100) + '%';
    sheet.querySelector('[data-kc-x]').textContent = hx.cur;
    sheet.querySelector('[data-kc-need]').textContent = need(hx.lv);
    sheet.querySelector('[data-kc-next]').textContent = hx.lv < 99 ? `to level ${hx.lv + 1}` : 'Max level';
  }
  function open() {
    if (sheet) return Promise.resolve();
    sheet = document.createElement('div'); sheet.className = 'kin-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Honesty');
    sheet.innerHTML = `<div class="kin-top"><span>HONESTY</span><button class="kin-x" type="button" aria-label="Close">&times;</button></div>
      <div class="kin-view"></div>
      <div class="kin-cap"><span class="kin-up">LEVEL UP</span><b data-kc-l></b><i data-kc-n></i><p data-kc-p></p></div>
      <div class="kin-xp"><div class="kin-bar" role="progressbar" aria-label="Honesty XP toward the next level"><i></i></div>
        <div class="kin-num"><span><b data-kc-x>0</b> / <span data-kc-need></span> Honesty XP</span><span data-kc-next></span></div></div>
      <div class="kin-how">+15 for an honest no &middot; +25 when you pay what you pledged<button class="kin-demo" type="button" data-kc-demo aria-label="Demo: add an honest no">+15 demo</button></div>`;
    scr.appendChild(sheet); requestAnimationFrame(() => sheet.classList.add('on'));
    paint();
    sheet.querySelector('.kin-x').onclick = close;
    sheet.querySelector('[data-kc-demo]').onclick = e => gain(15, e.currentTarget, 'Honest no');
    sheet.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    sheet.querySelector('.kin-x').focus();
    const host = sheet.querySelector('.kin-view'), me = sheet;
    return load().then(() => { if (sheet === me && !view) view = LeverageKintsugi.mount(host, { level: hx.lv, animate: !reduce }); })
      .catch(() => { host.innerHTML = '<p style="text-align:center;padding-top:40%;color:#8DB8FF;font-size:13px">The 3D bowl needs a connection.</p>'; });
  }
  function close() {
    if (!sheet) return; const s = sheet, v = view; sheet = null; view = null;
    s.classList.remove('on'); setTimeout(() => { if (v) v.dispose(); s.remove(); }, 300); chip.focus({ preventScroll: true });
  }
  function fly(n, from, label) {
    const to = sheet ? sheet.querySelector('.kin-bar') : live();
    if (reduce || !from || !from.getBoundingClientRect || !to.offsetParent && to !== chip) return Promise.resolve();
    const o = scr.getBoundingClientRect(), k = o.width / scr.offsetWidth || 1, a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (!a.width && !a.height) return Promise.resolve();
    const el = document.createElement('span'); el.className = 'kin-fly'; el.textContent = `+${n} Honesty XP`; scr.appendChild(el);
    const P = (r, dy) => [(r.left - o.left + r.width / 2) / k - el.offsetWidth / 2, (r.top - o.top + r.height / 2) / k - el.offsetHeight / 2 + dy];
    const [x0, y0] = P(a, -30), [x1, y1] = P(b, 0);
    return el.animate([{ transform: `translate(${x0}px,${y0 + 20}px) scale(.6)`, opacity: 0 }, { transform: `translate(${x0}px,${y0}px) scale(1.05)`, opacity: 1, offset: .25 }, { transform: `translate(${x1}px,${y1}px) scale(.4)`, opacity: .9 }],
      { duration: 1300, delay: 450, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
  }
  const busy = () => ['[data-lvlup]', '[data-streakfx]', '.cel', '[data-release]'].some(s => { const e = document.querySelector(s); return e && !e.hidden && e.offsetParent; });
  async function levelUp(was) {
    while (busy()) await wait(300);                          // let the plant's level-up or a release finish first
    const mine = !sheet;                                     // opened for the level-up: it closes itself after
    await open(); if (!sheet) return;
    const me = sheet; let skip = null; const tapped = new Promise(r => { skip = r; }); if (mine) { me.classList.add('auto'); scr.addEventListener('pointerdown', skip, { once: true }); }
    sheet.classList.add('up');
    if (view) { view.setLevel(was); await wait(500); view.setLevel(hx.lv); }
    paint();
    window.LeverageUI && LeverageUI.burst && LeverageUI.burst(sheet.querySelector('.kin-cap b'), 40, 9);
    await Promise.race([wait(2600), tapped]);
    if (sheet === me) { me.classList.remove('up'); scr.removeEventListener('pointerdown', skip); if (mine) close(); }
  }
  async function grant(n, from, label) {
    if (!unlocked) { hx.cur += n; while (hx.cur >= need(hx.lv) && hx.lv < 99) { hx.cur -= need(hx.lv); hx.lv++; } paint(); return; }   // banked quietly until level 5
    await fly(n, from, label);
    let left = n, up = false; const from0 = hx.lv;
    while (left > 0) {
      const add = Math.min(need(hx.lv) - hx.cur, left); hx.cur += add; left -= add;
      paint(); chips.forEach(c => { c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); });
      await wait(700);
      if (hx.cur >= need(hx.lv) && hx.lv < 99) { hx.lv++; hx.cur = 0; up = true; }
    }
    if (up) await levelUp(from0);
  }
  // the first honest no is the moment the bowl appears: a no isn't a break, it's where the mending starts
  async function unlock(n, from) {
    unlocked = true; hx.cur = Math.min(need(hx.lv) - 1, hx.cur + n); paint();   // you begin at level 1, most of the way to 2
    while (busy()) await wait(300);
    await wait(900);                                         // let the No land on the road first
    await open(); if (!sheet) return;
    const me = sheet; me.classList.add('unl', 'up');
    me.querySelector('.kin-up').textContent = 'UNLOCKED';
    me.querySelector('[data-kc-l]').textContent = 'Kintsugi';
    me.querySelector('[data-kc-n]').textContent = 'Level 1';
    me.querySelector('[data-kc-p]').textContent = 'You said no, and meant it. That isn’t a break. It’s where the mending starts.';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'kin-go'; b.textContent = 'Keep going';
    b.onclick = close; me.appendChild(b); b.focus({ preventScroll: true });
    window.LeverageUI && LeverageUI.burst && LeverageUI.burst(me.querySelector('.kin-cap b'), 40, 9);
  }
  function gain(n, from, label) { chain = chain.then(() => grant(n, from, label)).catch(() => {}); return chain; }
  chips.forEach(c => c.addEventListener('click', () => { chip = c; open(); }));
  scr.addEventListener('lv:up', e => { if (e.detail.lv >= 5 && !unlocked) { unlocked = true; paint(); } });
  document.addEventListener('leverage:honest', e => {
    const d = e.detail || {};
    if (d.kind === 'no' && !unlocked) { chain = chain.then(() => unlock(15, d.from)).catch(() => {}); return; }
    if (d.kind === 'no') gain(15, d.from, 'Honest no');
    else if (d.kind === 'paid') gain(25, d.from, 'Paid up');
  });
  paint();
  window.__kin = lv => { hx.lv = Math.max(1, Math.min(99, lv)); hx.cur = 0; paint(); if (view) view.setLevel(hx.lv); };
})();
