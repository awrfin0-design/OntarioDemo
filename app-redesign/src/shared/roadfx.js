/* Road variations. data-roadfx="spatial": the bubbles breathe, today steams little bubbles and splashes when tapped,
   and the zoomed-in day stands alone. data-roadfx="ground": a three.js ground under the road, with plants and small animals. */
(() => {
  const fx = document.documentElement.dataset.roadfx; if (!fx) return;
  const scr = document.getElementById('wscr'); if (!scr) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = () => scr.querySelector('.pp-map');
  if (fx === 'spatial') {
    // water: the map is a pool of moving caustics; a tap sends rings through it
    (window.__afterSplash || (f => f()))(function water() {
      const m = map(); if (!m) return;
      const cv = document.createElement('canvas'); cv.className = 'rf-water'; cv.setAttribute('aria-hidden', 'true');
      const gl = cv.getContext('webgl', { premultipliedAlpha: false, alpha: true }); if (!gl) return;
      m.insertBefore(cv, m.firstChild);
      // still water: deep blue, a slow sheen of sky on it, and rings where you touch
      // a pond with a breeze on it: wavelets driven by the wind (in gusts) catch the light and darken on their lee side;
      // a touch sends real rings out that bend the light as they pass, with smaller rings following the first
      const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R;uniform float T;uniform vec4 P[6];
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      float W(vec2 p){float t=T;float g=.5+.5*n(vec2(p.x*.6-t*.25,p.y*.6+t*.07));
        float w=sin(dot(p,vec2(.94,.34))*19.-t*1.6)*.5+sin(dot(p,vec2(.62,-.78))*27.-t*2.2)*.26+sin(dot(p,vec2(.17,.98))*13.-t*1.1)*.34;
        return g*w*(.45+.55*n(p*2.2+vec2(t*.18,t*.04)));}
      void main(){vec2 uv=gl_FragCoord.xy/R;vec2 p=uv*vec2(R.x/R.y,1.);float rip=0.;vec2 rg=vec2(0.);
      for(int k=0;k<6;k++){vec4 q=P[k];if(q.w<=0.)continue;float a=T-q.z;if(a<0.||a>3.5)continue;vec2 dv=(gl_FragCoord.xy-q.xy)/R.y;float d=length(dv);float r=a*.2;
        float fade=(1.-a/3.5)*(1.-a/3.5)/(1.+d*6.);float x=(d-r)*64.;float env=exp(-pow((d-r)*9.,2.));
        rip+=sin(x)*env*fade;rg+=normalize(dv+1e-4)*cos(x)*env*fade;}
      float e=.006;float h0=W(p);vec2 g=vec2(W(p+vec2(e,0.))-h0,W(p+vec2(0.,e))-h0)/e*.01+rg*.35;
      vec2 w=p*1.6+vec2(T*.012,T*.007)+g*1.2;float s=fb(w+fb(w*1.3+T*.02));
      vec3 deep=mix(vec3(.015,.05,.14),vec3(.04,.12,.28),uv.y*.9+.05);
      vec3 col=deep+vec3(.14,.26,.42)*smoothstep(.45,.85,s)*.5;
      float lit=dot(g,vec2(.55,.83));
      col+=vec3(.5,.72,1.)*smoothstep(.0,.6,lit*4.)*.24-vec3(.04,.07,.12)*smoothstep(.0,.6,-lit*4.);
      col+=vec3(.7,.86,1.)*max(rip,0.)*.4-vec3(.04,.07,.1)*max(-rip,0.)*.7;
      float gm=smoothstep(.42,.8,fb(p*1.4+vec2(T*.02,-T*.015)+g*.6));vec3 gc=mix(vec3(.25,.85,1.),vec3(.62,.45,1.),.5+.5*sin(T*.13+p.x*1.7));
      float cs=pow(1.-abs(2.*n(p*6.+g*2.5+vec2(T*.12,T*.08))-1.),9.);col+=gc*(gm*.065+cs*(.025+gm*.07))*(.85+.15*sin(T*.45+p.y*3.));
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
        // a tap on a bubble, a button or anything else you can touch is just that tap; only open water ripples
        if (e.target.closest && e.target.closest('button,[role="button"],a,input,label,.pnode,.pdl,.pp-ask,.pp-ring,.today-sq,.pod-nav,.pp-cal,.coach')) return;
        const r = cv.getBoundingClientRect(), dpr = cv.width / Math.max(1, r.width);
        rip.set([(e.clientX - r.left) * dpr, (r.bottom - e.clientY) * dpr, now(), 1], (ri++ % 6) * 4);
        rip.set([(e.clientX - r.left) * dpr, (r.bottom - e.clientY) * dpr, now() + .35, 1], (ri++ % 6) * 4);   // a smaller ring follows the first
      }, true);
      const draw = () => {
        requestAnimationFrame(draw); if (document.hidden) return;
        { const o = document.querySelector('[data-onb]'); if (o && !o.hidden) return; }
        if (!m.offsetParent || !m.getClientRects().length) return;
        const r = m.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1) * .5, w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h); gl.uniform2f(uR, w, h); gl.uniform1f(uT, reduce ? 4 : now()); gl.uniform4fv(uP, rip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      draw();
      // the lily pads are drawn once the road is actually on screen (they're only seen after the first tour), so nothing earlier stutters
      const lw = () => { const o = document.querySelector('[data-onb]'); if (m.getClientRects().length && m.offsetParent && !(o && !o.hidden)) (window.requestIdleCallback ? requestIdleCallback(() => lilies(m), { timeout: 1500 }) : setTimeout(() => lilies(m), 300)); else setTimeout(lw, 700); };
      lw();
    });
    // lily pads: real 3D (a curled, wavy leaf with veins and a wet gloss, lotus flowers, buds, water beads) rendered
    // once into pictures, then laid on the road's own plane so they drift with the map and keep clear of the road
    function lilies(m) {
      const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      if (!window.THREE && ![...document.scripts].some(x => x.src === SRC)) { const sc = document.createElement('script'); sc.src = SRC; document.head.appendChild(sc); }
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const wait = () => window.THREE ? go() : setTimeout(wait, 250); wait();
      function sprites() {
        const T3 = window.THREE, S = 300, cv = document.createElement('canvas'); cv.width = cv.height = S;
        let rr; try { rr = new T3.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch (e) { return []; }
        rr.setClearColor(0, 0);
        const cam = new T3.PerspectiveCamera(28, 1, .1, 50); cam.position.set(0, 4.6, 1.5); cam.lookAt(0, 0, .05);
        const C = (h, s2, l) => new T3.Color().setHSL(h, s2, l);
        function leaf(o) {
          const RN = 26, SN = 200, notch = o.notch, a0 = notch / 2, a1 = Math.PI * 2 - notch / 2, pos = [], col = [], idx = [];
          const VE = Array.from({ length: 17 }, (_, k) => a0 + (k + .5) / 17 * (a1 - a0));
          for (let r = 0; r <= RN; r++) for (let sI = 0; sI <= SN; sI++) {
            const u = r / RN, th = a0 + sI / SN * (a1 - a0), rad = u * (1 + .04 * Math.sin(th * 5 + o.ph) + .02 * Math.sin(th * 13));
            const curl = Math.pow(Math.max(0, (u - .72) / .28), 2) * o.curl * (.7 + .3 * Math.sin(th * 3 + o.ph));
            const y = .05 * u * u + curl + Math.sin(th * o.k + o.ph) * .035 * Math.pow(u, 3) - .03 * (1 - u);
            pos.push(Math.cos(th) * rad, y, Math.sin(th) * rad);
            // colour: a pale heart, rich green, darker towards the rim, a light lip; veins darker and a touch yellow
            let c = C(o.h, .62, .13 + .1 * (1 - u)).lerp(C(o.h - .03, .6, .3), Math.max(0, 1 - u * 3) * .6);
            let dv = 1e9; VE.forEach(a => dv = Math.min(dv, Math.abs(th - a - .08 * u)));
            if (dv * u < .01 && u > .08) c.lerp(C(o.h + .02, .5, .36), .5);
            if (u > .96) c.lerp(C(o.h - .08, .5, .28), .6);
            col.push(c.r, c.g, c.b);
          }
          for (let r = 0; r < RN; r++) for (let sI = 0; sI < SN; sI++) { const A = r * (SN + 1) + sI, B = A + SN + 1; idx.push(A, B, A + 1, B, B + 1, A + 1); }
          const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
          return new T3.Mesh(g, new T3.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .7, clearcoatRoughness: .25, side: T3.DoubleSide }));
        }
        function petal(len, wid, lift, c1, c2) {
          const g = new T3.PlaneGeometry(1, 1, 6, 10), p = g.attributes.position, col = [];
          for (let k = 0; k < p.count; k++) { const x = p.getX(k), v = p.getY(k) + .5, w = Math.sin(Math.PI * Math.pow(v, .8)) * wid * (1 - v * .25);
            p.setXYZ(k, x * w, Math.pow(v, 1.6) * lift * len, -v * len); const c = c1.clone().lerp(c2, v); col.push(c.r, c.g, c.b); }
          g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
          return new T3.Mesh(g, new T3.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, side: T3.DoubleSide }));
        }
        function lotus(open, white) {
          const f = new T3.Group(), wh = new T3.Color(1, .97, .98), pk = white ? new T3.Color(.86, .9, .8) : new T3.Color(.95, .32, .58);
          [[8, .62, .3, .55, 0], [8, .5, .26, .9, .4], [6, .36, .2, 1.4, .2]].forEach(([n, l, w, lift, off], ri) => {
            for (let k = 0; k < n; k++) { const pe = petal(l * (open ? 1 : .8), w, open ? lift : lift * 2.2, ri === 2 ? wh : pk.clone().lerp(wh, ri ? .45 : .2), pk); pe.rotation.y = k / n * Math.PI * 2 + off; f.add(pe); } });
          const st = new T3.Mesh(new T3.CylinderGeometry(.09, .11, .1, 16), new T3.MeshStandardMaterial({ color: 0xffd24a, emissive: 0x553300, emissiveIntensity: .3 })); st.position.y = .12; f.add(st);
          return f;
        }
        function toad() {
          const g = new T3.Group(), skin = new T3.MeshPhysicalMaterial({ color: 0x4d6326, roughness: .5, clearcoat: .4 }), belly = new T3.MeshStandardMaterial({ color: 0xc9c78a, roughness: .7 });
          const body = new T3.Mesh(new T3.SphereGeometry(.3, 24, 18), skin); body.scale.set(1, .62, 1.2); body.position.y = .17; g.add(body);
          const bl = new T3.Mesh(new T3.SphereGeometry(.26, 18, 12), belly); bl.scale.set(1, .4, 1.1); bl.position.set(0, .1, .04); g.add(bl);
          [-1, 1].forEach(sd => { const e = new T3.Mesh(new T3.SphereGeometry(.085, 14, 10), skin); e.position.set(sd * .14, .33, .22); g.add(e);
            const pu = new T3.Mesh(new T3.SphereGeometry(.045, 10, 8), new T3.MeshPhysicalMaterial({ color: 0x111111, roughness: .05, clearcoat: 1 })); pu.position.set(sd * .15, .37, .28); g.add(pu);
            const lg = new T3.Mesh(new T3.SphereGeometry(.13, 12, 10), skin); lg.scale.set(.7, .45, 1.3); lg.position.set(sd * .28, .1, -.12); g.add(lg);
            const ft = new T3.Mesh(new T3.SphereGeometry(.07, 10, 8), skin); ft.scale.set(1, .4, 1.4); ft.position.set(sd * .2, .05, .3); g.add(ft); });
          for (let k = 0; k < 9; k++) { const w = new T3.Mesh(new T3.SphereGeometry(.025, 8, 6), new T3.MeshStandardMaterial({ color: 0x4f6a28 })); const a = k * 2.4; w.position.set(Math.cos(a) * .17, .32, Math.sin(a) * .2 - .05); g.add(w); }
          return g;
        }
        function bead(x, z, r) { const b = new T3.Mesh(new T3.SphereGeometry(r, 18, 12), new T3.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: .02, transmission: .6, transparent: true, opacity: .75, clearcoat: 1 })); b.scale.y = .6; b.position.set(x, .12, z); return b; }
        const V = [
          { h: .29, curl: .2, k: 6, ph: .8, notch: .3, flower: 'pink' }, { h: .3, curl: .16, k: 5, ph: .3, notch: .28, beads: 1 },
          { h: .31, curl: .18, k: 5, ph: 2.7, notch: .26, flower: 'white' }, { h: .27, curl: .22, k: 7, ph: 1.2, notch: .32, toad: 1 },
          { h: .32, curl: .12, k: 4, ph: 2.1, notch: .24, bud: 1 }];
        const out = V.map(o => {
          const sc = new T3.Scene(); sc.add(new T3.HemisphereLight(0xbcd8ff, 0x061818, .55)); const sun = new T3.DirectionalLight(0xfff2da, 1); sun.position.set(-2.5, 4, 2); sc.add(sun);
          const rim = new T3.DirectionalLight(0x9cc8ff, .5); rim.position.set(2, 1, -3); sc.add(rim);
          const lf = leaf(o); lf.rotation.y = o.ph; sc.add(lf);
          if (o.flower) { const f = lotus(true, o.flower === 'white'); f.position.set(.12, .06, .1); f.scale.setScalar(.95); sc.add(f); }
          if (o.toad) { const t = toad(); t.position.set(-.05, .05, .05); t.rotation.y = .5; t.scale.setScalar(1.05); sc.add(t); }
          if (o.bud) { const f = lotus(false); f.position.set(-.1, .06, .15); f.scale.setScalar(.75); sc.add(f); }
          if (o.beads) [[.35, -.2, .05], [.42, -.1, .03], [-.3, .3, .04]].forEach(b => sc.add(bead(...b)));
          rr.render(sc, cam); return cv.toDataURL('image/png');
        });
        rr.dispose(); return out;
      }
      function go() {
        const SP = sprites(); if (!SP.length) return;
        const plane = m.querySelector('.pp-plane'); if (!plane) return;
        const pt = el => { const st = el.style, W = plane.clientWidth; const x = st.left.endsWith('%') ? parseFloat(st.left) / 100 * W : parseFloat(st.left), y = parseFloat(st.top); return isNaN(x) || isNaN(y) ? null : { x, y, big: el.matches('.pdl') }; };
        let sig = '';
        const place = () => {
          const pts = [...plane.querySelectorAll('.pnode,.pdl')].map(pt).filter(Boolean).sort((a, b) => a.y - b.y), W = plane.clientWidth;
          if (!pts.length || !W) return; const s2 = pts.length + ':' + W + ':' + pts[0].y + ':' + pts[pts.length - 1].y;
          let box = plane.querySelector('.rf-pads'); if (box && s2 === sig) return; sig = s2;
          if (!box) { box = document.createElement('div'); box.className = 'rf-pads'; box.setAttribute('aria-hidden', 'true'); plane.insertBefore(box, plane.firstChild); }
          // the road: each stop and points along the stretches between them
          const road = []; pts.forEach((p, k) => { road.push(p); const q = pts[k + 1]; if (q) for (let t = .2; t < 1; t += .2) road.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }); });
          const clear = (x, y, r) => road.every(p => Math.hypot(p.x - x, p.y - y) > r + (p.big ? 120 : 58));
          seed = 11; const html = [], y0 = pts[0].y - 260, y1 = pts[pts.length - 1].y + 260, placed = [];
          for (let y = y0, k = 0; y < y1; y += 200 + rnd() * 110, k++) {
            const sz = 54 + rnd() * 26;
            for (let tries = 0; tries < 8; tries++) {
              const x = W * (.05 + rnd() * .9), yy = y + (rnd() - .5) * 30;
              if (!clear(x, yy, sz / 2) || placed.some(p => Math.hypot(p.x - x, p.y - yy) < (p.s + sz) / 2 + 14)) continue;
              placed.push({ x, y: yy, s: sz }); const v = (placed.length - 1) % SP.length;
              html.push(`<i class="rf-pad" style="left:${x.toFixed(0)}px;top:${yy.toFixed(0)}px;width:${sz.toFixed(0)}px;--d:${(-rnd() * 100).toFixed(2)}s;--dx:${((rnd() - .5) * 220).toFixed(0)}px;--dy:${((rnd() - .5) * 180).toFixed(0)}px;--t:${(80 + rnd() * 50).toFixed(0)}s;--r:${(rnd() * 360).toFixed(0)}deg"><img src="${SP[v]}" alt=""></i>`);
              break;
            }
          }
          box.innerHTML = html.join('');
        };
        place(); new MutationObserver(() => requestAnimationFrame(place)).observe(plane, { childList: true });
        // the pads ride the breeze: a slow drift with the wind (the same way the wavelets run), stronger in the gusts,
        // a sway across it and a lazy turn; one leaving the pond on one side comes back in on the other
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const st = new WeakMap(); let last = performance.now(), dist = 0;
          const tick = now => {
            const dt = Math.min(.25, (now - last) / 1000); last = now;
            if (plane.isConnected && m.offsetParent) {
              const t = now / 1000, gust = .55 + .3 * Math.sin(t * .21) + .15 * Math.sin(t * .53 + 1.7); dist += dt * 15 * gust;
              const W = plane.clientWidth + 120;
              plane.querySelectorAll('.rf-pad').forEach((el, i) => {
                let o = st.get(el); if (!o) { o = { x0: parseFloat(el.style.left) || 0, sp: .7 + (i * .37 % 1) * .6, ph: i * 1.9, r: 0 }; st.set(el, o); }
                const run = dist * o.sp, x = ((o.x0 + 60 + run) % W + W) % W - 60 - o.x0, y = -x * .2 + Math.sin(t * .4 + o.ph) * 6 + Math.sin(t * .13 + o.ph) * 10;
                o.r = Math.sin(t * .17 + o.ph) * 18 + run * .05;
                el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${o.r.toFixed(1)}deg)`;
              });
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
        addEventListener('resize', () => { sig = ''; place(); });
        // a dragonfly now and then: it flies under the road, never over a button
        const df = document.createElement('i'); df.className = 'rf-fly'; df.setAttribute('aria-hidden', 'true');
        df.innerHTML = '<svg viewBox="0 0 60 60" width="34" height="34"><g class="wg"><ellipse cx="19" cy="24" rx="15" ry="4.2" transform="rotate(-18 30 26)"/><ellipse cx="41" cy="24" rx="15" ry="4.2" transform="rotate(18 30 26)"/><ellipse cx="19" cy="32" rx="13" ry="3.6" transform="rotate(14 30 30)"/><ellipse cx="41" cy="32" rx="13" ry="3.6" transform="rotate(-14 30 30)"/></g><rect x="28.6" y="22" width="2.8" height="30" rx="1.4" fill="#2E8C9A"/><circle cx="30" cy="21" r="3.2" fill="#3FB6C4"/></svg>';
        const wc = m.querySelector('.rf-water'); wc ? wc.after(df) : m.prepend(df);
        const flyBy = () => {
          if (!reduce && m.offsetParent) {
            const W = m.clientWidth, H = m.clientHeight, fromL = Math.random() < .5, y0 = H * (.15 + Math.random() * .7), y1 = H * (.15 + Math.random() * .7);
            const a = [fromL ? -40 : W + 40, y0], b = [W * (.3 + Math.random() * .4), (y0 + y1) / 2 + (Math.random() - .5) * 80], c = [fromL ? W + 40 : -40, y1];
            const ang = Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI + 90;
            df.animate([{ transform: `translate(${a[0]}px,${a[1]}px) rotate(${ang}deg)`, opacity: 0 }, { opacity: .8, offset: .15 },
              { transform: `translate(${b[0]}px,${b[1]}px) rotate(${ang + 20}deg)`, offset: .45 }, { transform: `translate(${b[0] + 6}px,${b[1] - 4}px) rotate(${ang + 20}deg)`, offset: .6 },
              { opacity: .8, offset: .85 }, { transform: `translate(${c[0]}px,${c[1]}px) rotate(${ang}deg)`, opacity: 0 }], { duration: 7000, easing: 'ease-in-out' });
          }
          setTimeout(flyBy, 14000 + Math.random() * 12000);
        };
        setTimeout(flyBy, 5000);
        // koi glide beneath the water now and then: an orange one, and a white one with orange patches
        const KOI = (body, spots) => `<svg viewBox="-6 0 52 112" width="30" height="72"><g class="kw">
          <g class="kt"><path d="M20 74 C12 84 7 97 9 109 C14 101 17 96 20 90 C23 96 26 101 31 109 C33 97 28 84 20 74Z" fill="${body}" opacity=".85"/></g>
          <path class="kfl" d="M10 34 C2 37 -2 45 0 50 C5 47 9 43 12 39Z" fill="${body}" opacity=".7"/><path class="kfr" d="M30 34 C38 37 42 45 40 50 C35 47 31 43 28 39Z" fill="${body}" opacity=".7"/>
          <path d="M20 4 C30 6 33 20 32 36 C31 54 26 70 20 80 C14 70 9 54 8 36 C7 20 10 6 20 4Z" fill="${body}"/>${spots}
          <circle cx="15" cy="14" r="1.8" fill="#1a1a1a"/><circle cx="25" cy="14" r="1.8" fill="#1a1a1a"/></g></svg>`;
        const fish = [KOI('#F2772E', '<path d="M14 30 C20 26 27 30 26 38 C22 42 15 40 14 30Z" fill="#FFD9B0" opacity=".7"/>'),
          KOI('#F4F1EA', '<path d="M12 22 C18 18 27 22 28 30 C22 34 14 32 12 22Z M16 46 C22 42 27 48 24 56 C19 58 15 54 16 46Z" fill="#E8612A"/>')].map(h => {
          const f = document.createElement('i'); f.className = 'rf-koi'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = h; return f; });
        // the koi live in the world (on the road's plane): they swim long, slow lines up or down the pond, through what you see, and on past it
        const life = () => !m.closest('.pp-intro') && !m.classList.contains('going') && !m.querySelector('.pdl.nudge') && !m.classList.contains('pod');
        const tm = [0, 0];
        const swim = k => {
          clearTimeout(tm[k]);
          const f = fish[k];
          if (!f.isConnected || f.parentNode !== plane) { const pb = plane.querySelector('.rf-pads'); pb ? plane.insertBefore(f, pb) : plane.prepend(f); }
          if (!reduce && m.offsetParent && life()) {
            const W = plane.clientWidth, mr = m.getBoundingClientRect();
            const seen = [...plane.querySelectorAll('.pnode')].filter(n => { const r = n.getBoundingClientRect(); return r.bottom > mr.top && r.top < mr.bottom; }).map(n => parseFloat(n.style.top)).filter(v => !isNaN(v));
            const cy = seen.length ? seen.reduce((a, b) => a + b, 0) / seen.length : plane.clientHeight / 2;
            const down = Math.random() < .5, span = 520 + Math.random() * 260;
            const P = [0, .33, .66, 1].map(t => [W * (.12 + Math.random() * .76), cy + (down ? -1 : 1) * span * (1 - 2 * t)]);
            const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI + 90;
            const kf = P.map((pt, n) => ({ transform: `translate(${pt[0].toFixed(0)}px,${pt[1].toFixed(0)}px) rotate(${ang(P[Math.max(0, n - 1)], P[Math.max(1, n)]).toFixed(0)}deg)`, offset: n / 3 }));
            kf[0].opacity = 0; kf[1].opacity = .45; kf[2].opacity = .45; kf[3].opacity = 0;
            f.getAnimations().forEach(x => x.cancel());
            f.animate(kf, { duration: 32000 + Math.random() * 14000, easing: 'linear' });
            tm[k] = setTimeout(() => swim(k), 36000 + Math.random() * 24000);
          } else tm[k] = setTimeout(() => swim(k), 3000);   // not on screen yet: look again soon
        };
        setTimeout(() => swim(0), 1500); setTimeout(() => swim(1), 9000);
        // the moment Next steps is accepted, the pond comes alive: one koi right away, the other soon after
        document.addEventListener('path:life', () => { setTimeout(() => swim(0), 1400); setTimeout(() => swim(1), 5200); });
        // touch the water near a pad and it rocks
        m.addEventListener('pointerdown', e => { plane.querySelectorAll('.rf-pad').forEach(p => { const r = p.getBoundingClientRect(); if (Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY) < 110) { p.classList.remove('rock'); void p.offsetWidth; p.classList.add('rock'); } }); }, true);
      }
    }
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
