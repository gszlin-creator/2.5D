import { ITEMS, type ItemId } from '../sim/hoard';
import { type Purse, buy, costOf, hasThing } from '../sim/till';
import type { WhoId } from './people';

/* What each of them sells, and what they say about it. What a boss drops the first time, and what a job brings up, is never
   for sale: those stay earned. */

/** An id that is not in the collection, or has no price, is left off the list until it is there. */
export const WARES: Record<WhoId, [id: string, say: string][]> = {
  hob: [['candle', 'From the chapel. The saint has stopped asking for it.'], ['bell', 'Cracked. It still gets an answer.'], ['anchor', 'Off my second boat. The boat is under it.']],
  marrow: [['wraps', 'Used. But only on the one leg.'], ['string', 'Holds most people. It has held some for years.'], ['tooth', 'He said I could keep it. He said it differently.']],
  latch: [['tin', 'Every nail that held my door. I took my time.'], ['watchman', 'The gaoler left it on the hook. His loss.'], ['duster', 'Made from fines. All of them mine.']],
  pell: [['smoke', 'Mostly fireproof! The last fellow was mostly fine.'], ['jotunn', 'I pack powder with it. Slowly, now.']],
  vane: [['knight', 'He called himself a knight. We discussed it.'], ['cook', 'My cook’s. She fell the other way.'], ['ladle', 'The family silver. Do not look at it closely.']],
  peep: [['orb', 'It sees what is coming, darling. It never blinks.'], ['nothing', 'Very daring. There is hardly any of it.'], ['skulls', 'An old face. The very oldest. It still travels.']],
};
/** Said when he buys, and when he cannot. */
export const TILL: Record<WhoId, { ask: string; sold: string; poor: string }> = {
  hob: { ask: 'What do you have to sell?', sold: 'Yours. No, I do not wrap.', poor: 'Come back with more. I will still be here.' },
  marrow: { ask: 'What is on the tray?', sold: 'Sold. Wash it. Or do not.', poor: 'Not enough. I do take teeth.' },
  latch: { ask: 'Selling anything?', sold: 'Paid for. That is a first in here.', poor: 'Short. I know what stealing gets you.' },
  pell: { ask: 'Is any of it for sale?', sold: 'Sold! Keep it away from the others!', poor: 'Not quite enough. Gunpowder is dear.' },
  vane: { ask: 'Are you selling the silver?', sold: 'We will not speak of this.', poor: 'I am poor, not desperate. More.' },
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
