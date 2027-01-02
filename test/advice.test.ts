import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/engine';
import { advise, bigMoves } from '../src/sim/advice';
import { buy } from '../src/sim/till';

describe('what next', () => {
  it('says nothing to a goblin with nothing waiting', () => { expect(advise(newGame(1))).toBeNull(); });
  it('points out points he could spend', () => { const s = newGame(1); s.level = 4; const n = advise(s); expect(n && 'to' in n && n.to).toBe('points'); });
  it('points out an oddity he owns and room for it', () => {
    const s = newGame(1); s.things = [...s.things, 'tin']; const n = advise(s); expect(n && 'to' in n && n.to).toBe('sack1'); expect(n && 'item' in n && n.item).toBe('tin');
    s.kit.sack1 = 'tin'; expect(advise(s)).toBeNull();
  });
  it('points out notes enough for a slot, after points', () => { const s = newGame(1); s.notes = 20; const n = advise(s); expect(n && 'to' in n && n.to).toBe('slots'); });
  it('puts a bought oddity straight into an empty place', () => { const s = newGame(1); s.gold = 2000; expect(buy(s, 'candle')).toBe(true); expect(s.kit.sack1).toBe('candle'); });
  it('names a boss’s big moves and whether he answers them', () => {
    const s = newGame(1), moves = bigMoves(s, 'watchman'); expect(moves.length).toBeGreaterThan(0);
    for (const m of moves) expect(m.met).toBe(s.party[0].slots.some((x) => x && ((m.kind === 'heavy' && (x.skill === 'guard' || x.skill === 'lean')) || (m.kind === 'channel' && x.skill === 'sand'))));
  });
});
