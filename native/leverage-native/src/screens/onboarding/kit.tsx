/* eslint-disable react-hooks/set-state-in-effect -- Animated values and typewriter timers are kept in refs and read while rendering, as React Native's Animated API is designed to be used. */
// The onboarding building blocks, each a port of the HTML prototype's own element
// (welcome.html + onboard.css, values as the browser computes them on a 366×820 screen).
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { sfx, toggleMute, isMuted } from '../../audio/sfx';
import { F } from '../../theme';

// dark (the default): onboard.css .scr --ob-* tokens
export const OB = { ink: '#fff', sub: '#BFD5FF', acc: '#8DB8FF', fieldb: 'rgba(141,184,255,0.3)', field: 'rgba(255,255,255,0.06)', chip: 'rgba(47,111,237,0.2)', chipb: 'rgba(141,184,255,0.32)', faint: 'rgb(143,165,214)', ln: 'rgb(220,232,255)', bg: '#050B1F' };
export const SPRING = Easing.bezier(0.34, 1.56, 0.64, 1), EASE = Easing.bezier(0.2, 0.8, 0.2, 1);
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const BG = require('../../../assets/images/onboarding/ob-bg.png');

/* ---------- text styles (computed) ---------- */
export const T = StyleSheet.create({
  h: { fontFamily: F.bl, fontSize: 34, lineHeight: 36.72, letterSpacing: -1.19, color: OB.ink },
  big: { fontFamily: F.bl, fontSize: 33, lineHeight: 36.96, letterSpacing: -1.155, color: OB.ink, textAlign: 'center' },
  mega: { fontFamily: F.bl, fontSize: 58, lineHeight: 58, letterSpacing: -2.32, color: OB.ink, textAlign: 'center', textShadowColor: 'rgba(94,148,250,0.3)', textShadowRadius: 30 },
  p: { fontFamily: F.m, fontSize: 16.5, lineHeight: 23.925, color: OB.sub, textAlign: 'center' },
  kick: { fontFamily: F.xb, fontSize: 19, lineHeight: 23, color: OB.sub, textAlign: 'center' },
  echo: { fontFamily: F.sb, fontSize: 16, lineHeight: 22.4, color: OB.sub, marginBottom: 6 },
  link: { fontFamily: F.b, color: OB.acc, textDecorationLine: 'underline' },
  hint: { fontFamily: F.sb, fontSize: 13, color: OB.sub, opacity: 0.8, marginTop: 8, marginHorizontal: 2, marginBottom: 12 },
  text: { fontFamily: F.b, fontSize: 15, color: OB.acc, paddingVertical: 6, paddingHorizontal: 12, alignSelf: 'center' },
  lbl: { fontFamily: F.xb, fontSize: 11.5, letterSpacing: 1.38, color: OB.faint, textTransform: 'uppercase', marginTop: 20, marginHorizontal: 2 },
});

/* ---------- the typewriter: onboard.js type() — 260ms, then 22ms a character (60 in huge/mega, 140 after !?, 70 after ., 90 after ,), 160ms between lines, a tick on every other character ---------- */
export type Seg = { t: string; s?: any; big?: boolean; link?: () => void };
export type Line = Seg[];
const chars = (lines: Line[]) => lines.flatMap(l => l.flatMap(s => [...s.t].map(c => ({ c, big: !!s.big }))));
export function useTypewriter(lines: Line[], key: string, opts: { skip?: boolean } = {}) {
  const total = chars(lines).length;
  const [n, setN] = useState(opts.skip ? total : 0), [cur, setCur] = useState(-1), [done, setDone] = useState(!!opts.skip);
  const run = useRef(0);
  useEffect(() => {
    const me = ++run.current;
    if (opts.skip) { setN(total); setDone(true); return; }
    setN(0); setDone(false); setCur(-1);
    (async () => {
      await wait(260); let k = 0;
      for (const l of lines) {
        for (const ch of chars([l])) {
          if (me !== run.current) return;
          k++; setN(k); setCur(k - 1);
          if (k % 2 && /\S/.test(ch.c)) sfx('tick');
          await wait(/[!?]/.test(ch.c) ? 140 : ch.c === '.' ? 70 : ch.c === ',' ? 90 : ch.big ? 60 : 22);
        }
        if (me !== run.current) return;
        await wait(160);
      }
      setDone(true); setTimeout(() => { if (me === run.current) setCur(-1); }, 1400);
    })();
    return () => { run.current++; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts only when the screen (key) changes
  }, [key]);
  const finish = () => { if (done) return; run.current++; setN(total); setCur(-1); setDone(true); };
  return { n, cur, done, finish, offsets: lines.map((_, i) => chars(lines.slice(0, i)).length) };
}
export function Caret({ size }: { size: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => { const id = setInterval(() => setOn(o => !o), 425); return () => clearInterval(id); }, []);
  return <Text style={{ color: on ? OB.acc : 'transparent', fontFamily: F.r, fontSize: size, letterSpacing: -size * 0.27 }}>|</Text>;
}
/** One typed line: each character hidden until written (layout never moves), the caret on the newest. */
export function TW({ line, from, tw, style }: { line: Line; from: number; tw: { n: number; cur: number }; style: any }) {
  let i = from; const size = StyleSheet.flatten(style)?.fontSize ?? 16;
  return <Text style={style} selectable={false}>{line.map((s, k) => <Text key={k} style={s.s} onPress={s.link}>{[...s.t].map((c, j) => {
    const idx = i++;
    return <Text key={j} style={idx < tw.n ? undefined : { color: 'transparent', textDecorationLine: 'none' }}>{c}{idx === tw.cur ? <Caret size={size} /> : null}</Text>;
  })}</Text>)}</Text>;
}

/* ---------- .ob-late: arrives once the words are written (opacity .45s, translateY 16→0 .6s ease, 110ms apart) ---------- */
export function Late({ show, k = 0, style, children }: { show: boolean; k?: number; style?: any; children: React.ReactNode }) {
  const v = useState(() => new Animated.Value(show ? 1 : 0))[0];
  useEffect(() => { Animated.timing(v, { toValue: show ? 1 : 0, duration: show ? 600 : 0, delay: show ? k * 110 : 0, easing: EASE, useNativeDriver: true }).start(); }, [show, k, v]);
  return <Animated.View pointerEvents={show ? 'auto' : 'none'} style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>{children}</Animated.View>;
}

/* ---------- the screen: light lavender background, the back chevron, the mute button ---------- */
const CHEV_L = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8DB8FF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
export function Back({ onPress }: { onPress: () => void }) {
  return <Pressable onPress={() => { sfx('back'); onPress(); }} hitSlop={6} style={{ position: 'absolute', left: 14, top: 52, width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
    <SvgXml xml={CHEV_L} width={22} height={22} /></Pressable>;
}
const SPK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#BFD5FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
export function Mute() {
  const [m, setM] = useState(isMuted());
  return <Pressable onPress={() => setM(toggleMute())} hitSlop={6} style={{ position: 'absolute', right: 14, top: 55, width: 38, height: 38, borderRadius: 19, zIndex: 3,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(141,184,255,0.25)', alignItems: 'center', justifyContent: 'center' }}>
    <SvgXml width={20} height={20} xml={SPK + (m ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>')} /></Pressable>;
}
export function ObBg() {
  return <View style={StyleSheet.absoluteFill} pointerEvents="none"><Image source={BG} style={{ width: '100%', height: '100%' }} resizeMode="stretch" /></View>;
}
/** .ob-scr: padding 66 24 34, column. Enters from the right (translateX 46, rotateY -14°) as the HTML does. */
export function Scr({ children, center, back, onTap, style }: { children: React.ReactNode; center?: boolean; back?: () => void; onTap?: () => void; style?: ViewStyle }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 700, delay: 80, easing: EASE, useNativeDriver: true }).start(); }, [v]);
  return <Animated.View style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
    transform: [{ perspective: 1200 }, { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [46, 0] }) }, { rotateY: v.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) }] }]}>
    <Pressable onPress={onTap} style={[{ flex: 1, paddingTop: 66, paddingHorizontal: 24, paddingBottom: 34 }, center && { alignItems: 'center' }, style]} accessible={false}>
      {back ? <Back onPress={back} /> : null}
      {back ? <View style={{ height: 40 }} /> : null}
      {children}
    </Pressable>
  </Animated.View>;
}

/* ---------- buttons ---------- */
const shadow = (css: string) => (Platform.OS === 'web' ? { boxShadow: css } : { boxShadow: css }) as any;
/** .btn.ob-cta .face: pill, 135° #3B82F6→#4F46E5, inner ring, blue glow, the soft highlight on top. */
export function Cta({ title, onPress, dim, tall, h = 56, fs = 16.5, sound = 'tok', style, fill }: { title: string; onPress?: () => void; dim?: boolean; tall?: boolean; h?: number; fs?: number; sound?: string; style?: any; fill?: number }) {
  const [down, setDown] = useState(false);
  return <Pressable disabled={!onPress} onPressIn={() => setDown(true)} onPressOut={() => setDown(false)} onPress={() => { if (dim) return; sfx(sound); onPress?.(); }}
    style={[{ height: tall ? 66 : h, borderRadius: 999 }, shadow(dim ? '0 14px 22px -14px rgba(44,92,190,0.7)' : '0 8px 22px -8px rgba(59,130,246,0.8)'), down && { transform: [{ translateY: 1 }, { scale: 0.985 }] }, style]}>
    <LinearGradient colors={dim ? ['rgba(96,143,240,0.55)', 'rgba(44,92,190,0.6)'] : ['#3B82F6', '#4F46E5']} start={dim ? { x: 0.5, y: 0 } : { x: 0, y: 0 }} end={dim ? { x: 0.5, y: 1 } : { x: 1, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius: 999, overflow: 'hidden' }, dim && { backgroundColor: '#143578' }]}>
      {!dim ? <LinearGradient colors={['rgba(180,134,255,0.55)', 'rgba(168,120,255,0)']} style={{ position: 'absolute', left: '8%', right: '8%', top: 3, height: '42%', borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 60, borderBottomRightRadius: 60 }} /> : null}
      {fill != null ? <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, backgroundColor: 'rgba(255,255,255,0.2)' }} /> : null}
    </LinearGradient>
    <View style={[StyleSheet.absoluteFill, { borderRadius: 999, borderWidth: 1.5, borderColor: dim ? 'rgba(186,209,255,0.35)' : 'rgba(191,219,254,0.55)' }]} pointerEvents="none" />
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }}>
      <Text style={{ fontFamily: F.xb, fontSize: tall ? 16 : fs, lineHeight: tall ? 19.52 : undefined, textAlign: 'center', color: dim ? 'rgba(232,240,255,0.72)' : '#fff', textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>{title}</Text>
    </View>
  </Pressable>;
}
/** The pill toggles used for chips (.sg), periods (.ob-per), plan choices (.pl-b) and coins (.ob-coin). */
export function Pill({ title, on, onPress, h = 38, fs = 14.5, w, style, sub, sound = 'tok' }: { title: string; on?: boolean; onPress?: () => void; h?: number; fs?: number; w?: any; style?: any; sub?: string; sound?: string }) {
  return <Pressable onPress={() => { sfx(sound); onPress?.(); }}
    style={[{ height: h, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center', width: w, opacity: on ? 1 : 0.7 },
      shadow(on ? '0 0 0 2.5px #fff, 0 0 18px 0 rgba(120,160,255,0.55)' : '0 6px 16px -9px rgba(59,130,246,0.55)'), style]}>
    <LinearGradient colors={on ? ['#3B82F6', '#4F46E5'] : ['#2E5FC0', '#3B36AE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 999 }]} />
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 999, borderWidth: on ? 0 : 1.5, borderColor: 'rgba(191,219,254,0.32)', borderTopWidth: on ? 1 : 1.5, borderTopColor: on ? 'rgba(255,255,255,0.45)' : 'rgba(191,219,254,0.32)' }]} />
    <Text style={{ fontFamily: on || fs >= 17 ? F.xb : F.b, fontSize: fs, color: on ? '#fff' : 'rgba(220,230,255,0.72)', textShadowColor: on ? 'rgba(0,0,0,0.25)' : 'transparent', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>{title}</Text>
    {sub ? <Text style={{ fontFamily: F.b, fontSize: 12, color: on ? '#fff' : 'rgba(220,230,255,0.72)', opacity: 0.7 }}>{sub}</Text> : null}
  </Pressable>;
}
export function TextBtn({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable onPress={() => { sfx('tok'); onPress(); }}><Text style={T.text}>{title}</Text></Pressable>;
}

/* ---------- .card3d: white→lavender card on a 7px blue-grey ledge with a soft drop ---------- */
export function Card({ children, style, pad = { paddingTop: 14, paddingHorizontal: 14, paddingBottom: 16 } }: { children: React.ReactNode; style?: any; pad?: any }) {
  return <View style={[{ borderRadius: 24 }, shadow('0 7px 0 0 rgb(10,21,53), 0 7px 0 1px rgba(141,184,255,0.14), 0 28px 34px -14px rgba(0,0,0,0.85)'), style]}>
    <LinearGradient colors={['rgb(37,66,140)', 'rgb(24,46,105)', 'rgb(17,33,79)']} locations={[0, 0.46, 1]} start={{ x: 0.37, y: 0 }} end={{ x: 0.63, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 24 }]} />
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 24, borderWidth: 1, borderColor: 'rgba(141,184,255,0.2)', borderTopColor: 'rgba(255,255,255,0.22)', borderTopWidth: 1.5 }]} />
    <LinearGradient pointerEvents="none" colors={['rgba(191,213,255,0.16)', 'rgba(191,213,255,0)']} start={{ x: 0.25, y: 0 }} end={{ x: 0.5, y: 0.62 }} style={[StyleSheet.absoluteFill, { borderRadius: 24 }]} />
    <View style={pad}>{children}</View>
  </View>;
}

/* ---------- .ob-field input ---------- */
export function Field({ value, onChange, placeholder, onSubmit, maxLength = 90, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; onSubmit?: () => void; maxLength?: number; autoFocus?: boolean }) {
  const [f, setF] = useState(false);
  return <View style={[{ marginTop: 18, borderRadius: 18 }, f && shadow('0 0 0 4px rgba(94,148,250,0.22)')]}>
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="rgba(191,213,255,0.45)" maxLength={maxLength} autoFocus={autoFocus}
      onFocus={() => setF(true)} onBlur={() => setF(false)} onSubmitEditing={onSubmit} autoCorrect={false} autoCapitalize="none" selectionColor={OB.acc}
      style={{ height: 56, paddingHorizontal: 18, borderRadius: 18, fontFamily: F.b, fontSize: 18, color: OB.ink, backgroundColor: OB.field, borderWidth: 1, borderColor: f ? OB.acc : OB.fieldb, outlineStyle: 'none' } as any} />
  </View>;
}

/* ---------- the phone's own permission prompt (data-sys) ---------- */
export function SysPrompt({ title, body, btns, onPick }: { title: string; body: string; btns: string[]; onPick: (i: number) => void }) {
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(2,6,20,0.45)', alignItems: 'center', justifyContent: 'center', zIndex: 20 }]}>
    <View style={{ width: 272, borderRadius: 16, backgroundColor: 'rgba(36,42,60,0.94)', overflow: 'hidden' }}>
      <View style={{ paddingTop: 20, paddingHorizontal: 18, paddingBottom: 18 }}>
        <Text style={{ fontFamily: F.b, fontSize: 16.5, lineHeight: 21.45, textAlign: 'center', color: '#fff' }}>{title}</Text>
        <Text style={{ fontFamily: F.r, fontSize: 13, lineHeight: 18.2, textAlign: 'center', color: 'rgba(255,255,255,0.75)', marginTop: 6 }}>{body}</Text>
      </View>
      {btns.map((b, i) => <Pressable key={b} onPress={() => onPick(i)} style={{ height: 46, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: i === btns.length - 1 ? F.b : F.r, fontSize: 16, color: '#7FB0FF' }}>{b}</Text></Pressable>)}
    </View>
  </View>;
}
