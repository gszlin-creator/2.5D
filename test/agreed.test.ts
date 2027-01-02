import { describe, expect, it } from 'vitest';
import { FOES, type FoeId, type SkillId, SKILLS } from '../src/sim/data';
import { type Event, type State, found, makeEnemy, mended, newGame, settle, step, tap, unlocked } from '../src/sim/engine';
import { BITS, DEEDS, did, KETTLE, KINDS, NAILS, bitOf, SNAPPED, stiff } from '../src/sim/agreed';
import { LINE, PAGE, cardId, kindOf, needs } from '../src/sim/library';
import { shelfOf } from '../src/sim/shelf';

/** A fight against something that will not die and hardly hits, with these four and whatever else is asked. */
function fight(four: SkillId[], foe: Parameters<typeof makeEnemy>[0] = 'cutpurse', more: Partial<State> = {}) {
  const s = Object.assign(newGame(3), { level: 12, learnt: ['low', 'keep', 'eggs', 'wrong', 'swig', 'coals'], cards: ['last-straw', 'glue-pot'] }, more); s.mode = 'fight';
  s.enemy = Object.assign(makeEnemy(foe, 1), { hp: 1e7, maxHp: 1e7, dmg: 0.01 }); s.party[0].slots = four.map((skill) => ({ skill, rule: ['guard', 'lean', 'sand', 'drink'].includes(skill) ? 'counter' : 'ready' })); s.party[0].hp = 1e6;
  return s;
}
const run = (s: State, seconds: number) => { const ev: Event[] = []; for (let i = 0; i < seconds * 10; i++) ev.push(...step(s)); return ev; };
const lands = (ev: Event[], id: SkillId) => ev.filter((e): e is Extract<Event, { t: 'land' }> => e.t === 'land' && e.id === id);

describe('the skills agreed on 31 December', () => {
  it('files each where the cabinet said it would be', () => {
    expect(['rusty-nail', 'low-blow', 'souvenir', 'last-straw'].map(needs)).toEqual(['one', 'one', 'one', 'one']); expect(needs('wind-up-rat')).toBeNull();
    expect(unlocked(newGame(), 'nail') && unlocked(newGame(), 'rat')).toBe(true); expect(unlocked(newGame(), 'low') || unlocked(newGame(), 'keep') || unlocked(newGame(), 'straw')).toBe(false);
    expect(kindOf(PAGE['low-blow'])).toBe('payoff'); expect(PAGE['last-straw'].from).toBe('deed');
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
    const none = fight(['keep'], 'watchman'); expect(lands(run(none, 20), 'keep')).toHaveLength(0); expect(tap(none, 'keep')).toBe(false); // nor when he is told to
    const s = fight(['guard', 'keep'], 'watchman'), ev = run(s, 12); expect(lands(ev, 'keep')).toHaveLength(1); expect(ev.some((e) => e.t === 'land' && e.id === 'keep' && e.left?.includes('trapped'))).toBe(true);
    const m = fight(['guard', 'keep'], 'moth'); run(m, 30); expect(lands(run(m, 0), 'keep')).toHaveLength(0);
    // every foe with a big move to block has a kind, and a foe nobody has written up still gives something
    for (const foe of (Object.keys(FOES) as FoeId[]).filter((k) => FOES[k].casts.some((c) => c.kind === 'heavy'))) expect(BITS[foe], foe).toBeDefined(); expect(bitOf('cutpurse').name).toBe(KINDS.heavy.name);
    const after = (foe: Parameters<typeof makeEnemy>[0], shelf = false) => { const q = fight(['guard', 'keep', 'spin'], foe); if (shelf) q.used = { keep: 500 }; q.party[0].slots[2] = null; let ev: Event[] = []; for (let i = 0; i < 400 && !lands(ev, 'keep').length; i++) { q.party[0].cds.spin = 30; q.enemy!.slow = 0; q.enemy!.burn = 0; ev = run(q, 0.1); } return { q, ev }; };
    expect(after('spindle').ev.filter((e) => e.t === 'stagger')).toHaveLength(1); expect(after('watchman').q.enemy!.slow).toBeCloseTo(4, 0); expect(after('moth').q.enemy!.burn).toBeCloseTo(6, 0); expect(after('crow').q.party[0].cds.spin).toBeCloseTo(27, 0);
    expect(after('watchman', true).q.enemy!.slow).toBeCloseTo(6, 0); expect(after('moth', true).q.enemy!.burn).toBeCloseTo(9, 0); expect(after('crow', true).q.party[0].cds.spin).toBeLessThan(26); expect(after('spindle', true).q.enemy!.stagger).toBeGreaterThan(after('spindle').q.enemy!.stagger * 1.4);
  });
  it('Last Straw sets off the weapon’s own skill, then his swings are feeble and Scrapping is quick', () => {
    const s = fight(['straw'], 'cutpurse', { things: ['cleaver', 'merchant', 'sock'] }); s.kit.hand = 'sock'; s.party[0].coins = 20; s.party[0].rests = { sock: 40 };
    const ev = run(s, 2); expect(lands(ev, 'straw')).toHaveLength(1); expect(ev.some((e) => e.t === 'land' && e.gift === 'sock')).toBe(true); expect(s.party[0].snapped).toBeGreaterThan(5);
    const r = fight(['straw'], 'cutpurse', { things: ['cleaver', 'merchant', 'sock'] }); r.kit.hand = 'sock'; r.party[0].coins = 20; run(r, 2); expect(r.party[0].rests?.sock).toBeGreaterThan(1); // the weapon's skill rests from the start
    const feeble = run(s, 3).filter((e) => e.t === 'swing').map((e) => (e.t === 'swing' ? e.amount : 0)), plain = run(fight([]), 3).filter((e) => e.t === 'swing').map((e) => (e.t === 'swing' ? e.amount : 0));
    expect(Math.max(...feeble)).toBeLessThan(Math.min(...plain));
  });
  it('the Wind-Up Rat gnaws until it winds down, and other skills wind it up', () => {
    const alone = run(fight(['rat']), 15).filter((e) => e.t === 'spike').length, wound = run(fight(['rat', 'nail']), 15).filter((e) => e.t === 'spike').length;
    expect(alone).toBeGreaterThan(4); expect(alone).toBeLessThan(8); expect(wound).toBeGreaterThan(alone + 3);
  });
  it('Glue Pot holds the foe, and the next hit lands again when the glue gives', () => {
    const s = fight(['glue', 'bonk']), ev = run(s, 8), [butt] = lands(ev, 'bonk'), again = ev.filter((e) => e.t === 'spike');
    expect(lands(ev, 'glue')[0].left).toContain('trapped'); expect(again).toHaveLength(1); expect(again[0].t === 'spike' && again[0].amount).toBe(butt.amount);
  });
  it('Bad Eggs slow a wind-up, and go off on a burning foe', () => {
    const slow = (four: SkillId[]) => { const s = fight(four, 'watchman'), ev: Event[] = []; let from = -1, to = -1; for (let i = 0; i < 200 && to < 0; i++) { for (const e of step(s)) { if (e.t === 'foeCast' && from < 0) from = i; if (e.t === 'foeHeavy') to = i; ev.push(e); } } return to - from; };
    expect(slow(['eggs'])).toBeGreaterThan(slow([]) * 1.3);
    const cold = lands(run(fight(['eggs']), 3), 'eggs')[0], s = fight(['eggs']); s.enemy!.burn = 20; s.enemy!.burnPower = 1; const hot = lands(run(s, 3), 'eggs')[0];
    expect(hot.flare).toBe(true); expect(hot.amount).toBeGreaterThan(cold.amount * 3);
  });
  it('Wrong Bottle throws two different bottles, a second apart', () => {
    const s = fight(['wrong']), ev = run(s, 4), two = lands(ev, 'wrong'); expect(two).toHaveLength(2); expect(s.party[0].bottle).toBeDefined();
    const seen = new Set<string>(); for (let seed = 1; seed < 30; seed++) { const q = fight(['wrong']); q.seed = seed * 977; run(q, 4); seen.add(q.party[0].bottle!); } expect([...seen].sort()).toEqual(['coals', 'eggs', 'fire', 'glue']);
  });
  it('Swig drinks what he threw last, and is not used before he has thrown anything', () => {
    expect(lands(run(fight(['swig']), 10), 'swig')).toHaveLength(0);
    const fire = fight(['kindle', 'swig']), a = lands(run(fire, 6), 'swig')[0]; expect(a.amount).toBeGreaterThan(0);
    const glue = fight(['glue', 'swig']); run(glue, 3); expect(glue.party[0].cover).toBeGreaterThan(2);
    const eggs = fight(['eggs', 'swig']); expect(run(eggs, 4).some((e) => e.t === 'stagger')).toBe(true);
  });
  it('teaches Wrong Bottle for three kinds in a fight, and Swig for fifty bottles', () => {
    const s = fight(['kindle', 'coals', 'glue'], 'cutpurse', { learnt: ['coals'] }); expect(run(s, 20).some((e) => e.t === 'learn' && e.id === 'wrong')).toBe(true);
    const q = fight(['kindle'], 'cutpurse', { learnt: [], thrown: 48 }); expect(run(q, 25).some((e) => e.t === 'learn' && e.id === 'swig')).toBe(true);
  });
  /* A twist is his at the third mark, a habit at the fifth. */
  const at = (s: State, id: SkillId, tw: 0 | 1 | null, habit = false) => { s.used = { ...s.used, [id]: habit ? 500 : 110 }; if (tw !== null) s.twists = { ...s.twists, [id]: tw }; return s; };
  const spikes = (ev: Event[]) => ev.filter((e) => e.t === 'spike').length;
  it('Rusty Nail: Bent Ones, Tetanus and Whole Box', () => {
    const bent = at(fight(['nail', 'guard'], 'watchman'), 'nail', 0); let seen = false; for (let i = 0; i < 300 && !seen; i++) { const had = bent.enemy!.nails ?? 0, ev = run(bent, 0.1); if (ev.some((e) => e.t === 'foeHeavy' && e.blocked) && had) { seen = true; expect(spikes(ev)).toBeGreaterThan(0); expect(bent.enemy!.nails).toBe(0); } } expect(seen).toBe(true);
    const plain = fight(['nail']), tet = at(fight(['nail']), 'nail', 1); run(plain, 20); run(tet, 20);
    expect(stiff(tet, tet.enemy!)).toBeCloseTo(1.25); expect(stiff(plain, plain.enemy!)).toBe(1);
    const box = at(fight(['nail']), 'nail', null, true); run(box, 40); expect(box.enemy!.nails).toBe(7);
  });
  it('Low Blow starts on the rule that waits, counts red and violet, and has Winded, While You’re Busy and Lower', () => {
    expect(SKILLS.low.rules[0]).toBe('counter');
    for (const foe of ['watchman', 'wisp'] as const) { const s = fight(['low'], foe); s.party[0].slots[0]!.rule = 'counter'; expect(lands(run(s, 14), 'low')[0].flare, foe).toBe(true); }
    const w = at(fight(['low'], 'watchman'), 'low', 0); w.party[0].slots[0]!.rule = 'counter'; for (let i = 0; i < 200 && !lands(run(w, 0.1), 'low').length; i++); expect(w.enemy!.blind).toBe(1);
    const b = at(fight(['low', 'spin'], 'watchman'), 'low', 1); b.party[0].slots[0]!.rule = 'counter'; b.party[0].slots[1] = null; b.party[0].cds.spin = 30; for (let i = 0; i < 200 && !lands(run(b, 0.1), 'low').length; i++); expect(b.party[0].cds.spin).toBeLessThan(30 - 3);
    const l = at(fight(['low'], 'watchman'), 'low', null, true); l.party[0].slots[0]!.rule = 'counter'; l.enemy!.spent = 1; expect(lands(run(l, 0.8), 'low')[0].flare).toBe(true);
    const n = fight(['low'], 'watchman'); n.party[0].slots[0]!.rule = 'counter'; n.enemy!.spent = 1; expect(lands(run(n, 0.8), 'low')).toHaveLength(0);
  });
  it('Souvenir: Matching Pair gives two, and Gift Shop one for a broken violet move', () => {
    const two = at(fight(['guard', 'keep'], 'watchman'), 'keep', 0); let got = 0; for (let i = 0; i < 400 && got < 2; i++) { got += lands(run(two, 0.1), 'keep').length; if (got === 1) two.party[0].cds.guard = 99; } expect(got).toBe(2);
    const shop = at(fight(['sand', 'keep'], 'wisp'), 'keep', 1); expect(lands(run(shop, 14), 'keep').length).toBeGreaterThan(0);
    expect(lands(run(fight(['sand', 'keep'], 'wisp'), 14), 'keep')).toHaveLength(0);
    // a weapon that stops a move earns one as well
    const dug = (tw: 0 | 1 | null) => { const q = at(fight(['keep'], 'wisp', { things: ['cleaver', 'merchant', 'jotunn'] }), 'keep', tw); q.kit.hand = 'jotunn'; let got = 0; for (let i = 0; i < 600 && !got; i++) { if (q.enemy!.cast && !q.party[0].casting) q.party[0].asked = 'hand'; got = lands(run(q, 0.1), 'keep').length; } return got; };
    expect(dug(1)).toBe(1); expect(dug(null)).toBe(0);
  });
  it('Last Straw: The Good Half, Splinters Everywhere and Spare', () => {
    const go = (tw: 0 | 1 | null, habit = false) => { const s = at(fight(['straw'], 'cutpurse', { things: ['cleaver', 'merchant', 'sock'] }), 'straw', tw, habit); s.kit.hand = 'sock'; s.party[0].coins = 20; return s; };
    const sw = (ev: Event[]) => Math.max(...ev.map((e) => (e.t === 'swing' ? e.amount : 0)));
    const good = go(0), plain = go(null); run(good, 2); run(plain, 2); expect(sw(run(good, 3))).toBeGreaterThan(sw(run(plain, 3)) * 2);
    expect(run(go(1), 2).some((e) => e.t === 'stagger')).toBe(true); expect(run(go(null), 2).some((e) => e.t === 'stagger')).toBe(false);
    const spare = go(null, true); run(spare, 2); expect(spare.party[0].rests?.sock).toBeGreaterThan(1); run(spare, SNAPPED); expect(spare.party[0].rests?.sock).toBe(0);
  });
  it('Wind-Up Rat: Sharp Little Teeth, Over-wound and Good Spring', () => {
    const teeth = at(fight(['rat']), 'rat', 0); run(teeth, 1.5); teeth.enemy!.slow = 3; run(teeth, 3); expect(teeth.enemy!.slow).toBeGreaterThan(2);
    const bites = (s: State, seconds: number) => run(s, seconds).filter((e) => e.t === 'spike').map((e) => (e.t === 'spike' ? e.amount : 0));
    const over = at(fight(['nail']), 'rat', 1); over.party[0].rat = 8; const all = bites(over, 3); expect(over.party[0].rat).toBeLessThan(6.1); expect(Math.max(...all)).toBeGreaterThan(Math.min(...all) * 5);
    const slow = at(fight(['rat']), 'rat', null, true), quick = fight(['rat']); quick.party[0].cds.rat = 99; slow.party[0].cds.rat = 99; quick.party[0].rat = 6; slow.party[0].rat = 6;
    expect(bites(slow, 12).length).toBe(9); expect(bites(quick, 12).length).toBe(6);
  });
  it('Kettle waits for the boil, boils twice as fast over a fire, and bangs early when told to', () => {
    const s = fight(['kettle']), ev = run(s, 20), [first] = lands(ev, 'kettle'); expect(lands(run(fight(['kettle']), KETTLE.full - 1), 'kettle')).toHaveLength(0); expect(first.flare).toBe(true);
    const hot = fight(['kettle']); hot.enemy!.burn = 99; hot.enemy!.burnPower = 0.001; expect(lands(run(hot, KETTLE.full / 2 + 1.5), 'kettle')).toHaveLength(1);
    const early = fight(['kettle']); run(early, 3); tap(early, 'kettle'); const [small] = lands(run(early, 2), 'kettle'); expect(small.flare).toBe(false); expect(small.amount).toBeLessThan(first.amount * 0.6); expect(small.amount).toBeGreaterThan(0);
    const cook = newGame(); cook.cooked = { cap: 9 } as never; const got: Event[] = []; found(cook, got); expect(cook.learnt ?? []).not.toContain('kettle'); cook.cooked = { cap: 10 } as never; found(cook, got); expect(cook.learnt).toContain('kettle');
  });
  it('Run-Up is worth more the longer the foe has been held', () => {
    const cold = lands(run(fight(['run']), 3), 'run')[0]; cold.flare; const s = fight(['frost', 'run']); s.party[0].slots[1]!.rule = 'ready'; s.party[0].cds.run = 4.5; const warm = lands(run(s, 8), 'run')[0];
    expect(cold.flare).toBe(false); expect(warm.amount).toBeGreaterThan(cold.amount * 2); expect(unlocked(Object.assign(newGame(), { dives: { pit: { deep: 5, land: 0 } } }) as State, 'run') || SKILLS.run.at?.place === 'pit').toBe(true);
  });
  it('Next, Please waits for a foe it can finish, and the next one starts hurt and staggered', () => {
    const s = fight(['next']); expect(lands(run(s, 5), 'next')).toHaveLength(0);
    const q = newGame(3); Object.assign(q, { level: 12, learnt: ['next'] }); while (q.mode !== 'fight') step(q); q.party[0].slots = [{ skill: 'next', rule: 'ready' }, null, null, null]; q.party[0].hp = 1e6; q.enemy!.hp = 1;
    let seen = false; for (let i = 0; i < 400 && !seen; i++) { const ev = step(q); if (lands(ev, 'next').length) seen = true; } expect(seen).toBe(true); expect(q.shove).toBe(true);
    for (let i = 0; i < 400 && (q.mode !== 'fight' || !q.enemy || q.shove); i++) step(q); expect(q.enemy!.stagger).toBeGreaterThan(0); expect(q.enemy!.hp).toBeLessThan(q.enemy!.maxHp * 0.8);
    const b = fight(['bonk'], 'cutpurse', { learnt: [], butts: 9 }); b.enemy!.hp = 1; expect(run(b, 3).some((e) => e.t === 'learn' && e.id === 'next')).toBe(true);
  });
  it('Loose Screw sets off whatever is built, needs something built, and is taught by two at once', () => {
    const none = fight(['screw']); expect(lands(run(none, 5), 'screw')).toHaveLength(0); expect(tap(none, 'screw')).toBe(false);
    const s = fight(['rat', 'frost', 'screw']), ev = run(s, 6), [kick] = lands(ev, 'screw'); expect(kick.flare).toBe(true); expect(kick.amount).toBeGreaterThan(0); expect(s.party[0].rat).toBe(0);
    const q = fight(['rat', 'frost'], 'cutpurse', { learnt: [] }); expect(run(q, 5).some((e) => e.t === 'learn' && e.id === 'screw')).toBe(true);
    const w = fight(['wire', 'screw'], 'cutpurse', { cards: ['tripwire'] }); expect(run(w, 4).some((e) => e.t === 'stagger')).toBe(true);
  });
  it('Next, Please: No Pushing traps the next foe, Orderly Queue readies Headbutt', () => {
    const go = (tw: 0 | 1) => { const q = newGame(3); Object.assign(q, { level: 12, learnt: ['next'], used: { next: 100 }, twists: { next: tw } }); while (q.mode !== 'fight') step(q); q.party[0].slots = [{ skill: 'next', rule: 'ready' }, null, null, null]; q.party[0].hp = 1e6; q.party[0].cds.bonk = 30; q.enemy!.hp = 1; for (let n = 0; n < 400 && !q.shove; n++) step(q); const bonk = q.party[0].cds.bonk ?? 0; for (let n = 0; n < 400 && (q.mode !== 'fight' || !q.enemy || q.shove); n++) step(q); return { bonk, slow: q.enemy!.slow }; };
    const a0 = go(0), a1 = go(1); expect(a0.slow).toBeGreaterThan(0); expect(a1.slow).toBe(0); expect(a1.bonk).toBe(0); expect(a0.bonk).toBeGreaterThan(0);
  });
  it('Pass It On is a habit: bought in the Arsonist drawer, it hands a dying foe\'s fire to the next one', () => {
    const go = (more: Partial<State>) => { const q = newGame(3); Object.assign(q, { level: 12 }, more); while (q.mode !== 'fight') step(q); q.party[0].slots = [null, null, null, null]; q.party[0].hp = 1e6; Object.assign(q.enemy!, { hp: 1, burn: 5, burnPower: 7, slow: 6 }); for (let n = 0; n < 600 && q.enemy?.burnPower === 7 && q.enemy.hp <= 1; n++) step(q); for (let n = 0; n < 600 && (q.mode !== 'fight' || !q.enemy); n++) step(q); return q.enemy!; };
    const on = go({ cards: ['pass-it-on'], kept: ['arson', 'armed'] }); expect(on.burnPower).toBe(7); expect(on.burn).toBeGreaterThan(0); expect(on.slow).toBe(0);
    expect(go({}).burn).toBe(0); expect(go({ cards: ['pass-it-on'], kept: ['armed', 'unarmed'] }).burn).toBe(0); // not bought, or the drawer shut
    expect(LINE.arson.map((e) => cardId('arson', e))).toEqual(['long-fuse', 'pass-it-on', 'stand-well-back']); expect('pass' in SKILLS).toBe(false);
  });
  it('a save that learnt Pass It On as a skill has the habit, keeps its points, and loses nothing else', () => {
    const s = newGame(3); Object.assign(s, { level: 9, learnt: ['pass', 'low'], cards: ['fourth-time-lucky'], used: { pass: 200, bonk: 5 }, twists: { pass: 1 }, kept: ['armed'] }); s.party[0].slots = [{ skill: 'pass' as SkillId, rule: 'ready' }, { skill: 'bonk', rule: 'ready' }, null, null];
    const spare = (q: State) => shelfOf(q).points - q.cards!.length, was = spare(s); settle(s);
    expect(s.cards).toEqual(expect.arrayContaining(['fourth-time-lucky', 'pass-it-on'])); expect(spare(s)).toBe(was); expect(s.learnt).toContain('low'); expect(s.learnt as string[]).not.toContain('pass'); expect(s.kept).toContain('arson');
    expect(s.party[0].slots.map((x) => x?.skill ?? null)).toEqual([null, 'bonk', null, null]); const again = structuredClone(s); settle(s); expect(s).toEqual(again);
    const full = newGame(3); Object.assign(full, { level: 2, learnt: ['pass'], cards: ['fourth-time-lucky'] }); settle(full); expect(full.cards).toEqual(expect.arrayContaining(['fourth-time-lucky', 'pass-it-on'])); // one point, two habits: the gift is not counted against him
  });
  it('Also On Fire burns him, his blows and whatever hits him; Cosy keeps him alive', () => {
    const s = fight(['alight']); s.party[0].hp = 200; run(s, 3); expect(s.party[0].alight).toBeGreaterThan(0); expect(s.enemy!.burn).toBeGreaterThan(0); expect(s.party[0].scorched).toBeGreaterThan(0);
    const c = at(fight(['alight']), 'alight', null, true); c.enemy!.dmg = 0; c.party[0].hp = 2; run(c, 6); expect(c.party[0].hp).toBeGreaterThanOrEqual(1);
    const l = fight(['bonk'], 'cutpurse', { learnt: [], lit: 99 }); l.enemy!.burn = 5; expect(run(l, 1).some((e) => e.t === 'learn' && e.id === 'alight')).toBe(true);
  });
  it('Put It Out smothers the fire and the smoke makes attacks miss', () => {
    const s = fight(['douse']); expect(tap(s, 'douse')).toBe(false); s.enemy!.burn = 9; s.enemy!.burnPower = 5; s.party[0].slots[0]!.rule = 'burning'; run(s, 1.5); expect(s.enemy!.burn).toBe(0); expect(s.enemy!.miss).toBeGreaterThan(0);
    const t = at(fight(['douse']), 'douse', null, true); t.enemy!.burn = 9; t.enemy!.swing = 9; t.party[0].slots[0]!.rule = 'burning'; run(t, 0.8); expect(t.enemy!.miss).toBe(3);
    const e = at(fight(['douse']), 'douse', 0); e.enemy!.burn = 9; e.enemy!.burnPower = 8; e.party[0].slots[0]!.rule = 'burning'; run(e, 12); expect(e.enemy!.burnPower).toBe(4);
    const q = newGame(); q.hauled = { quay: 20 } as never; found(q, []); expect(q.learnt).toContain('douse');
  });
  it('Everything Burns needs something about, and lights all of it', () => {
    const none = fight(['blaze']); expect(lands(run(none, 5), 'blaze')).toHaveLength(0); expect(tap(none, 'blaze')).toBe(false);
    const s = fight(['blaze']); s.enemy!.nails = 4; s.party[0].rat = 6; const [hit] = lands(run(s, 2), 'blaze'); expect(hit.flare).toBe(true); expect(hit.amount).toBeGreaterThan(0); expect(s.enemy!.nails).toBe(0); expect(s.enemy!.burn).toBeGreaterThan(0);
    const d = fight(['bonk'], 'cutpurse', { learnt: [] }); Object.assign(d.enemy!, { hp: 1, burn: 5, burnPower: 1, glue: 3 }); d.party[0].rat = 5; expect(run(d, 3).some((e) => e.t === 'learn' && e.id === 'blaze')).toBe(true);
  });
});

describe('skills are found, not bought', () => {
  it('counts each deed and hands the skill over when it is done', () => {
    const s = newGame(); s.learnt = []; for (let i = 0; i < DEEDS.lean! - 1; i++) did(s, 'lean', []); expect(unlocked(s, 'lean')).toBe(false); const ev: Event[] = []; did(s, 'lean', ev); expect(unlocked(s, 'lean')).toBe(true); expect(ev.some((e) => e.t === 'learn' && e.id === 'lean')).toBe(true);
    const w = fight(['frost'], 'cutpurse', { learnt: [], deeds: { wire: 24 } }); run(w, 2); expect(unlocked(w, 'wire')).toBe(true);
    const g = newGame(); g.hauled = { quay: 80, loft: 30, shelf: 19 } as never; found(g, []); expect(unlocked(g, 'glue')).toBe(false); g.hauled = { quay: 0, loft: 30, shelf: 20 } as never; found(g, []); expect(unlocked(g, 'glue')).toBe(true);
    const d = newGame(); d.worked = { dig: 50 }; d.alone = 8 * 3600; found(d, []); expect(unlocked(d, 'timber')).toBe(true); expect(unlocked(d, 'still')).toBe(true);
    const two = fight(['bonk'], 'cutpurse', { learnt: [], deeds: { spin: 49 }, things: ['cleaver', 'spade'] }); two.kit.hand = 'spade'; two.enemy!.hp = 1; run(two, 3); expect(unlocked(two, 'spin')).toBe(true);
  });
  it('leaves a skill bought with a point in an old save where it was', () => { const s = newGame(); s.cards = ['tripwire', 'glue-pot']; expect(unlocked(s, 'wire')).toBe(true); expect(unlocked(s, 'glue')).toBe(true); expect(unlocked(s, 'lean')).toBe(false); });
  it('keeps those skills, and gives the points back, when a save from 0.28 is opened', () => {
    const s = newGame(); Object.assign(s, { level: 20, cards: ['pocket-sand', 'lean-on-it', 'last-straw', 'timber', 'round-and-round', 'standing-very-still', 'tripwire', 'glue-pot', 'topped-up'] }); s.party[0].slots[0] = { skill: 'sand', rule: 'counter' }; settle(s);
    for (const k of ['sand', 'lean', 'straw', 'timber', 'spin', 'still', 'wire', 'glue'] as const) expect(unlocked(s, k), k).toBe(true); expect(s.party[0].slots[0]?.skill).toBe('sand'); expect(s.cards).toEqual(['topped-up']);
  });
  it('counts a mended weapon, and teaches Last Straw at the next fight', () => { const s = newGame(); Object.assign(s, { things: ['cleaver', 'spade'], broken: ['spade'], deeds: { straw: DEEDS.straw! - 1 } }); mended(s, 'spade'); const ev: Event[] = []; found(s, ev); expect(ev.some((e) => e.t === 'learn' && e.id === 'straw')).toBe(true); });
});
