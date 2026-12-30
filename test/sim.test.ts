import { describe, expect, it } from 'vitest';
import { FOES, REGIONS, SKILLS, regionAt } from '../src/sim/data';
import { type Event, type State, buyGear, catchUp, challenge, equip, newGame, setRule, settle, step, tap, togglePassive } from '../src/sim/engine';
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
  it('stops a rotation with no counter at the Watchman, and lets one with Pot lid through', () => {
    expect(duel(at5, slots('kindle', 'bonk', 'gale', 'snack'))).toBeLessThan(0);
    expect(duel(at5, slots('guard', 'kindle', 'gale', 'bonk'))).toBeGreaterThan(0);
  });
  it('asks for a different answer at the Ferryman', () => {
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
    expect([1, 5, 6, 10, 11, 16, 20].map((m) => regionAt(m).id)).toEqual(['chapel', 'chapel', 'undercroft', 'undercroft', 'pit', 'rootvault', 'rootvault']);
    expect(regionAt(REGIONS.length * 5 + 1).id).toBe(REGIONS[0].id);
  });
});

describe('relics', () => {
  it('are won once, from the foe that carried them, and only then can be used', () => {
    const s = newGame(); expect(equip(s, 1, 'jar')).toBe(false);
    const got = run(s, 3000).filter((e) => e.t === 'relic').map((e) => e.t === 'relic' && e.id);
    expect(got).toEqual(['jar', 'skull']); expect(equip(s, 1, 'jar')).toBe(true);
  });
  it('spends a boost on the next skill that does damage, not on a heal', () => {
    const s = newGame(); while (s.mode !== 'fight') step(s);
    s.level = 9; s.relics = ['bell', 'soul']; s.enemy!.hp = s.enemy!.maxHp = 1e6;
    const f = s.party[0]; f.slots = slots('bell', 'soul', 'snack', 'bonk'); f.hp = 50;
    const ev = run(s, 60), hit = ev.find((e) => e.t === 'land' && e.id === 'bonk');
    expect(ev.some((e) => e.t === 'heal')).toBe(true);
    const plain = newGame(); while (plain.mode !== 'fight') step(plain); plain.level = 9; plain.enemy!.hp = plain.enemy!.maxHp = 1e6; plain.party[0].slots = slots('bonk');
    const base = run(plain, 60).find((e) => e.t === 'land' && e.id === 'bonk');
    if (hit?.t !== 'land' || base?.t !== 'land') throw new Error('no headbutt');
    expect(hit.amount / base.amount).toBeGreaterThan(2.4);
    expect(f.toll).toBe(false); expect(f.wake).toBeLessThan(2);
  });
  it('carries an old save over: relics it has passed, and no foe that has left', () => {
    const s = newGame(); s.mile = 8; delete s.relics; s.mode = 'fight'; s.enemy = { ...s.enemy!, id: 'hog' as never };
    settle(s);
    expect([...s.relics!].sort()).toEqual(['bell', 'idol', 'jar', 'skull']); expect(s.enemy).toBeNull();
    expect(() => run(s, 500)).not.toThrow();
  });
});

describe('foes', () => {
  it('meets each new face of the chapel in order', () => {
    const s = newGame(), first: string[] = [];
    for (const e of run(s, 3000)) if (e.t === 'spawn' && !first.includes(e.id)) first.push(e.id);
    expect(first).toEqual(REGIONS[0].foes);
  });
});
