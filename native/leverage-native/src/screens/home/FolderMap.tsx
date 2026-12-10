/* eslint-disable react-hooks/refs, react-hooks/immutability -- Animated values and the pond's GL control object are kept in refs and read while rendering, as Animated and the GL view are designed to be used. */
// The project folder's map inside the commitment card, translated from path.js / welcome.js (dark theme):
//   "Get started" (the camera close on the start) → "Commitment set" (+10 XP, the camera pulls back over the days)
//   → the "Next steps" pill → Next steps sheet (Check-ins, then Deadlines with the − 7 + days stepper, typed in)
//   → day 1 glows → tap it: Exit / Back / Next, the bubble, "TODAY · WEDNESDAY, DEC 2", the typed question,
//   No / Yes → Yes: the bubble fills green, +25 XP "Day logged", "That's it for today", then the water-fill level up.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import PondGL, { PondCtl } from '../../components/PondGL';
import PondLife from '../../components/PondLife';
import { F } from '../../theme';
import { sfx, buzz } from '../../audio/sfx';
import { BlueBtn } from './parts';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MO = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const FLAG = 'M5 21V4m0 0h11l-2 4 2 4H5';
const CHK = 'M5 12.5l4.2 4.2L19 7';

export type Stage = 'start' | 'set' | 'ns' | 'live' | 'zoom' | 'logged';
type Props = { w: number; h: number; goal: string; d0: Date; award: (n: number, label: string, from: { x: number; y: number }) => void; origin: { x: number; y: number };
  onLogged: () => void; onStage?: (s: Stage) => void; showNs: (ack: () => void) => void };

/** "Did you manage to not eat candy" / "Did you sleep by 10pm" (welcome.js askFor). */
export function askFor(goal: string) {
  const g = goal.trim(), low = g.replace(/^./, x => x.toLowerCase()).replace(/\bmy\b/g, 'your').replace(/\bmyself\b/g, 'yourself'), w = low.split(/\s+/)[0];
  if (/^not\b/i.test(g)) return `Did you manage to ${low}`;
  if (/^(quit|stop|no|don'?t|never|avoid|cut)\b/i.test(g)) return `Did you stick to “${low}”`;
  if (/^be$/.test(w)) return 'Were you ' + low.replace(/^be\s+/, '');
  if (/^(more|less|daily|better)$/.test(w) || /(ing|tion|ment|ness)$/.test(w)) return `Did you stick to ${low}`;
  return 'Did you ' + low;
}

/** Typed text: 30ms a letter (14 on a space), a tick every other letter (path.js typeIn). */
function useTyped(text: string, go: boolean, onDone?: () => void) {
  const [n, setN] = useState(0);
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    if (!go) return;
    let i = 0, alive = true;
    const step = () => { if (!alive) return; i++; setN(i); if (i % 2 && text[i - 1] !== ' ') sfx('tick'); if (i < text.length) setTimeout(step, text[i - 1] === ' ' ? 14 : 30); else setTimeout(() => alive && done.current?.(), 260); };
    const t = setTimeout(step, 30);
    return () => { alive = false; clearTimeout(t); };
  }, [text, go]);
  return text.slice(0, n);
}

export default function FolderMap({ w, h, goal, d0, award, origin, onLogged, onStage, showNs }: Props) {
  const [stage, setStageS] = useState<Stage>('start');
  const setStage = (s: Stage) => { setStageS(s); onStage?.(s); };
  const ctl = useRef<PondCtl>({ lenses: [], ripple: () => {}, tapLens: () => {}, w } as any);
  const Z = useState(() => new Animated.Value(2.6))[0];        // camera zoom (1 = the whole first week and a bit)
  const FY = useState(() => new Animated.Value(0))[0];         // camera focus: 0 the start, 1 day 1, 3.5 mid-week
  const [logged, setLogged] = useState(false);
  const z = useRef(2.6), fy = useRef(0), wt = useRef(0);
  const WT = useState(() => new Animated.Value(0))[0];   // the stickman along the road: 0 the start flag, 1 day 1, 2 day 2…
  const GAP = 86;
  // the days: a gentle S-curve up the water from the start flag
  const days = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ n: i + 1, d: new Date(d0.getTime() + i * 864e5), x: w / 2 + Math.sin(i * 1.05 + 1.2) * w * .2, y: -(i + 2) * GAP })), [w, d0]);
  // the start (Commitment set) and the Next steps stop on the way to day 1
  const startP = { x: w / 2, y: 0 }, nsP = { x: w / 2, y: -GAP * 1.05 };
  const ROUTE = [startP, nsP, ...days];
  // world → screen: the focus point sits at 72% down the box
  const toS = (p: { x: number; y: number }, zz = z.current, f = fy.current) => ({ x: w / 2 + (p.x - w / 2) * zz, y: h * .72 + (p.y + f * GAP) * zz });
  const [, force] = useState(0);
  useEffect(() => {
    const upd = () => {
      (ctl.current as any).w = w;
      ctl.current.lenses = stage === 'start' ? [] : days.map(dy => { const s = toS(dy); return { x: s.x, y: h - s.y, r: 22 * z.current, st: dy.n === 1 ? (logged ? 2 : 1) : (stage === 'zoom' || stage === 'logged' || stage === 'live' ? 10 : 0) }; }).filter(l => l.y > -60 && l.y < h + 60);
      force(k => (k + 1) % 1e6);
    };
    const a = Z.addListener(({ value }) => { z.current = value; upd(); }), b = FY.addListener(({ value }) => { fy.current = value; upd(); }), c = WT.addListener(({ value }) => { wt.current = value; upd(); });
    upd();
    return () => { Z.removeListener(a); FY.removeListener(b); WT.removeListener(c); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, logged, w, h, days]);

  const T = (v: Animated.Value, to: number, ms: number, e = Easing.bezier(.45, 0, .25, 1)) => new Promise<void>(r => Animated.timing(v, { toValue: to, duration: ms, easing: e, useNativeDriver: false }).start(() => r()));

  /* Get started → Commitment set: +10 XP, the camera pulls back over the week, then settles on day 1 with Next steps */
  const [nsDone, setNsDone] = useState(false);
  const [spark, setSpark] = useState(0);
  const getStarted = async () => {
    // the button turns into the grey "Commitment set" stop, he appears on it with a burst, +10 XP
    sfx('start'); buzz.ok(); setStage('set'); setSpark(k => k + 1);
    award(10, 'Commitment set', { x: origin.x + w / 2, y: origin.y + h * .72 });
    await wait(900);
    // the camera pulls back and runs up the coming weeks, then comes back down
    await Promise.all([T(Z, .62, 1800), T(FY, 4, 1800)]);
    await T(FY, 9, 2000);
    await wait(500);
    await Promise.all([T(Z, 1.5, 2000), T(FY, .7, 2000)]);
    // he walks up to Next steps
    await T(WT, 1, 1500, Easing.inOut(Easing.quad));
    setStage('ns');
  };
  const openNs = () => { sfx('sheet'); showNs(ackNs); };
  const ackNs = async () => {
    setNsDone(true); setStage('live');
    await Promise.all([T(Z, 1.6, 900), T(FY, 1.6, 900)]);
    await T(WT, 2, 1400, Easing.inOut(Easing.quad));            // on to day 1, which then waits alone
  };
  const tapDay = async (n: number) => {
    if (n !== 1 || (stage !== 'live')) return;
    sfx('tok'); buzz.tap(); ctl.current.tapLens(0);
    setStage('zoom');
    await Promise.all([T(Z, 1.6, 650), T(FY, 2 - h * .56 / (GAP * 1.6), 650)]);
  };
  const yes = async () => {
    sfx('yes'); buzz.ok(); setLogged(true); setStage('logged');
    const p = toS(days[0]); ctl.current.ripple(p.x, h - p.y);
    award(25, 'Day logged', { x: origin.x + p.x, y: origin.y + p.y });
    await wait(1700);
    onLogged();
  };

  const s0 = toS(startP), bubble = days.map(dy => ({ ...dy, s: toS(dy) }));
  const pathD = useMemo(() => { const pts = [{ x: startP.x - 30, y: GAP * .8 }, ...ROUTE, { x: w / 2, y: -(days.length + 3) * GAP }];
    return (zz: number, f: number) => pts.map((p, i) => { const s = toS(p, zz, f); return (i ? 'L' : 'M') + s.x.toFixed(1) + ' ' + s.y.toFixed(1); }).join(''); },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [days, w, h]);
  const nsS = toS(nsP);
  const zoomed = stage === 'zoom' || stage === 'logged';
  const day1 = days[0].d;

  return <View style={{ width: w, height: h, overflow: 'hidden' }}>
    <PondGL ctl={ctl} />
    {stage !== 'start' && !zoomed && <PondLife width={w} height={h} avoid={[]} centerY={h / 2} />}
    {/* the road: a soft light line through the days */}
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={pathD(z.current, fy.current)} stroke="rgba(160,200,255,0.18)" strokeWidth={9 * z.current} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={pathD(z.current, fy.current)} stroke="rgba(200,225,255,0.55)" strokeWidth={2.2 * z.current} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
    {/* labels beside each day, and the numbers inside the bubbles */}
    {stage !== 'start' && bubble.map(b => <React.Fragment key={b.n}>
      <Pressable accessibilityLabel={'Day ' + b.n} onPress={() => tapDay(b.n)} style={{ position: 'absolute', left: b.s.x - 26 * z.current, top: b.s.y - 26 * z.current, width: 52 * z.current, height: 52 * z.current, alignItems: 'center', justifyContent: 'center' }}>
        {b.n === 1 && logged
          ? <Svg width={22 * z.current} height={22 * z.current} viewBox="0 0 24 24"><Path d={CHK} stroke="#fff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          : <Text style={{ fontFamily: F.bl, fontSize: 13 * z.current, color: zoomed && b.n !== 1 ? 'rgba(255,255,255,.3)' : '#fff', textShadowColor: 'rgba(0,0,0,.4)', textShadowRadius: 3 }}>{b.n}</Text>}
      </Pressable>
      {!zoomed && stage !== 'live' && <Text pointerEvents="none" style={[st.dl, { left: b.s.x + (b.x > w / 2 ? -86 : 26) * Math.min(1.4, z.current), top: b.s.y + 14 * z.current, fontSize: 9 * Math.min(1.5, z.current), textAlign: b.x > w / 2 ? 'right' : 'left' }]}>{WD[b.d.getDay()]} {b.d.getDate()}</Text>}
      {!zoomed && (b.n === 6 || b.n === 13) && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: b.s.y - GAP * z.current / 2, height: 1, backgroundColor: 'rgba(220,232,255,.35)' }}><Text style={[st.wk, { left: 0, top: -9 }]}>WEEK {b.n === 6 ? 2 : 3}</Text></View>}
    </React.Fragment>)}
    {stage === 'start' && <Text pointerEvents="none" style={[st.dl, { right: 18, top: 22, fontSize: 17, color: 'rgba(255,255,255,.18)' }]}>{WD[day1.getDay()]} {day1.getDate()}</Text>}

    {/* Get started → the grey Commitment set stop; the Next steps stop; both sit on the road and scale with the camera */}
    {!zoomed && <Stop p={s0} k={Math.min(.95, w / 300) * z.current / 2.6} done={stage !== 'start'} icon={stage === 'start' ? FLAG : CHK} title={stage === 'start' ? 'GET STARTED' : 'COMMITMENT SET'} onPress={stage === 'start' ? getStarted : undefined} />}
    {stage !== 'start' && !zoomed && <Stop p={nsS} k={Math.min(.95, w / 300) * z.current / 2.6 * (stage === 'ns' ? 1.4 : 1.1)} info done={nsDone} title="NEXT STEPS" onPress={stage === 'ns' ? openNs : undefined} />}
    {stage !== 'start' && !zoomed && <View pointerEvents="none" style={StyleSheet.absoluteFill}><Walker p={toS(along(ROUTE, wt.current))} k={Math.min(1.7, z.current * .75)} walking={wt.current % 1 > .02 && wt.current % 1 < .98} /></View>}
    {spark > 0 && <Spark key={spark} p={s0} />}
    {stage === 'live' && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,8,24,.35)' }]} />}
    {stage === 'live' && <View pointerEvents="none" style={st.cal}><Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" stroke="#BFD5FF" strokeWidth={2} fill="none" strokeLinejoin="round" /></Svg></View>}
    {/* the day zoom: Exit, Back / Next, and the question */}
    {zoomed && <>
      <View style={st.zRow}>
        <Pill red title="Exit" icon="M6 6l12 12M18 6L6 18" onPress={() => {}} />
        <View style={{ flex: 1 }} />
        <Pill title="Back" icon="M15 6l-6 6 6 6" onPress={() => {}} />
        <Pill title="Next" icon="M9 6l6 6-6 6" right onPress={() => {}} />
      </View>
      <Ask goal={goal} d={day1} logged={logged} onYes={yes} top={h * .3} />
    </>}
  </View>;
}

/** A stop on the road: the big glowing pill (Get started / Next steps), grey once done (Commitment set). */
function Stop({ p, k, title, icon, info, done, onPress }: { p: { x: number; y: number }; k: number; title: string; icon?: string; info?: boolean; done?: boolean; onPress?: () => void }) {
  const W = 290, H = 72;
  return <View pointerEvents={onPress ? 'auto' : 'none'} style={{ position: 'absolute', left: p.x - W / 2, top: p.y - H / 2, width: W, height: H, transform: [{ scale: k }] }}>
    {done ? <View style={[st.big, { backgroundColor: info ? 'rgba(120,135,170,.55)' : 'rgba(150,160,185,.5)', borderColor: 'rgba(255,255,255,.25)' }]}>
        {info ? <View style={[st.iDot, { backgroundColor: 'rgba(255,255,255,.12)' }]}><Text style={{ color: '#fff', fontFamily: F.bl, fontStyle: 'italic', fontSize: 26 }}>i</Text></View>
          : <Svg width={24} height={24} viewBox="0 0 24 24"><Path d={icon!} stroke="rgba(255,255,255,.85)" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>}
        <Text style={[st.bigT, { color: 'rgba(255,255,255,.75)', fontSize: 22 }]}>{title}</Text>
      </View>
      : <BigPill icon={icon} info={info} title={title} onPress={onPress || (() => {})} />}
  </View>;
}
/** The sparkle burst when the commitment is set. */
function Spark({ p }: { p: { x: number; y: number } }) {
  const v = useState(() => new Animated.Value(0))[0];
  const pts = useState(() => Array.from({ length: 22 }, (_, i) => ({ a: i / 22 * Math.PI * 2, r: 50 + (i * 37) % 60 })))[0];
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [v]);
  return <>{pts.map((q, i) => <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: p.x, top: p.y, width: 4, height: 4, borderRadius: 2, backgroundColor: '#DCE8FF',
    opacity: v.interpolate({ inputRange: [0, .2, 1], outputRange: [0, 1, 0] }), transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(q.a) * q.r] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(q.a) * q.r * .6] }) }] }} />)}</>;
}
/** A point t of the way along the road (0 the start, 1 day 1, …). */
function along(pts: { x: number; y: number }[], t: number) {
  const i = Math.min(pts.length - 2, Math.max(0, Math.floor(t))), f = t - i;
  return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
}
/** The little stickman who walks the road (path.js .walker): head, body, swinging arms and legs. */
function Walker({ p, k, walking }: { p: { x: number; y: number }; k: number; walking: boolean }) {
  const [ph, setPh] = useState(0);
  useEffect(() => { const id = setInterval(() => setPh(x => x + 1), 110); return () => clearInterval(id); }, []);
  const sw = walking ? Math.sin(ph * .9) * 24 : 0, W = 22 * k, H = 34 * k;
  const limb = (a: number, ox: number, oy: number, len: number) => `M${ox} ${oy}l${Math.sin(a * Math.PI / 180) * len} ${Math.cos(a * Math.PI / 180) * len}`;
  return <Svg pointerEvents="none" width={W} height={H} viewBox="0 0 22 34" style={{ position: 'absolute', left: p.x - W / 2, top: p.y - H + 2 * k - (walking ? Math.abs(Math.sin(ph * .9)) * 1.5 * k : 0) }}>
    <Path d={limb(sw, 8.5, 24, 9) + limb(-sw, 13.5, 24, 9) + limb(-sw * .7, 5, 15, 7) + limb(sw * .7, 17, 15, 7)} stroke="#fff" strokeWidth={2.2} strokeLinecap="round" fill="none" />
    <Path d="M6.5 13.5a4.5 4.5 0 0 1 9 0V22a2.5 2.5 0 0 1-2.5 2.5h-4A2.5 2.5 0 0 1 6.5 22z" stroke="#fff" strokeWidth={2} fill="rgba(10,25,70,.85)" />
    <Path d="M11 1.6a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 1 1 0-9.2z" stroke="#fff" strokeWidth={2} fill="rgba(10,25,70,.85)" />
  </Svg>;
}

/** The big glowing pill: "GET STARTED" (flag) and "NEXT STEPS" (i). */
function BigPill({ title, onPress, icon, info }: { title: string; onPress: () => void; icon?: string; info?: boolean }) {
  const glow = useState(() => new Animated.Value(0))[0];
  useEffect(() => { Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 1100, useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 1100, useNativeDriver: true })])).start(); }, [glow]);
  return <Pressable onPress={() => { buzz.tap(); onPress(); }}>
    <Animated.View style={{ height: 72, borderRadius: 999, shadowColor: 'rgb(94,148,250)', shadowRadius: 22, shadowOpacity: glow.interpolate({ inputRange: [0, 1], outputRange: [.5, .95] }) as any, transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) }] }}>
      <LinearGradient colors={['rgb(59,130,246)', 'rgb(79,70,229)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.big}>
        {info ? <View style={st.iDot}><Text style={{ color: '#fff', fontFamily: F.bl, fontStyle: 'italic', fontSize: 26 }}>i</Text></View>
          : <Svg width={26} height={26} viewBox="0 0 24 24"><Path d={icon!} stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>}
        <Text style={st.bigT}>{title}</Text>
      </LinearGradient>
    </Animated.View>
  </Pressable>;
}
function Pill({ title, icon, onPress, red, right }: { title: string; icon: string; onPress: () => void; red?: boolean; right?: boolean }) {
  const ic = <Svg width={14} height={14} viewBox="0 0 24 24"><Path d={icon} stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
  return <Pressable onPress={() => { sfx('tok'); onPress(); }}>
    <LinearGradient colors={red ? ['#EF4444', '#B91C1C'] : ['rgb(59,130,246)', 'rgb(79,70,229)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.pill}>
      {!right && ic}<Text style={st.pillT}>{title}</Text>{right && ic}
    </LinearGradient>
  </Pressable>;
}

/** "TODAY · WEDNESDAY, DEC 2" and the typed question; then No / Yes slide in. */
function Ask({ goal, d, logged, onYes, top }: { goal: string; d: Date; logged: boolean; onYes: () => void; top: number }) {
  const q = askFor(goal) + ' today?';
  const [typed, setTyped] = useState(false);
  const t = useTyped(q, true, () => setTyped(true));
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { if (typed) Animated.timing(v, { toValue: 1, duration: 450, easing: Easing.bezier(.34, 1.56, .64, 1), useNativeDriver: true }).start(); }, [typed, v]);
  const day = WDL[d.getDay()].slice(0, 3);
  return <View style={[st.ask, { top }]}>
    <Text style={st.askK}>TODAY · {WDL[d.getDay()].toUpperCase()}, {MO[d.getMonth()]} {d.getDate()}</Text>
    <Text style={st.askQ}>{t}</Text>
    <Animated.View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 14, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      {logged
        ? <YN label="Yes" onPress={() => {}} />
        : <>
          <YN no label="No" onPress={() => sfx('tok')} />
          <YN label="Yes" onPress={onYes} />
        </>}
    </Animated.View>
  </View>;
}

/** The No / Yes pills under the question (path.css .act.x.ny / .act): amber with a ring, green with a tick; 3D ledge. */
function YN({ no, label, onPress }: { no?: boolean; label: string; onPress: () => void }) {
  const [dn, setDn] = useState(false);
  const c = no ? ['#FFE07A', '#FBBF24', '#D98A06'] : ['#86EFAC', '#22C55E', '#15803D'], ink = no ? '#5B3500' : '#fff';
  return <Pressable onPressIn={() => setDn(true)} onPressOut={() => setDn(false)} onPress={() => { buzz.tap(); onPress(); }}
    style={{ width: 104, height: 42, borderRadius: 999, backgroundColor: no ? '#9A5B00' : '#14532D', paddingBottom: dn ? 1 : 4, marginTop: dn ? 3 : 0 }}>
    <LinearGradient colors={c as any} locations={[0, .5, 1]} start={{ x: .3, y: 0 }} end={{ x: .7, y: 1 }} style={{ flex: 1, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,.45)' }}>
      <Svg width={16} height={16} viewBox="0 0 24 24">{no ? <Path d="M12 4a8 8 0 1 1 0 16 8 8 0 1 1 0-16z" stroke={ink} strokeWidth={3} fill="none" /> : <Path d={CHK} stroke={ink} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}</Svg>
      <Text style={{ color: ink, fontFamily: F.xb, fontSize: 15.5 }}>{label}</Text>
    </LinearGradient>
  </Pressable>;
}

/** The Next steps sheet (path.js openWarn): two slides, typed in; slide 1 waits for a tap between sentences. */
const NS_INTRO = ['Check in daily to water your plant.', 'Check-ins keep your commitment top of mind.', 'Missing a check-in doesn’t hurt your progress.'];
export function NextSteps({ onAck }: { onAck: () => void }) {
  const [slide, setSlide] = useState(0);
  const [i, setI] = useState(0);           // which line is typing
  const [wait1, setWait] = useState(false);
  const [days, setDays] = useState(7);
  const on = useState(() => new Animated.Value(0))[0];
  useEffect(() => { Animated.timing(on, { toValue: 1, duration: 380, easing: Easing.bezier(.2, .8, .2, 1), useNativeDriver: true }).start(); }, [on]);
  const L = slide === 0 ? ['Next steps · 1 of 2'.toUpperCase(), 'Check-Ins', ...NS_INTRO] : ['Next steps · 2 of 2'.toUpperCase(), 'Deadlines', 'If you miss a deadline that you set for yourself, you’ll have', '@days', 'If not, the deadline is considered missed.'];
  const next = () => { if (i < L.length - 1) setI(i + 1); };
  const lineDone = (k: number) => { if (k !== i) return; if (k === L.length - 1) { setFin(slide); return; } if (slide === 0 && k >= 2 && k < L.length - 1) setWait(true); else setTimeout(next, 0); };
  const [fin, setFin] = useState(-1);
  const all = i >= L.length - 1 && fin === slide;
  useEffect(() => { if (L[i] !== '@days') return; const t = setTimeout(() => setI(x => x + 1), 420); return () => clearTimeout(t); }, [i, slide]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Animated.View style={[StyleSheet.absoluteFill, st.nsWrap, { opacity: on }]}>
    <Pressable style={st.nsCard} onPress={() => { if (wait1) { setWait(false); next(); } }}>
      <View style={{ flexDirection: 'row', gap: 6, alignSelf: 'flex-start' }}>{[0, 1].map(k => <View key={k} style={[st.nsDot, k === slide && { backgroundColor: '#8DB8FF', width: 34 }]} />)}</View>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }}>
        {L.map((l, k) => k > i ? null : l === '@days'
          ? <View key={slide + 'd'} style={{ alignItems: 'center', gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Step t="−" on={() => setDays(Math.max(1, days - 1))} /><Text style={{ fontFamily: F.bl, fontSize: 28, color: '#fff', minWidth: 30, textAlign: 'center' }}>{days}</Text><Step t="+" on={() => setDays(Math.min(30, days + 1))} />
                <Text style={st.nsP}>days</Text>
              </View>
              <Text style={st.nsP}>to tap <Text style={{ fontFamily: F.xb, color: '#fff' }}>“Success”</Text> or <Text style={{ fontFamily: F.xb, color: '#fff' }}>“Missed.”</Text></Text>
            </View>
          : <TypedLine key={slide + ':' + k} text={l} style={k === 0 ? st.nsK : k === 1 ? st.nsH : st.nsP} onDone={() => lineDone(k)} />)}
      </View>
      {wait1 && <Text style={st.nsTap}>Tap to continue</Text>}
      <View style={{ opacity: all ? 1 : .45 }} pointerEvents={all ? 'auto' : 'none'}>
        <BlueBtn title={slide === 0 ? 'Next' : 'Acknowledge'} onPress={() => { if (slide === 0) { setSlide(1); setI(0); } else onAck(); }} />
      </View>
    </Pressable>
  </Animated.View>;
}
function TypedLine({ text, style, onDone }: { text: string; style: any; onDone: () => void }) { const t = useTyped(text, true, onDone); return <Text style={style}>{t}</Text>; }
const Step = ({ t, on }: { t: string; on: () => void }) => <Pressable onPress={() => { sfx('tok'); on(); }} style={st.step}><Text style={{ color: '#fff', fontFamily: F.bl, fontSize: 20 }}>{t}</Text></Pressable>;

/** "That's it for today" (path.js eodModal). */
export function Eod({ onOk }: { onOk: () => void }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 500, easing: Easing.bezier(.34, 1.56, .64, 1), useNativeDriver: true }).start(); sfx('toast'); }, [v]);
  return <Animated.View style={[StyleSheet.absoluteFill, st.eodWrap, { opacity: v }]}>
    <Animated.View style={[st.eod, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [.85, 1] }) }] }]}>
      <View style={st.eodIco}><Svg width={34} height={34} viewBox="0 0 24 24"><Path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6L3.4 9.4l6-.8z" stroke="#8DB8FF" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
      <Text style={st.eodH}>That’s it for today</Text>
      <Text style={st.eodP}>Come back tomorrow, or add another commitment. You’re doing beautifully</Text>
      <BlueBtn title="Got it" onPress={onOk} style={{ alignSelf: 'stretch', marginTop: 8 }} />
    </Animated.View>
  </Animated.View>;
}

/** The level up (welcome.css .lvlup): water rises up the screen with bubbles and beams, "LEVEL UP 2", the stage. */
export function LevelUp({ lv, name, mod, note, onDone }: { lv: number; name: string; mod: string; note: string; onDone: () => void }) {
  const fill = useState(() => new Animated.Value(0))[0], txt = useState(() => new Animated.Value(0))[0], out = useState(() => new Animated.Value(1))[0];
  const bub = useState(() => Array.from({ length: 8 }, (_, i) => ({ v: new Animated.Value(0), x: 30 + i * 42 + (i % 2) * 11, d: 1400 + (i * 397) % 900 })))[0];
  useEffect(() => {
    sfx('levelup'); buzz.ok();
    Animated.timing(fill, { toValue: 1, duration: 1200, easing: Easing.bezier(.3, .7, .3, 1), useNativeDriver: true }).start();
    Animated.timing(txt, { toValue: 1, duration: 700, delay: 700, easing: Easing.bezier(.34, 1.56, .64, 1), useNativeDriver: true }).start();
    bub.forEach((b, i) => Animated.loop(Animated.timing(b.v, { toValue: 1, duration: b.d, delay: i * 140, easing: Easing.in(Easing.quad), useNativeDriver: true })).start());
  }, [fill, txt, bub]);
  const close = () => Animated.timing(out, { toValue: 0, duration: 450, useNativeDriver: true }).start(onDone);
  return <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 80, opacity: out }]}>
    <Pressable style={StyleSheet.absoluteFill} onPress={close}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,8,24,.55)' }]} />
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: fill.interpolate({ inputRange: [0, 1], outputRange: [900, 0] }) }] }]}>
        <LinearGradient colors={['rgba(94,148,250,.85)', 'rgb(29,78,216)', 'rgb(11,33,94)']} locations={[0, .35, 1]} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', top: -10, left: 0, right: 0, height: 20, borderRadius: 999, backgroundColor: 'rgba(191,213,255,.45)' }} />
        {bub.map((b, i) => <Animated.View key={i} style={{ position: 'absolute', left: b.x, bottom: 0, width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4, borderRadius: 99, borderWidth: 1.5, borderColor: 'rgba(220,234,255,.7)',
          opacity: b.v.interpolate({ inputRange: [0, .1, .9, 1], outputRange: [0, 1, .8, 0] }), transform: [{ translateY: b.v.interpolate({ inputRange: [0, 1], outputRange: [0, -800] }) }] }} />)}
      </Animated.View>
      <Animated.View style={{ position: 'absolute', top: 120, left: 0, right: 0, alignItems: 'center', opacity: txt, transform: [{ scale: txt.interpolate({ inputRange: [0, 1], outputRange: [.7, 1] }) }] }}>
        <Text style={st.luK}>LEVEL UP</Text>
        <Text style={st.luN}>{lv}</Text>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', bottom: 150, left: 24, right: 24, alignItems: 'center', gap: 6, opacity: txt }}>
        <Text style={st.luName}>{name}</Text>
        <Text style={st.luMod}>{mod}</Text>
        <Text style={st.luNote}>{note}</Text>
      </Animated.View>
    </Pressable>
  </Animated.View>;
}

const st = StyleSheet.create({
  dl: { position: 'absolute', width: 60, fontFamily: F.xb, letterSpacing: 1, color: 'rgba(220,232,255,.42)' },
  wk: { position: 'absolute', fontFamily: F.bl, fontSize: 10, letterSpacing: 1.4, color: 'rgba(220,232,255,.6)', backgroundColor: 'rgba(47,111,237,.25)', paddingHorizontal: 10, paddingVertical: 4, borderTopRightRadius: 99, borderBottomRightRadius: 99, overflow: 'hidden' },
  big: { flex: 1, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, borderWidth: 2, borderColor: 'rgba(191,219,254,.6)' },
  bigT: { fontFamily: F.bl, fontSize: 25, letterSpacing: 1.6, color: '#fff' },
  iDot: { position: 'absolute', left: 8, width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 2, borderColor: 'rgba(255,255,255,.6)', alignItems: 'center', justifyContent: 'center' },
  setPill: { position: 'absolute', width: 156, height: 28, borderRadius: 99, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(47,111,237,.35)', borderWidth: 1, borderColor: 'rgba(141,184,255,.45)' },
  setT: { fontFamily: F.bl, fontSize: 11, letterSpacing: 1.3, color: 'rgba(220,232,255,.9)' },
  cal: { position: 'absolute', top: 12, right: 12, width: 30, height: 30, borderRadius: 9, backgroundColor: 'rgba(47,111,237,.3)', borderWidth: 1, borderColor: 'rgba(141,184,255,.4)', alignItems: 'center', justifyContent: 'center' },
  zRow: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', gap: 8 },
  pill: { height: 34, borderRadius: 999, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderColor: 'rgba(255,255,255,.35)' },
  pillT: { color: '#fff', fontFamily: F.xb, fontSize: 14 },
  ask: { position: 'absolute', left: 12, right: 12, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 16, borderRadius: 22, backgroundColor: 'rgba(17,33,79,.92)', borderWidth: 1, borderColor: 'rgba(141,184,255,.3)', alignItems: 'center' },
  askK: { fontFamily: F.bl, fontSize: 11, letterSpacing: 1.5, color: '#8DB8FF' },
  askQ: { marginTop: 8, fontFamily: F.bl, fontSize: 19, lineHeight: 24, color: '#fff', textAlign: 'center', minHeight: 48 },
  yn: { height: 44, borderRadius: 999, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  ynT: { color: '#fff', fontFamily: F.xb, fontSize: 14.5 },
  nsWrap: { zIndex: 60, backgroundColor: 'rgba(3,8,24,.5)', paddingHorizontal: 14, paddingTop: 70, paddingBottom: 14 },
  nsCard: { flex: 1, borderRadius: 30, backgroundColor: 'rgb(24,46,105)', borderWidth: 1, borderColor: 'rgba(141,184,255,.2)', padding: 24, paddingBottom: 26 },
  nsDot: { width: 18, height: 5, borderRadius: 3, backgroundColor: 'rgba(141,184,255,.3)' },
  nsK: { fontFamily: F.bl, fontSize: 11, letterSpacing: 1.6, color: '#8DB8FF' },
  nsH: { fontFamily: F.bl, fontSize: 30, letterSpacing: -.6, color: '#fff' },
  nsP: { fontFamily: F.sb, fontSize: 16, lineHeight: 22, color: 'rgb(191,213,255)', textAlign: 'center' },
  nsTap: { alignSelf: 'center', marginBottom: 12, fontFamily: F.b, fontSize: 13, color: 'rgba(191,213,255,.6)' },
  step: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(141,184,255,.35)', alignItems: 'center', justifyContent: 'center' },
  eodWrap: { zIndex: 70, backgroundColor: 'rgba(3,8,24,.62)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  eod: { width: '100%', maxWidth: 320, borderRadius: 28, padding: 22, alignItems: 'center', gap: 8, backgroundColor: 'rgb(24,46,105)', borderWidth: 1, borderColor: 'rgba(141,184,255,.25)' },
  eodIco: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(47,111,237,.25)', alignItems: 'center', justifyContent: 'center' },
  eodH: { fontFamily: F.bl, fontSize: 23, color: '#fff', marginTop: 4 },
  eodP: { fontFamily: F.sb, fontSize: 14.5, lineHeight: 20, color: 'rgb(191,213,255)', textAlign: 'center' },
  luK: { fontFamily: F.bl, fontSize: 15, letterSpacing: 4, color: '#DCE8FF' },
  luN: { fontFamily: F.bl, fontSize: 120, lineHeight: 130, color: '#fff', textShadowColor: 'rgba(191,213,255,.9)', textShadowRadius: 24 },
  luName: { fontFamily: F.bl, fontSize: 28, color: '#fff' },
  luMod: { fontFamily: F.b, fontSize: 16, color: '#DCE8FF' },
  luNote: { fontFamily: F.sb, fontSize: 13.5, color: 'rgba(220,232,255,.75)' },
});
