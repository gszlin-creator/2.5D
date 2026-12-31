import * as THREE from 'three';
import { expect, test } from 'vitest';
import { form, type FormId, FORMS } from '../src/render/goblin-forms';

for (const id of Object.keys(FORMS) as FormId[]) test(`${id}: stands as tall as he is said to, and plays every move`, () => {
  const m = form(id), pose = { t: 0, k: 0, walk: 0, windup: 0, stun: 0, attack: 0 }; m.pose({ ...pose, anim: 'stand' }); m.root.updateMatrixWorld(true);
  // to the crown of his head, leaving out ears, horns and hair
  const y = m.bones.head.localToWorld(new THREE.Vector3(0, 0.36, 0)).y; expect(y).toBeGreaterThan(FORMS[id].tall * 0.9); expect(y).toBeLessThan(FORMS[id].tall * 1.1);
  for (const anim of ['idle', 'walk', 'cut', 'cutUp', 'jab', 'kick', 'butt', 'lob', 'hurl', 'pump', 'tantrum', 'guard', 'cast', 'haul', 'hone', 'hurt', 'down']) for (const k of [0, 0.5, 1]) { m.pose({ ...pose, t: k, anim, k, walk: k * 6 }); m.root.updateMatrixWorld(true); m.root.traverse((o) => { for (const x of o.matrixWorld.elements) if (!Number.isFinite(x)) throw new Error(`${anim} breaks`); }); }
});

for (const id of Object.keys(FORMS) as FormId[]) test(`${id}: his hands and arms go round his head, whatever he is doing`, () => {
  const m = form(id), b = m.bones, size = FORMS[id].size, pose = { t: 0, k: 0, walk: 0, windup: 0, stun: 0, attack: 0 }, at = (j: THREE.Object3D, p = [0, 0, 0]) => j.localToWorld(new THREE.Vector3(...p)), bad: string[] = [];
  for (const anim of ['idle', 'walk', 'cut', 'cutUp', 'jab', 'kick', 'charge', 'butt', 'lob', 'lobTrap', 'fling', 'pump', 'tantrum', 'haul', 'guard', 'hone', 'mend', 'hurt', 'cast']) for (let i = 0; i <= 40; i++) {
    m.pose({ ...pose, t: 1 + i / 40, anim, k: i / 40, walk: (i / 40) * 6.28 }); b.root.updateMatrixWorld(true); const face = at(b.head, [0, 0.17, 0.02]);
    for (const a of [b.L, b.R]) for (const p of [at(a.hand, [0, -0.1, 0.04]), at(a.hand), at(a.fore).lerp(at(a.hand), 0.5)]) { const d = p.distanceTo(face) / size; if (d < 0.27) bad.push(`${anim} ${i / 40}: ${d.toFixed(2)}`); }
  }
  expect(bad).toEqual([]);
}, 20000);
