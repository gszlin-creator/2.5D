import { FOLK, type PersonId } from '../render/folk';
import { stocked } from '../render/larder';
import { citizen, doctor, gaolbird, madame, pell, vane, widow } from './cast';
import type { StopId } from './gloomreach';
import type { Extra } from './stage';

/* Who is about in Gloomreach, where they stand, and what they say. */

export type WhoId = 'hob' | 'marrow' | 'latch' | 'pell' | 'vane' | 'peep';
export interface Ask { ask: string; say: string[]; /** Something happens after the last line. */ then?: 'fireworks' }
export interface Who { name: string; trade: string; stop: StopId; hello: string[]; asks: Ask[]; bye: string }
export const WHO: Record<WhoId, Who> = {
  hob: { name: 'The Widow Hob', trade: 'Lamps and graves', stop: 'water', bye: 'Mind the fourth step.', hello: ['You came by water, then.', 'I have a boat, a shovel and an opinion. All three are for hire.'], asks: [
    { ask: 'What is this place?', say: ['Gloomreach. Grandest street in the kingdom, once.', 'Fell through the ground one night. Nobody up there has admitted it.'] },
    { ask: 'You light all the lamps?', say: ['Every one. Somebody has to, and the dark never tips.', 'I dig the graves as well. Same walk, same lantern.'] },
    { ask: 'Four husbands?', say: ['Four. Five funerals.', 'The second one came back for his hat.'] }] },
  marrow: { name: 'Doctor Marrow', trade: 'Surgeon, late of the army', stop: 'surgery', bye: 'Keep it clean. Or bring it back.', hello: ['Sit. No? Then stand there and bleed quietly.', 'Twenty years sawing for the army. I have lost very few. Mostly legs.'], asks: [
    { ask: 'Why work in the street?', say: ['The light is better, and so is the drainage.'] },
    { ask: 'Can you patch me up?', say: ['I can. I have never done a goblin.', 'How many of those do you need?'] },
    { ask: 'Whose blood is that?', say: ['It gets about. I stopped asking it.'] }] },
  latch: { name: 'Latch', trade: 'Prisoner, retired', stop: 'gaol', bye: 'Door is open. It always is now.', hello: ['Eleven years I had done. Nine to go.', 'Then the gaol fell down a hole and every door came open.'], asks: [
    { ask: 'Why did you stay?', say: ['Roof. Bed. No rent. Best cell in the place.', 'The gaoler left in a hurry. He left his keys.'] },
    { ask: 'What do the keys open?', say: ['Everything on this street, bar one.', 'That one I made a trap for instead.'] },
    { ask: 'What did you do?', say: ['Nothing they could find.'] }] },
  pell: { name: 'Ambrose Pell', trade: 'Fireworks, indoors', stop: 'overlook', bye: 'Stand well back! Further than that!', hello: ['Careful! That one is loaded. So is that one.', 'Eleven years of fireworks and not one evening they said yes.'], asks: [
    { ask: 'Light one.', say: ['Really? You are sure? Nobody ever says that.', 'Cover your ears. No, the other ones. They are enormous.'], then: 'fireworks' },
    { ask: 'What happened to your hair?', say: ['It went up. It has not come down.'] },
    { ask: 'Is this safe?', say: ['We live under a ceiling. So, no.'] }] },
  vane: { name: 'Countess Vane', trade: 'Duels, mostly over seats', stop: 'opera', bye: 'Do stand up straight.', hello: ['You are standing in my light, small person.', 'Eleven duels since the fall. All of them over the same box.'], asks: [
    { ask: 'Did you win?', say: ['I am the one still talking.'] },
    { ask: 'Teach me to fight.', say: ['With that? That is a kitchen knife.', 'Good. They never expect to be served.'] },
    { ask: 'What is playing tonight?', say: ['The same as every night. The tenor did not survive the fall.', 'We applaud the gap.'] }] },
  peep: { name: 'Madame Peep', trade: 'Faces, bought and sold', stop: 'opera', bye: 'You were never here. Neither was I.', hello: ['Darling. What an honest little face. We can fix that.'], asks: [
    { ask: 'You sell faces?', say: ['Bought, sold and borrowed. Never returned.', 'That gold one was a bishop.'] },
    { ask: 'What does yours look like?', say: ['Everyone asks. Several have seen it.', 'They are very quiet about it now.'] },
    { ask: 'What is my face worth?', say: ['With those teeth? Do not sell. Wait.'] }] },
};
const make: Record<WhoId, Extra['make']> = { hob: widow, marrow: doctor, latch: gaolbird, pell, vane, peep: madame }, who = (id: WhoId, x: number, z: number, turn: number): Extra => ({ id, make: make[id], x, z, turn, name: WHO[id].name, stop: WHO[id].stop }), odd = (id: PersonId, x: number, z: number, turn: number, more: Partial<Extra> = {}): Extra => ({ id: 'odd-' + id, make: FOLK[id], x, z, turn, ...more }), town = (n: number, x: number, z: number, turn: number, more: Partial<Extra> = {}): Extra => ({ id: 'town' + n, make: () => citizen(n), x, z, turn, ...more });
export const CROWD: Extra[] = [
  who('hob', 3.3, -1.8, 0.2), who('marrow', 3.45, -15.25, 0.3), who('latch', -5.6, -15.6, 0.1), who('pell', -0.9, -28.9, -2.8), who('vane', 5.9, -44.05, 0.4), who('peep', 10.55, -44.1, -0.35),
  // out for the evening. Not all of them are people, and nobody is rude about it
  town(0, 14.6, -15.7, -0.5), town(1, 16.0, -15.4, -1.2), odd('hob', -9.3, -15.7, 0.4), town(2, -2.6, -11.9, 3.0, { pace: 3.4 }), odd('latch', 9.7, -16.2, -0.3), town(3, -6.6, -33.4, 0.8), odd('tallow', -7.9, -33.0, 1.6), odd('dray', 14.75, -44.5, -0.4), town(4, 13.0, -34.0, -1.4), town(5, 13.9, -33.2, -2.2),
].map((e) => ({ ...e, make: stocked(e.id, e.make) }));
