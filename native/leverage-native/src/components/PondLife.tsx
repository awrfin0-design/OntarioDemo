// Life on the road's pond, from roadfx.js: two koi (an orange one, and a white one with orange patches) gliding
// long slow lines under the water with their bodies, tails and fins swaying; lily pads (rendered in 3D, see
// scripts/bake-pond.js) drifting with the breeze and rocking when you touch the water near them; and a dragonfly now and then.
import React, { useState, useEffect, useImperativeHandle, useMemo, forwardRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { G, Path, Circle, Ellipse } from 'react-native-svg';

const LILY = [0, 1, 2, 3, 4].map(i => [require('../../assets/images/pond/lily-0.png'), require('../../assets/images/pond/lily-1.png'),
  require('../../assets/images/pond/lily-2.png'), require('../../assets/images/pond/lily-3.png'), require('../../assets/images/pond/lily-4.png')][i]);

const AG = Animated.createAnimatedComponent(G);

/** A koi, drawn exactly as the HTML's SVG, with the body, tail and fin keyframes (koiBody / koiTail / koiFin). */
function Koi({ body, spots }: { body: string; spots: React.ReactNode }) {
  const w = useState(() => new Animated.Value(0))[0], f = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = (v: Animated.Value, ms: number) => Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: false })])).start();
    loop(w, 1300); loop(f, 1600);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, []);
  const rot = (v: Animated.Value, a: number, b: number, ox: number, oy: number) =>
    v.interpolate({ inputRange: [0, 1], outputRange: [`rotate(${a} ${ox} ${oy})`, `rotate(${b} ${ox} ${oy})`] });
  return (
    <Svg viewBox="-6 0 52 112" width={30} height={72}>
      <AG transform={rot(w, -5, 5, 20, 14) as any}>
        <AG transform={rot(w, -24, 24, 20, 76) as any}><Path d="M20 74 C12 84 7 97 9 109 C14 101 17 96 20 90 C23 96 26 101 31 109 C33 97 28 84 20 74Z" fill={body} opacity={.85} /></AG>
        <AG transform={rot(f, -22, 14, 11, 37) as any}><Path d="M10 34 C2 37 -2 45 0 50 C5 47 9 43 12 39Z" fill={body} opacity={.7} /></AG>
        <AG transform={rot(f, 14, -22, 29, 37) as any}><Path d="M30 34 C38 37 42 45 40 50 C35 47 31 43 28 39Z" fill={body} opacity={.7} /></AG>
        <Path d="M20 4 C30 6 33 20 32 36 C31 54 26 70 20 80 C14 70 9 54 8 36 C7 20 10 6 20 4Z" fill={body} />
        {spots}
        <Circle cx={15} cy={14} r={1.8} fill="#1a1a1a" /><Circle cx={25} cy={14} r={1.8} fill="#1a1a1a" />
      </AG>
    </Svg>
  );
}
const FISH = [
  <Koi key="o" body="#F2772E" spots={<Path d="M14 30 C20 26 27 30 26 38 C22 42 15 40 14 30Z" fill="#FFD9B0" opacity={.7} />} />,
  <Koi key="w" body="#F4F1EA" spots={<Path d="M12 22 C18 18 27 22 28 30 C22 34 14 32 12 22Z M16 46 C22 42 27 48 24 56 C19 58 15 54 16 46Z" fill="#E8612A" />} />,
];

export type PondLifeRef = { touch: (x: number, y: number) => void };
type Props = { width: number; height: number; avoid: { x: number; y: number; big?: boolean }[]; centerY: number };

/** A small seeded random, so the pads land in the same places every time. */
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export default forwardRef<PondLifeRef, Props>(function PondLife({ width: W, height: H, avoid, centerY }, ref) {
  // lily pads: placed like roadfx.js place(): down the pond, clear of the road and of each other
  const pads = useMemo(() => {
    const rnd = seeded(11); const out: { x: number; y: number; s: number; v: number; r: number; ph: number; sp: number }[] = [];
    const road: { x: number; y: number; big?: boolean }[] = [];
    avoid.forEach((p, k) => { road.push(p); const q = avoid[k + 1]; if (q) for (let t = .2; t < 1; t += .2) road.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }); });
    const clear = (x: number, y: number, r: number) => road.every(p => Math.hypot(p.x - x, p.y - y) > r + (p.big ? 120 : 58));
    for (let y = -260; y < H + 260; y += 200 + rnd() * 110) {
      const sz = 54 + rnd() * 26;
      for (let tries = 0; tries < 8; tries++) {
        const x = W * (.05 + rnd() * .9), yy = y + (rnd() - .5) * 30;
        if (!clear(x, yy, sz / 2) || out.some(p => Math.hypot(p.x - x, p.y - yy) < (p.s + sz) / 2 + 14)) continue;
        out.push({ x, y: yy, s: sz, v: out.length % LILY.length, r: rnd() * 360, ph: out.length * 1.9, sp: .7 + (out.length * .37 % 1) * .6 }); break;
      }
    }
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [W, H, avoid.length]);

  // the breeze moves them (same formula as the HTML tick)
  const drift = useState(() => pads.map(() => new Animated.ValueXY({ x: 0, y: 0 })))[0];
  const turn = useState(() => pads.map(() => new Animated.Value(0)))[0];
  const rock = useState(() => pads.map(() => new Animated.Value(0)))[0];
  useEffect(() => {
    let last = Date.now(), dist = 0, raf = 0;
    const tick = () => {
      const now = Date.now(), dt = Math.min(.25, (now - last) / 1000), t = now / 1000; last = now;
      const gust = .55 + .3 * Math.sin(t * .21) + .15 * Math.sin(t * .53 + 1.7); dist += dt * 15 * gust;
      const WW = W + 120;
      pads.forEach((o, i) => {
        if (!drift[i]) return;
        const run = dist * o.sp, x = ((o.x + 60 + run) % WW + WW) % WW - 60 - o.x, y = -x * .2 + Math.sin(t * .4 + o.ph) * 6 + Math.sin(t * .13 + o.ph) * 10;
        drift[i].setValue({ x, y }); turn[i].setValue(Math.sin(t * .17 + o.ph) * 18 + run * .05);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [pads]);

  // koi: long slow lines up or down the pond through what you see (32–46 s each), then rest
  const koi = useState(() => FISH.map(() => ({ p: new Animated.ValueXY({ x: -100, y: -100 }), a: new Animated.Value(0), o: new Animated.Value(0) })))[0];
  useEffect(() => {
    const tm: any[] = [];
    const swim = (k: number) => {
      const down = Math.random() < .5, span = 520 + Math.random() * 260;
      const P = [0, .33, .66, 1].map(t => ({ x: W * (.12 + Math.random() * .76), y: centerY + (down ? -1 : 1) * span * (1 - 2 * t) }));
      const ang = (a: any, b: any) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90;
      const dur = 32000 + Math.random() * 14000, seg = dur / 3, K = koi[k];
      K.p.setValue(P[0]); K.a.setValue(ang(P[0], P[1])); K.o.setValue(0);
      Animated.parallel([
        Animated.sequence([1, 2, 3].map(n => Animated.parallel([
          Animated.timing(K.p, { toValue: P[n], duration: seg, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(K.a, { toValue: ang(P[n - 1], P[n]), duration: seg * .3, useNativeDriver: true })]))),
        Animated.sequence([Animated.timing(K.o, { toValue: .45, duration: seg, useNativeDriver: true }), Animated.delay(seg), Animated.timing(K.o, { toValue: 0, duration: seg, useNativeDriver: true })]),
      ]).start();
      tm[k] = setTimeout(() => swim(k), 36000 + Math.random() * 24000);
    };
    tm.push(setTimeout(() => swim(0), 1500)); tm.push(setTimeout(() => swim(1), 9000));
    return () => tm.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [W, centerY]);

  // a dragonfly now and then (7 s across, every 14–26 s)
  const fly = useState(() => ({ p: new Animated.ValueXY({ x: -50, y: -50 }), o: new Animated.Value(0), a: 0 }))[0];
  const wing = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.loop(Animated.timing(wing, { toValue: 1, duration: 60, useNativeDriver: true })).start();
    let tm: any;
    const go = () => {
      const fromL = Math.random() < .5, y0 = H * (.15 + Math.random() * .7), y1 = H * (.15 + Math.random() * .7);
      const a = { x: fromL ? -40 : W + 40, y: y0 }, b = { x: W * (.3 + Math.random() * .4), y: (y0 + y1) / 2 + (Math.random() - .5) * 80 }, c = { x: fromL ? W + 40 : -40, y: y1 };
      fly.a = Math.atan2(c.y - a.y, c.x - a.x) * 180 / Math.PI + 90; fly.p.setValue(a);
      Animated.parallel([
        Animated.sequence([Animated.timing(fly.p, { toValue: b, duration: 3150, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), Animated.delay(1050),
          Animated.timing(fly.p, { toValue: c, duration: 2800, easing: Easing.inOut(Easing.ease), useNativeDriver: true })]),
        Animated.sequence([Animated.timing(fly.o, { toValue: .8, duration: 1050, useNativeDriver: true }), Animated.delay(4900), Animated.timing(fly.o, { toValue: 0, duration: 1050, useNativeDriver: true })]),
      ]).start();
      tm = setTimeout(go, 14000 + Math.random() * 12000);
    };
    tm = setTimeout(go, 5000); return () => clearTimeout(tm);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [W, H]);

  useImperativeHandle(ref, () => ({
    touch: (x, y) => pads.forEach((p, i) => {
      if (Math.hypot(p.x - x, p.y - y) < 110 && rock[i]) { rock[i].setValue(0); Animated.timing(rock[i], { toValue: 1, duration: 1400, easing: Easing.bezier(.3, .6, .3, 1), useNativeDriver: true }).start(); }
    }),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }), [pads]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {koi.map((K, k) => <Animated.View key={k} style={[st.koi, { opacity: K.o, transform: [...K.p.getTranslateTransform(), { rotate: K.a.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] }) }] }]}>{FISH[k]}</Animated.View>)}
      {pads.map((p, i) => drift[i] && (
        <Animated.View key={i} style={[st.pad, { left: p.x - p.s / 2, top: p.y - p.s / 2, width: p.s, height: p.s, transform: [...drift[i].getTranslateTransform()] }]}>
          <View style={st.padShadow} />
          <Animated.Image source={LILY[p.v]} style={{ width: '100%', height: '100%', transform: [
            { rotate: Animated.add(turn[i], rock[i].interpolate({ inputRange: [0, .2, .45, .7, 1], outputRange: [0, 7, -5, 2, 0] })).interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) },
            { scale: rock[i].interpolate({ inputRange: [0, .2, .45, .7, 1], outputRange: [1, .95, 1.04, .99, 1] }) }] }} />
        </Animated.View>))}
      <Animated.View style={[st.fly, { opacity: fly.o, transform: [...fly.p.getTranslateTransform()] }]}>
        <Svg viewBox="0 0 60 60" width={34} height={34}>
          <G fill="rgba(210,235,255,.42)" stroke="rgba(230,245,255,.5)" strokeWidth={.6}>
            <Ellipse cx={19} cy={24} rx={15} ry={4.2} transform="rotate(-18 30 26)" /><Ellipse cx={41} cy={24} rx={15} ry={4.2} transform="rotate(18 30 26)" />
            <Ellipse cx={19} cy={32} rx={13} ry={3.6} transform="rotate(14 30 30)" /><Ellipse cx={41} cy={32} rx={13} ry={3.6} transform="rotate(-14 30 30)" />
          </G>
          <Path d="M30 14 L30 52" stroke="#2F7A7A" strokeWidth={3.2} strokeLinecap="round" /><Circle cx={30} cy={13} r={3.4} fill="#2F7A7A" />
        </Svg>
      </Animated.View>
    </View>
  );
});
const st = StyleSheet.create({
  koi: { position: 'absolute', left: -15, top: -36, width: 30, height: 72 },
  pad: { position: 'absolute', opacity: .82 },
  padShadow: { position: 'absolute', left: '14%', right: '8%', top: '14%', bottom: '2%', borderRadius: 999, backgroundColor: 'rgba(0,6,24,.35)', transform: [{ translateX: 4 }, { translateY: 6 }] },
  fly: { position: 'absolute', left: -17, top: -17, width: 34, height: 34 },
});
