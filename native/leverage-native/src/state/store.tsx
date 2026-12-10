// The app's state: one reducer, saved to the phone after every change, restored on launch.
import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Answer, Commitment, Due, Trophy, XP, addXp, bestStreak, careLog, careLv, dayOf, STAGE, successPct, midnight, isOn, lastDay, unlocked, Standing, CATCHUP, periodHit,
} from '../logic/model';

export interface State {
  ready: boolean;
  epoch: number;                 // midnight of the first day the app was opened
  name: string;
  onboarded: boolean;
  commitments: Commitment[];
  xp: { lv: number; cur: number };
  dues: Due[];                   // pledges owed after a miss, waiting to be released
  honesty: number;               // the Honesty Tree's level: one per release
  trophies: Trophy[];
  found: { garden: number; settings: number; share: number };
  settings: { sound: boolean; music: boolean; volume: number };
  dayShift: number;              // demo/testing only: moves "today" forward
  pending: { finish?: string; goal?: string };  // a finished run waiting for its trophy screen
}

const KEY = 'leverage-state-v1';
const initial = (): State => ({
  ready: false, epoch: midnight(Date.now()), name: '', onboarded: false, commitments: [], xp: { lv: 1, cur: 0 }, dues: [], honesty: 0,
  trophies: [], found: { garden: 0, settings: 0, share: 0 }, settings: { sound: true, music: true, volume: .8 }, dayShift: 0, pending: {},
});

export type Action =
  | { t: 'load'; s: Partial<State> }
  | { t: 'onboard'; name: string }
  | { t: 'add'; c: Omit<Commitment, 'id' | 'answers' | 'care' | 'start'> & { start?: number } }
  | { t: 'answer'; id: string; a: Answer; day?: number }
  | { t: 'release'; dueId: string }
  | { t: 'setEnd'; id: string; day: number }
  | { t: 'finish'; id: string }
  | { t: 'claim'; id: string }
  | { t: 'letGo'; id: string }
  | { t: 'found'; k: keyof State['found'] }
  | { t: 'settings'; s: Partial<State['settings']> }
  | { t: 'xp'; n: number }
  | { t: 'name'; name: string }
  | { t: 'nextDay' }
  | { t: 'reset' }
  | { t: 'seen'; k: 'goal' | 'tour' };

export const today = (s: State) => dayOf(s.epoch, new Date()) + s.dayShift;

function trophyOf(s: State, c: Commitment, pct: number): Trophy {
  const v = Object.values(c.answers), end = today(s);
  return {
    cid: c.id, goal: c.goal, commit: '', why: c.why, pledge: c.pledge, start: c.start, end,
    yes: v.filter(a => a === 'yes').length, no: v.filter(a => a === 'no').length, best: bestStreak(c), days: Math.max(1, end - c.start + 1),
    pct, plant: c.plant, stage: STAGE(careLv(c)),
  };
}

function reduce(s: State, a: Action): State {
  const upd = (id: string, f: (c: Commitment) => Commitment) => s.commitments.map(c => (c.id === id ? f(c) : c));
  switch (a.t) {
    case 'load': return { ...s, ...a.s, ready: true };
    case 'xp': { const x = addXp(s.xp, a.n); return { ...s, xp: { lv: x.lv, cur: x.cur } }; }
    case 'name': return { ...s, name: a.name };
    case 'onboard': return { ...s, name: a.name, onboarded: true };
    case 'add': {
      const c: Commitment = { ...a.c, id: Math.random().toString(36).slice(2, 10), start: a.c.start ?? today(s), answers: {}, care: { pts: 0, run: 0, lastD: null, droop: false } };
      return { ...s, commitments: [...s.commitments, c], xp: addXp(s.xp, XP.committed) };
    }
    case 'answer': {
      const t0 = today(s), d = a.day ?? t0, c0 = s.commitments.find(c => c.id === a.id);
      if (!c0 || c0.answers[d] || d > t0 || d < t0 - CATCHUP) return s;   // today, or catching up on the last week
      const c = { ...c0, answers: { ...c0.answers, [d]: a.a }, care: careLog(c0.care, d, a.a) };
      let dues = s.dues;
      if (a.a === 'no' && c.pledge > 0) dues = [...dues, { id: Math.random().toString(36).slice(2, 10), cid: c.id, day: d, amount: c.pledge, label: 'Missed' }];   // charged the moment the miss is certain
      const hit = a.a === 'yes' && periodHit(c, d, s.epoch) && !periodHit(c0, d, s.epoch);
      const x = addXp(s.xp, (a.a === 'yes' ? XP.yes : XP.honestNo) + (hit ? XP.periodHit : 0));
      const ns = { ...s, commitments: s.commitments.map(k => (k.id === c.id ? c : k)), dues, xp: { lv: x.lv, cur: x.cur } };
      const end = lastDay(c);
      return end != null && d >= end ? { ...ns, pending: { finish: c.id } } : hit ? { ...ns, pending: { ...ns.pending, goal: c.id } } : ns;
    }
    case 'seen': return a.k === 'goal' ? { ...s, pending: { ...s.pending, goal: undefined } } : { ...s, found: { ...s.found, tour: 1 } as any };
    case 'release': return { ...s, dues: s.dues.filter(x => x.id !== a.dueId), honesty: s.honesty + 1 };
    case 'setEnd': return { ...s, commitments: upd(a.id, c => (c.kind === 'by' ? { ...c, by: a.day } : { ...c, until: a.day })) };
    case 'finish': return { ...s, pending: { finish: a.id } };
    case 'claim': {
      const c = s.commitments.find(k => k.id === a.id); if (!c || c.done) return { ...s, pending: {} };
      const pct = successPct(c);
      return { ...s, pending: {}, commitments: upd(a.id, k => ({ ...k, done: true, pct })), trophies: [trophyOf(s, c, pct), ...s.trophies], xp: (({ lv, cur }) => ({ lv, cur }))(addXp(s.xp, XP.deadline)) };
    }
    case 'letGo': {
      const c = s.commitments.find(k => k.id === a.id); if (!c) return { ...s, pending: {} };
      return { ...s, pending: {}, commitments: upd(a.id, k => ({ ...k, done: true, failed: true, pct: successPct(c) })) };
    }
    case 'found': return { ...s, found: { ...s.found, [a.k]: 1 } };
    case 'settings': return { ...s, settings: { ...s.settings, ...a.s } };
    case 'nextDay': return { ...s, dayShift: s.dayShift + 1 };
    case 'reset': return { ...initial(), ready: true };
  }
}

/* derived values the screens need */
export function standing(s: State): Standing {
  const t = today(s); let streak = 0;
  for (let d = t; d >= 0; d--) { const any = s.commitments.some(c => c.answers[d] === 'yes'); if (any) streak++; else if (d < t) break; }
  return { ...s.found, level: s.xp.lv, streak, commits: s.commitments.length, days: t + 1 };
}
export const seeds = (s: State) => unlocked(standing(s));
export const dueToday = (s: State) => s.commitments.filter(c => !c.done && isOn(c, today(s), s.epoch));

const Ctx = createContext<{ s: State; d: React.Dispatch<Action> } | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, d] = useReducer(reduce, undefined, initial);
  const loaded = useRef(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then(raw => { loaded.current = true; d({ t: 'load', s: raw ? JSON.parse(raw) : {} }); }).catch(() => { loaded.current = true; d({ t: 'load', s: {} }); }); }, []);
  useEffect(() => { if (loaded.current && s.ready) AsyncStorage.setItem(KEY, JSON.stringify({ ...s, ready: undefined })).catch(() => {}); }, [s]);
  const v = useMemo(() => ({ s, d }), [s]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export function useStore() { const v = useContext(Ctx); if (!v) throw new Error('StoreProvider missing'); return v; }
