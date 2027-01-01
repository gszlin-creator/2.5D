import { expect, test } from 'vitest';
import { further, pack, unpack } from '../src/carry';
import { type State, newGame, settle, step } from '../src/sim/engine';

test('a save survives the trip in a link, and plays on', () => {
  const state = newGame(7);
  for (let n = 0; n < 5000; n++) step(state);
  const back = unpack(pack({ state, at: 5 }))!;
  expect(back).toEqual(JSON.parse(JSON.stringify({ state, at: 5 })));
  settle(back.state);
  for (let n = 0; n < 100; n++) expect(step(back.state)).toEqual(step(state));
});
test('a broken or doctored link is ignored', () => {
  const state = newGame(7);
  for (const h of ['', '#save=', '#save=%%%', '#save=' + btoa('{}'), pack({ state: { ...state, sets: '<img>' as never }, at: 1 }), pack({ state: { ...state, gold: null as never }, at: 1 })]) expect(unpack(h)).toBeNull();
});
test('a link never replaces a save that has come further', () => {
  const near = { state: newGame(1), at: 9 }, far = { state: { ...newGame(2), dives: { pit: { deep: 8, land: 5 } } }, at: 1 };
  expect(further(far, near)).toBe(far); expect(further(near, far)).toBe(far);
  expect(further(null, near)).toBe(near); expect(further(near, null)).toBe(near); expect(further(null, null)).toBeNull();
  // a save from the old road counts by its room
  const older = { state: { ...newGame(3), dives: undefined, mile: 9 } as unknown as State, at: 2 }; expect(further(older, far)).toBe(older); expect(further(near, older)).toBe(older);
});
