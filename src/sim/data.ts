/** Static game data. No DOM and no three.js in src/sim, so a server can run the same code. */

export type SkillId = 'bonk' | 'kindle' | 'guard' | 'gale' | 'snack' | 'sand' | 'frost' | 'frenzy'
  | 'skull' | 'jar' | 'bell' | 'anchor' | 'idol' | 'soul';
export type PassiveId = 'cinder' | 'fingers' | 'hide' | 'scrounger' | 'showoff';

/** When the Merchant may use a skill on his own. Rules plus order are the rotation. */
export type Rule = 'ready' | 'counter' | 'burning' | 'stagger' | 'hurt';
export const RULES: Record<Rule, string> = {
  ready: 'As soon as ready',
  counter: 'When the foe casts',
  burning: 'While the foe burns',
  stagger: 'While the foe staggers',
  hurt: 'Below half health',
};

export interface Skill {
  id: SkillId;
  name: string;
  /** Level at which he learns it. Relic skills are won from a foe instead. */
  unlock: number;
  relic?: { name: string; from: FoeId; said: string };
  /** Seconds. */
  cd: number;
  cast: number;
  power: 'blade' | 'lantern' | 'none';
  tag: 'Damage' | 'Burn' | 'Counter' | 'Heal' | 'Haste' | 'Slow' | 'Boost';
  rules: Rule[];
  text: string;
  /** What the Merchant has to say about it. Never carries a rule. */
  quip: string;
}

export const SKILLS: Record<SkillId, Skill> = {
  bonk: { id: 'bonk', name: 'Headbutt', unlock: 1, cd: 7, cast: 0.8, power: 'blade', tag: 'Damage', rules: ['ready', 'stagger'], text: 'A run-up and a forehead. Hits twice as hard on a staggered foe.', quip: 'Mine is thicker. We checked.' },
  kindle: { id: 'kindle', name: 'Lit Bottle', unlock: 1, cd: 9, cast: 0.4, power: 'lantern', tag: 'Burn', rules: ['ready', 'stagger'], text: 'Throws burning lamp oil. The foe burns for 6 seconds.', quip: 'Waste of a good bottle.' },
  guard: { id: 'guard', name: 'Pot Lid', unlock: 2, cd: 8, cast: 0, power: 'none', tag: 'Counter', rules: ['counter', 'ready'], text: 'Blocks for a moment. Block a red cast to stagger the foe.', quip: 'Dented by experts.' },
  gale: { id: 'gale', name: 'Patched Bellows', unlock: 3, cd: 10, cast: 0.4, power: 'lantern', tag: 'Damage', rules: ['burning', 'ready', 'stagger'], text: 'Pumps the flames. Bursts any burn into one big flare.', quip: 'Fire is shy. Encourage it.' },
  snack: { id: 'snack', name: 'Quick Stitches', unlock: 4, cd: 17, cast: 0.6, power: 'none', tag: 'Heal', rules: ['hurt', 'ready'], text: 'Heals a quarter of your health.', quip: 'Most of me is original.' },
  sand: { id: 'sand', name: 'Pocket Sand', unlock: 5, cd: 11, cast: 0, power: 'blade', tag: 'Counter', rules: ['counter', 'ready'], text: 'Breaks a violet cast and staggers the foe.', quip: 'Locally sourced.' },
  frost: { id: 'frost', name: 'Jaw Trap', unlock: 7, cd: 14, cast: 0.6, power: 'lantern', tag: 'Slow', rules: ['ready', 'counter', 'stagger'], text: 'Throws a trap that slows everything the foe does by 40% for 5 seconds.', quip: 'Came with a foot. Kept the foot.' },
  frenzy: { id: 'frenzy', name: 'Tantrum', unlock: 9, cd: 22, cast: 0.3, power: 'none', tag: 'Haste', rules: ['ready', 'stagger', 'burning'], text: 'Swing, cast and recover 40% faster for 6 seconds.', quip: 'Unbecoming, they said. Then they ran.' },

  // Relics: bigger skills, taken from whoever was holding them.
  jar: { id: 'jar', name: 'Firebrand', unlock: 0, relic: { name: 'Ember Jar', from: 'cutpurse', said: 'Still warm. Mine.' }, cd: 17, cast: 0.7, power: 'lantern', tag: 'Burn', rules: ['ready', 'stagger'], text: 'A heavy blast. The foe burns hot for 6 seconds.', quip: 'Warm enough to cook on. Once.' },
  skull: { id: 'skull', name: 'Bone Rush', unlock: 0, relic: { name: 'Lich Skull', from: 'knucklebone', said: 'A king. Was.' }, cd: 15, cast: 0.6, power: 'blade', tag: 'Damage', rules: ['ready', 'stagger'], text: 'Three skeletons run in and strike.', quip: 'Previous owner unlikely to contest ownership.' },
  bell: { id: 'bell', name: 'Death Knell', unlock: 0, relic: { name: 'Coffin Bell', from: 'watchman', said: 'Sounds expensive.' }, cd: 18, cast: 0.6, power: 'lantern', tag: 'Boost', rules: ['ready', 'hurt', 'counter'], text: 'Doubles your next damaging skill, heals a little, and cuts the foe’s next hit by 60%.', quip: 'You ring it after someone dies. Seems inefficient.' },
  idol: { id: 'idol', name: 'Blood Tithe', unlock: 0, relic: { name: 'Leeching Idol', from: 'leechling', said: 'A donation. I have the receipt.' }, cd: 16, cast: 0.5, power: 'lantern', tag: 'Heal', rules: ['ready', 'hurt', 'stagger'], text: 'Tears health out of the foe and keeps half of it.', quip: 'It takes ten percent. Of everything.' },
  anchor: { id: 'anchor', name: 'Undertow', unlock: 0, relic: { name: 'Rusted Anchor', from: 'crab', said: 'Heavy. Good.' }, cd: 17, cast: 0.8, power: 'blade', tag: 'Damage', rules: ['ready', 'stagger'], text: 'A crushing hit that ignores shells. Pushes the foe’s next big move back 4 seconds.', quip: 'A very short leash for a very dead sailor.' },
  soul: { id: 'soul', name: 'Soulwake', unlock: 0, relic: { name: 'Ferryman’s Lantern', from: 'ferryman', said: 'He won’t need the light.' }, cd: 20, cast: 0.3, power: 'lantern', tag: 'Boost', rules: ['ready', 'burning', 'stagger'], text: 'Your next two damaging skills hit 60% harder.', quip: 'One fare. Two passengers. Perfectly legal.' },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** The core skill has no cooldown. It fires whenever its energy is full. */
export const CORE = { name: 'Paid in Full', cast: 0.5, energy: 100, text: 'When the lantern is full, something enormous leaves the sack. Swings and blocks fill it faster.', quip: 'It was getting heavy.' };

export const PASSIVES: Record<PassiveId, { name: string; unlock: number; text: string; quip: string }> = {
  cinder: { name: 'Cinder Teeth', unlock: 3, text: 'Burning foes take 15% more damage.', quip: 'They were like that when I found them.' },
  hide: { name: 'Thick Hide', unlock: 3, text: 'Take 12% less damage.', quip: 'Mostly scar. Some biscuit.' },
  scrounger: { name: 'Scrounger', unlock: 4, text: 'Find 30% more gold.', quip: 'The dead are poor savers.' },
  fingers: { name: 'Quick Fingers', unlock: 6, text: '12% haste, always.', quip: 'Never proven.' },
  showoff: { name: 'Show-off', unlock: 8, text: 'Paid in Full adds 25% damage for 5 seconds.', quip: 'Someone ought to be watching.' },
};
export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];

/** Levels at which each rotation slot and passive slot opens. */
export const SLOT_LEVELS = [1, 1, 2, 5];
export const PASSIVE_LEVELS = [3, 8];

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
  blade: { name: 'Notched Cleaver', text: 'Swings, Headbutt and Pocket Sand', quip: 'One previous owner. Briefly.' },
  coat: { name: 'Patchwork Coat', text: 'Health', quip: 'Nine coats, in a sense.' },
  lantern: { name: 'Borrowed Lantern', text: 'Bottle, bellows, trap and Paid in Full', quip: 'Borrowed. The owner has stopped asking.' },
};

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
