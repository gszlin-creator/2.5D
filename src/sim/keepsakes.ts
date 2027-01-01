import { type State, isBroken } from './engine';
import { ITEMS, ITEM_IDS, type ItemId } from './hoard';

/* What he finds inside a weapon when he takes it apart to mend it: something its last owner left there. One to a weapon that comes home broken,
   and nothing to keep in the save, since a mended weapon has given up what was in it. The words are drafts until George has rewritten them. */
export type KeepsakeId = 'names' | 'letter' | 'tape' | 'carving' | 'lunch' | 'goldtooth';
export interface Keepsake { id: KeepsakeId; name: string; /** Where it was, and whose. */ owner: string; quip: string }
export const KEEPSAKES: Partial<Record<ItemId, Keepsake>> = {
  spade: { id: 'names', name: 'List of Names', owner: 'Rolled up in the handle. Everyone he buried, and what they still owed him.', quip: 'Two have paid.' },
  hook: { id: 'letter', name: 'Love Letter', owner: 'Wound round the grip, under the cord. She wrote to the ferryman for years. He sent back the fare.', quip: 'Still sealed. Was.' },
  sock: { id: 'tape', name: 'Name Tape', owner: 'Sewn inside the cuff. Property of Osric, aged six. If found, please return the other one.', quip: 'I have not found the other one.' },
  club: { id: 'carving', name: 'Carved Heart', owner: 'Cut in the bark, under the nails. Two names, and one of them scratched out.', quip: 'That explains the nails.' },
  pick: { id: 'lunch', name: 'Packed Lunch', owner: 'Wedged behind the head, in paper. He went back down for one more load, and was saving it.', quip: 'Cheese. Still good.' },
  fish: { id: 'goldtooth', name: 'Gold Tooth', owner: 'A long way in. The angler always said it was the big one that got away.', quip: 'One of them did.' },
};
/** The weapons that come home broken. What he buys comes whole, and the cleaver has always been his. */
export const TAKEN_APART = ITEM_IDS.filter((k) => ITEMS[k].place === 'hand' && !ITEMS[k].price && k !== 'cleaver');
/** What was inside this weapon, once he has mended it. */
export const keepsakeOf = (s: State, id: ItemId) => (s.things.includes(id) && !isBroken(s, id) ? KEEPSAKES[id] : undefined);
