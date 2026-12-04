/* Honesty, as kintsugi: a deep-blue glazed bowl that was broken and is mended with silver.
   Every honest answer (and every pledge you pay) mends it a little more, and the mended
   places become the strongest, brightest parts of it.
     Level 1        one broken shard
     Levels 2-41    the shards come back one at a time, joined with silver; the next one floats in
     Level 42       whole again
     Levels 43-99   stronger: the seams thicken and brighten, fine silver veins spread through
                    the glaze, a silver rim, a silver foot, then a soft glow and glints
   Needs three.js r128 on window.THREE. Usage:
     const k = LeverageKintsugi.mount(hostElement, { level: 1 }); k.setLevel(37); */
(() => {
  const NAMES = [[1, 'Shard'], [6, 'Fragments'], [18, 'Mending'], [42, 'Whole'], [60, 'Silver-veined'], [80, 'Unbreakable']];
  const nameFor = lv => NAMES.filter(n => lv >= n[0]).pop()[1];
  const WHOLE = 42;

  function mount(host, opts = {}) {
    const T = window.THREE; if (!T) throw new Error('three.js missing');
    const W = host.clientWidth || 400, H = host.clientHeight || 400, dpr = Math.min(2, window.devicePixelRatio || 1);
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(dpr); renderer.setSize(W, H);
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
    renderer.physicallyCorrectLights = true;
    host.appendChild(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, W / H, .1, 100);

    /* ---- a studio to reflect: dark navy all round with a few hard white softboxes, so the silver reads as metal ---- */
    const pmrem = new T.PMREMGenerator(renderer);
    const env = new T.Scene();
    const sky = new T.SphereGeometry(20, 32, 16), cols = [];
    for (let i = 0; i < sky.attributes.position.count; i++) {
      const y = sky.attributes.position.getY(i) / 20, c = new T.Color('#050B1E').lerp(new T.Color('#2A4590'), Math.max(0, y) * .8);
      cols.push(c.r, c.g, c.b);
    }
    sky.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    env.add(new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    // mostly white softboxes, with a cool cyan and a soft violet one, so the silver picks up some colour
    [[0, 10, 3, 9, 3, 6, 1, 1, 1.06], [-9, 4, 1, 2, 9, 5, .75, .95, 1.2], [9, 3, 2, 2, 7, 4, 1.05, .9, 1.2], [2, 1, -10, 10, 1.2, 4, 1, 1, 1.06], [-3, -6, 6, 6, 1, 1.5, .8, .9, 1.2], [5, 6, 7, 5, .6, 7, 1, 1, 1], [-6, 7, 6, .6, 5, 6, 1, 1, 1]].forEach(([x, y, z, w, h, k, cr, cg, cb]) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k * cr, k * cg, k * cb), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    });
    scene.environment = pmrem.fromScene(env, .02).texture;
    const key = new T.DirectionalLight('#ffffff', 2.2); key.position.set(3, 6, 4); scene.add(key);
    const rim = new T.DirectionalLight('#8DB8FF', 1.4); rim.position.set(-4, 2, -3); scene.add(rim);
    scene.add(new T.HemisphereLight('#BFD5FF', '#050B1E', .35));

    /* ---- the bowl: a lathe profile (r, y), sampled evenly along its length ---- */
    const PROF = [[0, .07], [.36, .07], [.43, .0], [.5, .05], [.7, .2], [.88, .44], [.98, .72], [1.01, .95], [.99, 1.07]];
    const curve = new T.SplineCurve(PROF.map(p => new T.Vector2(p[0], p[1])));
    const U = 240, V = 72, TH = .065, Lp = curve.getLength();
    const pr = [], pn = [], ps = [];                                  // per row: point, outward normal, arc length
    for (let j = 0; j <= V; j++) {
      const t = j / V, p = curve.getPointAt(t), d = curve.getTangentAt(t);
      pr.push(p); pn.push(new T.Vector2(d.y, -d.x).normalize()); ps.push(t * Lp);
    }
    // any point on the bowl by (u around, v along the profile), both in grid units and fractional
    const prof = v => { const j0 = Math.max(0, Math.min(V - 1, Math.floor(v))), f = Math.max(0, Math.min(1, v - j0)); return { p: pr[j0].clone().lerp(pr[j0 + 1], f), n: pn[j0].clone().lerp(pn[j0 + 1], f).normalize() }; };
    const at = (u, v, inner, push = 0) => { const a = u / U * Math.PI * 2, { p, n } = prof(v), k = inner ? -TH - push : push, r = p.x + n.x * k; return new T.Vector3(r * Math.cos(a), p.y + n.y * k, r * Math.sin(a)); };
    const nrm = (u, v, inner) => { const a = u / U * Math.PI * 2, { n } = prof(v), s = inner ? -1 : 1; return new T.Vector3(n.x * Math.cos(a) * s, n.y * s, n.x * Math.sin(a) * s); };

    /* ---- where it broke: noisy Voronoi on the bowl's surface (the same break every time) ---- */
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rAt = s => pr[Math.min(V, Math.max(0, Math.round(s / Lp * V)))].x;
    function dist(a1, s1, a2, s2) {
      let da = Math.abs(a1 - a2); if (da > Math.PI) da = Math.PI * 2 - da;
      const r = (rAt(s1) + rAt(s2)) / 2 + .05, dx = da * r, ds = s1 - s2;
      return Math.sqrt(dx * dx + ds * ds);
    }
    const seeds = (n, minD) => {
      const out = [];
      for (let tries = 0; out.length < n && tries < 8000; tries++) {
        const s = Math.sqrt(rnd()) * Lp, a = rnd() * Math.PI * 2;
        if (rnd() > rAt(s) + .15) continue;                           // by area: fewer near the centre
        if (out.every(o => dist(o.a, o.s, a, s) > minD)) out.push({ a, s });
      }
      return out;
    };
    const ph = Array.from({ length: 6 }, () => rnd() * 6.28);
    const wob = (a, s, k) => k * (Math.sin(a * 7 + ph[0] + s * 5) * .5 + Math.sin(a * 17 + ph[1] - s * 11) * .3 + Math.sin(s * 23 + ph[2] + a * 3) * .2);
    function owners(S, amp) {
      const own = new Int16Array(U * V);
      for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
        const a = (i + .5) / U * Math.PI * 2, s = (ps[j] + ps[j + 1]) / 2;
        let best = 0, bd = 1e9;
        S.forEach((o, k) => { const d = dist(a, s, o.a, o.s) + wob(a + k, s, amp); if (d < bd) { bd = d; best = k; } });
        own[j * U + i] = best;
      }
      return own;
    }
    const big = seeds(14, .5), own = owners(big, .07), K = big.length;

    /* ---- the break lines: the grid edges between two pieces, chained into lines ---- */
    function lines(ownA, filter) {
      const edges = new Map();
      const add = (x, y, v1, v2) => { if (!filter(x, y)) return; const key = x < y ? x + ':' + y : y + ':' + x; (edges.get(key) || edges.set(key, []).get(key)).push([v1, v2]); };
      for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
        const o = ownA[j * U + i], r = ownA[j * U + (i + 1) % U];
        if (r !== o) add(o, r, [(i + 1) % U, j], [(i + 1) % U, j + 1]);
        if (j + 1 < V) { const u = ownA[(j + 1) * U + i]; if (u !== o) add(o, u, [i, j + 1], [(i + 1) % U, j + 1]); }
      }
      const out = [], id = v => v[0] + ',' + v[1];
      edges.forEach((list, key) => {
        const adj = new Map();
        list.forEach(([a, b], n) => { [a, b].forEach(v => { (adj.get(id(v)) || adj.set(id(v), []).get(id(v))).push(n); }); });
        const used = new Set();
        const walk = start => { const pts = []; let cur = start; for (;;) { const nx = (adj.get(id(cur)) || []).find(m => !used.has(m)); if (nx == null) break; used.add(nx); const [a, b] = list[nx]; cur = id(a) === id(cur) ? b : a; pts.push(cur); } return pts; };
        list.forEach((e, n) => {
          if (used.has(n)) return; used.add(n);
          const fwd = walk(e[1]), back = walk(e[0]);
          const chain = back.reverse().concat([e[0], e[1]], fwd);
          if (chain.length >= 3) out.push({ key, chain });
        });
      });
      return out;
    }
    const unwrap = chain => { const out = [[chain[0][0], chain[0][1]]]; for (let i = 1; i < chain.length; i++) { let u = chain[i][0]; const pu = out[i - 1][0]; while (u - pu > U / 2) u -= U; while (pu - u > U / 2) u += U; out.push([u, chain[i][1]]); } return out; };
    // a moving average takes the stair-steps out (the ends stay put, so lines still meet)
    const relax = (pts, win, passes) => { let p = pts; for (let r = 0; r < passes; r++) p = p.map((q, i) => { if (i === 0 || i === p.length - 1) return q; const h = Math.min(win, i, p.length - 1 - i); let su = 0, sv = 0; for (let k = -h; k <= h; k++) { su += p[i + k][0]; sv += p[i + k][1]; } return [su / (2 * h + 1), sv / (2 * h + 1)]; }); return p; };

    // every grid vertex can move: the ones on a break slide onto the smooth line, so the pieces' edges and the silver agree
    const vu = new Float32Array(U * (V + 1)), vv = new Float32Array(U * (V + 1));
    for (let j = 0; j <= V; j++) for (let i = 0; i < U; i++) { vu[j * U + i] = i; vv[j * U + i] = j; }
    const corner = (i, j) => { const s = new Set(); [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].forEach(([x, y]) => { if (y >= 0 && y < V) s.add(own[y * U + ((x % U) + U) % U]); }); return s.size; };
    const main = lines(own, () => true).map(({ key, chain }) => {
      const sm = relax(unwrap(chain), 4, 3);
      chain.forEach(([i, j], n) => {
        if (corner(i, j) > 2 || j === 0) return;                      // where three pieces meet, it stays
        const k = j * U + i; vu[k] = sm[n][0]; vv[k] = j === V ? V : Math.max(0, Math.min(V, sm[n][1]));
      });
      return { key, chain };
    });
    const VX = (i, j, inner, push) => { const k = j * U + (i % U); let u = vu[k]; if (i === U && vu[k] < U / 2) u += U; return at(u, vv[k], inner, push); };
    const VN = (i, j, inner) => { const k = j * U + (i % U); return nrm(vu[k], vv[k], inner); };

    // the order they come back: the first is a piece of the rim, then always a neighbour of what's there
    const nb = Array.from({ length: K }, () => new Set());
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const o = own[j * U + i], r = own[j * U + (i + 1) % U], u = j + 1 < V ? own[(j + 1) * U + i] : o;
      if (r !== o) { nb[o].add(r); nb[r].add(o); } if (u !== o) { nb[o].add(u); nb[u].add(o); }
    }
    const first = big.map((o, k) => [k, o.s]).sort((x, y) => y[1] - x[1])[0][0];
    const order = [first], inSet = new Set([first]);
    while (order.length < K) {
      const cand = [...new Set([...inSet].flatMap(k => [...nb[k]]))].filter(k => !inSet.has(k)).sort((x, y) => big[y].s - big[x].s);
      const next = cand.length ? cand[Math.floor(rnd() * Math.min(2, cand.length))] : [...Array(K).keys()].find(k => !inSet.has(k));
      order.push(next); inSet.add(next);
    }
    const rank = new Int16Array(K); order.forEach((k, r) => { rank[k] = r; });
    const turn = big[first].a - Math.PI / 2 - .45;                     // the first piece faces you, a little to the side

    /* ---- the pieces: deep-blue glaze outside, white glaze inside, raw clay where it broke ---- */
    const mGlaze = new T.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: .25, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 });
    const mInner = new T.MeshPhysicalMaterial({ color: '#E3EAF7', roughness: .35, clearcoat: .7, clearcoatRoughness: .15, envMapIntensity: .8 });
    const mClay = new T.MeshStandardMaterial({ color: '#A79F92', roughness: .95, envMapIntensity: .4 });
    const mSilver = new T.MeshPhysicalMaterial({ color: '#EEF3FF', metalness: 1, roughness: .12, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 2.6, emissive: new T.Color('#9CC2FF'), emissiveIntensity: .06 });
    // a light that sweeps across the bowl, so the silver catches it and shines
    const sweep = new T.PointLight('#ffffff', 9, 6, 2); scene.add(sweep); let shine = .6;
    const bowl = new T.Group(); scene.add(bowl);
    const shards = [];
    for (let k = 0; k < K; k++) {
      const o = { p: [], n: [] }, inn = { p: [], n: [] }, cl = { p: [], n: [] };
      const quad = (B, a, b, c, d, na, nb2, nc, nd) => { [a, b, c, a, c, d].forEach(v => B.p.push(v.x, v.y, v.z)); [na, nb2, nc, na, nc, nd].forEach(v => B.n.push(v.x, v.y, v.z)); };
      const flat = (B, a, b, c, d) => { const n = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(d, a)).normalize(); quad(B, a, b, c, d, n, n, n, n); };
      const cen = new T.Vector3(); let cnt = 0;
      for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
        if (own[j * U + i] !== k) continue;
        const a = VX(i, j), b = VX(i + 1, j), c = VX(i + 1, j + 1), d = VX(i, j + 1);
        quad(o, a, d, c, b, VN(i, j), VN(i, j + 1), VN(i + 1, j + 1), VN(i + 1, j));
        const ai = VX(i, j, 1), bi = VX(i + 1, j, 1), ci = VX(i + 1, j + 1, 1), di = VX(i, j + 1, 1);
        quad(inn, ai, bi, ci, di, VN(i, j, 1), VN(i + 1, j, 1), VN(i + 1, j + 1, 1), VN(i, j + 1, 1));
        cen.add(a); cnt++;
        if (own[j * U + (i + 1) % U] !== k) flat(cl, b, c, ci, bi);
        if (own[j * U + (i + U - 1) % U] !== k) flat(cl, d, a, ai, di);
        if (j + 1 >= V) flat(cl, d, c, ci, di); else if (own[(j + 1) * U + i] !== k) flat(cl, c, d, di, ci);
        if (j > 0 && own[(j - 1) * U + i] !== k) flat(cl, a, b, bi, ai);
      }
      const g = new T.Group();
      [[o, mGlaze], [inn, mInner], [cl, mClay]].forEach(([B, m]) => {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3));
        if (m === mGlaze) {   // deep navy at the foot to bright cobalt at the rim
          const lo = new T.Color('#0A1F5C'), hi = new T.Color('#2F6FED'), c = new T.Color(), cs = [];
          for (let n = 1; n < B.p.length; n += 3) { c.copy(lo).lerp(hi, Math.pow(Math.min(1, Math.max(0, B.p[n] / 1.07)), .8)).convertSRGBToLinear(); cs.push(c.r, c.g, c.b); }
          geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
        }
        g.add(new T.Mesh(geo, m));
      });
      g.userData = { home: cen.multiplyScalar(1 / Math.max(1, cnt)), k };
      bowl.add(g); shards.push(g);
    }
    // a silver lip on the rim and a silver foot, once it's strong
    const ring = (v, inner, push, r) => { const pts = []; for (let i = 0; i < U; i += 2) pts.push(at(i, v, inner, push)); return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), U, r, 8, true), mSilver); };
    const lip = ring(V, 0, -TH / 2, .045); bowl.add(lip);
    const foot = ring(V * .17, 0, .01, .03); bowl.add(foot);

    /* ---- the seams: silver along the same smooth lines, outside and inside ---- */
    const tubeOf = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.min(500, pts.length * 3), r, 7, false);
    const seamMeshes = [];
    main.forEach(({ key, chain }) => {
      const [a, b] = key.split(':').map(Number), g = new T.Group();
      [0, 1].forEach(inner => {
        let pu = null;
        const pts = chain.map(([i, j]) => { const k = j * U + i; let u = vu[k]; if (pu != null) { while (u - pu > U / 2) u -= U; while (pu - u > U / 2) u += U; } pu = u; return at(u, vv[k], inner, .006); });
        const m = new T.Mesh(tubeOf(pts, .026), mSilver); m.userData.pts = pts; g.add(m);
      });
      g.userData = { when: Math.max(rank[a], rank[b]) }; bowl.add(g); seamMeshes.push(g);
    });
    // fine veins: a finer break inside each piece, mended in silver as it grows stronger (outside only)
    seed = 99;
    const small = seeds(60, .22), own2 = owners(small, .05), mixed = new Int32Array(U * V);
    for (let n = 0; n < U * V; n++) mixed[n] = own[n] * 1000 + own2[n];
    const veinMeshes = [];
    lines(mixed, (x, y) => Math.floor(x / 1000) === Math.floor(y / 1000)).forEach(({ chain }) => {
      if (chain.length < 10) return;
      const sm = relax(unwrap(chain), 5, 3);
      // a vein runs along most of the line, as if the crack was still spreading
      const cut = Math.max(8, Math.round(sm.length * (.8 + rnd() * .2)));
      const m = new T.Mesh(tubeOf(sm.slice(0, cut).map(([u, v]) => at(u, Math.min(V - .5, v), 0, .004)), .011), mSilver);
      m.userData.t = rnd(); bowl.add(m); veinMeshes.push(m);
    });

    // a soft halo far behind for the last levels, and a few glints
    const halo = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(191,213,255,.45)'); g.addColorStop(.4, 'rgba(95,148,250,.16)'); g.addColorStop(1, 'rgba(47,111,237,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false }));
      s.scale.set(6, 6, 1); s.renderOrder = -10; scene.add(s); return s;
    })();
    const glints = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.translate(32, 32); x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(2, -2, 30, 0); x.quadraticCurveTo(2, 2, 0, 30); x.quadraticCurveTo(-2, 2, -30, 0); x.quadraticCurveTo(-2, -2, 0, -30); x.fill();
      const tex = new T.CanvasTexture(c), grp = new T.Group();
      // glints sit on the silver (on seams, on the outside, facing you)
      const spots = [[.18, .55], [.32, .8], [.45, .35], [.58, .62], [.7, .88], [.82, .45], [.1, .9], [.5, .97]];
      spots.forEach(([fu, fv], n) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.userData = { f: n / spots.length, fu, fv }; grp.add(s); });
      scene.add(grp); return grp;
    })();

    /* ---- one level, start to finish ---- */
    let aimLocal = new T.Vector3(0, .28, 0), aimMix = 1;
    let level = 1, spin = opts.spin || 0, target = new T.Vector3(0, .45, 0), dist0 = 1;
    function setLevel(lv) {
      level = Math.max(1, Math.min(99, Math.round(lv)));
      const per = (WHOLE - 1) / (K - 1), placed = level >= WHOLE ? K : 1 + Math.floor((level - 1) / per);
      const near = level >= WHOLE ? 1 : ((level - 1) / per) % 1;   // how close the next piece has come
      const cen = new T.Vector3(); let n = 0;
      shards.forEach(g => {
        const r = rank[g.userData.k], h = g.userData.home, out = new T.Vector3(h.x, 0, h.z).normalize();
        g.visible = r < placed || (r === placed && level < WHOLE);
        if (!g.visible) return;
        if (r < placed) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); cen.add(h); n++; return; }
        const far = 1 - near;
        g.position.copy(out.multiplyScalar(.05 + far * .12)).add(new T.Vector3(0, .12 + far * .4, 0));
        g.rotation.set(far * .25, far * .15, far * -.15);
        cen.add(h).add(new T.Vector3(0, .12 + far * .4, 0)); n++;
      });
      const st = level <= WHOLE ? 0 : (level - WHOLE) / (99 - WHOLE);          // strength after whole: 0 -> 1
      seamMeshes.forEach(g => { g.visible = g.userData.when < placed; });
      thicken(Math.round(st * 5) / 5);
      mSilver.emissiveIntensity = .06 + Math.max(0, st - .45) * .5;
      mSilver.roughness = .12 - st * .06;
      const vf = Math.max(0, (level - 58) / 41);
      veinMeshes.forEach(m => { m.visible = m.userData.t < vf; });
      lip.visible = level >= 50; foot.visible = level >= 70;
      halo.visible = level >= 80; halo.material.opacity = Math.min(1, (level - 79) / 20) * .9;
      glints.children.forEach(s => { s.visible = level >= 90 && s.userData.f < (level - 89) / 10; });
      // with only a few pieces, the camera comes in on them
      const f = Math.min(1, (placed - 1) / 10);
      aimLocal = cen.multiplyScalar(1 / Math.max(1, n)); aimMix = f * f;
      dist0 = .88 + f * .12;
      render();
      return { level, name: nameFor(level), pieces: Math.min(K, placed), of: K };
    }
    const thickCache = new Map();
    function thicken(step) {
      seamMeshes.forEach(g => g.children.forEach(m => {
        if (!m.userData.geo0) m.userData.geo0 = m.geometry;
        if (!step) { m.geometry = m.userData.geo0; return; }
        const key = m.uuid + ':' + step;
        if (!thickCache.has(key)) thickCache.set(key, tubeOf(m.userData.pts, .026 * (1 + step * .45)));
        m.geometry = thickCache.get(key);
      }));
    }
    function render() {
      bowl.rotation.y = -turn + spin;
      target = aimLocal.clone().applyAxisAngle(new T.Vector3(0, 1, 0), bowl.rotation.y).lerp(new T.Vector3(0, .28, 0), aimMix);
      sweep.position.set(Math.cos(shine) * 2.4, 1.9, 1.6 + Math.sin(shine) * 1.2).add(target);
      const fit = Math.max(1, .95 / camera.aspect);
      camera.position.set(target.x, target.y + 2.65 * dist0 * fit, target.z + 4.8 * dist0 * fit); camera.lookAt(target);
      halo.position.copy(target).add(new T.Vector3(0, -.15, -4));
      glints.children.forEach(s => { const p = at(s.userData.fu * U * .5 + U * .1, s.userData.fv * V, 0, .05).applyAxisAngle(new T.Vector3(0, 1, 0), bowl.rotation.y); s.position.copy(p); s.scale.setScalar(.09 + (s.userData.f * 7 % 1) * .08); });
      renderer.render(scene, camera);
    }
    let raf = 0;
    if (opts.animate) { const loop = t => { spin = Math.sin(t / 7000) * .5; shine = .6 + Math.sin(t / 2200) * 1.4; glints.children.forEach((s, n) => { s.material.opacity = .45 + .55 * Math.sin(t / 300 + n * 1.7); }); render(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
    setLevel(opts.level || 1);
    return { setLevel, render, name: nameFor, dispose() { cancelAnimationFrame(raf); renderer.dispose(); renderer.domElement.remove(); } };
  }
  window.LeverageKintsugi = { mount, nameFor, WHOLE };
})();
