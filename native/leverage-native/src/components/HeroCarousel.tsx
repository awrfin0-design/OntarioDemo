// Home's plant: the HTML app's own scene (Hero3D). Your first commitment's seed grows in it; the arrows bring each
// other commitment's plant (and the Honesty Tree) into the same spot, as the HTML carousel does with host._swap().
// Tap the plant for its species' reaction.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Hero3D, { HeroHost } from './Hero3D';
import { getPlants } from '../three/plants';
import { State } from '../state/store';
import { STAGE, careLv, growth } from '../logic/model';
import { NAMES } from '../three/names';
import { sfx, buzz } from '../audio/sfx';
import { C, F } from '../theme';

export default function HeroCarousel({ s }: { s: State }) {
  const host = useRef<HeroHost | null>(null);
  const items = [
    ...s.commitments.map(c => ({ sp: c.plant, lv: careLv(c), goal: c.goal, droop: c.care.droop })),
    ...(s.honesty > 0 || s.dues.length ? [{ sp: 'honesty', lv: s.honesty, goal: '', droop: false }] : []),
  ];
  const [i, setI] = useState(0);
  const cur = items[Math.min(i, items.length - 1)];
  const first = s.commitments[0];

  useEffect(() => {
    const h = host.current; if (!h) return;
    if (i === 0 || !cur) { h._swap?.(null); h._setStage?.(first ? Math.min(5, 1 + careLv(first) / 3) : 1); return; }
    getPlants().then((K: any) => { const gr = cur.sp === 'honesty' ? (cur.lv ? growth(cur.lv + 1) : .05) : growth(cur.lv); const o = K.plant(cur.sp, gr, i + 3); if (cur.sp === 'honesty' && !cur.lv) K.stone(o); h._swap?.(o); });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [i, cur?.sp, cur?.lv]);

  const go = (d: number) => { if (items.length < 2) return; sfx('swoosh', .6); buzz.tap(); setI((i + d + items.length) % items.length); };
  return (
    <View>
      <Hero3D kind="sprout-blue" level={1} style={{ height: 300 }} onReady={h => { host.current = h; setI(v => v); }}
        onTap={() => { if (i > 0 && cur) host.current?._react?.(cur.sp); else { host.current?._poke?.(false); sfx('tok', .6); } buzz.tap(); }} />
      {items.length > 1 && <>
        <Pressable style={[st.arr, { left: 10 }]} onPress={() => go(-1)}><Text style={st.arrT}>‹</Text></Pressable>
        <Pressable style={[st.arr, { right: 10 }]} onPress={() => go(1)}><Text style={st.arrT}>›</Text></Pressable>
      </>}
      {cur && <Text style={st.name}>{NAMES[cur.sp] || cur.sp} · {cur.sp === 'honesty' ? (cur.lv ? `Level ${cur.lv}` : 'Grows when you release a pledge') : STAGE(cur.lv)}</Text>}
      {cur?.droop && <Text style={st.thirsty}>A little thirsty</Text>}
      {items.length > 1 && <View style={st.dots}>{items.map((_, k) => <View key={k} style={[st.dot, k === i && st.dotOn]} />)}</View>}
    </View>
  );
}
const st = StyleSheet.create({
  arr: { position: 'absolute', top: 128, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(8,19,45,.55)', alignItems: 'center', justifyContent: 'center' },
  arrT: { color: '#fff', fontSize: 26, fontFamily: F.xb, marginTop: -3 },
  name: { color: C.text, fontFamily: F.sb, fontSize: 15, textAlign: 'center', marginTop: 2 },
  thirsty: { color: C.yellow, fontFamily: F.m, fontSize: 13, textAlign: 'center', marginTop: 2 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.25)' }, dotOn: { backgroundColor: '#fff' },
});
