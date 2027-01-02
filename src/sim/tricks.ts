// What the bosses learn further down. At depth 20 each gets one more move, and at depth 30 one of the three gives way to another.
// No trick needs one skill: each has two answers from different drawers, a strong goblin can push through, and none can leave him stuck.
import { FOES, TICK, type Cast, type FoeId, type SkillId } from './data';
import { slotOpen, type Enemy, type Event, type Fighter, type State } from './engine';

export type TrickId = 'sized' | 'tide' | 'repo' | 'roots' | 'bells' | 'backwash' | 'interest' | 'bark';
export type Told = 'buried' | 'dugOut' | 'tide' | 'ebb' | 'taken' | 'returned' | 'lent' | 'rooted' | 'unrooted' | 'toll' | 'relit' | 'tenth' | 'bark' | 'bounce' | 'chip' | 'backwash';

/** The numbers, in one place. */
export const TRICK = {
  /** Sized You Up: how long before he digs himself out with nobody helping. */ sized: { out: 14 },
  /** High Tide: how long the water stays in, and how much longer a trap holds in it. */ tide: { time: 12, traps: 2 },
  /** Repossession: how often it uses what it took, how hard, and how long before it gives it back unasked. */ repo: { every: 5, hit: 1.1, back: 12 },
  /** Deep Roots: how fast his skills rest while it has hold of him. */ roots: { rest: 0.65 },
  /** Ten Bells: candles, seconds between tolls, candles a stagger relights. */ bells: { candles: 10, every: 3, relit: 3 },
  /** Backwash: share of the fire left on it that comes back, and how long he is slowed for each second it was held. */ backwash: { fire: 1, held: 0.6 },
  /** Compound Interest: what each of his hits adds to the blow, and the most it can add. */ interest: { each: 0.05, most: 24 },
  /** Thick Bark: the most layers, the share of its health per layer a hit must reach, and what gets through of one that does not. */ bark: { most: 4, each: 0.02, through: 0.4 },
};

/** What the ribbon says of each before the first try, and while it holds in the fight. */
export const TRICKS: Record<TrickId, { name: string; hint: string; note: string; /** On its banner as it winds up, when nothing he has answers it. */ warn?: string; /** A skill that answers it just by being in his four. */ by?: SkillId }> = {
  sized: { name: 'Sized You Up', by: 'hole', hint: 'Buries him to the neck. Stop its next big move, or take the Shortcut out.', note: 'Buried. Stop its next big move.', warn: 'It is measuring him for a hole' },
  tide: { name: 'High Tide', hint: 'Fires go out and traps hold twice as long. Break it, or trap it.', note: 'No fire. Traps hold double.', warn: 'The water is coming up' },
  repo: { name: 'Repossession', hint: 'Takes one of his four and uses it. Stagger it to get it back.', note: 'It has one of his skills. Stagger it.', warn: 'It wants one of his skills' },
  roots: { name: 'Deep Roots', hint: 'Slows all his skills until it is alight. Break it, or burn it.', note: 'Rooted. Set it alight.', warn: 'Something has hold of his ankles' },
  bells: { name: 'Ten Bells', by: 'miracle', hint: 'On the tenth toll he drops. A stagger relights three. A Miracle cheats it once.', note: 'The bell is counting. Stagger it.' },
  backwash: { name: 'Backwash', hint: 'Throws what is on it back at him. Break it, or cash in first.', note: 'It is about to throw it all back.', warn: 'All of it is coming back' },
  interest: { name: 'Compound Interest', hint: 'Every hit he lands adds to one red blow. Block it, or hit seldom and hard.', note: 'Every hit adds to the red blow.', warn: 'Everything he dealt, with interest' },
  bark: { name: 'Thick Bark', hint: 'A layer each time its fire goes out. Small hits bounce. Keep it burning, or hit hard.', note: 'Bark. Burn it, or hit hard.' },
};

/** What a boss has that is not a move it winds up: it simply goes on. */
export const ALWAYS: Partial<Record<FoeId, { trick: 'bells' | 'bark'; from: number }>> = { watchman: { trick: 'bells', from: 30 }, moth: { trick: 'bark', from: 30 } };

/** A move it does not have at this depth never comes round. A number, because a save is plain JSON. */
const NEVER = 1e9;
/** Whether a foe has this move at this depth. */
export const live = (c: Cast, mile: number) => mile >= (c.from ?? 0) && mile < (c.until ?? Infinity);
/** The moves a foe winds up at this depth. */
export const castsAt = (id: FoeId, mile: number) => FOES[id].casts.filter((c) => live(c, mile));
/** Everything a boss does at this depth that the ribbon should warn of. */
export const tricksAt = (id: FoeId, mile: number): TrickId[] => [...castsAt(id, mile).flatMap((c) => (c.trick ? [c.trick] : [])), ...(ALWAYS[id] && mile >= ALWAYS[id]!.from ? [ALWAYS[id]!.trick] : [])];
/** The depth of the boss he would meet next from here. */
export const bossDepth = (mile: number) => Math.max(5, Math.ceil(mile / 5) * 5);

/** A foe as it arrives. */
export function arrive(e: Enemy, mile: number): Enemy {
  e.next = FOES[e.id].casts.map((c) => (live(c, mile) ? c.first : NEVER)); if (castsAt(e.id, mile).some((c) => c.trick === 'interest')) e.debt = 0;
  const a = ALWAYS[e.id]; if (!a || mile < a.from) return e;
  if (a.trick === 'bells') { e.candles = TRICK.bells.candles; e.toll = TRICK.bells.every; }
  if (a.trick === 'bark') e.bark = 1;
  return e;
}
/** He starts each fight free of all of it. */
export function fresh(f: Fighter) { delete f.buried; delete f.taken; delete f.rooted; delete f.mired; }

/** How much harder this blow is than the move says. */
export const owed = (e: Enemy, c: Cast) => (c.trick === 'interest' ? 1 + TRICK.interest.each * Math.min(TRICK.interest.most, e.debt ?? 0) : 1);

/** A move of its own has finished. blocked: he had the lid up for a red one, or it missed him. */
export function after(s: State, f: Fighter, e: Enemy, c: Cast, blocked: boolean, ev: Event[], rand: () => number) {
  switch (c.trick) {
    case 'sized': if (!blocked && f.hp > 0) { f.buried = TRICK.sized.out; ev.push({ t: 'trick', id: 'buried' }); } break;
    case 'tide': e.tide = TRICK.tide.time; e.burn = 0; f.alight = 0; ev.push({ t: 'trick', id: 'tide' }); break;
    case 'repo': {
      if (f.taken) break;
      const full = f.slots.flatMap((x, i) => (x && slotOpen(s, i) ? [i] : [])); if (!full.length) break;
      const slot = full[Math.floor(rand() * full.length)], skill = f.slots[slot]!.skill;
      f.taken = { slot, left: TRICK.repo.back, next: TRICK.repo.every }; ev.push({ t: 'trick', id: 'taken', skill }); break;
    }
    case 'roots': if (!(e.burn > 0)) { f.rooted = true; ev.push({ t: 'trick', id: 'rooted' }); } break;
    case 'backwash': {
      // whatever he had put on it is his now
      let amount = 0, held = 0;
      if (e.burn > 0) { amount += Math.round(e.burnPower * Math.ceil(e.burn) * TRICK.backwash.fire * 0.25); e.burn = 0; }
      if ((e.bleed ?? 0) > 0) { amount += Math.round((e.bleedPower ?? 0) * Math.ceil(e.bleed!) * 0.25); e.bleed = 0; }
      if (e.slow > 0) { held = e.slow * TRICK.backwash.held; e.slow = 0; }
      if (amount) f.hp -= Math.min(amount, Math.max(0, Math.ceil(f.hp) - 1)); // it hurts, and it is never what kills him
      if (held) f.mired = Math.max(f.mired ?? 0, held);
      if (amount || held) ev.push({ t: 'trick', id: 'backwash', n: amount });
      break;
    }
    case 'interest': e.debt = 0; break;
  }
}

/** His side of it, each tick. Returns how fast his skills rest. */
export function tick(s: State, f: Fighter, e: Enemy, dt: number, ev: Event[]): number {
  if (f.buried) { f.buried = Math.max(0, f.buried - dt); if (f.buried < 1e-6) dugOut(f, ev); }
  if (f.mired) { f.mired = Math.max(0, f.mired - dt); if (f.mired < 1e-6) delete f.mired; }
  if (f.rooted && e.burn > 0) { delete f.rooted; ev.push({ t: 'trick', id: 'unrooted' }); }
  if (e.rang) { ev.push({ t: 'trick', id: e.rang > 1 ? 'chip' : 'bounce', n: e.bark }); delete e.rang; }
  const t = f.taken;
  if (t) {
    t.left -= dt; t.next -= dt;
    if (t.left < 1e-6) give(f, ev);
    else if (t.next < 1e-6 && !(e.stagger > 0)) { t.next = TRICK.repo.every; const amount = Math.max(1, Math.round(e.dmg * TRICK.repo.hit * (f.guard > 0 ? 0.15 : 1))); f.hp -= amount; ev.push({ t: 'trick', id: 'lent', n: amount, skill: f.slots[t.slot]?.skill }); }
  }
  return (f.rooted ? TRICK.roots.rest : 1) * (f.mired ? 0.6 : 1);
}
/** Out of the ground, whoever did it: a stagger, time, or the Shortcut. */
export const dugOut = (f: Fighter, ev: Event[]) => { if (f.buried === undefined) return; delete f.buried; ev.push({ t: 'trick', id: 'dugOut' }); };
const give = (f: Fighter, ev: Event[]) => { if (!f.taken) return; const skill = f.slots[f.taken.slot]?.skill; delete f.taken; ev.push({ t: 'trick', id: 'returned', skill }); };

/** Buried to the neck: nothing to swing with. */
export const stuck = (f: Fighter) => f.buried !== undefined;
/** Whether the boss has this one of his four. */
export const gone = (f: Fighter, slot: number) => f.taken?.slot === slot;
/** Whether it has this skill. */
export const took = (f: Fighter, skill: SkillId) => !!f.taken && f.slots[f.taken.slot]?.skill === skill;

/** It reels, however that came about. */
export function staggered(f: Fighter, e: Enemy, ev: Event[]) {
  dugOut(f, ev); give(f, ev);
  if (e.tide) { delete e.tide; ev.push({ t: 'trick', id: 'ebb' }); }
  if (e.candles && e.candles < TRICK.bells.candles) { e.candles = Math.min(TRICK.bells.candles, e.candles + TRICK.bells.relit); ev.push({ t: 'trick', id: 'relit', n: e.candles }); }
}

/** The tenth bell, for the second time in one fight: no Miracle helps with that. */
export const claimed = (e: Enemy) => !!e.knell && !!e.cheated;
/** He has got up again after all, and out of any hole he was in. Always true. */
export function saved(f: Fighter, e: Enemy) { delete f.buried; if (e.knell) { delete e.knell; e.cheated = true; } return true; }

/** Its side of it, each tick that it is on its feet. */
export function foe(f: Fighter, e: Enemy, ev: Event[]) {
  if (e.tide) {
    e.tide = Math.max(0, e.tide - TICK); e.burn = 0;
    // a trap set in the water holds for longer
    if (e.slow > (e.wasSlow ?? 0) + 1e-6) e.slow += (e.slow - (e.wasSlow ?? 0)) * (TRICK.tide.traps - 1);
    if (e.tide < 1e-6) { delete e.tide; ev.push({ t: 'trick', id: 'ebb' }); }
  }
  e.wasSlow = e.slow;
  if (e.bark !== undefined) {
    const lit = e.burn > 0;
    if (e.barkLit && !lit && e.bark < TRICK.bark.most) { e.bark++; ev.push({ t: 'trick', id: 'bark', n: e.bark }); }
    e.barkLit = lit;
  }
  // he is up again after the tenth: the bell begins again
  if (e.candles === 0 && f.hp > 0) { e.candles = TRICK.bells.candles; e.toll = TRICK.bells.every; ev.push({ t: 'trick', id: 'relit', n: e.candles }); }
  if (e.candles && f.hp > 0) {
    e.toll = (e.toll ?? TRICK.bells.every) - TICK;
    if (e.toll < 1e-6) {
      e.toll = TRICK.bells.every; e.candles--;
      if (e.candles <= 0) { f.hp = 0; e.knell = true; ev.push({ t: 'trick', id: 'tenth' }); } else ev.push({ t: 'trick', id: 'toll', n: e.candles });
    }
  }
}

/** What gets through its bark, and what each hit adds to what he owes. */
export function through(e: Enemy, dealt: number): number {
  if (e.debt !== undefined) e.debt++;
  if (!e.bark || e.burn > 0 || e.stagger > 0) return dealt;
  // a heavy blow breaks a plate away, down to the one it was born with; a small one knocks on it
  if (dealt >= e.maxHp * TRICK.bark.each * e.bark) { if (e.bark > 1) { e.bark--; e.rang = 2; } return dealt; }
  e.rang = Math.max(e.rang ?? 0, 1); return Math.max(1, Math.round(dealt * TRICK.bark.through));
}

/** What to say over its health bar while a trick has hold of the fight. */
export function noteOf(f: Fighter, e: Enemy): string | null {
  if (f.buried !== undefined) return TRICKS.sized.note;
  if (f.taken) return TRICKS.repo.note;
  if (e.cast && FOES[e.id].casts[e.cast.i]?.trick === 'backwash') return TRICKS.backwash.note;
  if (e.candles === 0) return 'That was ten.';
  if (e.candles && e.candles <= 6) return `${e.candles === 1 ? 'One candle' : `${e.candles} candles`} left. Stagger it.`;
  if (f.rooted) return TRICKS.roots.note;
  if (e.tide) return TRICKS.tide.note;
  if (e.bark && !(e.burn > 0)) return `${e.bark > 1 ? `${e.bark} plates` : 'One plate'}. Burn it, or hit hard.`;
  if ((e.debt ?? 0) >= 8) return TRICKS.interest.note;
  return null;
}
