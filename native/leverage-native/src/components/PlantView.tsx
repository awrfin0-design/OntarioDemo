// A live 3D plant, rendered natively with expo-gl + three.js. Tap it for the species' reaction.
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';
import * as THREE from 'three';
import { getPlants } from '../three/plants';
import { reactionFor } from '../three/reactions';
import { sfx, buzz } from '../audio/sfx';

type Props = { sp: string; growth: number; seed?: number; droop?: boolean; style?: ViewStyle; spin?: boolean; onTap?: () => void; gold?: boolean };

export default function PlantView({ sp, growth, seed = 7, droop, style, spin = true, onTap }: Props) {
  const tapRef = useRef<() => void>(() => {});
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);

  const onCtx = async (gl: ExpoWebGLRenderingContext) => {
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const canvas = { width: W, height: H, style: {}, addEventListener: () => {}, removeEventListener: () => {}, clientHeight: H, getContext: () => gl } as any;
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl as any, antialias: true, alpha: true });
    renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = false;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(32, W / H, .1, 200);
    scene.add(new THREE.HemisphereLight(0xDDE8FF, 0x2A3550, .95));
    const sun = new THREE.DirectionalLight(0xFFF2DD, 1.15); sun.position.set(4, 8, 5); scene.add(sun);
    const rim = new THREE.DirectionalLight(0x8FB0FF, .5); rim.position.set(-5, 3, -4); scene.add(rim);
    // a small mound of soil to stand on
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.05, .22, 40), new THREE.MeshStandardMaterial({ color: 0x3B2A1E, roughness: 1 }));
    mound.position.y = -.11; scene.add(mound);

    const K = await getPlants();
    const obj = K.plant(sp, growth, seed); scene.add(obj);
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
    const h = Math.max(.5, size.y, size.x * .78);
    mound.scale.setScalar(Math.max(.6, size.x * .45));
    cam.position.set(0, h * .55, h * 2.35); cam.lookAt(0, h * .45, 0);
    if (droop) obj.rotation.z = .08;

    const fx = reactionFor(sp, scene, h);
    tapRef.current = () => { fx.play(); buzz.tap(); sfx(fx.sound, .7); onTap?.(); };

    let last = Date.now(), t = 0;
    const loop = () => {
      if (!live.current) return;
      const now = Date.now(), dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
      if (spin) obj.rotation.y += dt * .25;
      obj.rotation.x = Math.sin(t * 1.3 + (obj.userData.sway || 0)) * .012;
      fx.tick(dt);
      renderer.render(scene, cam); gl.endFrameEXP();
      requestAnimationFrame(loop);
    };
    loop();
  };

  return (
    <Pressable style={[styles.box, style]} onPress={() => tapRef.current()}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <GLView style={StyleSheet.absoluteFill} onContextCreate={onCtx} />
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create({ box: { width: '100%', height: 260 } });
