import { JOBS_LEVEL, SKILL_IDS, type Cast, type FoeId } from './data';
import { placeOf } from './depth';
import { BRIEFS, FORMS, type BossId } from './library';
import { bossDepth, castsAt, tricksAt, TRICKS } from './tricks';
import { type Next, type State, canMake, jobOf, nextUp, slotOpen, stops } from './engine';
import type { Make } from './work';
import { ITEMS, type ItemId } from './hoard';
import { LINE, PLACE_TOP, placeCost, spare, standing } from './library';
import { heldFor, shelfOf } from './shelf';

/* What the game says he could do next, when the fight itself has nothing more pressing to say. `nextUp` speaks after a loss and about what he is
   holding; this goes on from there, so that points, notes and things he owns are never left lying about unmentioned. One line at a time, most useful first. */

/** Something waiting for him in a menu. `to` is where pressing it leads. */
export type Tip = { say: string; name: string; to: 'points' | 'slots' | 'sack1' | 'sack2' | 'form'; item?: ItemId; push?: undefined; make?: undefined; skill?: undefined; set?: undefined };

/** Whether a point could be spent this minute. */
const spendable = (s: State) => { const shelf = shelfOf(s); return spare(shelf) > 0 && Object.keys(LINE).some((id) => LINE[id].some((_, i) => standing(shelf, id, i) === 'next')); };

export function advise(s: State): Next | Tip {
  const first = nextUp(s); if ((first && !first.push) || s.bossRun || s.mode === 'down' || jobOf(s) !== 'fight') return first;
  const shelf = shelfOf(s), n = spare(shelf);
  const untried = (s.forms ?? []).find((f) => f !== s.form && !s.tried?.includes(f));
  if (untried) return { say: s.form ? 'A form he has not tried' : 'He can turn into something', name: FORMS[untried].name, to: 'form' };
  if (spendable(s)) return { say: n > 1 ? 'Points to spend' : 'A point to spend', name: `${n} in the cabinet`, to: 'points' };
  if (s.level >= JOBS_LEVEL) {
    const mend = (s.broken ?? []).map((id): Make & { what: 'mend' } => ({ what: 'mend', id })).find((m) => !s.making && canMake(s, m));
    if (mend) return { say: 'Broken. He can mend it now', name: ITEMS[mend.id].name, make: mend };
  }
  for (const to of ['sack1', 'sack2'] as const) {
    const item = s.kit[to] ? undefined : s.things.find((k) => ITEMS[k].place === 'sack' && s.kit.sack1 !== k && s.kit.sack2 !== k);
    if (item) return { say: 'Room in his sack for it', name: ITEMS[item].name, to, item };
  }
  const slot = shelf.places.findIndex((k, i) => slotOpen(s, i) && k < PLACE_TOP && shelf.notes >= placeCost(k));
  if (slot >= 0) return { say: 'Notes enough to better a slot', name: `${shelf.notes} study notes`, to: 'slots' };
  return first;
}

/** The big moves of a boss, one of each kind, and whether anything in his four answers it as he stands. Shown before the first try, so that a loss is never the only way to find out. */
export function bigMoves(s: State, boss: FoeId): { kind: Cast['kind']; name: string; met: boolean; /** Nothing in his four answers it, but what he turns into does, while it lasts. */ turned?: boolean }[] {
  const casts = castsAt(boss, bossDepth(s.mile));
  const four = s.party[0].slots.flatMap((x, i) => (x && slotOpen(s, i) ? [x.skill] : []));
  return [...new Set(casts.map((c) => c.kind))].map((kind) => ({ kind, name: casts.find((c) => c.kind === kind)!.name, met: SKILL_IDS.some((k) => stops(s, k, kind) && four.includes(k) && heldFor(s, k)), turned: s.form === 'fomor' || (s.form === 'hob' && kind === 'heavy') }));
}

/** What the boss ahead has learnt at the depth he would meet it: its name for the ribbon, and a line on what it does and the two ways round it. */
export function newTricks(s: State, boss: FoeId): { name: string; hint: string; /** He carries a skill that is an answer all by itself. */ met: boolean }[] {
  return tricksAt(boss, bossDepth(s.mile)).map((k) => { const { name, hint, by } = TRICKS[k]; return { name, hint, met: !!by && s.party[0].slots.some((x, i) => x?.skill === by && slotOpen(s, i) && heldFor(s, by)) }; });
}

/** What the brief of a boss says it does. Where he stands now, that takes in what it has learnt, and leaves out the move it gave up for it at 30. */
export function doesNow(s: State, boss: BossId): string[] {
  const does: string[] = [...BRIEFS[boss].does], at = bossDepth(s.mile); if (placeOf(s).boss !== boss) return does;
  const old: Partial<Record<BossId, number>> = { ferryman: 0, toad: 2, moth: 1 }, gone = at >= 30 ? old[boss] : undefined;
  return [...does.filter((_, i) => i !== gone), ...newTricks(s, boss).map((t) => `${t.name}. ${t.hint}`)];
}
