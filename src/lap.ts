import { type State, maxHp } from './sim/engine';

/** The start of the copy made for trying the city and the Warren: at the Sexton's door, not quite ready for him. One lap from here takes a few minutes. */
export function lapStart(s: State) {
  Object.assign(s, { level: 6, mile: 5, kills: 0, bossReady: true, gold: 70, scrap: 14, grub: 6, gear: { blade: 1, sack: 1, coat: 1, lantern: 1 }, since: { dig: 5, forage: 5 }, ranks: 2 });
  const slots = s.party[0].slots; slots[0] = { skill: 'kindle', rule: 'ready' }; slots[1] = { skill: 'bonk', rule: 'ready' }; slots[2] = { skill: 'frost', rule: 'ready' }; slots[3] = { skill: 'snack', rule: 'hurt' } as never; s.party[0].hp = maxHp(s);
}
