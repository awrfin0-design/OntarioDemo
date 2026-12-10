/* eslint-disable react-hooks/refs, react-hooks/set-state-in-effect, react-hooks/immutability -- Animated values and typewriter timers are kept in refs and read while rendering, as React Native's Animated API is designed to be used. */
// The intro carousel: a line-by-line port of the HTML prototype's [data-ob="car"]
// (welcome.html markup, onboard.css + later overrides as computed in the browser, onboard.js timing).
// Pixel values come from the browser's computed styles at a 366×820 screen (see docs/fidelity).
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import Art3D from '../../components/Art3D';
import { sfx, toggleMute, isMuted } from '../../audio/sfx';
import { F } from '../../theme';
import { MAN, PIECES, VIEW } from './party.generated';
// --ob-* tokens of the light onboarding (computed)
import { OB } from './kit';

const IMG = {
  bg: require('../../../assets/images/onboarding/ob-bg.png'),
  face: require('../../../assets/images/onboarding/cta-face.png'),
  plank: require('../../../assets/images/onboarding/saw-plank.png'),
  pivot: require('../../../assets/images/onboarding/saw-pivot.png'),
  mound: require('../../../assets/images/onboarding/seed-mound.png'),
  stem: require('../../../assets/images/onboarding/seed-stem.png'),
  lfL: require('../../../assets/images/onboarding/seed-lf-l.png'),
  lfR: require('../../../assets/images/onboarding/seed-lf-r.png'),
};
const SPRING = Easing.bezier(0.34, 1.56, 0.64, 1), EASE = Easing.bezier(0.2, 0.8, 0.2, 1), INOUT = Easing.bezier(0.42, 0, 0.58, 1);
const loop = (v: Animated.Value, ms: number, delay = 0) => Animated.loop(Animated.sequence([
  Animated.timing(v, { toValue: 1, duration: ms / 2, easing: INOUT, useNativeDriver: true }),
  Animated.timing(v, { toValue: 0, duration: ms / 2, easing: INOUT, useNativeDriver: true })]));
const later = (a: Animated.CompositeAnimation, ms: number) => Animated.sequence([Animated.delay(ms), a]);

/* ---------------- typewriter: one span per character, exactly onboard.js type() ---------------- */
type Seg = { t: string; style: any; big?: boolean };
type Block = { key: string; segs: Seg[]; style: any; box?: any };
const charsOf = (b: Block[]) => b.flatMap(bl => bl.segs.flatMap(s => [...s.t].map(c => ({ c, big: !!s.big }))));
function TypedBlock({ b, from, n, cur }: { b: Block; from: number; n: number; cur: number }) {
  let i = from;
  return <Text style={b.style} selectable={false}>{b.segs.map((s, k) => <Text key={k} style={s.style}>{[...s.t].map((c, j) => {
    const idx = i++; const on = idx < n;
    return <Text key={j} style={{ color: on ? undefined : 'transparent' }}>{c}{idx === cur ? <Caret size={s.style?.fontSize ?? b.style.fontSize} /> : null}</Text>;
  })}</Text>)}</Text>;
}
function Caret({ size }: { size: number }) {          // .tw-c.cur::after — a thin accent bar, blinking .85s steps(1)
  const [on, setOn] = useState(true);
  useEffect(() => { const id = setInterval(() => setOn(o => !o), 425); return () => clearInterval(id); }, []);
  return <Text style={{ color: on ? OB.acc : 'transparent', fontFamily: F.r, fontSize: size, letterSpacing: -size * 0.27 }}>|</Text>;
}

/* ---------------- the four slides' content (text exactly as the browser renders it) ---------------- */
const H = { fontFamily: F.bl, fontSize: 33, lineHeight: 36.96, letterSpacing: -1.155, color: OB.ink, textAlign: 'center' as const };
const HUGE = { ...H, fontSize: 52, lineHeight: 56.16, letterSpacing: -2.34 };
const PTXT = { fontFamily: F.m, fontSize: 16.5, lineHeight: 23.925, color: OB.sub, textAlign: 'center' as const, maxWidth: 320, marginTop: 14 };
const KICK = { fontFamily: F.xb, fontSize: 19, lineHeight: 23, color: OB.sub, textAlign: 'center' as const, marginBottom: 4 };
const LI = { fontFamily: F.sb, fontSize: 19, lineHeight: 23, color: OB.sub, textAlign: 'center' as const };
const B = { fontFamily: F.bl, color: OB.ink };
const SM = { ...LI, fontSize: 14, lineHeight: 17, opacity: 0.85 };
const seg = (t: string, style: any = {}, big = false): Seg => ({ t, style, big });
const SLIDES: { art: 'star' | 'saw' | 'party' | 'seed'; sound: string; blocks: Block[] }[] = [
  { art: 'star', sound: 'twinkle', blocks: [
    { key: 'h', style: H, segs: [seg('What Will You Achieve...')] },
    { key: 'p', style: PTXT, segs: [seg('When you do those things you wish you were doing, but have been avoiding?')] }] },
  { art: 'saw', sound: 'lever', blocks: [
    { key: 'k', style: KICK, segs: [seg('Welcome to')] },
    { key: 'h', style: HUGE, segs: [seg('Leverage', {}, true)] },
    { key: 'l1', style: { ...LI, marginTop: 14 }, segs: [seg('Results. Faster.', B)] },
    { key: 'l2', style: { ...LI, marginTop: 8 }, segs: [seg('Backed by Science')] },
    { key: 'l3', style: { ...SM, marginTop: 8 }, segs: [seg('Made with Love in the U.S.')] }] },
  { art: 'party', sound: 'party', blocks: [
    { key: 'l1', style: LI, segs: [seg('No', B), seg(' Fees')] },
    { key: 'l2', style: { ...LI, marginTop: 8 }, segs: [seg('No', B), seg(' Subscriptions')] },
    { key: 'l3', style: { ...LI, marginTop: 8 }, segs: [seg('No', B), seg(' Ads')] },
    { key: 'h1', style: H, segs: [seg('Leverage Is')] },
    { key: 'h2', style: H, segs: [seg('100% Free')] }] },
  { art: 'seed', sound: 'seed', blocks: [
    { key: 'h1', style: H, segs: [seg("Let's Take The")] },
    { key: 'h2', style: H, segs: [seg('First Step!')] }] },
];

/* ---------------- the art, each with the HTML's own layers and keyframes ---------------- */
function ArtIn({ on, children, w, h }: { on: boolean; children: React.ReactNode; w: number; h: number }) {
  // @keyframes artIn{from{opacity:0;transform:translateY(24px) scale(.6) rotateX(30deg)}}  .9s spring, .1s delay
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { if (!on) return; v.setValue(0); later(Animated.timing(v, { toValue: 1, duration: 900, easing: SPRING, useNativeDriver: true }), 100).start(); }, [on, v]);
  return <Animated.View style={{ width: w, height: h, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
    transform: [{ perspective: 700 }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }, { rotateX: v.interpolate({ inputRange: [0, 1], outputRange: ['30deg', '0deg'] }) }] }}>{children}</Animated.View>;
}
const TW_PATHS = [['M22 34l2.6 6.4L31 43l-6.4 2.6L22 52l-2.6-6.4L13 43l6.4-2.6z', 22, 43, 0], ['M148 24l2 4.8 4.8 2-4.8 2-2 4.8-2-4.8-4.8-2 4.8-2z', 148, 31, 600], ['M146 126l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z', 146, 132, 1200]] as const;
function Twinkle({ d, cx, cy, delay }: { d: string; cx: number; cy: number; delay: number }) {
  const v = useState(() => new Animated.Value(0))[0];   // stTw 1.8s: scale .3→1, opacity .2→1
  useEffect(() => { const a = later(loop(v, 1800), delay); a.start(); return () => a.stop(); }, [v, delay]);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }),
    transformOrigin: `${cx}px ${cy}px`, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] } as any]}>
    <SvgXml xml={`<svg viewBox="0 0 170 170" width="170" height="170" fill="#fff"><path d="${d}"/></svg>`} width={170} height={170} /></Animated.View>;
}
function Star({ on }: { on: boolean }) {
  return <ArtIn on={on} w={170} h={170}><View pointerEvents="none" style={{ position: 'absolute', left: -40, top: -40, width: 250, height: 250 }}><SvgXml width={250} height={250} xml={'<svg viewBox="0 0 250 250"><defs><radialGradient id="g"><stop offset="0" stop-color="rgb(255,205,70)" stop-opacity=".55"/><stop offset=".45" stop-color="rgb(255,205,70)" stop-opacity=".18"/><stop offset="1" stop-color="rgb(255,205,70)" stop-opacity="0"/></radialGradient></defs><circle cx="125" cy="125" r="125" fill="url(#g)"/></svg>'} /></View><Art3D kind="star" />{TW_PATHS.map(([d, x, y, dl]) => <Twinkle key={d} d={d} cx={x} cy={y} delay={dl} />)}</ArtIn>;
}
function Saw({ on }: { on: boolean }) {
  const v = useState(() => new Animated.Value(0))[0];   // teeter 3.4s: -13deg ↔ 9deg
  useEffect(() => { const a = loop(v, 3400); a.start(); return () => a.stop(); }, [v]);
  return <ArtIn on={on} w={210} h={120}>
    <Animated.Image source={IMG.plank} style={{ position: 'absolute', left: -40, top: 8, width: 290, height: 111, transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-13deg', '9deg'] }) }] }} />
    <Image source={IMG.pivot} style={{ position: 'absolute', left: 63, top: 50, width: 84, height: 78 }} />
  </ArtIn>;
}
function Confetti({ p, k }: { p: typeof PIECES[number]; k: number }) {
  const v = useState(() => new Animated.Value(0))[0];   // ptCf 1.6s: translateY 0→7, rotate 0→25deg, opacity 1→.5
  const s = VIEW.box[0] / VIEW.w;
  useEffect(() => { const a = later(loop(v, 1600), p.delay * 1000); a.start(); return () => a.stop(); }, [v, p.delay]);
  return <Animated.View key={k} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }),
    transformOrigin: `${p.cx * s}px ${p.cy * s + 2.6}px`,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 7 * s] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '25deg'] }) }] } as any]}>
    <SvgXml xml={p.svg} width={VIEW.box[0]} height={VIEW.box[1]} /></Animated.View>;
}
function Party({ on }: { on: boolean }) {
  const v = useState(() => new Animated.Value(0))[0];   // ptJump 1.1s: translateY 0 → -10 (svg units)
  useEffect(() => { const a = loop(v, 1100); a.start(); return () => a.stop(); }, [v]);
  return <ArtIn on={on} w={190} h={184}>
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -10 * VIEW.box[0] / VIEW.w] }) }] }]}>
      <SvgXml xml={MAN} width={VIEW.box[0]} height={VIEW.box[1]} /></Animated.View>
    {PIECES.map((p, k) => <Confetti key={k} p={p} k={k} />)}
  </ArtIn>;
}
function Seed({ on }: { on: boolean }) {
  const stem = useState(() => new Animated.Value(0))[0], lf = useState(() => new Animated.Value(0))[0], sway = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!on) return; stem.setValue(0); lf.setValue(0);
    const a = Animated.parallel([later(Animated.timing(stem, { toValue: 1, duration: 800, easing: SPRING, useNativeDriver: true }), 500),
      later(Animated.timing(lf, { toValue: 1, duration: 1000, easing: SPRING, useNativeDriver: true }), 1000),
      later(loop(sway, 4000), 2000)]);
    a.start(); return () => a.stop();
  }, [on, stem, lf, sway]);
  const leafScale = lf.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  return <Animated.View style={{ transform: [{ rotate: sway.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '2deg'] }) }] }}><ArtIn on={on} w={190} h={170}>
    <Image source={IMG.mound} style={{ position: 'absolute', left: -6, top: 74, width: 202, height: 106 }} />
    <Animated.Image source={IMG.stem} style={{ position: 'absolute', left: 73, top: 30, width: 44, height: 94, transformOrigin: '22px 78px', transform: [{ scaleY: stem }] } as any} />
    <Animated.Image source={IMG.lfL} style={{ position: 'absolute', left: 6, top: 2, width: 108, height: 72, transformOrigin: '92px 56px', transform: [{ rotate: '-14deg' }, { scale: leafScale }] } as any} />
    <Animated.Image source={IMG.lfR} style={{ position: 'absolute', left: 76, top: 2, width: 108, height: 72, transformOrigin: '16px 56px', transform: [{ rotate: '14deg' }, { scale: leafScale }] } as any} />
  </ArtIn></Animated.View>;
}
const ART = { star: Star, saw: Saw, party: Party, seed: Seed };

/* ---------------- one slide ---------------- */
function Slide({ i, on, n, cur }: { i: number; on: boolean; n: number; cur: number }) {
  const S = SLIDES[i], A = ART[S.art];
  let from = 0; const blocks = S.blocks.map(b => { const el = <TypedBlock key={b.key} b={b} from={from} n={n} cur={cur} />; from += charsOf([b]).length; return el; });
  const art = <View style={st.art}><A on={on} /></View>;
  if (i === 2) return <View style={[st.slide, { paddingTop: 40, paddingBottom: 10 }]}>
    <View>{blocks.slice(0, 3)}</View>
    <View style={[st.art, { marginBottom: 0, marginTop: 18 }]}><A on={on} /></View>
    <View style={{ marginTop: 18, marginBottom: 6 }}>{blocks.slice(3)}</View></View>;
  return <View style={st.slide}>{art}{blocks}</View>;
}

/* ---------------- the screen ---------------- */
export default function Carousel({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const [si, setSi] = useState(0);
  const [n, setN] = useState(0), [cur, setCur] = useState(-1), [held, setHeld] = useState(true), [prog, setProg] = useState(0);
  const run = useRef(0), typing = useRef(false), seen = useRef<Set<number>>(new Set());
  const track = useState(() => new Animated.Value(0))[0], hold = useState(() => new Animated.Value(1))[0];
  const dots = useRef(SLIDES.map((_, k) => new Animated.Value(k === 0 ? 1 : 0))).current;

  useEffect(() => {      // slide(i): move the track, light the dot, hold the button, type (or reveal) the slide
    const me = ++run.current, chars = SLIDES[si].blocks.flatMap(b => charsOf([b])), total = chars.length || 1;
    Animated.timing(track, { toValue: -si * width, duration: 650, easing: EASE, useNativeDriver: true }).start();
    dots.forEach((d, k) => Animated.timing(d, { toValue: k === si ? 1 : 0, duration: 400, easing: SPRING, useNativeDriver: false }).start());
    setHeld(true); setProg(0);
    const t0 = setTimeout(() => sfx(SLIDES[si].sound), 160);
    const done = () => { if (me !== run.current) return; typing.current = false; seen.current.add(si); setN(total); setHeld(false); setProg(0); };
    if (seen.current.has(si)) { setN(total); setCur(-1); done(); return () => clearTimeout(t0); }
    setN(0); setCur(-1); typing.current = true;
    (async () => {
      const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
      await wait(260); let k = 0;
      for (const b of SLIDES[si].blocks) {
        for (const ch of charsOf([b])) {
          if (me !== run.current) return;
          k++; setN(k); setCur(k - 1); setProg(k / total);
          if (k % 2 && /\S/.test(ch.c)) sfx('tick');
          await wait(/[!?]/.test(ch.c) ? 140 : ch.c === '.' ? 70 : ch.c === ',' ? 90 : ch.big ? 60 : 22);
        }
        if (me !== run.current) return;
        await wait(160);
      }
      done(); setTimeout(() => { if (me === run.current) setCur(-1); }, 1400);
    })();
    return () => clearTimeout(t0);
  }, [si, width, track, dots]);
  useEffect(() => { Animated.timing(hold, { toValue: held ? 1 : 0, duration: held ? 0 : 500, easing: EASE, useNativeDriver: true }).start(); }, [held, hold]);

  const finish = () => {   // a tap while it writes finishes the sentence
    if (!typing.current) return; run.current++; typing.current = false; seen.current.add(si);
    setN(SLIDES[si].blocks.flatMap(b => charsOf([b])).length); setCur(-1); setHeld(false); setProg(0);
  };
  const next = () => { if (held) return; sfx('tok'); if (si < SLIDES.length - 1) setSi(si + 1); else onDone(); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 40) swipe.current(g.dx < 0 ? 1 : -1); else finish(); },
  })).current;
  const swipe = useRef((d: number) => {}); swipe.current = d => { if (!held) setSi(x => Math.max(0, Math.min(SLIDES.length - 1, x + d))); };

  return <View style={st.root}>
    <View style={StyleSheet.absoluteFill} pointerEvents="none"><Image source={IMG.bg} style={{ width: '100%', height: '100%' }} resizeMode="stretch" /></View>
    <View style={st.scr}>
      <View style={st.trackWrap} {...pan.panHandlers}>
        <Animated.View style={[st.track, { width: width * SLIDES.length, transform: [{ translateX: track }] }]}>
          {SLIDES.map((_, k) => <View key={k} style={{ width }}><Slide i={k} on={k === si} n={k === si ? n : seen.current.has(k) ? 9999 : 0} cur={k === si ? cur : -1} /></View>)}
        </Animated.View>
      </View>
      <View style={st.foot}>
        <View style={st.dots}>{dots.map((d, k) => <Animated.View key={k} style={[st.dot, {
          width: d.interpolate({ inputRange: [0, 1], outputRange: [8, 26] }), backgroundColor: d.interpolate({ inputRange: [0, 1], outputRange: [OB.fieldb, OB.acc] }) }]} />)}</View>
        <Animated.View style={{ opacity: hold.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: hold.interpolate({ inputRange: [0, 1], outputRange: [0, 10] }) }] }} pointerEvents={held ? 'none' : 'auto'}>
          <Pressable onPress={next} style={({ pressed }) => [st.cta, pressed && { transform: [{ translateY: 1 }, { scale: 0.985 }] }]}>
            <View style={st.face} pointerEvents="none"><Image source={IMG.face} style={{ width: '100%', height: '100%' }} /></View>
            <View style={st.fillClip}><View style={[st.fill, { width: `${prog * 100}%` }]} /></View>
            <Text style={st.lbl}>Continue</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
    <Mute />
  </View>;
}

/* the small sound button through the onboarding (sfx.js .snd-mute), baked from the HTML */
const SPK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#BFD5FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
export function Mute() {
  const [m, setM] = useState(isMuted());
  return <Pressable onPress={() => setM(toggleMute())} hitSlop={6} style={{ position: 'absolute', right: 14, top: 55, width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(141,184,255,0.25)', alignItems: 'center', justifyContent: 'center' }}>
    <SvgXml width={20} height={20} xml={SPK + (m ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>')} /></Pressable>;
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#050B1F' },
  scr: { flex: 1, paddingTop: 66, paddingHorizontal: 24, paddingBottom: 34 },
  trackWrap: { flex: 1, marginHorizontal: -24, overflow: 'hidden' },
  track: { flex: 1, flexDirection: 'row' },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26, paddingBottom: 30 },
  art: { height: 200, width: '100%', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  foot: { gap: 18, paddingTop: 0 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7 },
  dot: { height: 8, borderRadius: 99 },
  cta: { height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  face: { position: 'absolute', left: -24, top: -24, right: -24, bottom: -24 },
  fillClip: { ...StyleSheet.absoluteFill as any, borderRadius: 999, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.2)' },
  lbl: { fontFamily: F.xb, fontSize: 16.5, color: '#fff', textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
});
