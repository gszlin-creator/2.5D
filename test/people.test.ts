import { describe, expect, it } from 'vitest';
import { SKILLS } from '../src/sim/data';
import { type Event, type State, newGame, setJob, step, challenge } from '../src/sim/engine';
import { FIND_EVERY, NEST, PAIRS, PEOPLE, PERSON_IDS, beside, bondOf, cellOf, digOut, house, joins, meet, nextUp, pairOf, take } from '../src/sim/people';
import { reach, slots } from './duel';

const run = (s: State, ticks: number) => { const ev: Event[] = []; for (let i = 0; i < ticks; i++) ev.push(...step(s)); return ev; };
const ready = () => { const s = reach(newGame(5), 5); s.party[0].slots = slots('kindle', 'guard', 'bonk', 'gale'); return s; };

describe('the people', () => {
  it('has a pair for every two of them, and each pair once', () => {
    const all = PERSON_IDS.flatMap((a, i) => PERSON_IDS.slice(i + 1).map((b) => pairOf(a, b)));
    expect(new Set(all).size).toBe(15); expect(all).not.toContain(undefined); expect(Object.keys(PAIRS)).toHaveLength(15);
  });
  it('knows its neighbours', () => {
    expect([0, 3, 4].every((c) => beside(NEST, c))).toBe(true); expect([1, 5].some((c) => beside(NEST, c))).toBe(false); expect(beside(3, 5)).toBe(true);
  });
  it('goes round once: ask, ride, dig, move in, join, beat the boss', () => {
    const s = ready(); s.enemy = null;
    expect(nextUp(s)).toMatchObject({ go: { to: 'city', who: 'dray' } });
    meet(s, 'dray'); take(s, 'dray');
    expect(nextUp(s)).toMatchObject({ go: { to: 'job', job: 'dig' } });
    setJob(s, 'dig'); const ev = run(s, 41 * FIND_EVERY);
    expect(ev.filter((e) => e.t === 'turnup')).toHaveLength(1); expect(bondOf(s, 'dray')).toBe(1); expect(s.finds?.penny).toBe(0);
    expect(nextUp(s)).toMatchObject({ go: { to: 'warren', who: 'dray' } });
    expect(house(s, 'dray', 0)).toBe(false); expect(house(s, 'dray', 3)).toBe(true);
    expect(joins(s)).toEqual([]); expect(nextUp(s)).toMatchObject({ go: { to: 'city', who: 'tallow' } });
    meet(s, 'tallow'); take(s, 'tallow'); expect(joins(s).map((j) => j.id)).toEqual(['hotfoot']);
    expect(nextUp(s)).toMatchObject({ go: { to: 'boss' } });
    challenge(s); const fight = run(s, 1500); expect(fight.some((e) => e.t === 'pair' && e.id === 'hotfoot')).toBe(true);
  });
  it('counts a want only for whoever is in the sack', () => {
    const s = ready(); meet(s, 'dray'); meet(s, 'tallow'); take(s, 'dray'); setJob(s, 'forage'); run(s, 1300); expect(s.favours?.tallow).toBeUndefined();
    take(s, 'tallow'); run(s, 1300); expect(bondOf(s, 'tallow')).toBe(1);
  });
  it('trades rooms and takes scrap for a new one', () => {
    const s = ready(); s.bonds = { dray: 1, tallow: 1 }; house(s, 'dray', 3); house(s, 'tallow', 5); house(s, 'dray', 5);
    expect([cellOf(s, 'dray'), cellOf(s, 'tallow')]).toEqual([5, 3]);
    s.scrap = 25; expect(digOut(s, NEST)).toBe(false); expect(digOut(s, 0)).toBe(true); expect(s.scrap).toBe(5); expect(digOut(s, 1)).toBe(false);
  });
  it('leaves a fight exactly as it was when nobody has moved in', () => {
    const a = ready(), b = structuredClone(a); b.bonds = { dray: 0 }; run(a, 3000); run(b, 3000); delete b.bonds; expect(b).toEqual(a);
  });
  it('names a real skill as every answer', () => { for (const id of PERSON_IDS) { const k = PEOPLE[id].knows; if (k) expect(SKILLS[k.skill]).toBeTruthy(); } });
});
