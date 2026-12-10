// The road's pond and its glass bubbles, drawn with the HTML app's own shaders (roadfx.js water, glass.js lenses):
// deep blue water with wavelets in gusts of wind and rings where you touch, and over each day a liquid-glass lens
// whose colour swirls inside (blue ahead, bright today, green done, amber an honest no, red lost).
import React, { useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';
import { POND_FS, GLASS_FS } from '../three/pondShader.generated';

export type Lens = { x: number; y: number; r: number; st: number };   // view coords (dp); st: 0 ahead, 1 today, 2 done, 3 no, 4 lost (+10 dimmed)
export type PondCtl = { lenses: Lens[]; ripple: (x: number, y: number) => void; tapLens: (i: number) => void };

export default function PondGL({ ctl }: { ctl: React.MutableRefObject<PondCtl> }) {
  const live = useRef(true);
  React.useEffect(() => () => { live.current = false; }, []);

  const onCtx = (gl: ExpoWebGLRenderingContext) => {
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const prog = (fs: string) => {
      const mk = (t: number, src: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const p = gl.createProgram()!; gl.attachShader(p, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      return p;
    };
    const water = prog(POND_FS), glass = prog(GLASS_FS.replace('attribute vec2 p;', ''));
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const bind = (p: WebGLProgram) => { gl.useProgram(p); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); };
    const U = (p: WebGLProgram, k: string) => gl.getUniformLocation(p, k);
    const rip = new Float32Array(24); let ri = 0, lensRip = [-1, 0];
    const data = new Float32Array(24 * 4);
    const t0 = Date.now(), now = () => (Date.now() - t0) / 1000;
    let k = 1;   // drawing-buffer pixels per dp
    // eslint-disable-next-line react-hooks/immutability -- the 3D scene's host / GL control object is mutable by design: the scene and the screen talk through it
    ctl.current.ripple = (x, y) => {
      rip.set([x * k, H - y * k, now(), 1], (ri++ % 6) * 4);
      rip.set([x * k, H - y * k, now() + .35, 1], (ri++ % 6) * 4);   // a smaller ring follows the first
    };
    ctl.current.tapLens = i => { lensRip = [i, now()]; };
    const frame = () => {
      if (!live.current) return;
      k = W / Math.max(1, (ctl.current as any).w || W);
      gl.viewport(0, 0, W, H);
      // the water
      gl.disable(gl.BLEND); bind(water);
      gl.uniform2f(U(water, 'R'), W, H); gl.uniform1f(U(water, 'T'), now()); gl.uniform4fv(U(water, 'P'), rip);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // the glass over each day
      const L = ctl.current.lenses.slice(0, 24);
      L.forEach((l, i) => data.set([l.x * k, l.y * k, l.r * k * 1.04, l.st], i * 4));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); bind(glass);
      gl.uniform2f(U(glass, 'R'), W, H); gl.uniform1f(U(glass, 'T'), now()); gl.uniform1i(U(glass, 'n'), L.length);
      gl.uniform4fv(U(glass, 'C'), data); gl.uniform3f(U(glass, 'RP'), lensRip[0], lensRip[1], 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.endFrameEXP();
      requestAnimationFrame(frame);
    };
    frame();
  };
  // eslint-disable-next-line react-hooks/immutability -- the 3D scene's host / GL control object is mutable by design: the scene and the screen talk through it
  return <GLView style={StyleSheet.absoluteFill} onContextCreate={onCtx} />;
}
