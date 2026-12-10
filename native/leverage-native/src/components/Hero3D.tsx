// The home plant scene from the HTML app (src/three/hero.generated.js): the seed in its field or mound, the husk
// cracking open, the growth stages, wet soil when watered, and each species' tap reaction. Also the 3D coin and trophy.
// The scene talks to its "host" the way it did in the browser; here the host is a plain object, and onReady gets it,
// so the screen can call host._water(), host._setStage(n), host._poke(big), host._swap(plantObject), host._react(species).
import React, { useMemo } from 'react';
import { ViewStyle, Pressable } from 'react-native';
import SceneView from '../three/SceneView';
// @ts-ignore generated JS
import { create } from '../three/hero.generated';
import { TEXTURES as SPROUT_BLUE } from '../three/hero-sprout-blue.textures.generated';
import { TEXTURES as SPROUT } from '../three/hero-sprout.textures.generated';
import { TEXTURES as COIN } from '../three/hero-coin.textures.generated';
import { TEXTURES as TROPHY } from '../three/hero-trophy.textures.generated';
import { sfx } from '../audio/sfx';

export type HeroKind = 'sprout-blue' | 'sprout' | 'coin' | 'trophy' | 'trophy-blue';
const BAKED: Record<HeroKind, any> = { 'sprout-blue': SPROUT_BLUE, sprout: SPROUT, coin: COIN, trophy: TROPHY, 'trophy-blue': TROPHY };

export type HeroHost = {
  dataset: Record<string, string>;
  _water?: () => void; _setStage?: (v: number) => void; _getStage?: () => number; _poke?: (big?: boolean) => void;
  _swap?: (obj: any) => void; _react?: (sp: string) => void; _levelUp?: () => void;
  [k: string]: any;
};

type Props = { kind?: HeroKind; level?: number; zoom?: number; mini?: boolean; style?: ViewStyle; onReady?: (host: HeroHost) => void; onTap?: () => void };

export default function Hero3D({ kind = 'sprout-blue', level = 1, zoom = 1, mini = false, style, onReady, onTap }: Props) {
  const host = useMemo<HeroHost>(() => {
    const ls: Record<string, ((e: any) => void)[]> = {};
    return {
      dataset: { gl: kind, level: String(level), zoom: String(zoom), mini: mini ? '1' : '0' },
      clientWidth: 0, clientHeight: 0,
      closest: () => null, hasAttribute: (a: string) => a === 'data-interactive',
      addEventListener: (ev: string, f: (e: any) => void) => { (ls[ev] = ls[ev] || []).push(f); },
      __fire: (ev: string, e: any) => (ls[ev] || []).forEach(f => f(e)),
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the listed values change; the animation values and callbacks it uses are stable for the component's life
  }, [kind]);
  // eslint-disable-next-line react-hooks/immutability -- the 3D scene's host / GL control object is mutable by design: the scene and the screen talk through it
  host.dataset.zoom = String(zoom); host.dataset.mini = mini ? '1' : '0';

  const make = (T: any, ENV: any, root: any) => {
    // eslint-disable-next-line react-hooks/immutability -- the 3D scene's host / GL control object is mutable by design: the scene and the screen talk through it
    host.clientWidth = root.clientWidth; host.clientHeight = root.clientHeight;
    ENV.sfx = (n: string) => sfx(n);
    return create(T, ENV, { ...root, host });
  };
  // drag sideways to spin the plant (the HTML used pointer events on the host)
  return (
    <Pressable style={[{ width: '100%', height: 300 }, style]} onPress={onTap}
      onTouchStart={e => (host as any).__fire('pointerdown', { clientX: e.nativeEvent.pageX })}
      onTouchMove={e => (host as any).__fire('pointermove', { clientX: e.nativeEvent.pageX })}
      onTouchEnd={() => (host as any).__fire('pointerup', {})}>
      <SceneView create={make} textures={BAKED[kind]} onReady={() => onReady?.(host)} />
    </Pressable>
  );
}
