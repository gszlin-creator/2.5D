import type { SkillId, WorkId } from '../sim/data';
import type { Combo, Event } from '../sim/engine';
import TAKES from './effects.json';

/* Which sound goes with what. Nothing here knows how a sound is made or played, and nothing in the rules knows there is sound:
   the picture calls these as it shows a thing, so the ear and the eye always agree. */

export type Cue = keyof typeof TAKES;
/** vol: beside its usual loudness. wait: seconds from now. take: which of its recordings, instead of any. */
export interface How { vol?: number; wait?: number; take?: number }
export type Beat = readonly [at: number, cue: Cue, how?: How];

const every = (cue: Cue, times: readonly number[], how: How = {}): Beat[] => times.map((t) => [t, cue, how]);
/** What a skill sounds like on the way to landing. Times are those of `wind` in stage.ts, and stretch with it. */
export const WIND: Partial<Record<SkillId, readonly Beat[]>> = {
  grave: every('dig', [0.3, 0.65, 0.98]), change: [[0.04, 'jingle']], reel: [...every('scurry', [0.02, 0.2]), [0.3, 'chain']],
  kindle: [[0.1, 'light'], [0.53, 'lob']], coals: [[0.1, 'light', { vol: 0.7 }], [0.53, 'lob']], frost: [[0.05, 'chain', { vol: 0.5 }], [0.55, 'lob']],
  skulls: [0, 1, 2].flatMap((i): Beat[] => [[0.18 + i * 0.28, 'swish'], ...(i < 2 ? [[0.52 + i * 0.28, 'skull', { take: i }] as const] : [])]),
  sharpen: [0.2, 0.45, 0.7, 0.92].map((t, i): Beat => [t, 'hone', { take: i }]), rummage: [0, 1, 2, 3, 4].map((i): Beat => [0.2 + i * 0.17, 'clatter', { take: i }]),
  bite: every('scurry', [0.05, 0.22, 0.38]), bonk: every('scurry', [0.05, 0.2, 0.35, 0.5]), snack: [0, 1, 2].map((i): Beat => [0.1 + i * 0.333, 'stitch', { take: i }]),
  guard: [[0, 'lid']], lean: [[0, 'lid', { vol: 0.8 }]], timber: [[0.45, 'swish']], spin: [0.1, 0.35, 0.58, 0.8].map((t, i): Beat => [t, 'swish', { vol: 0.5 + i * 0.15 }]), stuck: [[0.25, 'swish']],
  slaps: [[0.1, 'swish', { vol: 0.5 }]], drink: [[0.1, 'bottle', { vol: 0.4 }]], wire: [0.2, 0.4].map((t, i): Beat => [t, 'stitch', { take: i }]), gale: [0.3, 0.65, 1].map((t, i): Beat => [t, 'puff', { take: i }]),
  nail: [[0.05, 'swish', { vol: 0.4 }]], low: every('scurry', [0.02, 0.15]), keep: [[0.1, 'clatter', { take: 0 }]], straw: [[0.35, 'swish']], rat: [0.15, 0.3, 0.45].map((t, i): Beat => [t, 'stitch', { take: i }]),
  glue: [[0.53, 'lob']], eggs: [[0.53, 'lob']], wrong: [[0.1, 'clatter', { take: 1 }], [0.45, 'lob']], swig: [[0.1, 'bottle', { vol: 0.4 }]],
  alight: [[0.1, 'puff', { take: 0 }]], douse: [[0.4, 'lob']], blaze: [[0.53, 'lob']],
  pepper: [[0.1, 'chomp', { vol: 0.4 }], [0.6, 'puff', { take: 0 }]], log: [[0.3, 'lob']], hole: every('dig', [0.05, 0.3]), rites: [[0.6, 'found', { vol: 0.5 }]], shroom: [[0.15, 'chomp', { vol: 0.5 }]],
  knock: every('bonk', [0.15, 0.4, 0.65], { vol: 0.5 }), prop: [[0.7, 'clatter', { take: 0 }], [1.2, 'bonk', { vol: 0.6 }]], seed: [[0.15, 'stitch', { take: 0 }]], plate: [[0.05, 'lid', { vol: 0.6 }]], ringer: [[0.2, 'clatter', { take: 1 }]],
  bigger: every('jingle', [0.1, 0.4, 0.7]), miracle: [[0, 'keen', { vol: 0.3 }]], jackpot: [[0.55, 'chain'], ...every('jingle', [0.8, 1, 1.2], { vol: 0.5 })],
  kettle: [[0.5, 'lob']], screw: [[0.2, 'swish', { vol: 0.5 }]], run: every('scurry', [0.05, 0.25, 0.45, 0.65, 0.85]), next: every('scurry', [0.05, 0.2, 0.35, 0.5]),
};

const LANDS: Partial<Record<SkillId, Cue>> = { kindle: 'bottle', coals: 'coals', frost: 'trap', skulls: 'skulls', bite: 'chomp', bonk: 'bonk', anchor: 'anchor', sand: 'sand', grave: 'bury', reel: 'catch', change: 'sock', frenzy: 'tantrum', sharpen: 'keen', rummage: 'found', timber: 'slam', spin: 'chop', stuck: 'chomp', slaps: 'slap', still: 'keen', wire: 'chain', nail: 'chop', low: 'thump', keep: 'chop', straw: 'slam', rat: 'chain', glue: 'bottle', eggs: 'bottle', wrong: 'bottle', swig: 'draught', kettle: 'coals', alight: 'coals', douse: 'sand', blaze: 'coals', screw: 'trap', run: 'bonk', next: 'bonk', pepper: 'blaze', log: 'coals', hole: 'thump', rites: 'slam', shroom: 'mend', knock: 'catch', prop: 'slam', seed: 'bury', plate: 'clang', ringer: 'found', miracle: 'rise', bigger: 'chomp', jackpot: 'coins' };

/** The moment a blow or a skill is seen to land. He swings all day, so his plain blows stay behind the music. */
export function landing(id: SkillId | 'swing', move: string, flare: boolean, crit?: Combo): Beat[] {
  const out: Beat[] = [];
  if (id === 'swing') out.push([0, move === 'cut' || move === 'cutUp' ? 'chop' : move === 'fling' ? 'fling' : move === 'slap' ? 'slap' : 'thump', { vol: crit ? 1 : 0.7 }]);
  else if (id === 'gale') out.push([0, flare ? 'blaze' : 'draught']);
  else { const c = LANDS[id]; if (c) out.push([0, c]); if (flare && id === 'coals') out.push([0.02, 'blaze', { vol: 0.8 }]); }
  if (crit) out.push([0, 'crit', { vol: id === 'swing' ? 0.7 : 0.9 }]);
  return out;
}

/** Everything else that happens in a fight or on the road, as it is shown. */
export function heard(e: Event): Beat[] {
  switch (e.t) {
    case 'heal': return [[0, 'mend']];
    case 'foeCast': return [[0, e.kind === 'channel' ? 'violet' : 'red']];
    case 'trick': return e.id === 'toll' || e.id === 'tenth' ? [[0, 'toll']] : e.id === 'taken' || e.id === 'backwash' || e.id === 'tide' || e.id === 'bark' || e.id === 'chip' || e.id === 'returned' ? [] : e.id === 'buried' || e.id === 'rooted' ? [[0, 'broken', { vol: 0.6 }]] : e.id === 'lent' ? [[0, 'spike']] : e.id === 'bounce' ? [] : [[0, 'perfect', { vol: 0.5 }]];
    case 'foeDrain': return [[0, 'drain']];
    case 'broken': return [[0, 'broken']];
    case 'stagger': return [[0, 'stagger'], ...(e.perfect ? [[0.1, 'perfect'] as const] : [])];
    case 'spike': return [[0, 'spike']];
    case 'wrench': return [[0, 'chop'], [0.02, 'slam', { vol: 0.7 }]];
    case 'mark': case 'jobMark': return [[0.4, 'mark']];
    case 'thing': return [[0.45, 'find']];
    case 'learn': case 'form': return [[0.5, 'learn']];
    case 'level': return [[0.4, 'level']];
    case 'deeper': return [[0.3, 'toll']];
    case 'bossReady': return [[0.8, 'ready']];
    case 'made': return [[0, 'made']];
    case 'rare': return [[0.45, 'find']];
    case 'helped': return [[0, 'choose']];
    case 'roof': return [[0, 'through']];
    case 'down': return [[0.1, 'down']];
    default: return [];
  }
}
/** A foe's blow reaching him. */
export const taken = (heavy: boolean, blocked: boolean): Beat => (blocked ? [0, heavy ? 'parry' : 'clang'] : heavy ? [0.06, 'slam'] : [0.06, 'ouch', { vol: 0.8 }]);
export const HAUL: Partial<Record<WorkId, Cue>> = { forage: 'splash' };

/** Great moments that the music makes room for: how far down it goes, and for how many seconds. */
export const ROOM: Partial<Record<Cue, readonly [number, number]>> = { paid: [0.45, 1], arrive: [0.25, 1.6], bossfall: [0.2, 1.6], win: [0.06, 3.4], down: [0.06, 2.9], level: [0.2, 1.7], learn: [0.35, 1.6], find: [0.35, 1.5], ready: [0.3, 1.9], card: [0.35, 1.8], made: [0.4, 1.4], through: [0.45, 1.2] };
/** Pieces of tune. They take turns, or two good things at once make one bad noise. The number is how many seconds each will wait. */
export const TURNS: Partial<Record<Cue, number>> = { win: 1, down: 1, level: 5, learn: 5, find: 5, ready: 5, made: 2, toll: 0.6 };
export const CUES = Object.keys(TAKES) as Cue[];
export { TAKES };
