import { describe, expect, it } from 'vitest';
import { FOES, type FoeId, REGIONS, type RegionId, SKILLS, killsFor } from '../src/sim/data';
import { best, diveOf, foesAt, isLanding, metBy, openTo, placeOf, whereOf, winsFor } from '../src/sim/depth';
import { type Event, type State, catchUp, challenge, dive, makeEnemy, maxHp, newGame, nextUp, setJob, settle, step } from '../src/sim/engine';

const run = (s: State, ticks: number) => { const ev: Event[] = []; for (let i = 0; i < ticks; i++) ev.push(...step(s)); return ev; };
/** Nothing can hurt him, and everything falls in a few blows. */
const win = (s: State, until: () => boolean) => { const ev: Event[] = []; for (let i = 0; i < 90000 && !until(); i++) { s.party[0].hp = maxHp(s); if (s.enemy) s.enemy.hp = Math.min(s.enemy.hp, 1); ev.push(...step(s)); } expect(until()).toBe(true); return ev; };
const fall = (s: State) => { for (let i = 0; i < 9000; i++) { if (s.enemy) { s.party[0].hp = 0.01; s.enemy.hp = s.enemy.maxHp; s.enemy.swing = 0; } if (step(s).some((e) => e.t === 'down')) return; } throw new Error('he will not fall'); };
/** Somebody well into all four places. */
const deep = (o: Partial<State> = {}) => { const s = newGame(3); Object.assign(s, { level: 30, mile: 23, place: 'chapel', dives: { chapel: { deep: 23, land: 20 }, undercroft: { deep: 12, land: 10 }, pit: { deep: 7, land: 5 }, rootvault: { deep: 1, land: 0 } }, beaten: { watchman: 3, ferryman: 2, toad: 1 }, ...o }); s.party[0].hp = maxHp(s); return s; };

describe('pushing', () => {
  it('takes him deeper by wins, and stops at a landing until its boss is beaten', () => {
    const s = newGame(5), ev = win(s, () => s.bossReady); expect([s.mile, s.kills]).toEqual([5, killsFor(5)]); expect(ev.filter((e) => e.t === 'kill')).toHaveLength(5 * killsFor(5));
    win(s, () => (s.beaten?.cutpurse ?? 0) > 12); expect(s.mile).toBe(5); // he fights on there
    expect(openTo(s).map((r) => r.id)).toEqual(['chapel']); expect(challenge(s)).toBe(true); const end = win(s, () => s.mile === 6);
    expect(end).toContainEqual({ t: 'landed', depth: 5, opens: 'undercroft' }); expect(end.some((e) => e.t === 'notes')).toBe(true); expect(diveOf(s)).toEqual({ deep: 6, land: 5 }); expect(openTo(s).map((r) => r.id)).toEqual(['chapel', 'undercroft']);
  });
  it('has a landing at 5, 10 and every ten after', () => { expect(Array.from({ length: 45 }, (_, i) => i).filter(isLanding)).toEqual([5, 10, 20, 30, 40]); });
  it('catches up by single wins where he is far behind his best', () => {
    const s = deep(); expect(best(s)).toBe(23); expect(winsFor(s)).toBe(killsFor(23)); dive(s, 'undercroft'); expect(winsFor(s)).toBe(1); dive(s, 'undercroft', 12); win(s, () => s.kills > 0 || (s.beaten?.hound ?? 0) > 2); expect(s.mile).toBe(12);
  });
});

describe('falling', () => {
  it('while pushing costs one depth, and he stays there until told', () => {
    const s = deep(); fall(s); expect(s.mile).toBe(22); expect(diveOf(s)).toMatchObject({ deep: 23, stay: 22, fell: true }); expect(nextUp(s)).toMatchObject({ push: true });
    fall(s); expect(s.mile).toBe(22); win(s, () => (s.beaten?.cutpurse ?? 0) > 6); expect(s.mile).toBe(22);
    expect(dive(s, 'chapel')).toBe(true); expect([s.mile, diveOf(s).stay, nextUp(s)]).toEqual([23, undefined, null]);
  });
  it('never takes him above the first depth', () => { const s = newGame(1); fall(s); expect(s.mile).toBe(1); });
  it('to a boss costs nothing', () => { const s = deep({ mile: 30, bossReady: true, dives: { chapel: { deep: 30, land: 20, boss: true } } }); challenge(s); fall(s); expect([s.mile, s.bossReady, diveOf(s).stay]).toEqual([30, true, undefined]); });
  it('leaves a boss he has met waiting', () => { const s = deep({ mile: 30, bossReady: true, dives: { chapel: { deep: 30, land: 20, boss: true } } }); fall(s); expect([s.mile, s.bossReady]).toEqual([29, false]); dive(s, 'chapel'); expect([s.mile, s.bossReady]).toEqual([30, true]); });
});

describe('his orders', () => {
  it('can be any open place, and any depth he has been to', () => {
    const s = deep(); expect(dive(s, 'chapel', 24)).toBe(false); expect(dive(s, 'chapel', 0)).toBe(false); expect(dive(s, 'chapel', 2.5)).toBe(false); expect(dive(newGame(), 'pit')).toBe(false);
    expect(dive(s, 'pit', 3)).toBe(true); expect([placeOf(s).id, s.mile, whereOf(s)]).toEqual(['pit', 3, 'Penny Pit, depth\u00a03']); dive(s, 'undercroft'); expect([whereOf(s), whereOf(s, true)]).toEqual(['Drowned Undercroft, depth\u00a012', 'Undercroft, depth\u00a012']);
  });
  it('are remembered for each place', () => { const s = deep(); dive(s, 'pit', 3); dive(s, 'undercroft'); expect(s.dives.pit!.stay).toBe(3); expect(s.dives.chapel).toEqual({ deep: 23, land: 20 }); });
  it('to stay where he is leave his fight alone', () => { const s = deep(); while (!s.enemy) step(s); const e = s.enemy; expect(dive(s, 'chapel', 23)).toBe(true); expect(s.enemy).toBe(e); });
  it('take him off a job', () => { const s = deep(); setJob(s, 'dig'); dive(s, 'pit'); expect(s.job).toBe('fight'); });
  it('hold all night', () => { const s = deep({ level: 45 }); dive(s, 'chapel', 10); const a = catchUp(s, 3600); expect(a.kills).toBeGreaterThan(50); expect([s.mile, a.depths, s.bossReady]).toEqual([10, 0, false]); });
});

describe('who lives where', () => {
  it('opens each of the first depths with a new face, and newcomers join further down', () => {
    for (const r of REGIONS) { expect(r.foes.map((_, i) => foesAt(r, i + 1).length)).toEqual(r.foes.map((_, i) => i + 1)); expect(r.foes.length).toBeGreaterThan(2); for (const id of foesAt(r)) expect(FOES[id].boss).toBeFalsy(); }
    const r = { ...REGIONS[0], later: { wisp: 12 } }; expect(foesAt(r, 11)).toEqual(r.foes); expect(foesAt(r, 12)).toEqual([...r.foes, 'wisp']);
  });
  it('gives every creep one home', () => {
    const homes = (id: FoeId) => REGIONS.filter((r) => foesAt(r).includes(id)).map((r) => r.id);
    for (const id of Object.keys(FOES) as FoeId[]) if (!FOES[id].boss) expect(homes(id), id).toHaveLength(1);
  });
  it('meets a newcomer first thing at its depth', () => { const s = deep({ mile: 4, place: 'undercroft', dives: { undercroft: { deep: 4, land: 0 } } }); while (!s.enemy) step(s); expect(s.enemy.id).toBe('wisp'); });
  it('brings the Rootvault three more on the way down to thirty', () => { const r = REGIONS.find((x) => x.id === 'rootvault')!; expect([5, 6, 12, 20].map((d) => foesAt(r, d).length)).toEqual([3, 4, 5, 6]); });
  it('brings the Chapel three more on the way down to thirty', () => { const r = REGIONS.find((x) => x.id === 'chapel')!; expect([5, 6, 12, 20].map((d) => foesAt(r, d).length)).toEqual([3, 4, 5, 6]); });
  it('brings the Undercroft two more on the way down to thirty', () => { const r = REGIONS.find((x) => x.id === 'undercroft')!; expect([11, 12, 20].map((d) => foesAt(r, d).length)).toEqual([4, 5, 6]); });
  it('brings the Penny Pit three more on the way down to thirty', () => { const r = REGIONS.find((x) => x.id === 'pit')!; expect([5, 6, 12, 20].map((d) => foesAt(r, d).length)).toEqual([3, 4, 5, 6]); });
  it('makes foes tougher and better paid with every depth', () => { for (const id of ['cutpurse', 'watchman'] as const) for (let d = 1; d < 60; d++) { expect(makeEnemy(id, d + 1).maxHp).toBeGreaterThan(makeEnemy(id, d).maxHp); expect(makeEnemy(id, d + 1).dmg).toBeGreaterThan(makeEnemy(id, d).dmg); } });
  it('teaches what he has not learnt yet', () => { const s = deep({ learnt: [], beaten: { watchman: 1, leechling: SKILLS.bite.wins! - 1 } }); dive(s, 'undercroft', 5); expect(win(s, () => !!s.learnt!.includes('bite')).some((e) => e.t === 'learn' && e.id === 'bite')).toBe(true); });
  it('gives each place something it is good for', () => {
    const got = (place: RegionId) => { const s = deep({ level: 34 }); s.dives[place] = { deep: 22, land: 20 }; dive(s, place, 22); const k = run(s, 20000).filter((e) => e.t === 'kill'); return { s, each: (w: 'gold' | 'xp') => k.reduce((a, e) => a + (e.t === 'kill' ? e[w] / FOES[e.id].reward : 0), 0) / k.length }; };
    const u = got('undercroft'), p = got('pit'), r = got('rootvault');
    expect(p.each('gold') / u.each('gold')).toBeGreaterThan(1.2); expect(u.each('xp') / p.each('xp')).toBeGreaterThan(1.2); expect(r.s.grub).toBeGreaterThan(20); expect(p.s.grub ?? 0).toBe(0);
  });
});

describe('forms', () => {
  it('are won from all four bosses at depth 10, and from all four at depth 20', () => {
    const s = deep({ place: 'rootvault', mile: 5, bossReady: true }); s.dives.rootvault = { deep: 5, land: 0, boss: true }; challenge(s); win(s, () => s.mile === 6); expect(s.forms).toEqual([]);
    for (const id of ['chapel', 'undercroft', 'pit'] as const) s.dives[id] = { deep: 11, land: 10 }; s.dives.rootvault = { deep: 10, land: 5, boss: true }; dive(s, 'rootvault'); challenge(s); win(s, () => s.mile === 11); expect(s.forms).toEqual(['hob']); expect(s.tried).toEqual(['hob']);
    for (const id of ['chapel', 'undercroft', 'pit'] as const) s.dives[id] = { deep: 21, land: 20 }; s.dives.rootvault = { deep: 20, land: 10, boss: true }; dive(s, 'rootvault'); challenge(s); win(s, () => s.mile === 21); expect(s.forms).toEqual(['hob', 'fomor']); expect(s.form).toBe('hob');
  });
  it('stay his in a save that won them sooner than they are won now', () => {
    const s = deep({ forms: ['hob', 'fomor'], form: 'fomor' }); settle(s); expect(s.forms).toEqual(['hob', 'fomor']); expect(s.form).toBe('fomor');
    const t = deep({ forms: ['hob'], form: 'hob', dives: { chapel: { deep: 6, land: 5 } }, beaten: { watchman: 1 } }); settle(t); expect(t.forms).toEqual(['hob']); expect(t.form).toBe('hob');
  });
});

describe('a save from the old road', () => {
  const old = (room: number, o: object = {}) => settle(Object.assign(newGame(4), { level: 30, mile: room, dives: undefined, place: undefined }, o)), at = (s: State) => REGIONS.map((r) => s.dives[r.id]?.deep);
  it('gives every place the depth of the deepest room he reached there', () => {
    const s = old(47, { kills: 7 }); expect(at(s)).toEqual([45, 47, 35, 40]); expect([s.place, s.mile, s.kills]).toEqual(['undercroft', 47, 7]); expect(REGIONS.map((r) => s.dives[r.id]!.land)).toEqual([40, 40, 30, 40]); expect(openTo(s)).toHaveLength(4);
  });
  it('opens no place he had not opened', () => { const s = old(8); expect(at(s)).toEqual([5, 8, undefined, undefined]); expect(openTo(s).map((r) => r.id)).toEqual(['chapel', 'undercroft']); expect(s.forms).toEqual([]); });
  it('keeps a boss waiting where there is still a landing', () => { const s = old(10, { bossReady: true }); expect([s.place, s.mile, s.bossReady]).toEqual(['undercroft', 10, true]); expect(challenge(s)).toBe(true); const t = old(15, { bossReady: true }); expect([t.place, t.mile, t.bossReady]).toEqual(['pit', 15, false]); });
  it('goes on repeating the place he had gone back to', () => { const s = old(23, { place: 'undercroft' }); expect([s.place, s.mile, diveOf(s).stay]).toEqual(['undercroft', 10, 10]); });
  it('has met whoever stood in the rooms behind him, wherever they live now', () => { expect(metBy(1)).toEqual([]); expect(metBy(5)).toEqual(['cutpurse', 'spindle', 'phial', 'knucklebone']); expect(metBy(47)).toHaveLength(20); });
  it('is only carried over once', () => { const s = old(47), was = structuredClone(s); expect(settle(s)).toEqual(was); });
});
