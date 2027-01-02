import {
  FLOURISH, SENDOFF,
  type Cast, type FoeId, type GearId, type JobId, type Rule, type SkillId, type WorkId,
  type Grip, type WeaponId, WEAPONS, WEAPON_IDS,
  FIRST, FOES, GRUB, JOBS, JOBS_LEVEL, JOB_PACE, PERKS, RANK, REGIONS, type RegionId, OFFLINE_CAP_S, MARKS, MARK_REST, RAGE_AFTER, SKILLS, SKILL_IDS, SLOT_LEVELS, STOPS_A, TICK, TWIST_AT, markOf,
  WORK_IDS, lookOf, xpFor,
} from './data';
import { FROM_SACK, type ItemId, type Kit, type Spot, FIND_AFTER, FIRST_THINGS, ITEMS, ITEM_IDS, SPOTS4, STOPS, firstKit, leftIn, placeOfSpot, putOn } from './hoard';
import { BREAK_AT, FORM_AT, type FormId, FORM_RULES, type MoveId, MOVES, has } from './cards';
import { CARDS, FILES, KEPT, firstKept, GRIPS, PAGE, PLACE_TOP, handFor, needs, pageOf, spare as points, tuck, works as suits } from './library';
import { chase, heldFor, shelfOf } from './shelf';
import * as agreed from './agreed';
import * as tricks from './tricks';
import * as creeps from './creeps';
import type { Trait } from './creeps';
import * as medal from './medal';
import { type Dive, back, blocked, chart, deeper, diveOf, foesAt, isLanding, landed, meet, metBy, newcomer, order, placeOf, toughness, winsFor } from './depth';

import { ALTERS, type AlterId, COOK, FINDS, FIND_EVERY, FIT, type FindId, KEEP_AT, type KeepId, type Knot, type KnotId, type Make, ROOTS, SETS, SPOTS, SUPPERS, SUPPER_IDS, GRIP_IDS, MENDS, MEND_BLOWS, PLAIN, RACK, type SpotId, type SupperId, altersFor, knotOf } from './work';

export interface Slot { skill: SkillId; rule: Rule }

/** One fighter. `party` holds only the player today; companions can join as more of these. */
export interface Fighter {
  /** What a boss has done to him: src/sim/tricks.ts. */ buried?: number; taken?: { slot: number; left: number; next: number }; rooted?: boolean; mired?: number;
  slots: (Slot | null)[];
  hp: number;
  cds: Partial<Record<SkillId, number>>;
  swing: number;
  casting: { id: SkillId; left: number; total: number; manual: boolean; /** The thing this skill comes with. id is then only the move it borrows. */ gift?: ItemId; /** The same, for a form's own move. */ move?: MoveId } | null;
  /** Seconds each thing on him still rests, the place he was asked to use next, seconds until another gear skill may start, and gold dust knocked loose. */
  rests?: Partial<Record<ItemId, number>>; asked?: Spot | null; pause?: number; dust?: number;
  /** The medal, out of a hundred, whether he was told to turn, and seconds of it left. rested: seconds each of the form's own moves still rests, and the one asked for. */
  fury?: number; now?: boolean; turned?: number; rested?: Partial<Record<MoveId, number>>; told?: MoveId | null;
  /** belly: seconds he is braced. louder: how far a Fomorelin has worked himself up. twofold: his next chop lands twice. */
  belly?: number; louder?: number; twofold?: boolean;
  /** For his passives: seconds behind the lid, seconds until the second stitch, spare health, blows remembered, whether the next swing follows a skill, what he threw last. */
  cover?: number; stitch?: number; crust?: number; grudge?: number; follow?: boolean; last?: string;
  /** What he has already used in this fight. */
  begun?: SkillId[];
  /** A skill the player tapped; it goes next, ahead of the others. */
  queued: SkillId | null;
  guard: number;
  guardManual: boolean;
  frenzy: number;
  /** How many more damaging skills hit harder, and by how much. keen: how many more swings do. */
  sharp?: number;
  edge?: number;
  keen?: number; keenBy?: number;
  /** heft: how many times harder his next swing hits. by: what he is blocking with. dizzy: seconds he can do nothing. slap: how far into the set he is.
      echo: the next skill happens twice. drink: he is taking the next hit in full. wire: it is set. */
  heft?: number; by?: SkillId; dizzy?: number; slap?: number; echo?: boolean; drink?: boolean; wire?: boolean;
  /** Swings since the sock was last used. */
  coins?: number;
  /** Swings this fight, for upgrades that count them. */
  nth?: number;
  /** He has just used a skill, and the next swing knows it. */
  wound?: boolean;
  /** Seconds the rat still runs, and seconds since he broke his weapon over somebody. */
  rat?: number; snapped?: number;
  /** The bottle he threw last, the kinds thrown in this fight, and the second of a Wrong Bottle on its way. */
  /** Seconds the kettle has boiled. */ kettle?: number; /** Seconds he sees double, the plate he is holding out, and the big blows the scarecrow will still take. */ double?: number; /** Seconds he still lies where he fell, before the Miracle stands him up. */ laid?: number; plate?: { left: number; coins: number; lamp: number }; ringer?: number; /** What their twists keep: a breath held, a neat stack, the echo spent, whose turn it is to be hit, the reels held. */ breath?: number; stacked?: boolean; echoed?: boolean; other?: boolean; reels?: number; /** Seconds he is on fire himself, and what that fire has cost him so far. */ alight?: number; scorched?: number;
  bottle?: agreed.Bottle; kinds?: agreed.Bottle[]; second?: { bottle: agreed.Bottle; left: number; lamp: number; more?: number };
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
  /** What the bosses do further down: src/sim/tricks.ts. */ tide?: number; candles?: number; toll?: number; bark?: number; debt?: number; wasSlow?: number; barkLit?: boolean; /** The tenth bell has just gone, and whether a Miracle has cheated it in this fight. */ knell?: boolean; cheated?: boolean; /** A hit has just met its bark: 1 knocked on it, 2 broke a plate. */ rang?: number;
  /** Hits landed in a row, for foes that get keener. blind: how many more of its hits are softened. */
  bites?: number;
  blind?: number;
  /** He has already refused to fall once. */
  refused?: boolean; /** His first bare-knuckle skill has landed. */ opened?: boolean;
  /** Bleeding: seconds left, and what each one takes. miss: how many of its attacks are sure to miss. */
  /** It is standing in the hole he dug. */ hole?: boolean;
  /** Seconds his weapon stays in it, and what wrenching it out will do. */ stuck?: number; wrench?: number;
  /** Nails in it, and whether a blocked big move has left a bit to snap off. */ nails?: number; chip?: boolean; /** Seconds it has been trapped or staggered without a break. */ pinned?: number; /** Whether it has been counted as set alight, and the fire waiting under the smoke. */ wasLit?: boolean; wasHeld?: boolean; /** Times the neighbours have been woken, seconds to the next lump off the roof, and the seed growing in it. */ hands?: number; /** Hands that will each get one in when they let go, and seconds of burning the seed has had. */ grip?: number; ash?: number; roof?: number; seed?: { size: number; hits: number }; ember?: number; /** Whether a second bit came off with it, and seconds since its last big move ended. */ pair?: boolean; spent?: number; /** The trait it shares with every creep of its place at this depth, and the holds it will still wriggle out of. */ trait?: Trait; slips?: number;
  /** Seconds the glue holds, whether it waits for a hit to stick, and the hit that will land again. Seconds the eggs slow its wind-up. */ glue?: number; gluey?: boolean; /** Hits the glue will still catch. */ coats?: number; again?: number; eggs?: number;
  bleed?: number; bleedPower?: number; miss?: number; /** Good String has held him together once. */ held?: boolean;
}

/** Plain JSON. The whole game is `state` plus `step(state)`. */
export interface State {
  v: 2;
  seed: number;
  level: number;
  xp: number;
  gold: number;
  party: Fighter[];
  /** How deep he is fighting now, where he is. */
  mile: number;
  kills: number;
  mode: 'walk' | 'fight' | 'down';
  timer: number;
  enemy: Enemy | null;
  bossReady: boolean;
  bossRun: boolean;
  bossesBeaten: number;
  /** Where he fights, and how far he has been in each place. What both mean is in depth.ts. */
  place: RegionId;
  dives: Partial<Record<RegionId, Dive>>;
  /** Kills by foe. Missing in older saves. */
  beaten?: Partial<Record<FoeId, number>>;
  /** Skills learnt from foes so far. Missing in older saves. */
  learnt?: SkillId[];
  /** Blows he has landed on foes in shells, for the skill that teaches. */
  shells?: number;
  /** Blows landed on a foe winding up, and big moves blocked, for the skills those teach. */
  lows?: number; blocks?: number; thrown?: number; /** Foes finished with a Headbutt, for the skill that teaches, and whether a body is on its way into the next foe. */ butts?: number; shove?: boolean; /** Foes that fell burning and foes set alight, for the skills those teach, and the fire on its way to the next foe. */ lit?: number; /** Habits given to him without a point, so his points still add up. */ gifts?: number; /** What he has done so far towards each skill a deed teaches, and seconds he has been left alone. */ deeds?: Partial<Record<SkillId, number>>; alone?: number; handed?: { power: number; time: number };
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
  /** Where he goes for each job, the rare things in the sack, and the hauls since the last one at each place. */
  at?: Partial<Record<WorkId, SpotId>>;
  finds?: Partial<Record<FindId, number>>;
  since?: Partial<Record<SpotId, number>>;
  /** What he is out gathering for, and what is on the bench with the blows struck and tapped so far. */
  goal?: Make;
  making?: Make & { done: number; tapped: number; paid: Price };
  /** Meals in him, and how many more bosses he has to beat before each wears off. */
  suppers?: { id: SupperId; bosses: number }[];
  /** Upgrades he has made, which of them are fitted to each rack, and how often he has cooked each supper. */
  crafted?: AlterId[];
  racks?: Partial<Record<Grip, AlterId[]>>;
  /** Weapons that came home broken and have not been mended. He can hold one, but it teaches nothing and does nothing special. */
  broken?: ItemId[];
  cooked?: Partial<Record<SupperId, number>>;
  /** Hauls so far at each place, which is what its collection goes by. row: taps in a row. stay: loads since he sat down. */
  hauled?: Partial<Record<SpotId, number>>;
  row?: number;
  stay?: number;
  /** Foes beaten since a tree first cared, and seconds since the night lines last came in. */
  passed?: number;
  lines?: number;
  /** What people in Gloomreach have asked of him: how many steps are behind him, and where the count stood when they asked for the next. */
  errands?: Partial<Record<'manual', { step: number; from: number }>>;
  /** Steps taken in each knot of a job's root. */
  jobKnots?: Record<KnotId, number>;
  /** You tapped this haul as it came. */
  helped?: boolean;
  /** Seconds he still lies under the roof he brought down. */
  under?: number;
  /** The last thing a boss did was beat him. */
  beatenBy?: FoeId;
  /** What he has on him, everything found in order, and what he has not looked at yet. */
  kit: Kit;
  things: ItemId[];
  freshThings?: ItemId[];
  /** Sets he has kept: skills, gear and form. */
  sets?: { name: string; four: (string | null)[] | null; kit: Kit; form: FormId | null; boss?: 'watchman' | 'ferryman' | 'toad' | 'moth' }[];
  /** Gear skills he keeps for bosses, foes beaten in each region since its last find, and study notes. */
  keeps?: Partial<Record<Spot, true>>;
  hunts?: Partial<Record<RegionId, number>>;
  notes?: number;
  /** Cards unlocked in the filing cabinet, by name, and the skill he is saving points for. One point a level, from the second on. */
  cards?: string[];
  wanted?: string | null;
  /** How many of its three steps each of his four slots has taken. */
  steps?: number[];
  /** The two drawers he keeps open: only their habits are at work. Which sealed skill he has pinned. And that this save knows skills are found at depths. */
  kept?: string[];
  pinned?: string | null;
  ladders?: true;
  /** What he has won the right to turn into. */
  forms?: FormId[];
  /** Skills he has learnt and the cabinet has not shown yet. */
  freshSkills?: string[];
  /** What he turns into, and who sets it off once the medal is full. */
  form?: FormId | null;
  /** The forms he has worn, so that the ribbon can point at one he has not. */
  tried?: FormId[];
  auto?: 'tap' | 'every' | 'boss';
}

/** Why a blow landed far harder than it had to. These are the game's critical hits: earned by a set-up, never by luck. */
export type Combo = 'dazed' | 'held' | 'lit' | 'sharp' | 'coins';
/** A lasting condition that has just taken hold. */
export type Status = 'burning' | 'hotter' | 'trapped' | 'blinded' | 'delayed' | 'sharpened' | 'furious' | 'undermined' | 'buried' | 'staggered' | 'baited' | 'hurried' | 'bleeding' | 'frozen' | 'fooled';

export type Event =
  | { t: 'walk' } | { t: 'spawn'; id: FoeId }
  | { t: 'swing'; amount: number; crit?: Combo; /** The other him, seen double, landed this one. */ twin?: boolean } | { t: 'coin'; n: number } | { t: 'grew'; size: number } | { t: 'risen' }
  | { t: 'cast'; id: SkillId; time: number; gift?: ItemId; move?: MoveId }
  | { t: 'land'; id: SkillId; amount: number; flare: boolean; crit?: Combo; left?: Status[]; gift?: ItemId; move?: MoveId; /** What each hit of a move does. */ hits?: number[] }
  | { t: 'burn'; amount: number } | { t: 'bleed'; amount: number } | { t: 'heal'; amount: number }
  | { t: 'foeSwing'; amount: number; blocked: boolean; missed?: boolean }
  | { t: 'foeCast'; name: string; kind: Cast['kind'] } | { t: 'trick'; id: tricks.Told; n?: number; skill?: SkillId }
  | { t: 'foeHeavy'; amount: number; blocked: boolean; missed?: boolean }
  | { t: 'foeDrain'; amount: number } | { t: 'regrow'; amount: number }
  | { t: 'trait'; id: Trait; what: 'named' | 'did' } | { t: 'spike'; amount: number } | { t: 'wrench'; amount: number } | { t: 'broken' } | { t: 'stagger'; perfect: boolean }
  | { t: 'kill'; id: FoeId; gold: number; xp: number }
  | { t: 'thing'; id: ItemId } | { t: 'notes'; amount: number } | { t: 'form'; id: FormId } | { t: 'learn'; id: SkillId; /** It went into an empty slot. */ put?: boolean } | { t: 'mark'; id: SkillId; mark: number }
  | { t: 'job'; job: JobId } | { t: 'haul'; job: WorkId; amount: number; helped?: boolean } | { t: 'jobMark'; job: WorkId; mark: number } | { t: 'made'; make: Make } | { t: 'rare'; id: FindId } | { t: 'kept'; id: KeepId; from: SpotId; last: boolean } | { t: 'helped'; job: WorkId } | { t: 'roof' } | { t: 'eat'; amount: number }
  | { t: 'full' } | { t: 'turn'; id: FormId } | { t: 'shrink'; id: FormId }
  | { t: 'level'; level: number; unlocked: string[]; /** Which of those went into an empty slot. */ put: string[] }
  | { t: 'deeper'; depth: number } | { t: 'landed'; depth: number; /** The place that opened with it. */ opens?: RegionId } | { t: 'bossReady' } | { t: 'down'; boss: boolean };

export function newGame(seed = 7): State {
  const me: Fighter = {
    slots: [{ skill: 'kindle', rule: 'ready' }, { skill: 'bonk', rule: 'ready' }, null, null],
    hp: 0, cds: {}, swing: 0.5, casting: null, queued: null, guard: 0, guardManual: false, frenzy: 0,
  };
  const s: State = {
    v: 2, seed, level: 1, xp: 0, gold: 0, party: [me],
    ladders: true, place: 'chapel', dives: { chapel: { deep: 1, land: 0 } }, mile: 1, kills: 0, mode: 'walk', timer: 2.4, enemy: null, bossReady: false, bossRun: false, bossesBeaten: 0,
    kit: firstKit(), things: [...FIRST_THINGS], cards: [], steps: [1, 1, 1, 1], forms: [], notes: 0,
  };
  me.hp = maxHp(s);
  return s;
}

const base = (s: State) => 10 * (1 + 0.1 * (s.level - 1));
export const maxHp = (s: State) => Math.round(110 * (1 + 0.1 * (s.level - 1)) * RANK ** grown(s) * (has(s, 'walking-wounded') ? 0.5 : 1));
/** How far his level alone has brought him. There is nothing to buy a rank of, so his swings, health and gear skills grow like this. */
export const grown = (s: State) => 0.6 * Math.min(18, s.level) + 0.32 * Math.max(0, s.level - 18);
/** What his swings and his gear hit with. */
export const might = (s: State) => base(s) * RANK ** grown(s);
/** The weapons he has found, the one in his hand, and which weapon that is drawn as. */
export const ownedOf = (s: State): ItemId[] => s.things.filter((k) => ITEMS[k].place === 'hand');
export const handOf = (s: State): ItemId => s.kit.hand;
export const shapeOf = (s: State): WeaponId | undefined => ITEMS[s.kit.hand].shape;
export const unlocked = (s: State, id: SkillId) => (SKILLS[id].arm || FROM_SACK.some((x) => x === id) ? false : SKILLS[id].card ? !!s.cards?.includes(SKILLS[id].card!) || !!s.learnt?.includes(id) : SKILLS[id].from || SKILLS[id].deed || SKILLS[id].at ? !!s.learnt?.includes(id) : s.level >= SKILLS[id].unlock);
export const slotOpen = (s: State, i: number) => s.level >= (SLOT_LEVELS[i] ?? 0) && !(s.mode === 'fight' && tricks.gone(s.party[0], i));
export const marks = (s: State, id: SkillId) => markOf(s.used?.[id] ?? 0);
/** The twist in force, if he has earned one and picked it. */
export const twist = (s: State, id: SkillId) => (marks(s, id) >= TWIST_AT ? s.twists?.[id] : undefined);
/** Whether a skill of his answers that kind of big move. With Back Door, Shortcut answers a red one too. */
export const stops = (s: State, id: SkillId, kind: Cast['kind']) => STOPS_A[id] === kind || (id === 'hole' && kind === 'heavy' && twist(s, id) === 0);
const EGGED: SkillId[] = ['frenzy', 'sharpen', 'rummage'];
/** How many steps the slot a skill sits in has taken. */
export const placeLevel = (s: State, id: SkillId) => { const i = s.party[0].slots.findIndex((x) => x?.skill === id); return i < 0 ? 1 : s.steps?.[i] ?? 1; };
export const restOf = (s: State, id: SkillId) => (id === 'miracle' ? agreed.again(s) : Math.max(0, usual(s, id) - agreed.loaded(s, id)));
const usual = (s: State, id: SkillId) => SKILLS[id].cd * (1 - MARK_REST * marks(s, id)) * (has(s, 'perpetual-motion') ? 2 / 3 : 1) * (has(s, 'shell') ? 1.2 : 1) * (placeLevel(s, id) >= BREAK_AT.quick ? 0.8 : 1) * (EGGED.includes(id) && ate(s, 'egg') ? 0.5 : 1) * (s.suppers?.length && rule(s, 'hot') ? 0.85 : 1);
/** What he has turned into, for as long as it lasts. */
export const formOf = (s: State): FormId | null => ((s.party[0].turned ?? 0) > 0 ? s.form ?? null : null);
export const haste = (f: Fighter, s: State) => (f.frenzy > 0 || (has(s, 'sore-loser') && f.hp < maxHp(s) / 2) ? 1.4 : 1) * (works(s, 'nothing') ? 1 + 0.5 * (1 - Math.max(0, f.hp) / maxHp(s)) : 1);
/** Whether this is on him and in one piece. */
export const works = (s: State, id: ItemId) => SPOTS4.some((p) => s.kit[p] === id) && !s.broken?.includes(id);
/** The gear skill in a place, if there is one and it is not broken. */
/** Everything he may call out as he fights, as he is now. */
export const shouts = (s: State) => [SENDOFF, ...s.party[0].slots.flatMap((x) => (x ? [SKILLS[x.skill].name] : [])), ...(['sack1', 'sack2', 'hand', 'wear'] as const).flatMap((p) => { const id = giftIn(s, p); return id ? [ITEMS[id].gives] : []; }), ...(s.bossReady || s.bossRun ? [FLOURISH] : [])];
export const giftIn = (s: State, spot: Spot): ItemId | null => { const id = s.kit[spot]; return id && ITEMS[id].rest && works(s, id) ? id : null; };
/** Long fights turn against you, so out-healing a boss is not a plan. */
export const rage = (e: Enemy) => 1 + 0.05 * Math.max(0, e.age - RAGE_AFTER);

export function rand(s: State): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Whether this is one of the meals in him. The fight that finishes it still counts. */
const ate = (s: State, id: SupperId) => !!s.suppers?.some((m) => m.id === id);
/** What supper does as a fight begins. */
function opening(s: State, e: Enemy) {
  { const f = s.party[0]; Object.assign(f, { nth: 0, grudge: 0, cover: 0, belly: 0, follow: false, begun: [] }); f.slots.forEach((x, i) => { if (x && (s.steps?.[i] ?? 1) >= BREAK_AT.ready) f.cds[x.skill] = 0; }); } if (ate(s, 'omelette')) s.party[0].cds = {};
  for (const m of s.suppers ?? []) if (m.id === 'cap') { e.burn = 8; e.burnPower = might(s) * 0.55; }
}

export function makeEnemy(id: FoeId, mile: number): Enemy {
  const f = FOES[id], by = toughness(id, mile), hp = Math.round(62 * by.hp * f.hp);
  return tricks.arrive({ id, hp, maxHp: hp, dmg: 7 * by.dmg * f.dmg, swing: f.swing, next: f.casts.map((c) => c.first), cast: null, burn: 0, burnPower: 0, stagger: 0, slow: 0, age: 0 }, mile);
}

function spawn(s: State, ev: Event[]) {
  // a depth opens with whoever is new there, then mixes in the ones already met
  const at = placeOf(s), met = foesAt(at, s.mile), id = s.bossRun ? at.boss : (!s.kills && !diveOf(s).stay && newcomer(at, s.mile)) || met[Math.floor(rand(s) * met.length)];
  s.enemy = makeEnemy(id, s.mile);
  s.mode = 'fight';
  for (const f of s.party) {
    Object.assign(f, { casting: null, queued: null, guard: 0, swing: 0.5, dizzy: 0, drink: false, heft: 0 });
    if (s.bossRun) Object.assign(f, { hp: maxHp(s), cds: {}, frenzy: 0, sharp: 0, keen: 0 });
    agreed.fresh(f); tricks.fresh(f); agreed.arrive(s, s.enemy); f.asked = null; // what his gear still rests carries over from foe to foe, boss included
  }
  opening(s, s.enemy);
  ev.push({ t: 'spawn', id }); creeps.arrive(s, s.enemy, ev);
  if (has(s, 'stuck-like-this') && s.form && !s.party[0].turned) turn(s, s.party[0], ev);
}

export function hurt(e: Enemy, amount: number, by: 'blade' | 'lantern' | 'crush'): number {
  const shell = (by === 'crush' ? 1 : FOES[e.id].shell?.[by === 'blade' ? 0 : 1] ?? 1) * creeps.plated(e, by);
  const k = shell * (e.stagger > 0 ? 1.35 : by === 'crush' ? 1 : FOES[e.id].hoard ?? 1);
  const dealt = tricks.through(e, Math.max(1, Math.round(amount * k)));
  e.hp -= dealt;
  return dealt;
}

/** The big move Reel In would bring on: the soonest one he carries a rested answer to. wait: he carries one, but it is not rested. */
function bait(s: State, f: Fighter, e: Enemy) {
  const has = (k: SkillId) => f.slots.some((x, i) => x?.skill === k && slotOpen(s, i));
  const all = FOES[e.id].casts.map((c, i) => ({ i, by: (SKILL_IDS.find((k) => stops(s, k, c.kind) && has(k) && heldFor(s, k)) ?? 'guard') })).filter((x) => has(x.by) && stops(s, x.by, FOES[e.id].casts[x.i].kind)), ripe = all.filter((x) => !((f.cds[x.by] ?? 0) > 0.2));
  return { i: ripe.reduce((a, x) => (a < 0 || e.next[x.i] < e.next[a] ? x.i : a), -1), wait: !!all.length && !ripe.length };
}

const foeCast = (e: Enemy): Cast | null => (e.cast ? FOES[e.id].casts[e.cast.i] : null);

function allows(s: State, f: Fighter, e: Enemy, { skill, rule }: Slot): boolean {
  if ((f.cds[skill] ?? 0) > 0) return false;
  // no point turning out the sack with nothing to hurry along
  if (skill === 'rummage' && !f.slots.some((x) => x && x.skill !== skill && (f.cds[x.skill] ?? 0) >= 5)) return false;
  if (!heldFor(s, skill)) return false;
  if (skill === 'wire' && f.wire) return false;
  // three seconds is a long time to stand there, so never with a big move on its way
  if (skill === 'still' && (f.echo || e.cast || e.next.some((n) => n < 3.2))) return false;
  if (skill === 'stuck' && (e.stuck ?? 0) > 0) return false;
  if (agreed.mayUse(s, f, e, skill) === false) return false;
  if (skill === 'hole' && tricks.stuck(f)) return true; // a way out of the ground
  if (skill === 'low' && rule === 'counter' && !e.cast) return agreed.lowNow(s, e);
  switch (rule) {
    case 'ready': return true;
    // a twist that widens what counts for a skill widens its rule too
    case 'burning': return e.burn > 0 || (skill === 'coals' && twist(s, skill) === 0) || (skill === 'bite' && twist(s, skill) === 0 && e.stagger > 0);
    case 'stagger': return e.stagger > 0;
    case 'trapped': return e.slow > 0 || (skill === 'skulls' && twist(s, skill) === 0 && e.stagger > 0) || (skill === 'rites' && twist(s, skill) === 0 && e.burn > 0);
    case 'hurt': return f.hp < maxHp(s) / 2;
    case 'counter': {
      const c = foeCast(e);
      if (!c || !e.cast) return false;
      // Pot Lid is short, so it waits for the blow. Sand only answers a channel.
      if (skill === 'guard' || skill === 'lean') return c.kind === 'heavy' && e.cast.left <= 0.7 * (e.slow > 0 ? 0.6 : 1); // a trapped foe is slower, and the lid would be down again before it landed
      if (skill === 'sand' || skill === 'hole') return c.kind === 'channel' || (skill === 'hole' && c.kind === 'heavy' && twist(s, skill) === 0 && e.cast.left > SKILLS.hole.cast + 0.15 && e.cast.left <= 0.8); // Back Door: late, so that he is down the hole as the blow lands
      if (skill === 'drink') return c.kind === 'heavy' && e.cast.left <= 1.2;
      if (skill === 'low') return e.cast.left > SKILLS.low.cast + 0.15; // it has to land before the move does
      return true;
    }
  }
}

/** How much longer a foe lies open once what covered it is off. */
const OPEN = 1.5;
export function stagger(s: State, e: Enemy, manual: boolean, ev: Event[]) {
  e.stagger = (manual ? 4.5 : 2.5) + (FOES[e.id].hoard ? OPEN : 0) + +has(s, 'kick-them-down');
  if (has(s, 'family-pride')) stoke(s, s.party[0], s.form, 25);
  agreed.breaking(s, e); e.cast = null;
  ev.push({ t: 'stagger', perfect: manual }); tricks.staggered(s.party[0], e, ev);
}

/* ---- Forms: the medal fills, he turns, and for a while he has only the form's own moves. His own skills go on resting. ---- */
function stoke(s: State, f: Fighter, form: FormId | null | undefined, amount: number) {
  if (!form || s.form !== form || (f.turned ?? 0) > 0) return;
  f.fury = Math.min(100, (f.fury ?? 0) + amount * (has(s, 'stuck-like-this') ? 0.5 : 1));
}
function turn(s: State, f: Fighter, ev: Event[]) {
  Object.assign(f, { fury: 0, now: false, told: null, rested: {}, belly: 0, louder: 0, twofold: false, casting: null, queued: null, swing: 0.6, turned: FORM_RULES[s.form!].time + 3 * +has(s, 'slow-to-cool') }); ev.push({ t: 'turn', id: s.form! });
  if (has(s, 'deep-breath')) mend(s, f, maxHp(s) * 0.2, ev);
  if (has(s, 'fresh-start')) hurry(f, null, 5);
}
function shrink(s: State, f: Fighter, ev: Event[]) { Object.assign(f, { turned: 0, belly: 0, louder: 0, twofold: false, told: null, casting: null, swing: 0.5 }); ev.push({ t: 'shrink', id: s.form! }); }
/** Everything he does while he is something else. True when that was his turn. */
function formTurn(s: State, f: Fighter, e: Enemy, ev: Event[]): boolean {
  if (!s.form) return false;
  if (!((f.turned ?? 0) > 0)) {
    if ((f.fury ?? 0) < 100 || f.casting || !(f.now || s.auto === 'every' || (s.auto === 'boss' && s.bossRun))) return false;
    turn(s, f, ev); return true;
  }
  f.turned = Math.max(0, f.turned! - TICK); f.belly = Math.max(0, (f.belly ?? 0) - TICK);
  for (const k in f.rested) f.rested[k as MoveId] = Math.max(0, f.rested[k as MoveId]! - TICK);
  if (f.casting) {
    f.casting.left -= TICK; if (f.casting.left > 1e-6) return true;
    const { move, manual } = f.casting; f.casting = null; if (move) { f.swing = MOVES[move].end - MOVES[move].cast; made(s, f, e, move, manual, ev); } return true;
  }
  if (f.swing > 0) { f.swing -= TICK; return true; }
  if (f.turned < 1e-6) { shrink(s, f, ev); return true; }
  const c = foeCast(e), ok = (k: MoveId) => !((f.rested?.[k] ?? 0) > 0), told = f.told && ok(f.told) ? f.told : null; if (told) f.told = null;
  const when = (k: MoveId) => k === 'belly' ? c?.kind === 'heavy' && e.cast!.left <= 1.2 : k === 'lift' ? !!c || !FOES[e.id].casts.length || (f.louder ?? 0) >= 0.7 : k === 'beat' ? (f.louder ?? 0) < 0.7 : k === 'stamp' ? !f.twofold : true;
  const move = told ?? FORM_RULES[s.form].moves.find((k) => ok(k) && when(k)); if (!move) return true;
  const M = MOVES[move], time = move === 'wait' && (e.stagger > 0 || e.slow > 0) ? 2.3 : M.cast; f.rested = { ...f.rested, [move]: M.rest };
  f.casting = { id: 'bonk', left: time, total: time, manual: !!told, move }; ev.push({ t: 'cast', id: 'bonk', time, move }); return true;
}
/** What each of a form's moves does when it lands. */
function made(s: State, f: Fighter, e: Enemy, move: MoveId, manual: boolean, ev: Event[]) {
  const M = MOVES[move], loud = 1 + (f.louder ?? 0), hits: number[] = [], left: Status[] = [];
  const hit = (k: number) => { const n = hurt(e, might(s) * k * loud, 'crush'); hits.push(n); return n; };
  switch (move) {
    case 'wait': { const k = M.hits[0] * (e.stagger > 0 || e.slow > 0 ? 2 : 1); hit(k); if (f.twofold) { hit(k); f.twofold = false; } break; }
    case 'belly': f.belly = 1.6; break;
    case 'stamp': hit(M.hits[0]); f.twofold = true; break;
    case 'sit': for (const k of M.hits) hit(k); e.slow = Math.max(e.slow, 4); left.push('trapped'); break;
    case 'slam': hit(M.hits[0]); if (e.hp > 0) stagger(s, e, manual, ev); break;
    case 'lift': hit(M.hits[0]); if (e.hp > 0) { if (e.cast) ev.push({ t: 'broken' }); stagger(s, e, manual, ev); } break;
    case 'beat': f.louder = (f.louder ?? 0) + 0.35; break;
  }
  const amount = hits.reduce((a, b) => a + b, 0); if (amount && has(s, 'walking-wounded')) leech(s, f, amount);
  ev.push({ t: 'land', id: 'bonk', amount, flare: false, move, hits, ...(e.hp > 0 && left.length && { left }) });
}

function start(s: State, f: Fighter, id: SkillId, manual: boolean, ev: Event[]) {
  const e = s.enemy!, time = (SKILLS[id].kind === 'Tinkering' && has(s, 'quick-fingers')) || agreed.instant(s, id) ? 0
    // standing still cannot be hurried, and a foe that cannot move does not need waiting for
    : id === 'still' ? (twist(s, id) === 1 ? 2 : 3) : id === 'timber' && (e.stagger > 0 || e.slow > 0) ? 0.3 : SKILLS[id].cast * agreed.quick(s, id) / haste(f, s);
  f.cds[id] = restOf(s, id) * (f.begun?.includes(id) ? 1 : ate(s, 'omelette') ? 0 : placeLevel(s, id) >= BREAK_AT.ready ? 0.5 : 1); f.begun = [...(f.begun ?? []), id];
  f.casting = { id, left: time, total: time, manual }; f.wound = true; agreed.wound(s, f, e, id, ev);
  ev.push({ t: 'cast', id, time });
}

export function mend(s: State, f: Fighter, amount: number, ev: Event[]) {
  amount *= has(s, 'sore-loser') ? 2 / 3 : 1; const heal = Math.max(0, Math.round(Math.min(maxHp(s) - f.hp, amount)));
  if (has(s, 'crust')) f.crust = Math.min(maxHp(s) * 0.15, (f.crust ?? 0) + Math.max(0, amount - heal));
  f.hp += heal; if (heal > 0) ev.push({ t: 'heal', amount: heal });
}

const leech = (s: State, f: Fighter, amount: number) => { f.hp = Math.min(maxHp(s), f.hp + Math.min(amount * 0.12, maxHp(s) * 0.02)); };

/** Take time off the rest of his other skills. */
export const hurry = (f: Fighter, but: SkillId | null, seconds: number, only = SKILL_IDS) => { for (const k of only) if (k !== but && f.cds[k]) f.cds[k] = Math.max(0, f.cds[k]! - seconds); };
/** Bring what he carries nearer to ready. */
const sooner = (f: Fighter, seconds: number) => { for (const k in f.rests) f.rests[k as ItemId] = Math.max(0, f.rests[k as ItemId]! - seconds); };

/** Seconds taken off his gear when one skill sets up another. */
const PAYS_OFF = 3;
/** Skills whose `flare` means they hit far harder than usual, and what they needed for it. */
const PAYS: Partial<Record<string, Combo>> = { gale: 'lit', slaps: 'coins', skulls: 'held', change: 'coins' };

function land(s: State, f: Fighter, e: Enemy, id: SkillId, manual: boolean, ev: Event[]) {
  // an edge waits for something to use it on
  const boost = f.sharp ? f.edge ?? 2 : 1, kind = SKILLS[id].kind, power = might(s) * boost * lift(s, f, e, id), blade = power, lamp = power, fire = has(s, 'stand-well-back') ? 2 : 1, long = has(s, 'long-fuse') ? 4 : 0, tw = twist(s, id);
  const full = maxHp(s), dazed = e.stagger > 0 || (id === 'bonk' && e.slow > 0 && has(s, 'not-fair')), lit = e.burn > 0, held = e.slow > 0;
  const was = { burn: e.burn, power: e.burnPower, slow: e.slow, blind: e.blind ?? 0, next: e.next[0], sharp: f.sharp ?? 0, frenzy: f.frenzy };
  let amount = 0, flare = false; const more: Status[] = [];
  switch (id) {
    default: { const a = agreed.landed(s, f, e, id, blade, manual, ev, more); if (a) ({ amount, flare } = a); break; }
    case 'grave': case 'reel': case 'change': case 'skulls': case 'anchor': break; // these come with a weapon or out of the sack now, and give() has them
    case 'bonk': amount = hurt(e, blade * (dazed ? 6 : 3), 'blade'); if (tw === 0 && dazed) f.cds.bonk = Math.min(f.cds.bonk ?? 0, 2); if (tw === 1) e.blind = Math.max(1, e.blind ?? 0); break;
    case 'kindle': amount = hurt(e, lamp * 0.8, 'lantern'); { const one = lamp * 0.55 * fire * (tw === 1 && held ? 2 : 1); e.burn = (tw === 0 ? 10 : 6) + long; e.burnPower = lit && has(s, 'topped-up') ? Math.min(one * 3, Math.max(one, e.burnPower) + one * 0.6) : one; } break;
    case 'gale': {
      flare = lit; amount = hurt(e, lamp * 1.7 + e.burn * e.burnPower * 2.1 * (tw === 0 ? 0.67 : 1), 'lantern');
      if (tw !== 0) e.burn = 0;
      if (tw === 1 && flare) sooner(f, 5);
      if (flare && has(s, 'blow-harder')) f.cds.gale = Math.max(0, (f.cds.gale ?? 0) - 4);
      break;
    }
    case 'frost': amount = hurt(e, lamp * 2, 'lantern'); e.slow = (tw === 0 ? 8 : 5) + 3 * +has(s, 'bigger-teeth'); if (tw === 1) e.next = e.next.map((n) => n + 2); break;
    case 'guard': case 'lean': f.guard = 0.9 + 0.5 * +has(s, 'bigger-lid'); f.guardManual = manual; f.by = id; if (id === 'lean') f.heft = 4; break;
    case 'timber': amount = hurt(e, blade * 9, 'blade'); if (tw === 0 && held) e.slow += 3; break;
    case 'spin': for (let i = 0; i < (tw === 1 ? 5 : 4); i++) amount += hurt(e, blade * (1.5 + i), 'blade'); if (tw !== 0) f.dizzy = 2; break;
    case 'stuck': amount = hurt(e, blade * 2, 'blade'); e.stuck = 6; e.wrench = blade * 9; if (tw === 0) cut(e, 6, blade * 0.5); break;
    case 'slaps': { const n = f.slap ?? 0; flare = n === 4; amount = hurt(e, blade * (flare ? 11 : 1.2 + 0.4 * n), 'blade'); f.slap = flare ? 0 : n + 1; if (flare && tw === 1 && e.hp > 0) stagger(s, e, manual, ev); break; }
    case 'still': f.echo = true; if (tw === 0) mend(s, f, full * 0.1, ev); break;
    case 'drink': f.drink = true; break;
    case 'wire': f.wire = true; break;
    case 'sand':
      amount = hurt(e, blade * 0.8, 'blade'); e.blind = Math.max((tw === 0 ? 3 : 1) + +has(s, 'pocketful'), e.blind ?? 0);
      if (foeCast(e)?.kind === 'channel') { ev.push({ t: 'broken' }); stagger(s, e, manual, ev); roped(s, f); if (tw === 1) sooner(f, 10); }
      break;
    case 'frenzy': f.frenzy = (tw === 0 ? 9 : 6) + 3 * +has(s, 'bad-mood'); break;
    case 'coals':
      flare = lit; amount = hurt(e, lamp * 2, 'lantern');
      if (lit) { e.burn = Math.max(6 + long, e.burn); e.burnPower *= 2; } else if (tw === 0) { e.burn = 6 + long; e.burnPower = lamp * 0.55 * fire; }
      if (tw === 1) hurry(f, id, 8, ['gale', 'bite']);
      break;
    case 'bite': {
      const whole = f.hp >= full * 0.9;
      flare = lit || (tw === 0 && dazed); amount = hurt(e, blade * 2.6, 'blade');
      mend(s, f, Math.min(amount * 0.5, full * 0.06) * (has(s, 'big-mouthful') ? 2 : 1) * (flare ? 2 : 1), ev);
      if (tw === 1 && whole) sooner(f, 6);
      break;
    }
    case 'rummage':
      hurry(f, id, 6 + 3 * +has(s, 'deeper-bag'));
      if (tw === 0) { const k = SKILL_IDS.filter((x) => x !== id).reduce((a, x) => ((f.cds[x] ?? 0) > (f.cds[a] ?? 0) ? x : a), 'bonk'); f.cds[k] = 0; }
      break;
    case 'sharpen': break;
    case 'snack': mend(s, f, full * 0.2 * (tw === 0 && f.hp < full / 2 ? 1.5 : 1), ev); if (has(s, 'double-stitch')) f.stitch = 4; if (tw === 1) e.blind = Math.max(1, e.blind ?? 0); break;
  }
  if (amount) { amount += agreed.driven(e, id, blade); agreed.caught(s, e, ev); } agreed.after(s, f, e, id, amount, ev);
  if (kind === 'Tinkering' && has(s, 'spare-parts')) hurry(f, id, 1);
  if (kind === 'Brawling' && amount) { e.opened = true; f.grudge = 0; if (has(s, 'follow-through')) f.follow = true; }
  f.last = kind; if (amount && has(s, 'walking-wounded')) leech(s, f, amount);
  if (amount && f.sharp && id !== 'nail') f.sharp--; // an edge is not spent on a jab
  if (id === 'timber' && tw === 1) { f.sharp = 1; f.edge = 2; }
  if (id === 'sharpen') { f.sharp = tw === 0 ? 2 : 1; f.edge = (tw === 0 ? 1.85 : 2) + 0.5 * +has(s, 'proper-edge'); if (tw === 1) { f.keen = 4; f.keenBy = 2; } }
  if (id === 'rummage' && tw === 1) { f.sharp = 1; f.edge = 2; }
  // what to tell the player: which set-up paid off, and what is different now. Nothing below changes the fight.
  const crit: Combo | undefined = !amount ? undefined : id === 'bonk' ? (dazed ? 'dazed' : boost > 1 ? 'sharp' : undefined) : flare && PAYS[id] ? PAYS[id] : boost > 1 ? 'sharp' : undefined;
  if (e.burn > was.burn && ate(s, 'cap')) e.burn += 4;
  const left: Status[] = [];
  if (e.hp > 0) {
    for (const m of more) if (!left.includes(m)) left.push(m); // never the same label twice
    if (e.burn > 0 && !was.burn) left.push('burning'); else if (e.burn > 0 && e.burnPower > was.power * 1.5) left.push('hotter');
    if (e.slow > 0 && !was.slow) left.push('trapped');
    if ((e.blind ?? 0) > was.blind) left.push('blinded');
    if (e.next.length && e.next[0] > was.next) left.push('delayed');
    if (id === 'rummage') left.push('hurried');
    if ((f.sharp ?? 0) > was.sharp) left.push('sharpened');
    if (f.frenzy > was.frenzy) left.push('furious');
  }
  ev.push({ t: 'land', id, amount, flare, ...(crit && { crit }), ...(left.length && { left }) });
  if (flare || crit) sooner(f, PAYS_OFF);
  const had = s.used?.[id] ?? 0, n = had + perk(s, 'practice'); s.used = { ...s.used, [id]: n }; if (markOf(n) > markOf(had)) ev.push({ t: 'mark', id, mark: markOf(n) });
}

/** Skills that standing still does nothing for: they are over before they could happen twice. */
const ONCE_ONLY: SkillId[] = ['guard', 'lean', 'still', 'drink', 'wire', 'stuck'];
/** A skill landing, twice over if he has stood still for it. What the eye gets is one blow with all of it. */
function lands(s: State, f: Fighter, e: Enemy, id: SkillId, manual: boolean, ev: Event[]) {
  land(s, f, e, id, manual, ev); if (!f.echo || ONCE_ONLY.includes(id)) return;
  f.echo = false; if (e.hp <= 0) return;
  const again: Event[] = [], first = ev.find((x) => x.t === 'land' && x.id === id), cds = { ...f.cds }; land(s, f, e, id, manual, again); f.cds[id] = Math.max(f.cds[id] ?? 0, cds[id] ?? 0);
  for (const x of again) if (x.t === 'land' && first?.t === 'land') { first.amount += x.amount; first.flare ||= x.flare; if (x.crit) first.crit ??= x.crit; } else ev.push(x);
}
/** Something he has done, rather than beaten or paid for, has taught him this. */
export function deed(s: State, id: SkillId, ev: Event[]) {
  if (s.learnt?.includes(id)) return; s.learnt = [...(s.learnt ?? []), id]; s.freshSkills = [pageOf(id)!.id, ...(s.freshSkills ?? [])]; ev.push({ t: 'learn', id, put: tuck(shelfOf(s), pageOf(id)!.id) });
}

/** What his passives add to a learnt skill. */
function lift(s: State, f: Fighter, e: Enemy, id: SkillId) {
  const k = SKILLS[id].kind, own = has(s, 'fists-first'), lodged = (e.stuck ?? 0) > 0 ? 1.5 : 1;
  if (k === 'Brawling') return lodged * (own ? 1 + 0.25 * f.slots.filter((x) => x && SKILLS[x.skill].kind === 'Brawling').length : 1) * (has(s, 'running-start') && !e.opened ? 3 : 1) * (has(s, 'grudge') ? 1 + Math.min(1, 0.1 * (f.grudge ?? 0)) : 1);
  return lodged * (own ? 0.5 : 1) * (k === 'Throwing' && has(s, 'warm-arm') && f.last === 'Throwing' ? 1.4 : 1);
}
/** Open a cut, or keep one open. A lighter one changes nothing, or it would keep a deep one going for ever. */
export const cut = (e: Enemy, seconds: number, power: number) => { if ((e.bleed ?? 0) > 0 && power < (e.bleedPower ?? 0)) return; e.bleedPower = (e.bleed ?? 0) > 0 ? Math.max(e.bleedPower ?? 0, power) : power; e.bleed = Math.max(e.bleed ?? 0, seconds); };

/** Whether this is a good moment for a gear skill. He never spends one on a foe that is nearly done. */
function worthIt(s: State, f: Fighter, e: Enemy, spot: Spot, id: ItemId) {
  if (s.keeps?.[spot] && !s.bossRun) return false;
  if (e.hp < e.maxHp * 0.3 && !s.bossRun) return false;
  // the ones that stop a foe wait for a big move, if it has one
  if (STOPS.includes(id)) return !(e.stagger > 0) && (!!e.cast || !FOES[e.id].casts.length);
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
export function give(s: State, f: Fighter, e: Enemy, item: ItemId, manual: boolean, ev: Event[]) {
  const blade = might(s), big = blade, lamp = blade, left: Status[] = [], like = ITEMS[item].like!; let amount = 0, flare = false;
  const stop = (seconds: number, as: Status) => { e.stagger = Math.max(e.stagger, seconds + (manual ? 0.5 : 0)); if (e.cast) roped(s, f); agreed.breaking(s, e); e.cast = null; left.push(as); };
  switch (item) {
    case 'sock': { const n = Math.min(40, f.coins ?? 0); flare = n >= 30; amount = hurt(e, blade * (4 + 0.6 * n), 'blade'); f.coins = 0; break; }
    case 'jotunn': amount = hurt(e, blade * 20, 'crush'); if (e.hp > 0) stop(4, 'frozen'); break;
    case 'spade': amount = hurt(e, blade * 8, 'crush'); if (e.hp > 0) { stop(5, 'buried'); e.hole = true; } break;
    case 'hook': { const { i } = bait(s, f, e), next = i >= 0 ? i : e.next.reduce((a, n, x) => (a < 0 || n < e.next[a] ? x : a), -1); amount = hurt(e, blade * 14, 'blade'); if (next >= 0) { e.next[next] = 0; flare = true; left.push('baited'); } break; }
    case 'duster': amount = hurt(e, blade * 13, 'blade'); if (e.hp > 0) stop(2.5, 'staggered'); break;
    case 'knight': amount = hurt(e, blade * 5, 'blade'); cut(e, 8, blade * 1.8); left.push('bleeding'); break;
    case 'smoke': f.keen = 5; f.keenBy = 4; left.push('sharpened'); break;
    case 'orb': e.miss = 2; left.push('fooled'); break;
    case 'candle': amount = hurt(e, big * 6, 'lantern'); e.burnPower = Math.max(e.burn > 0 ? e.burnPower : 0, lamp * 1.6); e.burn = Math.max(e.burn, 10); left.push('burning'); break;
    case 'anchor': amount = hurt(e, blade * 14, 'crush'); e.next = e.next.map((n) => n + 6); left.push('delayed'); break;
    case 'skulls': flare = e.slow > 0; amount = hurt(e, blade * (flare ? 22 : 11), 'blade'); break;
    case 'bell': amount = hurt(e, big * 8, 'crush'); if (e.hp > 0) stop(4, 'staggered'); break;
  }
  ev.push({ t: 'land', id: like, amount, flare, gift: item, ...(flare && item === 'skulls' ? { crit: 'held' as const } : flare && item === 'sock' ? { crit: 'coins' as const } : {}), ...(e.hp > 0 && left.length && { left }) });
}

/** His skills rest a little longer. Only those he has used are looked at, because this is done ten times a second through a whole night away. */
const cool = (f: Fighter, by: number) => { for (const k in f.cds) { const left = f.cds[k as SkillId]!; if (left > 0) f.cds[k as SkillId] = Math.max(0, left - by); } };

function fighterTurn(s: State, f: Fighter, e: Enemy, ev: Event[]) {
  const dt = TICK, rest = tricks.tick(s, f, e, dt, ev), h = haste(f, s); agreed.tick(s, f, e, dt, ev);
  cool(f, dt * h * rest);
  f.cover = Math.max(0, (f.cover ?? 0) - dt);
  if (f.stitch) { f.stitch = Math.max(0, f.stitch - dt); if (f.stitch < 1e-6) { f.stitch = 0; mend(s, f, maxHp(s) * 0.1, ev); } }
  if (has(s, 'scabs') && f.hp < maxHp(s) / 2) f.hp += maxHp(s) * 0.01 * dt;
  sooner(f, dt * (ate(s, 'eel') ? 1.5 : 1)); f.pause = Math.max(0, (f.pause ?? 0) - dt);
  if (formTurn(s, f, e, ev)) return;
  // out it comes, and a good deal comes with it
  if ((e.stuck ?? 0) > 0) { e.stuck = Math.max(0, e.stuck! - dt); if (e.stuck < 1e-6) { e.stuck = 0; f.swing = 1; ev.push({ t: 'wrench', amount: hurt(e, e.wrench ?? 0, 'crush') }); if (e.hp > 0 && twist(s, 'stuck') === 1) stagger(s, e, false, ev); } }
  if ((f.dizzy ?? 0) > 0) { f.dizzy = Math.max(0, f.dizzy! - dt); return; }
  f.guard = Math.max(0, f.guard - dt); f.frenzy = Math.max(0, f.frenzy - dt);
  f.swing -= dt * h; if (tricks.stuck(f)) f.swing = Math.max(f.swing, 0.3);

  if (f.casting) {
    f.casting.left -= dt;
    if (f.casting.left > 1e-6) return;
    const { id, manual, gift } = f.casting;
    f.casting = null;
    if (gift) give(s, f, e, gift, manual, ev); else lands(s, f, e, id, manual, ev);
    f.swing = f.follow ? 0 : Math.max(f.swing, 0.35);
    return;
  }
  // A tap goes first, then his gear, then the rotation from the top, then a plain swing.
  let next: SkillId | null = null, manual = false;
  if (f.queued && !((f.cds[f.queued] ?? 0) > 0)) { next = f.queued; manual = true; f.queued = null; }
  const gift = !next ? nextGift(s, f, e) : null;
  if (gift) {
    const like = ITEMS[gift.id].like!, time = 0.6 / h; f.rests = { ...f.rests, [gift.id]: ITEMS[gift.id].rest! }; f.pause = 6;
    f.casting = { id: like, left: time, total: time, manual: gift.manual, gift: gift.id }; ev.push({ t: 'cast', id: like, time, gift: gift.id }); return;
  }
  // most of the time all four are resting, and then there is nothing to put in order
  if (!next) { const ripe = f.slots.filter((x, i): x is Slot => !!x && !((f.cds[x.skill] ?? 0) > 0) && slotOpen(s, i)); if (ripe.length) next = ripe.sort((a, b) => FIRST.indexOf(a.skill) - FIRST.indexOf(b.skill)).find((x) => allows(s, f, e, x))?.skill ?? null; }
  if (next) {
    start(s, f, next, manual, ev);
    if (f.casting!.left <= 0) { f.casting = null; lands(s, f, e, next, manual, ev); }
    return;
  }
  if (f.swing <= 0 && !has(s, 'perpetual-motion') && !((e.stuck ?? 0) > 0)) {
    f.swing = worksOn(s).includes('light') ? 1 / (1 + 0.125 * hardOf(s)) : 1; f.nth = (f.nth ?? 0) + 1;
    stoke(s, f, 'hob', medal.FILL.swing);
    // what is fitted to the rack. `hard` is 2 when it is all held together with string, and the weapon's own trick is the price
    const hard = hardOf(s), on = worksOn(s), fitted = (id: AlterId) => on.includes(id), own = (id: ItemId) => !rule(s, 'string') && works(s, id), every = (n: number) => f.nth! % n === 0, was = e.slow > 0;
    let k = (f.heft || 1) * (f.keen ? f.keenBy ?? 2 : 1) * (own('tooth') && every(10) ? 3 : 1) * (has(s, 'fourth-time-lucky') && every(4) ? 3 : 1) * (f.follow ? 2 : 1) * (has(s, 'stand-well-back') ? 0.5 : 1) * (f.frenzy > 0 && twist(s, 'frenzy') === 1 ? 1.6 : 1) * agreed.swingBy(s, f);
    if (e.stagger > 0) { if (fitted('butcher')) k *= 1 + hard; if (fitted('rusty')) e.stagger += 0.25 * hard; }
    if (e.burn > 0) {
      if (fitted('hotiron')) for (const x of SKILL_IDS) if (f.cds[x]) f.cds[x] = Math.max(0, f.cds[x]! - 0.5 * hard);
      if (fitted('pitch')) e.burnPower = Math.max(e.burnPower, Math.min(might(s) * 1.6, e.burnPower * (1 + 0.04 * hard)));
      if (fitted('oil')) f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.006 * hard);
    }
    if (was) { if (fitted('second')) e.slow = Math.max(e.slow, Math.min(12, e.slow + hard)); if (fitted('spark')) { if (!e.burn) e.burnPower = might(s) * 0.55; e.burn = Math.max(e.burn, 3 * hard); } }
    if (fitted('barb')) e.next = e.next.map((n) => n + 0.2 * hard);
    if (fitted('deep') && every(5)) e.slow = Math.max(e.slow, 2.5 * hard);
    if (fitted('dirt') && every(6)) e.blind = Math.max(e.blind ?? 0, hard);
    if (fitted('nails') && every(4)) k *= 1 + hard;
    if (fitted('stiff') && every(6)) e.stagger = Math.max(e.stagger, 0.9 * hard);
    if (fitted('studs') && f.wound) k *= 1 + 2 * hard; delete f.wound;
    if (fitted('wraps') && f.hp < maxHp(s) / 2) k *= 1 + 0.5 * hard;
    if (fitted('resin')) for (const x of SKILL_IDS) if (f.cds[x]) f.cds[x] = Math.max(0, f.cds[x]! - 0.2 * hard);
    if (fitted('ringer') && every(8)) e.stagger = Math.max(e.stagger, 0.9 * hard);
    f.follow = false;
    const crit: Combo | undefined = f.keen || f.heft ? 'sharp' : undefined; if (f.keen) f.keen--;
    const amount = hurt(e, might(s) * k, 'blade'); ev.push({ t: 'swing', amount, ...(crit && { crit }) }); agreed.caught(s, e, ev); if (agreed.twice(f) && e.hp > 0) { ev.push({ t: 'swing', amount: hurt(e, might(s) * k, 'blade'), twin: true }); agreed.caught(s, e, ev); }
    if (has(s, 'walking-wounded')) leech(s, f, amount);
    if (f.heft && twist(s, 'lean') === 0 && e.hp > 0) e.stagger = Math.max(1, e.stagger); f.heft = 0;
    if (FOES[e.id].shell && !s.learnt?.includes('stuck') && (s.shells = (s.shells ?? 0) + 1) >= 10) { deed(s, 'stuck', ev); delete s.shells; }
    // what the thing in his hand does with every swing
    if (own('sock')) f.coins = (f.coins ?? 0) + 1;
    if (own('cleaver') && every(3)) cut(e, 4, might(s) * 0.22);
    if (own('fish')) f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.004);
    if (own('wraps') && every(10)) e.blind = Math.max(1, e.blind ?? 0);
    if (own('pick')) { f.dust = (f.dust ?? 0) + paid(s.mile) * 0.03; const n = Math.floor(f.dust); f.dust -= n; s.gold += n; }
  }
}

/** What his supper and his fists take off a big move. */
const soft = (s: State) => (ate(s, 'devilled') ? 0.75 : 1) * (worksOn(s).includes('padding') ? 1 - 0.2 * hardOf(s) : 1);
function foeTurn(s: State, e: Enemy, ev: Event[]) {
  const f = s.party[0], spec = FOES[e.id];
  e.age += TICK; creeps.tick(e, ev);
  if (e.burn > 0) {
    const before = Math.ceil(e.burn - 1e-6);
    e.burn = Math.max(0, e.burn - TICK * creeps.dries(e));
    if (Math.ceil(e.burn - 1e-6) < before) ev.push({ t: 'burn', amount: hurt(e, e.burnPower, 'lantern') });
  }
  else if (spec.regrow && Math.floor(e.age) !== Math.floor(e.age - TICK)) {
    const amount = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * spec.regrow));
    if (amount > 0) { e.hp += amount; ev.push({ t: 'regrow', amount }); }
  }
  if ((e.bleed ?? 0) > 0) { const was = Math.ceil(e.bleed! - 1e-6); e.bleed = Math.max(0, e.bleed! - TICK); if (Math.ceil(e.bleed - 1e-6) < was) ev.push({ t: 'bleed', amount: hurt(e, e.bleedPower ?? 0, 'blade') }); }
  const form = formOf(s), dt = TICK * (e.slow > 0 ? 0.6 : 1) * (form && has(s, 'big-shadow') ? 0.75 : 1);
  e.slow = Math.max(0, e.slow - TICK);
  if (e.stagger > 0) { e.stagger = Math.max(0, e.stagger - TICK); return; } e.hole = false; tricks.foe(f, e, ev); if (f.hp <= 0) return;
  const take = (raw: number, cut: number) => {
    if (e.miss) return 0;
    let amount = Math.max(1, Math.round(raw * rage(e) * cut * (e.blind ? 0.4 : 1) * (has(s, 'shell') ? 2 / 3 : 1) * ((f.cover ?? 0) > 0 ? 0.5 : 1) * (form ? FORM_RULES[form].takes : 1)));
    if (f.crust) { const c = Math.min(f.crust, amount); f.crust -= c; amount = Math.round(amount - c); }
    if (amount >= f.hp && !e.refused && has(s, 'stubborn')) { e.refused = true; amount = Math.max(0, Math.ceil(f.hp) - 1); }
    if (amount >= f.hp && f.drink && twist(s, 'drink') === 1) amount = Math.max(0, Math.ceil(f.hp) - 1);
    if (amount >= f.hp && !e.held && works(s, 'string')) { e.held = true; amount = Math.max(0, Math.ceil(f.hp) - 1); }
    if (has(s, 'grudge')) f.grudge = (f.grudge ?? 0) + 1;
    stoke(s, f, 'fomor', medal.FILL.hit + medal.FILL.hurt * amount / maxHp(s));
    f.hp -= amount; if (e.blind) e.blind--; agreed.struck(s, f, e, ev); creeps.struck(f, e, amount, ev);
    if (worksOn(s).includes('tacks')) ev.push({ t: 'spike', amount: hurt(e, amount * 0.2 * hardOf(s), 'blade') });
    return amount;
  };
  /** An attack that was sure to miss has missed. */
  const missed = () => { if (!e.miss) return false; e.miss--; return true; };
  const pricked = (amount: number) => { if (amount && works(s, 'club')) cut(e, 4, might(s) * 0.45); };
  /** What a block is worth, beyond not being hit. */
  const blockPays = () => { if (has(s, 'behind-the-lid')) f.cover = 3; if (f.by === 'lean') { if (twist(s, 'lean') === 1) mend(s, f, maxHp(s) / 20, ev); return; } const tw = twist(s, 'guard'); if (tw === 0) ev.push({ t: 'spike', amount: hurt(e, might(s) * 2.5, 'blade') }); if (tw === 1) hurry(f, 'guard', 3); };
  /** He took that one on purpose. */
  const repay = (amount: number) => { if (!f.drink || !amount) return; f.drink = false; if (f.hp > 0) ev.push({ t: 'spike', amount: hurt(e, amount * (twist(s, 'drink') === 0 ? 3 : 2), 'crush') }); };
  for (let i = 0; i < e.next.length; i++) e.next[i] -= dt;
  if (e.cast) {
    const c = spec.casts[e.cast.i], was = e.cast.left;
    e.cast.left -= dt * agreed.windup(e);
    if (c.kind === 'channel' && Math.floor(was / 0.5) !== Math.floor(Math.max(0, e.cast.left) / 0.5)) {
      const amount = take((e.dmg * c.mult) / (c.time / 0.5), soft(s));
      if (!e.miss) e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.012));
      ev.push({ t: 'foeDrain', amount });
    }
    if (e.cast.left <= 1e-6) {
      let slipped = false; e.cast = null;
      if (c.kind !== 'heavy') missed();
      else {
        agreed.decoy(s, f, e, ev); const blocked = f.guard > 0 && !f.drink;
        const belly = !blocked && (f.belly ?? 0) > 0, amount = take(e.dmg * c.mult * tricks.owed(e, c), (blocked ? 0.15 : belly ? 0.5 : 1) * soft(s) * (works(s, 'watchman') ? 2 / 3 : 1)), gone = missed(); slipped = gone; pricked(amount);
        ev.push({ t: 'foeHeavy', amount, blocked: blocked || belly, ...(gone && { missed: true }) });
        repay(amount);
        if (belly) { f.belly = 0; ev.push({ t: 'spike', amount: hurt(e, might(s) * 9, 'crush') }); stagger(s, e, false, ev); }
        if (blocked) { sooner(f, 3); stagger(s, e, f.guardManual, ev); roped(s, f); blockPays(); agreed.blockedBig(s, e, ev); }
      }
      if (c.trick) tricks.after(s, f, e, c, c.kind === 'heavy' && (slipped || (f.guard > 0 && !f.drink)), ev, () => rand(s));
      e.swing = Math.max(e.swing, 1); agreed.over(e); if (c.kind === 'channel') agreed.did(s, 'sand', ev);
    }
    return;
  }
  const ready = e.next.findIndex((n) => n <= 0);
  if (ready >= 0) {
    const c = spec.casts[ready];
    e.next[ready] = c.every;
    e.cast = { i: ready, left: c.time };
    ev.push({ t: 'foeCast', name: c.name, kind: c.kind }); if (twist(s, 'slaps') !== 0) f.slap = 0;
    if (f.wire) { f.wire = false; ev.push({ t: 'broken' }); stagger(s, e, false, ev); if (twist(s, 'wire') === 0) e.stagger += 2; else if (twist(s, 'wire') === 1) hurry(f, 'wire', 4); roped(s, f); return; }
    if (works(s, 'tin')) ev.push({ t: 'spike', amount: hurt(e, might(s) * 3, 'blade') });
    return;
  }
  e.swing -= dt;
  if (e.swing <= 0) {
    e.swing = spec.swing * agreed.stiff(s, e); agreed.aside(s, f, e);
    const blocked = f.guard > 0 && !f.drink;
    const amount = take(e.dmg * (1 + (spec.ramp ?? 0) * Math.min(3, e.bites ?? 0)), (blocked ? 0.15 : 1) * (has(s, 'thick-skin') ? 0.88 : 1)), gone = missed(); pricked(amount);
    e.bites = blocked ? 0 : (e.bites ?? 0) + 1;
    repay(amount); if (spec.drink) e.hp = Math.min(e.maxHp, e.hp + Math.round(amount * spec.drink));
    ev.push({ t: 'foeSwing', amount, blocked, ...(gone && { missed: true }) });
    if (blocked) { blockPays(); if (has(s, 'shove')) { e.stagger = Math.max(1, e.stagger); ev.push({ t: 'stagger', perfect: false }); } }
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
    if (e.cast) { if ((left -= dt * agreed.windup(e)) <= 1e-6) return n * TICK; continue; }
    for (let i = 0; i < next.length; i++) if ((next[i] -= dt) <= 0) return 9;
    if ((swing -= dt) <= 0) return n * TICK;
  }
  return 9;
}

/** Every boss he beats takes one off what a supper has left. */
function digest(s: State) {
  if (!s.suppers) return;
  const out = s.suppers.filter((m) => m.bosses <= 1); s.suppers = s.suppers.map((m) => ({ ...m, bosses: m.bosses - 1 })).filter((m) => m.bosses > 0);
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

/** What a plain foe at this depth is worth. */
const paid = (mile: number) => 5 * 1.13 ** (mile - 1);

function win(s: State, e: Enemy, ev: Event[]) {
  agreed.fell(s, e, ev);
  pockets(s, ev);
  const r = FOES[e.id].reward * creeps.pays(e);
  const gold = Math.round(paid(s.mile) * r * (works(s, 'merchant') ? 1.15 : 1) * Math.max(0.35, Math.min(1, 1 - 0.13 * (s.level - s.mile - 2))) * perk(s, 'gold') * (ate(s, 'chowder') ? 1.25 : 1));
  // Loitering teaches less and less, so a night away helps with the next boss without skipping five of them.
  const learn = Math.max(0.05, Math.min(1, 1 - 0.2 * (s.level - s.mile - 2)));
  const xp = Math.max(1, Math.round(8 * 1.12 ** (s.mile - 1) * r * learn * perk(s, 'xp')));
  s.gold += gold; s.xp += xp;
  if (s.beatenBy === e.id) delete s.beatenBy;
  s.beaten = { ...s.beaten, [e.id]: (s.beaten?.[e.id] ?? 0) + 1 };
  ev.push({ t: 'kill', id: e.id, gold, xp });
  if (s.party[0].hp <= maxHp(s) * 0.1) deed(s, 'drink', ev);
  if (FOES[e.id].mend) s.party[0].hp = Math.min(maxHp(s), s.party[0].hp + Math.round(maxHp(s) * FOES[e.id].mend!));
  if (placeOf(s).perk === 'grub' && !s.bossRun && rand(s) < PERKS.grub.by) s.grub = (s.grub ?? 0) + 1;
  const lesson = SKILL_IDS.find((k) => SKILLS[k].from === e.id && !FROM_SACK.some((x) => x === k));
  if (lesson && !unlocked(s, lesson) && s.beaten[e.id]! >= (SKILLS[lesson].wins ?? 1)) { s.learnt = [...(s.learnt ?? []), lesson]; s.freshSkills = [pageOf(lesson)!.id, ...(s.freshSkills ?? [])]; ev.push({ t: 'learn', id: lesson, put: tuck(shelfOf(s), pageOf(lesson)!.id) }); }
  if (works(s, 'cook')) mend(s, s.party[0], maxHp(s) * 0.15, ev);
  if (works(s, 'ladle') && rand(s) < 0.25) s.scrap = (s.scrap ?? 0) + 1;
  for (const k of ITEM_IDS) if (ITEMS[k].wins && ITEMS[k].foe === e.id && s.beaten[e.id]! >= ITEMS[k].wins!) bring(s, k, ev);
  if (s.bossRun) { study(s, ev); digest(s); } else hunt(s, ev);
  finds(s, ev);
  while (s.xp >= xpFor(s.level)) {
    s.xp -= xpFor(s.level);
    s.level++; const fresh = SKILL_IDS.filter((k) => SKILLS[k].unlock === s.level && !SKILLS[k].card && !SKILLS[k].at); s.freshSkills = [...fresh.map((k) => pageOf(k)!.id), ...(s.freshSkills ?? [])];
    for (const f of s.party) f.hp = maxHp(s);
    ev.push({ t: 'level', level: s.level, unlocked: fresh.map((k) => SKILLS[k].name), put: fresh.filter((k) => tuck(shelfOf(s), pageOf(k)!.id)).map((k) => SKILLS[k].name) });
  }
  follow(s, ev);
  s.enemy = null; s.mode = 'walk'; s.timer = 2.4;
  const on = () => { deeper(s); ev.push({ t: 'deeper', depth: s.mile }); };
  if (s.bossRun) {
    const next = REGIONS[REGIONS.indexOf(placeOf(s)) + 1], opens = s.beaten[e.id] === 1 && next && !s.dives[next.id] ? next.id : undefined;
    landed(s); s.bossRun = false; s.bossesBeaten++; ev.push({ t: 'landed', depth: s.mile, opens }); on(); grow(s, ev); s.timer = 9.4; /* long enough to see it fall, be paid, and be told where he is */
  } else if (!s.bossReady && !diveOf(s).stay && ++s.kills >= winsFor(s)) { if (blocked(s)) { meet(s); ev.push({ t: 'bossReady' }); } else on(); }
  found(s, ev); ev.push({ t: 'walk' });
}

/** Whatever the depths he has reached have to teach him. */
export function found(s: State, ev: Event[]) {
  agreed.earned(s, ev);
  for (const k of SKILL_IDS) { const at = SKILLS[k].at, d = at && s.dives[at.place]; if (at && d && (isLanding(at.depth) ? d.land >= at.depth : d.deep >= at.depth)) deed(s, k, ev); }
}
/** Bosses are worth writing down. Nothing else he fights is. */
function study(s: State, ev: Event[]) { const amount = 6 + 2 * Math.ceil(s.mile / 5); s.notes = (s.notes ?? 0) + amount; ev.push({ t: 'notes', amount }); }
/** What the bosses behind him have taught him to turn into. The first one goes on at once. */
function grow(s: State, ev: Event[]) {
  for (const id of Object.keys(FORM_AT) as FormId[]) if (REGIONS.every((r) => s.beaten?.[r.boss] && diveOf(s, r.id).land >= FORM_AT[id]) && !s.forms?.includes(id)) { s.forms = [...(s.forms ?? []), id]; s.form ??= id; if (s.form === id) s.tried = [...(s.tried ?? []), id]; ev.push({ t: 'form', id }); }
}
/** Whatever his points bring on the way to what he wants. */
function follow(s: State, ev: Event[]) { if (s.wanted) for (const id of chase(s)) ev.push({ t: 'learn', id, put: s.party[0].slots.some((x) => x?.skill === id) }); }
/** Every region's foes carry something of their own, and give it up after so many of them. */
function hunt(s: State, ev: Event[]) {
  const land = placeOf(s).id, [id] = leftIn(land, s.things); if (!id) return;
  const n = (s.hunts?.[land] ?? 0) + 1; s.hunts = { ...s.hunts, [land]: n }; if (n >= FIND_AFTER) bring(s, id, ev);
}
/** One more for the collection. Weapons come home broken. */
function bring(s: State, id: ItemId, ev: Event[]) {
  if (s.things.includes(id)) return;
  s.things = [...s.things, id]; s.freshThings = [...(s.freshThings ?? []), id]; if (ITEMS[id].place === 'hand') s.broken = [...(s.broken ?? []), id];
  pack(s, id); ev.push({ t: 'thing', id });
}
/** Something for the sack goes straight into an empty place in it, and still counts as new. */
export function pack(s: State, id: ItemId) { const free = ITEMS[id].place === 'sack' && (['sack1', 'sack2'] as const).find((p) => !s.kit[p]); if (free && wear(s, free, id)) s.freshThings = [...(s.freshThings ?? []), id]; }
/** Whether a weapon that comes from a boss or a job is owed to him. */
const earned = (s: State, id: WeaponId) => { const { foe, job, hauls } = WEAPONS[id]; return job ? (s.worked?.[job] ?? 0) >= hauls! : !foe || !!s.beaten?.[foe]; };
/** Hand over whatever he has earned and does not have yet. */
function finds(s: State, ev: Event[]) { for (const id of WEAPON_IDS) if (earned(s, id)) bring(s, id, ev); }

const perk = (s: State, p: keyof typeof PERKS) => (placeOf(s).perk === p ? PERKS[p].by : 1);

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
/** A job has nothing to teach until he has done a fair bit of it. */
export const TRICKS_AT = 3;
export const treeOpen = (s: State, job: WorkId) => jobMarks(s, job) >= TRICKS_AT || ROOTS[job].knots.some((k) => taken(s, k.id) > 0);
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
export const isBroken = (s: State, id: ItemId) => !!s.broken?.includes(id);
/** What is fitted to a rack, how much it holds, and what he has made whether fitted or not. */
export const rackOf = (s: State, g: Grip) => s.racks?.[g] ?? [];
export const rackRoom = (s: State) => RACK + +rule(s, 'two');
export const crafted = (s: State, id: AlterId) => !!s.crafted?.includes(id);
/** Upgrades at work: those on the rack for whatever is in his hand, broken or not. */
export const worksOn = (s: State): AlterId[] => rackOf(s, ITEMS[handOf(s)].grip!);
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
  if (m.what === 'mend') { const M = MENDS[m.id as WeaponId] ?? PLAIN; return { grub: 0, scrap: rule(s, 'start') ? 0 : Math.round(M.scrap * (rule(s, 'cart') ? 0.75 : 1)), finds: M.finds, blows: Math.max(4, MEND_BLOWS - less) }; }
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
export const rackOpen = (s: State, g: Grip) => ownedOf(s).some((w) => ITEMS[w].grip === g);
export const nameOf = (m: Make) => (m.what === 'supper' ? SUPPERS[m.id].name : m.what === 'mend' ? ITEMS[m.id].name : ALTERS[m.id].name);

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
export type Next = { say: string; name: string; /** Back to pushing on. */ push: true; make?: undefined; skill?: undefined; set?: undefined } | ({ push?: undefined } & ({ say: string; name: string; make: Make; skill?: undefined; set?: undefined } | { say: string; name: string; skill: SkillId; /** He has it in his four, but is holding the wrong thing for it. */ hold?: true; make?: undefined; set?: undefined } | { say: string; name: string; set: number; make?: undefined; skill?: undefined })) | null;
/** The first big move of a boss that nothing in his four answers, and the nearest skill that would. Asked after a loss, and never before one. */
export function missing(s: State, boss: FoeId): { kind: Cast['kind']; skill: SkillId; how: 'hold' | 'use' | 'learn' } | null {
  const four = s.party[0].slots.flatMap((x, i) => (x && slotOpen(s, i) ? [x.skill] : [])), shelf = shelfOf(s), id = (k: SkillId) => pageOf(k)!.id;
  for (const kind of new Set(tricks.castsAt(boss, tricks.bossDepth(s.mile)).map((c) => c.kind))) {
    const all = SKILL_IDS.filter((k) => stops(s, k, kind)); if (!all.length || all.some((k) => four.includes(k) && heldFor(s, k))) continue;
    const idle = all.find((k) => four.includes(k) && handFor(s.things, s.kit.hand, id(k))); if (idle) return { kind, skill: idle, how: 'hold' };
    // one that suits what he is holding, then one he has already, then one a deed would teach him
    const far = (k: SkillId) => (unlocked(s, k) ? 0 : 1), score = (k: SkillId) => (heldFor(s, k) ? 0 : 4) + (unlocked(s, k) ? 0 : 1 + far(k) + (far(k) > points(shelf) ? 4 : 0));
    const can = all.filter((k) => handFor(s.things, s.kit.hand, id(k)) && (unlocked(s, k) || PAGE[id(k)].from === 'deed')).sort((a, b) => score(a) - score(b))[0];
    if (can) return { kind, skill: can, how: unlocked(s, can) ? 'use' : 'learn' };
  }
  return null;
}
/** A set he has kept for this boss, if it is not what he has on him. */
function keptFor(s: State, boss: FoeId) {
  const i = (s.sets ?? []).findIndex((k) => k.boss === boss && k.four?.some(Boolean)), k = s.sets?.[i]; if (!k) return -1;
  const now = s.party[0].slots.map((x) => (x && pageOf(x.skill)?.id) ?? null); return k.four!.every((x, n) => (x ?? null) === now[n]) && SPOTS4.every((p) => (k.kit[p] ?? null) === (s.kit[p] ?? null)) ? -1 : i;
}
export function nextUp(s: State): Next {
  const job = jobOf(s), d = diveOf(s), on: Next = d.fell && job === 'fight' && !s.bossRun ? { say: d.boss ? `${FOES[placeOf(s).boss].name} still waits` : `He fell, and stays at depth ${s.mile}`, name: 'Push on', push: true } : null;
  if (s.level < JOBS_LEVEL || s.bossRun) return on;
  if (job !== 'fight') return s.goal && !s.making && canMake(s, s.goal) ? { say: s.goal.what === 'supper' ? 'Enough to cook' : s.goal.what === 'mend' ? 'Enough to mend it' : 'Enough to make it', name: nameOf(s.goal), make: s.goal } : null;
  const lost = s.bossReady && s.beatenBy ? s.beatenBy : null;
  if (lost) { // what would have stopped it, then what he put by for it. Dinner comes last
    const m = missing(s, lost), big = m?.kind === 'channel' ? 'violet' : 'red', set = m ? -1 : keptFor(s, lost);
    if (m) return { say: m.how === 'hold' ? `Needs ${GRIPS[needs(pageOf(m.skill)!.id)!].needs}` : m.how === 'use' ? `He has an answer to the ${big} move` : `Learn an answer to the ${big} move`, name: SKILLS[m.skill].name, skill: m.skill, ...(m.how === 'hold' && { hold: true as const }) };
    if (set >= 0) return { say: 'He kept a set for this', name: FOES[lost].name, set };
  }
  // what he is holding is broken, and there is something he can do about it
  const make: Make = { what: 'mend', id: handOf(s) }; if (isBroken(s, make.id) && !s.making && canGet(s, make)) return { say: canMake(s, make) ? 'Broken. He can mend it now' : 'Broken. It can be mended', name: nameOf(make), make };
  return lost && !s.suppers?.length ? dinner(s) : on;
}
function dinner(s: State): Next {
  // the supper that goes with what he already carries
  const has = s.party[0].slots.flatMap((x, i) => (x && slotOpen(s, i) ? [x.skill] : [])), ids = SUPPER_IDS.filter((k) => canGet(s, { what: 'supper', id: k })), fit = (k: SupperId) => SUPPERS[k].suits.filter((x) => has.includes(x)).length;
  if (!ids.length) return null;
  const id = ids.reduce((a, k) => (fit(k) > fit(a) ? k : a)), make: Make = { what: 'supper', id };
  return { say: canMake(s, make) ? 'Eat before trying again' : `Try it on a full stomach`, name: nameOf(make), make };
}
/** How many changes of look he has grown into. */
export const looksOf = (s: State): Record<GearId, number> => { const n = lookOf(grown(s)); return { blade: n, sack: n, coat: n, lantern: n }; };

/** At a pot or a bench with nothing on it. */
const stuck = (s: State, job: JobId) => (job === 'cook' || job === 'tinker') && (!s.making || benchFor(s.making) !== job);
function workTurn(s: State, job: WorkId, ev: Event[]) {
  for (const f of s.party) { sooner(f, TICK); f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * 0.11 * TICK); }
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
  const bosses = 1 + +(rule(s, 'stir') && tapped >= 5), others = (s.suppers ?? []).filter((x) => x.id !== id);
  s.suppers = [...others.slice(rule(s, 'seconds') ? -1 : others.length), { id, bosses }]; s.grub = (s.grub ?? 0) + plain(s, 'seconds'); s.cooked = { ...s.cooked, [id]: (s.cooked?.[id] ?? 0) + 1 };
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
      sooner(f, TICK);
      f.hp = Math.min(maxHp(s), f.hp + maxHp(s) * (s.mode === 'down' ? 0.33 : 0.11) * TICK);
      f.casting = null; if (f.turned && s.mode === 'walk') shrink(s, f, ev);
      cool(f, TICK * haste(f, s));
    }
    s.timer -= TICK;
    if (s.timer <= 1e-6) {
      if (s.mode === 'down') { s.mode = 'walk'; s.timer = 2; ev.push({ t: 'walk' }); } else spawn(s, ev);
    }
    return ev;
  }
  const e = s.enemy!, me = s.party[0];
  if (agreed.lying(me)) return ev;
  s.full = Math.max(0, (s.full ?? 0) - TICK);
  if (s.grub && !s.full && me.hp < maxHp(s) / 2) { const amount = Math.round(maxHp(s) * (GRUB.heals + 0.01 * plain(s, 'lunch')) * (has(s, 'seconds') ? 2 : 1)); s.grub--; s.full = GRUB.every * (rule(s, 'lunch') ? 0.5 : 1); me.hp += amount; ev.push({ t: 'eat', amount }); }
  const was = s.form === 'hob' ? medal.held(s) : null;
  for (const f of s.party) if (e.hp > 0) fighterTurn(s, f, e, ev);
  if (e.hp > 0) foeTurn(s, e, ev);
  if (was) stoke(s, me, 'hob', medal.worked(was, s, ev)); else if (s.form) stoke(s, me, 'fomor', medal.stood(ev));
  if (e.hp <= 0) { win(s, e, ev); return ev; }
  if (s.party[0].hp <= 0 && (tricks.claimed(e) || !agreed.rise(s, ev) || !tricks.saved(s.party[0], e))) {
    const boss = s.bossRun; if (boss) { s.beatenBy = e.id; if (rule(s, 'hot')) digest(s); }
    s.party[0].hp = 0; s.party[0].casting = null; if (s.party[0].turned) shrink(s, s.party[0], ev);
    s.enemy = null; s.bossRun = false; s.mode = 'down'; s.timer = 3;
    // losing to a boss costs him nothing
    if (!boss) back(s);
    ev.push({ t: 'down', boss }); agreed.did(s, 'lean', ev);
  }
  return ev;
}

/* ---- Player commands: the only inputs, each one checkable by a server. ---- */

/** Bring a ready skill forward. It must be one of the four he carries; nothing is aimed or steered. */
export function tap(s: State, id: SkillId): boolean {
  const f = s.party[0];
  if (s.mode !== 'fight' || formOf(s) || (f.cds[id] ?? 0) > 0.5 || !f.slots.some((x, i) => x?.skill === id && slotOpen(s, i)) || (s.enemy && agreed.lacks(f, s.enemy, id))) return false;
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
  return true;
}

/* ---- The collection ---- */
/** What saves held before he had a collection: gear levels, the weapon in his hand, and what was on top of the sack. */
interface Old { gear?: unknown; ranks?: unknown; owned?: WeaponId[]; hand?: WeaponId; load?: unknown; fresh?: unknown }
/** Give him the collection in place of the old sack, and the cabinet in place of skills that came by themselves. Every weapon he had found is in it, mended unless it was broken, along with what the regions behind him would have given. */
function takeUp(s: State) {
  const old = s as State & Old, was = new Set<ItemId>(old.owned ?? ['cleaver']), broken = (s.broken ?? []).filter((k) => was.has(k));
  // from before there were weapons to find: whatever he has already done would have brought him some
  if (!old.owned) for (const id of WEAPON_IDS) if (earned(s, id)) was.add(id);
  for (const k of FROM_SACK) if (s.learnt?.includes(k)) was.add(k);
  const past = REGIONS.filter((r) => s.beaten?.[r.boss]).map((r) => r.id), more = ITEM_IDS.filter((k) => ITEMS[k].land && past.includes(ITEMS[k].land!) && !was.has(k));
  s.things = [...new Set<ItemId>([...FIRST_THINGS, ...was, ...more])]; s.broken = [...broken, ...more.filter((k) => ITEMS[k].place === 'hand')]; s.freshThings = [...more];
  const sack = s.things.filter((k) => ITEMS[k].place === 'sack'); s.kit = { ...firstKit(), hand: old.hand && was.has(old.hand) ? old.hand : 'cleaver', sack1: sack[0] ?? null, sack2: sack[1] ?? null };
  s.learnt = s.learnt?.filter((k) => !FROM_SACK.some((x) => x === k)); s.notes ??= 0;
  for (const k of ['gear', 'ranks', 'owned', 'hand', 'load', 'fresh'] as const) delete old[k];
  // Pocket Sand costs a point now. Whoever had it from his level still has it
  s.cards ??= []; if (s.level >= SKILLS.sand.unlock) { s.wanted = 'pocket-sand'; chase(s); s.wanted = null; }
  for (const f of s.party) {
    delete (f as { energy?: number }).energy; f.casting = null; f.queued = null; f.slots = f.slots.map((x) => (x && unlocked(s, x.skill) && suits(x.skill, handOf(s)) ? { skill: x.skill, rule: x.rule } : null));
    f.slots.forEach((x, i) => { const k = !x && slotOpen(s, i) && FIRST.find((q) => unlocked(s, q) && suits(q, handOf(s)) && !f.slots.some((y) => y?.skill === q)); if (k) f.slots[i] = { skill: k, rule: SKILLS[k].rules[0] }; });
    f.hp = Math.min(f.hp, maxHp(s));
  }
}
/** Put a thing on him, or take one off with null. Free, but in the middle of a fight its skill starts from a full rest. */
export function wear(s: State, spot: Spot, id: ItemId | null): boolean {
  if ((id ? !s.things.includes(id) || ITEMS[id].place !== placeOfSpot(spot) : spot === 'hand')) return false;
  const f = s.party[0], was = s.kit; if (was[spot] === id) return true;
  s.kit = putOn(was, spot, id); s.freshThings = s.freshThings?.filter((k) => k !== id);
  if (id && ITEMS[id].rest && s.mode === 'fight' && !SPOTS4.some((p) => was[p] === id)) f.rests = { ...f.rests, [id]: ITEMS[id].rest! };
  if (f.casting?.gift && !works(s, f.casting.gift)) f.casting = null;
  f.asked = null; if (spot === 'hand') f.coins = 0; return true;
}
/** Ask for the gear skill in a place next, whatever he was keeping it for. */
export function tapGift(s: State, spot: Spot): boolean { const id = giftIn(s, spot), f = s.party[0]; if (!id || s.mode !== 'fight' || formOf(s) || (f.rests?.[id] ?? 0) > 0.5) return false; f.asked = spot; return true; }
/** Keep a gear skill for bosses, or stop keeping it. */
export function keepFor(s: State, spot: Spot, on: boolean): boolean { s.keeps = { ...s.keeps }; if (on) s.keeps[spot] = true; else delete s.keeps[spot]; return true; }
/** Turn, now that the medal is full. */
export function tapForm(s: State): boolean { const f = s.party[0]; if (s.mode !== 'fight' || !s.form || formOf(s) || (f.fury ?? 0) < 100) return false; f.now = true; return true; }
/** Ask for one of the form's own moves next. */
export function tapMove(s: State, id: MoveId): boolean { const f = s.party[0], form = formOf(s); if (!form || !FORM_RULES[form].moves.includes(id) || (f.rested?.[id] ?? 0) > 0.5) return false; f.told = id; return true; }
/** The bench has mended a weapon. What that costs is the bench's business. */
export function mended(s: State, id: ItemId): boolean { if (!s.broken?.includes(id)) return false; s.deeds = { ...s.deeds, straw: (s.deeds?.straw ?? 0) + 1 }; s.broken = s.broken.filter((k) => k !== id); return true; }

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

/** Send him to a place to repeat one depth, or with none to push on. It takes him off whatever job he was at. Told to stay just where he is, he does not even look up. */
export function dive(s: State, id: RegionId, stay?: number): boolean {
  const was = `${s.place} ${s.mile}`; if (!order(s, id, stay)) return false; if (jobOf(s) === 'fight' && !s.bossRun && was === `${s.place} ${s.mile}`) return true;
  if (jobOf(s) === 'fight' || !setJob(s, 'fight')) { Object.assign(s, { job: 'fight', enemy: null, bossRun: false, mode: 'walk', timer: 2.4 }); Object.assign(s.party[0], { casting: null, queued: null }); }
  return true;
}

/** The finds have been looked at. */
export const seen = (s: State, id: ItemId) => { s.freshThings = s.freshThings?.filter((k) => k !== id); };

export function challenge(s: State): boolean {
  if (!s.bossReady || s.bossRun) return false;
  delete s.work; delete s.helped; delete s.under;
  Object.assign(s, { job: 'fight', bossRun: true, enemy: null, mode: 'walk', timer: 2.4 });
  return true;
}

export interface Away { seconds: number; gold: number; xp: number; kills: number; levels: number; depths: number; grub: number; scrap: number; /** Suppers cooked and alterations made. */ made: number; found: ItemId[]; /** Skills he picked up. */ learnt: string[]; notes: number; rare: FindId[]; kept: KeepId[] }

/** What the relic skills became, for saves made while there were relics. */
const RENAMED: Record<string, SkillId> = { jar: 'coals', skull: 'skulls', bell: 'sharpen', idol: 'bite', soul: 'rummage' };

/** From when a slot had fourteen levels, two of which mattered, and two rare things to get there. Notes spent between steps come back, and a rare thing is worth a few. */
function takeSteps(s: State) {
  const old = s as State & { places?: number[]; rares?: string[] }, cost = (n: number) => Math.round(12 * 1.32 ** (n - 1));
  if (old.places) {
    s.steps = old.places.map((n) => { const at = n >= 10 ? 10 : n >= 5 ? 5 : 1; for (let k = at; k < Math.min(14, n); k++) s.notes = (s.notes ?? 0) + cost(k); return at === 10 ? 3 : at === 5 ? 2 : 1; });
    s.notes = (s.notes ?? 0) + 20 * (old.rares?.length ?? 0); delete old.places; delete old.rares;
  }
  s.steps = Array.from({ length: 4 }, (_, i) => Math.max(1, Math.min(PLACE_TOP, s.steps?.[i] ?? 1)));
}
/** Bring an older save up to date: nothing earned is lost, and nothing it names has to still exist. */
export function settle(s: State & { relics?: string[]; bench?: unknown; blows?: unknown }) {
  // tricks were always-on bonuses. Whoever had them starts with a twist to pick on each skill in use instead.
  for (const f of s.party as (Fighter & { passives?: unknown; showoff?: number })[]) if (f.passives) { delete f.passives; delete f.showoff; s.used = Object.fromEntries(f.slots.flatMap((x) => (x ? [[RENAMED[x.skill] ?? x.skill, MARKS[TWIST_AT - 1]]] : []))); }
  const now = (k: string) => RENAMED[k] ?? k as SkillId;
  if (s.relics) { s.learnt = [...new Set([...(s.learnt ?? []), ...s.relics.map(now)])]; delete s.relics; }
  // from before foes taught anything: whatever the rooms already cleared would have given
  s.learnt ??= SKILL_IDS.filter((k) => SKILLS[k].from && metBy(s.mile).includes(SKILLS[k].from!)); chart(s);
  // from when four skills came with levels: whoever had them keeps them, and whatever his depths would have taught is his too
  if (!s.ladders) { s.learnt = [...new Set([...s.learnt, ...SKILL_IDS.filter((k) => SKILLS[k].was && s.level >= SKILLS[k].was!)])]; s.ladders = true; } { const quiet: Event[] = [], fresh = s.freshSkills; found(s, quiet); s.freshSkills = fresh; }
  for (const f of s.party) {
    f.slots = f.slots.map((x) => { if (!x) return x; const skill = now(x.skill), k = SKILLS[skill]; return k ? { skill, rule: k.rules.includes(x.rule) ? x.rule : k.rules[0] } : null; });
    f.cds = Object.fromEntries(Object.entries(f.cds).map(([k, v]) => [now(k), v]));
    if (f.casting && !SKILLS[f.casting.id]) f.casting = null;
    if (f.queued && !SKILLS[f.queued]) f.queued = null;
  }
  if (!s.kit) takeUp(s);
  // nothing on him that is not in the collection, and nothing in it that no longer exists
  s.things = [...new Set([...FIRST_THINGS, ...s.things.filter((k) => ITEMS[k])])]; s.broken = s.broken?.filter((k) => ITEMS[k] && k !== 'cleaver' && s.things.includes(k)); s.freshThings = s.freshThings?.filter((k) => ITEMS[k]);
  const ok = (p: Spot) => { const k = s.kit[p]; return !!k && !!ITEMS[k] && ITEMS[k].place === placeOfSpot(p) && s.things.includes(k); };
  s.kit = { hand: ok('hand') ? s.kit.hand : 'cleaver', wear: ok('wear') ? s.kit.wear : null, sack1: ok('sack1') ? s.kit.sack1 : null, sack2: ok('sack2') && s.kit.sack2 !== s.kit.sack1 ? s.kit.sack2 : null };
  for (const f of s.party) if (f.casting && ((f.casting.gift && !ITEMS[f.casting.gift]) || (f.casting.move && !MOVES[f.casting.move]))) f.casting = null;
  // Pass It On was a skill that sat in his four and did nothing when used. It is a habit now: whoever learnt it has it bought for him, with the point, and the drawer open if there is room
  if ((s.learnt as string[]).includes('pass')) { s.learnt = s.learnt.filter((k) => (k as string) !== 'pass'); delete (s.used as Record<string, number> | undefined)?.pass; delete (s.twists as Record<string, number> | undefined)?.pass; if (!s.cards?.includes('pass-it-on')) { s.cards = [...(s.cards ?? []), 'pass-it-on']; s.gifts = (s.gifts ?? 0) + 1; if (s.kept && s.kept.length < KEPT && !s.kept.includes('arson')) s.kept = [...s.kept, 'arson']; } }
  // a form used to be a card that cost a point. Whoever had one keeps it, and the point comes back
  s.forms = [...new Set([...(s.forms ?? []), ...(s.cards?.includes('hobgoblin') ? ['hob' as const] : []), ...(s.cards?.includes('fomorelin') ? ['fomor' as const] : [])])].filter((k) => FORM_RULES[k]);
  // points bought skills once. Whoever bought one keeps it, and has the point back as well
  s.learnt = [...new Set([...s.learnt, ...SKILL_IDS.filter((k) => SKILLS[k].card && s.cards?.includes(SKILLS[k].card!))])];
  // a card the cabinet no longer holds gives its point back
  s.cards = [...new Set(s.cards ?? [])].filter((k) => CARDS.has(k)); takeSteps(s);
  // two drawers kept open: a save from before starts with the two he has put most into
  s.kept = [...new Set(s.kept ?? firstKept(s.cards))].filter((f) => f in FILES).slice(0, KEPT);
  // and he is not still after something he has
  if (s.wanted && (!PAGE[s.wanted] || unlocked(s, PAGE[s.wanted].skill))) s.wanted = null;
  if (s.cards.length > s.level - 1 + (s.gifts ?? 0)) s.cards = [];
  grow(s, []); if (s.form && !s.forms!.includes(s.form)) s.form = null; if (!s.form) for (const f of s.party) { delete f.turned; delete f.fury; }
  for (const f of s.party) { f.slots = f.slots.map((x) => (x && unlocked(s, x.skill) ? x : null)); if (f.queued && !unlocked(s, f.queued)) f.queued = null; }
  if (s.job && !JOBS[s.job]) s.job = 'fight';
  // from when a supper lasted so many fights, and not until the next boss fell
  s.suppers = s.suppers?.filter((m) => SUPPERS[m.id]).map(({ id, bosses }) => ({ id, bosses: bosses ?? 1 })); if (!s.suppers?.length) delete s.suppers;
  // from when scrap bought gear ranks and was worth more the deeper he was: a fair heap of the new sort
  if (!s.jobKnots) { s.jobKnots = {}; s.scrap = Math.min(120, s.scrap ?? 0); delete s.bench; delete s.blows; }
  // from when every weapon took the same three changes, cooking was tinkering, and a job's tree taught him to fight
  // and from when upgrades belonged to one weapon: what he made is still his, and what was fitted goes on the rack
  const old = s as { altered?: Record<string, AlterId[]>; fitted?: number };
  if (s.crafted) s.crafted = s.crafted.filter((x) => ALTERS[x]);
  if (old.altered) for (const x of Object.values(old.altered).flat()) if (crafted(s, x) && rackOf(s, ALTERS[x].grip).length < RACK) fit(s, x);
  delete old.altered; delete old.fitted;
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
  s.alone = (s.alone ?? 0) + Math.max(0, seconds); const capped = Math.min(Math.max(0, seconds), OFFLINE_CAP_S), from = { level: s.level, deep: diveOf(s).deep, grub: s.grub ?? 0, scrap: s.scrap ?? 0, notes: s.notes ?? 0 };
  const away: Away = { seconds: capped, gold: 0, xp: 0, kills: 0, levels: 0, depths: 0, grub: 0, scrap: 0, made: 0, notes: 0, found: [], learnt: [], rare: [], kept: [] };
  for (let n = Math.floor(capped / TICK); n > 0; n--) for (const e of step(s)) if (e.t === 'made') away.made++; else if (e.t === 'rare') away.rare.push(e.id); else if (e.t === 'kept') away.kept.push(e.id); else if (e.t === 'thing') away.found.push(e.id); else if (e.t === 'learn') away.learnt.push(SKILLS[e.id].name); else if (e.t === 'level') away.learnt.push(...e.unlocked); else if (e.t === 'kill') { away.gold += e.gold; away.xp += e.xp; away.kills++; }
  away.levels = s.level - from.level; away.depths = diveOf(s).deep - from.deep; away.grub = (s.grub ?? 0) - from.grub; away.scrap = (s.scrap ?? 0) - from.scrap; away.notes = (s.notes ?? 0) - from.notes;
  return away;
}
