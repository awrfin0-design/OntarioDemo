// The starry-night 3D intro: figure, lever, seed, the tree growing by the lake, the moon and the Milky Way.
// Same scene code as the HTML app (src/three/intro.generated.js), with the intro sound and the title fading in.
import React, { useState, useEffect } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import SceneView from '../three/SceneView';
// @ts-ignore generated JS
import { create } from '../three/intro.generated';
import { TEXTURES } from '../three/intro.textures.generated';
import { playIntro } from '../audio/sfx';
import { F } from '../theme';

const END = 7.2; // seconds: the scene holds its last frame after this

export default function IntroScene({ onDone }: { onDone?: () => void }) {
  const title = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    playIntro();
    Animated.timing(title, { toValue: 1, duration: 1200, delay: 4800, useNativeDriver: true }).start();
    const k = setTimeout(() => onDone?.(), (END + 1.2) * 1000);
    return () => clearTimeout(k);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, []);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#060D22' }]}>
      <SceneView create={create} textures={TEXTURES} clock={e => Math.min(END, e)} />
      <Animated.View style={[st.words, { opacity: title, transform: [{ translateY: title.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
        <Text style={st.name}>Leverage</Text>
        <Text style={st.sub}>Build habits faster</Text>
      </Animated.View>
    </View>
  );
}
const st = StyleSheet.create({
  words: { position: 'absolute', left: 0, right: 0, bottom: '15%', alignItems: 'center', gap: 6 },
  name: { color: '#F2F5FF', fontFamily: F.b, fontSize: 44, letterSpacing: -.9, textShadowColor: 'rgba(0,0,0,.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 18 },
  sub: { color: '#B9C8EE', fontFamily: F.m, fontSize: 11.5, letterSpacing: 3.9, textTransform: 'uppercase', marginTop: 6 },
});
