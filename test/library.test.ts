import { describe, expect, it } from 'vitest';
import { SKILLS, SKILL_IDS } from '../src/sim/data';
import { newGame } from '../src/sim/engine';
import { FILE_IDS, GEAR_SKILLS, GROWS, LIMBS, PAGE, PAGES, type Shelf, TREES, TREE_IDS, WISHES, answers, built, fileOf, find, fits, gearSkills, giveRung, goes, handFor, held, inFile, needs, packed, pathTo, playedBy, raise, settle, shown, spare, stepsLeft, takeRung, total, use, want, work, working } from '../src/sim/library';
import { measure } from '../src/sim/measure';

const TWO = LIMBS['armed/two-handed'].fruit[0].skill;
const shelf = (): Shelf => ({ known: ['lit-bottle', 'patched-bellows', 'headbutt', 'jaw-trap', 'pot-lid'], fresh: [], slots: ['lit-bottle', 'headbutt', 'jaw-trap', 'pot-lid'], uses: {}, taken: {}, grown: { alchemy: 6, tinker: 3, unarmed: 2 }, active: ['alchemy', 'tinker'], wanted: null, places: [1, 1, 1, 4], notes: 100, rare: [], hand: 'cleaver', owned: ['cleaver'], worn: [null, null, null], things: [] });
describe('the cabinet', () => {
  it('holds 120 different skills, and every one already in the game', () => { expect(PAGES.length).toBe(120); expect(new Set(PAGES.map((p) => p.id)).size).toBe(120); expect([...PAGES, ...GEAR_SKILLS].filter((p) => p.real && built(p.id)).map((p) => p.name).sort()).toEqual(SKILL_IDS.map((k) => SKILLS[k].name).sort()); });
  it('gives every page its words and a file', () => { for (const p of PAGES) { expect(p.text.length, p.name).toBeGreaterThan(8); expect(p.where, p.name).toBeTruthy(); expect(FILE_IDS).toContain(fileOf(p)); } expect(FILE_IDS.reduce((n, f) => n + inFile(f).length, 0)).toBe(120); });
  it('gives every skill something to go with', () => { expect(PAGES.filter((p) => p.gives.length + p.takes.length && PAGES.filter((q) => goes(p, q)).length < 3).map((p) => p.name)).toEqual([]); });
  it('knows which comes first', () => { const g = goes(PAGE['patched-bellows'], PAGE['lit-bottle'])!; expect([g.first.name, g.then.name, g.tie]).toEqual(['Lit Bottle', 'Patched Bellows', 'burn']); });
  it('swaps, and trades places', () => { const s = shelf(); expect(use(s, 'patched-bellows', 1)).toBe(true); expect(s.slots[1]).toBe('patched-bellows'); use(s, 'pot-lid', 0); expect(s.slots).toEqual(['pot-lid', 'patched-bellows', 'jaw-trap', 'lit-bottle']); expect(use(s, 'bite', 0)).toBe(false); expect(fits(s, PAGE['hot-coals'])).toBe(2); });
  it('finds by name first', () => { expect(find('coal', PAGES)[0].name).toBe('Hot Coals'); expect(find('burning', PAGES).length).toBeGreaterThan(1); expect(find('zzz', PAGES)).toEqual([]); });
  it('says nothing of what foes and people teach until it is his', () => { const s = shelf(); expect(shown(s, PAGE['hot-coals'])).toBe(false); s.known.push('hot-coals'); expect(shown(s, PAGE['hot-coals'])).toBe(true); expect(answers(s, 'burn').every((x) => x.p.from === 'tree')).toBe(true); });
  it('keeps a hidden file off every page until he opens it', () => { const s = shelf(), gem = inFile('gem').find((p) => p.from === 'tree')!; expect(shown(s, gem)).toBe(false); want(s, gem.id); expect(s.wanted).toBeNull(); s.grown.gem = 0; expect(shown(s, gem)).toBe(true); });
  it('counts only what works with what he holds, and finds him something that will do', () => {
    expect([needs(TWO), needs('skull-toss'), needs('headbutt')]).toEqual(['two', 'one', null]); expect(working(['headbutt', 'skull-toss', TWO, null], 'spade')).toEqual(['headbutt', null, TWO, null]);
    expect(handFor(['cleaver'], 'cleaver', TWO)).toBeNull(); expect(handFor(['cleaver', 'hook'], 'cleaver', TWO)).toBe('hook'); expect(handFor(['cleaver'], 'hook', 'headbutt')).toBe('hook'); });
  it('gets the second row from what he carries, and packs nothing twice', () => { expect(gearSkills('jotunn', [null, 'orb', 'odd-6'])).toEqual(['jotunn-smash', null, 'sure-miss', null]); expect(gearSkills('cleaver', [null, null, null])).toEqual([null, null, null, null]); expect(packed(['coat-1', 'orb', 'odd-1'], 2, 'orb')).toEqual(['coat-1', 'odd-1', 'orb']); expect(PAGES.some((p) => p.file === 'gear')).toBe(false); });
  it('raises a place for notes, and stops at a breakpoint without the rare thing', () => { const s = shelf(); expect(raise(s, 0)).toBe(true); expect([s.places[0], s.notes]).toEqual([2, 88]); expect(raise(s, 3)).toBe(false); s.rare.push('The Sexton’s Ledger'); expect(raise(s, 3)).toBe(true); expect(s.rare).toEqual([]); });
});
describe('trees', () => {
  it('hang every branch from a rung that is there', () => { for (const t of TREE_IDS) expect(total(TREES[t])).toBeGreaterThanOrEqual(15); for (const l of Object.values(LIMBS)) for (const q of l.limbs) { expect(q.after).toBeLessThanOrEqual(l.rungs.length); expect(q.rungs.length).toBeGreaterThan(2); } });
  it('grow every skill on one limb, unless it was always his, and give each limb one that can be seen coming', () => { expect(Object.keys(GROWS).every((k) => PAGE[k])).toBe(true); expect(PAGES.filter((p) => !GROWS[p.id] !== (p.from === 'always')).map((p) => p.name)).toEqual([]); for (const [k, g] of Object.entries(GROWS)) expect(g.after, k).toBeLessThanOrEqual(LIMBS[g.limb].rungs.length); expect(Object.values(LIMBS).filter((l) => !l.fruit.some((f) => PAGE[f.skill].from === 'tree')).map((l) => l.id)).toEqual([]); });
  it('open a branch once its rung is his, and spend only what was earned', () => {
    const s = shelf(); expect(takeRung(s, 'alchemy/first-branch')).toBe(false); expect(takeRung(s, 'alchemy')).toBe(true); expect(takeRung(s, 'alchemy/first-branch')).toBe(true); expect(spare(s, 'alchemy')).toBe(4);
    expect(giveRung(s, 'alchemy')).toBe(false); expect(held(s, 'alchemy')!.name).toBe('First branch'); expect(giveRung(s, 'alchemy/first-branch')).toBe(true); expect(giveRung(s, 'alchemy')).toBe(true); for (let i = 0; i < 9; i++) takeRung(s, 'tinker'); expect(spare(s, 'tinker')).toBe(0); expect(takeRung(s, 'tinker/first-branch')).toBe(false);
  });
  it('work two at a time', () => { const s = shelf(); expect(work(s, 'unarmed')).toBe(false); expect(work(s, 'unarmed', 'alchemy')).toBe(true); expect(s.active).toEqual(['unarmed', 'tinker']); expect(work(s, 'hob', 'tinker')).toBe(false); });
});
describe('wanting a skill', () => {
  const DEEP = LIMBS['alchemy/second-branch/deeper-branch'].fruit.find((f) => f.after === 1)!.skill;
  it('leads there through every branch on the way, and only them', () => { expect(pathTo(shelf(), DEEP).map((q) => (q.do === 'rung' ? `${q.limb} ${q.n}` : q.do))).toEqual(['meet', 'alchemy 1', 'alchemy 2', 'alchemy/second-branch 1', 'alchemy/second-branch 2', 'alchemy/second-branch 3', 'alchemy/second-branch 4', 'alchemy/second-branch/deeper-branch 1']); });
  it('spends what is earned on the way there, and ends when it is his', () => { const s = shelf(); expect(want(s, DEEP)).toEqual([expect.any(String)]); expect(spare(s, 'alchemy')).toBe(0); expect(stepsLeft(s, DEEP)).toBe(1); s.grown.alchemy = 7; expect(settle(s)).toEqual([DEEP]); expect(s.wanted).toBeNull(); expect(use(s, DEEP, 1)).toBe(true); });
  it('can always be reached, and never names a hidden one', () => { for (const p of PAGES) { const s = shelf(); for (const t of TREE_IDS) s.grown[t] = 30; want(s, p.id); expect(s.known.includes(p.id) || p.from !== 'tree', p.name).toBe(true); if (p.from !== 'tree') expect(s.wanted).toBeNull(); } });
  it('answers every wish with something', () => { for (const w of WISHES) expect(answers(shelf(), w.id).length, w.say).toBeGreaterThan(2); });
});
describe('measuring four skills', () => {
  const at = () => Object.assign(newGame(7), { level: 20, mile: 20, gear: { blade: 10, sack: 10, coat: 10, lantern: 10 } }), m = (four: string[], uses = 0, against: 'all' | 'watchman' = 'all') => measure(at(), playedBy(four).map((k) => k && { skill: k, uses }), against);
  it('is the same every time, and leaves his game alone', () => { const s = at(), was = JSON.stringify(s); const a = measure(s, [{ skill: 'kindle' }, null, null, null]); expect(measure(s, [{ skill: 'kindle' }, null, null, null])).toEqual(a); expect(JSON.stringify(s)).toBe(was); });
  it('counts what skills do for each other', () => { const both = m(['jaw-trap', 'skull-toss', 'pot-lid', 'quick-stitches']).damage, one = m(['headbutt', 'skull-toss', 'pot-lid', 'quick-stitches']).damage; expect(both).toBeGreaterThan(one * 0.9); });
  it('gives a lid to defence and stitches to sustain', () => { const a = m(['lit-bottle', 'headbutt', 'jaw-trap', 'pot-lid']), b = m(['lit-bottle', 'headbutt', 'jaw-trap', 'quick-stitches']); expect(a.defence).toBeGreaterThan(b.defence); expect(b.sustain).toBeGreaterThan(a.sustain); });
  it('counts the second row, for far less than one of his four, since it rests a minute', () => { const four = [{ skill: 'kindle' as const }, { skill: 'guard' as const }], none = measure(at(), [...four, null, null]).damage, fast = measure(at(), [...four, { skill: 'grave' }, { skill: 'skulls' }]).damage, slow = measure(at(), [...four, null, null], 'all', [{ skill: 'grave' }, { skill: 'skulls' }]).damage; expect(slow).toBeGreaterThan(none); expect(fast).toBeGreaterThan(slow); });
  it('goes up with practice', () => { const f = ['lit-bottle', 'headbutt', 'pot-lid', 'quick-stitches']; expect(m(f, 23000).power).toBeGreaterThan(m(f).power); });
  it('never plays one built skill twice', () => { for (let i = 0; i + 4 <= PAGES.length; i++) { const p = playedBy(PAGES.slice(i, i + 4).map((x) => x.id)); expect(p).not.toContain(null); expect(new Set(p).size).toBe(4); } });
});
