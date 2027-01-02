import { did } from '../src/sim/agreed';
import { describe, expect, it } from 'vitest';
import { REGIONS, SKILLS, type SkillId } from '../src/sim/data';
import { type Event, type State, catchUp, challenge, makeEnemy, maxHp, missing, newGame, nextUp, settle, step, unlocked } from '../src/sim/engine';
import type { ItemId } from '../src/sim/hoard';
import { slots } from './duel';

/** Mid-fight with a Sexton who is about to start his big move, and nothing but these skills. */
function bout(hand: ItemId, ...four: SkillId[]) {
  const s = newGame(); Object.assign(s, { level: 9, mile: 5, cards: ['lean-on-it', 'timber', 'round-and-round', 'standing-very-still', 'tripwire'], learnt: ['slaps', 'stuck', 'drink'], things: [...s.things, hand] }); s.kit = { ...s.kit, hand };
  const f = s.party[0]; f.slots = slots(...four); f.hp = maxHp(s); s.mode = 'fight'; s.bossRun = true; s.enemy = makeEnemy('watchman', 5); s.enemy.hp = s.enemy.maxHp = 1e6; return s;
}
const run = (s: State, seconds: number) => Array.from({ length: Math.round(seconds * 10) }, () => step(s)).flat();
describe('the first batch of skills', () => {
  it('blocks a big move with a two-handed weapon, and the next swing pays', () => {
    const s = bout('pick', 'lean'), ev = run(s, 9), i = ev.findIndex((e) => e.t === 'foeHeavy'); expect(ev[i]).toMatchObject({ blocked: true });
    const plain = ev.find((e) => e.t === 'swing') as { amount: number }, next = ev.slice(i).find((e) => e.t === 'swing') as { amount: number }; expect(next.amount).toBeGreaterThan(plain.amount * 3.9);
  });
  it('does nothing for a skill that needs another weapon', () => { expect(run(bout('cleaver', 'lean', 'timber'), 9).some((e) => e.t === 'cast')).toBe(false); });
  it('fells a trapped foe at once, and an upright one slowly', () => { const s = bout('spade', 'timber'); s.enemy!.slow = 9; const a = run(s, 1).find((e) => e.t === 'cast') as { time: number }, b = run(bout('spade', 'timber'), 1).find((e) => e.t === 'cast') as { time: number }; expect([a.time, b.time]).toEqual([0.3, 1.5]); });
  it('goes round, and is dizzy', () => { const s = bout('spade', 'spin'); while (!step(s).some((e) => e.t === 'land')); s.enemy!.next = [99]; expect(run(s, 1.9).some((e) => e.t === 'swing')).toBe(false); expect(run(s, 1).some((e) => e.t === 'swing')).toBe(true); });
  it('leaves the weapon in, and wrenches it out', () => { const s = bout('spade', 'stuck'); while (!step(s).some((e) => e.t === 'land')); const ev = run(s, 6.2); const i = ev.findIndex((e) => e.t === 'wrench'); expect(i).toBeGreaterThan(0); expect(ev.slice(0, i).some((e) => e.t === 'swing')).toBe(false); });
  it('slaps in a set of five, and starts again after a big move', () => {
    const s = bout('wraps', 'slaps'); s.enemy!.next = [99]; const hits = run(s, 30).flatMap((e) => (e.t === 'land' ? [e.amount] : [])); expect(hits[4]).toBeGreaterThan(hits[3] * 3); expect(hits[5]).toBe(hits[0]);
    const q = bout('wraps', 'slaps'); while (q.party[0].slap !== 1) step(q); q.enemy!.next = [0]; step(q); expect(q.party[0].slap).toBe(0);
  });
  it('stands still, and then does the next thing twice', () => {
    const s = bout('wraps', 'still', 'bonk'); s.enemy!.next = [99]; s.party[0].cds.bonk = 4; const ev = run(s, 9), b = ev.filter((e) => e.t === 'land' && e.id === 'bonk') as { amount: number }[]; expect(ev.some((e) => e.t === 'land' && e.id === 'still')).toBe(true);
    const q = bout('wraps', 'bonk'), one = run(q, 3).find((e) => e.t === 'land') as { amount: number }; expect(b[0].amount).toBe(one.amount * 2);
  });
  it('takes the hit in full and pays it back double', () => { const s = bout('cleaver', 'drink'), ev = run(s, 8), hit = ev.find((e) => e.t === 'foeHeavy') as { amount: number }, back = ev.find((e) => e.t === 'spike') as { amount: number }; expect(back.amount).toBe(hit.amount * 2); });
  it('trips whatever starts a big move, with any weapon', () => { for (const hand of ['cleaver', 'spade', 'wraps'] as ItemId[]) { const ev = run(bout(hand, 'wire'), 8); expect(ev.some((e) => e.t === 'stagger'), hand).toBe(true); expect(ev.some((e) => e.t === 'foeHeavy'), hand).toBe(false); } });
  it('teaches what he has done, once', () => {
    const s = newGame(); Object.assign(s, { level: 9, mile: 8 }); s.mode = 'fight'; s.enemy = makeEnemy('crab', 8); s.enemy.hp = s.enemy.maxHp = 1e6; const f = s.party[0]; f.slots = [null, null, null, null]; f.hp = 1e5;
    const ev = run(s, 20).filter((e) => e.t === 'learn'); expect(ev).toEqual([{ t: 'learn', id: 'stuck', put: false }]); expect(unlocked(s, 'stuck')).toBe(true);
    const q = newGame(); q.mode = 'fight'; q.enemy = makeEnemy('cutpurse', 1); q.enemy.hp = 1; q.party[0].hp = 5; expect(run(q, 2).some((e) => e.t === 'learn' && e.id === 'drink')).toBe(true);
  });
  it('has an answer for every weapon to everything the first two bosses do', () => { expect(SKILLS.lean.rules[0]).toBe('counter'); const s = bout('pick', 'wire'); s.enemy = makeEnemy('ferryman', 10); expect(run(s, 9).some((e) => e.t === 'foeDrain')).toBe(false); });
  it('keeps what he knows through an old save', () => { const s = newGame(); s.learnt = ['coals', 'slaps']; settle(s); expect(s.learnt).toEqual(['coals', 'slaps']); void challenge; });
});

describe('what has to be won', () => {
  it('a form comes from a boss, the first goes on at once, and no point buys one', () => {
    const s = newGame(3); Object.assign(s, { level: 40, mile: 20, bossReady: true, place: 'rootvault', dives: Object.fromEntries(REGIONS.map((r) => [r.id, { deep: 20, land: 10 }])), beaten: { watchman: 1, ferryman: 1, toad: 1 } }); expect(s.forms).toEqual([]); challenge(s);
    let ev: Event[] = []; for (let i = 0; i < 9000 && s.mile === 20; i++) { s.party[0].hp = 1e9; if (s.enemy) s.enemy.hp = Math.min(s.enemy.hp, 5); ev = ev.concat(step(s)); }
    expect(s.mile).toBe(21); expect(s.forms).toEqual(['hob']); expect(s.form).toBe('hob'); expect(ev.filter((e) => e.t === 'form')).toEqual([{ t: 'form', id: 'hob' }]);
  });
  it('a night away brings no study notes: only bosses and people do', () => { const s = newGame(3); Object.assign(s, { level: 20, mile: 12 }); catchUp(s, 4 * 3600); expect(s.notes).toBe(0); });
  it('an older save keeps what its slots and its forms were worth', () => {
    const s = newGame(3) as ReturnType<typeof newGame> & { places?: number[]; rares?: string[] }; delete s.steps; delete s.forms; Object.assign(s, { level: 9, mile: 12, notes: 5, places: [1, 3, 5, 11], rares: ['x'], cards: ['hobgoblin', 'slow-to-cool'], form: 'hob' });
    settle(s); expect(s.steps).toEqual([1, 1, 2, 3]); expect(s.notes!).toBeGreaterThan(5 + 20 + 12); expect('places' in s).toBe(false); expect(s.forms).toEqual(['hob']); expect(s.form).toBe('hob'); expect(s.cards).toEqual(['slow-to-cool']);
    const t = newGame(3); Object.assign(t, { level: 30, mile: 61, dives: undefined, place: undefined }); settle(t); expect(t.forms).toEqual(['hob', 'fomor']);
  });
});

describe('the ribbon after a loss', () => {
  const lost = (o: Partial<State>, ...four: SkillId[]) => { const s = newGame(3); Object.assign(s, { level: 12, mile: 10, bossReady: true, beatenBy: 'ferryman' }, o); s.party[0].slots = slots(...four); return s; };
  it('offers the skill that was missing before anything else, then the next one, and dinner last', () => {
    const s = lost({}, 'kindle', 'bonk'); const first = nextUp(s)!; expect(first.skill).toBeDefined(); expect(missing(s, 'ferryman')!.skill).toBe(first.skill);
    s.party[0].slots = slots('kindle', 'bonk', 'guard'); expect(nextUp(s)).toMatchObject({ name: 'Pocket Sand', skill: 'sand' }); expect(missing(s, 'ferryman')!.how).toBe('learn');
    s.cards = ['pocket-sand']; expect(missing(s, 'ferryman')!.how).toBe('use'); s.party[0].slots = slots('kindle', 'sand', 'guard'); expect(nextUp(s)!.make!.what).toBe('supper');
  });
  it('suits what he is holding, and says so when that is the trouble', () => {
    const s = lost({ mile: 5, beatenBy: 'watchman', things: ['cleaver', 'pick'] }, 'kindle', 'bonk'); s.kit.hand = 'pick'; expect(nextUp(s)!.skill).toBe('lean');
    s.party[0].slots = slots('kindle', 'guard'); expect(nextUp(s)).toMatchObject({ skill: 'guard', hold: true, say: 'Needs a one-handed weapon' });
  });
  it('then a set he kept for that boss, and a broken weapon before dinner', () => {
    const s = lost({ mile: 5, beatenBy: 'watchman' }, 'kindle', 'guard'); s.sets = [{ name: '', four: ['pot-lid', 'headbutt', null, null], kit: { ...s.kit }, form: null, boss: 'watchman' }]; expect(nextUp(s)).toMatchObject({ set: 0, name: 'The Sexton' });
    s.sets[0].four = null; expect(nextUp(s)!.make!.what).toBe('supper'); Object.assign(s, { things: ['cleaver', 'club'], broken: ['club'], beaten: { watchman: 1 } }); s.kit = { ...s.kit, hand: 'club' }; expect(nextUp(s)!.make!.what).toBe('mend');
  });
  it('stays quiet until he has lost to the boss at the door', () => { const s = lost({}, 'kindle'); delete s.beatenBy; expect(nextUp(s)).toBeNull(); });
  it('stops being after a skill the moment he has it, however he came by it', () => {
    const s = lost({ level: 1 }); expect(unlocked(s, 'sand')).toBe(false); s.deeds = { sand: 4 }; did(s, 'sand', []); expect(unlocked(s, 'sand')).toBe(true); expect(s.freshSkills).toContain('pocket-sand'); const old = lost({ cards: ['pocket-sand'] }); expect(unlocked(old, 'sand')).toBe(true); // bought with a point before skills were found: still his
    s.wanted = 'pocket-sand'; settle(s); expect(s.wanted).toBeNull();
  });
});
