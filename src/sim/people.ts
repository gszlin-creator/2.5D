/** The people of the Underdeep, what they want, and the Warren they move into. No DOM and no three.js here.

    One person at a time rides in his sack. What they want is only got while they ride, so time spent together is what makes a friend.
    First mark: they move into the Warren. Second: they open their root of the tree. Third: they have beaten a boss together.
    Every person knows one condition a foe can be in. Two rooms side by side make one condition bring on another. */
import { BOSS_EVERY, CORE, FOES, JOBS, TICK, bossFor, type SkillId, type WorkId } from './data';
import { type Enemy, type Event, type Fighter, type State, jobOf, nextFind, nextMake, spotOf, spotOpen } from './engine';
import { points } from './roots';
import { FINDS, type FindId, type Make, SPOTS, type SpotId } from './work';

export type PersonId = 'dray' | 'tallow' | 'marrow' | 'latch' | 'peep' | 'hob';
/** What a person is good at bringing about. */
export type Way = 'stagger' | 'burn' | 'mend' | 'trap' | 'blind' | 'lantern';

/** What counts towards a want. `find:` and `boss` are looked for by name. */
export type Deed = 'grub' | 'stagger' | 'burn' | 'mend' | 'trap' | 'blind' | 'lantern' | 'boss' | `find:${FindId}`;
export interface Want { deed: Deed; n: number; text: string; short: string; ask: string; done: string; reply: string }
export interface Person {
  id: PersonId; name: string; trade: string; way: Way; root: string;
  room: { name: string; text: string }; job: Exclude<WorkId, 'tinker'>;
  /** Rooms he must have cleared before they turn up. */
  after: number;
  hello: string[]; answer: string; wants: [Want, Want, Want]; home: string; ride: string;
  /** What they know about a boss: which one, what to do, and the skill that does it. */
  knows?: { boss: string; text: string; skill: SkillId };
}

const boss = (ask: string, done: string, reply: string): Want => ({ deed: 'boss', n: 1, text: 'Beat a boss together', short: 'boss beaten', ask, done, reply });
export const PEOPLE: Record<PersonId, Person> = {
  dray: {
    id: 'dray', name: 'Dray', trade: 'Retired from the fighting pits', way: 'stagger', root: 'Knuckles', job: 'dig', after: 0, room: { name: 'The Ring', text: 'Sawdust, a rope, and one good stool.' },
    hello: ['You are the one with the sack.', 'I fought nineteen years. Now I knit.', 'The Sexton? He lifts that spade for ever. Put a lid on it when it comes down.'],
    answer: 'Nineteen years. Paid by the hour?', knows: { boss: 'watchman', text: 'Pot Lid blocks the Sexton’s big swing and knocks him silly.', skill: 'guard' },
    wants: [
      { deed: 'find:penny', n: 1, text: 'Dig up an Old Penny', short: 'Old Penny found', ask: 'My first purse was one old penny. I dropped it down the Pit. Take me to look.', done: 'That is the one. That is my tooth mark.', reply: 'You bite money. Good. Me too.' },
      { deed: 'stagger', n: 8, text: 'Stagger 8 foes with Dray', short: 'staggered', ask: 'I miss the noise they make when they wobble. Let me hear a few.', done: 'Lovely. Like a cupboard falling downstairs.', reply: 'You are smiling. It is horrible.' },
      boss('Nobody ever put me in with a big one. Too kind, they said.', 'We did that. Us two. I am going to knit it.', 'Make it my size.'),
    ],
    home: 'Good floor. I have only broken it a bit.', ride: 'Room in there for one more?',
  },
  tallow: {
    id: 'tallow', name: 'Tallow', trade: 'Makes candles, wears most of them', way: 'burn', root: 'Arm', job: 'forage', after: 0, room: { name: 'The Still', text: 'Copper, fat, and a small fire kept busy.' },
    hello: ['Mind the drips.', 'All this light is mine. The city thinks it is the city’s.', 'I could do better, with better fat.'], answer: 'You are on fire. Slightly.',
    wants: [
      { deed: 'grub', n: 10, text: 'Bring in 10 grub', short: 'grub caught', ask: 'Fish are mostly candle, if you are patient. Bring me ten. I will hold the light.', done: 'Beautiful. Smell that. No? Give it a week.', reply: 'I was going to eat those.' },
      { deed: 'burn', n: 10, text: 'Set 10 foes alight with Tallow', short: 'set alight', ask: 'A candle sits still. I would like to see something run.', done: 'I have been doing it wrong. Wicks should have legs.', reply: 'Please do not teach the candles.' },
      boss('How long does a big one burn? For my notes.', 'Longer than Tuesday. I have written that down.', 'It dripped on me.'),
    ],
    home: 'Warm in here. That was me.', ride: 'I will drip on your things.',
  },
  marrow: {
    id: 'marrow', name: 'Marrow', trade: 'Cook. Do not ask of what', way: 'mend', root: 'Hide', job: 'forage', after: 0, room: { name: 'The Kitchen', text: 'One pot, never empty, never washed. Suppers last 20 more fights.' },
    hello: ['You are thin. Sit.', 'Soup. The lumps are a secret.', 'It wants an eel with a light in. Then you could see the lumps.'], answer: 'Something in it moved. Seconds, please.',
    wants: [
      { deed: 'find:eel', n: 1, text: 'Land a Lamp Eel', short: 'Lamp Eel caught', ask: 'I cannot swim. I cannot fit in a boat. But I can fit in a sack.', done: 'Look at it glow. Hold it still. No, by the other end.', reply: 'Both ends bite.' },
      { deed: 'mend', n: 12, text: 'Heal 12 times with Marrow', short: 'times healed', ask: 'You bleed too fast. It is bad for the appetite. Let me watch, and tut.', done: 'Better colour. Greener.', reply: 'You tutted all night.' },
      boss('Big ones have the best bones. I shall bring the big pot.', 'Four days on a low heat. Come hungry.', 'I will bring a spoon. And a priest.'),
    ],
    home: 'Kitchen’s mine. Sack’s yours. Wipe your feet.', ride: 'Lift with your knees, dear.',
  },
  latch: {
    id: 'latch', name: 'Latch', trade: 'Locksmith, inside and out', way: 'trap', root: 'Thumbs', job: 'dig', after: BOSS_EVERY, room: { name: 'The Workshop', text: 'Everything in it opens. Alterations need a quarter less scrap.' },
    hello: ['Your buckle is a disgrace.', 'I make locks. I also make the other thing.', 'You put the Sexton down. So Paupers’ Row is open.'], answer: 'It was shut when I found it.',
    wants: [
      { deed: 'find:nail', n: 1, text: 'Dig up a Coffin Nail', short: 'Coffin Nail found', ask: 'A coffin nail makes the best pick there is. It only ever learnt to hold.', done: 'Perfect. Never been bent. Never been out.', reply: 'He was very good about it.' },
      { deed: 'trap', n: 10, text: 'Trap 10 foes with Latch', short: 'trapped', ask: 'I have only trapped doors. I hear feet are similar.', done: 'Feet are better. Doors never look surprised.', reply: 'You wrote down their shoe size.' },
      boss('I want to see what a big one keeps locked.', 'It was hollow. They are always hollow.', 'I got a coat hook out of it.'),
    ],
    home: 'I changed the locks. There were no locks.', ride: 'Is there a door? There should be a door.',
  },
  peep: {
    id: 'peep', name: 'Peep', trade: 'Buys it, no questions. Sells it, some', way: 'blind', root: 'Nose', job: 'dig', after: BOSS_EVERY, room: { name: 'The Counter', text: 'Everything has a ticket. So will you, if you stand still.' },
    hello: ['I hear you before I see you. I hear everyone.', 'Buying? Selling? Hiding?', 'I know what that sack is worth. I am not going to say.'], answer: 'Your ears are bigger than mine. Rude.',
    wants: [
      { deed: 'find:cap', n: 1, text: 'Pick a Hot Cap', short: 'Hot Cap found', ask: 'There is a mushroom that burns the eyes out of a room. I have a buyer. The buyer is me.', done: 'Do not sniff it. You sniffed it.', reply: 'I can see through time. Slightly.' },
      { deed: 'blind', n: 10, text: 'Blind 10 foes with Peep', short: 'blinded', ask: 'Everyone in the dark, for once. Then we are even.', done: 'They walk into things! Marvellous. No refunds.', reply: 'One of them was a wall.' },
      boss('Somebody has pawned a very large hat. I need the head.', 'It does not fit. I shall charge storage.', 'I will take the hat.'),
    ],
    home: 'I have priced your furniture. Sorry.', ride: 'Half price if I walk. I am not walking.',
  },
  hob: {
    id: 'hob', name: 'Widow Hob', trade: 'Buried four husbands. One twice', way: 'lantern', root: 'Blood', job: 'forage', after: 2 * BOSS_EVERY, room: { name: 'The Hearth', text: 'The fire was lit before any of us. Do not poke it.' },
    hello: ['Stand up straight. You are taller than that.', 'You smell of borrowed lamp.', 'There is a bigger goblin in you. He is asleep. Good.'], answer: 'I ate a big lunch.',
    wants: [
      { deed: 'find:flint', n: 1, text: 'Dig up a Ship’s Flint', short: 'Ship’s Flint found', ask: 'My third went down with a good flint in his pocket. I want the flint.', done: 'There. It never forgave the sea either.', reply: 'He says hello. He did not.' },
      { deed: 'lantern', n: 10, text: 'Throw Paid in Full 10 times with Widow Hob', short: 'thrown', ask: 'You throw like someone who wants it back. Show me again.', done: 'Better. That one had some temper in it.', reply: 'That one had a chair in it.' },
      boss('Now something your own size. Your real one.', 'Did you feel him turn over? Next time, let him up.', 'He wants breakfast.'),
    ],
    home: 'Fire is in. Shut the flap.', ride: 'Carry me level. I am not luggage.',
  },
};
export const PERSON_IDS = Object.keys(PEOPLE) as PersonId[];

/** Every pair of conditions, and what living side by side makes of them. */
export type PairId = 'hotirons' | 'hotfoot' | 'smoke' | 'hotsupper' | 'longwick' | 'loosefloor' | 'darkcellar' | 'roomservice' | 'rentday' | 'lowblow' | 'secondwind' | 'prizemoney' | 'nobodysaw' | 'lightsout' | 'warmwelcome';
export const PAIRS: Record<PairId, { of: [Way, Way]; name: string; text: string }> = {
  hotirons: { of: ['burn', 'trap'], name: 'Hot Irons', text: 'Trapping a foe sets it alight.' },
  hotfoot: { of: ['burn', 'stagger'], name: 'Hot Foot', text: 'A burning foe stays staggered for longer.' },
  smoke: { of: ['burn', 'blind'], name: 'Smoke', text: 'When a fire goes out, the foe’s next two hits are soft.' },
  hotsupper: { of: ['burn', 'mend'], name: 'Hot Supper', text: 'Every lick of fire on a foe heals him a little.' },
  longwick: { of: ['burn', 'lantern'], name: 'Long Wick', text: 'Every lick of fire on a foe fills the lantern a little.' },
  loosefloor: { of: ['trap', 'stagger'], name: 'Loose Floor', text: 'A foe that has just stopped staggering steps in a trap.' },
  darkcellar: { of: ['trap', 'blind'], name: 'Dark Cellar', text: 'A trapped foe’s next two hits are soft.' },
  roomservice: { of: ['trap', 'mend'], name: 'Room Service', text: 'His healing rests twice as fast while a foe is trapped.' },
  rentday: { of: ['trap', 'lantern'], name: 'Rent Day', text: `${CORE.name} traps whatever survives it.` },
  lowblow: { of: ['stagger', 'blind'], name: 'Low Blow', text: 'A staggered foe’s next two hits are soft.' },
  secondwind: { of: ['stagger', 'mend'], name: 'Second Wind', text: 'Staggering a foe heals him.' },
  prizemoney: { of: ['stagger', 'lantern'], name: 'Prize Money', text: 'Staggering a foe fills a quarter of the lantern.' },
  nobodysaw: { of: ['blind', 'mend'], name: 'Nobody Saw', text: 'Every soft hit he takes heals him.' },
  lightsout: { of: ['blind', 'lantern'], name: 'Lights Out', text: `${CORE.name} makes the foe’s next two hits soft.` },
  warmwelcome: { of: ['mend', 'lantern'], name: 'Warm Welcome', text: 'A good heal fills some of the lantern.' },
};
const PAIR_IDS = Object.keys(PAIRS) as PairId[];
export const pairOf = (a: PersonId, b: PersonId) => { const x = PEOPLE[a].way, y = PEOPLE[b].way; return PAIR_IDS.find((k) => PAIRS[k].of.includes(x) && PAIRS[k].of.includes(y) && x !== y)!; };
export const WAYS: Record<Way, string> = { stagger: 'Staggering', burn: 'Burning', mend: 'Healing', trap: 'Trapping', blind: 'Blinding', lantern: 'The lantern' };

/* ---- The Warren: two across and three down, cut out of the lining. His own nest is the middle left and never moves. ---- */
export const CELLS = 6, NEST = 2;
export const beside = (a: number, b: number) => (Math.abs(a - b) === 2) || (Math.abs(a - b) === 1 && a >> 1 === b >> 1);
const FIRST_DUG = [3, 5];
/** Scrap for the first, second and third space he digs. */
export const DIG_PRICE = [20, 40, 60];
export const metOf = (s: State, id: PersonId) => s.bonds?.[id] !== undefined;
export const bondOf = (s: State, id: PersonId) => s.bonds?.[id] ?? 0;
export const aboutOf = (s: State) => PERSON_IDS.filter((id) => s.mile > PEOPLE[id].after);
export const dugOf = (s: State) => s.dug ?? FIRST_DUG;
export const roomsOf = (s: State): (PersonId | null)[] => s.rooms ?? Array(CELLS).fill(null);
export const cellOf = (s: State, id: PersonId) => roomsOf(s).indexOf(id);
export const freeOf = (s: State) => dugOf(s).filter((c) => !roomsOf(s)[c]);
export const digPrice = (s: State) => DIG_PRICE[dugOf(s).length - FIRST_DUG.length];
/** At home, and so doing something about it: anyone with a room who is not in the sack. */
const inRoom = (s: State, c: number) => { const p = roomsOf(s)[c]; return p && p !== s.rider ? p : null; };

export interface Join { a: PersonId; b: PersonId; id: PairId; cells: [number, number] }
/** The pairs working now. Whoever rides along stands in his nest, and joins with whoever lives beside it. */
export function joins(s: State): Join[] {
  const out: Join[] = [], who = Array.from({ length: CELLS }, (_, c) => (c === NEST ? s.rider ?? null : inRoom(s, c)));
  for (let a = 0; a < CELLS; a++) for (let b = a + 1; b < CELLS; b++) if (beside(a, b) && who[a] && who[b]) out.push({ a: who[a]!, b: who[b]!, id: pairOf(who[a]!, who[b]!), cells: [a, b] });
  return out;
}

/* ---- Commands. ---- */
export function meet(s: State, id: PersonId) { if (metOf(s, id) || !aboutOf(s).includes(id)) return false; s.bonds = { ...s.bonds, [id]: 0 }; return true; }
export function take(s: State, id: PersonId | null, ev: Event[] = []) {
  if (id === (s.rider ?? null) || (id && !metOf(s, id)) || s.bossRun) return false;
  if (id) s.rider = id; else delete s.rider;
  if (id) already(s, ev);
  return true;
}
export function digOut(s: State, c: number) {
  const cost = digPrice(s); if (c === NEST || c < 0 || c >= CELLS || dugOf(s).includes(c) || cost === undefined || (s.scrap ?? 0) < cost) return false;
  s.scrap = s.scrap! - cost; s.dug = [...dugOf(s), c]; return true;
}
/** Give someone a space. If somebody is in it, and they had one, the two trade. With nowhere to trade to, the other packs, and can come back. */
export function house(s: State, id: PersonId, c: number) {
  if (bondOf(s, id) < 1 || !dugOf(s).includes(c)) return false;
  const rooms = [...roomsOf(s)], from = rooms.indexOf(id), other = rooms[c]; if (from === c) return false;
  if (from >= 0) rooms[from] = other; rooms[c] = id; s.rooms = rooms; return true;
}
export function unhouse(s: State, id: PersonId) { const c = cellOf(s, id); if (c < 0) return false; const rooms = [...roomsOf(s)]; rooms[c] = null; s.rooms = rooms; return true; }

/* ---- Wants. ---- */
export const wantOf = (s: State, id: PersonId): Want | null => PEOPLE[id].wants[bondOf(s, id)] ?? null;
export const doneOf = (s: State, id: PersonId) => s.favours?.[id] ?? 0;
function add(s: State, deed: Deed, n: number, ev: Event[]) {
  const id = s.rider, w = id && wantOf(s, id); if (!id || !w || w.deed !== deed) return;
  const now = Math.min(w.n, doneOf(s, id) + n); s.favours = { ...s.favours, [id]: now };
  if (now < w.n) { ev.push({ t: 'favour', id, n: now }); return; }
  s.favours[id] = 0; s.bonds = { ...s.bonds, [id]: bondOf(s, id) + 1 };
  if (deed.startsWith('find:')) { const k = deed.slice(5) as FindId; s.finds = { ...s.finds, [k]: (s.finds?.[k] ?? 0) - 1 }; }
  ev.push({ t: 'bond', id, mark: bondOf(s, id) });
}
/** He may have it in the sack already. */
function already(s: State, ev: Event[]) { const w = s.rider && wantOf(s, s.rider); if (w && w.deed.startsWith('find:') && s.finds?.[w.deed.slice(5) as FindId]) add(s, w.deed, 1, ev); }

/** After a haul: grub is counted, and a rare thing goes to whoever is in the sack wanting it. */
export function hauled(s: State, job: WorkId, amount: number, ev: Event[]) { if (job === 'forage') add(s, 'grub', amount, ev); already(s, ev); }
/** Where a want takes him: a place of work, or the road. */
export const whereFor = (s: State, w: Want): SpotId | 'fight' => (w.deed.startsWith('find:') ? FINDS[w.deed.slice(5) as FindId].from : w.deed === 'grub' ? spotOf(s, 'forage') : 'fight');
/** Somebody with a room of their own, and in it. */
export const atHome = (s: State, id: PersonId) => cellOf(s, id) >= 0 && s.rider !== id;
export const bossDown = (s: State, ev: Event[]) => add(s, 'boss', 1, ev);

/** While he fights, everyone at home keeps their own job going, one load for every four of his. */
export function lodgers(s: State) {
  for (let c = 0; c < CELLS; c++) {
    const id = inRoom(s, c); if (!id) continue;
    const { job } = PEOPLE[id], t = (s.lodge?.[id] ?? 0) + TICK, every = JOBS[job].time * 4; s.lodge = { ...s.lodge, [id]: t >= every ? 0 : t };
    if (t >= every) { if (job === 'forage') s.grub = (s.grub ?? 0) + 1; else s.scrap = (s.scrap ?? 0) + 1; }
  }
}

/* ---- What the pairs do. ---- */
/** How things stood before this tick, to see what has changed. */
export const before = (e: Enemy) => ({ burn: e.burn, stagger: e.stagger, slow: e.slow, blind: e.blind ?? 0 });
export interface Hands { heal(share: number): void; fill(amount: number): void; burnPower: number; maxHp: number }
const REST = 8;
/** Look at what changed for this foe, count it towards whatever the rider wants, and let the pairs answer. A pair answers once, then rests, so no two can feed each other for ever. */
export function chain(s: State, f: Fighter, e: Enemy, was: ReturnType<typeof before>, ev: Event[], h: Hands) {
  const staggered = e.stagger > was.stagger + 0.5, steadied = was.stagger > 0 && !e.stagger, lit = e.burn > 0 && !was.burn, out = was.burn > 0 && !e.burn, trapped = e.slow > was.slow + 0.5 && !was.slow, blinded = (e.blind ?? 0) > was.blind;
  const had = ev.length; let licks = 0, healed = 0, soft = 0, threw = false;
  for (let i = 0; i < had; i++) { const x = ev[i]; if (x.t === 'burn') licks++; else if (x.t === 'heal' || x.t === 'eat') healed += x.amount; else if (x.t === 'land' && x.id === 'core') threw = true; else if (was.blind && (x.t === 'foeSwing' || x.t === 'foeHeavy')) soft++; }
  if (staggered) add(s, 'stagger', 1, ev); if (lit) add(s, 'burn', 1, ev); if (trapped) add(s, 'trap', 1, ev); if (blinded) add(s, 'blind', 1, ev); if (healed) add(s, 'mend', 1, ev); if (threw) add(s, 'lantern', 1, ev);
  if (e.hp <= 0) return;
  const rest = (e.rest ??= {}); for (const k of Object.keys(rest) as PairId[]) rest[k] = Math.max(0, rest[k]! - TICK);
  const say = (id: PairId) => ev.push({ t: 'pair', id }), once = (id: PairId, now: boolean, then: () => void) => { if (!now || rest[id]) return; rest[id] = REST; then(); say(id); };
  /** Small and steady: it works every time, and is only called out the first. */
  const steady = (id: PairId, now: boolean, then: () => void) => { if (!now) return; then(); if (rest[id] === undefined) { rest[id] = 0; say(id); } };
  const blind = () => { e.blind = Math.max(2, e.blind ?? 0); };
  for (const { id } of joins(s)) switch (id) {
    case 'hotirons': once(id, trapped, () => { e.burn = Math.max(6, e.burn); e.burnPower = Math.max(e.burnPower, h.burnPower); }); break;
    case 'hotfoot': once(id, staggered && e.burn > 0, () => { e.stagger += 1.5; }); break;
    case 'smoke': once(id, out, blind); break;
    case 'hotsupper': steady(id, licks > 0, () => h.heal(0.006 * licks)); break;
    case 'longwick': steady(id, licks > 0, () => h.fill(2 * licks)); break;
    case 'loosefloor': once(id, steadied, () => { e.slow = Math.max(4, e.slow); }); break;
    case 'darkcellar': once(id, trapped, blind); break;
    case 'roomservice': steady(id, e.slow > 0, () => { for (const k of ['snack', 'bite'] as const) if (f.cds[k]) f.cds[k] = Math.max(0, f.cds[k]! - TICK); }); break;
    case 'rentday': once(id, threw, () => { e.slow = Math.max(5, e.slow); }); break;
    case 'lowblow': once(id, staggered, blind); break;
    case 'secondwind': once(id, staggered, () => h.heal(0.05)); break;
    case 'prizemoney': once(id, staggered, () => h.fill(25)); break;
    case 'nobodysaw': steady(id, soft > 0, () => h.heal(0.03)); break;
    case 'lightsout': once(id, threw, blind); break;
    case 'warmwelcome': once(id, healed >= h.maxHp * 0.04, () => h.fill(15)); break;
  }
}

/* ---- The one thing to do next. ---- */
export type Go = { to: 'city'; who?: PersonId } | { to: 'warren'; who?: PersonId } | { to: 'job'; job: 'fight' } | { to: 'job'; job: WorkId; at: SpotId } | { to: 'make'; make: Make } | { to: 'roots' } | { to: 'boss' };
export interface Next { text: string; note: string; go: Go; who?: PersonId; find?: FindId; have?: number; need?: number }
/** His roots start to matter with this level. */
export const ROOTS_LEVEL = 4;
const plainName = (n: string) => n.replace('The ', 'the ');
/** Everything the game would like to say is said here, one thing at a time, and one tap goes there. */
export function nextUp(s: State): Next | null {
  if (s.level < 3 || s.bossRun) return null;
  const about = aboutOf(s), foe = s.bossReady ? FOES[bossFor(s.mile)] : null, m = nextMake(s), make = (): Next => ({ text: m!.name, note: m!.say, go: { to: 'make', make: m!.make }, find: m!.make.id });
  // he is in the middle of making something, or has just got the last of what it needs
  if (jobOf(s) !== 'fight') { if (m) return make(); if (s.goal || s.making) return null; }
  const lodger = PERSON_IDS.find((id) => bondOf(s, id) > 0 && cellOf(s, id) < 0);
  if (lodger && freeOf(s).length) return { text: `Give ${PEOPLE[lodger].name} a room`, note: 'Waiting in the Warren', go: { to: 'warren', who: lodger }, who: lodger };
  const knows = foe && about.find((id) => PEOPLE[id].knows?.boss === foe.id && !metOf(s, id));
  if (knows) return { text: `Ask about ${plainName(foe!.name)}`, note: 'Somebody in Overhead knows him', go: { to: 'city', who: knows }, who: knows };
  const w = s.rider && wantOf(s, s.rider), housed = PERSON_IDS.some((id) => cellOf(s, id) >= 0), left = s.level >= ROOTS_LEVEL && !s.aim ? points(s) : 0;
  const beat = (): Next => ({ text: `Beat ${plainName(foe!.name)}`, note: s.rider ? `${PEOPLE[s.rider].name} is coming too` : 'Take somebody along', go: s.rider ? { to: 'boss' } : { to: 'city' }, who: s.rider });
  // with somebody at home the boss comes first: grow, eat, bring a friend, go
  if (foe && housed) {
    if (left > 0) return { text: `Grow his roots`, note: `${left} ${left === 1 ? 'point' : 'points'} to spend`, go: { to: 'roots' } };
    if (m) return make();
    if ((!s.rider || (!joins(s).length && cellOf(s, s.rider) >= 0)) && about.length > 1) {
      const home = PERSON_IDS.find((id) => cellOf(s, id) >= 0)!, who = about.find((id) => cellOf(s, id) < 0) ?? about.find((id) => id !== s.rider)!;
      return { text: 'Take somebody else along', note: `${PEOPLE[home].name} is in, beside your nest`, go: { to: 'city', who }, who };
    }
    return beat();
  }
  if (s.rider && w && w.deed !== 'boss') {
    const at = whereFor(s, w), have = doneOf(s, s.rider);
    if (at === 'fight') return { text: w.text, note: `${have} of ${w.n}`, go: { to: 'job', job: 'fight' }, who: s.rider, have, need: w.n };
    if (spotOpen(s, at)) return { text: w.text, note: w.deed === 'grub' ? `${have} of ${w.n}` : `Turns up within ${nextFind(s, at)} hauls`, go: { to: 'job', job: SPOTS[at].job, at }, who: s.rider, have, need: w.n };
  }
  if (foe) return m ? make() : beat();
  if (left >= 3) return { text: `Grow his roots`, note: `${left} points to spend`, go: { to: 'roots' } };
  const fresh = about.find((id) => !metOf(s, id));
  if (fresh) return { text: 'Somebody new in Overhead', note: PEOPLE[fresh].trade, go: { to: 'city', who: fresh }, who: fresh };
  const open = about.filter((id) => { const x = id !== s.rider && wantOf(s, id); if (!x || x.deed === 'boss') return false; const at = whereFor(s, x); return at === 'fight' || spotOpen(s, at); }).sort((a, b) => bondOf(s, a) - bondOf(s, b))[0];
  if (open && (!s.rider || !w)) return { text: `${PEOPLE[open].name} wants something`, note: wantOf(s, open)!.text, go: { to: 'city', who: open }, who: open };
  return null;
}
