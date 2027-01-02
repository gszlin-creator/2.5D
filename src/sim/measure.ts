import { type FoeId, FOES, MARKS, RAGE_AFTER, SKILLS, type SkillId, TICK, markOf } from './data';
import { placeOf } from './depth';
import type { Kit } from './hoard';
import { type State, makeEnemy, maxHp, step } from './engine';

/* What four skills are worth, from the game's own fights rather than a formula, so that everything they do for each other counts.
   He fights a boss that neither side can finish, three times over with its big moves falling at different moments, always with the same luck.
   His gear is on him as in the game, so it counts too, broken or not. So does what he turns into: he turns whenever the medal is full. What happened is added up. */
export interface Worth { /** Damage a second. */ damage: number; /** How much he could soak up: his health, over the share of blows that get through. */ defence: number; /** Health back a second. */ sustain: number; /** All of it in one number. */ power: number }
export interface In { skill: SkillId; uses?: number; /** Levels of the slot it is in. */ level?: number }
export type Against = 'all' | 'watchman' | 'ferryman' | 'toad' | 'moth';
export const BOSS_IDS = ['watchman', 'ferryman', 'toad', 'moth'] as const;
const SECONDS = 50, LATER = [0, 1.7, 3.9];
/** Nothing on him but a weapon, to hold everything else up against. */
const BARE: Kit = { hand: 'cleaver', wear: null, sack1: null, sack2: null };

function trial(from: State, four: (In | null)[], foe: FoeId, later: number, kit: Kit, form: State['form'] = null) {
  const s = structuredClone(from), f = s.party[0]; delete s.job; delete s.grub; s.form = form; if (form) { s.forms = [form]; s.auto = 'every'; } s.steps = four.map((x) => x?.level ?? 1); Object.assign(s, { kit, things: [...from.things], freshThings: [], keeps: {} });
  f.slots = four.map((x) => x && { skill: x.skill, rule: SKILLS[x.skill].rules[0] }); s.used = {};
  for (const x of four) if (x) { const m = markOf(x.uses ?? 0); s.used[x.skill] = m ? MARKS[m - 1] : 0; }
  Object.assign(f, { hp: maxHp(s), cds: {}, casting: null, queued: null, swing: 0.5, guard: 0, frenzy: 0, begun: [], fury: 0, turned: 0 }); f.rests = {}; Object.values(kit).forEach((k, i) => { if (k) f.rests![k as 'orb'] = (later * 9 + i * 11) % 40; }); s.seed = 7; s.mode = 'fight'; s.bossRun = true;
  const e = s.enemy = makeEnemy(foe, s.mile), full = maxHp(s); e.next = e.next.map((n) => n + later); let dealt = 0, taken = 0, healed = 0;
  for (let i = 0; i < SECONDS / TICK; i++) {
    const hp = f.hp; let up = 0;
    const ev = step(s);
    for (const q of ev) {
      if (q.t === 'land' || q.t === 'burn' || q.t === 'swing' || q.t === 'spike' || q.t === 'wrench' || q.t === 'bleed') dealt += q.amount; else if (q.t === 'regrow') dealt -= q.amount;
      else if (q.t === 'heal') { up += q.amount; healed += q.amount; }
    }
    taken += Math.max(0, hp + up - f.hp);
    // neither may fall, and both stay somewhere in the middle of a fight
    if (e.hp < e.maxHp * 0.4) e.hp = Math.round(e.maxHp * 0.8); if (f.hp < full * 0.3) f.hp = Math.round(full * 0.6); s.enemy = e; s.mode = 'fight';
  }
  return { dealt: dealt / SECONDS, taken: taken / SECONDS, healed: healed / SECONDS };
}
/** What the boss ahead asks of him: to bring it down before it loses its temper, and to be standing until then. Healing helps, and a third of what it deals is plenty. */
export function asked(s: State): Omit<Worth, 'power'> { const e = makeEnemy(placeOf(s).boss, s.mile), blows = e.dmg / FOES[e.id].swing; return { damage: e.maxHp / RAGE_AFTER, defence: blows * RAGE_AFTER, sustain: blows / 3 }; }
const bare = new Map<string, number>();
export function measure(from: State, four: (In | null)[], against: Against = 'all', kit: Kit = from.kit): Worth {
  const foes: FoeId[] = against === 'all' ? ['watchman', 'ferryman'] : [against], full = maxHp(from), n = foes.length * LATER.length; let damage = 0, sustain = 0, through = 0;
  for (const foe of foes) for (const later of LATER) {
    const key = [foe, later, from.level, from.mile, ...(from.cards ?? [])].join(); let raw = bare.get(key); if (raw === undefined) bare.set(key, raw = trial(from, [], foe, later, BARE).taken);
    const r = trial(from, four, foe, later, kit, from.form); damage += r.dealt / n; sustain += r.healed / n; through += Math.max(0.08, r.taken / raw) / n;
  }
  const defence = full / through; return { damage: Math.max(0, damage), defence, sustain, power: Math.sqrt(Math.max(0, damage) * (defence + (sustain * SECONDS) / through)) };
}
