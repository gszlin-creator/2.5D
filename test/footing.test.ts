import { describe, expect, it } from 'vitest';
import { REGIONS, SKILLS, bossFor } from '../src/sim/data';
import { type State, catchUp, makeEnemy, maxHp, newGame, step, unlocked } from '../src/sim/engine';
import { EASE, leftAt } from '../src/sim/footing';
import { asked } from '../src/sim/measure';
import { tuck } from '../src/sim/library';
import { shelfOf } from '../src/sim/shelf';

describe('how tough a place is', () => {
  it('leaves a cleared place at the room where its boss last fell', () => {
    expect(leftAt(6, 'chapel')).toBe(5); expect(leftAt(20, 'chapel')).toBe(5); expect(leftAt(25, 'chapel')).toBe(5); expect(leftAt(26, 'chapel')).toBe(25); expect(leftAt(26, 'rootvault')).toBe(20); expect(leftAt(41, 'rootvault')).toBe(40);
    for (let m = 6; m < 90; m++) for (const r of REGIONS) { const at = leftAt(m, r.id); if (at < m) expect(bossFor(at)).toBe(r.boss); }
  });
  it('opens a new place hard and ends it easy, but not the first', () => {
    const hp = (m: number) => makeEnemy('cutpurse', m).maxHp; expect(hp(6) / hp(5)).toBeGreaterThan(1.5); expect(hp(26)).toBeGreaterThan(hp(30)); expect(hp(1)).toBe(makeEnemy('cutpurse', 1).hp); expect(EASE[0]).toBeGreaterThan(EASE[4]);
    for (let m = 2; m <= 3; m++) expect(hp(m)).toBeGreaterThan(hp(m - 1));
  });
  it('keeps every boss ahead of the foes around him', () => { const over = (m: number) => makeEnemy('watchman', m).maxHp / makeEnemy('cutpurse', m).maxHp; expect(over(45)).toBeGreaterThan(over(5)); });
});

describe('what he picks up', () => {
  it('goes into an empty slot, never over one he chose, and only with the right thing in his hand', () => {
    const s = newGame(), f = s.party[0], sh = shelfOf(s); s.learnt = ['bite', 'coals']; f.slots = [{ skill: 'bonk', rule: 'ready' }, null, null, null];
    const id = sh.known.find((k) => !sh.slots.includes(k))!; expect(tuck(sh, id)).toBe(true); expect(sh.slots[1]).toBe(id); expect(tuck(sh, id)).toBe(false); expect(f.slots[0]?.skill).toBe('bonk');
    f.slots = f.slots.map(() => ({ skill: 'bonk', rule: 'ready' })); expect(tuck(sh, id)).toBe(false);
  });
  it('is on the page when you come back', () => { const s = newGame(5), a = catchUp(s, 4 * 3600); expect(a.learnt.length).toBeGreaterThan(0); for (const n of a.learnt) expect(Object.values(SKILLS).some((k) => k.name === n && unlocked(s, k.id))).toBe(true); });
});

describe('a head start', () => {
  const rest = (o: Partial<State>) => { const s = newGame(); Object.assign(s, { level: 9, mile: 5, bossReady: true, bossRun: true, ...o }); const f = s.party[0]; f.slots = [{ skill: 'bonk', rule: 'ready' }, null, null, null]; f.hp = maxHp(s); const at: number[] = []; for (let i = 0; i < 900 && at.length < 3; i++) { f.hp = maxHp(s); if (s.enemy) s.enemy.hp = s.enemy.maxHp; if (step(s).some((e) => e.t === 'cast' && e.id === 'bonk')) at.push(i); } return [at[1] - at[0], at[2] - at[1]]; };
  it('counts against a boss: a slot halves the first rest, and an omelette skips it', () => {
    const plain = rest({}), slot = rest({ steps: [2, 1, 1, 1] }), egg = rest({ suppers: [{ id: 'omelette', bosses: 1 }] });
    expect(slot[0]).toBeLessThan(plain[0] * 0.7); expect(egg[0]).toBeLessThan(slot[0]); expect(Math.abs(slot[1] - plain[1])).toBeLessThan(4); expect(Math.abs(egg[1] - plain[1])).toBeLessThan(4);
  });
  it('measures him against the boss ahead', () => { const s = newGame(); s.mile = 5; const a = asked(s); s.mile = 10; expect(asked(s).damage).toBeGreaterThan(a.damage); });
});
