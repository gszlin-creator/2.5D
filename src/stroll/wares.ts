import { ITEMS, type ItemId } from '../sim/hoard';
import { type Purse, buy, costOf, hasThing } from '../sim/till';
import type { WhoId } from './people';

/* What each of them sells, and what they say about it. Nothing here is to be had anywhere else, and nothing that a foe, a boss
   or a job gives is ever for sale. */
/** What each is called, for pages that are open without the city. */
export const KEEPERS: Record<WhoId, string> = { hob: 'The Widow Hob', marrow: 'Doctor Marrow', latch: 'Latch', pell: 'Ambrose Pell', vane: 'Countess Vane', peep: 'Madame Peep' };

/** An id that is not in the collection, or has no price, is left off the list until it is there. */
export const WARES: Record<WhoId, [id: string, say: string][]> = {
  hob: [['candle', 'From the chapel. The saint has stopped asking for it.'], ['bell', 'Cracked. It still gets an answer.']],
  marrow: [['wraps', 'Used. But only on the one leg.']],
  latch: [['watchman', 'The gaoler left it on the hook. His loss.'], ['duster', 'Made from fines. All of them mine.']],
  pell: [['smoke', 'Mostly fireproof! The last fellow was mostly fine.'], ['jotunn', 'I pack powder with it. Slowly, now.']],
  vane: [['knight', 'He called himself a knight. We discussed it.'], ['cook', 'My cook’s. She fell the other way.']],
  peep: [['orb', 'It sees what is coming, darling. It never blinks.'], ['nothing', 'Very daring. There is hardly any of it.']],
};
/** Who sells a thing. */
export const sellerOf = (id: ItemId) => (Object.keys(WARES) as WhoId[]).find((w) => WARES[w].some(([k]) => k === id));
/** Said when he buys, and when he cannot. */
export const TILL: Record<WhoId, { ask: string; sold: string; poor: string }> = {
  hob: { ask: 'What do you have to sell?', sold: 'Yours. No, I do not wrap.', poor: 'Come back with more. I will still be here.' },
  marrow: { ask: 'What is on the tray?', sold: 'Sold. Wash it. Or do not.', poor: 'Not enough. I do take teeth.' },
  latch: { ask: 'Selling anything?', sold: 'Paid for. That is a first in here.', poor: 'Short. I know what stealing gets you.' },
  pell: { ask: 'Is any of it for sale?', sold: 'Sold! Keep it away from the others!', poor: 'Not quite enough. Gunpowder is dear.' },
  vane: { ask: 'Are you selling anything?', sold: 'We will not speak of this.', poor: 'I am poor, not desperate. More.' },
  peep: { ask: 'Show me the good things.', sold: 'It was always yours, darling.', poor: 'Darling. No. That is a tip.' },
};
export interface Ware { id: ItemId; name: string; gives: string; says: string; goes: string; say: string; cost: number; his: boolean; can: boolean }
export interface Shop { gold(): number; wares(who: WhoId): Ware[]; buy(id: ItemId): boolean }
const GOES = { hand: 'For his hand', wear: 'To wear', sack: 'For his sack' };
/** The shops as one save sees them. bought: called after each thing he buys. */
export const shopFor = (s: Purse, bought: () => void): Shop => ({
  gold: () => Math.floor(s.gold),
  wares: (who) => (s.things ? WARES[who] : []).flatMap(([k, say]) => { const id = k as ItemId, it = ITEMS[id], cost = costOf(k), his = !!it && hasThing(s, id); return it && cost ? [{ id, name: it.name, gives: it.gives, says: it.says, goes: GOES[it.place], say, cost, his, can: s.gold >= cost }] : []; }),
  buy: (id) => { const ok = buy(s, id); if (ok) bought(); return ok; },
});
