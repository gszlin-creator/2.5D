/** Static game data. No DOM and no three.js in src/sim, so a server can run the same code. */

export type SkillId = 'bonk' | 'kindle' | 'guard' | 'gale' | 'snack' | 'sand' | 'frost' | 'frenzy';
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
  unlock: number;
  /** Seconds. */
  cd: number;
  cast: number;
  power: 'blade' | 'lantern' | 'none';
  tag: 'Damage' | 'Burn' | 'Counter' | 'Heal' | 'Haste' | 'Slow';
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
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** The core skill has no cooldown. It fires whenever its energy is full. */
export const CORE = { name: 'Paid in Full', cast: 0.5, energy: 100, text: 'When the lantern is full, something enormous leaves the sack. Swings and blocks fill it faster.', quip: 'It was getting heavy.' };

export const PASSIVES: Record<PassiveId, { name: string; unlock: number; text: string; quip: string }> = {
  cinder: { name: 'Cinder Teeth', unlock: 3, text: 'Burning foes take 15% more damage.', quip: 'They were like that when I found them.' },
  hide: { name: 'Thick Hide', unlock: 3, text: 'Take 12% less damage.', quip: 'Mostly scar. Some biscuit.' },
  scrounger: { name: 'Scrounger', unlock: 4, text: 'Find 30% more gold.', quip: 'The dead are poor savers.' },
  fingers: { name: 'Quick Fingers', unlock: 6, text: '12% haste, always.', quip: 'Never proven.' },
  showoff: { name: 'Show-off', unlock: 8, text: 'Lampburst adds 25% damage for 5 seconds.', quip: 'Someone ought to be watching.' },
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

export type FoeId = 'mossling' | 'hog' | 'cairn' | 'wisp' | 'crow' | 'cap' | 'toad' | 'moth';

/** heavy: one huge blow, block it. channel: hurts and heals until broken, interrupt it. */
export interface Cast { name: string; kind: 'heavy' | 'channel'; time: number; first: number; every: number; mult: number }
export interface Foe {
  id: FoeId; name: string; hp: number; dmg: number; swing: number; reward: number; casts: Cast[]; boss?: boolean;
}

export const FOES: Record<FoeId, Foe> = {
  mossling: { id: 'mossling', name: 'Tithe Rat', hp: 1, dmg: 1, swing: 1.8, reward: 1, casts: [] },
  wisp: { id: 'wisp', name: 'Lamp Usher', hp: 0.8, dmg: 0.6, swing: 1.1, reward: 1, casts: [] },
  hog: { id: 'hog', name: 'Graveback', hp: 1.3, dmg: 1, swing: 2, reward: 1.3, casts: [{ name: 'Pounce', kind: 'heavy', time: 1.4, first: 3, every: 8, mult: 2.4 }] },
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
  lantern: { name: 'Borrowed Lantern', text: 'Bottle, bellows, trap and Lampburst', quip: 'Borrowed. The owner has stopped asking.' },
};

export const xpFor = (level: number) => Math.round(26 * 1.3 ** (level - 1));
export const gearCost = (rank: number) => Math.round(18 * 1.34 ** rank);
export const isBossMile = (mile: number) => mile % BOSS_EVERY === 0;
export const bossFor = (mile: number): FoeId => ((mile / BOSS_EVERY) % 2 === 1 ? 'toad' : 'moth');

/** The Merchant's notes on a foe: a first impression, and a correction once he has beaten one. */
export const NOTES: Record<FoeId, [string, string]> = {
  mossling: ['A rat with a satchel. Going places.', 'The satchel was full of other rats’ debts.'],
  wisp: ['Offers to show me to my seat.', 'It was a coffin. Good legroom.'],
  hog: ['Wears a headstone. Not its own.', 'The dates were wrong. I corrected them.'],
  cairn: ['Slow. Reliable. Full.', 'Two vacancies. I took a card.'],
  crow: ['Brought its own rope.', 'It knew my name. I did not ask how.'],
  cap: ['Dead nine years. Still in arrears.', 'I signed for him. Different name.'],
  toad: ['A toad with a till.', 'Exact change only. I left a tooth.'],
  moth: ['Eats lamps. I have a lamp.', 'It only wanted to be warm.'],
};
export const DOWN_NOTES = ['Lying down. Tactically.', 'The ground and I have reached terms.', 'Resting my face.'];

/** The road never comes up for air. New regions go deeper or sideways: add one here and its look in src/render/regions.ts. */
export type RegionId = 'ossuary' | 'undercroft' | 'pit' | 'rootvault';
export const REGIONS: { id: RegionId; name: string; quip: string }[] = [
  { id: 'ossuary', name: 'The Ossuary Road', quip: 'Quiet neighbours. Good bones.' },
  { id: 'undercroft', name: 'The Drowned Undercroft', quip: 'Damp stock. Reduced to clear.' },
  { id: 'pit', name: 'Penny Pit', quip: 'Everything here was dug up. Including lunch.' },
  { id: 'rootvault', name: 'Rootvault', quip: 'Something is growing. Possibly fond of me.' },
];
/** Five miles each, with a boss at the end; after the last it starts again, further down. */
export const regionAt = (mile: number) => REGIONS[Math.floor((mile - 1) / BOSS_EVERY) % REGIONS.length];

/** Said on reaching a mile. Places and people are Underdeep's. That this road leads to Gloomreach is a proposal, so it is said only here. */
export const ROAD_NOTES: Record<number, string> = {
  2: 'Gloomreach, that way. The sign wants a penny.',
  3: 'The dead here still work. Admirable. Suspicious.',
  4: 'Someone has turned the lamps down. Saving oil.',
  5: 'Toll ahead. I have a button.',
  7: 'Smells of Tallow Quay. Or of me.',
  8: 'An old debt floated past, going the other way.',
  9: 'The lamps stop here. Mine does not.',
  10: 'Something ahead is putting out the lights.',
  12: 'Nell Wick is cooking somewhere. I walk faster.',
  14: 'A shift bell. Nobody alive went in.',
  17: 'The roots move when I hum.',
};
