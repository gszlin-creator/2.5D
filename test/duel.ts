import { type GearId, type Rule, type SkillId, SKILLS, SKILL_IDS, SLOT_LEVELS, gearCost } from '../src/sim/data';
import { type Slot, type State, buyGear, challenge, maxHp, step, tap, unlocked } from '../src/sim/engine';

export const slots = (...x: (SkillId | [SkillId, Rule])[]): (Slot | null)[] =>
  [0, 1, 2, 3].map((i) => { const k = x[i]; return !k ? null : Array.isArray(k) ? { skill: k[0], rule: k[1] } : { skill: k, rule: SKILLS[k].rules[0] }; });

/** Health share left after the waiting boss, or minus the boss's share if the Merchant fell. */
export function duel(from: State, rot: (Slot | null)[], manual = false): number {
  const s = structuredClone(from), f = s.party[0];
  f.slots = rot; s.bossRun = false; s.bossReady = true; challenge(s);
  while (s.mode !== 'fight') step(s);
  for (let i = 0; i < 3000; i++) {
    const hp = s.enemy ? s.enemy.hp / s.enemy.maxHp : 0, left = f.hp / maxHp(s);
    if (manual && s.enemy?.cast && s.enemy.cast.left < 0.7) { tap(s, 'guard'); }
    for (const e of step(s)) { if (e.t === 'down') return -hp; if (e.t === 'mile') return left; }
  }
  return -1;
}

export function sample(from: State, n: number) {
  const pool = SKILL_IDS.filter((k) => unlocked(from, k)), open = SLOT_LEVELS.filter((l) => from.level >= l).length;
  let seed = 1, wins = 0, top = -2, best: (Slot | null)[] = [];
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const p = [...pool].sort(() => r() - 0.5).slice(0, open);
    const rot = slots(...p.map((k): [SkillId, Rule] => [k, SKILLS[k].rules[Math.floor(r() * SKILLS[k].rules.length)]]));
    const v = duel(from, rot);
    if (v > 0) wins++;
    if (v > top) { top = v; best = rot; }
  }
  return { share: wins / n, top, best };
}

export function shop(s: State) {
  const g = (['blade', 'coat', 'lantern', 'sack'] as GearId[]).sort((a, b) => s.gear[a] - s.gear[b])[0];
  if (s.gold >= gearCost(s.gear[g])) buyGear(s, g);
}
/** Walk to the first time a boss waits on this mile. */
export function reach(s: State, mile: number) {
  while (!(s.mile === mile && s.bossReady)) { if (s.bossReady) { s.bossReady = false; s.mile++; s.kills = 0; } step(s); shop(s); }
  return s;
}
