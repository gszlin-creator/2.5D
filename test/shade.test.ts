import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { box } from '../src/render/scenery';
import { Cells, CELLS, RoadShade } from '../src/render/shade';
import { SITES } from '../src/render/sites';
import { gloomreach } from '../src/stroll/gloomreach';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const all = <T>(g: Generator<unknown, T>) => { for (;;) { const q = g.next(); if (q.done) return q.value; } };
/** As the picture sees it: below 95 of 255 nothing is shaded at all. */
const OPEN = 95, at = (d: Uint8Array, W: number, H: number, x: number, y: number, z: number) => d[(z * H + y) * W + x];

describe('soft shade', () => {
  it('lies beside a crate and leaves the open floor alone', () => {
    const c = new Cells(V(-4, -1, -4), V(4, 3, 4)); c.ground(() => 0); all(c.stand(box(1.5, 1.5, 1.5, 0, 0.75, 0))); const n = all(c.done()), { data, width: W, height: H } = n.map.image as { data: Uint8Array; width: number; height: number };
    const floor = (x: number) => at(data, W, H, Math.floor((x + 4) * CELLS), CELLS, 4 * CELLS);
    expect(floor(0.85)).toBeGreaterThan(125); expect(floor(0.85)).toBeGreaterThan(floor(1.3)); expect(floor(2.6)).toBeLessThan(OPEN);
  });
  it('joins up where two stretches of road meet, and forgets a stretch that is gone', () => {
    const r = new RoadShade(98, 14), wall = box(4, 2, 0.5, 14, 1, 0), none = box(0.01, 0.01, 0.01, 7, -0.9, 0), d = r.nook.map.image.data as Uint8Array, W = 98 * CELLS, H = 6 * CELLS, by = (x: number) => at(d, W, H, ((Math.floor(x * CELLS) % W) + W) % W, CELLS, Math.floor(11.45 * CELLS));
    all(r.lay(0, wall, () => 0)); all(r.shade(0)); all(r.lay(1, none, () => 0)); all(r.shade(1));
    expect(Math.abs(by(13.6) - by(14.4))).toBeLessThan(6); expect(by(14.4)).toBeGreaterThan(OPEN); expect(by(24)).toBeLessThan(OPEN);
    r.drop(0); r.drop(1); all(r.lay(7, none, () => 0)); all(r.shade(7)); expect(by(12.5)).toBeLessThan(OPEN);
  });
  // new places too: if this fails, the place was not built with Still or Town
  it('comes with every place', () => {
    for (const [id, make] of Object.entries(SITES)) { const made = make(), site = 'next' in made ? all(made) : made, n = site.group.children.find((c) => c.userData.nook)?.userData.nook; expect(n, id).toBeTruthy(); expect((n.map.image.data as Uint8Array).some((v: number) => v > 150), id).toBe(true); }
    expect(all(gloomreach()).town.nook).toBeTruthy();
  }, 30000); // nine places and a city: the time depends on the machine, the checks do not
});
