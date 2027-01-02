import type { ItemId } from '../sim/hoard';
import type { SkillId } from '../sim/data';
import type { Combo, Status } from '../sim/engine';

/* How long each skill takes to watch. The rules decide in a third of a second; an eye needs longer. So on screen a skill
   is a small act of its own: the tool comes out and is held up, it is used, and only then does the result land on the foe.
   Nothing here changes when a skill is ready or what it does. */

export type Move = 'charge' | 'butt' | 'lob' | 'lobJar' | 'lobTrap' | 'fling' | 'hurl' | 'pump' | 'tantrum' | 'haul' | 'hone' | 'mend' | 'guard' | 'cut' | 'cutUp' | 'jab' | 'lean' | 'swig' | 'set' | 'stand' | 'peer' | 'taper' | 'chime' | 'hug' | 'ogle' | 'kick' | 'knock' | 'pat';
/** pose: what he does, from when to when. hit: when the result shows. end: when he is free for the next. All in seconds. */
export interface Act { pose: readonly (readonly [Move, number, number])[]; hit: number; end: number }
export const ACTS: Record<SkillId, Act> = {
  kindle: { pose: [['lob', 0, 1.3]], hit: 0.92, end: 1.25 },
  coals: { pose: [['lobJar', 0, 1.3]], hit: 0.92, end: 1.25 },
  frost: { pose: [['lobTrap', 0, 0.95]], hit: 0.92, end: 1.25 },
  gale: { pose: [['pump', 0, 1.45]], hit: 1.1, end: 1.45 },
  skulls: { pose: [['hurl', 0.05, 0.36], ['hurl', 0.36, 0.64], ['hurl', 0.64, 0.96]], hit: 1.08, end: 1.25 },
  bonk: { pose: [['charge', 0, 0.6], ['butt', 0.6, 1.05]], hit: 0.74, end: 1.05 },
  bite: { pose: [['charge', 0, 0.45], ['butt', 0.45, 0.95]], hit: 0.6, end: 1 },
  anchor: { pose: [['haul', 0, 1.1]], hit: 1, end: 1.3 },
  rummage: { pose: [['haul', 0, 1.35]], hit: 1.05, end: 1.3 },
  sharpen: { pose: [['hone', 0, 1.15]], hit: 1, end: 1.15 },
  snack: { pose: [['mend', 0, 1.2]], hit: 0.9, end: 1.2 },
  frenzy: { pose: [['tantrum', 0, 1.15]], hit: 0.4, end: 1.15 },
  grave: { pose: [['cut', 0.1, 0.42], ['cut', 0.45, 0.77], ['cut', 0.8, 1.1]], hit: 1.02, end: 1.3 },
  reel: { pose: [['charge', 0, 0.35], ['cut', 0.35, 0.6], ['cutUp', 0.6, 1.05]], hit: 0.5, end: 1.1 },
  change: { pose: [['tantrum', 0, 0.6], ['cut', 0.6, 0.95]], hit: 0.72, end: 1.05 },
  timber: { pose: [['cut', 0, 1.9]], hit: 0.8, end: 1.5 },
  spin: { pose: [['tantrum', 0, 1.3]], hit: 1.05, end: 1.35 },
  stuck: { pose: [['cut', 0, 1.15]], hit: 0.48, end: 1 },
  slaps: { pose: [['jab', 0, 0.55]], hit: 0.23, end: 0.55 },
  still: { pose: [['stand', 0, 3]], hit: 3, end: 3.05 },
  wire: { pose: [['set', 0, 1]], hit: 0.55, end: 1 },
  // answers to a foe's big move cannot wait
  sand: { pose: [['fling', 0, 0.5]], hit: 0.2, end: 0.5 },
  guard: { pose: [['guard', 0, 0.9]], hit: 0, end: 0.9 },
  lean: { pose: [['lean', 0, 0.9]], hit: 0, end: 0.9 },
  drink: { pose: [['swig', 0, 0.9]], hit: 0, end: 0.9 },
  // borrowed moves, until each has one of its own
  nail: { pose: [['jab', 0, 0.5]], hit: 0.2, end: 0.5 },
  low: { pose: [['charge', 0, 0.3], ['cutUp', 0.3, 0.75]], hit: 0.4, end: 0.8 },
  keep: { pose: [['haul', 0, 0.5], ['cut', 0.5, 0.95]], hit: 0.7, end: 1.05 },
  straw: { pose: [['tantrum', 0, 0.5], ['cut', 0.5, 1.1]], hit: 0.75, end: 1.2 },
  rat: { pose: [['set', 0, 1]], hit: 0.55, end: 1 },
  glue: { pose: [['lobJar', 0, 1.3]], hit: 0.92, end: 1.25 },
  eggs: { pose: [['lob', 0, 1.3]], hit: 0.92, end: 1.25 },
  wrong: { pose: [['lob', 0, 1.1]], hit: 0.8, end: 1.1 },
  swig: { pose: [['swig', 0, 0.9]], hit: 0.6, end: 0.95 },
  alight: { pose: [['tantrum', 0, 0.8]], hit: 0.3, end: 0.8 },
  douse: { pose: [['lob', 0, 1.1]], hit: 0.7, end: 1.1 },
  blaze: { pose: [['lobJar', 0, 1.3]], hit: 0.92, end: 1.25 },
  kettle: { pose: [['lobJar', 0, 1.2]], hit: 0.85, end: 1.15 },
  screw: { pose: [['charge', 0, 0.25], ['jab', 0.25, 0.75]], hit: 0.45, end: 0.8 },
  run: { pose: [['charge', 0, 0.9], ['butt', 0.9, 1.35]], hit: 1.05, end: 1.35 },
  next: { pose: [['charge', 0, 0.6], ['butt', 0.6, 1.05]], hit: 0.74, end: 1.05 },
  // the thirteen found in the depths
  pepper: { pose: [['haul', 0, 0.3], ['stand', 0.3, 0.5], ['butt', 0.5, 0.95]], hit: 0.72, end: 0.95 },
  log: { pose: [['lob', 0, 0.8]], hit: 0.55, end: 0.8 },
  hole: { pose: [['set', 0, 0.35], ['cutUp', 0.8, 1.2]], hit: 0.9, end: 1.2 },
  rites: { pose: [['haul', 0, 0.55], ['stand', 0.55, 1.15], ['cut', 1.15, 1.6]], hit: 1.35, end: 1.6 },
  shroom: { pose: [['haul', 0, 0.35], ['stand', 0.35, 0.9]], hit: 0.6, end: 0.95 },
  knock: { pose: [['knock', 0, 0.8], ['stand', 0.8, 1]], hit: 0.8, end: 1 },
  prop: { pose: [['haul', 0, 0.6], ['pat', 0.6, 1.05], ['kick', 1.05, 1.45], ['stand', 1.45, 2]], hit: 1.9, end: 2 },
  seed: { pose: [['haul', 0, 0.3], ['stand', 0.3, 1.1]], hit: 0.3, end: 1.1 },
  plate: { pose: [['guard', 0, 0.6]], hit: 0.3, end: 0.6 },
  ringer: { pose: [['set', 0, 0.9]], hit: 0.7, end: 0.9 },
  miracle: { pose: [['stand', 0, 0.3]], hit: 0.1, end: 0.3 },
  bigger: { pose: [['pump', 0, 0.8], ['stand', 0.8, 1.9]], hit: 1.55, end: 1.9 },
  jackpot: { pose: [['haul', 0, 0.3], ['pat', 0.3, 0.82], ['stand', 0.82, 1.6]], hit: 1.4, end: 1.6 },
};
export const ANSWERS: readonly string[] = ['sand', 'guard', 'lean', 'drink'];
/** The strokes of the bellows, as he pulls and as the wind leaves. */
export const STROKE = 0.35, STROKES = [0.3, 0.65, 1] as const;

/** One skill being played out. It waits for the rules (`landed`) and for the eye (`hit`), whichever is later. */
export interface Showing<E> { id: SkillId; act: Act; from: number; pace: number; lit: boolean; held: boolean; landed: boolean; shown: boolean; amount: number; flare: boolean; crit?: Combo; left?: Status[]; after: E[]; gift?: ItemId }
/** With others waiting he hurries, but never so much that it cannot be read. */
export const paceFor = (waiting: number) => (waiting > 1 ? 0.62 : waiting ? 0.78 : 1);
