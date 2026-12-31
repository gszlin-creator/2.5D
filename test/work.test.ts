import { describe, expect, it } from 'vitest';
import { WEAPON_IDS } from '../src/sim/data';
import { type Event, type State, jobAimAt, alteredOf, canMake, challenge, goTo, help, jobOf, newGame, nextMake, paceOf, priceOf, ripe, rule, setJob, settle, spare, spotOpen, step, jobSteps, uproot, want } from '../src/sim/engine';
import { ALTERS, FINDS, FIND_IDS, ROOTS, SPOTS, SPOT_IDS, SUPPERS, knotOf, wayTo } from '../src/sim/work';

const at = (o: Partial<State> = {}) => { const s = newGame(5); s.level = 6; return Object.assign(s, o); };
const run = (s: State, ticks: number, each?: () => void) => { const ev: Event[] = []; for (let i = 0; i < ticks; i++) { each?.(); ev.push(...step(s)); } return ev; };
const until = (s: State, stop: () => boolean, max = 60000) => { let n = 0; const ev: Event[] = []; while (!stop() && n++ < max) ev.push(...step(s)); expect(n).toBeLessThan(max); return ev; };
const grown = (job: 'forage' | 'dig' | 'tinker', to: string, o: Partial<State> = {}) => { const s = at({ worked: { [job]: 23000 }, ...o }); expect(jobAimAt(s, to)).toBe(true); return s; };

describe('places and rare finds', () => {
  it('new places open when the boss next door has fallen', () => {
    const s = at(); expect(SPOT_IDS.filter((k) => spotOpen(s, k))).toEqual(['quay', 'seam', 'den', 'bell']); expect(goTo(s, 'row')).toBe(false);
    s.beaten = { watchman: 1 }; expect(goTo(s, 'row')).toBe(true); expect(jobOf(s)).toBe('dig');
  });
  it('a rare find is never luck: one to every twelve hauls, each place counted by itself', () => {
    const s = at({ beaten: { watchman: 1 } }); goTo(s, 'seam'); let ev = until(s, () => s.worked?.dig === 11); expect(ev.some((e) => e.t === 'rare')).toBe(false);
    goTo(s, 'row'); until(s, () => s.worked?.dig === 22); expect(s.finds).toBeUndefined(); goTo(s, 'seam'); ev = until(s, () => s.worked?.dig === 23); expect(ev.filter((e) => e.t === 'rare')).toEqual([{ t: 'rare', id: 'penny' }]);
  });
  it('every find has a use, and somewhere it comes from', () => { for (const id of FIND_IDS) { expect(SUPPERS[id] ?? ALTERS[id]).toBeTruthy(); expect(SPOTS[FINDS[id].from].find).toBe(id); } });
  it('lending a hand pays only as the work comes good, once a haul', () => {
    const s = at(); goTo(s, 'quay'); expect(help(s)).toBe(false); until(s, () => ripe(s)); expect(help(s)).toBe(true); expect(help(s)).toBe(false);
    const ev = until(s, () => !!s.grub); expect(s.grub).toBe(2); expect(ev.some((e) => e.t === 'haul' && e.helped)).toBe(true); expect(s.helped).toBeUndefined();
  });
});

describe('suppers and alterations', () => {
  it('asking for something he cannot make sends him for it, says when he has enough, and brings him back to the fight', () => {
    const s = at({ bossReady: true, mile: 5, beatenBy: 'watchman' }), n = nextMake(s)!; expect(n.make).toEqual({ what: 'supper', id: 'eel' });
    expect(want(s, n.make)).toBe('gathering'); expect(jobOf(s)).toBe('forage'); expect(nextMake(s)).toBeNull();
    until(s, () => !!nextMake(s)); expect(canMake(s, n.make)).toBe(true); expect(want(s, nextMake(s)!.make)).toBe('making'); expect(jobOf(s)).toBe('tinker');
    const ev = until(s, () => jobOf(s) === 'fight'); expect(ev.some((e) => e.t === 'made')).toBe(true); expect(s.suppers).toEqual([{ id: 'eel', left: 40 }]); expect(s.goal).toBeUndefined();
    expect(nextMake(s)).toBeNull(); expect(challenge(s)).toBe(true); until(s, () => s.mode === 'fight'); run(s, 20); expect(s.party[0].energy).toBeGreaterThan(14); until(s, () => s.mode !== 'fight'); expect(s.suppers![0].left).toBe(39);
  });
  it('a new thing on the bench gives back what the last one took', () => {
    const s = at({ grub: 20, finds: { eel: 1, cap: 1 }, scrap: 40 }); want(s, { what: 'supper', id: 'eel' }); expect(s.grub).toBe(10); run(s, 60); want(s, { what: 'supper', id: 'cap' });
    expect(s.finds).toEqual({ eel: 1, cap: 0 }); expect(s.grub).toBe(10);
  });
  it('an alteration needs its condition and works from the hand', () => {
    const s = at({ scrap: 40, finds: { nail: 3 } }); expect(want(s, { what: 'alter', id: 'nail', weapon: 'cleaver' })).toBe('making'); until(s, () => jobOf(s) === 'fight'); expect(alteredOf(s, 'cleaver')).toEqual(['nail']);
    expect(want(s, { what: 'alter', id: 'nail', weapon: 'cleaver' })).toBeNull(); until(s, () => s.mode === 'fight');
    s.enemy!.hp = s.enemy!.maxHp = 1e9; s.enemy!.slow = 3; s.party[0].slots = [null, null, null, null]; s.party[0].energy = 0; run(s, 40); expect(s.enemy!.slow).toBeGreaterThan(0.2);
    expect(priceOf(s, { what: 'alter', id: 'penny', weapon: 'cleaver' }).scrap).toBe(60);
  });
});

describe('roots', () => {
  it('every step down is tidy: one trunk, two sides, ten marks to the bottom of either', () => {
    for (const { knots } of Object.values(ROOTS)) { const ends = knots.filter((k) => k.price); expect(ends.length).toBe(2); for (const k of ends) expect(wayTo(k.id).reduce((n, x) => n + x.steps.length, 0)).toBe(10); expect(new Set(knots.map((k) => k.id)).size).toBe(7); }
  });
  it('grows towards what was asked for, now and with every later mark', () => {
    const s = at({ worked: { dig: 100 } }); expect(spare(s, 'dig')).toBe(3); expect(jobAimAt(s, 'digsin')).toBe(true); expect(rule(s, 'elbow')).toBe(true); expect(spare(s, 'dig')).toBe(0); expect(rule(s, 'digsin')).toBe(false);
    s.worked = { dig: 219 }; goTo(s, 'seam'); until(s, () => s.worked!.dig === 220); expect(jobSteps(s, 'gravel')).toBe(1); expect(uproot(s, 'dig')).toBe(true); expect(spare(s, 'dig')).toBe(4); expect(jobSteps(s, 'elbow')).toBe(0);
  });
  it('never lets him have both bottoms', () => { const s = grown('forage', 'small'); expect(rule(s, 'small')).toBe(true); expect(spare(s, 'forage')).toBe(0); jobAimAt(s, 'bait'); expect(rule(s, 'bait')).toBe(false); expect(knotOf('bait')!.job).toBe('forage'); });
  it('each bottom has its price', () => {
    const a = grown('forage', 'small'); goTo(a, 'quay'); until(a, () => (a.finds?.eel ?? 0) >= 2); expect(a.grub ?? 0).toBe(0);
    const b = grown('dig', 'props'); goTo(b, 'seam'); const ev = until(b, () => !!b.under); expect(ev.some((e) => e.t === 'roof')).toBe(true); const had = b.scrap; run(b, 150); expect(b.scrap).toBe(had); until(b, () => !b.under);
    const c = grown('forage', 'bait', { grub: 9 }); until(c, () => c.mode === 'fight'); expect(c.enemy!.slow).toBeGreaterThan(4.8); expect(c.grub).toBe(7);
    const d = grown('tinker', 'two', { scrap: 1e4, finds: { nail: 9, penny: 9 } }); for (const id of ['nail', 'penny'] as const) { want(d, { what: 'alter', id, weapon: 'cleaver' }); until(d, () => jobOf(d) === 'fight'); } expect(alteredOf(d, 'cleaver')).toEqual(['nail', 'penny']);
  });
});

it('an older save comes over with its scrap in the new measure and nobody at an empty bench', () => {
  const s = at({ scrap: 90000, job: 'tinker', blows: { blade: 4 } }); settle(s); expect(s.scrap).toBe(120); expect(jobOf(s)).toBe('fight'); expect(setJob(s, 'tinker')).toBe(false); expect(paceOf(s, 'dig')).toBe(4); expect(WEAPON_IDS.length).toBe(7);
});
