import { type SkillId, TICK } from './data';
import { type Enemy, type Event, type Fighter, type State, type Status, hurt, maxHp, mend, might, stagger } from './engine';
import { dugOut } from './tricks';

/* The thirteen skills George wrote on 2 January, each found at a depth of one place. They are written here and only called from agreed.ts, which is called
   from engine.ts. What each does is the sentence in library.ts; the numbers are set against the balance tests and are his to change. */

export const PEPPER = { hit: 1.6, burn: 4 }, LOG = { more: 3, most: 15, hotter: 1.25, cap: 3 }, RITES = { hit: 3, held: 2.5 }, SHROOM = { heal: 0.3, time: 5 };
export const KNOCK = { hold: 3, each: 1.5, most: 9 }, PROP = { slab: 4, lump: 1.2, every: 4 }, SEED = { hits: 3, sizes: 4, heal: 0.03, burst: 8 };
export const PLATE = { time: 5, base: 2, each: 0.8, most: 12 }, RINGER = 2, MIRACLE = { hp: 0.4, rest: 90, lie: 1 }, BIGGER = 9, JACKPOT = [0, 1.5, 3.5, 12], HOLE = 1.5;

/** How many of burning, trapped and staggered the foe is: the reels of the Jackpot. */
export const reels = (e: Enemy) => +(e.burn > 0) + +(e.slow > 0) + +(e.stagger > 0);

/** Whether he would use one of these by himself. Null when it is none of these, or has nothing of its own to say. */
export function mayUse(f: Fighter, e: Enemy, id: SkillId): boolean | null {
  switch (id) {
    case 'log': return e.burn > 0;
    case 'prop': return !e.roof;
    case 'seed': return !e.seed;
    case 'plate': return !f.plate;
    case 'ringer': return !((f.ringer ?? 0) > 0);
    case 'miracle': return false; // it is always on, and there is nothing to do
    case 'jackpot': return reels(e) > 0;
    default: return null;
  }
}
/** What a tap cannot do without: a fire to feed, a reel to light. Miracle is never used at all. */
export const lacks = (f: Fighter, e: Enemy, id: SkillId) => id === 'miracle' || (id === 'log' && !(e.burn > 0)) || (id === 'jackpot' && !reels(e)) || (id === 'prop' && !!e.roof) || (id === 'seed' && !!e.seed) || (id === 'plate' && !!f.plate);

/** One of these landing. Null when the skill is none of these. */
export function landed(s: State, f: Fighter, e: Enemy, id: SkillId, blade: number, manual: boolean, ev: Event[], left: Status[]): { amount: number; flare: boolean } | null {
  switch (id) {
    case 'pepper': { const amount = hurt(e, blade * PEPPER.hit, 'lantern'); if (!(e.burn > 0)) left.push('burning'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, blade * 0.55); e.burn = Math.max(e.burn, PEPPER.burn); return { amount, flare: false }; }
    case 'log': { e.burn = Math.min(LOG.most, e.burn + LOG.more); e.burnPower = Math.min(might(s) * 0.55 * LOG.cap, e.burnPower * LOG.hotter); return { amount: 0, flare: e.burnPower >= might(s) * 0.55 * LOG.cap - 1e-6 }; }
    case 'hole': {
      // down a hole as the violet move comes, and up under the foe
      dugOut(f, ev); const amount = hurt(e, blade * HOLE, 'crush'), was = !!e.cast; if (e.hp > 0 && was) { ev.push({ t: 'broken' }); stagger(s, e, manual, ev); }
      return { amount, flare: was };
    }
    case 'rites': { const held = e.slow > 0; return { amount: hurt(e, blade * RITES.hit * (held ? RITES.held : 1), 'crush'), flare: held }; }
    case 'shroom': mend(s, f, maxHp(s) * SHROOM.heal, ev); f.double = SHROOM.time; return { amount: 0, flare: false };
    case 'knock': { const n = e.hands ?? 0, hold = Math.min(KNOCK.most, KNOCK.hold + KNOCK.each * n); e.hands = n + 1; if (!(e.slow > 0)) left.push('trapped'); e.slow = Math.max(e.slow, hold); return { amount: 0, flare: n >= 2 }; }
    case 'prop': e.roof = PROP.every; return { amount: hurt(e, blade * PROP.slab, 'crush'), flare: true };
    case 'seed': e.seed = { size: 0, hits: 0 }; return { amount: 0, flare: false };
    case 'plate': f.plate = { left: PLATE.time, coins: 0, lamp: blade }; return { amount: 0, flare: false };
    case 'ringer': f.ringer = RINGER; return { amount: 0, flare: false };
    case 'bigger': return { amount: hurt(e, blade * BIGGER, 'crush'), flare: true };
    case 'jackpot': { const n = reels(e); return { amount: hurt(e, blade * JACKPOT[n], 'blade'), flare: n === 3 }; }
    default: return null;
  }
}

/** Time passing in a fight: the roof keeps coming down, the plate is held out and then swung, the mushroom wears off. */
export function tick(s: State, f: Fighter, e: Enemy, dt: number, ev: Event[]) {
  if ((f.double ?? 0) > 0) f.double = Math.max(0, f.double! - dt);
  if (e.roof && e.hp > 0 && (e.roof -= dt) <= 0) { e.roof = PROP.every; ev.push({ t: 'land', id: 'prop', amount: hurt(e, might(s) * PROP.lump, 'crush'), flare: false }); }
  if (f.plate && (f.plate.left -= dt) <= 0) { const p = f.plate; delete f.plate; if (e.hp > 0) ev.push({ t: 'land', id: 'plate', amount: hurt(e, p.lamp * (PLATE.base + PLATE.each * p.coins), 'crush'), flare: true }); }
}

/** One of his blows has landed on the foe: a coin on the plate, and the seed is a hit nearer its next size. */
export function hit(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  if (f.plate && f.plate.coins < PLATE.most) { f.plate.coins++; ev.push({ t: 'coin', n: f.plate.coins }); }
  const d = e.seed; if (!d || e.hp <= 0) return;
  if (++d.hits < SEED.hits) return; d.hits = 0; d.size++; mend(s, f, maxHp(s) * SEED.heal, ev);
  if (d.size >= SEED.sizes) { delete e.seed; ev.push({ t: 'land', id: 'seed', amount: hurt(e, might(s) * SEED.burst, 'blade'), flare: true }); } else ev.push({ t: 'grew', size: d.size });
}

/** Seeing double: the other him swings as well. */
export const twice = (f: Fighter) => (f.double ?? 0) > 0;
/** A big blow is coming and something dressed as him is standing there. It takes it. */
export function decoy(f: Fighter, e: Enemy) { if (!((f.ringer ?? 0) > 0)) return; f.ringer!--; e.miss = Math.max(e.miss ?? 0, 1); }
/** He has fallen with Miracle in his four and it rested: up he gets. */
export function rise(s: State, ev: Event[]): boolean {
  const f = s.party[0]; if (f.hp > 0 || !f.slots.some((x) => x?.skill === 'miracle') || (f.cds.miracle ?? 0) > 0) return false;
  f.hp = Math.round(maxHp(s) * MIRACLE.hp); f.cds.miracle = MIRACLE.rest; f.laid = MIRACLE.lie; f.casting = null; s.used = { ...s.used, miracle: (s.used?.miracle ?? 0) + 1 }; ev.push({ t: 'risen' }); return true;
}
/** He lies where he fell for a moment before the Miracle stands him up, and for that moment nothing in the fight moves: no blow, no wind-up, no clock. */
export function lying(f: Fighter) { if (!((f.laid ?? 0) > 0)) return false; f.laid = Math.max(0, f.laid! - TICK); if (f.laid < 1e-6) delete f.laid; return true; }
/** A new foe: the plate and the double go with the old one, the scarecrow stays standing. */
export function fresh(f: Fighter) { delete f.plate; f.double = 0; }
