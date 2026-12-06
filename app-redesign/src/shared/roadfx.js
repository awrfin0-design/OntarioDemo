/* Road variations. data-roadfx="spatial": the bubbles breathe, today steams little bubbles and splashes when tapped,
   and the zoomed-in day stands alone. data-roadfx="ground": a three.js ground under the road, with plants and small animals. */
(() => {
  const fx = document.documentElement.dataset.roadfx; if (!fx) return;
  const scr = document.getElementById('wscr'); if (!scr) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = () => scr.querySelector('.pp-map');
  if (fx === 'spatial') {
    // water: the map is a pool of moving caustics; a tap sends rings through it
    (function water() {
      const m = map(); if (!m) return;
      const cv = document.createElement('canvas'); cv.className = 'rf-water'; cv.setAttribute('aria-hidden', 'true');
      const gl = cv.getContext('webgl', { premultipliedAlpha: false, alpha: true }); if (!gl) return;
      m.insertBefore(cv, m.firstChild);
      // still water: deep blue, a slow sheen of sky on it, and rings where you touch
      const FS = `precision mediump float;uniform vec2 R;uniform float T;uniform vec4 P[6];
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      void main(){vec2 uv=gl_FragCoord.xy/R;vec2 p=uv*vec2(R.x/R.y,1.);float rip=0.;
      for(int k=0;k<6;k++){vec4 q=P[k];if(q.w<=0.)continue;float a=T-q.z;if(a<0.||a>3.)continue;float d=distance(gl_FragCoord.xy,q.xy)/R.y;float r=a*.22;
      rip+=sin((d-r)*90.)*exp(-pow((d-r)*18.,2.))*(1.-a/3.)*(1.-a/3.);}
      vec2 w=p*1.6+vec2(T*.012,T*.007)+rip*.05;float s=fb(w+fb(w*1.3+T*.02));
      vec3 deep=mix(vec3(.015,.05,.14),vec3(.04,.12,.28),uv.y*.9+.05);
      vec3 col=deep+vec3(.14,.26,.42)*smoothstep(.45,.85,s)*.55+vec3(.75,.88,1.)*pow(smoothstep(.62,.95,s),3.)*.18;
      col+=vec3(.7,.85,1.)*max(rip,0.)*.35-vec3(.05,.08,.12)*max(-rip,0.)*.6;
      gl_FragColor=vec4(col,1.);}`;
      const mk = (t, src) => { const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
      const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
      gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uP = gl.getUniformLocation(pr, 'P');
      const rip = new Float32Array(24); let ri = 0; const t0 = performance.now(); const now = () => (performance.now() - t0) / 1000;
      m.classList.add('wet');
      m.addEventListener('pointerdown', e => {
        const r = cv.getBoundingClientRect(), dpr = cv.width / Math.max(1, r.width);
        rip.set([(e.clientX - r.left) * dpr, (r.bottom - e.clientY) * dpr, now(), 1], (ri++ % 6) * 4);
      }, true);
      const draw = () => {
        requestAnimationFrame(draw); if (document.hidden || !m.offsetParent) return;
        const r = m.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1) * .5, w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h); gl.uniform2f(uR, w, h); gl.uniform1f(uT, reduce ? 4 : now()); gl.uniform4fv(uP, rip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      draw();
      lilies(m);
    })();
    // 3D lily pads resting on the water, a few with a flower; they drift and bob, and rock when the water is touched
    function lilies(m) {
      const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      if (!window.THREE && ![...document.scripts].some(x => x.src === SRC)) { const sc = document.createElement('script'); sc.src = SRC; document.head.appendChild(sc); }
      const wait = () => window.THREE ? build() : setTimeout(wait, 250); wait();
      function build() {
        const T3 = window.THREE, cv = document.createElement('canvas'); cv.className = 'rf-lily'; cv.setAttribute('aria-hidden', 'true');
        const wc = m.querySelector('.rf-water'); wc ? wc.after(cv) : m.insertBefore(cv, m.firstChild);
        let rr; try { rr = new T3.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { cv.remove(); return; }
        rr.setPixelRatio(Math.min(2, devicePixelRatio || 1));
        const sc = new T3.Scene(), cam = new T3.OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
        sc.add(new T3.HemisphereLight(0xcfe6ff, 0x0a1a3a, .9)); const sun = new T3.DirectionalLight(0xffffff, .8); sun.position.set(-2, 5, 3); sc.add(sun);
        // the leaf: a disc with a notch, a little thickness, veins painted on
        const tx = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
          const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#6FCB6A'); gr.addColorStop(.7, '#3E9B4F'); gr.addColorStop(1, '#2C7A3D'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
          g.strokeStyle = 'rgba(190,240,170,.35)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a + .2) * 60, 128 + Math.sin(a + .2) * 60, 128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); g.stroke(); }
          return new T3.CanvasTexture(c); })();
        const leafGeo = (() => { const sh = new T3.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, 1, .32, Math.PI * 2 - .02, false); sh.lineTo(0, 0);
          const g = new T3.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, curveSegments: 40 });
          const uv = g.attributes.uv, ps = g.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, ps.getX(k) * .5 + .5, ps.getY(k) * .5 + .5);
          g.rotateX(-Math.PI / 2); return g; })();
        const leafMat = new T3.MeshStandardMaterial({ map: tx, color: 0xa8b8a8, roughness: .5, metalness: 0 });
        const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,8,30,.55)'); gr.addColorStop(1, 'rgba(0,8,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
        const flower = () => { const f = new T3.Group(), pm = new T3.MeshStandardMaterial({ color: 0xffc2d9, roughness: .5, emissive: 0x552033, emissiveIntensity: .2 });
          for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const pe = new T3.Mesh(new T3.SphereGeometry(.16, 10, 8), pm); pe.scale.set(.55, .35, 1.25); const a = k / 7 * Math.PI * 2 + r * .45;
            pe.position.set(Math.cos(a) * (.16 - r * .07), .1 + r * .08, Math.sin(a) * (.16 - r * .07)); pe.rotation.y = -a + Math.PI / 2; pe.rotation.x = -.6 - r * .4; f.add(pe); }
          const c = new T3.Mesh(new T3.SphereGeometry(.07, 10, 8), new T3.MeshStandardMaterial({ color: 0xffd34d, emissive: 0x664400, emissiveIntensity: .3 })); c.position.y = .2; f.add(c); return f; };
        const SPOTS = [[.1, .14, .62, 1], [.9, .3, .5, 0], [.08, .56, .45, 0], [.92, .7, .66, 1], [.18, .9, .4, 0], [.86, .95, .5, 0]];
        const pads = SPOTS.map(([x, y, sz, fl], k) => {
          const g = new T3.Group(), lf = new T3.Mesh(leafGeo, leafMat); g.add(lf); if (fl) { const f = flower(); f.scale.setScalar(1.7); f.position.set(-.15, 0, .1); g.add(f); }
          const sd = new T3.Mesh(new T3.PlaneGeometry(2.6, 2.6), new T3.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })); sd.rotation.x = -Math.PI / 2; sd.position.set(.15, -.12, .2); g.add(sd);
          g.rotation.y = k * 1.7; sc.add(g); return { g, x, y, sz, ph: k * 1.3, rock: 0 };
        });
        m.addEventListener('pointerdown', e => { const r = m.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          pads.forEach(p => { const d = Math.hypot(p.x - px, (p.y - py) * r.height / r.width); if (d < .45) p.rock = Math.max(p.rock, 1 - d * 1.8); }); }, true);
        const t0 = performance.now();
        const loop = () => {
          requestAnimationFrame(loop); if (document.hidden || !m.offsetParent) return;
          const r = m.getBoundingClientRect(), w = r.width, h = r.height; if (!w || !h) return;
          if (cv._w !== w || cv._h !== h) { cv._w = w; cv._h = h; rr.setSize(w, h, false); cam.left = -w / 2; cam.right = w / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.updateProjectionMatrix(); }
          cam.position.set(0, 10, 7); cam.lookAt(0, 0, 0);
          const t = reduce ? 0 : (performance.now() - t0) / 1000, k = w / 7;
          pads.forEach(p => { p.rock *= .97; const s = p.sz * k;
            // map a screen spot onto the tilted water plane
            const sx = (p.x - .5) * w + Math.sin(t * .09 + p.ph) * 5, sy = (p.y - .5) * h + Math.cos(t * .07 + p.ph) * 4;
            p.g.position.set(sx, Math.sin(t * .8 + p.ph) * .8 * k * .02, sy / Math.sin(Math.atan2(10, 7)));
            p.g.scale.setScalar(s); p.g.rotation.y = p.ph * 1.7 + t * .03;
            p.g.rotation.x = Math.sin(t * 1.1 + p.ph) * .03 + Math.sin(t * 9) * .12 * p.rock; p.g.rotation.z = Math.cos(t * .9 + p.ph) * .03 + Math.cos(t * 8) * .1 * p.rock; });
          rr.render(sc, cam);
        };
        loop();
      }
    }
    // level up: no beam, a rush of bubbles fills the screen instead
    { const lb = scr.querySelector('.lu-bubbles'); if (lb) for (let i = 0; i < 40; i++) { const b = document.createElement('i'); b.className = 'rf-lb'; const z = 6 + Math.random() * 26; b.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;width:${z.toFixed(0)}px;height:${z.toFixed(0)}px;--d:${(Math.random() * 1.1).toFixed(2)}s;--t:${(1.3 + Math.random() * 1.4).toFixed(2)}s;--w:${(Math.random() * 40 - 20).toFixed(0)}px`; lb.appendChild(b); } }
    // past big buttons go grey once you're under way
    const tick = () => { const m = map(); if (m) { const s = m.querySelector('.pnode.day.yes,.pnode.day.no,.pdl.read'); m.classList.toggle('begun', !!s); } };
    // today steams: small bubbles rise off it
    setInterval(() => {
      tick(); if (reduce || document.hidden) return;
      const m = map(); if (!m || !m.offsetParent || m.classList.contains('pod')) return;
      const t = m.querySelector('.pnode.day.today'); if (!t) return;
      for (let i = 0; i < 2; i++) {
        const b = document.createElement('i'); b.className = 'rf-bub'; const s = 4 + Math.random() * 7;
        b.style.cssText = `--x:${(Math.random() * 44 - 22).toFixed(1)}px;--dx:${(Math.random() * 24 - 12).toFixed(1)}px;width:${s}px;height:${s}px;animation-delay:${(i * .35).toFixed(2)}s`;
        t.appendChild(b); setTimeout(() => b.remove(), 2600);
      }
    }, 700);
    // tap today: a splash first, then the zoom
    scr.addEventListener('click', e => {
      const n = e.target.closest && e.target.closest('.pnode.day.today'); if (!n || n.dataset.splashed || reduce) return;
      const m = map(); if (!m || m.classList.contains('pod')) return;
      e.stopPropagation(); e.preventDefault();
      n.classList.remove('rf-splash'); void n.offsetWidth; n.classList.add('rf-splash');
      for (let i = 0; i < 10; i++) { const d = document.createElement('i'); d.className = 'rf-drop'; const a = i / 10 * Math.PI * 2; d.style.cssText = `--tx:${(Math.cos(a) * 46).toFixed(1)}px;--ty:${(Math.sin(a) * 46 - 10).toFixed(1)}px`; n.appendChild(d); setTimeout(() => d.remove(), 700); }
      setTimeout(() => { n.dataset.splashed = '1'; n.click(); delete n.dataset.splashed; n.classList.remove('rf-splash'); }, 420);
    }, true);
  }
  if (fx === 'ground') {
    const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    const go = () => window.THREE ? ground() : setTimeout(go, 300);
    if (!window.THREE && ![...document.scripts].some(x => x.src === SRC)) { const s = document.createElement('script'); s.src = SRC; document.head.appendChild(s); }
    go();
  }

  function ground() {
    const T = THREE; let host = null, R = null, cam = null, scene = null, world = null, critters = [], t0 = performance.now(), raf = 0;
    function make(m) {
      host = document.createElement('div'); host.className = 'rf-ground'; m.prepend(host);
      R = new T.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); host.appendChild(R.domElement);
      scene = new T.Scene(); scene.fog = new T.Fog(0x0b1a3a, 9, 26);
      cam = new T.PerspectiveCamera(42, 1, .1, 60);
      scene.add(new T.HemisphereLight(0xcfe3ff, 0x1a3a1a, .9)); const sun = new T.DirectionalLight(0xffffff, .8); sun.position.set(3, 8, 4); scene.add(sun);
      world = new T.Group(); scene.add(world);
      const L = 120;
      // soil and grass either side, the path down the middle
      const gnd = new T.Mesh(new T.PlaneGeometry(24, L, 24, 120), new T.MeshLambertMaterial({ color: 0x2f6a34 }));
      const gp = gnd.geometry.attributes.position; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i); gp.setZ(i, Math.sin(i * 1.7) * .18 + Math.cos(i * .37) * .14); }
      gnd.geometry.computeVertexNormals(); gnd.rotation.x = -Math.PI / 2; gnd.position.z = -L / 2 + 6; world.add(gnd);
      
      for (let i = 0; i < 0; i++) { const st = new T.Mesh(new T.DodecahedronGeometry(.06 + Math.random() * .08, 0), new T.MeshLambertMaterial({ color: 0x8c7254 })); st.position.set((Math.random() - .5) * 14, .03, 6 - Math.random() * L); world.add(st); }
      const rnd = (a, b) => a + Math.random() * (b - a), side = () => (Math.random() < .5 ? -1 : 1) * rnd(1.3, 6);
      const mat = c => new T.MeshLambertMaterial({ color: c });
      for (let z = 4; z > -L + 8; z -= 1.1) {
        // grass tufts
        for (let k = 0; k < 3; k++) tuft(side(), z + rnd(-.5, .5));
        const r = Math.random();
        for (let k = 0; k < 2; k++) if (Math.random() < .35) pebble(side(), z);
        if (r < .2) plant(side(), z); else if (r < .4) fungus(side(), z); else if (r < .6) flower(side(), z);
        if (Math.random() < .12) ladybug(side(), z);
        if (Math.random() < .06) frog(side() * .9, z);
        if (Math.random() < .05) snail(side() * .8, z);
        if (Math.random() < .05) butterfly(side() * .6, z);
      }
      function tuft(x, z) { const g = new T.Group(); for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.ConeGeometry(.07, rnd(.5, .9), 3), mat([0x7be05a, 0x5cc94a, 0x9ef06a][i % 3])); const a = i / 5 * Math.PI * 2; b.position.set(Math.cos(a) * .1, .3, Math.sin(a) * .1); b.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); g.add(b); } g.position.set(x, 0, z); world.add(g); critters.push({ o: g, k: 'sway', p: Math.random() * 6 }); }
      function pebble(x, z) { const st = new T.Mesh(new T.DodecahedronGeometry(rnd(.08, .16), 0), mat(0x9a9a8c)); st.scale.y = .5; st.position.set(x, .03, z); world.add(st); }
      function plant(x, z) { const g = new T.Group(); const s = new T.Mesh(new T.CylinderGeometry(.03, .04, .7, 6), mat(0x3f9a3a)); s.position.y = .35; g.add(s); for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.SphereGeometry(.16, 8, 6), mat(0x6ed35a)); l.scale.set(1.4, .3, .7); l.position.set(Math.cos(i * 2.1) * .14, .3 + i * .16, Math.sin(i * 2.1) * .14); l.rotation.y = i * 2.1; g.add(l); } g.position.set(x, 0, z); g.scale.setScalar(rnd(.8, 1.6)); world.add(g); critters.push({ o: g, k: 'sway', p: Math.random() * 6 }); }
      function fungus(x, z) { const g = new T.Group(); const s = new T.Mesh(new T.CylinderGeometry(.06, .08, .3, 8), mat(0xf3e9d2)); s.position.y = .15; g.add(s); const c = new T.Mesh(new T.SphereGeometry(.34, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe8352a)); c.scale.y = .7; c.position.y = .28; g.add(c); for (let i = 0; i < 7; i++) { const d = new T.Mesh(new T.SphereGeometry(.055, 8, 6), mat(0xffffff)); const a = i * .9, rr = i ? .2 : 0; d.position.set(Math.cos(a) * rr, .5 - rr * .35, Math.sin(a) * rr); g.add(d); } g.position.set(x, 0, z); g.scale.setScalar(rnd(.7, 1.4)); world.add(g); }
      function flower(x, z) { const g = new T.Group(); const s = new T.Mesh(new T.CylinderGeometry(.02, .02, .5, 5), mat(0x3f9a3a)); s.position.y = .25; g.add(s); const col = [0xffd34d, 0xff8fb8, 0xb9a3ff, 0xffffff][Math.floor(Math.random() * 4)]; for (let i = 0; i < 5; i++) { const p = new T.Mesh(new T.SphereGeometry(.13, 8, 6), mat(col)); p.scale.y = .35; p.position.set(Math.cos(i * 1.256) * .16, .52, Math.sin(i * 1.256) * .16); g.add(p); } const c = new T.Mesh(new T.SphereGeometry(.09, 8, 6), mat(0xffa21a)); c.position.y = .56; g.add(c); g.position.set(x, 0, z); world.add(g); critters.push({ o: g, k: 'sway', p: Math.random() * 6 }); }
      function eyes(g, y, zf, sp, r) { const e = []; for (const sx of [-1, 1]) { const w = new T.Mesh(new T.SphereGeometry(r, 8, 6), mat(0xffffff)); w.position.set(sx * sp, y, zf); const p = new T.Mesh(new T.SphereGeometry(r * .55, 6, 4), mat(0x111111)); p.position.set(0, 0, r * .6); w.add(p); g.add(w); e.push(w); } return e; }
      function ladybug(x, z) { const g = new T.Group(); const b = new T.Mesh(new T.SphereGeometry(.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd9261c)); g.add(b); const h = new T.Mesh(new T.SphereGeometry(.07, 8, 6), mat(0x111111)); h.position.set(0, .03, .14); g.add(h); for (let i = 0; i < 4; i++) { const d = new T.Mesh(new T.SphereGeometry(.03, 6, 4), mat(0x111111)); d.position.set(i % 2 ? .06 : -.06, .1, i < 2 ? .04 : -.05); g.add(d); } const e = eyes(g, .06, .19, .035, .025); g.scale.setScalar(1.8); g.position.set(x, .02, z); g.rotation.y = Math.random() * 6; world.add(g); critters.push({ o: g, k: 'crawl', e, p: Math.random() * 6, x, z }); }
      function frog(x, z) { const g = new T.Group(); const b = new T.Mesh(new T.SphereGeometry(.22, 12, 10), mat(0x4cc14a)); b.scale.set(1, .7, 1.1); b.position.y = .16; g.add(b); const e = eyes(g, .34, .12, .1, .07); g.scale.setScalar(1.5); g.position.set(x, 0, z); g.rotation.y = x > 0 ? -1 : 1; world.add(g); critters.push({ o: g, k: 'hop', e, p: Math.random() * 6 }); }
      function snail(x, z) { const g = new T.Group(); const sh = new T.Mesh(new T.TorusGeometry(.12, .07, 8, 16), mat(0xc98a3c)); sh.position.y = .2; g.add(sh); const b = new T.Mesh(new T.CylinderGeometry(.06, .06, .36, 8), mat(0xe8d5a8)); b.rotation.x = Math.PI / 2; b.position.set(0, .06, .04); g.add(b); const e = eyes(g, .22, .2, .04, .03); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; world.add(g); critters.push({ o: g, k: 'blink', e, p: Math.random() * 6 }); }
      function butterfly(x, z) { const g = new T.Group(); const col = [0xffb02e, 0x7fc8ff, 0xff7ad0][Math.floor(Math.random() * 3)]; const w = []; for (const sx of [-1, 1]) { const m = new T.Mesh(new T.CircleGeometry(.14, 10), new T.MeshLambertMaterial({ color: col, side: T.DoubleSide })); m.position.x = sx * .12; const p = new T.Group(); p.add(m); g.add(p); w.push(p); } g.position.set(x, .9, z); world.add(g); critters.push({ o: g, k: 'fly', w, p: Math.random() * 6, x, z }); }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const m = map(); if (!m || !m.offsetParent) return;
      if (!host || !host.isConnected) { if (host) host.remove(); critters = []; make(m); }
      const w = m.clientWidth, h = m.clientHeight; if (R.domElement.width !== Math.round(w * R.getPixelRatio())) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      // follow the road's camera: --cam is how far up the road we look
      const pl = m.querySelector('.pp-plane'), cs = pl ? getComputedStyle(pl) : null, cv = cs ? parseFloat(cs.getPropertyValue('--cam')) || 0 : 0, z = cs ? parseFloat(cs.getPropertyValue('--z')) || 1 : 1;
      const tz = -((cv / 70) % 40) - 40;   // forward up the road walks the camera forward over the ground
      cam.position.set(0, 5.6 / z + 1.2, 5 / z + tz); cam.lookAt(0, 0, tz - 1.6);
      const t = (now - t0) / 1000;
      for (const c of critters) {
        if (c.k === 'sway') c.o.rotation.z = Math.sin(t * 1.3 + c.p) * .08;
        if (c.k === 'crawl') { c.o.position.x = c.x + Math.sin(t * .4 + c.p) * .4; c.o.position.z = c.z + Math.cos(t * .3 + c.p) * .3; c.o.rotation.y = t * .4 + c.p; }
        if (c.k === 'hop') { const s = (t * .6 + c.p) % 3; c.o.position.y = s < .4 ? Math.sin(s / .4 * Math.PI) * .25 : 0; }
        if (c.k === 'fly') { c.w[0].rotation.y = Math.sin(t * 14 + c.p) * 1.1; c.w[1].rotation.y = -c.w[0].rotation.y; c.o.position.set(c.x + Math.sin(t * .5 + c.p) * .8, .9 + Math.sin(t * 1.7 + c.p) * .2, c.z + Math.cos(t * .4 + c.p) * .6); }
        if (c.e) { const bl = ((t + c.p) % 3.4) < .12; c.e.forEach(e => { e.scale.y = bl ? .1 : 1; }); }
      }
      R.render(scene, cam);
    }
    raf = requestAnimationFrame(frame);
  }
})();
