import type { State } from './engine';
import { type SkillId, markOf } from './data';
import { FILE_OF, FIRST_KEPT } from './library';

/* What the filing cabinet means in a fight: whether a card is his, what a slot's level brings, and what each form may do. */
const sets = new WeakMap<string[], { n: number; of: Set<string> }>();
/** Whether a card has been unlocked, by the name it has in a save. Asked many times a tick, so the answer is kept until his cards change. */
export function has(s: State, card: string): boolean {
  const own = KNACKS[card]; if (own) return markOf(s.used?.[own.skill] ?? 0) >= KNACK_AT;
  const all = s.cards; if (!all?.length) return false;
  let k = sets.get(all); if (!k || k.n !== all.length) sets.set(all, k = { n: all.length, of: new Set(all) }); if (!k.of.has(card)) return false;
  // a habit is at work only while its drawer is one of the two kept open
  const f = FILE_OF[card]; return !f || (s.kept ?? FIRST_KEPT).includes(f);
}

/** The mark at which a skill learns something about itself. */
export const KNACK_AT = 5;
/** What each skill learns at that mark. These were passives bought with points; now they come from using the skill, and the fight still asks for them by their old names. Names and lines are drafts. */
export const KNACKS: Record<string, { skill: SkillId; name: string; text: string; line: string }> = {
  'not-fair': { skill: 'bonk', name: 'Not Fair', text: 'Counts a trapped foe as a staggered one.', line: 'It was not a duel. It was a foot in a trap.' },
  'bad-mood': { skill: 'frenzy', name: 'Bad Mood', text: 'Lasts 3 seconds longer.', line: 'I was nearly done. Then I remembered something else.' },
  'big-mouthful': { skill: 'bite', name: 'Big Mouthful', text: 'Can heal twice as much at a time.', line: 'Chewing is for people with time.' },
  'pocketful': { skill: 'sand', name: 'Pocketful', text: 'Softens one more hit.', line: 'Bigger pockets. Same sand.' },
  'bigger-teeth': { skill: 'frost', name: 'Bigger Teeth', text: 'Holds for 3 seconds longer.', line: 'Found a bigger one. It found me first.' },
  'blow-harder': { skill: 'gale', name: 'Blow Harder', text: 'Ready 4 seconds sooner when it bursts a burn.', line: 'Patched the patch.' },
  'proper-edge': { skill: 'sharpen', name: 'Proper Edge', text: 'The sharpened skill hits half as hard again.', line: 'You could shave with it. I will not.' },
  'deeper-bag': { skill: 'rummage', name: 'Deeper Bag', text: 'Takes 3 more seconds off every rest.', line: 'There is a second bottom.' },
  'whole-box': { skill: 'nail', name: 'Whole Box', text: 'Holds seven nails, not five.', line: 'Bought in bulk. Found in bulk.' },
  'lower': { skill: 'low', name: 'Lower', text: 'Also counts the first second after the big move lands.', line: 'There is always lower.' },
  'on-the-shelf': { skill: 'keep', name: 'On the Shelf', text: 'Every souvenir works half as well again.', line: 'I have a shelf.' },
  'spare': { skill: 'straw', name: 'Spare', text: 'The weapon’s own skill is ready again when the 8 seconds are up.', line: 'I brought two.' },
  'still-tacky': { skill: 'glue', name: 'Still Tacky', text: 'Holds 2 seconds longer.', line: 'Give it a minute. Give it several.' },
  vintage: { skill: 'eggs', name: 'Vintage', text: 'Going off starts the burn’s time again.', line: 'Laid in a better year.' },
  'lucky-dip': { skill: 'wrong', name: 'Lucky Dip', text: 'Never the same bottle twice running.', line: 'I shook the crate.' },
  'down-in-one': { skill: 'swig', name: 'Down in One', text: 'Takes no time to drink.', line: 'Down in one. Up in two.' },
  'already-running': { skill: 'run', name: 'Already Running', text: 'The first 2 seconds count double.', line: 'I started before you did.' },
  'take-a-number': { skill: 'next', name: 'Take a Number', text: 'Finishes from a little higher.', line: 'Numbers are free.' },
  'lid-on': { skill: 'kettle', name: 'Lid On', text: 'Keeps half its boil after a bang.', line: 'Waste of steam otherwise.' },
  'kicked-it-twice': { skill: 'screw', name: 'Kicked It Twice', text: 'What it sets off hits a quarter harder.', line: 'Once for luck.' },
  cosy: { skill: 'alight', name: 'Cosy', text: 'His own fire can never finish him.', line: 'You get used to it.' },
  'thick-smoke': { skill: 'douse', name: 'Thick Smoke', text: 'Three attacks miss, not two.', line: 'Cough. Sorry.' },
  furniture: { skill: 'blaze', name: 'Furniture', text: 'Each thing alight adds 2 seconds to the burn.', line: 'I brought kindling. It was the furniture.' },
  'good-spring': { skill: 'rat', name: 'Good Spring', text: 'Winds down a third slower.', line: 'Oiled it. It bit me.' },
  'not-so-mild': { skill: 'pepper', name: 'Not So Mild', text: 'The burn lasts 6 seconds, not 4.', line: 'I changed the label.' },
  'dry-store': { skill: 'log', name: 'Dry Store', text: 'Feeds a fire up to four times as hot.', line: 'Seasoned two years. By somebody else.' },
  'knows-the-way': { skill: 'hole', name: 'Knows the Way', text: 'Ready 3 seconds sooner after a move it broke.', line: 'Left, left, down, left.' },
  'large-print': { skill: 'rites', name: 'Large Print', text: 'He reads the line in half the time.', line: 'I skip to the end.' },
  'acquired-taste': { skill: 'shroom', name: 'Acquired Taste', text: 'He sees double for 7 seconds.', line: 'We both enjoyed it.' },
  regulars: { skill: 'knock', name: 'Regulars', text: 'Every fight starts as if he had knocked once already.', line: 'They know my knock.' },
  'one-more-prop': { skill: 'prop', name: 'One More Prop', text: 'A lump every 3 seconds, not 4.', line: 'It was like that when I got here.' },
  'green-fingers': { skill: 'seed', name: 'Green Fingers', text: 'Grows every second hit, not every third.', line: 'I sing to it. It is not a nice song.' },
  'deep-plate': { skill: 'plate', name: 'Deep Plate', text: 'He holds the plate out for 7 seconds.', line: 'Notes are also accepted.' },
  'spare-hat': { skill: 'ringer', name: 'Spare Hat', text: 'It takes three big blows.', line: 'Better dressed than me.' },
  'regular-miracle': { skill: 'miracle', name: 'Regular Miracle', text: 'Rests a minute, not a minute and a half.', line: 'Second time it was still dull.' },
  'dinner-is-served': { skill: 'bigger', name: 'Dinner Is Served', text: 'He rings in half the time.', line: 'It knows my bell.' },
  loaded: { skill: 'jackpot', name: 'Loaded', text: 'Rests 4 seconds less.', line: 'The house is me.' },
  'double-stitch': { skill: 'snack', name: 'Double Stitch', text: 'Heals again, half as much, 4 seconds later.', line: 'The first one was for practice.' },
};
/** What a skill learns at its fifth mark, if that has been written. */
export const knackOf = (skill: SkillId) => Object.values(KNACKS).find((k) => k.skill === skill);

/** What the three steps of a slot bring: open, then whatever is in it is ready when a fight starts and rests half as long after its first use, then it rests a fifth less as well. */
export const BREAK_AT = { ready: 2, quick: 3 };

/** The two things he can turn into. While he is one of them he has only its own moves. */
export type FormId = 'hob' | 'fomor';
/** The landing whose boss he has to have beaten in all four places. At 0, each boss once at any depth will do. Neither can be bought. */
export const FORM_AT: Record<FormId, number> = { hob: 0, fomor: 30 };
export type MoveId = 'wait' | 'belly' | 'stamp' | 'sit' | 'slam' | 'lift' | 'beat';
/** In seconds: rest, cast until the first blow of it lands, and end until he can do anything else, as long as it takes to watch in render/form-acts.ts. hits: each blow as a multiple of a plain swing. */
export const MOVES: Record<MoveId, { name: string; text: string; rest: number; cast: number; end: number; hits: number[] }> = {
  wait: { name: 'Wait For It', text: 'A chop that hits harder the longer he winds up.', rest: 2.4, cast: 0.8, end: 1.5, hits: [5] },
  belly: { name: 'Belly First', text: 'Takes a big move on the belly for half damage, and bounces the foe back.', rest: 6, cast: 0.3, end: 1, hits: [] },
  stamp: { name: 'Mind Your Feet', text: 'A stamp. The next chop lands twice.', rest: 5, cast: 0.4, end: 1, hits: [2.5] },
  sit: { name: 'Sit Down', text: 'Sits on the foe, which is trapped and hurt more every second.', rest: 8, cast: 0.6, end: 2.9, hits: [1.5, 2.5, 3.5, 5] },
  slam: { name: 'Both Fists', text: 'Heavy, and it staggers.', rest: 2.8, cast: 0.5, end: 1.2, hits: [7] },
  lift: { name: 'Pick It Up', text: 'Lifts the foe and hits the floor with it, bosses included. It stops a big move.', rest: 6, cast: 1.5, end: 2.2, hits: [11] },
  beat: { name: 'Louder', text: 'Beats his chest. Every hit after it is stronger until he changes back.', rest: 4, cast: 0.4, end: 1.3, hits: [] },
};
/** takes: how much of a blow gets through. moves: in the order he reaches for them. */
export const FORM_RULES: Record<FormId, { time: number; takes: number; moves: MoveId[] }> = {
  hob: { time: 12, takes: 0.8, moves: ['belly', 'sit', 'stamp', 'wait'] },
  fomor: { time: 10, takes: 0.7, moves: ['lift', 'beat', 'slam'] },
};
