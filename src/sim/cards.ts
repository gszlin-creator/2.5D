import type { FoeId } from './data';
import type { State } from './engine';

/* What the filing cabinet means in a fight: whether a card is his, what a slot's level brings, and what each form may do. */
const sets = new WeakMap<string[], { n: number; of: Set<string> }>();
/** Whether a card has been unlocked, by the name it has in a save. Asked many times a tick, so the answer is kept until his cards change. */
export function has(s: State, card: string): boolean {
  const all = s.cards; if (!all?.length) return false;
  let k = sets.get(all); if (!k || k.n !== all.length) sets.set(all, k = { n: all.length, of: new Set(all) }); return k.of.has(card);
}

/** What each level of a slot adds to whatever is in it. */
export const PLACE_GAIN = 0.06;
/** Levels at which a slot also changes what it does: its skill is ready when a fight starts, and rests a fifth less. */
export const BREAK_AT = { ready: 5, quick: 10 };
/** The rare things those levels ask for, and who has them. */
export const RARE_FROM: Partial<Record<FoeId, string>> = { watchman: 'The Sexton’s Ledger', ferryman: 'A Page the Undertow Swallowed' };

/** The two things he can turn into. While he is one of them he has only its own moves. */
export type FormId = 'hob' | 'fomor';
export type MoveId = 'wait' | 'belly' | 'stamp' | 'sit' | 'slam' | 'lift' | 'beat';
/** In seconds: rest, cast until the first blow of it lands, and end until he can do anything else, as long as it takes to watch in render/form-acts.ts. hits: each blow as a multiple of a plain swing. */
export const MOVES: Record<MoveId, { name: string; text: string; rest: number; cast: number; end: number; hits: number[] }> = {
  wait: { name: 'Wait For It', text: 'A chop that hits harder the longer he winds up.', rest: 2.4, cast: 0.8, end: 1.5, hits: [5] },
  belly: { name: 'Belly First', text: 'Takes a big move on the belly for half damage, and bounces the foe back.', rest: 6, cast: 0.3, end: 1, hits: [] },
  stamp: { name: 'Mind Your Feet', text: 'A stamp. The next chop lands twice.', rest: 5, cast: 0.4, end: 1, hits: [2.5] },
  sit: { name: 'Sit Down', text: 'Sits on the foe, which is trapped and hurt more every second.', rest: 8, cast: 0.6, end: 2.9, hits: [1.5, 2.5, 3.5, 5] },
  slam: { name: 'Both Fists', text: 'Heavy, and it staggers.', rest: 2.8, cast: 0.5, end: 1.2, hits: [7] },
  lift: { name: 'Pick It Up', text: 'Lifts the foe and hits the floor with it, bosses included. It stops a big move.', rest: 6, cast: 1.5, end: 2.2, hits: [11] },
  beat: { name: 'Louder', text: 'Beats his chest. Every hit after it is stronger until he changes back.', rest: 4, cast: 0.4, end: 1.3, hits: [] },
};
/** takes: how much of a blow gets through. moves: in the order he reaches for them. */
export const FORM_RULES: Record<FormId, { time: number; takes: number; moves: MoveId[] }> = {
  hob: { time: 12, takes: 0.8, moves: ['belly', 'sit', 'stamp', 'wait'] },
  fomor: { time: 10, takes: 0.7, moves: ['lift', 'beat', 'slam'] },
};
