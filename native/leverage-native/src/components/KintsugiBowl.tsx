// Honesty as kintsugi: the deep-blue bowl mended with silver, one level per honest answer or released pledge.
// Same scene as the HTML app (src/three/kintsugi.generated.js).
import React, { useEffect, useRef } from 'react';
import { View, ViewStyle } from 'react-native';
import SceneView from '../three/SceneView';
// @ts-ignore generated JS
import { create } from '../three/kintsugi.generated';
import { TEXTURES } from '../three/kintsugi.textures.generated';

export default function KintsugiBowl({ level, style }: { level: number; style?: ViewStyle }) {
  const bowl = useRef<any>(null);
  useEffect(() => { bowl.current?.setLevel(level); }, [level]);
  return <View style={[{ width: '100%', height: 260 }, style]}>
    <SceneView create={create} textures={TEXTURES} root={{ level }} onReady={s => { bowl.current = s; }} />
  </View>;
}
