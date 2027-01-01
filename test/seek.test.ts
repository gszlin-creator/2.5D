import { describe, expect, it } from 'vitest';
import { FOES } from '../src/sim/data';
import { type State, newGame } from '../src/sim/engine';
import { ITEMS, ITEM_IDS } from '../src/sim/hoard';
import { KEEPSAKES, TAKEN_APART, keepsakeOf } from '../src/sim/keepsakes';
import { everything, seek } from '../src/sim/seek';
import pictures from '../src/ui/look/job-pictures.json';

const at = (o: Partial<State> = {}) => Object.assign(newGame(5), { level: 30 }, o);
const names = (s: State, q: string) => seek(q, everything(s)).flatMap((g) => g.list.map((e) => e.name));

describe('the one search', () => {
  it('finds skills, things, foes and places together', () => {
    const s = at({ things: ['cleaver', 'merchant', 'hook'], beaten: { watchman: 1 } });
    expect(new Set(everything(s).map((e) => e.kind))).toEqual(new Set(['skills', 'things', 'foes', 'places']));
    for (const q of ['Headbutt', 'Boat Hook', FOES.watchman.name, 'Gloomreach', 'Tithe Chapel', 'Tallow Quay', 'Hot Iron', 'Eel Omelette']) expect(names(s, q)[0], q).toBe(q);
  });
  it('puts names before words about them, and minds neither capitals nor the curl of an apostrophe', () => {
    const s = at({ things: ['cleaver', 'merchant', 'hook'] }); expect(names(s, 'HOOK')[0]).toBe('Boat Hook'); expect(names(s, "merchant's")).toContain('Merchant’s Set'); expect(names(s, 'zzz')).toEqual([]); expect(names(s, '  ')).toEqual([]);
  });
  it('gives away nothing he has not met', () => {
    const s = at(), l = everything(s).map((e) => e.name); for (const id of ITEM_IDS) if (!s.things.includes(id)) expect(l, id).not.toContain(ITEMS[id].name);
    for (const f of Object.values(FOES)) expect(l).not.toContain(f.name); for (const k of Object.values(KEEPSAKES)) expect(l).not.toContain(k.name);
  });
  it('leaves jobs out until there are any', () => { expect(names(at({ level: 1 }), 'quay')).toEqual([]); });
});

describe('keepsakes', () => {
  it('every weapon that comes home broken has one, with a picture, and nothing else does', () => {
    expect(Object.keys(KEEPSAKES).sort()).toEqual([...TAKEN_APART].sort()); for (const k of Object.values(KEEPSAKES)) expect(pictures).toHaveProperty(k.id);
  });
  it('comes out when the weapon is mended', () => {
    const s = at({ things: ['cleaver', 'spade'], broken: ['spade'] }); expect(keepsakeOf(s, 'spade')).toBeUndefined(); expect(keepsakeOf(s, 'hook')).toBeUndefined(); s.broken = []; expect(keepsakeOf(s, 'spade')?.name).toBe('List of Names'); expect(names(s, 'list of')).toEqual(['List of Names']);
  });
});
