import type { Panel } from './panel';
import { type State, jobAimAt, maxHp } from '../sim/engine';
import { SKILL_IDS, SKILLS, WEAPON_IDS, bossFor, type FoeId, type SkillId } from '../sim/data';
import type { FindId, KnotId, SpotId } from '../sim/work';

/* Three points in the game, to try the jobs at each. Only in a copy built with VITE_TRIAL=1, which keeps its own save. */
const permanent = SKILL_IDS.filter((k) => !SKILLS[k].arm);
interface Point { name: string; say: string; level: number; mile: number; gear: number; gold: number; scrap: number; grub: number; learnt: SkillId[]; used: number; owned: number; slots: SkillId[]; hauls: [number, number, number]; finds: Partial<Record<FindId, number>>; since: Partial<Record<SpotId, number>>; aims: KnotId[]; past: FoeId[]; stuck?: boolean }
const POINTS: Point[] = [
  { name: 'Beaten by a boss', say: 'The Sexton has just beaten him. The top ribbon knows what would help.', level: 9, mile: 5, gear: 3, gold: 220, scrap: 6, grub: 5, learnt: ['coals', 'skulls'], used: 60, owned: 2, slots: ['kindle', 'bonk', 'guard'], hauls: [18, 6, 0], finds: {}, since: { quay: 8, seam: 6 }, aims: [], past: ['cutpurse', 'knucklebone', 'leechling'], stuck: true },
  { name: 'A few days in', say: 'Every place is open, and there are marks to spend. Look under Jobs.', level: 30, mile: 27, gear: 15, gold: 26000, scrap: 86, grub: 34, learnt: permanent, used: 420, owned: 5, slots: ['guard', 'sand', 'bonk', 'bite'], hauls: [104, 230, 47], finds: { eel: 1, egg: 1, penny: 3, nail: 2 }, since: { quay: 3, loft: 7, shelf: 10, seam: 2, row: 9, wreck: 4 }, aims: ['small'], past: ['cutpurse', 'knucklebone', 'leechling', 'crab', 'wisp', 'watchman', 'ferryman', 'toad', 'moth'] },
  { name: 'Weeks in', say: 'He has worked hard. Take his marks back and grow the other side, or go and make something.', level: 72, mile: 88, gear: 46, gold: 4.2e7, scrap: 640, grub: 180, learnt: permanent, used: 4200, owned: 7, slots: ['guard', 'sand', 'bonk', 'bite'], hauls: [2300, 2300, 1010], finds: { eel: 3, egg: 2, cap: 4, penny: 6, nail: 7, flint: 5 }, since: { quay: 3, loft: 7, shelf: 10, seam: 2, row: 9, wreck: 4 }, aims: ['seconds', 'props', 'two'], past: ['cutpurse', 'knucklebone', 'leechling', 'crab', 'wisp', 'watchman', 'ferryman', 'toad', 'moth'] },
];
function put(s: State, g: Point) {
  for (const k of ['place', 'twists', 'hand', 'load', 'blows', 'bench', 'work', 'at', 'goal', 'making', 'suppers', 'altered', 'fitted', 'jobKnots', 'jobAim', 'helped', 'under', 'beatenBy'] as const) delete s[k];
  Object.assign(s, { level: g.level, xp: 0, mile: g.mile, kills: 0, gold: g.gold, scrap: g.scrap, grub: g.grub, full: 0, gear: { blade: g.gear, sack: g.gear, coat: g.gear, lantern: g.gear }, learnt: [...g.learnt], used: Object.fromEntries(permanent.map((k, i) => [k, Math.round(g.used * (0.3 + ((i * 7) % 10) / 7))])), owned: WEAPON_IDS.slice(0, g.owned), fresh: [], worked: { forage: g.hauls[0], dig: g.hauls[1], tinker: g.hauls[2] }, finds: { ...g.finds }, since: { ...g.since }, job: 'fight', mode: 'walk', timer: 1.5, enemy: null, bossReady: !!g.stuck, bossRun: false, bossesBeaten: Math.floor(g.mile / 5), beaten: Object.fromEntries(g.past.map((f) => [f, 3])) });
  if (g.stuck) s.beatenBy = bossFor(g.mile);
  for (const a of g.aims) jobAimAt(s, a);
  Object.assign(s.party[0], { slots: [0, 1, 2, 3].map((i) => (g.slots[i] ? { skill: g.slots[i], rule: SKILLS[g.slots[i]].rules[g.slots[i] === 'bonk' ? 1 : 0] } : null)), hp: maxHp(s), cds: {}, energy: 40, fury: 0, casting: null, queued: null });
}
export function begin(state: State, i = 0) { put(state, POINTS[i]); }
export function offer({ state, panel, again }: { state: State; panel: Panel; again: () => void }) {
  const e = document.createElement('details'); e.id = 'trial'; e.innerHTML = '<summary>Trial copy</summary><p>Jobs only. Your real game is untouched. Start him from:</p>';
  POINTS.forEach((g) => { const b = document.createElement('button'); b.textContent = g.name; b.onclick = () => { put(state, g); e.open = false; again(); panel.reset(); panel.hint(g.say, 12); }; e.append(b); });
  document.getElementById('view')!.append(e);
}
export const opening = POINTS[0].say;
