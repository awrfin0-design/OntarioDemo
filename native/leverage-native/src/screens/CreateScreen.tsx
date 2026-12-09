// Make a commitment: what, why, how often, pledge, then choose the seed it grows.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, F, R } from '../theme';
import { Btn, H1, H2, Opt, P } from '../components/ui';
import { useStore, seeds, today } from '../state/store';
import { Kind, Per, SHORT, dateOf, md } from '../logic/model';
import { sfx, buzz } from '../audio/sfx';
import PlantView from '../components/PlantView';
import { NAMES } from '../three/names';

const LENGTHS: [string, number][] = [['1 week', 7], ['2 weeks', 14], ['1 month', 30], ['3 months', 90], ['No end', 0]];

export default function CreateScreen({ onDone, first }: { onDone: () => void; first?: boolean }) {
  const { s, d } = useStore();
  const [goal, setGoal] = useState(''); const [why, setWhy] = useState('');
  const [kind, setKind] = useState<Kind>('every'); const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [times, setTimes] = useState(3); const [per, setPer] = useState<Per>('week');
  const [len, setLen] = useState(30); const [pledge, setPledge] = useState(5);
  const [step, setStep] = useState(0);
  const owned = seeds(s);
  const [plant, setPlant] = useState(first ? 'sequoia' : owned[owned.length - 1]);
  const t = today(s);

  const commit = () => {
    const end = len ? t + len - 1 : null;
    d({ t: 'add', c: { goal: goal.trim(), why: why.trim(), kind, per, times, days, by: kind === 'by' ? (end ?? t + 29) : null, on: [], until: kind === 'by' ? null : end, pledge, plant } });
    sfx('seed'); buzz.ok();
    setGoal(''); setWhy(''); setStep(0);
    onDone();
  };

  return (
    <SafeAreaView style={st.wrap} edges={['top']}>
      <ScrollView contentContainerStyle={st.pad} keyboardShouldPersistTaps="handled">
        {step === 0 && <>
          <H1>{first ? 'Your first commitment' : 'Commit to something'}</H1>
          <Text style={st.lab}>I will…</Text>
          <TextInput value={goal} onChangeText={setGoal} placeholder="Sleep by 10 pm" placeholderTextColor={C.dim} style={st.in} maxLength={60} />
          <Text style={st.lab}>Because…</Text>
          <TextInput value={why} onChangeText={setWhy} placeholder="I want more energy in the mornings" placeholderTextColor={C.dim} style={[st.in, { minHeight: 70 }]} multiline maxLength={140} />
          <Text style={st.lab}>How</Text>
          <View style={st.row}>
            <Opt label="On set days" on={kind === 'every'} onPress={() => setKind('every')} />
            <Opt label="N times per…" on={kind === 'times'} onPress={() => setKind('times')} />
            <Opt label="By a deadline" on={kind === 'by'} onPress={() => setKind('by')} />
          </View>
          {kind === 'every' && <View style={st.row}>{SHORT.map((n, i) =>
            <Opt key={n} label={n} on={days.includes(i)} style={{ paddingHorizontal: 11 }}
              onPress={() => setDays(days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort())} />)}</View>}
          {kind === 'every' && <P>{days.length === 7 ? 'Every day' : days.length ? `Every ${days.map(i => SHORT[i]).join(', ')}` : 'Pick at least one day'}</P>}
          {kind === 'times' && <>
            <View style={st.row}>{[1, 2, 3, 4, 5, 6].map(n => <Opt key={n} label={`${n}×`} on={times === n} onPress={() => setTimes(n)} />)}</View>
            <View style={st.row}>{(['day', 'week', 'month'] as Per[]).map(p => <Opt key={p} label={`per ${p}`} on={per === p} onPress={() => setPer(p)} />)}</View>
          </>}
          <Text style={st.lab}>{kind === 'by' ? 'Deadline in' : 'For'}</Text>
          <View style={st.row}>{LENGTHS.filter(l => kind !== 'by' || l[1]).map(([l, n]) => <Opt key={l} label={l} on={len === n} onPress={() => setLen(n)} />)}</View>
          {!!len && <P>{kind === 'by' ? 'Due' : 'Ends'} {md(dateOf(s.epoch, t + len - 1))}</P>}
          <Text style={st.lab}>Pledge per miss</Text>
          <View style={st.row}>{[0, 1, 5, 10, 20].map(n => <Opt key={n} label={n ? `$${n}` : 'Free'} on={pledge === n} onPress={() => setPledge(n)} />)}</View>
          <Btn title="Next" style={{ marginTop: 26 }} disabled={!goal.trim() || (kind === 'every' && !days.length)} onPress={() => setStep(1)} />
        </>}
        {step === 1 && <>
          <H1>Choose your seed</H1>
          <P>It grows as you keep this commitment.</P>
          <PlantView key={plant} sp={plant} growth={1} style={{ height: 240 }} />
          <H2 style={{ textAlign: 'center' }}>{NAMES[plant] || plant}</H2>
          <View style={[st.row, { justifyContent: 'center' }]}>{owned.map(p =>
            <Pressable key={p} onPress={() => { setPlant(p); sfx('tick', .5); }} style={[st.seed, p === plant && st.seedOn]}>
              <Text style={[st.seedT, p === plant && { color: '#fff' }]}>{NAMES[p] || p}</Text></Pressable>)}</View>
          <Btn title="Commit" kind="purple" style={{ marginTop: 24 }} onPress={commit} sound="stamp" />
          <Btn title="Back" kind="ghost" small style={{ marginTop: 12 }} onPress={() => setStep(0)} />
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg }, pad: { padding: 20, paddingBottom: 120, gap: 10 },
  lab: { color: C.sub, fontFamily: F.sb, fontSize: 13, marginTop: 14, textTransform: 'uppercase', letterSpacing: 1 },
  in: { backgroundColor: C.card, color: C.text, fontFamily: F.m, fontSize: 17, borderRadius: R.md, padding: 14, borderWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  seed: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: R.pill, backgroundColor: '#0F1A3A', borderWidth: 2, borderColor: 'transparent' },
  seedOn: { backgroundColor: '#3DDC8455', borderColor: '#fff' }, seedT: { color: C.dim, fontFamily: F.sb, fontSize: 13 },
});
