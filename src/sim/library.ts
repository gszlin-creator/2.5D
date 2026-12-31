import { SHOW } from './show';
import { SKILLS, SKILL_IDS, type SkillId, WEAPONS, type WeaponId } from './data';

/* The filing cabinet: drawers, each one sort of goblin he is, with folders inside. A folder is a line of cards, passives and skills, unlocked in order with points from levelling. It is laid out for 120 skills so that finding your way about is
   tested at full size, but only the ones already in the game have names and words. The rest are placeholders, to be written with George. */
export type FileId = 'unarmed' | 'armed' | 'alchemy' | 'tinker' | 'mend' | 'trick' | 'lamp' | 'hob' | 'arson' | 'gem';
/** Bare-knuckle, Armed, Alchemy and Tinkering are George's, and so is a hidden one opened by a collection. The rest are stand-ins. */
export const FILES: Record<FileId, { name: string; ico: string; about: string; /** On no page until he has opened it. */ hidden?: string }> = {
  unarmed: { name: 'Bare-knuckle', ico: 'fight', about: 'Fists, forehead, and falling on people.' }, armed: { name: 'Armed', ico: 'cleaver', about: 'Anything with a handle, and plenty without.' },
  alchemy: { name: 'Alchemy', ico: 'kindle', about: 'Bottles, and what is in them.' }, tinker: { name: 'Tinkering', ico: 'tinker', about: 'Traps, bellows and other engineering.' },
  mend: { name: 'Bonesetter', ico: 'snack', about: 'Keeping most of him on the inside.' }, trick: { name: 'Swindler', ico: 'sand', about: 'Spoiling whatever they were about to do.' },
  lamp: { name: 'Pack Rat', ico: 'sack', about: 'Getting at his gear sooner, and making more of it.' }, hob: { name: 'Hobgoblin', ico: 'hob', about: 'What he does when he is no longer small.' },
  arson: { name: 'Arsonist', ico: 'coals', about: 'Fire doesn’t take sides.', hidden: 'a fire bottle and the bellows' },
  gem: { name: 'Gem Wizard', ico: 'pick', about: 'He licked fifty kinds of rock, and one licked back.', hidden: 'fifty kinds of rock' },
};
export const FILE_IDS = SHOW.files as FileId[];
const BUILT = new Set(SKILL_IDS.map((k) => SKILLS[k].name));

/** What one skill leaves behind for another. `gives` and `takes` are what "goes with" is worked out from. */
export type Tie = 'burn' | 'trap' | 'stagger' | 'soft' | 'lamp' | 'sharp' | 'quick' | 'wait' | 'low' | 'rage';
export const TIES: Record<Tie, { name: string; why: string }> = {
  burn: { name: 'Burning', why: 'needs a burning foe' }, trap: { name: 'Trapped', why: 'needs a trapped foe' }, stagger: { name: 'Staggered', why: 'needs a staggered foe' },
  soft: { name: 'Softened', why: 'likes a softened foe' }, lamp: { name: 'Gear', why: 'is best straight after his gear' }, sharp: { name: 'Sharpened', why: 'makes the most of a sharp edge' },
  quick: { name: 'Quicker rest', why: 'is worth using twice' }, wait: { name: 'Held back', why: 'wants time to work' }, low: { name: 'Nearly dead', why: 'is best at death’s door' }, rage: { name: 'Temper', why: 'needs him to have turned' },
};
export const TIE_IDS = Object.keys(TIES) as Tie[];
export type From = 'always' | 'foe' | 'boss' | 'item' | 'person' | 'deed' | 'tree';
export const FROMS: Record<From, string> = { always: 'From the start', foe: 'Foes', boss: 'Bosses', item: 'Rare things', person: 'People', deed: 'Things he did', tree: 'Points' };
export interface Page { id: string; name: string; /** Its file, or gear for one that comes with something he carries. */ file: FileId | 'gear'; ico: string; from: From; where: string; gives: Tie[]; takes: Tie[]; text: string; /** Its name and words are settled: it is in the game. */ real: boolean; /** One dry line about it. Drafts until George has said yes. */ line?: string; /** Agreed, but where it comes from and its line are not. */ open?: boolean }

const GIVES: Record<Tie, string> = { burn: 'sets the foe burning', trap: 'traps the foe', stagger: 'staggers the foe', soft: 'softens the next hit', lamp: 'makes his gear ready sooner', sharp: 'sharpens the next hit', quick: 'readies the others sooner', wait: 'holds back the next big move', low: 'keeps him near the edge', rage: 'fills his temper' };
const TAKES: Record<Tie, string> = { burn: 'better on a burning foe', trap: 'better on a trapped foe', stagger: 'better on a staggered foe', soft: 'better on a softened foe', lamp: 'better straight after a gear skill', sharp: 'better with a sharp edge', quick: 'better when used often', wait: 'better with time to work', low: 'better near death', rage: 'better while he has turned' };
/* name | picture | from | where | gives | takes | branch:step | what it does | its line, or ? while that and where it comes from are undecided.   One with no name is a placeholder. Branches are counted: 0 is the trunk, 2.1 the first branch of the second. */
const BOOK: Record<FileId, string> = {
  unarmed: `
Headbutt|bonk|always|||stagger,sharp||A run-up and a forehead. Hits twice as hard on a staggered foe.
Tantrum|frenzy|always||quick|||Swing, cast and recover 40% faster for 6 seconds.
|fight|tree||stagger||0:1|
|bonk|tree|||quick,stagger|0:3|
|pick|foe|||trap,stagger|1:4|
|junk|deed||soft||3:1|
|sack|item|||wait|3:3|
|fish|foe||soft||3:3|
|club|tree||stagger|sharp|3:2|
|tinker|item||stagger||3:2|
|sack|item|||quick|3:4|
Bite|bite|foe|Blocked Drain||burn|3:2|Heals half the damage it does. Twice that from a burning foe.
Hold My Drink|puffed|deed|Won a fight on his last tenth of health|low||3:1|Takes the next hit in full, then pays back double what it cost him.|Careful. It is nearly full.
The Five Slaps|fight|item|Found the manual||wait|2:1|Each use is the next slap in the set, and the fifth is enormous. A big move from the foe starts him over.|Page six is missing.
Standing Very Still|clock|tree||sharp||2:3|Does nothing for 3 seconds. The next skill then happens twice.|This is the difficult part.
Run-Up|gale|tree|||trap,stagger|1:1|Hits harder the longer the foe has been trapped or staggered.|Bit further. Bit further.
Next, Please|boss|deed|Finished ten foes with Headbutt|stagger||1:4|A finishing charge knocks the body into the next foe, which starts hurt and staggered.|Form a queue.`,
  armed: `
|pick|tree||stagger|trap|0:1|
|cleaver|tree|||sharp|1:1|
Sharpen|sharpen|boss|The Sexton|sharp||0:2|The next skill that does damage hits twice as hard.
|change|boss||lamp|stagger|1:2|
Throw Anchor|anchor|foe|Salvage|wait||3:3|Goes through shells and holds back the next big move by 4 seconds.
|cleaver|tree||lamp|stagger|3:1|
Skull Toss|skulls|foe|Old Bones||trap|1:3|Three skulls. Twice as hard on a trapped foe.
Rusty Nail|sharpen|always|Born with it|sharp|||A quick weak jab that leaves a nail in, up to five. The next Headbutt or heavy hit drives them all in.|Free with every plank.
Pot Lid|guard|always||stagger|||Blocks for a moment. Block a red cast to stagger the foe.|Dented by experts.
Pocket Sand|sand|tree||stagger,soft||1.1:1|Breaks a violet cast and staggers the foe. Its next hit does 60% less.|Locally sourced.
Low Blow|bonk|deed|Hit foes ten times as they wound up a big move|||1.1:1|Three times as hard while the foe is winding up a big move. It does not stop the move.|It was left unattended.
Souvenir|skulls|deed|Blocked ten big moves|||1.1:2|After a blocked big move, snaps a bit off the foe and hits it with that. What happens depends on the bit.|Something to remember you by.
Last Straw|club|tree||quick||1.1:3|Breaks his weapon over the foe for a huge hit, and sets off the weapon’s own skill. For 8 seconds Scrapping skills recover twice as fast and his swings are feeble.|It was nearly broken anyway.
Lean On It|hook|tree||soft,sharp||2:1|Blocks a big move, and winds up his next swing.|I am not hiding. I am resting.
Timber|spade|tree|||trap,stagger|2:2|A slow overhead blow. On a trapped or staggered foe it lands at once.|Mind your everything.
Round and Round|reel|tree||||2:3|Spins, and every turn hits harder. Then he is dizzy for 2 seconds.|I would like to get off.
It’s Stuck|pick|deed|Hit a foe in a shell ten times|sharp||2:4|Leaves his weapon in the foe. His other skills hit harder until he wrenches it out for a huge hit.|It was like that when I got here.`,
  alchemy: `
Lit Bottle|kindle|always||burn|||Throws burning lamp oil. The foe burns for 6 seconds.
|clock|tree||stagger|wait|2.1:1|
|coals|item||burn|trap|0:2|
|tinker|foe|||burn|2:1|
|puffed|foe||burn|soft|2:3|
|change|tree||burn|quick|1:1|
|forage|tree||stagger|burn|2:2|
|boss|item|||burn,sharp|2.1:3|
|sock|tree||quick|burn|0:3|
Glue Pot|sand|tree||trap||1:1|Holds the foe. The next hit sticks, and lands again when the glue gives.|Do not touch your face.
Bad Eggs|puffed|foe|Beat The Canary twenty times|wait|burn|1:3|Slows the wind-up of a big move. On a burning foe they go off.|Laid some time ago.
Wrong Bottle|kindle|deed|Threw three kinds in one fight|||1:4|Throws whatever comes to hand, then something else a second later. It could be any bottle there is, even one he cannot make yet.|They all had labels once.
Swig|snack|deed|Threw fifty bottles|||2:1|Drinks whatever he threw last. Fire: he breathes it. Glue: nothing can knock him about. Eggs: a burp that staggers.|Waste not.`,
  tinker: `
Patched Bellows|gale|always|||burn||Bursts any burn into one big flare.
|frost|person||trap|trap|1:1|
|hook|item||trap|wait|3:2|
|reel|deed|||trap,stagger|3:4|
Jaw Trap|frost|always||trap|||Traps the foe for 5 seconds. Everything it does is 40% slower.
|places|foe||trap,wait||3:1|
|sack|person||quick|trap|2:1|
|hook|foe||trap,soft||1:2|
|change|tree||lamp|trap|2:2|
|guard|item||wait||3:3|
|clock|boss||trap|quick|1:2|
|anchor|tree|||trap,wait|1:3|
|lantern|tree||sharp|trap|3:3|
|boss|foe||soft|trap|1:4|
Wind-Up Rat|tinker|always|Born with it||quick||Gnaws at the foe until it winds down. Every other skill he uses winds it up again.|I did not build in the biting.
Tripwire|hook|tree||stagger||0:2|Set in advance. When the foe starts a big move, it stops the move and staggers.|Watch your step. Or do not.
Kettle|puffed|tree|||burn|0:2|Left to boil, and the longer it is left the bigger the bang. It boils twice as fast if the foe is on fire.|Nearly ready.
Loose Screw|sharpen|deed|Had two contraptions out at once|||0:3|Kicks whatever he has built, and it goes off all at once.|It needed a firm hand.`,
  mend: `
|goblin|tree||quick||4:1|
|grave|deed||wait|low|4:3|
|coat|item||soft||4:2|
|reel|tree|||stagger,soft|4:3|
Quick Stitches|snack|always|||||Heals a fifth of his health.
|kindle|item||quick||1:2|
|hook|tree|||soft|2:2|
|snack|tree|||trap|1:1|
|lantern|foe||soft||0:2|
|gale|tree||quick|low|0:3|
|junk|person||rage|low|3:3|
|sack|person||||0:1|
|bite|foe|||stagger|2:3|
|tinker|tree||soft|low|3:1|
|reel|item||lamp|soft|2:4|`,
  trick: `
|places|person||stagger|wait|1:2|
Rummage|rummage|boss|The Undertow|quick||2:2|Turns out the sack. The other skills are ready 6 seconds sooner.
|goblin|tree||wait|stagger|0:1|
|change|foe||wait,soft||3:1|
|fomor|tree|||soft|1:2|
|sand|person||soft|quick|0:3|
|clock|tree||wait||3:2|
|lantern|item||soft|lamp|1:3|
|coat|tree||quick|wait|2:4|
|junk|item|||quick|2:3|`,
  lamp: `
|change|boss|||sharp,lamp|2:1|
|lantern|always||lamp|||
|kindle|foe||soft|lamp|1:2|
|snack|person||lamp|burn|0:1|
|change|tree|||lamp|0:3|
|goblin|tree||lamp,quick||1:1|
|skulls|tree|||lamp|2:2|
|boss|tree||trap,soft|lamp|3:3|
|places|foe||wait|lamp|3:1|
|coat|deed|||lamp|0:2|`,
  hob: `
|hob|tree||rage||0:1|
|frenzy|tree||rage|low|1:2|
|fight|tree|||rage|2:2|
|bonk|item||stagger|rage|2:1|
|clock|tree||quick|rage|2.1:2|
|puffed|boss||soft,wait|rage|0:3|
|bite|deed|||rage|3:1|
|snack|tree||quick|rage|3:2|`,
  arson: `
Hot Coals|coals|foe|Candle End|burn|burn|0:1|Doubles a burn that is already going and starts its time again.
Pass It On|gale|deed|Finished ten burning foes|burn|burn|0:2|A foe that dies burning passes the fire to the next, at full strength.|Sharing is important.
Also On Fire|puffed|tree||burn,low||1:1|He burns, and slowly loses health. His swings burn too, and whatever hits him catches fire.|This was planned.
Put It Out|clock|tree||wait|burn|2:1|Smothers the flames. The smoke makes the foe’s next two attacks miss.|I can explain.
Everything Burns|boss|tree||burn|burn|3:4|Lights whatever is about: the rat, the glue, the kettle, the nails.|Well. That was everything.
|kindle|tree|||burn|0:1|`,
  gem: `
|pick|tree||lamp|lamp|0:1|
|lantern|tree||burn|quick|1:1|
|frost|tree||trap|lamp|2:1|
|boss|tree|||burn,trap|3:1|
|change|deed||sharp|stagger|1:3|
|coals|deed||soft,quick||3:3|`,
};
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-'), cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const SEAT: Record<string, { limb: string; after: number }> = {};
export const PAGES: Page[] = FILE_IDS.flatMap((file) => { let n = 0; return BOOK[file].trim().split('\n').filter((l) => { const name = l.split('|')[0]; return name ? SHOW.unbuilt || BUILT.has(name) : SHOW.blanks; }).map((l) => {
  const [named, ico, from, where, gives, takes, at, words, line] = l.split('|'), ties = (t: string) => (t ? (t.split(',') as Tie[]) : []), g = ties(gives), k = ties(takes), name = named || `${FILES[file].name} skill ${++n}`, id = slug(name);
  if (at) SEAT[id] = { limb: `${file}/${at.split(':')[0]}`, after: +at.split(':')[1] };
  const does = [...g.map((x) => GIVES[x]), ...k.map((x) => TAKES[x])];
  return { id, name, file, ico, from: from as From, where: where || (from === 'tree' ? 'Unlocked with points' : from === 'always' ? 'He has always done this' : 'To be decided'), gives: g, takes: k, text: words || `To be written. ${cap(does.join(', ') || 'heals him a little')}.`, real: !!named, line: line === '?' ? undefined : line, open: line === '?' };
}); });
export const PAGE: Record<string, Page> = Object.fromEntries(PAGES.map((p) => [p.id, p]));

// ---- the second row: what comes with the things he carries. It is worn, not picked: one from his weapon, one from his clothes and two from his sack.
/** Rests a minute, where a learnt skill rests ten seconds or so. */
export const GEAR_REST = 60;
const gear = (name: string, ico: string, gives: Tie[], takes: Tie[], text: string, real = false): Page => ({ id: slug(name), name, file: 'gear', ico, from: 'item', where: 'Comes with something he carries', gives, takes, text, real });
const LATER = (g: Tie[], k: Tie[]) => `To be written. ${cap([...g.map((x) => GIVES[x]), ...k.map((x) => TAKES[x])].join(', '))}.`;
const COAT: [Tie[], Tie[]][] = [[['wait'], []], [['rage'], ['low']], [['trap'], ['stagger']]], FIND: [Tie[], Tie[]][] = [[['burn'], []], [['quick'], []], [['sharp'], ['trap']], [['lamp'], ['burn']], [['low'], []]];
/** Jotunn Smash and the orb are George's. The three weapon skills are the game's own. */
export const GEAR_SKILLS: Page[] = [
  gear('Shallow Grave', 'grave', ['sharp'], ['trap'], 'Digs a hole under the foe. Whatever hits it next hits twice as hard.', true), gear('Reel In', 'reel', [], ['wait'], 'Drags the foe’s next big move forward to right now.', true), gear('Loose Change', 'change', [], ['quick'], 'Hits harder for every swing since the last time, up to six.', true),
  gear('Jotunn Smash', 'frost', ['trap'], [], 'One enormous blow. The foe freezes.', true), gear('Sure Miss', 'clock', ['wait'], [], 'The boss’s next two attacks are sure to miss.', true),
  gear('Fist skill 1', 'fight', ['quick'], [], LATER(['quick'], [])),
  ...COAT.map(([g, k], i) => gear(`Set skill ${i + 1}`, 'coat', g, k, LATER(g, k))), ...FIND.map(([g, k], i) => gear(`Oddity skill ${i + 1}`, 'junk', g, k, LATER(g, k))),
];
for (const p of GEAR_SKILLS) PAGE[p.id] = p;
export interface Thing { id: string; name: string; place: 'coat' | 'sack'; ico: string; /** The skill it brings, or else what it does all the time. */ skill?: string; always?: string }
export const THINGS: Record<string, Thing> = Object.fromEntries(([
  ...COAT.map((_, i) => ({ id: `coat-${i + 1}`, name: ['Merchant’s Set', 'Watchman’s Set', 'Strange set'][i], place: 'coat', ico: 'coat', skill: `set-skill-${i + 1}` })), ...[1, 2].map((i) => ({ id: `plain-coat-${i}`, name: `Plain set ${i}`, place: 'coat', ico: 'coat', always: 'To be written. A passive, always at work.' })),
  { id: 'orb', name: 'Scrying Orb of Kerash', place: 'sack', ico: 'clock', skill: 'sure-miss' }, ...FIND.map((_, i) => ({ id: `odd-${i + 1}`, name: `Oddity ${i + 1}`, place: 'sack', ico: 'junk', skill: `oddity-skill-${i + 1}` })), ...[6, 7, 8].map((i) => ({ id: `odd-${i}`, name: `Oddity ${i}`, place: 'sack', ico: 'fish', always: 'To be written. A passive, always at work.' })),
] as Thing[]).map((x) => [x.id, x]));
const ARMS: Partial<Record<Hand, string>> = { spade: 'shallow-grave', hook: 'reel-in', sock: 'loose-change', jotunn: 'jotunn-smash', knuckles: 'fist-skill-1' };
export const WORN = ['His weapon', 'His clothes', 'Oddity', 'Oddity'];
/** The skill each of the four places brings, if it brings one. worn: clothes, always a whole set, then two from the sack. */
export const gearSkills = (hand: Hand, worn: (string | null)[]) => [ARMS[hand] ?? null, ...worn.map((k) => (k && THINGS[k]?.skill) || null)];
/** Puts a thing in a place. The same oddity can't be in the sack twice, so it trades. */
export function packed(worn: (string | null)[], place: number, id: string | null) { const n = [...worn], was = id ? n.indexOf(id) : -1; if (was >= 0) n[was] = n[place]; n[place] = id; return n; }

/** Why b belongs beside a, or null. What a leaves behind for b comes first. */
export function goes(a: Page, b: Page): { tie: Tie; first: Page; then: Page } | null {
  if (a.id === b.id) return null;
  const ab = a.gives.find((t) => b.takes.includes(t)); if (ab) return { tie: ab, first: a, then: b };
  const ba = b.gives.find((t) => a.takes.includes(t)); return ba ? { tie: ba, first: b, then: a } : null;
}

// ---- folders: a drawer has one called Basics and a few more, side by side. Each opens after a passive in another.
/** A form he can turn into. */
export type TemperId = 'puffed' | 'hob' | 'fomor' | 'clock';
export interface Rung { name: string; text: string; /** What it costs him. */ price?: string; /** His line about it. */ line?: string; /** What he can turn into once this is his. */ form?: TemperId; /** It has words. They are drafts until George has said yes. */ written?: boolean }
/** A skill in a folder. It comes after the passive `after`. */
export interface Fruit { skill: string; after: number }
/** How a weapon is held. Some branches, and everything on them, only work with one of these. */
export type Grip = 'one' | 'two' | 'fist';
export const GRIPS: Record<Grip, { name: string; needs: string }> = { one: { name: 'One hand', needs: 'a one-handed weapon' }, two: { name: 'Two hands', needs: 'a two-handed weapon' }, fist: { name: 'Fists', needs: 'something on his fists' } };
/** What he is holding. */
export type Hand = WeaponId | 'jotunn' | 'knuckles';
export const GRIP_OF: Record<Hand, Grip> = { cleaver: 'one', sock: 'one', club: 'one', spade: 'two', hook: 'two', pick: 'two', fish: 'two', jotunn: 'two', knuckles: 'fist' };
export const handName = (h: Hand) => (h === 'knuckles' ? 'Knuckledusters' : h === 'jotunn' ? 'Jotunn Fingernail Club' : WEAPONS[h].name);
/** Which branches need what. A branch inside one of these needs it too. Fists are a kind of weapon, so his hands are never empty. */
const HOLDS: Record<string, Grip> = { 'armed/one-handed': 'one', 'armed/two-handed': 'two', 'unarmed/martial-artist': 'fist' };
export interface Limb { fruit: Fruit[];  id: string; name: string; about: string; rungs: Rung[]; /** The rung of the parent it leaves from, counted from 1. */ after: number; limbs: Limb[] }
export type TreeId = FileId;
/* A name and a teacher, then its branches: `name after n` leaves from step n of the trunk. Battering Ram, Martial Artist, Barfighting, One-handed and Scrapping are George's; the rest are stand-ins. */
const THREE = 'First branch 1, Second branch 2, Third branch 3', SHAPE: Record<TreeId, { teacher: string; about: string; limbs: string }> = {
  unarmed: { teacher: 'Countess Vane', about: 'Grows with every blow he lands himself.', limbs: 'Battering Ram 1, Martial Artist 3, Barfighting 2' }, armed: { teacher: 'Somebody armed', about: 'Grows with every swing that lands.', limbs: 'One-handed 1 (Scrapping), Two-handed 2, Third branch 3' },
  alchemy: { teacher: 'Ambrose Pell', about: 'Grows with every bottle that breaks on somebody.', limbs: 'Throwing it 1, Drinking it 2 (Deeper branch)' }, tinker: { teacher: 'Latch', about: 'Grows from traps, and hitting what is in them.', limbs: THREE },
  mend: { teacher: 'Doctor Marrow', about: 'Grows from healing, and from blows he lives through.', limbs: 'First branch 1, Second branch 2, Third branch 3, Fourth branch 1' }, trick: { teacher: 'Madame Peep', about: 'Grows from blinding, and from breaking casts.', limbs: THREE },
  lamp: { teacher: 'Widow Hob', about: 'Grows every time his gear does something.', limbs: THREE }, hob: { teacher: 'Another hob', about: 'Grows from fighting while he is big.', limbs: 'First branch 1, Second branch 2 (Fomorelin), Third branch 3' },
  arson: { teacher: 'Nobody sensible', about: 'Grows with everything he sets alight.', limbs: THREE },
  gem: { teacher: 'A full collection', about: 'Grows with every new stone he finds.', limbs: THREE },
};
export interface Tree extends Limb { teacher: string }
export const TREE_IDS = FILE_IDS;
/** Every page of every tree, by id: `fire`, `fire/second-branch`, `fire/second-branch/deeper-branch`. */
export const LIMBS: Record<string, Limb> = {};
/** What the agreed branches are about. */
const THEME: Record<string, string> = { Scrapping: 'Best when it breaks. He was born with Rusty Nail and Pot Lid.', 'Throwing it': 'Out of the bottle and onto somebody.', 'Drinking it': 'The same bottles, the other way in.', 'Two-handed': 'The weapon swings the goblin.', Barfighting: 'Better the worse it goes.', 'Martial Artist': 'Patience, from a manual with pages missing.', 'Battering Ram': 'All in the run-up.' };
/* The passives from the passive tree, folded in here with George's yes on 31 December. Every name, rule and line is still a draft.
   In step order: name | what it does | its price | his line | the form it teaches. A dash is a step nobody has written. */
const WRITTEN: Record<string, string> = {
  unarmed: `
Not Fair|Headbutt counts a trapped foe as a staggered one.||It was not a duel. It was a foot in a trap.
Kick Them Down|Every stagger lasts 1 second longer.||The floor helps.`,
  'unarmed/battering-ram': `
Running Start|The first bare-knuckle skill in every fight hits three times as hard.||Good morning.
Follow Through|After a bare-knuckle skill, his next swing comes at once and hits twice as hard.||While I was there anyway.`,
  'unarmed/barfighting': `
Bad Mood|Tantrum lasts 3 seconds longer.||I was nearly done. Then I remembered something else.
Big Mouthful|Bite can heal twice as much at a time.||Chewing is for people with time.
Grudge|Every blow he takes makes his next bare-knuckle skill 10% harder, up to twice as hard.||I keep a list. It is mostly drawings.
Sore Loser|Below half health he is always 40% faster, as if in a Tantrum.|Healing does a third less.|Winning is the only thing I am good at losing at.`,
  'unarmed/martial-artist': `
-
-
-
Fists First|Bare-knuckle skills hit 25% harder for every one he carries.|His other skills do half as much.|Hands are free. Bottles cost money.`,
  armed: `
Fourth Time Lucky|Every fourth swing hits three times as hard.||I count on my fingers. Then I use them.
Proper Edge|A sharpened skill hits two and a half times as hard, not twice.||You could shave with it. I will not.`,
  'armed/one-handed/scrapping': `
Pocketful|Pocket Sand softens one more hit.||Bigger pockets. Same sand.
Bigger Lid|Any block stays up for half a second longer.||Bigger pot, once.
Behind the Lid|For 3 seconds after any block, everything hurts half as much.||It is nice back here.
Shove|Blocking a plain blow staggers the foe for a second.||Lids go both ways.`,
  'alchemy/throwing-it': `
Warm Arm|A bottle thrown straight after another one hits 40% harder.||And another. And another.
Topped Up|Setting a burning foe alight again adds to the fire, up to three times over.||There was room.`,
  arson: `
Long Fuse|Any fire he starts burns for 4 seconds longer.||Patience. I have heard of it.`,
  'arson/first-branch': `
-
-
-
Stand Well Back|Burns hurt twice as much.|Swings do half as much.|I prefer to stand back and enjoy it.`,
  tinker: `
Quick Fingers|Tinkering skills take no time to use.||Already done. You blinked.
Spare Parts|Every tinkering skill takes 1 second off the rest of his other learnt skills.||Something is always left over. I never ask what.
Blow Harder|Patched Bellows is ready 4 seconds sooner when it bursts a burn.||Patched the patch.`,
  'tinker/first-branch': `
Bigger Teeth|Jaw Trap holds for 3 seconds longer.||Found a bigger one. It found me first.`,
  'tinker/third-branch': `
-
-
-
Perpetual Motion|Every learnt skill rests a third less.|He never swings.|Too busy to hit you. Hold on.`,
  'trick/second-branch': `
-
-
Deeper Bag|Rummage takes 3 more seconds off every rest.||There is a second bottom.`,
  mend: `
Thick Skin|Plain blows hurt 12% less.||I moisturise with gravel.
Scabs|Below half health he heals 1% every second.||Do not pick. Sell.
Stubborn|Once a fight, a blow that would finish him leaves him standing instead.||No.`,
  'mend/first-branch': `
Seconds|Grub heals twice as much.||Firsts were good. Seconds are better.
Double Stitch|Quick Stitches heals again, half as much, 4 seconds later.||The first one was for practice.
Crust|Healing he does not need is kept, up to 15% extra health.||I am saving it.
Walking Wounded|He heals from all the damage he does.|He has half as much health.|You should see the other half.`,
  'mend/second-branch': `
-
-
-
Shell|Everything hurts a third less.|Every learnt skill rests a fifth longer.|I live here now.`,
  hob: `
Puffed Up|||I am not angry. This is just how big I am.|puffed
Slow to Cool|He stays turned for 3 seconds longer.||Let me finish.
Deep Breath|Turning heals a fifth of his health.||In through the nose. Out through the wall.`,
  'hob/first-branch': `
Hobgoblin|||Mother’s side.|hob
Big Shadow|Foes swing a quarter slower while he is turned.||They needed a moment.
-
Stuck Like This|He starts every fight already turned.|The medal fills half as fast.|The wind changed.`,
  'hob/second-branch': `
Family Pride|Every block and every broken cast fills a quarter of his medal.||She would have been proud. Loudly.`,
  'hob/second-branch/fomorelin': `
Fomorelin|||Father’s side. Allegedly.|fomor`,
  'hob/third-branch': `
Clockwork Heart|||It ticks. I have decided that is good.|clock
Fresh Start|Turning takes 5 seconds off the rest of every learnt skill.||New arms. New ideas.`,
};
/** What he can turn into. One is worn at a time, as a medal that fills in a fight and goes off by itself. */
export interface Form { id: TemperId; name: string; ico: string; fills: string; does: string; price?: string; /** The only skills he has while it lasts. His four and his gear are put away. Agreed with George on 31 December, but the names are drafts. */ skills?: [string, string][]; /** Where it is learnt. */ limb: string; step: number }
export const FORMS = {
  puffed: { id: 'puffed', name: 'Puffed Up', ico: 'puffed', fills: 'Fills by itself, slowly.', does: 'For 8 seconds swings hit half as hard again and he takes a third less.', limb: 'hob', step: 1 },
  hob: { id: 'hob', name: 'Hobgoblin', ico: 'hob', fills: 'Fills from his own swings.', does: 'For 12 seconds he is a hobgoblin, with four skills of his own.', price: 'His other skills and his gear are put away until he changes back.', skills: [['Wait For It', 'A chop that hits harder the longer he winds up.'], ['Belly First', 'Takes a big move on the belly for half damage, and bounces the foe back.'], ['Mind Your Feet', 'A stamp. The next chop lands twice.'], ['Sit Down', 'Sits on the foe, which is trapped and hurt more every second.']], limb: 'hob/first-branch', step: 1 },
  fomor: { id: 'fomor', name: 'Fomorelin', ico: 'fomor', fills: 'Fills from being hit.', does: 'For 10 seconds he is a Fomorelin, with three skills of his own.', price: 'His other skills and his gear are put away until he changes back.', skills: [['Both Fists', 'Heavy, and it staggers.'], ['Pick It Up', 'Lifts the foe and hits the floor with it, bosses included. It stops a big move.'], ['Louder', 'Beats his chest. Every hit after it is stronger until he changes back.']], limb: 'hob/second-branch/fomorelin', step: 1 },
  clock: { id: 'clock', name: 'Clockwork Heart', ico: 'clock', fills: 'Fills with every skill he uses.', does: 'When it is full, every learnt skill is ready.', limb: 'hob/third-branch', step: 1 },
} satisfies Record<TemperId, Form> as Record<TemperId, Form>;
export const FORM_IDS = (SHOW.forms as TemperId[]).filter((f) => FILE_IDS.includes(FORMS[f].limb.split('/')[0] as FileId));
const RULE = ['Something simple gets a little stronger.', 'One thing now happens after another.', 'A rule changes, and it is worth building round.', 'The big one at the end. It should feel unfair.'];
const rungs = (id: string, least: number, big: boolean): Rung[] => {
  const own = WRITTEN[id]?.trim().split('\n') ?? [], n = Math.max(least, own.length);
  return Array.from({ length: n }, (_, i) => {
    if (!own[i] || own[i] === '-') return { name: `Passive ${i + 1}`, text: `To be written. ${big && i === n - 1 ? RULE[3] : RULE[i % 3]}` };
    const [name, text, price, line, form] = own[i].split('|'), F = form ? FORMS[form as TemperId] : null; return { name, text: F ? `${F.fills} ${F.does}` : text, price: F ? F.price : price || undefined, line, form: F?.id, written: true };
  });
};
export const TREES = Object.fromEntries(TREE_IDS.map((id) => {
  const S = SHAPE[id], tree: Tree = { id, name: FILES[id].name, teacher: S.teacher, about: S.about, rungs: rungs(id, 3, false), after: 0, limbs: [], fruit: [] }; LIMBS[id] = tree;
  S.limbs.split(', ').forEach((one) => { const [, name, after, deep] = /^(.*) (\d)(?: \((.*)\))?$/.exec(one)!, l: Limb = { id: `${id}/${slug(name)}`, name: name.replace('branch', 'folder'), about: THEME[name] ?? 'To be written', rungs: rungs(`${id}/${slug(name)}`, 4, true), after: +after, limbs: [], fruit: [] }; tree.limbs.push(l); LIMBS[l.id] = l;
    if (deep) { const q: Limb = { id: `${l.id}/${slug(deep)}`, name: deep.replace('branch', 'folder'), about: THEME[deep] ?? 'To be written', rungs: rungs(`${l.id}/${slug(deep)}`, 3, true), after: deep === 'Scrapping' ? 1 : 4, limbs: [], fruit: [] }; l.limbs.push(q); LIMBS[q.id] = q; } });
  return [id, tree];
})) as Record<TreeId, Tree>;
export const treeOf = (limb: string) => limb.split('/')[0] as TreeId;
export const upOf = (limb: string) => (limb.includes('/') ? limb.slice(0, limb.lastIndexOf('/')) : null);
export const under = (l: Limb): Limb[] => [l, ...l.limbs.flatMap(under)];

/** The limb each skill grows on. Those he has always known grow nowhere. */
export const GROWS: Record<string, { limb: string; after: number }> = {};
for (const [skill, s] of Object.entries(SEAT)) { const [file, at] = s.limb.split('/'); let l: Limb = TREES[file as TreeId]; if (at !== '0') for (const n of at.split('.')) l = l.limbs[+n - 1]; l.fruit.push({ skill, after: s.after }); GROWS[skill] = { limb: l.id, after: s.after }; }

/** The branch a skill belongs to, those he was born with included. */
const HOME: Record<string, string> = { 'rusty-nail': 'armed/one-handed/scrapping', 'pot-lid': 'armed/one-handed/scrapping' };
export const homeOf = (skill: string) => GROWS[skill]?.limb ?? HOME[skill] ?? null;
/** What a limb needs him to be holding, if anything. */
export const gripOf = (limb: string): Grip | null => { for (let l: string | null = limb; l; l = upOf(l)) if (HOLDS[l]) return HOLDS[l]; return null; };
export const needs = (skill: string): Grip | null => { const l = homeOf(skill); return l ? gripOf(l) : null; };
export const works = (skill: string, hand: Hand) => { const g = needs(skill); return !g || g === GRIP_OF[hand]; };
/** His four as they really count: one that needs another weapon does nothing. */
export const working = (four: (string | null)[], hand: Hand) => four.map((k) => (k && works(k, hand) ? k : null));
/** What he would hold to use a skill: what he has now if that will do, or else the first thing he owns that will. Null when he owns nothing of the kind. */
export function handFor(owned: Hand[], hand: Hand, skill: string): Hand | null { if (works(skill, hand)) return hand; return owned.find((h) => works(skill, h)) ?? null; }

export const fileOf = (p: Page) => p.file;
/** One card in a folder's line: a passive, or a skill that points can buy. Each costs a point. */
export type Entry = { rung: number } | { skill: string };
export const LINE: Record<string, Entry[]> = Object.fromEntries(Object.values(LIMBS).map((l) => [l.id, l.rungs.flatMap((g, i): Entry[] => [...((g.written || SHOW.blanks) && (!g.form || FORM_IDS.includes(g.form)) ? [{ rung: i }] : []), ...l.fruit.filter((f) => f.after === i + 1 && PAGE[f.skill].from === 'tree').sort((a, b) => +PAGE[b.skill].real - +PAGE[a.skill].real).map((f) => ({ skill: f.skill }))])]));
/** How many cards of a folder it takes to have its nth passive, or the last one shown before it. */
const upTo = (limb: string, rung: number) => LINE[limb].reduce((n, e, i) => ('rung' in e && e.rung < rung ? i + 1 : n), 0);
/** What a card is called in a save. It stays the same when cards are added round it. */
export const cardId = (limb: string, e: Entry) => ('rung' in e ? `${limb}:${slug(LIMBS[limb].rungs[e.rung].name)}` : e.skill);
export const entryName = (limb: string, e: Entry) => ('rung' in e ? LIMBS[limb].rungs[e.rung].name : PAGE[e.skill].name);
/** The folder as it says on its divider. */
export const folderName = (limb: string) => (limb.includes('/') ? LIMBS[limb].name : 'Basics');
export const foldersOf = (f: FileId) => under(TREES[f]).filter((l) => l.id === f || LINE[l.id].length || PAGES.some((p) => folderOf(p.id) === l.id));
/** The folder a skill is filed in. */
export const folderOf = (skill: string) => homeOf(skill) ?? PAGE[skill].file;
export const inFile = (f: FileId | 'gear') => PAGES.filter((p) => fileOf(p) === f);

// ---- what he has, and what may be done with it
export interface Slot { level: number }
export interface Shelf {
  known: string[]; fresh: string[]; slots: (string | null)[]; uses: Record<string, number>; /** Cards unlocked with points, by cardId. */ unlocked: string[]; /** Points he has ever had: one a level, and a few for quests. */ points: number; /** Drawers somebody has opened for him. */ met: FileId[];
  /** The one skill he is after. */ wanted: string | null; /** The level of each of his four places. */ places: number[]; /** What studying gives. */ notes: number; /** Rare things kept for a breakpoint. */ rare: string[]; /** What is in his hand, and what could be. */ hand: Hand; owned: Hand[]; /** His clothes, then two things from his sack, and what else he has found. */ worn: (string | null)[]; things: string[]; /** What he turns into, if anything. */ form: TemperId | null; /** Who sets it off once it is full: the player, or the goblin by himself. */ auto: 'tap' | 'every' | 'boss';
}
export const total = (l: Limb) => under(l).reduce((n, q) => n + LINE[q.id].length, 0);
export const takenIn = (s: Shelf, l: Limb) => under(l).reduce((n, q) => n + LINE[q.id].filter((e) => s.unlocked.includes(cardId(q.id, e))).length, 0);
/** How many cards from the top of a folder are his, so also which comes next. */
export const upNext = (s: Shelf, id: string) => { const i = LINE[id].findIndex((e) => !s.unlocked.includes(cardId(id, e))); return i < 0 ? LINE[id].length : i; };
/** Points not spent yet. One pool, for every drawer. */
export const spare = (s: Shelf) => s.points - s.unlocked.length;
export const met = (s: Shelf, f: FileId) => s.met.includes(f);
/** What foes, people and finds teach stays off every page until it is his. Only what a tree gives by itself can be seen coming. */
export const shown = (s: Shelf, p: Page) => s.known.includes(p.id) || (p.from === 'tree' && p.file !== 'gear' && open(s, p.file));
/** A hidden drawer is on no page at all until something he did has opened it. */
export const open = (s: Shelf, f: FileId) => !FILES[f].hidden || met(s, f);
/** A folder is reached once the passive it comes after is his. */
export const reached = (s: Shelf, id: string) => { const up = upOf(id); return !up || upNext(s, up) >= upTo(up, LIMBS[id].after); };
/** Whether a card can be unlocked now, points aside: 'his', 'next', or what has to come first. */
export function standing(s: Shelf, id: string, i: number): 'his' | 'next' | { after: string; folder?: string; meet?: boolean } {
  const n = upNext(s, id), up = upOf(id); if (s.unlocked.includes(cardId(id, LINE[id][i]))) return 'his'; if (!met(s, treeOf(id))) return { after: TREES[treeOf(id)].teacher, meet: true };
  if (i > n) return { after: entryName(id, LINE[id][i - 1]) }; return reached(s, id) ? 'next' : { after: entryName(up!, LINE[up!][upTo(up!, LIMBS[id].after) - 1]), folder: folderName(up!) };
}
/** Unlocks the next card in a folder for a point, and says which it was. */
export function unlock(s: Shelf, id: string): Entry | null {
  const n = upNext(s, id), e = LINE[id][n]; if (!e || standing(s, id, n) !== 'next' || spare(s) < 1) return null; s.unlocked.push(cardId(id, e));
  if ('skill' in e) learn(s, e.skill); else s.form ??= LIMBS[id].rungs[e.rung].form ?? null; return e;
}
/** Whether he has learnt a form. */
export const canTurn = (s: Shelf, id: TemperId) => FORM_IDS.includes(id) && s.unlocked.includes(cardId(FORMS[id].limb, { rung: FORMS[id].step - 1 }));
/** The form if it is his, or else none. */
export const hisForm = (s: Shelf, id: TemperId | null | undefined) => (id && canTurn(s, id) ? id : null);
/** Why the last card of a folder can't be given back, or null if it can. */
export function stuck(s: Shelf, id: string): string | null {
  const e = LINE[id][upNext(s, id) - 1]; if (!e) return 'Nothing to give back.'; if ('skill' in e) return s.slots.includes(e.skill) ? `He is using ${PAGE[e.skill].name}. Swap it out first.` : null;
  const q = LIMBS[id].limbs.find((x) => upTo(id, x.after) >= upNext(s, id) && takenIn(s, x) > 0); return q ? `${folderName(q.id)} hangs on it. Give that back first.` : null;
}
/** Gives the last card back, and the point with it. */
export function giveBack(s: Shelf, id: string) { if (stuck(s, id)) return false; const e = LINE[id][upNext(s, id) - 1]; s.unlocked = s.unlocked.filter((k) => k !== cardId(id, e)); if ('skill' in e) { s.known = s.known.filter((k) => k !== e.skill); s.fresh = s.fresh.filter((k) => k !== e.skill); } s.form = hisForm(s, s.form); return true; }
/** The four as they would be with a skill in a slot. One already in another slot trades places. */
export function withIn(slots: (string | null)[], id: string, slot: number) { const n = [...slots], was = n.indexOf(id); if (was >= 0) n[was] = n[slot]; n[slot] = id; return n; }
export function use(s: Shelf, id: string, slot: number) { if (!s.known.includes(id) || !(slot in s.slots)) return false; s.slots = withIn(s.slots, id, slot); return true; }
/** How many of his four a skill goes with. */
export const fits = (s: Shelf, p: Page) => s.slots.filter((k) => k && k !== p.id && goes(PAGE[k], p)).length;
/** Finds by name, by what it says, by where it is from and by what it leaves behind. Names first. */
export function find(q: string, among: Page[]) {
  const w = q.toLowerCase().replace(/’/g, "'").split(/\s+/).filter(Boolean); if (!w.length) return [];
  const plain = (t: string) => t.toLowerCase().replace(/’/g, "'");
  return among.map((p) => { const n = plain(p.name), all = plain([p.name, p.text, p.where, FROMS[p.from], p.file === 'gear' ? '' : FILES[p.file].name, ...[...p.gives, ...p.takes].map((t) => TIES[t].name)].join(' ')); return { p, k: w.every((x) => n.startsWith(x)) ? 3 : w.every((x) => n.includes(x)) ? 2 : w.every((x) => all.includes(x)) ? 1 : 0 }; }).filter((x) => x.k).sort((a, b) => b.k - a.k).map((x) => x.p);
}

// ---- working towards something: the one path to it, and nothing else
export type Step = { done: boolean } & ({ do: 'meet'; file: FileId } | { do: 'unlock'; limb: string; n: number });
/** Everything between him and a skill that points can buy, in order, what is behind him included. */
export function pathTo(s: Shelf, id: string): Step[] {
  if (PAGE[id].from !== 'tree') return []; const home = GROWS[id].limb, file = treeOf(home), out: Step[] = [{ do: 'meet', file, done: met(s, file) }], chain: [string, number][] = [[home, LINE[home].findIndex((e) => 'skill' in e && e.skill === id) + 1]];
  for (let l = home, up = upOf(l); up; l = up, up = upOf(l)) chain.unshift([up, upTo(up, LIMBS[l].after)]);
  for (const [limb, n] of chain) for (let i = 0; i < n; i++) out.push({ do: 'unlock', limb, n: i, done: s.unlocked.includes(cardId(limb, LINE[limb][i])) });
  return out;
}
export const stepsLeft = (s: Shelf, id: string) => pathTo(s, id).filter((q) => !q.done && q.do === 'unlock').length;
export function learn(s: Shelf, id: string) { if (s.known.includes(id)) return false; s.known.push(id); s.fresh.unshift(id); if (s.wanted === id) s.wanted = null; return true; }
/** Spends his points on the way to what he wants. Returns the skills that brought. */
export function settle(s: Shelf): string[] { const news: string[] = []; if (s.wanted) for (const q of pathTo(s, s.wanted)) if (!q.done) { if (q.do === 'meet') break; const e = unlock(s, q.limb); if (!e) break; if ('skill' in e) news.push(e.skill); } return news; }
export function want(s: Shelf, id: string | null) { if (id && (s.known.includes(id) || PAGE[id].from !== 'tree' || !shown(s, PAGE[id]))) return []; s.wanted = id; return settle(s); }

/** What somebody might be after, in their own words. */
export const WISHES: { id: string; say: string; ico: string; fit(p: Page, s: Shelf): boolean }[] = [
  { id: 'mates', say: 'Goes with his four', ico: 'goblin', fit: (p, s) => fits(s, p) > 0 },
  { id: 'burn', say: 'More fire', ico: 'kindle', fit: (p) => p.file === 'alchemy' || p.file === 'arson' || p.gives.includes('burn') || p.takes.includes('burn') },
  { id: 'live', say: 'Staying alive', ico: 'snack', fit: (p) => p.file === 'mend' || p.gives.includes('soft') },
  { id: 'big', say: 'One huge hit', ico: 'boss', fit: (p) => p.gives.includes('sharp') || p.takes.includes('sharp') || p.takes.includes('stagger') },
  { id: 'hold', say: 'Holding them still', ico: 'frost', fit: (p) => p.gives.includes('trap') || p.takes.includes('trap') },
  { id: 'wait', say: 'Stopping big moves', ico: 'clock', fit: (p) => p.gives.includes('wait') || p.gives.includes('stagger') },
  { id: 'quick', say: 'Going faster', ico: 'frenzy', fit: (p) => p.gives.includes('quick') },
  { id: 'lamp', say: 'More from his gear', ico: 'sack', fit: (p) => p.gives.includes('lamp') || p.file === 'lamp' },
];
/** What he has not got that answers a wish and can be seen coming, nearest first. */
export const answers = (s: Shelf, wish: string) => { const w = WISHES.find((x) => x.id === wish)!; return PAGES.filter((p) => p.from === 'tree' && shown(s, p) && !s.known.includes(p.id) && w.fit(p, s)).map((p) => ({ p, left: stepsLeft(s, p.id) })).sort((a, b) => a.left - b.left || fits(s, b.p) - fits(s, a.p)); };

// ---- his four places grow too, whatever is in them
export const PLACE_TOP = 15;
/** Every fifth level needs something rare, and changes what the place does. */
export const BREAKS: Record<number, { thing: string; from: string; does: string }> = {
  5: { thing: 'The Sexton’s Ledger', from: 'The Sexton has it', does: 'Whatever is in this place is ready when a fight starts.' }, 10: { thing: 'A Page the Undertow Swallowed', from: 'The Undertow has it', does: 'Whatever is in this place rests a fifth less.' }, 15: { thing: 'The Last Chapter', from: 'The end of somebody’s questline', does: 'Whatever is in this place happens twice, once a fight.' },
};
export const placeCost = (level: number) => Math.round(12 * 1.32 ** (level - 1));
export function raise(s: Shelf, slot: number) { const n = s.places[slot], b = BREAKS[n + 1]; if (n >= PLACE_TOP || s.notes < placeCost(n) || (b && !s.rare.includes(b.thing))) return false; s.notes -= placeCost(n); if (b) s.rare.splice(s.rare.indexOf(b.thing), 1); s.places[slot]++; return true; }

// ---- until a skill has rules of its own, one that has stands in for it when his four are measured
const REAL = Object.fromEntries(SKILL_IDS.map((k) => [slug(SKILLS[k].name), k])) as Record<string, SkillId>;
export const built = (id: string) => REAL[id] !== undefined;
const LIKE: [(p: Page) => boolean, SkillId[]][] = [
  [(p) => p.file === 'mend' && p.takes.includes('burn'), ['bite', 'snack']], [(p) => p.file === 'mend', ['snack', 'bite']], [(p) => p.file === 'mend' && p.gives.includes('stagger'), ['guard', 'sand']], [(p) => p.gives.includes('burn') && p.takes.includes('burn'), ['coals', 'kindle']], [(p) => p.gives.includes('burn'), ['kindle', 'coals']], [(p) => p.takes.includes('burn'), ['gale', 'bite', 'coals']],
  [(p) => p.gives.includes('trap'), ['frost', 'anchor']], [(p) => p.takes.includes('trap'), ['skulls', 'grave']], [(p) => p.gives.includes('sharp'), ['sharpen', 'change']], [(p) => p.gives.includes('stagger'), ['sand', 'anchor', 'bonk']], [(p) => p.gives.includes('wait'), ['anchor', 'reel']], [(p) => p.gives.includes('quick'), ['frenzy', 'rummage']], [(p) => p.gives.includes('soft'), ['sand', 'anchor']],
  [(p) => p.gives.includes('lamp'), ['grave', 'rummage']], [(p) => p.takes.includes('stagger'), ['bonk', 'skulls']], [(p) => p.takes.includes('quick'), ['change', 'frenzy']], [() => true, ['skulls', 'bonk', 'change', 'grave', 'reel']],
];
/** Which built skill plays each of the four, never the same one twice. */
export function playedBy(four: (string | null)[]): (SkillId | null)[] {
  const used = new Set(four.map((k) => k && REAL[k]).filter(Boolean)); return four.map((k) => { if (!k) return null; if (REAL[k]) return REAL[k]; for (const [is, ids] of LIKE) if (is(PAGE[k])) for (const x of ids) if (!used.has(x)) { used.add(x); return x; } return null; });
}

// ---- what is known of a boss before he goes in. It never says what to bring.
export const BRIEFS = {
  watchman: { name: 'The Sexton', says: 'Someone is very sorry.', does: ['Every ten seconds or so he raises his spade, then brings it down once. It lands like five ordinary blows.'], word: 'They say he only ever failed to bury the cook’s boy, who wore a pot on his head and would not say why.' },
  ferryman: { name: 'The Undertow', says: 'Low tide. Good time to cross.', does: ['It takes hold for four seconds, hurting him and healing itself all the while.', 'Now and then a wave comes down in one heavy blow.'], word: 'Old ferrymen never crossed without a fistful of the beach. It has very large eyes.' },
  toad: { name: 'The Takings', says: 'Unattended money.', does: ['It is covered in coins, and they turn more than half of every blow.', 'If it loses its footing, the coins slide off for a few seconds.', 'It has one enormous slap, and it is slow to start.'], word: 'A full purse is only hard while it is standing up.' },
  moth: { name: 'The Old Growth', says: 'Just a tree.', does: ['Whatever is cut off it grows back.', 'It drinks light for four seconds, and heals on it.', 'It falls on people, once in a while, on purpose.'], word: 'The lamplighters will not go near it. It asked them not to.' },
} as const;
export type BossId = keyof typeof BRIEFS;
