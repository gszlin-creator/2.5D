/** What his jobs are for. Gold makes him stronger; a job gets him something gold cannot buy, and each thing it gets changes which skills
    belong together. No DOM here. The rules that use these are in engine.ts. */
import type { ItemId } from './hoard';
import { type FoeId, GRIPS, type Grip, type SkillId, type WorkId } from './data';

/** Where he works. A new region may add a place to a job, never a new job or a new material. */
export type SpotId = 'quay' | 'loft' | 'shelf' | 'seam' | 'row' | 'wreck' | 'den' | 'bell';
/** The one rare thing each gathering place gives. */
export type FindId = 'eel' | 'egg' | 'cap' | 'penny' | 'nail' | 'flint';
/** Kept for its own sake. Three to a place. */
export type KeepId = 'boot' | 'bottle' | 'teeth' | 'feather' | 'buttons' | 'chime' | 'puff' | 'snail' | 'beetle' | 'pyrite' | 'azurite' | 'spiral' | 'skull' | 'ring' | 'handle' | 'shot' | 'compass' | 'pearl';
export interface Spot { id: SpotId; job: WorkId; name: string; near: string; doing: string; quip: string; find?: FindId; /** The boss that has to fall first. */ after?: FoeId }
export const SPOTS: Record<SpotId, Spot> = {
  quay: { id: 'quay', job: 'forage', name: 'Tallow Quay', near: 'Under the chapel', doing: 'Fishing', quip: 'Gone fishing. Keep my place.', find: 'eel' },
  loft: { id: 'loft', job: 'forage', name: 'The Loft', near: 'Top of Penny Pit', doing: 'Pinching eggs', quip: 'She sleeps. Mostly.', find: 'egg', after: 'toad' },
  shelf: { id: 'shelf', job: 'forage', name: 'Top Shelf', near: 'Deep in Rootvault', doing: 'Foraging', quip: 'The good stuff is always up there.', find: 'cap', after: 'moth' },
  seam: { id: 'seam', job: 'dig', name: 'Penny Pit', near: 'Behind the coin', doing: 'Digging', quip: 'Finders, keepers. Diggers, owners.', find: 'penny' },
  row: { id: 'row', job: 'dig', name: 'Paupers’ Row', near: 'Behind Tithe Chapel', doing: 'Digging', quip: 'Nobody has complained yet.', find: 'nail', after: 'watchman' },
  wreck: { id: 'wreck', job: 'dig', name: 'Low Tide', near: 'Below the Undercroft', doing: 'Salvaging', quip: 'It was like this when I found it.', find: 'flint', after: 'ferryman' },
  den: { id: 'den', job: 'tinker', name: 'Inside the Sack', near: 'On his back', doing: 'Hammering', quip: 'It is not broken. It is waiting.' },
  bell: { id: 'bell', job: 'cook', name: 'The Dinner Bell', near: 'Fell off Tithe Chapel', doing: 'Cooking', quip: 'It still rings if you stir it wrong.' },
};
export const SPOT_IDS = Object.keys(SPOTS) as SpotId[];

/** Never luck: every so many hauls at a place, exactly. */
export const FIND_EVERY = 12;
export const FINDS: Record<FindId, { name: string; from: SpotId; quip: string }> = {
  eel: { name: 'Lamp Eel', from: 'quay', quip: 'Bright. Not clever.' },
  egg: { name: 'Canary Egg', from: 'loft', quip: 'Heavy. Something in it hums.' },
  cap: { name: 'Hot Cap', from: 'shelf', quip: 'Warm to the touch. Warmer to the tongue.' },
  penny: { name: 'Old Penny', from: 'seam', quip: 'A king nobody misses.' },
  nail: { name: 'Coffin Nail', from: 'row', quip: 'Only used once.' },
  flint: { name: 'Ship’s Flint', from: 'wreck', quip: 'Still sulking about the water.' },
};
export const FIND_IDS = Object.keys(FINDS) as FindId[];

/** What there is to collect at each place besides the rare thing, in the order it turns up. Each comes at a fixed number of hauls there. */
export const KEEP_AT = [10, 50, 150];
export const KEEPS: Record<KeepId, { name: string; quip: string }> = {
  boot: { name: 'Left Boot', quip: 'Somebody is walking in circles.' }, bottle: { name: 'Message in a Bottle', quip: 'It says: help. Old news.' }, teeth: { name: 'Somebody’s Teeth', quip: 'They were smiling when I got here.' },
  feather: { name: 'Gold Feather', quip: 'She will not miss one. She counted.' }, buttons: { name: 'Nest of Buttons', quip: 'Now I know where they go.' }, chime: { name: 'Bell off a Cage', quip: 'The cage was open. That worries me.' },
  puff: { name: 'Puffball', quip: 'Do not. I did.' }, snail: { name: 'Snail, Vacant', quip: 'Good walls. Quiet area.' }, beetle: { name: 'Bishop Beetle', quip: 'Walks like he owns the log.' },
  pyrite: { name: 'Fool’s Gold', quip: 'It fooled me twice. I kept both.' }, azurite: { name: 'Azurite', quip: 'Bluest thing down here. It hums at night.' }, spiral: { name: 'Stone Snail', quip: 'Very late for something.' },
  skull: { name: 'A Good Listener', quip: 'Ask him anything. Slowly.' }, ring: { name: 'Wedding Ring', quip: 'Until death. I checked.' }, handle: { name: 'Coffin Handle', quip: 'On the outside. Think about it.' },
  shot: { name: 'Cannonball', quip: 'Returned to sender.' }, compass: { name: 'Drowned Compass', quip: 'Points at the leak.' }, pearl: { name: 'Black Pearl', quip: 'An oyster’s worst day.' },
};
export const SETS: Partial<Record<SpotId, KeepId[]>> = { quay: ['boot', 'bottle', 'teeth'], loft: ['feather', 'buttons', 'chime'], shelf: ['puff', 'snail', 'beetle'], seam: ['pyrite', 'azurite', 'spiral'], row: ['skull', 'ring', 'handle'], wreck: ['shot', 'compass', 'pearl'] };

/** One meal at a time. It gives every fight a head start, which is worth most to whoever carries the skill that follows on from it. */
export type SupperId = 'eel' | 'egg' | 'cap' | 'omelette' | 'devilled' | 'chowder';
export interface Supper { id: SupperId; needs: FindId[]; name: string; text: string; quip: string; /** Skills that have most use for it. */ suits: SkillId[] }
export const SUPPERS: Record<SupperId, Supper> = {
  eel: { id: 'eel', needs: ['eel'], name: 'Eel by Lamplight', text: 'His gear skills are ready half as fast again.', quip: 'Turn the lamp down and it gets shy.', suits: ['grave', 'change', 'reel'] },
  egg: { id: 'egg', needs: ['egg'], name: 'Egg on Everything', text: 'Tantrum, Sharpen and Rummage need only half their rest.', quip: 'Mostly on me.', suits: ['frenzy', 'sharpen', 'rummage'] },
  cap: { id: 'cap', needs: ['cap'], name: 'Hot Cap Broth', text: 'Every foe starts the fight alight, and whatever he sets alight burns 4 seconds longer.', quip: 'Serves one. Burns several.', suits: ['gale', 'coals', 'bite'] },
  omelette: { id: 'omelette', needs: ['eel', 'egg'], name: 'Eel Omelette', text: 'In every fight, each skill is ready again at once after its first use.', quip: 'It folds itself.', suits: [] },
  devilled: { id: 'devilled', needs: ['egg', 'cap'], name: 'Devilled Egg', text: 'Red and violet moves hurt him a quarter less.', quip: 'Name on the shell and everything.', suits: [] },
  chowder: { id: 'chowder', needs: ['cap', 'eel'], name: 'Goldtooth Chowder', text: 'Foes carry a quarter more gold.', quip: 'Chew carefully. That is the gold part.', suits: [] },
};
export const SUPPER_IDS = Object.keys(SUPPERS) as SupperId[];
/** An upgrade goes on a rack, and works for every weapon of that sort he will ever hold. A new weapon needs none of its own. */
export type AlterId = 'butcher' | 'hotiron' | 'rusty' | 'nails' | 'pitch' | 'light' | 'deep' | 'dirt' | 'barb' | 'rope' | 'second' | 'spark' | 'oil' | 'stiff' | 'studs' | 'wraps' | 'resin' | 'tacks' | 'padding' | 'ringer';
export interface Alter { id: AlterId; grip: Grip; find: FindId; name: string; text: string }
const A = (id: AlterId, grip: Grip, find: FindId, name: string, text: string): Alter => ({ id, grip, find, name, text });
export const ALTERS: Record<AlterId, Alter> = {
  butcher: A('butcher', 'one', 'penny', 'Butcher’s Edge', 'Swings hit twice as hard on a staggered foe.'),
  hotiron: A('hotiron', 'one', 'flint', 'Hot Iron', 'Every swing at a burning foe takes half a second off his skills’ rest.'),
  rusty: A('rusty', 'one', 'nail', 'Rusty Pennies', 'Every swing at a staggered foe keeps it staggered a quarter of a second longer.'),
  nails: A('nails', 'one', 'nail', 'More Nails', 'Every fourth swing hits twice as hard.'),
  pitch: A('pitch', 'one', 'flint', 'Dipped in Pitch', 'Every swing at a burning foe makes its fire burn 4% hotter.'),
  light: A('light', 'one', 'penny', 'Half the Handle', 'He swings an eighth faster.'),
  deep: A('deep', 'two', 'nail', 'Dig as You Go', 'Every fifth swing traps the foe for 2.5 seconds.'),
  dirt: A('dirt', 'two', 'penny', 'Dirt in the Eye', 'Every sixth swing softens the foe’s next hit by 60%.'),
  barb: A('barb', 'two', 'nail', 'Barbed Point', 'Every swing holds the foe’s next big move back by a fifth of a second.'),
  rope: A('rope', 'two', 'flint', 'Tarred Rope', 'Stopping a big move, whatever does it, takes 3 seconds off his skills’ rest.'),
  second: A('second', 'two', 'nail', 'Second Point', 'Every swing at a trapped foe holds the trap shut a second longer.'),
  spark: A('spark', 'two', 'flint', 'Spark Point', 'Every swing at a trapped foe sets it alight for 3 seconds.'),
  oil: A('oil', 'two', 'flint', 'Fish Oil', 'Every swing at a burning foe heals him a little.'),
  stiff: A('stiff', 'two', 'penny', 'Frozen Stiff', 'Every sixth swing staggers the foe for nearly a second.'),
  studs: A('studs', 'fist', 'nail', 'Coffin Studs', 'The first swing after any skill hits three times as hard.'),
  wraps: A('wraps', 'fist', 'penny', 'Tight Wraps', 'Swings hit half as hard again while he is below half health.'),
  resin: A('resin', 'fist', 'flint', 'Sticky Fingers', 'Every swing takes a fifth of a second off his skills’ rest.'),
  tacks: A('tacks', 'fist', 'nail', 'Thumbtacks', 'A foe that hits him takes a fifth of it back.'),
  padding: A('padding', 'fist', 'penny', 'Padding', 'Red and violet moves hurt him a fifth less.'),
  ringer: A('ringer', 'fist', 'flint', 'Bell Ringer', 'Every eighth swing staggers the foe for nearly a second.'),
};
export const ALTER_IDS = Object.keys(ALTERS) as AlterId[];
export const GRIP_IDS = Object.keys(GRIPS) as Grip[];
export const altersFor = (g: Grip) => ALTER_IDS.filter((k) => ALTERS[k].grip === g);
/** How many upgrades a rack holds at once, before his tree has a say. */
export const RACK = 2;
/** What it takes to mend each weapon. A new weapon comes home broken and needs a line here, or takes PLAIN. */
export interface Mend { scrap: number; finds: Partial<Record<FindId, number>> }
export const PLAIN: Mend = { scrap: 20, finds: {} };
export const MENDS: Partial<Record<ItemId, Mend>> = {
  spade: { scrap: 15, finds: { nail: 1 } }, hook: { scrap: 25, finds: { flint: 1 } }, sock: { scrap: 35, finds: { penny: 2 } }, club: { scrap: 45, finds: { nail: 2 } },
  pick: { scrap: 20, finds: { penny: 1 } }, fish: { scrap: 20, finds: { eel: 1 } },
};
export const COOK = { grub: 10, blows: 12 };
export const FIT = { scrap: 40, more: 20, finds: 3, blows: 20 };
export const MEND_BLOWS = 14;

/** Something he is after, or has on the bench. */
export type Make = { what: 'supper'; id: SupperId } | { what: 'alter'; id: AlterId } | { what: 'mend'; id: ItemId };

/* ---- What a job teaches him. One short tree each, growing downwards: a trunk, then two ways on. Paid for by the job's own ten tally
   marks, and about that job alone: what makes him a better fighter is learnt elsewhere. One side pays when you tap, the other while you
   do not. A job only reaches a fight through what it makes. Ten marks reach the bottom of one side, never both. ---- */
export type KnotId = string;
export interface Knot { id: KnotId; name: string; side: 'trunk' | 'hand' | 'idle'; needs?: KnotId; /** Every step but the last is a small plain gain. The last is a rule. */ steps: string[]; rule: string; /** Only at the bottom. */ price?: string }
const SOON = (what: string) => [`${what} 8% sooner.`, `${what} another 8% sooner.`];
const K = (id: KnotId, name: string, side: Knot['side'], needs: KnotId | '', steps: string[], rule: string, price?: string): Knot => ({ id, name, side, ...(needs && { needs }), steps, rule, ...(price && { price }) });
export const ROOTS: Record<WorkId, { hand: string; idle: string; hint: [string, string]; knots: Knot[] }> = {
  forage: { hand: 'Lend a hand', idle: 'Leave him to it', hint: ['pays when you tap', 'pays while you don’t'], knots: [
    K('patience', 'Patience', 'trunk', '', [...SOON('Every haul comes'), 'Rare finds turn up every 9 hauls, not 12.'], 'Good Eye'),
    K('wrists', 'Quick Wrists', 'hand', 'patience', ['A haul you tap brings 1 more grub.', 'A haul you tap brings another 1 more.', 'A haul you tap counts twice towards everything that place has to find.'], 'Got It'),
    K('streak', 'In the Swing', 'hand', 'wrists', ['Every third haul you tap in a row brings 2 more grub.', 'Every third in a row brings another 2 more.', 'After five in a row, tapped hauls come a quarter sooner until you miss one.'], 'Hot Streak'),
    K('small', 'Throw Back the Small Ones', 'hand', 'streak', ['Rare finds turn up three times as often.'], 'Throw Back the Small Ones', 'Gathering brings no grub at all.'),
    K('nose', 'Nose for It', 'idle', 'patience', ['Every eighth foe he beats was carrying 1 grub.', 'It is every fifth foe now, not every eighth.', 'Every tenth foe he beats counts as a haul where he last gathered.'], 'Always Looking'),
    K('keepnet', 'Deep Pockets', 'idle', 'nose', ['Every fifth haul brings 2 more grub.', 'Every fifth haul brings another 2 more.', 'Things for the collection turn up in a third fewer hauls.'], 'Fine Mesh'),
    K('nights', 'Night Lines', 'idle', 'keepnet', ['While he fights, a haul comes in every minute from where he last gathered.'], 'Night Lines', 'A haul you tap brings no more than any other.'),
  ] },
  dig: { hand: 'Lend a hand', idle: 'Leave him to it', hint: ['pays when you tap', 'pays while you don’t'], knots: [
    K('elbow', 'Elbow Grease', 'trunk', '', [...SOON('Every load comes'), 'Rare finds turn up every 9 loads, not 12.'], 'Good Ear'),
    K('crack', 'Follow the Crack', 'hand', 'elbow', ['A load you tap brings 1 more scrap.', 'A load you tap brings another 1 more.', 'A load you tap counts twice towards everything that place has to find.'], 'Clean Break'),
    K('cart', 'Bigger Cart', 'hand', 'crack', ['Every fifth load brings 2 more scrap.', 'Every fifth load brings another 2 more.', 'Repairs and upgrades need a quarter less scrap.'], 'Nothing Wasted'),
    K('props', 'Props Out', 'hand', 'cart', ['Every load brings twice the scrap.'], 'Props Out', 'Every tenth brings the roof down, and he lies under it for 20 seconds.'),
    K('gravel', 'Pocket Gravel', 'idle', 'elbow', ['Every eighth foe he beats leaves 1 scrap.', 'It is every fifth foe now, not every eighth.', 'Every tenth foe he beats counts as a load where he last dug.'], 'Always Digging'),
    K('settled', 'Settled In', 'idle', 'gravel', ['After ten loads without leaving, each brings 1 more scrap.', 'After ten loads, each brings another 1 more.', 'After thirty loads without leaving, they come a quarter sooner too.'], 'Second Home'),
    K('deeper', 'Dig Deeper', 'idle', 'settled', ['Rare finds come out of the ground in pairs.'], 'Dig Deeper', 'Every load takes half as long again.'),
  ] },
  cook: { hand: 'Lend a hand', idle: 'Eat well', hint: ['pays when you tap', 'pays once he has eaten'], knots: [
    K('taste', 'Tasting Spoon', 'trunk', '', [...SOON('Every stir comes'), 'A supper needs 5 grub, not 10.'], 'Smaller Plates'),
    K('stir', 'Stir It Properly', 'hand', 'taste', ['A stir you tap counts for half a stir more.', 'A stir you tap counts for another half.', 'Tap five times while he cooks, and that supper lasts for one boss more.'], 'Made with Care'),
    K('stock', 'Bones for Stock', 'hand', 'stir', ['A supper needs 1 less grub.', 'A supper needs 1 less again.', 'When a supper runs out, he gets back the rare things that went into it.'], 'Bones for Stock'),
    K('same', 'Same Again', 'hand', 'stock', ['When a supper runs out he makes the same again by himself, if he has what it takes.'], 'Same Again', 'Every supper needs twice the grub.'),
    K('lunch', 'Packed Lunch', 'idle', 'taste', ['Grub heals 1% more.', 'Grub heals another 1% more.', 'He eats grub twice as often in a fight.'], 'Greasy Fingers'),
    K('seconds', 'Second Helpings', 'idle', 'lunch', ['Every supper leaves 1 grub over for later.', 'Every supper leaves another 1 over.', 'He has room for two different suppers at once.'], 'Two Stomachs'),
    K('hot', 'Eat It Hot', 'idle', 'seconds', ['With a supper in him, all his skills rest 15% less.'], 'Eat It Hot', 'Losing to a boss finishes his supper too.'),
  ] },
  tinker: { hand: 'Lend a hand', idle: 'Good work', hint: ['pays when you tap', 'pays in the finished thing'], knots: [
    K('fiddle', 'Fiddling', 'trunk', '', [...SOON('Every blow comes'), 'An upgrade needs 2 rare finds, not 3.'], 'Spare Parts'),
    K('glow', 'While It Glows', 'hand', 'fiddle', ['A blow you tap counts for half a blow more.', 'A blow you tap counts for another half.', 'Tap five times on one thing, and half its scrap comes back.'], 'Neat Work'),
    K('offcuts', 'Offcuts', 'hand', 'glow', ['Upgrades need 5 less scrap.', 'Upgrades need another 5 less scrap.', 'Every second upgrade on a rack needs half as much of everything.'], 'Same Hole'),
    K('two', 'Room for Two', 'hand', 'offcuts', ['Every rack holds three upgrades, not two.'], 'Room for Two', 'Every upgrade takes twice the blows and twice the scrap.'),
    K('measure', 'Measure Once', 'idle', 'fiddle', ['Everything on the bench needs 3 fewer blows.', 'Everything on the bench needs another 3 fewer.', 'Upgrades stop costing more scrap the more of them he has made.'], 'Old Hand'),
    K('start', 'Head Start', 'idle', 'measure', ['Everything on the bench needs 2 fewer blows.', 'Everything on the bench needs another 2 fewer.', 'Repairs need no scrap.'], 'Good as New'),
    K('string', 'Held Together with String', 'idle', 'start', ['Upgrades work twice as hard.'], 'Held Together with String', 'The weapon in his hand loses its own effect. A skill it teaches stays.'),
  ] },
};
const ALL = new Map<KnotId, { job: WorkId; knot: Knot }>((Object.keys(ROOTS) as WorkId[]).flatMap((job) => ROOTS[job].knots.map((knot) => [knot.id, { job, knot }] as const)));
export const knotOf = (id: KnotId) => ALL.get(id);
