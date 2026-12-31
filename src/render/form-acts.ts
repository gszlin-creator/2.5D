import type { FormId } from './goblin-forms';

/* What each form can do that he cannot. While he is one of them these are all he has. As in acts.ts, this says only how
   long each takes to watch and when it lands: what it does is the rules' business. All times are in seconds. */

export type Feat = 'wait' | 'belly' | 'stamp' | 'sit' | 'slam' | 'lift' | 'beat';
export type FeatMove = 'raise' | 'fell' | 'belly' | 'stamp' | 'sit' | 'cut' | 'lift' | 'tantrum';
export interface FeatAct { form: FormId; name: string; pose: readonly (readonly [FeatMove, number, number])[]; hits: readonly number[]; end: number }

/** How long he can hold the chop up, and how long he holds it if nobody says. */
export const HOLD = { least: 0.3, most: 2.4, usual: 1.4 } as const;
/** The times he bounces on whatever he is sitting on. */
const SEAT = [0.6, 1.15, 1.7, 2.2];
export const FEATS: Record<Feat, FeatAct> = {
  // held up for as long as he likes: `feat` stretches the first part
  wait: { form: 'hobgoblin', name: 'Wait For It', pose: [['raise', 0, 0.35], ['fell', 0.35, 1.2]], hits: [0.5], end: 1.2 },
  belly: { form: 'hobgoblin', name: 'Belly First', pose: [['belly', 0, 0.95]], hits: [0.3], end: 0.95 },
  stamp: { form: 'hobgoblin', name: 'Mind Your Feet', pose: [['stamp', 0, 1]], hits: [0.42], end: 1 },
  sit: { form: 'hobgoblin', name: 'Sit Down', pose: [['sit', 0, 2.9]], hits: SEAT, end: 2.9 },
  slam: { form: 'fomorelin', name: 'Both Fists', pose: [['cut', 0, 1.15]], hits: [0.48], end: 1.15 },
  lift: { form: 'fomorelin', name: 'Pick It Up', pose: [['lift', 0, 2.2]], hits: [1.46], end: 2.2 },
  beat: { form: 'fomorelin', name: 'Louder', pose: [['tantrum', 0, 1.3]], hits: [0.4], end: 1.3 },
};
/** The one he does, with the wait put in. */
export function feat(id: Feat, hold: number = HOLD.usual): FeatAct {
  const a = FEATS[id]; if (id !== 'wait') return a;
  const h = Math.min(HOLD.most, Math.max(HOLD.least, hold));
  return { ...a, pose: a.pose.map(([m, x, y], i) => [m, i ? x + h : x, y + h] as const), hits: a.hits.map((t) => t + h), end: a.end + h };
}

const ease = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, part = (k: number, a: number, b: number) => Math.min(1, Math.max(0, (k - a) / (b - a)));

/** Sitting down, k of the way through: how far he has gone towards the foe, how high he is on his way there and back, and how far round he has turned to face whoever is watching. */
export function seated(k: number) {
  const go = part(k, 0.09, 0.2), back = part(k, 0.83, 0.95);
  return { on: ease(go) * (1 - ease(back)), hop: Math.sin(go * Math.PI) + 0.6 * Math.sin(back * Math.PI), turn: ease(part(k, 0.06, 0.17)) * (1 - ease(part(k, 0.82, 0.94))), down: k > 0.2 && k < 0.83 };
}
/** What a foe goes through when it is picked up. up: how high, along: how far from where it stood to right over him, over: how far it has been tipped, from 0 upright to 1 flat on its back. */
export function lifted(k: number) {
  const rise = ease(part(k, 0.24, 0.44)), fall = part(k, 0.6, 0.66) ** 1.7, stand = ease(part(k, 0.86, 1)), bounce = Math.sin(part(k, 0.66, 0.76) * Math.PI) * 0.08;
  return { up: rise * (1 - fall) + bounce, along: rise * (1 - fall), over: rise * (1 - stand), rise, fall };
}
