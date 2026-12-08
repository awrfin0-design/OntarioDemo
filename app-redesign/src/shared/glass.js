/* Liquid glass for the day bubbles on the road.
   One WebGL canvas lies over the map; every frame it finds each day's coin on screen and draws a lens on it:
   a bright refracting rim, a specular glint, and a slow swirl of colour inside (curl-noise advection, a cheap stand-in
   for a Navier-Stokes fluid). The coin's number shows through the clear middle. A tap sends a ripple through it.
   No WebGL, or reduced motion: the CSS bubbles stay as they are. */
(() => {
  const scr = document.getElementById('wscr'); if (!scr) return;
  if (document.documentElement.dataset.roadfx === 'spatial') return;   // the water road draws its own bubbles
  const map = scr.querySelector('[data-pp-map]'); if (!map) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'); cv.className = 'pp-glass'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return;
  map.appendChild(cv); map.classList.add('glass-on');

  const N = 24, BLACK = document.documentElement.dataset.skin === 'black';
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R;uniform float T;uniform int n;uniform vec4 C[${N}];uniform vec3 RP;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
// curl of a noise field: a divergence-free velocity, so the colour swirls like a liquid instead of smearing
vec2 curl(vec2 p){float e=.08;float a=fbm(p+vec2(0,e)),b=fbm(p-vec2(0,e)),c=fbm(p+vec2(e,0)),d=fbm(p-vec2(e,0));return vec2(a-b,d-c)/(2.*e);}
vec3 tint(float s){
  if(s<.5)return ${BLACK ? 'vec3(.05,.06,.09)' : 'vec3(.40,.62,1.)'};      // a day ahead: blue glass (or obsidian)
  if(s<1.5)return ${BLACK ? 'vec3(.14,.17,.26)' : 'vec3(.60,.80,1.)'};     // today: bright blue (or smoked glass)
  if(s<2.5)return vec3(.35,.95,.60);    // done: green
  if(s<3.5)return vec3(1.,.80,.30);     // an honest no: amber
  return vec3(1.,.42,.42);              // lost: red
}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  vec4 o=vec4(0.);
  for(int i=0;i<${N};i++){
    if(i>=n)break;
    vec4 c=C[i];float r=c.z;vec2 q=(f-c.xy)/r;float l=length(q);
    if(l>1.6)continue;
    float st=mod(c.w,10.),dim=c.w>=10.?.3:1.;vec3 tc=tint(st);
    // a ripple from the last tap
    float rp=0.;if(float(i)==RP.x){float age=T-RP.y;rp=sin(l*18.-age*14.)*exp(-age*2.6)*exp(-abs(l-age*1.4)*3.);}
    if(l<1.){
      float z=sqrt(1.-l*l);                                  // the lens's height: a dome
      vec2 nq=q*(1.+.12*rp);
      // liquid inside: advect the coordinates along the curl field for a few steps
      vec2 u=nq*1.3+vec2(float(i)*3.1,0.);float t=T*.22;
      for(int k=0;k<3;k++){u+=curl(u+t)*.18;}
      float fl=fbm(u*1.4+t*.6);
      float swirl=smoothstep(.35,.85,fl);
      // the rim bends the light: fresnel plus a split of colour at the very edge
      float fr=pow(1.-z,2.2);
      float rimR=smoothstep(.80,.99,l+.012),rimB=smoothstep(.80,.99,l-.012);
      vec3 edge=vec3(rimR,(rimR+rimB)*.5,rimB);
      // a glint up and to the left, and a softer one opposite
      float g1=exp(-dot(q-vec2(-.36,-.42),q-vec2(-.36,-.42))*22.);
      float g2=exp(-dot(q-vec2(.34,.46),q-vec2(.34,.46))*30.)*.35;
      float caust=pow(max(0.,1.-abs(fl-.5)*6.),3.)*.35*(1.-l);
      vec3 col=tc*(.10+swirl*.45)+edge*mix(vec3(1.),tc,.35)*.85+vec3(1.)*(g1*.95+g2)+tc*fr*.55+vec3(caust);
      float a=clamp(.10+swirl*.28+fr*.55+max(rimR,rimB)*.75+g1*.9+g2+caust,0.,.96);
      a*=smoothstep(1.,.985,l);
      o=vec4(col*a,a)*dim+o*(1.-a*dim);
    } else {
      // a soft glow just outside the glass
      float gw=exp(-(l-1.)*7.)*.35*dim;
      o+=vec4(tc*gw,gw)*(1.-o.a);
    }
  }
  gl_FragColor=o;
}`;
  const sh = (t, s) => { if (document.documentElement.dataset.roadfx === 'spatial') s = s.replace('max(rimR,rimB)*.75', '0.').replaceAll('fr*.55', 'fr*.12').replace('edge*mix(vec3(1.),tc,.35)*.85', 'edge*0.');   // spatial road: bubbles breathe instead of shining at the rim
     const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return null; } return x; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) { cv.remove(); map.classList.remove('glass-on'); return; }
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const U = k => gl.getUniformLocation(pr, k), uR = U('R'), uT = U('T'), uN = U('n'), uC = U('C'), uRP = U('RP');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const data = new Float32Array(N * 4); let rip = [-1, 0], t0 = performance.now(), live = false, raf = 0, nodes = [];

  const stOf = b => b.classList.contains('yes') ? 2 : b.classList.contains('no') ? (b.classList.contains('lost') ? 4 : 3) : (b.classList.contains('today') || b.classList.contains('late') || b.classList.contains('sel')) ? 1 : 0;
  function frame() {
    raf = 0; if (!live) return;
    if (map.closest('[data-phase="onb"]')) { raf = requestAnimationFrame(frame); return; }   // hidden behind onboarding: no drawing
    const W = map.clientWidth, H = map.clientHeight; if (!W || !H) { raf = requestAnimationFrame(frame); return; }
    const dpr = Math.min(2, devicePixelRatio || 1), m = map.getBoundingClientRect(), k = m.width / W || 1;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const pod = map.classList.contains('pod');
    let n = 0; nodes = [];
    for (const b of map.querySelectorAll('.pnode.day')) {
      if (n >= N) break;
      const c = b.querySelector('.coin3d'); if (!c || +getComputedStyle(b).opacity < .1) continue;   // hidden bubbles get no glass
      const r = c.getBoundingClientRect(); if (!r.width) continue;
      const x = (r.left + r.width / 2 - m.left) / k, y = (r.top + r.height / 2 - m.top) / k, rr = Math.min(r.width, r.height) / 2 / k;
      if (x < -rr * 2 || y < -rr * 2 || x > W + rr * 2 || y > H + rr * 2) continue;
      const o = +getComputedStyle(b).opacity;
      data.set([x * dpr, y * dpr, rr * dpr * 1.04, stOf(b) + (pod && !b.classList.contains('sel') || o < .5 ? 10 : 0)], n * 4); nodes.push(b); n++;
    }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, (performance.now() - t0) / 1000); gl.uniform1i(uN, n); gl.uniform4fv(uC, data); gl.uniform3f(uRP, rip[0], rip[1], 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(frame);
  }
  const go = on => { live = on && !document.hidden; if (live && !raf) raf = requestAnimationFrame(frame); };
  // only runs while the map is on screen
  new IntersectionObserver(es => go(es[0].isIntersecting), { threshold: 0 }).observe(map);
  document.addEventListener('visibilitychange', () => go(!document.hidden && map.offsetParent !== null));
  if (reduce) { const once = () => { live = true; frame(); live = false; }; new MutationObserver(once).observe(map, { subtree: true, attributes: true, attributeFilter: ['class'] }); }
  // a tap sends a ripple through that bubble
  map.addEventListener('pointerdown', e => { const b = e.target.closest('.pnode.day'); if (!b) return; requestAnimationFrame(() => { const i = nodes.indexOf(b); if (i >= 0) rip = [i, (performance.now() - t0) / 1000]; }); });
})();
