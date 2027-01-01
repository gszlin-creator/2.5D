import * as THREE from 'three';
import { expect, test } from 'vitest';
import { Joint, mat, type Model } from '../src/render/rig';
import { Solid } from '../src/render/solid';

/** A small body: a trunk, and an arm that crowds it. `long` tells one from another, so neither borrows the other's shade. */
const body = (long: number): Model => { const root = new Joint(), m = mat('806040'); root.box([0, 1, 0], [0.8, long, 0.6], m); root.joint([0.35, 1, 0.1]).box([0, 0, 0], [0.3, 1.2, 0.3], m); return { root, w: 2, h: 2, pose() {} }; };
const colours = (s: Solid) => { const all: number[] = []; s.mesh.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.ink) all.push(...o.geometry.attributes.color.array); }); return all; };

test('a foe put together a little at a time comes out as one made at once', () => {
  const slow = new Solid(body(1.5), 1, true, true); expect(colours(slow)).toEqual([]);
  let turns = 1; while (!slow.ahead(0)) turns++; expect(turns).toBeGreaterThan(3);
  expect(colours(slow).length).toBeGreaterThan(0); expect(colours(slow)).toEqual(colours(new Solid(body(1.5)))); expect(slow.ahead(0)).toBe(true);
});
