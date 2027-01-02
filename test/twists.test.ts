import { describe, expect, it } from 'vitest';
import { FOES, type SkillId, TWISTS } from '../src/sim/data';
import { knackOf } from '../src/sim/cards';
import { type Event, type State, makeEnemy, missing, newGame, restOf, setTwist, step, stops, tap, twist } from '../src/sim/engine';
import { bigMoves } from '../src/sim/advice';
import { has } from '../src/sim/cards';
import { MORE, PEPPER, PLATE, SHROOM } from '../src/sim/found';

const THIRTEEN: SkillId[] = ['pepper', 'log', 'hole', 'rites', 'shroom', 'knock', 'prop', 'seed', 'plate', 'ringer', 'miracle', 'bigger', 'jackpot'];
/** A fight against something that will not die and hardly hits. `tw` picks a twist at mark 3 (no habit yet); `habit` puts the skill at mark 5 with no twist picked. */
function fight(four: SkillId[], o: { foe?: Parameters<typeof makeEnemy>[0]; tw?: [SkillId, 0 | 1]; habit?: SkillId; hp?: number } = {}) {
  const s = Object.assign(newGame(3), { level: 12, learnt: [...THIRTEEN, 'coals', 'guard', 'kindle', 'frost', 'bonk'] }); s.mode = 'fight';
  s.enemy = Object.assign(makeEnemy(o.foe ?? 'cutpurse', 1), { hp: o.hp ?? 1e7, maxHp: 1e7, dmg: 0.01 }); s.party[0].slots = four.map((skill) => ({ skill, rule: skill === 'hole' || skill === 'guard' ? 'counter' : 'ready' })); s.party[0].hp = 1e6;
  if (o.tw) { s.used = { [o.tw[0]]: 100 }; s.twists = { [o.tw[0]]: o.tw[1] }; } if (o.habit) s.used = { [o.habit]: 480 };
  return s;
}
const run = (s: State, seconds: number) => { const ev: Event[] = []; for (let i = 0; i < Math.round(seconds * 10); i++) ev.push(...step(s)); return ev; };
const lands = (ev: Event[], id: SkillId) => ev.filter((e): e is Extract<Event, { t: 'land' }> => e.t === 'land' && e.id === id);
const still = (s: State) => { s.party[0].swing = 1e6; return s; };

describe('twists and habits of the thirteen', () => {
  it('has two twists and a habit written for each, and a twist is asked for by mark', () => {
    for (const k of THIRTEEN) { expect(TWISTS[k]?.length, k).toBe(2); expect(knackOf(k)?.line, k).toBeTruthy(); }
    const s = fight(['pepper'], { tw: ['pepper', 1] }); expect(twist(s, 'pepper')).toBe(1); s.used = { pepper: 10 }; expect(twist(s, 'pepper')).toBeUndefined();
  });
  it('Mild Pepper: Seeds In burns as long as the trap, Hot Breath starts the time again, Not So Mild burns for six', () => {
    const a = fight(['pepper'], { tw: ['pepper', 0] }); a.enemy!.slow = 12; run(a, 1.2); expect(a.enemy!.burn).toBeGreaterThan(9);
    const b = still(fight(['pepper'], { tw: ['pepper', 1] })); run(b, 3); const low = b.enemy!.burn; expect(low).toBeLessThan(PEPPER.burn - 1); b.party[0].swing = 0; run(b, 0.3); expect(b.enemy!.burn).toBeGreaterThan(low + 1);
    const c = still(fight(['pepper'], { habit: 'pepper' })); run(c, 1); expect(c.enemy!.burn).toBeGreaterThan(PEPPER.burn);
  });
  it('Kindling: Green Wood makes the next attack miss, Stacked Neatly halves the next fire skill’s rest, Dry Store goes to four', () => {
    const a = fight(['log'], { tw: ['log', 0] }); a.enemy!.burn = 8; a.enemy!.burnPower = 5; const ev = run(a, 3); expect(ev.some((e) => e.t === 'foeSwing' && e.missed)).toBe(true);
    const b = still(fight(['log', 'kindle'], { tw: ['log', 1] })); b.party[0].cds.kindle = 1e3; b.enemy!.burn = 8; b.enemy!.burnPower = 1e9; run(b, 1.5); expect(b.party[0].stacked).toBe(true); b.party[0].cds.kindle = 0; b.party[0].cds.log = 1e3; run(b, 1); expect(b.party[0].stacked).toBeUndefined(); expect(b.party[0].cds.kindle).toBeLessThan(5);
    const c = still(fight(['log'], { habit: 'log' })), d = still(fight(['log'])); for (const x of [c, d]) { x.enemy!.burn = 8; x.enemy!.burnPower = 1e9; run(x, 1.5); } expect(c.enemy!.burnPower / d.enemy!.burnPower).toBeCloseTo(MORE.cap / 3, 1);
  });
  it('Shortcut: Back Door slips a red move, Dug It Earlier leaves a trap, Knows the Way comes back sooner', () => {
    const a = still(fight(['hole'], { foe: 'ferryman', tw: ['hole', 0] })); const red = (s: State) => { const ev: Event[] = []; for (let i = 0; i < 400; i++) { const now = step(s); if (now.some((e) => e.t === 'foeCast' && e.kind === 'heavy')) s.party[0].cds.hole = 0; ev.push(...now); } return ev.filter((e): e is Extract<Event, { t: 'foeHeavy' }> => e.t === 'foeHeavy'); };
    const heavy = red(a); expect(heavy.length).toBeGreaterThan(0); expect(heavy.every((h) => h.missed)).toBe(true); expect(a.enemy!.stagger).toBe(0);
    const plain = still(fight(['hole'], { foe: 'ferryman' })); expect(red(plain).some((h) => h.missed)).toBe(false);
    const b = still(fight(['hole'], { foe: 'ferryman', tw: ['hole', 1] })); let trapped = false; for (let i = 0; i < 400 && !trapped; i++) { const e2 = step(b); if (lands(e2, 'hole').length) trapped = b.enemy!.slow >= MORE.dug - 0.2; } expect(trapped).toBe(true);
    const rest = (s: State) => { for (let i = 0; i < 400; i++) if (lands(step(s), 'hole').length) return s.party[0].cds.hole!; return -1; };
    const c = rest(still(fight(['hole'], { foe: 'ferryman', habit: 'hole' }))), d = rest(still(fight(['hole'], { foe: 'ferryman' }))); expect(d).toBeGreaterThan(0); expect(c).toBeLessThan(d - 1);
  });
  it('Last Rites: Second Reading counts a burning foe, Amen holds the trap, Large Print reads faster', () => {
    const a = still(fight(['rites'], { tw: ['rites', 0] })); a.enemy!.burn = 20; expect(lands(run(a, 2), 'rites')[0].flare).toBe(true);
    const b = still(fight(['rites'], { tw: ['rites', 1] })), p = still(fight(['rites'])); b.enemy!.slow = p.enemy!.slow = 20; run(b, 2); run(p, 2); expect(b.enemy!.slow - p.enemy!.slow).toBeCloseTo(MORE.amen, 1);
    const when = (s: State) => { for (let i = 0; i < 40; i++) if (lands(step(s), 'rites').length) return i; return 99; }; expect(when(still(fight(['rites'], { habit: 'rites' })))).toBeLessThan(when(still(fight(['rites']))));
  });
  it('Bad Mushroom: We Agreed repeats one skill at half, Your Half dodges every other swing, Acquired Taste lasts seven', () => {
    const a = still(fight(['shroom', 'bonk'], { tw: ['shroom', 0] })); a.party[0].cds.bonk = 1.2; const ev = run(a, 4), hit = lands(ev, 'bonk')[0], again = ev.filter((e): e is Extract<Event, { t: 'spike' }> => e.t === 'spike'); expect(again.length).toBe(1); expect(again[0].amount / hit.amount).toBeCloseTo(MORE.echo, 1);
    const b = still(fight(['shroom'], { tw: ['shroom', 1] })); b.party[0].hp = 100; const sw = run(b, SHROOM.time - 0.5).filter((e): e is Extract<Event, { t: 'foeSwing' }> => e.t === 'foeSwing'); expect(sw.length).toBeGreaterThan(1); expect(sw.filter((x) => x.missed).length).toBeGreaterThanOrEqual(Math.floor(sw.length / 2));
    const c = still(fight(['shroom'], { habit: 'shroom' })); run(c, 1); expect(c.party[0].double).toBeGreaterThan(SHROOM.time);
  });
  it('Wake the Neighbours: the hands hit when they let go, a blocked red move is a knock, Regulars start one in', () => {
    const a = still(fight(['knock'], { tw: ['knock', 0] })); a.party[0].cds.knock = 0; const ev = run(a, 1); a.party[0].cds.knock = 1e3; ev.push(...run(a, 6)); expect(ev.filter((e) => e.t === 'spike').length).toBe(1); expect(a.enemy!.grip).toBeUndefined();
    const b = still(fight(['knock', 'guard'], { foe: 'ferryman', tw: ['knock', 1] })); b.party[0].cds.knock = 1e6; let hands = 0; for (let i = 0; i < 600 && !hands; i++) { const e2 = step(b); if (e2.some((e) => e.t === 'foeHeavy' && e.blocked)) hands = b.enemy!.hands ?? 0; } expect(hands).toBe(1);
    const c = still(fight(['knock'], { habit: 'knock' })); run(c, 1); expect(c.enemy!.hands).toBe(2);
  });
  it('Load-Bearing: lumps pin, or feed the fire, and One More Prop drops them faster', () => {
    const a = still(fight(['prop'], { tw: ['prop', 0] })); let pinned = false; for (let i = 0; i < 80; i++) { const e2 = step(a); if (lands(e2, 'prop').some((l) => !l.flare)) pinned = a.enemy!.slow > 0; } expect(pinned).toBe(true);
    const b = still(fight(['prop'], { tw: ['prop', 1] })), p = still(fight(['prop'])); for (const x of [b, p]) { x.enemy!.burn = 1e3; x.enemy!.burnPower = 0; run(x, 10); } expect(b.enemy!.burn - p.enemy!.burn).toBeGreaterThanOrEqual(MORE.dust * 2 - 0.01);
    const n = (s: State) => lands(run(s, 14), 'prop').filter((l) => !l.flare).length; expect(n(still(fight(['prop'], { habit: 'prop' })))).toBeGreaterThan(n(still(fight(['prop']))));
  });
  it('Gone to Seed: grows on a burn, traps at half size, and Green Fingers grows faster', () => {
    const a = still(fight(['seed'], { tw: ['seed', 0] })); a.enemy!.burn = 1e3; a.enemy!.burnPower = 0; expect(run(a, 8).some((e) => e.t === 'grew')).toBe(true);
    const b = fight(['seed'], { tw: ['seed', 1] }); let held = false; for (let i = 0; i < 300 && !held; i++) if (step(b).some((e) => e.t === 'grew' && e.size === 2)) held = b.enemy!.slow > 0; expect(held).toBe(true);
    const n = (s: State) => run(s, 5).filter((e) => e.t === 'grew').length; expect(n(fight(['seed'], { habit: 'seed' }))).toBeGreaterThan(n(fight(['seed'])));
  });
  it('Collection Plate: the foe’s hits are coins too, a full plate staggers, Deep Plate holds longer', () => {
    const a = still(fight(['plate'], { tw: ['plate', 0] })); a.party[0].hp = 100; expect(run(a, 4).some((e) => e.t === 'coin')).toBe(true);
    const b = fight(['plate'], { tw: ['plate', 1] }); run(b, 0.6); b.party[0].plate!.coins = PLATE.most; expect(run(b, 6).some((e) => e.t === 'stagger')).toBe(true);
    const c = still(fight(['plate'], { habit: 'plate' })); run(c, 0.6); expect(c.party[0].plate!.left).toBeGreaterThan(PLATE.time);
  });
  it('Dead Ringer: Prickly staggers, Good Likeness draws swings, Spare Hat takes three', () => {
    const a = still(fight(['ringer'], { foe: 'ferryman', tw: ['ringer', 0] })); let ok = false; for (let i = 0; i < 600 && !ok; i++) { const e2 = step(a); if (e2.some((e) => e.t === 'foeHeavy' && e.missed)) ok = e2.some((e) => e.t === 'stagger'); } expect(ok).toBe(true);
    const b = still(fight(['ringer'], { tw: ['ringer', 1] })); const sw = run(b, 8).filter((e): e is Extract<Event, { t: 'foeSwing' }> => e.t === 'foeSwing'); expect(sw.filter((x) => x.missed).length).toBeGreaterThanOrEqual(2);
    const c = still(fight(['ringer'], { habit: 'ringer' })); run(c, 1.5); expect(c.party[0].ringer).toBe(MORE.hats);
  });
  it('Miracle: up with his skills rested, or with the foe staggered, and Regular Miracle rests a minute', () => {
    const fall = (s: State) => { s.party[0].cds.bonk = 50; s.party[0].hp = 0; return run(s, 0.2); };
    const a = still(fight(['miracle', 'bonk'], { tw: ['miracle', 0] })); fall(a); expect(a.party[0].hp).toBeGreaterThan(0); expect(a.party[0].cds.bonk).toBeLessThan(1);
    const b = still(fight(['miracle', 'bonk'], { tw: ['miracle', 1] })); expect(fall(b).some((e) => e.t === 'stagger')).toBe(true); expect(b.party[0].cds.bonk).toBeGreaterThan(40);
    const c = still(fight(['miracle'], { habit: 'miracle' })); fall(c); expect(c.party[0].cds.miracle).toBeLessThanOrEqual(MORE.miracle);
  });
  it('Bigger Fish: holds the foe, or rings again after a kill, and Dinner Is Served rings faster', () => {
    const a = still(fight(['bigger'], { tw: ['bigger', 0] })); run(a, 3); expect(a.enemy!.slow).toBeGreaterThan(0);
    const b = still(fight(['bigger'], { tw: ['bigger', 1], hp: 1 })); b.mile = 1; let rest = -1; for (let i = 0; i < 60 && rest < 0; i++) if (lands(step(b), 'bigger').length) rest = b.party[0].cds.bigger ?? 0; expect(rest).toBe(0);
    const when = (s: State) => { for (let i = 0; i < 60; i++) if (lands(step(s), 'bigger').length) return i; return 99; }; expect(when(still(fight(['bigger'], { habit: 'bigger' })))).toBeLessThan(when(still(fight(['bigger']))));
  });
  it('Jackpot: Hold keeps a reel for one pull, Pays Out hurries the others, Loaded rests less', () => {
    const a = still(fight(['jackpot'], { tw: ['jackpot', 0] })); a.enemy!.burn = 1.2; run(a, 1.6); expect(a.party[0].reels).toBe(1); a.party[0].cds.jackpot = 0; expect(a.enemy!.burn).toBe(0); const ev = run(a, 1.5); expect(lands(ev, 'jackpot').length).toBe(1); expect(lands(ev, 'jackpot')[0].amount).toBeGreaterThan(0); expect(a.party[0].reels).toBeUndefined(); expect(tap(a, 'jackpot')).toBe(false);
    const b = still(fight(['jackpot', 'bonk'], { tw: ['jackpot', 1] })); Object.assign(b.enemy!, { burn: 50, slow: 50, stagger: 50 }); b.party[0].cds.bonk = 40; run(b, 1.2); expect(b.party[0].cds.bonk).toBeLessThan(40 - MORE.pays);
    const c = still(fight(['jackpot'], { habit: 'jackpot' })), d = still(fight(['jackpot'])); for (const x of [c, d]) { x.enemy!.burn = 50; run(x, 1.5); } expect(d.party[0].cds.jackpot! - c.party[0].cds.jackpot!).toBeGreaterThan(MORE.loaded - 1.5);
  });
  it('a save made before the twists carries on, and a fight saved mid-twist reads back', () => {
    const s = fight(['shroom', 'jackpot', 'knock', 'plate'], { tw: ['knock', 0] }); run(s, 5); const back = JSON.parse(JSON.stringify(s)) as State; expect(back).toEqual(s); run(back, 20); expect(back.party[0].hp).toBeGreaterThan(0);
    const old = fight(['pepper', 'log', 'seed', 'prop']); delete old.twists; run(old, 20); expect(JSON.parse(JSON.stringify(old))).toEqual(old);
  });
  it('Shortcut answers a red move only with Back Door, wherever the game says what answers what', () => {
    const met = (s: State) => bigMoves(s, 'ferryman').find((m) => m.kind === 'heavy')!.met, plain = fight(['hole']), dug = fight(['hole'], { tw: ['hole', 1] }), door = fight(['hole'], { tw: ['hole', 0] });
    expect([met(plain), met(dug), met(door)]).toEqual([false, false, true]); expect(stops(plain, 'hole', 'channel')).toBe(true); expect(stops(door, 'hole', 'channel')).toBe(true);
    expect(missing(plain, 'ferryman')?.kind).toBe('heavy'); expect(missing(door, 'ferryman')).toBeNull(); door.used = { hole: 10 }; expect(met(door)).toBe(false);
  });
  it('the rest a habit takes off is the rest the medal shows', () => {
    const s = still(fight(['jackpot'], { habit: 'jackpot' })), d = fight(['jackpot']); d.used = { jackpot: 479 }; expect(restOf(d, 'jackpot') - restOf(s, 'jackpot')).toBeGreaterThanOrEqual(MORE.loaded);
    s.enemy!.burn = 50; s.party[0].begun = ['jackpot']; const ev = step(s); expect(ev.some((e) => e.t === 'cast')).toBe(true); expect(s.party[0].cds.jackpot).toBeCloseTo(restOf(s, 'jackpot'), 0);
    expect(restOf(fight(['miracle'], { habit: 'miracle' }), 'miracle')).toBe(MORE.miracle);
  });
  it('Last Rites goes off by itself on a burning foe with Second Reading', () => {
    const go = (tw?: [SkillId, 0 | 1]) => { const s = still(fight(['rites'], { tw })); s.party[0].slots[0]!.rule = 'trapped'; s.enemy!.burn = 20; return lands(run(s, 2), 'rites').length; }; expect(go()).toBe(0); expect(go(['rites', 0])).toBe(1);
  });
  it('a save from 0.40 past marks 3 and 5 has its habits at once and a twist to pick', () => {
    const s = JSON.parse(JSON.stringify(fight(['hole', 'jackpot', 'knock', 'shroom']))) as State; delete s.twists; s.used = { hole: 130, jackpot: 546, knock: 750, pepper: 99 };
    for (const k of ['loaded', 'regulars']) expect(has(s, k), k).toBe(true); expect(has(s, 'knows-the-way')).toBe(false);
    expect(twist(s, 'hole')).toBeUndefined(); expect(setTwist(s, 'pepper', 0)).toBe(false); expect(setTwist(s, 'hole', 0)).toBe(true); expect(twist(s, 'hole')).toBe(0); run(s, 20); expect(s.party[0].hp).toBeGreaterThan(0);
  });
  it('Back Door against the Sexton’s depth 20 move: it misses, and he is not buried', () => {
    const go = (which?: 0 | 1) => { const s = still(fight(['hole'], which === undefined ? {} : { tw: ['hole', which] })); s.mile = 20; s.enemy = Object.assign(makeEnemy('watchman', 20), { hp: 1e7, maxHp: 1e7, dmg: 0.01 }); s.enemy.next = FOES.watchman.casts.map((c) => (c.trick === 'sized' ? 0.1 : 1e9)); const ev = run(s, 4); return [ev.some((e) => e.t === 'foeHeavy' && e.missed), ['buried', 'dugOut'].map((id) => ev.some((e) => e.t === 'trick' && e.id === id)), s.party[0].buried !== undefined].flat(); };
    // without it he is buried, and the Shortcut is his way out; with it he was never in the ground
    expect(go()).toEqual([false, true, true, false]); expect(go(0)).toEqual([true, false, false, false]);
  });
});
