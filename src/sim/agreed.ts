import { type FoeId, type SkillId, FOES, WEAPONS } from './data';
import { SPOTS } from './work';
import { has } from './cards';
import * as found from './found';
export { again, aside, decoy, loaded, lying, quick, rise, twice } from './found';
import { type Enemy, type Event, type Fighter, type State, type Status, deed, give, hurry, hurt, maxHp, mend, might, rand, stagger, twist } from './engine';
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

/** The bottles. Glue Pot: seconds it holds. Bad Eggs: seconds they slow a wind-up, how slow, and how hard they go off on a burning foe. Swig: seconds nothing knocks him about. */
const GLUE = 4, EGGS = { time: 6, slow: 0.5, bang: 5, again: 10 }, SWIG = 5;
/** What was in a bottle. Wrong Bottle throws any two of them. */
export type Bottle = 'fire' | 'coals' | 'glue' | 'eggs';
const BOTTLES: Bottle[] = ['fire', 'coals', 'glue', 'eggs'], BOTTLE_OF: Partial<Record<SkillId, Bottle>> = { kindle: 'fire', coals: 'coals', glue: 'glue', eggs: 'eggs' };
/** Bottles thrown before he thinks to drink one, and kinds in one fight before he stops reading labels. */
const THROWN = 50, SORTS = 3;
/** The bottle that follows one. Any of them, unless Lucky Dip keeps it different from the one before. */
const another = (s: State, last: Bottle): Bottle => { const from = has(s, 'lucky-dip') ? BOTTLES.filter((b) => b !== last) : BOTTLES; return from[Math.floor(rand(s) * from.length)]; };
/** Down in One: Swig takes no time. */
export const instant = (s: State, id: SkillId) => id === 'swig' && has(s, 'down-in-one');

/** One bottle breaking on the foe, whoever threw it and why. Plain versions: what his twists and habits do to Lit Bottle and Hot Coals stays with those skills. */
function smash(s: State, e: Enemy, b: Bottle, lamp: number, left: Status[]): { amount: number; flare: boolean } {
  switch (b) {
    case 'fire': { const amount = hurt(e, lamp * 0.8, 'lantern'); if (!(e.burn > 0)) left.push('burning'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, lamp * 0.55); e.burn = Math.max(e.burn, 6); return { amount, flare: false }; }
    case 'coals': { const lit = e.burn > 0, amount = hurt(e, lamp * 2, 'lantern'); if (lit) { e.burn = Math.max(6, e.burn); e.burnPower *= 2; left.push('hotter'); } return { amount, flare: lit }; }
    case 'glue': { const amount = hurt(e, lamp * 0.6, 'lantern'), time = GLUE + (has(s, 'still-tacky') ? 2 : 0); if (!(e.slow > 0)) left.push('trapped'); e.slow = Math.max(e.slow, time); e.glue = time; e.gluey = true; e.coats = twist(s, 'glue') === 0 ? 2 : 1; delete e.again; return { amount, flare: false }; }
    case 'eggs': {
      const lit = e.burn > 0, amount = hurt(e, lamp * (lit ? EGGS.bang : 1), 'lantern'), tw = twist(s, 'eggs'); e.eggs = EGGS.time; if (e.hp > 0) left.push('delayed');
      if (tw === 1) e.blind = Math.max(1, e.blind ?? 0); // Lingering: its next hit is softened
      if (lit && has(s, 'vintage')) e.burn = Math.max(e.burn, EGGS.again); // Vintage: the fire's time starts again
      if (lit && tw === 0 && e.hp > 0) { e.stagger = Math.max(e.stagger, 2); breaking(s, e); e.cast = null; left.push('staggered'); } // Whole Dozen
      return { amount, flare: lit };
    }
  }
}

/** Whether he would use one of these now, beyond its rule. Null when the skill is none of these. */
export function mayUse(s: State, f: Fighter, e: Enemy, id: SkillId): boolean | null {
  switch (id) {
    case 'nail': return (e.nails ?? 0) < box(s);
    case 'keep': return !!e.chip;
    case 'rat': return !((f.rat ?? 0) > 0);
    case 'straw': return !((f.snapped ?? 0) > 0);
    case 'low': case 'eggs': case 'wrong': return true;
    case 'glue': return !((e.glue ?? 0) > 0);
    case 'swig': return !!f.bottle;
    case 'alight': return !((f.alight ?? 0) > 0);
    case 'douse': return e.burn > 0 || (twist(s, 'douse') === 1 && (f.alight ?? 0) > 0);
    case 'blaze': return about(f, e) > 0;
    case 'kettle': return (f.kettle ?? 0) >= KETTLE.full; // left alone he waits for it to boil; told to, he bangs it as it is
    case 'screw': return built(f, e) > 0 || twist(s, 'screw') === 1;
    case 'run': return true;
    case 'next': return e.hp <= might(s) * NEXT.hit * (has(s, 'take-a-number') ? NEXT.more : 1) * 1.2;
    default: return found.mayUse(f, e, id);
  }
}

/** What a skill cannot do without, even when he is told to use it: Souvenir needs a bit to have come off, and Swig a bottle to have been thrown. */
export const lacks = (f: Fighter, e: Enemy, id: SkillId) => (id === 'keep' && !e.chip) || (id === 'swig' && !f.bottle) || (id === 'screw' && !built(f, e) && !TOECAP.on) || found.lacks(f, e, id) || (id === 'blaze' && !about(f, e)) || (id === 'douse' && !(e.burn > 0) && !(f.alight ?? 0));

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
    case 'alight': f.alight = ALIGHT.time; f.scorched = 0; return { amount: 0, flare: false };
    case 'douse': {
      const tw = twist(s, 'douse'); if (e.burn > 0 && tw === 0) e.ember = e.burnPower / 2; // Embers: it comes back when the smoke clears
      e.burn = 0; e.miss = Math.max(e.miss ?? 0, 2 + +has(s, 'thick-smoke')); left.push('fooled');
      if (tw === 1 && (f.alight ?? 0) > 0) { f.alight = 0; mend(s, f, f.scorched ?? 0, ev); f.scorched = 0; } // Pat Himself Down
      return { amount: 0, flare: false };
    }
    case 'blaze': {
      // whatever is about goes up: each thing adds to the fire, and does something of its own
      const n = about(f, e), tw = twist(s, 'blaze'); let amount = 0;
      if ((e.nails ?? 0) > 0) { amount += hurt(e, blade * NAIL * e.nails!, 'lantern'); e.nails = 0; }
      if ((f.rat ?? 0) > 0) amount += hurt(e, blade * 1.5, 'lantern');
      if ((e.glue ?? 0) > 0) { amount += hurt(e, blade * 1.5, 'lantern'); e.glue = 1e-3; }
      if (f.slots.some((x) => x?.skill === 'kettle')) f.kettle = KETTLE.full;
      if (!(e.burn > 0)) left.push('burning'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, blade * 0.55 * (1 + 0.5 * n)); e.burn = Math.max(e.burn, 6 + (has(s, 'furniture') ? 2 * n : 0));
      if (tw === 0) { f.alight = Math.max(f.alight ?? 0, 6); f.scorched ??= 0; } // Him Too
      if (tw === 1) hurry(f, id, 2 * n); // Controlled Burn
      return { amount, flare: n >= 2 };
    }
    case 'kettle': { const boil = f.kettle ?? 0; return { amount: boiled(s, f, e, blade, left), flare: boil >= KETTLE.full }; }
    case 'run': { const t = e.pinned ?? 0, held = Math.min(RUN.most, t + (has(s, 'already-running') ? Math.min(2, t) : 0)); if (held >= RUN.most / 2 && twist(s, 'run') === 0 && e.stagger > 0) e.stagger += 1; return { amount: hurt(e, blade * (RUN.base + RUN.each * held), 'blade'), flare: held >= RUN.most / 2 }; }
    case 'next': { const amount = hurt(e, blade * NEXT.hit * (has(s, 'take-a-number') ? NEXT.more : 1), 'blade'); if (e.hp <= 0) { s.shove = true; if (twist(s, 'next') === 1) f.cds.bonk = 0; } return { amount, flare: e.hp <= 0 }; }
    case 'screw': {
      // everything he has built goes off now: the rat's bites all at once, the wire, the trap's jaws, the kettle as it is, the glue
      const n = built(f, e), tw = twist(s, 'screw'), k = has(s, 'kicked-it-twice') ? 1.25 : 1, sooner = (x: SkillId) => { if (tw === 0 && f.cds[x]) f.cds[x] = Math.max(0, f.cds[x]! - 5); }; let amount = 0;
      if (!n) { amount = hurt(e, blade * 1.5, 'blade'); if (e.hp > 0) { if (e.cast) ev.push({ t: 'broken' }); stagger(s, e, manual, ev); } return { amount, flare: false }; } // Steel Toecap
      if ((f.rat ?? 0) > 0) { amount += hurt(e, might(s) * RAT.bite * Math.ceil(f.rat!) * k, 'blade'); f.rat = 0; sooner('rat'); }
      if (e.slow > 0) { amount += hurt(e, blade * 0.8 * e.slow * k, 'crush'); e.slow = 0; sooner('frost'); }
      if ((f.kettle ?? 0) > 0 && f.slots.some((x) => x?.skill === 'kettle')) { amount += boiled(s, f, e, blade * k, left); sooner('kettle'); }
      if ((e.glue ?? 0) > 0) { e.glue = 1e-3; if (e.again) e.again *= k; sooner('glue'); }
      if (f.wire && e.hp > 0) { f.wire = false; sooner('wire'); if (e.cast) ev.push({ t: 'broken' }); stagger(s, e, manual, ev); }
      return { amount, flare: n >= 2 };
    }
    case 'glue': return smash(s, e, 'glue', blade, left);
    case 'eggs': return smash(s, e, 'eggs', blade, left);
    case 'wrong': { const one = twist(s, 'wrong') === 1 && f.bottle ? f.bottle : BOTTLES[Math.floor(rand(s) * BOTTLES.length)]; f.second = { bottle: another(s, one), left: 1, lamp: blade, more: twist(s, 'wrong') === 0 ? 1 : 0 }; f.bottle = one; return smash(s, e, one, blade, left); }
    case 'swig': {
      const b = f.bottle, tw = twist(s, 'swig'), again = tw === 0 ? 1.5 : 1; let amount = 0; // Second Glass: and again, at half strength
      if (tw === 1) mend(s, f, maxHp(s) * 0.1, ev); // Chaser
      if (b === 'fire' || b === 'coals') { amount = hurt(e, blade * 4 * again, 'lantern'); if (!(e.burn > 0)) left.push('burning'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, blade * 0.55); e.burn = Math.max(e.burn, 6); }
      if (b === 'glue') f.cover = Math.max(f.cover ?? 0, SWIG * again);
      if (b === 'eggs' && e.hp > 0) { if (e.cast) ev.push({ t: 'broken' }); stagger(s, e, manual, ev); e.stagger *= again; }
      return { amount, flare: false };
    }
    default: return found.landed(s, f, e, id, blade, manual, ev, left);
  }
}

/** What the nails in a foe add to a blow that drives them in. They are spent by it. */
export function driven(e: Enemy, id: SkillId, blade: number): number {
  const n = e.nails ?? 0; if (!n || !DRIVES.includes(id)) return 0; e.nails = 0; return hurt(e, blade * NAIL * n, 'blade');
}

/** After any skill of his has landed: what the glue catches, and what he learns from throwing bottles. */
export function after(s: State, f: Fighter, e: Enemy, id: SkillId, amount: number, ev: Event[]) {
  found.after(s, f, e, id, amount, ev);
  if (id === 'bonk' && e.hp <= 0 && !s.learnt?.includes('next') && (s.butts = (s.butts ?? 0) + 1) >= BUTTS) { delete s.butts; deed(s, 'next', ev); }
  if (e.gluey && amount && id !== 'glue' && id !== 'wrong') { e.again = (e.again ?? 0) + amount; if ((e.coats = (e.coats ?? 1) - 1) <= 0) e.gluey = false; }
  const b = BOTTLE_OF[id]; if (!b && id !== 'wrong') return; if (b) f.bottle = b;
  f.kinds = [...new Set([...(f.kinds ?? []), ...(b ? [b] : [])])]; if (f.kinds.length >= SORTS) deed(s, 'wrong', ev);
  if (!s.learnt?.includes('swig') && (s.thrown = (s.thrown ?? 0) + (b ? 1 : 2)) >= THROWN) { delete s.thrown; deed(s, 'swig', ev); }
}
/** How fast a big move winds up: half as fast through the smell of the eggs. */
export const windup = (e: Enemy) => ((e.eggs ?? 0) > 0 ? EGGS.slow : 1);

/** Every tenth of a second of a fight, before he does anything. */
export function tick(s: State, f: Fighter, e: Enemy, dt: number, ev: Event[]) {
  found.tick(s, f, e, dt, ev);
  if (e.slow > 0 && !e.wasHeld) { e.wasHeld = true; did(s, 'wire', ev); }
  if (e.burn > 0 && !e.wasLit) { e.wasLit = true; if (!s.learnt?.includes('alight') && (s.lit = (s.lit ?? 0) + 1) >= LIT) { delete s.lit; deed(s, 'alight', ev); } }
  if (e.ember && !e.miss) { e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, e.ember); e.burn = Math.max(e.burn, 6); delete e.ember; }
  if ((f.alight ?? 0) > 0) {
    // his own fire: it costs him unless he is Used to It, and Cosy will not let it finish him
    f.alight = Math.max(0, f.alight! - dt); const tw = twist(s, 'alight'), full = maxHp(s), cost = tw === 0 && f.hp < full / 2 ? 0 : Math.min(full * ALIGHT.cost * dt, has(s, 'cosy') ? Math.max(0, f.hp - 1) : f.hp);
    f.hp -= cost; f.scorched = (f.scorched ?? 0) + cost; if (tw === 1) for (const x of f.slots) if (x && f.cds[x.skill]) f.cds[x.skill] = Math.max(0, f.cds[x.skill]! - dt * 0.25); // Warm Hands
  }
  TOECAP.on = twist(s, 'screw') === 1;
  e.pinned = e.slow > 0 || e.stagger > 0 ? (e.pinned ?? 0) + dt : e.burn > 0 && twist(s, 'run') === 1 ? (e.pinned ?? 0) + dt / 2 : 0; // Long Corridor: burning counts too, at half
  // Whistle: once full it goes off by itself on the foe's next big move, and stops it
  if (e.cast && (f.kettle ?? 0) >= KETTLE.full && twist(s, 'kettle') === 0 && f.slots.some((x) => x?.skill === 'kettle')) { const left: Status[] = [], amount = boiled(s, f, e, might(s), left); if (e.hp > 0) { ev.push({ t: 'broken' }); stagger(s, e, false, ev); } ev.push({ t: 'land', id: 'kettle', amount, flare: true, ...(e.hp > 0 && left.length && { left }) }); }
  if (f.slots.some((x) => x?.skill === 'kettle')) f.kettle = Math.min(KETTLE.full, (f.kettle ?? 0) + dt * (e.burn > 0 ? KETTLE.hot : 1));
  if (!s.learnt?.includes('screw') && built(f, e) >= 2) deed(s, 'screw', ev);
  if ((e.eggs ?? 0) > 0) e.eggs = Math.max(0, e.eggs! - dt);
  if ((e.glue ?? 0) > 0 && e.burn > 0 && twist(s, 'glue') === 1) e.burn += dt; // Flammable: the fire does not run down while the glue holds
  if ((e.glue ?? 0) > 0) { e.glue = Math.max(0, e.glue! - dt); if (e.glue < 1e-6) { e.glue = 0; e.gluey = false; if (e.again && e.hp > 0) ev.push({ t: 'spike', amount: hurt(e, e.again, 'crush') }); delete e.again; } }
  if (f.second) { f.second.left -= dt; if (f.second.left < 1e-6) { const { bottle, lamp, more } = f.second, left: Status[] = []; delete f.second; if (more) f.second = { bottle: another(s, bottle), left: 1, lamp, more: more - 1 }; if (e.hp > 0) { const a = smash(s, e, bottle, lamp, left); f.bottle = bottle; ev.push({ t: 'land', id: 'wrong', amount: a.amount, flare: a.flare, ...(e.hp > 0 && left.length && { left }) }); } } }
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
  found.wound(s, f, id);
  if (id === 'rat' || !((f.rat ?? 0) > 0)) return;
  // Over-wound: past full it springs, bites once very hard, and starts again
  if (twist(s, 'rat') === 1 && f.rat! + RAT.wind > RAT.most) { f.rat = RAT.first; if (e.hp > 0) ev.push({ t: 'spike', amount: hurt(e, might(s) * RAT.bite * SPRING, 'blade') }); } else f.rat = Math.min(RAT.most, f.rat! + RAT.wind);
}
/** How hard a plain swing lands after Last Straw. */
export const swingBy = (s: State, f: Fighter) => ((f.snapped ?? 0) > 0 && twist(s, 'straw') !== 0 ? FEEBLE : 1); // The Good Half keeps his swings
/** A new foe: nothing he built or broke for the last one is left. */
export function fresh(f: Fighter) { found.fresh(f); f.alight = 0; f.scorched = 0; f.rat = 0; f.snapped = 0; delete f.second; delete f.bottle; f.kinds = []; }

/** A blow of his has landed on a foe that was winding up a big move. Ten of those teach Low Blow. */
export function caught(s: State, e: Enemy, ev: Event[]) {
  if ((s.party[0].alight ?? 0) > 0) catches(s, e); // his swings and skills burn too
  found.hit(s, s.party[0], e, ev);
  if (!e.cast || s.learnt?.includes('low')) return; if ((s.lows = (s.lows ?? 0) + 1) >= LOWS) { delete s.lows; deed(s, 'low', ev); }
}
/** He has blocked a big move: something can be snapped off, and ten of those teach Souvenir. */
export function blockedBig(s: State, e: Enemy, ev: Event[]) {
  e.chip = true; e.pair = twist(s, 'keep') === 0; found.blocked(s, s.party[0], e);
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

/** Kettle: seconds to a full boil, what the bang is worth empty and for each second boiled, and how much faster it boils over a burning foe. It goes on boiling from one foe to the next. */
export const KETTLE = { full: 12, base: 2, each: 0.7, hot: 2 };
const bang = (boil: number) => KETTLE.base + KETTLE.each * Math.min(KETTLE.full, boil);
/** Run-Up: what it is worth at a standing start, for each second the foe has been held, and the most seconds that count. */
export const RUN = { base: 2, each: 1.2, most: 8 };
/** Next, Please: the charge, what the next foe has left of its health, and how long it is staggered. A boss is only staggered. */
export const NEXT = { hit: 4, hurt: 0.75, daze: 2.5, more: 1.25, trap: 4 }, BUTTS = 10, SUPPERS_FOR_KETTLE = 10;
/** How many of his contraptions are out: the rat, the wire, a trap on the foe, glue on the foe. The kettle is not counted; it is always on. */
export const built = (f: Fighter, e: Enemy) => +((f.rat ?? 0) > 0) + +!!f.wire + +(e.slow > 0) + +((e.glue ?? 0) > 0);
/** A new foe steps up. If the last one was knocked into it, it starts hurt and staggered. */
export function arrive(s: State, e: Enemy | null) {
  if (e && s.handed) { const p = s.handed; delete s.handed; e.burn = p.time; e.burnPower = p.power; }
  if (!s.shove || !e) return; delete s.shove; e.stagger = NEXT.daze; if (twist(s, 'next') === 0) e.slow = Math.max(e.slow, NEXT.trap); if (!FOES[e.id].boss) e.hp = Math.round(e.maxHp * NEXT.hurt); }
/** What he has done outside a fight that teaches a skill. Asked whenever the depths are. */
export function earned(s: State, ev: Event[]) {
  const away = Object.entries(s.hauled ?? {}).reduce((n, [k, v]) => n + (k !== 'quay' && SPOTS[k as keyof typeof SPOTS]?.job === 'forage' ? v ?? 0 : 0), 0);
  if (away >= DEEDS.glue!) deed(s, 'glue', ev); if ((s.worked?.dig ?? 0) >= DEEDS.timber!) deed(s, 'timber', ev); if ((s.alone ?? 0) >= DEEDS.still!) deed(s, 'still', ev);
  // every weapon but the cleaver came to him broken, so one that is whole now was mended, whenever that was
  const whole = (s.things ?? []).filter((k) => k !== 'cleaver' && ITEMS[k]?.place === 'hand' && !s.broken?.includes(k)).length; if (whole >= DEEDS.straw!) deed(s, 'straw', ev);
  for (const k of ['sand', 'lean', 'straw', 'spin', 'wire'] as const) if ((s.deeds?.[k] ?? 0) >= DEEDS[k]!) deed(s, k, ev);

  if (!s.learnt?.includes('douse') && (s.hauled?.quay ?? 0) >= FISHED) deed(s, 'douse', ev);
  if (!s.learnt?.includes('kettle') && Object.values(s.cooked ?? {}).reduce((n, k) => n + (k ?? 0), 0) >= SUPPERS_FOR_KETTLE) deed(s, 'kettle', ev); }
/** Steel Toecap lets the kick be used with nothing built. Asked where the state is not to hand, so it is set as the fight is stepped. */
const TOECAP = { on: false };
/** The kettle goes off with whatever boil it has. Scalding sets the foe alight; Lid On keeps half the boil. */
function boiled(s: State, f: Fighter, e: Enemy, blade: number, left: Status[]): number {
  const boil = f.kettle ?? 0, amount = hurt(e, blade * bang(boil), 'lantern'); f.kettle = has(s, 'lid-on') ? boil / 2 : 0;
  if (twist(s, 'kettle') === 1 && e.hp > 0) { if (!(e.burn > 0)) left.push('burning'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, blade * 0.55); e.burn = Math.max(e.burn, 6); }
  return amount;
}
/** Also On Fire: seconds he burns, the share of his health it costs each second, and how long whatever touches him burns. */
export const ALIGHT = { time: 10, cost: 0.015, catch: 4 }, LIT = 100, FISHED = 20;
/** The foe catches from him. */
function catches(s: State, e: Enemy) { e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, might(s) * 0.55); e.burn = Math.max(e.burn, ALIGHT.catch); }
/** A blow of the foe's has landed on him. */
export function struck(s: State, f: Fighter, e: Enemy, ev?: Event[]) { found.struck(s, f, ev); if ((f.alight ?? 0) > 0 && e.hp > 0) catches(s, e); }
/** How many things are about for Everything Burns to light: the rat, the glue, the kettle, the nails. */
export const about = (f: Fighter, e: Enemy) => +((f.rat ?? 0) > 0) + +((e.glue ?? 0) > 0) + +f.slots.some((x) => x?.skill === 'kettle') + +((e.nails ?? 0) > 0);
/** A foe has fallen. Burning, it counts towards Pass It On, and passes its fire on if he has that with him. */
export function fell(s: State, e: Enemy, ev: Event[]) {
  const f = s.party[0];
  if (WEAPONS[s.kit.hand as keyof typeof WEAPONS]?.grip === 'two') did(s, 'spin', ev);
  if (e.burn > 0 && (f.rat ?? 0) > 0 && (e.glue ?? 0) > 0) deed(s, 'blaze', ev);
  if (!(e.burn > 0)) return;
  if (has(s, 'pass-it-on')) s.handed = { power: e.burnPower, time: Math.max(3, e.burn) }; // a habit of the Arsonist drawer: bought, and at work while the drawer is open
}

/** Skills are found, not bought. What each of the ones points used to buy asks of him: violet moves that caught him, falls, weapons mended, foes finished two-handed, foes trapped, hauls away from the quay, digs, and seconds left alone. */
export const DEEDS: Partial<Record<SkillId, number>> = { sand: 3, lean: 5, straw: 3, spin: 50, wire: 25, glue: 50, timber: 50, still: 8 * 3600 };
/** He has done one more of what a deed counts. The skill is his the moment the count is reached. */
export function did(s: State, id: SkillId, ev: Event[]) { if (s.learnt?.includes(id) || !DEEDS[id]) return; const n = (s.deeds?.[id] ?? 0) + 1; s.deeds = { ...s.deeds, [id]: n }; if (n >= DEEDS[id]!) deed(s, id, ev); }
