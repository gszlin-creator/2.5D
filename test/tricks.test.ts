import { describe, expect, it } from 'vitest';
import { FOES, SKILL_IDS, type FoeId } from '../src/sim/data';
import { type Event, type State, catchUp, hurt, makeEnemy, maxHp, newGame, slotOpen, stagger, step } from '../src/sim/engine';
import { bigMoves, doesNow, newTricks } from '../src/sim/advice';
import { TRICK, TRICKS, castsAt, noteOf, tricksAt } from '../src/sim/tricks';
import { slots } from './duel';

const PLACE: Record<string, State['place']> = { watchman: 'chapel', ferryman: 'undercroft', toad: 'pit', moth: 'rootvault' };
/** In front of a boss at a depth, far too strong to fall and with nothing in his hands that would end it. */
const meet = (boss: FoeId, mile: number, ...rot: Parameters<typeof slots>) => {
  const s = newGame(3); Object.assign(s, { mile, place: PLACE[boss], level: 200, learnt: [...SKILL_IDS], mode: 'fight', bossRun: true });
  const f = s.party[0]; f.slots = slots(...rot); f.hp = maxHp(s); f.cds = {}; s.enemy = makeEnemy(boss, mile); s.enemy.hp = s.enemy.maxHp = 1e9; return s;
};
const run = (s: State, seconds: number) => { const ev: Event[] = []; for (let i = 0; i < seconds * 10; i++) ev.push(...step(s)); return ev; };
const told = (ev: Event[], id: string) => ev.filter((e) => e.t === 'trick' && e.id === id);
const names = (boss: FoeId, mile: number) => castsAt(boss, mile).map((c) => c.name);

describe('what the bosses learn further down', () => {
  it('no boss has more than three moves, twenty adds one and thirty swaps one', () => {
    for (const b of ['watchman', 'ferryman', 'toad', 'moth'] as const) {
      const n = (mile: number) => castsAt(b, mile).length + tricksAt(b, mile).filter((t) => t === 'bells' || t === 'bark').length;
      expect(n(20)).toBe(n(15) + 1); expect(n(30)).toBe(n(20)); expect(n(30)).toBeLessThanOrEqual(3);
      expect(tricksAt(b, 15)).toEqual([]); expect(tricksAt(b, 20).length).toBe(1); expect(tricksAt(b, 30).length).toBeGreaterThanOrEqual(1);
      expect(tricksAt(b, 30).some((t) => !tricksAt(b, 20).includes(t))).toBe(true);
    }
    expect(names('watchman', 20)).toEqual(['Dig', 'Sized You Up']); expect(names('toad', 30)).toEqual(['Repossession', 'Compound Interest']);
  });
  it('a creep, and a boss above depth 20, fight as they always did', () => {
    for (const id of Object.keys(FOES) as FoeId[]) { const e = makeEnemy(id, 15); expect(e.next.filter((n) => n < 1e8).length).toBe(castsAt(id, 15).length); expect(e.candles ?? e.bark ?? e.debt).toBeUndefined(); }
  });
  it('a move it does not have is a number in the save, and stays away', () => {
    const e = makeEnemy('watchman', 15), back = JSON.parse(JSON.stringify(e)); expect(back.next).toEqual(e.next);
    const s = meet('watchman', 15, 'bonk'); expect(run(s, 60).some((x) => x.t === 'foeCast' && x.name === 'Sized You Up')).toBe(false);
  });
  it('Sized You Up buries him, he cannot swing, and a stagger or time digs him out', () => {
    const s = meet('watchman', 20); const ev = run(s, 11); expect(told(ev, 'buried').length).toBe(1); expect(s.party[0].buried).toBeDefined();
    const after = run(s, 2); expect(after.some((e) => e.t === 'swing')).toBe(false);
    stagger(s, s.enemy!, false, after); expect(s.party[0].buried).toBeUndefined(); expect(told(after, 'dugOut').length).toBe(1);
    const alone = meet('watchman', 20); run(alone, 11); alone.enemy!.next = alone.enemy!.next.map(() => 1e9); run(alone, TRICK.sized.out + 1); expect(alone.party[0].buried).toBeUndefined();
  });
  it('a lid up for Sized You Up keeps him out of the ground', () => {
    const s = meet('watchman', 20, 'guard'); s.enemy!.next = s.enemy!.next.map((n, i) => (FOES.watchman.casts[i].trick === 'sized' ? 0.1 : 1e9)); const ev = run(s, 4); expect(ev.some((e) => e.t === 'foeCast' && e.name === 'Sized You Up')).toBe(true); expect(told(ev, 'buried').length).toBe(0);
  });
  it('High Tide puts fires out and doubles a trap, until it is staggered or ebbs', () => {
    const s = meet('ferryman', 20), e = s.enemy!; e.next = e.next.map((n, i) => (FOES.ferryman.casts[i].trick === 'tide' ? 0.1 : 1e9)); e.burn = 30; e.burnPower = 1;
    const ev = run(s, 3.2); expect(told(ev, 'tide').length).toBe(1); expect(e.burn).toBe(0); e.burn = 6; run(s, 0.2); expect(e.burn).toBe(0);
    e.slow = 4; step(s); expect(e.slow).toBeGreaterThan(7); expect(e.slow).toBeLessThan(8.1);
    const out: Event[] = []; stagger(s, e, false, out); expect(e.tide).toBeUndefined(); expect(told(out, 'ebb').length).toBe(1);
  });
  it('Repossession takes one of his four, uses it, and gives it back on a stagger or in time', () => {
    const s = meet('toad', 20, 'bonk', 'kindle', 'gale', 'snack'), e = s.enemy!, f = s.party[0]; e.next = e.next.map((n, i) => (FOES.toad.casts[i].trick === 'repo' ? 0.1 : 1e9));
    const ev = run(s, 2.6), took = told(ev, 'taken')[0] as Extract<Event, { t: 'trick' }>; expect(took.skill).toBeDefined(); expect(f.taken).toBeDefined();
    const during = run(s, 6); expect(during.some((x) => x.t === 'cast' && x.id === took.skill)).toBe(false); expect(told(during, 'lent').length).toBeGreaterThan(0);
    const out: Event[] = []; stagger(s, e, false, out); expect(f.taken).toBeUndefined(); expect((told(out, 'returned')[0] as typeof took).skill).toBe(took.skill);
    const alone = meet('toad', 20, 'bonk'); alone.enemy!.next = alone.enemy!.next.map((n, i) => (FOES.toad.casts[i].trick === 'repo' ? 0.1 : 1e9)); run(alone, 2.6); expect(alone.party[0].taken).toBeDefined(); alone.enemy!.next = alone.enemy!.next.map(() => 1e9); run(alone, TRICK.repo.back + 1); expect(alone.party[0].taken).toBeUndefined();
  });
  it('Deep Roots slows his skills until it is alight, and never takes hold of a burning one', () => {
    const go = (burn: number) => { const s = meet('moth', 20), e = s.enemy!; e.next = e.next.map((n, i) => (FOES.moth.casts[i].trick === 'roots' ? 0.1 : 1e9)); e.burn = burn; e.burnPower = 1; run(s, 3); return s; };
    const s = go(0), f = s.party[0]; expect(f.rooted).toBe(true); f.cds = { bonk: 10 }; f.slots = slots(); run(s, 2); const slowed = 10 - f.cds.bonk!;
    s.enemy!.burn = 5; s.enemy!.burnPower = 1; const ev = run(s, 0.2); expect(f.rooted).toBeUndefined(); expect(told(ev, 'unrooted').length).toBe(1);
    f.cds = { bonk: 10 }; run(s, 2); expect(slowed / (10 - f.cds.bonk!)).toBeCloseTo(TRICK.roots.rest, 1);
    expect(go(30).party[0].rooted).toBeUndefined();
  });
  it('Ten Bells counts down, a stagger relights three, and the tenth toll drops him', () => {
    const s = meet('watchman', 30), e = s.enemy!; e.next = e.next.map(() => 1e9); expect(e.candles).toBe(10);
    run(s, TRICK.bells.every * 4 + 0.5); expect(e.candles).toBe(6); expect(noteOf(s.party[0], e)).toContain('6 candles');
    const out: Event[] = []; stagger(s, e, false, out); expect(e.candles).toBe(9); e.stagger = 0;
    const ev = run(s, TRICK.bells.every * 9 + 1); expect(told(ev, 'tenth').length).toBe(1); expect(ev.some((x) => x.t === 'down')).toBe(true);
  });
  it('Backwash throws fire and a trap back at him, and never kills him with it', () => {
    const s = meet('ferryman', 30), e = s.enemy!, f = s.party[0]; e.next = e.next.map((n, i) => (FOES.ferryman.casts[i].trick === 'backwash' ? 0.1 : 1e9)); e.burn = 30; e.burnPower = 1e6; e.slow = 30;
    const ev = run(s, 6); expect(told(ev, 'backwash').length).toBe(1); expect(e.burn).toBe(0); expect(e.slow).toBe(0); expect(f.hp).toBeGreaterThan(0); expect(f.mired).toBeGreaterThan(0);
    const clean = meet('ferryman', 30); clean.enemy!.next = clean.enemy!.next.map((n, i) => (FOES.ferryman.casts[i].trick === 'backwash' ? 0.1 : 1e9)); clean.party[0].swing = 99; expect(told(run(clean, 3.4), 'backwash').length).toBe(0);
  });
  it('Compound Interest hits harder for every hit he landed, up to a limit, and starts again', () => {
    const blow = (hits: number) => { const s = meet('toad', 30), e = s.enemy!; e.next = e.next.map((n, i) => (FOES.toad.casts[i].trick === 'interest' ? 0.1 : 1e9)); s.party[0].swing = 99; e.swing = 99; e.debt = hits; const ev = run(s, 2.2); return { amount: (ev.find((x) => x.t === 'foeHeavy') as Extract<Event, { t: 'foeHeavy' }>).amount, debt: e.debt }; };
    const none = blow(0), some = blow(10), most = blow(TRICK.interest.most), over = blow(500);
    expect(some.amount / none.amount).toBeCloseTo(1 + 10 * TRICK.interest.each, 1); expect(over.amount).toBe(most.amount); expect(some.debt).toBe(0);
    const e = makeEnemy('toad', 30); hurt(e, 5, 'blade'); hurt(e, 5, 'blade'); expect(e.debt).toBe(2);
  });
  it('Thick Bark turns small hits, lets big ones and fire through, and thickens when its fire goes out', () => {
    const e = makeEnemy('moth', 30); expect(e.bark).toBe(1); const small = Math.floor(e.maxHp * TRICK.bark.each * 0.5), big = Math.ceil(e.maxHp * TRICK.bark.each * 1.2);
    expect(hurt(e, small, 'crush')).toBe(Math.max(1, Math.round(small * TRICK.bark.through))); expect(e.rang).toBe(1); expect(hurt(e, big, 'crush')).toBe(big); expect(e.bark).toBe(1);
    e.bark = 3; delete e.rang; expect(hurt(e, big * 3, 'crush')).toBe(big * 3); expect(e.bark).toBe(2); expect(e.rang).toBe(2); e.bark = 1;
    e.burn = 5; expect(hurt(e, small, 'crush')).toBe(small);
    const s = meet('moth', 30), f = s.enemy!; f.next = f.next.map(() => 1e9); f.burn = 1; f.burnPower = 1; s.party[0].slots = slots(); s.party[0].swing = 999; const ev = run(s, 2); expect(f.bark).toBe(2); expect(told(ev, 'bark').length).toBe(1);
    for (let i = 0; i < 8; i++) { f.burn = 0.5; s.party[0].swing = 999; run(s, 1.5); } expect(f.bark).toBe(TRICK.bark.most);
  });
  it('the ribbon names what it has learnt before the first try, and the moves it has at that depth', () => {
    const s = newGame(1); Object.assign(s, { place: 'chapel', mile: 17 }); expect(newTricks(s, 'watchman')).toEqual([{ name: TRICKS.sized.name, hint: TRICKS.sized.hint, met: false }]);
    Object.assign(s, { level: 200, learnt: [...SKILL_IDS] }); s.party[0].slots = slots('hole'); expect(newTricks(s, 'watchman')[0].met).toBe(true); s.party[0].slots = slots(); s.level = 1;
    s.mile = 12; expect(newTricks(s, 'watchman')).toEqual([]);
    Object.assign(s, { place: 'pit', mile: 30 }); expect(bigMoves(s, 'toad').map((m) => m.name).sort()).toEqual(['Compound Interest', 'Repossession']);
    for (const t of Object.values(TRICKS)) { expect(t.hint.length).toBeLessThan(90); expect(t.hint).not.toMatch(/—/); }
  });
  it('Shortcut digs him out of the ground by itself, and is left alone while he is not in it', () => {
    const s = meet('watchman', 20, 'hole'), f = s.party[0], e = s.enemy!; e.next = e.next.map(() => 1e9); expect(run(s, 5).some((x) => x.t === 'cast' && x.id === 'hole')).toBe(false);
    f.buried = TRICK.sized.out; const ev = run(s, 1.5); expect(ev.some((x) => x.t === 'cast' && x.id === 'hole')).toBe(true); expect(f.buried).toBeUndefined(); expect(told(ev, 'dugOut').length).toBe(1); expect(run(s, 2).some((x) => x.t === 'swing')).toBe(true);
  });
  it('a Miracle cheats the tenth bell once: ten candles are lit again as he gets up, and the next tenth is the end of him, rested or not', () => {
    const s = meet('watchman', 30, 'miracle'), f = s.party[0]; s.enemy!.next = s.enemy!.next.map(() => 1e9); const first = run(s, TRICK.bells.every * 10 + 0.5);
    expect(told(first, 'tenth').length).toBe(1); expect(first.filter((x) => x.t === 'risen').length).toBe(1); expect(s.mode).toBe('fight'); expect(s.enemy!.candles).toBe(0);
    const again: State = JSON.parse(JSON.stringify(s)), up = run(again, 1.5); expect((told(up, 'relit')[0] as Extract<Event, { t: 'trick' }>).n).toBe(10); expect(again.enemy!.candles).toBe(10);
    run(s, 1.5); f.cds.miracle = 0; const second = run(s, TRICK.bells.every * 10 + 1); expect(told(second, 'tenth').length).toBe(1); expect(second.some((x) => x.t === 'risen')).toBe(false); expect(second.some((x) => x.t === 'down')).toBe(true);
  });
  it('a Miracle spent on a blow is no help with the bell, and one spent on the bell still rests', () => {
    const s = meet('watchman', 30, 'miracle'), f = s.party[0]; s.enemy!.next = s.enemy!.next.map(() => 1e9); f.hp = 0; expect(run(s, 1.5).some((x) => x.t === 'risen')).toBe(true); expect(s.enemy!.cheated).toBeUndefined();
    const ev = run(s, TRICK.bells.every * 10 + 1); expect(ev.some((x) => x.t === 'risen')).toBe(false); expect(ev.some((x) => x.t === 'down')).toBe(true);
  });
  it('the brief on a boss says what it does at the depth he would meet it', () => {
    const s = newGame(1); Object.assign(s, { place: 'pit', mile: 15 }); const was = doesNow(s, 'toad'); expect(was.join()).not.toContain('Repossession');
    s.mile = 30; const now = doesNow(s, 'toad'); expect(now.join()).toContain('Repossession'); expect(now.join()).toContain('Compound Interest'); expect(now.join()).not.toContain('enormous slap');
    expect(doesNow(s, 'moth').join()).not.toContain('Thick Bark');
  });
  it('a skill the boss has is his again as soon as the fight is over', () => {
    const s = meet('toad', 20, 'bonk'); s.party[0].taken = { slot: 0, left: 9, next: 9 }; expect(slotOpen(s, 0)).toBe(false); s.mode = 'down'; expect(slotOpen(s, 0)).toBe(true);
  });
  it('a fight saved before the tricks were written carries on', () => {
    for (const [b, mile] of [['watchman', 30], ['ferryman', 20], ['toad', 30], ['moth', 30]] as const) {
      const s = meet(b, mile, 'bonk', 'kindle'), e = s.enemy!; e.next = e.next.slice(0, FOES[b].casts.filter((c) => !c.from).length); for (const k of ['candles', 'toll', 'bark', 'debt', 'barkLit', 'wasSlow'] as const) delete e[k];
      const back: State = JSON.parse(JSON.stringify(s)); run(back, 40); const again: State = JSON.parse(JSON.stringify(back)); run(again, 40);
      expect(Number.isFinite(again.party[0].hp)).toBe(true); expect(again.party[0].hp).toBeGreaterThan(0); if (again.enemy) expect(Number.isFinite(again.enemy.hp)).toBe(true);
    }
  });
  it('time away meets the same tricks', () => {
    const s = meet('watchman', 30), e = s.enemy!; e.next = e.next.map(() => 1e9); catchUp(s, TRICK.bells.every * 3 + 0.5); expect(s.enemy === e ? e.candles : 7).toBe(7);
  });
});
