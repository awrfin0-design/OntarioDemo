// The 3D garden: an island in a stream with bridges, grass, trees, mountains and clouds, and one plant per commitment
// (plus the Honesty Tree). The world and the plants are the HTML app's own code (src/three/plants.generated.js);
// this screen carries over its controls: drag to turn, pinch to zoom, tap a plant to see its goal, arrows to step
// through them, and Go In to walk around with two thumb sticks.
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, PanResponder, GestureResponderEvent } from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';
import * as THREE from 'three';
import { SafeAreaView } from 'react-native-safe-area-context';
// @ts-ignore generated JS
import { createPlants } from '../three/plants.generated';
import { loadTextures } from '../three/textures';
import { bakedTexture } from '../three/SceneView';
import { TEXTURES } from '../three/garden.textures.generated';
import { useStore } from '../state/store';
import { STAGE, careLv, growth } from '../logic/model';
import { NAMES } from '../three/names';
import { sfx, buzz } from '../audio/sfx';
import { Btn } from '../components/ui';
import { F } from '../theme';

type Entry = { sp: string; lv: number; goal?: string; droop?: boolean };
type Tag = { x: number; y: number; on: boolean };

export default function GardenScreen({ onClose, focus0 }: { onClose: () => void; focus0?: number }) {
  const { s, d } = useStore();
  const roster: Entry[] = useMemo(() => [
    ...s.commitments.map(c => ({ sp: c.plant, lv: careLv(c), goal: c.goal, droop: c.care.droop })),
    { sp: 'honesty', lv: s.honesty },
  ], [s.commitments, s.honesty]);

  const [focus, setFocusS] = useState(-1);
  const [walking, setWalking] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [sticks, setSticks] = useState<{ move: [number, number] | null; look: [number, number] | null }>({ move: null, look: null });
  const ctl = useRef<any>({});
  const size = useRef({ w: 1, h: 1 });

  if (!s.found.garden) setTimeout(() => d({ t: 'found', k: 'garden' }), 0);

  const onCtx = async (gl: ExpoWebGLRenderingContext) => {
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const canvas = { width: W, height: H, style: {}, addEventListener: () => {}, removeEventListener: () => {}, clientHeight: H, getContext: () => gl } as any;
    const R = new THREE.WebGLRenderer({ canvas, context: gl as any, antialias: true });
    R.setPixelRatio(1); R.setSize(W, H, false);
    const tex = await loadTextures();
    const baked: Record<number, THREE.Texture> = {};
    for (const n of Object.keys(TEXTURES)) baked[+n] = await bakedTexture((TEXTURES as any)[n]);
    let n = 0;
    const ENV = { canvas: () => ({ __n: n++, getContext: () => new Proxy(function () {}, { get: (_t, k): any => (k === 'addColorStop' ? () => {} : (ENV as any).__noop), apply: () => (ENV as any).__noop }) }), tex: (c: any) => baked[c.__n] || new THREE.Texture(), __noop: null as any };
    ENV.__noop = new Proxy(function () {}, { get: (_t, k): any => (k === 'addColorStop' ? () => {} : ENV.__noop), apply: () => ENV.__noop });
    const K = (createPlants as any)(THREE, tex, ENV);
    const { S, cam, clouds, flies, shadowTex, water, ripple } = K.world(R);
    cam.aspect = W / H; cam.far = Math.max(cam.far, 900); cam.updateProjectionMatrix();
    // the HTML lights this world with a sky environment map (PMREM), which expo-gl can't build: a sky-coloured fill stands in for it
    S.background = new THREE.Color(0xBFDDF5);
    // textures the HTML paints on a browser canvas (the meadow, haze) have no image here: drop them so the lawn shows its own colours instead of black
    S.traverse((o: any) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach((m: any) => ['map', 'alphaMap', 'bumpMap', 'normalMap', 'roughnessMap'].forEach(k => { const t = m[k]; if (t && !(t.image && (typeof t.image.width === 'number' || t.image.data instanceof Uint8Array || typeof t.image.localUri === 'string'))) { m[k] = null; m.needsUpdate = true; } })); }); S.add(new THREE.HemisphereLight(0xEAF4FF, 0x40503A, .75));

    // the plants, placed as in the HTML garden: a spiral from the centre, the Honesty Tree off to one side
    const SLOT = (i: number) => { if (i === 0) return [0, 0]; const a = i * 2.39996 + .6, dd = 4.3 + Math.sqrt(i) * 1.7; return [Math.cos(a) * dd, Math.sin(a) * dd]; };
    const plants: { o: Entry; obj: THREE.Object3D }[] = [];
    roster.forEach((o, i) => {
      const grey = o.sp === 'honesty' && o.lv < 1, gr = o.sp === 'honesty' ? (grey ? .05 : growth(o.lv + 1)) : growth(o.lv);
      const obj = K.plant(o.sp, gr, i + 3), [x, z] = o.sp === 'honesty' ? [-5.2, -3.8] : SLOT(i); if (grey) K.stone(obj);
      obj.position.set(x, 0, z); obj.rotation.y = i * 1.3;
      const sr = Math.max(.45, obj.userData.h * .32), sh = new THREE.Mesh(new THREE.PlaneGeometry(sr * 2, sr * 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = .02; obj.add(sh);
      obj.traverse((m: any) => { m.userData.idx = plants.length; });
      S.add(obj); plants.push({ o, obj });
    });

    // the camera: orbit the garden, or come close to one plant
    const k: any = { az: .5, pol: .82, rad: 25, tx: 0, ty: 1.4, tz: 0 }, goal: any = { ...k };
    let fIdx = -1, drag = false;
    const setFocus = (i: number) => {
      fIdx = i; setFocusS(i);
      sfx(i >= 0 && plants[i]?.o.sp === 'honesty' && plants[i].o.lv >= 1 ? 'goldcoin' : 'soft');
      if (i < 0) Object.assign(goal, { rad: 25, pol: .82, tx: 0, ty: 1.4, tz: 0 });
      else { const p = plants[i].obj, h = Math.max(1, p.userData.h); Object.assign(goal, { tx: p.position.x, ty: h * .5, tz: p.position.z, rad: Math.max(3.2, h * 1.9 + 1.5), pol: 1.18 }); }
    };
    const me = { x: 0, z: 13, yaw: 0, pitch: -.05 }, mv = { x: 0, y: 0 };
    let walk = false;
    const ray = new THREE.Raycaster();
    ctl.current = {
      setFocus, cycle: (dd: number) => { const N = plants.length; setFocus(fIdx < 0 ? (dd > 0 ? 0 : N - 1) : (fIdx + dd < 0 || fIdx + dd >= N ? -1 : fIdx + dd)); },
      turn: (dx: number, dy: number) => { drag = true; goal.az -= dx * .008; goal.pol = Math.max(.35, Math.min(1.42, goal.pol - dy * .006)); },
      release: () => { drag = false; },
      zoom: (f: number) => { goal.rad = Math.max(3, Math.min(34, goal.rad * f)); },
      tap: (x: number, y: number) => {
        ray.setFromCamera({ x: x / size.current.w * 2 - 1, y: -y / size.current.h * 2 + 1 } as any, cam);
        const hit = ray.intersectObjects(plants.map(p => p.obj), true)[0];
        if (hit && hit.object.userData.idx != null) setFocus(hit.object.userData.idx); else if (fIdx >= 0) setFocus(-1);
      },
      walk: (on: boolean) => { walk = on; if (on) { Object.assign(me, { x: 0, z: 13, yaw: 0, pitch: -.05 }); sfx('swoosh'); } else setFocus(-1); },
      move: (x: number, y: number) => { mv.x = x; mv.y = y; },
      look: (dx: number, dy: number) => { me.yaw -= dx * .006; me.pitch = Math.max(-.7, Math.min(.5, me.pitch - dy * .004)); },
    };
    if (focus0 != null) setFocus(focus0);

    // eslint-disable-next-line react-hooks/purity -- Date.now() here runs inside the GL context callback, not during render
    let last = Date.now(), fence = 0, frame = 0;
    const pv = new THREE.Vector3();
    const loop = () => {
      const now = Date.now(), dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
      if (walk) {
        const sp = 4.2 * dt, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
        me.x += (mv.x * cy + mv.y * sy) * sp; me.z += (-mv.x * sy + mv.y * cy) * sp;
        const dd = Math.hypot(me.x, me.z);
        if (dd > 15.5) { me.x *= 15.5 / dd; me.z *= 15.5 / dd; if (now - fence > 2600) { fence = now; buzz.tap(); } }
        const bob = (Math.abs(mv.x) + Math.abs(mv.y)) > .1 ? Math.sin(t * 9) * .04 : 0;
        cam.position.set(me.x, 1.25 + bob, me.z);
        cam.lookAt(me.x - Math.sin(me.yaw) * Math.cos(me.pitch), 1.25 + Math.sin(me.pitch), me.z - Math.cos(me.yaw) * Math.cos(me.pitch));
      } else {
        if (!drag && fIdx < 0) goal.az += dt * .05;   // the garden turns slowly on its own
        ['az', 'pol', 'rad', 'tx', 'ty', 'tz'].forEach(nn => { k[nn] += (goal[nn] - k[nn]) * Math.min(1, dt * 4); });
        cam.position.set(k.tx + Math.sin(k.az) * Math.sin(k.pol) * k.rad, k.ty + Math.cos(k.pol) * k.rad, k.tz + Math.cos(k.az) * Math.sin(k.pol) * k.rad);
        cam.lookAt(k.tx, k.ty, k.tz);
      }
      plants.forEach(({ obj }, i) => {
        obj.children[0].rotation.z = Math.sin(t * .9 + i) * .018; obj.children[0].rotation.x = Math.cos(t * .7 + i) * .012;
        obj.traverse((m: any) => {
          if (m.userData.petals) m.children.forEach((p: any) => { p.position.y -= p.userData.v * dt; p.rotation.x += dt * 2; p.rotation.y += dt; if (p.position.y < 0) p.position.y = p.userData.top; });
          if (m.userData.spark) m.children.forEach((sp: any, nn: number) => { sp.scale.setScalar(.6 + Math.sin(t * 3 + nn) * .4); sp.rotation.y += dt * 2; });
          if (m.userData.gold != null) { const kk = .25 + .55 * Math.pow(Math.max(0, Math.sin(t * 2.2 + m.userData.gold)), 3); m.traverse((x: any) => { if (x.material && x.material.emissive) x.material.emissiveIntensity = kk; }); }
        });
      });
      flies.forEach((f: any, i: number) => { const p = f.userData.p + t * .35; f.position.set(Math.cos(p) * (5 + i * 2.5), 1.2 + Math.sin(p * 3) * .35, Math.sin(p * 1.3) * (5 + i * 2)); f.rotation.y = -p; });
      clouds.forEach((c: any, i: number) => { c.position.x += dt * (.6 + i * .1); if (c.position.x > 100) c.position.x = -100; });
      water.emissiveIntensity = .22 + Math.sin(t * 1.4) * .06; ripple.offset.set(t * .02, -t * .06);
      // the name tags float above each plant (updated a few times a second)
      if (++frame % 4 === 0) setTags(plants.map(({ obj }) => {
        pv.set(obj.position.x, obj.userData.h + .35, obj.position.z);
        const near = walk ? Math.hypot(obj.position.x - me.x, obj.position.z - me.z) < 8 : fIdx < 0;
        pv.project(cam);
        return { x: (pv.x * .5 + .5) * size.current.w, y: (-pv.y * .5 + .5) * size.current.h, on: near && pv.z < 1 && Math.abs(pv.x) < 1.1 && pv.y < 1.05 && pv.y > -1 };
      }));
      R.render(S, cam); gl.endFrameEXP();
      ctl.current.raf = requestAnimationFrame(loop);
    };
    loop();
  };

  // drag to turn, pinch to zoom, tap to pick
  const look = useMemo(() => {
    let lx = 0, ly = 0, moved = 0, pinch = 0;
    // eslint-disable-next-line react-hooks/refs -- the gesture handlers read these refs when touched, not while rendering
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e: GestureResponderEvent) => { lx = e.nativeEvent.pageX; ly = e.nativeEvent.pageY; moved = 0; pinch = 0; },
      onPanResponderMove: (e: GestureResponderEvent) => {
        const t = e.nativeEvent.touches;
        // eslint-disable-next-line react-hooks/immutability -- the 3D scene's host / GL control object is mutable by design: the scene and the screen talk through it
        if (t.length === 2) { const dd = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY); if (pinch) ctl.current.zoom?.(pinch / dd); pinch = dd; moved = 99; return; }
        const { pageX: x, pageY: y } = e.nativeEvent; moved += Math.abs(x - lx) + Math.abs(y - ly);
        ctl.current.turn?.(x - lx, y - ly); lx = x; ly = y;
      },
      onPanResponderRelease: (e: GestureResponderEvent) => { ctl.current.release?.(); if (moved < 8) ctl.current.tap?.(e.nativeEvent.locationX, e.nativeEvent.locationY); },
    });
  }, []);

  // the two thumb sticks: left moves, right looks
  const stick = (side: 'move' | 'look') => {
    let x0 = 0, y0 = 0, lx = 0, ly = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: e => { x0 = lx = e.nativeEvent.pageX; y0 = ly = e.nativeEvent.pageY; setSticks(v => ({ ...v, [side]: [0, 0] })); },
      onPanResponderMove: e => {
        const { pageX: x, pageY: y } = e.nativeEvent, dx = x - x0, dy = y - y0, dd = Math.min(46, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
        setSticks(v => ({ ...v, [side]: [Math.cos(a) * dd, Math.sin(a) * dd] }));
        if (side === 'move') ctl.current.move?.(Math.cos(a) * dd / 46, Math.sin(a) * dd / 46);
        else { ctl.current.look?.(x - lx, y - ly); lx = x; ly = y; }
      },
      onPanResponderRelease: () => { setSticks(v => ({ ...v, [side]: null })); if (side === 'move') ctl.current.move?.(0, 0); },
    });
  };
  // eslint-disable-next-line react-hooks/refs -- the gesture handlers read these refs when touched, not while rendering
  const moveStick = useMemo(() => stick('move'), []), lookStick = useMemo(() => stick('look'), []);

  const o = focus >= 0 ? roster[focus] : null;
  return (
    <View style={st.wrap} onLayout={e => { size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; }}>
      <View style={StyleSheet.absoluteFill} {...(walking ? {} : look.panHandlers)}>
        <GLView style={StyleSheet.absoluteFill} onContextCreate={onCtx} />
      </View>
      {tags.map((t, i) => t.on && roster[i] ? (
        <Pressable key={i} onPress={() => ctl.current.setFocus?.(i)} style={[st.tag, roster[i].sp === 'honesty' && st.tagGold, { left: t.x, top: t.y }]}>
          <Text style={[st.tagB, roster[i].sp === 'honesty' && { color: '#FFE08A' }]}>{NAMES[roster[i].sp] || roster[i].sp}</Text>
          {!!roster[i].goal && <Text style={st.tagS} numberOfLines={1}>{roster[i].goal}</Text>}
        </Pressable>) : null)}
      <SafeAreaView edges={['top']} style={st.top} pointerEvents="box-none">
        {!walking && <Pressable style={st.x} onPress={() => { sfx('back'); onClose(); }}><Text style={st.xT}>‹</Text></Pressable>}
        {!walking && <Text style={st.title} pointerEvents="none">Progress{'\n'}Garden</Text>}
        {!walking && <Text style={st.count}>{roster.length} plant{roster.length > 1 ? 's' : ''}</Text>}
      </SafeAreaView>
      {!walking && <>
        <Pressable style={[st.arr, { left: 12 }]} onPress={() => ctl.current.cycle?.(-1)}><Text style={st.arrT}>‹</Text></Pressable>
        <Pressable style={[st.arr, { right: 12 }]} onPress={() => ctl.current.cycle?.(1)}><Text style={st.arrT}>›</Text></Pressable>
      </>}
      {!walking && !o && <>
        <View style={st.hint} pointerEvents="none"><Text style={st.hintT}>Drag to look around · Tap a plant to see its goal</Text></View>
        <View style={st.go}><Btn title="Go In" onPress={() => { setWalking(true); ctl.current.walk?.(true); }} /></View>
      </>}
      {!walking && o && <View style={st.info}>
        {o.sp === 'honesty' ? <>
          <Text style={st.k}>Honesty Tree</Text><Text style={st.h3}>Level {o.lv}</Text>
          <Text style={st.p}>{o.lv ? `${o.lv} pledge${o.lv > 1 ? 's' : ''} released.` : 'No pledges released yet.'} It grows one level each time you release a pledge.</Text>
        </> : <>
          <Text style={st.k}>{NAMES[o.sp] || o.sp}</Text><Text style={st.h3}>{o.goal || 'Your commitment'}</Text>
          <View style={st.lv}><Text style={st.lvB}>{STAGE(o.lv)}</Text><Text style={st.lvS}>{o.droop ? 'A little thirsty: check in to perk it up' : 'Grows with every check-in'}</Text></View>
        </>}
      </View>}
      {walking && <>
        <Pressable style={[st.x, st.leave]} onPress={() => { setWalking(false); ctl.current.walk?.(false); }}><Text style={st.xT}>✕</Text></Pressable>
        {(['move', 'look'] as const).map(side => (
          <View key={side} style={[st.pad, side === 'move' ? { left: '22%' } : { left: '78%' }, !sticks[side] && { opacity: .55 }]} {...(side === 'move' ? moveStick : lookStick).panHandlers}>
            <View style={st.ring} />
            <View style={[st.knob, sticks[side] && { transform: [{ translateX: sticks[side]![0] }, { translateY: sticks[side]![1] }] }]} />
            <Text style={st.padT}>{side === 'move' ? 'Move' : 'Look'}</Text>
          </View>
        ))}
      </>}
    </View>
  );
}

// the same measurements as garden.css
const st = StyleSheet.create({
  title: { position: 'absolute', top: 50, left: 66, color: '#fff', fontFamily: F.xb, fontSize: 24, lineHeight: 26, textShadowColor: 'rgba(0,0,0,.35)', textShadowRadius: 6 },
  wrap: { flex: 1, backgroundColor: '#BFE0F7' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  x: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(8,19,45,.55)', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  xT: { color: '#fff', fontSize: 18, fontFamily: F.xb },
  count: { color: '#fff', fontFamily: F.xb, fontSize: 13, backgroundColor: 'rgba(8,19,45,.45)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, overflow: 'hidden', marginTop: 8 },
  leave: { position: 'absolute', top: 54, right: 14 },
  arr: { position: 'absolute', top: '46%', width: 46, height: 46, borderRadius: 23, backgroundColor: '#2F63E0', alignItems: 'center', justifyContent: 'center', shadowColor: '#1B43A8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  arrT: { color: '#fff', fontSize: 30, fontFamily: F.xb, marginTop: -3 },
  hint: { position: 'absolute', bottom: 100, alignSelf: 'center', backgroundColor: 'rgba(8,19,45,.45)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99 },
  hintT: { color: '#fff', fontFamily: F.b, fontSize: 12 },
  go: { position: 'absolute', bottom: 28, alignSelf: 'center', width: 240, maxWidth: '70%' },
  info: { position: 'absolute', left: 14, right: 14, bottom: 22, paddingTop: 16, paddingHorizontal: 18, paddingBottom: 18, borderRadius: 24, backgroundColor: 'rgba(10,22,54,.82)' },
  k: { fontSize: 11, fontFamily: F.bl, letterSpacing: 1.5, textTransform: 'uppercase', color: '#9FE0A8' },
  h3: { marginTop: 4, marginBottom: 10, fontSize: 19, fontFamily: F.bl, color: '#fff', lineHeight: 23 },
  p: { fontSize: 14, lineHeight: 20, color: '#C9D4EC', fontFamily: F.r },
  lv: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  lvB: { color: '#fff', fontFamily: F.b, fontSize: 14 }, lvS: { color: '#A9B8D8', fontFamily: F.b, fontSize: 13, flexShrink: 1, textAlign: 'right' },
  tag: { position: 'absolute', transform: [{ translateX: -60 }, { translateY: -40 }], width: 120, alignItems: 'center', paddingVertical: 4, paddingHorizontal: 9, borderRadius: 12, backgroundColor: 'rgba(8,19,45,.62)' },
  tagGold: { backgroundColor: 'rgba(120,84,0,.7)' },
  tagB: { color: '#fff', fontSize: 11, fontFamily: F.bl, textAlign: 'center' }, tagS: { color: '#C9D4EC', fontSize: 10, fontFamily: F.sb, maxWidth: 104 },
  pad: { position: 'absolute', top: '78%', width: 112, height: 112, marginLeft: -56, marginTop: -56, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 112, height: 112, borderRadius: 56, backgroundColor: 'rgba(255,255,255,.14)', borderWidth: 2, borderColor: 'rgba(255,255,255,.45)' },
  knob: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,.85)' },
  padT: { position: 'absolute', top: 120, width: 80, textAlign: 'center', fontSize: 11, fontFamily: F.xb, letterSpacing: 1, textTransform: 'uppercase', color: '#fff' },
});
