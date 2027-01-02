import { describe, expect, it } from 'vitest';
import { type SkillId, SKILLS } from '../src/sim/data';
import { type Event, type State, makeEnemy, newGame, step, unlocked } from '../src/sim/engine';
import { BITS, NAILS } from '../src/sim/agreed';
import { PAGE, kindOf, needs } from '../src/sim/library';

/** A fight against something that will not die and hardly hits, with these four and whatever else is asked. */
function fight(four: SkillId[], foe: Parameters<typeof makeEnemy>[0] = 'cutpurse', more: Partial<State> = {}) {
  const s = Object.assign(newGame(3), { level: 12, learnt: ['low', 'keep'], cards: ['last-straw'] }, more); s.mode = 'fight';
  s.enemy = Object.assign(makeEnemy(foe, 1), { hp: 1e7, maxHp: 1e7, dmg: 0.01 }); s.party[0].slots = four.map((skill) => ({ skill, rule: SKILLS[skill].rules.includes('counter') && skill !== 'low' ? 'counter' : 'ready' })); s.party[0].hp = 1e6;
  return s;
}
const run = (s: State, seconds: number) => { const ev: Event[] = []; for (let i = 0; i < seconds * 10; i++) ev.push(...step(s)); return ev; };
const lands = (ev: Event[], id: SkillId) => ev.filter((e): e is Extract<Event, { t: 'land' }> => e.t === 'land' && e.id === id);

describe('the skills agreed on 31 December', () => {
  it('files each where the cabinet said it would be', () => {
    expect(['rusty-nail', 'low-blow', 'souvenir', 'last-straw'].map(needs)).toEqual(['one', 'one', 'one', 'one']); expect(needs('wind-up-rat')).toBeNull();
    expect(unlocked(newGame(), 'nail') && unlocked(newGame(), 'rat')).toBe(true); expect(unlocked(newGame(), 'low') || unlocked(newGame(), 'keep') || unlocked(newGame(), 'straw')).toBe(false);
    expect(kindOf(PAGE['low-blow'])).toBe('payoff'); expect(PAGE['last-straw'].from).toBe('tree');
  });
  it('Rusty Nail leaves up to five nails, and a Headbutt drives them all in', () => {
    const s = fight(['nail']); run(s, 30); expect(s.enemy!.nails).toBe(NAILS); expect(lands(run(s, 5), 'nail')).toHaveLength(0);
    const bare = lands(run(fight(['bonk']), 3), 'bonk')[0].amount; s.party[0].slots = [{ skill: 'bonk', rule: 'ready' }];
    expect(lands(run(s, 3), 'bonk')[0].amount).toBeGreaterThan(bare * 2); expect(s.enemy!.nails).toBe(0);
  });
  it('Low Blow waits for a wind-up, lands three times as hard there, and does not stop the move', () => {
    const s = fight(['low'], 'watchman'); s.party[0].slots[0]!.rule = 'counter'; const ev = run(s, 12), [hit] = lands(ev, 'low');
    expect(hit.flare).toBe(true); expect(ev.some((e) => e.t === 'foeHeavy')).toBe(true); expect(ev.some((e) => e.t === 'stagger')).toBe(false);
    const q = fight(['low']); expect(lands(run(q, 3), 'low')[0].amount * 2.5).toBeLessThan(hit.amount);
  });
  it('teaches Low Blow after ten blows on a foe winding up, and Souvenir after ten blocks', () => {
    const s = fight(['guard'], 'watchman', { learnt: [] }); const ev = run(s, 140);
    expect(ev.filter((e) => e.t === 'learn').map((e) => e.t === 'learn' && e.id).sort()).toEqual(['keep', 'low']);
  });
  it('Souvenir needs a blocked big move, and what it does depends on whose bit it is', () => {
    const none = fight(['keep'], 'watchman'); expect(lands(run(none, 20), 'keep')).toHaveLength(0);
    const s = fight(['guard', 'keep'], 'watchman'), ev = run(s, 12); expect(lands(ev, 'keep')).toHaveLength(1); expect(ev.some((e) => e.t === 'land' && e.id === 'keep' && e.left?.includes('trapped'))).toBe(true);
    const m = fight(['guard', 'keep'], 'moth'); run(m, 30); expect(lands(run(m, 0), 'keep')).toHaveLength(0);
    for (const [foe, b] of Object.entries(BITS)) { expect(b.name.length, foe).toBeGreaterThan(3); expect(b.text.length, foe).toBeGreaterThan(8); }
  });
  it('Last Straw sets off the weapon’s own skill, then his swings are feeble and Scrapping is quick', () => {
    const s = fight(['straw'], 'cutpurse', { things: ['cleaver', 'merchant', 'sock'] }); s.kit.hand = 'sock'; s.party[0].coins = 20; s.party[0].rests = { sock: 40 };
    const ev = run(s, 2); expect(lands(ev, 'straw')).toHaveLength(1); expect(ev.some((e) => e.t === 'land' && e.gift === 'sock')).toBe(true); expect(s.party[0].snapped).toBeGreaterThan(5);
    const feeble = run(s, 3).filter((e) => e.t === 'swing').map((e) => (e.t === 'swing' ? e.amount : 0)), plain = run(fight([]), 3).filter((e) => e.t === 'swing').map((e) => (e.t === 'swing' ? e.amount : 0));
    expect(Math.max(...feeble)).toBeLessThan(Math.min(...plain));
  });
  it('the Wind-Up Rat gnaws until it winds down, and other skills wind it up', () => {
    const alone = run(fight(['rat']), 15).filter((e) => e.t === 'spike').length, wound = run(fight(['rat', 'nail']), 15).filter((e) => e.t === 'spike').length;
    expect(alone).toBeGreaterThan(4); expect(alone).toBeLessThan(8); expect(wound).toBeGreaterThan(alone + 3);
  });
});
