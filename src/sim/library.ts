import { FOES, REGIONS, type RegionId, SKILLS, SKILL_IDS, type SkillId } from './data';
import { type Grip, type ItemId, type Kit, ITEMS } from './hoard';

/* The filing cabinet: drawers, each one sort of goblin he is, with folders inside. A folder is a line of cards, passives and skills, unlocked in order with points from levelling.
   A SKILL APPEARS BY ITSELF ONCE IT IS IN THE GAME: the moment data.ts has one of the same name. Until then it waits in BOOK and is on no page, and neither is a folder or a drawer with nothing in it. */
export type FileId = 'unarmed' | 'armed' | 'alchemy' | 'tinker' | 'mend' | 'hob' | 'arson' | 'gem';
/** Bare-knuckle, Armed, Alchemy, Tinkering and Bonesetter are settled with George, and so is a hidden one opened by something he did. */
export const FILES: Record<FileId, { name: string; ico: string; about: string; /** On no page until he has opened it. */ hidden?: string }> = {
  unarmed: { name: 'Bare-knuckle', ico: 'fight', about: 'Fists, forehead, and falling on people.' }, armed: { name: 'Armed', ico: 'cleaver', about: 'Anything with a handle, and plenty without.' },
  alchemy: { name: 'Alchemy', ico: 'kindle', about: 'Bottles, and what is in them.' }, tinker: { name: 'Tinkering', ico: 'tinker', about: 'Traps, bellows and other engineering.' },
  mend: { name: 'Bonesetter', ico: 'snack', about: 'Keeping most of him on the inside.' }, hob: { name: 'Hobgoblin', ico: 'hob', about: 'What he does when he is no longer small.', hidden: 'something to turn into' },
  arson: { name: 'Arsonist', ico: 'coals', about: 'Fire doesn’t take sides.', hidden: 'a fire bottle and the bellows' },
  gem: { name: 'Gem Wizard', ico: 'pick', about: 'He licked fifty kinds of rock, and one licked back.', hidden: 'fifty kinds of rock' },
};

/** What one skill leaves behind for another. `gives` and `takes` are what "goes with" is worked out from. */
export type Tie = 'burn' | 'trap' | 'stagger' | 'soft' | 'sharp' | 'quick' | 'wait' | 'low';
export const TIES: Record<Tie, { name: string }> = { burn: { name: 'Burning' }, trap: { name: 'Trapped' }, stagger: { name: 'Staggered' }, soft: { name: 'Softened' }, sharp: { name: 'Sharpened' }, quick: { name: 'Quicker rest' }, wait: { name: 'Held back' }, low: { name: 'Nearly dead' } };
export type From = 'always' | 'depth' | 'foe' | 'boss' | 'item' | 'deed' | 'tree';
export const FROMS: Record<From, string> = { always: 'With levels', depth: 'Found in the depths', foe: 'Foes', boss: 'Bosses', item: 'Rare things', deed: 'Things he did', tree: 'Points' };
export interface Page { id: string; name: string; file: FileId; ico: string; from: From; where: string; /** The level that brings it, for those that come by themselves. */ level?: number; /** The skill in data.ts. */ skill: SkillId; gives: Tie[]; takes: Tie[]; text: string; /** One dry line about it. Drafts until George has said yes. */ line?: string }

/* name | picture | from | where | gives | takes | folder:step | what it does | its line. Folders are counted: 0 is Basics, 1.1 the first folder inside the first. */
const BOOK: Record<FileId, string> = {
  unarmed: `
Headbutt|bonk|always|||stagger,sharp||A run-up and a forehead. Hits twice as hard on a staggered foe.
Tantrum|frenzy|depth||quick|||Swing, cast and recover 40% faster for 6 seconds.
Bite|bite|foe|Blocked Drain||burn|3:2|Heals half the damage it does. Twice that from a burning foe.
Hold My Drink|drink|deed|Won a fight on his last tenth of health|low||3:1|Takes the next hit in full, then pays back double what it cost him.|Careful. It is nearly full.
The Five Slaps|slaps|deed|Doctor Marrow’s manual||wait|2:1|Each use is the next slap in the set, and the fifth is enormous. A big move from the foe starts him over.|Page six is missing.
Standing Very Still|still|deed|Left him alone for eight hours in all|sharp||2:0|Does nothing for 3 seconds. The next skill then happens twice, unless it is a block.|This is the difficult part.
Last Rites|rites|depth|||trap|1:2|Reads one line from a huge holy book and drops it on the foe. Hits two and a half times as hard on a trapped foe.|Do you see the light?
Collection Plate|plate|depth||wait||1:3|Holds out the plate for 5 seconds. Every hit knocks a coin onto it, then he hits with the plate, harder for every coin.|Donations are welcome.
Run-Up|run|depth|||trap,stagger|1:1|Hits harder the longer the foe has been trapped or staggered.|Bit further. Bit further.
Next, Please|next|deed|Finished ten foes with Headbutt|stagger||1:4|A finishing charge knocks the body into the next foe, which starts hurt and staggered.|Form a queue.`,
  armed: `
Rusty Nail|nail|always|Born with it|sharp|||A quick weak jab that leaves a nail in, up to five. The next Headbutt or heavy hit drives them all in.|Free with every plank.
Pot Lid|guard|always||stagger|||Blocks for a moment. Block a red cast to stagger the foe.|Dented by experts.
Pocket Sand|sand|deed|Was caught by three violet moves|stagger,soft||1.1:0|Breaks a violet cast and staggers the foe. Its next hit does 60% less.|Locally sourced.
Low Blow|low|deed|Hit foes ten times as they wound up a big move|||1.1:1|Three times as hard while the foe is winding up a big move. It does not stop the move.|It was left unattended.
Souvenir|keep|deed|Blocked ten big moves|||1.1:2|After a blocked big move, snaps a bit off the foe and hits it with that. What happens depends on the bit.|Something to remember you by.
Last Straw|straw|deed|Mended three broken weapons|quick||1.1:3|Breaks his weapon over the foe for a huge hit, and sets off the weapon’s own skill. For 8 seconds Scrapping skills recover twice as fast and his swings are feeble.|It was nearly broken anyway.
Lean On It|lean|deed|Fell five times|soft,sharp||2:1|Blocks for a moment, a red cast included. His next swing hits four times as hard.|I am not hiding. I am resting.
Timber|timber|deed|Dug fifty times||trap,stagger|2:2|A slow, enormous overhead blow. On a trapped or staggered foe it lands at once.|Mind your everything.
Round and Round|spin|deed|Finished fifty foes with a two-handed weapon|||2:3|Spins, and every turn hits harder. Then he is dizzy for 2 seconds.|I would like to get off.
It’s Stuck|stuck|deed|Hit a foe in a shell ten times|sharp||2:4|Leaves his weapon in the foe for 6 seconds. No swings, but his other skills hit half as hard again. Then he wrenches it out.|It was like that when I got here.`,
  alchemy: `
Lit Bottle|kindle|always||burn|||Throws burning lamp oil. The foe burns for 6 seconds.
Glue Pot|glue|deed|Gathered fifty times away from Tallow Quay|trap||1:1|Holds the foe. The next hit sticks, and lands again when the glue gives.|Do not touch your face.
Bad Eggs|eggs|foe|Beat The Canary twenty times|wait|burn|1:3|Slows the wind-up of a big move. On a burning foe they go off.|Laid some time ago.
Wrong Bottle|wrong|deed|Threw three kinds in one fight|||1:4|Throws whatever comes to hand, then something else a second later. It could be any bottle there is, even one he cannot make yet.|They all had labels once.
Swig|swig|deed|Threw fifty bottles|||2:1|Drinks whatever he threw last. Fire: he breathes it. Glue: nothing can knock him about. Eggs: a burp that staggers.|Waste not.`,
  tinker: `
Patched Bellows|gale|depth|||burn||Bursts any burn into one big flare.
Shortcut|hole|depth||stagger|||Dives down a hole as a violet move comes, and comes up under the foe. Breaks the move and staggers.|Goblin, uh, finds a way.
Load-Bearing|prop|depth|||||Wedges a pit prop under the roof and boots it out. A slab drops on the foe, and a lump more every 4 seconds for the rest of the fight.|Well, there’s your problem.
Jackpot|jackpot|depth|||burn,trap,stagger||Pulls the lever. A reel lights for each of burning, trapped and staggered: one is a decent hit, two a big one, three his biggest. No luck in it.|The house always wins. I am the house.
Bigger Fish|bigger|depth|||||Rings a dinner bell. An enormous mouth leans in out of the water and takes one bite.|There’s always a bigger one.
Jaw Trap|frost|depth||trap|||Traps the foe for 5 seconds. Everything it does is 40% slower.
Sharpen|sharpen|boss|The Sexton|sharp||2:1|The next skill that does damage hits twice as hard.
Rummage|rummage|boss|The Undertow|quick||2:2|Turns out the sack. The other skills are ready 6 seconds sooner.
Wind-Up Rat|rat|always|Born with it||quick||Gnaws at the foe until it winds down. Every other skill he uses winds it up again.|I did not build in the biting.
Tripwire|wire|deed|Trapped twenty-five foes|stagger||1:1|Set in advance. When the foe starts a big move, it stops the move and staggers.|Watch your step. Or do not.
Kettle|kettle|deed|Cooked ten suppers||burn|0:2|Left to boil, and the longer it is left the bigger the bang. It boils twice as fast if the foe is on fire.|Nearly ready.
Loose Screw|screw|deed|Had two contraptions out at once|||0:3|Kicks whatever he has built, and it goes off all at once.|It needed a firm hand.`,
  mend: `
Quick Stitches|snack|depth|||||Heals a fifth of his health.
Bad Mushroom|shroom|depth|||||Heals three tenths of his health. For 5 seconds he sees double, and so does the foe: every swing lands twice.|This is a bad trip. For you.
Wake the Neighbours|knock|depth||trap|||Hammers on a coffin lid, and hands come up and hold the foe for 3 seconds. Each knock in the same fight brings more hands and a longer hold.|We have been trying to reach you about your coffin’s extended warranty.
Gone to Seed|seed|depth||wait|||Plants a seed in the foe. Every third hit it grows and heals him a little, and at full size it bursts for a huge hit.|Talk to it. It helps.
Dead Ringer|ringer|depth|||||Stands up a scarecrow dressed as him. It takes the foe’s next two big blows.|It’s what he would have wanted.
Miracle|miracle|depth|||||The first time he falls, he gets up again on two fifths of his health. Then it rests for a minute and a half.|I got bored.`,
  hob: ``,
  arson: `
Mild Pepper|pepper|depth||burn|||Eats a pepper and spits one quick fireball. The foe burns for 4 seconds.|Who said that was mild?
Kindling|log|depth||burn|burn||Feeds a burn that is going: 3 seconds longer and a quarter hotter, up to three times as hot.|Just one more log.
Hot Coals|coals|foe|Candle End|burn|burn|0:1|Doubles a burn that is already going and starts its time again.
Also On Fire|alight|deed|Set a hundred foes alight|burn,low||0:1|He burns, and slowly loses health. His swings burn too, and whatever hits him catches fire.|This was planned.
Put It Out|douse|deed|Gathered twenty times at Tallow Quay|wait|burn|0:1|Smothers the flames. The smoke makes the foe’s next two attacks miss.|I can explain.
Everything Burns|blaze|deed|Won with the rat, the glue and a fire all going|burn|burn|0:2|Lights whatever is about: the rat, the glue, the kettle, the nails.|Well. That was everything.`,
  gem: ``,
};
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const SKILL_OF = Object.fromEntries(SKILL_IDS.map((k) => [slug(SKILLS[k].name), k])) as Record<string, SkillId>, SEAT: Record<string, { limb: string; after: number }> = {};
export const PAGES: Page[] = (Object.keys(BOOK) as FileId[]).flatMap((file) => BOOK[file].trim().split('\n').filter((l) => SKILL_OF[slug(l.split('|')[0])]).map((l) => {
  const [name, ico, from, where, gives, takes, at, words, line] = l.split('|'), ties = (t: string) => (t ? (t.split(',') as Tie[]) : []), id = slug(name), skill = SKILL_OF[id], S = SKILLS[skill], level = from === 'always' ? S.unlock || 1 : undefined;
  if (at) SEAT[id] = { limb: `${file}/${at.split(':')[0]}`, after: +at.split(':')[1] };
  return { id, name, file, ico, from: from as From, where: level ? (level > 1 ? `Comes at level ${level}` : 'He has always done this') : S.at ? `${REGIONS.find((r) => r.id === S.at!.place)!.name}, depth ${S.at.depth}` : S.from ? `From ${FOES[S.from].name}` : S.deed ?? (where || 'Unlocked with a point'), level, skill, gives: ties(gives), takes: ties(takes), text: words, line: line || undefined };
}));
export const PAGE: Record<string, Page> = Object.fromEntries(PAGES.map((p) => [p.id, p]));
/** The page of a skill in data.ts, if the cabinet has one. */
const PAGE_FOR = new Map(PAGES.map((p) => [p.skill, p]));
export const pageOf = (skill: SkillId): Page | undefined => PAGE_FOR.get(skill);
/** The skills that come by themselves by a level. */
export const byLevel = (level: number) => PAGES.filter((p) => p.level && p.level <= level).map((p) => p.id);

// ---- what kind of thing a skill is, and what it leaves on a foe or wants to find there
/** Every skill is one of four kinds, and the kind is the shape of its medal everywhere. */
export type Kind = 'setup' | 'payoff' | 'answer' | 'keep';
export const KINDS: Record<Kind, { name: string; does: string }> = { setup: { name: 'Sets up', does: 'Leaves the foe in a state that something else wants.' }, payoff: { name: 'Cashes in', does: 'Hits far harder on a foe in the right state.' }, answer: { name: 'Answers', does: 'Stops a big move.' }, keep: { name: 'Keeps him going', does: 'Heals him, or readies his other skills sooner.' } };
/** The four states a player can see on a foe. The other ties stay in the sentence. */
export const SEALS = ['burn', 'trap', 'stagger', 'sharp'] as const;
export type Seal = (typeof SEALS)[number];
const seals = (l: Tie[]) => SEALS.filter((t) => l.includes(t));
export const leaves = (p: Page): Seal[] => seals(p.gives), wants = (p: Page): Seal[] => seals(p.takes);
/** The cast it stops, by the colour the foe shows. */
export const stops = (p: Page): 'red' | 'violet' | null => (/violet cast/.test(p.text) ? 'violet' : /red cast|big move, it stops/.test(p.text) ? 'red' : null);
/** Where the rule of thumb below is wrong. */
const KIND: Record<string, Kind> = { 'mild-pepper': 'setup', kindling: 'setup', shortcut: 'answer', 'last-rites': 'payoff', 'bad-mushroom': 'keep', 'wake-the-neighbours': 'setup', 'load-bearing': 'setup', 'gone-to-seed': 'setup', 'collection-plate': 'setup', 'dead-ringer': 'answer', miracle: 'keep', 'bigger-fish': 'payoff', jackpot: 'payoff', 'low-blow': 'payoff', souvenir: 'payoff', 'run-up': 'payoff', 'also-on-fire': 'setup', 'put-it-out': 'answer', 'everything-burns': 'payoff', 'next-please': 'payoff', kettle: 'payoff', 'loose-screw': 'payoff', bite: 'keep', 'hold-my-drink': 'answer', tripwire: 'answer', 'hot-coals': 'payoff', 'it-s-stuck': 'setup', 'wind-up-rat': 'keep', swig: 'keep', 'jaw-trap': 'setup' };
export const kindOf = (p: Page): Kind => KIND[p.id] ?? (SKILLS[p.skill].rules.includes('counter') ? 'answer' : wants(p).length ? 'payoff' : leaves(p).length ? 'setup' : SKILLS[p.skill].power === 'none' ? 'keep' : 'payoff');
/** Who among a set of skills meets a seal on this one: those that want what it leaves, or leave what it wants. */
export const meets = (p: Page, t: Seal, way: 'leaves' | 'wants', among: (string | null)[]) => among.filter((k): k is string => !!k && k !== p.id && !!PAGE[k]).map((k) => PAGE[k]).filter((q) => (way === 'leaves' ? wants(q) : leaves(q)).includes(t));
/** Where a skill is found, if it is found somewhere: its own depth, its boss's first landing, or where its foe is first met. */
export function siteOf(p: Page): { place: RegionId; depth: number } | null {
  const S = SKILLS[p.skill]; if (S.at) return S.at; if (!S.from) return null; const boss = REGIONS.find((r) => r.boss === S.from); if (boss) return { place: boss.id, depth: 5 };
  const r = REGIONS.find((x) => x.foes.includes(S.from!) || x.later?.[S.from!]); return r ? { place: r.id, depth: r.later?.[S.from] ?? r.foes.indexOf(S.from) + 1 } : null;
}

/** Why b belongs beside a, or null. What a leaves behind for b comes first. */
export function goes(a: Page, b: Page): { tie: Tie; first: Page; then: Page } | null {
  if (a.id === b.id) return null;
  const ab = a.gives.find((t) => b.takes.includes(t)); if (ab) return { tie: ab, first: a, then: b };
  const ba = b.gives.find((t) => a.takes.includes(t)); return ba ? { tie: ba, first: b, then: a } : null;
}

// ---- folders: a drawer has one called Basics and a few more, side by side. Each opens after a passive in another.
/** A form he can turn into. */
export type TemperId = 'hob' | 'fomor';
export interface Rung { name: string; text: string; /** What it costs him. */ price?: string; /** His line about it. */ line?: string }
/** A skill in a folder. It comes after the passive `after`. */
export interface Fruit { skill: string; after: number }
/** How a weapon is held. Some folders, and everything in them, only work with one of these. */
export const GRIPS: Record<Grip, { name: string; needs: string }> = { one: { name: 'One hand', needs: 'a one-handed weapon' }, two: { name: 'Two hands', needs: 'a two-handed weapon' }, fist: { name: 'Fists', needs: 'something on his fists' } };
export const gripHeld = (hand: ItemId): Grip => ITEMS[hand].grip ?? 'one';
/** Which folders need what. A folder inside one of these needs it too. Fists are a kind of weapon, so his hands are never empty. */
const HOLDS: Record<string, Grip> = { 'armed/one-handed': 'one', 'armed/two-handed': 'two', 'unarmed/martial-artist': 'fist' };
export interface Limb { id: string; name: string; about: string; rungs: Rung[]; fruit: Fruit[]; /** The passive of the folder above that it opens after, counted from 1. */ after: number; limbs: Limb[] }
/* `Name after n` opens after the nth passive of Basics; one in brackets is inside it. George named Battering Ram, Martial Artist, Barfighting, One-handed, Two-handed and Scrapping. The rest are drafts. */
const SHAPE: Record<FileId, string> = {
  unarmed: 'Battering Ram 1, Martial Artist 1, Barfighting 1', armed: 'One-handed 1 (Scrapping), Two-handed 1', alchemy: 'Throwing It 1, Drinking It 1', tinker: 'Traps 1, Odds and Ends 2',
  mend: 'Second Helpings 1', hob: 'Mother’s Side 1, Father’s Side 2', arson: '', gem: '',
};
/** Every folder, by id: `armed`, `armed/one-handed`, `armed/one-handed/scrapping`. */
export const LIMBS: Record<string, Limb> = {};
/** What the folders are about. */
const THEME: Record<string, string> = { Scrapping: 'Best when it breaks. He was born with a pot lid.', 'Throwing It': 'Out of the bottle and onto somebody.', 'Drinking It': 'The same bottles, the other way in.', 'Two-handed': 'The weapon swings the goblin.', Barfighting: 'Better the worse it goes.', 'Martial Artist': 'Patience, from a manual with pages missing.', 'Battering Ram': 'All in the run-up.', Traps: 'Something for them to stand on.', 'Odds and Ends': 'Files, spares, and the bottom of the sack.', 'Second Helpings': 'Whatever keeps him going, twice.', 'Mother’s Side': 'The big, slow half of the family.', 'Father’s Side': 'The very big half. Allegedly.' };
/* The passives. Every name, rule and line is a draft until George has said yes, but he has agreed to have them here.
   In order: name | what it does | its price | his line. One with a price comes last in its folder, so that it can always be given back. */
const WRITTEN: Record<string, string> = {
  'unarmed': `
Kick Them Down|Every stagger lasts 1 second longer.||The floor helps.`,
  'unarmed/battering-ram': `
Running Start|The first bare-knuckle skill in every fight hits three times as hard.||Good morning.
Follow Through|After a bare-knuckle skill, his next swing comes at once and hits twice as hard.||While I was there anyway.`,
  'unarmed/barfighting': `
Grudge|Every blow he takes makes his next bare-knuckle skill 10% harder, up to twice as hard.||I keep a list. It is mostly drawings.
Sore Loser|Below half health he is always 40% faster, as if in a Tantrum.|Healing does a third less.|Winning is the only thing I am good at losing at.`,
  'unarmed/martial-artist': `
Fists First|Bare-knuckle skills hit 25% harder for every one he carries.|His other skills do half as much.|Hands are free. Bottles cost money.`,
  'armed': `
Fourth Time Lucky|Every fourth swing hits three times as hard.||I count on my fingers. Then I use them.`,
  'armed/one-handed/scrapping': `
Bigger Lid|Any block stays up for half a second longer.||Bigger pot, once.
Behind the Lid|For 3 seconds after any block, everything hurts half as much.||It is nice back here.
Shove|Blocking a plain blow staggers the foe for a second.||Lids go both ways.`,
  'alchemy/throwing-it': `
Topped Up|Setting a burning foe alight again adds to the fire, up to three times over.||There was room.
Warm Arm|A bottle thrown straight after another one hits 40% harder.||And another. And another.`,
  'tinker': `
Quick Fingers|Tinkering skills take no time to use.||Already done. You blinked.
Spare Parts|Every tinkering skill takes 1 second off the rest of his other learnt skills.||Something is always left over. I never ask what.`,
  'tinker/odds-and-ends': `
Perpetual Motion|Every learnt skill rests a third less.|He never swings.|Too busy to hit you. Hold on.`,
  'mend': `
Thick Skin|Plain blows hurt 12% less.||I moisturise with gravel.
Scabs|Below half health he heals 1% every second.||Do not pick. Sell.
Stubborn|Once a fight, a blow that would finish him leaves him standing instead.||No.
Shell|Everything hurts a third less.|Every learnt skill rests a fifth longer.|I live here now.`,
  'mend/second-helpings': `
Seconds|Grub heals twice as much.||Firsts were good. Seconds are better.
Crust|Healing he does not need is kept, up to 15% extra health.||I am saving it.
Walking Wounded|He heals from all the damage he does.|He has half as much health.|You should see the other half.`,
  'hob': `
Slow to Cool|He stays turned for 3 seconds longer.||Let me finish.
Deep Breath|Turning heals a fifth of his health.||In through the nose. Out through the wall.
Fresh Start|Turning takes 5 seconds off the rest of every learnt skill.||New arms. New ideas.`,
  'hob/mother-s-side': `
Big Shadow|Foes swing a quarter slower while he is turned.||They needed a moment.
Stuck Like This|He starts every fight already turned.|The medal fills half as fast.|The wind changed.`,
  'hob/father-s-side': `
Family Pride|Every block and every broken cast fills a quarter of his medal.||She would have been proud. Loudly.`,
  'arson': `
Long Fuse|Any fire he starts burns for 4 seconds longer.||Patience. I have heard of it.
Pass It On|A foe that dies burning passes the fire to the next, at full strength.||Sharing is important.
Stand Well Back|Burns hurt twice as much.|Swings do half as much.|I prefer to stand back and enjoy it.`,
};
/** Passives with nothing to do until one of these skills is in the game. */
const WAITS: Record<string, string[]> = { 'Warm Arm': ['glue-pot', 'bad-eggs', 'wrong-bottle'] };
/** What he can turn into. One is worn at a time, as a medal that fills in a fight. */
export interface Form { id: TemperId; name: string; ico: string; fills: string; does: string; price?: string; /** The only skills he has while it lasts. His four and his gear are put away. Agreed with George on 31 December, but the names are drafts. */ skills?: [string, string, Kind, string?][]; /** Who has it. */ where: string }
export const FORMS = {
  hob: { id: 'hob', name: 'Hobgoblin', ico: 'hob', fills: 'Fills when he puts a state on a foe, and when a skill cashes one in.', does: 'For 12 seconds he is a hobgoblin, with four skills of his own.', price: 'His other skills and his gear are put away until he changes back.', skills: [['Wait For It', 'A chop that hits harder the longer he winds up.', 'payoff', 'Twice as hard on a trapped or staggered foe'], ['Belly First', 'Takes a big move on the belly for half damage, and bounces the foe back.', 'answer', 'Stops a red move'], ['Mind Your Feet', 'A stamp. The next chop lands twice.', 'setup'], ['Sit Down', 'Sits on the foe, which is trapped and hurt more every second.', 'setup', 'Leaves it trapped']], where: 'Beat the boss at depth 10 in all four Deeps.' },
  fomor: { id: 'fomor', name: 'Fomorelin', ico: 'fomor', fills: 'Fills from being hit, and from every big move he answers.', does: 'For 10 seconds he is a Fomorelin, with three skills of his own.', price: 'His other skills and his gear are put away until he changes back.', skills: [['Both Fists', 'Heavy, and it staggers.', 'setup', 'Leaves it staggered'], ['Pick It Up', 'Lifts the foe and hits the floor with it, bosses included. It stops a big move.', 'answer', 'Stops red and violet moves, and leaves it staggered'], ['Louder', 'Beats his chest. Every hit after it is stronger until he changes back.', 'setup']], where: 'Beat the boss at depth 20 in all four Deeps.' },
} satisfies Record<TemperId, Form> as Record<TemperId, Form>;
export const FORM_IDS = Object.keys(FORMS) as TemperId[];
const rungs = (id: string): Rung[] => (WRITTEN[id]?.trim().split('\n') ?? []).map((l) => l.split('|')).filter(([name]) => !WAITS[name] || WAITS[name].some((k) => PAGE[k])).map(([name, text, price, line]) => ({ name, text, price: price || undefined, line }));
const limb = (id: string, name: string, after: number): Limb => (LIMBS[id] = { id, name, about: THEME[name] ?? '', rungs: rungs(id), after, limbs: [], fruit: [] });
export const TREES = Object.fromEntries((Object.keys(FILES) as FileId[]).map((id) => {
  const tree = limb(id, FILES[id].name, 0);
  for (const one of SHAPE[id].split(', ').filter(Boolean)) { const [, name, after, inside] = /^(.*) (\d)(?: \((.*)\))?$/.exec(one)!, l = limb(`${id}/${slug(name)}`, name, +after); tree.limbs.push(l); if (inside) l.limbs.push(limb(`${l.id}/${slug(inside)}`, inside, 1)); }
  return [id, tree];
})) as Record<FileId, Limb>;
export const treeOf = (limb: string) => limb.split('/')[0] as FileId;
export const upOf = (limb: string) => (limb.includes('/') ? limb.slice(0, limb.lastIndexOf('/')) : null);
export const under = (l: Limb): Limb[] => [l, ...l.limbs.flatMap(under)];

/** The limb each skill grows on. Those he has always known grow nowhere. */
export const GROWS: Record<string, { limb: string; after: number }> = {};
for (const [skill, s] of Object.entries(SEAT)) { const [file, at] = s.limb.split('/'); let l: Limb = TREES[file as FileId]; if (at !== '0') for (const n of at.split('.')) l = l.limbs[+n - 1]; l.fruit.push({ skill, after: s.after }); GROWS[skill] = { limb: l.id, after: s.after }; }

/** The branch a skill belongs to, those he was born with included. */
const HOME: Record<string, string> = { 'rusty-nail': 'armed/one-handed/scrapping', 'pot-lid': 'armed/one-handed/scrapping', 'jaw-trap': 'tinker/traps' };
export const homeOf = (skill: string) => GROWS[skill]?.limb ?? HOME[skill] ?? null;
/** What a limb needs him to be holding, if anything. */
export const gripOf = (limb: string): Grip | null => { for (let l: string | null = limb; l; l = upOf(l)) if (HOLDS[l]) return HOLDS[l]; return null; };
export const needs = (skill: string): Grip | null => { const l = homeOf(skill); return l ? gripOf(l) : null; };
export const works = (skill: string, hand: ItemId) => { const g = needs(skill); return !g || g === gripHeld(hand); };
/** His four as they really count: one that needs another weapon does nothing. */
export const working = (four: (string | null)[], hand: ItemId) => four.map((k) => (k && works(k, hand) ? k : null));
/** What he would hold to use a skill: what he has now if that will do, or else the first thing he owns that will. Null when he owns nothing of the kind. */
export function handFor(things: ItemId[], hand: ItemId, skill: string): ItemId | null { if (works(skill, hand)) return hand; return things.find((h) => ITEMS[h].place === 'hand' && works(skill, h)) ?? null; }

/** One card in a folder's line: a passive, or a skill that points can buy. Each costs a point. */
export type Entry = { rung: number } | { skill: string };
export const LINE: Record<string, Entry[]> = Object.fromEntries(Object.values(LIMBS).map((l) => { const bought = l.fruit.filter((f) => PAGE[f.skill].from === 'tree'), last = l.rungs.length, at = (n: number) => bought.filter((f) => Math.min(f.after, last) === n).map((f): Entry => ({ skill: f.skill })); return [l.id, [...at(0), ...l.rungs.flatMap((_, i): Entry[] => [{ rung: i }, ...at(i + 1)])]]; }));
/** How many cards of a folder it takes to have its nth passive, or the last one shown before it. */
const upTo = (limb: string, rung: number) => LINE[limb].reduce((n, e, i) => ('rung' in e && e.rung < rung ? i + 1 : n), 0);
/** What a card is called in a save. It stays the same when cards are added round it or it moves to another folder. */
export const cardId = (limb: string, e: Entry) => ('rung' in e ? slug(LIMBS[limb].rungs[e.rung].name) : e.skill);
export const entryName = (limb: string, e: Entry) => ('rung' in e ? LIMBS[limb].rungs[e.rung].name : PAGE[e.skill].name);
/** A drawer is there once anything is in it. */
export const FILE_IDS = (Object.keys(FILES) as FileId[]).filter((f) => under(TREES[f]).some((l) => LINE[l.id].length) || PAGES.some((p) => p.file === f));
/** The folder as it says on its divider. */
export const folderName = (limb: string) => (limb.includes('/') ? LIMBS[limb].name : 'Basics');
export const foldersOf = (f: FileId) => under(TREES[f]).filter((l) => LINE[l.id].length || PAGES.some((p) => folderOf(p.id) === l.id));
/** The folder a skill is filed in. */
export const folderOf = (skill: string) => homeOf(skill) ?? PAGE[skill].file;
export const inFile = (f: FileId) => PAGES.filter((p) => p.file === f);

// ---- what he has, and what may be done with it
export interface Shelf {
  known: string[]; fresh: string[]; slots: (string | null)[]; uses: Record<string, number>; /** Cards unlocked with points, by cardId. */ unlocked: string[]; /** Points he has ever had: one a level, and a few for quests. */ points: number; /** Hidden drawers that something he did has opened. */ met: FileId[];
  /** The one skill he is after. */ wanted: string | null; /** The two drawers kept open. Only their habits are at work. */ kept: FileId[]; /** The sealed skills he can see, and the one he has pinned. */ rumours: string[]; pinned: string | null; /** How many of its three steps each of his four slots has taken. */ places: number[]; /** What bosses and people teach him. */ notes: number; /** What he has learnt to turn into. */ forms: TemperId[]; /** What he has on him, everything he has found, and which weapons are still broken. The same three as in the game's own save. */ kit: Kit; things: ItemId[]; broken: ItemId[]; /** What he turns into, if anything. */ form: TemperId | null; /** Who sets it off once it is full: the player, or the goblin by himself. */ auto: 'tap' | 'every' | 'boss';
}
export const total = (l: Limb) => under(l).reduce((n, q) => n + LINE[q.id].length, 0);
export const takenIn = (s: Shelf, l: Limb) => under(l).reduce((n, q) => n + LINE[q.id].filter((e) => s.unlocked.includes(cardId(q.id, e))).length, 0);
/** How many cards from the top of a folder are his, so also which comes next. */
export const upNext = (s: Shelf, id: string) => { const i = LINE[id].findIndex((e) => !s.unlocked.includes(cardId(id, e))); return i < 0 ? LINE[id].length : i; };
/** Points not spent yet. One pool, for every drawer. */
export const spare = (s: Shelf) => s.points - s.unlocked.length;
/** What foes and finds teach stays off every page until it is his. Only what points or levels bring can be seen coming. */
export const shown = (s: Shelf, p: Page) => s.known.includes(p.id) || ((p.from === 'tree' || !!p.level) && open(s, p.file));
/** What is sealed in a folder: found somewhere he can go, not his yet, and only the nearest one in each place. Nothing about it is given away but where, and what is said. */
/** The skills points used to buy. Each is in plain sight from the start, with what he has to do for it. */
export const ASKS: Record<string, string> = { 'pocket-sand': 'Be caught by three violet moves', 'lean-on-it': 'Fall five times', 'last-straw': 'Mend three broken weapons', 'round-and-round': 'Finish fifty foes with a two-handed weapon', tripwire: 'Trap twenty-five foes', 'glue-pot': 'Gather fifty times away from Tallow Quay', timber: 'Dig fifty times', 'standing-very-still': 'Leave him alone for eight hours in all' };
export const sealedIn = (s: Shelf, folder: string) => s.rumours.filter((k) => folderOf(k) === folder).map((k) => PAGE[k]);
/** The nearest thing still to be found in each of these places. */
export function rumoursFor(known: string[], places: RegionId[]): string[] {
  return places.flatMap((place) => { const l = PAGES.filter((p) => !known.includes(p.id) && SKILLS[p.skill].rumour && siteOf(p)?.place === place).sort((a, b) => siteOf(a)!.depth - siteOf(b)!.depth); return l[0] ? [l[0].id] : []; });
}
/** A hidden drawer is on no page at all until something he did has opened it, or he has a skill that belongs there. */
export const open = (s: Shelf, f: FileId) => !FILES[f].hidden || s.met.includes(f) || (f === 'hob' && !!s.forms.length) || s.known.some((k) => PAGE[k]?.file === f) || s.unlocked.some((k) => FILE_OF[k] === f);
/** A folder is reached once the passive it comes after is his. */
const blocks = (s: Shelf, id: string): string | null => { const up = upOf(id); return !up ? null : upNext(s, up) < upTo(up, LIMBS[id].after) ? id : blocks(s, up); };
export const reached = (s: Shelf, id: string) => !blocks(s, id);
/** Whether a card can be unlocked now, points aside: 'his', 'next', or what has to come first. */
export function standing(s: Shelf, id: string, i: number): 'his' | 'next' | { after: string; folder?: string } {
  const n = upNext(s, id); if (s.unlocked.includes(cardId(id, LINE[id][i]))) return 'his';
  if (i > n) return { after: entryName(id, LINE[id][i - 1]) }; const at = blocks(s, id), up = at && upOf(at); return up ? { after: entryName(up, LINE[up][upTo(up, LIMBS[at].after) - 1]), folder: folderName(up) } : 'next';
}
/** The drawer each habit is filed in. Skills are not here: a skill works whatever drawer it came from. */
export const FILE_OF: Record<string, FileId> = Object.fromEntries(Object.entries(LINE).flatMap(([limb, l]) => l.filter((e) => 'rung' in e).map((e) => [cardId(limb, e), treeOf(limb)])));
/** How many drawers can be kept open, and which two are open before he has chosen. */
export const KEPT = 2, FIRST_KEPT: FileId[] = ['unarmed', 'armed'];
/** The two drawers a save from before this rule starts with: those he has put the most points in. */
export const firstKept = (unlocked: string[]): FileId[] => { const n = (f: FileId) => unlocked.filter((k) => FILE_OF[k] === f).length, l = (Object.keys(FILES) as FileId[]).filter(n).sort((a, b) => n(b) - n(a)).slice(0, KEPT); return [...l, ...FIRST_KEPT.filter((f) => !l.includes(f))].slice(0, KEPT); };
export const awake = (s: Shelf, f: FileId) => s.kept.includes(f);
/** Opens a drawer or shuts it. False when two are open already. */
export function keep(s: Shelf, f: FileId) { if (awake(s, f)) { s.kept = s.kept.filter((k) => k !== f); return true; } if (s.kept.length >= KEPT || !open(s, f)) return false; s.kept = [...s.kept, f]; return true; }
/** Unlocks the next card in a folder for a point, and says which it was. */
export function unlock(s: Shelf, id: string): Entry | null {
  const n = upNext(s, id), e = LINE[id][n]; if (!e || !open(s, treeOf(id)) || standing(s, id, n) !== 'next' || spare(s) < 1) return null; s.unlocked.push(cardId(id, e));
  if ('skill' in e) { learn(s, e.skill); tuck(s, e.skill); } return e;
}
/** Whether he has learnt a form. */
export const canTurn = (s: Shelf, id: TemperId) => FORM_IDS.includes(id) && s.forms.includes(id);
/** The form if it is his, or else none. */
export const hisForm = (s: Shelf, id: TemperId | null | undefined) => (id && canTurn(s, id) ? id : null);
/** Why the last card of a folder can't be given back, or null if it can. */
export function stuck(s: Shelf, id: string): string | null {
  const e = LINE[id][upNext(s, id) - 1]; if (!e) return 'Nothing to give back.'; if ('skill' in e) return s.slots.includes(e.skill) ? `He is using ${PAGE[e.skill].name}. Swap it out first.` : null;
  const q = LIMBS[id].limbs.find((x) => upTo(id, x.after) >= upNext(s, id) && takenIn(s, x) > 0); return q ? `${folderName(q.id)} hangs on it. Give that back first.` : null;
}
/** Gives the last card back, and the point with it. */
export function giveBack(s: Shelf, id: string) { if (stuck(s, id)) return false; const e = LINE[id][upNext(s, id) - 1]; s.unlocked = s.unlocked.filter((k) => k !== cardId(id, e)); if ('skill' in e) { s.known = s.known.filter((k) => k !== e.skill); s.fresh = s.fresh.filter((k) => k !== e.skill); } return true; }
/** The four as they would be with a skill in a slot. One already in another slot trades places. */
export function withIn(slots: (string | null)[], id: string, slot: number) { const n = [...slots], was = n.indexOf(id); if (was >= 0) n[was] = n[slot]; n[slot] = id; return n; }
export function use(s: Shelf, id: string, slot: number) { if (!s.known.includes(id) || !(slot in s.slots)) return false; s.slots = withIn(s.slots, id, slot); return true; }
/** A new skill goes into an empty slot by itself, if he is holding what it needs. Nothing he has chosen is ever moved. */
export function tuck(s: Shelf, id: string) { const at = s.slots.indexOf(null); return at >= 0 && !s.slots.includes(id) && works(id, s.kit.hand) && use(s, id, at); }
/** How many of his four a skill goes with. */
export const fits = (s: Shelf, p: Page) => s.slots.filter((k) => k && k !== p.id && goes(PAGE[k], p)).length;

// ---- working towards something: the one path to it, and nothing else
export interface Step { done: boolean; limb: string; n: number }
/** Everything between him and a skill that points can buy, in order, what is behind him included. */
export function pathTo(s: Shelf, id: string): Step[] {
  if (PAGE[id].from !== 'tree') return []; const home = GROWS[id].limb, out: Step[] = [], chain: [string, number][] = [[home, LINE[home].findIndex((e) => 'skill' in e && e.skill === id) + 1]];
  for (let l = home, up = upOf(l); up; l = up, up = upOf(l)) chain.unshift([up, upTo(up, LIMBS[l].after)]);
  for (const [limb, n] of chain) for (let i = 0; i < n; i++) out.push({ limb, n: i, done: s.unlocked.includes(cardId(limb, LINE[limb][i])) });
  return out;
}
export const stepsLeft = (s: Shelf, id: string) => pathTo(s, id).filter((q) => !q.done).length;
export function learn(s: Shelf, id: string) { if (s.wanted === id) s.wanted = null; if (s.known.includes(id) && s.fresh.includes(id)) return false; if (!s.known.includes(id)) s.known.push(id); s.fresh = [id, ...s.fresh.filter((k) => k !== id)]; return true; }
/** Spends his points on the way to what he wants. Returns the skills that brought. */
export function settle(s: Shelf): string[] { const news: string[] = []; if (s.wanted) for (const q of pathTo(s, s.wanted)) if (!q.done) { const e = unlock(s, q.limb); if (!e) break; if ('skill' in e) news.push(e.skill); } return news; }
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
];
/** What he has not got that answers a wish and can be seen coming, nearest first. */
export const answers = (s: Shelf, wish: string) => { const w = WISHES.find((x) => x.id === wish)!; return PAGES.filter((p) => p.from === 'tree' && shown(s, p) && !s.known.includes(p.id) && w.fit(p, s)).map((p) => ({ p, left: stepsLeft(s, p.id) })).sort((a, b) => a.left - b.left || fits(s, b.p) - fits(s, a.p)); };

// ---- his four slots take three steps each, whatever is in them
export const PLACE_TOP = 3;
/** Every card there is, by the name it has in a save. */
export const CARDS = new Set(Object.entries(LINE).flatMap(([limb, l]) => l.map((e) => cardId(limb, e))));
/** What the second and third steps do. The first is only that it is open. */
export const BREAKS: Record<number, { name: string; does: string }> = { 2: { name: 'Ready', does: 'Whatever is in it is ready when a fight starts, and its first rest in that fight is half as long.' }, 3: { name: 'Quick', does: 'Whatever is in it rests a fifth less.' } };
/** Notes come from bosses and from people, so a slot is worth a few bosses. */
export const placeCost = (step: number) => (step === 1 ? 20 : 60);
export function raise(s: Shelf, slot: number) { const n = s.places[slot]; if (n >= PLACE_TOP || s.notes < placeCost(n)) return false; s.notes -= placeCost(n); s.places[slot]++; return true; }

/** Which skill in data.ts each of his four is. */
export const playedBy = (four: (string | null)[]): (SkillId | null)[] => four.map((k) => (k ? PAGE[k]?.skill ?? null : null));

// ---- what is known of a boss before he goes in. It never says what to bring.
export const BRIEFS = {
  watchman: { name: 'The Sexton', says: 'Someone is very sorry.', does: ['Every ten seconds or so he raises his spade, then brings it down once. It lands like five ordinary blows.'], word: 'They say he only ever failed to bury the cook’s boy, who wore a pot on his head and would not say why.' },
  ferryman: { name: 'The Undertow', says: 'Low tide. Good time to cross.', does: ['It takes hold for four seconds, hurting him and healing itself all the while.', 'Now and then a wave comes down in one heavy blow.'], word: 'Old ferrymen never crossed without a fistful of the beach. It has very large eyes.' },
  toad: { name: 'The Takings', says: 'Unattended money.', does: ['It is covered in coins, and they turn more than half of every blow.', 'If it loses its footing, the coins slide off for a few seconds.', 'It has one enormous slap, and it is slow to start.'], word: 'A full purse is only hard while it is standing up.' },
  moth: { name: 'The Old Growth', says: 'Just a tree.', does: ['Whatever is cut off it grows back.', 'It drinks light for four seconds, and heals on it.', 'It falls on people, once in a while, on purpose.'], word: 'The lamplighters will not go near it. It asked them not to.' },
} as const;
export type BossId = keyof typeof BRIEFS;
