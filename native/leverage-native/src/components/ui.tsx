// Shared building blocks: the 3D-feeling pill buttons, cards, chips and text styles.
import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, F, R, THEME } from '../theme';
import { useButtonFX } from './ThemeFX';
import { sfx, buzz } from '../audio/sfx';

type BtnKind = 'blue' | 'purple' | 'green' | 'red' | 'ghost' | 'gold';
const GRAD: Record<BtnKind, [string, string, string]> = {
  blue: ['#4D78FF', '#3F6BFF', C.blueDk], purple: ['#8C70FF', '#7B5CFF', C.purpleDk], green: ['#4BE394', '#2FC874', '#1F9A58'],
  red: ['#FF7380', '#FF5C6C', '#C93A48'], gold: ['#FFD866', '#F5C542', '#C9971E'], ghost: ['#1B2C5C', '#152450', '#0E1A3C'],
};

export function Btn({ title, onPress, kind = 'blue', small, style, sound = 'tok', disabled }:
  { title: string; onPress?: () => void; kind?: BtnKind; small?: boolean; style?: ViewStyle; sound?: string; disabled?: boolean }) {
  const fx = useButtonFX();
  // the orange look: flat sticker buttons, white or black, with a hard black shadow
  if (THEME === 'orange') {
    const light = kind === 'ghost';
    return (
      <Pressable disabled={disabled} onPress={() => { sfx(sound, .6); buzz.tap(); onPress?.(); }}
        style={({ pressed }) => [{ opacity: disabled ? .45 : 1, transform: [{ translateX: pressed ? 4 : 0 }, { translateY: pressed ? 4 : 0 }] }, style]}>
        {({ pressed }) => <View>
          <View style={[s.sticker, s.stickerShadow, pressed && { opacity: 0 }]} />
          <View style={[s.sticker, small && s.btnSm, { backgroundColor: light ? '#fff' : '#000' }]}>
            <Text style={[s.btnT, small && { fontSize: 14 }, { color: light ? '#000' : '#fff' }]}>{title}</Text></View></View>}
      </Pressable>
    );
  }
  const g = THEME === 'blue' ? GRAD[kind] : kind === 'blue' || kind === 'purple' ? [C.blue, C.blue, C.blueDk] as [string, string, string] : GRAD[kind];
  return (
    <Pressable disabled={disabled} onPress={() => { sfx(sound, .6); buzz.tap(); fx.fire(); onPress?.(); }}
      style={({ pressed }) => [{ borderRadius: R.pill, backgroundColor: g[2], paddingBottom: pressed ? 1 : 4, opacity: disabled ? .45 : 1, marginTop: pressed ? 3 : 0 }, style]}>
      <Animated.View style={{ transform: fx.jelly }}>
        <LinearGradient colors={[g[0], g[1]]} style={[s.btn, small && s.btnSm]}>
          <Text style={[s.btnT, small && { fontSize: 14 }]}>{title}</Text>
        </LinearGradient>
      </Animated.View>
      {fx.layer}
    </Pressable>
  );
}
export const Card = ({ children, style }: { children: React.ReactNode; style?: any }) =>
  <View style={[s.card, style as any]}>{children}</View>;
export const H1 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.h1, style]}>{children}</Text>;
export const H2 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.h2, style]}>{children}</Text>;
export const P = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.p, style]}>{children}</Text>;

/** Option pill: selected is bright with a white ring, unselected is muted (the contrast fix). */
export function Opt({ label, on, onPress, style }: { label: string; on: boolean; onPress: () => void; style?: ViewStyle }) {
  return (
    <Pressable onPress={() => { sfx('tick', .5); buzz.tap(); onPress(); }}
      style={[s.opt, on ? s.optOn : s.optOff, style]}>
      <Text style={[s.optT, { color: on ? '#fff' : C.dim }]}>{label}</Text>
    </Pressable>
  );
}
export function Bar({ v, color = C.green, h = 8 }: { v: number; color?: string; h?: number }) {
  return <View style={{ height: h, borderRadius: h, backgroundColor: 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
    <View style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%`, height: '100%', backgroundColor: color, borderRadius: h }} /></View>;
}
export const s = StyleSheet.create({
  btn: { borderRadius: R.pill, paddingVertical: 15, paddingHorizontal: 22, alignItems: 'center' },
  btnSm: { paddingVertical: 9, paddingHorizontal: 16 },
  sticker: { borderRadius: R.pill, paddingVertical: 15, paddingHorizontal: 22, alignItems: 'center', borderWidth: 2.5, borderColor: '#000' },
  stickerShadow: { position: 'absolute', left: 4, top: 4, right: -4, bottom: -4, backgroundColor: '#000' },
  btnT: { color: '#fff', fontFamily: F.b, fontSize: 16, letterSpacing: .2 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 18, borderWidth: THEME === 'orange' ? 2.5 : 1, borderColor: C.line },
  h1: { color: C.text, fontFamily: F.xb, fontSize: 30, letterSpacing: -.6 },
  h2: { color: C.text, fontFamily: F.b, fontSize: 19, letterSpacing: -.2 },
  p: { color: C.sub, fontFamily: F.r, fontSize: 15, lineHeight: 21 },
  opt: { borderRadius: R.pill, paddingVertical: 10, paddingHorizontal: 16, borderWidth: 2 },
  optOn: { backgroundColor: C.blue, borderColor: '#fff', shadowColor: C.blue, shadowOpacity: .7, shadowRadius: 10, elevation: 6 },
  optOff: { backgroundColor: '#0F1A3A', borderColor: 'transparent' },
  optT: { fontFamily: F.sb, fontSize: 14 },
});
