// When a commitment's last day is answered: 100% → trophy; 40–99% → claim or let go; under 40% → the trophy greys and gently bursts into bubbles.
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { C } from '../theme';
import { Btn, Card, H2, P } from '../components/ui';
import { useStore } from '../state/store';
import { outcome, successPct } from '../logic/model';
import { sfx, buzz } from '../audio/sfx';

export default function FinishSheet() {
  const { s, d } = useStore();
  const c = s.commitments.find(k => k.id === s.pending.finish);
  const pct = c ? successPct(c) : 0, kind = outcome(pct);
  const [burst, setBurst] = useState(false);
  const cup = useState(() => new Animated.Value(1))[0];
  const bubs = useState(() => Array.from({ length: 9 }, () => new Animated.Value(0)))[0];

  useEffect(() => {
    if (!c) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the finish animation when a new commitment finishes
    setBurst(false); cup.setValue(1); bubs.forEach(b => b.setValue(0));
    if (kind === 'trophy') { sfx('trophy'); buzz.ok(); }
    // eslint-disable-next-line react-hooks/immutability -- the 3D scene's host / GL control object is mutable by design: the scene and the screen talk through it
    if (kind === 'burst') setTimeout(pop, 900);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [c?.id]);

  const pop = () => {
    setBurst(true);
    Animated.timing(cup, { toValue: 0, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    bubs.forEach((b, i) => setTimeout(() => {
      Animated.timing(b, { toValue: 1, duration: 1300, easing: Easing.out(Easing.sin), useNativeDriver: true }).start();
      setTimeout(() => sfx('bubble', .5), 1100);
    }, i * 110));
  };
  if (!c) return null;
  const gold = kind === 'trophy';
  return (
    <Modal transparent visible animationType="fade">
      <View style={st.dim}><Card style={[st.card, !gold && { backgroundColor: '#1A1F33' }]}>
        <View style={st.stage}>
          <Animated.View style={{ opacity: cup, transform: [{ scale: cup.interpolate({ inputRange: [0, 1], outputRange: [.6, 1] }) }] }}>
            <Cup color={gold ? C.gold : '#8A90A6'} />
          </Animated.View>
          {!gold && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'transparent' }]} pointerEvents="none">
            {bubs.map((b, i) => <Animated.View key={i} style={[st.bub, {
              left: 70 + (i % 3) * 30 + (i * 7) % 13, top: 60 + Math.floor(i / 3) * 18,
              opacity: b.interpolate({ inputRange: [0, .1, .85, 1], outputRange: [0, burst ? .9 : 0, .7, 0] }),
              transform: [{ translateY: b.interpolate({ inputRange: [0, 1], outputRange: [0, -70 - i * 6] }) },
                { scale: b.interpolate({ inputRange: [0, .85, 1], outputRange: [.4, 1, 1.5] }) }],
            }]} />)}
          </View>}
        </View>
        {gold && <><H2 style={st.c}>Trophy earned</H2><P style={st.c}>{c.goal} · 100%</P>
          <Btn kind="gold" title="Add to cabinet" sound="claim" onPress={() => d({ t: 'claim', id: c.id })} /></>}
        {kind === 'choose' && <><H2 style={st.c}>{pct}% done</H2>
          <P style={st.c}>You kept most of it. Take the trophy, or let this one go.</P>
          <Btn kind="gold" title="Claim trophy" sound="claim" onPress={() => d({ t: 'claim', id: c.id })} />
          <Btn kind="ghost" small title="Let it go" style={{ marginTop: 10 }} onPress={() => { pop(); setTimeout(() => d({ t: 'letGo', id: c.id }), 1700); }} /></>}
        {kind === 'burst' && <><H2 style={st.c}>Not this time</H2>
          <P style={st.c}>{pct}% of check-ins. The bubble burst, and that’s okay. Start again when you’re ready.</P>
          <Btn kind="ghost" title="Got it" onPress={() => d({ t: 'letGo', id: c.id })} /></>}
      </Card></View>
    </Modal>
  );
}
/** A simple trophy drawn with views, so it can turn grey. */
export function Cup({ color, size = 1 }: { color: string; size?: number }) {
  const z = (n: number) => n * size;
  return <View style={{ alignItems: 'center' }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      <View style={{ width: z(18), height: z(26), borderWidth: z(5), borderColor: color, borderRightWidth: 0, borderTopLeftRadius: z(13), borderBottomLeftRadius: z(13), marginTop: z(6) }} />
      <View style={{ width: z(60), height: z(54), backgroundColor: color, borderBottomLeftRadius: z(30), borderBottomRightRadius: z(30) }} />
      <View style={{ width: z(18), height: z(26), borderWidth: z(5), borderColor: color, borderLeftWidth: 0, borderTopRightRadius: z(13), borderBottomRightRadius: z(13), marginTop: z(6) }} />
    </View>
    <View style={{ width: z(12), height: z(16), backgroundColor: color }} />
    <View style={{ width: z(44), height: z(10), backgroundColor: color, borderRadius: z(3) }} />
  </View>;
}
const st = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(3,7,20,.75)', justifyContent: 'center', padding: 24 },
  card: { gap: 8 }, c: { textAlign: 'center' },
  stage: { height: 160, alignItems: 'center', justifyContent: 'center' },
  bub: { position: 'absolute', width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: 'rgba(200,215,255,.8)', backgroundColor: 'rgba(170,190,255,.12)' },
});
