import { describe, expect, it } from 'vitest';
import { FOES, REGIONS, blowsFor, gearCost, growth, scrapPer, TOUGHER, PRICE, RANK, SKILLS, SKILL_IDS, WEAPONS, WEAPON_IDS, regionAt } from '../src/sim/data';
import { type Event, type State, blowIn, buyGear, carry, catchUp, challenge, clearedOf, placeOf, setPlace, equip, makeEnemy, maxHp, newGame, paceOf, restOf, setBench, setJob, setRule, setTwist, settle, step, tap } from '../src/sim/engine';
import { layoutFor } from '../src/ui/layout';
import { duel, sample, slots } from './duel';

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
    expect(setTwist(s, 'bonk', 0)).toBe(false);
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
  /** A Merchant who has prepared about as much as players have when they first win here. */
  const ready = (mile: number, level: number, rank: number, learnt: State['learnt']) => { const s = newGame(); Object.assign(s, { mile, level, learnt, gear: { blade: rank, sack: rank, coat: rank, lantern: rank } }); s.party[0].hp = maxHp(s); return s; };
  const at5 = ready(5, 6, 3, ['coals']), at10 = ready(10, 10, 6, ['coals', 'skulls', 'sharpen']);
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
  expect(SKILLS.guard.rules).toContain('counter');
  expect(SKILLS.sand.rules).toContain('counter');
});

describe('layout', () => {
  it.each([
    ['Duo closed, from the home screen', 382, 556, 84, 'strip'], ['the same, not magnified', 466, 678, 84, 'strip'], ['the same, magnified more', 340, 495, 61, 'strip'], ['Duo closed, in Chrome', 386, 532, 0, 'tall'], ['Duo closed, in Safari', 382, 598, 0, 'tall'], ['Duo closed, turned', 594, 368, 0, 'rail'],
    ['Duo open', 951, 669, 84, 'book'], ['Duo open, less browser bars', 867, 589, 0, 'book'], ['Duo open, upright', 669, 951, 0, 'stack'], ['half of an open Duo', 475, 669, 0, 'rail'], ['half, less a strip', 385, 585, 0, 'tall'],
    ['small bar phone', 360, 640, 0, 'tall'], ['bar phone', 402, 874, 0, 'tall'], ['large bar phone in a browser', 440, 760, 0, 'tall'], ['bar phone, turned', 874, 402, 62, 'rail'],
    ['laptop', 1280, 760, 0, 'book'], ['desktop', 1920, 1080, 0, 'book'],
  ])('%s', (_, w, h, side, want) => { expect(layoutFor(w, h, side)).toBe(want); });
});

describe('where he fights', () => {
  const deep = (o: Partial<State> = {}) => { const s = newGame(); Object.assign(s, { mile: 12, level: 14, gear: { blade: 9, sack: 9, coat: 9, lantern: 9 }, ...o }); s.party[0].hp = maxHp(s); return s; };
  it('can be any region he has cleared, and none he has not', () => {
    const s = deep(); expect(clearedOf(s).map((r) => r.id)).toEqual(['chapel', 'undercroft']);
    expect(setPlace(s, 'pit')).toBe(false); expect(setPlace(s, 'rootvault')).toBe(false); expect(setPlace(s, null)).toBe(false);
    expect(setPlace(s, 'undercroft')).toBe(true); expect(placeOf(s).id).toBe('undercroft'); expect(setPlace(newGame(), 'chapel')).toBe(false);
  });
  it('meets that region\u2019s foes at the strength of his deepest room, and clears no rooms there', () => {
    const s = deep({ kills: 3 }); setPlace(s, 'chapel'); const ev = run(s, 6000), met = new Set(ev.flatMap((e) => (e.t === 'spawn' ? [e.id] : [])));
    expect([...met].sort()).toEqual([...REGIONS[0].foes].sort()); expect([s.mile, s.kills]).toEqual([12, 3]);
    while (!s.enemy) step(s); expect(s.enemy.maxHp).toBe(makeEnemy(s.enemy.id, 12).maxHp);
    expect(setPlace(s, null)).toBe(true); run(s, 6000); expect(s.kills !== 3 || s.mile > 12).toBe(true);
  });
  it('teaches what he has not learnt yet', () => {
    const s = deep({ learnt: [], beaten: { leechling: SKILLS.bite.wins! - 1 } }); setPlace(s, 'undercroft');
    expect(run(s, 6000).some((e) => e.t === 'learn' && e.id === 'bite')).toBe(true);
  });
  it('takes him off a job, and a boss brings him back', () => {
    const s = deep({ mile: 15, bossReady: true }); setJob(s, 'dig'); expect(setPlace(s, 'chapel')).toBe(true); expect(s.job).toBe('fight');
    expect(challenge(s)).toBe(true); expect(s.place).toBeUndefined(); run(s, 40); expect(s.enemy!.id).toBe('toad');
  });
  it('gives each place something it is good for', () => {
    const got = (place: State['place']) => { const s = deep({ mile: 22, level: 23, gear: { blade: 16, sack: 16, coat: 16, lantern: 16 }, place }); const ev = run(s, 20000), k = ev.filter((e) => e.t === 'kill'); return { s, each: (w: 'gold' | 'xp') => k.reduce((a, e) => a + (e.t === 'kill' ? e[w] / FOES[e.id].reward : 0), 0) / k.length }; };
    const u = got('undercroft'), p = got('pit'), r = got('rootvault');
    expect(p.each('gold') / u.each('gold')).toBeGreaterThan(1.2); expect(u.each('xp') / p.each('xp')).toBeGreaterThan(1.2);
    expect(r.s.grub).toBeGreaterThan(20); expect(p.s.grub ?? 0).toBe(0);
  });
});

describe('the long climb', () => {
  it('never becomes a wall: past the bends, a room takes only a little longer than the last', () => {
    // ranks a room asks for, if gear alone had to keep up, and what they cost against what a room pays
    const ranks = Math.log(Math.sqrt((growth(61, ...TOUGHER.hp) * growth(61, ...TOUGHER.dmg)) / (growth(60, ...TOUGHER.hp) * growth(60, ...TOUGHER.dmg)))) / Math.log(RANK);
    expect(PRICE.gear[2] ** ranks / 1.13).toBeLessThan(1.1);
    expect(gearCost(3)).toBeLessThan(250);
  });
});

describe('regions', () => {
  it('gives each region five miles, then starts again', () => {
    expect([1, 5, 6, 10, 11, 16, 20].map((m) => regionAt(m).id)).toEqual(['chapel', 'chapel', 'undercroft', 'undercroft', 'pit', 'rootvault', 'rootvault']);
    expect(regionAt(REGIONS.length * 5 + 1).id).toBe(REGIONS[0].id);
  });
});

describe('skills learnt from foes', () => {
  /** A long fight against something that never falls, with every skill known. */
  const fight = (rot: Parameters<typeof slots>, ticks = 200, set: (s: State) => void = () => {}) => {
    const s = newGame(); while (s.mode !== 'fight') step(s);
    Object.assign(s, { level: 9, learnt: SKILL_IDS.filter((k) => SKILLS[k].from) }); s.enemy!.hp = s.enemy!.maxHp = 1e6; s.enemy!.dmg = 0;
    s.party[0].slots = slots(...rot); s.party[0].hp = 40; set(s);
    return { s, ev: run(s, ticks) };
  };
  const first = (ev: Event[], id: string) => { const e = ev.find((x) => x.t === 'land' && x.id === id); if (e?.t !== 'land') throw new Error(`no ${id}`); return e.amount; };

  it('are learnt once, by beating the foe that has them, and only then can be used', () => {
    const s = newGame(); expect(equip(s, 1, 'coals')).toBe(false);
    let at = 0; const got: string[] = [];
    while (got.length < 1) for (const e of step(s)) if (e.t === 'learn') { got.push(e.id); at = s.beaten!.cutpurse!; }
    expect(got).toEqual(['coals']); expect(at).toBe(SKILLS.coals.wins); expect(equip(s, 1, 'coals')).toBe(true);
    expect(run(s, 6000).some((e) => e.t === 'learn' && e.id === 'coals')).toBe(false);
  });
  it('spend an edge on the next skill that does damage, not on a heal', () => {
    const { s, ev } = fight(['sharpen', 'snack', 'bonk'], 60);
    expect(ev.some((e) => e.t === 'heal')).toBe(true);
    expect(first(ev, 'bonk') / first(fight(['bonk'], 60).ev, 'bonk')).toBeCloseTo(2, 0);
    expect(s.party[0].sharp).toBe(0);
  });
  it('set each other up: trap then skulls, bottle then coals then bellows, burn then bite', () => {
    expect(first(fight(['frost', 'skulls']).ev, 'skulls') / first(fight([['skulls', 'ready']]).ev, 'skulls')).toBeCloseTo(2, 0);
    expect(first(fight(['kindle', 'coals', 'gale']).ev, 'gale')).toBeGreaterThan(1.5 * first(fight(['kindle', 'gale']).ev, 'gale'));
    const healed = (rot: Parameters<typeof slots>) => fight(rot, 40).ev.flatMap((e) => (e.t === 'heal' ? [e.amount] : []))[0];
    expect(healed(['kindle', ['bite', 'burning']])).toBeGreaterThan(1.8 * healed(['bite']));
  });
  it('give the same fight in whatever order he carries them', () => {
    const log = (rot: Parameters<typeof slots>) => JSON.stringify(fight(rot, 400).ev);
    expect(log(['bonk', 'kindle', 'gale', 'guard'])).toBe(log(['guard', 'gale', 'kindle', 'bonk']));
  });
  it('hurry the others along when he rummages', () => {
    const casts = (rot: Parameters<typeof slots>) => fight(rot, 600).ev.filter((e) => e.t === 'cast' && e.id === 'bonk').length;
    expect(casts(['rummage', 'bonk'])).toBeGreaterThan(casts(['bonk']));
  });
  it('carry old saves over: what was won, where it was slotted, and no foe that has left', () => {
    const s = newGame(); s.mile = 8; s.mode = 'fight'; s.enemy = { ...makeEnemy('cutpurse', 8), id: 'hog' as never };
    Object.assign(s, { relics: ['jar', 'bell'] }); s.party[0].slots = [{ skill: 'bell' as never, rule: 'hurt' }, { skill: 'bonk', rule: 'stagger' }, { skill: 'jar' as never, rule: 'ready' }, null];
    settle(s);
    expect(s.learnt).toEqual(['coals', 'sharpen']); expect(s.enemy).toBeNull();
    expect(s.party[0].slots).toEqual([{ skill: 'sharpen', rule: 'ready' }, { skill: 'bonk', rule: 'stagger' }, { skill: 'coals', rule: 'ready' }, null]);
    expect(() => run(s, 500)).not.toThrow();
    const older = newGame(); older.mile = 8; settle(older);
    expect([...older.learnt!].sort()).toEqual(['bite', 'coals', 'sharpen', 'skulls']);
  });
});

describe('practice', () => {
  const ready = (rot: Parameters<typeof slots>, tw: State['twists'], foe: 'cutpurse' | 'watchman' = 'cutpurse') => {
    const s = newGame(); while (s.mode !== 'fight') step(s);
    s.enemy = makeEnemy(foe, 1); s.enemy.hp = s.enemy.maxHp = 1e6; s.enemy.dmg = 1; Object.assign(s, { level: 9, learnt: SKILL_IDS.filter((k) => SKILLS[k].from), used: Object.fromEntries(SKILL_IDS.map((k) => [k, 100])), twists: tw });
    s.party[0].slots = slots(...rot); s.party[0].hp = maxHp(s); return s;
  };
  it('counts uses, shortens the rest and offers a twist at the third mark', () => {
    const s = newGame(); while (s.mode !== 'fight') step(s); s.used = { bonk: 99 }; s.enemy!.hp = s.enemy!.maxHp = 1e6;
    expect(setTwist(s, 'bonk', 1)).toBe(false);
    expect(run(s, 60).filter((e) => e.t === 'mark')).toEqual([{ t: 'mark', id: 'bonk', mark: 3 }]);
    expect(setTwist(s, 'bonk', 1)).toBe(true); expect(restOf(s, 'bonk')).toBeCloseTo(SKILLS.bonk.cd * 0.94);
  });
  it('every twist changes a fight', () => {
    const with_: Record<string, Parameters<typeof slots>> = { kindle: ['frost', ['kindle', 'trapped' as never]], gale: ['kindle', 'gale'], coals: ['kindle', 'coals', 'gale'], skulls: ['frost', 'skulls', 'guard'], bite: ['guard', 'bite'], bonk: ['guard', 'bonk'], guard: ['guard', 'bonk'], sharpen: ['sharpen', 'bonk', 'skulls'], rummage: ['rummage', 'bonk', 'anchor'], snack: ['snack', 'bonk'], reel: ['reel', 'guard', 'bonk'], grave: ['grave', 'skulls'] };
    for (const id of SKILL_IDS) for (const which of [0, 1] as const) {
      const foe = 'watchman', out = (tw: State['twists']) => { const s = ready(with_[id] ?? [id, 'bonk'], tw, foe); if (id === 'change') s.hand = 'sock'; if (id === 'sand') { s.enemy = { ...makeEnemy('ferryman', 1), hp: 1e6, maxHp: 1e6 }; } if (id === 'snack') { s.party[0].hp = 80; s.enemy!.dmg = 5; } if (id === 'bite' && !which) { s.party[0].hp = 30; s.enemy!.stagger = 20; } if (id === 'kindle' || id === 'skulls') s.enemy!.slow = 20; run(s, 700); return JSON.stringify([s.enemy, s.party[0]]); };
      expect(out({ [id]: which }), `${id} ${which}`).not.toBe(out({}));
    }
  });
  it('gives saves that had tricks a head start instead', () => {
    const s = newGame(); Object.assign(s.party[0], { passives: ['cinder', null], showoff: 2 }); settle(s);
    expect(s.party[0]).not.toHaveProperty('passives'); expect(setTwist(s, 'kindle', 0)).toBe(true); expect(setTwist(s, 'sand', 0)).toBe(false);
  });
});

describe('jobs', () => {
  const at = (level: number) => { const s = newGame(); s.level = level; s.party[0].hp = maxHp(s); return s; };
  it('open at level 3, one at a time, and leave the fight', () => {
    expect(setJob(at(1), 'dig')).toBe(false);
    const s = at(3); while (s.mode !== 'fight') step(s);
    expect(setJob(s, 'dig')).toBe(true); expect(s.enemy).toBeNull(); expect(setJob(s, 'dig')).toBe(false);
    const ev = run(s, 400); expect(ev.filter((e) => e.t === 'haul').length).toBeGreaterThan(9); expect(ev.some((e) => e.t === 'spawn')).toBe(false); expect(s.scrap).toBeGreaterThan(18);
    expect(setJob(s, 'fight')).toBe(true); expect(run(s, 60).some((e) => e.t === 'spawn')).toBe(true);
  });
  it('get quicker with marks, and carry on while he is away', () => {
    const s = at(3); setJob(s, 'forage'); const slow = paceOf(s, 'forage'), a = catchUp(s, 3600);
    expect(a.grub).toBeGreaterThan(600); expect(a.kills).toBe(0); expect(paceOf(s, 'forage')).toBeLessThan(slow);
  });
  it('scrap becomes gear, and he goes back to fighting when it runs out', () => {
    const s = at(3); expect(setJob(s, 'tinker')).toBe(false); s.scrap = scrapPer(0) * blowsFor(0) + scrapPer(1) * blowsFor(1); setBench(s, 'coat'); expect(setJob(s, 'tinker')).toBe(true);
    const ev = run(s, 1500); expect(s.gear).toEqual({ blade: 0, sack: 0, coat: 2, lantern: 0 }); expect(ev.some((e) => e.t === 'made')).toBe(true); expect(s.job).toBe('fight');
  });
  it('grub is eaten only when hurt, and helps against a boss', () => {
    const s = at(3); s.grub = 5; while (s.mode !== 'fight') step(s); s.enemy!.dmg = 0; run(s, 20); expect(s.grub).toBe(5);
    s.mode = 'fight'; s.enemy = makeEnemy('cutpurse', 1); s.enemy.hp = s.enemy.maxHp = 1e6; s.enemy.dmg = 0; s.party[0].hp = 40; run(s, 150); expect(s.grub).toBe(3);
  });
  it('a boss can be challenged from any job', () => {
    const s = at(3); Object.assign(s, { mile: 5, bossReady: true }); setJob(s, 'dig'); expect(challenge(s)).toBe(true); expect(s.job).toBe('fight'); expect(run(s, 40).some((e) => e.t === 'spawn')).toBe(true);
  });
});

describe('the sack', () => {
  const rich = () => { const s = newGame(); Object.assign(s, { level: 16, owned: [...WEAPON_IDS] }); s.party[0].hp = maxHp(s); return s; };
  it('puts a weapon in the hand or up to be thrown, never both, and never leaves the hand empty', () => {
    const s = rich(); expect(carry(s, 'hand', 'junk')).toBe(false); expect(carry(s, 'sack', 'cleaver')).toBe(false);
    expect(carry(s, 'sack', 'spade')).toBe(true); expect(carry(s, 'hand', 'spade')).toBe(true); expect([s.hand, s.load]).toEqual(['spade', 'cleaver']);
    expect(carry(s, 'sack', 'spade')).toBe(true); expect([s.hand, s.load]).toEqual(['cleaver', 'spade']);
    expect(carry(newGame(), 'hand', 'fish')).toBe(false);
  });
  it('improves the place and not the thing in it', () => {
    const s = rich(); s.gold = 1e4; buyGear(s, 'blade'); buyGear(s, 'sack'); const { gear } = structuredClone(s); carry(s, 'hand', 'fish'); carry(s, 'sack', 'hook'); expect(s.gear).toEqual(gear);
  });
  it('opens a skill only while the weapon is held, and gives the slot back afterwards', () => {
    const s = rich(); s.party[0].slots = slots('guard', 'bonk'); expect(equip(s, 1, 'grave')).toBe(false);
    carry(s, 'hand', 'spade'); expect(equip(s, 1, 'grave')).toBe(true);
    carry(s, 'hand', 'sock'); expect(s.party[0].slots[1]!.skill).toBe('change');
    carry(s, 'hand', 'fish'); expect(s.party[0].slots[1]).toEqual({ skill: 'bonk', rule: 'ready' });
  });
  it('every weapon changes a fight, held and thrown', () => {
    const out = (hand: State['hand'], load: State['load']) => { const s = rich(); while (s.mode !== 'fight') step(s); s.enemy = makeEnemy('watchman', 1); s.enemy.hp = s.enemy.maxHp = 1e6; s.party[0].slots = slots('guard', 'kindle', 'frost', WEAPONS[hand!].skill ?? 'bonk'); Object.assign(s, { hand, load }); run(s, 600); return JSON.stringify([s.enemy, s.party[0].hp, s.party[0].energy, s.party[0].cds]); };
    expect(new Set(WEAPON_IDS.map((w) => out(w, 'junk'))).size).toBe(WEAPON_IDS.length);
    expect(new Set([out('fish', 'junk'), ...WEAPON_IDS.filter((w) => w !== 'fish').map((w) => out('fish', w)), out('cleaver', 'fish')]).size).toBe(WEAPON_IDS.length + 1);
  });
  it('Reel In brings a big move on only when he can answer it', () => {
    const go = (...rot: Parameters<typeof slots>) => { const s = rich(); while (s.mode !== 'fight') step(s); s.enemy = makeEnemy('watchman', 1); s.enemy.hp = s.enemy.maxHp = 1e6; s.enemy.next = [90]; s.hand = 'hook'; s.party[0].slots = slots(...rot); return run(s, 60); };
    expect(go('reel', 'bonk').some((e) => e.t === 'foeCast')).toBe(false);
    const ev = go('reel', 'guard'); expect(ev.some((e) => e.t === 'foeHeavy' && e.blocked)).toBe(true);
  });
  it('finds come from bosses and jobs, once each', () => {
    const s = rich(); delete s.owned; s.level = 3; s.worked = { forage: 44 }; setJob(s, 'forage');
    expect(run(s, 300).filter((e) => e.t === 'find')).toEqual([{ t: 'find', id: 'fish' }]); expect(s.fresh).toEqual(['fish']);
  });
  it('old saves keep their strength and get what their bosses would have left', () => {
    const s = newGame(); delete s.ranks; Object.assign(s, { mile: 12, worked: { dig: 60 }, gear: { blade: 4, coat: 5, lantern: 6 } }); settle(s);
    for (const [g, was] of [['blade', 4], ['sack', 6], ['coat', 5], ['lantern', 6]] as const) { const worth = RANK ** s.gear[g], old = 1 + 0.14 * was; expect(worth).toBeGreaterThanOrEqual(old); expect(worth).toBeLessThan(old * RANK); } expect(s.owned).toEqual(['cleaver', 'spade', 'hook', 'pick']); expect(s.fresh).toEqual(['spade', 'hook', 'pick']);
    const again = structuredClone(s); settle(again); expect(again).toEqual(s);
  });
});

describe('bosses with a trick', () => {
  const meet = (id: 'toad' | 'moth' | 'watchman', set: (s: State) => void = () => {}) => { const s = newGame(); while (s.mode !== 'fight') step(s); s.enemy = makeEnemy(id, 1); Object.assign(s.enemy, { hp: 1e5, maxHp: 1e6, next: s.enemy.next.map(() => 99) }); s.enemy.dmg = 0; s.party[0].slots = [null, null, null, null]; set(s); return s; };
  const swings = (s: State) => run(s, 30).flatMap((e) => (e.t === 'swing' ? [e.amount] : []));
  it('coins turn blows until The Takings staggers', () => {
    const plain = swings(meet('watchman'))[0], shut = swings(meet('toad'))[0], open = swings(meet('toad', (s) => { s.enemy!.stagger = 9; }))[0];
    expect(shut / plain).toBeCloseTo(FOES.toad.hoard!, 0); expect(open).toBeGreaterThan(2.5 * shut);
  });
  it('The Old Growth grows back only while nothing burns', () => {
    const grown = (burn: number) => run(meet('moth', (s) => { s.enemy!.burn = burn; }), 50).filter((e) => e.t === 'regrow').length;
    expect(grown(0)).toBeGreaterThan(3); expect(grown(20)).toBe(0);
  });
  it('ask for something the first two do not', () => {
    const need = (mile: number, ...rot: Parameters<typeof slots>) => { for (let g = 5; g < 45; g++) { const s = newGame(); Object.assign(s, { mile, level: mile, learnt: SKILL_IDS.filter((k) => SKILLS[k].from), gear: { blade: g, sack: g, coat: g, lantern: g } }); s.party[0].hp = maxHp(s); if (duel(s, slots(...rot)) > 0) return g; } return 45; };
    // without fire, The Old Growth takes far more; The Undertow does not care
    expect(need(40, 'bonk', 'snack', 'sand', 'bite') - need(40, 'kindle', 'snack', 'sand', 'bite')).toBeGreaterThan(2);
    expect(Math.abs(need(30, 'bonk', 'snack', 'sand', 'bite') - need(30, 'kindle', 'snack', 'sand', 'bite'))).toBeLessThan(2);
  });
});

describe('foes', () => {
  it('meets each new face of the chapel in order', () => {
    const s = newGame(), first: string[] = [];
    for (const e of run(s, 3000)) if (e.t === 'spawn' && !first.includes(e.id)) first.push(e.id);
    expect(first).toEqual(REGIONS[0].foes);
  });
});

describe('what a foe is about to do', () => {
  it('is known to the tenth of a second, and nothing lands unannounced', () => {
    for (const mile of [1, 2, 3, 4, 6, 7, 8, 9, 12]) {
      const s = newGame(5); s.mile = mile; let said = 9, blows = 0;
      for (let n = 0; n < 1200; n++) {
        const ev = step(s), hit = ev.some((x) => x.t === 'foeSwing' || x.t === 'foeHeavy');
        if (hit) { expect(said).toBeLessThan(0.11); blows++; }
        // it may be held up, by a blow that stuns or slows it, but never brought forward
        const now = s.enemy ? blowIn(s.enemy) : 9; if (!hit && s.enemy && said < 8 && now < 8) expect(now).toBeGreaterThan(said - 0.11); said = now;
        if (s.enemy) s.enemy.hp = s.enemy.maxHp; s.party[0].hp = maxHp(s);
      }
      expect(blows).toBeGreaterThan(10);
    }
  });
});
