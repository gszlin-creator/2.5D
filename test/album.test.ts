import { describe, expect, it } from 'vitest';
import { FOES } from '../src/sim/data';
import mugs from '../public/mugs.json';

describe('the album', () => {
  it('has a portrait for every foe: run node tools/mugs.mjs after adding one', () => {
    for (const id of Object.keys(FOES)) expect((mugs as Record<string, string>)[id], id).toMatch(/^data:image\//);
  });
});
