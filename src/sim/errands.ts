import { type Event, type State, deed, unlocked } from './engine';
import { FOES, SKILLS, type SkillId } from './data';

/* Things people in Gloomreach ask of him. Each is a few steps from one person, told in talk, and ends in something only they can give.
   Nothing here counts anything of its own: every step is a number the game keeps anyway, from where it stood when they asked. */

/** Who asks, by their name in src/stroll/people.ts. */
export type Asker = 'marrow';
const NAMES: Record<Asker, string> = { marrow: 'Doctor Marrow' };
export type ErrandId = 'manual';
export interface Task { /** What he has to do, for the Places page. */ job: string; of: (s: State) => number; need: number; /** Said when they ask, and when he comes back with it done. */ say: string[]; back: string[] }
export interface Errand { id: ErrandId; who: Asker; name: string; /** What he says to start it. */ ask: string; /** On the Places page before it has begun. */ rumour: string; /** What the last step brings, and the study notes the others do. */ skill: SkillId; notes: number; tasks: Task[] }
export const ERRANDS: Record<ErrandId, Errand> = {
  manual: { id: 'manual', who: 'marrow', name: 'Page Six', ask: 'What is that little book?', rumour: 'Doctor Marrow has a little book, and keeps hiding it.', skill: 'slaps', notes: 10, tasks: [
    // Old Bones was asked for first, and has moved to the Rootvault since. He still counts, so that nobody who was in the middle of it loses by it
    { job: `Beat ten ${FOES.spindle.name}s`, of: (s) => (s.beaten?.spindle ?? 0) + (s.beaten?.knucklebone ?? 0), need: 10, say: ['The Five Slaps. An army manual. Page six is missing.', 'It wants strong wrists. Go and beat ten Last Bells.', 'Count them. I shall know.'], back: ['Ten? Show me the wrists. Yes. Nasty. Good.'] },
    { job: 'Dig ten loads', of: (s) => s.worked?.dig ?? 0, need: 10, say: ['Now dig. Ten loads. Slapping is all in the shoulders.'], back: ['Look at those shoulders. Dreadful. Better, though.'] },
    { job: 'Beat a boss', of: (s) => s.bossesBeaten, need: 1, say: ['Last part. Go and win against something large.'], back: ['You won? Then you hardly need the book. Take it.', 'If you find page six, do not tell me.'] }] },
};
export const ERRAND_IDS = Object.keys(ERRANDS) as ErrandId[];

/** Where one stands: not begun, being done, done and not yet told, or over. */
export function errand(s: State, id: ErrandId): { at: 'new' } | { at: 'over' } | { at: 'doing'; task: Task; n: number } | { at: 'ready'; task: Task; n: number } {
  const E = ERRANDS[id], e = s.errands?.[id]; if (unlocked(s, E.skill) || (e && e.step >= E.tasks.length)) return { at: 'over' }; if (!e) return { at: 'new' };
  const task = E.tasks[e.step], n = Math.max(0, Math.min(task.need, task.of(s) - e.from)); return { at: n >= task.need ? 'ready' : 'doing', task, n };
}
const begin = (s: State, id: ErrandId, step: number) => { s.errands = { ...s.errands, [id]: { step, from: ERRANDS[id].tasks[step]?.of(s) ?? 0 } }; };
const mine = (who: string) => ERRAND_IDS.find((k) => ERRANDS[k].who === who);

/** What he can bring up with somebody, or null if there is nothing between them. */
export function topic(s: State, who: string): string | null { const id = mine(who); if (!id) return null; const { at } = errand(s, id); return at === 'over' ? null : at === 'new' ? ERRANDS[id].ask : at === 'ready' ? 'It is done.' : `About ${ERRANDS[id].name}.`; }
/** He brings it up. Whatever that settles is settled, and this is what they say. */
export function raise(s: State, who: string): { say: string[]; notes?: number; won?: SkillId; ev: Event[] } {
  const id = mine(who), ev: Event[] = []; if (!id) return { say: [], ev }; const E = ERRANDS[id], e = errand(s, id);
  if (e.at === 'new') { begin(s, id, 0); return { say: E.tasks[0].say, ev }; }
  if (e.at === 'doing') return { say: [`${e.task.job}. ${e.task.need > 1 ? `That is ${e.n} so far.` : 'Not yet, by the look of you.'}`], ev };
  if (e.at === 'over') return { say: [], ev };
  const step = s.errands![id]!.step + 1, next = E.tasks[step]; begin(s, id, step);
  if (next) { s.notes = (s.notes ?? 0) + E.notes; return { say: [...e.task.back, ...next.say], notes: E.notes, ev }; }
  deed(s, E.skill, ev); return { say: e.task.back, won: E.skill, ev };
}
/** One line for each thing somebody wants of him, for the Places page. */
export const errandLines = (s: State): string[] => ERRAND_IDS.flatMap((id) => { const E = ERRANDS[id], e = errand(s, id), name = NAMES[E.who]; return e.at === 'over' ? [] : e.at === 'new' ? [E.rumour] : e.at === 'ready' ? [`${E.name}: done. Go and tell ${name}.`] : [`${E.name}, for ${name}: ${e.task.job.toLowerCase().replace('last bells', 'Last Bells')}${e.task.need > 1 ? `, ${e.n} of ${e.task.need}` : ''}`]; });
/** The errand he has finished and not yet said so, if any. */
export const toTell = (s: State) => ERRAND_IDS.find((id) => errand(s, id).at === 'ready');
/** For the people of the city. changed: called after anything changes. */
export interface Errands { topic(who: string): string | null; raise(who: string): string[] }
export const errandsFor = (s: State, changed: (ev: Event[]) => void): Errands => ({
  topic: (who) => topic(s, who),
  raise: (who) => { const r = raise(s, who); changed(r.ev); return [...r.say, ...(r.notes ? [`He has ${r.notes} study notes more.`] : []), ...(r.won ? [`He has learnt ${SKILLS[r.won].name}.`] : [])]; },
});
