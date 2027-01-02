import type { FoeId, SkillId } from './data';
import { type Enemy, type Event, type Fighter, type State, type Status, cut, deed, give, hurry, hurt, might } from './engine';
import { ITEMS } from './hoard';

/* The skills George agreed on 31 December, as they come into the game. Each is written here and only called from engine.ts, which keeps the order of a fight.
   What each does is the sentence in library.ts; the numbers are set against the balance tests and are his to change. */

/** Rusty Nail: how many can be in a foe at once, what each adds when it is driven in, and the blows that drive them. */
export const NAILS = 5, NAIL = 1.6;
const DRIVES: SkillId[] = ['bonk', 'timber', 'low', 'straw', 'keep'];
/** Low Blow: how much harder it lands on a foe winding up. */
const LOW = 3;
/** Last Straw: seconds of quick Scrapping and feeble swings, and how feeble. */
export const SNAPPED = 8, FEEBLE = 0.4;
const SCRAPPING: SkillId[] = ['nail', 'guard', 'sand', 'low', 'keep', 'straw'];
/** Wind-Up Rat: seconds it runs when set down, how far another skill winds it, the most it holds, and each bite. */
const RAT = { first: 6, wind: 2.5, most: 9, bite: 0.55 };
/** What it takes to be taught the two that come from doing. */
const LOWS = 10, BLOCKS = 10;

/** Souvenir: the bit that comes off each foe with a big move to block, and what it does when he hits the foe with it. Names and effects are drafts until George has rewritten them. */
export type Bit = 'daze' | 'edge' | 'hole' | 'plank' | 'bleed' | 'quick' | 'coins' | 'fire';
export const BITS: Partial<Record<FoeId, { name: string; does: Bit; text: string }>> = {
  spindle: { name: 'the clapper', does: 'daze', text: 'It stays staggered 2 seconds longer.' },
  knucklebone: { name: 'a rib', does: 'edge', text: 'The next skill that does damage hits twice as hard.' },
  watchman: { name: 'the edge of his spade', does: 'hole', text: 'Traps him for 4 seconds.' },
  crab: { name: 'a plank', does: 'plank', text: 'Goes straight through the shell.' },
  ferryman: { name: 'a barnacle', does: 'bleed', text: 'It bleeds for 6 seconds.' },
  cairn: { name: 'a good rock', does: 'daze', text: 'It stays staggered 2 seconds longer.' },
  crow: { name: 'a tail feather', does: 'quick', text: 'His other skills are ready 3 seconds sooner.' },
  toad: { name: 'a fistful of coins', does: 'coins', text: 'Hits twice as hard.' },
  moth: { name: 'a dry branch', does: 'fire', text: 'Sets it alight for 6 seconds.' },
};

/** Whether he would use one of these now, beyond its rule. Null when the skill is none of these. */
export function mayUse(f: Fighter, e: Enemy, id: SkillId): boolean | null {
  switch (id) {
    case 'nail': return (e.nails ?? 0) < NAILS;
    case 'keep': return !!e.chip;
    case 'rat': return !((f.rat ?? 0) > 0);
    case 'straw': return !((f.snapped ?? 0) > 0);
    case 'low': return true;
    default: return null;
  }
}

/** One of these landing. Null when the skill is none of these. */
export function landed(s: State, f: Fighter, e: Enemy, id: SkillId, blade: number, manual: boolean, ev: Event[], left: Status[]): { amount: number; flare: boolean } | null {
  switch (id) {
    case 'nail': { const amount = hurt(e, might(s) * 0.8, 'blade'); e.nails = Math.min(NAILS, (e.nails ?? 0) + 1); return { amount, flare: false }; }
    case 'low': { const flare = !!e.cast; return { amount: hurt(e, blade * 2.5 * (flare ? LOW : 1), 'blade'), flare }; }
    case 'keep': {
      const bit = BITS[e.id]?.does ?? 'daze'; e.chip = false;
      const amount = hurt(e, blade * 5 * (bit === 'coins' ? 2 : 1), bit === 'plank' ? 'crush' : 'blade'); if (e.hp <= 0) return { amount, flare: true };
      if (bit === 'daze' && e.stagger > 0) e.stagger += 2;
      if (bit === 'edge') { f.sharp = Math.max(1, f.sharp ?? 0); f.edge = Math.max(2, f.edge ?? 0); }
      if (bit === 'hole') e.slow = Math.max(e.slow, 4);
      if (bit === 'bleed') { cut(e, 6, might(s) * 0.9); left.push('bleeding'); }
      if (bit === 'quick') hurry(f, id, 3);
      if (bit === 'fire') { if (!(e.burn > 0)) e.burnPower = might(s) * 0.55; e.burn = Math.max(e.burn, 6); }
      return { amount, flare: true };
    }
    case 'straw': {
      const amount = hurt(e, blade * 12, 'blade'), hand = s.kit.hand; f.snapped = SNAPPED;
      // the weapon's own skill goes off with it, rested or not
      if (e.hp > 0 && ITEMS[hand].rest && !s.broken?.includes(hand)) give(s, f, e, hand, manual, ev);
      return { amount, flare: false };
    }
    case 'rat': f.rat = RAT.first; return { amount: 0, flare: false };
    default: return null;
  }
}

/** What the nails in a foe add to a blow that drives them in. They are spent by it. */
export function driven(e: Enemy, id: SkillId, blade: number): number {
  const n = e.nails ?? 0; if (!n || !DRIVES.includes(id)) return 0; e.nails = 0; return hurt(e, blade * NAIL * n, 'blade');
}

/** Every tenth of a second of a fight, before he does anything. */
export function tick(s: State, f: Fighter, e: Enemy, dt: number, ev: Event[]) {
  if ((f.snapped ?? 0) > 0) { f.snapped = Math.max(0, f.snapped! - dt); for (const k of SCRAPPING) if ((f.cds[k] ?? 0) > 0) f.cds[k] = Math.max(0, f.cds[k]! - dt); }
  if ((f.rat ?? 0) > 0) { const was = Math.ceil(f.rat! - 1e-6); f.rat = Math.max(0, f.rat! - dt); if (Math.ceil(f.rat - 1e-6) < was && e.hp > 0) ev.push({ t: 'spike', amount: hurt(e, might(s) * RAT.bite, 'blade') }); }
}
/** He has begun a skill: the rat is wound by every one but itself. */
export function wound(f: Fighter, id: SkillId) { if (id !== 'rat' && (f.rat ?? 0) > 0) f.rat = Math.min(RAT.most, f.rat! + RAT.wind); }
/** How hard a plain swing lands after Last Straw. */
export const swingBy = (f: Fighter) => ((f.snapped ?? 0) > 0 ? FEEBLE : 1);
/** A new foe: nothing he built or broke for the last one is left. */
export function fresh(f: Fighter) { f.rat = 0; f.snapped = 0; }

/** A blow of his has landed on a foe that was winding up a big move. Ten of those teach Low Blow. */
export function caught(s: State, e: Enemy, ev: Event[]) {
  if (!e.cast || s.learnt?.includes('low')) return; if ((s.lows = (s.lows ?? 0) + 1) >= LOWS) { delete s.lows; deed(s, 'low', ev); }
}
/** He has blocked a big move: something can be snapped off, and ten of those teach Souvenir. */
export function blockedBig(s: State, e: Enemy, ev: Event[]) {
  e.chip = true; if (s.learnt?.includes('keep')) return; if ((s.blocks = (s.blocks ?? 0) + 1) >= BLOCKS) { delete s.blocks; deed(s, 'keep', ev); }
}
