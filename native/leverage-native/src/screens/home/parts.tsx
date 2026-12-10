// Home's pieces, translated from the HTML (welcome.html / welcome.css, dark theme), measured from the prototype at
// 366×820: the greeting with the date and level chip, the XP row, the hero plant, the commitment card, the tab bar
// and the "+N XP" chip that flies up into the bar.
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { F } from '../../theme';
import { levelName, need } from '../../logic/model';
import { sfx, buzz } from '../../audio/sfx';

export const H = { ink: 'rgb(234,240,255)', sub: 'rgb(191,213,255)', date: 'rgb(169,184,218)', faint: 'rgb(143,165,214)', acc: 'rgb(141,184,255)', bg: '#050B1F' };
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const longDate = (d: Date) => `${WD[d.getDay()]}, ${MO[d.getMonth()]} ${d.getDate()}`;

/** The dark-blue page behind home (.aurora: four soft radial glows, each fading out by 65%). */
export function Aurora() {
  const blobs = [[-118, -61, 422, 'rgb(47,111,237)', .5], [175, 247, 415, 'rgb(141,184,255)', .22], [-59, 391, 436, 'rgb(47,111,237)', .3], [79, 639, 396, 'rgb(29,78,216)', .45]] as const;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: H.bg, overflow: 'hidden' }]}>
    {blobs.map(([x, y, s, c, o], i) => <Svg key={i} width={s} height={s} style={{ position: 'absolute', left: x, top: y }}>
      <Defs><RadialGradient id={'a' + i} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={c} stopOpacity={o} /><Stop offset=".65" stopColor={c} stopOpacity={0} /></RadialGradient></Defs>
      <Circle cx={s / 2} cy={s / 2} r={s / 2} fill={`url(#a${i})`} />
    </Svg>)}
  </View>;
}

/** "Hi, Alex" with the date below, and the level chip on the right (.home-head). `show` 0..1 brings it in. */
export function Hello({ name, lv, date, onLevel }: { name: string; lv: number; date: string; onLevel?: () => void }) {
  return <View style={st.head}>
    <View style={{ flex: 1 }}>
      <Text style={st.hi} numberOfLines={1}>Hi, <Text>{name}</Text></Text>
      <Text style={st.date}>{date}</Text>
    </View>
    <Pressable onPress={() => { sfx('tok'); onLevel?.(); }}>
      <LinearGradient colors={['rgb(29,58,134)', 'rgb(38,44,120)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.lvl}>
        <Text style={st.lvlT}>Level <Text style={{ fontFamily: F.bl, color: '#fff' }}>{lv}</Text>  {levelName(lv)}</Text>
      </LinearGradient>
    </Pressable>
  </View>;
}

/** The XP bar and "30 / 100 XP" (.xp-row). The fill eases to its new width the way the HTML's transition does. */
export function XpRow({ lv, cur }: { lv: number; cur: number }) {
  const n = need(lv);
  const w = useState(() => new Animated.Value(cur / n))[0];
  const [shown, setShown] = useState(cur);
  useEffect(() => {
    Animated.timing(w, { toValue: cur / n, duration: 900, easing: Easing.bezier(.2, .8, .2, 1), useNativeDriver: false }).start();
    const a = shown, t0 = Date.now();
    const id = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / 900); setShown(Math.round(a + (cur - a) * (1 - Math.pow(1 - p, 3)))); if (p >= 1) clearInterval(id); }, 30);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, n]);
  return <View style={st.xpRow}>
    <View style={st.xpBar}>
      <Animated.View style={{ width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), height: 12, borderRadius: 99, overflow: 'hidden', shadowColor: 'rgb(141,184,255)', shadowOpacity: .8, shadowRadius: 6 }}>
        <LinearGradient colors={['rgb(29,78,216)', 'rgb(47,111,237)', 'rgb(141,184,255)', '#fff']} locations={[0, .35, .75, 1]} start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
    <Text style={st.xpNum}><Text style={{ fontFamily: F.bl, color: '#fff' }}>{shown}</Text> / {n} XP</Text>
  </View>;
}

/** The +N XP chip: pops up where it was earned, arcs over and shrinks into the bar (welcome.js fly(), 1250ms). */
export function XpFly({ n, label, from, to, onEnd }: { n: number; label: string; from: { x: number; y: number }; to: { x: number; y: number }; onEnd: () => void }) {
  const p = useState(() => new Animated.Value(0))[0];
  useEffect(() => { Animated.timing(p, { toValue: 1, duration: 1250, easing: Easing.bezier(.45, 0, .35, 1), useNativeDriver: true }).start(onEnd); }, [p, onEnd]);
  const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - 70, I = [0, .12, .3, .62, 1];
  return <Animated.View pointerEvents="none" style={[st.fly, {
    opacity: p.interpolate({ inputRange: I, outputRange: [0, 1, 1, 1, .9] }),
    transform: [{ translateX: p.interpolate({ inputRange: I, outputRange: [from.x, from.x, from.x, mx, to.x] }) },
      { translateY: p.interpolate({ inputRange: I, outputRange: [from.y, from.y - 26, from.y - 30, my, to.y] }) },
      { translateX: -50 }, { translateY: -20 },
      { scale: p.interpolate({ inputRange: I, outputRange: [.6, 1.08, 1, .9, .35] }) }],
  }]}>
    <Text style={st.flyB}>+{n} XP</Text>{!!label && <Text style={st.flyS}>{label}</Text>}
  </Animated.View>;
}

/** The raised dark-blue card (.card3d, dark): gradient face, a light top edge, a ledge underneath. */
export function Card3d({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[{ borderRadius: 24, paddingBottom: 7, backgroundColor: 'rgb(10,21,53)', shadowColor: '#000', shadowOpacity: .85, shadowRadius: 17, shadowOffset: { width: 0, height: 28 } }, style]}>
    <LinearGradient colors={['rgb(37,66,140)', 'rgb(24,46,105)', 'rgb(17,33,79)']} locations={[0, .46, 1]} start={{ x: .37, y: 0 }} end={{ x: .63, y: 1 }}
      style={{ borderRadius: 24, borderWidth: 1, borderColor: 'rgba(141,184,255,0.2)', borderTopColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: '-20%', top: '-60%', width: '80%', height: '120%', borderRadius: 999, backgroundColor: 'rgba(191,213,255,0.07)' }} />
      {children}
    </LinearGradient>
  </View>;
}

/** A blue 3D pill button (.btn .face): gradient face, light inner ring, a glow beneath. */
export function BlueBtn({ title, onPress, h = 50, style, fs = 16, sound = 'tok' }: { title: string; onPress: () => void; h?: number; style?: any; fs?: number; sound?: string }) {
  const [down, setDown] = useState(false);
  return <Pressable onPressIn={() => setDown(true)} onPressOut={() => setDown(false)} onPress={() => { sfx(sound as any); buzz.tap(); onPress(); }}
    style={[{ height: h, borderRadius: 999, shadowColor: 'rgb(59,130,246)', shadowOpacity: .8, shadowRadius: 11, shadowOffset: { width: 0, height: 8 } }, style, down && { transform: [{ translateY: 2 }, { scale: .985 }] }]}>
    <LinearGradient colors={['rgb(59,130,246)', 'rgb(79,70,229)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(191,219,254,0.55)', paddingHorizontal: 20 }}>
      <Text style={{ color: '#fff', fontFamily: F.xb, fontSize: fs, textAlign: 'center', lineHeight: fs * 1.22, textShadowColor: 'rgba(0,0,0,.25)', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } }}>{title}</Text>
    </LinearGradient>
  </Pressable>;
}

const TICK = 'M5 12.5l4.2 4.2L19 7';
/** One numbered step in the "next steps" card: a done pill with a green tick, or the live button. */
export function Step({ n, title, done, onPress, fresh }: { n: number; title: string; done: boolean; onPress?: () => void; fresh?: boolean }) {
  const pop = useState(() => new Animated.Value(fresh ? 0 : 1))[0];
  useEffect(() => { if (fresh) Animated.spring(pop, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start(); }, [fresh, pop]);
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: done ? 60 : 68 }}>
    <Text style={{ width: 30, textAlign: 'center', fontFamily: F.bl, fontSize: 26, lineHeight: 26, color: done ? 'rgb(94,123,184)' : 'rgb(191,213,255)' }}>{n}</Text>
    {done
      ? <Animated.View style={[st.stDone, { transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [.9, 1] }) }] }]}>
          <Text style={st.stT}>{title}</Text>
          <Animated.View style={[st.ck, { transform: [{ scale: pop }] }]}>
            <LinearGradient colors={['rgb(74,222,128)', 'rgb(22,163,74)']} style={{ flex: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={16} height={16} viewBox="0 0 24 24"><Path d={TICK} stroke="#fff" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </LinearGradient>
          </Animated.View>
        </Animated.View>
      : <BlueBtn title={title} h={60} style={{ flex: 1, marginVertical: 3 }} onPress={onPress!} sound="folderOpen" />}
  </View>;
}

/** The commitment card on home (.map-card): goal, "in order to", how-often and pledge chips, end-date pill, chevron. */
export function CommitCard({ goal, why, kind, stake, end, onPress, glow }: { goal: string; why: string; kind: string; stake: string; end: string; onPress: () => void; glow?: boolean }) {
  return <Pressable onPress={onPress}><Card3d style={glow && { shadowColor: 'rgb(141,184,255)', shadowOpacity: .7, shadowRadius: 20, shadowOffset: { width: 0, height: 0 } }}>
    <View style={{ paddingVertical: 16, paddingLeft: 14, paddingRight: 12, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={st.cTitle}>{goal}</Text>
        {!!why && <Text style={st.cWhy}>{why}</Text>}
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 1 }}>
          <Chip t={kind} /><Chip t={stake} bold />
        </View>
        <View style={st.cEnd}><Text style={st.cEndT}>{end}</Text></View>
      </View>
      <Svg width={26} height={26} viewBox="0 0 24 24"><Path d="M9 5l7 7-7 7" stroke="rgb(141,184,255)" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </View>
  </Card3d></Pressable>;
}
const Chip = ({ t, bold }: { t: string; bold?: boolean }) => <LinearGradient colors={['rgb(29,58,134)', 'rgb(38,44,120)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.chip}>
  <Text style={[st.chipT, bold && { fontFamily: F.xb }]}>{t}</Text></LinearGradient>;

/** "COMMITMENTS 1" with the Organize pill (.commit-sec). */
export function CommitHead({ n }: { n: number }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', height: 30, marginHorizontal: 2, marginBottom: 10 }}>
    <Text style={st.sec}>COMMITMENTS</Text>
    <View style={st.secN}><Text style={{ color: 'rgb(201,212,236)', fontFamily: F.xb, fontSize: 12 }}>{n}</Text></View>
    <View style={{ flex: 1 }} />
    <LinearGradient colors={['rgb(46,95,192)', 'rgb(59,54,174)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.org}><Text style={{ color: '#fff', fontFamily: F.xb, fontSize: 12.5 }}>Organize</Text></LinearGradient>
  </View>;
}

function Tab({ k, t, d, on, go }: { k: 'home' | 'settings'; t: string; d: string; on: string; go: (k: 'home' | 'settings') => void }) {
  return <Pressable onPress={() => { sfx('tok'); go(k); }} style={{ width: 91, height: 52, alignItems: 'center', paddingTop: 4, gap: 3 }}>
    <Svg width={24} height={24} viewBox="0 0 24 24"><Path d={d} stroke={on === k ? 'rgb(141,184,255)' : 'rgb(132,148,186)'} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    <Text style={{ fontFamily: F.sb, fontSize: 11.5, color: on === k ? 'rgb(141,184,255)' : 'rgb(132,148,186)' }}>{t}</Text>
  </Pressable>;
}
/** The bottom bar (.tabbar): Home, the long "Commit…" button, Settings. */
export function TabBar({ on, go }: { on: 'home' | 'settings'; go: (k: 'home' | 'commit' | 'settings') => void }) {
  return <View style={st.tab}>
    <Tab on={on} go={go} k="home" t="Home" d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
    <Pressable onPress={() => { sfx('tok'); go('commit'); }} style={{ flex: 1, height: 50, marginTop: -2, shadowColor: 'rgb(59,130,246)', shadowOpacity: .8, shadowRadius: 11, shadowOffset: { width: 0, height: 8 } }}>
      <LinearGradient colors={['rgb(46,95,192)', 'rgb(59,54,174)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: 999, borderWidth: 1.5, borderColor: 'rgba(191,219,254,0.55)', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontFamily: F.xb, fontSize: 15.5, letterSpacing: .155 }}>Commit…</Text>
      </LinearGradient>
    </Pressable>
    <Tab on={on} go={go} k="settings" t="Settings" d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </View>;
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', height: 53, gap: 12 },
  hi: { fontFamily: F.xb, fontSize: 30, lineHeight: 33, letterSpacing: -.75, color: H.ink },
  date: { fontFamily: F.sb, fontSize: 13.5, color: H.date, marginTop: 4 },
  lvl: { height: 32, borderRadius: 999, paddingHorizontal: 12, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(191,219,254,0.28)' },
  lvlT: { fontFamily: F.b, fontSize: 13, color: 'rgb(230,236,255)' },
  xpRow: { flexDirection: 'row', alignItems: 'center', height: 15, marginTop: 10, gap: 10 },
  xpBar: { flex: 1, height: 12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(141,184,255,0.16)', overflow: 'hidden' },
  xpNum: { width: 78, fontFamily: F.b, fontSize: 12.5, color: H.sub },
  fly: { position: 'absolute', left: 0, top: 0, zIndex: 70, width: 100, alignItems: 'center', paddingTop: 7, paddingBottom: 6, borderRadius: 14, backgroundColor: '#fff', shadowColor: 'rgb(47,111,237)', shadowOpacity: .6, shadowRadius: 12 },
  flyB: { fontFamily: F.bl, fontSize: 16, color: 'rgb(29,78,216)', lineHeight: 17 },
  flyS: { fontFamily: F.b, fontSize: 10.5, color: '#3A5BA8' },
  stDone: { flex: 1, minHeight: 60, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1.5, borderColor: 'rgba(141,184,255,0.18)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 44, paddingVertical: 10 },
  stT: { fontFamily: F.xb, fontSize: 16, lineHeight: 19.5, color: 'rgb(159,179,218)', textAlign: 'center' },
  ck: { position: 'absolute', right: 12, width: 26, height: 26, borderRadius: 13, shadowColor: 'rgb(34,197,94)', shadowOpacity: .5, shadowRadius: 3 },
  cTitle: { fontFamily: F.xb, fontSize: 17, lineHeight: 20.4, color: H.ink },
  cWhy: { fontFamily: F.sb, fontStyle: 'italic', fontSize: 13, lineHeight: 18.2, color: H.sub, opacity: .9 },
  chip: { height: 24, borderRadius: 99, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(191,219,254,0.28)' },
  chipT: { fontFamily: F.b, fontSize: 12, color: 'rgb(230,236,255)' },
  cEnd: { alignSelf: 'flex-start', marginTop: 6, height: 23, borderRadius: 999, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: 'rgba(47,111,237,0.28)', borderWidth: 1, borderColor: 'rgba(141,184,255,0.4)' },
  cEndT: { fontFamily: F.xb, fontSize: 12, color: 'rgb(220,232,255)' },
  sec: { fontFamily: F.xb, fontSize: 13, letterSpacing: 1.56, color: H.faint },
  secN: { marginLeft: 8, height: 22, minWidth: 22, borderRadius: 99, paddingHorizontal: 7, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  org: { height: 30, borderRadius: 999, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(191,219,254,0.32)' },
  tab: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 92, flexDirection: 'row', paddingTop: 10, paddingHorizontal: 6, backgroundColor: 'rgba(6,13,34,0.94)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
});
