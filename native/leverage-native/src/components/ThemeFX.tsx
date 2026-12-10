// Each look's living background and button feel, from themes.css:
//   sky    — white clouds drifting across a sky-blue page; buttons squish like jelly and blow bubbles
//   zap    — a low orange sun glowing at the bottom of a black page; buttons ignite with sparks and an ember ripple
//   orange — a slowly turning sunburst on an orange page; sticker buttons with a hard black shadow
import React, { useEffect, useState } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { THEME } from '../theme';

const { width: W, height: H } = Dimensions.get('window');

function Cloud({ w, top, o, t, d }: { w: number; top: number; o: number; t: number; d: number }) {
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const run = () => { x.setValue(0); Animated.timing(x, { toValue: 1, duration: t, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => finished && run()); };
    const id = setTimeout(run, d); return () => { clearTimeout(id); x.stopAnimation(); };
  }, [x, t, d]);
  const h = w * .34;
  return (
    <Animated.View style={{ position: 'absolute', top, opacity: o, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-w - 40, W + 40] }) }] }}>
      <View style={{ width: w, height: h, borderRadius: h, backgroundColor: '#fff', marginTop: h * .6 }} />
      <View style={{ position: 'absolute', width: w * .5, height: h * 1.5, borderRadius: h, backgroundColor: '#fff', left: w * .14, top: 0 }} />
      <View style={{ position: 'absolute', width: w * .38, height: h * 1.2, borderRadius: h, backgroundColor: '#fff', left: w * .46, top: h * .15 }} />
    </Animated.View>
  );
}

function Sunburst() {
  const [r] = useState(() => new Animated.Value(0));
  useEffect(() => { Animated.loop(Animated.timing(r, { toValue: 1, duration: 90000, easing: Easing.linear, useNativeDriver: true })).start(); return () => r.stopAnimation(); }, [r]);
  const S = Math.hypot(W, H) * 1.1, n = 18;
  const rays = Array.from({ length: n }, (_, i) => {
    const a0 = (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n;
    return `M${S / 2} ${S / 2} L${S / 2 + Math.cos(a0) * S} ${S / 2 + Math.sin(a0) * S} L${S / 2 + Math.cos(a1) * S} ${S / 2 + Math.sin(a1) * S}Z`;
  }).join(' ');
  return (
    <Animated.View style={{ position: 'absolute', left: W / 2 - S / 2, top: H * .32 - S / 2, width: S, height: S,
      transform: [{ rotate: r.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      <Svg width={S} height={S}><Path d={rays} fill="#FFFFFF" opacity={.09} /></Svg>
    </Animated.View>
  );
}

function LowSun() {
  const [p] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(p, { toValue: 1, duration: 4200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(p, { toValue: 0, duration: 4200, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])).start();
    return () => p.stopAnimation();
  }, [p]);
  return (
    <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: -H * .18, height: H * .6, opacity: p.interpolate({ inputRange: [0, 1], outputRange: [.75, 1] }) }}>
      <Svg width={W} height={H * .6}>
        <Defs><RadialGradient id="sun" cx="50%" cy="78%" r="70%">
          <Stop offset="0" stopColor="#FF8A2B" stopOpacity={.85} /><Stop offset=".18" stopColor="#FF6A1A" stopOpacity={.45} />
          <Stop offset=".5" stopColor="#7A2A05" stopOpacity={.18} /><Stop offset="1" stopColor="#000" stopOpacity={0} /></RadialGradient></Defs>
        <Rect width={W} height={H * .6} fill="url(#sun)" />
      </Svg>
    </Animated.View>
  );
}

/** Put first inside a screen's root view; it sits behind everything and ignores touches. */
export default function ThemeFX() {
  if (THEME === 'blue') return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {THEME === 'sky' && <>
        <Cloud w={140} top={H * .06} o={.85} t={46000} d={0} />
        <Cloud w={90} top={H * .2} o={.6} t={62000} d={9000} />
        <Cloud w={170} top={H * .42} o={.45} t={78000} d={4000} />
        <Cloud w={110} top={H * .7} o={.5} t={56000} d={20000} />
      </>}
      {THEME === 'zap' && <LowSun />}
      {THEME === 'orange' && <Sunburst />}
    </View>
  );
}

/* ---------- button effects ---------- */
type Bit = { id: number; dx: number; dy: number; s: number; v: Animated.Value };
let nid = 0;

/** Bubbles (sky) or sparks (zap) that burst out of a button when it's pressed. */
export function useButtonFX() {
  const [bits, setBits] = useState<Bit[]>([]);
  const [press] = useState(() => new Animated.Value(0));
  const fire = () => {
    if (THEME === 'sky') {
      press.setValue(0);
      Animated.timing(press, { toValue: 1, duration: 550, easing: Easing.bezier(.3, 1.6, .5, 1), useNativeDriver: true }).start();
    }
    if (THEME === 'zap') { press.setValue(0); Animated.timing(press, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
    if (THEME !== 'sky' && THEME !== 'zap') return;
    const n = THEME === 'sky' ? 7 : 10;
    const add: Bit[] = Array.from({ length: n }, (_, i) => {
      const a = THEME === 'sky' ? -Math.PI / 2 + (Math.random() - .5) * 2.2 : (i / n) * Math.PI * 2 + Math.random() * .4;
      const d = (THEME === 'sky' ? 34 : 46) + Math.random() * 30;
      return { id: nid++, dx: Math.cos(a) * d, dy: Math.sin(a) * d, s: THEME === 'sky' ? 6 + Math.random() * 8 : 3 + Math.random() * 3, v: new Animated.Value(0) };
    });
    setBits(b => [...b, ...add]);
    add.forEach(b => Animated.timing(b.v, { toValue: 1, duration: THEME === 'sky' ? 900 : 600, easing: Easing.bezier(.2, .7, .3, 1), useNativeDriver: true })
      .start(() => setBits(x => x.filter(y => y.id !== b.id))));
  };
  // jelly squish (sky): scale x/y in turns
  const jelly = THEME === 'sky' ? [
    { scaleX: press.interpolate({ inputRange: [0, .25, .5, .75, 1], outputRange: [1, 1.1, .95, 1.03, 1] }) },
    { scaleY: press.interpolate({ inputRange: [0, .25, .5, .75, 1], outputRange: [1, .86, 1.07, .97, 1] }) }] : [];
  const layer = (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {THEME === 'zap' && <Animated.View style={[st.ember, { opacity: press.interpolate({ inputRange: [0, .1, 1], outputRange: [0, .8, 0] }),
        transform: [{ scaleX: press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }, { scaleY: press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }] }]} />}
      {bits.map(b => <Animated.View key={b.id} style={[THEME === 'sky' ? st.bub : st.spark, { width: b.s, height: b.s, borderRadius: b.s,
        opacity: b.v.interpolate({ inputRange: [0, .15, 1], outputRange: [0, 1, 0] }),
        transform: [{ translateX: b.v.interpolate({ inputRange: [0, 1], outputRange: [0, b.dx] }) }, { translateY: b.v.interpolate({ inputRange: [0, 1], outputRange: [0, b.dy] }) },
          { scale: b.v.interpolate({ inputRange: [0, 1], outputRange: [.3, 1] }) }] }]} />)}
    </View>
  );
  return { fire, jelly, layer };
}

const st = StyleSheet.create({
  bub: { position: 'absolute', left: '50%', top: '50%', borderWidth: 1.5, borderColor: 'rgba(255,255,255,.95)', backgroundColor: 'rgba(180,230,255,.3)' },
  spark: { position: 'absolute', left: '50%', top: '50%', backgroundColor: '#FFB347', shadowColor: '#FF6A1A', shadowOpacity: 1, shadowRadius: 4 },
  ember: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 999, borderWidth: 2, borderColor: '#FF6A1A' },
});
