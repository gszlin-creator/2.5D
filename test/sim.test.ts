import { describe, expect, it } from 'vitest';
import { FOES, REGIONS, SKILLS, regionAt } from '../src/sim/data';
import { type Event, type State, buyGear, catchUp, challenge, equip, newGame, setRule, step, tap, togglePassive } from '../src/sim/engine';
import { layoutFor } from '../src/ui/layout';
import { duel, reach, sample, slots } from './duel';

const run = (s: State, ticks: number) => { const ev: Event[] = []; for (let i = 0; i < ticks; i++) ev.push(...step(s)); return ev; };

describe('rules', () => {
  it('replays exactly from the same state', () => {
    const a = newGame(42), b = newGame(42);
    expect(run(a, 5000)).toEqual(run(b, 5000));
    expect(a).toEqual(b);
  });
  it('survives a trip through JSON mid-fight', () => {
    const a = newGame(3); run(a, 137);
    const b = JSON.parse(JSON.stringify(a)) as State;
    run(a, 2000); run(b, 2000);
    expect(b).toEqual(a);
  });
  it('gives the same result away as at the screen', () => {
    const a = newGame(9), b = newGame(9);
    run(a, 36000); catchUp(b, 3600);
    expect(b).toEqual(a);
  });
  it('caps time away at eight hours and never starts a boss', () => {
    const s = newGame(1), t = performance.now(), away = catchUp(s, 1e7);
    expect(away.seconds).toBe(8 * 3600);
    expect(s.bossesBeaten).toBe(0);
    expect(s.mile).toBe(5);
    expect(performance.now() - t).toBeLessThan(3000);
  });
});

describe('commands', () => {
  it('refuses locked skills, closed slots, foreign rules and empty purses', () => {
    const s = newGame();
    expect(equip(s, 0, 'frenzy')).toBe(false);
    expect(equip(s, 3, 'bonk')).toBe(false);
    expect(setRule(s, 0, 'hurt')).toBe(false);
    expect(buyGear(s, 'blade')).toBe(false);
    expect(togglePassive(s, 'cinder')).toBe(false);
    expect(challenge(s)).toBe(false);
    expect(tap(s, 'bonk')).toBe(false);
  });
  it('trades places instead of duplicating a skill', () => {
    const s = newGame();
    expect(equip(s, 0, 'bonk')).toBe(true);
    expect(s.party[0].slots.slice(0, 2).map((x) => x?.skill)).toEqual(['bonk', 'kindle']);
  });
  it('puts a tapped skill ahead of the rotation', () => {
    const s = newGame();
    while (s.mode !== 'fight') step(s);
    tap(s, 'bonk');
    expect(run(s, 1).find((e) => e.t === 'cast')).toMatchObject({ id: 'bonk' });
  });
});

describe('the rotation decides boss fights', () => {
  const at5 = reach(newGame(), 5), at10 = reach(newGame(), 10);
  it('stops a rotation with no counter at the Toll Toad, and lets one with Pot lid through', () => {
    expect(duel(at5, slots('kindle', 'bonk', 'gale', 'snack'))).toBeLessThan(0);
    expect(duel(at5, slots('guard', 'kindle', 'gale', 'bonk'))).toBeGreaterThan(0);
  });
  it('asks for a different answer at the Moth', () => {
    expect(duel(at10, slots('guard', 'kindle', 'gale', 'bonk'))).toBeLessThan(0);
    expect(duel(at10, slots('guard', 'sand', 'kindle', 'gale'))).toBeGreaterThan(0);
  });
  it('leaves room to choose, without letting anything win', () => {
    for (const s of [at5, at10]) {
      const { share } = sample(s, 300);
      expect(share).toBeGreaterThan(0.03);
      expect(share).toBeLessThan(0.6);
    }
  });
});

it('every counter cast has a skill that answers it', () => {
  const kinds = new Set(Object.values(FOES).flatMap((f) => f.casts.map((c) => c.kind)));
  expect([...kinds].sort()).toEqual(['channel', 'heavy']);
  expect(SKILLS.guard.tag).toBe('Counter');
  expect(SKILLS.sand.tag).toBe('Counter');
});

describe('layout', () => {
  it.each([
    ['iPhone Duo closed', 466, 678, 'rail'], ['Duo closed, turned', 678, 466, 'rail'], ['Duo closed, less a control strip and bars', 382, 598, 'rail'],
    ['Duo open', 951, 669, 'book'], ['Duo open, less browser bars', 867, 589, 'book'], ['Duo open, upright', 669, 951, 'stack'], ['half of an open Duo', 475, 669, 'rail'],
    ['small bar phone', 360, 640, 'tall'], ['bar phone', 402, 874, 'tall'], ['large bar phone in a browser', 440, 760, 'tall'], ['bar phone, turned', 874, 402, 'rail'],
    ['laptop', 1280, 760, 'book'], ['desktop', 1920, 1080, 'book'],
  ])('%s', (_, w, h, want) => { expect(layoutFor(w, h)).toBe(want); });
});

describe('regions', () => {
  it('gives each region five miles, then starts again', () => {
    expect([1, 5, 6, 10, 11, 16, 20].map((m) => regionAt(m).id)).toEqual(['ossuary', 'ossuary', 'undercroft', 'undercroft', 'pit', 'rootvault', 'rootvault']);
    expect(regionAt(REGIONS.length * 5 + 1).id).toBe(REGIONS[0].id);
  });
});
