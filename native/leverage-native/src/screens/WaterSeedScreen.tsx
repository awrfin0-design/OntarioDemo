// "Water your seed": tap three times; each time the can swings in, tips and sprays, the soil darkens and the seed
// grows a stage (the HTML app's welcome.js water() and its .can styles, carried over). On the third, it sprouts.
import React, { useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Hero3D, { HeroHost } from '../components/Hero3D';
import { sfx, buzz } from '../audio/sfx';
import { F } from '../theme';

const MSG = ['Nice. Two more.', 'One more...', 'It sprouted!'];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const { width: SW } = Dimensions.get('window');

export default function WaterSeedScreen({ onDone }: { onDone: () => void }) {
  const host = useRef<HeroHost | null>(null);
  const [n, setN] = useState(0);
  const [title, setTitle] = useState('Water your seed');
  const [msg, setMsg] = useState('Tap it 3 times to bring your goal to life');
  const busy = useRef(false);
  const can = useState(() => new Animated.Value(0))[0];           // 0 out of sight, 1 tipped in
  const drops = useState(() => Array.from({ length: 26 }, () => ({ v: new Animated.Value(0), x: Math.random(), d: Math.random() })))[0];

  const spray = () => drops.forEach((dr, i) => {
    dr.v.setValue(0);
    Animated.timing(dr.v, { toValue: 1, duration: 520 + dr.d * 260, delay: i * 18, easing: Easing.in(Easing.quad), useNativeDriver: true }).start();
  });

  const water = async () => {
    if (n >= 3 || busy.current) return;
    busy.current = true;
    const k = n + 1; setN(k);
    Animated.timing(can, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    await wait(320);
    sfx('pour'); buzz.tap(); spray();
    await wait(420);
    host.current?._water?.();
    host.current?._setStage?.(k === 1 ? .33 : k === 2 ? .66 : 1);
    host.current?._poke?.(k === 3);
    setMsg(k < 3 ? MSG[k - 1] : 'Your goal is live');
    await wait(380);
    Animated.timing(can, { toValue: 0, duration: 300, useNativeDriver: true }).start();
    busy.current = false;
    if (k < 3) return;
    setTitle(MSG[2]); sfx('sprouted'); buzz.ok();
    await wait(1700);
    onDone();
  };

  return (
    <LinearGradient colors={['#0A1A44', '#060D22']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={st.head}>
          <Text style={st.title}>{title}</Text>
          <Text style={st.sub}>{msg}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Hero3D kind="sprout-blue" level={0} style={{ flex: 1, height: undefined }} onReady={h => { host.current = h; }} onTap={water} />
          {/* the can */}
          <Animated.View pointerEvents="none" style={[st.can, {
            opacity: can, transform: [
              { translateX: can.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }) }, { translateY: can.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) },
              { rotate: can.interpolate({ inputRange: [0, 1], outputRange: ['18deg', '-32deg'] }) }, { scale: can.interpolate({ inputRange: [0, 1], outputRange: [.8, 1] }) }],
          }]}>
            <View style={st.handle} />
            <LinearGradient colors={['#1B43A8', '#8DB8FF', '#2F6FED', '#DCE8FF', '#1D4ED8']} locations={[0, .3, .55, .74, 1]} start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={st.body}>
              <View style={st.shine} />
            </LinearGradient>
            <LinearGradient colors={['#8DB8FF', '#1B43A8']} style={st.spout}><LinearGradient colors={['#DCE8FF', '#2F6FED']} start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={st.rose} /></LinearGradient>
          </Animated.View>
          {/* the spray: drops stretched along their fall, with a glint */}
          {drops.map((dr, i) => <Animated.View key={i} pointerEvents="none" style={[st.drop, {
            left: SW * .5 + (dr.x - .5) * 70, top: '28%',
            opacity: dr.v.interpolate({ inputRange: [0, .1, .85, 1], outputRange: [0, .95, .9, 0] }),
            transform: [{ translateY: dr.v.interpolate({ inputRange: [0, 1], outputRange: [0, 150 + dr.d * 60] }) }, { translateX: dr.v.interpolate({ inputRange: [0, 1], outputRange: [0, (dr.x - .5) * 40] }) }],
          }]} />)}
        </View>
        <View style={st.foot}>{[0, 1, 2].map(i => <View key={i} style={[st.dot, i < n && st.dotOn]} />)}</View>
      </SafeAreaView>
    </LinearGradient>
  );
}
// the same measurements as welcome.css
const st = StyleSheet.create({
  head: { alignItems: 'center', paddingTop: 24, gap: 8, paddingHorizontal: 20 },
  title: { color: '#fff', fontFamily: F.bl, fontSize: 32, letterSpacing: -1, lineHeight: 34, textAlign: 'center' },
  sub: { color: '#BFD5FF', fontFamily: F.sb, fontSize: 15, minHeight: 20, textAlign: 'center' },
  can: { position: 'absolute', left: '60%', top: '20%', width: 104, height: 80, shadowColor: '#000', shadowOpacity: .5, shadowRadius: 14, shadowOffset: { width: 0, height: 12 } },
  body: { position: 'absolute', left: 30, top: 26, width: 60, height: 46, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  shine: { position: 'absolute', left: 6, right: 6, top: 8, height: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,.4)' },
  handle: { position: 'absolute', left: 52, top: 8, width: 40, height: 34, borderWidth: 6, borderColor: '#2F6FED', borderBottomWidth: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  spout: { position: 'absolute', left: 2, top: 30, width: 44, height: 9, borderRadius: 5, transform: [{ rotate: '-32deg' }] },
  rose: { position: 'absolute', left: -8, top: -5, width: 16, height: 19, borderTopLeftRadius: 5, borderBottomLeftRadius: 5, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  drop: { position: 'absolute', width: 3, height: 12, borderRadius: 2, backgroundColor: 'rgba(220,234,255,.95)' },
  foot: { flexDirection: 'row', gap: 9, justifyContent: 'center', paddingVertical: 26 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,.16)' },
  dotOn: { backgroundColor: '#fff', shadowColor: '#BFD5FF', shadowOpacity: .9, shadowRadius: 14, transform: [{ scale: 1.15 }] },
});
