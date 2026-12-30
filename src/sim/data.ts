/** Static game data. No DOM and no three.js in src/sim, so a server can run the same code. */

export type SkillId = 'bonk' | 'kindle' | 'guard' | 'gale' | 'snack' | 'sand' | 'frost' | 'frenzy'
  | 'coals' | 'skulls' | 'sharpen' | 'bite' | 'anchor' | 'rummage';

/** When the Merchant may use a skill on his own. Every skill rests on its own clock. */
export type Rule = 'ready' | 'counter' | 'burning' | 'stagger' | 'trapped' | 'hurt';
export const RULES: Record<Rule, string> = {
  ready: 'As soon as ready',
  counter: 'When the foe casts',
  burning: 'While the foe burns',
  stagger: 'While the foe staggers',
  trapped: 'While the foe is trapped',
  hurt: 'Below half health',
};

export interface Skill {
  id: SkillId;
  name: string;
  /** Level at which he learns it, or the foe that teaches it by losing, and what he says about that. */
  unlock: number;
  from?: FoeId;
  said?: string;
  /** Seconds. */
  cd: number;
  cast: number;
  power: 'blade' | 'lantern' | 'none';
  /** Everything he does is one of these. */
  kind: 'Brawling' | 'Tinkering' | 'Throwing';
  rules: Rule[];
  text: string;
  /** What the Merchant has to say about it. Never carries a rule. */
  quip: string;
}

export const SKILLS: Record<SkillId, Skill> = {
  bonk: { id: 'bonk', name: 'Headbutt', unlock: 1, cd: 7, cast: 0.8, power: 'blade', kind: 'Brawling', rules: ['ready', 'stagger'], text: 'A run-up and a forehead. Hits twice as hard on a staggered foe.', quip: 'Mine is thicker. We checked.' },
  kindle: { id: 'kindle', name: 'Lit Bottle', unlock: 1, cd: 9, cast: 0.4, power: 'lantern', kind: 'Throwing', rules: ['ready', 'stagger'], text: 'Throws burning lamp oil. The foe burns for 6 seconds.', quip: 'Waste of a good bottle.' },
  guard: { id: 'guard', name: 'Pot Lid', unlock: 2, cd: 8, cast: 0, power: 'none', kind: 'Brawling', rules: ['counter', 'ready'], text: 'Blocks for a moment. Block a red cast to stagger the foe.', quip: 'Dented by experts.' },
  gale: { id: 'gale', name: 'Patched Bellows', unlock: 3, cd: 10, cast: 0.4, power: 'lantern', kind: 'Tinkering', rules: ['burning', 'ready', 'stagger'], text: 'Pumps the flames. Bursts any burn into one big flare.', quip: 'Fire is shy. Encourage it.' },
  snack: { id: 'snack', name: 'Quick Stitches', unlock: 4, cd: 17, cast: 0.6, power: 'none', kind: 'Tinkering', rules: ['hurt', 'ready'], text: 'Heals a fifth of your health.', quip: 'Most of me is original.' },
  sand: { id: 'sand', name: 'Pocket Sand', unlock: 5, cd: 11, cast: 0, power: 'blade', kind: 'Throwing', rules: ['counter', 'ready'], text: 'Breaks a violet cast and staggers the foe. Its next hit does 60% less.', quip: 'Locally sourced.' },
  frost: { id: 'frost', name: 'Jaw Trap', unlock: 7, cd: 14, cast: 0.6, power: 'lantern', kind: 'Throwing', rules: ['ready', 'counter', 'stagger'], text: 'Traps the foe for 5 seconds. Everything it does is 40% slower.', quip: 'Came with a foot. Kept the foot.' },
  frenzy: { id: 'frenzy', name: 'Tantrum', unlock: 9, cd: 22, cast: 0.3, power: 'none', kind: 'Brawling', rules: ['ready', 'stagger', 'burning'], text: 'Swing, cast and recover 40% faster for 6 seconds.', quip: 'Unbecoming, they said. Then they ran.' },

  // Learnt by beating a foe. Each one is there for what it does to the others, never as a bigger version of them.
  coals: { id: 'coals', name: 'Hot Coals', unlock: 0, from: 'cutpurse', said: 'It had a jar of these. Had.', cd: 13, cast: 0.5, power: 'lantern', kind: 'Throwing', rules: ['burning', 'ready', 'stagger'], text: 'Doubles a burn that is already going and starts its time again. Does little on its own.', quip: 'Best served on something already on fire.' },
  skulls: { id: 'skulls', name: 'Skull Toss', unlock: 0, from: 'knucklebone', said: 'He had spares.', cd: 11, cast: 0.6, power: 'blade', kind: 'Throwing', rules: ['trapped', 'ready', 'stagger'], text: 'Throws three skulls. Hits twice as hard on a trapped foe.', quip: 'Previous owners unlikely to contest it.' },
  sharpen: { id: 'sharpen', name: 'Sharpen', unlock: 0, from: 'watchman', said: 'Kept his whetstone. He kept the grudge.', cd: 15, cast: 0.7, power: 'none', kind: 'Tinkering', rules: ['ready', 'stagger', 'burning', 'trapped'], text: 'The next skill that does damage hits twice as hard.', quip: 'I also do headbutts.' },
  bite: { id: 'bite', name: 'Bite', unlock: 0, from: 'leechling', said: 'Learnt from a professional.', cd: 12, cast: 0.4, power: 'blade', kind: 'Brawling', rules: ['ready', 'burning', 'hurt', 'stagger'], text: 'Heals half the damage it does. Heals twice as much from a burning foe.', quip: 'Better cooked.' },
  anchor: { id: 'anchor', name: 'Throw Anchor', unlock: 0, from: 'crab', said: 'Heavy. Good.', cd: 17, cast: 0.8, power: 'blade', kind: 'Throwing', rules: ['ready', 'stagger'], text: 'Goes straight through shells and holds back the foe’s next big move by 4 seconds.', quip: 'The boat was not using it.' },
  rummage: { id: 'rummage', name: 'Rummage', unlock: 0, from: 'ferryman', said: 'He wanted a coin. I found everything else.', cd: 21, cast: 0.8, power: 'none', kind: 'Tinkering', rules: ['ready', 'stagger', 'hurt'], text: 'Turns out the sack. Your other skills are ready 6 seconds sooner.', quip: 'It is all in there. That is the problem.' },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** The core skill has no cooldown. It fires whenever its energy is full. */
export const CORE = { name: 'Paid in Full', cast: 0.5, energy: 100, text: 'When the lantern is full, something enormous leaves the sack. Swings and blocks fill it faster.', quip: 'It was getting heavy.' };

/** Use it and it gets better. Uses needed for each tally mark: the first takes minutes, the last takes weeks. */
export const MARKS = [20, 45, 100, 220, 480, 1000, 2200, 4800, 10500, 23000];
export const markOf = (uses: number) => MARKS.filter((m) => uses >= m).length;
/** Every mark takes this share off a skill's rest. */
export const MARK_REST = 0.02;
/** The mark at which a skill offers its two twists. Only one works at a time, and changing it is free. */
export const TWIST_AT = 3;

/** Each twist changes what a skill does for the others. Plain bigger numbers do not belong here. */
export const TWISTS: Record<SkillId, [{ name: string; text: string }, { name: string; text: string }]> = {
  bonk: [{ name: 'Second Opinion', text: 'After hitting a staggered foe, it is ready again in 2 seconds.' }, { name: 'Ringing Ears', text: 'The foe’s next hit does 60% less.' }],
  kindle: [{ name: 'Good Oil', text: 'Burns for 10 seconds, not 6.' }, { name: 'Cooped Up', text: 'Burns twice as hot on a trapped foe.' }],
  guard: [{ name: 'Spiked Lid', text: 'Whatever it blocks gets hurt.' }, { name: 'Quick Wrists', text: 'A block takes 3 seconds off your other skills’ rest.' }],
  gale: [{ name: 'Slow Pump', text: 'The flare is a third smaller, but the fire keeps burning.' }, { name: 'Backdraught', text: 'A flare fills a quarter of the lantern.' }],
  snack: [{ name: 'Double Thread', text: 'Heals half as much again below half health.' }, { name: 'Padding', text: 'The foe’s next hit does 60% less.' }],
  sand: [{ name: 'Coarse Grit', text: 'Softens three hits, not one.' }, { name: 'Glitter', text: 'Breaking a cast fills half the lantern.' }],
  frost: [{ name: 'Strong Spring', text: 'Holds for 8 seconds, not 5.' }, { name: 'Ball and Chain', text: 'Holds back the next big move by 2 seconds.' }],
  frenzy: [{ name: 'Long Grudge', text: 'Lasts 9 seconds, not 6.' }, { name: 'Flailing', text: 'Swings hit 60% harder while it lasts.' }],
  coals: [{ name: 'Firelighter', text: 'Starts a burn if there is none to double.' }, { name: 'Hot Handles', text: 'Takes 5 seconds off the rest of Patched Bellows and Bite.' }],
  skulls: [{ name: 'Loose Jaws', text: 'Also hits twice as hard on a staggered foe.' }, { name: 'Good Grip', text: 'Keeps a trapped foe trapped for 3 more seconds.' }],
  sharpen: [{ name: 'Both Edges', text: 'Covers two damaging skills, each hitting 70% harder.' }, { name: 'And the Cleaver', text: 'Your next four swings hit twice as hard too.' }],
  bite: [{ name: 'Tenderised', text: 'A staggered foe counts as cooked.' }, { name: 'Lamp Oil Finish', text: 'Used above 90% health, it fills a third of the lantern.' }],
  anchor: [{ name: 'Snagged', text: 'Also traps the foe for 4 seconds.' }, { name: 'Long Chain', text: 'Holds back the next big move by 7 seconds, not 4.' }],
  rummage: [{ name: 'Found It', text: 'The skill with the longest left to rest is ready at once.' }, { name: 'Spare Whetstone', text: 'The next skill that does damage hits twice as hard.' }],
};

/** Who goes first when several are ready at the same moment: counters, healing, set-ups, then whatever pays them off.
    He knows this himself. In simulated fights the order almost never changed who won, so the player is not asked. */
export const FIRST: SkillId[] = ['guard', 'sand', 'snack', 'frost', 'kindle', 'coals', 'frenzy', 'sharpen', 'gale', 'skulls', 'bonk', 'anchor', 'bite', 'rummage'];

/** Levels at which each skill slot opens. */
export const SLOT_LEVELS = [1, 1, 2, 5];

export const TICK = 0.1;
export const RAGE_AFTER = 50;
export const KILLS_PER_MILE = 5;
export const BOSS_EVERY = 5;
export const OFFLINE_CAP_S = 8 * 60 * 60;

export type FoeId = 'cutpurse' | 'spindle' | 'phial' | 'knucklebone' | 'watchman' | 'leechling' | 'hound' | 'crab' | 'wisp' | 'ferryman'
  | 'cairn' | 'crow' | 'cap' | 'toad' | 'moth';

/** heavy: one huge blow, block it. channel: hurts and heals until broken, interrupt it. */
export interface Cast { name: string; kind: 'heavy' | 'channel'; time: number; first: number; every: number; mult: number }
export interface Foe {
  id: FoeId; name: string; hp: number; dmg: number; swing: number; reward: number; casts: Cast[]; boss?: boolean;
  /** Share of each hit it drinks back. */
  drink?: number;
  /** Each hit in a row lands this much harder, up to three in. */
  ramp?: number;
  /** Damage it takes from blade skills and swings, and from the lantern. */
  shell?: [number, number];
  /** Share of health the Merchant gets back for beating it. */
  mend?: number;
}

export const FOES: Record<FoeId, Foe> = {
  // The Tithe Chapel
  cutpurse: { id: 'cutpurse', name: 'Cutpurse', hp: 1, dmg: 1, swing: 1.8, reward: 1, casts: [] },
  spindle: { id: 'spindle', name: 'Spindle', hp: 1.3, dmg: 1, swing: 2, reward: 1.3, casts: [{ name: 'Pounce', kind: 'heavy', time: 1.4, first: 3, every: 8, mult: 2.4 }] },
  phial: { id: 'phial', name: 'Phial', hp: 1.5, dmg: 0.9, swing: 2.2, reward: 1.3, casts: [], mend: 0.25 },
  knucklebone: { id: 'knucklebone', name: 'Knucklebone', hp: 1.9, dmg: 1.1, swing: 2.4, reward: 1.7, casts: [{ name: 'Charge', kind: 'heavy', time: 1.6, first: 4, every: 8, mult: 2.6 }] },
  watchman: { id: 'watchman', name: 'The Watchman', hp: 12, dmg: 1.25, swing: 2.2, reward: 14, boss: true, casts: [
    { name: 'Cleave', kind: 'heavy', time: 1.8, first: 5, every: 9.5, mult: 5 }] },
  // The Drowned Undercroft
  leechling: { id: 'leechling', name: 'Leechling', hp: 1.1, dmg: 0.9, swing: 1.4, reward: 1.2, casts: [], drink: 0.5 },
  hound: { id: 'hound', name: 'Drowned Hound', hp: 1.2, dmg: 0.6, swing: 1.1, reward: 1.3, casts: [], ramp: 0.35 },
  crab: { id: 'crab', name: 'Mire Crab', hp: 1.4, dmg: 1, swing: 2.4, reward: 1.7, casts: [{ name: 'Pincer', kind: 'heavy', time: 1.5, first: 4, every: 9, mult: 2.4 }], shell: [0.55, 1.3] },
  wisp: { id: 'wisp', name: 'Lantern Wisp', hp: 1.1, dmg: 0.7, swing: 1.3, reward: 1.4, casts: [{ name: 'Flare', kind: 'channel', time: 2.2, first: 4, every: 10, mult: 2.2 }] },
  ferryman: { id: 'ferryman', name: 'The Ferryman', hp: 13, dmg: 1.1, swing: 1.8, reward: 16, boss: true, casts: [
    { name: 'Take the Fare', kind: 'channel', time: 4, first: 5, every: 12.5, mult: 6 },
    { name: 'Oar', kind: 'heavy', time: 1.8, first: 12, every: 19, mult: 3.4 }] },
  // Penny Pit and Rootvault
  cairn: { id: 'cairn', name: 'Cemetery Tortoise', hp: 1.9, dmg: 1.1, swing: 2.4, reward: 1.7, casts: [{ name: 'Subsidence', kind: 'heavy', time: 1.6, first: 4, every: 8, mult: 2.6 }] },
  crow: { id: 'crow', name: 'Gibbet Crow', hp: 1, dmg: 0.8, swing: 1.3, reward: 1.2, casts: [{ name: 'Eye Peck', kind: 'heavy', time: 1.2, first: 4, every: 9, mult: 2.4 }] },
  cap: { id: 'cap', name: 'Bone Bailiff', hp: 1.5, dmg: 1, swing: 2.1, reward: 1.5, casts: [{ name: 'Read the Charges', kind: 'channel', time: 2.5, first: 4, every: 10, mult: 2.4 }] },
  toad: { id: 'toad', name: 'The Toll Toad', hp: 12, dmg: 1.25, swing: 2.2, reward: 14, boss: true, casts: [
    { name: 'Collect the Toll', kind: 'heavy', time: 1.8, first: 5, every: 9.5, mult: 5 }] },
  moth: { id: 'moth', name: 'The Lamplighter Moth', hp: 13, dmg: 1.1, swing: 1.8, reward: 16, boss: true, casts: [
    { name: 'Drink the Light', kind: 'channel', time: 4, first: 5, every: 12.5, mult: 6 },
    { name: 'Wingfall', kind: 'heavy', time: 1.8, first: 12, every: 19, mult: 3.4 }] },
};

export type GearId = 'blade' | 'coat' | 'lantern';
export const GEAR: Record<GearId, { name: string; text: string; quip: string }> = {
  blade: { name: 'Notched Cleaver', text: 'Swings, headbutts, bites and heavy things thrown', quip: 'One previous owner. Briefly.' },
  coat: { name: 'Patchwork Coat', text: '', quip: 'Nine coats, in a sense.' },
  lantern: { name: 'Borrowed Lantern', text: 'Fire, traps and Paid in Full', quip: 'Borrowed. The owner has stopped asking.' },
};

/** One thing at a time. Fighting is the main one; the other three each make him better at it. */
export type JobId = 'fight' | 'forage' | 'dig' | 'tinker';
export type WorkId = Exclude<JobId, 'fight'>;
export const JOBS_LEVEL = 3;
/** time: seconds from one haul, or one blow of the hammer, to the next. */
export const JOBS: Record<JobId, { name: string; place: string; doing: string; time: number; text: string; quip: string }> = {
  fight: { name: 'Fight', place: '', doing: 'Fighting', time: 0, text: 'Gold, levels and new skills.', quip: 'They started it. Broadly.' },
  forage: { name: 'Forage', place: 'Tallow Quay', doing: 'Fishing', time: 6, text: 'Grub, eaten when a fight goes badly.', quip: 'Gone fishing. Keep my place.' },
  dig: { name: 'Dig', place: 'Penny Pit', doing: 'Digging', time: 4, text: 'Scrap, for making gear better.', quip: 'Finders, keepers. Diggers, owners.' },
  tinker: { name: 'Tinker', place: 'Inside the sack', doing: 'Tinkering', time: 2, text: 'Turns scrap into better gear.', quip: 'It is not broken. It is waiting.' },
};
export const WORK_IDS: WorkId[] = ['forage', 'dig', 'tinker'];
/** Every tally mark on a job makes it this much quicker. */
export const JOB_PACE = 0.05;
/** Eaten below half health in a fight, one at a time. */
export const GRUB = { heals: 0.08, every: 12 };
/** Improving a piece takes this many blows, and this much scrap with each. */
export const blowsFor = (rank: number) => 10 + 2 * rank;
export const scrapPer = (rank: number) => Math.max(1, Math.round((gearCost(rank) * 0.6) / blowsFor(rank)));

export const xpFor = (level: number) => Math.round(26 * 1.3 ** (level - 1));
export const gearCost = (rank: number) => Math.round(18 * 1.34 ** rank);
export const isBossMile = (mile: number) => mile % BOSS_EVERY === 0;

/** The Merchant's notes on a foe: a first impression, and a correction once he has beaten one. */
export const NOTES: Record<FoeId, [string, string]> = {
  cutpurse: ['Mindless vermin.', 'Picked my pocket. I respect the ambition.'],
  spindle: ['Eight legs. Eight boots.', 'Eight legs. One fang worth keeping.'],
  phial: ['A perfectly good drink.', 'Dissolved my spoon. Price by the barrel.'],
  knucklebone: ['Too fat to run.', 'Runs downhill. I was downhill.'],
  watchman: ['No pulse. Off duty.', 'Still collecting tithes. Admirable contract.'],
  leechling: ['A small withdrawal.', 'Charges interest in blood.'],
  hound: ['Good dog.', 'Has a second opinion. And a third.'],
  crab: ['A portable cemetery.', 'Paid my respects. It kept the change.'],
  wisp: ['Free light.', 'Knows my routine. Unsettling.'],
  ferryman: ['Perhaps he takes credit.', 'Apparently he takes souls.'],
  cairn: ['Slow. Reliable. Full.', 'Two vacancies. I took a card.'],
  crow: ['Brought its own rope.', 'It knew my name. I did not ask how.'],
  cap: ['Dead nine years. Still in arrears.', 'I signed for him. Different name.'],
  toad: ['A toad with a till.', 'Exact change only. I left a tooth.'],
  moth: ['Eats lamps. I have a lamp.', 'It only wanted to be warm.'],
};
export const DOWN_NOTES = ['Lying down. Tactically.', 'The ground and I have reached terms.', 'Resting my face.'];

/** It never comes up for air. New regions go deeper or sideways: add one here and its look in src/render/regions.ts.
    `foes` arrive one new face per room, in this order; `boss` waits in the last. */
export type RegionId = 'chapel' | 'undercroft' | 'pit' | 'rootvault';
export interface Region { id: RegionId; name: string; quip: string; foes: FoeId[]; boss: FoeId }
export const REGIONS: Region[] = [
  { id: 'chapel', name: 'Tithe Chapel', quip: 'Quiet neighbours. Good bones.', foes: ['cutpurse', 'spindle', 'phial', 'knucklebone'], boss: 'watchman' },
  { id: 'undercroft', name: 'Drowned Undercroft', quip: 'The Vestry Key fits. Another lock, then.', foes: ['leechling', 'hound', 'crab', 'wisp'], boss: 'ferryman' },
  { id: 'pit', name: 'Penny Pit', quip: 'I hear money in the walls.', foes: ['knucklebone', 'crow', 'cap', 'spindle'], boss: 'toad' },
  { id: 'rootvault', name: 'Rootvault', quip: 'Free lunch. Possibly poisonous.', foes: ['phial', 'cairn', 'crow', 'wisp'], boss: 'moth' },
];
/** Rooms are counted from the first, five to a region; after the last region it starts again, a floor further down. */
export const regionAt = (mile: number) => REGIONS[Math.floor((mile - 1) / BOSS_EVERY) % REGIONS.length];
export const roomOf = (mile: number) => ((mile - 1) % BOSS_EVERY) + 1;
export const floorOf = (mile: number) => Math.floor((mile - 1) / (BOSS_EVERY * REGIONS.length)) + 1;
/** Short enough for the top of a phone: from the second floor on, the floor replaces the place's first word. */
export const placeName = (mile: number) => { const n = regionAt(mile).name, f = floorOf(mile), r = `\u00a0${roomOf(mile)}`; return f > 1 ? `Floor\u00a0${f}, ${n.split(' ').pop()}${r}` : n + r; };
export const bossFor = (mile: number): FoeId => regionAt(mile).boss;

/** Said on reaching a room, counted from the first. */
export const ROOM_NOTES: Record<number, string> = {
  2: 'The shelves are full of skulls. Alphabetical.',
  3: 'Names and debts in gold leaf. Half are crossed out.',
  4: 'Someone has turned the lamps down. Saving oil.',
  5: 'Someone is counting. Someone with no lungs.',
  7: 'An old debt floated past, going the other way.',
  8: 'Something underwater answers to a whistle.',
  9: 'The lamps stop here. Mine does not.',
  10: 'A boat, a bell, and a queue of nobody.',
  12: 'A shift bell. Nobody alive went in.',
  14: 'They are digging for pennies. By hand.',
  17: 'The roots move when I hum.',
  19: 'Big face in the wall. Asleep, I hope.',
};
