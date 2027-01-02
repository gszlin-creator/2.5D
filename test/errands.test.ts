import { describe, expect, it } from 'vitest';
import { newGame, settle, unlocked } from '../src/sim/engine';
import { ERRANDS, ERRAND_IDS, errand, errandLines, errandsFor, raise, toTell, topic } from '../src/sim/errands';
import { SKILLS } from '../src/sim/data';
import { WHO } from '../src/stroll/people';

describe('errands', () => {
  it('runs from a question to a skill, one step at a time, and counts only from when it was asked', () => {
    const s = newGame(); s.beaten = { knucklebone: 50 }; expect(topic(s, 'marrow')).toBe('What is that little book?'); expect(topic(s, 'vane')).toBeNull(); expect(errandLines(s)).toEqual([ERRANDS.manual.rumour]);
    raise(s, 'marrow'); expect(errand(s, 'manual')).toMatchObject({ at: 'doing', n: 0 }); expect(raise(s, 'marrow').say[0]).toBe('Beat ten Last Bells. That is 0 so far.'); s.beaten.knucklebone = 54; s.beaten.spindle = 3; expect(errandLines(s)).toEqual(['Page Six, for Doctor Marrow: beat ten Last Bells, 7 of 10']);
    s.beaten.knucklebone = 60; expect(toTell(s)).toBe('manual'); expect(raise(s, 'marrow').notes).toBe(10); expect(s.notes).toBe(10); expect(errand(s, 'manual')).toMatchObject({ at: 'doing', task: { job: 'Dig ten loads' } });
    s.worked = { dig: 10 }; raise(s, 'marrow'); expect(s.notes).toBe(20); expect(unlocked(s, 'slaps')).toBe(false); s.bossesBeaten = 1; const r = raise(s, 'marrow'); expect(r.won).toBe('slaps'); expect(r.ev).toMatchObject([{ t: 'learn', id: 'slaps' }]);
    expect(unlocked(s, 'slaps')).toBe(true); expect(s.freshSkills).toEqual(['the-five-slaps']); expect(topic(s, 'marrow')).toBeNull(); expect(errandLines(s)).toEqual([]); const t = JSON.parse(JSON.stringify(s)); settle(t); expect(t.learnt).toContain('slaps');
  });
  it('tells the page under it what came of a talk', () => { const s = newGame(), told: unknown[] = []; const e = errandsFor(s, (ev) => told.push(...ev)); expect(e.raise('marrow')).toEqual(ERRANDS.manual.tasks[0].say); expect(told).toEqual([]); });
  it('is asked by somebody who is there, ends in a skill nothing else gives, and is said in short lines', () => {
    for (const id of ERRAND_IDS) { const E = ERRANDS[id]; expect(WHO[E.who]).toBeDefined(); expect(SKILLS[E.skill].deed).toBeTruthy(); for (const l of [E.ask, E.rumour, ...E.tasks.flatMap((t) => [...t.say, ...t.back])]) { expect(l.split(' ').length, l).toBeLessThanOrEqual(12); expect(l).not.toMatch(/—/); } }
  });
});
