import { FIRST_THINGS, ITEMS, putOn, type Item, type ItemId, type Kit } from './hoard';

/* Buying things for gold. One of each: what he already has cannot be bought again. */

/** The part of the save a shop touches. A save from before the collection has no `things`, and nobody sells to it. */
export interface Purse { gold: number; things?: ItemId[]; freshThings?: ItemId[]; kit?: Kit }
/** What it costs, or nothing if it is not for sale. */
export const costOf = (id: string): number | undefined => (ITEMS as Partial<Record<string, Item>>)[id]?.price;
export const hasThing = (s: Purse, id: ItemId) => (s.things ?? FIRST_THINGS).includes(id);
/** Says whether it worked. What is bought comes whole, even a weapon: only what is taken from a foe comes broken. */
export function buy(s: Purse, id: ItemId): boolean {
  const cost = costOf(id); if (!s.things || cost === undefined || hasThing(s, id) || s.gold < cost) return false;
  s.gold -= cost; s.things = [...s.things, id]; s.freshThings = [...(s.freshThings ?? []), id]; const free = s.kit && ITEMS[id].place === 'sack' && (['sack1', 'sack2'] as const).find((p) => !s.kit![p]); if (free) s.kit = putOn(s.kit!, free, id); // room in the sack: it goes straight in
  return true;
}
