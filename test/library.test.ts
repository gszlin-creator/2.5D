import { describe, expect, it, vi } from 'vitest';
import { SKILLS, SKILL_IDS } from '../src/sim/data';
import { newGame } from '../src/sim/engine';
import { FILE_IDS, FORMS, FORM_IDS, GEAR_SKILLS, GROWS, LIMBS, LINE, PAGE, PAGES, type Shelf, TREES, TREE_IDS, WISHES, answers, built, fileOf, find, fits, folderOf, gearSkills, giveBack, goes, handFor, inFile, needs, packed, pathTo, playedBy, raise, settle, shown, spare, standing, stepsLeft, stuck, total, unlock, use, want, working } from '../src/sim/library';
import { measure } from '../src/sim/measure';

const TWO = LIMBS['armed/two-handed'].fruit[0].skill;
const shelf = (): Shelf => ({ known: ['lit-bottle', 'patched-bellows', 'headbutt', 'jaw-trap', 'pot-lid'], fresh: [], slots: ['lit-bottle', 'headbutt', 'jaw-trap', 'pot-lid'], uses: {}, unlocked: [], points: 8, met: ['alchemy', 'tinker', 'unarmed'], wanted: null, places: [1, 1, 1, 4], notes: 100, rare: [], hand: 'cleaver', owned: ['cleaver'], worn: [null, null, null], things: [], form: null, auto: 'tap' });
describe('the cabinet', () => {
  it('holds 120 different skills, and every one already in the game', () => { expect(PAGES.length).toBe(120); expect(new Set(PAGES.map((p) => p.id)).size).toBe(120); expect([...PAGES, ...GEAR_SKILLS].filter((p) => p.real && built(p.id)).map((p) => p.name).sort()).toEqual(SKILL_IDS.map((k) => SKILLS[k].name).sort()); });
  it('gives every page its words and a file', () => { for (const p of PAGES) { expect(p.text.length, p.name).toBeGreaterThan(8); expect(p.where, p.name).toBeTruthy(); expect(FILE_IDS).toContain(fileOf(p)); } expect(FILE_IDS.reduce((n, f) => n + inFile(f).length, 0)).toBe(120); });
  it('gives every skill something to go with', () => { expect(PAGES.filter((p) => p.gives.length + p.takes.length && PAGES.filter((q) => goes(p, q)).length < 3).map((p) => p.name)).toEqual([]); });
  it('knows which comes first', () => { const g = goes(PAGE['patched-bellows'], PAGE['lit-bottle'])!; expect([g.first.name, g.then.name, g.tie]).toEqual(['Lit Bottle', 'Patched Bellows', 'burn']); });
  it('swaps, and trades places', () => { const s = shelf(); expect(use(s, 'patched-bellows', 1)).toBe(true); expect(s.slots[1]).toBe('patched-bellows'); use(s, 'pot-lid', 0); expect(s.slots).toEqual(['pot-lid', 'patched-bellows', 'jaw-trap', 'lit-bottle']); expect(use(s, 'bite', 0)).toBe(false); expect(fits(s, PAGE['hot-coals'])).toBe(2); });
  it('finds by name first', () => { expect(find('coal', PAGES)[0].name).toBe('Hot Coals'); expect(find('burning', PAGES).length).toBeGreaterThan(1); expect(find('zzz', PAGES)).toEqual([]); });
  it('says nothing of what foes and people teach until it is his', () => { const s = shelf(); expect(shown(s, PAGE['hot-coals'])).toBe(false); s.known.push('hot-coals'); expect(shown(s, PAGE['hot-coals'])).toBe(true); expect(answers(s, 'burn').every((x) => x.p.from === 'tree')).toBe(true); });
  it('keeps a hidden file off every page until he opens it', () => { const s = shelf(), gem = inFile('gem').find((p) => p.from === 'tree')!; expect(shown(s, gem)).toBe(false); want(s, gem.id); expect(s.wanted).toBeNull(); s.met.push('gem'); expect(shown(s, gem)).toBe(true); });
  it('counts only what works with what he holds, and finds him something that will do', () => {
    expect([needs(TWO), needs('skull-toss'), needs('headbutt')]).toEqual(['two', 'one', null]); expect(working(['headbutt', 'skull-toss', TWO, null], 'spade')).toEqual(['headbutt', null, TWO, null]);
    expect(handFor(['cleaver'], 'cleaver', TWO)).toBeNull(); expect(handFor(['cleaver', 'hook'], 'cleaver', TWO)).toBe('hook'); expect(handFor(['cleaver'], 'hook', 'headbutt')).toBe('hook'); });
  it('gets the second row from what he carries, and packs nothing twice', () => { expect(gearSkills('jotunn', [null, 'orb', 'odd-6'])).toEqual(['jotunn-smash', null, 'sure-miss', null]); expect(gearSkills('cleaver', [null, null, null])).toEqual([null, null, null, null]); expect(packed(['coat-1', 'orb', 'odd-1'], 2, 'orb')).toEqual(['coat-1', 'odd-1', 'orb']); expect(PAGES.some((p) => p.file === 'gear')).toBe(false); });
  it('raises a place for notes, and stops at a breakpoint without the rare thing', () => { const s = shelf(); expect(raise(s, 0)).toBe(true); expect([s.places[0], s.notes]).toEqual([2, 88]); expect(raise(s, 3)).toBe(false); s.rare.push('The Sexton’s Ledger'); expect(raise(s, 3)).toBe(true); expect(s.rare).toEqual([]); });
});
describe('trees', () => {
  it('hang every branch from a rung that is there', () => { for (const t of TREE_IDS) expect(total(TREES[t])).toBeGreaterThanOrEqual(14); for (const l of Object.values(LIMBS)) for (const q of l.limbs) { expect(q.after).toBeLessThanOrEqual(l.rungs.length); expect(q.rungs.length).toBeGreaterThan(2); } });
  it('grow every skill on one limb, unless it was always his, and give each limb one that can be seen coming', () => { expect(Object.keys(GROWS).every((k) => PAGE[k])).toBe(true); expect(PAGES.filter((p) => !GROWS[p.id] !== (p.from === 'always')).map((p) => p.name)).toEqual([]); for (const [k, g] of Object.entries(GROWS)) expect(g.after, k).toBeLessThanOrEqual(LIMBS[g.limb].rungs.length); expect(Object.values(LIMBS).filter((l) => !l.fruit.some((f) => PAGE[f.skill].from === 'tree')).map((l) => l.id)).toEqual([]); });
  it('put every passive and every skill points can buy in one line, once', () => { const all = Object.values(LINE).flat(), skills = all.flatMap((e) => ('skill' in e ? [e.skill] : [])); expect(new Set(skills).size).toBe(skills.length); expect(skills.sort()).toEqual(PAGES.filter((p) => p.from === 'tree').map((p) => p.id).sort()); expect(all.length - skills.length).toBe(Object.values(LIMBS).reduce((n, l) => n + l.rungs.length, 0)); });
  it('file every skill in a folder of its own drawer', () => { for (const p of PAGES) expect(folderOf(p.id).split('/')[0], p.name).toBe(p.file); });
  it('unlock in order, for a point each, out of one pool', () => {
    const s = shelf(); expect(unlock(s, 'alchemy/throwing-it')).toBeNull(); expect(standing(s, 'alchemy/throwing-it', 0)).toEqual({ after: 'Passive 1', folder: 'Basics' }); expect(standing(s, 'alchemy', 1)).toEqual({ after: 'Passive 1' }); expect(standing(s, 'mend', 0)).toMatchObject({ meet: true });
    expect(unlock(s, 'alchemy')).toEqual({ rung: 0 }); expect(unlock(s, 'alchemy/throwing-it')).toEqual({ rung: 0 }); expect(unlock(s, 'alchemy/throwing-it')).toEqual({ skill: 'glue-pot' }); expect(s.known).toContain('glue-pot'); expect(spare(s)).toBe(5);
    for (let i = 0; i < 9; i++) unlock(s, 'unarmed'); expect(spare(s)).toBeLessThan(5); s.points = 3; expect(unlock(s, 'tinker')).toBeNull();
  });
  it('give the last card back with its point, unless something needs it', () => {
    const s = shelf(); unlock(s, 'alchemy'); unlock(s, 'alchemy/throwing-it'); unlock(s, 'alchemy/throwing-it'); expect(stuck(s, 'alchemy')).toContain('Throwing it'); use(s, 'glue-pot', 0); expect(giveBack(s, 'alchemy/throwing-it')).toBe(false); use(s, 'lit-bottle', 0);
    expect(giveBack(s, 'alchemy/throwing-it')).toBe(true); expect(s.known).not.toContain('glue-pot'); expect(giveBack(s, 'alchemy/throwing-it')).toBe(true); expect(giveBack(s, 'alchemy')).toBe(true); expect(spare(s)).toBe(8); expect(giveBack(s, 'alchemy')).toBe(false);
  });
});
describe('passives and forms', () => {
  const all = Object.values(LIMBS).flatMap((l) => l.rungs.map((r, i) => ({ l, r, i }))).filter((x) => x.r.written);
  it('hold the 43 folded in from the passive tree, each once and each with its words', () => { expect(all.length).toBe(43); expect(new Set(all.map((x) => x.r.name)).size).toBe(43); for (const { r } of all) { expect(r.text.length, r.name).toBeGreaterThan(12); expect(r.line, r.name).toBeTruthy(); } });
  it('end a branch with whatever is named as its last', () => { for (const n of ['Sore Loser', 'Fists First', 'Stand Well Back', 'Perpetual Motion', 'Shell', 'Walking Wounded', 'Stuck Like This']) { const x = all.find((q) => q.r.name === n)!; expect(x.i, n).toBe(x.l.rungs.length - 1); expect(x.r.price, n).toBeTruthy(); } });
  it('teach every form where the form says it is learnt', () => { for (const f of FORM_IDS) { expect(LIMBS[FORMS[f].limb].rungs[FORMS[f].step - 1].form).toBe(f); } });
  it('put the first form straight on, and take it off when it is given back', () => { const s = shelf(); s.met.push('hob'); unlock(s, 'hob'); expect(s.form).toBe('puffed'); unlock(s, 'hob/first-branch'); expect(s.form).toBe('puffed'); expect(giveBack(s, 'hob')).toBe(false); s.form = 'hob'; giveBack(s, 'hob/first-branch'); expect(s.form).toBeNull(); });
});
describe('the switches', () => {
  it('hide what is not built, and drop drawers and forms, without leaving a hole', async () => {
    vi.resetModules(); vi.doMock('../src/sim/show', () => ({ SHOW: { blanks: false, unbuilt: false, files: ['unarmed', 'armed', 'alchemy', 'tinker', 'hob'], forms: ['hob', 'fomor'] } })); const L = await import('../src/sim/library'); vi.doUnmock('../src/sim/show'); vi.resetModules();
    expect(L.PAGES.every((p) => L.built(p.id))).toBe(true); expect(L.FORM_IDS).toEqual(['hob', 'fomor']); const s: Shelf = { ...shelf(), met: [...L.FILE_IDS], points: 200 };
    for (let go = true; go;) { go = false; for (const l of Object.keys(L.LIMBS)) if (L.unlock(s, l)) go = true; } expect(s.unlocked.length).toBe(Object.values(L.LINE).flat().length); for (const f of L.FILE_IDS) for (const l of L.foldersOf(f)) L.LINE[l.id].forEach((e, i) => { expect(L.entryName(l.id, e)).not.toMatch(/^Passive \d/); expect(L.standing({ ...s, unlocked: [] }, l.id, i)).toBeTruthy(); });
    expect(s.form).toBe('hob'); expect(s.unlocked).not.toContain('hob:puffed-up');
  });
  it('keep his cards when one is added above them', () => { const s = shelf(); s.unlocked = ['alchemy:passive-2']; expect(standing(s, 'alchemy', LINE.alchemy.findIndex((e) => 'rung' in e && e.rung === 1))).toBe('his'); expect(standing(s, 'alchemy', 0)).toBe('next'); });
});
describe('wanting a skill', () => {
  const DEEP = LIMBS['alchemy/drinking-it/deeper-branch'].fruit.find((f) => f.after === 1)!.skill;
  it('leads there through every folder on the way, and only them', () => { const p = pathTo(shelf(), DEEP); expect(p[0].do).toBe('meet'); expect([...new Set(p.flatMap((q) => (q.do === 'unlock' ? [q.limb] : [])))]).toEqual(['alchemy', 'alchemy/drinking-it', 'alchemy/drinking-it/deeper-branch']); });
  it('spends his points on the way there, and ends when it is his', () => { const s = shelf(); s.points = 3; expect(want(s, DEEP)).toEqual(expect.any(Array)); expect(spare(s)).toBe(0); const left = stepsLeft(s, DEEP); expect(left).toBeGreaterThan(0); s.points += left; expect(settle(s)).toContain(DEEP); expect(s.wanted).toBeNull(); expect(spare(s)).toBe(0); expect(use(s, DEEP, 1)).toBe(true); });
  it('can always be reached, and never names a hidden one', () => { for (const p of PAGES) { const s = shelf(); s.met = [...TREE_IDS]; s.points = 60; want(s, p.id); expect(s.known.includes(p.id) || p.from !== 'tree', p.name).toBe(true); if (p.from !== 'tree') expect(s.wanted).toBeNull(); } });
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
