import { type FoeId, type SkillId, FOES, JOBS, SKILLS, markOf } from './data';
import type { State } from './engine';

/* What a level is for. He has only ever seen a tree from underneath, so his grows down: six roots, each a chain of knots with a fork or two in it.
   A knot is one thing to press and holds a few steps. The small steps are plain gains; the last is a rule, and a rule changes what a skill, a
   condition or he himself does. Causing one condition with another is left to the Warren. The deepest knots cost something as well.
   Half way down stands someone from the city, who opens the rest once he is trusted, and each deepest knot wants a deed done somewhere else in the
   game. That is on purpose: the tree is a list of reasons to go and do the other things. */
export type RootId = 'knuckles' | 'arm' | 'thumbs' | 'hide' | 'nose' | 'blood';
export type Gain = 'swing' | 'brawl' | 'throw' | 'tinker' | 'burn' | 'core' | 'health' | 'heal' | 'gold' | 'xp' | 'temper';
/** What one small step gives, and how it is said. */
export const GAINS: Record<Gain, { by: number; text: string }> = {
  swing: { by: 0.05, text: 'Swings hit 5% harder' }, brawl: { by: 0.05, text: 'Brawling skills hit 5% harder' }, throw: { by: 0.05, text: 'Throwing skills hit 5% harder' },
  tinker: { by: 0.05, text: 'Tinkering skills do 5% more' }, burn: { by: 0.06, text: 'Burns hurt 6% more' }, core: { by: 0.05, text: 'Paid in Full hits 5% harder' },
  health: { by: 0.03, text: '3% more health' }, heal: { by: 0.06, text: 'Healing does 6% more' }, gold: { by: 0.04, text: '4% more gold' }, xp: { by: 0.03, text: '3% more experience' }, temper: { by: 0.06, text: 'His temper fills 6% faster' },
};
export type Person = 'dray' | 'tallow' | 'latch' | 'marrow' | 'peep' | 'hob';
export const PEOPLE: Record<Person, { name: string; who: string }> = {
  dray: { name: 'Dray', who: 'a retired pit troll' }, tallow: { name: 'Tallow', who: 'a candlemaker' }, latch: { name: 'Latch', who: 'a locksmith' },
  marrow: { name: 'Marrow', who: 'a cook' }, peep: { name: 'Peep', who: 'a pawnbroker' }, hob: { name: 'Widow Hob', who: 'a hobgoblin' },
};
export interface Root { id: RootId; name: string; about: string; quip: string; person: Person }
export const ROOTS: Record<RootId, Root> = {
  knuckles: { id: 'knuckles', name: 'Knuckles', about: 'Brawling and swings', quip: 'Ten good reasons. Well, nine.', person: 'dray' },
  arm: { id: 'arm', name: 'Arm', about: 'Throwing, fire and traps', quip: 'If it fits in a hand, it leaves the hand.', person: 'tallow' },
  thumbs: { id: 'thumbs', name: 'Thumbs', about: 'Tinkering and rest', quip: 'All of me is thumbs.', person: 'latch' },
  hide: { id: 'hide', name: 'Hide', about: 'Staying on his feet', quip: 'Mostly scar. Load-bearing scar.', person: 'marrow' },
  nose: { id: 'nose', name: 'Nose', about: 'Money, finds and time away', quip: 'It is never wrong. It is often rude.', person: 'peep' },
  blood: { id: 'blood', name: 'Blood', about: 'His temper, and what it makes of him', quip: 'We do not talk about that side of the family.', person: 'hob' },
};
export const ROOT_IDS = Object.keys(ROOTS) as RootId[];

export type Door = 'fight' | 'forage' | 'dig' | 'tinker' | 'skills';
/** Something to have done elsewhere. */
export interface Deed { text: string; door: Door; need: number; have(s: State): number }
const beat = (id: FoeId, n: number): Deed => ({ text: n > 1 ? `Beat ${FOES[id].name} ${n} times` : `Beat ${FOES[id].name.replace('The ', 'the ')}`, door: 'fight', need: n, have: (s) => s.beaten?.[id] ?? 0 });
const haul = (j: 'forage' | 'dig' | 'tinker', n: number, text: string): Deed => ({ text, door: j, need: n, have: (s) => s.worked?.[j] ?? 0 });
const use = (id: SkillId, n: number): Deed => ({ text: `Use ${SKILLS[id].name} ${n} times`, door: 'skills', need: n, have: (s) => Math.floor(s.used?.[id] ?? 0) });

export interface Knot { id: string; root: RootId; name: string; quip: string; gain?: Gain; steps: number; rule: string; price?: string; needs: string[]; x: -1 | 0 | 1; y: number; deep?: Deed; temper?: TemperId }
type Row = [name: string, gain: Gain, rule: string, quip: string, temper?: TemperId];
type Deep = [name: string, rule: string, price: string, quip: string, deed: Deed];
/** Every root has the same bones, so that learning to read one is learning to read all of them: a start, a fork, a middle where the sides meet,
    a door, and two ways down. */
const grow = (root: RootId, start: Row, l1: Row, r1: Row, mid: Row, l2: Row, r2: Row, l3: Row, r3: Row, dl: Deep, dr: Deep): Knot[] => {
  const k = (at: string, [name, gain, rule, quip, temper]: Row, x: Knot['x'], y: number, needs: string[], steps = 4): Knot => ({ id: root + at, root, name, gain, rule, quip, steps, x, y, needs: needs.map((n) => root + n), ...(temper && { temper }) });
  const d = (at: string, [name, rule, price, quip, deep]: Deep, x: Knot['x'], needs: string[]): Knot => ({ id: root + at, root, name, rule, price, quip, steps: 1, x, y: 5, needs: needs.map((n) => root + n), deep });
  return [k('0', start, 0, 0, [], 3), k('1l', l1, -1, 1, ['0']), k('1r', r1, 1, 1, ['0']), k('2', mid, 0, 2, ['1l', '1r']), k('3l', l2, -1, 3, ['2']), k('3r', r2, 1, 3, ['2']), k('4l', l3, -1, 4, ['3l']), k('4r', r3, 1, 4, ['3r']), d('5l', dl, -1, ['4l']), d('5r', dr, 1, ['4r'])];
};
/** The door stands between this row and the one above it. */
export const DOOR_AT = 3, TRUST = 2;

const LIST: Knot[] = [
  ...grow('knuckles',
    ['Fourth Time Lucky', 'swing', 'Every fourth swing hits three times as hard.', 'I count on my fingers. Then I use them.'],
    ['Not Fair', 'brawl', 'Headbutt counts a trapped foe as a staggered one.', 'It was not a duel. It was a foot in a trap.'],
    ['Bad Mood', 'swing', 'Tantrum lasts 3 seconds longer.', 'I was nearly done. Then I remembered something else.'],
    ['Kick Them Down', 'brawl', 'Every stagger lasts 1 second longer.', 'The floor helps.'],
    ['Follow Through', 'brawl', 'After a brawling skill, the next swing comes at once and hits twice as hard.', 'While I was there anyway.'],
    ['Big Mouthful', 'heal', 'Bite can heal twice as much at a time.', 'Chewing is for people with time.'],
    ['Running Start', 'brawl', 'The first brawling skill in every fight hits three times as hard.', 'Good morning.'],
    ['Grudge', 'health', 'Every blow he takes makes his next brawling skill 10% harder, up to twice as hard.', 'I keep a list. It is mostly drawings.'],
    ['Fists First', 'Brawling skills hit 25% harder for every brawling skill he carries.', 'Throwing skills do half as much.', 'Hands are free. Bottles cost money.', beat('toad', 1)],
    ['Sore Loser', 'Below half health he is always 40% faster, as if in a Tantrum.', 'Healing does a third less.', 'Winning is the only thing I am good at losing at.', use('frenzy', 100)]),
  ...grow('arm',
    ['Good Throw', 'throw', 'Every throwing skill fills the lantern a little.', 'It went where I looked.'],
    ['Pocketful', 'throw', 'Pocket Sand softens one more hit.', 'Bigger pockets. Same sand.'],
    ['Bigger Teeth', 'throw', 'Jaw Trap holds for 3 seconds longer.', 'Found a bigger one. It found me first.'],
    ['Warm Arm', 'throw', 'A throwing skill used straight after another one hits 40% harder.', 'And another. And another.'],
    ['Long Fuse', 'burn', 'Lit Bottle and Hot Coals burn for 4 seconds longer.', 'Patience. I have heard of it.'],
    ['Rub It In', 'core', 'Paid in Full hits 15% harder for each thing wrong with the foe: burning, trapped, staggered, softened.', 'You looked like you needed a wardrobe as well.'],
    ['Topped Up', 'burn', 'Lit Bottle on a burning foe adds to the fire, up to three times over.', 'There was room.'],
    ['Straight Back In', 'core', 'Paid in Full gives back a quarter of the lantern.', 'It bounced.'],
    ['Arsonist', 'Burns hurt twice as much.', 'Swings do half as much.', 'I prefer to stand back and enjoy it.', beat('cutpurse', 200)],
    ['Everything Must Go', 'The lantern fills twice as fast.', 'Paid in Full hits a third less hard.', 'Closing down sale. Every day.', haul('dig', 150, 'Bring in 150 hauls from digging')]),
  ...grow('thumbs',
    ['Quick Fingers', 'tinker', 'Tinkering skills take no time to use.', 'Already done. You blinked.'],
    ['Proper Edge', 'tinker', 'A sharpened skill hits two and a half times as hard, not twice.', 'You could shave with it. I will not.'],
    ['Deeper Bag', 'tinker', 'Rummage takes 3 more seconds off every rest.', 'There is a second bottom.'],
    ['Spare Parts', 'tinker', 'Every tinkering skill takes 1 second off the rest of the others.', 'Something is always left over. I never ask what.'],
    ['Blow Harder', 'burn', 'Patched Bellows is ready 4 seconds sooner when it bursts a burn.', 'Patched the patch.'],
    ['Clockwork Heart', 'temper', 'A new temper. It fills with every skill he uses, and when it is full every skill is ready.', 'It ticks. I have decided that is good.', 'clock'],
    ['Double Stitch', 'heal', 'Quick Stitches heals again, half as much, 4 seconds later.', 'The first one was for practice.'],
    ['Everything Handy', 'core', 'Paid in Full also readies whichever skill has longest to wait.', 'It was under the wardrobe.'],
    ['Perpetual Motion', 'Every skill rests a third less.', 'He never swings.', 'Too busy to hit you. Hold on.', haul('tinker', 120, 'Strike 120 blows at the bench')],
    ['One Good Tool', 'The skill in his first slot rests half as long.', 'The other three rest a quarter longer.', 'I have others. I do not use them.', { text: 'Practise any skill to its fifth mark', door: 'skills', need: 5, have: (s) => markOf(Math.max(0, ...Object.values(s.used ?? {}))) }]),
  ...grow('hide',
    ['Thick Skin', 'health', 'Plain blows hurt 12% less.', 'I moisturise with gravel.'],
    ['Bigger Lid', 'health', 'Pot Lid stays up for half a second longer.', 'Bigger pot, once.'],
    ['Scabs', 'heal', 'Below half health he heals 1% every second.', 'Do not pick. Sell.'],
    ['Stubborn', 'health', 'Once a fight, a blow that would finish him leaves him standing instead.', 'No.'],
    ['Behind the Lid', 'health', 'For 3 seconds after a block, everything hurts half as much.', 'It is nice back here.'],
    ['Seconds', 'heal', 'Grub heals twice as much.', 'Firsts were good. Seconds are better.'],
    ['Shove', 'health', 'Blocking a plain blow staggers the foe for a second.', 'Lids go both ways.'],
    ['Crust', 'heal', 'Healing he does not need is kept, up to 15% extra health.', 'I am saving it.'],
    ['Shell', 'Everything hurts a third less.', 'Every skill rests a fifth longer.', 'I live here now.', beat('crab', 60)],
    ['Walking Wounded', 'He heals from all the damage he does.', 'He has half as much health.', 'You should see the other half.', haul('forage', 100, 'Bring in 100 hauls from foraging')]),
  ...grow('nose',
    ['Kicked While Down', 'gold', 'A foe that falls while burning, trapped or staggered pays half as much again.', 'Pockets open easier.'],
    ['Magpie', 'gold', 'One foe in five drops scrap, as much as a haul from digging.', 'It was shining. A bit.'],
    ['Packed for Later', 'xp', 'One foe in five drops grub, wherever he is.', 'Do not ask which part.'],
    ['Quick Study', 'xp', 'Every other use of a skill counts twice as practice.', 'I read the back of a book once.'],
    ['Haggler', 'gold', 'Making gear better costs 10% less gold.', 'I cried. It was very moving.'],
    ['Long Shift', 'xp', 'Time away counts for up to 12 hours, not 8.', 'I was here the whole time. Mostly.'],
    ['Big Game', 'gold', 'Bosses pay double.', 'Bigger pockets.'],
    ['Second Look', 'xp', 'Foes teach their skills in half as many wins.', 'I saw how you did that.'],
    ['Bury Them', 'Paid in Full throws his money too, and hits 80% harder.', 'Each one costs 1% of his gold.', 'It hurts me more. Financially.', beat('toad', 3)],
    ['Easy Money', 'Twice as much gold.', 'Everything hurts a quarter more.', 'They can smell it on me.', beat('wisp', 50)]),
  ...grow('blood',
    ['Puffed Up', 'temper', 'His first temper. He swells for 8 seconds: swings hit half as hard again, and he takes a third less.', 'I am not angry. This is just how big I am.', 'puffed'],
    ['Slow to Cool', 'temper', 'He stays turned for 3 seconds longer.', 'Let me finish.'],
    ['Deep Breath', 'health', 'Turning heals a fifth of his health.', 'In through the nose. Out through the wall.'],
    ['Fresh Start', 'temper', 'Turning takes 5 seconds off the rest of every skill.', 'New arms. New ideas.'],
    ['Hobgoblin', 'temper', 'A new temper. It fills from his own swings. For 12 seconds he is quicker and brawling skills rest half as long, but throws do half.', 'Mother’s side.', 'hob'],
    ['Fomorelin', 'temper', 'A new temper. It fills from being hit. For 10 seconds red casts barely touch him and swings land slow and enormous, but drains hurt double.', 'Father’s side. Allegedly.', 'fomor'],
    ['Family Pride', 'temper', 'Every block and every broken cast fills a quarter of his temper.', 'She would have been proud. Loudly.'],
    ['Big Shadow', 'health', 'Foes swing a quarter slower while he is turned.', 'They needed a moment.'],
    ['Stuck Like This', 'He starts every fight already turned.', 'His temper fills half as fast.', 'The wind changed.', beat('moth', 1)],
    ['Drops Everything', 'When he shrinks back, he throws a Paid in Full for nothing.', 'He stays turned for 3 seconds less.', 'My hands went small.', beat('ferryman', 2)]),
];
export const KNOTS: Record<string, Knot> = Object.fromEntries(LIST.map((k) => [k.id, k]));
export const KNOT_IDS = Object.keys(KNOTS);
export const knotsOf = (r: RootId) => LIST.filter((k) => k.root === r);

/* The slot beside his skills. A temper is always at work, fills up in a fight, and does something when it is full. */
export type TemperId = 'puffed' | 'hob' | 'fomor' | 'clock';
export type TemperRule = 'ready' | 'hurt' | 'cast' | 'boss';
export const TEMPER_RULES: Record<TemperRule, string> = { ready: 'As soon as it is full', hurt: 'Below half health', cast: 'When the foe casts', boss: 'Only against bosses' };
export interface Temper { id: TemperId; name: string; knot: string; time: number; /** How much bigger he is drawn. */ size: number; /** The body he turns into, from render/goblin-forms.ts. */ body?: 'hobgoblin' | 'fomorelin'; fills: string; text: string; price: string; quip: string }
export const TEMPERS: Record<TemperId, Temper> = {
  puffed: { id: 'puffed', name: 'Puffed Up', knot: 'blood0', time: 8, size: 1.2, fills: 'Fills by itself, slowly', text: 'Swings hit half as hard again, and he takes a third less.', price: '', quip: 'I am not angry. This is just how big I am.' },
  hob: { id: 'hob', name: 'Hobgoblin', knot: 'blood3l', time: 12, size: 1, body: 'hobgoblin', fills: 'Fills from his own swings', text: 'Swings half as fast again, and brawling skills rest half as long.', price: 'Throwing skills do half as much.', quip: 'Mother’s side.' },
  fomor: { id: 'fomor', name: 'Fomorelin', knot: 'blood3r', time: 10, size: 1, body: 'fomorelin', fills: 'Fills from being hit', text: 'Red casts barely touch him. Swings land half as often and four times as hard.', price: 'Drains hurt double.', quip: 'Father’s side. Allegedly.' },
  clock: { id: 'clock', name: 'Clockwork Heart', knot: 'thumbs3r', time: 0, size: 1, fills: 'Fills with every skill he uses', text: 'Every skill is ready at once.', price: '', quip: 'It ticks. I have decided that is good.' },
};
export const TEMPER_IDS = Object.keys(TEMPERS) as TemperId[];

export const stepsIn = (s: State, id: string) => s.roots?.[id] ?? 0;
/** The knot's rule is his. */
export const has = (s: State, id: string) => s.roots !== undefined && (s.roots[id] ?? 0) >= KNOTS[id].steps;
const BY_GAIN = Object.fromEntries((Object.keys(GAINS) as Gain[]).map((g) => [g, LIST.filter((k) => k.gain === g)])) as Record<Gain, Knot[]>;
/** 1 plus whatever the small steps add. */
export const gain = (s: State, g: Gain) => { if (!s.roots) return 1; let n = 0; for (const k of BY_GAIN[g]) n += Math.min(k.steps - 1, s.roots[k.id] ?? 0); return 1 + n * GAINS[g].by; };

/** One a level, from the second on. */
export const spent = (s: State) => Object.values(s.roots ?? {}).reduce((a, n) => a + n, 0);
export const points = (s: State) => s.level - 1 - spent(s);

/** What stands in the way of a knot, apart from the ones above it and the points: a person, or a deed. */
export const trusted = (s: State, p: Person) => (s.bonds?.[p] ?? 0) >= TRUST;
export const doorShut = (s: State, k: Knot) => k.y >= DOOR_AT && !trusted(s, ROOTS[k.root].person);
export const undone = (s: State, k: Knot) => !!k.deep && k.deep.have(s) < k.deep.need;
export const reached = (s: State, k: Knot) => !k.needs.length || k.needs.some((n) => has(s, n));
export const canStep = (s: State, id: string) => { const k = KNOTS[id]; return !!k && !has(s, id) && reached(s, k) && !doorShut(s, k) && !undone(s, k); };

/** The cheapest way down to a knot: what is still to be taken, in order, and how many points that is. */
export function wayTo(s: State, id: string): { path: string[]; cost: number } {
  const k = KNOTS[id], own = k.steps - stepsIn(s, id); if (!k.needs.length || own <= 0 || reached(s, k)) return { path: own > 0 ? [id] : [], cost: Math.max(0, own) };
  const best = k.needs.map((n) => wayTo(s, n)).reduce((a, b) => (b.cost < a.cost ? b : a));
  return { path: [...best.path, id], cost: best.cost + own };
}
/** The first thing on the way that points cannot buy. */
export const barred = (s: State, id: string) => wayTo(s, id).path.map((k) => KNOTS[k]).find((k) => doorShut(s, k) || undone(s, k));

export function takeStep(s: State, id: string): boolean {
  if (points(s) < 1 || !canStep(s, id)) return false;
  s.roots = { ...s.roots, [id]: stepsIn(s, id) + 1 };
  // his first temper goes straight in
  const t = KNOTS[id].temper; if (t && has(s, id) && !s.temper) s.temper = t;
  return true;
}
/** Everything he has, spent on the way to what he is aiming for. Called at every level, so it also happens while the game is closed. */
export function follow(s: State): number {
  let n = 0;
  while (s.aim) { const next = wayTo(s, s.aim).path[0]; if (!next) { delete s.aim; break; } if (!takeStep(s, next)) break; n++; }
  return n;
}
export function aimAt(s: State, id: string | null): boolean {
  if (id === null) { delete s.aim; return true; }
  if (!KNOTS[id] || has(s, id)) return false;
  s.aim = id; follow(s); return true;
}
/** Everything that hangs from a knot and from nothing else: what goes with it when it is given back. */
export function hangsOn(s: State, id: string): string[] {
  const left: Record<string, number> = { ...s.roots }; delete left[id];
  const out: string[] = [];
  for (const k of LIST) if (left[k.id] && k.needs.length && !k.needs.some((n) => (left[n] ?? 0) >= KNOTS[n].steps)) { delete left[k.id]; out.push(k.id); }
  return out;
}
/** Free, except in the middle of a boss. */
export function giveBack(s: State, ids: string[]): boolean {
  if (s.bossRun) return false;
  const left: Record<string, number> = { ...s.roots }; for (const id of ids) for (const k of [id, ...hangsOn({ ...s, roots: left }, id)]) delete left[k];
  s.roots = left; delete s.aim;
  if (s.temper && !has(s, TEMPERS[s.temper].knot)) { delete s.temper; Object.assign(s.party[0], { turned: 0, fury: 0 }); }
  return true;
}
export const temperOf = (s: State) => s.temper;
export function setTemper(s: State, id: TemperId | null): boolean {
  if (s.bossRun || (id && !has(s, TEMPERS[id].knot))) return false;
  if (id === (s.temper ?? null)) return true;
  if (id) s.temper = id; else delete s.temper;
  Object.assign(s.party[0], { turned: 0, fury: 0 }); return true;
}
export const jobName = (d: Door) => (d === 'skills' ? 'Skills' : JOBS[d].name);
