import * as THREE from 'three';
import { expect, test } from 'vitest';
import { crevices } from '../src/render/hide';

/** Two boxes pushed into each other, so that there is a crease between them. */
const heap = (apart: number) => [0, apart].map((x) => { const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4).toNonIndexed(), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return { g, at: new THREE.Matrix4().makeTranslation(x, 0, 0) }; });
const shaded = (apart: number) => { const h = heap(apart); crevices(h, 0.1); return h.flatMap(({ g }) => [...g.attributes.color.array]); };

test('the shade in a crease is the same the second time, when it is not worked out again', () => {
  const first = shaded(0.8); expect(Math.min(...first)).toBeLessThan(0.9); expect(shaded(0.8)).toEqual(first);
});
test('shapes that stand differently get shade of their own', () => { expect(shaded(0.5)).not.toEqual(shaded(0.8)); });
