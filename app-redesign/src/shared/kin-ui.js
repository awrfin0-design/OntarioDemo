/* The honesty bowl, to be discovered: a small chip on Home opens the 3D kintsugi bowl.
   Every check-in you answer (yes or an honest no) mends it one level. */
(() => {
  const chip = document.querySelector('[data-kin]'); if (!chip) return;
  const scr = chip.closest('.scr') || document.body;
  let honest = 0, sheet = null, view = null, three = null;
  const lv = () => Math.min(99, 1 + honest);
  const css = document.createElement('style');
  css.textContent = `
.kin-chip{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 10px 0 8px;border:0;border-radius:99px;font:inherit;font-size:13px;font-weight:800;color:#DCE8FF;background:rgba(141,184,255,.14);box-shadow:inset 0 0 0 1px rgba(141,184,255,.28);cursor:pointer;transition:transform .25s}
.kin-chip:active{transform:scale(.94)}.kin-chip.pulse{animation:kinp .9s}
@keyframes kinp{40%{transform:scale(1.15);box-shadow:inset 0 0 0 1px #BFD5FF,0 0 16px rgba(141,184,255,.7)}}
.scr.light .kin-chip{color:#1D3A80;background:rgba(47,111,237,.1);box-shadow:inset 0 0 0 1px rgba(47,111,237,.22)}
.kin-sheet{position:absolute;inset:0;z-index:80;display:flex;flex-direction:column;background:radial-gradient(120% 70% at 50% 25%,#1A3270,#050B1E 70%);color:#fff;opacity:0;transition:opacity .3s}
.kin-sheet.on{opacity:1}
.kin-top{display:flex;align-items:center;justify-content:space-between;padding:58px 16px 0}
.kin-top span{font-size:11px;font-weight:800;letter-spacing:.14em;color:#8DB8FF}
.kin-x{width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:20px;line-height:1;cursor:pointer}
.kin-view{flex:1;min-height:0;position:relative}
.kin-cap{text-align:center;padding:0 24px 8px}.kin-cap b{display:block;font-size:26px;font-weight:900}
.kin-cap i{display:block;font-style:normal;font-size:11px;font-weight:800;letter-spacing:.14em;color:#8DB8FF;text-transform:uppercase;margin-top:2px}
.kin-cap p{margin:10px auto 0;max-width:300px;font-size:13px;line-height:1.45;color:#B9C8E6}
.kin-try{display:flex;align-items:center;gap:10px;padding:10px 24px 26px;font-size:12px;color:#8DB8FF}.kin-try input{flex:1;accent-color:#4C86F7}`;
  document.head.appendChild(css);
  const COPY = { Shard: 'One honest answer is where it starts.', Fragments: 'Every honest check-in brings a piece back.', Mending: 'Silver fills every crack you own up to.', Whole: 'Whole again, and stronger where it broke.', 'Silver-veined': 'The mended places are now the strongest part.', Unbreakable: 'Honesty this steady does not break.' };
  function load() {
    if (window.THREE) return Promise.resolve();
    return three || (three = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  }
  function caption(n) {
    const name = LeverageKintsugi.nameFor(n);
    sheet.querySelector('[data-kc-l]').textContent = 'Level ' + n;
    sheet.querySelector('[data-kc-n]').textContent = name;
    sheet.querySelector('[data-kc-p]').textContent = COPY[name];
  }
  function open() {
    if (sheet) return;
    sheet = document.createElement('div'); sheet.className = 'kin-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Honesty');
    sheet.innerHTML = `<div class="kin-top"><span>HONESTY</span><button class="kin-x" type="button" aria-label="Close">&times;</button></div>
      <div class="kin-view"></div>
      <div class="kin-cap"><b data-kc-l></b><i data-kc-n></i><p data-kc-p></p></div>
      <label class="kin-try"><span>Preview</span><input type="range" min="1" max="99" value="${lv()}" aria-label="Preview honesty levels"><b data-kc-v>${lv()}</b></label>`;
    scr.appendChild(sheet); requestAnimationFrame(() => sheet.classList.add('on'));
    caption(lv());
    const close = () => { if (!sheet) return; const s = sheet; sheet = null; s.classList.remove('on'); setTimeout(() => { if (view) { view.dispose(); view = null; } s.remove(); }, 300); chip.focus(); };
    sheet.querySelector('.kin-x').onclick = close;
    sheet.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    const rng = sheet.querySelector('input');
    rng.oninput = () => { const n = +rng.value; sheet.querySelector('[data-kc-v]').textContent = n; caption(n); if (view) view.setLevel(n); };
    sheet.querySelector('.kin-x').focus();
    const host = sheet.querySelector('.kin-view'), me = sheet;
    load().then(() => { if (sheet !== me) return; view = LeverageKintsugi.mount(host, { level: +rng.value, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches }); })
      .catch(() => { host.innerHTML = '<p style="text-align:center;padding-top:40%;color:#8DB8FF;font-size:13px">The 3D bowl needs a connection.</p>'; });
  }
  chip.addEventListener('click', open);
  document.addEventListener('leverage:honest', () => {
    honest++; chip.querySelector('[data-kin-n]').textContent = lv();
    chip.classList.remove('pulse'); void chip.offsetWidth; chip.classList.add('pulse');
  });
  window.__kin = n => { honest = Math.max(0, Math.min(98, n - 1)); chip.querySelector('[data-kin-n]').textContent = lv(); };
})();
