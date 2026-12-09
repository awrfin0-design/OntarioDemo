// A commitment's road (path.js, "spatial" layout): a winding line of days down a pond, each day under a liquid-glass
// bubble (glass.js), with koi, lily pads and a dragonfly in the water (roadfx.js). Tap today's bubble to check in;
// touch the water anywhere for ripples.
import React, { useMemo, useRef, useState } from 'react';
import { Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import PondGL, { PondCtl } from '../components/PondGL';
import PondLife, { PondLifeRef } from '../components/PondLife';
import { Btn } from '../components/ui';
import { C, F } from '../theme';
import { Commitment, SHORT, dateOf, isOn, lastDay, md } from '../logic/model';
import { State, today } from '../state/store';
import { sfx, buzz } from '../audio/sfx';

const W = Dimensions.get('window').width;
const GAP = 74, PAD = 50, DLG = 84, R = 27;

type Stop = { kind: 'start' | 'week' | 'day' | 'finish'; n: number; label: string; x: number; y: number };

export default function RoadScreen({ c, s, onAnswer, onClose }: { c: Commitment; s: State; onAnswer: (a: 'yes' | 'no') => void; onClose: () => void }) {
  const t = today(s);
  const [ask, setAsk] = useState(false);
  const ctl = useRef<PondCtl>({ lenses: [], ripple: () => {}, tapLens: () => {}, w: W } as any);
  const life = useRef<PondLifeRef>(null);
  const [scroll, setScroll] = useState(0);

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

  const stOf = (n: number) => c.answers[n] === 'yes' ? 2 : c.answers[n] === 'no' ? (c.pledge ? 4 : 3) : n === t ? 1 : n < t ? 14 : 0;
  // lenses in view coordinates (GL y grows upwards, so flip)
  const VH = Dimensions.get('window').height;
  ctl.current.lenses = stops.filter(p => p.kind === 'day').map(p => ({ x: p.x, y: VH - (p.y - scroll + 110), r: R, st: stOf(p.n) }))
    .filter(l => l.y > -60 && l.y < VH + 60);

  const path = stops.map((p, i) => {
    if (!i) return `M${p.x} ${p.y}`;
    const q = stops[i - 1], my = (q.y + p.y) / 2;
    return `C${q.x} ${my} ${p.x} ${my} ${p.x} ${p.y}`;
  }).join(' ');

  const touch = (x: number, y: number) => { ctl.current.ripple(x, y + 110); life.current?.touch(x, y + scroll); sfx('ripple'); };

  return (
    <View style={st.wrap}>
      <PondGL ctl={ctl} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={st.head}>
          <Text style={st.title} numberOfLines={1}>{c.goal}</Text>
          <Btn small kind="ghost" title="Close" sound="folderClose" onPress={onClose} />
        </View>
        <ScrollView scrollEventThrottle={16} onScroll={e => setScroll(e.nativeEvent.contentOffset.y)}>
          <Pressable style={{ height: H }} onPress={e => touch(e.nativeEvent.locationX, e.nativeEvent.locationY - scroll)}>
            <PondLife ref={life} width={W} height={H} avoid={stops} centerY={scroll + VH / 2} />
            <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
              <Path d={path} stroke="rgba(150,130,255,.55)" strokeWidth={6} strokeLinecap="round" fill="none" strokeDasharray="2 12" />
            </Svg>
            {stops.map((p, i) => p.kind === 'day' ? (
              <Pressable key={i} style={[st.day, { left: p.x - R, top: p.y - R }]} onPress={() => {
                ctl.current.tapLens(ctl.current.lenses.findIndex(l => Math.abs(l.x - p.x) < 1)); sfx('tok'); buzz.tap();
                if (p.n === t && !c.answers[t]) setAsk(true);
              }}>
                <Text style={[st.num, p.n < t && !c.answers[p.n] && { opacity: .45 }]}>{c.answers[p.n] === 'yes' ? '✓' : dateOf(s.epoch, p.n).getDate()}</Text>
                <Text style={st.dl}>{p.n === t ? 'Today' : p.label}</Text>
              </Pressable>
            ) : (
              <View key={i} style={[st.tag, { left: p.x - 60, top: p.y - 12 }, p.kind !== 'week' && st.tagBig]}>
                <Text style={st.tagT}>{p.kind === 'week' ? p.label : p.kind === 'start' ? `Start · ${md(dateOf(s.epoch, p.n))}` : `${p.label} · ${md(dateOf(s.epoch, p.n))}`}</Text>
              </View>
            ))}
          </Pressable>
        </ScrollView>
      </SafeAreaView>
      <Modal transparent visible={ask} animationType="fade" onRequestClose={() => setAsk(false)}>
        <Pressable style={st.dim} onPress={() => setAsk(false)}>
          <View style={st.sheet}>
            <Text style={st.q}>Did you {c.goal.toLowerCase()} today?</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn title="Yes" kind="green" style={{ flex: 1 }} onPress={() => { setAsk(false); onAnswer('yes'); }} />
              <Btn title="No" kind={c.pledge ? 'red' : 'ghost'} style={{ flex: 1 }} onPress={() => { setAsk(false); onAnswer('no'); }} />
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#061235' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10 },
  title: { flex: 1, color: '#fff', fontFamily: F.b, fontSize: 20 },
  day: { position: 'absolute', width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' },
  num: { color: '#fff', fontFamily: F.b, fontSize: 17 },
  dl: { position: 'absolute', top: R * 2 + 4, width: 90, textAlign: 'center', color: 'rgba(220,230,255,.8)', fontFamily: F.sb, fontSize: 11 },
  tag: { position: 'absolute', width: 120, alignItems: 'center' },
  tagBig: { backgroundColor: 'rgba(120,100,255,.28)', borderRadius: 999, paddingVertical: 4 },
  tagT: { color: 'rgba(230,236,255,.85)', fontFamily: F.sb, fontSize: 11 },
  dim: { flex: 1, backgroundColor: 'rgba(0,0,20,.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, margin: 12, borderRadius: 24, padding: 20, gap: 16 },
  q: { color: C.text, fontFamily: F.b, fontSize: 18 },
});
