// Hosts a ported three.js scene (src/three/*.generated.js) in React Native with expo-gl.
// It gives the scene the ENV it expects: an expo-gl renderer, the screen size, and its canvas-drawn
// textures as the baked PNGs (in the same order the scene draws them).
import React, { useEffect, useRef } from 'react';
import { PixelRatio, StyleSheet, View, ViewStyle } from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';
import { Asset } from 'expo-asset';
import * as THREE from 'three';

type Baked = Record<number, { file: number; w: number; h: number }>;
type Scene = { render: (t: number) => void };
type Props = {
  create: (T: typeof THREE, ENV: any, root?: any) => Scene;
  textures: Baked;
  /** seconds; return the scene time for each frame (default: time since start) */
  clock?: (elapsed: number) => number;
  style?: ViewStyle;
  onReady?: (scene: any) => void;
  /** extra values the scene reads from its host (e.g. the bowl's level) */
  root?: Record<string, any>;
};

/** A stand-in for the browser canvas. Drawing calls are ignored: the result is already baked. */
function fakeCanvas() {
  const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === 'addColorStop' ? () => {} : noop), apply: () => noop });
  return { width: 0, height: 0, style: {}, getContext: () => noop };
}

export async function bakedTexture(b: { file: number; w: number; h: number }) {
  const a = Asset.fromModule(b.file); await a.downloadAsync();
  const t = new THREE.Texture();
  (t as any).image = { data: a, localUri: a.localUri || a.uri, width: b.w, height: b.h };
  (t as any).isDataTexture = true; t.needsUpdate = true;
  return t;
}

export default function SceneView({ create, textures, clock, style, onReady, root }: Props) {
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);

  const onCtx = async (gl: ExpoWebGLRenderingContext) => {
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, dpr = PixelRatio.get();
    const loaded: Record<number, THREE.Texture> = {};
    for (const n of Object.keys(textures)) loaded[+n] = await bakedTexture(textures[+n]);
    const canvas = { width: W, height: H, style: {}, addEventListener: () => {}, removeEventListener: () => {}, clientHeight: H, getContext: () => gl } as any;
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl as any, antialias: true });
    (renderer as any).domElement = canvas;
    let n = 0;
    const ENV = {
      W: W / dpr, H: H / dpr, dpr, renderer,
      canvas: () => { const c: any = fakeCanvas(); c.__n = n++; return c; },
      tex: (c: any) => loaded[c.__n] || new THREE.Texture(),
    };
    const scene = create(THREE, ENV, { clientWidth: W / dpr, clientHeight: H / dpr, ...root });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    onReady?.(scene);
    const t0 = Date.now();
    const loop = () => {
      if (!live.current) return;
      const e = (Date.now() - t0) / 1000;
      scene.render(clock ? clock(e) : e);
      gl.endFrameEXP();
      requestAnimationFrame(loop);
    };
    loop();
  };

  return <View style={[{ flex: 1 }, style]} pointerEvents="none"><GLView style={StyleSheet.absoluteFill} onContextCreate={onCtx} /></View>;
}
