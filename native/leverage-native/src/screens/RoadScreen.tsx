// A commitment's hub and road (path.js, "spatial" layout).
// Top: the hub card (why, how often, pledge, end date, streak, success so far, catch-up).
// Below: a winding line of days down a pond, each day under a liquid-glass bubble (glass.js), with koi, lily pads
// and a dragonfly in the water (roadfx.js). Tap any day for its card (check in today, or catch up on the last week);
// a Yes splashes; finishing a week's or month's goal gets its own popup; the first visit gives a short tour.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import PondGL, { PondCtl } from '../components/PondGL';
import PondLife, { PondLifeRef } from '../components/PondLife';
import { Btn } from '../components/ui';
import { C, F } from '../theme';
import { CATCHUP, Commitment, LONG, SHORT, bestStreak, dateOf, isOn, lastDay, md, often, periodHit, successPct } from '../logic/model';
import { State, today, useStore } from '../state/store';
import { sfx, buzz } from '../audio/sfx';

const W = Dimensions.get('window').width, VH = Dimensions.get('window').height;
const GAP = 74, PAD = 50, DLG = 84, R = 27, TOP = 110;

type Stop = { kind: 'start' | 'week' | 'day' | 'finish'; n: number; label: string; x: number; y: number };

/** Rings that spread from a bubble when you answer Yes (the HTML's splash). */
function Splash({ x, y, k }: { x: number; y: number; k: number }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { v.setValue(0); Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [k, v]);
  return <>{[0, 1, 2].map(i => <Animated.View key={i} pointerEvents="none" style={[st.ring, { left: x - 40, top: y - 40,
    opacity: v.interpolate({ inputRange: [0, .15 + i * .1, 1], outputRange: [0, .9 - i * .2, 0] }),
    transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [.4, 1.6 + i * .5] }) }] }]} />)}</>;
}

export default function RoadScreen({ c, s, onAnswer, onClose }: { c: Commitment; s: State; onAnswer: (a: 'yes' | 'no', day: number) => void; onClose: () => void }) {
  const { d } = useStore();
  const t = today(s);
  const [card, setCard] = useState<number | null>(null);          // the day whose card is open
  const [splash, setSplash] = useState<{ x: number; y: number; k: number } | null>(null);
  const [tour, setTour] = useState(!(s.found as any).tour ? 0 : -1);
  const ctl = useRef<PondCtl>({ lenses: [], ripple: () => {}, tapLens: () => {}, w: W } as any);
  const life = useRef<PondLifeRef>(null);
  const sv = useRef<any>(null);
  const [scroll, setScroll] = useState(0);
  const [hubH, setHubH] = useState(260);

  // the stops, in order, down the road
  const stops = useMemo(() => {
    const end = lastDay(c) ?? Math.max(t + 14, c.start + 21);
    const out: Stop[] = [{ kind: 'start', n: c.start, label: 'Start', x: 0, y: 0 }];
    for (let n = c.start; n <= end; n++) {
      if (n > c.start && dateOf(s.epoch, n).getDay() === 1) out.push({ kind: 'week', n, label: `Week of ${md(dateOf(s.epoch, n))}`, x: 0, y: 0 });
      if (isOn(c, n, s.epoch)) out.push({ kind: 'day', n, label: `${SHORT[dateOf(s.epoch, n).getDay()]} ${dateOf(s.epoch, n).getDate()}`, x: 0, y: 0 });
    }
    out.push({ kind: 'finish', n: end, label: c.kind === 'by' ? 'Deadline' : 'Finish', x: 0, y: 0 });
    let y = PAD + 40;
    out.forEach((p, i) => { p.x = W * (50 + Math.sin(i * .9) * 30) / 100; p.y = y; y += p.kind === 'day' ? GAP : DLG * .7; });
    return out;
  }, [c, t, s.epoch]);
  const H = (stops[stops.length - 1]?.y ?? 0) + PAD + 60;
  const days = stops.filter(p => p.kind === 'day');
  const todayStop = days.find(p => p.n === t) ?? days.find(p => p.n > t) ?? days[days.length - 1];

  const missed = days.filter(p => p.n < t && p.n >= t - CATCHUP && !c.answers[p.n]);
  const answerable = (n: number) => n <= t && n >= t - CATCHUP && !c.answers[n] && isOn(c, n, s.epoch);
  const stOf = (n: number) => c.answers[n] === 'yes' ? 2 : c.answers[n] === 'no' ? (c.pledge ? 4 : 3) : n === t ? 1 : n < t ? 14 : 0;

  // lenses in GL coordinates (y grows upwards)
  // hand the GL view this frame's bubbles (after render, so render itself stays pure)
  useEffect(() => {
    ctl.current.lenses = days.map(p => ({ x: p.x, y: VH - (p.y + hubH - scroll + TOP), r: R, st: tour >= 0 && p !== todayStop ? stOf(p.n) + (stOf(p.n) >= 10 ? 0 : 10) : stOf(p.n) }))
      .filter(l => l.y > -60 && l.y < VH + 60);
  });

  const path = stops.map((p, i) => {
    if (!i) return `M${p.x} ${p.y}`;
    const q = stops[i - 1], my = (q.y + p.y) / 2;
    return `C${q.x} ${my} ${p.x} ${my} ${p.x} ${p.y}`;
  }).join(' ');

  // first visit: glide down the road to today, then explain
  useEffect(() => {
    if (tour !== 0 || !todayStop) return;
    const id = setTimeout(() => { sv.current?.scrollTo({ y: Math.max(0, hubH + todayStop.y - VH * .45), animated: true }); setTour(1); }, 900);
    return () => clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [hubH]);
  const endTour = () => { setTour(-1); d({ t: 'seen', k: 'tour' }); sfx('ack'); };

  const touch = (x: number, y: number) => { ctl.current.ripple(x, y - scroll + TOP); life.current?.touch(x, y - hubH); sfx('ripple', .5); };
  const answer = (n: number, a: 'yes' | 'no') => {
    const p = days.find(q => q.n === n);
    setCard(null);
    if (a === 'yes' && p) { setSplash({ x: p.x, y: p.y, k: Date.now() }); sfx('splash'); buzz.ok(); }
    onAnswer(a, n);
  };

  const goal = s.pending.goal === c.id ? periodHit(c, t, s.epoch) ?? 'Goal' : null;
  const end = lastDay(c);
  const pct = Math.round(successPct(c));
  const cardDay = card != null ? dateOf(s.epoch, card) : null;

  return (
    <View style={st.wrap}>
      <PondGL ctl={ctl} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={st.head}>
          <Text style={st.headT} numberOfLines={1}>Commitment hub</Text>
          <Btn small kind="red" title="Exit" sound="folderClose" onPress={onClose} />
        </View>
        <ScrollView ref={sv} scrollEventThrottle={16} onScroll={e => setScroll(e.nativeEvent.contentOffset.y)}>
          {/* the hub */}
          <View style={st.hub} onLayout={e => setHubH(e.nativeEvent.layout.height + 24)}>
            <Text style={st.goal} numberOfLines={3}>{c.goal}</Text>
            {!!c.why && <Text style={st.why}>in order to {c.why}</Text>}
            <Text style={st.often}>{often(c, s.epoch)}{c.pledge ? ` · $${c.pledge} per miss` : ''}</Text>
            <View style={st.stats}>
              {[[`${bestStreak(c)}`, 'Best streak'], [`${pct}%`, 'Success'], [end == null ? '∞' : `${Math.max(0, end - t)}`, 'Days left']].map(([v, l]) =>
                <View key={l} style={st.stat}><Text style={st.statV}>{v}</Text><Text style={st.statL}>{l}</Text></View>)}
            </View>
            <Text style={st.endT}>{end == null ? 'No end date' : `${c.kind === 'by' ? 'Due' : 'Ends'} ${md(dateOf(s.epoch, end))}`}</Text>
            {missed.length > 0 && <Pressable style={st.catch} onPress={() => { setCard(missed[0].n); sfx('sheet'); }}>
              <Text style={st.catchT}>{missed.length === 1 ? '1 day' : `${missed.length} days`} to catch up · tap to answer</Text></Pressable>}
          </View>
          {/* the road */}
          <Pressable style={{ height: H }} onPress={e => touch(e.nativeEvent.locationX, e.nativeEvent.locationY + hubH)}>
            <PondLife ref={life} width={W} height={H} avoid={stops} centerY={scroll - hubH + VH / 2} />
            <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
              <Path d={path} stroke="rgba(150,130,255,.55)" strokeWidth={6} strokeLinecap="round" fill="none" strokeDasharray="2 12" />
            </Svg>
            {stops.map((p, i) => p.kind === 'day' ? (
              <Pressable key={i} style={[st.day, { left: p.x - R, top: p.y - R }]} onPress={() => {
                ctl.current.tapLens(ctl.current.lenses.findIndex(l => Math.abs(l.x - p.x) < 1)); sfx('tok'); buzz.tap(); setCard(p.n);
              }}>
                <Text style={[st.num, p.n < t && !c.answers[p.n] && { opacity: .45 }]}>{c.answers[p.n] === 'yes' ? '✓' : dateOf(s.epoch, p.n).getDate()}</Text>
                <Text style={[st.dl, p.n === t && { color: '#fff' }]}>{p.n === t ? 'Today' : p.label}</Text>
              </Pressable>
            ) : (
              <View key={i} style={[st.tag, { left: p.x - 60, top: p.y - 12 }, p.kind !== 'week' && st.tagBig]}>
                <Text style={st.tagT}>{p.kind === 'week' ? p.label : `${p.label} · ${md(dateOf(s.epoch, p.n))}`}</Text>
              </View>
            ))}
            {splash && <Splash {...splash} />}
            {tour === 1 && todayStop && <View style={[st.tip, { top: todayStop.y + R + 30, left: 20, right: 20 }]}>
              <Text style={st.tipH}>This is your road</Text>
              <Text style={st.tipT}>Each bubble is a day you check in. Tap today’s bubble to answer, and come back here any time from Home.</Text>
              <Btn small title="Got it" style={{ marginTop: 10, alignSelf: 'flex-end' }} onPress={endTour} /></View>}
          </Pressable>
        </ScrollView>
      </SafeAreaView>

      {/* a day's card */}
      <Modal transparent visible={card != null} animationType="fade" onRequestClose={() => setCard(null)}>
        <Pressable style={st.dim} onPress={() => setCard(null)}>
          {card != null && cardDay && <Pressable style={st.sheet} onPress={() => { }}>
            <Text style={st.sheetK}>{card === t ? 'Today' : card < t ? 'Past day' : 'Coming up'}</Text>
            <Text style={st.sheetH}>{LONG[cardDay.getDay()]}, {md(cardDay)}</Text>
            {c.answers[card] ? <Text style={st.sheetP}>{c.answers[card] === 'yes' ? '✓ Done. Nice work.' : 'Missed, and you were honest about it.'}</Text>
              : answerable(card) ? <>
                <Text style={st.sheetP}>Did you {c.goal.charAt(0).toLowerCase() + c.goal.slice(1)}{card === t ? ' today' : ' that day'}?</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Btn title="Yes" kind="green" style={{ flex: 1 }} onPress={() => answer(card, 'yes')} />
                  <Btn title="No" kind={c.pledge ? 'red' : 'ghost'} style={{ flex: 1 }} onPress={() => answer(card, 'no')} />
                </View></>
              : <Text style={st.sheetP}>{card > t ? 'You can check in on the day.' : 'Too late to answer this one.'}</Text>}
            <Btn small kind="ghost" title="Close" style={{ marginTop: 6 }} onPress={() => setCard(null)} />
          </Pressable>}
        </Pressable>
      </Modal>

      {/* a week's or month's goal done */}
      <Modal transparent visible={!!goal && card == null} animationType="fade">
        <View style={[st.dim, { justifyContent: 'center' }]}>
          <View style={[st.sheet, { alignItems: 'center' }]}>
            <Text style={{ fontSize: 46 }}>🌊</Text>
            <Text style={st.sheetH}>{goal} hit</Text>
            <Text style={[st.sheetP, { textAlign: 'center' }]}>Your plant gets a bonus, and you earned extra XP.</Text>
            <Btn title="Got it" style={{ alignSelf: 'stretch' }} sound="levelup" onPress={() => d({ t: 'seen', k: 'goal' })} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#061235' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10 },
  headT: { flex: 1, color: 'rgba(230,236,255,.75)', fontFamily: F.sb, fontSize: 14, letterSpacing: .4, textTransform: 'uppercase' },
  hub: { marginHorizontal: 14, marginBottom: 24, borderRadius: 26, padding: 18, gap: 6, backgroundColor: 'rgba(14,28,70,.78)', borderWidth: 1, borderColor: 'rgba(160,185,255,.22)' },
  goal: { color: '#fff', fontFamily: F.xb, fontSize: 24, letterSpacing: -.4 },
  why: { color: C.sub, fontFamily: F.m, fontSize: 15 },
  often: { color: C.dim, fontFamily: F.sb, fontSize: 13 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 8 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,.06)', borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  statV: { color: '#fff', fontFamily: F.xb, fontSize: 20 },
  statL: { color: C.dim, fontFamily: F.sb, fontSize: 11 },
  endT: { color: C.sub, fontFamily: F.sb, fontSize: 13, marginTop: 6 },
  catch: { marginTop: 8, backgroundColor: 'rgba(255,201,77,.16)', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: 'rgba(255,201,77,.5)' },
  catchT: { color: C.yellow, fontFamily: F.b, fontSize: 13 },
  day: { position: 'absolute', width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' },
  num: { color: '#fff', fontFamily: F.b, fontSize: 17 },
  dl: { position: 'absolute', top: R * 2 + 4, width: 90, textAlign: 'center', color: 'rgba(220,230,255,.8)', fontFamily: F.sb, fontSize: 11 },
  tag: { position: 'absolute', width: 120, alignItems: 'center' },
  tagBig: { backgroundColor: 'rgba(120,100,255,.28)', borderRadius: 999, paddingVertical: 4 },
  tagT: { color: 'rgba(230,236,255,.85)', fontFamily: F.sb, fontSize: 11 },
  ring: { position: 'absolute', width: 80, height: 80, borderRadius: 40, borderWidth: 2.5, borderColor: 'rgba(200,235,255,.9)' },
  tip: { position: 'absolute', backgroundColor: 'rgba(20,34,86,.94)', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: 'rgba(160,185,255,.3)' },
  tipH: { color: '#fff', fontFamily: F.b, fontSize: 17 },
  tipT: { color: C.sub, fontFamily: F.r, fontSize: 14, lineHeight: 20, marginTop: 4 },
  dim: { flex: 1, backgroundColor: 'rgba(0,0,20,.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, margin: 12, borderRadius: 26, padding: 20, gap: 12 },
  sheetK: { color: C.dim, fontFamily: F.sb, fontSize: 12, textTransform: 'uppercase', letterSpacing: .6 },
  sheetH: { color: C.text, fontFamily: F.xb, fontSize: 22 },
  sheetP: { color: C.sub, fontFamily: F.m, fontSize: 15, lineHeight: 21 },
});
