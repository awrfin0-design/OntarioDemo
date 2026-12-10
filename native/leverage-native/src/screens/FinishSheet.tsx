// When a commitment's last day is answered: 100% → trophy; 40–99% → claim or let go; under 40% → the trophy greys and gently bursts into bubbles.
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGrad, Path, Rect, Stop } from 'react-native-svg';
import { C, F } from '../theme';
import { Btn } from '../components/ui';
import { useStore } from '../state/store';
import { outcome, successPct } from '../logic/model';
import { sfx, buzz } from '../audio/sfx';

export default function FinishSheet() {
  const { s, d } = useStore();
  const c = s.commitments.find(k => k.id === s.pending.finish);
  const pct = c ? successPct(c) : 0, kind = outcome(pct);
  const [burst, setBurst] = useState(false), [acts, setActs] = useState(true), [claimed, setClaimed] = useState(false);
  const cup = useState(() => new Animated.Value(1))[0];
  const bubs = useState(() => Array.from({ length: 13 }, () => new Animated.Value(0)))[0];

  useEffect(() => {
    if (!c) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the finish animation when a new commitment finishes
    setBurst(false); setActs(kind !== 'burst'); setClaimed(false); cup.setValue(1); bubs.forEach(b => b.setValue(0));
    if (kind === 'trophy') { sfx('trophy'); buzz.ok(); }
    // eslint-disable-next-line react-hooks/immutability -- the 3D scene's host / GL control object is mutable by design: the scene and the screen talk through it
    if (kind === 'burst') setTimeout(() => { pop(); setTimeout(() => setActs(true), 900 + 13 * 140 + 300); }, 900);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [c?.id]);

  const pop = () => {
    setBurst(true);
    Animated.timing(cup, { toValue: 0, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    bubs.forEach((b, i) => setTimeout(() => {
      Animated.timing(b, { toValue: 1, duration: 1300, easing: Easing.out(Easing.sin), useNativeDriver: true }).start();
      setTimeout(() => sfx('bubble', .5), 1100);
    }, i * 140));
    sfx('soft');
  };
  if (!c) return null;
  // the HTML's .fin-card: gold for the trophy, slate grey for a short finish; copy word for word from path.js
  const gold = kind === 'trophy' || claimed, goal = c.goal || 'Your goal';
  return (
    <Modal transparent visible animationType="fade">
      <View style={st.dim}><View style={st.card}>
        <LinearGradient colors={gold ? ['#FFF3C4', '#FFD35A', '#F2AE00'] : ['#5B6474', '#3C4452', '#2C323D']} locations={gold ? [0, .55, 1] : [0, .6, 1]} start={{ x: 0, y: 0 }} end={{ x: .9, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={st.stage}>
          <Animated.View style={{ opacity: cup, transform: [{ scale: cup.interpolate({ inputRange: [0, 1], outputRange: [.86, 1] }) }] }}><Cup grey={!gold} size={110} /></Animated.View>
          {!gold && <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {bubs.map((b, i) => { const sz = 10 + (i * 7) % 22, x = ((i * 37) % 120) - 60, y = ((i * 23) % 70) - 35;
              return <Animated.View key={i} style={[st.bub, { width: sz, height: sz, borderRadius: sz / 2, left: 140 - sz / 2 + x, top: 60 - sz / 2 + y,
                opacity: b.interpolate({ inputRange: [0, .25, .85, 1], outputRange: [0, 1, 1, 0] }),
                transform: [{ translateY: b.interpolate({ inputRange: [0, .85, 1], outputRange: [0, -30 - (i * 11) % 40, -40 - (i * 13) % 40] }) }, { scale: b.interpolate({ inputRange: [0, .25, .85, 1], outputRange: [.2, 1, 1, 1.6] }) }] }]}>
                <View style={st.shine} /></Animated.View>; })}
          </View>}
        </View>
        {kind === 'trophy' ? <><Text style={[st.h2, { color: '#3A2600' }]}>Commitment complete</Text>
            <Text style={[st.p, { color: '#3A2600' }]}><Text style={st.b}>{goal}</Text> is done</Text></>
          : <><Text style={[st.h2, { color: gold ? '#3A2600' : '#F2F5FA' }]}>{kind === 'choose' ? 'You Finished' : 'Not This Time'}</Text>
            <Text style={[st.p, { color: gold ? '#3A2600' : '#C9D1DE' }]}><Text style={st.b}>{goal}</Text>: you kept <Text style={st.b}>{pct}%</Text> of your check-ins.{kind === 'choose' ? ' Do you want to keep the trophy?' : ''}</Text></>}
        <View style={{ gap: 8, marginTop: 6, opacity: acts ? 1 : 0 }} pointerEvents={acts ? 'auto' : 'none'}>
          {kind === 'trophy' && <Btn title="Claim trophy" sound="claim" onPress={() => d({ t: 'claim', id: c.id })} />}
          {kind === 'choose' && !claimed && <><Btn title="Claim trophy" sound="claim" onPress={() => { setClaimed(true); setTimeout(() => d({ t: 'claim', id: c.id }), 900); }} />
            <Btn kind="ghost" title="Let it go" onPress={() => { setActs(false); pop(); setTimeout(() => d({ t: 'letGo', id: c.id }), 1900 + 13 * 140); }} /></>}
          {kind === 'burst' && <Btn title="Got it" onPress={() => d({ t: 'letGo', id: c.id })} />}
        </View>
      </View></View>
    </Modal>
  );
}
/** The HTML's trophy (path.js TROPHY), same paths and gradient; grey = the short finish. */
export function Cup({ grey, size = 110, color }: { grey?: boolean; size?: number; color?: string }) {
  const g = grey || (color && color !== C.gold);
  const s0 = g ? '#F2F2F2' : '#FFF4C2', s1 = g ? '#B9B9B9' : '#FFC93C', s2 = g ? '#7A7A7A' : '#C98500', ln = g ? '#5A5A5A' : '#8A5A00', arm = g ? '#A6A6A6' : '#E0A100', base = g ? '#2E2E2E' : '#3A2A0A';
  const w = size > 20 ? size : size * 110;
  return <Svg width={w} height={w} viewBox="0 0 120 120">
    <Defs><SvgGrad id="fcG" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={s0} /><Stop offset=".45" stopColor={s1} /><Stop offset="1" stopColor={s2} /></SvgGrad></Defs>
    <Path d="M30 18h60v22a30 30 0 0 1-60 0z" fill="url(#fcG)" stroke={ln} strokeWidth={3} />
    <Path d="M30 26H16a14 14 0 0 0 16 22M90 26h14a14 14 0 0 1-16 22" fill="none" stroke={arm} strokeWidth={7} strokeLinecap="round" />
    <Path d="M52 70h16v14H52z" fill={arm} /><Rect x={38} y={84} width={44} height={12} rx={4} fill="url(#fcG)" stroke={ln} strokeWidth={3} />
    <Rect x={32} y={96} width={56} height={10} rx={4} fill={base} /><Path d="M42 24c0 14 4 24 12 30" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={.7} />
  </Svg>;
}
const st = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(4,10,30,.62)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 330, paddingTop: 26, paddingHorizontal: 20, paddingBottom: 18, borderRadius: 26, overflow: 'hidden', alignItems: 'stretch', shadowColor: '#000', shadowOpacity: .45, shadowRadius: 30, shadowOffset: { width: 0, height: 24 } },
  stage: { height: 120, alignItems: 'center', justifyContent: 'center' },
  h2: { fontFamily: F.xb, fontSize: 27, textAlign: 'center', marginTop: 4, marginBottom: 6 },
  p: { fontFamily: F.m, fontSize: 15, lineHeight: 20, textAlign: 'center', marginBottom: 16 },
  b: { fontFamily: F.xb },
  bub: { position: 'absolute', backgroundColor: 'rgba(190,210,240,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.55)' },
  shine: { position: 'absolute', left: '18%', top: '14%', width: '34%', height: '34%', borderRadius: 99, backgroundColor: 'rgba(255,255,255,.75)' },
});
