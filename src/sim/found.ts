import { FOES, SKILLS, type SkillId, TICK } from './data';
import { has } from './cards';
import { type Enemy, type Event, type Fighter, type State, type Status, hurry, hurt, maxHp, mend, might, stagger, twist } from './engine';
import { dugOut } from './tricks';

/* The thirteen skills George wrote on 2 January, each found at a depth of one place. They are written here and only called from agreed.ts, which is called
   from engine.ts. What each does is the sentence in library.ts; the numbers are set against the balance tests and are his to change. */

export const PEPPER = { hit: 1.6, burn: 4 }, LOG = { more: 3, most: 15, hotter: 1.25, cap: 3 }, RITES = { hit: 3, held: 2.5 }, SHROOM = { heal: 0.3, time: 5 };
export const KNOCK = { hold: 3, each: 1.5, most: 9 }, PROP = { slab: 4, lump: 1.2, every: 4 }, SEED = { hits: 3, sizes: 4, heal: 0.03, burst: 8 };
export const PLATE = { time: 5, base: 2, each: 0.8, most: 12 }, RINGER = 2, MIRACLE = { hp: 0.4, rest: 90, lie: 1 }, BIGGER = 9, JACKPOT = [0, 1.5, 3.5, 12], HOLE = 1.5;

/** What the twists and the mark-5 habits of these thirteen change. Drafts George has read; every number here is his to change. */
export const MORE = { pepper: 6, cap: 4, sooner: 3, dug: 3, amen: 2, echo: 0.5, half: 0.5, taste: 7, complaint: 0.8, pin: 0.5, dust: 1, lumps: 3, creeper: 2, fingers: 2, gift: 8, deep: 7, prickly: 1, hats: 3, miracle: 60, teeth: 3, pays: 5, loaded: 4 };
const carries = (f: Fighter, id: SkillId) => f.slots.some((x) => x?.skill === id);
const grip = (s: State, e: Enemy, hold: number, left?: Status[]) => { if (!(e.slow > 0)) left?.push('trapped'); e.slow = Math.max(e.slow, hold); if (twist(s, 'knock') === 0) e.grip = e.hands; };
/** The neighbours are woken: more hands and a longer hold each time in a fight. Regulars start one knock in. */
function knock(s: State, e: Enemy, left?: Status[]) { const n = e.hands ?? +has(s, 'regulars'); e.hands = n + 1; grip(s, e, Math.min(KNOCK.most, KNOCK.hold + KNOCK.each * n), left); return n; }
/** Large Print and Dinner Is Served: he reads, and rings, in half the time. */
export const quick = (s: State, id: SkillId) => ((id === 'rites' && has(s, 'large-print')) || (id === 'bigger' && has(s, 'dinner-is-served')) ? 0.5 : 1);
/** Loaded: what it takes off the Jackpot's rest. How long a Miracle rests, which no mark or slot changes. */
export const loaded = (s: State, id: SkillId) => (id === 'jackpot' && has(s, 'loaded') ? MORE.loaded : 0), again = (s: State) => (has(s, 'regular-miracle') ? MORE.miracle : MIRACLE.rest);
/** Which reels are lit: burning, trapped, staggered. Hold keeps the ones that lit on the last pull. */
const lit = (f: Fighter, e: Enemy) => (+(e.burn > 0) | (+(e.slow > 0) << 1) | (+(e.stagger > 0) << 2)) | (f.reels ?? 0);
const count = (bits: number) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);

/** How many reels the Jackpot would light if he pulled it now. */
export const reels = (f: Fighter, e: Enemy) => count(lit(f, e));

/** Whether he would use one of these by himself. Null when it is none of these, or has nothing of its own to say. */
export function mayUse(f: Fighter, e: Enemy, id: SkillId): boolean | null {
  switch (id) {
    case 'log': return e.burn > 0;
    case 'prop': return !e.roof;
    case 'seed': return !e.seed;
    case 'plate': return !f.plate;
    case 'ringer': return !((f.ringer ?? 0) > 0);
    case 'miracle': return false; // it is always on, and there is nothing to do
    case 'jackpot': return reels(f, e) > 0;
    default: return null;
  }
}
/** What a tap cannot do without: a fire to feed, a reel to light. Miracle is never used at all. */
export const lacks = (f: Fighter, e: Enemy, id: SkillId) => id === 'miracle' || (id === 'log' && !(e.burn > 0)) || (id === 'jackpot' && !lit(f, e)) || (id === 'prop' && !!e.roof) || (id === 'seed' && !!e.seed) || (id === 'plate' && !!f.plate);

/** One of these landing. Null when the skill is none of these. */
export function landed(s: State, f: Fighter, e: Enemy, id: SkillId, blade: number, manual: boolean, ev: Event[], left: Status[]): { amount: number; flare: boolean } | null {
  switch (id) {
    case 'pepper': {
      const amount = hurt(e, blade * PEPPER.hit, 'lantern'), tw = twist(s, id); if (!(e.burn > 0)) left.push('burning'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, blade * 0.55);
      e.burn = Math.max(e.burn, burnOf(s), tw === 0 ? e.slow : 0); // Seeds In: it burns as long as the trap holds
      if (tw === 1) f.breath = 2; // Hot Breath: the blow after this one
      return { amount, flare: false };
    }
    case 'log': {
      const cap = might(s) * 0.55 * (has(s, 'dry-store') ? MORE.cap : LOG.cap), tw = twist(s, id); e.burn = Math.min(LOG.most, e.burn + LOG.more); e.burnPower = Math.min(cap, e.burnPower * LOG.hotter);
      const flare = e.burnPower >= might(s) * 0.55 * LOG.cap - 1e-6;
      if (tw === 0) e.miss = Math.max(e.miss ?? 0, 1); // Green Wood: it smokes
      if (tw === 1 && flare) f.stacked = true; // Stacked Neatly
      return { amount: 0, flare };
    }
    case 'hole': {
      // down a hole as the violet move comes, and up under the foe
      dugOut(f, ev); // and out of the ground, if he was buried in it
      const amount = hurt(e, blade * HOLE, 'crush'), c = e.cast ? FOES[e.id].casts[e.cast.i] : null, tw = twist(s, id), was = !!c && c.kind !== 'heavy';
      if (e.hp > 0 && was) { ev.push({ t: 'broken' }); stagger(s, e, manual, ev); if (has(s, 'knows-the-way')) f.cds.hole = Math.max(0, (f.cds.hole ?? 0) - MORE.sooner); }
      const behind = e.hp > 0 && !!c && c.kind === 'heavy' && tw === 0; if (behind) e.miss = Math.max(e.miss ?? 0, 1); // Back Door: the red blow lands where he was
      if (tw === 1 && e.hp > 0 && (was || !c)) { if (!(e.slow > 0)) left.push('trapped'); e.slow = Math.max(e.slow, MORE.dug); } // Dug It Earlier
      return { amount, flare: was || behind };
    }
    case 'rites': { const tw = twist(s, id), held = e.slow > 0 || (tw === 0 && e.burn > 0); if (tw === 1 && e.slow > 0) e.slow += MORE.amen; return { amount: hurt(e, blade * RITES.hit * (held ? RITES.held : 1), 'crush'), flare: held }; }
    case 'shroom': mend(s, f, maxHp(s) * SHROOM.heal * (twist(s, id) === 1 ? MORE.half : 1), ev); f.double = has(s, 'acquired-taste') ? MORE.taste : SHROOM.time; delete f.echoed; delete f.other; return { amount: 0, flare: false };
    case 'knock': return { amount: 0, flare: knock(s, e, left) >= 2 };
    case 'prop': e.roof = every(s); return { amount: hurt(e, blade * PROP.slab, 'crush'), flare: true };
    case 'seed': e.seed = { size: 0, hits: 0 }; return { amount: 0, flare: false };
    case 'plate': f.plate = { left: has(s, 'deep-plate') ? MORE.deep : PLATE.time, coins: 0, lamp: blade }; return { amount: 0, flare: false };
    case 'ringer': f.ringer = has(s, 'spare-hat') ? MORE.hats : RINGER; return { amount: 0, flare: false };
    case 'bigger': { const amount = hurt(e, blade * BIGGER, 'crush'), tw = twist(s, id); if (tw === 0 && e.hp > 0) { if (!(e.slow > 0)) left.push('trapped'); e.slow = Math.max(e.slow, MORE.teeth); } if (tw === 1 && e.hp <= 0) f.cds.bigger = 0; return { amount, flare: true }; }
    case 'jackpot': {
      const now = +(e.burn > 0) | (+(e.slow > 0) << 1) | (+(e.stagger > 0) << 2), n = reels(f, e), tw = twist(s, id);
      if (tw === 0 && now) f.reels = now; else delete f.reels; // Hold: what truly lit this time stays lit for the next pull, and only the next
      if (tw === 1 && n === 3) hurry(f, id, MORE.pays); // Pays Out
      return { amount: hurt(e, blade * JACKPOT[n], 'blade'), flare: n === 3 };
    }
    default: return null;
  }
}

/** Time passing in a fight: the roof keeps coming down, the plate is held out and then swung, the mushroom wears off. */
export function tick(s: State, f: Fighter, e: Enemy, dt: number, ev: Event[]) {
  if ((f.double ?? 0) > 0) f.double = Math.max(0, f.double! - dt);
  if (e.roof && e.hp > 0 && (e.roof -= dt) <= 0) {
    const tw = twist(s, 'prop'); e.roof = every(s); ev.push({ t: 'land', id: 'prop', amount: hurt(e, might(s) * PROP.lump, 'crush'), flare: false });
    if (tw === 0 && e.hp > 0) e.slow = Math.max(e.slow, MORE.pin); // Structural
    if (tw === 1 && e.burn > 0) e.burn += MORE.dust; // Dust Everywhere
  }
  if (f.plate && (f.plate.left -= dt) <= 0) {
    const p = f.plate; delete f.plate; if (e.hp > 0) { ev.push({ t: 'land', id: 'plate', amount: hurt(e, p.lamp * (PLATE.base + PLATE.each * p.coins), 'crush'), flare: true }); if (e.hp > 0 && p.coins >= MORE.gift && twist(s, 'plate') === 1) stagger(s, e, false, ev); } // Gift Aid
  }
  // They Have Complaints: the hands let go, and each gets one in first
  if (e.grip && !(e.slow > 0)) { const n = e.grip; delete e.grip; if (e.hp > 0) ev.push({ t: 'spike', amount: hurt(e, might(s) * MORE.complaint * n, 'crush') }); }
  // Ash Is Good for It: a second of burning is a hit to the seed
  if (e.seed && e.burn > 0 && e.hp > 0 && twist(s, 'seed') === 0 && (e.ash = (e.ash ?? 0) + dt) >= 1 - 1e-6) { e.ash = 0; grow(s, f, e, ev); }
}

/** One of his blows has landed on the foe: a coin on the plate, and the seed is a hit nearer its next size. */
export function hit(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  if (f.plate && f.plate.coins < PLATE.most) { f.plate.coins++; ev.push({ t: 'coin', n: f.plate.coins }); }
  if (f.breath && --f.breath <= 0) { delete f.breath; if (e.burn > 0) e.burn = Math.max(e.burn, burnOf(s)); } // Hot Breath: the burn starts its time again
  grow(s, f, e, ev);
}
function grow(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  const d = e.seed; if (!d || e.hp <= 0) return;
  if (++d.hits < (has(s, 'green-fingers') ? MORE.fingers : SEED.hits)) return; d.hits = 0; d.size++; mend(s, f, maxHp(s) * SEED.heal, ev);
  if (d.size >= SEED.sizes) { delete e.seed; delete e.ash; ev.push({ t: 'land', id: 'seed', amount: hurt(e, might(s) * SEED.burst, 'blade'), flare: true }); return; }
  ev.push({ t: 'grew', size: d.size }); if (d.size === SEED.sizes / 2 && twist(s, 'seed') === 1) e.slow = Math.max(e.slow, MORE.creeper); // Creeper
}
const burnOf = (s: State) => (has(s, 'not-so-mild') ? MORE.pepper : PEPPER.burn), every = (s: State) => (has(s, 'one-more-prop') ? MORE.lumps : PROP.every);
/** One of his skills has landed. We Agreed: seeing double, the next one that hurts goes off again at half strength. */
export function after(s: State, f: Fighter, e: Enemy, id: SkillId, amount: number, ev: Event[]) {
  if (!amount || id === 'shroom' || !((f.double ?? 0) > 0) || f.echoed || twist(s, 'shroom') !== 0) return;
  f.echoed = true; if (e.hp > 0) ev.push({ t: 'spike', amount: hurt(e, amount * MORE.echo, SKILLS[id].power === 'lantern' ? 'lantern' : 'blade') });
}
/** A skill of his has begun. Stacked Neatly halves the rest of the next fire skill. */
export function wound(s: State, f: Fighter, id: SkillId) {
  if (f.stacked && id !== 'log' && SKILLS[id].power === 'lantern' && f.cds[id]) { delete f.stacked; f.cds[id] = f.cds[id]! / 2; }
}
/** The foe's ordinary swing is coming. Your Half and Good Likeness send every other one at the other him. */
export function aside(s: State, f: Fighter, e: Enemy) {
  const two = ((f.double ?? 0) > 0 && twist(s, 'shroom') === 1) || ((f.ringer ?? 0) > 0 && twist(s, 'ringer') === 1); if (!two) return;
  f.other = !f.other; if (f.other) e.miss = Math.max(e.miss ?? 0, 1);
}
/** The foe's blow has landed on him. Second Collection: that is a coin as well. */
export function struck(s: State, f: Fighter, ev?: Event[]) { if (f.plate && f.plate.coins < PLATE.most && twist(s, 'plate') === 0) { f.plate.coins++; ev?.push({ t: 'coin', n: f.plate.coins }); } }
/** He has blocked a red move. Light Sleepers: the lid on the blow is a knock on the coffin. */
export function blocked(s: State, f: Fighter, e: Enemy) { if (e.hp > 0 && carries(f, 'knock') && twist(s, 'knock') === 1) knock(s, e); }

/** Seeing double: the other him swings as well. */
export const twice = (f: Fighter) => (f.double ?? 0) > 0;
/** A big blow is coming and something dressed as him is standing there. It takes it. */
export function decoy(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  if (!((f.ringer ?? 0) > 0)) return; f.ringer!--; e.miss = Math.max(e.miss ?? 0, 1);
  if (twist(s, 'ringer') === 0) { e.stagger = Math.max(e.stagger, MORE.prickly); ev.push({ t: 'stagger', perfect: false }); } // Prickly
}
/** He has fallen with Miracle in his four and it rested: up he gets. */
export function rise(s: State, ev: Event[]): boolean {
  const f = s.party[0]; if (f.hp > 0 || !f.slots.some((x) => x?.skill === 'miracle') || (f.cds.miracle ?? 0) > 0) return false;
  const tw = twist(s, 'miracle'), e = s.enemy;
  f.hp = Math.round(maxHp(s) * MIRACLE.hp); f.cds.miracle = again(s); f.laid = MIRACLE.lie; f.casting = null; s.used = { ...s.used, miracle: (s.used?.miracle ?? 0) + 1 }; ev.push({ t: 'risen' });
  if (tw === 0) for (const x of f.slots) if (x && x.skill !== 'miracle') f.cds[x.skill] = 0; // Seen the Other Side
  if (tw === 1 && e && e.hp > 0) stagger(s, e, false, ev); // Witnesses
  return true;
}
/** He lies where he fell for a moment before the Miracle stands him up, and for that moment nothing in the fight moves: no blow, no wind-up, no clock. */
export function lying(f: Fighter) { if (!((f.laid ?? 0) > 0)) return false; f.laid = Math.max(0, f.laid! - TICK); if (f.laid < 1e-6) delete f.laid; return true; }
/** A new foe: the plate and the double go with the old one, the scarecrow stays standing. */
export function fresh(f: Fighter) { delete f.plate; f.double = 0; delete f.breath; delete f.echoed; delete f.other; delete f.reels; }
