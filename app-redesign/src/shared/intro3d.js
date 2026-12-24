/* The loading scene in 3D, at sunset: a figure drops onto a lever, the seed is launched, lands and grows into a
   tree, all in silhouette against a painted sky, while the camera turns slowly around it. Everything is built
   here in code (no models, no images). LevIntro3D(root) loads three.js and resolves to { render(t) } once the
   scene is ready, or to null if it can't be shown, in which case the flat line scene plays as before. */
(() => {
  const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const load = () => window.THREE ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = SRC; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const ok = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } };

  window.LevIntro3D = root => (!ok() ? Promise.resolve(null) : load().then(() => build(root)).catch(() => null));

  function build(root) {
    const T = window.THREE, W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight;
    const R3 = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    R3.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R3.setSize(W, H);
    R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap; R3.outputEncoding = T.sRGBEncoding; R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.15;
    R3.domElement.className = 'sp-3d'; R3.domElement.setAttribute('aria-hidden', 'true');
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, W / H, .1, 2000);

    // ---------- the timeline (the same beats the sounds are timed to) ----------
    const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
    const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, eo = k => 1 - Math.pow(1 - k, 3), ei = k => k * k * k;
    const D = Math.PI / 180, rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const PX = 170, PY = 182, A0 = -24, A1 = 12, E = [70, 206];
    const at = (a, lx, ly) => { const r = a * D, c = Math.cos(r), n = Math.sin(r); return [PX + lx * c - ly * n, PY + lx * n + ly * c]; };
    const X = x => (x - 150) / 10, Y = y => (206 - y) / 10;   // drawing px (y down) -> world units, ground at y 0
    function state(t) {
      const k = eio(seg(t, 1.55, 1.75)), settle = seg(t, 1.75, 2.4);
      const a = (t < 1.55 ? A0 : lerp(A0, A1, k)) - 2.2 * Math.sin(settle * Math.PI) * (1 - settle);   // a damped settle, not a bounce
      const land = at(A0, 92, -3); let mx, my, pose;
      if (t < 1.55) { const f = ei(seg(t, .95, 1.55)); mx = land[0] + 4 * (1 - f); my = land[1] - 260 * (1 - f); pose = { arm: 150, c: 0 }; }
      else { const e = at(a, 92, -3); mx = e[0]; my = e[1]; pose = { arm: lerp(lerp(150, 25, seg(t, 1.55, 1.9)), 8, seg(t, 4.6, 5.4)), c: Math.sin(seg(t, 1.55, 2.15) * Math.PI) * .9 }; }
      const aL = lerp(A0, A1, eio(seg(1.6, 1.55, 1.75))), S0 = at(aL, -36, -6), C = [112, -150], f = seg(t, 1.6, 2.75);   // it rides the end as the plank starts to turn, then is thrown clear: a straight-time parabola is a true ballistic arc, and it leaves faster than the plank rises   // launched from the raised end once the plank has flipped let sx, sy;
      { const u = f, v = 1 - u; sx = v * v * S0[0] + 2 * v * u * C[0] + u * u * E[0]; sy = v * v * S0[1] + 2 * v * u * C[1] + u * u * E[1]; }
      if (t < 1.6) { const p = at(a, -36, -6); sx = p[0]; sy = p[1]; }
      return { a, mx, my, pose, sx, sy, ly: S0[1], f, seedOn: t < 2.95 ? 1 : 1 - seg(t, 2.95, 3.2), grow: eio(seg(t, 3.0, 5.2)), land: seg(t, 2.75, 3.6) };
    }

    // ---------- the world: sunset sky, stars, three ridges of hills ----------
    const SIL = 0x0A1020, sil = new T.MeshStandardMaterial({ color: SIL, roughness: .85 });
    scene.add(new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { sun: { value: new T.Vector3(-.35, .06, -1).normalize() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; uniform vec3 sun;
        float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float fbm(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * n3(p); p *= 2.03; a *= .5; } return v; }
        void main(){ vec3 d = normalize(vP); float h = d.y;
          vec3 c = mix(vec3(.10,.17,.34), vec3(.05,.10,.24), smoothstep(0.,.2,h)); c = mix(c, vec3(.024,.05,.13), smoothstep(.15,.7,h));
          // the Milky Way: a soft band of light across the sky, broken up by dark dust lanes
          vec3 G = normalize(vec3(.42, .52, .74)); float g = dot(d, G), band = exp(-g * g / .012), core = exp(-g * g / .0025);
          float cl = fbm(d * 7.) * .6 + fbm(d * 38.) * .55, dust = smoothstep(.45, .68, fbm(d * 13. + 3.)) * exp(-g * g / .004);
          vec3 mw = vec3(.5,.58,.85) * band * (.15 + .75 * cl * cl) + vec3(.95,.85,.72) * core * cl * .45 + vec3(.3,.36,.6) * exp(-g * g / .05) * .12;
          c += mw * (.55 - .45 * dust) * smoothstep(.0, .12, h);
          // fine stars, denser inside the band
          float st = 0.; for (int k = 0; k < 2; k++) { vec3 q = d * (150. + float(k) * 110.); vec3 ci = floor(q); float r = h3(ci + float(k) * 7.); vec3 fp = fract(q) - .5 - (vec3(h3(ci + 1.), h3(ci + 2.), h3(ci + 3.)) - .5) * .5; st += smoothstep(.2, 0., length(fp)) * step(.975 - band * .06, r) * (.4 + 1.6 * fract(r * 97.)); }
          c += vec3(.85,.9,1.) * st * smoothstep(0., .08, h);
          gl_FragColor = vec4(c,1.); }` })));
    scene.fog = new T.Fog(0x16264A, 40, 230);
    { const g = new T.BufferGeometry(), p = [], R = rnd(4); for (let i = 0; i < 400; i++) { const th = R() * 6.28, ph = .35 + R() * 1.0; p.push(Math.cos(th) * Math.cos(ph) * 800, Math.sin(ph) * 800, Math.sin(th) * Math.cos(ph) * 800); }
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); scene.add(new T.Points(g, new T.PointsMaterial({ color: 0xE6EEFF, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .9 }))); }
    [[70, 9, 0x0F1C3A, 3], [120, 16, 0x0D1932, 7], [190, 26, 0x0B1530, 11]].forEach(([d, h, c, s]) => {
      const R = rnd(s), geo = new T.PlaneGeometry(700, 60, 140, 1), P = geo.attributes.position, ph = [R() * 6, R() * 6, R() * 6];
      for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, P.getY(i) > 0 ? h * (.55 + .25 * Math.sin(x * .035 + ph[0]) + .15 * Math.sin(x * .09 + ph[1]) + .08 * Math.sin(x * .23 + ph[2])) : -2); }
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c })); m.position.set(0, 0, -d); scene.add(m);
    });
    scene.add(new T.HemisphereLight(0x8EA6E0, 0x0A1224, .55));
    const back = new T.DirectionalLight(0xB8CCFF, 1.3); back.position.set(-14, 6, -30); back.castShadow = true;
    Object.assign(back.shadow.camera, { left: -25, right: 25, top: 25, bottom: -10, near: 1, far: 120 }); back.shadow.mapSize.set(1024, 1024); scene.add(back);
    const fill = new T.DirectionalLight(0x5070B0, .4); fill.position.set(10, 8, 20); scene.add(fill);
    { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(.12, 'rgba(255,200,130,.9)'); gr.addColorStop(.4, 'rgba(255,130,90,.25)'); gr.addColorStop(1, 'rgba(255,110,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      const sun = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); sun.scale.set(70, 70, 1); sun.position.set(-90, 14, -260); }
    // the moon: a soft glow with a pale disc and faint grey seas, low over the hills
    { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), C = 256;
      let gr = g.createRadialGradient(C, C, 0, C, C, C); gr.addColorStop(0, 'rgba(210,225,255,.55)'); gr.addColorStop(.14, 'rgba(170,195,255,.28)'); gr.addColorStop(.45, 'rgba(120,150,230,.07)'); gr.addColorStop(1, 'rgba(100,130,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
      gr = g.createRadialGradient(C - 12, C - 12, 4, C, C, 46); gr.addColorStop(0, '#FBFCFF'); gr.addColorStop(1, '#D9E1F2'); g.fillStyle = gr; g.beginPath(); g.arc(C, C, 46, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(150,162,190,.35)'; [[-14, -10, 14], [12, 6, 11], [-4, 18, 8], [16, -16, 6], [-20, 12, 5]].forEach(([x, y, r]) => { g.beginPath(); g.arc(C + x, C + y, r, 0, 6.283); g.fill(); });
      const moon = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthWrite: false, fog: false, transparent: true })); moon.scale.set(80, 80, 1); moon.position.set(215, 78, -175); scene.add(moon); }
    const ground = new T.Mesh(new T.CircleGeometry(600, 64), new T.MeshLambertMaterial({ color: 0x0A141C })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    // ---------- a small still lake beside the tree, reflecting the sunset ----------
    const LK = { x: -9.5, z: 9.5, rx: 8, rz: 4.6, a: -60 * D }, uT = { value: 0 }, refl = [], RT = new T.WebGLRenderTarget(Math.round(W * .6), Math.round(H * .6)), uRes = { value: new T.Vector2(W * R3.getPixelRatio(), H * R3.getPixelRatio()) };   // long axis faces the camera
    const inLake = (x, z, k) => { const dx = x - LK.x, dz = z - LK.z, c = Math.cos(LK.a), n = Math.sin(LK.a), u = dx * c - dz * n, w = dx * n + dz * c; return (u / (LK.rx * k)) ** 2 + (w / (LK.rz * k)) ** 2 < 1; };
    { const sh = new T.Shape(), R = rnd(9); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.283, w = 1 + .09 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5 + R() * .3); const x = Math.cos(a) * LK.rx * w, y = Math.sin(a) * LK.rz * w; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
      const lake = new T.Mesh(new T.ShapeGeometry(sh, 48), new T.ShaderMaterial({ transparent: false, fog: false,
        uniforms: { sun: { value: new T.Vector3(-.35, .06, -1).normalize() }, uT, uR: { value: RT.texture }, uRes },
        vertexShader: 'varying vec3 vW; varying vec2 vL; void main(){ vL = position.xy; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `varying vec3 vW; varying vec2 vL; uniform vec3 sun; uniform float uT; uniform sampler2D uR; uniform vec2 uRes;
          vec3 sky(vec3 d){ float h = max(d.y,0.); vec3 c = mix(vec3(.10,.17,.34), vec3(.05,.10,.24), smoothstep(0.,.2,h)); c = mix(c, vec3(.024,.05,.13), smoothstep(.15,.7,h)); vec3 G = normalize(vec3(.42,.52,.74)); float g = dot(d,G); return c + vec3(.5,.58,.8) * exp(-g*g/.028) * .4; }
          void main(){ vec3 v = normalize(vW - cameraPosition);
            vec2 q = vW.xz; float r = sin(q.x*2.3 + uT*1.3)*.5 + sin(q.y*3.1 - uT*1.7 + q.x*.7)*.5 + sin((q.x+q.y)*5.7 + uT*2.2)*.25;
            vec3 n = normalize(vec3(r*.035, 1., cos(q.y*2.7 + uT)*.03));
            vec3 c = sky(reflect(v, n)) * 1.5;
            vec2 su = gl_FragCoord.xy / uRes; su.y = 1. - su.y; su.x += r * .006; su.y += r * .012;
            vec4 m = texture2D(uR, su); c = mix(c, vec3(.06,.04,.08), m.a * .92);
            float edge = length(vL / vec2(${LK.rx.toFixed(1)}, ${LK.rz.toFixed(1)}));
            c = mix(c, vec3(.05,.035,.07), smoothstep(.72, 1.05, edge) * .85);
            gl_FragColor = vec4(c, 1.); }` }));
      lake.rotation.x = -Math.PI / 2; const lg = new T.Group(); lg.add(lake); lg.position.set(LK.x, .02, LK.z); lg.rotation.y = LK.a; scene.add(lg);
      // a dark bank of pebbles and reeds round the water
      const rg = new T.ConeGeometry(.035, 1, 3); rg.translate(0, .5, 0); const reeds = [], RR = rnd(17);
      for (let i = 0; i < 90; i++) { const a = RR() * 6.283; if (Math.sin(a) < -.3 && RR() < .75) continue; const k = .97 + RR() * .12; const lx = Math.cos(a) * LK.rx * k, lz = -Math.sin(a) * LK.rz * k; reeds.push([LK.x + lx * Math.cos(LK.a) + lz * Math.sin(LK.a), LK.z - lx * Math.sin(LK.a) + lz * Math.cos(LK.a), .5 + RR() * 1.2, (RR() - .5) * .3]); }
      const rm = new T.InstancedMesh(rg, sil, reeds.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), Sc = new T.Vector3();
      reeds.forEach((r, i) => { Q.setFromEuler(new T.Euler(r[3], 0, r[3] * .7)); M4.compose(V.set(r[0], 0, r[1]), Q, Sc.set(1, r[2], 1)); rm.setMatrixAt(i, M4); }); rm.castShadow = true; scene.add(rm); refl.push(rm); }
    // ---------- soft green grass, warmed yellow by the low sun, swaying a little ----------
    { const g = new T.BufferGeometry(), C0 = new T.Color(0x24401A), C1 = new T.Color(0x86AE58), pos = [], col = [];
      [[-.06, 0], [.06, 0], [-.05, .4], [.05, .4], [-.03, .75], [.03, .75], [.005, 1]].forEach(([x, y]) => { pos.push(x, y, y * y * .12); const c = C0.clone().lerp(C1, y); col.push(c.r, c.g, c.b); });
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]); g.computeVertexNormals();
      const gm = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x060C08 });
      gm.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 ip = vec3(instanceMatrix[3]); float sw = sin(uT*1.2 + ip.x*.45 + ip.z*.3) + .4*sin(uT*2.5 + ip.x*1.3); transformed.x += sw * .08 * position.y * position.y; transformed.z += sw * .03 * position.y;'); };
      const N = 6000, gi = new T.InstancedMesh(g, gm, N), R = rnd(33), M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), Sc = new T.Vector3(), cc = new T.Color(); let n = 0;
      while (n < N) { const x = -28 + R() * 46, z = -20 + R() * 38; if (inLake(x, z, 1.08)) continue;
        if (Math.hypot(x + 3, z - 1.2) < .6 || Math.hypot(x + .6, z - 2.6) < .75) continue;
        const dc = Math.hypot(x + 30, z - 17) / 30, near = Math.min(1, Math.max(.35, dc)), h = (.14 + R() * .22) * near, w = (1.1 + R() * .9) * near;
        Q.setFromAxisAngle(V.set(0, 1, 0), R() * 6.283); M4.compose(V.set(x, 0, z), Q, Sc.set(w, h * (1 + R() * .3), w)); gi.setMatrixAt(n, M4);
        cc.setHSL(.25 + R() * .07, .4 + R() * .2, .26 + R() * .12); gi.setColorAt(n++, cc); }
      gi.receiveShadow = true; gi.frustumCulled = false; scene.add(gi); }
    // ---------- two little easter eggs from the garden: a sunflower and a fresh sprout, tiny next to the big tree ----------
    const EGG = [];
    { const stemM = new T.MeshStandardMaterial({ color: 0x3E7A2C, roughness: .7, emissive: 0x0E1A06 }), leafM = new T.MeshStandardMaterial({ color: 0x5DA53A, roughness: .6, emissive: 0x13240A, side: T.DoubleSide });
      const leaf = (s, ry, tilt) => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.5 * s, .35 * s, 1 * s, 0); sh.quadraticCurveTo(.5 * s, -.3 * s, 0, 0); const m = new T.Mesh(new T.ShapeGeometry(sh, 8), leafM); m.rotation.set(0, ry, tilt); return m; };
      // sunflower
      const sf = new T.Group(), st = new T.Mesh(new T.CylinderGeometry(.018, .026, .8, 6), stemM); st.position.y = .4; sf.add(st, leaf(.22, .3, .5), leaf(.2, 3.4, .6)); sf.children[1].position.y = .3; sf.children[2].position.y = .42;
      const head = new T.Group(); head.position.set(0, .82, 0); head.rotation.set(.25, -1.0, 0); sf.add(head);
      const petM = new T.MeshStandardMaterial({ color: 0xF2C230, roughness: .5, emissive: 0x3A2A00, side: T.DoubleSide });
      head.add(new T.Mesh(new T.CircleGeometry(.07, 16), new T.MeshStandardMaterial({ color: 0x4A2A12, roughness: .9, side: T.DoubleSide })));
      for (let i = 0; i < 14; i++) { const p = new T.Mesh(new T.CircleGeometry(.045, 8), petM); p.scale.set(.55, 1.2, 1); const a = i / 14 * 6.283; p.position.set(Math.cos(a) * .11, Math.sin(a) * .11, -.002); p.rotation.z = a - Math.PI / 2; head.add(p); }
      sf.position.set(-3, 0, 1.2); sf.scale.setScalar(1.4); sf.userData.s = 1.4; scene.add(sf); EGG.push([sf, 4.9]);
      // sprout: two round leaves on a short stem
      const sp = new T.Group(), s2 = new T.Mesh(new T.CylinderGeometry(.015, .02, .26, 6), stemM); s2.position.y = .13; sp.add(s2);
      const l1 = leaf(.18, 0, .35), l2 = leaf(.18, Math.PI, .35); l1.position.y = l2.position.y = .25; sp.add(l1, l2); sp.rotation.y = -1.05;
      sp.position.set(-.6, 0, 2.6); sp.userData.s = 2.3; { const soil = new T.Mesh(new T.CircleGeometry(.32, 20), new T.MeshLambertMaterial({ color: 0x2A1C12 })); soil.rotation.x = -Math.PI / 2; soil.position.y = .015; sp.add(soil); } scene.add(sp); EGG.push([sp, 5.3]);
      EGG.forEach(([o]) => { o.traverse(m => { if (m.isMesh) m.castShadow = true; }); refl.push(o); }); }


    // ---------- the lever ----------
    const shadowy = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
    const tri = new T.Shape(); tri.moveTo(0, 2.4); tri.lineTo(-1.15, 0); tri.lineTo(1.15, 0); tri.closePath();
    const ful = new T.Mesh(new T.ExtrudeGeometry(tri, { depth: 1.6, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }), sil); ful.position.set(X(PX), 0, -.8); scene.add(shadowy(ful));
    const pl = new T.Shape(); { const w = 14.8, h = .34, r = .17, x0 = -4.6; pl.moveTo(x0 + r, -h / 2); pl.lineTo(x0 + w - r, -h / 2); pl.quadraticCurveTo(x0 + w, -h / 2, x0 + w, 0); pl.quadraticCurveTo(x0 + w, h / 2, x0 + w - r, h / 2); pl.lineTo(x0 + r, h / 2); pl.quadraticCurveTo(x0, h / 2, x0, 0); pl.quadraticCurveTo(x0, -h / 2, x0 + r, -h / 2); }
    const plankG = new T.ExtrudeGeometry(pl, { depth: 1.3, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }); plankG.translate(0, 0, -.65);
    const pivot = new T.Group(); pivot.position.set(X(PX), Y(PY), 0); pivot.add(shadowy(new T.Mesh(plankG, sil))); scene.add(pivot);

    // ---------- the figure: rounded limbs between joints ----------
    const fig = new T.Group(); scene.add(fig);
    const limb = r => { const g = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(r, r, 1, 12), sil), s1 = new T.Mesh(new T.SphereGeometry(r, 12, 8), sil), s2 = s1.clone(); c.geometry.translate(0, .5, 0); g.add(c, s1, s2); g.userData = { c, s2 }; fig.add(shadowy(g)); return g; };
    const L = { thL: limb(.2), shL: limb(.17), thR: limb(.2), shR: limb(.17), uaL: limb(.14), faL: limb(.12), uaR: limb(.14), faR: limb(.12), neck: limb(.12) };
    const torso = shadowy(new T.Mesh(new T.CylinderGeometry(.48, .34, 1, 16), sil)); fig.add(torso);
    const head = shadowy(new T.Mesh(new T.SphereGeometry(.38, 20, 14), sil)); head.scale.set(1, 1.15, 1.05); fig.add(head);
    const up = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3();
    const place = (g, a, b) => { v1.set(a[0], a[1], a[2] || 0); v2.set(b[0], b[1], b[2] || 0); const d = v2.clone().sub(v1), len = d.length(); g.position.copy(v1); g.quaternion.setFromUnitVectors(up, d.normalize()); g.userData.c.scale.set(1, len, 1); g.userData.s2.position.set(0, len, 0); };
    function pose(P) {
      const c = P.c, hip = [0, 2.1 - c * .7], knee = k => [k * (.3 + c * .5), 1.05 - c * .2, .1 + c * .25], foot = k => [k * .42, 0, 0], sh = [0, hip[1] + 1.45];
      place(L.thL, [-.2, hip[1]], knee(-1)); place(L.shL, knee(-1), foot(-1)); place(L.thR, [.2, hip[1]], knee(1)); place(L.shR, knee(1), foot(1));
      const arm = k => { const a = P.arm * k * D, s = [k * .42, sh[1] - .05]; return [s, [s[0] + Math.sin(a) * .8, s[1] - Math.cos(a) * .8, .05], [s[0] + Math.sin(a * 1.15) * 1.55, s[1] - Math.cos(a * 1.15) * 1.55, .12]]; };
      const aL = arm(-1), aR = arm(1); place(L.uaL, aL[0], aL[1]); place(L.faL, aL[1], aL[2]); place(L.uaR, aR[0], aR[1]); place(L.faR, aR[1], aR[2]);
      torso.position.set(0, (hip[1] + sh[1]) / 2, 0); torso.scale.set(1, sh[1] - hip[1] + .2, .62);
      place(L.neck, [0, sh[1]], [0, sh[1] + .3]); head.position.set(0, sh[1] + .68, 0);
    }

    // ---------- the seed: the one bright thing in the scene ----------
    const seedMat = new T.MeshStandardMaterial({ color: 0xFFF0D0, emissive: 0xFFD9A0, emissiveIntensity: 2.2, roughness: .3, transparent: true });
    const seed = new T.Mesh(new T.SphereGeometry(.32, 20, 14), seedMat); seed.scale.set(.85, 1.1, .85); scene.add(seed);
    const seedLight = new T.PointLight(0xFFD8A0, 0, 7, 2); scene.add(seedLight);
    const trailGeo = new T.SphereGeometry(.14, 8, 6), trail = []; for (let i = 0; i < 28; i++) { const m = new T.Mesh(trailGeo, new T.MeshBasicMaterial({ color: 0xFFEBC8, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.scale.setScalar(1 - i / 30); scene.add(m); trail.push(m); }
    const ring = new T.Mesh(new T.RingGeometry(.92, 1, 64), new T.MeshBasicMaterial({ color: 0xFFD896, transparent: true, side: T.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(X(E[0]), .03, 0); scene.add(ring);

    // ---------- the tree: recursive 3D branching, grown depth by depth, with dark leaf masses ----------
    const TREE = (() => {
      const R = rnd(77), br = [], tips = [];
      (function grow(p0, dir, len, r, d, st) {
        const p1 = p0.clone().add(dir.clone().multiplyScalar(len)), en = st + .34 - d * .015;
        const geo = new T.CylinderGeometry(r * .7, r, 1, 8); geo.translate(0, .5, 0);
        const m = new T.Mesh(geo, sil); m.position.copy(p0); m.quaternion.setFromUnitVectors(up, dir); m.castShadow = true; scene.add(m); br.push({ m, len, st, en });
        if (d >= 5) { for (let i = 0; i < 4; i++) tips.push({ p: p1.clone().add(new T.Vector3((R() - .5) * 1.5, (R() - .3) * 1.1, (R() - .5) * 1.5)), s: .7 + R() * .7, st: en - .05 + R() * .35, rot: [R() * 6, R() * 6, R() * 6] }); return; }
        const n = d < 1 ? 2 : (R() < .35 ? 3 : 2), az0 = R() * 6.28;
        for (let i = 0; i < n; i++) {
          const tilt = (d < 1 ? 28 : 24 + R() * 16) * D, az = az0 + i * 6.28 / n + (R() - .5) * .6;
          const side = new T.Vector3(Math.cos(az), 0, Math.sin(az)), nd = dir.clone().multiplyScalar(Math.cos(tilt)).add(side.multiplyScalar(Math.sin(tilt))).add(new T.Vector3(0, .12, 0)).normalize();
          grow(p1, nd, len * (.74 + R() * .06), r * .66, d + 1, en - .06);
        }
      })(new T.Vector3(X(E[0]), 0, 0), new T.Vector3(.02, 1, 0).normalize(), 2.9, .38, 0, 0);
      const geo = new T.IcosahedronGeometry(.62, 1), P = geo.attributes.position, R2 = rnd(9);
      for (let i = 0; i < P.count; i++) { const k = .8 + R2() * .35; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * .8, P.getZ(i) * k); } geo.computeVertexNormals();
      const im = new T.InstancedMesh(geo, sil, tips.length); im.castShadow = true; scene.add(im);
      return { br, tips, im, end: Math.max(...tips.map(l => l.st + .3)) };
    })();
    const mm = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), ss = new T.Vector3();

    // ---------- fireflies once the tree is up ----------
    const ffBase = [], ffG = new T.BufferGeometry(); { const R = rnd(21); for (let i = 0; i < 40; i++) ffBase.push((R() - .5) * 16 + X(E[0]), R() * 6 + .3, (R() - .5) * 10); }
    ffG.setAttribute('position', new T.Float32BufferAttribute(ffBase.slice(), 3));
    const ff = new T.Points(ffG, new T.PointsMaterial({ color: 0xFFE9A8, size: .12, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); scene.add(ff);

    // mirror pass: the tree, the figure and the lever rendered from under the water, flat dark, into the lake's texture
    refl.push(ful, pivot, fig, TREE.im, ...TREE.br.map(b => b.m)); refl.forEach(o => o.traverse(m => m.layers.enable(1)));
    const mcam = cam.clone(), dark = new T.MeshBasicMaterial({ color: 0x000000 }); mcam.layers.set(1);
    function mirror(tx, ty) { mcam.position.set(cam.position.x, -cam.position.y, cam.position.z); mcam.lookAt(tx, -ty, 0);
      const bg = scene.background, fogS = scene.fog, cc = R3.getClearColor(new T.Color()), ca = R3.getClearAlpha(); scene.overrideMaterial = dark; scene.fog = null; R3.setClearColor(0, 0); R3.shadowMap.autoUpdate = false;
      R3.setRenderTarget(RT); R3.clear(); R3.render(scene, mcam); R3.setRenderTarget(null); scene.overrideMaterial = null; scene.fog = fogS; R3.setClearColor(cc, ca); R3.shadowMap.autoUpdate = true; }
    const fit = Math.max(1, .5 / (W / H));
    function render(t) {
      const s = state(t); uT.value = t;
      EGG.forEach(([o, t0]) => { const k = eo(seg(t, t0, t0 + .8)); o.visible = k > 0; o.scale.setScalar(Math.max(.001, k) * (o.userData.s || 1)); });
      pivot.rotation.z = -s.a * D;
      fig.visible = t > .95; pose(s.pose); fig.position.set(X(s.mx), Y(s.my), 0);
      seed.visible = s.seedOn > .01; seed.position.set(X(s.sx), Y(s.sy) + .3 - seg(t, 2.75, 3.1) * .3, 0); seed.rotation.z = s.f * 9; seedMat.opacity = s.seedOn;
      seedLight.position.copy(seed.position); seedLight.intensity = eo(seg(t, .2, .5)) * s.seedOn * 1.1 + (s.land > 0 && s.land < 1 ? (1 - s.land) * 2 : 0);
      trail.forEach((m, i) => { const tt = t - (i + 1) * .018; if (tt < 1.6 || s.seedOn <= 0) { m.visible = false; return; } const q = state(tt); if (q.sy > q.ly - 46) { m.visible = false; return; }   // no trail until the seed is clear above the plank
        m.visible = true; m.position.set(X(q.sx), Y(q.sy) + .3, 0); m.material.opacity = (1 - i / trail.length) * .6 * s.seedOn; });
      ring.visible = s.land > 0 && s.land < 1; ring.scale.setScalar(.4 + eo(s.land) * 4.2); ring.material.opacity = (1 - s.land) * .8;
      const G = s.grow * TREE.end;
      TREE.br.forEach(b => { const p = eo(cl((G - b.st) / (b.en - b.st))); b.m.visible = p > 0; b.m.scale.set(.5 + .5 * p, Math.max(.001, b.len * p), .5 + .5 * p); });
      TREE.tips.forEach((l, i) => { const k = l.s * 1.15 * eo(cl((G - l.st) / .3)) || .0001; ee.set(l.rot[0], l.rot[1], l.rot[2]); qq.setFromEuler(ee); ss.set(k, k, k); mm.compose(l.p, qq, ss); TREE.im.setMatrixAt(i, mm); });
      TREE.im.instanceMatrix.needsUpdate = true;
      const P = ffG.attributes.position, rise = seg(t, 4.6, 6.8) * 1.2; for (let i = 0; i < P.count; i++) { P.setY(i, ffBase[i * 3 + 1] + Math.sin(t * .6 + i) * .25 + rise); P.setX(i, ffBase[i * 3] + Math.sin(t * .3 + i * 1.7) * .3); } P.needsUpdate = true;
      ff.material.opacity = seg(t, 4.6, 5.4) * (.6 + .3 * Math.sin(t * 4));
      // the camera turns slowly around the scene and comes in a little as the tree grows
      const k = eio(seg(t, 0, 7.2)), az = lerp(-60, -48, k) * D, dist = lerp(47, 43, k) * fit, el = lerp(6, 3, k) * D, tx = lerp(0, -.2, k), ty = lerp(5.6, 5.4, k);
      cam.position.set(tx + Math.sin(az) * Math.cos(el) * dist, Math.max(.6, ty - 2.6 + Math.sin(el) * dist), Math.cos(az) * Math.cos(el) * dist); cam.lookAt(tx, ty, 0);
      mirror(tx, ty);
      R3.domElement.style.opacity = eo(seg(t, 0, .9));
      R3.render(scene, cam);
    }
    root.prepend(R3.domElement); render(0);
    return { render, el: R3.domElement };
  }
})();
