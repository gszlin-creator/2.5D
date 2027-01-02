import { pit } from './arms';
import { lay, pack } from './bake';
import { BEASTS } from './beasts';
import { KEPT } from './clay';
import { GIANTS } from './giants';
import { goblin } from './goblin';
import { form } from './goblin-forms';
import { closet, SETS, type SetId } from './wardrobe';
import { skeleton } from './goblin-bones';
import { finished } from './larder';
import { heavy, prop, PROPS, STOCK } from './props';
import { gloomreach } from '../stroll/gloomreach';
import { CROWD } from '../stroll/people';

/* Run by a build, never by the game. */

/** What the Merchant sets out in, worked out and packed. */
export function bake(): Record<string, string> { goblin(); return Object.fromEntries([...KEPT].map(([n, g]) => [n, pack(g)])); }
/** Everybody and everything else, one at a time, each for a file of its own. */
export function* larder(): Generator<[string, Uint8Array]> {
  const all = [...Object.values(BEASTS), ...Object.values(GIANTS).map((g) => g.make), ...[...STOCK, 'stamp' as const].map((id) => () => heavy(id)), ...PROPS().map((id) => () => prop(id)), pit, ...CROWD.map((e) => e.make)];
  for (const make of all) { const f = finished(make()); if (f) yield [f.name, lay(f.skin, f.joints)]; }
  // the shade of the city, in a few steps fewer, which halves it
  const city = gloomreach(); for (;;) { const q = city.next(); if (q.done) { yield ['shade-gloomreach', (q.value.town.nook!.map.image.data as Uint8Array).map((v) => Math.min(255, Math.round(v / 4) * 4))]; break; } }
  // what he turns into is made in one go, out of more than one skin, and so are the clothes he did not come in
  const had = new Set(KEPT.keys()), wear = closet(skeleton()); for (const id of Object.keys(SETS) as SetId[]) wear(id); form('hobgoblin'); form('fomorelin'); for (const [n, g] of KEPT) if (!had.has(n)) yield [n, lay(g)];
}
