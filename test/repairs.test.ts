import { describe, expect, it } from 'vitest';
import { SKILLS } from '../src/sim/data';
import { type State, catchUp, maxHp, newGame, step, unlocked } from '../src/sim/engine';
import { asked } from '../src/sim/measure';
import { tuck } from '../src/sim/library';
import { shelfOf } from '../src/sim/shelf';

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
