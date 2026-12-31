import {
  type Cast, type FoeId, type GearId, type JobId, type Rule, type SkillId, type WorkId,
  type Grip, type LoadId, type WeaponId, HEAVY, WEAPONS, WEAPON_IDS,
  CORE, FIRST, FOES, GEAR, GRUB, JOBS, JOBS_LEVEL, JOB_PACE, PERKS, RANK, REGIONS, TOUGHER, type RegionId, growth, killsFor, OFFLINE_CAP_S, MARKS, MARK_REST, RAGE_AFTER, SKILLS, SKILL_IDS, SLOT_LEVELS, TICK, TWIST_AT, markOf,
  BOSS_EVERY, WORK_IDS, bossFor, lookOf, regionAt, roomOf, gearCost, isBossMile, xpFor,
} from './data';

/** was: what a weapon's skill took the place of, for when that weapon is put away. */
import { ALTERS, type AlterId, COOK, FINDS, FIND_EVERY, FIT, type FindId, KEEP_AT, type KeepId, type Knot, type KnotId, type Make, ROOTS, SETS, SPOTS, SUPPERS, SUPPER_IDS, GRIP_IDS, MENDS, MEND_BLOWS, PLAIN, RACK, type SpotId, type SupperId, altersFor, knotOf } from './work';

export interface Slot { skill: SkillId; rule: Rule; was?: { skill: SkillId; rule: Rule } | null }

/** One fighter. `party` holds only the player today; companions can join as more of these. */
export interface Fighter {
  slots: (Slot | null)[];
  hp: number;
  energy: number;
  cds: Partial<Record<SkillId, number>>;
  swing: number;
  casting: { id: SkillId | 'core'; left: number; total: number; manual: boolean } | null;
  /** A skill the player tapped; it goes next, ahead of the others. */
  queued: SkillId | null;
  guard: number;
  guardManual: boolean;
  frenzy: number;
  /** How many more damaging skills hit harder, and by how much. keen: how many more swings do. */
  sharp?: number;
  edge?: number;
  keen?: number;
  /** Swings since the sock was last used. */
  coins?: number;
  /** Swings this fight, for upgrades that count them. */
  nth?: number;
  /** He has just used a skill, and the next swing knows it. */
  wound?: boolean;
}

export interface Enemy {
  id: FoeId;
  hp: number;
  maxHp: number;
  dmg: number;
  swing: number;
  next: number[];
  cast: { i: number; left: number } | null;
  burn: number;
  burnPower: number;
  stagger: number;
  slow: number;
  age: number;
  /** Hits landed in a row, for foes that get keener. blind: how many more of its hits are softened. */
  bites?: number;
  blind?: number;
  /** A hole has been dug under it. */
  hole?: boolean;
}

/** Plain JSON. The whole game is `state` plus `step(state)`. */
export interface State {
  v: 2;
  seed: number;
  level: number;
  xp: number;
  gold: number;
  gear: Record<GearId, number>;
  party: Fighter[];
  mile: number;
  kills: number;
  mode: 'walk' | 'fight' | 'down';
  timer: number;
  enemy: Enemy | null;
  bossReady: boolean;
  bossRun: boolean;
  bossesBeaten: number;
  /** A cleared region he has gone back to. Missing while he pushes on. */
  place?: RegionId;
  /** 2 once gear ranks multiply. Older saves had ranks that added. */
  ranks?: 2;
  /** Kills by foe. Missing in older saves. */
  beaten?: Partial<Record<FoeId, number>>;
  /** Skills learnt from foes so far. Missing in older saves. */
  learnt?: SkillId[];
  /** Times each skill has been used, and which of its two twists is on. Missing in older saves. */
  used?: Partial<Record<SkillId, number>>;
  twists?: Partial<Record<SkillId, 0 | 1>>;
  /** What he is doing. Everything below is missing in older saves, which are fighting. */
  job?: JobId;
  /** Seconds to the next haul, and how many he has brought in at each job. */
  work?: number;
  worked?: Partial<Record<WorkId, number>>;
  grub?: number;
  scrap?: number;
  /** Seconds until he will eat again. */
  full?: number;
  /** From when scrap bought gear ranks. */
  bench?: GearId;
  blows?: Partial<Record<GearId, number>>;
  /** Where he goes for each job, the rare things in the sack, and the hauls since the last one at each place. */
  at?: Partial<Record<WorkId, SpotId>>;
  finds?: Partial<Record<FindId, number>>;
  since?: Partial<Record<SpotId, number>>;
  /** What he is out gathering for, and what is on the bench with the blows struck and tapped so far. */
  goal?: Make;
  making?: Make & { done: number; tapped: number; paid: Price };
  /** Meals in him, and the fights each still covers. */
  suppers?: { id: SupperId; left: number }[];
  /** Upgrades he has made, which of them are fitted to each rack, and how often he has cooked each supper. */
  crafted?: AlterId[];
  racks?: Partial<Record<Grip, AlterId[]>>;
  /** Weapons that came home broken and have not been mended. He can hold one, but it teaches nothing and does nothing special. */
  broken?: WeaponId[];
  cooked?: Partial<Record<SupperId, number>>;
  /** Hauls so far at each place, which is what its collection goes by. row: taps in a row. stay: loads since he sat down. */
  hauled?: Partial<Record<SpotId, number>>;
  row?: number;
  stay?: number;
  /** Foes beaten since a tree first cared, and seconds since the night lines last came in. */
  passed?: number;
  lines?: number;
  /** Steps taken in each knot of a job's root. */
  jobKnots?: Record<KnotId, number>;
  /** You tapped this haul as it came. */
  helped?: boolean;
  /** Seconds he still lies under the roof he brought down. */
  under?: number;
  /** The last thing a boss did was beat him. */
  beatenBy?: FoeId;
  /** Weapons found, the one in his hand, what is on top of the sack, and finds not yet looked at. */
  owned?: WeaponId[];
  hand?: WeaponId;
  load?: LoadId;
  fresh?: WeaponId[];
}

/** Why a blow landed far harder than it had to. These are the game's critical hits: earned by a set-up, never by luck. */
export type Combo = 'dazed' | 'held' | 'lit' | 'sharp' | 'hole' | 'coins';
/** A lasting condition that has just taken hold. */
export type Status = 'burning' | 'hotter' | 'trapped' | 'blinded' | 'delayed' | 'sharpened' | 'furious' | 'undermined' | 'buried' | 'staggered' | 'baited' | 'hurried';

export type Event =
  | { t: 'walk' } | { t: 'spawn'; id: FoeId }
  | { t: 'swing'; amount: number; crit?: Combo }
  | { t: 'cast'; id: SkillId | 'core'; time: number }
  | { t: 'land'; id: SkillId | 'core'; amount: number; flare: boolean; crit?: Combo; left?: Status[] }
  | { t: 'burn'; amount: number } | { t: 'heal'; amount: number }
  | { t: 'foeSwing'; amount: number; blocked: boolean }
  | { t: 'foeCast'; name: string; kind: Cast['kind'] }
  | { t: 'foeHeavy'; amount: number; blocked: boolean }
  | { t: 'foeDrain'; amount: number } | { t: 'regrow'; amount: number }
  | { t: 'spike'; amount: number } | { t: 'broken' } | { t: 'stagger'; perfect: boolean }
  | { t: 'kill'; id: FoeId; gold: number; xp: number }
  | { t: 'find'; id: WeaponId } | { t: 'learn'; id: SkillId } | { t: 'mark'; id: SkillId; mark: number }
  | { t: 'job'; job: JobId } | { t: 'haul'; job: WorkId; amount: number; helped?: boolean } | { t: 'jobMark'; job: WorkId; mark: number } | { t: 'made'; make: Make } | { t: 'rare'; id: FindId } | { t: 'kept'; id: KeepId; from: SpotId; last: boolean } | { t: 'helped'; job: WorkId } | { t: 'roof' } | { t: 'eat'; amount: number }
  | { t: 'level'; level: number; unlocked: string[] }
  | { t: 'mile'; mile: number } | { t: 'bossReady' } | { t: 'down'; boss: boolean };

export function newGame(seed = 7): State {
  const me: Fighter = {
    slots: [{ skill: 'kindle', rule: 'ready' }, { skill: 'bonk', rule: 'ready' }, null, null],
    hp: 0, energy: 0, cds: {}, swing: 0.5, casting: null, queued: null, guard: 0, guardManual: false, frenzy: 0,
  };
  const s: State = {
    v: 2, seed, level: 1, xp: 0, gold: 0, gear: { blade: 0, sack: 0, coat: 0, lantern: 0 }, party: [me],
    mile: 1, kills: 0, mode: 'walk', timer: 2.4, enemy: null, bossReady: false, bossRun: false, bossesBeaten: 0, ranks: 2,
  };
  me.hp = maxHp(s);
  return s;
}

const base = (s: State) => 10 * (1 + 0.1 * (s.level - 1));
export const maxHp = (s: State) => Math.round(110 * (1 + 0.1 * (s.level - 1)) * RANK ** s.gear.coat);
export const bladePower = (s: State) => base(s) * RANK ** s.gear.blade;
export const lanternPower = (s: State) => base(s) * RANK ** s.gear.lantern;
export const sackPower = (s: State) => base(s) * RANK ** s.gear.sack;
export const ownedOf = (s: State): WeaponId[] => s.owned ?? ['cleaver'];
export const handOf = (s: State): WeaponId => s.hand ?? 'cleaver';
export const loadOf = (s: State): LoadId => s.load ?? 'junk';
export const unlocked = (s: State, id: SkillId) => (SKILLS[id].arm ? handOf(s) === SKILLS[id].arm && !isBroken(s, handOf(s)) : SKILLS[id].from ? !!s.learnt?.includes(id) : s.level >= SKILLS[id].unlock);
export const slotOpen = (s: State, i: number) => s.level >= SLOT_LEVELS[i];
export const marks = (s: State, id: SkillId) => markOf(s.used?.[id] ?? 0);
/** The twist in force, if he has earned one and picked it. */
export const twist = (s: State, id: SkillId) => (marks(s, id) >= TWIST_AT ? s.twists?.[id] : undefined);
const EGGED: SkillId[] = ['frenzy', 'sharpen', 'rummage'];
export const restOf = (s: State, id: SkillId) => SKILLS[id].cd * (1 - MARK_REST * marks(s, id)) * (EGGED.includes(id) && ate(s, 'egg') ? 0.5 : 1) * (s.suppers?.length && rule(s, 'hot') ? 0.85 : 1);
export const haste = (f: Fighter) => (f.frenzy > 0 ? 1.4 : 1);
/** Long fights turn against you, so out-healing a boss is not a plan. */
export const rage = (e: Enemy) => 1 + 0.05 * Math.max(0, e.age - RAGE_AFTER);

function rand(s: State): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Whether this is one of the meals in him. The fight that finishes it still counts. */
const ate = (s: State, id: SupperId) => !!s.suppers?.some((m) => m.id === id);
/** What supper does as a fight begins. */
function opening(s: State, e: Enemy) {
  s.party[0].nth = 0; if (ate(s, 'omelette')) s.party[0].cds = {};
  for (const m of s.suppers ?? []) if (m.id === 'cap') { e.burn = 8; e.burnPower = lanternPower(s) * 0.55; }
}

export function makeEnemy(id: FoeId, mile: number): Enemy {
  const f = FOES[id], hp = Math.round(62 * growth(mile, ...TOUGHER.hp) * f.hp);
  return { id, hp, maxHp: hp, dmg: 7 * growth(mile, ...TOUGHER.dmg) * f.dmg, swing: f.swing, next: f.casts.map((c) => c.first), cast: null, burn: 0, burnPower: 0, stagger: 0, slow: 0, age: 0 };
}

function spawn(s: State, ev: Event[]) {
  let id: FoeId;
  if (s.bossRun) id = bossFor(s.mile);
  // the neighbours have heard about him: a place he goes back to fights as hard as the deepest room, and pays as well
  else if (s.place) { const { foes } = placeOf(s); id = foes[Math.floor(rand(s) * foes.length)]; }
  else {
    // each room opens with a new face, then mixes in the ones already met
    const { foes } = regionAt(s.mile), room = roomOf(s.mile);
    id = !s.kills && room <= foes.length ? foes[room - 1] : foes[Math.floor(rand(s) * Math.min(room, foes.length))];
  }
  s.enemy = makeEnemy(id, s.mile);
  s.mode = 'fight';
  for (const f of s.party) {
    Object.assign(f, { casting: null, queued: null, guard: 0, swing: 0.5 });
    if (s.bossRun) Object.assign(f, { hp: maxHp(s), energy: 0, cds: {}, frenzy: 0, sharp: 0, keen: 0 });
  }
  opening(s, s.enemy);
  ev.push({ t: 'spawn', id });
}

function hurt(e: Enemy, amount: number, by: 'blade' | 'lantern' | 'crush'): number {
  const shell = by === 'crush' ? 1 : FOES[e.id].shell?.[by === 'blade' ? 0 : 1] ?? 1;
  const k = shell * (e.stagger > 0 ? 1.35 : by === 'crush' ? 1 : FOES[e.id].hoard ?? 1);
  const dealt = Math.max(1, Math.round(amount * k));
  e.hp -= dealt;
  return dealt;
}

/** The big move Reel In would bring on: the soonest one he carries a rested answer to. wait: he carries one, but it is not rested. */
function bait(s: State, f: Fighter, e: Enemy) {
  const has = (k: SkillId) => f.slots.some((x, i) => x?.skill === k && slotOpen(s, i));
  const all = FOES[e.id].casts.map((c, i) => ({ i, by: (c.kind === 'heavy' ? 'guard' : 'sand') as SkillId })).filter((x) => has(x.by)), ripe = all.filter((x) => !((f.cds[x.by] ?? 0) > 0.2));
  return { i: ripe.reduce((a, x) => (a < 0 || e.next[x.i] < e.next[a] ? x.i : a), -1), wait: !!all.length && !ripe.length };
}

const foeCast = (e: Enemy): Cast | null => (e.cast ? FOES[e.id].casts[e.cast.i] : null);

function allows(s: State, f: Fighter, e: Enemy, { skill, rule }: Slot): boolean {
  if ((f.cds[skill] ?? 0) > 0) return false;
  // no point turning out the sack with nothing to hurry along
  if (skill === 'rummage' && !f.slots.some((x) => x && x.skill !== skill && (f.cds[x.skill] ?? 0) >= 5)) return false;
  if (skill === 'reel' && (e.cast || e.stagger > 0 || bait(s, f, e).wait)) return false;
  switch (rule) {
    case 'ready': return true;
    // a twist that widens what counts for a skill widens its rule too
    case 'burning': return e.burn > 0 || (skill === 'coals' && twist(s, skill) === 0) || (skill === 'bite' && twist(s, skill) === 0 && e.stagger > 0);
    case 'stagger': return e.stagger > 0;
    case 'trapped': return e.slow > 0 || (skill === 'skulls' && twist(s, skill) === 0 && e.stagger > 0);
    case 'hurt': return f.hp < maxHp(s) / 2;
    case 'counter': {
      const c = foeCast(e);
      if (!c || !e.cast) return false;
      // Pot Lid is short, so it waits for the blow. Sand only answers a channel.
      if (skill === 'guard') return c.kind === 'heavy' && e.cast.left <= 0.7;
      if (skill === 'sand') return c.kind === 'channel';
      return true;
    }
  }
}

/** How much longer a foe lies open once what covered it is off. */
const OPEN = 1.5;
function stagger(e: Enemy, manual: boolean, ev: Event[]) {
  e.stagger = (manual ? 4.5 : 2.5) + (FOES[e.id].hoard ? OPEN : 0);
  e.cast = null;
  ev.push({ t: 'stagger', perfect: manual });
}

function start(s: State, f: Fighter, id: SkillId | 'core', manual: boolean, ev: Event[]) {
  const time = (id === 'core' ? CORE.cast : SKILLS[id].cast) / haste(f);
  if (id === 'core') f.energy = 0; else f.cds[id] = restOf(s, id);
  f.casting = { id, left: time, total: time, manual }; f.wound = true;
  ev.push({ t: 'cast', id, time });
}

function mend(s: State, f: Fighter, amount: number, ev: Event[]) {
  const heal = Math.round(Math.min(maxHp(s) - f.hp, amount));
  f.hp += heal; if (heal > 0) ev.push({ t: 'heal', amount: heal });
}

/** Take time off the rest of his other skills. */
const hurry = (f: Fighter, but: SkillId, seconds: number, only = SKILL_IDS) => { for (const k of only) if (k !== but && f.cds[k]) f.cds[k] = Math.max(0, f.cds[k]! - seconds); };
const fill = (f: Fighter, amount: number) => { f.energy = Math.min(CORE.energy, f.energy + amount); };

/** Skills whose `flare` means they hit far harder than usual, and what they needed for it. */
const PAYS: Partial<Record<string, Combo>> = { gale: 'lit', skulls: 'held', core: 'hole', change: 'coins' };

function land(s: State, f: Fighter, e: Enemy, id: SkillId | 'core', manual: boolean, ev: Event[]) {
  // an edge waits for something to use it on
  const boost = f.sharp ? f.edge ?? 2 : 1, blade = bladePower(s) * boost, lamp = lanternPower(s) * boost, tw = id === 'core' ? undefined : twist(s, id);
  const full = maxHp(s), dazed = e.stagger > 0, lit = e.burn > 0, held = e.slow > 0;
  const was = { burn: e.burn, power: e.burnPower, slow: e.slow, blind: e.blind ?? 0, next: e.next[0], hole: !!e.hole, stagger: e.stagger, sharp: f.sharp ?? 0, frenzy: f.frenzy };
  let amount = 0, flare = false;
  switch (id) {
    case 'core': {
      const load = loadOf(s), big = sackPower(s) * boost * (load === 'junk' ? HEAVY.junk : HEAVY.weapon) * (e.hole ? 2 : 1);
      amount = hurt(e, big * (load === 'cleaver' && dazed ? 3 : 1), load === 'hook' ? 'crush' : 'lantern'); flare = !!e.hole; e.hole = false;
      switch (load) {
        case 'spade': e.slow = Math.max(6, e.slow); break;
        case 'hook': for (const k of SKILL_IDS) if (f.cds[k]) f.cds[k] = Math.max(0, f.cds[k]! - 5); break;
        case 'sock': fill(f, 33); break;
        case 'club': e.burn = Math.max(8, e.burn); e.burnPower = Math.max(e.burnPower * +lit, lamp * 0.55); break;
        // a big move already begun is held up, not undone: that takes a proper answer
        case 'pick': e.stagger = Math.max(2.5, e.stagger); break;
        case 'fish': e.blind = Math.max(2, e.blind ?? 0); break;
      }
      break;
    }
    case 'grave': amount = hurt(e, blade * 4, 'blade'); e.hole = true; if (tw === 0) fill(f, 25); if (tw === 1) e.slow = Math.max(3, e.slow); break;
    case 'reel': {
      const { i } = bait(s, f, e); flare = i >= 0; amount = hurt(e, blade * 5.5, 'blade');
      if (flare) e.next[i] = 0;
      if (tw === 0) e.blind = Math.max(1, e.blind ?? 0);
      if (tw === 1 && flare) fill(f, 25);
      break;
    }
    case 'change': { const n = Math.min(tw === 0 ? 12 : 6, f.coins ?? 0) + 3; flare = n >= 6; amount = hurt(e, blade * (1 + 0.9 * n), 'blade'); f.coins = 0; if (tw === 1) fill(f, n * 2.5); break; }
    case 'bonk': amount = hurt(e, blade * (dazed ? 6 : 3), 'blade'); if (tw === 0 && dazed) f.cds.bonk = Math.min(f.cds.bonk ?? 0, 2); if (tw === 1) e.blind = Math.max(1, e.blind ?? 0); break;
    case 'kindle': amount = hurt(e, lamp * 0.8, 'lantern'); e.burn = tw === 0 ? 10 : 6; e.burnPower = lamp * 0.55 * (tw === 1 && held ? 2 : 1); break;
    case 'gale': {
      flare = lit; amount = hurt(e, lamp * 1.7 + e.burn * e.burnPower * 2.1 * (tw === 0 ? 0.67 : 1), 'lantern');
      if (tw !== 0) e.burn = 0;
      if (tw === 1 && flare) fill(f, 25);
      break;
    }
    case 'frost': amount = hurt(e, lamp * 2, 'lantern'); e.slow = tw === 0 ? 8 : 5; if (tw === 1) e.next = e.next.map((n) => n + 2); break;
    case 'guard': f.guard = 0.9; f.guardManual = manual; break;
    case 'sand':
      amount = hurt(e, blade * 0.8, 'blade'); e.blind = Math.max((tw === 0 ? 3 : 1), e.blind ?? 0);
      if (foeCast(e)?.kind === 'channel') { ev.push({ t: 'broken' }); stagger(e, manual, ev); roped(s, f); if (tw === 1) fill(f, 50); }
      break;
    case 'frenzy': f.frenzy = tw === 0 ? 9 : 6; break;
    case 'coals':
      flare = lit; amount = hurt(e, lamp * 2, 'lantern');
      if (lit) { e.burn = Math.max(6, e.burn); e.burnPower *= 2; } else if (tw === 0) { e.burn = 6; e.burnPower = lamp * 0.55; }
      if (tw === 1) hurry(f, id, 8, ['gale', 'bite']);
      break;
    case 'skulls': flare = held || (tw === 0 && dazed); amount = hurt(e, blade * (flare ? 9 : 4.5), 'blade'); if (tw === 1 && held) e.slow += 3; break;
    case 'bite': {
      const whole = f.hp >= full * 0.9;
      flare = lit || (tw === 0 && dazed); amount = hurt(e, blade * 2.6, 'blade');
      mend(s, f, Math.min(amount * 0.5, full * 0.06) * (flare ? 2 : 1), ev);
      if (tw === 1 && whole) fill(f, 33);
      break;
    }
    case 'anchor': amount = hurt(e, blade * 7, 'crush'); e.next = e.next.map((n) => n + (tw === 1 ? 7 : 4)); if (tw === 0) e.slow = Math.max(4, e.slow); break;
    case 'rummage':
      hurry(f, id, 6);
      if (tw === 0) { const k = SKILL_IDS.filter((x) => x !== id).reduce((a, x) => ((f.cds[x] ?? 0) > (f.cds[a] ?? 0) ? x : a), 'bonk'); f.cds[k] = 0; }
      break;
    case 'sharpen': break;
    case 'snack': mend(s, f, full * 0.2 * (tw === 0 && f.hp < full / 2 ? 1.5 : 1), ev); if (tw === 1) e.blind = Math.max(1, e.blind ?? 0); break;
  }
  if (amount && f.sharp) f.sharp--;
  if (id === 'sharpen') { f.sharp = tw === 0 ? 2 : 1; f.edge = tw === 0 ? 1.85 : 2; if (tw === 1) f.keen = 4; }
  if (id === 'rummage' && tw === 1) { f.sharp = 1; f.edge = 2; }
  // what to tell the player: which set-up paid off, and what is different now. Nothing below changes the fight.
  const crit: Combo | undefined = !amount ? undefined : id === 'bonk' || (id === 'core' && loadOf(s) === 'cleaver' && !flare) ? (dazed ? 'dazed' : boost > 1 ? 'sharp' : undefined) : flare && PAYS[id] ? PAYS[id] : boost > 1 ? 'sharp' : undefined;
  if (e.burn > was.burn && ate(s, 'cap')) e.burn += 4;
  const left: Status[] = [];
  if (e.hp > 0) {
    if (e.burn > 0 && !was.burn) left.push('burning'); else if (e.burn > 0 && e.burnPower > was.power * 1.5) left.push('hotter');
    if (e.slow > 0 && !was.slow) left.push(id === 'core' ? 'buried' : 'trapped');
    if ((e.blind ?? 0) > was.blind) left.push('blinded');
    if (e.next.length && e.next[0] > was.next) left.push('delayed');
    if (e.hole && !was.hole) left.push('undermined');
    if (id === 'core' && e.stagger > was.stagger) left.push('staggered');
    if (id === 'reel' && flare) left.push('baited');
    if (id === 'rummage' || (id === 'core' && loadOf(s) === 'hook')) left.push('hurried');
    if ((f.sharp ?? 0) > was.sharp) left.push('sharpened');
    if (f.frenzy > was.frenzy) left.push('furious');
  }
  ev.push({ t: 'land', id, amount, flare, ...(crit && { crit }), ...(left.length && { left }) });
  if (id !== 'core') { const had = s.used?.[id] ?? 0, n = had + perk(s, 'practice'); s.used = { ...s.used, [id]: n }; if (markOf(n) > markOf(had)) ev.push({ t: 'mark', id, mark: markOf(n) }); }
}

function fighterTurn(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  const h = haste(f), dt = TICK;
  for (const k of SKILL_IDS) if ((f.cds[k] ?? 0) > 0) f.cds[k] = Math.max(0, f.cds[k]! - dt * h);
  f.energy = Math.min(CORE.energy, f.energy + 5 * dt * h * (ate(s, 'eel') ? 1.5 : 1));
  f.guard = Math.max(0, f.guard - dt); f.frenzy = Math.max(0, f.frenzy - dt);
  f.swing -= dt * h;

  if (f.casting) {
    f.casting.left -= dt;
    if (f.casting.left > 1e-6) return;
    const { id, manual } = f.casting;
    f.casting = null;
    land(s, f, e, id, manual, ev);
    f.swing = Math.max(f.swing, 0.35);
    return;
  }
  // A tap goes first, then the core skill, then the rotation from the top, then a plain swing.
  let next: SkillId | 'core' | null = null, manual = false;
  if (f.queued && !((f.cds[f.queued] ?? 0) > 0)) { next = f.queued; manual = true; f.queued = null; }
  const slots = f.slots.filter((x, i): x is Slot => !!x && slotOpen(s, i)).sort((a, b) => FIRST.indexOf(a.skill) - FIRST.indexOf(b.skill));
  if (!next && f.energy >= CORE.energy) next = 'core';
  next ??= slots.find((x) => allows(s, f, e, x))?.skill ?? null;
  if (next) {
    start(s, f, next, manual, ev);
    if (f.casting!.left <= 0) { f.casting = null; land(s, f, e, next, manual, ev); }
    return;
  }
  if (f.swing <= 0) {
    f.swing = worksOn(s).includes('light') ? 1 / (1 + 0.125 * hardOf(s)) : 1; f.nth = (f.nth ?? 0) + 1;
    f.energy = Math.min(CORE.energy, f.energy + 5);
    // what is fitted to the rack. `hard` is 2 when it is all held together with string, and the weapon's own trick is the price
    const hand: WeaponId | null = rule(s, 'string') || isBroken(s, handOf(s)) ? null : handOf(s), hard = hardOf(s), on = worksOn(s), has = (id: AlterId) => on.includes(id), every = (n: number) => f.nth! % n === 0, was = e.slow > 0;
    let k = (f.keen ? 2 : 1) * (f.frenzy > 0 && twist(s, 'frenzy') === 1 ? 1.6 : 1) * (hand === 'cleaver' ? 7 / 6 : hand === 'pick' && was ? 2 : 1);
    if (e.stagger > 0) { if (has('butcher')) k *= 1 + hard; if (has('rusty')) e.stagger += 0.25 * hard; }
    if (e.burn > 0) {
      if (has('hotiron')) for (const x of SKILL_IDS) if (f.cds[x]) f.cds[x] = Math.max(0, f.cds[x]! - 0.5 * hard);
      if (has('pitch')) e.burnPower = Math.max(e.burnPower, Math.min(lanternPower(s) * 1.6, e.burnPower * (1 + 0.04 * hard)));
      if (has('oil')) f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.006 * hard);
    }
    if (was) { if (has('second')) e.slow = Math.max(e.slow, Math.min(12, e.slow + hard)); if (has('spark')) { if (!e.burn) e.burnPower = lanternPower(s) * 0.55; e.burn = Math.max(e.burn, 3 * hard); } }
    if (has('barb')) e.next = e.next.map((n) => n + 0.2 * hard);
    if (has('deep') && every(5)) e.slow = Math.max(e.slow, 2.5 * hard);
    if (has('dirt') && every(6)) e.blind = Math.max(e.blind ?? 0, hard);
    if (has('nails') && every(4)) k *= 1 + hard;
    if (has('stiff') && every(6)) e.stagger = Math.max(e.stagger, 0.9 * hard);
    if (has('studs') && f.wound) k *= 1 + 2 * hard; delete f.wound;
    if (has('wraps') && f.hp < maxHp(s) / 2) k *= 1 + 0.5 * hard;
    if (has('resin')) for (const x of SKILL_IDS) if (f.cds[x]) f.cds[x] = Math.max(0, f.cds[x]! - 0.2 * hard);
    if (has('ringer') && every(8)) e.stagger = Math.max(e.stagger, 0.9 * hard);
    if (hand === 'sock') f.coins = (f.coins ?? 0) + 1;
    if (hand === 'club' && e.burn > 0) e.burn = Math.max(e.burn, Math.min(10, e.burn + 0.6));
    if (hand === 'fish') f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.003);
    const crit: Combo | undefined = f.keen ? 'sharp' : hand === 'pick' && was ? 'held' : undefined; if (f.keen) f.keen--;
    ev.push({ t: 'swing', amount: hurt(e, bladePower(s) * k, 'blade'), ...(crit && { crit }) });
  }
}

/** What his supper and his fists take off a big move. */
const soft = (s: State) => (ate(s, 'devilled') ? 0.75 : 1) * (worksOn(s).includes('padding') ? 1 - 0.2 * hardOf(s) : 1);
function foeTurn(s: State, e: Enemy, ev: Event[]) {
  const f = s.party[0], spec = FOES[e.id];
  e.age += TICK;
  if (e.burn > 0) {
    const before = Math.ceil(e.burn - 1e-6);
    e.burn = Math.max(0, e.burn - TICK);
    if (Math.ceil(e.burn - 1e-6) < before) ev.push({ t: 'burn', amount: hurt(e, e.burnPower, 'lantern') });
  }
  else if (spec.regrow && Math.floor(e.age) !== Math.floor(e.age - TICK)) {
    const amount = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * spec.regrow));
    if (amount > 0) { e.hp += amount; ev.push({ t: 'regrow', amount }); }
  }
  const dt = TICK * (e.slow > 0 ? 0.6 : 1);
  e.slow = Math.max(0, e.slow - TICK);
  if (e.stagger > 0) { e.stagger = Math.max(0, e.stagger - TICK); return; }
  const take = (raw: number, cut: number) => {
    const amount = Math.max(1, Math.round(raw * rage(e) * cut * (e.blind ? 0.4 : 1)));
    f.hp -= amount; if (e.blind) e.blind--;
    if (worksOn(s).includes('tacks')) ev.push({ t: 'spike', amount: hurt(e, amount * 0.2 * hardOf(s), 'blade') });
    return amount;
  };
  /** What a block is worth, beyond not being hit. */
  const blockPays = () => { const tw = twist(s, 'guard'); if (tw === 0) ev.push({ t: 'spike', amount: hurt(e, bladePower(s) * 2.5, 'blade') }); if (tw === 1) hurry(f, 'guard', 3); };
  for (let i = 0; i < e.next.length; i++) e.next[i] -= dt;
  if (e.cast) {
    const c = spec.casts[e.cast.i], was = e.cast.left;
    e.cast.left -= dt;
    if (c.kind === 'channel' && Math.floor(was / 0.5) !== Math.floor(Math.max(0, e.cast.left) / 0.5)) {
      const amount = take((e.dmg * c.mult) / (c.time / 0.5), soft(s));
      e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.012));
      ev.push({ t: 'foeDrain', amount });
    }
    if (e.cast.left <= 1e-6) {
      e.cast = null;
      if (c.kind === 'heavy') {
        const blocked = f.guard > 0;
        ev.push({ t: 'foeHeavy', amount: take(e.dmg * c.mult, (blocked ? 0.15 : 1) * soft(s)), blocked });
        if (blocked) { fill(f, 30); stagger(e, f.guardManual, ev); roped(s, f); blockPays(); }
      }
      e.swing = Math.max(e.swing, 1);
    }
    return;
  }
  const ready = e.next.findIndex((n) => n <= 0);
  if (ready >= 0) {
    const c = spec.casts[ready];
    e.next[ready] = c.every;
    e.cast = { i: ready, left: c.time };
    ev.push({ t: 'foeCast', name: c.name, kind: c.kind });
    return;
  }
  e.swing -= dt;
  if (e.swing <= 0) {
    e.swing = spec.swing;
    const blocked = f.guard > 0;
    const amount = take(e.dmg * (1 + (spec.ramp ?? 0) * Math.min(3, e.bites ?? 0)), blocked ? 0.15 : 1);
    e.bites = blocked ? 0 : (e.bites ?? 0) + 1;
    if (spec.drink) e.hp = Math.min(e.maxHp, e.hp + Math.round(amount * spec.drink));
    ev.push({ t: 'foeSwing', amount, blocked });
    if (blocked) blockPays();
  }
}

/** Seconds from the last turn of the rules until this foe's next blow lands, counted the way `foeTurn` will count it, so that whoever draws it can start in time.
    9 if none is coming: it is reeling, drawing out a long one, or will begin something bigger first. */
export function blowIn(e: Enemy): number {
  if (e.stagger > 0) return 9;
  let { swing, slow } = e, left = e.cast?.left ?? 0; const next = [...e.next];
  if (e.cast && FOES[e.id].casts[e.cast.i].kind === 'channel') return 9;
  for (let n = 1; n < 90; n++) {
    const dt = TICK * (slow > 0 ? 0.6 : 1); slow -= TICK;
    if (e.cast) { if ((left -= dt) <= 1e-6) return n * TICK; continue; }
    for (let i = 0; i < next.length; i++) if ((next[i] -= dt) <= 0) return 9;
    if ((swing -= dt) <= 0) return n * TICK;
  }
  return 9;
}

/** Every fight takes one off what a supper has left, won or lost. */
function digest(s: State) {
  if (!s.suppers) return;
  const out = s.suppers.filter((m) => m.left <= 1); s.suppers = s.suppers.map((m) => ({ ...m, left: m.left - 1 })).filter((m) => m.left > 0);
  for (const { id } of out) {
    if (rule(s, 'stock')) for (const k of SUPPERS[id].needs) s.finds = { ...s.finds, [k]: findsOf(s, k) + 1 };
    if (rule(s, 'same') && canMake(s, { what: 'supper', id })) { pay(s, priceOf(s, { what: 'supper', id })); serve(s, id, 0); }
  }
  if (!s.suppers.length) delete s.suppers;
}
/** What the jobs get out of a foe he has beaten, for whoever has taught himself to look. */
function pockets(s: State, ev: Event[]) {
  const looks = [['nose', 'forage', 'grub'], ['gravel', 'dig', 'scrap']] as const; if (!looks.some(([k]) => plain(s, k))) return;
  const n = (s.passed = (s.passed ?? 0) + 1);
  for (const [k, job, what] of looks) { const p = plain(s, k); if (p && n % (p > 1 ? 5 : 8) === 0) s[what] = (s[what] ?? 0) + 1; if (rule(s, k) && n % 10 === 0) quiet(s, job, ev); }
}
/** A haul that comes in without him being there. */
function quiet(s: State, job: 'forage' | 'dig', ev: Event[]) { const what = job === 'forage' ? 'grub' : 'scrap'; if (job === 'dig' || !rule(s, 'small')) s[what] = (s[what] ?? 0) + 1; turnUp(s, spotOf(s, job), 1, ev); }

function win(s: State, e: Enemy, ev: Event[]) {
  digest(s); pockets(s, ev);
  const r = FOES[e.id].reward;
  const gold = Math.round(5 * 1.13 ** (s.mile - 1) * r * Math.max(0.35, Math.min(1, 1 - 0.13 * (s.level - s.mile - 2))) * perk(s, 'gold') * (ate(s, 'chowder') ? 1.25 : 1));
  // Loitering teaches less and less, so a night away helps with the next boss without skipping five of them.
  const learn = Math.max(0.05, Math.min(1, 1 - 0.2 * (s.level - s.mile - 2)));
  const xp = Math.max(1, Math.round(8 * 1.12 ** (s.mile - 1) * r * learn * perk(s, 'xp')));
  s.gold += gold; s.xp += xp;
  if (s.beatenBy === e.id) delete s.beatenBy;
  s.beaten = { ...s.beaten, [e.id]: (s.beaten?.[e.id] ?? 0) + 1 };
  ev.push({ t: 'kill', id: e.id, gold, xp });
  if (FOES[e.id].mend) s.party[0].hp = Math.min(maxHp(s), s.party[0].hp + Math.round(maxHp(s) * FOES[e.id].mend!));
  if (placeOf(s).perk === 'grub' && !s.bossRun && rand(s) < PERKS.grub.by) s.grub = (s.grub ?? 0) + 1;
  const lesson = SKILL_IDS.find((k) => SKILLS[k].from === e.id);
  if (lesson && !unlocked(s, lesson) && s.beaten[e.id]! >= (SKILLS[lesson].wins ?? 1)) { s.learnt = [...(s.learnt ?? []), lesson]; ev.push({ t: 'learn', id: lesson }); }
  finds(s, ev);
  while (s.xp >= xpFor(s.level)) {
    s.xp -= xpFor(s.level);
    s.level++;
    for (const f of s.party) f.hp = maxHp(s);
    ev.push({ t: 'level', level: s.level, unlocked: [
      ...SKILL_IDS.filter((k) => SKILLS[k].unlock === s.level).map((k) => SKILLS[k].name),
    ] });
  }
  s.enemy = null; s.mode = 'walk'; s.timer = 2.4;
  const on = () => { s.mile++; s.kills = 0; ev.push({ t: 'mile', mile: s.mile }); };
  if (s.bossRun) { s.bossRun = s.bossReady = false; s.bossesBeaten++; on(); s.timer = 9.4; /* long enough to see it fall, be paid, and be told where he is */ }
  else if (!s.bossReady && !s.place && ++s.kills >= killsFor(s.mile)) {
    if (isBossMile(s.mile)) { s.bossReady = true; ev.push({ t: 'bossReady' }); } else on();
  }
  ev.push({ t: 'walk' });
}

/** Hand over whatever he has earned and does not have yet. */
function finds(s: State, ev: Event[]) {
  for (const id of WEAPON_IDS) {
    const { foe, job, hauls } = WEAPONS[id];
    if (ownedOf(s).includes(id) || (job ? (s.worked?.[job] ?? 0) < hauls! : foe && !s.beaten?.[foe])) continue;
    s.owned = [...ownedOf(s), id]; s.fresh = [...(s.fresh ?? []), id]; s.broken = [...(s.broken ?? []), id]; ev.push({ t: 'find', id });
  }
}

/** Where he is fighting: the region he has gone back to, or the deepest he has reached. */
export const placeOf = (s: State) => REGIONS.find((r) => r.id === s.place) ?? regionAt(s.mile);
const perk = (s: State, p: keyof typeof PERKS) => (placeOf(s).perk === p ? PERKS[p].by : 1);
/** Regions whose boss has fallen, other than the one he is already working through. */
export const clearedOf = (s: State) => REGIONS.filter((r, i) => (i + 1) * BOSS_EVERY < s.mile && r !== regionAt(s.mile));

export const jobOf = (s: State): JobId => s.job ?? 'fight';
export const jobMarks = (s: State, job: WorkId) => markOf(s.worked?.[job] ?? 0);
export const paceOf = (s: State, job: WorkId) => JOBS[job].time * (1 - JOB_PACE * jobMarks(s, job)) * (1 - 0.08 * plain(s, ROOTS[job].knots[0].id))
  * (job === 'forage' && rule(s, 'streak') && (s.row ?? 0) >= 5 ? 0.75 : job === 'dig' ? (rule(s, 'deeper') ? 1.5 : 1) * (rule(s, 'settled') && (s.stay ?? 0) >= 30 ? 0.75 : 1) : 1);

/* ---- Roots: what his jobs have taught him ---- */
const taken = (s: State, id: KnotId) => s.jobKnots?.[id] ?? 0;
export { taken as jobSteps };
/** How many of a knot's small steps he has, and whether he has its rule. */
const plain = (s: State, id: KnotId) => Math.min(taken(s, id), 2);
export const rule = (s: State, id: KnotId) => { const n = taken(s, id); return n > 0 && n >= (knotOf(id)?.knot.steps.length ?? 99); };
/** Marks earned at a job and not yet spent on its root. */
export const spare = (s: State, job: WorkId) => jobMarks(s, job) - ROOTS[job].knots.reduce((n, k) => n + taken(s, k.id), 0);
/** One side of a job's tree, or its trunk, as a plain line of steps from first to last. */
export const lineOf = (job: WorkId, side: Knot['side']) => ROOTS[job].knots.filter((k) => k.side === side).flatMap((k) => k.steps.map((text, i) => ({ knot: k, step: i, text })));
/** How far along that line he is, and whether the next step on it is his to take. */
export const alongOf = (s: State, job: WorkId, side: Knot['side']) => ROOTS[job].knots.reduce((n, k) => n + (k.side === side ? taken(s, k.id) : 0), 0);
export const lineOpen = (s: State, job: WorkId, side: Knot['side']) => side === 'trunk' || alongOf(s, job, 'trunk') === lineOf(job, 'trunk').length;
/** Spend one mark on the next step of a line. */
export function learn(s: State, job: WorkId, side: Knot['side']): boolean {
  const next = lineOf(job, side)[alongOf(s, job, side)]; if (!next || spare(s, job) < 1 || !lineOpen(s, job, side)) return false;
  s.jobKnots = { ...s.jobKnots, [next.knot.id]: next.step + 1 }; return true;
}
/** Hand the last step of a line back. The trunk holds the sides up, so it comes back last. */
export const canUnlearn = (s: State, job: WorkId, side: Knot['side']) => !s.bossRun && alongOf(s, job, side) > 0 && (side !== 'trunk' || !(alongOf(s, job, 'hand') + alongOf(s, job, 'idle')));
export function unlearn(s: State, job: WorkId, side: Knot['side']): boolean {
  if (!canUnlearn(s, job, side)) return false;
  const last = lineOf(job, side)[alongOf(s, job, side) - 1]; s.jobKnots = { ...s.jobKnots, [last.knot.id]: last.step }; trim(s); return true;
}
/** What no longer has the room it was given. */
function trim(s: State) {
  if (!rule(s, 'seconds') && (s.suppers?.length ?? 0) > 1) s.suppers = s.suppers!.slice(-1);
  for (const g of GRIP_IDS) if (rackOf(s, g).length > rackRoom(s)) s.racks = { ...s.racks, [g]: rackOf(s, g).slice(-rackRoom(s)) };
}
/** Take every mark back. Free, except in the middle of a boss. */
export function uproot(s: State, job: WorkId): boolean {
  if (s.bossRun || !ROOTS[job]) return false;
  const kept = { ...s.jobKnots }; for (const k of ROOTS[job].knots) delete kept[k.id]; s.jobKnots = kept; trim(s);
  return true;
}

/* ---- Places, rare finds, and what they turn into ---- */
export const spotOpen = (s: State, id: SpotId) => s.level >= JOBS_LEVEL && (!SPOTS[id].after || !!s.beaten?.[SPOTS[id].after!]);
export const spotOf = (s: State, job: WorkId): SpotId => (job === 'tinker' ? 'den' : job === 'cook' ? 'bell' : s.at?.[job] ?? (job === 'forage' ? 'quay' : 'seam'));
export const findEvery = (s: State, job: WorkId) => (rule(s, ROOTS[job].knots[0].id) ? 9 : FIND_EVERY);
/** Hauls until the next rare find at a place. */
export const nextFind = (s: State, id: SpotId) => Math.max(1, findEvery(s, SPOTS[id].job) - (s.since?.[id] ?? 0));
/** What is in a place's collection: everything whose number has come up there. */
export const hauledAt = (s: State, id: SpotId) => s.hauled?.[id] ?? 0;
export const hasKept = (s: State, id: SpotId, i: number) => hauledAt(s, id) >= KEEP_AT[i];
/** Whether he has ever turned up the rare thing of a place. */
export const metFind = (s: State, id: FindId) => findsOf(s, id) > 0 || hauledAt(s, FINDS[id].from) >= 12 || (s.crafted ?? []).some((a) => ALTERS[a].find === id) || SUPPER_IDS.some((k) => s.cooked?.[k] && SUPPERS[k].needs.includes(id));
export const setDone = (s: State, id: SpotId) => !!SETS[id] && hasKept(s, id, SETS[id]!.length - 1);
/** Hauls until something new for the collection turns up. */
export const nextKept = (s: State, id: SpotId) => { const at = KEEP_AT.find((n) => n > hauledAt(s, id)); return at ? Math.ceil((at - hauledAt(s, id)) / meshOf(s) - 1e-6) : 0; };
const meshOf = (s: State) => (rule(s, 'keepnet') ? 1.5 : 1);
/** `by` hauls' worth of looking at a place: the rare thing, and the collection. */
function turnUp(s: State, id: SpotId, by: number, ev: Event[], rare = by) {
  const { job, find } = SPOTS[id], every = findEvery(s, job); let since = (s.since?.[id] ?? 0) + rare;
  if (since >= every) { since -= every; s.finds = { ...s.finds, [find!]: findsOf(s, find!) + (job === 'dig' && rule(s, 'deeper') ? 2 : 1) }; ev.push({ t: 'rare', id: find! }); }
  s.since = { ...s.since, [id]: since };
  const had = hauledAt(s, id), now = had + by * meshOf(s), set = SETS[id]!; s.hauled = { ...s.hauled, [id]: now };
  set.forEach((k, i) => { if (had < KEEP_AT[i] && now >= KEEP_AT[i]) ev.push({ t: 'kept', id: k, from: id, last: i === set.length - 1 }); });
}
export const findsOf = (s: State, id: FindId) => s.finds?.[id] ?? 0;
/** Weapons as he finds them, and as they are once he has been at them. */
export const isBroken = (s: State, id: WeaponId) => !!s.broken?.includes(id);
export function mended(s: State, id: WeaponId) { s.broken = (s.broken ?? []).filter((x) => x !== id); }
/** What is fitted to a rack, how much it holds, and what he has made whether fitted or not. */
export const rackOf = (s: State, g: Grip) => s.racks?.[g] ?? [];
export const rackRoom = (s: State) => RACK + +rule(s, 'two');
export const crafted = (s: State, id: AlterId) => !!s.crafted?.includes(id);
/** Upgrades at work: those on the rack for whatever is in his hand, broken or not. */
export const worksOn = (s: State): AlterId[] => rackOf(s, WEAPONS[handOf(s)].grip);
const hardOf = (s: State) => (rule(s, 'string') ? 2 : 1);
const roped = (s: State, f: Fighter) => { if (worksOn(s).includes('rope')) for (const k of SKILL_IDS) if (f.cds[k]) f.cds[k] = Math.max(0, f.cds[k]! - 3 * hardOf(s)); };
/** Fit an upgrade he has made, or take it off. Free, and as often as he likes. On a full rack the one that has been there longest makes room. */
export function fit(s: State, id: AlterId): boolean {
  if (!crafted(s, id) || s.bossRun) return false;
  const g = ALTERS[id].grip, on = rackOf(s, g);
  s.racks = { ...s.racks, [g]: on.includes(id) ? on.filter((x) => x !== id) : [...on, id].slice(-rackRoom(s)) }; return true;
}
export interface Price { grub: number; scrap: number; finds: Partial<Record<FindId, number>>; blows: number }
export function priceOf(s: State, m: Make): Price {
  if (m.what === 'supper') return { grub: ((rule(s, 'taste') ? 5 : COOK.grub) - plain(s, 'stock')) * (rule(s, 'same') ? 2 : 1), scrap: 0, finds: Object.fromEntries(SUPPERS[m.id].needs.map((k) => [k, 1])), blows: COOK.blows };
  const less = 3 * plain(s, 'measure') + 2 * plain(s, 'start');
  if (m.what === 'mend') { const M = MENDS[m.id] ?? PLAIN; return { grub: 0, scrap: rule(s, 'start') ? 0 : Math.round(M.scrap * (rule(s, 'cart') ? 0.75 : 1)), finds: M.finds, blows: Math.max(4, MEND_BLOWS - less) }; }
  const two = rule(s, 'two') ? 2 : 1, A = ALTERS[m.id], n = s.crafted?.length ?? 0, half = rule(s, 'offcuts') && altersFor(A.grip).filter((k) => k !== m.id && crafted(s, k)).length % 2 ? 0.5 : 1;
  const scrap = (FIT.scrap + FIT.more * (rule(s, 'measure') ? 0 : n)) * (rule(s, 'cart') ? 0.75 : 1) - 5 * plain(s, 'offcuts');
  return { grub: 0, scrap: Math.max(10, Math.round(scrap * two * half)), finds: { [A.find]: Math.ceil((rule(s, 'fiddle') ? 2 : FIT.finds) * half) }, blows: (FIT.blows - less) * two };
}
const wants = (p: Price) => Object.entries(p.finds) as [FindId, number][];
/** The rare things still short for something. */
export const shortOf = (s: State, m: Make) => wants(priceOf(s, m)).filter(([k, n]) => findsOf(s, k) < n).map(([k]) => k);
export const canMake = (s: State, m: Make) => { const p = priceOf(s, m); return (s.grub ?? 0) >= p.grub && (s.scrap ?? 0) >= p.scrap && !shortOf(s, m).length; };
/** Whether everything it needs can be found somewhere he can get to. */
export const canGet = (s: State, m: Make) => wants(priceOf(s, m)).every(([k]) => spotOpen(s, FINDS[k].from));
const pay = (s: State, p: Price, way = -1) => { s.grub = (s.grub ?? 0) + way * p.grub; s.scrap = (s.scrap ?? 0) + way * p.scrap; for (const [k, n] of wants(p)) s.finds = { ...s.finds, [k]: findsOf(s, k) + way * n }; };
const allowed = (s: State, m: Make) => (m.what === 'supper' ? !!SUPPERS[m.id] : m.what === 'mend' ? isBroken(s, m.id) : !!ALTERS[m.id] && rackOpen(s, ALTERS[m.id].grip) && !crafted(s, m.id));
/** A rack is there once he owns something to go on it. */
export const rackOpen = (s: State, g: Grip) => ownedOf(s).some((w) => WEAPONS[w].grip === g);
export const nameOf = (m: Make) => (m.what === 'supper' ? SUPPERS[m.id].name : m.what === 'mend' ? WEAPONS[m.id].name : ALTERS[m.id].name);

/** Go somewhere to work. */
export function goTo(s: State, id: SpotId): boolean {
  const { job, find } = SPOTS[id]; if (!find || !spotOpen(s, id)) return false;
  const moved = spotOf(s, job) !== id; s.at = { ...s.at, [job]: id };
  if (jobOf(s) !== job) return setJob(s, job);
  if (moved) { delete s.helped; delete s.row; delete s.stay; s.work = paceOf(s, job); }
  return moved;
}
/** Make this now if he has what it takes; if not, off he goes to where the missing part is found, and he remembers what it was for. */
export function want(s: State, m: Make): 'making' | 'gathering' | null {
  if (s.level < JOBS_LEVEL || s.bossRun || !allowed(s, m)) return null;
  if (!canMake(s, m)) { const [short] = shortOf(s, m), to = short ? FINDS[short].from : m.what === 'supper' ? FINDS[SUPPERS[m.id].needs[0]].from : spotOf(s, 'dig'); if (!canGet(s, m)) return null; s.goal = m; goTo(s, to); return 'gathering'; }
  if (s.making && (s.making.what !== m.what || s.making.id !== m.id)) putBack(s);
  if (!s.making) { const p = priceOf(s, m); pay(s, p); s.making = { ...m, done: 0, tapped: 0, paid: p }; }
  delete s.goal; const job = benchFor(m); if (jobOf(s) !== job) setJob(s, job); return 'making';
}
export const benchFor = (m: Make): WorkId => (m.what === 'supper' ? 'cook' : 'tinker');
/** Something else on the bench: everything that went into the last thing comes out again. */
function putBack(s: State) { if (s.making) pay(s, s.making.paid, 1); delete s.making; }

/** Lend a hand: tapped as the float goes under, the rock gives or the metal glows. Never needed, always worth something. */
export const LATE = 0.72;
export const ripe = (s: State) => { const j = jobOf(s); return j !== 'fight' && !s.under && !s.helped && 1 - (s.work ?? 9) / paceOf(s, j) >= LATE; };
export function help(s: State): boolean { if (!ripe(s)) return false; s.helped = true; return true; }

/** The one next thing worth doing, and why. Whatever else the game grows should speak through this and not through a list of quests. */
export type Next = { say: string; name: string; make: Make } | null;
export function nextUp(s: State): Next {
  if (s.level < JOBS_LEVEL || s.bossRun) return null;
  const job = jobOf(s);
  if (job !== 'fight') return s.goal && !s.making && canMake(s, s.goal) ? { say: s.goal.what === 'supper' ? 'Enough to cook' : s.goal.what === 'mend' ? 'Enough to mend it' : 'Enough to make it', name: nameOf(s.goal), make: s.goal } : null;
  if (!s.beatenBy || !s.bossReady || s.suppers?.length) {
    // what he is holding is broken, and there is something he can do about it
    const make: Make = { what: 'mend', id: handOf(s) }; return isBroken(s, make.id) && !s.making && canGet(s, make) ? { say: canMake(s, make) ? 'Broken. He can mend it now' : 'Broken. It can be mended', name: nameOf(make), make } : null;
  }
  // the supper that goes with what he already carries
  const has = s.party[0].slots.flatMap((x, i) => (x && slotOpen(s, i) ? [x.skill] : [])), ids = SUPPER_IDS.filter((k) => canGet(s, { what: 'supper', id: k })), fit = (k: SupperId) => SUPPERS[k].suits.filter((x) => has.includes(x)).length;
  if (!ids.length) return null;
  const id = ids.reduce((a, k) => (fit(k) > fit(a) ? k : a)), make: Make = { what: 'supper', id };
  return { say: canMake(s, make) ? 'Eat before trying again' : `Try it on a full stomach`, name: nameOf(make), make };
}
/** How many changes of look each slot has earned. */
export const looksOf = (s: State) => Object.fromEntries((Object.keys(GEAR) as GearId[]).map((g) => [g, lookOf(s.gear[g])])) as Record<GearId, number>;

/** At a pot or a bench with nothing on it. */
const stuck = (s: State, job: JobId) => (job === 'cook' || job === 'tinker') && (!s.making || benchFor(s.making) !== job);
function workTurn(s: State, job: WorkId, ev: Event[]) {
  for (const f of s.party) f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.11 * TICK);
  if (s.under) { s.under = Math.max(0, s.under - TICK); if (s.under < 1e-6) delete s.under; return; }
  if (stuck(s, job)) { setJob(s, 'fight'); ev.push({ t: 'job', job: 'fight' }); return; }
  s.work = (s.work ?? paceOf(s, job)) - TICK;
  if (s.work > 1e-6) return;
  const helped = !!s.helped; delete s.helped;
  let amount = 1, made: Make | null = null;
  const had = s.worked?.[job] ?? 0, n = had + 1; s.worked = { ...s.worked, [job]: n };
  if (job === 'tinker' || job === 'cook') {
    const m = s.making!; m.done += 1 + (helped ? 1 + 0.5 * plain(s, job === 'cook' ? 'stir' : 'glow') : 0); if (helped) m.tapped++;
    if (m.done >= m.paid.blows) { made = m; finish(s); }
  } else {
    const spot = spotOf(s, job), here = setDone(s, spot), sharp = helped && !(job === 'forage' && rule(s, 'nights')); s.row = helped ? (s.row ?? 0) + 1 : 0; s.stay = (s.stay ?? 0) + 1;
    const [tapped, fifth] = job === 'forage' ? ['wrists', 'keepnet'] : ['crack', 'cart'];
    if (sharp) amount += 1 + plain(s, tapped);
    if (n % 5 === 0) amount += 2 * plain(s, fifth);
    if (here) amount++;
    if (job === 'forage') { if (sharp && s.row % 3 === 0) amount += 2 * plain(s, 'streak'); if (rule(s, 'small')) amount = 0; s.grub = (s.grub ?? 0) + amount; }
    else { if (s.stay > 10) amount += plain(s, 'settled'); if (rule(s, 'props')) { amount *= 2; if (n % 10 === 0) { s.under = 20; ev.push({ t: 'roof' }); } } s.scrap = (s.scrap ?? 0) + amount; }
    const by = sharp && rule(s, tapped) ? 2 : 1; turnUp(s, spot, by, ev, by * (rule(s, 'small') && job === 'forage' ? 3 : 1));
  }
  s.work = paceOf(s, job);
  ev.push({ t: 'haul', job, amount, ...(helped && { helped }) });
  finds(s, ev);
  if (MARKS.includes(n)) { ev.push({ t: 'jobMark', job, mark: markOf(n) }); }
  // what he made was for something, so he goes back to it
  if (made) { ev.push({ t: 'made', make: made }); setJob(s, 'fight'); ev.push({ t: 'job', job: 'fight' }); }
}
/** A supper goes down him, on top of another only if he has the room. */
function serve(s: State, id: SupperId, tapped: number) {
  const left = Math.round((COOK.lasts + 10 * plain(s, 'seconds')) * (rule(s, 'stir') && tapped >= 5 ? 1.5 : 1) * (rule(s, 'hot') ? 0.5 : 1)), others = (s.suppers ?? []).filter((x) => x.id !== id);
  s.suppers = [...others.slice(rule(s, 'seconds') ? -1 : others.length), { id, left }]; s.cooked = { ...s.cooked, [id]: (s.cooked?.[id] ?? 0) + 1 };
}
function finish(s: State) {
  const m = s.making!; delete s.making;
  if (m.what === 'supper') return serve(s, m.id, m.tapped);
  if (rule(s, 'glow') && m.tapped >= 5) s.scrap = (s.scrap ?? 0) + Math.floor(m.paid.scrap / 2);
  if (m.what === 'mend') return mended(s, m.id);
  // it goes straight on: whatever made room for it is still his, and free to put back
  s.crafted = [...(s.crafted ?? []), m.id]; fit(s, m.id);
}

/** Advance a tenth of a second, in place. Chance comes only from state.seed, so it replays exactly. */
export function step(s: State): Event[] {
  const ev: Event[] = [], job = jobOf(s);
  if (job !== 'fight') { workTurn(s, job, ev); return ev; }
  if (rule(s, 'nights') && (s.lines = (s.lines ?? 0) + TICK) >= 60) { s.lines = 0; quiet(s, 'forage', ev); }
  if (s.mode !== 'fight') {
    for (const f of s.party) {
      f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * (s.mode === 'down' ? 0.33 : 0.11) * TICK);
      f.casting = null;
      for (const k of SKILL_IDS) if ((f.cds[k] ?? 0) > 0) f.cds[k] = Math.max(0, f.cds[k]! - TICK * haste(f));
    }
    s.timer -= TICK;
    if (s.timer <= 1e-6) {
      if (s.mode === 'down') { s.mode = 'walk'; s.timer = 2; ev.push({ t: 'walk' }); } else spawn(s, ev);
    }
    return ev;
  }
  const e = s.enemy!, me = s.party[0];
  s.full = Math.max(0, (s.full ?? 0) - TICK);
  if (s.grub && !s.full && me.hp < maxHp(s) / 2) { const amount = Math.round(maxHp(s) * (GRUB.heals + 0.01 * plain(s, 'lunch'))); s.grub--; s.full = GRUB.every * (rule(s, 'lunch') ? 0.5 : 1); me.hp += amount; ev.push({ t: 'eat', amount }); }
  for (const f of s.party) if (e.hp > 0) fighterTurn(s, f, e, ev);
  if (e.hp > 0) foeTurn(s, e, ev);
  if (e.hp <= 0) { win(s, e, ev); return ev; }
  if (s.party[0].hp <= 0) {
    const boss = s.bossRun; if (boss) s.beatenBy = e.id; digest(s);
    s.party[0].hp = 0; s.party[0].casting = null;
    s.enemy = null; s.bossRun = false; s.mode = 'down'; s.timer = 3;
    // a fall costs him a little of the room, never all of it
    if (!s.bossReady && !s.place) s.kills = Math.max(0, s.kills - 5);
    ev.push({ t: 'down', boss });
  }
  return ev;
}

/* ---- Player commands: the only inputs, each one checkable by a server. ---- */

/** Bring a ready skill forward. It must be one of the four he carries; nothing is aimed or steered. */
export function tap(s: State, id: SkillId): boolean {
  const f = s.party[0];
  if (s.mode !== 'fight' || (f.cds[id] ?? 0) > 0.5 || !f.slots.some((x, i) => x?.skill === id && slotOpen(s, i))) return false;
  f.queued = id;
  return true;
}

/** Put a skill in a slot. If it already sits in another slot, the two trade places. */
export function equip(s: State, slot: number, id: SkillId): boolean {
  const f = s.party[0];
  if (!SKILLS[id] || !unlocked(s, id) || !(slot in f.slots) || !slotOpen(s, slot)) return false;
  const at = f.slots.findIndex((x) => x?.skill === id);
  if (at === slot) return true;
  const was = f.slots[slot];
  f.slots[slot] = at >= 0 ? f.slots[at] : { skill: id, rule: SKILLS[id].rules[0] };
  if (at >= 0) f.slots[at] = was;
  else if (SKILLS[id].arm && was) f.slots[slot]!.was = { skill: was.skill, rule: was.rule };
  return true;
}

/** Put something in his hand, or on top of the sack. If it is already in the other place, the two trade. Free, at any time. */
export function carry(s: State, where: 'hand' | 'sack', id: LoadId): boolean {
  const hand = handOf(s), load = loadOf(s);
  if (id !== 'junk' && !ownedOf(s).includes(id)) return false;
  if (where === 'hand') {
    if (id === 'junk') return false;
    if (id === hand) return true;
    if (id === load) s.load = hand;
    s.hand = id;
  } else {
    // his hand is never left empty
    if (id === hand) { if (load === 'junk') return false; s.hand = load; }
    s.load = id;
  }
  if (handOf(s) !== hand) regrip(s);
  return true;
}

/** Skills that belong to a weapon he has put away leave their slot to the new one's skill, or to what was there before. */
function regrip(s: State) {
  for (const f of s.party) {
    const gone = (k?: SkillId | 'core' | null) => !!k && k !== 'core' && !!SKILLS[k].arm && !unlocked(s, k), free = (k?: SkillId): k is SkillId => !!k && unlocked(s, k) && !f.slots.some((x) => x?.skill === k);
    f.slots.forEach((x, i) => {
      if (!x || !gone(x.skill)) return;
      const next = WEAPONS[handOf(s)].skill;
      f.slots[i] = free(next) ? { skill: next, rule: SKILLS[next].rules[0], was: x.was } : x.was && free(x.was.skill) ? { ...x.was } : null;
    });
    if (gone(f.casting?.id)) f.casting = null;
    if (gone(f.queued)) f.queued = null;
  }
}

export function setRule(s: State, slot: number, rule: Rule): boolean {
  const x = s.party[0].slots[slot];
  if (!x || !SKILLS[x.skill].rules.includes(rule)) return false;
  x.rule = rule;
  return true;
}

export function setTwist(s: State, id: SkillId, which: 0 | 1): boolean {
  if (marks(s, id) < TWIST_AT || (which !== 0 && which !== 1)) return false;
  s.twists = { ...s.twists, [id]: which };
  return true;
}

/** Put him to something else. Whatever he was fighting is left where it stood, boss included. */
export function setJob(s: State, job: JobId): boolean {
  if (!JOBS[job] || s.level < JOBS_LEVEL || job === jobOf(s) || stuck(s, job)) return false;
  Object.assign(s, { job, enemy: null, bossRun: false, mode: 'walk', timer: 2.4 });
  Object.assign(s.party[0], { casting: null, queued: null });
  delete s.helped; delete s.row; delete s.stay; if (job === 'fight') delete s.work; else s.work = paceOf(s, job);
  return true;
}

/** Go back to a cleared region, or push on with null. It takes him off whatever job he was at. */
export function setPlace(s: State, id: RegionId | null): boolean {
  if (id ? s.place === id || !clearedOf(s).some((r) => r.id === id) : !s.place) return false;
  if (id) s.place = id; else delete s.place;
  if (jobOf(s) === 'fight' || !setJob(s, 'fight')) { Object.assign(s, { job: 'fight', enemy: null, bossRun: false, mode: 'walk', timer: 2.4 }); Object.assign(s.party[0], { casting: null, queued: null }); }
  return true;
}

/** The finds have been looked at. */
export const seen = (s: State, id: WeaponId) => { s.fresh = s.fresh?.filter((k) => k !== id); };

export function challenge(s: State): boolean {
  if (!s.bossReady || s.bossRun) return false;
  delete s.work; delete s.place; delete s.helped; delete s.under;
  Object.assign(s, { job: 'fight', bossRun: true, enemy: null, mode: 'walk', timer: 2.4 });
  return true;
}

export function buyGear(s: State, id: GearId): boolean {
  const cost = gearCost(s.gear[id]);
  if (s.gold < cost) return false;
  s.gold -= cost; const before = maxHp(s); s.gear[id]++; s.party[0].hp += maxHp(s) - before;
  return true;
}

export interface Away { seconds: number; gold: number; xp: number; kills: number; levels: number; miles: number; grub: number; scrap: number; /** Suppers cooked and alterations made. */ made: number; found: WeaponId[]; rare: FindId[]; kept: KeepId[] }

/** What the relic skills became, for saves made while there were relics. */
const RENAMED: Record<string, SkillId> = { jar: 'coals', skull: 'skulls', bell: 'sharpen', idol: 'bite', soul: 'rummage' };

/** Bring an older save up to date: nothing earned is lost, and nothing it names has to still exist. */
export function settle(s: State & { relics?: string[] }) {
  // tricks were always-on bonuses. Whoever had them starts with a twist to pick on each skill in use instead.
  for (const f of s.party as (Fighter & { passives?: unknown; showoff?: number })[]) if (f.passives) { delete f.passives; delete f.showoff; s.used = Object.fromEntries(f.slots.flatMap((x) => (x ? [[RENAMED[x.skill] ?? x.skill, MARKS[TWIST_AT - 1]]] : []))); }
  const now = (k: string) => RENAMED[k] ?? k as SkillId;
  if (s.relics) { s.learnt = [...new Set([...(s.learnt ?? []), ...s.relics.map(now)])]; delete s.relics; }
  // from before foes taught anything: whatever the rooms already cleared would have given
  s.learnt ??= SKILL_IDS.filter((k) => { const { from } = SKILLS[k]; for (let m = 1; from && m < s.mile; m++) { const r = regionAt(m), n = roomOf(m); if ((n === BOSS_EVERY ? r.boss : r.foes[n - 1]) === from) return true; } return false; });
  for (const f of s.party) {
    f.slots = f.slots.map((x) => { if (!x) return x; const skill = now(x.skill), k = SKILLS[skill]; return k ? { ...(x.was ? { was: x.was } : {}), skill, rule: k.rules.includes(x.rule) ? x.rule : k.rules[0] } : null; });
    f.cds = Object.fromEntries(Object.entries(f.cds).map(([k, v]) => [now(k), v]));
    if (f.casting && f.casting.id !== 'core' && !SKILLS[f.casting.id]) f.casting = null;
    if (f.queued && !SKILLS[f.queued]) f.queued = null;
  }
  // from before throwing had a slot of its own: the lantern used to pay for it
  s.gear.sack ??= s.gear.lantern;
  // from before ranks multiplied: the rank that is worth at least as much as the old one was
  if (!s.ranks) { for (const g of Object.keys(s.gear) as GearId[]) s.gear[g] = Math.ceil(Math.log(1 + 0.14 * s.gear[g]) / Math.log(RANK) - 1e-9); s.ranks = 2; s.blows = {}; }
  if (s.place && !clearedOf(s).some((r) => r.id === s.place)) delete s.place;
  // from before there were weapons to find: whatever he has already done would have brought him some
  if (!s.owned) {
    s.beaten = { ...s.beaten };
    for (let m = BOSS_EVERY; m < s.mile; m += BOSS_EVERY) s.beaten[bossFor(m)] ||= 1;
    finds(s, []); s.owned = ownedOf(s); delete s.broken;
  }
  if (s.hand && !s.owned.includes(s.hand)) delete s.hand;
  if (s.load && s.load !== 'junk' && (!s.owned.includes(s.load) || s.load === handOf(s))) delete s.load;
  regrip(s);
  if (s.job && !JOBS[s.job]) s.job = 'fight';
  // from when scrap bought gear ranks and was worth more the deeper he was: a fair heap of the new sort
  if (!s.jobKnots) { s.jobKnots = {}; s.scrap = Math.min(120, s.scrap ?? 0); delete s.bench; delete s.blows; }
  // from when every weapon took the same three changes, cooking was tinkering, and a job's tree taught him to fight
  // and from when upgrades belonged to one weapon: what he made is still his, and what was fitted goes on the rack
  const old = s as { altered?: Record<string, AlterId[]>; fitted?: number };
  if (s.crafted) s.crafted = s.crafted.filter((x) => ALTERS[x]);
  if (old.altered) for (const x of Object.values(old.altered).flat()) if (crafted(s, x) && rackOf(s, ALTERS[x].grip).length < RACK) fit(s, x);
  delete old.altered; delete old.fitted;
  if (s.broken) s.broken = s.broken.filter((x) => ownedOf(s).includes(x));
  if (s.making && !(s.making.what === 'supper' ? SUPPERS[s.making.id] && typeof s.making.paid.finds === 'object' : s.making.what === 'mend' ? isBroken(s, s.making.id) : ALTERS[s.making.id])) { s.grub = (s.grub ?? 0) + s.making.paid.grub; s.scrap = (s.scrap ?? 0) + s.making.paid.scrap; delete s.making; }
  if (s.goal && !(s.goal.what === 'supper' ? SUPPERS[s.goal.id] : s.goal.what === 'mend' ? isBroken(s, s.goal.id) : ALTERS[s.goal.id])) delete s.goal;
  for (const id of Object.keys(s.jobKnots)) if (!knotOf(id)) delete s.jobKnots[id];
  delete (s as { jobAim?: unknown }).jobAim;
  for (const j of WORK_IDS) { if (spare(s, j) < 0 || ROOTS[j].knots.some((k) => taken(s, k.id) && k.needs && !rule(s, k.needs))) for (const k of ROOTS[j].knots) delete s.jobKnots[k.id]; }
  if (stuck(s, jobOf(s))) { s.job = 'fight'; delete s.work; }
  if (s.enemy && !FOES[s.enemy.id]) Object.assign(s, { enemy: null, mode: 'walk', timer: 2, bossRun: false });
  return s;
}

/** Play out time away with the real rules, capped, and without starting boss fights. */
export function catchUp(s: State, seconds: number): Away {
  const capped = Math.min(Math.max(0, seconds), OFFLINE_CAP_S), from = { level: s.level, mile: s.mile, grub: s.grub ?? 0, scrap: s.scrap ?? 0 };
  const away: Away = { seconds: capped, gold: 0, xp: 0, kills: 0, levels: 0, miles: 0, grub: 0, scrap: 0, made: 0, found: [], rare: [], kept: [] };
  for (let n = Math.floor(capped / TICK); n > 0; n--) for (const e of step(s)) if (e.t === 'made') away.made++; else if (e.t === 'rare') away.rare.push(e.id); else if (e.t === 'kept') away.kept.push(e.id); else if (e.t === 'find') away.found.push(e.id); else if (e.t === 'kill') { away.gold += e.gold; away.xp += e.xp; away.kills++; }
  away.levels = s.level - from.level; away.miles = s.mile - from.mile; away.grub = (s.grub ?? 0) - from.grub; away.scrap = (s.scrap ?? 0) - from.scrap;
  return away;
}
