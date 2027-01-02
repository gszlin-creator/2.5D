import { describe, expect, it } from 'vitest';
import { REGIONS, SKILLS, type SkillId } from '../src/sim/data';
import { type Event, type State, challenge, formOf, maxHp, newGame, step } from '../src/sim/engine';
import { FILL, held, stood, worked } from '../src/sim/medal';
import { advise, bigMoves } from '../src/sim/advice';
import { measure } from '../src/sim/measure';

/** In front of a boss that cannot fall, unable to fall himself, with a form but not turning by himself. */
const ring = (form: State['form'], ...four: SkillId[]) => {
  const s = newGame(7); Object.assign(s, { level: 12, mile: 10, place: 'chapel', bossReady: true, dives: Object.fromEntries(REGIONS.map((r) => [r.id, { deep: 10, land: 5, boss: true }])), beaten: Object.fromEntries(REGIONS.map((r) => [r.boss, 1])), forms: ['hob', 'fomor'], form, auto: 'tap', steps: [2, 2, 2, 2] });
  s.party[0].slots = four.map((k) => ({ skill: k, rule: SKILLS[k].rules[0] })); challenge(s); for (let i = 0; i < 2000 && s.mode !== 'fight'; i++) step(s); return s;
};
/** The most the medal reached in so many seconds. */
const fills = (s: State, seconds: number) => { let top = 0; for (let i = 0; i < seconds * 10; i++) { s.party[0].hp = maxHp(s); if (s.enemy) s.enemy.hp = s.enemy.maxHp; step(s); top = Math.max(top, s.party[0].fury ?? 0); } return top; };

describe('the medal', () => {
  it('counts a state that was not there, and a skill that found the one it wanted', () => {
    const s = ring('hob', 'kindle'), e = s.enemy!, was = held(s); expect(was).toEqual({ burn: false, trap: false, stagger: false, sharp: false });
    e.burn = 3; expect(worked(was, s, [])).toBe(FILL.put); expect(worked(held(s), s, [])).toBe(0);
    const land: Event = { t: 'land', id: 'gale', amount: 1, flare: false }; expect(worked(held(s), s, [land])).toBe(FILL.cash); e.burn = 0; expect(worked(held(s), s, [land])).toBe(0);
    expect(worked(held(s), s, [{ ...land, move: 'wait' }, { ...land, flare: true }])).toBe(FILL.cash);
    expect(stood([{ t: 'broken' }, { t: 'foeHeavy', amount: 1, blocked: true }, { t: 'foeHeavy', amount: 9, blocked: false }])).toBe(2 * FILL.answer);
  });
  it('of the Hobgoblin fills far sooner for a set that works with states than for one that only swings', () => {
    const states = fills(ring('hob', 'kindle', 'gale', 'frost', 'run'), 12), plain = fills(ring('hob', 'rat', 'snack'), 12);
    expect(states).toBe(100); expect(plain).toBeLessThan(40); expect(plain).toBeGreaterThan(0);
  });
  it('of the Fomorelin fills sooner for a set that answers big moves', () => {
    const answers = fills(ring('fomor', 'guard', 'sand', 'rat', 'low'), 14), none = fills(ring('fomor', 'kindle', 'gale', 'frost', 'run'), 14);
    expect(answers).toBeGreaterThan(none);
  });
  it('does not fill for the form he is not wearing, nor while he is turned', () => {
    const s = ring(null, 'kindle', 'gale', 'frost', 'run'); expect(fills(s, 10)).toBe(0);
    const t = ring('hob', 'kindle', 'gale', 'frost', 'run'); t.auto = 'every'; let seen = false; for (let i = 0; i < 400; i++) { t.party[0].hp = maxHp(t); t.enemy!.hp = t.enemy!.maxHp; step(t); if (formOf(t)) { seen = true; expect(t.party[0].fury).toBe(0); } } expect(seen).toBe(true);
  });
});

describe('what the game says about forms', () => {
  it('counts the form he wears in his Power', () => {
    const s = ring('hob', 'kindle', 'gale', 'frost', 'run'), four = s.party[0].slots.map((x) => x && { skill: x.skill }), small = measure({ ...s, form: null }, four).power;
    expect(measure(s, four).power).toBeGreaterThan(small); expect(measure({ ...s, form: 'fomor' }, four).power).toBeGreaterThan(small);
  });
  it('says a big move is answered only when turned, if only his form answers it', () => {
    const moves = (form: State['form']) => bigMoves(ring(form, 'kindle', 'gale'), 'toad');
    expect(moves(null).every((m) => !m.turned)).toBe(true); expect(moves('fomor').every((m) => m.turned && !m.met)).toBe(true);
    expect(moves('hob').filter((m) => m.turned).map((m) => m.kind)).toEqual(moves('hob').filter((m) => m.kind === 'heavy').map((m) => m.kind));
  });
  it('points at a form he has won and never worn, once', () => {
    const s = ring('hob', 'kindle'); s.bossRun = false; s.mode = 'walk'; s.enemy = null; s.bossReady = false; s.tried = ['hob'];
    expect(advise(s)).toMatchObject({ to: 'form', name: 'Fomorelin' }); s.tried = ['hob', 'fomor']; expect(advise(s)).not.toMatchObject({ to: 'form' });
  });
});
