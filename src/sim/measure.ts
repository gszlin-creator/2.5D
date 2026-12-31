import { type FoeId, MARKS, SKILLS, type SkillId, TICK, markOf } from './data';
import { GEAR_REST } from './library';
import type { TemperId } from './roots';
import { type State, makeEnemy, maxHp, step } from './engine';

/* What four skills are worth, from the game's own fights rather than a formula, so that everything they do for each other counts.
   He fights a boss that neither side can finish, three times over with its big moves falling at different moments, always with the same luck.
   What happened is added up. */
export interface Worth { /** Damage a second. */ damage: number; /** How much he could soak up: his health, over the share of blows that get through. */ defence: number; /** Health back a second. */ sustain: number; /** All of it in one number. */ power: number }
export interface In { skill: SkillId; uses?: number; /** Levels of the slot it is in. */ level?: number }
export type Against = 'all' | 'watchman' | 'ferryman' | 'toad' | 'moth';
export const BOSS_IDS = ['watchman', 'ferryman', 'toad', 'moth'] as const;
const SECONDS = 50, LATER = [0, 1.7, 3.9];
/** What each level of a place adds to whatever is in it. */
export const PLACE_GAIN = 0.06;
/** Seconds off the second row's rests for each point the lantern would have filled. The lantern and its throw are gone: skills that set each other up bring his gear back sooner instead. */
const SOONER = 0.1;
const BURNS: SkillId[] = ['kindle', 'coals'];

function trial(from: State, four: (In | null)[], foe: FoeId, later: number, gear: (In | null)[] = [], form: TemperId | null = null) {
  const all = [...four, ...gear], slow = gear.flatMap((x) => (x ? [x.skill] : []));
  const s = structuredClone(from), f = s.party[0]; delete s.job; delete s.grub; delete s.place; delete s.temper; delete s.temperRule; delete s.roots;
  if (form) { s.temper = form; s.roots = {}; } // the form's own rules, and none of the old tree's
  f.slots = all.map((x) => x && { skill: x.skill, rule: SKILLS[x.skill].rules[0] }); s.used = {};
  for (const x of all) if (x) { const m = markOf(x.uses ?? 0); s.used[x.skill] = m ? MARKS[m - 1] : 0; }
  Object.assign(f, { hp: maxHp(s), energy: 0, cds: {}, casting: null, queued: null, swing: 0.5, guard: 0, frenzy: 0, fury: 0, turned: 0, now: false }); slow.forEach((k, i) => { f.cds[k] = (later * 9 + i * 11) % 40; }); s.seed = 7; s.mode = 'fight'; s.bossRun = true;
  const e = s.enemy = makeEnemy(foe, s.mile), full = maxHp(s), gain = (id: string) => 1 + PLACE_GAIN * ((four.find((x) => x?.skill === id)?.level ?? 1) - 1), hot = Math.max(1, ...BURNS.map(gain)); e.next = e.next.map((n) => n + later); let dealt = 0, taken = 0, healed = 0;
  for (let i = 0; i < SECONDS / TICK; i++) {
    const hp = f.hp; let up = 0;
    const was = slow.map((k) => f.cds[k] ?? 0), ev = step(s), by = ev.find((q) => q.t === 'land'), more = by ? gain(by.id) : 1;
    for (const q of ev) {
      if (q.t === 'land') dealt += q.amount * gain(q.id); else if (q.t === 'burn') dealt += q.amount * hot; else if (q.t === 'swing' || q.t === 'spike') dealt += q.amount; else if (q.t === 'regrow') dealt -= q.amount;
      else if (q.t === 'heal') { up += q.amount; healed += q.amount * more; }
    }
    if (ev.some((q) => q.t === 'turn' && q.id === 'clock')) slow.forEach((k, n) => { f.cds[k] = Math.max(0, was[n] - TICK); }); // that readies learnt skills, never gear
    slow.forEach((k, n) => { if ((f.cds[k] ?? 0) > was[n]) f.cds[k] = GEAR_REST; }); // one of the second row has just gone off
    if (f.energy > 0) { for (const k of slow) f.cds[k] = Math.max(0, (f.cds[k] ?? 0) - f.energy * SOONER); f.energy = 0; }
    taken += Math.max(0, hp + up - f.hp);
    // neither may fall, and both stay somewhere in the middle of a fight
    if (e.hp < e.maxHp * 0.4) e.hp = Math.round(e.maxHp * 0.8); if (f.hp < full * 0.3) f.hp = Math.round(full * 0.6); s.enemy = e; s.mode = 'fight';
  }
  return { dealt: dealt / SECONDS, taken: taken / SECONDS, healed: healed / SECONDS };
}
const bare = new Map<string, number>();
export function measure(from: State, four: (In | null)[], against: Against = 'all', gear: (In | null)[] = [], form: TemperId | null = null): Worth {
  const foes: FoeId[] = against === 'all' ? ['watchman', 'ferryman'] : [against], full = maxHp(from), n = foes.length * LATER.length; let damage = 0, sustain = 0, through = 0;
  for (const foe of foes) for (const later of LATER) {
    const key = [foe, later, from.hand, from.level, from.mile, ...Object.values(from.gear)].join(); let raw = bare.get(key); if (raw === undefined) bare.set(key, raw = trial(from, [], foe, later).taken);
    const r = trial(from, four, foe, later, gear, form); damage += r.dealt / n; sustain += r.healed / n; through += Math.max(0.08, r.taken / raw) / n;
  }
  const defence = full / through; return { damage: Math.max(0, damage), defence, sustain, power: Math.sqrt(Math.max(0, damage) * (defence + (sustain * SECONDS) / through)) };
}
