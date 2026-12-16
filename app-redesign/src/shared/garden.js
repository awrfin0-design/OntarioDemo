/* The Progress garden. Every commitment is a seed, and every seed grows its own plant.
   - The first seed is always a Giant Sequoia; it grows with your main level (the big level-ups are its).
   - From the second seed on you choose the species. More unlock as you make more commitments (3 at a time),
     and a few unlock early through achievements. One unlocked but not yet planted waits in the garden as a seedling,
     ready for your next commitment: every plant stands for a commitment.
   - Every other plant grows quietly with the XP its own commitment earns.
   - The Honesty Tree has golden leaves and grows one level each time a pledge is released. Nothing else grows it.
   - The garden is a small 3D world: drag to look around, tap a plant to see what it stands for, the arrows show each
     plant on its own. "Go in" lets you walk it (left thumb moves, right thumb looks); the wider world is coming soon. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const three = () => new Promise(res => {
    if (window.THREE) return res();
    if (![...document.scripts].some(s => s.src === SRC)) { const s = document.createElement('script'); s.src = SRC; document.head.appendChild(s); }
    const t = setInterval(() => { if (window.THREE) { clearInterval(t); res(); } }, 120);
  });
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const SFX = n => { try { window.SFX && window.SFX(n); } catch (e) {} };

  /* ---------- the species ---------- */
  const SP = {
    sequoia: { name: 'Giant Sequoia', note: 'The largest tree on Earth by trunk mass.', leaf: 0x2F6B3A },
    cherry: { name: 'Cherry Blossom', note: 'A cloud of pink that never quite stops falling.', leaf: 0xF4A3C4 },
    oak: { name: 'Oak', note: 'Broad, slow and strong.', leaf: 0x3F8F3A },
    succulent: { name: 'Succulent', note: 'Small, tough, and keeps its water for later.', leaf: 0x8DBFA8 },
    pine: { name: 'Pine', note: 'Evergreen and patient.', leaf: 0x3E8E4E },
    maple: { name: 'Maple', note: 'Turns to fire in the autumn.', leaf: 0xE0532E },
    cactus: { name: 'Saguaro Cactus', note: 'Thrives where nothing else will. It grows its first arm at seventy.', leaf: 0x4C9A5A },
    joshua: { name: 'Joshua Tree', note: 'Spiky, twisted and stubborn. It grows where it wants.', leaf: 0x7FA35A },
    sunflower: { name: 'Sunflower', note: 'Turns to face the light, every day.', leaf: 0xF5C518 },
    flytrap: { name: 'Venus Flytrap', note: 'Small, patient, and snaps shut on its chance.', leaf: 0x6DBE45 },
    olive: { name: 'Olive', note: 'Silver leaves, and it keeps fruiting for centuries.', leaf: 0x9DB38A },
    cypress: { name: 'Cypress', note: 'Tall, straight and evergreen.', leaf: 0x2F5E3A },
    magnolia: { name: 'Magnolia', note: 'Older than the bees. Big, quiet blossoms.', leaf: 0xF6E3EC },
    birch: { name: 'Birch', note: 'White bark, light leaves, always first to grow back.', leaf: 0x9CCF62 },
    bamboo: { name: 'Bamboo', note: 'Grows faster than anything else.', leaf: 0x86B84E },
    willow: { name: 'Willow', note: 'Bends and never breaks.', leaf: 0x9CCB62 },
    fir: { name: 'Fir', note: 'Blue-green and perfectly pointed.', leaf: 0x2E6E62 },
    palm: { name: 'Palm', note: 'Sways through every storm.', leaf: 0x4E9E3E },
    jacaranda: { name: 'Jacaranda', note: 'A canopy of violet.', leaf: 0x9B7BE0 },
    bonsai: { name: 'Bonsai', note: 'Shaped by years of small care.', leaf: 0x2F7A3B },
    baobab: { name: 'Baobab', note: 'The tree of life. It lives for millennia.', leaf: 0x6E9F45 },
    ginkgo: { name: 'Ginkgo', note: 'A living fossil with golden fans.', leaf: 0xF2C94C },
    apple: { name: 'Apple', note: 'Plant it once and it feeds you for decades.', leaf: 0x4F9A3A },
    blackcherry: { name: 'Black Cherry', note: 'Dark, sweet, and worth the wait.', leaf: 0x3E8A3A },
    orange: { name: 'Orange', note: 'Evergreen, with sunshine you can hold.', leaf: 0x3F8A3A },
    banana: { name: 'Banana', note: 'Not really a tree: a giant herb that grows astonishingly fast.', leaf: 0x6DB54A },
    peach: { name: 'Peach', note: 'Soft on the outside, tough at heart.', leaf: 0x5A9E3E },
    honesty: { name: 'Honesty Tree', note: 'Grows one level each time you release a pledge.', leaf: 0xF5C542 }
  };
  // every seed opens with one milestone: commitments made, check-ins in a row, days of use, levels, and a few things you find
  const UNL = [
    ['sunflower', 'garden', 1, 'Find the garden'], ['succulent', 'settings', 1, 'Find Settings'], ['flytrap', 'share', 1, 'Share a commitment'],
    ['oak', 'level', 2, 'Reach level 2'], ['apple', 'streak', 2, 'Check in 2 days in a row'], ['cherry', 'commits', 2, 'Make your 2nd commitment'],
    ['pine', 'days', 10, 'Use Leverage for 10 days'], ['peach', 'streak', 7, 'Check in a full week in a row'], ['maple', 'level', 5, 'Reach level 5'],
    ['orange', 'commits', 5, 'Make your 5th commitment'], ['birch', 'days', 30, 'Use Leverage for 30 days'], ['banana', 'streak', 30, 'Check in a month in a row'],
    ['bamboo', 'level', 10, 'Reach level 10'], ['blackcherry', 'commits', 10, 'Make your 10th commitment'], ['willow', 'days', 60, 'Use Leverage for 60 days'],
    ['olive', 'days', 90, 'Use Leverage for 90 days'], ['palm', 'streak', 90, 'Check in 3 months in a row'], ['jacaranda', 'level', 15, 'Reach level 15'],
    ['magnolia', 'commits', 20, 'Make your 20th commitment'], ['fir', 'days', 180, 'Use Leverage for 180 days'], ['cypress', 'streak', 180, 'Check in 6 months in a row'],
    ['joshua', 'level', 20, 'Reach level 20'], ['bonsai', 'commits', 50, 'Make your 50th commitment'], ['ginkgo', 'days', 365, 'Use Leverage for 365 days'],
    ['baobab', 'streak', 365, 'Check in a year in a row'], ['cactus', 'commits', 100, 'Make your 100th commitment']];
  const ORDER = UNL.map(u => u[0]);
  const ACH = Object.fromEntries(UNL.map(u => [u[0], u[3]]));
  const KINDOF = Object.fromEntries(UNL.map(u => [u[0], u]));
  const found = new Set();                                                   // garden, settings, share: things you've done
  // where you stand on each kind of milestone; n = the seed being chosen (its commitment counts)
  function standing(n) {
    const st = scr.__streaks ? scr.__streaks() : { bestCheck: 0 }, h = scr.__pathHistory ? scr.__pathHistory() : [], x = scr.__xp ? scr.__xp() : { lv: 1 };
    return { commits: Math.max(commits().length, n || 0), streak: st.bestCheck || 0, days: new Set(h.map(e => e.d)).size, level: x.lv, garden: +found.has('garden'), settings: +found.has('settings'), share: +found.has('share') };
  }
  const met = (sp, s) => { const u = KINDOF[sp]; return !!u && s[u[1]] >= u[2]; };
  const openFor = n => avail(n).length;
  const G = { honesty: 0, ach: new Set(), seen: new Set() };

  /* ---------- growth ---------- */
  const need = lv => 100 + (lv - 1) * 35;
  const growth = lv => lv <= 1 ? .05 : Math.min(1, .14 + (lv - 2) * .075);
  const commits = () => (scr.__commits ? scr.__commits() : []);
  const plantOf = (c, j) => c.plant || (j === 0 ? 'sequoia' : 'oak');
  const pxp = c => c.pxp || (c.pxp = { lv: 1, cur: 0 });
  /* ---------- care points: hidden, they only show as growth ----------
     +10 per check-in on the plant's own commitment, x1.5 from 3 days in a row, x2 from 7 in a row; +25 when its week or month goal is hit.
     A miss takes nothing away: the plant droops a little until the next check-in. Each stage takes a little longer than the one before. */
  window.__speciesName = sp => SP[sp] && SP[sp].name;
  window.__plantKit = async () => { await three(); T = T || THREE; return { plant, SP, envFor, growth, T }; };   // for the evolution printouts
  const careNeed = lv => 30 + (lv - 1) * 15;
  const care = c => c.care || (c.care = { pts: 0, run: 0, lastD: null, droop: false });
  const careLv = c => { let p = care(c).pts, lv = 1; while (p >= careNeed(lv) && lv < 40) { p -= careNeed(lv); lv++; } return lv; };
  const STAGE = lv => lv <= 1 ? 'Sprout' : lv <= 3 ? 'Sapling' : lv <= 6 ? 'Young' : lv <= 9 ? 'Fully grown' : 'In bloom';
  // what's in the garden: one plant per commitment, then the Honesty Tree
  function roster() {
    const out = commits().map((c, j) => {
      const sp = plantOf(c, j);
      if (j === 0) { const x = scr.__xp ? scr.__xp() : { lv: 1, cur: 0, need: 100 }; return { j, sp, goal: c.goal, lv: x.lv, cur: x.cur, need: x.need }; }
      const lv = careLv(c); return { j, sp, goal: c.goal, lv, cur: 0, need: 1, droop: care(c).droop };
    });
    if (G.mock) G.mock.forEach((m, i) => out.push({ j: 100 + i, sp: m.sp, goal: m.goal, lv: m.lv, cur: 20, need: need(m.lv) }));   // the demo can fill the garden
    const used = new Set(out.map(o => o.sp));
    [...G.ach].filter(sp => SP[sp] && !used.has(sp)).forEach((sp, k) => out.push({ j: -10 - k, sp, goal: null, lv: 0, cur: 0, need: 1, waiting: true }));
    out.push({ j: -1, sp: 'honesty', goal: null, lv: G.honesty, cur: 0, need: 1 });
    return out;
  }

  /* ---------- the plants, built from simple shapes (low-poly, flat shaded) ---------- */
  let T = null;
  const mats = new Map();
  const M = (c, o) => { const k = c + JSON.stringify(o || {}); if (!mats.has(k)) { const x = Object.assign({}, o || {}); if (x.bark) { delete x.bark; Object.assign(x, { map: tex().bark, bumpMap: tex().bark, bumpScale: .02, roughness: .85, clearcoat: 0 }); } mats.set(k, new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: .55, clearcoat: .25, clearcoatRoughness: .45 }, x))); } return mats.get(k); };
  // every rounded shape gets enough segments to read as smooth
  const smooth = g => {
    const P = g.parameters || {};
    if (g.type === 'SphereGeometry' && (P.widthSegments < 32 || P.heightSegments < 20)) { g.dispose(); return new T.SphereGeometry(P.radius, 40, 28, P.phiStart, P.phiLength, P.thetaStart, P.thetaLength); }
    if (g.type === 'IcosahedronGeometry' && P.detail < 3) { g.dispose(); return new T.IcosahedronGeometry(P.radius, 4); }
    if (g.type === 'CylinderGeometry' && P.radialSegments < 24) { g.dispose(); return new T.CylinderGeometry(P.radiusTop, P.radiusBottom, P.height, 28, 1, P.openEnded, P.thetaStart, P.thetaLength); }
    if (g.type === 'CircleGeometry' && P.segments < 32) { g.dispose(); return new T.CircleGeometry(P.radius, 40, P.thetaStart, P.thetaLength); }
    if (g.type === 'LatheGeometry' && P.segments < 32) { g.dispose(); return new T.LatheGeometry(P.points, 48, P.phiStart, P.phiLength); }
    return g;
  };
  const mesh = (g, c, o) => { const m = new T.Mesh(smooth(g), M(c, o)); m.castShadow = false; return m; };
  const barky = c => { const hsl = {}; new T.Color(c).getHSL(hsl); return (hsl.h > .02 && hsl.h < .15 && hsl.s < .6 && hsl.l < .6) || hsl.l > .88; };
  const cyl = (r0, r1, h, c, seg = 28) => { const g = new T.CylinderGeometry(r0, r1, h, Math.max(seg, 24), 4); g.translate(0, h / 2, 0); return mesh(g, c, barky(c) && r1 > .05 ? { bark: 1 } : undefined); };
  const greenish = c => { const hsl = {}; new T.Color(c).getHSL(hsl); return hsl.h > .2 && hsl.h < .52 && hsl.s > .25; };
  const cone = (r, h, c, seg = 32) => {
    const g = new T.ConeGeometry(r, h, Math.max(seg, r < .08 ? 12 : 32), 4); g.translate(0, h / 2, 0);
    if (r < .22 || !greenish(c)) return mesh(g, c);
    // a conifer tier: a darker core covered in fine needle sprays, lighter toward the tips
    const grp = new T.Group(), base = new T.Color(c); grp.add(mesh(g, base.clone().multiplyScalar(.6).getHex()));
    const n = Math.max(40, Math.min(160, Math.round(90 * r * h))), im = new T.InstancedMesh(tex().leafGeo, leafMat(), n);
    const R3 = rnd((r * 1e4 | 0) + (h * 1e3 | 0)), m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), cc = new T.Color(), X = new T.Vector3(1, 0, 0);
    for (let i = 0; i < n; i++) {
      const f = Math.sqrt(R3()) * .92, y = h * (1 - f), rr = r * f, th = i * 2.39996 + R3() * .5;
      const out = new T.Vector3(Math.cos(th), -.35 - R3() * .3, Math.sin(th)).normalize();
      q.setFromUnitVectors(X, out).multiply(new T.Quaternion().setFromAxisAngle(X, R3() * 6.3));
      const k = (.1 + .12 * f) * (.8 + R3() * .5); sc.set(k * 1.6, k * .45, k * .9);
      v.set(Math.cos(th) * rr * .96, y, Math.sin(th) * rr * .96);
      m4.compose(v, q, sc); im.setMatrixAt(i, m4);
      cc.copy(base).multiplyScalar(.8 + R3() * .35 + (1 - f) * .15); im.setColorAt(i, cc);
    }
    grp.add(im); return grp;
  };
  // textures drawn once: a real leaf (the home sprout's: a darker base, a pale midrib, fine side veins) and bark
  let TX = null;
  const tex = () => {
    if (TX) return TX;
    const leaf = document.createElement('canvas'); leaf.width = 256; leaf.height = 128; let g = leaf.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#7c7c7c'); gr.addColorStop(1, '#dcdcdc'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(128, 62, 240, 64); g.stroke();
    g.lineWidth = 1.3; for (let i = 1; i < 6; i++) { const x = i * 38; [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 18, 64 + sd * 22, x + 40, 64 + sd * 44); g.stroke(); }); }
    const lt = new T.CanvasTexture(leaf); lt.repeat.set(1 / 1.1, 1); lt.offset.set(0, .5);
    const bark = document.createElement('canvas'); bark.width = 128; bark.height = 256; g = bark.getContext('2d'); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 256);
    const R2 = rnd(5);
    for (let i = 0; i < 160; i++) { const x = R2() * 128, w = 1 + R2() * 3, v = 150 + R2() * 105 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) g.lineTo(x + Math.sin(y * .05 + i) * 3, y); g.stroke(); }
    const bt = new T.CanvasTexture(bark); bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(2, 2);
    // a leaf, cupped and curving up toward its tip, like the sprout's
    const lf = new T.Shape(); lf.moveTo(0, 0); lf.bezierCurveTo(.2, .5, .72, .5, 1.1, 0); lf.bezierCurveTo(.72, -.5, .2, -.5, 0, 0);
    const lg = new T.ShapeGeometry(lf, 8), lp = lg.attributes.position;
    for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i); lp.setXYZ(i, x, .16 * x * x + .42 * y * y, y); }
    lg.computeVertexNormals();
    return (TX = { leaf: lt, bark: bt, leafGeo: lg });
  };
  const leafMats = new Map();
  const leafMat = o => { const k = JSON.stringify(o || {}); if (!leafMats.has(k)) leafMats.set(k, new T.MeshPhysicalMaterial(Object.assign({ map: tex().leaf, roughness: .62, clearcoat: .18, clearcoatRoughness: .45, side: T.DoubleSide }, o || {}))); return leafMats.get(k); };
  // a crown cluster: a soft shaded core covered in real leaves, each one a slightly different shade
  const blob = (r, c, o) => {
    const leafy = o ? !!o.leafy : r >= .2;
    if (o) { o = Object.assign({}, o); delete o.leafy; if (!Object.keys(o).length) o = undefined; }
    if (!leafy) return mesh(new T.SphereGeometry(r, 40, 28), c, o);
    const grp = new T.Group(), base = new T.Color(c), R3 = rnd((r * 1e4 | 0) + c % 997);
    // a small, matte, dark core: only ever read as the shade deep inside the leaves, never as a ball
    const core = mesh(new T.IcosahedronGeometry(r * .42, 2), base.clone().multiplyScalar(.62).getHex(), Object.assign({ roughness: 1, clearcoat: 0 }, o || {}));
    core.scale.set(1, .8, 1); grp.add(core);
    // leaves through the whole volume of the clump, thicker toward the outside, so its edge is ragged, not round
    const n = Math.max(80, Math.min(420, Math.round(260 * r * r))), im = new T.InstancedMesh(tex().leafGeo, leafMat(o), n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), cc = new T.Color(), up = new T.Vector3(1, 0, 0);
    const sx = .9 + R3() * .3, sy = .72 + R3() * .2, sz = .9 + R3() * .3;   // every clump a slightly different, flattened shape
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + .5) / n, rad = Math.sqrt(1 - y * y), th = i * 2.39996 + R3() * 1.2;
      v.set(Math.cos(th) * rad, y, Math.sin(th) * rad).normalize();
      const depth = .4 + Math.pow(R3(), .55) * .62;                       // most near the surface, some deeper in
      const p = v.clone().multiplyScalar(r * depth); p.x *= sx; p.y *= sy; p.z *= sz;
      const out = v.clone().add(new T.Vector3((R3() - .5) * .9, .35 + R3() * .4, (R3() - .5) * .9)).normalize();   // leaves tip outward and a little up, toward the light
      q.setFromUnitVectors(up, out); e.set(R3() * 6.3, 0, 0); q.multiply(new T.Quaternion().setFromEuler(e));
      const k = r * (.3 + R3() * .16); sc.set(k, k, k);
      m4.compose(p, q, sc); im.setMatrixAt(i, m4);
      const l = (.7 + depth * .28) * (.9 + R3() * .16) + Math.max(0, v.y) * .08; cc.copy(base).multiplyScalar(l); im.setColorAt(i, cc);
    }
    grp.add(im); return grp;
  };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  // birch bark: chalk white, fine horizontal lenticels and the dark diamond scars where branches fell
  let BX = null;
  const birchTex = () => {
    if (BX) return BX;
    const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'), R2 = rnd(11);
    g.fillStyle = '#F3F1EA'; g.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 70; i++) { const y = R2() * 512, x = R2() * 128, w = 10 + R2() * 40; g.fillStyle = `rgba(30,26,22,${.45 + R2() * .5})`; g.fillRect(x, y, w, 2 + R2() * 4); if (x + w > 128) g.fillRect(x - 128, y, w, 2); }
    for (let i = 0; i < 7; i++) { const y = 40 + i * 70 + R2() * 20, x = R2() * 100 + 14; g.fillStyle = '#26221C'; g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y - 9, x + 14, y); g.quadraticCurveTo(x, y + 9, x - 14, y); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 1.6); return (BX = t);
  };
  // a ribbed, round-topped column (a saguaro's trunk or arm), with a crest on every rib
  const ribbed = (r, h, c, ribs = 12) => {
    const pts = []; for (let i = 0; i <= 10; i++) pts.push(new T.Vector2(r, h * i / 10 - r)); for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new T.Vector2(Math.max(.001, r * Math.cos(a)), h - r + r * Math.sin(a))); }
    const g = new T.LatheGeometry(pts, ribs * 6), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + .12 * Math.pow(Math.abs(Math.cos(a * ribs / 2)), 3) - .06; P.setX(i, x * k); P.setZ(i, z * k); }
    g.translate(0, r, 0); g.computeVertexNormals(); return mesh(g, c, { roughness: .6, clearcoat: .4, clearcoatRoughness: .5 });
  };
  // spines along each rib's crest
  const spines = (g, r, h, x0, y0, ribs, n, R) => {
    const im = new T.InstancedMesh(new T.ConeGeometry(.012, .09, 4), new T.MeshStandardMaterial({ color: 0xF2E6C4, roughness: .6 }), n), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) { const a = (i % ribs) / ribs * Math.PI * 2, y = y0 + r + R() * (h - r * 1.6), d = new T.Vector3(Math.cos(a), (R() - .3) * .6, Math.sin(a)).normalize(); q.setFromUnitVectors(up, d); m4.compose(new T.Vector3(x0 + Math.cos(a) * r * 1.07, y, Math.sin(a) * r * 1.07), q, new T.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); }
    g.add(im);
  };
  // a fleshy, pointed, waxy leaf with a blush at the tip (for the succulent)
  let FL = null;
  const fleshGeo = () => {
    if (FL) return FL;
    const g = new T.SphereGeometry(1, 24, 16), P = g.attributes.position, cols = [], pale = new T.Color(0x6FA88E), deep = new T.Color(0x2E6A55), tip = new T.Color(0xC8507A), c = new T.Color();
    for (let i = 0; i < P.count; i++) {
      let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const u = (x + 1) / 2;   // 0 at the base, 1 at the tip
      const w = Math.sin(Math.min(1, u * 1.15) * Math.PI) * .9 + .1 * (1 - u); z *= .4 * Math.pow(w, .7) + .02; y = y * .15 * (w + .25) + .2 * u * u; x = u * 1.0;
      P.setXYZ(i, x, y, z);
      c.copy(deep).lerp(pale, Math.min(1, u * 1.4)); if (u > .78) c.lerp(tip, (u - .78) / .22); cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return (FL = g);
  };
  const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  function crown(g, cols, n, cx, cy, cz, spread, r, R, o) {
    // many overlapping clumps, layered: a broad lower skirt, a fuller middle, a smaller top, never one ball
    const N = Math.round(n * 1.7);
    for (let i = 0; i < N; i++) {
      const a = i * 2.39996 + R() * .5, layer = i % 3, d = spread * (layer === 2 ? .25 + R() * .4 : .55 + R() * .55);
      const y = cy + (layer === 0 ? -r * .35 : layer === 1 ? r * .15 : r * .75) + (R() - .5) * r * .4;
      g.add(at(blob(r * (.5 + R() * .32), cols[i % cols.length], o), cx + Math.cos(a) * d, y, cz + Math.sin(a) * d));
    }
  }
  // a limb as a smooth tapering tube that curves up and out, ending where a clump of leaves sits
  function limb(g, p0, p1, r0, r1, c) {
    const mid = p0.clone().lerp(p1, .5); mid.y += p0.distanceTo(p1) * .12;
    const crv = new T.CatmullRomCurve3([p0, p0.clone().lerp(mid, .5), mid, p1]), N = 14, geo = new T.TubeGeometry(crv, N, 1, 12), P = geo.attributes.position, pts = crv.getSpacedPoints(N);
    for (let i = 0; i < P.count; i++) { const ring = Math.floor(i / 13), t = ring / N, ctr = pts[Math.min(N, ring)], rr = r0 + (r1 - r0) * t; P.setXYZ(i, ctr.x + (P.getX(i) - ctr.x) * rr, ctr.y + (P.getY(i) - ctr.y) * rr, ctr.z + (P.getZ(i) - ctr.z) * rr); }
    geo.computeVertexNormals(); const m = new T.Mesh(geo, M(c, barky(c) ? { bark: 1 } : undefined)); g.add(m); return m;
  }
  function branch(g, x, y, len, ang, rot, c, r = .09) {
    const b = cyl(r * .6, r, len, c, 5); b.position.set(x, y, 0); b.rotation.z = ang; b.rotation.y = rot;
    const p = new T.Group(); p.add(b); g.add(p); return p;
  }
  const B = {
    sequoia(g, R) {
      g.add(cone(.95, .9, 0x7A3E22, 9)); g.add(cyl(.28, .66, 6.6, 0x8B4A2B, 9));
      for (let i = 0; i < 6; i++) { const c = at(cone(2 - i * .3, 2.1, [0x2F6B3A, 0x2A5E33, 0x356F3E][i % 3], 9), 0, 3.3 + i * 1.05, 0); c.rotation.y = R() * 3; g.add(c); }
      return 9.6;
    },
    pine(g, R) { g.add(cyl(.13, .26, 3.4, 0x7A4B2A)); for (let i = 0; i < 4; i++) g.add(at(cone(1.55 - i * .32, 1.7, 0x3E8E4E), 0, 2 + i * .9, 0)); return 5.8; },
    fir(g, R) { g.add(cyl(.1, .2, 1.2, 0x6B4526)); for (let i = 0; i < 6; i++) g.add(at(cone(1.35 - i * .2, 1.4, i % 2 ? 0x2E6E62 : 0x2A6459), 0, .7 + i * .72, 0)); return 5.6; },
    broad(g, R, cols, trunk = 0x6B4226, h = 2.4, spread = 1.3, r = 1.05, n = 7, o) {
      g.add(cyl(.2, .42, h, trunk));
      // root flare
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + R() * .4; limb(g, new T.Vector3(0, .35, 0), new T.Vector3(Math.cos(a) * .62, .02, Math.sin(a) * .62), .14, .05, trunk); }
      // four to six limbs from the top of the trunk up into the crown, each ending in its own clump
      const L = 4 + Math.floor(R() * 3), top = new T.Vector3(0, h - .1, 0);
      for (let i = 0; i < L; i++) {
        const a = i / L * 6.283 + R() * .6, out = spread * (.6 + R() * .45), up = .7 + R() * .9;
        const end = new T.Vector3(Math.cos(a) * out, h + up, Math.sin(a) * out); limb(g, top.clone().add(new T.Vector3(0, -R() * .5, 0)), end, .15, .045, trunk);
        const tw = end.clone().add(new T.Vector3(Math.cos(a + 1) * .45, .4, Math.sin(a + 1) * .45)); limb(g, end, tw, .045, .018, trunk);
        g.add(at(blob(r * (.62 + R() * .25), cols[i % cols.length], o), end.x, end.y + .15, end.z));
      }
      limb(g, top, new T.Vector3(R() * .2, h + 1.5, R() * .2), .16, .05, trunk);
      crown(g, cols, n, 0, h + .9, 0, spread, r, R, o); return h + 2.2;
    },
    // each leafy species has its own architecture, so no two read as the same oval:
    //  spread (oak): a short heavy trunk, massive near-horizontal limbs, a broad flat-topped crown wider than it is tall
    //  teardrop (maple): a central leader, dense, widest a third of the way up, tapering to a point
    //  vase (cherry): a low trunk fanning into arching limbs, separate puffs of blossom on their outer ends, airy and wide on top
    //  umbrella (jacaranda): a tall clear trunk forking into long limbs that carry a thin, flat, very wide canopy
    //  pyramid (magnolia): a skirt of foliage nearly to the ground, tapering in even tiers to the tip
    //  goblet (apple, peach): an open centre, limbs up and out, foliage in a ring with a hollow middle
    //  globe (orange): a short trunk and a dense, compact ball of glossy foliage
    //  column (black cherry): tall and narrow, upright, foliage stacked close along the leader
    shaped(g, R, form, cols, trunk, o) {
      const V = (x, y, z) => new T.Vector3(x, y, z), C = g.userData.clumps = [];
      const put = (p, r, i, sy = 1) => { const b = at(blob(r, cols[i % cols.length], o), p.x, p.y, p.z); b.scale.y *= sy; g.add(b); C.push({ p: p.clone(), r }); };
      const flare = (rr, k = 5) => { for (let i = 0; i < k; i++) { const a = i / k * 6.283 + R() * .4; limb(g, V(0, rr * .9, 0), V(Math.cos(a) * rr * 1.6, .02, Math.sin(a) * rr * 1.6), rr * .38, rr * .12, trunk); } };
      let H = 4;
      if (form === 'spread') {
        const h = 1.7; limb(g, V(0, 0, 0), V(.1, h, 0), .5, .36, trunk); flare(.5, 6);
        const L = 6; for (let i = 0; i < L; i++) {
          const a = i / L * 6.283 + R() * .5, out = 2.1 + R() * .7, mid = V(Math.cos(a) * out * .5, h + .55 + R() * .3, Math.sin(a) * out * .5), end = V(Math.cos(a) * out, h + .9 + R() * .5, Math.sin(a) * out);
          limb(g, V(0, h - .2, 0), mid, .26, .15, trunk); limb(g, mid, end, .15, .06, trunk);
          put(end.clone().add(V(0, .35, 0)), .95 + R() * .2, i, .72); put(mid.clone().add(V(0, .65, 0)), .8, i + 1, .7);
          const tw = end.clone().add(V(Math.cos(a + 1.2) * .7, .2, Math.sin(a + 1.2) * .7)); limb(g, end, tw, .06, .02, trunk); put(tw.add(V(0, .3, 0)), .7, i + 2, .72);
        }
        put(V(0, h + 1.7, 0), 1.1, 0, .62); put(V(.6, h + 1.6, -.5), .9, 1, .62); H = h + 2.4;
      } else if (form === 'teardrop') {
        const h = 1.9; limb(g, V(0, 0, 0), V(0, h + 3.4, 0), .3, .05, trunk); flare(.3);
        const tiers = 7; for (let t = 0; t < tiers; t++) {
          const f = t / (tiers - 1), y = h + .2 + f * 3.1, rad = (f < .3 ? 1.15 + f * 1.4 : 1.57 * Math.pow((1 - f) / .7, .85)) + .12, k = Math.max(1, Math.round(rad * 4.2));
          for (let i = 0; i < k; i++) { const a = i / k * 6.283 + t * .7 + R() * .3, p = V(Math.cos(a) * rad, y + (R() - .5) * .2, Math.sin(a) * rad); if (rad > .4) limb(g, V(0, y - .3, 0), p, .09, .03, trunk); put(p, .55 + rad * .2, i + t, .9); }
        }
        put(V(0, h + 3.5, 0), .42, 2); H = h + 3.9;
      } else if (form === 'vase') {
        const h = 1.2; limb(g, V(0, 0, 0), V(0, h, 0), .3, .24, trunk); flare(.3);
        const L = 5; for (let i = 0; i < L; i++) {
          const a = i / L * 6.283 + R() * .4, m = V(Math.cos(a) * 1.1, h + 1.5, Math.sin(a) * 1.1), e = V(Math.cos(a) * 2.4, h + 2.2 + R() * .4, Math.sin(a) * 2.4);
          limb(g, V(0, h - .1, 0), m, .2, .1, trunk); limb(g, m, e, .1, .04, trunk);
          put(m.clone().lerp(e, .45).add(V(0, .35, 0)), .62, i, .78); put(e.clone().add(V(0, .3, 0)), .78, i + 1, .74);
          const d = e.clone().add(V(Math.cos(a + .9) * .8, -.35, Math.sin(a + .9) * .8)); limb(g, e, d, .04, .015, trunk); put(d, .52, i + 2, .8);   // the tips arch over and dip
        }
        put(V(0, h + 2.6, 0), .6, 3, .7); H = h + 3.2;
      } else if (form === 'umbrella') {
        const h = 2.7; limb(g, V(0, 0, 0), V(.05, h, 0), .28, .2, trunk); flare(.28);
        const L = 4, top = h + 2.3; for (let i = 0; i < L; i++) {
          const a = i / L * 6.283 + R() * .5, e = V(Math.cos(a) * 1.5, top, Math.sin(a) * 1.5); limb(g, V(0, h - .1, 0), e, .16, .06, trunk);
          for (let k = 0; k < 2; k++) { const b = a + (k ? .5 : -.5), t2 = V(Math.cos(b) * 2.4, top + .15, Math.sin(b) * 2.4); limb(g, e, t2, .05, .02, trunk); }
        }
        const n = 16; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = 2.6 * Math.sqrt((i + .5) / n), p = V(Math.cos(a) * d, top + .35 + (1 - d / 2.6) * .25 + (R() - .5) * .15, Math.sin(a) * d); put(p, .72, i, .5); }
        H = top + .9;
      } else if (form === 'pyramid') {
        const h = .7; limb(g, V(0, 0, 0), V(0, h + 4.2, 0), .26, .04, trunk); flare(.26, 4);
        const tiers = 7; for (let t = 0; t < tiers; t++) {
          const f = t / (tiers - 1), y = h + .15 + f * 3.8, rad = 1.85 * (1 - f) + .12, k = Math.max(1, Math.round(rad * 4));
          for (let i = 0; i < k; i++) { const a = i / k * 6.283 + t * .9 + R() * .3, p = V(Math.cos(a) * rad, y, Math.sin(a) * rad); if (rad > .35) limb(g, V(0, y - .1, 0), p, .07, .025, trunk); put(p, .5 + (1 - f) * .3, i + t, .78); }
        }
        H = h + 4.5;
      } else if (form === 'goblet' || form === 'goblet-low') {
        const low = form === 'goblet-low', h = low ? 1 : 1.4, w = low ? 2.1 : 1.7; limb(g, V(0, 0, 0), V(0, h, 0), .27, .2, trunk); flare(.27);
        const L = 4; for (let i = 0; i < L; i++) {
          const a = i / L * 6.283 + R() * .3 + .4, e = V(Math.cos(a) * w, h + (low ? 1.5 : 1.9), Math.sin(a) * w); limb(g, V(0, h - .1, 0), e, .16, .06, trunk);
          put(e.clone().add(V(0, .3, 0)), .85, i, .8); put(e.clone().lerp(V(0, h, 0), .4).add(V(0, .2, 0)).add(V(Math.cos(a + .8) * .6, 0, Math.sin(a + .8) * .6)), .7, i + 1, .8);
        }
        const n = 8; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .2, p = V(Math.cos(a) * w * 1.08, h + (low ? 2 : 2.4) + (R() - .5) * .3, Math.sin(a) * w * 1.08); put(p, .62, i + 2, .78); }   // a ring, hollow in the middle
        H = h + (low ? 2.8 : 3.2);
      } else if (form === 'globe') {
        const h = 1.2; limb(g, V(0, 0, 0), V(0, h + .6, 0), .24, .16, trunk); flare(.24);
        const n = 26, cy = h + 1.55; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996; put(V(Math.cos(a) * rr * 1.35, cy + y * 1.2, Math.sin(a) * rr * 1.35), .52, i, .95); }
        H = cy + 1.7;
      } else if (form === 'column') {
        const h = 1.6; limb(g, V(0, 0, 0), V(0, h + 3.6, 0), .25, .05, trunk); flare(.25);
        for (let t = 0; t < 8; t++) { const y = h + .1 + t * .48, rad = .75 - Math.abs(t - 3) * .07, k = 4; for (let i = 0; i < k; i++) { const a = i / k * 6.283 + t * .8, p = V(Math.cos(a) * rad, y, Math.sin(a) * rad); limb(g, V(0, y - .2, 0), p, .06, .02, trunk); put(p, .5, i + t, .9); } }
        put(V(0, h + 4, 0), .4, 1); H = h + 4.4;
      }
      return H;
    },
    // ---- grown, not assembled: a recursive branching system, tuned per species ----
    // grow() lays a limb as a chain of short kinked segments (gnarl), bends it toward the sky or the horizon (tropism),
    // lets it sag under its own length, and forks it into children along its length as well as at its tip.
    grow(g, R, sp) {
      const V = (x, y, z) => new T.Vector3(x, y, z), tips = [], up = V(0, 1, 0);
      const perp = d => { const a = Math.abs(d.y) < .9 ? up : V(1, 0, 0); return new T.Vector3().crossVectors(d, a).normalize(); };
      const rot = (d, ang, spin) => { const ax = perp(d).applyAxisAngle(d, spin); return d.clone().applyAxisAngle(ax, ang).normalize(); };
      // a tapered tube through all of a limb's points: one smooth piece of wood, bark-textured
      function tube(pts, r0, r1) {
        const crv = new T.CatmullRomCurve3(pts), N = Math.max(8, pts.length * 5), RS = 10, geo = new T.TubeGeometry(crv, N, 1, RS), P = geo.attributes.position, ctr = crv.getSpacedPoints(N);
        for (let i = 0; i < P.count; i++) { const ring = Math.floor(i / (RS + 1)), t = ring / N, c = ctr[Math.min(N, ring)], rr = r0 + (r1 - r0) * Math.pow(t, .8); P.setXYZ(i, c.x + (P.getX(i) - c.x) * rr, c.y + (P.getY(i) - c.y) * rr, c.z + (P.getZ(i) - c.z) * rr); }
        geo.computeVertexNormals(); g.add(new T.Mesh(geo, M(sp.bark, { bark: 1 })));
        // a little knuckle where it leaves its parent, so joins read as grown, not glued
        const k = new T.Mesh(new T.SphereGeometry(r0 * 1.05, 12, 8), M(sp.bark, { bark: 1 })); k.position.copy(pts[0]); g.add(k);
      }
      function limbTo(p, d, len, r0, r1, depth) {
        const segs = Math.max(2, Math.round(len / sp.seg)); let q = p.clone(), dir = d.clone(), rr = r0;
        const pts = [q.clone()];
        for (let i = 0; i < segs; i++) {
          dir = rot(dir, (R() - .5) * sp.gnarl, R() * 6.283);                                  // kinks
          if (sp.trop) dir.lerp(sp.trop, sp.tropK).normalize();                                   // toward light or level
          dir.y -= sp.sag * (len / 3) * (i / segs);  dir.normalize();                             // long limbs droop under their weight
          q = q.clone().addScaledVector(dir, len / segs);
          if (depth > 0 && q.y < (sp.floor || .35)) { q.y = (sp.floor || .35) + R() * .15; dir.y = Math.abs(dir.y) + .25; dir.normalize(); }   // a limb that sweeps low skims the ground, then rises
          pts.push(q.clone());
        }
        tube(pts, r0, r1);
        return { pts, dir };
      }
      function branch(p, d, len, r, depth) {
        const r1 = Math.max(sp.minR, r * sp.taper), { pts, dir } = limbTo(p, d, len, r, r1, depth);
        const end = pts[pts.length - 1];
        if (depth >= sp.depth || r1 <= sp.minR * 1.05) { tips.push({ p: end, d: dir, depth }); return; }
        // forks at the tip
        const k = sp.kids(depth, R);
        for (let i = 0; i < k; i++) branch(end, rot(dir, sp.angle(depth, R), i / k * 6.283 + R() * 1.2), len * sp.lenK(depth, R), r1 * sp.radK, depth + 1);
        // and side shoots along the limb
        const side = sp.side ? sp.side(depth, R) : 0;
        for (let i = 0; i < side; i++) { const t = .3 + R() * .55, at2 = pts[Math.max(1, Math.round(t * (pts.length - 1)))]; branch(at2, rot(dir, sp.angle(depth, R) * 1.1, R() * 6.283), len * sp.lenK(depth, R) * .7, r1 * sp.radK * .8, depth + 1); }
        if (sp.inner) tips.push({ p: end, d: dir, depth, inner: true });
      }
      // the trunk, then the scaffold limbs
      const base = sp.trunk(R), tr = limbTo(V(0, 0, 0), V(base.lean, base.h, base.lean * .3).normalize(), base.h, base.r, base.r * .78, 0), TP = tr.pts;
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + R() * .4; limb(g, V(0, base.r * .9, 0), V(Math.cos(a) * base.r * 2, .02, Math.sin(a) * base.r * 2), base.r * .45, base.r * .1, sp.bark); }   // root flare
      const L = sp.scaffold(R);
      for (let i = 0; i < L.length; i++) { const s0 = L[i], k = Math.min(TP.length - 1, Math.round(s0.at * (TP.length - 1))); branch(TP[k].clone(), s0.d, s0.len, base.r * s0.r, 1); }
      return tips;
    },

    // OAK: a squat trunk, then a few enormous, wandering, near-horizontal limbs, some longer than the tree is tall,
    // kinked and dipping before they rise again: every oak a different, slightly unruly shape. Dense, dark, lobed foliage in clumps along them.
    oak(g, R) {
      const V = (x, y, z) => new T.Vector3(x, y, z), cols = [0x356F2E, 0x43833A, 0x2B6127, 0x4E9142];
      const n = 4 + Math.floor(R() * 2), lens = Array.from({ length: n }, () => 2.2 + R() * 2.4);
      const tips = B.grow(g, R, {
        bark: 0x5E3E25, seg: .55, gnarl: .55, trop: V(0, .12, 0).normalize(), tropK: .05, sag: .32, minR: .035, taper: .5, radK: .82, depth: 4, inner: true,
        trunk: R => ({ h: 2.5 + R() * .4, r: .48, lean: (R() - .5) * .35 }), floor: 1.7,
        scaffold: R => lens.map((len, i) => { const a = i / n * 6.283 + R() * .7, el = .18 + R() * .5; return { at: .82 + R() * .18, d: V(Math.cos(a), el, Math.sin(a)).normalize(), len, r: .52 }; }),
        kids: d => d < 2 ? 2 : 2 + (R() < .4 ? 1 : 0), angle: d => .55 + R() * .5, lenK: d => .55 + R() * .2, side: d => d < 3 ? 1 + (R() < .5 ? 1 : 0) : 0,
      });
      tips.forEach((t, i) => { if (t.p.y < 2.1) return; const r = t.inner ? .52 : .66 + R() * .26; const b = at(blob(r, cols[i % cols.length]), t.p.x, t.p.y + r * .3, t.p.z); b.scale.y = .62 + R() * .15; g.add(b); });
      return Math.max(...tips.map(t => t.p.y)) + .7;
    },

    // MAPLE: a strong central leader with many upward-swept limbs at steep angles, a dense rounded-to-pointed crown,
    // leaves in the full autumn range from wine-red to gold, the outer ones brightest
    maple(g, R) {
      const V = (x, y, z) => new T.Vector3(x, y, z), cols = [0xC0392B, 0xE0532E, 0xF07A2E, 0xF29C38, 0x9E2A2B, 0xF4B942];
      const tips = B.grow(g, R, {
        bark: 0x4E3324, seg: .5, gnarl: .22, trop: V(0, 1, 0), tropK: .1, sag: .03, minR: .03, taper: .55, radK: .78, depth: 4,
        trunk: R => ({ h: 1.9, r: .3, lean: 0 }),
        scaffold: R => [{ at: 1, d: V(0, 1, 0), len: 2.3, r: .85 }, ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.283 + R() * .5; return { at: .7 + i * .08, d: V(Math.cos(a), 1.3, Math.sin(a)).normalize(), len: 1.6 + R() * .5, r: .55 }; })],
        kids: d => 2, angle: d => .45 + R() * .25, lenK: d => .62, side: d => d < 2 ? 1 : 0,
      });
      tips.forEach((t, i) => { const outer = Math.hypot(t.p.x, t.p.z) > 1.1; g.add(at(blob(.5 + R() * .18, cols[(i + (outer ? 2 : 0)) % cols.length]), t.p.x, t.p.y + .18, t.p.z)); });
      return Math.max(...tips.map(t => t.p.y)) + .6;
    },

    // CHERRY (sakura): a short dark trunk with horizontal bands, limbs spreading wide and level in tiers, the outer twigs
    // arching down; blossom in dense pale-pink clouds held in layers, with deeper pink at the cluster hearts. Petals drift.
    cherry(g, R) {
      const V = (x, y, z) => new T.Vector3(x, y, z), cols = [0xF9C9DA, 0xF4B3CB, 0xFBDDE7, 0xEE9DBB];
      const tips = B.grow(g, R, {
        bark: 0x3E2620, seg: .5, gnarl: .35, trop: V(0, .05, 0).normalize(), tropK: .08, sag: .5, minR: .025, taper: .5, radK: .78, depth: 4,
        trunk: R => ({ h: 1.3, r: .3, lean: (R() - .5) * .4 }),
        scaffold: R => Array.from({ length: 5 }, (_, i) => { const a = i / 5 * 6.283 + R() * .5; return { at: .8 + R() * .2, d: V(Math.cos(a), .55 + R() * .35, Math.sin(a)).normalize(), len: 1.8 + R() * .6, r: .62 }; }),
        kids: d => 2 + (R() < .5 ? 1 : 0), angle: d => .5 + R() * .4, lenK: d => .66, side: d => d < 3 ? 1 : 0,
      });
      tips.forEach((t, i) => { const b = at(blob(.42 + R() * .14, cols[i % cols.length]), t.p.x, t.p.y + .05, t.p.z); b.scale.y = .7; g.add(b); });
      // the deeper pink of the flower hearts, and petals on the air
      const pg = new T.Group(); pg.userData.petals = true; const top = Math.max(...tips.map(t => t.p.y));
      for (let i = 0; i < 18; i++) { const p = at(mesh(new T.PlaneGeometry(.12, .09), 0xF7B6CF, { side: T.DoubleSide }), (R() - .5) * 4, R() * top, (R() - .5) * 4); p.userData.v = .25 + R() * .3; p.userData.top = top; pg.add(p); }
      g.add(pg); return top + .5;
    },

    // JACARANDA: a tall, slightly leaning trunk that forks into long, sinuous, open limbs, and a broad, flat, airy canopy
    // of fern-like foliage, lavender bell-flower clusters hanging from it, and a few fallen flowers on the ground
    jacaranda(g, R) {
      const V = (x, y, z) => new T.Vector3(x, y, z);
      const tips = B.grow(g, R, {
        bark: 0x4E3A30, seg: .55, gnarl: .4, trop: V(0, 1, 0), tropK: .04, sag: .08, minR: .028, taper: .5, radK: .76, depth: 4,
        trunk: R => ({ h: 2.4, r: .26, lean: .35 }),
        scaffold: R => Array.from({ length: 3 }, (_, i) => { const a = i / 3 * 6.283 + R() * .6; return { at: 1, d: V(Math.cos(a) * .7, 1, Math.sin(a) * .7).normalize(), len: 2.2 + R() * .5, r: .7 }; }),
        kids: d => 2, angle: d => .7 + R() * .3, lenK: d => .6, side: d => 0,
      });
      const top = Math.max(...tips.map(t => t.p.y));
      tips.forEach((t, i) => {
        const y = top - .35 + (t.p.y - top) * .25;                                                 // they level off into one flat-topped layer
        const f = at(blob(.6, [0x8E6FD8, 0xA48AE8, 0x7A5BC8][i % 3]), t.p.x * 1.15, y, t.p.z * 1.15); f.scale.y = .42; g.add(f);
        const fern = at(blob(.38, 0x5C8A3E), t.p.x * 1.15 + (R() - .5) * .4, y - .15, t.p.z * 1.15 + (R() - .5) * .4); fern.scale.y = .35; g.add(fern);
        for (let k = 0; k < 2; k++) { const bl = at(mesh(new T.ConeGeometry(.05, .14, 8, 1, true), 0xA48AE8, { side: T.DoubleSide }), t.p.x * 1.15 + (R() - .5) * .8, y - .3 - R() * .2, t.p.z * 1.15 + (R() - .5) * .8); bl.rotation.x = Math.PI; g.add(bl); }
      });
      for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = 1 + R() * 2.4, bl = at(mesh(new T.CircleGeometry(.05, 8), 0x9D82E2, { side: T.DoubleSide }), Math.cos(a) * d, .02, Math.sin(a) * d); bl.rotation.x = -Math.PI / 2; g.add(bl); }   // a purple carpet
      return top + .4;
    },

    // MAGNOLIA (saucer magnolia in bloom): a multi-stemmed small tree with smooth grey bark and upright, candelabra-like branches;
    // every tip holds one big goblet flower: thick waxy petals, white flushed rose-purple at the base, half-open cups and open stars.
    magnolia(g, R) {
      const V = (x, y, z) => new T.Vector3(x, y, z);
      const tips = B.grow(g, R, {
        bark: 0x6F6C68, seg: .5, gnarl: .25, inner: true, trop: V(0, 1, 0), tropK: .12, sag: .02, minR: .028, taper: .55, radK: .76, depth: 4,
        trunk: R => ({ h: .7, r: .26, lean: 0 }),
        scaffold: R => Array.from({ length: 4 }, (_, i) => { const a = i / 4 * 6.283 + R() * .5; return { at: 1, d: V(Math.cos(a) * .45, 1, Math.sin(a) * .45).normalize(), len: 1.7 + R() * .4, r: .8 }; }),
        kids: d => 2, angle: d => .42 + R() * .25, lenK: d => .66, side: d => d < 3 ? 1 : 0,
      });
      tips.forEach((t, i) => {
        g.add(B.magFlower(R, t.p, t.d, .42 + R() * .14, R() < .45));
        if (R() < .35) { const lf = at(blob(.24, 0x3C6E32), t.p.x + (R() - .5) * .3, t.p.y - .2, t.p.z + (R() - .5) * .3); lf.scale.y = .6; g.add(lf); }   // the first leaves just breaking
      });
      // fallen petals under it
      for (let i = 0; i < 16; i++) { const a = R() * 6.283, d = .6 + R() * 1.8, p = at(mesh(new T.SphereGeometry(.09, 10, 6), 0xF4DDE6), Math.cos(a) * d, .02, Math.sin(a) * d); p.scale.set(.6, .12, 1); p.rotation.y = R() * 6; g.add(p); }
      return Math.max(...tips.map(t => t.p.y)) + .5;
    },
    // one magnolia flower: nine thick, cupped, spoon-shaped tepals in three whorls, rose at the base fading to white
    magFlower(R, p, d, s, open) {
      const fl = new T.Group(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().lerp(new T.Vector3(0, 1, 0), .6).normalize());
      if (!B._tepal) {
        const gg = new T.SphereGeometry(1, 20, 14, 0, Math.PI), P = gg.attributes.position, cols = [], base = new T.Color(0xB0457A), mid = new T.Color(0xE7A5C3), tip = new T.Color(0xFFF8FB), c = new T.Color();
        for (let i = 0; i < P.count; i++) {
          let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const u = (y + 1) / 2;                  // 0 base, 1 tip
          const w = Math.sin(Math.pow(u, .75) * Math.PI) * .55 + .05;                                // spoon: narrow at the base, broad, rounded tip
          P.setXYZ(i, x * w, u * 1.0, z * .32 - Math.pow(u, 1.5) * .12);                            // cupped, curling slightly out at the tip
          c.copy(base).lerp(mid, Math.min(1, u * 2.2)); if (u > .45) c.lerp(tip, (u - .45) / .55); cols.push(c.r, c.g, c.b);
        }
        gg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals(); B._tepal = gg;
        B._tepalM = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .45, clearcoat: .35, clearcoatRoughness: .3, side: T.DoubleSide });
      }
      [[3, .25, 1], [3, open ? .85 : .5, .95], [3, open ? 1.25 : .75, .85]].forEach(([n, tilt, k], w) => {
        for (let i = 0; i < n; i++) { const pv = new T.Group(), m = new T.Mesh(B._tepal, B._tepalM); m.scale.setScalar(s * k); m.rotation.x = -tilt; pv.add(m); pv.rotation.y = i / n * 6.283 + w * 1.05; fl.add(pv); }
      });
      const cen = new T.Mesh(new T.CylinderGeometry(s * .08, s * .1, s * .5, 10), M(0xE8D27A)); cen.position.y = s * .25; fl.add(cen);
      const stem = new T.Mesh(new T.CylinderGeometry(s * .06, s * .08, s * .5, 8), M(0x6B6046)); stem.position.y = -s * .2; fl.add(stem);
      fl.position.copy(p); fl.quaternion.copy(q); return fl;
    },
    ginkgo(g, R) { g.add(cyl(.16, .3, 3.4, 0x6E5338)); crown(g, [0xE9B934, 0xF0C64A, 0xD39E22], 7, 0, 3.7, 0, .8, .8, R); crown(g, [0xF0C64A, 0xE3AE2E], 4, 0, 2.6, 0, 1, .65, R); return 5.4; },
    birch(g, R) {
      const bm = { map: birchTex(), bumpMap: birchTex(), bumpScale: .015, roughness: .8, clearcoat: 0 };
      const tg = new T.CylinderGeometry(.1, .21, 4.6, 28, 6); tg.translate(0, 2.3, 0); const t = new T.Mesh(tg, M(0xE6E1D6, bm)); g.add(t);
      // a few slender limbs angling up, each ending in a loose cluster of light leaves
      [[2.1, .85, 0], [2.6, -.85, 1.4], [3.1, .8, 2.6], [3.6, -.7, 4]].forEach(([y, a, ry], i) => {
        const b = branch(g, 0, y, 1.15, a, ry, 0xE0DCD0, .05);
        const dx = -Math.sin(a) * 1.1, dy = Math.cos(a) * 1.1;
        crown(g, [0x9CCF62, 0xA6D96A, 0x86BE52], 3, dx * Math.cos(ry), y + dy + .2, -dx * Math.sin(ry), .35, .4, R);
      });
      crown(g, [0x9CCF62, 0xA6D96A, 0x86BE52], 6, 0, 4.6, 0, .55, .5, R); return 5.4;
    },
    willow(g, R) {
      g.add(cyl(.24, .44, 2.6, 0x6B5A3A)); branch(g, 0, 2.2, 1, .8, 0, 0x6B5A3A, .12); branch(g, 0, 2.3, 1, -.8, 2, 0x6B5A3A, .12);
      crown(g, [0x8FC25A, 0x7FB04E, 0x9ECC66], 9, 0, 3.35, 0, 1.05, .55, R);
      // long strands arch out from the crown and hang, each strung with small narrow leaves
      const ns = 30, per = 16, im = new T.InstancedMesh(tex().leafGeo, leafMat(), ns * per), m4 = new T.Matrix4(), q = new T.Quaternion(), cc = new T.Color(), X = new T.Vector3(1, 0, 0), tan = new T.Vector3();
      let k = 0; const twig = [];
      for (let i = 0; i < ns; i++) {
        const a = i / ns * Math.PI * 2 + R() * .2, d0 = .5 + R() * .4, d1 = 1.35 + R() * .35, l = 1.7 + R() * 1.0;
        const c = new T.CatmullRomCurve3([new T.Vector3(Math.cos(a) * d0, 3.45, Math.sin(a) * d0), new T.Vector3(Math.cos(a) * d1, 3.3, Math.sin(a) * d1), new T.Vector3(Math.cos(a) * (d1 + .1), 3.3 - l * .5, Math.sin(a) * (d1 + .1)), new T.Vector3(Math.cos(a) * (d1 + .12), 3.3 - l, Math.sin(a) * (d1 + .12))]);
        twig.push(new T.TubeGeometry(c, 16, .012, 5));
        for (let j = 0; j < per; j++) {
          const u = .15 + .85 * j / per, p = c.getPointAt(u); c.getTangentAt(u, tan);
          const out = new T.Vector3(Math.cos(a + (j % 2 ? .9 : -.9)), -1.6, Math.sin(a + (j % 2 ? .9 : -.9))).normalize();
          q.setFromUnitVectors(X, out); m4.compose(p, q, new T.Vector3(.2, .2, .07)); im.setMatrixAt(k, m4); cc.set(j % 3 ? 0x9CCB62 : 0x86B84E).multiplyScalar(.85 + R() * .3); im.setColorAt(k++, cc);
        }
      }
      twig.forEach(tg => g.add(new T.Mesh(tg, M(0x7E8F48))));
      g.add(im); return 4.2;
    },
    palm(g, R) {
      // a slender trunk that leans and curves, ringed with old leaf scars, swelling a little at the foot
      const V = (x, y, z) => new T.Vector3(x, y, z), H = 4.7, Y = V(0, 1, 0);
      const tc = new T.CatmullRomCurve3([V(0, 0, 0), V(.1, 1.3, 0), V(.45, 2.8, .05), V(1.0, H, .1)]);
      const NS = 22;
      for (let i = 0; i < NS; i++) {
        const u0 = i / NS, u1 = (i + 1) / NS, p0 = tc.getPointAt(u0), p1 = tc.getPointAt(u1), d = p1.clone().sub(p0), L = d.length();
        const r = u => .17 - u * .06 + .12 * Math.exp(-u * 14);
        const sg = new T.CylinderGeometry(r(u1) * .96, r(u0) * 1.07, L * 1.04, 22, 1); sg.translate(0, L / 2, 0);
        const m = mesh(sg, i % 2 ? 0x8E6E4C : 0x84653F, { bark: 1 }); m.position.copy(p0); m.quaternion.setFromUnitVectors(Y, d.normalize()); g.add(m);
      }
      const top = tc.getPointAt(1);
      const shaft = at(mesh(new T.SphereGeometry(.2, 20, 14), 0x6F7E3A), top.x, top.y + .02, top.z); shaft.scale.y = 1.3; g.add(shaft);
      // coconuts, tucked under the crown
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + .4, c = mesh(new T.SphereGeometry(.26 + R() * .03, 22, 16), i % 3 ? 0x4A2E16 : 0x6E6A22, { roughness: .55, clearcoat: .25 }); c.scale.set(.95, 1.08, .95); g.add(at(c, top.x + Math.cos(a) * .38, top.y - .32 - (i % 2) * .16, top.z + Math.sin(a) * .38)); }
      // fronds: each a long arching midrib, strung on both sides with narrow leaflets that hang a little
      const NF = 12, PER = 30, im = new T.InstancedMesh(tex().leafGeo, leafMat(), NF * PER * 2), m4 = new T.Matrix4(), cc = new T.Color(), tan = new T.Vector3(), sd = new T.Vector3(), xo = new T.Vector3(), yo = new T.Vector3(), sc = new T.Vector3(), q = new T.Quaternion();
      let k = 0;
      for (let f = 0; f < NF; f++) {
        const a = f / NF * Math.PI * 2 + R() * .25, e = [.75, .3, -.1][f % 3] + R() * .15, L = 2.1 + R() * .6, ca = Math.cos(a), sa = Math.sin(a);
        const pts = []; for (let j = 0; j <= 6; j++) { const t = j / 6, hr = t * L * Math.cos(e), vy = t * L * Math.sin(e) - t * t * L * .75; pts.push(V(top.x + ca * (hr + .1), top.y + .12 + vy, top.z + sa * (hr + .1))); }
        const c = new T.CatmullRomCurve3(pts); g.add(new T.Mesh(new T.TubeGeometry(c, 24, .022, 6), M(0x7C8F3E)));
        for (let j = 0; j < PER; j++) {
          const t = .06 + .94 * j / PER, p = c.getPointAt(t); c.getTangentAt(t, tan);
          const len = .16 + .52 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1 - t * .35);
          sd.crossVectors(tan, Y).normalize();
          [-1, 1].forEach(sgn => {
            xo.copy(sd).multiplyScalar(sgn).addScaledVector(tan, .45).add(V(0, -.45 - t * .3, 0)).normalize();   // out to the side, a little forward, hanging
            const z = tan.clone().sub(xo.clone().multiplyScalar(tan.dot(xo))).normalize(); yo.crossVectors(z, xo);
            m4.makeBasis(xo, yo, z); q.setFromRotationMatrix(m4); sc.set(len, len, len * .2);
            m4.compose(p, q, sc); im.setMatrixAt(k, m4); cc.set((j + f) % 3 ? 0x4E9E3E : 0x5FB04A).multiplyScalar(.82 + R() * .3 - t * .12); im.setColorAt(k++, cc);
          });
        }
      }
      g.add(im); return H + .8;
    },
    cactus(g, R) {
      const col = 0x2F6B3E;
      g.add(ribbed(.36, 2.75, col)); spines(g, .36, 2.75, 0, 0, 12, 140, R);
      [[-1, 1.0, .95], [1, 1.45, .75]].forEach(([s, y, h]) => {
        // the arm leaves the trunk, turns up in a smooth elbow, and rises
        const curve = new T.CatmullRomCurve3([new T.Vector3(s * .2, y, 0), new T.Vector3(s * .55, y - .02, 0), new T.Vector3(s * .74, y + .18, 0), new T.Vector3(s * .76, y + .4, 0)]);
        g.add(mesh(new T.TubeGeometry(curve, 24, .2, 24), col, { roughness: .6, clearcoat: .4 }));
        const up = at(ribbed(.2, h, col, 10), s * .76, y + .3, 0); g.add(up); spines(g, .2, h, s * .76, y + .3, 10, 40, R);
      });
      [[0, 0], [.14, .6], [-.13, -.7]].forEach(([dx, dz], i) => g.add(at(blob(.09 + (i ? 0 : .03), i ? 0xFFF3D6 : 0xF7F0DA), dx, 3.1, dz * .1)));
      return 3.3;
    },
    succulent(g, R) {
      // an echeveria: plump, waxy leaves spiralling out from the centre, the inner ones smaller and more upright
      const n = 38, im = new T.InstancedMesh(fleshGeo(), new T.MeshPhysicalMaterial({ color: 0x7FB59A, vertexColors: true, roughness: .55, clearcoat: .25, clearcoatRoughness: .4 }), n), m4 = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), cc = new T.Color();
      for (let i = 0; i < n; i++) {
        const f = 1 - i / n, a = i * 2.39996, len = .22 + .5 * Math.pow(f, .8), tilt = .28 + (1 - f) * 1.0;
        e.set(0, -a, tilt, 'YXZ'); q.setFromEuler(e);
        m4.compose(new T.Vector3(Math.cos(a) * .03, .04 + (1 - f) * .14, Math.sin(a) * .03), q, new T.Vector3(len, len * 1.1, len * 1.05)); im.setMatrixAt(i, m4);
        cc.setScalar(.82 + f * .12 + R() * .1); im.setColorAt(i, cc);
      }
      const sh = mesh(new T.SphereGeometry(.75, 8, 6), 0); sh.visible = false; sh.position.y = .3; g.add(sh);
      g.add(im); g.scale.setScalar(1.5); return 1.2;
    },
    bamboo(g, R) {
      const leafM = leafMat(), lg = tex().leafGeo;
      for (let i = 0; i < 7; i++) {
        const x = (R() - .5) * 1, z = (R() - .5) * 1, h = 3.4 + R() * 1.9, st = new T.Group(), lean = (R() - .5) * .08; st.position.set(x, 0, z); st.rotation.z = lean; st.rotation.x = (R() - .5) * .06;
        const r = .07 + R() * .02, cs = [0x86B84E, 0x7FB04A, 0x93BF57];
        // segments, each a little narrower, with a swollen ring at every node
        let y = 0, k = 0; while (y < h) { const sl = .55 + k * .04, top = Math.min(h, y + sl); st.add(at(cyl(r * (1 - top / h * .25), r * (1 - y / h * .25), top - y, cs[k % 3]), 0, y, 0)); st.add(at(mesh(new T.TorusGeometry(r * (1 - top / h * .25) * 1.02, .014, 8, 24), 0x6E9A3C), 0, top, 0).rotateX(Math.PI / 2)); y = top; k++; }
        // leaf sprays near the top: long, narrow, drooping
        const nl = 22, im = new T.InstancedMesh(lg, leafM, nl), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), cc = new T.Color(0x86B84E);
        for (let l = 0; l < nl; l++) { const yy = h * (.55 + R() * .45), a = R() * 6.3; e.set(0, -a, -.35 - R() * .6, 'YXZ'); q.setFromEuler(e); m4.compose(new T.Vector3(Math.cos(a) * .06, yy, Math.sin(a) * .06), q, new T.Vector3(.55 + R() * .2, .4, .16)); im.setMatrixAt(l, m4); im.setColorAt(l, cc.clone().multiplyScalar(.8 + R() * .4)); }
        st.add(im); g.add(st);
      }
      return 5.2;
    },
    bonsai(g, R) {
      const c = 0x5A3E2B; let p = g; [[.0, .45, .3], [.5, .4, -.45], [-.6, .35, .3]].forEach(([ang, len, nx], i) => { const s = cyl(.12 - i * .025, .16 - i * .02, len * 2.2, c, 6); s.rotation.z = ang; const w = new T.Group(); w.position.y = i ? len * 2 : 0; w.add(s); p.add(w); p = w; });
      [[.0, 2.2, 0, 1.1], [.9, 1.6, .2, .8], [-.7, 1.3, -.2, .75]].forEach(([x, y, z, r]) => { const pad = at(blob(r, 0x2F7A3B), x, y, z); pad.scale.y = .42; g.add(pad); });
      return 2.6;
    },
    baobab(g, R) {
      // a baobab: a vast swollen bottle of a trunk in smooth grey-pink bark with long vertical folds, a flat top
      // that splits into short thick limbs, which fork and spread like roots in the sky, each tipped with small leaf clusters
      const prof = [[.001, 0], [1.18, 0], [1.2, .2], [1.16, .6], [1.22, 1.3], [1.18, 2.0], [1.06, 2.6], [.9, 3.05], [.78, 3.3], [.7, 3.42], [.001, 3.46]].map(([x, y]) => new T.Vector2(x, y));
      const tg = new T.LatheGeometry(prof, 72), P = tg.attributes.position;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x); const k = 1 + Math.sin(a * 11 + Math.sin(y * 1.3) * .6) * .035 + Math.sin(a * 3 + 1) * .05 * (1 - y / 3.5); P.setX(i, x * k); P.setZ(i, z * k); }
      tg.computeVertexNormals(); g.add(new T.Mesh(tg, M(0x6B5A50, { bark: true, roughness: .9 })));
      const limb = (from, to, r0, r1) => { const mid = from.clone().lerp(to, .5).add(new T.Vector3(0, .15, 0)); const c = new T.CatmullRomCurve3([from, mid, to]); const tb = new T.TubeGeometry(c, 16, 1, 14), Q = tb.attributes.position; const n = Q.count / 15;
        // taper along its length: TubeGeometry uses a single radius, so scale each ring toward its centre line
        for (let s2 = 0; s2 <= 16; s2++) { const u = s2 / 16, ctr = c.getPointAt(u), rr2 = r0 + (r1 - r0) * u; for (let k = 0; k < 15; k++) { const id = s2 * 15 + k; if (id >= Q.count) continue; const v = new T.Vector3().fromBufferAttribute(Q, id).sub(ctr).multiplyScalar(rr2).add(ctr); Q.setXYZ(id, v.x, v.y, v.z); } }
        tb.computeVertexNormals(); g.add(new T.Mesh(tb, M(0x65554B, { bark: true, roughness: .9 }))); };
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2 + R() * .3, base = new T.Vector3(Math.cos(a) * .35, 3.35, Math.sin(a) * .35), l = .9 + R() * .5;
        const tip = new T.Vector3(Math.cos(a) * (.35 + l), 3.35 + .45 + R() * .5, Math.sin(a) * (.35 + l)); limb(base, tip, .22, .12);
        for (let k = 0; k < 2; k++) { const b = a + (k ? .45 : -.45) + (R() - .5) * .2, t2 = tip.clone().add(new T.Vector3(Math.cos(b) * (.45 + R() * .3), .35 + R() * .3, Math.sin(b) * (.45 + R() * .3))); limb(tip, t2, .11, .05);
          g.add(at(blob(.32 + R() * .1, [0x6E9F45, 0x7FAF52, 0x5E8F3B][k + i % 2]), t2.x, t2.y + .14, t2.z)); }
      }
      return 5.2;
    },
    joshua(g, R) {
      const bark = 0x7A6650, spikes = [0x7FA35A, 0x6E9550, 0x8DB066];
      const tuft = (p, y) => { for (let i = 0; i < 14; i++) { const c = cone(.05, .5, spikes[i % 3], 4); c.position.y = y; c.rotation.set((R() - .5) * 2.6, R() * 6.3, (R() - .5) * 2.6); p.add(c); } };
      const trunk = cyl(.17, .26, 1.7, bark, 7); trunk.rotation.z = .08; g.add(trunk);
      [[.75, .3, 1.5, 1.1], [-.8, 2.1, 1.6, 1], [.55, 4.2, 1.35, .95], [-.45, 1.1, 1.25, .8]].forEach(([ang, rot, y, len]) => {
        const arm = branch(g, 0, y, len, ang, rot, bark, .1);
        const up = new T.Group(); up.position.set(0, y, 0); up.rotation.y = rot;
        const tipX = -Math.sin(ang) * len, tipY = Math.cos(ang) * len;
        const el = cyl(.07, .09, .6, bark, 6); el.position.set(tipX, tipY, 0); up.add(el); tuft(up, tipY + .7); up.children.slice(1).forEach(c => { c.position.x += tipX; });
        g.add(up);
      });
      tuft(g, 1.95); return 3.3;
    },
    sunflower(g, R) {
      const st = 0x4E8F3A; g.add(cyl(.06, .09, 2.6, st, 6));
      [[.7, 0], [1.3, 2.2], [1.9, 4.1]].forEach(([y, a]) => { const lf = mesh(new T.SphereGeometry(.42, 7, 4), 0x5DA544); lf.scale.set(1.5, .12, .8); lf.position.set(.55, 0, 0); lf.rotation.z = -.3; const p2 = new T.Group(); p2.position.y = y; p2.rotation.y = a; p2.add(lf); g.add(p2); });
      const head = new T.Group(); head.position.set(0, 2.75, .1); head.rotation.x = -.35; head.scale.setScalar(1.7); g.add(head);
      const disk = mesh(new T.CylinderGeometry(.34, .36, .12, 16), 0x5A3A1A); disk.rotation.x = Math.PI / 2; head.add(disk);
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, pt = mesh(new T.SphereGeometry(.2, 6, 3), i % 2 ? 0xF5C518 : 0xF2B90F); pt.scale.set(1.1, .32, .1); pt.position.set(Math.cos(a) * .5, Math.sin(a) * .5, 0); pt.rotation.z = a; head.add(pt); }
      return 3.6;
    },
    flytrap(g, R) {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + R() * .3, arm = new T.Group(); arm.rotation.y = a; g.add(arm);
        const stalk = mesh(new T.BoxGeometry(.5, .03, .1), 0x6DBE45); stalk.position.set(.25, .1, 0); stalk.rotation.z = .35; arm.add(stalk);
        const trap = new T.Group(); trap.position.set(.58, .26, 0); trap.rotation.z = .5; arm.add(trap);
        [-1, 1].forEach(sd => {
          const lobe = new T.Group(); lobe.rotation.x = sd * .55; trap.add(lobe);
          const shell = mesh(new T.SphereGeometry(.2, 10, 5, 0, Math.PI), 0x6DBE45, { side: T.DoubleSide }); shell.scale.set(1, .5, 1); shell.rotation.x = sd > 0 ? 0 : Math.PI; lobe.add(shell);
          const inner = mesh(new T.CircleGeometry(.19, 10, 0, Math.PI), 0xC62E3A, { side: T.DoubleSide }); inner.rotation.x = sd > 0 ? 0 : Math.PI; lobe.add(inner);
          for (let k = 0; k < 7; k++) { const t2 = k / 6 * Math.PI, th = cone(.012, .12, 0xB8E07A, 3); th.position.set(Math.cos(t2) * .2, sd * Math.sin(t2) * .2 * .5, 0); th.rotation.z = t2 - Math.PI / 2; th.rotation.x = sd > 0 ? 0 : Math.PI; lobe.add(th); }
        });
      }
      g.scale.setScalar(1.9); return 1.1;
    },
    olive(g, R) {
      const bark = 0x7D6A55, V = (x, y, z) => new T.Vector3(x, y, z);
      // a gnarled, twisting trunk that splits low into three leaning limbs
      limb(g, V(0, 0, 0), V(.18, 1.3, .05), .4, .26, bark);
      [[V(-1.1, 2.4, .3), .22], [V(1.2, 2.5, -.2), .2], [V(.2, 2.7, -1), .18], [V(.1, 2.8, .9), .16]].forEach(([e, r]) => limb(g, V(.18, 1.2, .05), e, r, .06, bark));
      crown(g, [0x8CA578, 0x7A9266, 0x9DB38A], 10, 0, 2.6, 0, 1.4, .7, R); return 3.6;
    },
    cypress(g, R) {
      g.add(cyl(.1, .16, .8, 0x5E4632));
      for (let i = 0; i < 7; i++) { const b2 = at(blob(.62 - Math.abs(i - 2.5) * .07, i % 2 ? 0x2F5E3A : 0x356B41), (R() - .5) * .12, 1 + i * .62, (R() - .5) * .12); b2.scale.set(.85, 1.5, .85); g.add(b2); }
      g.add(at(cone(.3, .7, 0x2F5E3A), 0, 5.2, 0)); return 5.9;
    },
    // fruit trees: a broad crown, then fruit set into its surface, mostly round the sides and underneath where it hangs
    fruitTree(g, R, cols, trunk, fruit, n, fr, o = {}) {
      const h = B.shaped(g, R, o.form || 'globe', cols, trunk), CL = g.userData.clumps;
      const mat = Object.assign({ roughness: .35, clearcoat: .8, clearcoatRoughness: .15 }, o.m || {});
      for (let i = 0; i < n; i++) {
        const cl = CL[i % CL.length], a = R() * 6.3, y = -.75 + R() * 1.05, rad = Math.sqrt(1 - y * y), x = cl.p.x + Math.cos(a) * rad * cl.r * .85, z = cl.p.z + Math.sin(a) * rad * cl.r * .85, py = cl.p.y + y * cl.r * .7;
        const f = new T.Group(); f.position.set(x, py, z);
        const ball = mesh(new T.SphereGeometry(fr * (.85 + R() * .3), 28, 20), fruit[i % fruit.length], mat); ball.scale.y = o.tall || .95; f.add(ball);
        if (o.pair) { const b2 = ball.clone(); b2.position.set(fr * 1.6, -fr * .4, 0); f.add(b2); const st = new T.CatmullRomCurve3([new T.Vector3(0, fr, 0), new T.Vector3(fr * .9, fr * 3, 0), new T.Vector3(fr * 1.6, fr * .6, 0)]); f.add(new T.Mesh(new T.TubeGeometry(st, 10, .012, 5), M(0x5E7A2E))); }
        else { const st = at(cyl(.012, .016, fr * .7, 0x5B4126, 6), 0, fr * .8, 0); f.add(st); const lf = new T.Mesh(tex().leafGeo, leafMat({ color: cols[0] })); lf.scale.setScalar(fr * 1.6); lf.position.set(0, fr * 1.3, 0); lf.rotation.set(.4, a, .5); f.add(lf); }
        if (o.blush) { const bl = mesh(new T.SphereGeometry(fr * .7, 18, 12), o.blush, mat); bl.position.set(fr * .38, fr * .1, 0); bl.scale.set(.7, .9, .9); f.add(bl); }
        f.rotation.y = a; g.add(f);
      }
      return h;
    },
    apple(g, R) { return B.fruitTree(g, R, [0x4F9A3A, 0x5CAA45, 0x427F32], 0x6B4A2E, [0xB80C24, 0xA00A20, 0xC8202E, 0x8DB02A], 22, .21, { form: 'goblet' }); },
    blackcherry(g, R) { return B.fruitTree(g, R, [0x3E8A3A, 0x47963F, 0x356F33], 0x4A2E22, [0x4A0A16, 0x5E0B1C, 0x3A0812], 22, .1, { form: 'column', pair: true, m: { roughness: .2, clearcoat: 1, clearcoatRoughness: .05 } }); },
    orange(g, R) { return B.fruitTree(g, R, [0x2F7A34, 0x3A8A3C, 0x276A2E], 0x5E4632, [0xE8650A, 0xEF7410, 0xD95A06], 20, .21, { m: { roughness: .55, clearcoat: .3, bumpMap: tex().bark, bumpScale: .004 } }); },
    peach(g, R) { return B.fruitTree(g, R, [0x5A9E3E, 0x66AD47, 0x4C8C35], 0x6A4A36, [0xF08A56, 0xF29A66], 18, .2, { form: 'goblet-low', blush: 0xD8453A, m: { roughness: .7, clearcoat: .1 } }); },
    banana(g, R) {
      // a soft green pseudostem, huge paddle leaves arching out, and a bunch of bananas with its purple bud hanging below
      const H = 2.5; g.add(cyl(.17, .26, H, 0x5E7A34));
      for (let i = 0; i < 9; i++) {
        const pv = new T.Group(); pv.position.y = H - .05 - (i % 3) * .12; pv.rotation.y = i / 9 * Math.PI * 2 + R() * .3;
        const st = at(cyl(.035, .05, .5, 0x6E8F3A, 8), 0, 0, 0); st.rotation.z = -.9; pv.add(st);
        const lf = new T.Mesh(tex().leafGeo, leafMat({ color: [0x5FA83E, 0x6DB54A, 0x4E9636][i % 3] })); const L = 1.7 + R() * .5; lf.scale.set(L * 1.45, L * .6, L * .5); lf.position.set(.36, .3, 0); lf.rotation.set(.75 + R() * .3, 0, i % 3 === 0 ? .7 : -.05 - R() * .3); pv.add(lf);
        g.add(pv);
      }
      const bunch = new T.Group(); bunch.position.set(.32, H - .35, 0);
      const stalk = new T.CatmullRomCurve3([new T.Vector3(-.2, .3, 0), new T.Vector3(0, 0, 0), new T.Vector3(.05, -.75, 0)]); bunch.add(new T.Mesh(new T.TubeGeometry(stalk, 16, .028, 8), M(0x6E7A3A)));
      for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) {
        const a = k / 7 * Math.PI * 2, y = -.1 - r * .15, c = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(.12, .02, 0), new T.Vector3(.2, .12, 0), new T.Vector3(.22, .24, 0)]);
        const b = new T.Mesh(new T.TubeGeometry(c, 10, .036, 8), M(r < 2 ? 0xC9C83A : 0xA9BE3A, { roughness: .5, clearcoat: .3 })); const pv = new T.Group(); pv.position.y = y; pv.rotation.y = a; pv.add(b); bunch.add(pv);
      }
      const bud = mesh(new T.ConeGeometry(.08, .26, 18), 0x6B2A4A, { roughness: .4, clearcoat: .4 }); bud.rotation.x = Math.PI; bud.position.set(.05, -.85, 0); bunch.add(bud);
      g.add(bunch); return H + 1.6;
    },
    honesty(g, R) {
      const bark = 0x8E6A3E, goldM = { metalness: .45, roughness: .28, clearcoat: .7, clearcoatRoughness: .2, emissive: 0x5a3c00, emissiveIntensity: .35 };
      // the trunk: wide roots that flare into the ground, a gentle S as it rises
      const prof = [[.62, 0], [.48, .08], [.36, .3], [.3, .7], [.27, 1.3], [.25, 1.9], [.22, 2.4], [.18, 2.7]].map(([x, y]) => new T.Vector2(x, y));
      const tr = mesh(new T.LatheGeometry(prof, 48), bark); g.add(tr);
      const P = tr.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + Math.sin(y * 1.4) * .08); } tr.geometry.computeVertexNormals();
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3, rt = new T.CatmullRomCurve3([new T.Vector3(0, .3, 0), new T.Vector3(Math.cos(a) * .45, .1, Math.sin(a) * .45), new T.Vector3(Math.cos(a) * .85, -.02, Math.sin(a) * .85)]); g.add(mesh(new T.TubeGeometry(rt, 16, .07 - i * .004, 16), bark)); }
      // limbs sweeping up and out, each ending in a cloud of gold
      const ends = [];
      [[0, 2.2, 1.15, .9], [1.3, 2.0, 1.05, 1.0], [2.5, 2.35, 1.2, .85], [3.7, 2.1, 1.0, 1.05], [5.0, 2.45, 1.1, .8]].forEach(([a, y, len, up]) => {
        const c = new T.CatmullRomCurve3([new T.Vector3(Math.sin(y * 1.4) * .08, y, 0), new T.Vector3(Math.cos(a) * len * .45, y + up * .45, Math.sin(a) * len * .45), new T.Vector3(Math.cos(a) * len, y + up, Math.sin(a) * len)]);
        g.add(mesh(new T.TubeGeometry(c, 24, .075, 16), bark)); ends.push(c.getPoint(1));
      });
      ends.push(new T.Vector3(0, 3.55, 0));
      const golds = [0xF5C542, 0xFFD966, 0xE8B530, 0xFBD45A];
      ends.forEach((e, k) => { for (let i = 0; i < 5; i++) { const r = .42 + R() * .22, a = R() * 6.3, d = R() * .45, b = blob(r, golds[(i + k) % 4], Object.assign({ leafy: true }, goldM)); b.traverse(m => { if (m.material) m.material = m.material.clone(); }); b.userData.gold = R() * 6.3; g.add(at(b, e.x + Math.cos(a) * d, e.y + (R() - .2) * .4, e.z + Math.sin(a) * d)); } });   // each cloud of gold shimmers on its own beat
      // gold leaves hanging below the crown, and light drifting through it
      for (let i = 0; i < 14; i++) { const e = ends[i % ends.length], lf = mesh(new T.CylinderGeometry(.1, .1, .025, 32), 0xFFD54A, { metalness: .8, roughness: .2, emissive: 0x6b4a00, emissiveIntensity: .4 }); lf.position.set(e.x + (R() - .5) * 1.1, e.y - .55 - R() * .4, e.z + (R() - .5) * 1.1); lf.rotation.set(1.2 + R() * .6, R() * 6, R() * .6); g.add(lf); }
      const sp = new T.Group(); sp.userData.spark = true;
      for (let i = 0; i < 18; i++) sp.add(at(mesh(new T.OctahedronGeometry(.045, 2), 0xFFF3B0, { emissive: 0xFFE680, emissiveIntensity: 1 }), (R() - .5) * 3.6, 1.6 + R() * 3, (R() - .5) * 3.6));
      g.add(sp); return 4.6;
    }
  };
  function sprout(g, sp) {
    const leaf = SP[sp].leaf;
    if (sp === 'cactus') { g.add(ribbed(.11, .36, 0x2F6B3E, 10)); spines(g, .11, .36, 0, 0, 10, 26, rnd(7)); return .4; }   // a baby saguaro: a short ribbed column, already spiny
    if (sp === 'succulent') { for (let i = 0; i < 5; i++) { const l = new T.Group(), c = cone(.06, .26, leaf, 5); c.rotation.z = -1.1; l.add(c); l.rotation.y = i * 1.26; g.add(l); } return .3; }
    const stemC = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(.02, .16, .01), new T.Vector3(-.01, .32, 0), new T.Vector3(0, .44, 0)]);
    g.add(mesh(new T.TubeGeometry(stemC, 24, .022, 12), 0x5DBB4A));
    const c = sp === 'sequoia' || sp === 'pine' || sp === 'fir' ? 0x5DBB4A : leaf;
    [-1, 1].forEach(sd => { const pv = new T.Group(), m = new T.Mesh(tex().leafGeo, leafMat({ color: c })); m.scale.setScalar(.26); m.rotation.set(.55, sd < 0 ? Math.PI : 0, .38); pv.add(m); pv.position.y = .44; g.add(pv); });
    return .62;
  }
  // a plant in flat grey, like a statue waiting for you: its own copies of every material, so nothing shared changes
  function stone(obj) {
    const seen = new Map();
    obj.traverse(m => {
      if (m.material) { if (!seen.has(m.material)) { const c = m.material.clone(), l = c.color.r * .3 + c.color.g * .55 + c.color.b * .15, g = .05 + l * .3; c.color.setRGB(g, g, g * 1.08); if (c.emissive) c.emissive.setRGB(0, 0, 0); c.map = null; c.metalness = 0; c.needsUpdate = true; seen.set(m.material, c); } m.material = seen.get(m.material); }
      if (m.instanceColor) { const A = m.instanceColor.array; for (let i = 0; i < A.length; i += 3) { const l = A[i] * .3 + A[i + 1] * .55 + A[i + 2] * .15; A[i] = A[i + 1] = A[i + 2] = .5 + l * .5; } m.instanceColor.needsUpdate = true; }
      if (m.userData.spark) m.visible = false;
      if (m.userData.gold != null) m.userData.gold = null;
    });
    return obj;
  }
  // a sapling: a slim young stem with its first few leaves, the species' colour, not a shrunken adult tree
  const SAPLING = new Set(['oak', 'maple', 'cherry', 'jacaranda', 'ginkgo', 'birch', 'willow', 'bonsai', 'baobab', 'olive', 'cypress', 'magnolia', 'apple', 'blackcherry', 'orange', 'peach', 'honesty', 'sequoia', 'pine', 'fir']);
  function sapling(g, sp, R, k) {
    const H = 1.2 + k * .9, bark = sp === 'birch' ? 0xE6E1D6 : sp === 'sequoia' ? 0x8A4B2E : 0x6E5236, V = (x, y, z) => new T.Vector3(x, y, z);
    if (sp === 'sequoia' || sp === 'pine' || sp === 'fir' || sp === 'cypress') {
      limb(g, V(0, 0, 0), V(0, H, 0), .07, .02, bark);
      const c = sp === 'cypress' ? 0x356B41 : sp === 'sequoia' ? 0x3E6B3A : 0x2F5E3A, tiers = 3 + Math.round(k * 2);
      for (let i = 0; i < tiers; i++) { const f = i / tiers; g.add(at(cone((.42 - f * .3) * (sp === 'cypress' ? .55 : 1), .5, c), 0, .35 + f * (H - .3), 0)); }
      return H + .3;
    }
    const leafC = sp === 'honesty' ? [0xF5C542, 0xE8B530] : [SP[sp].leaf, new T.Color(SP[sp].leaf).multiplyScalar(.85).getHex()];
    const top = V((R() - .5) * .15, H, (R() - .5) * .15); limb(g, V(0, 0, 0), top, .06, .025, bark);
    const tw = 2 + Math.round(k * 2);
    for (let i = 0; i < tw; i++) {
      const a = i * 2.4 + R(), y = H * (.45 + i / tw * .45), e = V(Math.cos(a) * (.3 + k * .2), y + .22, Math.sin(a) * (.3 + k * .2));
      limb(g, V(0, y, 0), e, .025, .01, bark); g.add(at(blob(.17 + k * .06, leafC[i % 2], { leafy: true }), e.x, e.y + .04, e.z));
    }
    g.add(at(blob(.22 + k * .08, leafC[0], { leafy: true }), top.x, top.y + .08, top.z));
    return H + .35;
  }
  // one plant at a growth between 0 (just sprouted) and 1 (full size)
  function plant(sp, gr, seed = 7) {
    const g = new T.Group(), inner = new T.Group(); g.add(inner);
    let h;
    if (gr < .1) { h = sprout(inner, sp); inner.scale.setScalar(2.4); h *= 2.4; }
    else if (gr < .3 && SAPLING.has(sp)) { h = sapling(inner, sp, rnd(seed * 31 + 5), (gr - .1) / .2); }
    else { h = (B[sp] || B.oak)(inner, rnd(seed * 97 + 13)); const s = .22 + .78 * Math.min(1, (gr - .1) / .9); inner.scale.multiplyScalar(s); h *= s; }
    g.userData = { sp, h, sway: seed * .7 };
    return g;
  }

  // a soft sky-and-ground light box, for gentle reflections and the clearcoat's sheen
  function envFor(renderer) {
    const env = new T.Scene(), sky = new T.SphereGeometry(10, 32, 16), cols = [], pos = sky.attributes.position, c = new T.Color(), lo = new T.Color(0x3E5E34), hi = new T.Color(0xEAF4FF);
    for (let i = 0; i < pos.count; i++) { c.copy(lo).lerp(hi, (pos.getY(i) / 10 + 1) / 2); cols.push(c.r, c.g, c.b); }
    sky.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); env.add(new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const sun = new T.Mesh(new T.PlaneGeometry(6, 4), new T.MeshBasicMaterial({ color: 0xFFF6E0, side: T.DoubleSide })); sun.position.set(3, 6, 4); sun.lookAt(0, 0, 0); env.add(sun);
    return new T.PMREMGenerator(renderer).fromScene(env, .02).texture;
  }

  /* ---------- icons for the picker: each species rendered once ---------- */
  const icons = {};
  async function iconsFor(list) {
    await three(); T = T || THREE;
    const miss = list.filter(s => !icons[s]); if (!miss.length) return icons;
    const cv = document.createElement('canvas'); cv.width = cv.height = 200;
    const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setClearColor(0, 0);
    const sc = new T.Scene(); sc.environment = envFor(r); sc.add(new T.HemisphereLight(0xEAF4FF, 0x40503A, 1)); const d = new T.DirectionalLight(0xFFF1D6, .9); d.position.set(3, 6, 4); sc.add(d);
    const cam = new T.PerspectiveCamera(30, 1, .1, 100);
    miss.forEach(s => {
      const p = plant(s, 1, 3); sc.add(p);
      const bx = new T.Box3().setFromObject(p), sz = bx.getSize(new T.Vector3()), ctr = bx.getCenter(new T.Vector3()), h = Math.max(sz.y, sz.x * .95, sz.z * .95), dist = h * 2.1 + 1.2;
      cam.position.set(ctr.x + dist * .55, ctr.y + h * .14, ctr.z + dist * .85); cam.lookAt(ctr.x, ctr.y, ctr.z);
      r.render(sc, cam); icons[s] = cv.toDataURL('image/png'); sc.remove(p);
    });
    r.dispose(); return icons;
  }

  /* ---------- small things: a toast, and XP that flies to the garden ---------- */
  function toast(html) {
    const t = document.createElement('div'); t.className = 'zg-toast'; t.innerHTML = html; scr.appendChild(t);
    requestAnimationFrame(() => t.classList.add('on'));
    setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 400); }, 2600);
  }
  const rectIn = el => { const r = el.getBoundingClientRect(), s = scr.getBoundingClientRect(), k = s.width / scr.offsetWidth || 1; return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }; };
  function flyLeaf(from, sp) {
    const to = scr.querySelector('[data-zg-open]'); if (!to || !to.offsetParent || !from || reduce) return;
    const a = rectIn(from), b = rectIn(to), d = document.createElement('span'); d.className = 'zg-leaf';
    d.style.background = '#' + SP[sp].leaf.toString(16).padStart(6, '0'); scr.appendChild(d);
    const x0 = a.x + a.w / 2, y0 = a.y + Math.min(a.h / 2, 60), x1 = b.x + b.w / 2, y1 = b.y + b.h / 2;
    d.animate([{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 - 30}px) scale(1)`, opacity: 1, offset: .2 }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 60}px) scale(.9)`, opacity: 1, offset: .6 }, { transform: `translate(${x1}px,${y1}px) scale(.3)`, opacity: .6 }],
      { duration: 1400, delay: 250, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' }).finished.then(() => { d.remove(); to.classList.remove('gain'); void to.offsetWidth; to.classList.add('gain'); }, () => d.remove());
  }

  /* ---------- XP for each plant: the same curve as the first, no fanfare ---------- */
  function careAdd(j, pts, from) {
    const c = commits()[j]; if (!c || j < 1) return;
    const before = careLv(c), sp = plantOf(c, j); care(c).pts += pts; if (from) flyLeaf(from, sp);
    const after = careLv(c); if (STAGE(after) !== STAGE(before)) setTimeout(() => toast(`<b>${esc(SP[sp].name)}</b> is now a ${STAGE(after).toLowerCase()}`), 1700);
    if (view) view.refresh(); hero.sync && hero.sync();
  }
  // a goal hit (a week, a month, a deadline) is a bonus for that plant
  scr.__plantXP = (j, n, from) => { if (n >= 60) careAdd(j, 25, from); };
  // every check-in on the plant's own commitment
  scr.addEventListener('path:log', e => {
    const { d, j, a } = e.detail || {}; const c = commits()[j]; if (!c || j < 1 || a === 'undo') return; const k = care(c);
    if (a === 'no') { k.run = 0; k.droop = true; k.lastD = d; if (view) view.refresh(); return; }
    if (a !== 'yes') return;
    k.run = k.lastD === d - 1 ? k.run + 1 : 1; k.lastD = d; k.droop = false;
    careAdd(j, 10 * (k.run >= 7 ? 2 : k.run >= 3 ? 1.5 : 1));
  });
  // the Honesty Tree: one level for every pledge released
  document.addEventListener('leverage:honest', e => {
    if (!e.detail || e.detail.kind !== 'paid') return;
    G.honesty++; setTimeout(() => toast(`<b>Honesty Tree</b> grew to level ${G.honesty}`), 2400);
    if (view) view.refresh();
  });

  /* ---------- unlocks through achievements ---------- */
  const unq = [];
  function unlock(id) {
    if (G.ach.has(id)) return; G.ach.add(id);
    if (KINDOF[id] && KINDOF[id][1] === 'commits') return;                 // it shows up in the seed picker for that very commitment: nothing to announce
    unq.push(id);
  }
  setInterval(() => {
    if (scr.dataset.ob === 'done') { const st = standing(0); ORDER.forEach(sp => { if (met(sp, st)) unlock(sp); }); }
    if (unlBusy || !unq.length || view || scr.dataset.phase !== 'home' || scr.dataset.ob !== 'done' || document.querySelector('.zg-pick,.release.on,[data-onb]:not([hidden])')) return;
    unlBusy = true; const id = unq.shift();
    (scr.__fxGate ? scr.__fxGate(() => showUnlock(id)) : showUnlock(id)).then(() => { unlBusy = false; });
  }, 1500);
  let unlBusy = false;
  async function showUnlock(id) {
    await iconsFor([id]);
    const el = document.createElement('div'); el.className = 'zg-unl';
    el.innerHTML = `<div class="zg-unl-card" role="dialog" aria-modal="true" aria-labelledby="zgu-h"><span class="zg-k">New seed unlocked</span>
      <img src="${icons[id]}" alt=""><h2 id="zgu-h">${esc(SP[id].name)}</h2><p>${esc(ACH[id] || '')}. ${esc(SP[id].note)} It waits in your garden for your next commitment</p>
      <button class="btn" type="button" data-zgu-ok><span class="face">Nice</span></button></div>`;
    scr.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); SFX('gift');
    await new Promise(res => el.querySelector('[data-zgu-ok]').addEventListener('click', e => { e.stopPropagation(); el.classList.remove('on'); setTimeout(() => { el.remove(); res(); }, 350); }));
  }
  const avail = n => { const st = standing(n); return ORDER.filter(s => G.ach.has(s) || met(s, st)); };

  /* ---------- the almanac: every plant there is, drawn in 3D, with what it means and how it opens ---------- */
  async function almanac(host) {
    if (host.querySelector('.zg-alm')) return;
    SFX('page');
    const all = ['sequoia', ...ORDER, 'honesty'], mine = new Set(roster().filter(o => !o.waiting).map(o => o.sp)), can = new Set(avail(commits().length + 1));
    const el = document.createElement('div'); el.className = 'zg-alm';
    const how = s => s === 'sequoia' ? 'Your first seed' : s === 'honesty' ? 'Grows with every pledge you release' : `Unlocks: ${ACH[s]}`;
    el.innerHTML = `<div class="zg-alm-card" role="dialog" aria-modal="true" aria-label="Almanac">
      <div class="zg-alm-top"><div><span class="zg-k">The Almanac</span><h2>Every plant</h2></div><button type="button" class="zg-x" data-alm-x aria-label="Close the almanac"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <p class="zg-alm-sub">${all.length} species. ${mine.size} in your garden.</p>
      <div class="zg-alm-grid">${all.map(s => { const st = mine.has(s) ? 'In your garden' : can.has(s) || s === 'sequoia' || s === 'honesty' ? 'Ready to plant' : how(s);
        return `<div class="zg-alm-it${mine.has(s) ? ' mine' : ''}${s === 'honesty' ? ' gold' : ''}"><div class="zg-alm-pic" data-alm-pic="${s}"></div><b>${esc(SP[s].name)}</b><p>${esc(SP[s].note)}</p><span class="zg-alm-st">${esc(st)}</span></div>`; }).join('')}</div></div>`;
    host.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-alm-x]')) { el.classList.remove('on'); setTimeout(() => el.remove(), 320); } });
    const ic = await iconsFor(all);
    el.querySelectorAll('[data-alm-pic]').forEach(d => { const u = ic[d.dataset.almPic]; if (u) d.style.backgroundImage = `url(${u})`; });
  }

  /* ---------- choosing a seed (the second commitment on) ---------- */
  scr.__pickSeed = async n => {
    const can = new Set(avail(n));
    await iconsFor(ORDER);
    return new Promise(res => {
      const el = document.createElement('div'); el.className = 'zg-pick';
      const waiting = new Set(roster().filter(o => o.waiting).map(o => o.sp));
      let sel = ORDER.find(s => can.has(s) && waiting.has(s)) || ORDER.find(s => can.has(s));
      el.innerHTML = `<div class="zg-pick-card" role="dialog" aria-modal="true" aria-labelledby="zgp-h">
        <span class="zg-k">Seed ${n}</span><h2 id="zgp-h">Choose Your Seed</h2><p class="zg-sub">This commitment grows its own plant in your garden.</p>
        <div class="zg-grid">${ORDER.map((s, i) => { const ok = can.has(s); return `<button type="button" class="zg-sp${ok ? '' : ' lock'}${s === sel ? ' on' : ''}" data-zg-sp="${s}" ${ok ? '' : 'aria-disabled="true"'} aria-label="${esc(SP[s].name)}${ok ? '' : ', locked'}">
          <img src="${icons[s]}" alt=""><b>${esc(SP[s].name)}</b>${ok ? '' : `<i class="zg-lk"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>${esc(ACH[s] || "")}</i>`}</button>`; }).join('')}</div>
        <p class="zg-note" data-zg-note>${esc(SP[sel].note)}</p>
        <button class="btn" type="button" data-zg-plant><span class="face">Plant it</span></button></div>`;
      scr.appendChild(el); requestAnimationFrame(() => { el.classList.add('on'); const on = el.querySelector('.zg-sp.on'); on && on.scrollIntoView({ block: 'nearest' }); });   // the one waiting for you is picked, and in view
      el.addEventListener('click', e => {
        e.stopPropagation();
        const b = e.target.closest('[data-zg-sp]');
        if (b) { const s = b.dataset.zgSp; if (!can.has(s)) { toast(`Unlocks with: ${esc(ACH[s] || 'more seeds')}`); return; } sel = s; el.querySelectorAll('.zg-sp').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('[data-zg-note]').textContent = SP[s].note; SFX('soft'); return; }
        if (e.target.closest('[data-zg-plant]')) { SFX('seed'); el.classList.remove('on'); setTimeout(() => el.remove(), 350); res(sel); }
      });
    });
  };

  /* ---------- the garden itself ---------- */
  let view = null;
  function openGarden(focus) {
    found.add('garden');
    if (view) return;
    const el = document.createElement('div'); el.className = 'zg';
    el.innerHTML = `<div class="zg-stage" data-zg-stage></div>
      <div class="zg-top"><button type="button" class="zg-x" data-zg-close aria-label="Back to home"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><h2>Progress Garden</h2><span class="zg-count" data-zg-count></span><button type="button" class="zg-x zg-alm-b" data-zg-alm aria-label="Almanac"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7M9 11.5h5"/></svg></button></div>
      <button type="button" class="zg-arr l" data-zg-prev aria-label="Previous plant"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button type="button" class="zg-arr r" data-zg-next aria-label="Next plant"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
      <div class="zg-info" data-zg-info hidden></div>
      <div class="zg-hint" data-zg-hint>Drag to look around · Tap a plant to see its goal</div>
      <button type="button" class="btn zg-go" data-zg-go><span class="face">Go In</span></button>
      <div class="zg-walk" data-zg-walk hidden><button type="button" class="zg-soon zg-soon-b" data-zg-alm>The wider world is coming soon · Open the Almanac</button>
        <button type="button" class="zg-x zg-leave" data-zg-leave aria-label="Leave explore mode"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="zg-pad l" data-zg-pad="move"><i class="ring"></i><i class="knob"></i><span>Move</span></div><div class="zg-pad r" data-zg-pad="look"><i class="ring"></i><i class="knob"></i><span>Look</span></div></div>`;
    scr.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    SFX('page');
    view = { el, refresh: () => {} };
    three().then(() => { T = T || THREE; if (view && view.el === el) build(el, focus); });
  }
  function closeGarden() {
    if (!view) return; const v = view; view = null;
    v.el.classList.remove('on'); setTimeout(() => { v.stop && v.stop(); v.el.remove(); }, 380);
  }

  function build(el, focus0) {
    const stage = el.querySelector('[data-zg-stage]');
    const R = new T.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); stage.appendChild(R.domElement);
    const S = new T.Scene(); S.environment = envFor(R); S.background = new T.Color(0xBFE0F7); S.fog = new T.Fog(0xCFE6F5, 34, 120);
    const cam = new T.PerspectiveCamera(50, 1, .1, 400);
    S.add(new T.HemisphereLight(0xDDEEFF, 0x3E5E34, .62));
    const sun = new T.DirectionalLight(0xFFE7C2, .82); sun.position.set(18, 30, 12); S.add(sun);
    const rr = rnd(42);

    /* the land */
    // smooth value noise, for terrain, rocks and mountains
    const hsh = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
    const vn = (x, z) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz); const a = hsh(ix, iz), b = hsh(ix + 1, iz), c = hsh(ix, iz + 1), d = hsh(ix + 1, iz + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
    const fbm = (x, z) => vn(x, z) * .5 + vn(x * 2.1, z * 2.1) * .27 + vn(x * 4.3, z * 4.3) * .14 + vn(x * 8.7, z * 8.7) * .09;
    // a painted meadow: mottled greens, darker patches, and fine strokes of grass
    const meadow = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R2 = rnd(77);
      g.fillStyle = '#5E9E4B'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) { const x = R2() * 512, y = R2() * 512, r = 10 + R2() * 46, l = 30 + R2() * 18; g.fillStyle = `hsla(${92 + R2() * 22},${38 + R2() * 16}%,${l}%,.18)`; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
      for (let i = 0; i < 9000; i++) { const x = R2() * 512, y = R2() * 512, l = 24 + R2() * 30; g.strokeStyle = `hsla(${88 + R2() * 30},${40 + R2() * 20}%,${l}%,.55)`; g.lineWidth = .8 + R2(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R2() - .5) * 3, y - 3 - R2() * 5); g.stroke(); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
    })();
    // the island: not quite round, ringed all the way by a stream. Nothing grows on it but grass, so your plants stand out
    const rI = an => 15.6 + Math.sin(2 * an + .7) * 1.7 + Math.sin(3 * an + 1.9) * 1.05 + Math.sin(5 * an + .4) * .45;   // the island's shore
    const wS = an => 2.5 + Math.sin(4 * an + 1.1) * .45;                                                                     // how wide the stream runs
    const chan = (x, z) => { const an = Math.atan2(z, x), r = Math.hypot(x, z), i0 = rI(an), w = wS(an); return { an, r, i0, w, s: (r - i0) / w }; };
    const ground = (x, z) => {
      const c = chan(x, z), k = Math.min(1, Math.max(0, (c.r - c.i0 - c.w - 7) / 14));
      let y = k * (fbm(x * .035, z * .035) - .35) * 7 * Math.min(1, c.r / 40) - .02;
      if (c.s > -.18 && c.s < 1.18) y -= .55 * Math.pow(Math.sin(Math.min(1, Math.max(0, (c.s + .18) / 1.36)) * Math.PI), .7);   // the stream bed, with soft banks
      return y;
    };
    const tg = new T.PlaneGeometry(260, 260, 340, 340); tg.rotateX(-Math.PI / 2);
    { const P = tg.attributes.position, cols = [], c = new T.Color(), mud = new T.Color(0x4A3F30); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = ground(x, z), ch = chan(x, z), k = Math.min(1, Math.max(0, (ch.r - ch.i0 - ch.w - 7) / 14)); P.setY(i, y); const f = fbm(x * .08 + 9, z * .08); c.setHSL(.26 + f * .05, .34, .22 + f * .08 - k * .02); if (y < -.06) c.lerp(mud, Math.min(1, (-.06 - y) * 4)); cols.push(c.r, c.g, c.b); } tg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals(); }
    const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 40);
    S.add(new T.Mesh(tg, new T.MeshStandardMaterial({ map: meadow, vertexColors: true, roughness: .95 })));
    // a sky that fades from deep blue overhead to a warm haze at the horizon
    { const sky = new T.SphereGeometry(300, 48, 24), P = sky.attributes.position, cols = [], c = new T.Color(), top = new T.Color(0x6FA8E6), mid = new T.Color(0xBFDDF5), hz = new T.Color(0xF3EBDD);
      for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 300; if (y > .12) c.copy(mid).lerp(top, Math.min(1, (y - .12) / .6)); else c.copy(hz).lerp(mid, Math.max(0, y / .12)); cols.push(c.r, c.g, c.b); }
      sky.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); S.add(new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }))); S.background = null; S.fog.color.set(0xD9E6EE); }
    const ripple = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R2 = rnd(9); g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 140; i++) { const x = R2() * 256, y = R2() * 256, r = 6 + R2() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,150,255,.5)'); gr.addColorStop(1, 'rgba(110,110,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
    const water = new T.MeshPhysicalMaterial({ color: 0x3F8FC9, roughness: .08, metalness: .1, clearcoat: 1, clearcoatRoughness: .05, normalMap: ripple, normalScale: new T.Vector2(.35, .35), emissive: 0x0b3a5a, emissiveIntensity: .25, side: T.DoubleSide, transparent: true, opacity: .92 });
    // the stream: one ring of moving water all the way round
    { const N = 360, pos = [], idx = [], suv = [];
      for (let i = 0; i <= N; i++) { const an = i / N * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an), r0 = rI(an) - .25, r1 = rI(an) + wS(an) + .25; pos.push(c * r0, -.16, sn * r0, c * r1, -.16, sn * r1); suv.push(0, i / N * 90, 1, i / N * 90); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(suv, 2)); g.setIndex(idx); g.computeVertexNormals();
      S.add(new T.Mesh(g, water)); }
    const rockGeo = (r, seed, d = 3) => { const g = new T.IcosahedronGeometry(r, d), P = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = v.clone().normalize(), k = 1 + (fbm(n.x * 2.2 + seed, n.z * 2.2 + n.y * 1.7) - .45) * .55; v.copy(n).multiplyScalar(r * k); v.y *= .62; P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
    const stoneM = (c) => new T.MeshStandardMaterial({ color: c, roughness: .85, map: tex().bark, bumpMap: tex().bark, bumpScale: .015 });
    // bridges: three little wooden arches across the stream, with rails
    const wood = { map: tex().bark, bumpMap: tex().bark, bumpScale: .02, roughness: .8, clearcoat: 0 };
    const bridge = () => { const br = new T.Group();
    for (let i = 0; i < 9; i++) br.add(at(mesh(new T.BoxGeometry(.26, .07, 2.6), [0x9C6B3E, 0x8E6138][i % 2], wood), (i - 4) * .29, .3 + Math.sin(i / 8 * Math.PI) * .3, 0));
    [-1.25, 1.25].forEach(zz => { const rc = new T.CatmullRomCurve3([-1.3, -.65, 0, .65, 1.3].map(x => new T.Vector3(x, .95 + Math.sin((x + 1.3) / 2.6 * Math.PI) * .3, zz))); br.add(new T.Mesh(new T.TubeGeometry(rc, 24, .045, 10), M(0x7A5230, wood))); [-1.2, -.4, .4, 1.2].forEach(x => br.add(at(cyl(.04, .05, .62 + Math.sin((x + 1.3) / 2.6 * Math.PI) * .3, 0x7A5230), x, .33 + Math.sin((x + 1.3) / 2.6 * Math.PI) * .3 - .02, zz))); });
    return br; };
    [.55, 2.75, 4.7].forEach(an => { const br = bridge(), w = wS(an), rc = rI(an) + w / 2; br.scale.set((w + 1.6) / 2.6, 1, .8); br.position.set(Math.cos(an) * rc, -.12, Math.sin(an) * rc); br.rotation.y = -an; S.add(br); });
    // rocks, mossy on top
    const free = (x, z) => { const c = chan(x, z); return c.s > 1.3; };   // rocks only beyond the stream: the island is grass and your plants
    for (let i = 0; i < 40; i++) { const a = rr() * 6.28, d = 18 + rr() * 12; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z)) continue; const rg = rockGeo(.3 + rr() * .55, i * 7), P = rg.attributes.position, cols = [], c = new T.Color(); for (let k = 0; k < P.count; k++) { const up = P.getY(k) / (P.getX(k) ** 2 + P.getY(k) ** 2 + P.getZ(k) ** 2) ** .5; c.set([0x4B4F52, 0x414548, 0x55595C][i % 3]); if (up > .55) c.lerp(new T.Color(0x41662A), Math.min(1, (up - .55) * 3)); cols.push(c.r, c.g, c.b); } rg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); const r = new T.Mesh(rg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, bumpMap: tex().bark, bumpScale: .02 })); r.position.set(x, ground(x, z) + .08, z); r.rotation.y = rr() * 6; S.add(r); }
    // stones along both banks of the stream
    for (let i = 0; i < 70; i++) { if (i % 2 === 0) continue; const an = i / 70 * 6.28 + rr() * .06, side = i % 2, rd = side ? rI(an) + wS(an) + .15 + rr() * .3 : rI(an) - .15 - rr() * .3, x = Math.cos(an) * rd, z = Math.sin(an) * rd;
      const st = new T.Mesh(rockGeo(.14 + rr() * .2, i * 5 + 3, 2), stoneM([0x4E4B46, 0x44413D, 0x57534D][i % 3])); st.position.set(x, ground(x, z) + .02, z); st.rotation.y = rr() * 6; S.add(st); }
    // grass: thousands of curved blades, gathered in tufts, each its own shade
    { const bg = new T.PlaneGeometry(.05, .4, 1, 4); bg.translate(0, .2, 0); const P = bg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / .4; P.setX(i, P.getX(i) * (1 - y * .85)); P.setZ(i, y * y * .12); } bg.computeVertexNormals();
      const n = 5200, im = new T.InstancedMesh(bg, new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: .8, side: T.DoubleSide }), n), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), cc = new T.Color(); let k = 0;
      while (k < n) { const a = rr() * 6.28, d = 2.9 + Math.pow(rr(), .8) * 24, cx = Math.cos(a) * d, cz = Math.sin(a) * d, ch = chan(cx, cz); if (ch.s > -.12 && ch.s < 1.12) continue; for (let j = 0; j < 14 && k < n; j++, k++) { const x = cx + (rr() - .5) * .5, z = cz + (rr() - .5) * .5; e.set((rr() - .5) * .5, rr() * 6.3, (rr() - .5) * .5); q.setFromEuler(e); const sc = .6 + rr() * .9; m4.compose(new T.Vector3(x, ground(x, z), z), q, new T.Vector3(sc, sc, sc)); im.setMatrixAt(k, m4); cc.setHSL(.24 + rr() * .07, .4 + rr() * .12, .22 + rr() * .12); im.setColorAt(k, cc); } }
      S.add(im); }
    // the world beyond: a forest of firs in tiers, every one a slightly different height and shade
    { const prof = []; for (let t = 0; t < 5; t++) { const y0 = .6 + t * .62, r0 = 1.25 - t * .22; prof.push(new T.Vector2(r0 * .35, y0 + .02), new T.Vector2(r0, y0), new T.Vector2(r0 * .3, y0 + .78)); } prof.push(new T.Vector2(.001, 3.95));
      const fg = new T.LatheGeometry(prof, 28), P = fg.attributes.position, cols = [], c = new T.Color(); for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 9 + y * 5) * .06; P.setX(i, x * k); P.setZ(i, z * k); c.set(0x2A5E33).lerp(new T.Color(0x4E8E56), Math.min(1, y / 4)); cols.push(c.r, c.g, c.b); } fg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); fg.computeVertexNormals();
      const n = 90, im = new T.InstancedMesh(fg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), n), tr = new T.InstancedMesh(new T.CylinderGeometry(.12, .18, .8, 10), new T.MeshStandardMaterial({ color: 0x5E3E24, roughness: .9 }), n), m4 = new T.Matrix4(), q = new T.Quaternion(), cc = new T.Color();
      for (let i = 0; i < n; i++) { const a = rr() * 6.28, d = 30 + rr() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d, y = ground(x, z), sc = .8 + rr() * .9; q.setFromAxisAngle(new T.Vector3(0, 1, 0), rr() * 6); m4.compose(new T.Vector3(x, y, z), q, new T.Vector3(sc, sc * (.9 + rr() * .4), sc)); im.setMatrixAt(i, m4); im.setColorAt(i, cc.setScalar(.8 + rr() * .35)); m4.compose(new T.Vector3(x, y + .4 * sc, z), q, new T.Vector3(sc, sc, sc)); tr.setMatrixAt(i, m4); }
      S.add(im, tr); }
    // mountains: rough ridged rock, snow settling on the upper slopes
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.28 + rr() * .3, d = 80 + rr() * 30, h = 24 + rr() * 28, r = h * (.7 + rr() * .3), sd = i * 13.7;
      const mg = new T.ConeGeometry(r, h, 64, 24), P = mg.attributes.position, cols = [], c = new T.Color(), rock = new T.Color(i % 2 ? 0x7D8BA3 : 0x6F7F99), snow = new T.Color(0xF4F7FB);
      for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k) + h / 2, z = P.getZ(k), an = Math.atan2(z, x), rd = Math.hypot(x, z); const n = fbm(an * 1.6 + sd, y * .08 + sd) - .5, ridge = Math.abs(Math.sin(an * 5 + n * 3)) * .12; const k2 = 1 + n * .5 - ridge; P.setX(k, x * k2); P.setZ(k, z * k2); P.setY(k, y + n * h * .12 * (rd / r)); const hf = y / h + n * .25; c.copy(rock).multiplyScalar(.85 + n * .4); if (hf > .62) c.lerp(snow, Math.min(1, (hf - .62) * 5)); cols.push(c.r, c.g, c.b); }
      mg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); mg.computeVertexNormals();
      const m = new T.Mesh(mg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.position.set(Math.cos(a) * d, -2, Math.sin(a) * d); m.rotation.y = rr() * 3; S.add(m);
    }
    const sunBall = at(mesh(new T.SphereGeometry(6, 32, 20), 0xFFF4D6, { emissive: 0xFFE9B0, emissiveIntensity: 1 }), 60, 70, -150); S.add(sunBall);
    // clouds: soft, lit from above, many puffs each
    const cloudM = new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 1, emissive: 0xBFD3E6, emissiveIntensity: .35, transparent: true, opacity: .94 });
    const clouds = []; for (let i = 0; i < 7; i++) { const c = new T.Group(); for (let k = 0; k < 9; k++) { const r = 1.4 + rr() * 1.6, p = new T.Mesh(new T.SphereGeometry(r, 32, 20), cloudM); p.position.set((k - 4) * 1.5 + rr(), Math.sin(k / 8 * Math.PI) * 1.4 + rr() * .5, (rr() - .5) * 2); p.scale.y = .7; c.add(p); } c.position.set(-80 + rr() * 160, 32 + rr() * 12, -60 + rr() * 80); clouds.push(c); S.add(c); }
    // soft shadows on the grass under each plant
    const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(10,30,10,.45)'); gr.addColorStop(1, 'rgba(10,30,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    const flies = [];

    /* the plants */
    let plants = [], tags = [];
    const tagBox = document.createElement('div'); tagBox.className = 'zg-tags'; stage.after(tagBox);
    tagBox.addEventListener('click', e => { const b = e.target.closest('[data-zg-tag]'); if (b) setFocus(+b.dataset.zgTag); });
    const pv = new T.Vector3();
    const SLOT = i => { if (i === 0) return [0, 0]; const a = i * 2.39996 + .6, d = 4.3 + Math.sqrt(i) * 1.7; return [Math.cos(a) * d, Math.sin(a) * d]; };
    const honestySlot = [-5.2, -3.8];
    function place() {
      plants.forEach(p => S.remove(p.obj)); plants = [];
      roster().forEach((o, i) => {
        const grey = o.sp === 'honesty' && o.lv < 1, gr = o.sp === 'honesty' ? (grey ? .05 : growth(o.lv + 1)) : growth(o.lv);   // the Honesty Tree waits in grey until your first released pledge
        const obj = plant(o.sp, gr, i + 3), [x, z] = o.sp === 'honesty' ? honestySlot : SLOT(i); if (grey) stone(obj);
        obj.position.set(x, 0, z); obj.rotation.y = i * 1.3;
        const sr = Math.max(.45, obj.userData.h * .32), sh = new T.Mesh(new T.PlaneGeometry(sr * 2, sr * 2), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; obj.add(sh);
        if (o.waiting) { const md = mesh(new T.SphereGeometry(.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x6B4A2E); md.scale.y = .35; obj.add(md); }
        obj.traverse(m => { m.userData.idx = plants.length; });
        S.add(obj); plants.push({ o, obj });
      });
      tagBox.innerHTML = plants.map(({ o }, i) => `<button type="button" class="zg-tag${o.sp === 'honesty' ? ' gold' : ''}" data-zg-tag="${i}"><b>${esc(SP[o.sp].name)}</b>${o.goal ? `<span data-no-tc>${esc(o.goal)}</span>` : o.waiting ? '<span>Ready to plant</span>' : ''}</button>`).join('');
      tags = [...tagBox.children];
      el.querySelector('[data-zg-count]').textContent = `${plants.length} plant${plants.length > 1 ? 's' : ''}`;
    }
    place();

    /* the camera: orbit the garden, or come close to one plant */
    const cv = R.domElement, k = { az: .5, pol: .82, rad: 25, tx: 0, ty: 1.4, tz: 0 }, goal = Object.assign({}, k);
    let focus = -1;
    const info = el.querySelector('[data-zg-info]'), hint = el.querySelector('[data-zg-hint]'), go = el.querySelector('[data-zg-go]');
    function paintInfo() {
      if (focus < 0) { info.hidden = true; go.hidden = false; hint.hidden = false; return; }
      const { o } = plants[focus], sp = SP[o.sp]; go.hidden = true; hint.hidden = true; info.hidden = false;
      if (o.sp === 'honesty') info.innerHTML = `<span class="zg-k">Honesty Tree</span><h3>Level ${o.lv}</h3><p>${o.lv ? `${o.lv} pledge${o.lv > 1 ? 's' : ''} released.` : 'No pledges released yet.'} It grows one level each time you release a pledge, and nothing else grows it.</p>`;
      else if (o.waiting) info.innerHTML = `<span class="zg-k">${esc(sp.name)} · Unlocked</span><h3>Ready to plant</h3><p>Every plant stands for a commitment. Choose it for your next one and it grows as you keep it.</p>`;
      else info.innerHTML = `<span class="zg-k">${esc(sp.name)}</span><h3 data-no-tc>${esc(o.goal || 'Your commitment')}</h3>
        <div class="zg-lv"><b>${o.j === 0 ? 'Level ' + o.lv : STAGE(o.lv)}</b><span>${o.j === 0 ? (o.need - o.cur) + ' XP to level ' + (o.lv + 1) : o.droop ? 'A little thirsty: check in to perk it up' : 'Grows with every check-in'}</span></div>${o.j === 0 ? `<div class="zg-bar"><i style="width:${Math.min(100, o.cur / o.need * 100)}%"></i></div>` : ''}`;
    }
    function setFocus(i) {
      focus = i; SFX(i >= 0 && plants[i] && plants[i].o.sp === 'honesty' && plants[i].o.lv >= 1 ? 'goldcoin' : 'soft');
      if (i < 0) Object.assign(goal, { rad: 25, pol: .82, tx: 0, ty: 1.4, tz: 0 });
      else { const p = plants[i].obj, h = Math.max(1, p.userData.h); Object.assign(goal, { tx: p.position.x, ty: h * .5, tz: p.position.z, rad: Math.max(3.2, h * 1.9 + 1.5), pol: 1.18 }); }
      paintInfo();
    }
    const cycle = d => { const n = plants.length; setFocus(focus < 0 ? (d > 0 ? 0 : n - 1) : (focus + d < 0 || focus + d >= n ? -1 : focus + d)); };
    view.refresh = () => { const f = focus; place(); if (f >= 0 && f < plants.length) setFocus(f); else paintInfo(); };
    if (focus0 != null) setFocus(focus0); else paintInfo();

    /* look around: drag to turn, pinch or wheel to come closer, tap a plant to see it */
    const ray = new T.Raycaster(), ptr = new Map(); let drag = null, pinch = 0, walking = false;
    cv.addEventListener('pointerdown', e => { if (walking) return; cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag = { x: e.clientX, y: e.clientY, moved: 0 }; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
    cv.addEventListener('pointermove', e => {
      if (walking || !ptr.has(e.pointerId)) return; const p = ptr.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) goal.rad = Math.max(3, Math.min(34, goal.rad * pinch / d)); pinch = d; drag && (drag.moved = 99); return; }
      if (!drag) return; drag.moved += Math.abs(dx) + Math.abs(dy);
      goal.az -= dx * .008; goal.pol = Math.max(.35, Math.min(1.42, goal.pol - dy * .006));
    });
    const up = e => {
      if (walking) return; ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0;
      if (drag && drag.moved < 8 && ptr.size === 0) {
        const r = cv.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, cam);
        const hit = ray.intersectObjects(plants.map(p => p.obj), true)[0];
        if (hit && hit.object.userData.idx != null) setFocus(hit.object.userData.idx); else if (focus >= 0) setFocus(-1);
      }
      if (ptr.size === 0) drag = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (!walking) goal.rad = Math.max(3, Math.min(34, goal.rad * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false });

    /* Go in: walk the garden. Left thumb moves (a stick appears where you touch), right thumb looks around. */
    const walkUI = el.querySelector('[data-zg-walk]'), me = { x: 0, z: 13, yaw: Math.PI, pitch: -.05 }, mv = { x: 0, y: 0 }, keys = new Set();
    const pads = {}; walkUI.querySelectorAll('[data-zg-pad]').forEach(p => { pads[p.dataset.zgPad] = p; });
    let fenceT = 0;
    function enterWalk() { walking = true; walkUI.hidden = false; el.classList.add('walking'); Object.assign(me, { x: 0, z: 13, yaw: 0, pitch: -.05 }); SFX('swoosh'); }
    function leaveWalk() { walking = false; walkUI.hidden = true; el.classList.remove('walking'); setFocus(-1); }
    const sticks = new Map();
    walkUI.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return; e.preventDefault();
      const r = walkUI.getBoundingClientRect(), side = e.clientX - r.left < r.width / 2 ? 'move' : 'look', pad = pads[side];
      if ([...sticks.values()].some(s => s.side === side)) return;
      walkUI.setPointerCapture(e.pointerId);
      const pr = pad.getBoundingClientRect();   // the pads stay pinned at the bottom: each stick works from its own centre
      sticks.set(e.pointerId, { side, x0: pr.left, y0: pr.top, lx: e.clientX, ly: e.clientY });
      pad.classList.add('on'); pad.querySelector('.knob').style.transform = '';
    });
    walkUI.addEventListener('pointermove', e => {
      const s = sticks.get(e.pointerId); if (!s) return;
      const dx = e.clientX - s.x0, dy = e.clientY - s.y0, d = Math.min(46, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      pads[s.side].querySelector('.knob').style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`;
      if (s.side === 'move') { mv.x = Math.cos(a) * d / 46; mv.y = Math.sin(a) * d / 46; }
      else { me.yaw -= (e.clientX - s.lx) * .006; me.pitch = Math.max(-.7, Math.min(.5, me.pitch - (e.clientY - s.ly) * .004)); s.lx = e.clientX; s.ly = e.clientY; }
    });
    const stickUp = e => { const s = sticks.get(e.pointerId); if (!s) return; sticks.delete(e.pointerId); pads[s.side].classList.remove('on'); if (s.side === 'move') { mv.x = 0; mv.y = 0; } };
    walkUI.addEventListener('pointerup', stickUp); walkUI.addEventListener('pointercancel', stickUp);
    const kd = e => { if (!walking) return; keys.add(e.key.toLowerCase()); }, ku = e => keys.delete(e.key.toLowerCase());
    addEventListener('keydown', kd); addEventListener('keyup', ku);

    el.addEventListener('click', e => {
      if (e.target.closest('[data-zg-close]')) closeGarden();
      else if (e.target.closest('[data-zg-prev]')) cycle(-1);
      else if (e.target.closest('[data-zg-next]')) cycle(1);
      else if (e.target.closest('[data-zg-alm]')) almanac(el);
      else if (e.target.closest('[data-zg-go]')) enterWalk();
      else if (e.target.closest('[data-zg-leave]')) leaveWalk();
    });

    /* the loop */
    let raf = 0, last = performance.now();
    const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(fit); ro.observe(stage); fit();
    const loop = now => {
      raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
      if (walking) {
        let fx = mv.x, fy = mv.y;
        if (keys.has('w') || keys.has('arrowup')) fy -= 1; if (keys.has('s') || keys.has('arrowdown')) fy += 1; if (keys.has('a') || keys.has('arrowleft')) fx -= 1; if (keys.has('d') || keys.has('arrowright')) fx += 1;
        const sp = 4.2 * dt, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
        me.x += (fx * cy + fy * sy) * sp; me.z += (-fx * sy + fy * cy) * sp;
        const d = Math.hypot(me.x, me.z);
        if (d > 15.5) { me.x *= 15.5 / d; me.z *= 15.5 / d; if (now - fenceT > 2600) { fenceT = now; toast('The wider world is coming soon'); } }
        const bob = (Math.abs(fx) + Math.abs(fy)) > .1 ? Math.sin(t * 9) * .04 : 0;
        cam.position.set(me.x, 1.25 + bob, me.z);
        cam.lookAt(me.x - Math.sin(me.yaw) * Math.cos(me.pitch), 1.25 + Math.sin(me.pitch), me.z - Math.cos(me.yaw) * Math.cos(me.pitch));
      } else {
        if (!drag && focus < 0 && !reduce) goal.az += dt * .05;              // the garden turns slowly on its own
        ['az', 'pol', 'rad', 'tx', 'ty', 'tz'].forEach(n => { k[n] += (goal[n] - k[n]) * Math.min(1, dt * 4); });
        cam.position.set(k.tx + Math.sin(k.az) * Math.sin(k.pol) * k.rad, k.ty + Math.cos(k.pol) * k.rad, k.tz + Math.cos(k.az) * Math.sin(k.pol) * k.rad);
        cam.lookAt(k.tx, k.ty, k.tz);
      }
      plants.forEach(({ obj }, i) => {
        obj.children[0].rotation.z = Math.sin(t * .9 + i) * .018; obj.children[0].rotation.x = Math.cos(t * .7 + i) * .012;
        obj.traverse(m => {
          if (m.userData.petals) m.children.forEach(p => { p.position.y -= p.userData.v * dt; p.rotation.x += dt * 2; p.rotation.y += dt; if (p.position.y < 0) p.position.y = p.userData.top; });
          if (m.userData.spark) m.children.forEach((s, n) => { s.scale.setScalar(.6 + Math.sin(t * 3 + n) * .4); s.rotation.y += dt * 2; });
          if (m.userData.gold != null) { const k = .25 + .55 * Math.pow(Math.max(0, Math.sin(t * 2.2 + m.userData.gold)), 3); m.traverse(x => { if (x.material && x.material.emissive) x.material.emissiveIntensity = k; }); }
        });
      });
      flies.forEach((f, i) => { const p = f.userData.p + t * .35; f.position.set(Math.cos(p) * (5 + i * 2.5), 1.2 + Math.sin(p * 3) * .35, Math.sin(p * 1.3) * (5 + i * 2)); f.rotation.y = -p; f.children.forEach(w => { w.rotation.y = w.userData.s * (.4 + Math.sin(t * 18 + i) * .7); }); });
      clouds.forEach((c, i) => { c.position.x += dt * (.6 + i * .1); if (c.position.x > 100) c.position.x = -100; });
      water.emissiveIntensity = .22 + Math.sin(t * 1.4) * .06; ripple.offset.set(t * .02, -t * .06);
      // the name tags follow their plants; up close you have the card instead, and walking you only see the ones nearby
      const W = stage.clientWidth, H = stage.clientHeight;
      plants.forEach(({ obj }, i) => {
        const tg = tags[i]; if (!tg) return;
        pv.set(obj.position.x, obj.userData.h + .35, obj.position.z);
        const near = walking ? Math.hypot(obj.position.x - me.x, obj.position.z - me.z) < 8 : focus < 0;
        pv.project(cam);
        const on = near && pv.z < 1 && Math.abs(pv.x) < 1.1 && pv.y < 1.05 && pv.y > -1;
        tg.classList.toggle('on', on);
        if (on) tg.style.transform = `translate(${(pv.x * .5 + .5) * W}px,${(-pv.y * .5 + .5) * H}px) translate(-50%,-100%)`;
      });
      R.render(S, cam);
    };
    raf = requestAnimationFrame(loop);
    view.stop = () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); R.dispose(); };
    view.goto = i => setFocus(i);
  }
  scr.addEventListener('lev:shared', () => found.add('share'));
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-tab="settings"]')) found.add('settings'); }, true);
  scr.__plant3d = async (sp, gr = 1, seed = 3) => { await three(); T = T || THREE; return plant(sp, gr, seed); };
  scr.__garden = { mock: list => { G.mock = list; if (view) view.refresh(); }, open: openGarden, close: closeGarden, roster, unlock, avail, openFor, honesty: () => G.honesty, stage: lv => STAGE(lv), focus: i => view && view.goto && view.goto(i), hero: () => hero, done: () => { scr.dataset.ob = 'done'; hero.sync(); } };

  /* onboarding is over once the first day is answered: then the garden opens up at home */
  ['path:log', 'path:miss'].forEach(ev => scr.addEventListener(ev, () => { if (scr.dataset.ob !== 'done') { scr.dataset.ob = 'done'; hero.sync(); } }));

  /* ---------- at home: your sprout first, then a small arrow walks you along the rest of your plants ---------- */
  const hero = (() => {
    let idx = 0, box = null, slides = [];
    const LOCK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    const H = () => document.querySelector('#wscr .hero');
    function list() {   // sprout, Honesty Tree, one per commitment, then every plant still locked, greyed out
      const all = roster(), open = new Set(avail(commits().length + 1)), have = new Set(all.map(o => o.sp));
      const locked = ORDER.filter(sp => !open.has(sp) && !have.has(sp)).map((sp, k) => ({ j: -100 - k, sp, goal: null, lv: 6, locked: true }));
      return [all[0], all[all.length - 1], ...all.slice(1, -1), ...locked];
    }
    function mount() {
      const h = H(); if (!h || box) return !!box;
      box = document.createElement('div'); box.className = 'hv';
      box.innerHTML = `<div class="hv-stage" data-hv-stage role="button" tabindex="-1" aria-label="Tap the plant"></div>
        <div class="hv-lbl" data-hv-lbl></div>
        <button type="button" class="hv-arr l" data-hv="-1" aria-label="Previous plant"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
        <button type="button" class="hv-arr r" data-hv="1" aria-label="Next plant"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
        <div class="hv-dots" data-hv-dots></div>`;
      h.appendChild(box);
      box.addEventListener('click', e => {
        const a = e.target.closest('[data-hv]'); if (a) { e.stopPropagation(); go(idx + +a.dataset.hv); return; }
        if (e.target.closest('[data-hv-stage]') && idx > 0 && !slides[idx].locked) { e.stopPropagation(); const o = slides[idx], gl = host(); if (o.sp === 'honesty' && o.lv < 1) { window.SFX && SFX('soft'); return; } gl && gl._react && gl._react(o.sp); }
      });
      return true;
    }
    // the plant is shown in the home sprout's own scene: the same earth, grass blades and pebbles; only the plant changes
    const host = () => document.querySelector('#wscr .hero .gl[data-gl^="sprout"]') || document.querySelector('#wscr .gl[data-gl^="sprout"]');
    async function draw() {
      const o = slides[idx], gl = host(); if (!gl || !gl._swap) return;
      if (idx === 0) { gl._swap(null); return; }
      await three(); T = T || THREE;
      const grey = o.locked || (o.sp === 'honesty' && o.lv < 1), gr = o.sp === 'honesty' ? (o.lv < 1 ? .05 : growth(o.lv + 1)) : growth(o.lv);
      // the home scene renders in sRGB with soft studio light: give the plant its own copy of each colour, converted, so it isn't washed out
      const obj = plant(o.sp, gr, idx + 3), seen = new Map();
      obj.traverse(m => { if (!m.material) return; if (!seen.has(m.material)) { const c = m.material.clone(); c.color.convertSRGBToLinear(); c.emissive && c.emissive.convertSRGBToLinear(); c.envMapIntensity = .35;
        if (grey) {   // still locked: the plant in flat grey, like a statue waiting for you
          const l = c.color.r * .3 + c.color.g * .55 + c.color.b * .15, g = .05 + l * .3; c.color.setRGB(g, g, g * 1.08); c.emissive && c.emissive.setRGB(0, 0, 0);
          if (c.map) c.map = null; c.needsUpdate = true;
        }
        seen.set(m.material, c); } m.material = seen.get(m.material);
        if (grey && m.instanceColor) { const A = m.instanceColor.array; for (let i = 0; i < A.length; i += 3) { const l = A[i] * .3 + A[i + 1] * .55 + A[i + 2] * .15; A[i] = A[i + 1] = A[i + 2] = .5 + l * .5; } m.instanceColor.needsUpdate = true; }
        if (grey && m.geometry && m.geometry.attributes.color) m.geometry = m.geometry.clone(), (A => { for (let i = 0; i < A.length; i += 3) { const l = A[i] * .3 + A[i + 1] * .55 + A[i + 2] * .15; A[i] = A[i + 1] = A[i + 2] = l; } })(m.geometry.attributes.color.array); });
      if (o.droop) obj.rotation.z = .14;   // missed: it leans, a little tired, until the next check-in
      gl._swap(obj);
    }
    function paint() {
      const h = H(); if (!h) return;
      const o = slides[idx];
      h.classList.toggle('hv-on', idx > 0);
      box.querySelector('.hv-arr.l').hidden = idx === 0; box.querySelector('.hv-arr.r').hidden = slides.length < 2;
      h.classList.toggle('hv-locked', !!o.locked);
      box.querySelector('[data-hv-dots]').innerHTML = slides.length > 8 ? `<b>${idx + 1} / ${slides.length}</b>` : slides.map((x, i) => `<i class="${i === idx ? 'on' : ''}${x.sp === 'honesty' ? ' gold' : ''}"></i>`).join('');   // a long row of dots becomes a count
      const lb = box.querySelector('[data-hv-lbl]');
      lb.innerHTML = idx === 0 ? '' : o.locked ? `<b class="hv-lock">${LOCK}${esc(SP[o.sp].name)} · Locked</b><span>${esc(ACH[o.sp] || 'More seeds')}</span>` : o.sp === 'honesty' ? `<b>Honesty Tree · Level ${o.lv}</b><span>Grows with released pledges</span>` : o.waiting ? `<b>${esc(SP[o.sp].name)} · Ready to plant</b><span>Choose it for your next commitment</span>` : `<b>${esc(SP[o.sp].name)} · ${STAGE(o.lv)}</b><span data-no-tc>${esc(o.goal || '')}</span>${o.droop ? '<span class="hv-thirst">A little thirsty</span>' : ''}`;   // its care points stay hidden: you see them as growth
    }
    function go(i) {
      slides = list(); const n = slides.length, step = i - idx; i = ((i % n) + n) % n; if (i === idx) return;   // past the last plant it comes back round to the first, and back again
      const dir = step >= 0 ? 1 : -1; idx = i; SFX('soft');
      const st = box.querySelector('[data-hv-stage]'); st.style.setProperty('--dir', dir); st.classList.remove('in'); void st.offsetWidth; st.classList.add('in');
      paint(); draw();
    }
    function sync() {
      if (!mount()) return;
      slides = list(); if (idx >= slides.length) idx = 0;
      box.hidden = scr.dataset.ob !== 'done'; paint(); draw();
    }
    // XP always lands on the sprout, so come back to it when XP is on its way
    scr.addEventListener('lv:xp', () => { if (idx > 0 && box) { idx = 0; paint(); draw(); } });
    return { sync, go, idx: () => idx };
  })();
  setInterval(() => { if (scr.dataset.ob === 'done' && scr.dataset.phase === 'home' && !view) { const n = roster().length; if (hero.n !== n) { hero.n = n; hero.sync(); } } }, 1000);

  /* the way in: a Garden button on your plant at home */
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-zg-open]')) { e.stopPropagation(); e.preventDefault(); openGarden(); } }, true);
})();
