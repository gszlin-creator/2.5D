import { describe, expect, it } from 'vitest';
import { SKILLS, type SkillId } from '../src/sim/data';
import { type State, challenge, makeEnemy, maxHp, newGame, settle, step, unlocked } from '../src/sim/engine';
import type { ItemId } from '../src/sim/hoard';
import { slots } from './duel';

/** Mid-fight with a Sexton who is about to start his big move, and nothing but these skills. */
function bout(hand: ItemId, ...four: SkillId[]) {
  const s = newGame(); Object.assign(s, { level: 9, mile: 5, cards: ['lean-on-it', 'timber', 'round-and-round', 'standing-very-still', 'tripwire'], learnt: ['slaps', 'stuck', 'drink'], things: [...s.things, hand] }); s.kit = { ...s.kit, hand };
  const f = s.party[0]; f.slots = slots(...four); f.hp = maxHp(s); s.mode = 'fight'; s.bossRun = true; s.enemy = makeEnemy('watchman', 5); s.enemy.hp = s.enemy.maxHp = 1e6; return s;
}
const run = (s: State, seconds: number) => Array.from({ length: Math.round(seconds * 10) }, () => step(s)).flat();
describe('the first batch of skills', () => {
  it('blocks a big move with a two-handed weapon, and the next swing pays', () => {
    const s = bout('pick', 'lean'), ev = run(s, 9), i = ev.findIndex((e) => e.t === 'foeHeavy'); expect(ev[i]).toMatchObject({ blocked: true });
    const plain = ev.find((e) => e.t === 'swing') as { amount: number }, next = ev.slice(i).find((e) => e.t === 'swing') as { amount: number }; expect(next.amount).toBeGreaterThan(plain.amount * 3.9);
  });
  it('does nothing for a skill that needs another weapon', () => { expect(run(bout('cleaver', 'lean', 'timber'), 9).some((e) => e.t === 'cast')).toBe(false); });
  it('fells a trapped foe at once, and an upright one slowly', () => { const s = bout('spade', 'timber'); s.enemy!.slow = 9; const a = run(s, 1).find((e) => e.t === 'cast') as { time: number }, b = run(bout('spade', 'timber'), 1).find((e) => e.t === 'cast') as { time: number }; expect([a.time, b.time]).toEqual([0.3, 1.5]); });
  it('goes round, and is dizzy', () => { const s = bout('spade', 'spin'); while (!step(s).some((e) => e.t === 'land')); s.enemy!.next = [99]; expect(run(s, 1.9).some((e) => e.t === 'swing')).toBe(false); expect(run(s, 1).some((e) => e.t === 'swing')).toBe(true); });
  it('leaves the weapon in, and wrenches it out', () => { const s = bout('spade', 'stuck'); while (!step(s).some((e) => e.t === 'land')); const ev = run(s, 6.2); const i = ev.findIndex((e) => e.t === 'wrench'); expect(i).toBeGreaterThan(0); expect(ev.slice(0, i).some((e) => e.t === 'swing')).toBe(false); });
  it('slaps in a set of five, and starts again after a big move', () => {
    const s = bout('wraps', 'slaps'); s.enemy!.next = [99]; const hits = run(s, 30).flatMap((e) => (e.t === 'land' ? [e.amount] : [])); expect(hits[4]).toBeGreaterThan(hits[3] * 3); expect(hits[5]).toBe(hits[0]);
    const q = bout('wraps', 'slaps'); while (q.party[0].slap !== 1) step(q); q.enemy!.next = [0]; step(q); expect(q.party[0].slap).toBe(0);
  });
  it('stands still, and then does the next thing twice', () => {
    const s = bout('wraps', 'still', 'bonk'); s.enemy!.next = [99]; s.party[0].cds.bonk = 4; const ev = run(s, 9), b = ev.filter((e) => e.t === 'land' && e.id === 'bonk') as { amount: number }[]; expect(ev.some((e) => e.t === 'land' && e.id === 'still')).toBe(true);
    const q = bout('wraps', 'bonk'), one = run(q, 3).find((e) => e.t === 'land') as { amount: number }; expect(b[0].amount).toBe(one.amount * 2);
  });
  it('takes the hit in full and pays it back double', () => { const s = bout('cleaver', 'drink'), ev = run(s, 8), hit = ev.find((e) => e.t === 'foeHeavy') as { amount: number }, back = ev.find((e) => e.t === 'spike') as { amount: number }; expect(back.amount).toBe(hit.amount * 2); });
  it('trips whatever starts a big move, with any weapon', () => { for (const hand of ['cleaver', 'spade', 'wraps'] as ItemId[]) { const ev = run(bout(hand, 'wire'), 8); expect(ev.some((e) => e.t === 'stagger'), hand).toBe(true); expect(ev.some((e) => e.t === 'foeHeavy'), hand).toBe(false); } });
  it('teaches what he has done, once', () => {
    const s = newGame(); Object.assign(s, { level: 9, mile: 8 }); s.mode = 'fight'; s.enemy = makeEnemy('crab', 8); s.enemy.hp = s.enemy.maxHp = 1e6; const f = s.party[0]; f.slots = [null, null, null, null]; f.hp = 1e5;
    const ev = run(s, 20).filter((e) => e.t === 'learn'); expect(ev).toEqual([{ t: 'learn', id: 'stuck' }]); expect(unlocked(s, 'stuck')).toBe(true);
    const q = newGame(); q.mode = 'fight'; q.enemy = makeEnemy('cutpurse', 1); q.enemy.hp = 1; q.party[0].hp = 5; expect(run(q, 2).some((e) => e.t === 'learn' && e.id === 'drink')).toBe(true);
  });
  it('has an answer for every weapon to everything the first two bosses do', () => { expect(SKILLS.lean.rules[0]).toBe('counter'); const s = bout('pick', 'wire'); s.enemy = makeEnemy('ferryman', 10); expect(run(s, 9).some((e) => e.t === 'foeDrain')).toBe(false); });
  it('keeps what he knows through an old save', () => { const s = newGame(); s.learnt = ['coals', 'slaps']; settle(s); expect(s.learnt).toEqual(['coals', 'slaps']); void challenge; });
});
