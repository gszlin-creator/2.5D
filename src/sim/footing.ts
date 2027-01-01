import { BOSS_EVERY, FOES, REGIONS, TOUGHER, type FoeId, type RegionId, growth, roomOf } from './data';

/* How tough an ordinary foe is, and where. Bosses keep their own climb (TOUGHER) and are what stops him. Everyone else climbs more slowly
   than he grows, so that getting stronger can be seen on the road and not only in a number. */

/** How a creep's health and blows grow from room to room: gentler than a boss's, before the bend and after it. */
export const CREEPS = { hp: [1.165, 1.05], dmg: [1.12, 1.035] } as const;
/** A new place hits hard, and by its last room he is on top of it: one share for each of its five rooms. */
export const EASE = [1.35, 1.15, 1, 0.9, 0.8];
/** The first place has nobody stronger to have been, so it opens gently. */
export const easeIn = (mile: number) => (mile <= BOSS_EVERY ? Math.min(1, EASE[roomOf(mile) - 1]) : EASE[roomOf(mile) - 1]);
/** What a foe's health and blows are multiplied by in this room. */
export const toughness = (id: FoeId, mile: number) => (FOES[id].boss ? { hp: growth(mile, ...TOUGHER.hp), dmg: growth(mile, ...TOUGHER.dmg) } : { hp: growth(mile, ...CREEPS.hp) * easeIn(mile), dmg: growth(mile, ...CREEPS.dmg) * easeIn(mile) });

/** The room a cleared place stays at: its own last one, the last time he beat the boss there. It never grows again until he comes by a floor further down. */
export function leftAt(mile: number, id: RegionId): number {
  const lap = BOSS_EVERY * REGIONS.length, last = (REGIONS.findIndex((r) => r.id === id) + 1) * BOSS_EVERY;
  return last + lap * Math.max(0, Math.floor((mile - 1 - last) / lap));
}
/** What a foe in a cleared place pays, next to one in his deepest room. They fall faster there, so an hour comes to nearly as much, and what the place is good for tips it. */
export const OLD_PAY = 0.6;
