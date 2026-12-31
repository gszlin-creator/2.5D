import { describe, expect, it } from 'vitest';
import { WEAPON_IDS } from '../src/sim/data';
import { type Event, type State, crafted, fit, hasKept, metFind, nextKept, setDone, jobAimAt, alteredOf, canMake, challenge, goTo, help, jobOf, newGame, nextUp, paceOf, priceOf, ripe, rule, setJob, settle, spare, spotOpen, step, jobSteps, uproot, want } from '../src/sim/engine';
import { ALTERS, ALTER_IDS, FINDS, FIND_IDS, KEEPS, ROOTS, SETS, SPOTS, SPOT_IDS, SUPPERS, SUPPER_IDS, altersFor, knotOf, wayTo } from '../src/sim/work';

const at = (o: Partial<State> = {}) => { const s = newGame(5); s.level = 6; return Object.assign(s, o); };
const run = (s: State, ticks: number, each?: () => void) => { const ev: Event[] = []; for (let i = 0; i < ticks; i++) { each?.(); ev.push(...step(s)); } return ev; };
const until = (s: State, stop: () => boolean, max = 60000) => { let n = 0; const ev: Event[] = []; while (!stop() && n++ < max) ev.push(...step(s)); expect(n).toBeLessThan(max); return ev; };
const grown = (job: 'forage' | 'dig' | 'cook' | 'tinker', to: string, o: Partial<State> = {}) => { const s = at({ worked: { [job]: 23000 }, ...o }); expect(jobAimAt(s, to)).toBe(true); return s; };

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
    const s = at({ bossReady: true, mile: 5, beatenBy: 'watchman' }), n = nextUp(s)!; expect(n.make).toEqual({ what: 'supper', id: 'eel' });
    expect(want(s, n.make)).toBe('gathering'); expect(jobOf(s)).toBe('forage'); expect(nextUp(s)).toBeNull();
    until(s, () => !!nextUp(s)); expect(canMake(s, n.make)).toBe(true); expect(want(s, nextUp(s)!.make)).toBe('making'); expect(jobOf(s)).toBe('cook');
    const ev = until(s, () => jobOf(s) === 'fight'); expect(ev.some((e) => e.t === 'made')).toBe(true); expect(s.suppers).toEqual([{ id: 'eel', left: 40 }]); expect(s.goal).toBeUndefined();
    expect(nextUp(s)).toBeNull(); expect(challenge(s)).toBe(true); until(s, () => s.mode === 'fight'); run(s, 20); expect(s.party[0].energy).toBeGreaterThan(14); until(s, () => s.mode !== 'fight'); expect(s.suppers![0].left).toBe(39);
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
  it('every weapon has two upgrades of its own, and they work on no other', () => {
    for (const w of WEAPON_IDS) { const two = altersFor(w); expect(two.length).toBe(2); expect(ALTERS[two[0]].find).not.toBe(ALTERS[two[1]].find); }
    const s = at({ scrap: 40, finds: { flint: 3 }, owned: ['cleaver', 'spade'] }); expect(want(s, { what: 'alter', id: 'spark' })).toBeNull(); expect(want(s, { what: 'alter', id: 'hotiron' })).toBe('making'); expect(jobOf(s)).toBe('tinker'); until(s, () => jobOf(s) === 'fight');
    expect(alteredOf(s, 'cleaver')).toEqual(['hotiron']); expect(want(s, { what: 'alter', id: 'hotiron' })).toBeNull(); expect(priceOf(s, { what: 'alter', id: 'dirt' }).scrap).toBe(60);
    const rest = (hand: 'cleaver' | 'spade') => { const c = structuredClone(s); c.hand = hand; until(c, () => c.mode === 'fight'); Object.assign(c.enemy!, { hp: 1e9, maxHp: 1e9, burn: 60, burnPower: 1 }); const f = c.party[0]; f.slots = [null, null, null, null]; f.cds = { bonk: 60 }; f.hp = 1e9; run(c, 100); return f.cds.bonk!; };
    expect(rest('spade') - rest('cleaver')).toBeGreaterThan(3);
  });
  it('one is fitted at a time, both are his, and changing over is free', () => {
    const s = at({ crafted: ['hotiron', 'butcher'], altered: { cleaver: ['hotiron'] }, scrap: 5 }); expect(fit(s, 'butcher')).toBe(true); expect(alteredOf(s, 'cleaver')).toEqual(['butcher']); expect(crafted(s, 'hotiron')).toBe(true); expect(s.scrap).toBe(5); expect(fit(s, 'spark')).toBe(false);
  });
  it('every upgrade does something in a fight', () => {
    const play = (id: (typeof ALTER_IDS)[number], on: boolean) => { const w = ALTERS[id].weapon, s = at({ level: 40, owned: [w], hand: w, crafted: [id], altered: on ? { [w]: [id] } : {} }); s.mile = 12; s.party[0].slots = [{ skill: 'kindle', rule: 'ready' }, { skill: 'guard', rule: 'ready' }, { skill: w === 'sock' ? 'change' : 'frost', rule: 'ready' }, null]; s.learnt = ['frost'] as never; s.enemy = null;
      until(s, () => s.mode === 'fight'); Object.assign(s.enemy!, { hp: 1e7, maxHp: 1e7 }); let sum = 0; for (let i = 0; i < 1200; i++) { s.party[0].hp = 500; if (i % 90 === 40) s.enemy!.stagger = 2; if (i % 70 === 10) s.enemy!.slow = 3; step(s); sum += s.party[0].hp; } return JSON.stringify([s.enemy, s.party[0].cds, sum]); };
    for (const id of ALTER_IDS) expect(play(id, true) === play(id, false), id).toBe(false);
  });
});

describe('roots', () => {
  it('every step down is tidy: one trunk, two sides, ten marks to the bottom of either', () => {
    for (const { knots } of Object.values(ROOTS)) { const ends = knots.filter((k) => k.price); expect(ends.length).toBe(2); for (const k of ends) expect(wayTo(k.id).reduce((n, x) => n + x.steps.length, 0)).toBe(10); expect(new Set(knots.map((k) => k.id)).size).toBe(7); }
  });
  it('grows towards what was asked for, now and with every later mark', () => {
    const s = at({ worked: { dig: 100 } }); expect(spare(s, 'dig')).toBe(3); expect(jobAimAt(s, 'deeper')).toBe(true); expect(rule(s, 'elbow')).toBe(true); expect(spare(s, 'dig')).toBe(0); expect(rule(s, 'deeper')).toBe(false);
    s.worked = { dig: 219 }; goTo(s, 'seam'); until(s, () => s.worked!.dig === 220); expect(jobSteps(s, 'gravel')).toBe(1); expect(uproot(s, 'dig')).toBe(true); expect(spare(s, 'dig')).toBe(4); expect(jobSteps(s, 'elbow')).toBe(0);
  });
  it('never lets him have both bottoms', () => { const s = grown('forage', 'small'); expect(rule(s, 'small')).toBe(true); expect(spare(s, 'forage')).toBe(0); jobAimAt(s, 'nights'); expect(rule(s, 'nights')).toBe(false); expect(knotOf('nights')!.job).toBe('forage'); });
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
    const c = grown('cook', 'same', { grub: 30, suppers: [{ id: 'eel', left: 1 }] }); until(c, () => c.suppers?.[0].left === 40, 4000); expect(c.grub).toBe(24); expect(c.finds!.eel).toBe(0); expect(jobOf(c)).toBe('fight');
    const h = grown('cook', 'hot', { grub: 30, finds: { eel: 1, cap: 1 } }); for (const id of ['eel', 'cap'] as const) { want(h, { what: 'supper', id }); until(h, () => jobOf(h) === 'fight'); } expect(h.suppers).toEqual([{ id: 'eel', left: 30 }, { id: 'cap', left: 30 }]);
  });
  it('tinkering: room for two, and it goes when the marks do', () => {
    const d = grown('tinker', 'two', { scrap: 1e4, finds: { flint: 9, penny: 9 } }); for (const id of ['hotiron', 'butcher'] as const) { want(d, { what: 'alter', id }); until(d, () => jobOf(d) === 'fight'); } expect(alteredOf(d, 'cleaver')).toEqual(['hotiron', 'butcher']); uproot(d, 'tinker'); expect(alteredOf(d, 'cleaver')).toEqual(['butcher']);
    const e = grown('tinker', 'start'); expect(priceOf(e, { what: 'alter', id: 'hotiron' }).scrap).toBe(0);
  });
});

it('an older save comes over with its scrap in the new measure and nobody at an empty bench', () => {
  const s = at({ scrap: 90000, job: 'tinker', blows: { blade: 4 } }); settle(s); expect(s.scrap).toBe(120); expect(jobOf(s)).toBe('fight'); expect(setJob(s, 'tinker')).toBe(false); expect(paceOf(s, 'dig')).toBe(4); expect(WEAPON_IDS.length).toBe(7);
});

it('a save from the first jobs trial comes over: its marks come back, and nothing it names has to still exist', () => {
  const s = at({ worked: { forage: 300, tinker: 60 }, grub: 3, job: 'tinker', jobKnots: { patience: 3, lunch: 1 }, jobAim: { forage: 'bait' }, altered: { cleaver: ['nail'] }, fitted: 1, goal: { what: 'alter', id: 'flint', weapon: 'cleaver' }, making: { what: 'supper', id: 'eel', done: 2, tapped: 0, paid: { grub: 10, scrap: 0, finds: 1, blows: 12 } } } as never);
  settle(s); expect(jobOf(s)).toBe('fight'); expect(s.grub).toBe(13); expect(alteredOf(s, 'cleaver')).toEqual([]); expect(s.goal).toBeUndefined(); expect(s.jobAim).toEqual({}); for (const j of ['forage', 'dig', 'cook', 'tinker'] as const) expect(spare(s, j)).toBeGreaterThanOrEqual(0); expect(s.jobKnots).toEqual({ patience: 3 });
});
