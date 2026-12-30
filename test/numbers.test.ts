import { describe, expect, it } from 'vitest';
import { FOES, JOBS, SKILLS, SKILL_IDS, WEAPONS } from '../src/sim/data';
import { type Event, makeEnemy, newGame, step } from '../src/sim/engine';
import { BOLD, THIN, double, set } from '../src/ui/glyphs';
import { KINDS, SAYS, brief, kindOf } from '../src/ui/numbers';

/** One skill used on one foe, in a state of our choosing, and what came of it. */
function use(skill: (typeof SKILL_IDS)[number], foe: object = {}, me: object = {}, more: object = {}) {
  const s = Object.assign(newGame(5), more); s.level = 20; s.learnt = SKILL_IDS.filter((k) => SKILLS[k].from); s.mode = 'fight';
  s.enemy = Object.assign(makeEnemy('cutpurse', 40), { swing: 99 }, foe);
  Object.assign(s.party[0], { hp: 50, swing: 99, slots: [{ skill, rule: 'ready' }, null, null, null] }, me);
  const ev: Event[] = []; for (let i = 0; i < 15 && !ev.some((e) => e.t === 'land'); i++) ev.push(...step(s));
  return ev.find((e) => e.t === 'land')!;
}

describe('what the fight says', () => {
  it('has a letter for everything it may have to spell', () => {
    const words = [...Object.values(SKILLS), ...Object.values(FOES), ...Object.values(JOBS), ...Object.values(WEAPONS)].map((x) => x.name).concat(Object.values(SAYS).map((x) => x.text), 'Paid in Full', 'Critical!', 'Perfect!', 'Good as mine', '+12 gold');
    for (const w of words) for (const c of w.toUpperCase()) if (c !== ' ') expect(BOLD.has(c), `${c} in ${w}`).toBe(true);
    for (const c of `-+${brief(12345)}${brief(6789012)}0123456789`.toUpperCase()) { expect(THIN.has(c)).toBe(true); expect(BOLD.has(c)).toBe(true); }
  });
  it('is cut square, and doubles onto the same grid', () => {
    for (const face of [BOLD, THIN]) for (const [c, g] of face) expect(new Set(g.map((r) => r.length)).size, c).toBe(1);
    const a = set('128', BOLD), b = double(a); expect([b.w, b.h]).toEqual([a.w * 2, a.h * 2]);
  });
  it('gives every skill a look, and dulls swings that a shell takes', () => {
    for (const k of SKILL_IDS) expect(KINDS[kindOf(k)]).toBeDefined();
    expect(kindOf('swing', 'crab')).toBe('dull'); expect(kindOf('swing', 'cutpurse')).toBe('hit');
  });
});

describe('crits and statuses', () => {
  it('calls a hit critical only when a set-up earned it', () => {
    expect(use('bonk')).not.toHaveProperty('crit');
    expect(use('bonk', { stagger: 9 })).toMatchObject({ crit: 'dazed' });
    expect(use('skulls', { slow: 9 })).toMatchObject({ crit: 'held' });
    expect(use('gale', { burn: 9, burnPower: 5 })).toMatchObject({ crit: 'lit' });
    expect(use('anchor', {}, { sharp: 1, edge: 2 })).toMatchObject({ crit: 'sharp' });
  });
  it('names a condition when it takes hold, and not again while it lasts', () => {
    expect(use('kindle')).toMatchObject({ left: ['burning'] });
    expect(use('kindle', { burn: 5, burnPower: 1e6 })).not.toHaveProperty('left');
    expect(use('coals', { burn: 9, burnPower: 5 })).toMatchObject({ left: ['hotter'] });
    expect(use('frost')).toMatchObject({ left: ['trapped'] });
    expect(use('sand')).toMatchObject({ left: ['blinded'] });
    expect(use('sharpen')).toMatchObject({ left: ['sharpened'] });
    expect(use('frenzy')).toMatchObject({ left: ['furious'] });
    expect(use('rummage', {}, { cds: { bonk: 9 }, slots: [{ skill: 'rummage', rule: 'ready' }, { skill: 'bonk', rule: 'ready' }, null, null] })).toMatchObject({ left: ['hurried'] });
  });
  it('covers what comes out of the sack', () => {
    const core = (load: string, foe: object = {}) => use('bonk', foe, { energy: 100 }, { owned: Object.keys(WEAPONS), hand: 'fish', load });
    expect(core('junk')).not.toHaveProperty('crit');
    expect(core('junk', { hole: true })).toMatchObject({ id: 'core', crit: 'hole' });
    expect(core('cleaver', { stagger: 9 })).toMatchObject({ crit: 'dazed' });
    expect(core('spade')).toMatchObject({ left: ['buried'] });
    expect(core('club')).toMatchObject({ left: ['burning'] });
    expect(core('pick')).toMatchObject({ left: ['staggered'] });
    expect(core('hook')).toMatchObject({ left: ['hurried'] });
    const sock = { owned: ['cleaver', 'sock'], hand: 'sock' }, spade = { owned: ['cleaver', 'spade'], hand: 'spade' };
    expect(use('change', {}, { coins: 2 }, sock)).not.toHaveProperty('crit');
    expect(use('change', {}, { coins: 6 }, sock)).toMatchObject({ crit: 'coins' });
    expect(use('grave', {}, {}, spade)).toMatchObject({ left: ['undermined'] });
  });
});
