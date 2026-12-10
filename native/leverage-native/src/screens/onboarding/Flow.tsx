/* eslint-disable react-hooks/refs, react-hooks/static-components -- Animated values and typewriter timers are kept in refs and read while rendering, as React Native's Animated API is designed to be used. */
// The onboarding after the carousel: a port of the HTML prototype's onboard.js screens and rules
// (will → times/every/by/on → short → why → remind → quote → science → pledge → share → cookies → the seed).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import * as Notifications from 'expo-notifications';
import Art3D from '../../components/Art3D';
import { sfx, buzz } from '../../audio/sfx';
import { F } from '../../theme';
import { OB, T, TW, Late, Scr, Mute, ObBg, Cta, Pill, TextBtn, Card, Field, SysPrompt, useTypewriter, Line, wait, EASE, SPRING } from './kit';
import { ART } from './art.generated';

/* ---------------- the calendar the road runs on: day 0 is Wed, Dec 2 2026 (onboard.js) ---------------- */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const T0 = new Date(2026, 11, 2), dOf = (n: number) => new Date(2026, 11, 2 + n);
const absOf = (dt: Date) => Math.round((+new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - +T0) / 864e5);
const md = (n: number) => `${MON[dOf(n).getMonth()]} ${dOf(n).getDate()}`;
const andList = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const lower = (s: string) => s.replace(/^./, c => c.toLowerCase());
const clean = (v: string) => v.trim().replace(/\s+/g, ' ');
const daily = (g: string) => /sleep|smok|candy|wake|phone|journal|meditat|steps|takeout|spending|sugar|alcohol|drink|vape/i.test(g);
const CATS: [string, string[]][] = [['Health', ['Sleep by 10pm', 'Hit the gym', 'Not eat candy']], ['Fitness', ['Run 3 miles', 'Walk 10k steps', 'Do 50 crunches']],
  ['Mind', ['Meditate 10 min', 'Read 20 pages', 'Journal']], ['Habits', ['Quit smoking', 'No phone in bed', 'Wake up at 6am']], ['Money', ['Save $20', 'No takeout', 'Track my spending']]];
const WHYS: [RegExp, string[]][] = [
  [/gym|lift|crunch|run|walk|steps|fit|workout|exercise|train/i, ['get ripped', 'feel stronger', 'look better', 'build muscle', 'feel confident', 'fit clothes better', 'get in shape', 'feel good']],
  [/sleep|wake|bed/i, ['wake up rested', 'have more energy', 'think clearer', 'be in a better mood', 'feel good']],
  [/smok|vape|candy|sugar|alcohol|drink/i, ['breathe easier', 'save money', 'live longer', 'feel in control', 'feel good']],
  [/read|meditat|journal|phone|mind/i, ['feel calmer', 'focus better', 'learn more', 'sleep better', 'feel good']],
  [/save|money|takeout|spend|budget|debt/i, ['build my savings', 'get out of debt', 'feel secure', 'stop stressing about money']]];
const MAX: Record<string, number> = { day: 5, week: 7, fortnight: 14, month: 30 }, PERW: Record<string, string> = { day: 'day', week: 'week', fortnight: '2 weeks', month: 'month' };
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- holiday names, kept from onboard.js for the date suggestions
const HOL: [string, number, number][] = [['Christmas Eve', 11, 24], ['Christmas', 11, 25], ['New Year’s Eve', 11, 31], ['New Year’s Day', 0, 1], ['Valentine’s Day', 1, 14], ['Halloween', 9, 31], ['Independence Day', 6, 4]];

export type Ob = { start: number | null; until: number | null; goal: string; neg: boolean; kind: 'times' | 'every' | 'by' | 'on'; days: number[]; by: number | null; on: number[]; names: Record<number, string>;
  times: number; per: string; why: string; pledge: number; grace: number; short: number; tracking: boolean; reminders: boolean; share: boolean };
const NEW: Ob = { start: null, until: null, goal: '', neg: false, kind: 'times', days: [0, 1, 2, 3, 4, 5, 6], by: null, on: [], names: {}, times: 3, per: 'week', why: '', pledge: 20, grace: 7, short: 0, tracking: false, reminders: false, share: false };
const now = () => 0;
const freqT = (o: Ob) => (o.times === 1 && o.per !== 'week' ? (o.per === 'day' ? 'every day' : `every ${PERW[o.per]}`) : `${o.times} ${o.times === 1 ? 'time' : 'times'} per ${PERW[o.per]}`);
const daysTxt = (ds: number[]) => { const k = ds.slice().sort().join(''); return k === '0123456' ? 'every day' : k === '12345' ? 'every weekday' : k === '06' ? 'on weekends' : 'every ' + andList(ds.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => WD[d])); };
const onTxt = (o: Ob) => { const ns = o.on.map(d => o.names[d] || md(d)); return ns.length > 3 ? `on ${ns.length} dates` : 'on ' + andList(ns); };
export const freq = (o: Ob) => (o.kind === 'every' ? daysTxt(o.days) : o.kind === 'by' ? `${o.neg ? 'until' : 'by'} ${md(o.by ?? 0)}` : o.kind === 'on' ? onTxt(o) : freqT(o));

/* ---------------- a month calendar (makeCal) ---------------- */
const CHEV = (d: string, op = 1) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8DB8FF" stroke-opacity="${op}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
function Cal({ min, isSel, pick, view }: { min: number; isSel: (n: number) => boolean; pick: (n: number) => void; view?: number }) {
  const first = (n: number) => { const d = dOf(n); return new Date(d.getFullYear(), d.getMonth(), 1); };
  const [vm, setVm] = useState(() => first(Math.max(view ?? min, min)));
  const y = vm.getFullYear(), m = vm.getMonth(), off = vm.getDay(), dim = new Date(y, m + 1, 0).getDate(), rows = Math.ceil((off + dim) / 7);
  const c0 = first(min), canPrev = vm > c0, canNext = (y - c0.getFullYear()) * 12 + m - c0.getMonth() < 24;
  const cells = Array.from({ length: rows * 7 }, (_, i) => { const dt = new Date(y, m, 1 - off + i), n = absOf(dt), inM = dt.getMonth() === m, ok = inM && n >= min; return { dt, n, inM, ok, sel: ok && isSel(n), today: n === now() }; });
  return <View style={{ marginTop: 22, paddingTop: 14, paddingHorizontal: 12, paddingBottom: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
      <Pressable disabled={!canPrev} onPress={() => { sfx('tok'); setVm(new Date(y, m - 1, 1)); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><SvgXml xml={CHEV('M15 6l-6 6 6 6', canPrev ? 1 : 0.3)} width={20} height={20} /></Pressable>
      <Text style={{ fontFamily: F.xb, fontSize: 18, color: OB.ink }}>{MONTHS[m]} {y}</Text>
      <Pressable disabled={!canNext} onPress={() => { sfx('tok'); setVm(new Date(y, m + 1, 1)); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><SvgXml xml={CHEV('M9 6l6 6-6 6', canNext ? 1 : 0.3)} width={20} height={20} /></Pressable>
    </View>
    <View style={{ flexDirection: 'row', marginBottom: 4 }}>{WD.map(d => <Text key={d} style={{ flex: 1, textAlign: 'center', fontFamily: F.b, fontSize: 12, color: OB.sub }}>{d}</Text>)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 }}>{cells.map((c, i) => <Pressable key={i} disabled={!c.ok} onPress={() => { sfx('tok'); pick(c.n); }} style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      {c.sel ? <LinearGradient colors={['#5E94FA', '#2F6FED']} style={{ position: 'absolute', width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: 'rgba(141,184,255,0.5)' }} /> : null}
      <Text style={{ fontFamily: c.today ? F.xb : F.sb, fontSize: 16, color: c.sel ? '#fff' : !c.ok ? 'rgba(255,255,255,0.28)' : c.today ? OB.acc : '#fff' }}>{c.dt.getDate()}</Text></Pressable>)}</View>
  </View>;
}

/* ---------------- the screens ---------------- */
type Id = 'will' | 'times' | 'every' | 'by' | 'on' | 'short' | 'why' | 'remind' | 'quote' | 'science' | 'pledge' | 'share' | 'cookies';
const KSCR: Record<Ob['kind'], Id> = { times: 'times', every: 'every', by: 'by', on: 'on' };

export default function Flow({ onFinish }: { onFinish: (o: Ob) => void }) {
  const [ob, setOb] = useState<Ob>(NEW);
  const up = (p: Partial<Ob>) => setOb(o => ({ ...o, ...p }));
  const [cur, setCur] = useState<Id>('will');
  const hist = useRef<Id[]>([]);
  const [sys, setSys] = useState<null | { t: string; p: string; b: string[]; r: (i: number) => void }>(null);
  const ask = (t: string, p: string, b: string[]) => new Promise<number>(r => setSys({ t, p, b, r: i => { setSys(null); r(i); } }));
  const go = (id: Id, back = false) => { if (!back) hist.current.push(cur); setCur(id); };
  const backOne = () => { const p = hist.current.pop(); if (p) setCur(p); };
  const props = { ob, up, go, back: backOne, ask };
  const S = { will: Will, times: Times, every: Every, by: By, on: On, short: Short, why: Why, remind: Remind, quote: Quote, science: Science, pledge: Pledge, share: ShareScr, cookies: Cookies }[cur];
  return <View style={{ flex: 1, backgroundColor: OB.bg }}>
    <ObBg />
    <S key={cur} {...props} finish={() => onFinish(ob)} />
    <Mute />
    {sys ? <SysPrompt title={sys.t} body={sys.p} btns={sys.b} onPick={i => { sfx('tok'); sys.r(i); }} /> : null}
  </View>;
}
type P = { ob: Ob; up: (p: Partial<Ob>) => void; go: (id: Id, back?: boolean) => void; back: () => void; ask: (t: string, p: string, b: string[]) => Promise<number>; finish: () => void };
const plainH = (t: string, s?: any): Line[] => [[{ t, s }]];

/* ----- I will... ----- */
function Will({ ob, up, go, back }: P) {
  const L = plainH('I Will...'); const tw = useTypewriter(L, 'will');
  const [v, setV] = useState(ob.goal), [ci, setCi] = useState(0);
  const has = !!clean(v);
  const next = (kind: Ob['kind']) => {
    const g = clean(v); if (!g) return;
    const neg = /^(not|no|never|don'?t|won'?t|quit|stop|avoid|cut)\b/i.test(g), full = g.replace(/^./, c => c.toUpperCase()), changed = full !== ob.goal;
    const p: Partial<Ob> = { goal: full, kind, neg };
    if (changed) Object.assign(p, daily(g) || neg ? { per: 'day', times: 1, days: [0, 1, 2, 3, 4, 5, 6] } : { per: 'week', times: 3, days: [1, 3, 5] });
    up(p); go(KSCR[kind]);
  };
  return <Scr back={back} onTap={tw.finish}>
    <TW line={L[0]} from={0} tw={tw} style={T.h} />
    <Late show={tw.done}>
      <Field value={v} onChange={setV} placeholder="Sleep by 10pm" />
      <Text style={T.hint}>(Don&apos;t worry, you can change it later)</Text>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, height: 32 }}>
          <Pressable onPress={() => { sfx('tok'); setCi((ci + CATS.length - 1) % CATS.length); }} style={{ width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }}><SvgXml xml={CHEV('M15 6l-6 6 6 6').replace('20', '18').replace('20', '18').replace('2.6', '2.8')} width={18} height={18} /></Pressable>
          <Text style={{ fontFamily: F.bl, fontSize: 12.5, letterSpacing: 1.75, color: OB.sub }}>{CATS[ci][0].toUpperCase()}</Text>
          <Pressable onPress={() => { sfx('tok'); setCi((ci + 1) % CATS.length); }} style={{ width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }}><SvgXml xml={CHEV('M9 6l6 6-6 6').replace('2.6', '2.8')} width={18} height={18} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 88, alignContent: 'flex-start' }}>
          {CATS[ci][1].map(t => <Pill key={t} title={t} on={clean(v).toLowerCase() === t.toLowerCase()} onPress={() => setV(t)} />)}
        </View>
      </Card>
    </Late>
    <Late show={tw.done && has} style={{ marginTop: 'auto', paddingTop: 14, gap: 10 }}>
      <Cta title="# times per…" h={54} fs={17} onPress={() => next('times')} />
      <Cta title="Every…" h={54} fs={17} onPress={() => next('every')} />
      <Cta title="By…" h={54} fs={17} onPress={() => next('by')} />
      <Cta title="On…" h={54} fs={17} onPress={() => next('on')} />
    </Late>
  </Scr>;
}
const hasPlan = (o: Ob) => o.kind === 'times' || o.kind === 'every' || (o.kind === 'by' && o.neg);
const Echo = ({ ob, full, go }: { ob: Ob; full?: boolean; go?: (id: Id, b?: boolean) => void }) => full
  ? <Text style={T.echo}>I will <Text style={T.link} onPress={() => go?.('will', true)}>{`${lower(ob.goal)} ${freq(ob)}`}</Text>...</Text>
  : <Text style={T.echo}>I will <Text style={{ fontFamily: F.bl, color: OB.ink }}>{lower(ob.goal)}</Text></Text>;

/* ----- [3] times per... ----- */
function Times({ ob, up, go, back }: P) {
  const tw = useTypewriter(plainH(ob.times === 1 ? 'Time Per...' : 'Times Per...'), 'times');
  const set = (n: number) => up({ times: Math.max(1, Math.min(MAX[ob.per], n | 0 || 1)) });
  return <Scr back={back} onTap={tw.finish}>
    <Echo ob={ob} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
      <View style={{ height: 62, width: 116, borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, overflow: 'hidden' }}>
        <LinearGradient colors={['#2E5FC0', '#3B36AE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderWidth: 1.5, borderColor: 'rgba(191,219,254,0.32)', borderRadius: 18 }]} />
        <Pressable onPress={() => { sfx('tok'); set(ob.times - 1); }} style={{ width: 30, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.b, fontSize: 22, color: '#fff' }}>−</Text></Pressable>
        <TextInput value={String(ob.times)} keyboardType="number-pad" maxLength={2} onChangeText={t => { const d = t.replace(/\D/g, ''); if (d) set(+d); }}
          style={{ width: 46, height: 60, textAlign: 'center', fontFamily: F.bl, fontSize: 32, color: OB.ink, outlineStyle: 'none' } as any} />
        <Pressable onPress={() => { sfx('tok'); set(ob.times + 1); }} style={{ width: 30, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.b, fontSize: 22, color: '#fff' }}>+</Text></Pressable>
      </View>
      <TW line={plainH(ob.times === 1 ? 'Time Per...' : 'Times Per...')[0]} from={0} tw={tw} style={[T.h, { fontSize: 31, lineHeight: 33.48, letterSpacing: -1.085 }]} />
    </View>
    <Late show={tw.done} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 26 }}>
      {(['day', 'week', 'fortnight', 'month'] as const).map(p => <Pill key={p} title={{ day: 'Day', week: 'Week', fortnight: '2 Weeks', month: 'Month' }[p]} on={ob.per === p} h={68} fs={21} w={153}
        onPress={() => up({ per: p, times: Math.max(1, Math.min(MAX[p], ob.times)) })} />)}
    </Late>
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18 }}><Cta title="Continue" onPress={() => go(hasPlan(ob) ? 'short' : 'why')} /></Late>
  </Scr>;
}

/* ----- Every... ----- */
function Every({ ob, up, go, back }: P) {
  const tw = useTypewriter(plainH('Every...'), 'every');
  const [sel, setSel] = useState<string[]>([]);
  const days = sel.filter(v => /^\d$/.test(v)).map(Number);
  const pick = (v: string) => {
    if (/^\d$/.test(v)) { const s = sel.filter(x => /^\d$/.test(x)); const n = s.includes(v) ? s.filter(x => x !== v) : s.concat(v); setSel(n); up({ kind: 'every', days: n.length ? n.map(Number).sort() : ob.days }); return; }
    setSel([v]); let o: Partial<Ob>;
    if (v === 'week' || v === 'fortnight' || v === 'month') o = { kind: 'times', per: v, times: 1 };
    else if (v === 'year') o = { kind: 'on', on: [0, 365, 730], names: {} };
    else o = { kind: 'every', days: [0, 1, 2, 3, 4, 5, 6] };
    up(o); setTimeout(() => go(o.kind === 'on' ? 'why' : 'short'), 320);
  };
  const B: [string, string][] = [['day', 'Day'], ['week', 'Week'], ['fortnight', '2 Weeks'], ['month', 'Month'], ['year', 'Year'], ['1', 'Monday'], ['2', 'Tuesday'], ['3', 'Wednesday'], ['4', 'Thursday'], ['5', 'Friday'], ['6', 'Saturday'], ['0', 'Sunday']];
  return <Scr back={back} onTap={tw.finish}>
    <View style={{ height: 22 }} />
    <TW line={plainH('Every...')[0]} from={0} tw={tw} style={T.h} />
    <Late show={tw.done} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 22 }}>
      {B.map(([v, t]) => <Pill key={v} title={t} on={sel.includes(v)} h={62} fs={19} w={153} onPress={() => pick(v)} />)}
    </Late>
    {days.length ? <Text style={[T.hint, { textAlign: 'center', marginTop: 14 }]}>Tap more days to add them.</Text> : null}
    {days.length ? <View style={{ marginTop: 'auto', paddingTop: 18 }}><Cta title="Continue" onPress={() => go('short')} /></View> : null}
  </Scr>;
}

/* ----- By... ----- */
function By({ ob, up, go, back }: P) {
  const tw = useTypewriter(plainH('By...'), 'by');
  const pickedDef = useMemo(() => { const dt = dOf(0); let eom = absOf(new Date(dt.getFullYear(), dt.getMonth() + 1, 0)); if (eom < 3) eom = absOf(new Date(dt.getFullYear(), dt.getMonth() + 2, 0)); return eom; }, []);
  useEffect(() => { if (ob.by == null || ob.by <= 0) up({ by: pickedDef }); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, as screens.by.__enter
  return <Scr back={back} onTap={tw.finish}>
    <View style={{ height: 22 }} />
    {!ob.neg ? <TW line={plainH('By...')[0]} from={0} tw={tw} style={T.h} /> : null}
    <Late show={tw.done}><Cal min={1} view={ob.by ?? pickedDef} isSel={n => n === ob.by} pick={n => { up({ by: n }); setTimeout(() => go(hasPlan({ ...ob, by: n }) ? 'short' : 'why'), 320); }} /></Late>
  </Scr>;
}

/* ----- On... ----- */
function On({ ob, up, go, back }: P) {
  const tw = useTypewriter(plainH('On...'), 'on');
  const toggle = (n: number) => up(ob.on.includes(n) ? { on: ob.on.filter(x => x !== n) } : { on: ob.on.concat(n).sort((a, b) => a - b) });
  return <Scr back={back} onTap={tw.finish}>
    <View style={{ height: 22 }} />
    <TW line={plainH('On...')[0]} from={0} tw={tw} style={T.h} />
    <Late show={tw.done}><Cal min={0} view={ob.on[0] ?? 0} isSel={n => ob.on.includes(n)} pick={toggle} /></Late>
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18 }}><Cta title="Continue" dim={!ob.on.length} onPress={() => go('why')} /></Late>
  </Scr>;
}

/* ----- Starting… / Ending… (the plan page) ----- */
function Short({ ob, up, go, back }: P) {
  const [ph, setPh] = useState<'start' | 'until'>('start'), [a, setA] = useState<{ start?: boolean; until?: boolean }>({}), [pickC, setPickC] = useState<null | 'start' | 'until'>(null);
  const startDay = ob.start == null ? 0 : ob.start;
  const everyDay = (ob.kind === 'times' && ob.per === 'day') || (ob.kind === 'every' && ob.days.length === 7);
  const answered = !!a.start && !!a.until && ph === 'until' && !pickC;
  const ln1 = (() => {
    const now0 = ob.start == null, s = startDay;
    if (everyDay) return now0 ? [['Your first check-in is ', 0], ['today', 1], [', then every day after.', 0]] : [['Then ', 0], ['every day', 1], [' after that.', 0]];
    const fb = s + (7 - dOf(s).getDay()) % 7;
    if (ob.kind === 'every') {
      const rest: number[] = []; for (let d = s; d <= fb; d++) if (ob.days.includes(dOf(d).getDay())) rest.push(d);
      const names = (x: number[]) => andList(x.map(d => WD[dOf(d).getDay()])), wk = now0 ? 'this' : 'that';
      let nx = fb + 1; while (!ob.days.includes(dOf(nx).getDay())) nx++;
      return !rest.length ? [[`None of your days are left ${wk} week. Your first one is `, 0], [`${WD[dOf(nx).getDay()]}, ${md(nx)}`, 1], ['.', 0]]
        : rest.length === ob.days.length ? [[`You can still do ${ob.days.length === 1 ? 'it' : 'all of them'} ${wk} week: `, 0], [names(rest), 1], ['.', 0]]
        : [['You can only do ', 0], [names(rest), 1], [` ${wk} week.`, 0]];
    }
    const fl = fb - s + 1; return [[`${fl} day${fl === 1 ? '' : 's'}`, 1], [` left in ${now0 ? 'this' : 'that'} week.`, 0]];
  })() as [string, number][];
  const pick = (w: 'start' | 'until', v: string) => {
    setA(x => ({ ...x, [w]: true }));
    if (w === 'start') { if (v === 'now') { up({ start: null }); setPickC(null); setTimeout(() => setPh('until'), 140); } else setPickC('start'); }
    else if (v === 'end') { up({ until: null }); setPickC(null); } else setPickC('until');
  };
  const PB = ({ w, v, t, on }: { w: 'start' | 'until'; v: string; t: string; on: boolean }) => <Pill title={t} on={on} h={56} fs={17} w={154} onPress={() => pick(w, v)} />;
  return <Scr back={() => { if (ph === 'until') { setPh('start'); setPickC(null); } else back(); }} onTap={() => { if (ph === 'start' && a.start && !pickC) setPh('until'); }}>
    <View style={{ height: 22 }} />
    <Echo ob={ob} full go={undefined} />
    <View style={{ marginTop: 14 }}>
      <Text style={[T.h, { fontSize: 30, lineHeight: 34.5, letterSpacing: -0.6, marginBottom: 10, marginHorizontal: 2 }]}>Starting…</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PB w="start" v="now" t="Now" on={!!a.start && ob.start == null} />
        <PB w="start" v="date" t={ob.start == null ? 'On date' : `${WD[dOf(ob.start).getDay()]}, ${md(ob.start)}`} on={!!a.start && ob.start != null} />
      </View>
      {ph === 'until' ? <View style={{ marginTop: 22 }}>
        <Text style={[T.h, { fontSize: 30, lineHeight: 34.5, letterSpacing: -0.6, marginBottom: 10, marginHorizontal: 2 }]}>Ending…</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <PB w="until" v="end" t="When I end it" on={!!a.until && ob.until == null} />
          <PB w="until" v="date" t={ob.until == null ? 'Date' : `${WD[dOf(ob.until).getDay()]}, ${md(ob.until)}`} on={!!a.until && ob.until != null} />
        </View></View> : null}
      {pickC ? <Cal min={pickC === 'start' ? 1 : startDay + 1} view={pickC === 'start' ? 1 : startDay + 7} isSel={n => (pickC === 'start' ? n === ob.start : n === ob.until)}
        pick={n => { if (pickC === 'start') { up({ start: n }); setPickC(null); setTimeout(() => setPh('until'), 360); } else { up({ until: n }); setPickC(null); } }} /> : null}
      {answered ? <Late show style={{ paddingTop: 4, marginTop: 18 }}>
        <Text style={{ fontFamily: F.b, fontSize: 18, lineHeight: 21.6, letterSpacing: -0.36, color: OB.ln, opacity: 0.45, marginBottom: 10 }}>
          {ob.start == null ? <>Today is <Text style={{ fontFamily: F.bl, color: OB.ink }}>{WDL[dOf(startDay).getDay()]}</Text>.</> : <>You start <Text style={{ fontFamily: F.bl, color: OB.ink }}>{WD[dOf(startDay).getDay()]}, {md(startDay)}</Text>.</>}</Text>
        <Text style={{ fontFamily: F.b, fontSize: 26, lineHeight: 31.2, letterSpacing: -0.52, color: OB.ln }}>{ln1.map(([t, b], i) => <Text key={i} style={b ? { fontFamily: F.bl, color: OB.ink } : undefined}>{t}</Text>)}</Text>
      </Late> : null}
    </View>
    <View style={{ marginTop: 'auto', paddingTop: 18 }}><Cta title="Continue" dim={!answered} onPress={() => go('why')} /></View>
  </Scr>;
}

/* ----- in order to ----- */
function Why({ ob, up, go, back }: P) {
  const tw = useTypewriter(plainH('In Order To'), 'why');
  const [v, setV] = useState(ob.why);
  const list = (WHYS.find(([re]) => re.test(ob.goal)) || [0, ['become healthier', 'feel good', 'feel confident', 'be proud of myself', 'have more energy']])[1] as string[];
  const next = () => { const w = clean(v); if (!w) return; up({ why: lower(w) }); go(hist(ob) ? 'quote' : 'remind'); };
  return <Scr back={back} onTap={tw.finish}>
    <Echo ob={ob} full />
    <TW line={plainH('In Order To')[0]} from={0} tw={tw} style={T.h} />
    <Late show={tw.done}>
      <Field value={v} onChange={setV} placeholder="Become healthier" maxLength={40} onSubmit={next} />
      <Text style={T.lbl}>Suggestions</Text>
      <Card style={{ marginTop: 8 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 88 }}>
        {list.map(t => <Pill key={t} title={t} on={clean(v).toLowerCase() === t} onPress={() => setV(t)} />)}</View></Card>
    </Late>
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18 }}><Cta title="Continue" dim={!clean(v)} onPress={next} /></Late>
  </Scr>;
}
const hist = (_: Ob) => false;

/* ----- reminders ----- */
function Remind({ go, ask }: P) {
  const L: Line[] = [[{ t: 'I Will' }], [{ t: 'Remind You!' }], [{ t: 'Allow me to help you stay consistent.' }]];
  const tw = useTypewriter(L, 'remind');
  const allow = async () => {
    const i = await ask('“Leverage” Would Like to Send You Notifications', 'Notifications may include alerts, sounds and icon badges. These can be configured in Settings.', ['Don’t Allow', 'Allow']);
    if (i === 1) try { await Notifications.requestPermissionsAsync(); } catch {}
    go('quote');
  };
  useEffect(() => { const k = setTimeout(() => sfx('bellring'), 160); return () => clearTimeout(k); }, []);
  return <Scr center onTap={tw.finish}>
    <View style={{ height: 200, width: '100%', alignItems: 'center', justifyContent: 'center' }}><StarArms /></View>
    <TW line={L[0]} from={0} tw={tw} style={T.big} /><TW line={L[1]} from={tw.offsets[1]} tw={tw} style={T.big} />
    <TW line={L[2]} from={tw.offsets[2]} tw={tw} style={[T.p, { marginTop: 14 }]} />
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18, width: '100%', gap: 12 }}>
      <Cta title="Turn on notifications" onPress={allow} /><TextBtn title="Maybe later" onPress={() => go('quote')} />
    </Late>
  </Scr>;
}
function StarArms() {   // the 3D star with its waving arm and ringing bell (.art-star.with-arms)
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 700, useNativeDriver: true })])); a.start(); return () => a.stop(); }, [v]);
  return <View style={{ width: 170, height: 170 }}>
    <Art3D kind="star" />
    <SvgXml xml={ART.armR} width={170} height={170} style={StyleSheet.absoluteFill} />
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '46px 96px', transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '8deg'] }) }] } as any]}>
      <SvgXml xml={ART.armL} width={170} height={170} /></Animated.View>
  </View>;
}

/* ----- your commitment, in one sentence ----- */
function Quote({ ob, go, back }: P) {
  const k = { t: '' };
  const L: Line[] = [[{ t: '“I will ' }, { t: lower(ob.goal), s: QL, link: () => go('will', true) }, { t: ' ' }, { t: freq(ob), s: QL, link: () => go(KSCR[ob.kind], true) }, { t: ' in order to ' }, { t: ob.why, s: QL, link: () => go('why', true) }, { t: '.”' }]];
  void k;
  const tw = useTypewriter(L, 'quote');
  useEffect(() => { const t = setTimeout(() => sfx('bullseye'), 1000); return () => clearTimeout(t); }, []);
  return <Scr center back={back} onTap={tw.finish}>
    <View style={{ height: 200, width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: -16 }}><Art3D kind="target" /></View>
    <Card style={{ width: '100%', marginTop: 8 }} pad={{ paddingVertical: 24, paddingHorizontal: 22 }}>
      <TW line={L[0]} from={0} tw={tw} style={{ fontFamily: F.sb, fontSize: 22, lineHeight: 33, color: OB.ink, textAlign: 'center' }} />
    </Card>
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18, width: '100%', gap: 12 }}>
      <Cta tall title={'Looks good!\nNow let\'s make sure I win.'} onPress={() => go('science')} /><TextBtn title="Edit" onPress={() => go('will', true)} />
    </Late>
  </Scr>;
}
const QL = { fontFamily: F.xb, color: OB.acc, textDecorationLine: 'underline' };

/* ----- We'll use LEVERAGE + the science card ----- */
const CAPS = ['We work harder to avoid a loss than to chase a gain.', 'Losing $20 feels about twice as strong as winning $20.', 'So your pledge tips the scale: skipping now costs more than showing up.', 'That’s leverage.'];
function Science({ go, back }: P) {
  const L: Line[] = [[{ t: "We'll use..." }], [{ t: 'LEVERAGE', big: true }], [{ t: "It's simple. When " }, { t: 'pain > pleasure', s: { fontFamily: F.b } }, { t: ', we change our actions.' }]];
  const tw = useTypewriter(L, 'science');
  const [p, setP] = useState(0), [playing, setPlaying] = useState(false);
  const play = () => { if (playing) return; setPlaying(true); const t0 = Date.now(); const id = setInterval(() => { const q = Math.min(1, (Date.now() - t0) / 12000); setP(q); if (q >= 1) { clearInterval(id); setPlaying(false); } }, 50); };
  const teeter = useState(() => new Animated.Value(0))[0];
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(teeter, { toValue: 1, duration: 1700, useNativeDriver: true }), Animated.timing(teeter, { toValue: 0, duration: 1700, useNativeDriver: true })])); a.start(); return () => a.stop(); }, [teeter]);
  return <Scr back={back} onTap={tw.finish}>
    <TW line={L[0]} from={0} tw={tw} style={[T.kick]} />
    <TW line={L[1]} from={tw.offsets[1]} tw={tw} style={[T.mega, { marginTop: 6 }]} />
    <TW line={L[2]} from={tw.offsets[2]} tw={tw} style={[T.p, { marginTop: 6, paddingHorizontal: 9 }]} />
    <Late show={tw.done} style={{ marginTop: 40 }}>
      <Pressable onPress={play}><Card pad={{ height: 230 }} style={{ overflow: 'hidden' }}>
        <Image source={ART.vdScene} style={[StyleSheet.absoluteFill, { borderRadius: 24, width: '100%', height: '100%' }]} />
        <View style={{ position: 'absolute', left: ART.vdSaw[0], top: ART.vdSaw[1], width: ART.vdSaw[2], height: ART.vdSaw[3] }}>
          <Animated.Image source={ART.vdPlank} style={{ position: 'absolute', left: ART.vdPlankBox[0], top: ART.vdPlankBox[1], width: ART.vdPlankBox[2], height: ART.vdPlankBox[3], transform: [{ rotate: teeter.interpolate({ inputRange: [0, 1], outputRange: ['-13deg', '14deg'] }) }] }} />
          <Image source={ART.vdPivot} style={{ position: 'absolute', left: ART.vdPivotBox[0], top: ART.vdPivotBox[1], width: ART.vdPivotBox[2], height: ART.vdPivotBox[3] }} />
        </View>
        {!playing ? <View style={{ position: 'absolute', left: 126, top: 82, width: 66, height: 66, borderRadius: 33, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center' }}>
          <SvgXml xml='<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M8 5.5v13l10.5-6.5z"/></svg>' width={26} height={26} /></View> : null}
        {p > 0 ? <Text style={{ position: 'absolute', left: 16, right: 16, top: 16, textAlign: 'center', fontFamily: F.b, fontSize: 14, color: '#DCE8FF' }}>{CAPS[Math.min(3, Math.floor(p * 4))]}</Text> : null}
        <View style={{ position: 'absolute', left: 14, top: 210, width: 248, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)' }}><View style={{ width: `${p * 100}%`, height: 4, borderRadius: 2, backgroundColor: '#8DB8FF' }} /></View>
        <Text style={{ position: 'absolute', left: 277.5, top: 206, fontFamily: F.b, fontSize: 12, color: 'rgb(220,232,255)' }}>{`0:${String(Math.round(12 * (1 - p))).padStart(2, '0')}`}</Text>
      </Card></Pressable>
    </Late>
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18 }}><Cta title="Continue to my commitment" onPress={() => go('pledge')} /></Late>
  </Scr>;
}

/* ----- I pledge... ----- */
const COINS: (number | 'other')[] = [1, 5, 20, 50, 100, 250, 1000, 'other', 0];
function Pledge({ ob, up, go, back }: P) {
  const tw = useTypewriter(plainH('I Pledge...'), 'pledge');
  const [stage, setStage] = useState(0), [other, setOther] = useState(false), [pop, setPop] = useState(false);
  // the pledge writes itself: the amount slides in, the sentence types, the amounts slide in, each promise types, then the slider
  const PARTS: Line[] = [[{ t: 'to pay each time I miss ' }, { t: 'my goal', s: { textDecorationLine: 'underline' } }, { t: ':' }],
    [{ t: 'NOT', s: BB }, { t: ' a fee' }], [{ t: 'You are ' }, { t: 'NOT', s: BB }, { t: ' paying anything right now' }],
    [{ t: 'HONOR SYSTEM.', s: BB }, { t: ' You’ll only pay if you miss your goal and authorize release of funds at that time.' }],
    [{ t: 'The Leverage app is ' }, { t: '100% FREE.', s: BB }, { t: ' No upsells or forced fees anywhere.' }]];
  const [typed, setTyped] = useState<number[]>(PARTS.map(() => 0));
  const run = useRef(0);
  useEffect(() => {
    if (!tw.done) return; const me = ++run.current;
    (async () => {
      const live = () => me === run.current;
      setStage(1); await wait(520);                                                // the amount
      for (let k = 0; k < PARTS.length; k++) {
        if (k === 1) { setStage(2); await wait(900); }                             // the amounts
        const len = PARTS[k].reduce((n, s) => n + [...s.t].length, 0), chars = PARTS[k].flatMap(s => [...s.t]);
        for (let i = 1; i <= len; i++) { if (!live()) return; setTyped(t => t.map((x, j) => (j === k ? i : x))); if (i % 2 && /\S/.test(chars[i - 1])) sfx('tick'); const ch = chars[i - 1]; await wait(/[.:!?]/.test(ch) ? 160 : ch === ',' ? 110 : 42); }
        await wait(260);
      }
      setStage(3);                                                                  // the slider
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once the heading is typed
  }, [tw.done]);
  const all = () => { run.current++; setStage(3); setTyped(PARTS.map(l => l.reduce((n, s) => n + [...s.t].length, 0))); };
  const set = (v: number, o = false) => { up({ pledge: Math.max(0, Math.min(99999, v | 0)) }); setOther(o); setPop(true); setTimeout(() => setPop(false), 500); };
  return <Scr back={back} onTap={() => { tw.finish(); all(); }}>
    <TW line={plainH('I Pledge...')[0]} from={0} tw={tw} style={T.h} />
    <Slide show={stage >= 1}><View style={{ marginTop: 14, height: 72, paddingHorizontal: 18, borderRadius: 20, backgroundColor: OB.field, borderWidth: 1, borderColor: OB.fieldb, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Text style={{ fontFamily: F.bl, fontSize: 40, letterSpacing: -1.2, color: OB.acc }}>$</Text>
      <TextInput value={String(ob.pledge)} onChangeText={t => set(+t.replace(/\D/g, '') || 0, other)} keyboardType="number-pad" maxLength={5}
        style={{ flex: 1, fontFamily: F.bl, fontSize: 40, letterSpacing: -1.2, color: OB.ink, transform: [{ scale: pop ? 1.08 : 1 }], outlineStyle: 'none' } as any} /></View></Slide>
    <Typed line={PARTS[0]} n={typed[0]} style={[T.p, { textAlign: 'left', marginTop: 8 }]} />
    <Slide show={stage >= 2}>
      <Text style={{ fontFamily: F.b, fontSize: 14, color: OB.acc, textDecorationLine: 'underline', marginTop: 2, marginBottom: 14 }}>How much should I pledge?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{COINS.map(c => <Pill key={String(c)} title={c === 'other' ? '$__' : '$' + c} h={50} fs={18} w={99.3}
        on={c === 'other' ? other : !other && c === ob.pledge} sound="coin" onPress={() => (c === 'other' ? set(ob.pledge, true) : set(c))} />)}</View>
    </Slide>
    <View style={{ marginTop: 18, marginBottom: 20, paddingLeft: 20, gap: 7 }}>{PARTS.slice(1).map((l, i) => typed[i + 1] ? <View key={i} style={{ flexDirection: 'row' }}>
      <Text style={{ position: 'absolute', left: -14, fontFamily: F.r, fontSize: 14.5, lineHeight: 21, color: OB.sub }}>•</Text>
      <Typed line={l} n={typed[i + 1]} style={{ fontFamily: F.r, fontSize: 14.5, lineHeight: 21.025, color: OB.sub }} /></View> : null)}</View>
    <Slide show={stage >= 3} style={{ marginTop: 'auto' }}><SlideToAgree onDone={() => go('share')} /></Slide>
  </Scr>;
}
const BB = { fontFamily: F.xb, color: OB.ink };
function Typed({ line, n, style }: { line: Line; n: number; style: any }) {
  let i = 0; return <Text style={style}>{line.map((s, k) => <Text key={k} style={s.s}>{[...s.t].map((c, j) => <Text key={j} style={i++ < n ? undefined : { color: 'transparent' }}>{c}</Text>)}</Text>)}</Text>;
}
function Slide({ show, children, style }: { show: boolean; children: React.ReactNode; style?: any }) {   // pzSlide .55s ease
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { if (show) Animated.timing(v, { toValue: 1, duration: 550, easing: EASE, useNativeDriver: true }).start(); }, [show, v]);
  return <Animated.View pointerEvents={show ? 'auto' : 'none'} style={[style, { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] }]}>{children}</Animated.View>;
}
function SlideToAgree({ onDone }: { onDone: () => void }) {
  const W = 318, K = 50, PAD = 9, MAXX = W - K - 2 * PAD;
  const x = useState(() => new Animated.Value(0))[0], [ok, setOk] = useState(false), done = useRef(false);
  const end = (dx: number) => { if (done.current) return; if (dx > MAXX * 0.82) { done.current = true; Animated.timing(x, { toValue: MAXX, duration: 120, useNativeDriver: false }).start(); setOk(true); sfx('stamp'); buzz.ok(); setTimeout(onDone, 700); } else Animated.timing(x, { toValue: 0, duration: 400, easing: SPRING, useNativeDriver: false }).start(); };
  const pr = useRef(PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { if (!done.current) x.setValue(Math.max(0, Math.min(MAXX, g.dx))); }, onPanResponderRelease: (_, g) => end(g.dx), onPanResponderTerminate: (_, g) => end(g.dx) })).current;
  return <View style={{ height: 70, borderRadius: 22, overflow: 'hidden', backgroundColor: ok ? '#2F6FED' : 'rgba(47,111,237,0.2)', borderWidth: 1.5, borderColor: 'rgba(141,184,255,0.32)' }}>
    {ok ? <LinearGradient colors={['#5E94FA', '#2F6FED']} style={StyleSheet.absoluteFill} /> : null}
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: Animated.add(x, K + 2 * PAD) }}><LinearGradient colors={['rgba(47,111,237,0.35)', 'rgba(94,148,250,0.6)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingLeft: ok ? 0 : 40 }]}><Text style={{ fontFamily: F.xb, fontSize: 16.5, color: ok ? '#fff' : OB.acc }} selectable={false}>{ok ? 'Agreed' : 'Slide to Agree'}</Text></View>
    {!ok ? <Animated.View {...pr.panHandlers} style={{ position: 'absolute', left: PAD, top: 8.5, width: K, height: K, borderRadius: 15, overflow: 'hidden', transform: [{ translateX: x }] }}>
      <LinearGradient colors={['#5E94FA', '#2F6FED']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: 'rgb(27,67,168)' }}>
        <SvgXml xml='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' width={22} height={22} /></LinearGradient></Animated.View> : null}
  </View>;
}

/* ----- Share your commitment ----- */
function ShareScr({ ob, up, go }: P) {
  const L: Line[] = [[{ t: 'Share Your' }], [{ t: 'Commitment' }], [{ t: 'Sharing is fun and you will be more likely to keep your commitment.' }]];
  const tw = useTypewriter(L, 'share');
  useEffect(() => { const k = setTimeout(() => sfx('swoosh'), 160); return () => clearTimeout(k); }, []);
  const share = async () => { up({ share: true }); try { await Share.share({ message: `I will ${lower(ob.goal)} ${freq(ob)} in order to ${ob.why}. I put $${ob.pledge} on it with Leverage.` }); } catch {} go('cookies'); };
  return <Scr center onTap={tw.finish}>
    <View style={{ height: 200, width: '100%', alignItems: 'center', justifyContent: 'center' }}><Pressable onPress={share}><SvgXml xml={ART.ios} width={160} height={170} /></Pressable></View>
    <TW line={L[0]} from={0} tw={tw} style={T.big} /><TW line={L[1]} from={tw.offsets[1]} tw={tw} style={T.big} />
    <TW line={L[2]} from={tw.offsets[2]} tw={tw} style={[T.p, { marginTop: 14 }]} />
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18, width: '100%', gap: 12 }}>
      <Cta title="Share" sound="swoosh" onPress={share} /><TextBtn title="Skip" onPress={() => go('cookies')} />
    </Late>
  </Scr>;
}

/* ----- Yum... Cookies! ----- */
function Cookies({ up, ask, finish }: P) {
  const L: Line[] = [[{ t: 'Yum...' }], [{ t: 'Cookies!' }], [{ t: 'Allowing "Tracking" lets us use data to...' }]];
  const tw = useTypewriter(L, 'cookies');
  useEffect(() => { const k = setTimeout(() => sfx('crunch'), 160); return () => clearTimeout(k); }, []);
  const [toast, setToast] = useState('');
  const next = async () => {
    const i = await ask('Allow “Leverage” to track your activity across other companies’ apps and websites?', 'Your data will be used to suggest commitments that fit you and to improve the app.', ['Ask App Not to Track', 'Allow']);
    up({ tracking: i === 1 }); finish();
  };
  return <Scr center onTap={tw.finish}>
    <View style={{ height: 128, width: '100%', alignItems: 'center', justifyContent: 'center' }}><View style={{ marginTop: -42 }}><Art3D kind="cookie" /></View></View>
    <TW line={L[0]} from={0} tw={tw} style={T.big} /><TW line={L[1]} from={tw.offsets[1]} tw={tw} style={T.big} />
    <TW line={L[2]} from={tw.offsets[2]} tw={tw} style={[T.p, { marginTop: 14 }]} />
    <Late show={tw.done} style={{ width: '100%', marginTop: 22 }}><Card pad={{ paddingHorizontal: 16, paddingVertical: 4 }}>
      {[['Suggest commitments that fit you best', ART.icoBulb], ['Improve the app for you with anonymized bug reports and analytics', ART.icoChart]].map(([t, ico], i) =>
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: OB.fieldb }}>
          <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: OB.chip, alignItems: 'center', justifyContent: 'center' }}><SvgXml xml={ico as string} width={22} height={22} /></View>
          <Text style={{ flex: 1, fontFamily: F.b, fontSize: 15, lineHeight: 20.25, color: OB.ink, textAlign: 'left' }}>{t as string}</Text></View>)}
    </Card></Late>
    <Late show={tw.done} style={{ marginTop: 'auto', paddingTop: 18, width: '100%', gap: 12 }}>
      <Cta title="Continue" onPress={next} /><TextBtn title="Privacy Policy" onPress={() => { setToast('We never sell your data. Analytics are anonymized.'); setTimeout(() => setToast(''), 2600); }} />
    </Late>
    {toast ? <View style={{ position: 'absolute', left: 24, right: 24, bottom: 120, padding: 14, borderRadius: 16, backgroundColor: 'rgba(36,42,60,0.94)' }}><Text style={{ fontFamily: F.sb, color: '#fff', textAlign: 'center' }}>{toast}</Text></View> : null}
  </Scr>;
}
