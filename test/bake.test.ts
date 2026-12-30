import { expect, test } from 'vitest';
import { pack, unpack } from '../src/render/bake';
import { KEPT } from '../src/render/clay';
import { goblin } from '../src/render/goblin';

test('a packed skin comes back as it went in', () => {
  goblin(); expect([...KEPT.keys()]).toEqual(expect.arrayContaining(['goblin', 'sack', 'lid', 'pick', 'puff']));
  for (const g of KEPT.values()) {
    const b = unpack(pack(g)), far = (n: string) => { const x = g.attributes[n].array, y = b.attributes[n].array; expect(y.length).toBe(x.length); let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - y[i])); return m; };
    expect([...b.index!.array]).toEqual([...g.index!.array]);
    expect(far('position')).toBeLessThan(0.0001); expect(far('skinIndex')).toBe(0); expect(far('skinWeight')).toBeLessThan(0.01); expect(far('color')).toBeLessThan(0.005); expect(far('kind')).toBeLessThan(0.003);
  }
});
