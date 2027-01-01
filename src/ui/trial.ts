import type { Panel } from './panel';
import { type State, learn, maxHp } from '../sim/engine';
import { FOES, SKILL_IDS, SKILLS, WEAPON_IDS, type FoeId, type SkillId, type WeaponId, type WorkId } from '../sim/data';
import { chart, meet, placeOf } from '../sim/depth';
import { firstKit } from '../sim/hoard';
import { ALTERS, GRIP_IDS, type AlterId, type FindId, type SpotId, type SupperId } from '../sim/work';

/* Three points in the game, to try the jobs at each. Only in a copy built with VITE_TRIAL=1, which keeps its own save. */
const permanent = SKILL_IDS.filter((k) => !SKILLS[k].arm);
interface Point { name: string; say: string; level: number; mile: number; gold: number; scrap: number; grub: number; learnt: SkillId[]; used: number; owned: number; slots: SkillId[]; hauls: [number, number, number, number]; been: Partial<Record<SpotId, number>>; cooked?: Partial<Record<SupperId, number>>; crafted?: AlterId[]; broken?: WeaponId[]; finds: Partial<Record<FindId, number>>; since: Partial<Record<SpotId, number>>; sides: [WorkId, 'hand' | 'idle'][]; past: FoeId[]; stuck?: boolean }
const POINTS: Point[] = [
  { name: 'Beaten by a boss', say: 'The Sexton has just beaten him. The top ribbon knows what would help.', level: 9, mile: 5, gold: 220, scrap: 6, grub: 5, learnt: ['coals', 'skulls'], used: 60, owned: 2, slots: ['kindle', 'bonk', 'guard'], hauls: [18, 6, 0, 0], been: { quay: 8, seam: 6 }, finds: {}, since: { quay: 8, seam: 6 }, sides: [], past: ['cutpurse', 'knucklebone', 'leechling'], stuck: true },
  { name: 'A few days in', say: 'Two weapons came home broken, and there are marks to spend. Open Jobs and press Go on Repair.', level: 30, mile: 27, gold: 26000, scrap: 86, grub: 34, learnt: permanent, used: 420, owned: 5, slots: ['guard', 'sand', 'bonk', 'bite'], hauls: [104, 230, 36, 47], been: { quay: 63, loft: 19, shelf: 22, seam: 154, row: 57, wreck: 19 }, cooked: { eel: 3, egg: 1 }, crafted: ['hotiron', 'deep'], broken: ['sock', 'club'], finds: { eel: 1, egg: 1, penny: 3, nail: 2 }, since: { quay: 3, loft: 7, shelf: 10, seam: 2, row: 9, wreck: 4 }, sides: [], past: ['cutpurse', 'knucklebone', 'leechling', 'crab', 'wisp', 'watchman', 'ferryman', 'toad', 'moth'] },
  { name: 'Weeks in', say: 'He has worked hard. Take his marks back and try the other side, or go and make something.', level: 72, mile: 88, gold: 4.2e7, scrap: 640, grub: 180, learnt: permanent, used: 4200, owned: 7, slots: ['guard', 'sand', 'bonk', 'bite'], hauls: [2300, 2300, 1010, 1010], been: { quay: 900, loft: 700, shelf: 700, seam: 1100, row: 700, wreck: 500 }, cooked: { eel: 20, egg: 14, cap: 9, omelette: 5, chowder: 2 }, crafted: ['butcher', 'hotiron', 'deep', 'dirt', 'barb', 'light', 'nails', 'second', 'spark'], broken: ['fish'], finds: { eel: 3, egg: 2, cap: 4, penny: 6, nail: 7, flint: 5 }, since: { quay: 3, loft: 7, shelf: 10, seam: 2, row: 9, wreck: 4 }, sides: [['cook', 'idle'], ['dig', 'hand'], ['tinker', 'hand']], past: Object.keys(FOES) as FoeId[] },
];
function put(s: State, g: Point) {
  for (const k of ['twists', 'notes', 'cards', 'form', 'forms', 'steps', 'wanted', 'work', 'at', 'goal', 'making', 'suppers', 'racks', 'broken', 'crafted', 'cooked', 'hauled', 'row', 'stay', 'passed', 'lines', 'jobKnots', 'errands', 'helped', 'under', 'beatenBy'] as const) delete s[k];
  Object.assign(s, { level: g.level, xp: 0, mile: g.mile, kills: 0, gold: g.gold, scrap: g.scrap, grub: g.grub, full: 0, learnt: [...g.learnt], used: Object.fromEntries(permanent.map((k, i) => [k, Math.round(g.used * (0.3 + ((i * 7) % 10) / 7))])), kit: firstKit(), things: ['merchant', ...WEAPON_IDS.slice(0, g.owned)], freshThings: [], worked: { forage: g.hauls[0], dig: g.hauls[1], cook: g.hauls[2], tinker: g.hauls[3] }, hauled: { ...g.been }, cooked: { ...g.cooked }, crafted: [...(g.crafted ?? [])], racks: Object.fromEntries(GRIP_IDS.map((r) => [r, (g.crafted ?? []).filter((k) => ALTERS[k].grip === r).slice(0, 2)])), broken: [...(g.broken ?? (g.stuck ? ['spade'] : []))], finds: { ...g.finds }, since: { ...g.since }, job: 'fight', mode: 'walk', timer: 1.5, enemy: null, bossReady: !!g.stuck, bossRun: false, bossesBeaten: Math.floor(g.mile / 5), beaten: Object.fromEntries(g.past.map((f) => [f, 3])) });
  s.bossReady = false; chart(Object.assign(s, { dives: undefined, place: undefined })); if (g.stuck) { meet(s); s.beatenBy = placeOf(s).boss; }
  for (const [job, side] of g.sides) while (learn(s, job, 'trunk') || learn(s, job, side));
  Object.assign(s.party[0], { slots: [0, 1, 2, 3].map((i) => (g.slots[i] ? { skill: g.slots[i], rule: SKILLS[g.slots[i]].rules[g.slots[i] === 'bonk' ? 1 : 0] } : null)), hp: maxHp(s), cds: {}, fury: 0, casting: null, queued: null });
}
export function begin(state: State, i = 0) { put(state, POINTS[i]); }
export function offer({ state, panel, again }: { state: State; panel: Panel; again: () => void }) {
  const e = document.createElement('details'); e.id = 'trial'; e.innerHTML = '<summary>Trial copy</summary><p>Jobs only. Your real game is untouched. Start him from:</p>';
  POINTS.forEach((g) => { const b = document.createElement('button'); b.textContent = g.name; b.onclick = () => { put(state, g); e.open = false; again(); panel.reset(); panel.hint(g.say, 12); }; e.append(b); });
  document.getElementById('view')!.append(e);
}
export const opening = POINTS[0].say;
