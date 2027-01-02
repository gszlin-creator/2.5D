import { expect, test } from 'vitest';
import { makeEnemy, newGame } from '../src/sim/engine';
import { sealsOn, tellSkill } from '../src/ui/look/tells';

/* What the fight shows has to be what the rules go by: a skill is gold exactly while the foe is in a state it cashes in on. */
const fight = () => { const s = newGame(5); s.enemy = makeEnemy('cutpurse', 1); s.mode = 'fight'; return s; };

test('the foe wears the states it is in, and no others', () => {
  const s = fight(); expect(sealsOn(s)).toEqual([]);
  s.enemy!.burn = 3; s.enemy!.stagger = 1; expect(sealsOn(s)).toEqual(['burn', 'stagger']);
  s.enemy!.burn = 0; s.enemy!.stagger = 0; s.enemy!.slow = 2; s.party[0].sharp = 1; expect(sealsOn(s)).toEqual(['trap', 'sharp']);
  s.enemy = null; expect(sealsOn(s)).toEqual([]);
});

test('a skill is gold only while the foe is in a state it wants', () => {
  const s = fight();
  expect(tellSkill(s, 'bonk', sealsOn(s))).toBe(' k-payoff');
  s.enemy!.stagger = 1; expect(tellSkill(s, 'bonk', sealsOn(s))).toBe(' k-payoff wants'); expect(tellSkill(s, 'gale', sealsOn(s))).not.toContain('wants');
  s.enemy!.stagger = 0; s.enemy!.burn = 2; expect(tellSkill(s, 'gale', sealsOn(s))).toContain('wants'); expect(tellSkill(s, 'bonk', sealsOn(s))).not.toContain('wants');
  expect(tellSkill(s, 'kindle', sealsOn(s))).toBe(' k-setup'); expect(tellSkill(s, 'guard', sealsOn(s))).toBe(' k-answer');
});

test('Headbutt counts a trapped foe once it has learnt Not Fair, as the rules do', () => {
  const s = fight(); s.enemy!.slow = 3; expect(tellSkill(s, 'bonk', sealsOn(s))).not.toContain('wants');
  s.used = { bonk: 480 }; expect(tellSkill(s, 'bonk', sealsOn(s))).toContain('wants');
});
