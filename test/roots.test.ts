import { describe, expect, it } from 'vitest';
import { catchUp, maxHp, newGame, restOf, settle, step, type State } from '../src/sim/engine';
import { DOOR_AT, KNOTS, KNOT_IDS, ROOT_IDS, TEMPERS, TEMPER_IDS, aimAt, barred, canStep, gain, giveBack, has, knotsOf, points, setTemper, spent, takeStep, wayTo } from '../src/sim/roots';

const at = (level: number, more: Partial<State> = {}) => { const s = newGame(5); Object.assign(s, { level, ...more }); s.party[0].hp = maxHp(s); return s; };
const all = { dray: 2, tallow: 2, latch: 2, marrow: 2, peep: 2, hob: 2 };

describe('his roots', () => {
  it('are six, alike, and every knot can be reached', () => {
    for (const r of ROOT_IDS) { const k = knotsOf(r); expect(k).toHaveLength(10); expect(k.reduce((a, n) => a + n.steps, 0)).toBe(33); expect(k.filter((n) => n.deep)).toHaveLength(2); expect(k.filter((n) => n.deep).every((n) => n.price)).toBe(true); }
    const s = at(400, { bonds: all });
    for (const id of KNOT_IDS) { expect(KNOTS[id].needs.every((n) => KNOTS[n].y < KNOTS[id].y)).toBe(true); expect(wayTo(s, id).cost).toBeGreaterThan(0); }
    for (const t of TEMPER_IDS) expect(KNOTS[TEMPERS[t].knot].temper).toBe(t);
  });
  it('take one point a step, never more than he has, and never out of order', () => {
    const s = at(4); expect(points(s)).toBe(3); expect(takeStep(s, 'arm1l')).toBe(false);
    for (let i = 0; i < 3; i++) expect(takeStep(s, 'arm0')).toBe(true);
    expect(has(s, 'arm0')).toBe(true); expect(points(s)).toBe(0); expect(takeStep(s, 'arm1l')).toBe(false); expect(gain(s, 'throw')).toBeCloseTo(1.1);
  });
  it('stop at a door until somebody trusts him, and at a deed until it is done', () => {
    const s = at(60); aimAt(s, 'knuckles5l'); expect(barred(s, 'knuckles5l')?.y).toBe(DOOR_AT); expect(has(s, 'knuckles2')).toBe(true); expect(has(s, 'knuckles3l')).toBe(false);
    s.bonds = all; aimAt(s, 'knuckles5l'); expect(has(s, 'knuckles4l')).toBe(true); expect(canStep(s, 'knuckles5l')).toBe(false); expect(s.aim).toBe('knuckles5l');
    s.beaten = { toad: 1 }; aimAt(s, 'knuckles5l'); expect(has(s, 'knuckles5l')).toBe(true); expect(s.aim).toBeUndefined();
  });
  it('spend new points on the way to what he is saving for, also while he is away', () => {
    const s = at(3); aimAt(s, 'arm2'); const before = spent(s); catchUp(s, 3600); expect(s.level).toBeGreaterThan(6); expect(spent(s)).toBeGreaterThan(before); expect(points(s) === 0 || has(s, 'arm2')).toBe(true);
  });
  it('can be given back, with whatever hangs from them and nothing else', () => {
    const s = at(80, { bonds: all }); aimAt(s, 'hide4l'); aimAt(s, 'hide1r'); aimAt(s, 'hide1r'); const n = spent(s);
    giveBack(s, ['hide1l']); expect(has(s, 'hide4l')).toBe(true); expect(spent(s)).toBe(n - 4); giveBack(s, ['hide0']); expect(spent(s)).toBe(0);
  });
  it('do something: rests, health and tempers', () => {
    const s = at(80, { bonds: all, worked: { tinker: 120 }, mile: 30 }), rest = restOf(s, 'bonk'); aimAt(s, 'thumbs5l'); expect(restOf(s, 'bonk')).toBeCloseTo((rest * 2) / 3);
    aimAt(s, 'blood3l'); expect(s.temper).toBe('puffed'); expect(setTemper(s, 'fomor')).toBe(false); expect(setTemper(s, 'hob')).toBe(true); giveBack(s, ['thumbs0']);
    let turned = 0, back = 0; for (let i = 0; i < 6000; i++) for (const e of step(s)) { if (e.t === 'turn') turned++; if (e.t === 'shrink') back++; }
    expect(turned).toBeGreaterThan(1); expect(back).toBeGreaterThan(0);
  });
  it('fight without a hitch whatever is taken', () => {
    for (const temper of TEMPER_IDS) { const s = at(300, { bonds: all, mile: 38, gear: { blade: 20, sack: 20, coat: 20, lantern: 20 }, gold: 5000, roots: Object.fromEntries(KNOT_IDS.map((k) => [k, KNOTS[k].steps])), temper });
      for (let i = 0; i < 9000; i++) step(s); for (const n of [s.party[0].hp, s.gold, s.party[0].energy, s.party[0].fury ?? 0]) expect(Number.isFinite(n)).toBe(true); expect(s.party[0].hp).toBeLessThanOrEqual(maxHp(s) + 1); }
  });
  it('forget knots that no longer exist', () => { const s = at(20, { roots: { gone: 4, arm0: 9 }, aim: 'gone' }); settle(s); expect(s.roots).toEqual({ arm0: 3 }); expect(s.aim).toBeUndefined(); });
});
