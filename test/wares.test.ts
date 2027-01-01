import { describe, expect, it } from 'vitest';
import { ITEMS, type ItemId } from '../src/sim/hoard';
import { buy, costOf, type Purse } from '../src/sim/till';
import { WHO, type WhoId } from '../src/stroll/people';
import { KEEPERS, sellerOf, shopFor, TILL, WARES } from '../src/stroll/wares';

const all = Object.keys(WHO) as WhoId[], purse = (gold: number): Purse => ({ gold, things: ['cleaver', 'merchant'] });
describe('the shops', () => {
  it('sell one to four things each, all real, all priced, and nothing in two places', () => {
    const ids = all.flatMap((w) => { expect(WARES[w].length, w).toBeGreaterThanOrEqual(1); expect(WARES[w].length, w).toBeLessThanOrEqual(4); return WARES[w].map(([id]) => id); });
    expect(new Set(ids).size).toBe(ids.length); for (const id of ids) expect(costOf(id), id).toBeGreaterThan(0);
  });
  it('sell everything that has a price, and nothing that is got any other way', () => { for (const id of Object.keys(ITEMS) as ItemId[]) expect(!!sellerOf(id), id).toBe(!!ITEMS[id].price); for (const w of all) expect(KEEPERS[w]).toBe(WHO[w].name); });
  it('keep it short', () => { for (const w of all) for (const l of [...WARES[w].map(([, say]) => say), ...Object.values(TILL[w])]) { expect(l.split(' ').length, l).toBeLessThanOrEqual(12); expect(l).not.toMatch(/—/); } });
});
describe('buying', () => {
  it('takes the gold once and gives one of the thing', () => { const s = purse(500000), cost = costOf('bell')!; expect(buy(s, 'bell')).toBe(true); expect(s.gold).toBe(500000 - cost); expect(s.things).toContain('bell'); expect(s.freshThings).toEqual(['bell']); expect(buy(s, 'bell')).toBe(false); expect(s.gold).toBe(500000 - cost); });
  it('is refused without the gold, for what is not for sale, and before there is a collection', () => { expect(buy(purse(1), 'bell')).toBe(false); expect(buy(purse(1e6), 'sock')).toBe(false); const old: Purse = { gold: 1e6 }; expect(buy(old, 'bell')).toBe(false); expect(shopFor(old, () => {}).wares('hob')).toEqual([]); });
  it('shows what he owns as his, and saves after a sale', () => { let saved = 0; const s = purse(500000), shop = shopFor(s, () => saved++); shop.buy('bell'); expect(saved).toBe(1); expect(shop.wares('hob').find((w) => w.id === 'bell')!.his).toBe(true); });
});
