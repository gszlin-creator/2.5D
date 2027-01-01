import { describe, expect, it } from 'vitest';
import { open, lay } from '../src/render/bake';
import { BEASTS } from '../src/render/beasts';
import { GIANTS } from '../src/render/giants';
import { KEPT } from '../src/render/clay';
import { form, type FormId, SKINS } from '../src/render/goblin-forms';
import { hob } from '../src/render/goblin-hob';
import { finished } from '../src/render/larder';
import { heavy, prop, PROPS, STOCK } from '../src/render/props';
import type { Model } from '../src/render/rig';
import { CROWD } from '../src/stroll/people';

/* Working a creep out on a phone stops the game for seconds, so a build does it beforehand. This keeps anybody from being forgotten. */
describe('skins worked out beforehand', () => {
  const everybody: [string, () => Model][] = [...Object.entries(BEASTS), ...Object.entries(GIANTS).map(([id, g]) => [id, g.make] as [string, () => Model]),
    ...STOCK.map((id) => [id, () => heavy(id)] as [string, () => Model]), ...PROPS().map((id) => [id, () => prop(id)] as [string, () => Model]), ...CROWD.map((e) => [e.id, e.make] as [string, () => Model])];

  it('covers every creep, boss, thing and person, each under a name of its own', () => {
    const names = everybody.map(([id, make]) => [id, make().root.userData.stock as string | undefined]);
    expect(names.filter(([, n]) => !n)).toEqual([]); expect(new Set(names.map(([, n]) => n)).size).toBe(names.length);
  }, 30000);

  it('comes out of its file as it went in', () => {
    const { skin, joints } = finished(BEASTS.cutpurse!())!, back = open(lay(skin, joints)), size = skin.boundingBox!.max.distanceTo(skin.boundingBox!.min);
    expect(back.joints).toEqual(joints); expect(joints).not.toContain(-1);
    expect(Array.from(back.skin.index!.array)).toEqual(Array.from(skin.index!.array));
    const off = (part: string) => { const a = skin.attributes[part].array, b = back.skin.attributes[part].array; let most = 0; for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i])); return most; };
    expect(off('position')).toBeLessThan(size / 30000); expect(off('color')).toBeLessThan(0.005); expect(off('skinWeight')).toBeLessThan(0.01); expect(off('skinIndex')).toBe(0); expect(off('normal')).toBeLessThan(0.25);
  }, 30000);

  it('has what he turns into under the names it is fetched by, and only his own things besides', () => {
    for (const [id, make] of [['hobgoblin', hob], ['fomorelin', () => form('fomorelin')]] as [FormId, () => unknown][]) { const had = new Set(KEPT.keys()); make(); expect([...KEPT.keys()].filter((n) => !had.has(n) && !/^(arm |sack|bottle|trap|jar|skull|stone|lamp|lid|pick|hammer|ladle|scrap|nozzle|puff|board)/.test(n)).sort()).toEqual([...SKINS[id]].sort()); }
  }, 30000);
});
