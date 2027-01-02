import { type FoeId, REGIONS, type Region, type RegionId, growth, killsFor } from './data';
import type { State } from './engine';

/* Four places side by side, each with a depth of its own that never ends. Everything about how deep he is, and what depth means, is here.
   `State.mile` is the depth he is fighting at now, in `State.place`. */

/** How far he has been in one place, and his orders there. */
export interface Dive {
  /** The deepest he has reached. */ deep: number;
  /** The last landing whose boss he has beaten. 0 before the first. */ land: number;
  /** The depth he repeats. Missing while he pushes on. */ stay?: number;
  /** The boss of the next landing has been met, and is waiting. */ boss?: true;
  /** He stays because he fell, not because he was told to. */ fell?: true;
}

/** Where a boss stands in the way: 5, 10, and every ten after. */
export const isLanding = (depth: number) => depth === 5 || (depth > 0 && depth % 10 === 0);
/** More than this many depths behind his best anywhere, one win is enough for a depth. */
const BEHIND = 10;

/** How health and blows grow with depth. Ordinary foes climb a little more slowly than bosses, so that they stay beatable between landings. */
type Climb = { hp: [number, number]; dmg: [number, number] };
export const BOSSES: Climb = { hp: [1.18, 1.06], dmg: [1.12, 1.04] }, CREEPS: Climb = { hp: [1.185, 1.048], dmg: [1.12, 1.035] };
export const toughness = (id: FoeId, depth: number) => { const by = REGIONS.some((r) => r.boss === id) ? BOSSES : CREEPS; return { hp: growth(depth, ...by.hp), dmg: growth(depth, ...by.dmg) }; };

/** The depth a foe is first met at: the first four come one a depth, the others where the place says. */
const startOf = (r: Region, id: FoeId) => r.later?.[id] ?? r.foes.indexOf(id) + 1;
const all = (r: Region) => [...r.foes, ...Object.keys(r.later ?? {}) as FoeId[]];
/** Who lives in a place, down to a depth. */
export const foesAt = (r: Region, depth = Infinity) => all(r).filter((id) => startOf(r, id) <= depth);
/** Whoever is met for the first time at just this depth. */
export const newcomer = (r: Region, depth: number) => all(r).find((id) => startOf(r, id) === depth);

export const placeOf = (s: State) => REGIONS.find((r) => r.id === s.place)!;
export const diveOf = (s: State, id: RegionId = s.place): Dive => s.dives[id] ?? { deep: 1, land: 0 };
/** Places he can go to: beating a place's boss for the first time opens the next. */
export const openTo = (s: State) => REGIONS.filter((r, i) => !i || !!s.dives[r.id] || !!s.beaten?.[REGIONS[i - 1].boss]);
/** The deepest he has been anywhere. */
export const best = (s: State) => Math.max(...Object.values(s.dives).map((d) => d.deep));
/** Wins that take him a depth further. */
export const winsFor = (s: State, depth = s.mile) => (depth < best(s) - BEHIND ? 1 : killsFor(depth));
/** Whether the boss of this depth is still in the way. */
export const blocked = (s: State) => isLanding(s.mile) && s.mile > diveOf(s).land;
/** Where he is and how deep. `brief` leaves out the first word of a long name, for the top of a phone. */
export const whereOf = (s: State, brief = false) => { const { name } = placeOf(s); return `${brief && name.length > 9 ? name.split(' ').pop() : name}, depth\u00a0${s.mile}`; };

const write = (s: State, d: Dive) => { s.dives = { ...s.dives, [s.place]: d }; };
/** The boss of this depth has come out, and waits until he is sent at it. */
export function meet(s: State) { write(s, { ...diveOf(s), boss: true }); s.bossReady = true; }
/** One further down. */
export function deeper(s: State) { const d = diveOf(s); s.mile++; s.kills = 0; write(s, { ...d, deep: Math.max(d.deep, s.mile) }); }
/** The boss of this depth is beaten, and he can start from here ever after. */
export function landed(s: State) { const { boss: _, ...d } = diveOf(s); write(s, { ...d, land: Math.max(d.land, s.mile) }); s.bossReady = false; }
/** An ordinary foe has beaten him while he pushed on: up one depth, and there he stays. */
export function back(s: State) { const d = diveOf(s); if (d.stay) return; s.mile = Math.max(1, s.mile - 1); s.kills = 0; s.bossReady = false; write(s, { ...d, stay: s.mile, fell: true }); }

/** Give him his orders for a place, and be there: repeat one depth, or with none push on from the deepest. False if he cannot. */
export function order(s: State, id: RegionId, stay?: number): boolean {
  if (!openTo(s).some((r) => r.id === id)) return false; const { stay: _, fell: __, ...d } = diveOf(s, id);
  if (stay !== undefined && !(Number.isInteger(stay) && stay >= 1 && stay <= d.deep)) return false;
  const to = stay ?? d.deep; if (s.place !== id || s.mile !== to) s.kills = 0;
  s.place = id; s.mile = to; write(s, stay === undefined ? d : { ...d, stay }); s.bossReady = stay === undefined && !!d.boss; return true;
}

/* ---- Saves from when the places were one road: five rooms to a place, and round again after the last. ---- */
const ROOMS = 5, ROUND = ROOMS * REGIONS.length;
/** Who stood in each room of it, whoever lives there now. */
const ROAD: FoeId[] = ['cutpurse', 'spindle', 'phial', 'knucklebone', 'watchman', 'leechling', 'hound', 'crab', 'wisp', 'ferryman', 'knucklebone', 'crow', 'cap', 'spindle', 'toad', 'phial', 'cairn', 'crow', 'wisp', 'moth'];
/** Everyone the old road held up to a room, for what they would have taught him. */
export const metBy = (room: number) => ROAD.slice(0, Math.max(0, room - 1));
/** Every place gets the depth of the deepest room he reached there. */
export function chart(s: State) {
  if (s.dives) return; const room = s.mile, was = s.place as RegionId | undefined, here = REGIONS[Math.floor((room - 1) / ROOMS) % REGIONS.length]; s.dives = {};
  REGIONS.forEach((r, i) => {
    const first = i * ROOMS + 1; if (room < first) return;
    const deep = Math.min(room, Math.floor((room - first) / ROUND) * ROUND + first + ROOMS - 1), passed = room > deep;
    let land = passed ? deep : deep - 1; while (land > 0 && !isLanding(land)) land--;
    s.dives[r.id] = { deep, land, ...(r === here && s.bossReady && isLanding(deep) && { boss: true as const }) };
    if (room > first + ROOMS - 1) s.beaten = { ...s.beaten, [r.boss]: s.beaten?.[r.boss] || 1 };
  });
  // he was repeating an old place, or pushing on at the end of the road
  const kills = s.kills, going = !was && s.bossReady === !!s.dives[here.id]!.boss; s.place = here.id; order(s, was ?? here.id, was && s.dives[was]?.deep); if (going) s.kills = kills; else Object.assign(s, { enemy: null, bossRun: false, mode: 'walk', timer: 2.4 });
}
