import { describe, expect, it } from 'vitest';
import { LATER, type SkillId, SKILLS, SKILL_IDS } from '../src/sim/data';
import { type Event, type State, found, makeEnemy, maxHp, newGame, step, tap, unlocked, catchUp } from '../src/sim/engine';
import { JACKPOT, KNOCK, LOG, MIRACLE, PLATE, PROP, RINGER, SEED, SHROOM, reels } from '../src/sim/found';
import { PAGE, folderOf, siteOf } from '../src/sim/library';

const THIRTEEN: SkillId[] = ['pepper', 'log', 'hole', 'rites', 'shroom', 'knock', 'prop', 'seed', 'plate', 'ringer', 'miracle', 'bigger', 'jackpot'];
/** A fight against something that will not die and hardly hits, with these four. */
function fight(four: SkillId[], foe: Parameters<typeof makeEnemy>[0] = 'cutpurse', more: Partial<State> = {}) {
  const s = Object.assign(newGame(3), { level: 12, learnt: [...THIRTEEN, 'coals'] }, more); s.mode = 'fight';
  s.enemy = Object.assign(makeEnemy(foe, 1), { hp: 1e7, maxHp: 1e7, dmg: 0.01 }); s.party[0].slots = four.map((skill) => ({ skill, rule: skill === 'hole' ? 'counter' : 'ready' })); s.party[0].hp = 1e6;
  return s;
}
const run = (s: State, seconds: number) => { const ev: Event[] = []; for (let i = 0; i < seconds * 10; i++) ev.push(...step(s)); return ev; };
const lands = (ev: Event[], id: SkillId) => ev.filter((e): e is Extract<Event, { t: 'land' }> => e.t === 'land' && e.id === id);

describe('the thirteen found in the depths', () => {
  it('puts one at depths 10, 20 and 30 of every place, and two early in Rootvault', () => {
    const at = (k: SkillId) => `${SKILLS[k].at!.place} ${SKILLS[k].at!.depth}`;
    const all = ['chapel 10', 'chapel 20', 'chapel 30', 'pit 10', 'pit 20', 'pit 30', 'rootvault 10', 'rootvault 20', 'rootvault 3', 'rootvault 30', 'rootvault 5', 'undercroft 20', 'undercroft 30'], now = THIRTEEN.filter((k) => !LATER.includes(k)); for (const k of now) expect(all, k).toContain(at(k)); expect(new Set(now.map(at)).size).toBe(now.length); for (const k of LATER) expect(SKILLS[k].at!.depth, k).toBe(999);
    expect(at('frenzy')).toBe('undercroft 10'); for (const k of THIRTEEN) { expect(!!SKILLS[k].rumour, k).toBe(!LATER.includes(k)); expect(SKILL_IDS).toContain(k); }
    expect(['mild-pepper', 'kindling'].map((p) => PAGE[p].file)).toEqual(['arson', 'arson']); expect(['last-rites', 'collection-plate'].map((p) => PAGE[p].file)).toEqual(['unarmed', 'unarmed']);
    expect(['bad-mushroom', 'gone-to-seed', 'wake-the-neighbours', 'dead-ringer', 'miracle'].every((p) => PAGE[p].file === 'mend')).toBe(true); expect(['shortcut', 'load-bearing', 'jackpot', 'bigger-fish'].every((p) => PAGE[p].file === 'tinker')).toBe(true);
    expect(siteOf(PAGE['dead-ringer'])).toEqual({ place: 'rootvault', depth: 30 }); expect(folderOf('last-rites')).toBeTruthy();
  });
  it('is found by reaching its depth, and an old save keeps Tantrum', () => {
    const s = newGame(); s.learnt = ['frenzy']; s.dives.rootvault = { ...s.dives.chapel, deep: 5, land: 5 }; found(s, []); expect(unlocked(s, 'pepper')).toBe(true); expect(unlocked(s, 'log')).toBe(true); expect(unlocked(s, 'shroom')).toBe(false); expect(unlocked(s, 'frenzy')).toBe(true);
  });
  it('Mild Pepper lights a quick fire and Kindling feeds it, up to three times as hot', () => {
    const s = fight(['pepper']); const ev = run(s, 1.5); expect(lands(ev, 'pepper')[0].amount).toBeGreaterThan(0); expect(s.enemy!.burn).toBeGreaterThan(2);
    const k = fight(['log']); run(k, 3); expect(lands(run(k, 1), 'log')).toEqual([]); expect(tap(k, 'log')).toBe(false); // nothing to feed
    k.enemy!.burn = 4; k.enemy!.burnPower = 10; const was = k.enemy!.burn; run(k, 1); expect(k.enemy!.burn).toBeGreaterThan(was); expect(k.enemy!.burnPower).toBeCloseTo(10 * LOG.hotter); run(k, 40); expect(k.enemy!.burn).toBeLessThanOrEqual(LOG.most); expect(k.enemy!.burnPower).toBeLessThan(10 * LOG.hotter ** 12);
  });
  it('Shortcut waits for a violet move, breaks it and staggers', () => {
    const s = fight(['hole'], 'ferryman'); const ev = run(s, 30); expect(lands(ev, 'hole').length).toBeGreaterThan(0); expect(lands(ev, 'hole').every((l) => l.flare)).toBe(true); expect(ev.some((e) => e.t === 'broken')).toBe(true);
  });
  it('Last Rites hits a trapped foe two and a half times as hard', () => {
    const a = fight(['rites']), b = fight(['rites']); b.enemy!.slow = 20; const x = lands(run(a, 2), 'rites')[0], y = lands(run(b, 2), 'rites')[0]; expect(y.flare).toBe(true); expect(x.flare).toBe(false); expect(y.amount / x.amount).toBeGreaterThan(2);
  });
  it('Bad Mushroom heals, and for a while every swing lands twice', () => {
    const s = fight(['shroom']); s.party[0].hp = 10; const ev = run(s, 1 + SHROOM.time); expect(s.party[0].hp).toBeGreaterThan(10 + maxHp(s) * 0.25); const twins = ev.filter((e) => e.t === 'swing' && e.twin).length; expect(twins).toBeGreaterThan(1);
    expect(run(s, 4).some((e) => e.t === 'swing' && e.twin)).toBe(false);
  });
  it('Wake the Neighbours holds longer each time in the same fight', () => {
    const s = fight(['knock']); run(s, 1.2); const first = s.enemy!.slow; expect(first).toBeGreaterThan(KNOCK.hold - 1); s.party[0].cds.knock = 0; s.enemy!.slow = 0; run(s, 1.2); expect(s.enemy!.slow).toBeGreaterThan(first + 1); expect(s.enemy!.hands).toBe(2);
  });
  it('Load-Bearing drops a slab, then a lump every few seconds for the rest of the fight', () => {
    const s = fight(['prop']); const ev = run(s, 2 + PROP.every * 3), all = lands(ev, 'prop'); expect(all[0].flare).toBe(true); expect(all.length).toBeGreaterThanOrEqual(3); expect(all[1].flare).toBe(false); expect(all[1].amount).toBeLessThan(all[0].amount);
    s.party[0].cds.prop = 0; expect(tap(s, 'prop')).toBe(false); // the roof is already coming down
  });
  it('Gone to Seed grows with his hits, heals him, and bursts at full size', () => {
    const s = fight(['seed']); s.party[0].hp = 100; const ev = run(s, 40), grew = ev.filter((e) => e.t === 'grew').length; expect(grew).toBeGreaterThan(0); expect(grew % (SEED.sizes - 1)).toBe(0); const burst = lands(ev, 'seed').filter((l) => l.flare); expect(burst.length).toBeGreaterThan(0); expect(s.party[0].hp).toBeGreaterThan(100);
  });
  it('Collection Plate counts his hits for five seconds, then lands harder for every coin', () => {
    const s = fight(['plate']); const ev = run(s, 1.5 + PLATE.time), coins = ev.filter((e) => e.t === 'coin').length, hit = lands(ev, 'plate').find((l) => l.flare)!; expect(coins).toBeGreaterThan(1); expect(hit.amount).toBeGreaterThan(0); expect(s.party[0].plate).toBeUndefined();
    const idle = fight(['plate']); idle.party[0].swing = 99; const none = lands(run(idle, 1.5 + PLATE.time), 'plate').find((l) => l.flare)!; expect(hit.amount).toBeGreaterThan(none.amount);
  });
  it('he lies where he fell for a second before the Miracle, and nothing acts while he does, here or away', () => {
    const s = fight(['miracle']); s.enemy!.dmg = 1e5; s.party[0].hp = 50; let n = 0; while (!step(s).some((e) => e.t === 'risen') && n++ < 100); expect(s.party[0].laid).toBe(MIRACLE.lie);
    const e = s.enemy!, was = JSON.stringify([e, s.party[0].hp, s.party[0].cds]); for (let i = 0; i < 9; i++) { expect(step(s)).toEqual([]); expect(JSON.stringify([e, s.party[0].hp, s.party[0].cds])).toBe(was); }
    step(s); expect(s.party[0].laid).toBeUndefined(); const b = fight(['miracle']); b.enemy!.dmg = 1e5; b.party[0].hp = 50; catchUp(b, 3); expect((b.used?.miracle ?? 0)).toBe(1);
  });
  it('Dead Ringer takes the next two big blows and no more', () => {
    const s = fight(['ringer'], 'watchman'); s.enemy!.dmg = 5; const ev = run(s, 39), big = ev.filter((e): e is Extract<Event, { t: 'foeHeavy' }> => e.t === 'foeHeavy'); expect(big.length).toBeGreaterThan(RINGER); expect(big.slice(0, RINGER).every((b) => b.amount === 0 && b.missed)).toBe(true); expect(big[RINGER].amount).toBeGreaterThan(0);
  });
  it('Miracle gets him up once, then rests', () => {
    const s = fight(['miracle']); s.enemy!.dmg = 1e5; s.party[0].hp = 50; const ev = run(s, 5); expect(ev.filter((e) => e.t === 'risen').length).toBe(1); expect(ev.some((e) => e.t === 'down')).toBe(true); expect(MIRACLE.rest).toBeGreaterThan(60);
    const t = fight(['miracle']); expect(tap(t, 'miracle')).toBe(false); const none = fight(['pepper']); none.enemy!.dmg = 1e5; none.party[0].hp = 50; expect(run(none, 5).some((e) => e.t === 'risen')).toBe(false);
  });
  it('Bigger Fish is one enormous bite', () => { const s = fight(['bigger', 'rites']); const ev = run(s, 4); expect(lands(ev, 'bigger')[0].amount).toBeGreaterThan(lands(ev, 'rites')[0].amount * 2); });
  it('Jackpot pays by the reels and is held back with none lit', () => {
    const s = fight(['jackpot']); expect(lands(run(s, 4), 'jackpot')).toEqual([]); expect(tap(s, 'jackpot')).toBe(false);
    const pay = (set: (e: NonNullable<State['enemy']>) => void) => { const q = fight(['jackpot']); set(q.enemy!); const n = reels(q.party[0], q.enemy!); return { n, l: lands(run(q, 2), 'jackpot')[0] }; };
    const one = pay((e) => { e.burn = 30; }), two = pay((e) => { e.burn = 30; e.slow = 30; }), three = pay((e) => { e.burn = 30; e.slow = 30; e.stagger = 30; });
    expect([one.n, two.n, three.n]).toEqual([1, 2, 3]); expect(two.l.amount).toBeGreaterThan(one.l.amount); expect(three.l.amount).toBeGreaterThan(two.l.amount * 2); expect(three.l.flare).toBe(true); expect(JACKPOT[3]).toBeGreaterThan(JACKPOT[2]);
  });
});
