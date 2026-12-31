import type { Panel } from './ui/panel';
import { type State, maxHp } from './sim/engine';
import { SKILL_IDS, SKILLS, WEAPON_IDS, type SkillId } from './sim/data';
import { KNOTS, stepsIn, wayTo } from './sim/roots';

/* Where the trial copy can begin. Only in a copy built with VITE_LAP=1, which keeps its own save. */
const slot = (skill: SkillId, i = 0) => ({ skill, rule: SKILLS[skill].rules[i] }), lasting = SKILL_IDS.filter((k) => !SKILLS[k].arm);
/** At the Sexton's door, not quite ready for him. One lap from here takes a few minutes. */
const door: Partial<State> = { level: 6, mile: 5, bossReady: true, gold: 70, scrap: 14, grub: 6, gear: { blade: 1, sack: 1, coat: 1, lantern: 1 }, since: { seam: 5, quay: 5 }, beaten: { cutpurse: 9, knucklebone: 4 } };
/** Everything open, some friends in, and choices to make. */
const weeks: Partial<State> = {
  level: 41, mile: 27, gold: 26000, scrap: 86, grub: 34, gear: { blade: 15, sack: 15, coat: 16, lantern: 15 }, learnt: lasting, used: Object.fromEntries(lasting.map((k, i) => [k, Math.round(420 * (0.3 + ((i * 7) % 10) / 7))])), owned: WEAPON_IDS.slice(0, 5), fresh: [],
  worked: { forage: 104, dig: 230, tinker: 47 }, finds: { eel: 1, egg: 1, penny: 3 }, since: { quay: 3, loft: 7, shelf: 10, seam: 2, row: 9, wreck: 4 }, bossesBeaten: 5,
  beaten: { cutpurse: 180, knucklebone: 90, leechling: 90, crab: 90, wisp: 30, watchman: 3, ferryman: 2, toad: 1, moth: 1 },
  bonds: { dray: 3, hob: 2, tallow: 1, marrow: 2, latch: 0, peep: 0 }, rider: 'latch', rooms: [null, null, null, 'dray', null, 'marrow'],
};
const FRESH = ['place', 'aim', 'temper', 'temperRule', 'twists', 'hand', 'load', 'work', 'at', 'goal', 'making', 'suppers', 'altered', 'fitted', 'jobKnots', 'jobAim', 'helped', 'under', 'beatenBy', 'roots', 'bonds', 'rider', 'favours', 'rooms', 'dug', 'lodge', 'finds', 'learnt', 'used', 'worked', 'owned', 'fresh'] as const;
function put(s: State, at: Partial<State>, skills: SkillId[], roots: string[]) {
  for (const k of FRESH) delete s[k];
  Object.assign(s, { xp: 0, kills: 0, full: 0, bossReady: false, bossRun: false, bossesBeaten: 0, job: 'fight', mode: 'walk', timer: 1.5, enemy: null, jobKnots: {} }, structuredClone(at));
  for (const r of roots) for (const k of wayTo(s, r).path) s.roots = { ...s.roots, [k]: stepsIn(s, k) + KNOTS[k].steps - stepsIn(s, k) };
  if (roots.length) s.temper = 'puffed';
  Object.assign(s.party[0], { slots: [0, 1, 2, 3].map((i) => (skills[i] ? slot(skills[i], skills[i] === 'bonk' && roots.length ? 1 : 0) : null)), cds: {}, energy: 0, fury: 0, turned: 0, casting: null, queued: null }); s.party[0].hp = maxHp(s);
}
const STARTS: [string, (s: State) => void][] = [
  ['The Sexton’s door', (s) => { put(s, door, ['kindle', 'bonk', 'frost', 'snack'], []); s.party[0].slots[1]!.rule = 'ready'; }],
  ['A few weeks in', (s) => put(s, weeks, ['guard', 'sand', 'bonk', 'bite'], ['knuckles3l', 'blood1l'])],
];
export const lapStart = (s: State) => STARTS[0][1](s);
export function offer({ state, panel, again }: { state: State; panel: Panel; again(): void }) {
  const e = document.createElement('details'); e.id = 'trial'; e.innerHTML = '<summary>Trial copy</summary><p>Your real game is untouched. Start from:</p>';
  for (const [name, go] of STARTS) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { go(state); e.open = false; const on = () => { again(); panel.reset(); }; if (panel.haunt) panel.visit(null, on); else on(); }; e.append(b); }
  document.getElementById('view')!.append(e);
}
