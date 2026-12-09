// The onboarding 3D art: the smiling star, the cookie, the target and the cheering stick person.
// Same scenes as the HTML app (src/three/art.generated.js).
import React from 'react';
import { View, ViewStyle } from 'react-native';
import SceneView from '../three/SceneView';
// @ts-ignore generated JS
import { create as createArt } from '../three/art.generated';
import { TEXTURES } from '../three/art.textures.generated';

export type ArtKind = 'star' | 'cookie' | 'target' | 'stickman';
const SIZE: Record<ArtKind, [number, number]> = { star: [170, 170], cookie: [170, 170], target: [240, 200], stickman: [190, 180] };

export default function Art3D({ kind, style }: { kind: ArtKind; style?: ViewStyle }) {
  const [w, h] = SIZE[kind];
  const create = (T: any, ENV: any, root: any) => {
    const s = (createArt(T, ENV, root) as any)[kind](T, {});
    let last = 0;
    return { render: (t: number) => { s.step(t, Math.min(.05, t - last)); last = t; s.renderer.render(s.scene, s.camera); } };
  };
  return <View style={[{ width: w, height: h, alignSelf: 'center' }, style]}><SceneView create={create} textures={TEXTURES} /></View>;
}
