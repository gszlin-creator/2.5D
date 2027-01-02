import { describe, expect, it } from 'vitest';
import { type Event, type State, giftIn, grown, keepFor, makeEnemy, maxHp, mended, might, newGame, settle, step, tapGift, wear, works } from '../src/sim/engine';
import { FIND_AFTER, ITEMS, ITEM_IDS, type ItemId, SPOTS4, type Spot, leftIn, putOn } from '../src/sim/hoard';
import { REGIONS } from '../src/sim/data';
import { placeOf } from '../src/sim/depth';
import { against, fought } from '../src/sim/worth';

const run = (s: State, ticks: number) => { const ev: Event[] = []; for (let i = 0; i < ticks; i++) ev.push(...step(s)); return ev; };
const spotFor = (id: ItemId): Spot => (ITEMS[id].place === 'sack' ? 'sack1' : ITEMS[id].place === 'hand' ? 'hand' : 'wear');
/** A long fight with one thing on him, everything found and mended. */
function fight(id: ItemId | null, mile = 6, broken = false): State {
  const s = newGame(5); s.level = 12; s.mile = mile; s.things = [...ITEM_IDS]; s.broken = broken && id ? [id] : [];
  wear(s, 'wear', null); if (id) expect(wear(s, spotFor(id), id)).toBe(true);
  while (s.mode !== 'fight') step(s);
  // he knows already what a fight this long would teach him, or it would go into an empty slot and take turns from the gear
  s.learnt = [...new Set([...(s.learnt ?? []), 'low' as const, 'straw' as const])];
  s.party[0].slots = [null, null, null, null]; s.enemy = makeEnemy(s.enemy!.id, mile); s.enemy.hp = s.enemy.maxHp = 1e7; s.enemy.dmg = 0.5; s.party[0].hp = maxHp(s); return s;
}

describe('the collection', () => {
  it('replays the same, and survives JSON in the middle of a fight', () => {
    const s = fight('orb'); run(s, 40); const b = JSON.parse(JSON.stringify(s)) as State;
    expect(run(s, 4000)).toEqual(run(b, 4000)); expect(b).toEqual(s);
  });
  it('takes over an old save without losing a thing he found', () => {
    const s = { ...newGame(1), owned: ['cleaver', 'spade', 'fish'], hand: 'spade', load: 'fish' } as unknown as State; delete (s as Partial<State>).kit; delete (s as Partial<State>).things; settle(s);
    expect(s.kit.hand).toBe('spade'); expect(s.things).toEqual(expect.arrayContaining(['cleaver', 'merchant', 'spade', 'fish'])); expect(s.broken ?? []).toEqual([]); const again = structuredClone(s); expect(settle(s)).toEqual(again);
  });
  it('drops from a save whatever does not belong', () => {
    const s = newGame(1); s.things = ['cleaver', 'orb', 'gone' as ItemId]; s.kit = { hand: 'orb', wear: 'gone' as ItemId, sack1: 'orb', sack2: 'orb' }; settle(s);
    expect(s.kit).toEqual({ hand: 'cleaver', wear: null, sack1: 'orb', sack2: null }); expect(s.things).toEqual(['cleaver', 'merchant', 'orb']);
  });
  it('wears only what he has, in the place it belongs, and never empties his hand', () => {
    const s = newGame(1); expect(wear(s, 'sack1', 'orb')).toBe(false); s.things!.push('orb', 'tin');
    expect(wear(s, 'wear', 'orb')).toBe(false); expect(wear(s, 'hand', null)).toBe(false);
    expect(wear(s, 'sack1', 'orb') && wear(s, 'sack2', 'tin') && wear(s, 'sack2', 'orb')).toBe(true);
    expect(s.kit).toMatchObject({ sack1: 'tin', sack2: 'orb' }); expect(putOn(s.kit!, 'sack1', null).sack1).toBeNull();
  });
  it('finds one thing for so many foes, brings weapons home broken, then has nothing more', () => {
    const s = newGame(2), land = placeOf(s).id, wins = (n: number) => { const ev: Event[] = []; while (n > 0) { if (s.enemy) { s.enemy.hp = 0.01; s.enemy.dmg = 0; } const e = step(s); ev.push(...e); n -= e.filter((x) => x.t === 'kill').length; s.mile = 1; s.kills = 0; s.bossReady = false; } return ev; };
    const left = leftIn(land, s.things!), ev = wins(FIND_AFTER * (left.length + 1));
    for (const id of left) { expect(s.things!.filter((k) => k === id)).toHaveLength(1); expect(!!s.broken?.includes(id)).toBe(ITEMS[id].place === 'hand'); }
    expect(left.length).toBe(1); expect(leftIn(land, s.things!)).toEqual([]); expect(ev.some((e) => e.t === 'notes')).toBe(false); expect(s.notes).toBe(0);
  });
  it('holds a broken weapon but gets nothing from it until it is mended', () => {
    const s = fight('jotunn', 6, true); expect(works(s, 'jotunn')).toBe(false); expect(giftIn(s, 'hand')).toBeNull(); expect(tapGift(s, 'hand')).toBe(false);
    expect(run(s, 400).some((e) => e.t === 'cast')).toBe(false);
    expect(mended(s, 'jotunn')).toBe(true); expect(mended(s, 'jotunn')).toBe(false); expect(giftIn(s, 'hand')).toBe('jotunn');
  });
});

describe('the gear row', () => {
  for (const id of ITEM_IDS.filter((k) => ITEMS[k].rest)) it(`${ITEMS[id].gives} is used, then rests`, () => {
    const s = fight(id); s.enemy!.swing = 1; let at = -1; const gaps: number[] = [];
    for (let i = 0; i < 3000; i++) for (const e of step(s)) if (e.t === 'cast') { expect(e.gift).toBe(id); if (at >= 0) gaps.push((i - at) / 10); at = i; }
    expect(at).toBeGreaterThanOrEqual(0); for (const g of gaps) expect(g).toBeGreaterThan(ITEMS[id].rest! * 0.7);
  });
  it('uses one at a time, and all four in a long fight', () => {
    const s = fight('jotunn'); wear(s, 'wear', 'knight'); wear(s, 'sack1', 'orb'); wear(s, 'sack2', 'candle'); s.party[0].rests = {}; const at: number[] = [], who = new Set<string>();
    for (let i = 0; i < 1500; i++) for (const e of step(s)) if (e.t === 'cast' && e.gift) { at.push(i); who.add(e.gift); }
    expect(who.size).toBe(4); for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(59);
  });
  it('keeps one for a boss when told, unless it is asked for', () => {
    const s = fight('candle'); keepFor(s, 'sack1', true); expect(run(s, 300).some((e) => e.t === 'cast')).toBe(false);
    expect(tapGift(s, 'sack1')).toBe(true); expect(run(s, 40).some((e) => e.t === 'cast' && e.gift === 'candle')).toBe(true);
  });
  it('makes the orb miss exactly the next two attacks', () => {
    const s = fight('orb'); s.enemy!.next = s.enemy!.next.map(() => 1e6); keepFor(s, 'sack1', true); tapGift(s, 'sack1');
    const hits = run(s, 300).filter((e) => e.t === 'foeSwing') as { missed?: boolean }[], first = hits.findIndex((h) => h.missed);
    expect(first).toBeGreaterThanOrEqual(0); expect(hits.slice(first).map((h) => !!h.missed).slice(0, 4)).toEqual([true, true, false, false]);
  });
  it('stands once, then falls', () => {
    const s = fight('string'); s.enemy!.dmg = 1e6; let downs = 0, stood = false;
    for (let i = 0; i < 400 && !downs; i++) { for (const e of step(s)) if (e.t === 'down') downs++; if (!downs && s.enemy?.held && s.party[0].hp > 0) stood = true; }
    expect(stood).toBe(true); expect(downs).toBe(1);
  });
  it('swings with the thing in his hand, and with nothing else', () => {
    const bled = (id: ItemId) => run(fight(id), 200).some((e) => e.t === 'bleed');
    expect(bled('cleaver')).toBe(true); expect(bled('spade')).toBe(false); expect(bled('club')).toBe(true);
    const g = fight('pick'), was = g.gold; run(g, 300); expect(g.gold).toBeGreaterThan(was);
  });
  it('has four places and no more', () => {
    const s = fight('cleaver'); expect(Object.keys(s.kit!).sort()).toEqual([...SPOTS4].sort());
  });
});

describe('growing and buying', () => {
  it('grows with every level, and never stops', () => {
    const a = fight(null); for (let l = 1; l < 60; l++) { a.level = l; const was = [grown(a), might(a), maxHp(a)]; a.level = l + 1; expect(grown(a)).toBeGreaterThan(was[0]); expect(might(a)).toBeGreaterThan(was[1]); expect(maxHp(a)).toBeGreaterThan(was[2]); }
  });
  it('hands out the two old throws by the foe, as oddities', () => {
    const t = newGame(1); while (t.mode !== 'fight') step(t); t.beaten = { knucklebone: 39 }; t.enemy = makeEnemy('knucklebone', 1); t.enemy.hp = 0.01; while (t.enemy) step(t);
    expect(t.things).toContain('skulls'); expect(t.learnt ?? []).not.toContain('skulls');
  });
  it('has one source for everything, and only one', () => {
    for (const id of ITEM_IDS) { const k = ITEMS[id], from = [k.price, k.land, k.foe, k.job].filter(Boolean).length; expect(from, id).toBe(['cleaver', 'merchant'].includes(id) ? 0 : 1); }
  });
  it('has something for every region’s foes to give', () => { for (const r of REGIONS) expect(leftIn(r.id, []), r.id).toHaveLength(1); });
});

describe('trying things out', () => {
  it('never touches the real game, and finds the sharper kit', () => {
    const s = fight('cleaver'), was = JSON.stringify(s), now = fought(s, s.kit!), then = fought(s, putOn(s.kit!, 'sack1', 'tooth')), worn = fought(s, putOn(s.kit!, 'wear', 'watchman'));
    expect(JSON.stringify(s)).toBe(was); expect(against(then, now).hits).toBeGreaterThan(0); expect(against(now, now)).toEqual({ hits: 0, hurt: 0 }); expect(worn.hurt).toBeLessThanOrEqual(now.hurt);
  });
  it('does not let a light cut keep a deep one going', () => {
    const s = fight('cleaver'); wear(s, 'wear', 'knight'); s.party[0].rests = {}; const big: number[] = [];
    for (let i = 0; i < 400; i++) for (const e of step(s)) if (e.t === 'bleed') big.push(e.amount); const top = Math.max(...big); expect(big.filter((n) => n === top).length).toBeLessThanOrEqual(9);
  });
});
