import { describe, expect, it } from 'vitest';
import { WEAPONS, WEAPON_IDS } from '../src/sim/data';
import { type Event, type State, crafted, fit, hasKept, metFind, nextKept, setDone, learn, unlearn, lineOf, canUnlearn, maxHp, rackOf, isBroken, makeEnemy, canGet, giftIn, canMake, challenge, goTo, help, jobOf, newGame, nextUp, paceOf, priceOf, ripe, rule, setJob, settle, spare, spotOpen, step, jobSteps, treeOpen, uproot, want } from '../src/sim/engine';
import { ITEMS, firstKit } from '../src/sim/hoard';
import { ALTERS, ALTER_IDS, GRIP_IDS, MENDS, FINDS, FIND_IDS, KEEPS, ROOTS, SETS, SPOTS, SPOT_IDS, SUPPERS, SUPPER_IDS, altersFor, type Knot, type KnotId, knotOf } from '../src/sim/work';

const at = (o: Partial<State> = {}) => { const s = newGame(5); s.level = 6; return Object.assign(s, o); };
const run = (s: State, ticks: number, each?: () => void) => { const ev: Event[] = []; for (let i = 0; i < ticks; i++) { each?.(); ev.push(...step(s)); } return ev; };
const until = (s: State, stop: () => boolean, max = 60000) => { let n = 0; const ev: Event[] = []; while (!stop() && n++ < max) ev.push(...step(s)); expect(n).toBeLessThan(max); return ev; };
const grown = (job: 'forage' | 'dig' | 'cook' | 'tinker', to: string, o: Partial<State> = {}) => { const s = at({ worked: { [job]: 23000 }, ...o }); expect(grow(s, to)).toBe(true); return s; };
const wayTo = (id: KnotId): Knot[] => { const k = knotOf(id)!.knot; return [...(k.needs ? wayTo(k.needs) : []), k]; };
/** Take steps towards a knot for as long as there are marks. True if he got there. */
const grow = (s: State, id: KnotId) => { const { job, knot } = knotOf(id)!; while (learn(s, job, 'trunk')); while (!rule(s, id) && learn(s, job, knot.side)); return rule(s, id); };

describe('places and rare finds', () => {
  it('new places open when the boss next door has fallen', () => {
    const s = at(); expect(SPOT_IDS.filter((k) => spotOpen(s, k))).toEqual(['quay', 'seam', 'den', 'bell']); expect(goTo(s, 'row')).toBe(false);
    s.beaten = { watchman: 1 }; expect(goTo(s, 'row')).toBe(true); expect(jobOf(s)).toBe('dig');
  });
  it('a rare find is never luck: one to every twelve hauls, each place counted by itself', () => {
    const s = at({ beaten: { watchman: 1 } }); goTo(s, 'seam'); let ev = until(s, () => s.worked?.dig === 11); expect(ev.some((e) => e.t === 'rare')).toBe(false);
    goTo(s, 'row'); until(s, () => s.worked?.dig === 22); expect(s.finds).toBeUndefined(); goTo(s, 'seam'); ev = until(s, () => s.worked?.dig === 23); expect(ev.filter((e) => e.t === 'rare')).toEqual([{ t: 'rare', id: 'penny' }]);
  });
  it('every find has a use, and somewhere it comes from', () => { for (const id of FIND_IDS) { expect(SUPPER_IDS.some((k) => SUPPERS[k].needs.includes(id)) || ALTER_IDS.some((k) => ALTERS[k].find === id)).toBe(true); expect(SPOTS[FINDS[id].from].find).toBe(id); } });
  it('each place has a collection that turns up at known hauls, and finishing it pays there', () => {
    expect(new Set(Object.values(SETS).flat()).size).toBe(Object.keys(KEEPS).length);
    const s = at(); goTo(s, 'quay'); expect(nextKept(s, 'quay')).toBe(10); const ev = until(s, () => (s.hauled?.quay ?? 0) >= 12); expect(ev.filter((e) => e.t === 'kept')).toEqual([{ t: 'kept', id: 'boot', from: 'quay', last: false }]);
    expect(hasKept(s, 'quay', 0)).toBe(true); expect(metFind(s, 'eel')).toBe(true); expect(nextKept(s, 'quay')).toBe(38); s.hauled!.quay = 149; expect(setDone(s, 'quay')).toBe(false);
    const last = until(s, () => setDone(s, 'quay')); expect(last.some((e) => e.t === 'kept' && e.last)).toBe(true); const had = s.grub!; until(s, () => s.hauled!.quay === 151); expect(s.grub).toBe(had + 2);
  });
  it('lending a hand pays only as the work comes good, once a haul', () => {
    const s = at(); goTo(s, 'quay'); expect(help(s)).toBe(false); until(s, () => ripe(s)); expect(help(s)).toBe(true); expect(help(s)).toBe(false);
    const ev = until(s, () => !!s.grub); expect(s.grub).toBe(2); expect(ev.some((e) => e.t === 'haul' && e.helped)).toBe(true); expect(s.helped).toBeUndefined();
  });
});

describe('suppers and alterations', () => {
  it('asking for something he cannot make sends him for it, says when he has enough, and brings him back to the fight', () => {
    const s = at({ bossReady: true, mile: 5, beatenBy: 'watchman' }); s.party[0].slots[2] = { skill: 'guard', rule: 'counter' }; const n = nextUp(s)!; expect(n.make).toEqual({ what: 'supper', id: 'eel' });
    expect(want(s, n.make!)).toBe('gathering'); expect(jobOf(s)).toBe('forage'); expect(nextUp(s)).toBeNull();
    until(s, () => !!nextUp(s)); expect(canMake(s, n.make!)).toBe(true); expect(want(s, nextUp(s)!.make!)).toBe('making'); expect(jobOf(s)).toBe('cook');
    const ev = until(s, () => jobOf(s) === 'fight'); expect(ev.some((e) => e.t === 'made')).toBe(true); expect(s.suppers).toEqual([{ id: 'eel', bosses: 1 }]); expect(s.goal).toBeUndefined();
    expect(nextUp(s)).toBeNull(); expect(challenge(s)).toBe(true); until(s, () => s.mode === 'fight'); s.party[0].hp = 1; until(s, () => s.mode === 'down'); expect(s.suppers![0].bosses).toBe(1);
    until(s, () => s.mode === 'fight'); s.enemy!.hp = 1; until(s, () => s.mode !== 'fight'); expect(s.suppers![0].bosses).toBe(1); until(s, () => s.mode === 'walk'); expect(challenge(s)).toBe(true); until(s, () => s.mode === 'fight'); s.enemy!.hp = 1; until(s, () => s.mode !== 'fight'); expect(s.bossesBeaten).toBe(1); expect(s.suppers).toBeUndefined();
  });
  it('a new thing on the bench gives back what the last one took', () => {
    const s = at({ grub: 20, finds: { eel: 1, cap: 1 }, scrap: 40 }); want(s, { what: 'supper', id: 'eel' }); expect(s.grub).toBe(10); run(s, 60); want(s, { what: 'supper', id: 'cap' });
    expect(s.finds).toEqual({ eel: 1, cap: 0 }); expect(s.grub).toBe(10);
  });
  it('a dish of two things sends him for each in turn', () => {
    const s = at({ grub: 40, beaten: { toad: 1 } }); expect(want(s, { what: 'supper', id: 'omelette' })).toBe('gathering'); expect(s.at!.forage).toBe('quay'); until(s, () => !!s.finds?.eel);
    expect(want(s, s.goal!)).toBe('gathering'); expect(s.at!.forage).toBe('loft'); until(s, () => !!nextUp(s)); expect(want(s, s.goal!)).toBe('making'); until(s, () => jobOf(s) === 'fight'); expect(s.finds).toEqual({ eel: 0, egg: 0 }); expect(s.cooked).toEqual({ omelette: 1 });
    expect(want(at(), { what: 'supper', id: 'omelette' })).toBeNull();
  });
  it('a weapon comes home broken: he can hold it, and it is nothing special until he has mended it', () => {
    const s = at({ worked: { dig: 44 }, since: { seam: 11 } }); setJob(s, 'dig'); until(s, () => s.things.includes('pick')); expect(isBroken(s, 'pick')).toBe(true); expect(isBroken(s, 'cleaver')).toBe(false);
    const t = at({ things: ['cleaver', 'spade'], broken: ['spade'], beaten: { watchman: 1 }, kit: { ...firstKit(), hand: 'spade' }, scrap: 15, finds: { nail: 1 } }); expect(giftIn(t, 'hand')).toBeNull(); setJob(t, 'fight'); expect(nextUp(t)?.make).toEqual({ what: 'mend', id: 'spade' });
    expect(want(t, { what: 'mend', id: 'spade' })).toBe('making'); const ev = until(t, () => jobOf(t) === 'fight'); expect(ev.some((e) => e.t === 'made')).toBe(true); expect(isBroken(t, 'spade')).toBe(false); expect(giftIn(t, 'hand')).toBe('spade'); expect(t.scrap).toBe(0); expect(t.finds!.nail).toBe(0);
    expect(want(t, { what: 'mend', id: 'spade' })).toBeNull(); expect(nextUp(t)).toBeNull();
  });
  it('every weapon he can find can be mended with what is open to him by then', () => {
    const past: string[] = []; for (const w of WEAPON_IDS) { const { foe, id } = WEAPONS[w]; if (foe) past.push(foe); if (id === 'cleaver') continue; expect(MENDS[w], w).toBeDefined(); expect(canGet(at({ things: ['cleaver', w], broken: [w], beaten: foe ? { [foe]: 1, ...(foe === 'watchman' ? {} : { watchman: 1 }) } : {} }), { what: 'mend', id: w }), w).toBe(true); }
  });
  it('short of only scrap, he goes and digs for it', () => { const s = at({ things: ['cleaver', 'pick'], broken: ['pick'], finds: { penny: 1 } }); expect(want(s, { what: 'mend', id: 'pick' })).toBe('gathering'); expect(jobOf(s)).toBe('dig'); until(s, () => !!nextUp(s)); expect(nextUp(s)!.say).toBe('Enough to mend it'); });
  it('a broken weapon has no effect of its own in a fight', () => {
    const bleeds = (o: Partial<State>) => { const s = at(o); until(s, () => s.mode === 'fight'); Object.assign(s.enemy!, { hp: 1e9, maxHp: 1e9 }); const f = s.party[0]; f.slots = [null, null, null, null]; f.hp = 1e9; return run(s, 80).some((e) => e.t === 'bleed'); };
    expect(bleeds({ broken: ['cleaver'] })).toBe(false); expect(bleeds({})).toBe(true);
  });
  it('an upgrade belongs to a rack: it works on every weapon of that sort, and on no other', () => {
    for (const g of GRIP_IDS) { const n = altersFor(g).length; expect(n).toBeGreaterThanOrEqual(6); expect(n).toBeLessThanOrEqual(8); }
    const s = at({ scrap: 40, finds: { flint: 3 }, things: ['cleaver', 'club'] }); expect(want(s, { what: 'alter', id: 'spark' })).toBeNull(); expect(want(s, { what: 'alter', id: 'hotiron' })).toBe('making'); expect(jobOf(s)).toBe('tinker'); until(s, () => jobOf(s) === 'fight');
    expect(rackOf(s, 'one')).toEqual(['hotiron']); expect(want(s, { what: 'alter', id: 'hotiron' })).toBeNull(); expect(priceOf(s, { what: 'alter', id: 'nails' }).scrap).toBe(60);
    s.things = [...s.things, 'spade'] as never; ([] as string[]).push('spade'); const rest = (hand: 'cleaver' | 'club' | 'spade') => { const c = structuredClone(s); c.kit.hand = hand; until(c, () => c.mode === 'fight'); Object.assign(c.enemy!, { hp: 1e9, maxHp: 1e9, burn: 60, burnPower: 1 }); const f = c.party[0]; f.slots = [null, null, null, null]; f.cds = { bonk: 60 }; f.hp = 1e9; run(c, 100); return f.cds.bonk!; };
    expect(rest('spade') - rest('cleaver')).toBeGreaterThan(3); expect(rest('club')).toBeCloseTo(rest('cleaver'));
  });
  it('a rack holds two, the oldest makes room, and changing over is free', () => {
    const s = at({ crafted: ['hotiron', 'butcher', 'nails'], racks: { one: ['hotiron', 'butcher'] }, scrap: 5 }); expect(fit(s, 'nails')).toBe(true); expect(rackOf(s, 'one')).toEqual(['butcher', 'nails']); expect(crafted(s, 'hotiron')).toBe(true); expect(s.scrap).toBe(5); expect(fit(s, 'butcher')).toBe(true); expect(rackOf(s, 'one')).toEqual(['nails']); expect(fit(s, 'spark')).toBe(false);
  });
  it('every upgrade does something in a fight', () => {
    const play = (id: (typeof ALTER_IDS)[number], on: boolean) => { const g = ALTERS[id].grip, w = g === 'two' ? 'spade' : 'cleaver', s = at({ level: 40, things: [w], kit: { ...firstKit(), hand: w }, crafted: [id], racks: on ? { [g]: [id] } : {} }); s.mile = 12; s.party[0].slots = [{ skill: 'kindle', rule: 'ready' }, { skill: 'guard', rule: 'counter' }, { skill: 'frost', rule: 'ready' }, null]; s.learnt = ['frost'] as never; s.enemy = null;
      until(s, () => s.mode === 'fight'); s.enemy = makeEnemy('watchman', 12); Object.assign(s.enemy, { hp: 1e7, maxHp: 1e7 }); let sum = 0; for (let i = 0; i < 1200; i++) { s.party[0].hp = Math.round(maxHp(s) * 0.4); if (i % 90 === 40) s.enemy!.stagger = 2; if (i % 70 === 10) s.enemy!.slow = 3; step(s); sum += s.party[0].hp; } return JSON.stringify([s.enemy, s.party[0].cds, sum]); };
    // nothing in the game goes on his fists yet, so the cleaver stands in
    const was = ITEMS.cleaver.grip; try { for (const id of ALTER_IDS) { ITEMS.cleaver.grip = ALTERS[id].grip === 'fist' ? 'fist' : 'one'; expect(play(id, true) === play(id, false), id).toBe(false); } } finally { ITEMS.cleaver.grip = was; }
  });
});

describe('roots', () => {
  it('every step down is tidy: one trunk, two sides, ten marks to the bottom of either', () => {
    for (const { knots } of Object.values(ROOTS)) { const ends = knots.filter((k) => k.price); expect(ends.length).toBe(2); for (const k of ends) expect(wayTo(k.id).reduce((n, x) => n + x.steps.length, 0)).toBe(10); expect(new Set(knots.map((k) => k.id)).size).toBe(7); }
  });
  it('one mark buys the next step of a line, the trunk comes first, and the last step can be handed back', () => {
    const s = at({ worked: { dig: 220 } }); expect(spare(s, 'dig')).toBe(4); expect(learn(s, 'dig', 'idle')).toBe(false); for (let i = 0; i < 3; i++) expect(learn(s, 'dig', 'trunk')).toBe(true); expect(learn(s, 'dig', 'trunk')).toBe(false); expect(rule(s, 'elbow')).toBe(true);
    expect(learn(s, 'dig', 'idle')).toBe(true); expect(jobSteps(s, 'gravel')).toBe(1); expect(spare(s, 'dig')).toBe(0); expect(learn(s, 'dig', 'idle')).toBe(false); expect(canUnlearn(s, 'dig', 'trunk')).toBe(false); expect(unlearn(s, 'dig', 'idle')).toBe(true); expect(spare(s, 'dig')).toBe(1); expect(unlearn(s, 'dig', 'trunk')).toBe(true); expect(rule(s, 'elbow')).toBe(false); expect(learn(s, 'dig', 'hand')).toBe(false);
    expect(uproot(s, 'dig')).toBe(true); expect(spare(s, 'dig')).toBe(4); for (const j of ['forage', 'dig', 'cook', 'tinker'] as const) expect([lineOf(j, 'trunk').length, lineOf(j, 'hand').length, lineOf(j, 'idle').length]).toEqual([3, 7, 7]);
  });
  it('never lets him have both bottoms', () => { const s = grown('forage', 'small'); expect(rule(s, 'small')).toBe(true); expect(spare(s, 'forage')).toBe(0); grow(s, 'nights'); expect(rule(s, 'nights')).toBe(false); expect(knotOf('nights')!.job).toBe('forage'); });
  it('nothing a job teaches makes him stronger by itself', () => {
    const go = (s: State) => { until(s, () => s.mode === 'fight'); run(s, 80); return [s.enemy, s.party[0]]; }, knots = Object.fromEntries(Object.values(ROOTS).flatMap((r) => r.knots.map((k) => [k.id, k.steps.length])));
    delete knots.string; expect(go(at({ jobKnots: knots }))).toEqual(go(at()));
  });
  it('gathering: small ones, night lines and a hot streak', () => {
    const a = grown('forage', 'small'); goTo(a, 'quay'); until(a, () => (a.finds?.eel ?? 0) >= 2); expect(a.grub ?? 0).toBe(0);
    const b = grown('forage', 'nights'); b.at = { forage: 'quay' }; run(b, 605); expect(b.hauled!.quay).toBeGreaterThanOrEqual(1); expect(b.grub).toBeGreaterThanOrEqual(1);
    const c = grown('forage', 'streak'); goTo(c, 'quay'); const slow = paceOf(c, 'forage'); run(c, 600, () => help(c)); expect(c.row).toBeGreaterThan(5); expect(paceOf(c, 'forage')).toBeCloseTo(slow * 0.75);
  });
  it('digging: props, and settling in', () => {
    const b = grown('dig', 'props'); goTo(b, 'seam'); const ev = until(b, () => !!b.under); expect(ev.some((e) => e.t === 'roof')).toBe(true); const had = b.scrap; run(b, 150); expect(b.scrap).toBe(had); until(b, () => !b.under);
    const d = grown('dig', 'deeper'); goTo(d, 'seam'); until(d, () => !!d.finds?.penny); expect(d.finds!.penny).toBe(2); goTo(d, 'seam'); expect(d.stay).toBeGreaterThan(0); setJob(d, 'fight'); expect(d.stay).toBeUndefined();
  });
  it('cooking: the same again, by himself', () => {
    const boss = (s: State, wins: boolean) => { Object.assign(s, { mile: 5, bossReady: true }); expect(challenge(s)).toBe(true); until(s, () => s.mode === 'fight'); if (wins) s.enemy!.hp = 1; else s.party[0].hp = 0.01; until(s, () => s.mode !== 'fight'); };
    const c = grown('cook', 'same', { grub: 30, finds: { eel: 1 }, suppers: [{ id: 'eel', bosses: 1 }] }); boss(c, true); expect(c.suppers).toEqual([{ id: 'eel', bosses: 1 }]); expect(c.grub).toBe(24); expect(c.finds!.eel).toBe(1); expect(jobOf(c)).toBe('fight');
    const h = grown('cook', 'hot', { grub: 30, finds: { eel: 1, cap: 1 } }); for (const id of ['eel', 'cap'] as const) { want(h, { what: 'supper', id }); until(h, () => jobOf(h) === 'fight'); } expect(h.suppers).toEqual([{ id: 'eel', bosses: 1 }, { id: 'cap', bosses: 1 }]); expect(h.grub).toBe(24); boss(h, false); expect(h.suppers).toBeUndefined();
  });
  it('has nothing to teach until he has done a fair bit of it', () => {
    const s = at({ worked: { dig: 99 } }); expect(treeOpen(s, 'dig')).toBe(false); s.worked!.dig = 100; expect(treeOpen(s, 'dig')).toBe(true); const old = at({ worked: { dig: 20 }, jobKnots: { elbow: 1 } }); expect(treeOpen(old, 'dig')).toBe(true);
  });
  it('tinkering: room for a third, and it goes when the marks do', () => {
    const d = grown('tinker', 'two', { scrap: 1e4, finds: { flint: 9, penny: 9, nail: 9 } }); for (const id of ['hotiron', 'butcher', 'nails'] as const) { want(d, { what: 'alter', id }); until(d, () => jobOf(d) === 'fight'); } expect(rackOf(d, 'one')).toEqual(['hotiron', 'butcher', 'nails']); uproot(d, 'tinker'); expect(rackOf(d, 'one')).toEqual(['butcher', 'nails']);
    const e = grown('tinker', 'start', { broken: ['spade'] }); expect(priceOf(e, { what: 'mend', id: 'spade' }).scrap).toBe(0);
  });
});

it('an older save comes over with its scrap in the new measure and nobody at an empty bench', () => {
  const s = at({ scrap: 90000, job: 'tinker', blows: { blade: 4 } } as never); settle(s); expect(s.scrap).toBe(120); expect(jobOf(s)).toBe('fight'); expect(setJob(s, 'tinker')).toBe(false); expect(paceOf(s, 'dig')).toBe(4); expect(WEAPON_IDS.length).toBe(7);
});

it('a save from the first jobs trial comes over: its marks come back, and nothing it names has to still exist', () => {
  const s = at({ worked: { forage: 300, tinker: 60 }, grub: 3, job: 'tinker', jobKnots: { patience: 3, lunch: 1 }, jobAim: { forage: 'bait' }, altered: { cleaver: ['nail'] }, fitted: 1, goal: { what: 'alter', id: 'flint', weapon: 'cleaver' }, making: { what: 'supper', id: 'eel', done: 2, tapped: 0, paid: { grub: 10, scrap: 0, finds: 1, blows: 12 } } } as never);
  settle(s); expect(jobOf(s)).toBe('fight'); expect(s.grub).toBe(13); expect(rackOf(s, 'one')).toEqual([]); expect(s.goal).toBeUndefined(); expect('jobAim' in s).toBe(false); for (const j of ['forage', 'dig', 'cook', 'tinker'] as const) expect(spare(s, j)).toBeGreaterThanOrEqual(0); expect(s.jobKnots).toEqual({ patience: 3 });
});

it('upgrades from when each belonged to one weapon go onto the racks, two at most, and weapons he had are not broken', () => {
  const s = at({ things: ['cleaver', 'spade', 'hook', 'sock'], crafted: ['hotiron', 'deep', 'barb', 'spark', 'loaded'], altered: { cleaver: ['hotiron'], spade: ['deep'], hook: ['barb'], pick: ['spark'], sock: ['loaded'] } } as never);
  settle(s); expect(s.racks).toEqual({ one: ['hotiron'], two: ['deep', 'barb'] }); expect(s.crafted).toEqual(['hotiron', 'deep', 'barb', 'spark']); expect(isBroken(s, 'spade')).toBe(false); expect('altered' in s).toBe(false);
});

it('a supper from when they lasted so many fights now lasts until the next boss', () => { const s = at({ suppers: [{ id: 'eel', left: 31 }] } as never); settle(s); expect(s.suppers).toEqual([{ id: 'eel', bosses: 1 }]); });
