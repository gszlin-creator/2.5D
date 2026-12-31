import type { Panel } from './panel';
import { type State, maxHp } from '../sim/engine';
import { KNOTS, type TemperId, type Person, wayTo, stepsIn } from '../sim/roots';
import { SKILL_IDS, SKILLS, WEAPON_IDS, type SkillId } from '../sim/data';

/* Three points in a long game, to try the roots and the menus at each. Only in a copy built with VITE_TRY=1. */
export const trial = { on: false, crowded: false };
const permanent = SKILL_IDS.filter((k) => !SKILLS[k].arm), slot = (k: SkillId, i = 0) => ({ skill: k, rule: SKILLS[k].rules[i] });
interface Stage { name: string; level: number; mile: number; gear: number; gold: number; scrap: number; grub: number; learnt: SkillId[]; used: number; owned: number; slots: SkillId[]; goals: string[]; keep: number; bonds: Partial<Record<Person, number>>; temper?: TemperId; beaten: number; hauls: number; crowded?: boolean }
const STAGES: Stage[] = [
  { name: 'First day', level: 9, mile: 7, gear: 5, gold: 900, scrap: 60, grub: 9, learnt: ['coals', 'skulls', 'sharpen'], used: 60, owned: 2, slots: ['kindle', 'bonk', 'guard', 'gale'], goals: [], keep: 8, bonds: {}, beaten: 12, hauls: 20 },
  { name: 'Second week', level: 41, mile: 38, gear: 22, gold: 260000, scrap: 5200, grub: 64, learnt: permanent, used: 420, owned: 7, slots: ['guard', 'sand', 'bonk', 'bite'], goals: ['knuckles4l', 'blood3l'], keep: 7, bonds: { dray: 3, hob: 2, tallow: 1, marrow: 2, latch: 1 }, temper: 'hob', beaten: 90, hauls: 110 },
  { name: 'Months in', level: 131, mile: 188, gear: 92, gold: 9.4e9, scrap: 8.1e7, grub: 900, learnt: permanent, used: 9000, owned: 7, slots: ['guard', 'sand', 'bonk', 'bite'], goals: ['knuckles5l', 'blood5l', 'blood3r', 'hide5l', 'thumbs3r', 'arm4l', 'nose3l', 'knuckles1r', 'arm3r', 'thumbs5l'], keep: 9, bonds: { dray: 3, hob: 3, tallow: 3, marrow: 3, latch: 3, peep: 2 }, temper: 'fomor', beaten: 900, hauls: 900, crowded: true },
];
export function put(s: State, g: Stage) {
  for (const k of ['place', 'aim', 'temper', 'temperRule', 'enemy', 'twists', 'hand', 'load', 'blows', 'bench', 'work'] as const) delete (s as Partial<State>)[k];
  Object.assign(s, { level: g.level, xp: 0, mile: g.mile, kills: 3, gold: g.gold, scrap: g.scrap, grub: g.grub, gear: { blade: g.gear, sack: g.gear, coat: g.gear + 1, lantern: g.gear }, learnt: [...g.learnt], used: Object.fromEntries(permanent.map((k, i) => [k, Math.round(g.used * (0.3 + ((i * 7) % 10) / 7))])), owned: WEAPON_IDS.slice(0, g.owned), fresh: [], worked: { forage: g.hauls, dig: g.hauls, tinker: g.hauls }, job: 'fight', mode: 'walk', timer: 1.5, enemy: null, bossReady: false, bossRun: false, bonds: { ...g.bonds }, roots: {},
    beaten: { cutpurse: g.beaten * 2, knucklebone: g.beaten, leechling: g.beaten, crab: g.beaten, wisp: Math.floor(g.beaten / 3), ...(g.mile > 5 && { watchman: 1 }), ...(g.mile > 20 && { ferryman: 2, toad: 1, moth: 1 }), ...(g.crowded && { toad: 9, ferryman: 9, moth: 9 }) } });
  let left = g.level - 1 - g.keep;
  for (const goal of g.goals) for (const k of wayTo(s, goal).path) { const n = Math.min(left, KNOTS[k].steps - stepsIn(s, k)); if (n > 0) { s.roots![k] = stepsIn(s, k) + n; left -= n; } }
  if (g.temper) s.temper = g.temper;
  const f = s.party[0]; f.slots = g.slots.map((k) => slot(k, k === 'bonk' ? 1 : 0)); Object.assign(f, { hp: maxHp(s), cds: {}, energy: 40, fury: g.temper ? 55 : 0, turned: 0, casting: null, queued: null });
}
export function begin(state: State) { trial.on = true; put(state, STAGES[1]); }
export function offer({ state, panel, again }: { state: State; panel: Panel; again: () => void }) {
  const e = document.createElement('div'); e.id = 'try'; e.innerHTML = '<span>Try it on the</span>';
  STAGES.forEach((g, i) => { const b = document.createElement('button'); b.textContent = g.name; b.setAttribute('aria-pressed', String(i === 1)); b.onclick = () => { trial.crowded = !!g.crowded; put(state, g); for (const o of e.querySelectorAll('button')) o.setAttribute('aria-pressed', String(o === b)); again(); panel.reset(); }; e.append(b); });
  document.getElementById('view')!.append(e);
}
