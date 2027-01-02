import { afterEach, describe, expect, it } from 'vitest';
import { FOES, killsFor } from '../src/sim/data';
import { CREEPS, TRAITS, type Trait, traitAt, wins } from '../src/sim/creeps';
import { type Event, type State, catchUp, challenge, hurt, makeEnemy, newGame, step } from '../src/sim/engine';
import { diveOf } from '../src/sim/depth';

const was = structuredClone(CREEPS); afterEach(() => { Object.assign(CREEPS, structuredClone(was)); });
/** A goblin at this depth of a place, walking up to his next creep. */
function at(place: State['place'], depth: number, level = 60) { const s = newGame(7); s.level = level; s.place = place; s.dives[place] = { deep: depth, land: depth >= 30 ? 30 : depth >= 20 ? 20 : depth >= 10 ? 10 : depth >= 5 ? 5 : 0 }; s.mile = depth; s.party[0].hp = 1e6; return s; }
const meet = (s: State) => { const ev: Event[] = []; for (let i = 0; i < 200 && !(s.mode === 'fight' && s.enemy); i++) ev.push(...step(s)); return ev; };
const run = (s: State, seconds: number) => { const ev: Event[] = []; for (let i = 0; i < seconds * 10; i++) ev.push(...step(s)); return ev; };

describe('harder creeps, on trial', () => {
  it('keeps every number in one place, and off is 0.40 again', () => {
    expect([1, 5, 6, 10, 11, 15, 16, 40].map(wins)).toEqual([3, 3, 5, 5, 8, 8, 10, 10]); expect(killsFor(12)).toBe(8);
    const s = at('chapel', 12); meet(s); const on = s.enemy!, plain = makeEnemy(on.id, 12); expect(on.maxHp).toBe(Math.round(plain.maxHp * CREEPS.hp)); expect(on.dmg).toBeCloseTo(plain.dmg * CREEPS.dmg); expect(on.trait).toBe('armoured');
    CREEPS.on = false; const o = at('chapel', 12); meet(o); expect(o.enemy!.maxHp).toBe(makeEnemy(o.enemy!.id, 12).maxHp); expect(o.enemy!.trait).toBeUndefined(); expect([1, 6, 11, 16].map(wins)).toEqual([5, 10, 15, 20]);
  });
  it('leaves bosses alone', () => {
    const s = at('chapel', 10); s.dives.chapel = { deep: 10, land: 5 }; s.kills = 99; s.bossReady = true; expect(challenge(s)).toBe(true); meet(s);
    expect(FOES[s.enemy!.id].boss).toBe(true); expect(s.enemy!.maxHp).toBe(makeEnemy(s.enemy!.id, 10).maxHp); expect(s.enemy!.trait).toBeUndefined();
  });
  it('pays more for each, so that fewer wins bring about as much', () => {
    const gold = (on: boolean) => { CREEPS.on = on; const s = at('pit', 8, 10); s.party[0].hp = 1e6; for (let i = 0; i < 6000 && !s.beaten; i++) { if (s.enemy) s.enemy.hp = Math.min(s.enemy.hp, 1); step(s); } return s.gold; };
    expect(gold(true) / gold(false)).toBeCloseTo(CREEPS.reward, 0);
  });
  it('gives every creep of a place one trait from depth 10, and names it before the first blow', () => {
    expect(traitAt('chapel', 9)).toBeUndefined(); const all = (['chapel', 'undercroft', 'pit', 'rootvault'] as const).map((p) => traitAt(p, 10)); expect(new Set(all).size).toBe(4); for (const t of all) expect(TRAITS[t as Trait].name).toBeTruthy();
    const s = at('undercroft', 14), ev = meet(s), named = ev.findIndex((e) => e.t === 'trait' && e.what === 'named'); expect(named).toBeGreaterThan(-1); expect(ev.slice(0, named).some((e) => e.t === 'swing' || e.t === 'foeSwing')).toBe(false);
    const early = at('undercroft', 6); expect(meet(early).some((e) => e.t === 'trait')).toBe(false);
  });
  it('Armoured turns blades, not fire or a dropped roof', () => {
    const e = makeEnemy('cutpurse', 12), a = { ...e, trait: 'armoured' as const }; expect(hurt(a, 1000, 'blade') / hurt(e, 1000, 'blade')).toBeCloseTo(0.75, 2); expect(hurt(a, 1000, 'lantern') / hurt(e, 1000, 'lantern')).toBeCloseTo(1.1, 2); expect(hurt(a, 1000, 'crush')).toBe(hurt(e, 1000, 'crush'));
  });
  it('Damp burns down twice as fast', () => {
    const s = at('undercroft', 14); meet(s); s.party[0].slots = []; Object.assign(s.enemy!, { hp: 1e7, maxHp: 1e7, burn: 6, burnPower: 1 }); run(s, 2); expect(s.enemy!.burn).toBeCloseTo(2, 0);
  });
  it('Slippery shrugs off the first hold of a fight, and only the first', () => {
    const s = at('rootvault', 14); meet(s); const e = s.enemy!; Object.assign(e, { hp: 1e7, maxHp: 1e7 }); expect(e.slips).toBe(1); e.slow = 8; const ev = run(s, 0.3); expect(e.slow).toBe(0); expect(ev.some((x) => x.t === 'trait' && x.what === 'did')).toBe(true);
    e.stagger = 4; run(s, 0.3); expect(e.stagger).toBeGreaterThan(3);
  });
  it('Nasty puts a second on one of his skills with every blow that lands', () => {
    const s = at('pit', 14); meet(s); const e = s.enemy!; Object.assign(e, { hp: 1e7, maxHp: 1e7, swing: 0, next: e.next.map(() => 1e6) }); const f = s.party[0]; f.swing = 1e6; f.slots = [{ skill: 'bonk', rule: 'stagger' }]; f.cds = { bonk: 5 };
    const ev = run(s, 0.1); expect(ev.some((x) => x.t === 'foeSwing' && x.amount > 0)).toBe(true); expect(f.cds.bonk).toBeGreaterThan(5.5);
  });
  it('a save part way through a depth keeps its wins, and one past the new count moves on at the next win', () => {
    const s = at('chapel', 12); s.kills = 4; const kept = JSON.parse(JSON.stringify(s)) as State; for (let i = 0; i < 3000 && kept.kills === 4 && kept.mile === 12; i++) { if (kept.enemy) kept.enemy.hp = 1; step(kept); } expect([kept.mile, kept.kills]).toEqual([12, 5]);
    const over = at('chapel', 12); over.kills = 13; for (let i = 0; i < 3000 && over.mile === 12; i++) { if (over.enemy) over.enemy.hp = 1; step(over); } expect(over.mile).toBe(13); expect(over.kills).toBe(0); expect(diveOf(over).deep).toBe(13);
  });
  it('a fight saved before the patch carries on as it was, and time away still works', () => {
    const s = at('pit', 14, 30); CREEPS.on = false; meet(s); const old = JSON.parse(JSON.stringify(s)) as State; CREEPS.on = true; const hp = old.enemy!.maxHp; run(old, 1); expect(old.enemy?.maxHp ?? hp).toBe(hp); expect(old.enemy?.trait).toBeUndefined();
    const away = at('pit', 14, 30); away.party[0].hp = 300; const r = catchUp(away, 3600); expect(r).toBeTruthy(); expect(away.gold).toBeGreaterThan(0); expect(JSON.parse(JSON.stringify(away))).toEqual(away);
  });
});
