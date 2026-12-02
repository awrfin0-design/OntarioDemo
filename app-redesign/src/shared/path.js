/* Project page: an uncluttered path. Pick a stop (tap, swipe, arrows), act on it in the panel below. */
(() => {
  // runs on its own page (#pscr) or as the path view inside the welcome page (#wscr)
  const scr = document.getElementById('pscr') || (document.querySelector('#wscr [data-pp-map]') && document.getElementById('wscr'));
  if (!scr || !scr.__app) return;
  const app = scr.__app, items = app.items, UI = window.LeverageUI || {};
  const q = s => scr.querySelector(s), qa = s => [...scr.querySelectorAll(s)];
  const map = q('[data-pp-map]'), plane = q('.pp-plane'), tag = q('[data-ptag]');
  const CHK = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const XX = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const LAST = 4;
  const nextItem = () => items.find(i => i.status === 'ongoing');
  const firstOpenStop = () => { const it = nextItem(); return it ? it.id : LAST; };
  let sel = firstOpenStop();

  function stateOf(s) {
    if (s === 0) return 'start';
    if (s === LAST) return 'goal';
    const it = items[s - 1];
    return it.status === 'ongoing' ? (it === nextItem() ? 'next' : 'todo') : it.status;
  }
  const TAG = { start: ['Start', 'soft'], goal: ['Deadline', 'gold-tag'], next: ['Next up', ''], todo: ['Upcoming', 'soft'], met: ['Done', 'green-tag'], missed: ['Missed', 'red-tag'] };
  const title = s => (s === 0 ? 'Started Wed, Dec 2' : s === LAST ? 'Tue, Dec 15' : `Check-in ${s} of 3`);
  const sub = (s, st) => ({
    start: map.dataset.commit || 'You committed to 3 sessions a week', goal: 'Next deadline in 13 days · $5 on the line',
    next: 'Due by Tue, Dec 15', todo: 'Due by Tue, Dec 15', met: 'You kept your word', missed: 'Marked as missed'
  }[st]);

  function actions(s, st) {
    if (st === 'start') return `<p class="pp-note">Every check-in moves you up the path. <b>Swipe</b> or use the arrows to look ahead.</p>`;
    if (st === 'goal') {
      const done = items.filter(i => i.status === 'met').length;
      return `<p class="pp-note"><b>${done} of 3</b> done. Hit all 3 by Tue, Dec 15 and your <b>$5 stays yours</b>.</p>`;
    }
    if (st === 'met' || st === 'missed') {
      return `<span class="pill ${st}">${st === 'met' ? CHK(12) + ' Done' : XX(11) + ' Missed'}</span><span class="pp-note" style="text-align:left">${st === 'met' ? 'Logged on the path' : 'Counts against this deadline'}</span><button class="undo" type="button" data-pp="undo">Undo</button>`;
    }
    return `<button class="act x" type="button" data-pp="missed" aria-label="Mark check-in ${s} as missed"><span class="face">${XX(16)} Missed</span></button>
      <button class="act" type="button" data-pp="met" aria-label="Mark check-in ${s} as done"><span class="face">${CHK(18)} Done</span></button>`;
  }

  function render(moved) {
    qa('[data-stop]').forEach(b => {
      const s = +b.dataset.stop, st = stateOf(s);
      b.classList.remove('next', 'todo', 'met', 'missed', 'sel');
      if (s > 0 && s < LAST) {
        b.classList.add(st);
        const face = b.querySelector('.coin3d'), want = st === 'met' ? 'met' : st === 'missed' ? 'missed' : String(s);
        if (face.dataset.face !== want) { face.dataset.face = want; face.innerHTML = st === 'met' ? CHK(20) : st === 'missed' ? XX(16) : s; }
      }
      b.classList.toggle('sel', s === sel);
      b.setAttribute('aria-pressed', String(s === sel));
    });
    const node = q(`[data-stop="${sel}"]`), st = stateOf(sel);
    tag.style.left = node.style.left; tag.style.top = node.style.top;
    tag.classList.toggle('below', parseFloat(node.style.top) < 70);
    tag.textContent = TAG[st][0] + ' · ' + (sel === 0 ? 'Today' : sel === LAST ? 'Dec 15' : `#${sel}`);
    if (moved) { tag.classList.remove('pop'); void tag.offsetWidth; tag.classList.add('pop'); }
    const t = q('[data-sel-tag]'); t.className = 'tag ' + TAG[st][1]; t.textContent = TAG[st][0];
    q('[data-sel-title]').textContent = title(sel);
    q('[data-sel-sub]').textContent = sub(sel, st);
    q('[data-sel-actions]').innerHTML = actions(sel, st);
    q('[data-sel="-1"]').disabled = sel <= 0;
    q('[data-sel="1"]').disabled = sel >= LAST;
    // gentle camera: lean the board toward the selected stop
    plane.style.setProperty('--cam', Math.max(-22, Math.min(22, (196 - parseFloat(node.style.top)) * .12)) + 'px');
  }
  function move(dir) { const n = Math.max(0, Math.min(LAST, sel + dir)); if (n !== sel) { sel = n; render(true); } }

  async function act(kind, btn) {
    if (sel < 1 || sel >= LAST) return;
    const it = items[sel - 1];
    if (kind === 'met') {
      const r = btn.getBoundingClientRect(), origin = { getBoundingClientRect: () => r };
      it.status = 'met'; app.update();
      sel = firstOpenStop(); render(true);
      app.celebrate(origin);
    } else if (kind === 'missed') {
      const panel = q('.pp-panel'); panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
      await new Promise(res => setTimeout(res, UI.reduce ? 0 : 420));
      it.status = 'missed'; app.update(); app.onMiss(it);
      sel = firstOpenStop(); render(true);
    } else {
      it.status = 'ongoing'; app.update();
      if (!app.maybeRestore()) app.toast(`Check-in ${it.id} moved back to ongoing.`);
      render(true);
    }
  }

  scr.addEventListener('click', e => {
    if (swiped) { swiped = false; return; }
    const t = e.target; let el;
    if ((el = t.closest('[data-sel]'))) { move(+el.dataset.sel); return; }
    if ((el = t.closest('[data-stop]'))) { const s = +el.dataset.stop; if (s !== sel) { sel = s; render(true); } return; }
    if ((el = t.closest('[data-pp]'))) { act(el.dataset.pp, el); }
  });
  // swipe along the path: up or left goes forward, down or right goes back
  let p0 = null, swiped = false;
  map.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; swiped = false; });
  map.addEventListener('pointerup', e => {
    if (!p0) return;
    const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
    swiped = true; move((Math.abs(dy) > Math.abs(dx) ? dy : dx) < 0 ? 1 : -1);
  });
  map.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); move(-1); }
  });
  // stay in step with changes made from the full check-ins list
  const done = q('.pp-ring [data-done]');
  if (done) new MutationObserver(() => render(false)).observe(done, { childList: true, characterData: true, subtree: true });
  render(false);
})();
