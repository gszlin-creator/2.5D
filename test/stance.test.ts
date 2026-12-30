import * as THREE from 'three';
import { expect, it } from 'vitest';
import { merchant } from '../src/render/merchant';
import type { Joint } from '../src/render/rig';

it('his feet are on the floor when he works or fights', () => {
  const m = merchant(), v = new THREE.Vector3(), legs: Joint[] = [], under = (o: THREE.Object3D): Joint[] => [o as Joint, ...o.children.flatMap(under)];
  m.root.children.forEach((j) => { if (j.name !== 'hips') legs.push(...under(j)); });
  for (const anim of ['stand', 'dig', 'hammer', 'cut', 'cutUp', 'jab', 'kick', 'guard', 'cast', 'mend', 'hone', 'haul']) for (let i = 0; i < 24; i++) {
    m.pose({ t: i * 0.61, anim, k: i / 23, walk: 0, windup: 0, stun: 0, attack: 0 }); m.root.updateMatrixWorld(true);
    let low = 9;
    for (const j of legs) for (const g of j.parts ?? []) { const a = g.attributes.position; for (let n = 0; n < a.count; n++) low = Math.min(low, v.fromBufferAttribute(a, n).applyMatrix4(j.matrixWorld).y); }
    expect(Math.abs(low), `${anim} at ${(i / 23).toFixed(2)}`).toBeLessThan(0.07);
  }
});
