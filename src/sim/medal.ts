import type { Event, State } from './engine';
import { pageOf, wants, type Seal } from './library';

/* How the medal over his head fills. It used to fill from plain swings, which a good set of four replaces with skills, so the better he played the less
   he turned. Now the Hobgoblin's fills from the states he works with, and the Fomorelin's from what he stands up to. Out of a hundred. */

/** put: a state newly on the foe. cash: a skill landing on a state it wanted. swing: a plain swing, so that it is never dead. answer: a big move blocked or broken. hit: any blow that lands on him, and hurt: as much again for one that took all his health. */
export const FILL = { put: 12, cash: 12, swing: 2, answer: 30, hit: 4, hurt: 50 };

type Held = Record<Seal, boolean>;
/** The four states the game shows, before he and the foe have their turn. */
export const held = (s: State): Held => { const e = s.enemy!; return { burn: e.burn > 0, trap: e.slow > 0, stagger: e.stagger > 0, sharp: (s.party[0].sharp ?? 0) > 0 }; };

/** What a tenth of a second was worth to the Hobgoblin's medal: every state that was not there before, and every skill that found the one it wanted. */
export function worked(was: Held, s: State, ev: Event[]): number {
  const now = held(s); let n = 0;
  for (const k of Object.keys(now) as (keyof Held)[]) if (now[k] && !was[k]) n += FILL.put;
  for (const q of ev) if (q.t === 'land' && !q.move) { const p = q.gift ? undefined : pageOf(q.id); if (q.flare || (p && wants(p).some((t) => was[t]))) n += FILL.cash; }
  return n;
}
/** What it was worth to the Fomorelin's, on top of the blows he took: every big move he blocked or broke. */
export const stood = (ev: Event[]): number => FILL.answer * ev.filter((q) => q.t === 'broken' || (q.t === 'foeHeavy' && q.blocked)).length;
