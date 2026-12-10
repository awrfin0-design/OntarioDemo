// The first run after onboarding, translated from welcome.js (water(), toHome(), submitName(), showSteps(), ack,
// openReward(), claimReward(), spotlight()) with the dark-theme values measured from the prototype at 366×820:
//   1. "Water Your Seed": tap the seed 3 times (can swings in 320ms, pours, drops, +stage); "It sprouted!"
//   2. the sprout flies up into home (1050ms), +30 XP "Seed watered", then the name card rises
//   3. "My name is ___" → Continue: the card fades (.42s), "Hi, Alex", +15 XP "Name added", 2100ms, the steps card
//   4. "Take me to the project folder": the pill turns done, +20 XP "Next steps", 500ms, the reward overlay
//   5. "Unlocked / Project Folder": the gift spins, shakes, the lid pops, the hub rises, rays; "Let's go"
//   6. home with "COMMITMENTS 1" and the commitment card, spotlit: "Open your project folder"
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Hero3D, { HeroHost } from '../components/Hero3D';
import { sfx, buzz } from '../audio/sfx';
import { F } from '../theme';
import { useStore, today } from '../state/store';
import { dateOf, need } from '../logic/model';
import FolderMap, { Eod, LevelUp, NextSteps } from './home/FolderMap';
import { Aurora, BlueBtn, Card3d, CommitCard, CommitHead, Hello, Step, TabBar, XpFly, XpRow, longDate } from './home/parts';

const { width: SW, height: SH } = Dimensions.get('window');
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const SPRING = Easing.bezier(.34, 1.56, .64, 1), EASE = Easing.bezier(.2, .8, .2, 1);
const NAME_MAX = 12;
const cleanName = (v: string) => v.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX).trim().replace(/^./, c => c.toUpperCase());
// where things sit (from the prototype's layout at 366×820)
const MAPTOP = 338;
const SPOUT = { x: SW * .53 + 20, y: 292 }, SEED = { x: SW * .5 - 6, y: 352 };   // where the can pours, and the seed
const STAGE = { top: 169.6, h: SH - 169.6 - 58 }, HERO = { top: 144, h: 262 };

type Phase = 'seed' | 'name' | 'steps' | 'home' | 'map';
type Fly = { k: number; n: number; label: string; from: { x: number; y: number } };

export default function FirstRun({ onDone }: { onDone: (name: string) => void }) {
  const { s, d } = useStore();
  const c = s.commitments[0];
  const host = useRef<HeroHost | null>(null);
  const [phase, setPhase] = useState<Phase>('seed');
  const [taps, setTaps] = useState(0);
  const [title, setTitle] = useState('Water Your Seed');
  const [sub, setSub] = useState('Tap it 3 times to bring your goal to life');
  const busy = useRef(false);
  const [name, setName] = useState('');
  const [hello, setHello] = useState('');
  const [stepsOn, setStepsOn] = useState(false);
  const [acked, setAcked] = useState(false);
  const [reward, setReward] = useState(false);
  const [card, setCard] = useState(false);
  const [flies, setFlies] = useState<Fly[]>([]);
  const [eod, setEod] = useState(false);
  const [ns, setNs] = useState<null | (() => void)>(null);
  const [lvl, setLvl] = useState(false);
  const [garden, setGarden] = useState(false);
  const open = useState(() => new Animated.Value(0))[0];   // the page runs down to the open folder
  const date = longDate(dateOf(s.epoch, today(s)));

  // the seed stage → hero slot morph, the intro text, the name card, the steps card, the head
  const morph = useState(() => new Animated.Value(0))[0];
  const introO = useState(() => new Animated.Value(1))[0];
  const can = useState(() => new Animated.Value(0))[0];
  const nameIn = useState(() => new Animated.Value(0))[0];
  const headIn = useState(() => new Animated.Value(0))[0];
  const stepsIn = useState(() => new Animated.Value(0))[0];
  const cardIn = useState(() => new Animated.Value(0))[0];
  const burst = useState(() => Array.from({ length: 36 }, (_, i) => ({ a: (i / 36) * Math.PI * 2 + Math.random() * .3, r: 50 + Math.random() * 90 })))[0];
  const bv = useState(() => new Animated.Value(0))[0];
  const burstGo = () => { bv.setValue(0); Animated.timing(bv, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); };
  const drops = useState(() => Array.from({ length: 26 }, () => ({ v: new Animated.Value(0), x: Math.random(), d: Math.random() })))[0];

  const award = useCallback((n: number, label: string, from: { x: number; y: number }) => {
    const k = Date.now() + Math.random();
    setFlies(f => [...f, { k, n, label, from }]);
    setTimeout(() => { d({ t: 'xp', n }); sfx('xp'); }, 1150);
  }, [d]);

  /* 1. water the seed */
  const water = async () => {
    if (phase !== 'seed' || taps >= 3 || busy.current) return;
    busy.current = true;
    const k = taps + 1; setTaps(k);
    Animated.timing(can, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    await wait(320);
    sfx('pour'); buzz.tap();
    drops.forEach((dr, i) => { dr.v.setValue(0); Animated.timing(dr.v, { toValue: 1, duration: 360 + dr.d * 160, delay: i * 22, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(); });
    await wait(420);
    host.current?._water?.();
    host.current?._setStage?.(k === 1 ? .33 : k === 2 ? .66 : 1);
    host.current?._poke?.(k === 3);
    if (k < 3) setSub(k === 1 ? 'Nice. Two more.' : 'One more...');
    await wait(380);
    Animated.timing(can, { toValue: 0, duration: 300, useNativeDriver: true }).start();
    busy.current = false;
    if (k < 3) return;
    setTitle('It Sprouted!'); burstGo(); setSub('Your goal is live'); sfx('sprouted'); buzz.ok();
    await wait(1700);
    toHome();
  };

  /* 2. the sprout flies into home */
  const toHome = async () => {
    setPhase('name');
    Animated.timing(introO, { toValue: 0, duration: 400, useNativeDriver: true }).start();
    Animated.timing(morph, { toValue: 1, duration: 1050, easing: Easing.bezier(.6, 0, .2, 1), useNativeDriver: true }).start();
    await wait(1100);
    award(30, 'Seed watered', { x: SW / 2, y: HERO.top + 100 });
    await wait(500);
    Animated.timing(nameIn, { toValue: 1, duration: 700, easing: SPRING, useNativeDriver: true }).start();
  };

  /* 3. your name */
  const submitName = async () => {
    const n = cleanName(name);
    if (!n) return;
    sfx('tok'); setHello(n); d({ t: 'name', name: n });
    Animated.timing(nameIn, { toValue: 2, duration: 420, useNativeDriver: true }).start();
    await wait(420);
    setPhase('steps');
    Animated.timing(headIn, { toValue: 1, duration: 600, easing: EASE, useNativeDriver: true }).start();
    award(15, 'Name added', { x: 95, y: 76 });
    await wait(2100);
    setStepsOn(true); sfx('popin');
    Animated.timing(stepsIn, { toValue: 1, duration: 700, easing: SPRING, useNativeDriver: true }).start();
  };

  /* 4. "Take me to the project folder" */
  const ack = async () => {
    setAcked(true); buzz.ok();
    award(20, 'Next steps', { x: SW / 2 + 20, y: 530 });
    await wait(1250 + 500);
    setReward(true); sfx('gift');
  };

  /* 7. open the folder: the page runs down to it, the card opens onto the map */
  const openFolder = () => {
    sfx('folderOpen'); buzz.tap(); setPhase('map');
    Animated.timing(open, { toValue: 1, duration: 650, easing: EASE, useNativeDriver: true }).start();
  };

  /* 5 → 6. claim the reward: the card is pulled down into the page, the commitment card arrives, spotlit */
  const claim = async () => {
    setReward(false);
    await wait(560);
    setStepsOn(false); setPhase('home'); setCard(true);
    Animated.timing(cardIn, { toValue: 1, duration: 650, easing: EASE, useNativeDriver: true }).start();
  };

  const okName = !!cleanName(name);

  return <View style={{ flex: 1, backgroundColor: '#050B1F' }}>
    <Aurora />
    {/* the seed's own backdrop (.intro: deep blue glow under the soil) fades away with the intro */}
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: introO }]}>
      <LinearGradient colors={['#050B1F', 'rgb(18,40,106)', '#050B1F']} locations={[0, .58, 1]} style={StyleSheet.absoluteFill} />
    </Animated.View>

    {/* home: greeting + XP row (they arrive after the name), the hero, the cards */}
    <View style={{ position: 'absolute', left: 20, right: 20, top: 60 }}>
      {phase !== 'seed' && phase !== 'name' && phase !== 'map' && <Animated.View style={{ opacity: headIn, transform: [{ translateY: headIn.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] }}>
        <Hello name={hello} lv={s.xp.lv} date={date} />
      </Animated.View>}
      {phase !== 'seed' && phase !== 'map' && <View style={{ position: 'absolute', left: 0, right: 0, top: phase === 'name' ? 34 : 63 }}><XpRow lv={s.xp.lv} cur={s.xp.cur} /></View>}
    </View>

    {/* the seed's stage; on the way home it shrinks toward the hero slot while the home plant (the same scene,
        framed closer: zoom .74 as in toHome()) takes over in the slot */}
    {phase === 'seed' || phase === 'name' ? <Animated.View pointerEvents={phase === 'seed' ? 'auto' : 'none'} style={{ position: 'absolute', left: 0, right: 0, top: STAGE.top, height: STAGE.h,
      opacity: morph.interpolate({ inputRange: [0, .7, 1], outputRange: [1, 1, 0] }),
      transform: [{ translateY: morph.interpolate({ inputRange: [0, 1], outputRange: [0, (HERO.top + HERO.h / 2) - (STAGE.top + STAGE.h / 2)] }) },
        { scale: morph.interpolate({ inputRange: [0, 1], outputRange: [1, HERO.h / STAGE.h * 1.35] }) }] }}>
      <Hero3D kind="sprout-blue" level={0} style={{ flex: 1, height: undefined }} onReady={h => { host.current = h; }} onTap={water} />
    </Animated.View> : null}
    {phase !== 'seed' && <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: HERO.top, height: HERO.h, opacity: morph.interpolate({ inputRange: [0, .55, 1], outputRange: [0, 0, 1] }), transform: [{ translateY: open.interpolate({ inputRange: [0, 1], outputRange: [0, 30 - HERO.top] }) }] }}>
      <Hero3D kind="sprout-blue" level={1} zoom={.74} style={{ flex: 1, height: undefined }} onTap={() => {}} />
    </Animated.View>}

    {phase === 'seed' && <>
      {/* the can (.can) */}
      <Animated.View pointerEvents="none" style={[st.can, {
        opacity: can, transform: [
          { translateX: can.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }) }, { translateY: can.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) },
          { rotate: can.interpolate({ inputRange: [0, 1], outputRange: ['18deg', '-32deg'] }) }, { scale: can.interpolate({ inputRange: [0, 1], outputRange: [.5, .62] }) }],
      }]}>
        <View style={st.handle} />
        <LinearGradient colors={['#1B43A8', '#8DB8FF', '#2F6FED', '#DCE8FF', '#1D4ED8']} locations={[0, .3, .55, .74, 1]} start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={st.body}><View style={st.shine} /></LinearGradient>
        <LinearGradient colors={['#8DB8FF', '#1B43A8']} style={st.spout}><LinearGradient colors={['#DCE8FF', '#2F6FED']} start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={st.rose} /></LinearGradient>
      </Animated.View>
      {drops.map((dr, i) => <Animated.View key={i} pointerEvents="none" style={[st.drop, {
        left: SPOUT.x + (dr.x - .5) * 8, top: SPOUT.y,
        opacity: dr.v.interpolate({ inputRange: [0, .08, .8, 1], outputRange: [0, 1, .9, 0] }),
        transform: [{ translateX: dr.v.interpolate({ inputRange: [0, 1], outputRange: [0, SEED.x - SPOUT.x + (dr.x - .5) * 34] }) },
          { translateY: dr.v.interpolate({ inputRange: [0, 1], outputRange: [0, SEED.y - SPOUT.y + dr.d * 14] }) }, { rotate: '-35deg' }],
      }]} />)}
      {burst.map((b, i) => <Animated.View key={'b' + i} pointerEvents="none" style={[st.bdrop, {
        left: SEED.x, top: SEED.y - 20,
        opacity: bv.interpolate({ inputRange: [0, .1, .7, 1], outputRange: [0, 1, .8, 0] }),
        transform: [{ translateX: bv.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(b.a) * b.r] }) },
          { translateY: bv.interpolate({ inputRange: [0, .5, 1], outputRange: [0, Math.sin(b.a) * b.r - 30, Math.sin(b.a) * b.r + 40] }) }],
      }]} />)}
    </>}

    {/* the intro's head and foot */}
    <Animated.View pointerEvents="none" style={[st.introHead, { opacity: introO }]}>
      <LinearGradient colors={['rgb(29,58,134)', 'rgb(38,44,120)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.tag}>
        <Text style={st.tagT}>{(c?.goal || '').toUpperCase()}</Text>
      </LinearGradient>
      <Text style={st.iTitle}>{title}</Text>
      <Text style={st.iSub}>{sub}</Text>
    </Animated.View>
    <Animated.View pointerEvents="none" style={[st.dots, { opacity: introO }]}>
      {[0, 1, 2].map(i => <View key={i} style={[st.dot, i < taps && st.dotOn]} />)}
    </Animated.View>

    {/* 3. the name card */}
    {phase === 'name' && <Animated.View style={[st.nameCard, {
      opacity: nameIn.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }),
      transform: [{ translateY: nameIn.interpolate({ inputRange: [0, 1, 2], outputRange: [40, 0, -10] }) }, { scale: nameIn.interpolate({ inputRange: [0, 1, 2], outputRange: [.94, 1, .97] }) }],
    }]}>
      <Card3d><View style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 16 }}>
        <Text style={st.ncTitle}>Congratulations, You Have a Sprout!</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 14 }}>
          <Text style={st.my}>My name is </Text>
          <TextInput value={name} onChangeText={v => setName(v.slice(0, NAME_MAX))} autoFocus maxLength={NAME_MAX} returnKeyType="done" onSubmitEditing={submitName}
            autoCapitalize="words" autoCorrect={false} selectionColor="#8DB8FF"
            style={[st.my, st.nameIn, { outlineWidth: 0 } as any, { width: Math.max(3, name.length + 1) * 17 + 8 }]} />
        </View>
        {okName && <Rise><BlueBtn title="Continue" onPress={submitName} style={{ marginTop: 14 }} /></Rise>}
      </View></Card3d>
    </Animated.View>}

    {/* 4. next steps */}
    {stepsOn && <Animated.View style={[st.steps, { opacity: stepsIn, transform: [{ translateY: stepsIn.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }]}>
      <Card3d><View style={{ padding: 16, gap: 16 }}>
        <Step n={1} title="Create your first commitment" done />
        <Step n={2} title="Take me to the project folder" done={acked} fresh={acked} onPress={ack} />
      </View></Card3d>
    </Animated.View>}

    {/* 6. home: the commitments section and the card */}
    {card && c && phase === 'home' && <Animated.View style={[st.commits, { opacity: cardIn, transform: [{ translateY: cardIn.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}>
      <CommitHead n={1} />
      <CommitCard goal={c.goal} why={c.why} kind="Every day" stake={'$' + c.pledge} end="No end date" glow onPress={openFolder} />
    </Animated.View>}
    {card && phase === 'home' && <Spot onPress={openFolder} />}
    {phase === 'map' && c && <Animated.View style={{ position: 'absolute', left: 20, right: 20, top: MAPTOP - 38, opacity: open }}>
      <CommitHead n={1} />
      <Card3d>
        <View style={{ paddingTop: 16, paddingLeft: 14, paddingRight: 12, paddingBottom: 12, gap: 5 }}>
          <Text style={st.cT}>{c.goal}</Text><Text style={st.cW}>{c.why}</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}><ChipS t="Every day" /><ChipS t={'$' + c.pledge} /></View>
          <View style={st.cEnd}><Text style={st.cEndT}>No end date</Text></View>
          <Svg width={26} height={26} viewBox="0 0 24 24" style={{ position: 'absolute', right: 12, top: 52 }}><Path d="M6 9l6 6 6-6" stroke="rgb(141,184,255)" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </View>
        <FolderMap w={SW - 42} h={SH - MAPTOP - 148} goal={c.goal} d0={dateOf(s.epoch, today(s))} award={award} origin={{ x: 21, y: MAPTOP + 140 }}
          onLogged={() => setEod(true)} showNs={ack => setNs(() => ack)} />
      </Card3d>
    </Animated.View>}
    {phase === 'map' && <Animated.View style={[st.mini, { opacity: open }]}><View style={{ flex: 1 }}><XpRow lv={s.xp.lv} cur={s.xp.cur} /></View></Animated.View>}
    {garden && <Pressable onPress={() => { sfx('folderOpen'); require('./HomeScreen').openGarden.now = true; onDone(hello); }} style={st.gChip}><Text style={st.gChipT}>Garden</Text><Text style={st.gChipN}>1/27</Text></Pressable>}

    {phase !== 'seed' && <TabBar on="home" go={() => {}} />}

    {ns && <NextSteps onAck={() => { const a = ns; setNs(null); a(); }} />}
    {eod && <Eod onOk={() => { setEod(false); setTimeout(() => setLvl(true), 350); }} />}
    {lvl && <LevelUp lv={s.xp.lv} name="Sprout" mod="+ A new leaf and a taller stem" note={`${need(s.xp.lv)} XP to level ${s.xp.lv + 1}`} onDone={() => { setLvl(false); setGarden(true); sfx('reveal'); }} />}
    {/* 5. the reward */}
    {reward && <Reward goal={c?.goal || ''} onGo={claim} />}

    {flies.map(f => <XpFly key={f.k} n={f.n} label={f.label} from={f.from} to={{ x: 20 + 60, y: phase === 'map' ? 22 : (phase === 'name' ? 94 : 123) + 7 }} onEnd={() => setFlies(x => x.filter(y => y.k !== f.k))} />)}
  </View>;
}

/** .rise: the button slides up into place when it appears. */
function Rise({ children }: { children: React.ReactNode }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 450, easing: SPRING, useNativeDriver: true }).start(); }, [v]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}

/** Everything dims but the commitment card; "Open your project folder" points at it; any tap opens it. */
function Spot({ onPress }: { onPress: () => void }) {
  const v = useState(() => new Animated.Value(0))[0];
  const bob = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 500, delay: 650, useNativeDriver: true }).start();
    Animated.loop(Animated.sequence([Animated.timing(bob, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(bob, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])).start();
  }, [v, bob]);
  const y = 450 - 12, h = 141 + 24;
  return <Pressable onPress={onPress} style={StyleSheet.absoluteFill}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: v }]}>
      <View style={[st.dim, { top: 0, height: y }]} />
      <View style={[st.dim, { top: y + h, bottom: 0 }]} />
      <View style={[st.dim, { top: y, height: h, left: 0, width: 8 }]} />
      <View style={[st.dim, { top: y, height: h, right: 0, width: 8, left: undefined }]} />
      <View style={[st.ring, { top: y, height: h }]} />
      <Animated.View style={[st.tip, { top: y - 58, transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) }] }]}>
        <Text style={st.tipT}>Open your project folder</Text>
        <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M12 4v15M6 13l6 6 6-6" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Animated.View>
    </Animated.View>
  </Pressable>;
}

/** "Unlocked · Project Folder" (.reward): dim + blur, rotating rays, the card springs in; the gift spins, shakes
 *  twice, the lid flies off, the box drops away and the folder hub rises; then the text, the XP pill and "Let's go". */
function Reward({ goal, onGo }: { goal: string; onGo: () => void }) {
  const on = useState(() => new Animated.Value(0))[0], card = useState(() => new Animated.Value(0))[0], rays = useState(() => new Animated.Value(0))[0];
  const spin = useState(() => new Animated.Value(0))[0], shake = useState(() => new Animated.Value(0))[0], lid = useState(() => new Animated.Value(0))[0];
  const gone = useState(() => new Animated.Value(0))[0], hub = useState(() => new Animated.Value(0))[0], txt = useState(() => new Animated.Value(0))[0];
  const turn = useState(() => new Animated.Value(0))[0], pull = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const T = (v: Animated.Value, to: number, duration: number, delay = 0, easing: any = EASE) => Animated.timing(v, { toValue: to, duration, delay, easing, useNativeDriver: true });
    Animated.parallel([
      T(on, 1, 400), T(card, 1, 700, 0, SPRING),
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 6000, easing: Easing.linear, useNativeDriver: true })),
      Animated.sequence([Animated.delay(300), Animated.loop(Animated.sequence([T(shake, 1, 75, 0, Easing.inOut(Easing.quad)), T(shake, -1, 150, 0, Easing.inOut(Easing.quad)), T(shake, 0, 75, 0, Easing.inOut(Easing.quad))]), { iterations: 2 })]),
      T(lid, 1, 550, 850, Easing.bezier(.3, .6, .4, 1)), T(gone, 1, 450, 1050, Easing.in(Easing.quad)),
      T(rays, 1, 1000, 850, Easing.out(Easing.quad)), Animated.loop(Animated.timing(turn, { toValue: 1, duration: 30000, easing: Easing.linear, useNativeDriver: true })),
      T(hub, 1, 800, 1000, SPRING), T(txt, 1, 600, 1150),
    ]).start();
    const id = setTimeout(() => sfx('reveal'), 1000);
    return () => clearTimeout(id);
  }, [on, card, rays, spin, shake, lid, gone, hub, txt, turn]);
  const go = () => { Animated.parallel([Animated.timing(pull, { toValue: 1, duration: 550, easing: Easing.bezier(.55, 0, .75, .4), useNativeDriver: true })]).start(); onGo(); };
  const g = goal.replace(/^(\w)(?![A-Z])/, m => m.toLowerCase());
  const rise = { opacity: txt, transform: [{ translateY: txt.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] };
  return <Animated.View style={[StyleSheet.absoluteFill, st.reward, { opacity: Animated.multiply(on, pull.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })) }]}>
    <Pressable style={StyleSheet.absoluteFill} onPress={go} />
    <Animated.View pointerEvents="none" style={[st.rays, { opacity: rays, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
      <Svg width={760} height={760} viewBox="-380 -380 760 760">
        {Array.from({ length: 21 }, (_, i) => { const a0 = i * 17 * Math.PI / 180, a1 = a0 + 6 * Math.PI / 180, R = 300;
          return <Path key={i} d={`M0 0L${Math.sin(a0) * R} ${-Math.cos(a0) * R}L${Math.sin(a1) * R} ${-Math.cos(a1) * R}Z`} fill="rgba(191,213,255,0.16)" />; })}
      </Svg>
    </Animated.View>
    <Animated.View style={[st.rwCard, {
      opacity: card, transform: [{ perspective: 800 }, { translateY: Animated.add(card.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }), pull.interpolate({ inputRange: [0, 1], outputRange: [0, 460] })) },
        { rotateX: card.interpolate({ inputRange: [0, 1], outputRange: ['30deg', '0deg'] }) }, { scale: Animated.multiply(card.interpolate({ inputRange: [0, 1], outputRange: [.85, 1] }), pull.interpolate({ inputRange: [0, 1], outputRange: [1, .86] })) }],
    }]}>
      <LinearGradient colors={['#FFFFFF', 'rgb(234,241,255)']} style={[StyleSheet.absoluteFill, { borderRadius: 28 }]} />
      <Text style={st.kicker}>UNLOCKED</Text>
      <View style={st.box}>
        {/* the gift: a spinning blue cube with a white ribbon (drawn as its turning front face) */}
        <Animated.View style={{ position: 'absolute', opacity: gone.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ translateY: gone.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }) }, { scale: gone.interpolate({ inputRange: [0, 1], outputRange: [1, .6] }) },
            { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-8deg', '8deg'] }) }] }}>
          <Animated.View style={{ transform: [{ perspective: 500 }, { rotateX: '-20deg' }, { rotateY: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
            <LinearGradient colors={['#5E94FA', '#1D4ED8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.cube}><View style={st.ribbon} /></LinearGradient>
          </Animated.View>
          <Animated.View style={[st.lid, { opacity: lid.interpolate({ inputRange: [0, .8, 1], outputRange: [1, .6, 0] }),
            transform: [{ translateY: lid.interpolate({ inputRange: [0, 1], outputRange: [0, -110] }) }, { rotate: lid.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '40deg'] }) }] }]}>
            <LinearGradient colors={['#8DB8FF', '#2F6FED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: 8 }}><View style={[st.ribbon, { width: 11 }]} /></LinearGradient>
          </Animated.View>
        </Animated.View>
        {/* the folder hub */}
        <Animated.View style={[st.hub, { opacity: hub.interpolate({ inputRange: [0, .3, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: hub.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }, { scale: hub.interpolate({ inputRange: [0, 1], outputRange: [.3, 1] }) }, { rotate: hub.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '0deg'] }) }] }]}>
          <LinearGradient colors={['rgb(42,63,120)', 'rgb(20,34,74)']} start={{ x: .3, y: 0 }} end={{ x: .7, y: 1 }} style={{ flex: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={40} height={40} viewBox="0 0 24 24"><Path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4.2l2 2h8.8A1.5 1.5 0 0 1 21 9.5v8A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z" fill="#8DB8FF" stroke="#DCE8FF" strokeWidth={1.2} strokeLinejoin="round" /></Svg>
          </LinearGradient>
        </Animated.View>
      </View>
      <Animated.Text style={[st.rwH, rise]}>Project Folder</Animated.Text>
      <Animated.Text style={[st.rwP, rise]}>Your whole path for <Text style={{ fontFamily: F.xb }}>{g}</Text>, one day at a time</Animated.Text>
      <Animated.View style={[st.rwXp, rise]}><Text style={{ fontFamily: F.bl, fontSize: 12.5, color: '#1D4ED8' }}>+10 XP</Text></Animated.View>
      <Animated.View style={[{ alignSelf: 'stretch', marginTop: 6 }, rise]}>
        <Pressable onPress={() => { sfx('tok'); buzz.tap(); go(); }} style={st.rwBtn}><Text style={{ color: '#fff', fontFamily: F.xb, fontSize: 16 }}>Let&apos;s go</Text></Pressable>
      </Animated.View>
    </Animated.View>
  </Animated.View>;
}

const ChipS = ({ t }: { t: string }) => <LinearGradient colors={['rgb(29,58,134)', 'rgb(38,44,120)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.chip}><Text style={st.chipT}>{t}</Text></LinearGradient>;
const st = StyleSheet.create({
  cT: { fontFamily: F.xb, fontSize: 17, lineHeight: 20.4, color: 'rgb(234,240,255)' },
  cW: { fontFamily: F.sb, fontStyle: 'italic', fontSize: 13, color: 'rgb(191,213,255)', opacity: .9 },
  chip: { height: 24, borderRadius: 99, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(191,219,254,0.28)' },
  chipT: { fontFamily: F.b, fontSize: 12, color: 'rgb(230,236,255)' },
  cEnd: { alignSelf: 'flex-start', marginTop: 4, height: 23, borderRadius: 999, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: 'rgba(47,111,237,0.28)', borderWidth: 1, borderColor: 'rgba(141,184,255,0.4)' },
  cEndT: { fontFamily: F.xb, fontSize: 12, color: 'rgb(220,232,255)' },
  mini: { position: 'absolute', top: 14, left: 20, right: 20, flexDirection: 'row' },
  gChip: { position: 'absolute', top: 44, left: 20, height: 34, borderRadius: 999, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgb(22,163,74)', borderWidth: 1.5, borderColor: 'rgba(187,247,208,.6)', shadowColor: 'rgb(74,222,128)', shadowOpacity: .7, shadowRadius: 12 },
  gChipT: { color: '#fff', fontFamily: F.xb, fontSize: 14 },
  gChipN: { color: 'rgba(255,255,255,.8)', fontFamily: F.b, fontSize: 12 },
  introHead: { position: 'absolute', top: 74, left: 24, right: 24, alignItems: 'center' },
  tag: { height: 22, borderRadius: 99, paddingHorizontal: 12, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(191,219,254,0.28)' },
  tagT: { fontFamily: F.xb, fontSize: 10.5, letterSpacing: 1.05, color: 'rgb(230,236,255)' },
  iTitle: { marginTop: 12, fontFamily: F.bl, fontSize: 32, lineHeight: 33.6, letterSpacing: -.96, color: 'rgb(234,240,255)', textAlign: 'center' },
  iSub: { marginTop: 8, fontFamily: F.sb, fontSize: 15, minHeight: 20, color: 'rgb(191,213,255)', textAlign: 'center' },
  dots: { position: 'absolute', bottom: 46, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 9 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.16)' },
  dotOn: { backgroundColor: '#fff', shadowColor: '#BFD5FF', shadowOpacity: .9, shadowRadius: 14, transform: [{ scale: 1.15 }] },
  can: { position: 'absolute', left: SW * .53, top: 258, width: 104, height: 80, shadowColor: '#000', shadowOpacity: .5, shadowRadius: 14, shadowOffset: { width: 0, height: 12 } },
  body: { position: 'absolute', left: 30, top: 26, width: 60, height: 46, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  shine: { position: 'absolute', left: 6, right: 6, top: 8, height: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,.4)' },
  handle: { position: 'absolute', left: 52, top: 8, width: 40, height: 34, borderWidth: 6, borderColor: '#2F6FED', borderBottomWidth: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  spout: { position: 'absolute', left: 2, top: 30, width: 44, height: 9, borderRadius: 5, transform: [{ rotate: '-32deg' }] },
  rose: { position: 'absolute', left: -8, top: -5, width: 16, height: 19, borderTopLeftRadius: 5, borderBottomLeftRadius: 5, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  bdrop: { position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(200,225,255,.95)' },
  drop: { position: 'absolute', width: 3, height: 12, borderRadius: 2, backgroundColor: 'rgba(220,234,255,.95)' },
  nameCard: { position: 'absolute', left: 18.7, right: 20, top: 376 },
  ncTitle: { fontFamily: F.bl, fontSize: 21, lineHeight: 25.2, letterSpacing: -.42, color: 'rgb(234,240,255)' },
  my: { fontFamily: F.bl, fontSize: 28, lineHeight: 35, letterSpacing: -.84, color: 'rgb(234,240,255)' },
  nameIn: { color: '#fff', paddingHorizontal: 2, paddingBottom: 2, height: 40, borderBottomWidth: 2, borderStyle: 'dashed', borderBottomColor: 'rgba(141,184,255,0.7)' },
  steps: { position: 'absolute', left: 20, right: 20, top: 406 },
  commits: { position: 'absolute', left: 20, right: 20, top: 410 },
  dim: { position: 'absolute', left: 0, right: 0, backgroundColor: 'rgba(3,8,24,0.74)' },
  ring: { position: 'absolute', left: 8, right: 8, borderRadius: 28, borderWidth: 2, borderColor: 'rgba(141,184,255,0.8)', shadowColor: '#8DB8FF', shadowOpacity: .8, shadowRadius: 14 },
  tip: { position: 'absolute', alignSelf: 'center', left: 0, right: 0, alignItems: 'center', gap: 4 },
  tipT: { fontFamily: F.xb, fontSize: 15, color: '#fff', backgroundColor: 'rgb(47,111,237)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, overflow: 'hidden' },
  reward: { zIndex: 55, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(3,8,24,0.78)' },
  rays: { position: 'absolute', left: SW / 2 - 380, top: SH * .44 - 380, width: 760, height: 760 },
  rwCard: { width: '100%', maxWidth: 320, alignItems: 'center', gap: 8, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 18, borderRadius: 28, shadowColor: '#000', shadowOpacity: .7, shadowRadius: 30, shadowOffset: { width: 0, height: 30 } },
  kicker: { fontFamily: F.bl, fontSize: 11.5, letterSpacing: 1.84, color: '#2F6FED' },
  box: { width: 130, height: 120, alignItems: 'center', justifyContent: 'center' },
  cube: { width: 64, height: 64, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  ribbon: { position: 'absolute', top: 0, bottom: 0, width: 11, alignSelf: 'center', backgroundColor: '#E9F0FF' },
  lid: { position: 'absolute', top: -8, left: -4, width: 72, height: 14, borderRadius: 8, alignItems: 'center' },
  hub: { position: 'absolute', width: 78, height: 78, borderRadius: 22, shadowColor: 'rgb(10,19,48)', shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 0, height: 6 } },
  rwH: { marginTop: 2, fontFamily: F.bl, fontSize: 26, letterSpacing: -.52, color: '#0B1A3F' },
  rwP: { fontFamily: F.r, fontSize: 14, lineHeight: 19.6, color: '#3A5BA8', textAlign: 'center' },
  rwXp: { height: 26, paddingHorizontal: 10, borderRadius: 99, justifyContent: 'center', backgroundColor: '#DCE8FF' },
  rwBtn: { height: 50, borderRadius: 999, backgroundColor: '#1B43A8', alignItems: 'center', justifyContent: 'center', shadowColor: 'rgb(47,111,237)', shadowOpacity: .75, shadowRadius: 12, shadowOffset: { width: 0, height: 16 } },
});
