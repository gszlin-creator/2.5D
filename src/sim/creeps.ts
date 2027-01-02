import { FOES, type RegionId, TICK } from './data';
import type { Enemy, Event, Fighter, State } from './engine';

/* Harder creeps. George chose the gentler of two versions, 2 Jan 2027. Every number for it is in CREEPS, so that one line changes it.
   A creep has more health, softer blows and pays more, a depth asks fewer wins, and from a depth on every creep of a place shares one trait. Bosses are left alone. */

export type Trait = 'armoured' | 'damp' | 'slippery' | 'nasty';
export const CREEPS = {
  /** Set to false and creeps are as they were in 0.43, wins per depth included. */
  on: true,
  hp: 1.5, dmg: 0.7, reward: 1.4,
  /** Wins to clear a depth: depths 1 to 5, 6 to 10, 11 to 15, and deeper. */
  wins: [3, 5, 8, 10], was: [5, 10, 15, 20],
  /** The depth traits start at, and which one each place has. */
  from: 10, at: { chapel: 'armoured', undercroft: 'damp', pit: 'nasty', rootvault: 'slippery' } as Partial<Record<RegionId, Trait>>,
  /** Armoured: what a blade or a fist does, and what fire does. Damp: how many times as fast a fire runs down. Slippery: traps and staggers shrugged off in a fight. Nasty: seconds a blow adds to one of his skills' rest. */
  armoured: [0.75, 1.1], damp: 2, slippery: 1, nasty: 1,
};
export const TRAITS: Record<Trait, { name: string; text: string }> = {
  armoured: { name: 'Armoured', text: 'Blades and fists do a quarter less. Fire does a little more.' },
  damp: { name: 'Damp', text: 'Fires on it burn down twice as fast.' },
  slippery: { name: 'Slippery', text: 'Shrugs off the first trap or stagger of the fight.' },
  nasty: { name: 'Nasty', text: 'Each blow it lands adds a second to the rest of one of his skills.' },
};

/** Wins that take him a depth further. */
export const wins = (depth: number) => (CREEPS.on ? CREEPS.wins : CREEPS.was)[Math.min(3, Math.max(0, Math.ceil(depth / 5) - 1))];
/** The trait every creep of this place has at this depth, if any. */
export const traitAt = (place: RegionId, depth: number): Trait | undefined => (CREEPS.on && depth >= CREEPS.from ? CREEPS.at[place] : undefined);

/** A creep has just arrived: it is made tougher and gentler, and is told its trait. A boss is left as it was. */
export function arrive(s: State, e: Enemy, ev: Event[]) {
  if (!CREEPS.on || FOES[e.id].boss) return;
  const left = e.hp / e.maxHp; e.maxHp = Math.round(e.maxHp * CREEPS.hp); e.hp = Math.round(e.maxHp * left); e.dmg *= CREEPS.dmg; // one that Next, Please sent in hurt stays as hurt
  const t = traitAt(s.place, s.mile); if (!t) return; e.trait = t; if (t === 'slippery') e.slips = CREEPS.slippery; ev.push({ t: 'trait', id: t, what: 'named' });
}
/** What it pays, beside what it did before. */
export const pays = (e: Enemy) => (CREEPS.on && !FOES[e.id].boss ? CREEPS.reward : 1);
/** What its plates do to a blow: a blade, fire, or something dropped on it. */
export const plated = (e: Enemy, by: 'blade' | 'lantern' | 'crush') => (e.trait !== 'armoured' || by === 'crush' ? 1 : CREEPS.armoured[by === 'blade' ? 0 : 1]);
/** How fast a fire on it runs down. */
export const dries = (e: Enemy) => (e.trait === 'damp' ? CREEPS.damp : 1);
/** Its turn is starting: a slippery one wriggles out of the first thing that holds it. */
export function tick(e: Enemy, ev: Event[]) {
  if (!e.slips || !(e.slow > TICK || e.stagger > TICK)) return;
  e.slips--; e.slow = 0; e.stagger = 0; if (!e.slips) delete e.slips; ev.push({ t: 'trait', id: 'slippery', what: 'did' });
}
/** Its blow has landed on him: a nasty one leaves the skill nearest ready a second further off, or the first of his four if all are ready. */
export function struck(f: Fighter, e: Enemy, amount: number, ev: Event[]) {
  if (e.trait !== 'nasty' || amount <= 0) return;
  const four = f.slots.flatMap((x) => (x ? [x.skill] : [])); if (!four.length) return;
  const resting = four.filter((k) => (f.cds[k] ?? 0) > 0).sort((a, b) => f.cds[a]! - f.cds[b]!), k = resting[0] ?? four[0];
  f.cds[k] = (f.cds[k] ?? 0) + CREEPS.nasty; ev.push({ t: 'trait', id: 'nasty', what: 'did' });
}
