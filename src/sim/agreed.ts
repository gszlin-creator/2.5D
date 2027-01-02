import { type FoeId, type SkillId, FOES } from './data';
import { has } from './cards';
import { type Enemy, type Event, type Fighter, type State, type Status, deed, give, hurry, hurt, might, stagger, twist } from './engine';
import { ITEMS } from './hoard';

/* The skills George agreed on 31 December, as they come into the game. Each is written here and only called from engine.ts, which keeps the order of a fight.
   What each does is the sentence in library.ts; the numbers are set against the balance tests and are his to change. */

/** Rusty Nail: how many can be in a foe at once, what each adds when it is driven in, and the blows that drive them. */
export const NAILS = 5, NAIL = 1.6;
/** Whole Box, his habit at mark 5, holds two more. */
const box = (s: State) => NAILS + 2 * +has(s, 'whole-box');
const DRIVES: SkillId[] = ['bonk', 'timber', 'low', 'straw', 'keep'];
/** Low Blow: how much harder it lands on a foe winding up. */
const LOW = 3;
/** Last Straw: seconds of quick Scrapping and feeble swings, and how feeble. */
export const SNAPPED = 8, FEEBLE = 0.4;
const SCRAPPING: SkillId[] = ['nail', 'guard', 'sand', 'low', 'keep', 'straw'];
/** Wind-Up Rat: seconds it runs when set down, how far another skill winds it, the most it holds, and each bite. */
const RAT = { first: 6, wind: 2.5, most: 9, bite: 0.55 }, SPRING = 8;
/** What it takes to be taught the two that come from doing. */
const LOWS = 10, BLOCKS = 10;

/** Souvenir: what he snaps off a foe is one of four kinds, and the kind says what it does when he hits the foe with it. A new foe needs only its kind: the name is for the page, and a plain one stands in. */
export type Bit = 'heavy' | 'hooked' | 'dry' | 'shiny';
export const KINDS: Record<Bit, { name: string; text: string }> = {
  heavy: { name: 'a heavy bit', text: 'Staggers it.' },
  hooked: { name: 'a hooked bit', text: 'Traps it for 4 seconds.' },
  dry: { name: 'a dry bit', text: 'Sets it alight for 6 seconds.' },
  shiny: { name: 'a shiny bit', text: 'His other skills are ready 3 seconds sooner.' },
};
export const BITS: Partial<Record<FoeId, { kind: Bit; name?: string }>> = {
  spindle: { kind: 'heavy', name: 'the clapper' }, cairn: { kind: 'heavy', name: 'a good rock' },
  watchman: { kind: 'hooked', name: 'the edge of his spade' }, ferryman: { kind: 'hooked', name: 'a barnacle' },
  moth: { kind: 'dry', name: 'a dry branch' }, crab: { kind: 'dry', name: 'a plank' },
  crow: { kind: 'shiny', name: 'a tail feather' }, toad: { kind: 'shiny', name: 'a fistful of coins' }, knucklebone: { kind: 'shiny', name: 'a rib' },
  dragonfruit: { kind: 'dry', name: 'a scorched scale' },
  pew: { kind: 'heavy', name: 'a hymn book' }, evensong: { kind: 'shiny', name: 'a high note' }, grotesque: { kind: 'heavy', name: 'a lump of roof' },
  soak: { kind: 'hooked', name: 'his chain' }, coffin: { kind: 'dry', name: 'the lid' },
  notice: { kind: 'hooked', name: 'the small print' }, prop: { kind: 'heavy', name: 'a bit of ceiling' },
};
/** The bit a foe gives up: its kind, and what to call it. */
export const bitOf = (foe: FoeId) => { const b = BITS[foe] ?? { kind: 'heavy' as Bit }; return { kind: b.kind, name: b.name ?? KINDS[b.kind].name, text: KINDS[b.kind].text }; };

/** Whether he would use one of these now, beyond its rule. Null when the skill is none of these. */
export function mayUse(s: State, f: Fighter, e: Enemy, id: SkillId): boolean | null {
  switch (id) {
    case 'nail': return (e.nails ?? 0) < box(s);
    case 'keep': return !!e.chip;
    case 'rat': return !((f.rat ?? 0) > 0);
    case 'straw': return !((f.snapped ?? 0) > 0);
    case 'low': return true;
    default: return null;
  }
}

/** What a skill cannot do without, even when he is told to use it: Souvenir needs a bit to have come off. */
export const lacks = (f: Fighter, e: Enemy, id: SkillId) => id === 'keep' && !e.chip;

/** One of these landing. Null when the skill is none of these. */
export function landed(s: State, f: Fighter, e: Enemy, id: SkillId, blade: number, manual: boolean, ev: Event[], left: Status[]): { amount: number; flare: boolean } | null {
  switch (id) {
    case 'nail': { const amount = hurt(e, might(s) * 0.8, 'blade'); e.nails = Math.min(box(s), (e.nails ?? 0) + 1); return { amount, flare: false }; }
    case 'low': {
      const flare = lowNow(s, e), tw = twist(s, id), amount = hurt(e, blade * 2.5 * (flare ? LOW : 1), 'blade');
      if (flare && tw === 0) e.blind = Math.max(1, e.blind ?? 0); // Winded: the big move that follows is softened
      if (flare && tw === 1) hurry(f, id, 3); // While You're Busy
      return { amount, flare };
    }
    case 'keep': {
      const { kind } = bitOf(e.id), more = has(s, 'on-the-shelf') ? 1.5 : 1; // On the Shelf: every souvenir works half as well again
      if (e.pair) e.pair = false; else e.chip = false; // Matching Pair snapped off two
      const amount = hurt(e, blade * 5, 'blade'); if (e.hp <= 0) return { amount, flare: true };
      if (kind === 'heavy') { if (e.cast) ev.push({ t: 'broken' }); stagger(s, e, manual, ev); e.stagger *= more; }
      if (kind === 'hooked') e.slow = Math.max(e.slow, 4 * more);
      if (kind === 'dry') { if (!(e.burn > 0)) e.burnPower = might(s) * 0.55; e.burn = Math.max(e.burn, 6 * more); }
      if (kind === 'shiny') hurry(f, id, 3 * more);
      return { amount, flare: true };
    }
    case 'straw': {
      const amount = hurt(e, blade * 12, 'blade'), hand = s.kit.hand; f.snapped = SNAPPED;
      // the weapon's own skill goes off with it, rested or not
      if (e.hp > 0 && ITEMS[hand].rest && !s.broken?.includes(hand)) { give(s, f, e, hand, manual, ev); f.rests = { ...f.rests, [hand]: ITEMS[hand].rest! }; } // and it rests from the start
      if (e.hp > 0 && twist(s, id) === 1) { if (e.cast) ev.push({ t: 'broken' }); stagger(s, e, manual, ev); } // Splinters Everywhere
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
  if ((e.spent ?? 0) > 0) e.spent = Math.max(0, e.spent! - dt);
  if ((f.snapped ?? 0) > 0) {
    f.snapped = Math.max(0, f.snapped! - dt); for (const k of SCRAPPING) if ((f.cds[k] ?? 0) > 0) f.cds[k] = Math.max(0, f.cds[k]! - dt);
    if (!f.snapped && has(s, 'spare') && f.rests?.[s.kit.hand]) f.rests = { ...f.rests, [s.kit.hand]: 0 }; // Spare: he brought two
  }
  if ((f.rat ?? 0) > 0) {
    // Good Spring winds down a third slower, and it still bites once a second
    const slow = has(s, 'good-spring') ? 1.5 : 1, was = Math.ceil(f.rat! * slow - 1e-6); f.rat = Math.max(0, f.rat! - dt / slow);
    if (Math.ceil(f.rat * slow - 1e-6) < was && e.hp > 0) { ev.push({ t: 'spike', amount: hurt(e, might(s) * RAT.bite, 'blade') }); if (twist(s, 'rat') === 0 && e.slow > 0) e.slow += 1; } // Sharp Little Teeth hold a trap shut
  }
}
/** He has begun a skill: the rat is wound by every one but itself. */
export function wound(s: State, f: Fighter, e: Enemy, id: SkillId, ev: Event[]) {
  if (id === 'rat' || !((f.rat ?? 0) > 0)) return;
  // Over-wound: past full it springs, bites once very hard, and starts again
  if (twist(s, 'rat') === 1 && f.rat! + RAT.wind > RAT.most) { f.rat = RAT.first; if (e.hp > 0) ev.push({ t: 'spike', amount: hurt(e, might(s) * RAT.bite * SPRING, 'blade') }); } else f.rat = Math.min(RAT.most, f.rat! + RAT.wind);
}
/** How hard a plain swing lands after Last Straw. */
export const swingBy = (s: State, f: Fighter) => ((f.snapped ?? 0) > 0 && twist(s, 'straw') !== 0 ? FEEBLE : 1); // The Good Half keeps his swings
/** A new foe: nothing he built or broke for the last one is left. */
export function fresh(f: Fighter) { f.rat = 0; f.snapped = 0; }

/** A blow of his has landed on a foe that was winding up a big move. Ten of those teach Low Blow. */
export function caught(s: State, e: Enemy, ev: Event[]) {
  if (!e.cast || s.learnt?.includes('low')) return; if ((s.lows = (s.lows ?? 0) + 1) >= LOWS) { delete s.lows; deed(s, 'low', ev); }
}
/** He has blocked a big move: something can be snapped off, and ten of those teach Souvenir. */
export function blockedBig(s: State, e: Enemy, ev: Event[]) {
  e.chip = true; e.pair = twist(s, 'keep') === 0;
  if (twist(s, 'nail') === 0 && e.nails) { ev.push({ t: 'spike', amount: hurt(e, might(s) * NAIL * e.nails, 'blade') }); e.nails = 0; } // Bent Ones: the lid drives them in
  if (s.learnt?.includes('keep')) return; if ((s.blocks = (s.blocks ?? 0) + 1) >= BLOCKS) { delete s.blocks; deed(s, 'keep', ev); }
}
/** Whether a Low Blow would land on a wind-up now. Lower, his habit at mark 5, also counts the second after a big move has landed. */
export const lowNow = (s: State, e: Enemy) => !!e.cast || (has(s, 'lower') && (e.spent ?? 0) > 0);
/** A big move of the foe's has just ended. */
export function over(e: Enemy) { e.spent = 1; }
/** A move of the foe's is about to be broken. Gift Shop: a violet one leaves a bit behind as well. */
export function breaking(s: State, e: Enemy) { if (e.cast && FOES[e.id].casts[e.cast.i]?.kind === 'channel' && twist(s, 'keep') === 1) e.chip = true; }
/** Tetanus: every nail in a foe makes it swing a little slower. */
export const stiff = (s: State, e: Enemy) => 1 + (twist(s, 'nail') === 1 ? 0.05 * (e.nails ?? 0) : 0);
