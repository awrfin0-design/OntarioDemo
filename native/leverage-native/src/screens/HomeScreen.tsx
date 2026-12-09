// Home: your level, a swipeable row of 3D plants (one per commitment), and each commitment's card with today's check-in.
import React, { useEffect, useState } from 'react';
import { Dimensions, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { C, F, R } from '../theme';
import { Bar, Btn, Card, H2, P } from '../components/ui';
import PlantView from '../components/PlantView';
import FinishSheet from './FinishSheet';
import { useStore, today, State } from '../state/store';
import { Commitment, STAGE, careLv, dateOf, dayOf, growth, isOn, lastDay, levelName, md, need, often } from '../logic/model';
import { NAMES } from '../three/names';
import { sfx, buzz } from '../audio/sfx';

const W = Dimensions.get('window').width;

export default function HomeScreen({ onCreate }: { onCreate: () => void }) {
  const { s, d } = useStore();
  const t = today(s);
  const [eod, setEod] = useState<string | null>(null);   // "That's it for today" shown first…
  const [release, setRelease] = useState<string | null>(null); // …then the release, one at a time
  const [pick, setPick] = useState<Commitment | null>(null);

  const answer = (c: Commitment, a: 'yes' | 'no') => {
    d({ t: 'answer', id: c.id, a });
    if (a === 'yes') { sfx('yes'); buzz.ok(); } else { sfx('no'); buzz.warn(); setEod(c.id); }
  };
  const closeEod = () => {
    const due = s.dues.find(x => x.cid === eod);
    setEod(null);
    if (due) setTimeout(() => setRelease(due.id), 450);
  };
  const due = s.dues.find(x => x.id === release);
  const active = s.commitments.filter(c => !c.done);
  const honesty = s.honesty > 0 || s.dues.length > 0;

  return (
    <SafeAreaView style={st.wrap} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={st.head}>
          <Text style={st.hi}>Hi {s.name || 'there'}</Text>
          <Text style={st.lv}>Level {s.xp.lv} · {levelName(s.xp.lv)}</Text>
          <Bar v={s.xp.cur / need(s.xp.lv)} color={C.blue} />
        </View>

        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {s.commitments.length === 0 && <View style={{ width: W }}><PlantView sp="sequoia" growth={.05} style={{ height: 280 }} /></View>}
          {s.commitments.map((c, i) => {
            const lv = careLv(c);
            return (
              <View key={c.id} style={{ width: W, alignItems: 'center' }}>
                <PlantView sp={c.plant} growth={growth(lv)} seed={i + 3} droop={c.care.droop} style={{ height: 280 }} />
                <Text style={st.pn}>{NAMES[c.plant] || c.plant} · {STAGE(lv)}</Text>
                {c.care.droop && <Text style={st.thirsty}>A little thirsty</Text>}
              </View>
            );
          })}
          {honesty && <View style={{ width: W, alignItems: 'center' }}>
            <PlantView sp="honesty" growth={s.honesty ? growth(s.honesty + 1) : .05} style={{ height: 280 }} />
            <Text style={st.pn}>Honesty Tree · {s.honesty ? `Level ${s.honesty}` : 'Grows when you release a pledge'}</Text>
          </View>}
        </ScrollView>

        <View style={{ padding: 18, gap: 14 }}>
          {active.length === 0 && <Card><H2>Nothing on yet</H2><P style={{ marginVertical: 8 }}>Make a commitment and plant its seed.</P>
            <Btn title="Commit to something" onPress={onCreate} /></Card>}
          {active.map(c => <CommitCard key={c.id} c={c} s={s} t={t} onAnswer={a => answer(c, a)} onEnd={() => setPick(c)} />)}
          {s.dues.length > 0 && <Card style={{ borderColor: C.yellow + '66' }}>
            <H2>Pledges to release</H2>
            {s.dues.map(x => <View key={x.id} style={st.dueRow}>
              <Text style={st.dueT}>${x.amount} · {md(dateOf(s.epoch, x.day))}</Text>
              <Btn small kind="gold" title="Release" onPress={() => setRelease(x.id)} />
            </View>)}
          </Card>}
        </View>
      </ScrollView>

      {/* 1: "That's it for today" */}
      <Modal transparent visible={!!eod} animationType="fade" onRequestClose={closeEod}>
        <View style={st.dim}><Card style={st.pop}>
          <H2 style={{ textAlign: 'center' }}>That's it for today</H2>
          <P style={{ textAlign: 'center', marginVertical: 10 }}>Thanks for being honest. Tomorrow is a fresh start.</P>
          <Btn title="Got it" onPress={closeEod} />
        </Card></View>
      </Modal>
      {/* 2: the release, a moment later */}
      <Modal transparent visible={!!due} animationType="slide" onRequestClose={() => setRelease(null)}>
        <View style={st.dim}><Card style={st.pop}>
          <H2 style={{ textAlign: 'center' }}>Release ${due?.amount}</H2>
          <P style={{ textAlign: 'center', marginVertical: 10 }}>Let the pledge go. Your Honesty Tree grows each time you do.</P>
          <Btn kind="gold" title="Release" sound="release" onPress={() => { if (due) d({ t: 'release', dueId: due.id }); sfx('coinsOut'); buzz.ok(); setRelease(null); }} />
          <Btn kind="ghost" small title="Later" style={{ marginTop: 10 }} onPress={() => setRelease(null)} />
        </Card></View>
      </Modal>
      {/* end-date picker */}
      {pick && <DateTimePicker value={dateOf(s.epoch, lastDay(pick) ?? t + 30)} mode="date" minimumDate={dateOf(s.epoch, t)}
        display={Platform.OS === 'ios' ? 'inline' : 'default'}
        onChange={(_, date) => { const c = pick; setPick(null); if (date && c) { d({ t: 'setEnd', id: c.id, day: dayOf(s.epoch, date) }); sfx('tick'); } }} />}
      <FinishSheet />
    </SafeAreaView>
  );
}

function CommitCard({ c, s, t, onAnswer, onEnd }: { c: Commitment; s: State; t: number; onAnswer: (a: 'yes' | 'no') => void; onEnd: () => void }) {
  const on = isOn(c, t, s.epoch), ans = c.answers[t];
  const v = Object.values(c.answers), yes = v.filter(a => a === 'yes').length;
  const end = lastDay(c);
  const left = end != null ? Math.max(0, end - t) : null;
  return (
    <Card>
      <Text style={st.goal} numberOfLines={3}>{c.goal}</Text>
      <Text style={st.often}>{often(c, s.epoch)}{c.pledge ? ` · $${c.pledge} per miss` : ''}</Text>
      <Pressable onPress={onEnd} style={st.end}><Text style={st.endT}>
        {end == null ? 'No end date' : `${c.kind === 'by' ? 'Due' : 'Ends'} ${md(dateOf(s.epoch, end))}`}{left != null ? ` · ${left} days left` : ''} ✎</Text></Pressable>
      <View style={st.track}>{Array.from({ length: 7 }, (_, k) => t - 6 + k).map(n =>
        <View key={n} style={[st.dot, c.answers[n] === 'yes' && { backgroundColor: C.green }, c.answers[n] === 'no' && { backgroundColor: C.yellow },
          n === t && { borderColor: '#fff', borderWidth: 2 }, !isOn(c, n, s.epoch) && n >= c.start && { opacity: .35 }]} />)}</View>
      {on && !ans && <View style={{ marginTop: 14 }}>
        <Text style={st.ask}>Did you do it today?</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          <Btn title="Yes" kind="green" style={{ flex: 1 }} onPress={() => onAnswer('yes')} sound="tok" />
          <Btn title="No" kind={c.pledge ? 'red' : 'ghost'} style={{ flex: 1 }} onPress={() => onAnswer('no')} sound="tok" />
        </View>
      </View>}
      {ans && <Text style={[st.ask, { marginTop: 12, color: ans === 'yes' ? C.green : C.yellow }]}>{ans === 'yes' ? 'Done for today ✓' : "That's it for today"}</Text>}
      {!on && !ans && <Text style={[st.ask, { marginTop: 12, color: C.dim }]}>Nothing due today</Text>}
      <Text style={st.meta}>{yes} of {v.length} check-ins</Text>
    </Card>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  head: { paddingHorizontal: 20, paddingTop: 10, gap: 6 },
  hi: { color: C.text, fontFamily: F.xb, fontSize: 28, letterSpacing: -.5 },
  lv: { color: C.sub, fontFamily: F.sb, fontSize: 14 },
  pn: { color: C.text, fontFamily: F.sb, fontSize: 15, marginTop: 4 },
  thirsty: { color: C.yellow, fontFamily: F.m, fontSize: 13, marginTop: 2 },
  goal: { color: C.text, fontFamily: F.b, fontSize: 20 },
  often: { color: C.sub, fontFamily: F.m, fontSize: 14, marginTop: 4 },
  end: { alignSelf: 'flex-start', marginTop: 10, backgroundColor: '#0F1A3A', borderRadius: R.pill, paddingVertical: 6, paddingHorizontal: 12 },
  endT: { color: C.sub, fontFamily: F.sb, fontSize: 13 },
  track: { flexDirection: 'row', gap: 8, marginTop: 14 },
  dot: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#1B2A55' },
  ask: { color: C.text, fontFamily: F.sb, fontSize: 15 },
  meta: { color: C.dim, fontFamily: F.m, fontSize: 12, marginTop: 12 },
  dueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  dueT: { color: C.text, fontFamily: F.sb, fontSize: 15 },
  dim: { flex: 1, backgroundColor: 'rgba(3,7,20,.7)', justifyContent: 'center', padding: 24 },
  pop: { gap: 4 },
});
