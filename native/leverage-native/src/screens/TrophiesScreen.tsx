// Trophy cabinet and stats. Tap a trophy to see what it was for, the dates and what you did.
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, F, R } from '../theme';
import { Btn, Card, H1, H2, P } from '../components/ui';
import { Cup } from './FinishSheet';
import { useStore, standing } from '../state/store';
import { Trophy, dateOf, md } from '../logic/model';
import { NAMES } from '../three/names';
import { sfx } from '../audio/sfx';

export default function TrophiesScreen() {
  const { s } = useStore();
  const [open, setOpen] = useState<Trophy | null>(null);
  const st0 = standing(s);
  const checks = s.commitments.reduce((n, c) => n + Object.keys(c.answers).length, 0);
  const D = (n: number) => md(dateOf(s.epoch, n));
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 120 }}>
      <H1>Trophies & Stats</H1>
      <View style={st.stats}>
        {[['Streak', st0.streak], ['Days of use', st0.days], ['Commitments', st0.commits], ['Check-ins', checks]].map(([k, v]) =>
          <View key={k as string} style={st.stat}><Text style={st.sv}>{v}</Text><Text style={st.sk}>{k}</Text></View>)}
      </View>
      <Card>
        <H2>Cabinet</H2>
        {!s.trophies.length && <P style={{ marginTop: 8 }}>Finish a commitment to earn your first trophy.</P>}
        <View style={st.shelf}>{s.trophies.map((t, i) =>
          <Pressable key={i} style={st.slot} onPress={() => { sfx('folderOpen', .6); setOpen(t); }}>
            <Cup color={C.gold} size={.55} /><Text style={st.tn} numberOfLines={2}>{t.goal}</Text></Pressable>)}</View>
      </Card>
      <Modal transparent visible={!!open} animationType="slide" onRequestClose={() => setOpen(null)}>
        <View style={st.dim}><Card style={{ gap: 6 }}>
          {open && <>
            <View style={{ alignItems: 'center', marginBottom: 6 }}><Cup color={C.gold} size={.8} /></View>
            <H2 style={{ textAlign: 'center' }}>{open.goal}</H2>
            {!!open.why && <P style={{ textAlign: 'center' }}>Because {open.why}</P>}
            {[['Started', D(open.start)], ['Finished', D(open.end)], ['Success', `${open.pct}%`], ['Check-ins', `${open.yes} yes · ${open.no} missed`],
              ['Best streak', `${open.best} days`], ['Took', `${open.days} days`], ['Pledge', open.pledge ? `$${open.pledge} per miss` : 'Free'],
              ['Grew', `${NAMES[open.plant] || open.plant} · ${open.stage}`]].map(([k, v]) =>
              <View key={k} style={st.row}><Text style={st.k}>{k}</Text><Text style={st.v}>{v}</Text></View>)}
            <Btn title="Close" kind="ghost" style={{ marginTop: 10 }} onPress={() => setOpen(null)} />
          </>}
        </Card></View>
      </Modal>
    </ScrollView>
  );
}
const st = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexBasis: '47%', flexGrow: 1, backgroundColor: C.card, borderRadius: R.md, padding: 14, borderWidth: 1, borderColor: C.line },
  sv: { color: C.text, fontFamily: F.xb, fontSize: 26 }, sk: { color: C.sub, fontFamily: F.m, fontSize: 13 },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  slot: { width: 92, alignItems: 'center', gap: 6, padding: 8, borderRadius: R.md, backgroundColor: '#0F1A3A' },
  tn: { color: C.sub, fontFamily: F.sb, fontSize: 11, textAlign: 'center' },
  dim: { flex: 1, backgroundColor: 'rgba(3,7,20,.75)', justifyContent: 'flex-end', padding: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  k: { color: C.sub, fontFamily: F.m, fontSize: 14 }, v: { color: C.text, fontFamily: F.sb, fontSize: 14, flexShrink: 1, textAlign: 'right' },
});
