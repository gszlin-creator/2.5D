import { expect, test } from 'vitest';
import * as THREE from 'three';
import { flatTo, seatOn, squash } from '../src/render/squash';

test('a foe with something on it is flattened to a low step, spreads out, and leaves room to sit', () => {
  for (const tall of [0.9, 2.4, 4.8, 7]) {
    const m = new THREE.Object3D(); squash(m, tall);
    expect(m.scale.y * tall).toBeCloseTo(flatTo(tall)); expect(flatTo(tall)).toBeLessThanOrEqual(1.15); expect(flatTo(tall)).toBeLessThan(tall * 0.5);
    expect(m.scale.x).toBeGreaterThan(1); expect(m.scale.x).toBeLessThanOrEqual(1.45); expect(m.scale.z).toBe(m.scale.x);
    expect(seatOn(tall)).toBeGreaterThan(0); expect(seatOn(tall)).toBeLessThan(flatTo(tall));
  }
  const m = new THREE.Object3D(); squash(m, 5, 0); expect(m.scale.toArray()).toEqual([1, 1, 1]);
});
