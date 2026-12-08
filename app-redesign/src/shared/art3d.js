/* Onboarding art in real 3D (three.js): the smiling star, the cookie, and the cheering stick person.
   The flat CSS/SVG art stays underneath as the fallback and is hidden once a 3D scene is drawing. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hosts = [...document.querySelectorAll('.art-star,.art-cookie')];
  if (!hosts.length) return;
  const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const load = () => new Promise((res, rej) => {
    if (window.THREE) return res();
    let s = [...document.scripts].find(x => x.src === SRC);
    if (!s) { s = document.createElement('script'); s.src = SRC; document.head.appendChild(s); }
    s.addEventListener('load', () => res()); s.addEventListener('error', rej);
    let n = 0; const t = setInterval(() => { if (window.THREE) { clearInterval(t); res(); } else if (++n > 150) { clearInterval(t); rej(); } }, 100);
  });

  function studio(T3, renderer, warm) {
    const env = new T3.Scene(), sky = new T3.SphereGeometry(10, 32, 16);
    const cols = [], pos = sky.attributes.position, c = new T3.Color(), lo = new T3.Color(0x060d24), hi = new T3.Color(warm ? 0xfff0c8 : 0xcfe0ff);
    for (let i = 0; i < pos.count; i++) { c.copy(lo).lerp(hi, (pos.getY(i) / 10 + 1) / 2); cols.push(c.r, c.g, c.b); }
    sky.setAttribute('color', new T3.Float32BufferAttribute(cols, 3));
    env.add(new T3.Mesh(sky, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide })));
    [[0, 6, 4, 8, 3, 0xffffff], [-6, 2, 3, 2.5, 6, 0x9cc4ff], [6, 1, 2, 2.5, 5, 0xffe2a8], [0, 1.5, 7, 10, .6, 0xffffff]].forEach(([x, y, z, w, h, col]) => {
      const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: col, side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    });
    return new T3.PMREMGenerator(renderer).fromScene(env, .02).texture;
  }

  function setup(T3, host, W, H, warm) {
    const renderer = new T3.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H);
    renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
    const cv = renderer.domElement; cv.className = 'art-gl'; cv.setAttribute('aria-hidden', 'true');
    const scene = new T3.Scene(); scene.environment = studio(T3, renderer, warm);
    scene.add(new T3.HemisphereLight(0xdfeaff, 0x101a3a, .55));
    const key = new T3.DirectionalLight(0xffffff, 1.6); key.position.set(2.5, 3.5, 4); scene.add(key);
    const rim = new T3.DirectionalLight(warm ? 0xffd27a : 0x7fb0ff, 1.4); rim.position.set(-3, 1.5, -3); scene.add(rim);
    const fill = new T3.DirectionalLight(0x9fc0ff, .5); fill.position.set(-3, -1, 3); scene.add(fill);
    return { renderer, scene, cv };
  }
  const col = (T3, h) => new T3.Color(h).convertSRGBToLinear();

  // a five-point star with soft, rounded points and a deep puffy bevel
  function starShape(T3) {
    const pts = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .47 : 1; pts.push(new T3.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const sh = new T3.Shape();
    pts.forEach((v, i) => {
      const p = pts[(i + 9) % 10], n = pts[(i + 1) % 10], rad = i % 2 ? .1 : .2;
      const a = v.clone().add(p.clone().sub(v).normalize().multiplyScalar(rad)), b = v.clone().add(n.clone().sub(v).normalize().multiplyScalar(rad));
      if (i === 0) sh.moveTo(a.x, a.y); else sh.lineTo(a.x, a.y);
      sh.quadraticCurveTo(v.x, v.y, b.x, b.y);
    });
    sh.closePath(); return sh;
  }

  function star(T3, host) {
    const W = 170, H = 170, { renderer, scene, cv } = setup(T3, host, W, H, true);
    const camera = new T3.PerspectiveCamera(30, W / H, .1, 50); camera.position.set(0, 0, 5.4); camera.lookAt(0, 0, 0);
    // a tapered star: thick in the middle, thinning to soft rounded points (not a flat pancake)
    const ol = starShape(T3).getSpacedPoints(200); ol.pop();
    // one seamless pillow: the outline swells from the tips to a soft dome, no seam between the face and the rim
    const N = ol.length, M = 44, Hc = .34, EX = .5;
    const prof = t => Hc * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, t), 2 / EX)));
    const rows = [];
    for (let i = 1; i < M; i++) { const th = i / M * Math.PI, sc = Math.pow(Math.sin(th), EX), z = Hc * Math.cos(th); rows.push(ol.map(p => [p.x * sc, p.y * sc, z])); }
    const P = [0, 0, Hc]; rows.forEach(r => r.forEach(v => P.push(...v))); P.push(0, 0, -Hc);
    const idx = [], last = 1 + rows.length * N, at = (r, k) => 1 + r * N + (k % N);
    for (let k = 0; k < N; k++) idx.push(0, at(0, k), at(0, k + 1));
    for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < N; k++) { const a = at(r, k), b = at(r, k + 1), c = at(r + 1, k), d = at(r + 1, k + 1); idx.push(a, c, b, b, c, d); }
    for (let k = 0; k < N; k++) idx.push(last, at(rows.length - 1, k + 1), at(rows.length - 1, k));
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
    const rAt = (x, y) => { const a = Math.atan2(y, x); let best = ol[0], bd = 9; ol.forEach(p => { let d = Math.abs(Math.atan2(p.y, p.x) - a); d = Math.min(d, Math.PI * 2 - d); if (d < bd) { bd = d; best = p; } }); return Math.hypot(best.x, best.y); };
    const zAt = (x, y) => prof(Math.min(1, Math.hypot(x, y) / rAt(x, y))) + .012;
    const gold = new T3.MeshPhysicalMaterial({ color: col(T3, 0xffa800), roughness: .3, metalness: .1, clearcoat: 1, clearcoatRoughness: .08, emissive: col(T3, 0x7a3000), emissiveIntensity: .12, envMapIntensity: .6 });
    const root = new T3.Group(); scene.add(root);
    root.add(new T3.Mesh(g, gold));
    const face = new T3.Group(); root.add(face);
    const ink = new T3.MeshStandardMaterial({ color: col(T3, 0x2b1a05), roughness: .25 }), white = new T3.MeshBasicMaterial({ color: 0xffffff });
    [-1, 1].forEach(s => {
      const e = new T3.Mesh(new T3.SphereGeometry(.075, 20, 14), ink); e.scale.set(1, 1.45, .45); e.position.set(s * .19, .0, zAt(s * .19, 0)); face.add(e);
      const hl = new T3.Mesh(new T3.SphereGeometry(.026, 10, 8), white); hl.position.set(s * .19 + .025, .04, zAt(s * .19, 0) + .035); face.add(hl);
      const ck = new T3.Mesh(new T3.CircleGeometry(.075, 24), new T3.MeshBasicMaterial({ color: 0xff8a5b, transparent: true, opacity: .5 })); ck.position.set(s * .33, -.14, zAt(s * .33, -.14) - .006); ck.rotation.y = s * .25; face.add(ck);
    });
    const smile = new T3.Mesh(new T3.TorusGeometry(.085, .022, 10, 28, Math.PI), ink); smile.rotation.z = Math.PI; smile.position.set(0, -.12, zAt(0, -.12) - .004); face.add(smile);
    root.scale.setScalar(.95);
    const step = t => { root.rotation.y = -.42 + Math.sin(t * 1.1) * .38; root.rotation.x = -.14 + Math.sin(t * .8) * .07; root.rotation.z = Math.sin(t * .9) * .04; };
    return { renderer, scene, camera, cv, step };
  }


  // a chocolate-chip cookie with a bite out of it: thick, a little lumpy, baked darker at the rim; it turns and floats
  function cookie(T3, host) {
    const W = 170, H = 170, { renderer, scene, cv } = setup(T3, host, W, H, true);
    const camera = new T3.PerspectiveCamera(30, W / H, .1, 50); camera.position.set(0, .2, 5.6); camera.lookAt(0, 0, 0);
    const bites = [[Math.cos(.62) * 1.02, Math.sin(.62) * 1.02, .34], [Math.cos(.12) * 1.05, Math.sin(.12) * 1.05, .24]];
    const N = 160, sh = new T3.Shape();
    for (let i = 0; i < N; i++) {
      const th = i / N * Math.PI * 2, ux = Math.cos(th), uy = Math.sin(th);
      let r = 1 + Math.sin(th * 7) * .018 + Math.sin(th * 13 + 1) * .012;      // a hand-made edge
      bites.forEach(([cx, cy, br]) => { const b = ux * cx + uy * cy, d = b * b - (cx * cx + cy * cy) + br * br; if (d > 0) { const t = b - Math.sqrt(d); if (t < r) r = Math.max(.55, t); } });
      i ? sh.lineTo(ux * r, uy * r) : sh.moveTo(ux * r, uy * r);
    }
    sh.closePath();
    const g = new T3.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelThickness: .13, bevelSize: .12, bevelSegments: 5, curveSegments: 4 });
    g.translate(0, 0, -.13);
    // lumps on the top, and the rim baked a shade darker
    const pos = g.attributes.position, colr = [], base = col(T3, 0xC9873F), rim = col(T3, 0x8A4F1E), c = new T3.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), rr = Math.hypot(x, y);
      if (z > .12) pos.setZ(i, z + (Math.sin(x * 9) * Math.cos(y * 8) + Math.sin(x * 4 + y * 5)) * .02);
      c.copy(base).lerp(rim, Math.min(1, Math.max(0, (rr - .7) / .45))); colr.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T3.Float32BufferAttribute(colr, 3)); g.computeVertexNormals();
    const dough = new T3.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .35 });
    const root = new T3.Group(); scene.add(root);
    root.add(new T3.Mesh(g, dough));
    const choc = new T3.MeshPhysicalMaterial({ color: col(T3, 0x3B2314), roughness: .35, clearcoat: .4, envMapIntensity: .5 });
    const R = (a, b) => a + Math.random() * (b - a);
    [[-.45, .35], [.05, .55], [-.15, -.05], [.4, -.3], [-.5, -.4], [.15, -.65], [-.7, .02], [.35, .15], [-.2, .72], [.6, .45]].forEach(([x, y]) => {
      if (bites.some(([cx, cy, br]) => Math.hypot(x - cx, y - cy) < br + .12)) return;
      [-1, 1].forEach(side => { const ch = new T3.Mesh(new T3.DodecahedronGeometry(R(.1, .14), 0), choc); ch.position.set(x + R(-.04, .04), y + R(-.04, .04), side * .3); ch.scale.z = .8; ch.rotation.set(R(0, 3), R(0, 3), R(0, 3)); root.add(ch); });
    });
    // crumbs where the bite was
    for (let i = 0; i < 5; i++) { const cr = new T3.Mesh(new T3.DodecahedronGeometry(R(.025, .045), 0), dough); const [cx, cy, br] = bites[0], a = R(-1.2, 1.2) + Math.atan2(cy, cx); cr.position.set(cx + Math.cos(a) * (br + R(.06, .2)), cy + Math.sin(a) * (br + R(.06, .2)), R(-.2, .2)); root.add(cr); }
    root.scale.setScalar(.92);
    const step = t => { root.rotation.y = t * .9; root.rotation.x = -.35 + Math.sin(t * .8) * .12; root.rotation.z = Math.sin(t * .6) * .08; root.position.y = Math.sin(t * 1.4) * .08; };
    return { renderer, scene, camera, cv, step };
  }

  function stickman(T3, host) {
    const W = 190, H = 180, { renderer, scene, cv } = setup(T3, host, W, H, false);
    const camera = new T3.PerspectiveCamera(30, W / H, .1, 50); camera.position.set(0, .5, 8.2); camera.lookAt(0, .35, 0);
    const skin = new T3.MeshPhysicalMaterial({ color: col(T3, 0x6f9dff), roughness: .3, metalness: .05, clearcoat: .8, clearcoatRoughness: .1, emissive: col(T3, 0x1d4ed8), emissiveIntensity: .06, envMapIntensity: .45 });
    const up = new T3.Vector3(0, 1, 0);
    const limb = (a, b, r, parent) => {                       // a capsule from a to b
      const d = b.clone().sub(a), L = d.length();
      const c = new T3.Mesh(new T3.CylinderGeometry(r, r, L, 20, 1, true), skin);
      c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(up, d.normalize()); parent.add(c);
      [a, b].forEach(p => { const s = new T3.Mesh(new T3.SphereGeometry(r, 20, 14), skin); s.position.copy(p); parent.add(s); });
    };
    const V = (x, y, z) => new T3.Vector3(x, y, z || 0);
    const man = new T3.Group(); scene.add(man);
    const head = new T3.Mesh(new T3.SphereGeometry(.3, 36, 24), skin); head.position.set(0, 1.28, 0); man.add(head);
    limb(V(0, .9), V(0, .02), .1, man);                                     // body
    const arms = [-1, 1].map(s => {
      const g = new T3.Group(); g.position.set(0, .78, 0); man.add(g);
      limb(V(0, 0), V(s * .34, .3, .06), .085, g); limb(V(s * .34, .3, .06), V(s * .6, .7, .1), .085, g);
      const hand = new T3.Mesh(new T3.SphereGeometry(.13, 20, 14), skin); hand.position.set(s * .6, .7, .1); g.add(hand);
      return g;
    });
    const legs = [-1, 1].map(s => {
      const g = new T3.Group(); g.position.set(0, .02, 0); man.add(g);
      limb(V(0, 0), V(s * .2, -.45, .04), .095, g); limb(V(s * .2, -.45, .04), V(s * .4, -.92), .095, g);
      return g;
    });
    // water drops around them (no confetti)
    const COL = [0x60a5fa, 0xfbbf24, 0xf472b6, 0x4ade80, 0xa78bfa, 0xffffff, 0x8db8ff];
    const bits = Array.from({ length: 22 }, (_, i) => {
      const m = new T3.Mesh(new T3.SphereGeometry(.07, 14, 10), new T3.MeshPhysicalMaterial ? new T3.MeshPhysicalMaterial({ color: col(T3, 0x8fc8ff), roughness: .05, metalness: 0, transparent: true, opacity: .8, clearcoat: 1, emissive: col(T3, 0x2f6fed), emissiveIntensity: .25 }) : new T3.MeshStandardMaterial({ color: col(T3, 0x8fc8ff), transparent: true, opacity: .8 })); m.scale.set(1, 1.45, 1);   // water drops, not confetti
      const a = (i / 22) * Math.PI * 2, r = 1 + Math.random() * .6;
      m.userData = { x: Math.cos(a) * r, z: Math.sin(a) * .7 - .2, y0: Math.random() * 3, v: .45 + Math.random() * .35, rs: [Math.random() * 4, Math.random() * 4, Math.random() * 3] };
      scene.add(m); return m;
    });
    // the confetti hangs still around them, as in the drawing; only the person moves, a little
    bits.forEach((b, i) => { const u = b.userData, a = (i / bits.length) * Math.PI * 2; const top = Math.sin(a) > .5 && Math.abs(Math.cos(a)) < .5, jx = ((i * 37) % 11) / 11 - .5; b.position.set(Math.cos(a) * (1.35 + (i % 3) * .18) + (top ? Math.sign(Math.cos(a) || 1) * .75 : 0) + jx * .25, .5 + Math.sin(a) * 1.15 + jx * .2, -.3); b.rotation.set(u.rs[0], u.rs[1], u.rs[2]); });
    const step = t => {
      man.rotation.y = 0; man.position.y = Math.max(0, Math.sin(t * 2.2)) * .06;          // a small, happy bounce, facing you
      arms.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * Math.sin(t * 2.2) * .05; });
      head.rotation.y = 0;
      bits.forEach((b, i) => { b.rotation.z = b.userData.rs[2] + Math.sin(t * 1.2 + i) * .08; });
    };
    return { renderer, scene, camera, cv, step };
  }

  load().then(() => {
    const T3 = window.THREE, scenes = [];
    hosts.forEach(host => {
      try {
        const isStar = host.classList.contains('art-star'), isCookie = host.classList.contains('art-cookie'), s = isStar ? star(T3, host) : isCookie ? cookie(T3, host) : stickman(T3, host);
        if (isStar) host.insertBefore(s.cv, host.querySelector('.s3d')); else host.appendChild(s.cv);
        host.classList.add('gl'); s.host = host; s.step(0, 0); s.renderer.render(s.scene, s.camera); scenes.push(s);
      } catch (e) { /* keep the flat art */ }
    });
    if (reduce || !scenes.length) return;
    let last = performance.now();
    // draw only what is on screen: the onboarding screen in front, and the carousel slide in view (hidden ones cost nothing)
    const seen = el => {
      if (document.hidden || el.closest('[hidden]')) return false;
      const sc = el.closest('.ob-scr'); if (sc && !sc.classList.contains('on')) return false;
      const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)) return false;
      const sl = el.closest('.car-slide'); if (sl) { const q = sl.getBoundingClientRect(), v = (sl.closest('.ob-scr') || document.body).getBoundingClientRect(); if (q.right <= v.left + 4 || q.left >= v.right - 4) return false; }
      return true;
    };
    const tick = now => {
      const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
      scenes.forEach(s => { if (!seen(s.host)) return; s.step(t, dt); s.renderer.render(s.scene, s.camera); });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).catch(() => {});
})();
