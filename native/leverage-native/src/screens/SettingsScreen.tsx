// Settings: sound, music, volume, the trophy cabinet, plus testing tools (next day, reset).
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, F, R } from '../theme';
import { Btn, Card, H1, H2 } from '../components/ui';
import TrophiesScreen from './TrophiesScreen';
import { useStore } from '../state/store';
import { sfx } from '../audio/sfx';

export default function SettingsScreen() {
  const { s, d } = useStore();
  const [tab, setTab] = useState<'settings' | 'trophies'>('settings');
  useEffect(() => { if (!s.found.settings) d({ t: 'found', k: 'settings' }); }, []);
  const set = (o: Partial<typeof s.settings>) => d({ t: 'settings', s: o });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={st.seg}>
        {(['settings', 'trophies'] as const).map(k => <Pressable key={k} onPress={() => { setTab(k); sfx('tick', .5); }} style={[st.segB, tab === k && st.segOn]}>
          <Text style={[st.segT, tab === k && { color: '#fff' }]}>{k === 'settings' ? 'Settings' : 'Trophies'}</Text></Pressable>)}
      </View>
      {tab === 'trophies' ? <TrophiesScreen /> :
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 120 }}>
          <H1>Settings</H1>
          <Card style={{ gap: 14 }}>
            <H2>Sound</H2>
            <Row label="Sound effects"><Switch value={s.settings.sound} onValueChange={v => { set({ sound: v }); if (v) sfx('soundOn'); }} /></Row>
            <Row label="Music"><Switch value={s.settings.music} onValueChange={v => set({ music: v })} /></Row>
            <Row label={`Volume · ${Math.round(s.settings.volume * 100)}%`}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[.2, .4, .6, .8, 1].map(v => <Pressable key={v} onPress={() => { set({ volume: v }); sfx('volTick', v); }}
                  style={[st.vol, { height: 8 + v * 18, backgroundColor: s.settings.volume >= v ? C.blue : '#1B2A55' }]} />)}
              </View>
            </Row>
          </Card>
          <Card style={{ gap: 12 }}>
            <H2>Testing</H2>
            <Btn title="Skip to next day" kind="ghost" onPress={() => d({ t: 'nextDay' })} />
            <Btn title="Reset everything" kind="red" onPress={() => Alert.alert('Reset everything?', 'This clears all commitments, plants and trophies on this phone.', [
              { text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: () => d({ t: 'reset' }) }])} />
          </Card>
        </ScrollView>}
    </SafeAreaView>
  );
}
const Row = ({ label, children }: { label: string; children: React.ReactNode }) =>
  <View style={st.row}><Text style={st.lab}>{label}</Text>{children}</View>;
const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lab: { color: C.text, fontFamily: F.m, fontSize: 16 },
  vol: { width: 14, borderRadius: 4, alignSelf: 'flex-end' },
  seg: { flexDirection: 'row', margin: 16, marginBottom: 0, backgroundColor: '#0F1A3A', borderRadius: R.pill, padding: 4 },
  segB: { flex: 1, paddingVertical: 9, borderRadius: R.pill, alignItems: 'center' },
  segOn: { backgroundColor: C.blue }, segT: { color: C.dim, fontFamily: F.sb, fontSize: 14 },
});
