import type { JobId, FoeId, RegionId, SkillId, WeaponId } from './data';

/* Everything he can wear or pack. It is a collection: one of each, no levels, nothing to sell.
   Each thing gives him exactly one skill or one effect, only while it is on him, and none of them changes a learnt skill. */

export type Place = 'hand' | 'wear' | 'sack';
/** The four places, and so the four gear skills. */
export type Spot = 'hand' | 'wear' | 'sack1' | 'sack2';
export const SPOTS4: Spot[] = ['hand', 'wear', 'sack1', 'sack2'];
export const placeOfSpot = (s: Spot): Place => (s === 'hand' || s === 'wear' ? s : 'sack');
/** What kind of weapon it is. This decides which trees he can use. */
export type Grip = 'one' | 'two' | 'fist';
export const GRIP_NAMES: Record<Grip, string> = { one: 'One hand', two: 'Two hands', fist: 'Fists' };
/** What it is for: the drawers of everything that is not a weapon. */
export type Use = 'save' | 'stop' | 'set' | 'hit' | 'odd';
export const USES: Record<Use, string> = { save: 'Saves my skin', stop: 'Stops the foe', set: 'Sets something up', hit: 'Hits hard', odd: 'Strange' };

export type ItemId =
  | 'cleaver' | 'sock' | 'club' | 'jotunn' | 'spade' | 'hook' | 'pick' | 'fish' | 'duster' | 'wraps'
  | 'merchant' | 'watchman' | 'nothing' | 'knight' | 'cook' | 'smoke'
  | 'orb' | 'anchor' | 'skulls' | 'tin' | 'string' | 'candle' | 'tooth' | 'bell' | 'ladle';

export interface Item {
  id: ItemId; name: string; place: Place; grip?: Grip; use: Use;
  /** The name of its skill or effect, and what that does. */
  gives: string; says: string;
  /** Seconds its skill rests. Without this it is an effect, there all the time. */
  rest?: number;
  /** Which move it borrows until it has one of its own, and which weapon it is drawn as. */
  like?: SkillId; shape?: WeaponId;
  /** ONE SOURCE FOR EACH THING, and never two. A shop in Gloomreach, and what it asks in gold. The eleven prices are a ladder set against what he earns:
      left at the buttons he can afford the next about every hour or two for his first twelve hours, and the last after his first night away. */
  price?: number;
  /** Or a region's foes, the first win over a boss, or enough hauls at a job. None of these means he starts with it. */
  land?: RegionId; foe?: FoeId; /** How many of that foe it takes, when one is not enough. */ wins?: number; job?: Exclude<JobId, 'fight' | 'tinker'>;
}

/* Settled by George: the Merchant's and Watchman's sets, Jotunn Smash, and the orb. The rest are stand-ins until he has worked them out. */
export const ITEMS: Record<ItemId, Item> = {
  cleaver: { id: 'cleaver', name: 'Notched Cleaver', place: 'hand', grip: 'one', use: 'hit', gives: 'Old Notches', says: 'Every third swing opens a cut that bleeds.', shape: 'cleaver' },
  sock: { id: 'sock', name: 'Sock of Pennies', place: 'hand', grip: 'one', use: 'hit', gives: 'Loose Change', says: 'One big hit, harder for every swing since the last.', rest: 45, like: 'change', shape: 'sock', foe: 'toad' },
  club: { id: 'club', name: 'Nailed Branch', place: 'hand', grip: 'one', use: 'set', gives: 'Splinters', says: 'Whatever hits him catches a splinter, and bleeds.', shape: 'club', foe: 'moth' },
  jotunn: { id: 'jotunn', name: 'Jotunn Fingernail Club', place: 'hand', grip: 'one', use: 'stop', gives: 'Jotunn Smash', says: 'One enormous blow that freezes the foe.', rest: 75, like: 'anchor', shape: 'club', price: 28_000 },
  spade: { id: 'spade', name: 'Sexton’s Spade', place: 'hand', grip: 'two', use: 'stop', gives: 'Shallow Grave', says: 'Digs a hole under the foe. It can’t swing until it climbs out.', rest: 60, like: 'grave', shape: 'spade', foe: 'watchman' },
  hook: { id: 'hook', name: 'Boat Hook', place: 'hand', grip: 'two', use: 'set', gives: 'Reel In', says: 'Hits hard, and drags the foe’s next big move forward to right now.', rest: 45, like: 'reel', shape: 'hook', foe: 'ferryman' },
  pick: { id: 'pick', name: 'Miner’s Pick', place: 'hand', grip: 'two', use: 'odd', gives: 'Prospecting', says: 'Every swing knocks a little gold out of the foe.', shape: 'pick', job: 'dig' },
  fish: { id: 'fish', name: 'Large Dead Pike', place: 'hand', grip: 'two', use: 'save', gives: 'Still Fresh', says: 'Every swing heals him a little.', shape: 'fish', job: 'forage' },
  duster: { id: 'duster', name: 'Penny Knuckles', place: 'hand', grip: 'fist', use: 'hit', gives: 'Small Change', says: 'Six quick punches. The last one staggers.', rest: 45, like: 'bonk', price: 4_000 },
  wraps: { id: 'wraps', name: 'Grubby Wraps', place: 'hand', grip: 'fist', use: 'set', gives: 'Never Washed', says: 'Every tenth punch makes the foe’s next hit a weak one.', price: 70_000 },
  merchant: { id: 'merchant', name: 'Merchant’s Set', place: 'wear', use: 'odd', gives: 'Deep Pockets', says: 'Foes drop a little more gold.' },
  watchman: { id: 'watchman', name: 'Watchman’s Set', place: 'wear', use: 'save', gives: 'On Duty', says: 'Big moves hurt him a third less.', price: 600 },
  nothing: { id: 'nothing', name: 'Nothing Much', place: 'wear', use: 'odd', gives: 'Nothing to Lose', says: 'The worse he’s hurt, the faster he moves.', price: 180_000 },
  knight: { id: 'knight', name: 'Nearly a Knight', place: 'wear', use: 'hit', gives: 'Come Here', says: 'Hugs the foe in a coat of nails. It bleeds, badly, for 8 seconds.', rest: 60, like: 'bonk', price: 9_000 },
  cook: { id: 'cook', name: 'Cook’s Set', place: 'wear', use: 'save', gives: 'Leftovers', says: 'A few mouthfuls after every fight heal him.', price: 45_000 },
  smoke: { id: 'smoke', name: 'Alchemist’s Set', place: 'wear', use: 'hit', gives: 'Long Look', says: 'His next five swings hit four times as hard.', rest: 60, like: 'sharpen', price: 110_000 },
  orb: { id: 'orb', name: 'Scrying Orb of Kerash', place: 'sack', use: 'save', gives: 'Seen It Coming', says: 'The foe’s next 2 attacks are sure to miss.', rest: 75, like: 'sand', price: 300_000 },
  anchor: { id: 'anchor', name: 'Ferry Anchor', place: 'sack', use: 'stop', gives: 'Throw Anchor', says: 'Goes straight through shells, and holds back the foe’s next big move by 6 seconds.', rest: 60, like: 'anchor', foe: 'crab', wins: 300 },
  skulls: { id: 'skulls', name: 'Bag of Skulls', place: 'sack', use: 'hit', gives: 'Skull Toss', says: 'Throws three skulls. Hits twice as hard on a trapped foe.', rest: 45, like: 'skulls', foe: 'knucklebone', wins: 40 },
  tin: { id: 'tin', name: 'Tin of Nails', place: 'sack', use: 'set', gives: 'Underfoot', says: 'A foe winding up a big move steps on a nail.', land: 'chapel' },
  string: { id: 'string', name: 'Good String', place: 'sack', use: 'save', gives: 'Held Together', says: 'Once each fight, a killing blow leaves him standing.', land: 'undercroft' },
  candle: { id: 'candle', name: 'Chapel Candle', place: 'sack', use: 'hit', gives: 'A Few Words', says: 'Sets the foe alight, and it burns hard for 10 seconds.', rest: 90, like: 'kindle', price: 1_500 },
  tooth: { id: 'tooth', name: 'Somebody’s Tooth', place: 'sack', use: 'odd', gives: 'Lucky for Him', says: 'Every tenth swing hits three times as hard.', land: 'rootvault' },
  bell: { id: 'bell', name: 'Cracked Bell', place: 'sack', use: 'stop', gives: 'Dinner Time', says: 'One ring. It staggers whatever hears it.', rest: 90, like: 'gale', price: 16_000 },
  ladle: { id: 'ladle', name: 'Ladle', place: 'sack', use: 'odd', gives: 'Off the Top', says: 'One foe in four was carrying scrap as well.', land: 'pit' },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
/** What he sets out with. His hand is never empty. */
export const FIRST_THINGS: ItemId[] = ['cleaver', 'merchant'];

/** What he has on him. */
export type Kit = { hand: ItemId; wear: ItemId | null; sack1: ItemId | null; sack2: ItemId | null };
export const firstKit = (): Kit => ({ hand: 'cleaver', wear: 'merchant', sack1: null, sack2: null });
/** Foes beaten in a region between one find and the next. */
export const FIND_AFTER = 12;
/** What a region's foes can still give him. */
export const leftIn = (land: RegionId, things: ItemId[]) => ITEM_IDS.filter((k) => ITEMS[k].land === land && !things.includes(k));
/** The kit with this in that place. Something already on him in another place trades with what was there. */
export function putOn(kit: Kit, spot: Spot, id: ItemId | null): Kit {
  const n = { ...kit }, at = id && SPOTS4.find((p) => kit[p] === id); if (at && at !== spot) n[at as 'sack1'] = kit[spot];
  n[spot as 'sack1'] = id; return n;
}

/** What a skill waits for, so that it is not thrown away. */
export const STOPS: ItemId[] = ['jotunn', 'spade', 'duster', 'bell'];

/** Old learnt skills that come out of the sack now. */
export const FROM_SACK = ['anchor', 'skulls'] as const satisfies ItemId[];
