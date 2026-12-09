// The commitment model and its rules, ported from the web app (path.js, welcome.js, garden.js).
// Days are whole-day indexes counted from the day the app was first opened (day 0).

export type Kind = 'every' | 'times' | 'by' | 'on';
export type Per = 'day' | 'week' | 'fortnight' | 'month' | 'year';
export type Answer = 'yes' | 'no';

export interface Commitment {
  id: string;
  goal: string;
  why: string;
  kind: Kind;
  per: Per;            // for "times": how often the count resets
  times: number;       // for "times": how many per period
  days: number[];      // for "every": weekdays 0 (Sun) .. 6 (Sat)
  by: number | null;   // for "by": the due day
  on: number[];        // for "on": the dates that count
  until: number | null; // the end date (every / times); null = open-ended
  pledge: number;      // dollars per miss
  start: number;       // the first day
  plant: string;       // the species growing from it
  answers: Record<number, Answer>;
  care: Care;
  done?: boolean;
  failed?: boolean;
  pct?: number;
}

export interface Care { pts: number; run: number; lastD: number | null; droop: boolean }

export interface Due { id: string; cid: string; day: number; amount: number; label: string }

export interface Trophy {
  cid: string; goal: string; commit: string; why: string; pledge: number;
  start: number; end: number; yes: number; no: number; best: number; days: number;
  pct: number; plant: string; stage: string;
}

/* ---------- calendar ---------- */
export const DAY_MS = 864e5;
export const LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const midnight = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const dateOf = (epoch: number, n: number) => { const d = new Date(epoch); d.setDate(d.getDate() + n); return d; };
export const dayOf = (epoch: number, d: Date) => Math.round((midnight(d.getTime()) - epoch) / DAY_MS);
export const md = (d: Date) => `${MON[d.getMonth()]} ${d.getDate()}`;

/** is day n one this commitment counts? */
export function isOn(c: Commitment, n: number, epoch: number): boolean {
  if (n < c.start) return false;
  switch (c.kind) {
    case 'every': return c.days.includes(dateOf(epoch, n).getDay()) && (c.until == null || n <= c.until);
    case 'on': return c.on.includes(n);
    case 'by': return n === c.by;
    default: return c.until == null || n <= c.until;
  }
}

/** how often, in words: "Every day", "3 times a week", "By Dec 30" */
export function often(c: Commitment, epoch: number): string {
  if (c.kind === 'by') return `By ${md(dateOf(epoch, c.by ?? c.start))}`;
  if (c.kind === 'on') return c.on.length === 1 ? `On ${md(dateOf(epoch, c.on[0]))}` : `On ${c.on.length} dates`;
  if (c.kind === 'every') {
    const k = c.days.slice().sort().join('');
    return k === '0123456' ? 'Every day' : k === '12345' ? 'Weekdays' : k === '06' ? 'Weekends' : c.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => SHORT[d]).join(', ');
  }
  const unit = { day: 'a day', week: 'a week', fortnight: 'every 2 weeks', month: 'a month', year: 'a year' }[c.per];
  return c.times === 1 ? `Once ${unit}` : `${c.times} times ${unit}`;
}

/** the end of the run: the last day that counts, if it has one */
export const lastDay = (c: Commitment) => c.kind === 'by' ? c.by : c.kind === 'on' ? Math.max(...c.on) : c.until;

/* ---------- XP and levels (welcome.js) ---------- */
export const need = (lv: number) => 100 + (lv - 1) * 35;
const NAMES: [number, string][] = [[1, 'Sprout'], [5, 'Seedling'], [15, 'Sapling'], [30, 'Young tree'], [60, 'Tree']];
export const levelName = (lv: number) => { let n = NAMES[0][1]; NAMES.forEach(([at, nm]) => { if (lv >= at) n = nm; }); return n; };
export const XP = { yes: 25, honestNo: 10, periodHit: 60, deadline: 120, committed: 10 };
export function addXp(x: { lv: number; cur: number }, n: number) {
  let { lv, cur } = x; cur += n; let ups = 0;
  while (cur >= need(lv)) { cur -= need(lv); lv++; ups++; }
  return { lv, cur, ups };
}

/* ---------- care points: hidden plant growth (garden.js) ---------- */
export const careNeed = (lv: number) => 30 + (lv - 1) * 15;
export function careLv(c: Commitment) { let p = c.care.pts, lv = 1; while (p >= careNeed(lv) && lv < 40) { p -= careNeed(lv); lv++; } return lv; }
export const STAGE = (lv: number) => lv <= 1 ? 'Sprout' : lv <= 3 ? 'Sapling' : lv <= 6 ? 'Young' : lv <= 9 ? 'Fully grown' : 'In bloom';
export const growth = (lv: number) => lv <= 1 ? .05 : Math.min(1, .14 + (lv - 2) * .075);
/** a yes: +10, x1.5 from 3 in a row, x2 from 7 in a row. A no resets the run and droops the plant. */
export function careLog(care: Care, day: number, a: Answer): Care {
  const c = { ...care };
  if (a === 'yes') {
    c.run = c.lastD != null && day - c.lastD <= 2 ? c.run + 1 : 1; c.lastD = day; c.droop = false;
    c.pts += Math.round(10 * (c.run >= 7 ? 2 : c.run >= 3 ? 1.5 : 1));
  } else { c.run = 0; c.droop = true; }
  return c;
}

/* ---------- finishing: the trophy, by success ---------- */
export function successPct(c: Commitment) {
  const v = Object.values(c.answers); if (!v.length) return 0;
  return Math.round(v.filter(a => a === 'yes').length / v.length * 100);
}
/** 100%: the trophy, straight away. 40–99%: your choice. Under 40%: the bubble bursts. */
export const outcome = (pct: number): 'trophy' | 'choose' | 'burst' => pct >= 100 ? 'trophy' : pct >= 40 ? 'choose' : 'burst';
export function bestStreak(c: Commitment) {
  let best = 0, run = 0, prev: number | null = null;
  Object.keys(c.answers).map(Number).sort((a, b) => a - b).forEach(d => {
    if (c.answers[d] === 'yes') { run = prev != null && d === prev + 1 && run ? run + 1 : 1; best = Math.max(best, run); } else run = 0; prev = d;
  });
  return best;
}

/* ---------- seeds: what unlocks them (garden.js UNL) ---------- */
export type Standing = { garden: number; settings: number; share: number; level: number; streak: number; commits: number; days: number };
export const UNLOCKS: [string, keyof Standing, number, string][] = [
  ['sunflower', 'garden', 1, 'Find the garden'], ['succulent', 'settings', 1, 'Find Settings'], ['flytrap', 'share', 1, 'Share a commitment'],
  ['oak', 'level', 2, 'Reach level 2'], ['apple', 'streak', 2, 'Check in 2 days in a row'], ['cherry', 'commits', 2, 'Make your 2nd commitment'],
  ['pine', 'days', 10, 'Use Leverage for 10 days'], ['peach', 'streak', 7, 'Check in a full week in a row'], ['maple', 'level', 5, 'Reach level 5'],
  ['orange', 'commits', 5, 'Make your 5th commitment'], ['birch', 'days', 30, 'Use Leverage for 30 days'], ['banana', 'streak', 30, 'Check in a month in a row'],
  ['bamboo', 'level', 10, 'Reach level 10'], ['blackcherry', 'commits', 10, 'Make your 10th commitment'], ['willow', 'days', 60, 'Use Leverage for 60 days'],
  ['olive', 'days', 90, 'Use Leverage for 90 days'], ['palm', 'streak', 90, 'Check in 3 months in a row'], ['jacaranda', 'level', 15, 'Reach level 15'],
  ['magnolia', 'commits', 20, 'Make your 20th commitment'], ['fir', 'days', 180, 'Use Leverage for 180 days'], ['cypress', 'streak', 180, 'Check in 6 months in a row'],
  ['joshua', 'level', 20, 'Reach level 20'], ['bonsai', 'commits', 50, 'Make your 50th commitment'], ['ginkgo', 'days', 365, 'Use Leverage for 365 days'],
  ['baobab', 'streak', 365, 'Check in a year in a row'], ['cactus', 'commits', 100, 'Make your 100th commitment']];
export const unlocked = (s: Standing) => ['sequoia', ...UNLOCKS.filter(([, k, n]) => s[k] >= n).map(u => u[0])];

/* ---------- goals per period, catch-up ---------- */
export const CATCHUP = 7;   // days you can still answer after the fact
const weekStart = (epoch: number, n: number) => n - dateOf(epoch, n).getDay();
/** Did this answer complete the current week's (or month's) goal? Returns e.g. "This week's goal" or null. */
export function periodHit(c: Commitment, n: number, epoch: number): string | null {
  const yes = (a: number, b: number) => { let k = 0; for (let i = a; i <= b; i++) if (c.answers[i] === 'yes') k++; return k; };
  if (c.kind === 'times') {
    const d = dateOf(epoch, n);
    const [a, b, lbl] = c.per === 'day' ? [n, n, "Today's goal"] : c.per === 'month'
      ? [n - d.getDate() + 1, n - d.getDate() + new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), "This month's goal"]
      : [weekStart(epoch, n), weekStart(epoch, n) + (c.per === 'fortnight' ? 13 : 6), "This week's goal"];
    return yes(a, b) >= c.times ? lbl : null;
  }
  if (c.kind === 'every') {
    const a = Math.max(c.start, weekStart(epoch, n)), b = weekStart(epoch, n) + 6;
    for (let i = a; i <= b; i++) if (isOn(c, i, epoch) && c.answers[i] !== 'yes') return null;
    return "This week's goal";
  }
  return null;
}
