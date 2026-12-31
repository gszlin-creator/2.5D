import {
  type Cast, type FoeId, type GearId, type JobId, type Rule, type SkillId, type WorkId,
  type LoadId, type WeaponId, HEAVY, WEAPONS, WEAPON_IDS,
  CORE, FIRST, FOES, GEAR, GRUB, JOBS, JOBS_LEVEL, JOB_PACE, PERKS, RANK, REGIONS, TOUGHER, type RegionId, growth, killsFor, OFFLINE_CAP_S, MARKS, MARK_REST, RAGE_AFTER, SKILLS, SKILL_IDS, SLOT_LEVELS, TICK, TWIST_AT, markOf,
  BOSS_EVERY, bossFor, lookOf, regionAt, roomOf, gearCost, isBossMile, xpFor,
} from './data';
import { type PairId, type PersonId, PEOPLE, atHome, before, bossDown, chain, hauled, lodgers } from './people';
import { FROM_SACK, type Grip, type ItemId, type Kit, type Spot, EMPTY_PAYS, FIND_AFTER, FIRST_THINGS, ITEMS, ITEM_IDS, SPOTS4, STOPS, firstKit, leftIn, placeOfSpot, putOn } from './hoard';
import { type TemperId, type TemperRule, KNOTS, TEMPERS, follow, gain, has } from './roots';

/** was: what a weapon's skill took the place of, for when that weapon is put away. */
import { ALTERS, COOK, FINDS, FIND_EVERY, FIT, type FindId, type KnotId, type Make, ROOTS, SPOTS, SUPPERS, type SpotId, knotOf, wayTo } from './work';

export interface Slot { skill: SkillId; rule: Rule; was?: { skill: SkillId; rule: Rule } | null }

/** One fighter. `party` holds only the player today; companions can join as more of these. */
export interface Fighter {
  slots: (Slot | null)[];
  hp: number;
  energy: number;
  cds: Partial<Record<SkillId, number>>;
  swing: number;
  casting: { id: SkillId | 'core'; left: number; total: number; manual: boolean; /** The thing this skill comes with. id is then only the move it borrows. */ gift?: ItemId } | null;
  /** Seconds each thing on him still rests, the place he was asked to use next, seconds until another gear skill may start, and gold dust knocked loose. */
  rests?: Partial<Record<ItemId, number>>; asked?: Spot | null; pause?: number; dust?: number;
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
  /** How full his temper is, of 100, and how many seconds he has left as something bigger. now: the player has asked for it. */
  fury?: number; turned?: number; now?: boolean;
  /** Kept by rules from his roots: swings counted, blows remembered, the next swing doubled, the kind of skill used last, seconds of cover after a block, a second stitch on its way, health beyond full. */
  beats?: number; grudge?: number; follow?: boolean; last?: string; cover?: number; stitch?: number; crust?: number;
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
  /** Hard Hat: the first red blow to land does half. */
  hat?: boolean;
  /** Seconds until he throws it something to eat. */
  meal?: number;
  /** A hole has been dug under it. */
  hole?: boolean;
  /** Seconds until each pair of neighbours in the Warren can answer again. */
  rest?: Partial<Record<PairId, number>>;
  /** The first brawling skill has landed; he has already refused to fall once. */
  opened?: boolean; refused?: boolean;
  /** Bleeding: seconds left, and what each one takes. miss: how many of its attacks are sure to miss. */
  bleed?: number; bleedPower?: number; miss?: number; /** Good String has held him together once. */ held?: boolean;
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
  suppers?: { id: FindId; left: number }[];
  /** What has been done to each weapon, and how many alterations he has ever made. */
  altered?: Partial<Record<WeaponId, FindId[]>>;
  fitted?: number;
  /** Steps taken in each knot of a job's root, and the knot each job is growing towards. */
  jobKnots?: Record<KnotId, number>;
  jobAim?: Partial<Record<WorkId, KnotId>>;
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
  /** The people he has met and how many marks each friendship has, who is in the sack, and how far along their want is. */
  bonds?: Partial<Record<PersonId, number>>;
  rider?: PersonId;
  favours?: Partial<Record<PersonId, number>>;
  /** The Warren: who lives in each space, and which are dug. Seconds each lodger has been at it. */
  rooms?: (PersonId | null)[];
  dug?: number[];
  lodge?: Partial<Record<PersonId, number>>;
  /** Steps taken in each knot of his roots, the knot he is saving for. */
  roots?: Record<string, number>;
  aim?: string;
  /** What is in the temper slot, and when it goes off. */
  temper?: TemperId;
  temperRule?: TemperRule;
  /** What he has on him. Set once the collection is his: it takes the place of `hand`, `load`, the lantern and Paid in Full. */
  kit?: Kit;
  /** Everything found, in order, and what he has not looked at yet. */
  things?: ItemId[];
  freshThings?: ItemId[];
  /** Weapons still broken: he can hold one, but it gives him nothing until it is mended at the bench. */
  broken?: ItemId[];
  /** What the bench has fitted for good, by kind of weapon. */
  racks?: Partial<Record<Grip, FindId[]>>;
  /** Gear skills he keeps for bosses, foes beaten in each region since its last find, and study material. */
  keeps?: Partial<Record<Spot, true>>;
  hunts?: Partial<Record<RegionId, number>>;
  notes?: number;
}

/** Why a blow landed far harder than it had to. These are the game's critical hits: earned by a set-up, never by luck. */
export type Combo = 'dazed' | 'held' | 'lit' | 'sharp' | 'hole' | 'coins';
/** A lasting condition that has just taken hold. */
export type Status = 'burning' | 'hotter' | 'trapped' | 'blinded' | 'delayed' | 'sharpened' | 'furious' | 'undermined' | 'buried' | 'staggered' | 'baited' | 'hurried' | 'bleeding' | 'frozen' | 'fooled';

export type Event =
  | { t: 'walk' } | { t: 'spawn'; id: FoeId }
  | { t: 'swing'; amount: number; crit?: Combo }
  | { t: 'cast'; id: SkillId | 'core'; time: number; gift?: ItemId }
  | { t: 'land'; id: SkillId | 'core'; amount: number; flare: boolean; crit?: Combo; left?: Status[]; gift?: ItemId }
  | { t: 'burn'; amount: number } | { t: 'bleed'; amount: number } | { t: 'heal'; amount: number }
  | { t: 'foeSwing'; amount: number; blocked: boolean; missed?: boolean }
  | { t: 'foeCast'; name: string; kind: Cast['kind'] }
  | { t: 'foeHeavy'; amount: number; blocked: boolean; missed?: boolean }
  | { t: 'foeDrain'; amount: number } | { t: 'regrow'; amount: number }
  | { t: 'spike'; amount: number } | { t: 'broken' } | { t: 'stagger'; perfect: boolean }
  | { t: 'kill'; id: FoeId; gold: number; xp: number }
  | { t: 'pair'; id: PairId } | { t: 'favour'; id: PersonId; n: number } | { t: 'bond'; id: PersonId; mark: number }
  | { t: 'find'; id: WeaponId } | { t: 'thing'; id: ItemId } | { t: 'notes'; amount: number; gold: number } | { t: 'learn'; id: SkillId } | { t: 'mark'; id: SkillId; mark: number }
  | { t: 'job'; job: JobId } | { t: 'haul'; job: WorkId; amount: number; helped?: boolean } | { t: 'jobMark'; job: WorkId; mark: number } | { t: 'made'; make: Make } | { t: 'rare'; id: FindId } | { t: 'helped'; job: WorkId } | { t: 'roof' } | { t: 'bait' } | { t: 'eat'; amount: number }
  | { t: 'turn'; id: TemperId } | { t: 'shrink'; id: TemperId } | { t: 'rooted'; id: string }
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
export const maxHp = (s: State) => Math.round(110 * (1 + 0.1 * (s.level - 1)) * RANK ** (s.kit ? grown(s) : s.gear.coat) * (1 + 0.03 * plain(s, 'shored')) * gain(s, 'health') * (has(s, 'hide5r') ? 0.5 : 1));
/** How far his level alone has brought him. With the collection there is nothing to buy a rank of, so his swings, health and gear skills grow like this. */
export const grown = (s: State) => 0.56 * Math.min(18, s.level) + 0.32 * Math.max(0, s.level - 18);
/** What his swings and his gear hit with. His learnt skills go by the three below. */
export const might = (s: State) => base(s) * RANK ** (s.kit ? grown(s) : s.gear.blade);
export const bladePower = (s: State) => base(s) * RANK ** s.gear.blade;
export const lanternPower = (s: State) => base(s) * RANK ** s.gear.lantern;
export const sackPower = (s: State) => base(s) * RANK ** s.gear.sack * (1 + 0.04 * (plain(s, 'gravel') + plain(s, 'straps')));
export const ownedOf = (s: State): WeaponId[] => s.owned ?? ['cleaver'];
export const handOf = (s: State): WeaponId => s.hand ?? 'cleaver';
export const loadOf = (s: State): LoadId => s.load ?? 'junk';
export const unlocked = (s: State, id: SkillId) => (SKILLS[id].arm && s.kit ? false : SKILLS[id].arm ? handOf(s) === SKILLS[id].arm : SKILLS[id].from ? !!s.learnt?.includes(id) : s.level >= SKILLS[id].unlock);
export const slotOpen = (s: State, i: number) => s.level >= (SLOT_LEVELS[i] ?? 0);
export const marks = (s: State, id: SkillId) => markOf(s.used?.[id] ?? 0);
/** The twist in force, if he has earned one and picked it. */
export const twist = (s: State, id: SkillId) => (marks(s, id) >= TWIST_AT ? s.twists?.[id] : undefined);
const EGGED: SkillId[] = ['frenzy', 'sharpen', 'rummage'];
const rested = (s: State, id: SkillId) => (has(s, 'thumbs5l') ? 2 / 3 : 1) * (has(s, 'hide5l') ? 1.2 : 1) * (has(s, 'thumbs5r') ? (s.party[0].slots[0]?.skill === id ? 0.5 : 1.25) : 1);
export const restOf = (s: State, id: SkillId) => SKILLS[id].cd * (1 - MARK_REST * marks(s, id)) * (s.roots ? rested(s, id) : 1) * (EGGED.includes(id) && ate(s, 'egg') ? 0.5 : 1);
/** What he has turned into, for as long as it lasts. */
export const formOf = (s: State): TemperId | undefined => ((s.party[0].turned ?? 0) > 0 ? s.temper : undefined);
export const haste = (f: Fighter, s?: State) => (f.frenzy > 0 || (s && has(s, 'knuckles5r') && f.hp < maxHp(s) / 2) ? 1.4 : 1) * (s?.kit && works(s, 'nothing') ? 1 + 0.5 * (1 - Math.max(0, f.hp) / maxHp(s)) : 1);
/** Whether this is on him and in one piece. */
export const works = (s: State, id: ItemId) => !!s.kit && SPOTS4.some((p) => s.kit![p] === id) && !s.broken?.includes(id);
/** The gear skill in a place, if there is one and it is not broken. */
export const giftIn = (s: State, spot: Spot): ItemId | null => { const id = s.kit?.[spot]; return id && ITEMS[id].rest && works(s, id) ? id : null; };
/** Long fights turn against you, so out-healing a boss is not a plan. */
export const rage = (e: Enemy) => 1 + 0.05 * Math.max(0, e.age - RAGE_AFTER);

function rand(s: State): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Bait: two grub every so often, and it stops to eat. */
function feed(s: State, e: Enemy, ev: Event[]) {
  if (!rule(s, 'bait') || (e.meal = (e.meal ?? 0) - TICK) > 0 || (s.grub ?? 0) < 2) return;
  s.grub = s.grub! - 2; e.meal = 12; e.slow = Math.max(5, e.slow); ev.push({ t: 'bait' });
}
/** Whether this is one of the meals in him. The fight that finishes it still counts. */
const ate = (s: State, id: FindId) => !!s.suppers?.some((m) => m.id === id);
/** What supper, and the roots of his jobs, do as a fight begins. */
function opening(s: State, e: Enemy, ev: Event[]) {
  for (const m of s.suppers ?? []) if (m.id === 'cap') { e.burn = 8; e.burnPower = lanternPower(s) * 0.55; }
  e.meal = 0; feed(s, e, ev);
  if (rule(s, 'shored')) e.hat = true;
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
    if (s.roots) { Object.assign(f, { grudge: 0, cover: 0, follow: false }); if (s.temper && has(s, 'blood5l') && s.temper !== 'clock') turn(s, f, ev); }
    if (s.bossRun) Object.assign(f, { hp: maxHp(s), energy: 0, cds: {}, frenzy: 0, sharp: 0, keen: 0 });
    f.asked = null; // what his gear still rests carries over from foe to foe, boss included
  }
  opening(s, s.enemy, ev);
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
      if (skill === 'guard') return c.kind === 'heavy' && e.cast.left <= 0.7 * (e.slow > 0 ? 0.6 : 1); // a trapped foe is slower, and the lid would be down again before it landed
      if (skill === 'sand') return c.kind === 'channel';
      return true;
    }
  }
}

/** How much longer a foe lies open once what covered it is off. */
const OPEN = 1.5;
function stagger(s: State, e: Enemy, manual: boolean, ev: Event[]) {
  e.stagger = (manual ? 4.5 : 2.5) + (FOES[e.id].hoard ? OPEN : 0) + +has(s, 'knuckles2');
  if (has(s, 'blood4l')) stoke(s, s.party[0], 25);
  e.cast = null;
  ev.push({ t: 'stagger', perfect: manual });
}

/** Fill his temper, unless it is out already. */
function stoke(s: State, f: Fighter, amount: number) { if (s.temper && !((f.turned ?? 0) > 0)) f.fury = Math.min(100, (f.fury ?? 0) + amount * gain(s, 'temper') * (has(s, 'blood5l') ? 0.5 : 1)); }
function turn(s: State, f: Fighter, ev: Event[]) {
  const id = s.temper!; f.fury = 0; f.now = false;
  if (id === 'clock') f.cds = {}; else f.turned = TEMPERS[id].time + 3 * +has(s, 'blood1l') - 3 * +has(s, 'blood5r');
  ev.push({ t: 'turn', id });
  if (has(s, 'blood1r')) mend(s, f, maxHp(s) * 0.2, ev);
  if (has(s, 'blood2')) hurry(f, null, 5);
}
function temperTurn(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  if ((f.turned ?? 0) > 0) {
    f.turned = Math.max(0, f.turned! - TICK);
    if (f.turned < 1e-6) { f.turned = 0; ev.push({ t: 'shrink', id: s.temper! }); if (has(s, 'blood5r')) land(s, f, e, 'core', false, ev); }
    return;
  }
  if (s.temper === 'puffed') stoke(s, f, 4 * TICK);
  const r = s.temperRule ?? 'ready';
  if ((f.fury ?? 0) >= 100 && (f.now || r === 'ready' || (r === 'hurt' && f.hp < maxHp(s) / 2) || (r === 'cast' && !!e.cast) || (r === 'boss' && s.bossRun))) turn(s, f, ev);
}

function start(s: State, f: Fighter, id: SkillId | 'core', manual: boolean, ev: Event[]) {
  const time = id !== 'core' && SKILLS[id].kind === 'Tinkering' && has(s, 'thumbs0') ? 0 : (id === 'core' ? CORE.cast : SKILLS[id].cast) / haste(f, s);
  if (id === 'core') f.energy = 0; else f.cds[id] = restOf(s, id);
  f.casting = { id, left: time, total: time, manual };
  ev.push({ t: 'cast', id, time });
}

function mend(s: State, f: Fighter, amount: number, ev: Event[]) {
  if (s.roots) amount *= gain(s, 'heal') * (has(s, 'knuckles5r') ? 2 / 3 : 1);
  const heal = Math.round(Math.min(maxHp(s) - f.hp, amount));
  if (has(s, 'hide4r')) f.crust = Math.min(maxHp(s) * 0.15, (f.crust ?? 0) + Math.max(0, amount - heal));
  f.hp += heal; if (heal > 0) ev.push({ t: 'heal', amount: heal });
}

/** Take time off the rest of his other skills. */
const hurry = (f: Fighter, but: SkillId | null, seconds: number, only = SKILL_IDS) => { for (const k of only) if (k !== but && f.cds[k]) f.cds[k] = Math.max(0, f.cds[k]! - seconds); };
/** Bring what he carries nearer to ready. */
const sooner = (f: Fighter, seconds: number) => { for (const k in f.rests) f.rests[k as ItemId] = Math.max(0, f.rests[k as ItemId]! - seconds); };
/** Set-ups that pay off fill the lantern, or with the collection make his gear ready sooner. */
const fill = (s: State, f: Fighter, amount: number) => { if (s.kit) { sooner(f, amount * SOONER); return; } f.energy = Math.min(CORE.energy, f.energy + amount * (has(s, 'arm5r') ? 2 : 1)); };

const SOONER = 0.1, PAYS_OFF = 3;
/** Skills whose `flare` means they hit far harder than usual, and what they needed for it. */
const PAYS: Partial<Record<string, Combo>> = { gale: 'lit', skulls: 'held', core: 'hole', change: 'coins' };

const longest = (f: Fighter, but?: SkillId) => SKILL_IDS.filter((x) => x !== but).reduce((a, x) => ((f.cds[x] ?? 0) > (f.cds[a] ?? 0) ? x : a), 'bonk');
/** What his roots and his temper make of a skill's strength. */
function lift(s: State, f: Fighter, e: Enemy, id: SkillId | 'core') {
  if (id === 'core') return gain(s, 'core') * (has(s, 'arm3r') ? 1 + 0.15 * (+(e.burn > 0) + +(e.slow > 0) + +(e.stagger > 0) + +!!e.blind) : 1) * (has(s, 'arm5r') ? 2 / 3 : 1) * (has(s, 'nose5l') && s.gold >= 100 ? 1.8 : 1);
  switch (SKILLS[id].kind) {
    case 'Brawling': return gain(s, 'brawl') * (has(s, 'knuckles5l') ? 1 + 0.25 * f.slots.filter((x) => x && SKILLS[x.skill].kind === 'Brawling').length : 1) * (has(s, 'knuckles4l') && !e.opened ? 3 : 1) * (has(s, 'knuckles4r') ? 1 + Math.min(1, 0.1 * (f.grudge ?? 0)) : 1);
    case 'Throwing': return gain(s, 'throw') * (has(s, 'knuckles5l') ? 0.5 : 1) * (formOf(s) === 'hob' ? 0.5 : 1) * (has(s, 'arm2') && f.last === 'Throwing' ? 1.4 : 1);
    case 'Tinkering': return gain(s, 'tinker');
  }
}
/** What his roots do once a skill has landed. */
function after(s: State, f: Fighter, e: Enemy, id: SkillId | 'core', amount: number, ev: Event[]) {
  if (amount && has(s, 'hide5r')) leech(s, f, amount, ev);
  if (id === 'core') return;
  const kind = SKILLS[id].kind; f.last = kind;
  if (s.temper === 'clock') stoke(s, f, 9);
  if (kind === 'Throwing' && has(s, 'arm0')) fill(s, f, 8);
  if (kind === 'Tinkering' && has(s, 'thumbs2')) hurry(f, id, 1);
  if (kind === 'Brawling' && amount) { e.opened = true; f.grudge = 0; if (has(s, 'knuckles3l')) { f.follow = true; f.swing = 0; } }
}
const leech = (s: State, f: Fighter, amount: number, ev: Event[]) => mend(s, f, Math.min(amount * 0.04, maxHp(s) * 0.05), ev);

function land(s: State, f: Fighter, e: Enemy, id: SkillId | 'core', manual: boolean, ev: Event[]) {
  // an edge waits for something to use it on
  const boost = f.sharp ? f.edge ?? 2 : 1, up = boost * (s.roots ? lift(s, f, e, id) : 1), blade = bladePower(s) * up, lamp = lanternPower(s) * up, fire = s.roots ? gain(s, 'burn') * (has(s, 'arm5l') ? 2 : 1) : 1, long = has(s, 'arm3l') ? 4 : 0, tw = id === 'core' ? undefined : twist(s, id);
  const full = maxHp(s), dazed = e.stagger > 0 || (id === 'bonk' && e.slow > 0 && has(s, 'knuckles1l')), lit = e.burn > 0, held = e.slow > 0;
  const was = { burn: e.burn, power: e.burnPower, slow: e.slow, blind: e.blind ?? 0, next: e.next[0], hole: !!e.hole, stagger: e.stagger, sharp: f.sharp ?? 0, frenzy: f.frenzy };
  let amount = 0, flare = false;
  switch (id) {
    case 'core': {
      const load = loadOf(s), big = sackPower(s) * up * (load === 'junk' ? HEAVY.junk : HEAVY.weapon) * (e.hole ? 2 : 1);
      amount = hurt(e, big * (load === 'cleaver' && dazed ? 3 : 1), load === 'hook' ? 'crush' : 'lantern'); flare = !!e.hole; e.hole = false;
      if (s.roots) { if (has(s, 'arm4r')) fill(s, f, 25); if (has(s, 'nose5l')) s.gold = Math.floor(s.gold * 0.99); if (has(s, 'thumbs4r')) f.cds[longest(f)] = 0; }
      switch (load) {
        case 'spade': e.slow = Math.max(6, e.slow); break;
        case 'hook': for (const k of SKILL_IDS) if (f.cds[k]) f.cds[k] = Math.max(0, f.cds[k]! - 5); break;
        case 'sock': fill(s, f, 33); break;
        case 'club': e.burn = Math.max(8, e.burn); e.burnPower = Math.max(e.burnPower * +lit, lamp * 0.55 * fire); break;
        // a big move already begun is held up, not undone: that takes a proper answer
        case 'pick': e.stagger = Math.max(2.5, e.stagger); break;
        case 'fish': e.blind = Math.max(2, e.blind ?? 0); break;
      }
      break;
    }
    case 'grave': amount = hurt(e, blade * 4, 'blade'); e.hole = true; if (tw === 0) fill(s, f, 25); if (tw === 1) e.slow = Math.max(3, e.slow); break;
    case 'reel': {
      const { i } = bait(s, f, e); flare = i >= 0; amount = hurt(e, blade * 5.5, 'blade');
      if (flare) e.next[i] = 0;
      if (tw === 0) e.blind = Math.max(1, e.blind ?? 0);
      if (tw === 1 && flare) fill(s, f, 25);
      break;
    }
    case 'change': { const n = Math.min(tw === 0 ? 12 : 6, f.coins ?? 0); flare = n >= 6; amount = hurt(e, blade * (1 + 0.9 * n), 'blade'); f.coins = 0; if (tw === 1) fill(s, f, n * 2.5); break; }
    case 'bonk': amount = hurt(e, blade * (dazed ? 6 : 3), 'blade'); if (tw === 0 && dazed) f.cds.bonk = Math.min(f.cds.bonk ?? 0, 2); if (tw === 1) e.blind = Math.max(1, e.blind ?? 0); break;
    case 'kindle': { const one = lamp * 0.55 * fire * (tw === 1 && held ? 2 : 1); amount = hurt(e, lamp * 0.8, 'lantern'); e.burn = (tw === 0 ? 10 : 6) + long; e.burnPower = lit && has(s, 'arm4l') ? Math.min(one * 3, Math.max(one, e.burnPower) + one * 0.6) : one; break; }
    case 'gale': {
      flare = lit; amount = hurt(e, lamp * 1.7 + e.burn * e.burnPower * 2.1 * (tw === 0 ? 0.67 : 1), 'lantern');
      if (tw !== 0) e.burn = 0;
      if (flare && has(s, 'thumbs3l')) f.cds.gale = Math.max(0, (f.cds.gale ?? 0) - 4);
      if (tw === 1 && flare) fill(s, f, 25);
      break;
    }
    case 'frost': amount = hurt(e, lamp * 2, 'lantern'); e.slow = (tw === 0 ? 8 : 5) + 3 * +has(s, 'arm1r'); if (tw === 1) e.next = e.next.map((n) => n + 2); break;
    case 'guard': f.guard = 0.9 + 0.5 * +has(s, 'hide1l'); f.guardManual = manual; break;
    case 'sand':
      amount = hurt(e, blade * 0.8, 'blade'); e.blind = Math.max((tw === 0 ? 3 : 1) + +has(s, 'arm1l') + +rule(s, 'gravel'), e.blind ?? 0);
      if (foeCast(e)?.kind === 'channel') { ev.push({ t: 'broken' }); stagger(s, e, manual, ev); if (tw === 1) fill(s, f, 50); }
      break;
    case 'frenzy': f.frenzy = (tw === 0 ? 9 : 6) + 3 * +has(s, 'knuckles1r'); break;
    case 'coals':
      flare = lit; amount = hurt(e, lamp * 2, 'lantern');
      if (lit) { e.burn = Math.max(6 + long, e.burn); e.burnPower *= 2; } else if (tw === 0) { e.burn = 6 + long; e.burnPower = lamp * 0.55 * fire; }
      if (tw === 1) hurry(f, id, 8, ['gale', 'bite']);
      break;
    case 'skulls': flare = held || (tw === 0 && dazed); amount = hurt(e, blade * (flare ? 9 : 4.5), 'blade'); if (tw === 1 && held) e.slow += 3; break;
    case 'bite': {
      const whole = f.hp >= full * 0.9;
      flare = lit || (tw === 0 && dazed); amount = hurt(e, blade * 2.6, 'blade');
      mend(s, f, Math.min(amount * 0.5, full * 0.06) * (has(s, 'knuckles3r') ? 2 : 1) * (flare ? 2 : 1), ev);
      if (tw === 1 && whole) fill(s, f, 33);
      break;
    }
    case 'anchor': amount = hurt(e, blade * 7, 'crush'); e.next = e.next.map((n) => n + (tw === 1 ? 7 : 4)); if (tw === 0) e.slow = Math.max(4, e.slow); break;
    case 'rummage':
      hurry(f, id, 6 + 3 * +has(s, 'thumbs1r'));
      if (tw === 0) f.cds[longest(f, id)] = 0;
      break;
    case 'sharpen': break;
    case 'snack': mend(s, f, full * (0.2 + 0.02 * plain(s, 'repairs')) * (s.roots ? gain(s, 'tinker') : 1) * (tw === 0 && f.hp < full / 2 ? 1.5 : 1), ev); if (has(s, 'thumbs4l')) f.stitch = 4; if (tw === 1) e.blind = Math.max(1, e.blind ?? 0); break;
  }
  if (id !== 'core' && SKILLS[id].kind === 'Tinkering' && rule(s, 'repairs')) hurry(f, id, 1);
  if (amount && f.sharp) f.sharp--;
  if (id === 'sharpen') { f.sharp = tw === 0 ? 2 : 1; f.edge = (tw === 0 ? 1.85 : 2) + 0.5 * +has(s, 'thumbs1l'); if (tw === 1) f.keen = 4; }
  if (id === 'rummage' && tw === 1) { f.sharp = 1; f.edge = 2; }
  if (s.roots) after(s, f, e, id, amount, ev);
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
  if (s.kit && (flare || crit)) sooner(f, PAYS_OFF);
  if (id !== 'core') { const had = s.used?.[id] ?? 0, n = had + perk(s, 'practice') * (Math.floor(had) % 2 && has(s, 'nose2') ? 2 : 1); s.used = { ...s.used, [id]: n }; if (markOf(n) > markOf(had)) ev.push({ t: 'mark', id, mark: markOf(n) }); }
}

/** Open a cut, or keep one open. */
const cut = (e: Enemy, seconds: number, power: number) => { e.bleedPower = (e.bleed ?? 0) > 0 ? Math.max(e.bleedPower ?? 0, power) : power; e.bleed = Math.max(e.bleed ?? 0, seconds); };

/** Whether this is a good moment for a gear skill. He never spends one on a foe that is nearly done. */
function worthIt(s: State, f: Fighter, e: Enemy, spot: Spot, id: ItemId) {
  if (s.keeps?.[spot] && !s.bossRun) return false;
  if (e.hp < e.maxHp * 0.3 && !s.bossRun) return false;
  if (STOPS.includes(id)) return !(e.stagger > 0);
  if (id === 'hook') return !e.cast && !(e.stagger > 0) && !bait(s, f, e).wait;
  if (id === 'sock') return (f.coins ?? 0) >= 12;
  if (id === 'orb') return !e.miss && !(e.stagger > 0);
  return true;
}
/** One gear skill at a time, so that each can be seen. */
function nextGift(s: State, f: Fighter, e: Enemy): { id: ItemId; manual: boolean } | null {
  const ready = (p: Spot) => { const id = giftIn(s, p); return id && !((f.rests?.[id] ?? 0) > 0) ? id : null; };
  if (f.asked) { const id = ready(f.asked); f.asked = null; if (id) return { id, manual: true }; }
  if ((f.pause ?? 0) > 0) return null;
  for (const p of SPOTS4) { const id = ready(p); if (id && worthIt(s, f, e, p, id)) return { id, manual: false }; }
  return null;
}
/** What each gear skill does when it lands. */
function give(s: State, f: Fighter, e: Enemy, item: ItemId, manual: boolean, ev: Event[]) {
  const blade = might(s), big = blade, lamp = blade, left: Status[] = [], like = ITEMS[item].like!; let amount = 0, flare = false;
  const stop = (seconds: number, as: Status) => { e.stagger = Math.max(e.stagger, seconds + (manual ? 0.5 : 0)); e.cast = null; left.push(as); };
  switch (item) {
    case 'sock': { const n = Math.min(40, f.coins ?? 0); flare = n >= 30; amount = hurt(e, blade * (4 + 0.6 * n), 'blade'); f.coins = 0; break; }
    case 'jotunn': amount = hurt(e, blade * 20, 'crush'); if (e.hp > 0) stop(4, 'frozen'); break;
    case 'spade': amount = hurt(e, blade * 8, 'crush'); if (e.hp > 0) stop(5, 'buried'); break;
    case 'hook': { const { i } = bait(s, f, e), next = i >= 0 ? i : e.next.reduce((a, n, x) => (a < 0 || n < e.next[a] ? x : a), -1); amount = hurt(e, blade * 14, 'blade'); if (next >= 0) { e.next[next] = 0; flare = true; left.push('baited'); } break; }
    case 'duster': amount = hurt(e, blade * 13, 'blade'); if (e.hp > 0) stop(2.5, 'staggered'); break;
    case 'knight': amount = hurt(e, blade * 5, 'blade'); cut(e, 8, blade * 1.8); left.push('bleeding'); break;
    case 'smoke': f.keen = 5; left.push('sharpened'); break;
    case 'orb': e.miss = 2; left.push('fooled'); break;
    case 'candle': amount = hurt(e, big * 6, 'lantern'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, lamp * 1.6); e.burn = Math.max(e.burn, 10); left.push('burning'); break;
    case 'anchor': amount = hurt(e, blade * 14, 'crush'); e.next = e.next.map((n) => n + 6); left.push('delayed'); break;
    case 'skulls': flare = e.slow > 0; amount = hurt(e, blade * (flare ? 22 : 11), 'blade'); break;
    case 'bell': amount = hurt(e, big * 8, 'crush'); if (e.hp > 0) stop(4, 'staggered'); break;
  }
  ev.push({ t: 'land', id: like, amount, flare, gift: item, ...(e.hp > 0 && left.length && { left }) });
}

function fighterTurn(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  const h = haste(f, s), dt = TICK, form = s.temper && formOf(s);
  for (const k of SKILL_IDS) if ((f.cds[k] ?? 0) > 0) f.cds[k] = Math.max(0, f.cds[k]! - dt * h * (form === 'hob' && SKILLS[k].kind === 'Brawling' ? 2 : 1));
  if (s.roots) {
    if (s.temper) { temperTurn(s, f, e, ev); if (e.hp <= 0) return; }
    f.cover = Math.max(0, (f.cover ?? 0) - dt);
    if (f.stitch) { f.stitch = Math.max(0, f.stitch - dt); if (f.stitch < 1e-6) { f.stitch = 0; mend(s, f, maxHp(s) * 0.1 * gain(s, 'tinker'), ev); } }
    if (has(s, 'hide1r') && f.hp < maxHp(s) / 2) f.hp += maxHp(s) * 0.01 * dt * gain(s, 'heal');
  }
  if (!s.kit) fill(s, f, 5 * dt * h * (ate(s, 'eel') ? 1.5 : 1));
  else { sooner(f, dt); f.pause = Math.max(0, (f.pause ?? 0) - dt); }
  f.guard = Math.max(0, f.guard - dt); f.frenzy = Math.max(0, f.frenzy - dt);
  f.swing -= dt * h * (form === 'hob' ? 1.5 : form === 'fomor' ? 0.5 : 1);

  if (f.casting) {
    f.casting.left -= dt;
    if (f.casting.left > 1e-6) return;
    const { id, manual, gift } = f.casting;
    f.casting = null;
    if (gift) give(s, f, e, gift, manual, ev); else land(s, f, e, id, manual, ev);
    f.swing = f.follow ? 0 : Math.max(f.swing, 0.35);
    return;
  }
  // A tap goes first, then the core skill, then the rotation from the top, then a plain swing.
  let next: SkillId | 'core' | null = null, manual = false;
  if (f.queued && !((f.cds[f.queued] ?? 0) > 0)) { next = f.queued; manual = true; f.queued = null; }
  const gift = !next && s.kit ? nextGift(s, f, e) : null;
  if (gift) {
    const like = ITEMS[gift.id].like!, time = 0.6 / h; f.rests = { ...f.rests, [gift.id]: ITEMS[gift.id].rest! }; f.pause = 6;
    f.casting = { id: like, left: time, total: time, manual: gift.manual, gift: gift.id }; ev.push({ t: 'cast', id: like, time, gift: gift.id }); return;
  }
  const slots = f.slots.filter((x, i): x is Slot => !!x && slotOpen(s, i)).sort((a, b) => FIRST.indexOf(a.skill) - FIRST.indexOf(b.skill));
  if (!next && !s.kit && f.energy >= CORE.energy) next = 'core';
  next ??= slots.find((x) => allows(s, f, e, x))?.skill ?? null;
  if (next) {
    start(s, f, next, manual, ev);
    if (f.casting!.left <= 0) { f.casting = null; land(s, f, e, next, manual, ev); }
    return;
  }
  if (f.swing <= 0 && !has(s, 'thumbs5l')) {
    f.swing = rule(s, 'digsin') ? 4 / 3 : 1;
    if (!s.kit) fill(s, f, 5);
    if (s.temper === 'hob') stoke(s, f, 6);
    f.beats = (f.beats ?? 0) + 1;
    const root = !s.roots ? 1 : gain(s, 'swing') * (has(s, 'knuckles0') && f.beats % 4 === 0 ? 3 : 1) * (f.follow ? 2 : 1) * (has(s, 'arm5l') ? 0.5 : 1) * (form === 'puffed' ? 1.5 : form === 'fomor' ? 4 : 1);
    if (f.follow) f.follow = false;
    // what has been done to the weapon: each asks for a condition some skill has to bring
    const hand: WeaponId | null = s.kit || rule(s, 'string') ? null : handOf(s), hard = rule(s, 'string') ? 2 : 1;
    for (const id of worksOn(s)) {
      if (id === 'penny' && e.stagger > 0) fill(s, f, 20 * hard);
      if (id === 'nail' && e.slow > 0) e.slow = Math.min(12, e.slow + hard);
      if (id === 'flint' && e.burn > 0) for (const x of SKILL_IDS) if (f.cds[x]) f.cds[x] = Math.max(0, f.cds[x]! - 0.5 * hard);
    }
    const nth = (n: number) => f.beats! % n === 0, k = (f.keen ? (s.kit ? 4 : 2) : 1) * (works(s, 'tooth') && nth(10) ? 3 : 1) * (f.frenzy > 0 && twist(s, 'frenzy') === 1 ? 1.6 : 1) * (hand === 'cleaver' ? 7 / 6 : hand === 'pick' && e.slow > 0 ? 2 : 1);
    if (hand === 'sock') f.coins = (f.coins ?? 0) + 1;
    if (hand === 'club' && e.burn > 0) e.burn = Math.max(e.burn, Math.min(10, e.burn + 0.6));
    if (hand === 'fish') f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.003);
    const crit: Combo | undefined = f.keen ? 'sharp' : hand === 'pick' && e.slow > 0 ? 'held' : undefined; if (f.keen) f.keen--;
    const amount = hurt(e, might(s) * k * root, 'blade'); ev.push({ t: 'swing', amount, ...(crit && { crit }) });
    if (has(s, 'hide5r')) leech(s, f, amount, ev);
    if (s.kit) { // what the thing in his hand does with every swing
      if (works(s, 'sock')) f.coins = (f.coins ?? 0) + 1;
      if (works(s, 'cleaver') && nth(3)) cut(e, 4, might(s) * 0.22);
      if (works(s, 'fish')) f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.004);
      if (works(s, 'wraps') && nth(10)) e.blind = Math.max(1, e.blind ?? 0);
      if (works(s, 'pick')) { f.dust = (f.dust ?? 0) + pay(s.mile) * 0.03; const n = Math.floor(f.dust); f.dust -= n; s.gold += n; }
    }
  }
}

/** How much of a blow gets through his hide. */
const guardOf = (s: State, f: Fighter) => (has(s, 'hide5l') ? 2 / 3 : 1) * (has(s, 'nose5r') ? 1.25 : 1) * ((f.cover ?? 0) > 0 ? 0.5 : 1) * (formOf(s) === 'puffed' ? 0.67 : 1);

function foeTurn(s: State, e: Enemy, ev: Event[]) {
  const f = s.party[0], spec = FOES[e.id];
  e.age += TICK; feed(s, e, ev);
  if (e.burn > 0) {
    const before = Math.ceil(e.burn - 1e-6);
    e.burn = Math.max(0, e.burn - TICK);
    if (Math.ceil(e.burn - 1e-6) < before) ev.push({ t: 'burn', amount: hurt(e, e.burnPower, 'lantern') });
  }
  else if (spec.regrow && Math.floor(e.age) !== Math.floor(e.age - TICK)) {
    const amount = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * spec.regrow));
    if (amount > 0) { e.hp += amount; ev.push({ t: 'regrow', amount }); }
  }
  if ((e.bleed ?? 0) > 0) { const was = Math.ceil(e.bleed! - 1e-6); e.bleed = Math.max(0, e.bleed! - TICK); if (Math.ceil(e.bleed - 1e-6) < was) ev.push({ t: 'bleed', amount: hurt(e, e.bleedPower ?? 0, 'blade') }); }
  const form = s.temper && formOf(s), dt = TICK * (e.slow > 0 ? 0.6 : 1);
  e.slow = Math.max(0, e.slow - TICK);
  if (e.stagger > 0) { e.stagger = Math.max(0, e.stagger - TICK); return; }
  const take = (raw: number, cut: number) => {
    if (e.miss) return 0;
    let amount = Math.max(1, Math.round(raw * rage(e) * cut * (e.blind ? 0.4 : 1) * (s.roots ? guardOf(s, f) : 1)));
    if (f.crust) { const c = Math.min(f.crust, amount); f.crust -= c; amount = Math.round(amount - c); }
    if (amount >= f.hp && !e.refused && has(s, 'hide2')) { e.refused = true; amount = Math.max(0, Math.ceil(f.hp) - 1); }
    if (amount >= f.hp && !e.held && works(s, 'string')) { e.held = true; amount = Math.max(0, Math.ceil(f.hp) - 1); }
    f.hp -= amount; if (e.blind) e.blind--;
    if (s.temper === 'fomor') stoke(s, f, 3 + (amount / maxHp(s)) * 160);
    if (s.roots) f.grudge = (f.grudge ?? 0) + 1;
    return amount;
  };
  /** An attack that was sure to miss has missed. */
  const missed = () => { if (!e.miss) return false; e.miss--; return true; };
  const pricked = (amount: number) => { if (amount && works(s, 'club')) cut(e, 4, might(s) * 0.45); };
  /** What a block is worth, beyond not being hit. */
  const blockPays = () => { if (has(s, 'hide3l')) f.cover = 3; const tw = twist(s, 'guard'); if (tw === 0) ev.push({ t: 'spike', amount: hurt(e, bladePower(s) * 2.5, 'blade') }); if (tw === 1) hurry(f, 'guard', 3); };
  for (let i = 0; i < e.next.length; i++) e.next[i] -= dt;
  if (e.cast) {
    const c = spec.casts[e.cast.i], was = e.cast.left;
    e.cast.left -= dt;
    if (c.kind === 'channel' && Math.floor(was / 0.5) !== Math.floor(Math.max(0, e.cast.left) / 0.5)) {
      const amount = take((e.dmg * c.mult) / (c.time / 0.5), (form === 'fomor' ? 2 : 1) * (rule(s, 'digsin') ? 0.6 : 1));
      if (!e.miss) e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.012));
      ev.push({ t: 'foeDrain', amount });
    }
    if (e.cast.left <= 1e-6) {
      e.cast = null;
      if (c.kind !== 'heavy') missed();
      else {
        const blocked = f.guard > 0;
        const hat = !blocked && !!e.hat; if (hat) e.hat = false;
        const amount = take(e.dmg * c.mult, (blocked || form === 'fomor' ? 0.15 : hat ? 0.5 : 1) * (rule(s, 'digsin') ? 0.6 : 1) * (works(s, 'watchman') ? 2 / 3 : 1)), gone = missed(); pricked(amount);
        ev.push({ t: 'foeHeavy', amount, blocked, ...(gone && { missed: true }) });
        if (blocked) { fill(s, f, 30); stagger(s, e, f.guardManual, ev); blockPays(); }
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
    if (works(s, 'tin')) ev.push({ t: 'spike', amount: hurt(e, might(s) * 3, 'blade') });
    return;
  }
  e.swing -= dt * (form && has(s, 'blood4r') ? 0.75 : 1);
  if (e.swing <= 0) {
    e.swing = spec.swing;
    const blocked = f.guard > 0;
    const amount = take(e.dmg * (1 + (spec.ramp ?? 0) * Math.min(3, e.bites ?? 0)), (blocked ? 0.15 : 1) * (has(s, 'hide0') ? 0.88 : 1)), gone = missed(); pricked(amount);
    e.bites = blocked ? 0 : (e.bites ?? 0) + 1;
    if (spec.drink) e.hp = Math.min(e.maxHp, e.hp + Math.round(amount * spec.drink));
    ev.push({ t: 'foeSwing', amount, blocked, ...(gone && { missed: true }) });
    if (blocked) { blockPays(); if (has(s, 'hide4l')) { e.stagger = Math.max(1, e.stagger); ev.push({ t: 'stagger', perfect: false }); } }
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

/** Wins over a foe that its skill takes. */
export const winsFor = (s: State, id: SkillId) => Math.ceil((SKILLS[id].wins ?? 1) / (has(s, 'nose4r') ? 2 : 1));
export const costOf = (s: State, id: GearId) => Math.round(gearCost(s.gear[id]) * (has(s, 'nose3l') ? 0.9 : 1));
/** Every fight takes one off what a supper has left, won or lost. */
function digest(s: State) { if (!s.suppers) return; s.suppers = s.suppers.map((m) => ({ ...m, left: m.left - 1 })).filter((m) => m.left > 0); if (!s.suppers.length) delete s.suppers; }

/** What a plain foe in this room is worth. */
const pay = (mile: number) => 5 * 1.13 ** (mile - 1);

function win(s: State, e: Enemy, ev: Event[]) {
  digest(s);
  const r = FOES[e.id].reward;
  const gold = Math.round(pay(s.mile) * r * (works(s, 'merchant') ? 1.15 : 1) * Math.max(0.35, Math.min(1, 1 - 0.13 * (s.level - s.mile - 2))) * perk(s, 'gold') * (s.roots ? gain(s, 'gold') * (has(s, 'nose5r') ? 2 : 1) * (has(s, 'nose4l') && s.bossRun ? 2 : 1) * (has(s, 'nose0') && (e.burn > 0 || e.slow > 0 || e.stagger > 0) ? 1.5 : 1) : 1));
  // Loitering teaches less and less, so a night away helps with the next boss without skipping five of them.
  const learn = Math.max(0.05, Math.min(1, 1 - 0.2 * (s.level - s.mile - 2)));
  const xp = Math.max(1, Math.round(8 * 1.12 ** (s.mile - 1) * r * learn * perk(s, 'xp') * (s.roots ? gain(s, 'xp') * (has(s, 'nose4l') && s.bossRun ? 2 : 1) : 1)));
  s.gold += gold; s.xp += xp;
  if (s.beatenBy === e.id) delete s.beatenBy;
  s.beaten = { ...s.beaten, [e.id]: (s.beaten?.[e.id] ?? 0) + 1 };
  ev.push({ t: 'kill', id: e.id, gold, xp });
  if (FOES[e.id].mend) s.party[0].hp = Math.min(maxHp(s), s.party[0].hp + Math.round(maxHp(s) * FOES[e.id].mend!));
  if (placeOf(s).perk === 'grub' && !s.bossRun && rand(s) < PERKS.grub.by) s.grub = (s.grub ?? 0) + 1;
  if (has(s, 'nose1l') && rand(s) < 0.2) s.scrap = (s.scrap ?? 0) + 1;
  if (has(s, 'nose1r') && rand(s) < 0.2) s.grub = (s.grub ?? 0) + 1;
  const lesson = SKILL_IDS.find((k) => SKILLS[k].from === e.id && !(s.kit && FROM_SACK.some((x) => x === k)));
  if (lesson && !unlocked(s, lesson) && s.beaten[e.id]! >= winsFor(s, lesson)) { s.learnt = [...(s.learnt ?? []), lesson]; ev.push({ t: 'learn', id: lesson }); }
  if (works(s, 'cook')) mend(s, s.party[0], maxHp(s) * 0.15, ev);
  if (works(s, 'ladle') && rand(s) < 0.25) s.scrap = (s.scrap ?? 0) + 1;
  if (s.kit) { for (const k of ITEM_IDS) if (ITEMS[k].wins && ITEMS[k].foe === e.id && s.beaten[e.id]! >= ITEMS[k].wins!) bring(s, k, ev); hunt(s, ev); }
  finds(s, ev);
  while (s.xp >= xpFor(s.level)) {
    s.xp -= xpFor(s.level);
    s.level++;
    for (const f of s.party) f.hp = maxHp(s);
    ev.push({ t: 'level', level: s.level, unlocked: [
      ...SKILL_IDS.filter((k) => SKILLS[k].unlock === s.level).map((k) => SKILLS[k].name),
    ] });
    if (s.aim) { const to = s.aim; follow(s); if (has(s, to)) ev.push({ t: 'rooted', id: to }); }
  }
  s.enemy = null; s.mode = 'walk'; s.timer = 2.4;
  const on = () => { s.mile++; s.kills = 0; ev.push({ t: 'mile', mile: s.mile }); };
  if (s.bossRun) bossDown(s, ev);
  if (s.bossRun) { s.bossRun = s.bossReady = false; s.bossesBeaten++; on(); s.timer = 6.6; /* long enough to see it fall, be paid, and be told where he is */ }
  else if (!s.bossReady && !s.place && ++s.kills >= killsFor(s.mile)) {
    if (isBossMile(s.mile)) { s.bossReady = true; ev.push({ t: 'bossReady' }); } else on();
  }
  ev.push({ t: 'walk' });
}

/** Every so many foes, a region gives up the next of its things. Once it has none left it pays in study material and gold. */
function hunt(s: State, ev: Event[]) {
  const land = placeOf(s).id, n = (s.hunts?.[land] ?? 0) + 1; s.hunts = { ...s.hunts, [land]: n % FIND_AFTER };
  if (n < FIND_AFTER) return;
  const id = leftIn(land, s.things!)[0]; if (id) return bring(s, id, ev);
  const gold = Math.round(pay(s.mile) * EMPTY_PAYS.gold); s.gold += gold; s.notes = (s.notes ?? 0) + EMPTY_PAYS.notes; ev.push({ t: 'notes', amount: EMPTY_PAYS.notes, gold });
}
/** One more for the collection. Weapons come home broken. */
function bring(s: State, id: ItemId, ev: Event[]) {
  if (s.things!.includes(id)) return;
  s.things = [...s.things!, id]; s.freshThings = [...(s.freshThings ?? []), id]; if (ITEMS[id].place === 'hand') s.broken = [...(s.broken ?? []), id];
  ev.push({ t: 'thing', id });
}
/** Hand over whatever he has earned and does not have yet. */
function finds(s: State, ev: Event[]) {
  for (const id of WEAPON_IDS) {
    const { foe, job, hauls } = WEAPONS[id];
    if (ownedOf(s).includes(id) || (job ? (s.worked?.[job] ?? 0) < hauls! : foe && !s.beaten?.[foe])) continue;
    s.owned = [...ownedOf(s), id]; if (s.kit) { bring(s, id, ev); continue; }
    s.fresh = [...(s.fresh ?? []), id]; ev.push({ t: 'find', id });
  }
}

/** Where he is fighting: the region he has gone back to, or the deepest he has reached. */
export const placeOf = (s: State) => REGIONS.find((r) => r.id === s.place) ?? regionAt(s.mile);
const perk = (s: State, p: keyof typeof PERKS) => (placeOf(s).perk === p ? PERKS[p].by : 1);
/** Regions whose boss has fallen, other than the one he is already working through. */
export const clearedOf = (s: State) => REGIONS.filter((r, i) => (i + 1) * BOSS_EVERY < s.mile && r !== regionAt(s.mile));

export const jobOf = (s: State): JobId => s.job ?? 'fight';
export const jobMarks = (s: State, job: WorkId) => markOf(s.worked?.[job] ?? 0);
export const paceOf = (s: State, job: WorkId) => JOBS[job].time * (1 - JOB_PACE * jobMarks(s, job)) * (1 - 0.08 * plain(s, ROOTS[job].knots[0].id));

/* ---- Roots: what his jobs have taught him ---- */
const taken = (s: State, id: KnotId) => s.jobKnots?.[id] ?? 0;
export { taken as jobSteps };
/** How many of a knot's small steps he has, and whether he has its rule. */
const plain = (s: State, id: KnotId) => Math.min(taken(s, id), 2);
export const rule = (s: State, id: KnotId) => { const n = taken(s, id); return n > 0 && n >= (knotOf(id)?.knot.steps.length ?? 99); };
/** Marks earned at a job and not yet spent on its root. */
export const spare = (s: State, job: WorkId) => jobMarks(s, job) - ROOTS[job].knots.reduce((n, k) => n + taken(s, k.id), 0);
/** Steps still to take to reach the bottom of a knot from where he is. */
export const stepsTo = (s: State, id: KnotId) => wayTo(id).reduce((n, k) => n + k.steps.length - taken(s, k.id), 0);
function grow(s: State, job: WorkId) {
  const to = s.jobAim?.[job]; if (!to) return;
  for (const k of wayTo(to)) while (spare(s, job) > 0 && taken(s, k.id) < k.steps.length) s.jobKnots = { ...s.jobKnots, [k.id]: taken(s, k.id) + 1 };
  if (!stepsTo(s, to)) { s.jobAim = { ...s.jobAim }; delete s.jobAim[job]; }
}
/** Grow a job's root towards a knot, however far down. Marks earned later go the same way by themselves. */
export function jobAimAt(s: State, id: KnotId): boolean {
  const k = knotOf(id); if (!k || !stepsTo(s, id)) return false;
  s.jobAim = { ...s.jobAim, [k.job]: id }; grow(s, k.job); return true;
}
/** Take every mark back. Free, except in the middle of a boss. */
export function uproot(s: State, job: WorkId): boolean {
  if (s.bossRun || !ROOTS[job]) return false;
  const kept = { ...s.jobKnots }; for (const k of ROOTS[job].knots) delete kept[k.id]; s.jobKnots = kept; s.jobAim = { ...s.jobAim }; delete s.jobAim[job];
  if (!rule(s, 'seconds') && (s.suppers?.length ?? 0) > 1) s.suppers = s.suppers!.slice(-1);
  return true;
}

/* ---- Places, rare finds, and what they turn into ---- */
export const spotOpen = (s: State, id: SpotId) => s.level >= JOBS_LEVEL && (!SPOTS[id].after || !!s.beaten?.[SPOTS[id].after!]);
export const spotOf = (s: State, job: WorkId): SpotId => (job === 'tinker' ? (s.making?.what === 'supper' ? 'bell' : 'den') : s.at?.[job] ?? (job === 'forage' ? 'quay' : 'seam'));
export const findEvery = (s: State, job: WorkId) => (rule(s, ROOTS[job].knots[0].id) ? 9 : FIND_EVERY);
/** Hauls until the next rare find at a place. */
export const nextFind = (s: State, id: SpotId) => Math.max(1, findEvery(s, SPOTS[id].job) - (s.since?.[id] ?? 0));
export const findsOf = (s: State, id: FindId) => s.finds?.[id] ?? 0;
export const alteredOf = (s: State, w: WeaponId) => s.altered?.[w] ?? [];
/** Alterations at work: those on the weapon in his hand, and with the right strap those on the one he throws. */
const worksOn = (s: State): FindId[] => { if (s.kit) return s.racks?.[ITEMS[s.kit.hand].grip!] ?? []; const load = loadOf(s); return [...alteredOf(s, handOf(s)), ...(load !== 'junk' && rule(s, 'straps') ? alteredOf(s, load) : [])]; };
export interface Price { grub: number; scrap: number; finds: number; blows: number }
export function priceOf(s: State, m: Make): Price {
  if (m.what === 'supper') return { grub: rule(s, 'keepnet') ? 5 : COOK.grub, scrap: 0, finds: COOK.finds, blows: COOK.blows };
  const two = rule(s, 'two') ? 2 : 1;
  return { grub: 0, scrap: Math.max(10, Math.round(((FIT.scrap + FIT.more * (s.fitted ?? 0)) * (atHome(s, 'latch') ? 0.75 : 1) * (rule(s, 'cart') ? 0.75 : 1) - 5 * plain(s, 'offcuts')) * two)), finds: rule(s, 'fiddle') ? 2 : FIT.finds, blows: FIT.blows * two };
}
export const canMake = (s: State, m: Make) => { const p = priceOf(s, m); return (s.grub ?? 0) >= p.grub && (s.scrap ?? 0) >= p.scrap && findsOf(s, m.id) >= p.finds; };
const allowed = (s: State, m: Make) => (m.what === 'supper' ? !!SUPPERS[m.id] : !!ALTERS[m.id] && ownedOf(s).includes(m.weapon) && !alteredOf(s, m.weapon).includes(m.id));

/** Go somewhere to work. */
export function goTo(s: State, id: SpotId): boolean {
  const { job } = SPOTS[id]; if (job === 'tinker' || !spotOpen(s, id)) return false;
  const moved = spotOf(s, job) !== id; s.at = { ...s.at, [job]: id };
  if (jobOf(s) !== job) return setJob(s, job);
  if (moved) { s.work = paceOf(s, job); delete s.helped; }
  return moved;
}
/** Make this now if he has what it takes; if not, off he goes to where the missing part is found, and he remembers what it was for. */
export function want(s: State, m: Make): 'making' | 'gathering' | null {
  if (s.level < JOBS_LEVEL || s.bossRun || !allowed(s, m)) return null;
  if (!canMake(s, m)) { if (!spotOpen(s, FINDS[m.id].from)) return null; s.goal = m; goTo(s, FINDS[m.id].from); return 'gathering'; }
  if (s.making && (s.making.what !== m.what || s.making.id !== m.id || (m.what === 'alter' && s.making.what === 'alter' && s.making.weapon !== m.weapon))) refund(s);
  if (!s.making) { const p = priceOf(s, m); s.grub = (s.grub ?? 0) - p.grub; s.scrap = (s.scrap ?? 0) - p.scrap; s.finds = { ...s.finds, [m.id]: findsOf(s, m.id) - p.finds }; s.making = { ...m, done: 0, tapped: 0, paid: p }; }
  delete s.goal; if (jobOf(s) !== 'tinker') setJob(s, 'tinker'); return 'making';
}
/** Something else on the bench: everything that went into the last thing comes out again. */
function refund(s: State) { const m = s.making; if (!m) return; s.grub = (s.grub ?? 0) + m.paid.grub; s.scrap = (s.scrap ?? 0) + m.paid.scrap; s.finds = { ...s.finds, [m.id]: findsOf(s, m.id) + m.paid.finds }; delete s.making; }

/** Lend a hand: tapped as the float goes under, the rock gives or the metal glows. Never needed, always worth something. */
export const LATE = 0.72;
export const ripe = (s: State) => { const j = jobOf(s); return j !== 'fight' && !s.under && !s.helped && 1 - (s.work ?? 9) / paceOf(s, j) >= LATE; };
export function help(s: State): boolean { if (!ripe(s)) return false; s.helped = true; return true; }

/** What a job could make for him next, and why. The ribbon (nextUp in people.ts) asks this along with everything else. */
export type NextMake = { say: string; name: string; make: Make } | null;
export function nextMake(s: State): NextMake {
  if (s.level < JOBS_LEVEL || s.bossRun) return null;
  const job = jobOf(s), nameOf = (m: Make) => (m.what === 'supper' ? SUPPERS[m.id]!.name : `${ALTERS[m.id]!.name} ${WEAPONS[m.weapon].name}`);
  if (job !== 'fight') return s.goal && job !== 'tinker' && canMake(s, s.goal) ? { say: s.goal.what === 'supper' ? 'Enough to cook' : 'Enough to fit', name: nameOf(s.goal), make: s.goal } : null;
  if (!s.beatenBy || !s.bossReady || s.suppers?.length) return null;
  // the supper that goes with what he already carries
  const has = s.party[0].slots.flatMap((x, i) => (x && slotOpen(s, i) ? [x.skill] : [])), ids = (Object.keys(SUPPERS) as FindId[]).filter((k) => spotOpen(s, FINDS[k].from)), fit = (k: FindId) => SUPPERS[k]!.suits.filter((x) => has.includes(x)).length;
  if (!ids.length) return null;
  const id = ids.reduce((a, k) => (fit(k) > fit(a) ? k : a)), make: Make = { what: 'supper', id };
  return { say: canMake(s, make) ? 'Eat before trying again' : `Try it on a full stomach`, name: nameOf(make), make };
}
/** How many changes of look each slot has earned. */
export const looksOf = (s: State) => Object.fromEntries((Object.keys(GEAR) as GearId[]).map((g) => [g, lookOf(s.gear[g])])) as Record<GearId, number>;

function workTurn(s: State, job: WorkId, ev: Event[]) {
  for (const f of s.party) { sooner(f, TICK); f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.11 * TICK); }
  if (s.under) { s.under = Math.max(0, s.under - TICK); if (s.under < 1e-6) delete s.under; return; }
  if (job === 'tinker' && !s.making) { setJob(s, 'fight'); ev.push({ t: 'job', job: 'fight' }); return; }
  s.work = (s.work ?? paceOf(s, job)) - TICK;
  if (s.work > 1e-6) return;
  const helped = !!s.helped; delete s.helped;
  let amount = 1, made: Make | null = null;
  const had = s.worked?.[job] ?? 0, n = had + 1; s.worked = { ...s.worked, [job]: n };
  if (job === 'tinker') {
    const m = s.making!; m.done += 1 + (helped ? 1 + 0.5 * plain(s, 'glow') : 0); if (helped) m.tapped++;
    if (m.done >= m.paid.blows) { made = m; finish(s); }
  } else {
    const [tapped, fifth] = job === 'forage' ? ['wrists', 'keepnet'] : ['crack', 'cart'];
    if (helped) amount += 1 + plain(s, tapped);
    if (n % 5 === 0) amount += 2 * plain(s, fifth);
    if (job === 'forage') { if (rule(s, 'small')) amount = 0; s.grub = (s.grub ?? 0) + amount; }
    else { if (rule(s, 'props')) { amount *= 2; if (n % 10 === 0) { s.under = 20; ev.push({ t: 'roof' }); } } s.scrap = (s.scrap ?? 0) + amount; }
    const spot = spotOf(s, job), find = SPOTS[spot].find!, by = (helped && rule(s, tapped) ? 2 : 1) * (rule(s, 'small') && job === 'forage' ? 3 : 1), every = findEvery(s, job); let since = (s.since?.[spot] ?? 0) + by;
    if (since >= every) { since -= every; s.finds = { ...s.finds, [find]: findsOf(s, find) + 1 }; ev.push({ t: 'rare', id: find }); }
    s.since = { ...s.since, [spot]: since };
  }
  s.work = paceOf(s, job);
  ev.push({ t: 'haul', job, amount, ...(helped && { helped }) });
  hauled(s, job, amount, ev);
  finds(s, ev);
  if (MARKS.includes(n)) { grow(s, job); ev.push({ t: 'jobMark', job, mark: markOf(n) }); }
  // what he made was for something, so he goes back to it
  if (made) { ev.push({ t: 'made', make: made }); setJob(s, 'fight'); ev.push({ t: 'job', job: 'fight' }); }
}
function finish(s: State) {
  const m = s.making!; delete s.making;
  if (m.what === 'supper') {
    const left = Math.round((COOK.lasts + 10 * plain(s, 'seconds') + (atHome(s, 'marrow') ? 20 : 0)) * (rule(s, 'glow') && m.tapped >= 5 ? 1.5 : 1)), others = (s.suppers ?? []).filter((x) => x.id !== m.id);
    s.suppers = [...others.slice(rule(s, 'seconds') ? -1 : others.length), { id: m.id, left }]; return;
  }
  const on = alteredOf(s, m.weapon), keep = rule(s, 'two') ? on.slice(-1) : [], off = on.filter((x) => !keep.includes(x));
  if (rule(s, 'offcuts')) for (const x of off) s.finds = { ...s.finds, [x]: findsOf(s, x) + (rule(s, 'fiddle') ? 2 : FIT.finds) };
  s.altered = { ...s.altered, [m.weapon]: [...keep, m.id] }; s.fitted = (s.fitted ?? 0) + 1;
}

/** Advance a tenth of a second, in place. Chance comes only from state.seed, so it replays exactly. */
export function step(s: State): Event[] {
  const ev: Event[] = [], job = jobOf(s);
  if (job !== 'fight') { workTurn(s, job, ev); return ev; }
  lodgers(s);
  if (s.mode !== 'fight') {
    for (const f of s.party) {
      sooner(f, TICK);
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
  if (s.grub && !s.full && me.hp < maxHp(s) / 2) { const amount = Math.round(maxHp(s) * (GRUB.heals + 0.01 * plain(s, 'lunch')) * (has(s, 'hide3r') ? 2 : 1) * (rule(s, 'bait') ? 0.5 : 1)); if (rule(s, 'lunch')) fill(s, me, 20); s.grub--; s.full = GRUB.every; me.hp += amount; ev.push({ t: 'eat', amount }); }
  const was = before(e);
  for (const f of s.party) if (e.hp > 0) fighterTurn(s, f, e, ev);
  if (e.hp > 0) foeTurn(s, e, ev);
  if (s.rider || s.rooms) chain(s, me, e, was, ev, { heal: (k) => mend(s, me, maxHp(s) * k, ev), fill: (n) => fill(s, me, n), burnPower: lanternPower(s) * 0.55, maxHp: maxHp(s) });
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

/** Let his temper out now, if it is full. */
export function tapTemper(s: State): boolean { const f = s.party[0]; if (s.mode !== 'fight' || !s.temper || (f.fury ?? 0) < 100) return false; f.now = true; return true; }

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
  if (s.kit) return false;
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

/* ---- The collection ---- */
/** Give him the collection in place of the old sack. Everything he had found is in it, mended, along with what the regions behind him would have given. */
export function takeUp(s: State): State {
  if (s.kit) return s;
  const past = REGIONS.filter((r) => s.beaten?.[r.boss]).map((r) => r.id), had: ItemId[] = [...ownedOf(s), ...FROM_SACK.filter((k) => s.learnt?.includes(k))];
  s.things = [...new Set<ItemId>([...FIRST_THINGS, ...had, ...ITEM_IDS.filter((k) => ITEMS[k].land && past.includes(ITEMS[k].land!))])];
  s.kit = { ...firstKit(), hand: handOf(s) as ItemId }; s.owned = ownedOf(s); s.broken = s.things.filter((k) => ITEMS[k].place === 'hand' && k !== 'cleaver' && !had.includes(k)); s.freshThings = [];
  delete s.load; delete s.fresh; s.learnt = s.learnt?.filter((k) => !FROM_SACK.some((x) => x === k));
  for (const f of s.party) { f.energy = 0; if (f.casting?.id === 'core') f.casting = null; f.slots = f.slots.map((x) => (x && SKILLS[x.skill].arm ? x.was ?? null : x)); if (f.casting && f.casting.id !== 'core' && SKILLS[f.casting.id].arm) f.casting = null; if (f.queued && SKILLS[f.queued].arm) f.queued = null; f.slots = f.slots.map((x) => (x && FROM_SACK.some((k) => k === x.skill) ? null : x)); if (FROM_SACK.some((k) => k === f.queued)) f.queued = null; f.hp = Math.min(f.hp, maxHp(s)); }
  s.hand = ITEMS[s.kit.hand].shape; return s;
}
/** Put a thing on him, or take one off with null. Free, but in the middle of a fight its skill starts from a full rest. */
export function wear(s: State, spot: Spot, id: ItemId | null): boolean {
  if (!s.kit || (id ? !s.things!.includes(id) || ITEMS[id].place !== placeOfSpot(spot) : spot === 'hand')) return false;
  const f = s.party[0], was = s.kit; if (was[spot] === id) return true;
  s.kit = putOn(was, spot, id); s.freshThings = s.freshThings?.filter((k) => k !== id);
  if (id && ITEMS[id].rest && s.mode === 'fight' && !SPOTS4.some((p) => was[p] === id)) f.rests = { ...f.rests, [id]: ITEMS[id].rest! };
  if (f.casting?.gift && !works(s, f.casting.gift)) f.casting = null;
  f.asked = null; s.hand = ITEMS[s.kit.hand].shape; if (spot === 'hand') f.coins = 0; return true;
}
/** Ask for the gear skill in a place next, whatever he was keeping it for. */
export function tapGift(s: State, spot: Spot): boolean { const id = giftIn(s, spot), f = s.party[0]; if (!id || s.mode !== 'fight' || (f.rests?.[id] ?? 0) > 0.5) return false; f.asked = spot; return true; }
/** Keep a gear skill for bosses, or stop keeping it. */
export function keepFor(s: State, spot: Spot, on: boolean): boolean { if (!s.kit) return false; s.keeps = { ...s.keeps }; if (on) s.keeps[spot] = true; else delete s.keeps[spot]; return true; }
/** The bench has mended a weapon. What that costs is the bench's business. */
export function mended(s: State, id: ItemId): boolean { if (!s.broken?.includes(id)) return false; s.broken = s.broken.filter((k) => k !== id); return true; }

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
  if (!JOBS[job] || s.level < JOBS_LEVEL || job === jobOf(s) || (job === 'tinker' && !s.making)) return false;
  Object.assign(s, { job, enemy: null, bossRun: false, mode: 'walk', timer: 2.4 });
  Object.assign(s.party[0], { casting: null, queued: null });
  delete s.helped; if (job === 'fight') delete s.work; else s.work = paceOf(s, job);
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
  const cost = costOf(s, id);
  if (s.gold < cost) return false;
  s.gold -= cost; const before = maxHp(s); s.gear[id]++; s.party[0].hp += maxHp(s) - before;
  return true;
}

export interface Away { seconds: number; gold: number; xp: number; kills: number; levels: number; miles: number; grub: number; scrap: number; /** Suppers cooked and alterations made. */ made: number; found: WeaponId[]; rare: FindId[] }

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
    finds(s, []); s.owned = ownedOf(s);
  }
  if (s.hand && !s.owned.includes(s.hand)) delete s.hand;
  if (s.load && s.load !== 'junk' && (!s.owned.includes(s.load) || s.load === handOf(s))) delete s.load;
  regrip(s);
  if (s.kit) { // nothing on him that is not in the collection, and nothing in it that no longer exists
    s.things = [...new Set([...FIRST_THINGS, ...(s.things ?? []).filter((k) => ITEMS[k])])]; s.broken = s.broken?.filter((k) => ITEMS[k]); s.freshThings = s.freshThings?.filter((k) => ITEMS[k]);
    const ok = (p: Spot) => { const k = s.kit![p]; return !!k && !!ITEMS[k] && ITEMS[k].place === placeOfSpot(p) && s.things!.includes(k); };
    s.kit = { hand: ok('hand') ? s.kit.hand : 'cleaver', wear: ok('wear') ? s.kit.wear : null, sack1: ok('sack1') ? s.kit.sack1 : null, sack2: ok('sack2') && s.kit.sack2 !== s.kit.sack1 ? s.kit.sack2 : null }; s.hand = ITEMS[s.kit.hand].shape;
    for (const f of s.party) if (f.casting?.gift && !ITEMS[f.casting.gift]) f.casting = null;
  }
  if (s.rider && !PEOPLE[s.rider]) delete s.rider;
  if (s.rooms) s.rooms = s.rooms.map((p) => (p && PEOPLE[p] ? p : null));
  if (s.job && !JOBS[s.job]) s.job = 'fight';
  if (s.roots) s.roots = Object.fromEntries(Object.entries(s.roots).flatMap(([k, n]) => (KNOTS[k] ? [[k, Math.min(n, KNOTS[k].steps)]] : [])));
  if (s.aim && !KNOTS[s.aim]) delete s.aim;
  if (s.temper && (!TEMPERS[s.temper] || !has(s, TEMPERS[s.temper].knot))) delete s.temper;
  // from when scrap bought gear ranks and was worth more the deeper he was: a fair heap of the new sort
  if (!s.jobKnots) { s.jobKnots = {}; s.scrap = Math.min(120, s.scrap ?? 0); delete s.bench; delete s.blows; }
  if (s.job === 'tinker' && !s.making) { s.job = 'fight'; delete s.work; }
  if (s.enemy && !FOES[s.enemy.id]) Object.assign(s, { enemy: null, mode: 'walk', timer: 2, bossRun: false });
  return s;
}

/** Play out time away with the real rules, capped, and without starting boss fights. */
export function catchUp(s: State, seconds: number): Away {
  const capped = Math.min(Math.max(0, seconds), OFFLINE_CAP_S * (has(s, 'nose3r') ? 1.5 : 1)), from = { level: s.level, mile: s.mile, grub: s.grub ?? 0, scrap: s.scrap ?? 0 };
  const away: Away = { seconds: capped, gold: 0, xp: 0, kills: 0, levels: 0, miles: 0, grub: 0, scrap: 0, made: 0, found: [], rare: [] };
  for (let n = Math.floor(capped / TICK); n > 0; n--) for (const e of step(s)) if (e.t === 'made') away.made++; else if (e.t === 'rare') away.rare.push(e.id); else if (e.t === 'find') away.found.push(e.id); else if (e.t === 'kill') { away.gold += e.gold; away.xp += e.xp; away.kills++; }
  away.levels = s.level - from.level; away.miles = s.mile - from.mile; away.grub = (s.grub ?? 0) - from.grub; away.scrap = (s.scrap ?? 0) - from.scrap;
  return away;
}
