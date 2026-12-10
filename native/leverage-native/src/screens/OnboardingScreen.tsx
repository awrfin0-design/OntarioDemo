// First launch, page by page as in the HTML app (welcome.html / onboard.js):
// starry-night intro → what will you achieve → welcome → 100% free → first step → your name → your first commitment
// → Leverage (pain > pleasure) → I pledge (typewriter, slide to agree) → warning → cookies → reminders → share → water your seed.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import { C, F, R } from '../theme';
import { Btn, P } from '../components/ui';
import IntroScene from '../components/IntroScene';
import Art3D from '../components/Art3D';
import CreateScreen from './CreateScreen';
import WaterSeedScreen from './WaterSeedScreen';
import { useStore } from '../state/store';
import { sfx, buzz, startMusic } from '../audio/sfx';

/** Types its text out a letter at a time with the typing tick, like the HTML's [data-tw] headings. */
function TW({ text, style, ms = 55, onDone }: { text: string; style?: any; ms?: number; onDone?: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let i = 0;   // each page has its own heading, so a new text means a fresh component
    const id = setInterval(() => { i++; setN(i); if (i % 2) sfx('tick'); if (i >= text.length) { clearInterval(id); onDone?.(); } }, ms);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [text]);
  return <Text style={style}>{text.slice(0, n)}<Text style={{ opacity: 0 }}>{text.slice(n)}</Text></Text>;
}

/** Buttons slide up into place once the heading has typed out. */
function In({ show, children }: { show: boolean; children: React.ReactNode }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { if (show) Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [show, v]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }} pointerEvents={show ? 'auto' : 'none'}>{children}</Animated.View>;
}

/** "Slide to Agree": drag the knob to the end. */
function SlideToAgree({ onDone }: { onDone: () => void }) {
  const x = useState(() => new Animated.Value(0))[0], wRef = useRef(0), K = 56;
  // eslint-disable-next-line react-hooks/refs -- the gesture handlers read these refs when touched, not while rendering
  const pr = useState(() => {
    const max = () => wRef.current - K - 8;
    let dx = 0, done = false;
    // release and interruption end the same way, so the knob never sticks halfway
    const end = () => {
      if (done) return;
      if (dx > max() - 22) { done = true; Animated.timing(x, { toValue: max(), duration: 120, useNativeDriver: true }).start(); buzz.ok(); sfx('stamp'); setTimeout(onDone, 300); }
      else Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { dx = 0; },
      onPanResponderMove: (_, g) => { dx = Math.max(0, Math.min(g.dx, max())); x.setValue(dx); },
      onPanResponderRelease: end, onPanResponderTerminate: end,
    });
  })[0];
  return (
    <View style={st.slide} onLayout={e => { wRef.current = e.nativeEvent.layout.width; }}>
      <Text style={st.slideT} selectable={false}>Slide to Agree</Text>
      <Animated.View {...pr.panHandlers} style={[st.knob, { transform: [{ translateX: x }] }]}><Text style={st.knobT}>›</Text></Animated.View>
    </View>
  );
}

type Pg = 'intro' | 'achieve' | 'welcome' | 'free' | 'first' | 'name' | 'create' | 'leverage' | 'pledge' | 'warning' | 'cookies' | 'remind' | 'share' | 'water';
const ORDER: Pg[] = ['intro', 'achieve', 'welcome', 'free', 'first', 'name', 'create', 'leverage', 'pledge', 'warning', 'cookies', 'remind', 'share', 'water'];

export default function OnboardingScreen() {
  const { s, d } = useStore();
  const [pg, setPg] = useState<Pg>('intro');
  const [typed, setTyped] = useState(false);
  const [name, setName] = useState('');
  const [grace, setGrace] = useState(7);
  const next = () => { setTyped(false); sfx('page'); setPg(ORDER[ORDER.indexOf(pg) + 1]); };
  const c = s.commitments[s.commitments.length - 1];
  const amt = c?.pledge ?? 0;

  if (pg === 'create') return <CreateScreen first onDone={next} />;
  if (pg === 'water') return <WaterSeedScreen onDone={() => { d({ t: 'onboard', name: name.trim() }); startMusic(); }} />;
  if (pg === 'intro') return <View style={{ flex: 1, backgroundColor: C.bg }}><IntroScene />
    <View style={{ position: 'absolute', left: 24, right: 24, bottom: 40 }}><Btn title="Begin" onPress={next} sound="next" /></View></View>;

  const page = (() => {
    switch (pg) {
      case 'achieve': return <>
        <Art3D kind="target" />
        <TW style={st.big} text="What will you achieve..." onDone={() => setTyped(true)} />
        <In show={typed}><P style={st.c}>When you do those things you wish you were doing, but have been avoiding?</P>
          <Btn title="Continue" style={st.cta} onPress={next} /></In></>;
      case 'welcome': return <>
        <Text style={st.small}>Welcome to</Text><Text style={st.huge}>Leverage</Text>
        <View style={{ gap: 6, marginTop: 18 }}>{['Results. Faster.', 'Backed by Science', 'Made with Love in the U.S.'].map(x => <Text key={x} style={st.li}>{x}</Text>)}</View>
        <Btn title="Continue" style={st.cta} onPress={next} /></>;
      case 'free': return <>
        <Art3D kind="star" />
        <View style={{ gap: 6, marginTop: 8 }}>{['No Fees', 'No Subscriptions', 'No Ads'].map(x => <Text key={x} style={st.li}>✓ {x}</Text>)}</View>
        <Text style={st.big}>Leverage is 100% Free</Text>
        <Btn title="Continue" style={st.cta} sound="party" onPress={next} /></>;
      case 'first': return <>
        <Art3D kind="stickman" />
        <TW style={st.big} text="Let's Take The First Step!" onDone={() => setTyped(true)} />
        <In show={typed}><Btn title="Continue" style={st.cta} onPress={next} /></In></>;
      case 'name': return <>
        <Text style={st.big}>What should we call you?</Text>
        <P style={st.c}>Just a first name is fine.</P>
        <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={C.dim} style={st.in} maxLength={20} autoFocus />
        <Btn title="Continue" style={st.cta} disabled={!name.trim()} onPress={next} /></>;
      case 'leverage': return <>
        <Text style={st.small}>We’ll use...</Text><Text style={[st.huge, { letterSpacing: 4 }]}>LEVERAGE</Text>
        <P style={st.c}>It’s simple. When <Text style={{ color: C.red }}>pain</Text> &gt; <Text style={{ color: C.green }}>pleasure</Text>, we change our actions.</P>
        <P style={{ ...st.c, color: C.dim }}>Loss aversion: losing $20 feels about twice as strong as gaining $20.</P>
        <Btn title="Continue to my commitment" style={st.cta} onPress={next} /></>;
      case 'pledge': return <>
        <TW style={st.big} text="I pledge..." ms={110} onDone={() => setTyped(true)} />
        <In show={typed}>
          <Text style={[st.huge, { color: C.gold }]}>${amt}</Text>
          <P style={st.c}>to pay each time I miss my goal: {c?.goal}</P>
          <View style={st.note}><Text style={st.noteH}>NOT a fee</Text>
            <P>You are NOT paying anything right now.</P>
            <P>HONOR SYSTEM. You’ll only pay if you miss your goal and authorize release of funds at that time.</P>
            <P>The Leverage app is 100% FREE. No upsells or forced fees anywhere.</P></View>
          <SlideToAgree onDone={next} />
        </In></>;
      case 'warning': return <>
        <TW style={[st.big, { color: C.yellow }]} text="Warning" onDone={() => setTyped(true)} />
        <In show={typed}>
          <P style={st.c}>You must tap “Success” or “Missed” no later than {grace} days after EACH deadline. If not, the commitment is considered missed and you’ll be requested to release funds.</P>
          <View style={st.stepper}><Text style={st.li}>Adjust to...</Text>
            <Btn small kind="ghost" title="−" onPress={() => setGrace(g => Math.max(1, g - 1))} /><Text style={st.li}>{grace} days</Text>
            <Btn small kind="ghost" title="+" onPress={() => setGrace(g => Math.min(14, g + 1))} /></View>
          <Btn title="Agree" style={st.cta} onPress={next} /></In></>;
      case 'cookies': return <>
        <Art3D kind="cookie" />
        <Text style={st.big}>Yum... Cookies!</Text>
        <P style={st.c}>Allowing “Tracking” lets us use data to...</P>
        <P style={st.c}>• Suggest commitments that fit you best{'\n'}• Improve the app for you with anonymized bug reports and analytics</P>
        <Btn title="Continue" style={st.cta} onPress={next} /></>;
      case 'remind': return <>
        <Art3D kind="star" />
        <Text style={st.big}>I will remind you!</Text>
        <P style={st.c}>Allow me to help you stay consistent.</P>
        <Btn title="Turn on notifications" style={st.cta} sound="bellring" onPress={async () => { try { await Notifications.requestPermissionsAsync(); } catch { } next(); }} />
        <Btn title="Maybe later" kind="ghost" small style={{ marginTop: 10 }} onPress={next} /></>;
      case 'share': return <>
        <Text style={st.big}>Share your commitment</Text>
        <P style={st.c}>Sharing is fun and you will be more likely to keep your commitment.</P>
        <Btn title="Share" style={st.cta} onPress={async () => { try { await Share.share({ message: `I will ${c?.goal ?? 'keep my commitment'} on Leverage.` }); d({ t: 'found', k: 'share' }); } catch { } next(); }} />
        <Btn title="Skip" kind="ghost" small style={{ marginTop: 10 }} onPress={next} /></>;
    }
  })();

  return (
    <LinearGradient colors={['#020614', '#060D22', '#0B1736']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center' }}>{page}</SafeAreaView>
    </LinearGradient>
  );
}
const st = StyleSheet.create({
  big: { color: C.text, fontFamily: F.b, fontSize: 32, textAlign: 'center', marginVertical: 10 },
  huge: { color: C.text, fontFamily: F.xb, fontSize: 52, textAlign: 'center' },
  small: { color: C.sub, fontFamily: F.m, fontSize: 18, textAlign: 'center' },
  li: { color: C.text, fontFamily: F.sb, fontSize: 18, textAlign: 'center' },
  c: { textAlign: 'center', marginTop: 8 },
  cta: { marginTop: 26 },
  in: { backgroundColor: C.card, color: C.text, fontFamily: F.m, fontSize: 20, borderRadius: R.md, padding: 16, borderWidth: 1, borderColor: C.line, marginTop: 16 },
  note: { backgroundColor: C.card, borderRadius: R.md, padding: 14, gap: 6, marginVertical: 18 },
  noteH: { color: C.gold, fontFamily: F.xb, fontSize: 15 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 16 },
  slide: { height: 64, borderRadius: 999, backgroundColor: C.card2, justifyContent: 'center', paddingHorizontal: 4, paddingRight: 12 },
  slideT: { color: C.sub, fontFamily: F.sb, fontSize: 16, textAlign: 'center' },
  knob: { position: 'absolute', left: 4, width: 56, height: 56, borderRadius: 28, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  knobT: { color: '#fff', fontFamily: F.b, fontSize: 28 },
});
