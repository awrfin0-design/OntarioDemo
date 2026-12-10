// Make a commitment, page by page as in the prototype (onboard.js):
// "I will..." (type or pick a suggestion) → how: "# times per…" / "Every…" / "By…" / "On…" → that kind's page
// → "Starting… / Ending…" → "in order to" (suggestions that fit the goal) → pledge per miss → "Choose your seed".
import React, { useState } from 'react';
import ThemeFX from '../components/ThemeFX';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { C, F, R } from '../theme';
import { Btn, H1, H2, Opt, P } from '../components/ui';
import { useStore, seeds, today } from '../state/store';
import { Kind, LONG, Per, dateOf, dayOf, md } from '../logic/model';
import { sfx, buzz } from '../audio/sfx';
import PlantView from '../components/PlantView';
import { NAMES } from '../three/names';

const CATS: [string, string[]][] = [
  ['Health', ['Sleep by 10pm', 'Hit the gym', 'Not eat candy']],
  ['Fitness', ['Run 3 miles', 'Walk 10k steps', 'Do 50 crunches']],
  ['Mind', ['Meditate 10 min', 'Read 20 pages', 'Journal']],
  ['Habits', ['Quit smoking', 'No phone in bed', 'Wake up at 6am']],
  ['Money', ['Save $20', 'No takeout', 'Track my spending']],
];
const WHYS: [RegExp, string[]][] = [
  [/gym|lift|crunch|run|walk|steps|fit|workout|exercise|train/i, ['get ripped', 'feel stronger', 'look better', 'build muscle', 'feel confident', 'fit clothes better', 'get in shape', 'feel good']],
  [/sleep|wake|bed/i, ['wake up rested', 'have more energy', 'think clearer', 'be in a better mood', 'feel good']],
  [/smok|vape|candy|sugar|alcohol|drink/i, ['breathe easier', 'save money', 'live longer', 'feel in control', 'feel good']],
  [/read|meditat|journal|phone|mind/i, ['feel calmer', 'focus better', 'learn more', 'sleep better', 'feel good']],
  [/save|money|takeout|spend|budget|debt/i, ['build my savings', 'get out of debt', 'feel secure', 'stop stressing about money']],
];
const whyList = (g: string) => (WHYS.find(([re]) => re.test(g)) || [0, ['become healthier', 'feel good', 'feel confident', 'be proud of myself', 'have more energy']])[1] as string[];
const MON_FIRST = [1, 2, 3, 4, 5, 6, 0];
const PERS: [Per, string][] = [['day', 'Day'], ['week', 'Week'], ['fortnight', '2 Weeks'], ['month', 'Month'], ['year', 'Year']];

type Pg = 'will' | 'how' | 'every' | 'times' | 'by' | 'on' | 'plan' | 'why' | 'pledge' | 'seed';

export default function CreateScreen({ onDone, first }: { onDone: () => void; first?: boolean }) {
  const { s, d } = useStore();
  const t = today(s);
  const [pg, setPg] = useState<Pg>('will');
  const [cat, setCat] = useState(0);
  const [goal, setGoal] = useState(''); const [why, setWhy] = useState('');
  const [kind, setKind] = useState<Kind>('every'); const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [times, setTimes] = useState(3); const [per, setPer] = useState<Per>('week');
  const [by, setBy] = useState(t + 6); const [on, setOn] = useState<number[]>([]);
  const [start, setStart] = useState<'now' | number>('now'); const [end, setEnd] = useState<'open' | number>('open');
  const [pledge, setPledge] = useState(20);
  const [picker, setPicker] = useState<null | 'by' | 'on' | 'start' | 'end'>(null);
  const owned = seeds(s);
  const [plant, setPlant] = useState(first ? 'sequoia' : owned[owned.length - 1]);
  const go = (p: Pg) => { sfx('page'); setPg(p); };
  const back: Partial<Record<Pg, Pg>> = { how: 'will', every: 'how', times: 'how', by: 'how', on: 'how', plan: kind, why: kind === 'by' || kind === 'on' ? kind : 'plan', pledge: 'why', seed: 'pledge' };

  const freq = () => kind === 'every' ? (days.length === 7 ? 'every day' : `every ${days.map(i => LONG[i]).join(', ')}`)
    : kind === 'times' ? `${times} time${times > 1 ? 's' : ''} per ${PERS.find(p => p[0] === per)![1].toLowerCase()}`
    : kind === 'by' ? `by ${md(dateOf(s.epoch, by))}` : `on ${on.map(n => md(dateOf(s.epoch, n))).join(', ')}`;

  const commit = () => {
    const until = kind === 'by' || kind === 'on' ? null : end === 'open' ? null : end;
    d({ t: 'add', c: { goal: goal.trim(), why: why.trim(), kind, per, times, days, by: kind === 'by' ? by : null, on: kind === 'on' ? on : [], until, pledge, plant, start: start === 'now' ? t : start } });
    sfx('seed'); buzz.ok();
    setGoal(''); setWhy(''); setPg('will');
    onDone();
  };
  const onPick = (_: any, date?: Date) => {
    const k = picker; setPicker(null); if (!date) return;
    const n = Math.max(t, dayOf(s.epoch, date));
    if (k === 'by') setBy(n); else if (k === 'on') setOn(o => o.includes(n) ? o : [...o, n].sort((a, b) => a - b));
    else if (k === 'start') setStart(n); else if (k === 'end') setEnd(n);
    sfx('tick');
  };
  const echo = () => <Text style={st.echo}>I will <Text style={st.echoB}>{goal.trim().charAt(0).toLowerCase() + goal.trim().slice(1)}</Text>{pg !== 'how' && pg !== 'every' && pg !== 'times' && pg !== 'by' && pg !== 'on' ? ` ${freq()}` : ''}</Text>;

  const page = (() => {
    switch (pg) {
      case 'will': return <>
        <H1>{first ? 'I will...' : 'Commit to something'}</H1>
        {!first && <Text style={st.lab}>I will...</Text>}
        <TextInput value={goal} onChangeText={setGoal} placeholder="Hit the gym" placeholderTextColor={C.dim} style={st.in} maxLength={60} />
        <P>(Don’t worry, you can change it later)</P>
        <View style={st.row}>{CATS.map(([n], i) => <Opt key={n} label={n} on={cat === i} onPress={() => setCat(i)} />)}</View>
        <View style={st.row}>{CATS[cat][1].map(g => <Pressable key={g} style={st.sg} onPress={() => { setGoal(g); sfx('tick', .5); }}><Text style={st.sgT}>{g}</Text></Pressable>)}</View>
        <Btn title="Continue" style={st.cta} disabled={!goal.trim()} onPress={() => go('how')} /></>;
      case 'how': return <>
        {echo()}<H1>How often?</H1>
        {([['times', '# times per…'], ['every', 'Every…'], ['by', 'By…'], ['on', 'On…']] as [Kind, string][]).map(([k, l]) =>
          <Btn key={k} title={l} kind={k === kind ? 'blue' : 'ghost'} onPress={() => { setKind(k); go(k as Pg); }} />)}</>;
      case 'every': return <>
        {echo()}<H1>Every...</H1>
        <View style={st.row}>
          <Opt label="Day" on={days.length === 7} onPress={() => setDays([0, 1, 2, 3, 4, 5, 6])} />
          <Opt label="Weekdays" on={days.join() === '1,2,3,4,5'} onPress={() => setDays([1, 2, 3, 4, 5])} />
          <Opt label="Weekends" on={days.join() === '0,6'} onPress={() => setDays([0, 6])} />
        </View>
        <View style={st.row}>{MON_FIRST.map(i => <Opt key={i} label={LONG[i]} on={days.includes(i)}
          onPress={() => setDays(days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort())} />)}</View>
        <P>Tap more days to add them. Every one of these days counts.</P>
        <Btn title="Continue" style={st.cta} disabled={!days.length} onPress={() => go('plan')} /></>;
      case 'times': return <>
        {echo()}<H1>times per...</H1>
        <View style={st.stepper}>
          <Btn small kind="ghost" title="−" onPress={() => setTimes(n => Math.max(1, n - 1))} />
          <Text style={st.big}>{times}</Text>
          <Btn small kind="ghost" title="+" onPress={() => setTimes(n => Math.min(30, n + 1))} />
        </View>
        <View style={st.row}>{PERS.filter(p => p[0] !== 'year').map(([p, l]) => <Opt key={p} label={l} on={per === p} onPress={() => setPer(p)} />)}</View>
        <Btn title="Continue" style={st.cta} onPress={() => go('plan')} /></>;
      case 'by': return <>
        {echo()}<H1>By...</H1>
        <View style={st.row}>{[[1, 'Tomorrow'], [6, 'In a week'], [13, 'In 2 weeks'], [29, 'In a month']].map(([k, l]) =>
          <Opt key={l} label={l as string} on={by === t + (k as number)} onPress={() => setBy(t + (k as number))} />)}</View>
        <Btn small kind="ghost" title={`Or pick a date · ${md(dateOf(s.epoch, by))}`} onPress={() => setPicker('by')} />
        <P>Done once, any day before it.</P>
        <Btn title="Continue" style={st.cta} onPress={() => go('why')} /></>;
      case 'on': return <>
        {echo()}<H1>On...</H1>
        <View style={st.row}>{on.map(n => <Opt key={n} label={`${md(dateOf(s.epoch, n))}  ✕`} on onPress={() => setOn(on.filter(x => x !== n))} />)}</View>
        <Btn small kind="ghost" title="Add another date" onPress={() => setPicker('on')} />
        <P>Pick one or more. Each date is its own check-in.</P>
        <Btn title="Continue" style={st.cta} disabled={!on.length} onPress={() => go('why')} /></>;
      case 'plan': return <>
        {echo()}
        <H1>Starting…</H1>
        <View style={st.row}>
          <Opt label="Now" on={start === 'now'} onPress={() => setStart('now')} />
          <Opt label={start === 'now' ? 'On date' : md(dateOf(s.epoch, start))} on={start !== 'now'} onPress={() => setPicker('start')} />
        </View>
        <H1 style={{ marginTop: 20 }}>Ending…</H1>
        <View style={st.row}>
          <Opt label="When I end it" on={end === 'open'} onPress={() => setEnd('open')} />
          <Opt label={end === 'open' ? 'Date' : md(dateOf(s.epoch, end))} on={end !== 'open'} onPress={() => setPicker('end')} />
        </View>
        <Btn title="Continue" style={st.cta} onPress={() => go('why')} /></>;
      case 'why': return <>
        {echo()}<H1>in order to</H1>
        <TextInput value={why} onChangeText={setWhy} placeholder="feel good" placeholderTextColor={C.dim} style={st.in} maxLength={80} />
        <Text style={st.lab}>Suggestions</Text>
        <View style={st.row}>{whyList(goal).map(w => <Pressable key={w} style={st.sg} onPress={() => { setWhy(w); sfx('tick', .5); }}><Text style={st.sgT}>{w}</Text></Pressable>)}</View>
        <Btn title="Continue" style={st.cta} disabled={!why.trim()} onPress={() => go('pledge')} /></>;
      case 'pledge': return <>
        <Text style={st.echo}>“I will {goal.trim().toLowerCase()} {freq()} in order to {why.trim()}.”</Text>
        <H1>I pledge...</H1>
        <View style={st.stepper}>
          <Btn small kind="ghost" title="−" onPress={() => setPledge(n => Math.max(0, n - 5))} />
          <Text style={[st.big, { color: C.gold }]}>${pledge}</Text>
          <Btn small kind="ghost" title="+" onPress={() => setPledge(n => Math.min(500, n + 5))} />
        </View>
        <P style={{ textAlign: 'center' }}>to pay each time I miss my goal. $0 keeps it free.</P>
        <Btn title="Continue" style={st.cta} onPress={() => go('seed')} /></>;
      case 'seed': return <>
        <H1>Choose your seed</H1>
        <P>It grows as you keep this commitment.</P>
        <PlantView key={plant} sp={plant} growth={1} style={{ height: 240 }} />
        <H2 style={{ textAlign: 'center' }}>{NAMES[plant] || plant}</H2>
        <View style={[st.row, { justifyContent: 'center' }]}>{owned.map(p =>
          <Pressable key={p} onPress={() => { setPlant(p); sfx('tick', .5); }} style={[st.seed, p === plant && st.seedOn]}>
            <Text style={[st.seedT, p === plant && { color: '#fff' }]}>{NAMES[p] || p}</Text></Pressable>)}</View>
        <Btn title="Commit" kind="purple" style={st.cta} onPress={commit} sound="stamp" /></>;
    }
  })();

  return (
    <SafeAreaView style={st.wrap} edges={['top']}>
      <ThemeFX />
      <ScrollView contentContainerStyle={st.pad} keyboardShouldPersistTaps="handled">
        {page}
        {back[pg] && <Btn title="Back" kind="ghost" small style={{ marginTop: 6 }} sound="back" onPress={() => setPg(back[pg]!)} />}
      </ScrollView>
      {picker && <DateTimePicker mode="date" minimumDate={dateOf(s.epoch, t)} display={Platform.OS === 'ios' ? 'inline' : 'default'} onChange={onPick}
        value={dateOf(s.epoch, picker === 'by' ? by : picker === 'start' && start !== 'now' ? start : picker === 'end' && end !== 'open' ? end : t + 7)} />}
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg }, pad: { padding: 20, paddingBottom: 120, gap: 12 },
  lab: { color: C.sub, fontFamily: F.sb, fontSize: 13, marginTop: 10, textTransform: 'uppercase', letterSpacing: 1 },
  in: { backgroundColor: C.card, color: C.text, fontFamily: F.m, fontSize: 18, borderRadius: R.md, padding: 14, borderWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sg: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line },
  sgT: { color: C.text, fontFamily: F.sb, fontSize: 14 },
  echo: { color: C.sub, fontFamily: F.m, fontSize: 16, lineHeight: 22 },
  echoB: { color: C.text, fontFamily: F.b },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, marginVertical: 8 },
  big: { color: C.text, fontFamily: F.xb, fontSize: 46, minWidth: 90, textAlign: 'center' },
  cta: { marginTop: 18 },
  seed: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: R.pill, backgroundColor: '#0F1A3A', borderWidth: 2, borderColor: 'transparent' },
  seedOn: { backgroundColor: '#3DDC8455', borderColor: '#fff' }, seedT: { color: C.dim, fontFamily: F.sb, fontSize: 13 },
});
