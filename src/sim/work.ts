/** What his jobs are for. Gold makes him stronger; a job gets him something gold cannot buy, and each thing it gets changes which skills
    belong together. No DOM here. The rules that use these are in engine.ts. */
import type { FoeId, SkillId, WeaponId, WorkId } from './data';

/** Where he works. A new region may add a place to a job, never a new job or a new material. */
export type SpotId = 'quay' | 'loft' | 'shelf' | 'seam' | 'row' | 'wreck' | 'den' | 'bell';
/** The one rare thing each gathering place gives. */
export type FindId = 'eel' | 'egg' | 'cap' | 'penny' | 'nail' | 'flint';
export interface Spot { id: SpotId; job: WorkId; name: string; near: string; doing: string; quip: string; find?: FindId; /** The boss that has to fall first. */ after?: FoeId }
export const SPOTS: Record<SpotId, Spot> = {
  quay: { id: 'quay', job: 'forage', name: 'Tallow Quay', near: 'Under the chapel', doing: 'Fishing', quip: 'Gone fishing. Keep my place.', find: 'eel' },
  loft: { id: 'loft', job: 'forage', name: 'The Loft', near: 'Top of Penny Pit', doing: 'Egg fishing', quip: 'She sleeps. Mostly.', find: 'egg', after: 'toad' },
  shelf: { id: 'shelf', job: 'forage', name: 'Top Shelf', near: 'Deep in Rootvault', doing: 'Picking', quip: 'The good stuff is always up there.', find: 'cap', after: 'moth' },
  seam: { id: 'seam', job: 'dig', name: 'Penny Pit', near: 'Behind the coin', doing: 'Digging', quip: 'Finders, keepers. Diggers, owners.', find: 'penny' },
  row: { id: 'row', job: 'dig', name: 'Paupers’ Row', near: 'Behind Tithe Chapel', doing: 'Digging', quip: 'Nobody has complained yet.', find: 'nail', after: 'watchman' },
  wreck: { id: 'wreck', job: 'dig', name: 'Low Tide', near: 'Below the Undercroft', doing: 'Salvaging', quip: 'It was like this when I found it.', find: 'flint', after: 'ferryman' },
  den: { id: 'den', job: 'tinker', name: 'Inside the Sack', near: 'On his back', doing: 'Tinkering', quip: 'It is not broken. It is waiting.' },
  bell: { id: 'bell', job: 'tinker', name: 'The Dinner Bell', near: 'Fell off Tithe Chapel', doing: 'Cooking', quip: 'It still rings if you stir it wrong.' },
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

/** One meal at a time. It gives every fight a head start, which is worth most to whoever carries the skill that follows on from it. */
export interface Supper { id: FindId; name: string; text: string; quip: string; /** Skills that have most use for it. */ suits: SkillId[] }
export const SUPPERS: Partial<Record<FindId, Supper>> = {
  eel: { id: 'eel', name: 'Eel by Lamplight', text: 'The lantern fills half as fast again.', quip: 'Turn the lamp down and it gets shy.', suits: ['grave', 'change', 'reel'] },
  egg: { id: 'egg', name: 'Egg on Everything', text: 'Tantrum, Sharpen and Rummage need only half their rest.', quip: 'Mostly on me.', suits: ['frenzy', 'sharpen', 'rummage'] },
  cap: { id: 'cap', name: 'Hot Cap Broth', text: 'Every foe starts the fight alight, and whatever he sets alight burns 4 seconds longer.', quip: 'Serves one. Burns several.', suits: ['gale', 'coals', 'bite'] },
};
/** One per weapon, and it works while the weapon is in his hand. */
export interface Alter { id: FindId; name: string; text: string; suits: SkillId[] }
export const ALTERS: Partial<Record<FindId, Alter>> = {
  penny: { id: 'penny', name: 'Weighted', text: 'Every swing at a staggered foe fills a fifth of the lantern.', suits: ['guard', 'sand', 'bonk'] },
  nail: { id: 'nail', name: 'Nailed', text: 'Every swing at a trapped foe holds the trap shut a second longer.', suits: ['frost', 'skulls'] },
  flint: { id: 'flint', name: 'Flinted', text: 'Every swing at a burning foe takes half a second off his other skills’ rest.', suits: ['kindle', 'coals', 'gale'] },
};
export const COOK = { grub: 10, finds: 1, blows: 12, lasts: 40 };
export const FIT = { scrap: 40, more: 20, finds: 3, blows: 20 };

/** Something he is after, or has on the bench. */
export type Make = { what: 'supper'; id: FindId } | { what: 'alter'; id: FindId; weapon: WeaponId };

/* ---- What a job teaches him. One short root each, growing downwards: a trunk, then two ways on. Paid for by the job's own ten tally
   marks, so fishing never costs him a fighting skill, and ten marks reach the bottom of one side, never both. ---- */
export type KnotId = string;
export interface Knot { id: KnotId; name: string; side: 'trunk' | 'watch' | 'fight'; needs?: KnotId; /** Every step but the last is a small plain gain. The last is a rule. */ steps: string[]; rule: string; /** Only at the bottom. */ price?: string }
const SOON = (what: string) => `${what} 8% sooner.`;
export const ROOTS: Record<WorkId, { name: string; watch: string; fight: string; knots: Knot[] }> = {
  forage: { name: 'Patience', watch: 'Lend a hand', fight: 'Eat well', knots: [
    { id: 'patience', name: 'Patience', side: 'trunk', steps: [SOON('Every bite comes'), SOON('And again,'), 'Rare finds turn up every 9 hauls, not 12.'], rule: 'Good Eye' },
    { id: 'wrists', name: 'Quick Wrists', side: 'watch', needs: 'patience', steps: ['A catch you tap brings 1 more grub.', 'And 1 more again.', 'A catch you tap counts twice towards a rare find.'], rule: 'Got It' },
    { id: 'keepnet', name: 'Deep Pockets', side: 'watch', needs: 'wrists', steps: ['Every fifth haul brings 2 more grub.', 'And 2 more again.', 'A supper needs 5 grub, not 10.'], rule: 'Smaller Plates' },
    { id: 'small', name: 'Throw Back the Small Ones', side: 'watch', needs: 'keepnet', steps: ['Rare finds turn up three times as often.'], rule: 'Throw Back the Small Ones', price: 'Foraging brings no grub at all.' },
    { id: 'lunch', name: 'Packed Lunch', side: 'fight', needs: 'patience', steps: ['Grub heals 1% more.', 'And 1% more again.', 'Eating in a fight also fills a fifth of the lantern.'], rule: 'Greasy Fingers' },
    { id: 'seconds', name: 'Second Helpings', side: 'fight', needs: 'lunch', steps: ['A supper lasts 10 more fights.', 'And 10 more again.', 'He has room for two different suppers at once.'], rule: 'Two Stomachs' },
    { id: 'bait', name: 'Bait', side: 'fight', needs: 'seconds', steps: ['Every 12 seconds he throws the foe 2 grub. It stops to eat, and is trapped for 5 seconds.'], rule: 'Bait', price: 'Grub heals him half as much.' },
  ] },
  dig: { name: 'Elbow Grease', watch: 'Lend a hand', fight: 'Thick skin', knots: [
    { id: 'elbow', name: 'Elbow Grease', side: 'trunk', steps: [SOON('Every load comes'), SOON('And again,'), 'Rare finds turn up every 9 loads, not 12.'], rule: 'Good Ear' },
    { id: 'crack', name: 'Follow the Crack', side: 'watch', needs: 'elbow', steps: ['A load you tap brings 1 more scrap.', 'And 1 more again.', 'A load you tap counts twice towards a rare find.'], rule: 'Clean Break' },
    { id: 'cart', name: 'Bigger Cart', side: 'watch', needs: 'crack', steps: ['Every fifth load brings 2 more scrap.', 'And 2 more again.', 'Alterations need a quarter less scrap.'], rule: 'Nothing Wasted' },
    { id: 'props', name: 'Props Out', side: 'watch', needs: 'cart', steps: ['Every load brings twice the scrap.'], rule: 'Props Out', price: 'Every tenth brings the roof down, and he lies under it for 20 seconds.' },
    { id: 'gravel', name: 'Pocket Gravel', side: 'fight', needs: 'elbow', steps: ['Paid in Full hits 4% harder.', 'And 4% harder again.', 'Pocket Sand softens one more hit.'], rule: 'Coarse Stuff' },
    { id: 'shored', name: 'Shored Up', side: 'fight', needs: 'gravel', steps: ['3% more health.', 'And 3% more again.', 'The first red blow to land in a fight does half.'], rule: 'Hard Hat' },
    { id: 'digsin', name: 'Digs In', side: 'fight', needs: 'shored', steps: ['Red and violet moves hurt him 40% less, all fight long.'], rule: 'Digs In', price: 'He swings a quarter slower.' },
  ] },
  tinker: { name: 'Fiddling', watch: 'Lend a hand', fight: 'Field work', knots: [
    { id: 'fiddle', name: 'Fiddling', side: 'trunk', steps: [SOON('Every blow comes'), SOON('And again,'), 'An alteration needs 2 rare finds, not 3.'], rule: 'Spare Parts' },
    { id: 'glow', name: 'While It Glows', side: 'watch', needs: 'fiddle', steps: ['A blow you tap counts for half a blow more.', 'And half a blow more again.', 'Tap five times while he cooks, and that supper lasts half as long again.'], rule: 'Made with Care' },
    { id: 'offcuts', name: 'Offcuts', side: 'watch', needs: 'glow', steps: ['Alterations need 5 less scrap.', 'And 5 less again.', 'Replacing an alteration gives back the finds in the old one.'], rule: 'Unpicked' },
    { id: 'two', name: 'Room for Two', side: 'watch', needs: 'offcuts', steps: ['A weapon can hold two alterations.'], rule: 'Room for Two', price: 'Every alteration takes twice the blows and twice the scrap.' },
    { id: 'repairs', name: 'Field Repairs', side: 'fight', needs: 'fiddle', steps: ['Quick Stitches heals 2% more.', 'And 2% more again.', 'Every tinkering skill he uses takes 1 second off the others’ rest.'], rule: 'Loose Screw' },
    { id: 'straps', name: 'Good Straps', side: 'fight', needs: 'repairs', steps: ['Paid in Full hits 4% harder.', 'And 4% harder again.', 'The alteration on the weapon he throws works too, while it sits on the sack.'], rule: 'Both Ends' },
    { id: 'string', name: 'Held Together with String', side: 'fight', needs: 'straps', steps: ['Alterations work twice as hard.'], rule: 'Held Together with String', price: 'The weapon in his hand loses its own effect. A skill it teaches stays.' },
  ] },
};
const ALL = new Map<KnotId, { job: WorkId; knot: Knot }>((Object.keys(ROOTS) as WorkId[]).flatMap((job) => ROOTS[job].knots.map((knot) => [knot.id, { job, knot }] as const)));
export const knotOf = (id: KnotId) => ALL.get(id);
/** Everything above a knot, top first, and the knot itself. */
export function wayTo(id: KnotId): Knot[] { const k = ALL.get(id)?.knot; return k ? [...(k.needs ? wayTo(k.needs) : []), k] : []; }
