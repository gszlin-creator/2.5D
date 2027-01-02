import { describe, expect, it, vi } from 'vitest';
import { SKILLS, SKILL_IDS } from '../src/sim/data';
import { newGame, restOf } from '../src/sim/engine';
import { type Kit, firstKit } from '../src/sim/hoard';
import * as LIB from '../src/sim/library';
import { BREAKS, FILE_IDS, FORMS, FORM_IDS, LIMBS, LINE, PAGE, PAGES, type Shelf, WISHES, answers, byLevel, canTurn, cardId, entryName, fits, folderOf, foldersOf, giveBack, goes, handFor, needs, open, pageOf, pathTo, playedBy, raise, settle, shown, spare, standing, stepsLeft, stuck, unlock, use, want, working } from '../src/sim/library';
import { measure } from '../src/sim/measure';

const shelf = (): Shelf => ({ known: ['lit-bottle', 'patched-bellows', 'headbutt', 'jaw-trap', 'pot-lid'], fresh: [], slots: ['lit-bottle', 'headbutt', 'jaw-trap', 'pot-lid'], uses: {}, unlocked: [], points: 8, met: [], wanted: null, places: [1, 1, 1, 1], notes: 100, forms: [], kit: firstKit(), things: ['cleaver', 'merchant'], broken: [], form: null, auto: 'tap', kept: ['unarmed', 'armed'], rumours: [], pinned: null });
/** Unlocks everything there is, and says how many cards that was. */
const buyAll = (L: typeof LIB, s: Shelf) => { for (let go = true; go;) { go = false; for (const l of Object.keys(L.LIMBS)) if (L.unlock(s, l)) go = true; } return s.unlocked.length; };
/** The cabinet as it will be when every agreed skill is in the game. */
const UNBUILT = ['Pass It On', 'Also On Fire', 'Put It Out', 'Everything Burns'];
async function later(names: string[]): Promise<typeof LIB> {
  vi.resetModules(); vi.doMock('../src/sim/data', async () => { const D = await vi.importActual<typeof import('../src/sim/data')>('../src/sim/data'), more = Object.fromEntries(names.map((name, i) => [`x${i}`, { ...D.SKILLS.bonk, name }])); return { ...D, SKILLS: { ...D.SKILLS, ...more }, SKILL_IDS: [...D.SKILL_IDS, ...Object.keys(more)] }; });
  const L = await import('../src/sim/library'); vi.doUnmock('../src/sim/data'); vi.resetModules(); return L;
}
describe('the cabinet', () => {
  it('holds every skill of the game but those that come with gear', () => { const gone = ['Shallow Grave', 'Reel In', 'Loose Change', 'Throw Anchor', 'Skull Toss']; expect(PAGES.map((p) => p.name).sort()).toEqual(SKILL_IDS.map((k) => SKILLS[k].name).filter((n) => !gone.includes(n)).sort()); for (const p of PAGES) expect(pageOf(p.skill)).toBe(p); });
  it('has nothing unfinished on any page', () => { for (const p of PAGES) { expect(p.text.length, p.name).toBeGreaterThan(8); expect(p.where, p.name).toBeTruthy(); } for (const l of Object.values(LIMBS)) for (const r of l.rungs) { expect(r.text.length, r.name).toBeGreaterThan(12); expect(r.line, r.name).toBeTruthy(); } expect(JSON.stringify([PAGES, LIMBS])).not.toMatch(/To be written|To be decided|undefined|Passive \d/); });
  it('shows no drawer or folder that is empty', () => { expect(FILE_IDS).toEqual(['unarmed', 'armed', 'alchemy', 'tinker', 'mend', 'hob', 'arson']); for (const f of FILE_IDS) for (const l of foldersOf(f)) expect(LINE[l.id].length + PAGES.filter((p) => folderOf(p.id) === l.id).length, l.id).toBeGreaterThan(0); expect(foldersOf('armed').map((l) => l.id)).toEqual(['armed', 'armed/one-handed/scrapping', 'armed/two-handed']); });
  it('knows which comes first', () => { const g = goes(PAGE['patched-bellows'], PAGE['lit-bottle'])!; expect([g.first.name, g.then.name, g.tie]).toEqual(['Lit Bottle', 'Patched Bellows', 'burn']); });
  it('swaps, and trades places', () => { const s = shelf(); expect(use(s, 'patched-bellows', 1)).toBe(true); expect(s.slots[1]).toBe('patched-bellows'); use(s, 'pot-lid', 0); expect(s.slots).toEqual(['pot-lid', 'patched-bellows', 'jaw-trap', 'lit-bottle']); expect(use(s, 'bite', 0)).toBe(false); expect(fits(s, PAGE['hot-coals'])).toBe(2); });
  it('says what a level will bring, but nothing of what foes teach until it is his', () => { const s = shelf(); expect(shown(s, PAGE['pot-lid'])).toBe(true); expect(PAGE['pot-lid'].where).toBe('Comes at level 2'); expect(byLevel(1).sort()).toEqual(['headbutt', 'lit-bottle', 'rusty-nail', 'wind-up-rat']); expect(byLevel(16).sort()).toEqual(['headbutt', 'lit-bottle', 'pot-lid', 'rusty-nail', 'wind-up-rat']); expect(shown(s, PAGE.tantrum)).toBe(false); expect(PAGE.tantrum.where).toBe('Rootvault, depth 10'); expect(shown(s, PAGE.bite)).toBe(false); s.known.push('bite'); expect(shown(s, PAGE.bite)).toBe(true); });
  it('keeps a hidden drawer shut until he opens it, or has a skill from it', () => { const s = shelf(); expect(open(s, 'arson')).toBe(false); expect(unlock(s, 'arson')).toBeNull(); s.met.push('arson'); expect(open(s, 'arson')).toBe(true); const q = shelf(); q.known.push('hot-coals'); expect(open(q, 'arson')).toBe(true); expect(FILE_IDS.filter((f) => !open(shelf(), f))).toEqual(['hob', 'arson']); q.forms.push('hob'); expect(open(q, 'hob')).toBe(true); });
  it('counts only what works with what he holds, and finds him something that will do', () => { expect([needs('pocket-sand'), needs('headbutt')]).toEqual(['one', null]); expect(working(['headbutt', 'pot-lid', null, null], 'spade')).toEqual(['headbutt', null, null, null]); expect(handFor(['spade'], 'spade', 'pot-lid')).toBeNull(); expect(handFor(['merchant', 'spade', 'sock'], 'spade', 'pot-lid')).toBe('sock'); expect(handFor(['cleaver'], 'hook', 'headbutt')).toBe('hook'); });
  it('raises a slot twice, for notes and nothing else', () => { const s = shelf(); expect(raise(s, 0)).toBe(true); expect([s.places[0], s.notes]).toEqual([2, 80]); expect(raise(s, 0)).toBe(true); expect([s.places[0], s.notes]).toEqual([3, 20]); expect(raise(s, 0)).toBe(false); s.notes = 19; expect(raise(s, 1)).toBe(false); expect(Object.keys(BREAKS)).toEqual(['2', '3']); });
});
describe('folders', () => {
  it('put every passive and every skill points can buy in one line, once', () => { const all = Object.values(LINE).flat(), skills = all.flatMap((e) => ('skill' in e ? [e.skill] : [])); expect(skills.sort()).toEqual(PAGES.filter((p) => p.from === 'tree').map((p) => p.id).sort()); expect(all.length - skills.length).toBe(30); const ids = Object.keys(LINE).flatMap((l) => LINE[l].map((e) => cardId(l, e))); expect(new Set(ids).size).toBe(ids.length); });
  it('file every skill in a folder of its own drawer', () => { for (const p of PAGES) expect(folderOf(p.id).split('/')[0], p.name).toBe(p.file); });
  it('unlock in order, for a point each, out of one pool', () => {
    const s = shelf(); expect(unlock(s, 'unarmed/battering-ram')).toBeNull(); expect(standing(s, 'unarmed/battering-ram', 0)).toEqual({ after: 'Kick Them Down', folder: 'Basics' });
    expect(unlock(s, 'unarmed')).toEqual({ rung: 0 }); expect(unlock(s, 'unarmed/battering-ram')).toEqual({ rung: 0 }); expect(s.unlocked).toEqual(['kick-them-down', 'running-start']); expect(spare(s)).toBe(6); s.points = 2; expect(unlock(s, 'tinker')).toBeNull();
  });
  it('ask for what comes before a folder, even through one that is not there yet', () => { const s = shelf(); expect(standing(s, 'armed/one-handed/scrapping', 0)).toEqual({ after: 'Fourth Time Lucky', folder: 'Basics' }); expect(unlock(s, 'armed/one-handed/scrapping')).toBeNull(); unlock(s, 'armed'); expect(unlock(s, 'armed/one-handed/scrapping')).toEqual({ skill: 'pocket-sand' }); expect(s.known).toContain('pocket-sand'); });
  it('give the last card back with its point, unless something needs it', () => {
    const s = shelf(), at = 'armed/one-handed/scrapping'; unlock(s, 'armed'); unlock(s, at); expect(stuck(s, 'armed')).toBeTruthy(); use(s, 'pocket-sand', 0); expect(giveBack(s, at)).toBe(false); use(s, 'lit-bottle', 0);
    expect(giveBack(s, at)).toBe(true); expect(s.known).not.toContain('pocket-sand'); expect(giveBack(s, 'armed')).toBe(true); expect(spare(s)).toBe(8); expect(giveBack(s, 'armed')).toBe(false);
  });
  it('can all be unlocked, with nothing left over', () => { const s = { ...shelf(), points: 200, met: [...FILE_IDS] }; expect(buyAll(LIB, s)).toBe(Object.values(LINE).flat().length); expect(FORM_IDS.some((f) => canTurn(s, f))).toBe(false); });
  it('end with whatever has a price, so it can always be given back', () => { for (const l of Object.values(LIMBS)) l.rungs.forEach((r, i) => { if (r.price) expect(i, r.name).toBe(l.rungs.length - 1); }); });
  it('never sell a form: it has to be won, and says where', () => { const s = shelf(); for (const f of FORM_IDS) { expect(FORMS[f].where, f).toBeTruthy(); expect(canTurn(s, f)).toBe(false); s.forms.push(f); expect(canTurn(s, f)).toBe(true); } expect(Object.values(LIMBS).flatMap((l) => l.rungs.map((r) => r.name))).not.toContain('Hobgoblin'); });
});
describe('a skill that has just been built', () => {
  it('turns up in its folder by itself, and leaves his cards alone', async () => { const L = await later(['Also On Fire']), names = (M: typeof LIB) => Object.entries(M.LINE).flatMap(([limb, es]) => es.map((e) => M.entryName(limb, e))); expect(names(LIB)).not.toContain('Also On Fire'); expect(names(L)).toContain('Also On Fire'); expect(names(L).filter((n) => n !== 'Also On Fire')).toEqual(names(LIB)); expect(LINE['alchemy/throwing-it'].map((e) => entryName('alchemy/throwing-it', e))).toEqual(['Topped Up', 'Glue Pot', 'Warm Arm']); const s = shelf(); s.unlocked = ['topped-up']; expect(standing(s, 'alchemy/throwing-it', 0)).toBe('his'); expect(standing(s, 'alchemy/throwing-it', 1)).toBe('next'); });
  it('has its place kept, every one still to come', async () => {
    const L = await later(UNBUILT); for (const n of UNBUILT) expect(L.PAGES.some((p) => p.name === n), n).toBe(true); for (const p of L.PAGES) expect(L.folderOf(p.id).split('/')[0], p.name).toBe(p.file);
    const s: Shelf = { ...shelf(), points: 200, met: [...L.FILE_IDS] }; expect(buyAll(L, s)).toBe(Object.values(L.LINE).flat().length); expect(Object.values(L.LINE).flat().length).toBeGreaterThan(Object.values(LINE).flat().length + 1);
    for (const p of L.PAGES.filter((q) => q.from === 'tree')) { const q: Shelf = { ...shelf(), points: 60, met: [...L.FILE_IDS] }; L.want(q, p.id); expect(q.known.includes(p.id), p.name).toBe(true); }
  });
});
describe('wanting a skill', () => {
  it('leads there through every folder on the way, and only them', () => { expect([...new Set(pathTo(shelf(), 'pocket-sand').map((q) => q.limb))]).toEqual(['armed', 'armed/one-handed/scrapping']); });
  it('spends his points on the way there, and ends when it is his', () => { const s = shelf(); s.points = 1; expect(want(s, 'pocket-sand')).toEqual([]); expect(spare(s)).toBe(0); expect(stepsLeft(s, 'pocket-sand')).toBe(1); s.points++; expect(settle(s)).toEqual(['pocket-sand']); expect(s.wanted).toBeNull(); });
  it('never offers what points cannot buy', () => { for (const p of PAGES.filter((q) => q.from !== 'tree')) { const s = shelf(); s.points = 60; want(s, p.id); expect(s.wanted).toBeNull(); } for (const w of WISHES) expect(answers(shelf(), w.id).every((x) => x.p.from === 'tree')).toBe(true); });
});
describe('measuring four skills', () => {
  const at = () => Object.assign(newGame(7), { level: 20, mile: 20, gear: { blade: 10, sack: 10, coat: 10, lantern: 10 } }), m = (four: string[], uses = 0, kit?: Kit) => measure(at(), playedBy(four).map((k) => k && { skill: k, uses }), 'all', kit), some = ['lit-bottle', 'headbutt', 'pot-lid', 'quick-stitches'];
  it('is the same every time, and leaves his game alone', () => { const s = at(), was = JSON.stringify(s); const a = measure(s, [{ skill: 'kindle' }, null, null, null]); expect(measure(s, [{ skill: 'kindle' }, null, null, null])).toEqual(a); expect(JSON.stringify(s)).toBe(was); });
  it('counts what skills do for each other', () => { expect(m(['patched-bellows', 'lit-bottle', 'pot-lid', 'quick-stitches']).damage).toBeGreaterThan(m(['patched-bellows', 'pocket-sand', 'pot-lid', 'quick-stitches']).damage); });
  it('gives a lid to defence and stitches to sustain', () => { const a = m(['lit-bottle', 'headbutt', 'jaw-trap', 'pot-lid']), b = m(['lit-bottle', 'headbutt', 'jaw-trap', 'quick-stitches']); expect(a.defence).toBeGreaterThan(b.defence); expect(b.sustain).toBeGreaterThan(a.sustain); });
  it('counts what he has on him, unless it is broken', () => { const club: Kit = { ...firstKit(), hand: 'jotunn' }, orb: Kit = { ...firstKit(), sack1: 'orb' }, plain = m(some, 0, firstKit()); expect(m(some, 0, club).damage).toBeGreaterThan(plain.damage); expect(m(some, 0, orb).defence).toBeGreaterThan(plain.defence); const s = at(); s.broken = ['jotunn']; expect(measure(s, playedBy(some).map((k) => k && { skill: k }), 'all', club).damage).toBeLessThan(plain.damage * 1.02); });
  it('goes up with practice', () => { expect(restOf(at(), 'bonk')).toBeGreaterThan(0); expect(m(some, 23000).power).toBeGreaterThan(m(some).power); });
});
describe('the skill economy', () => {
  it('gives every skill one of four kinds, and a seal only from the four a player can see', () => { for (const p of PAGES) { expect(Object.keys(LIB.KINDS), p.name).toContain(LIB.kindOf(p)); for (const t of [...LIB.leaves(p), ...LIB.wants(p)]) expect(LIB.SEALS).toContain(t); } expect(LIB.kindOf(PAGE['lit-bottle'])).toBe('setup'); expect(LIB.kindOf(PAGE['patched-bellows'])).toBe('payoff'); expect(LIB.kindOf(PAGE['pot-lid'])).toBe('answer'); expect(LIB.stops(PAGE['pot-lid'])).toBe('red'); expect(LIB.stops(PAGE['pocket-sand'])).toBe('violet'); expect(LIB.meets(PAGE['lit-bottle'], 'burn', 'leaves', ['patched-bellows', 'headbutt', null]).map((q) => q.id)).toEqual(['patched-bellows']); });
  it('keeps two drawers open and no more, and only open drawers have habits at work', () => {
    const s = shelf(); expect(LIB.keep(s, 'alchemy')).toBe(false); expect(LIB.keep(s, 'armed')).toBe(true); expect(s.kept).toEqual(['unarmed']); expect(LIB.keep(s, 'alchemy')).toBe(true); expect(LIB.awake(s, 'alchemy')).toBe(true); expect(LIB.awake(s, 'armed')).toBe(false);
    expect(LIB.firstKept([])).toEqual(['unarmed', 'armed']); expect(LIB.firstKept(['topped-up', 'kick-them-down']).sort()).toEqual(['alchemy', 'unarmed']); for (const k of Object.keys(LIB.FILE_OF)) expect(FILE_IDS).toContain(LIB.FILE_OF[k]);
  });
  it('shows what is to be found as a rumour: only the nearest in each place, and never what he has', () => {
    expect(LIB.rumoursFor([], ['chapel'])).toEqual(['hot-coals']); expect(LIB.rumoursFor(['hot-coals'], ['chapel'])).toEqual(['patched-bellows']); expect(LIB.rumoursFor(['hot-coals', 'patched-bellows', 'sharpen'], ['chapel'])).toEqual([]); expect(LIB.siteOf(PAGE['patched-bellows'])).toEqual({ place: 'chapel', depth: 3 }); expect(LIB.siteOf(PAGE.headbutt)).toBeNull();
    const s = { ...shelf(), rumours: ['jaw-trap'] }; expect(LIB.sealedIn(s, folderOf('jaw-trap')).map((p) => p.id)).toEqual(['jaw-trap']); for (const p of PAGES.filter((q) => LIB.siteOf(q))) expect(SKILLS[p.skill].rumour, p.name).toBeTruthy();
  });
});
