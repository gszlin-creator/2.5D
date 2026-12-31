import * as THREE from 'three';
import { expect, test } from 'vitest';
import { form, type FormId, FORMS } from '../src/render/goblin-forms';

for (const id of Object.keys(FORMS) as FormId[]) test(`${id}: stands as tall as he is said to, and plays every move`, () => {
  const m = form(id), pose = { t: 0, k: 0, walk: 0, windup: 0, stun: 0, attack: 0 }; m.pose({ ...pose, anim: 'stand' }); m.root.updateMatrixWorld(true);
  // to the crown of his head, leaving out ears, horns and hair
  const y = m.bones.head.localToWorld(new THREE.Vector3(0, 0.36, 0)).y; expect(y).toBeGreaterThan(FORMS[id].tall * 0.9); expect(y).toBeLessThan(FORMS[id].tall * 1.1);
  for (const anim of ['idle', 'walk', 'cut', 'cutUp', 'jab', 'kick', 'butt', 'lob', 'hurl', 'pump', 'tantrum', 'guard', 'cast', 'haul', 'hone', 'hurt', 'down']) for (const k of [0, 0.5, 1]) { m.pose({ ...pose, t: k, anim, k, walk: k * 6 }); m.root.updateMatrixWorld(true); m.root.traverse((o) => { for (const x of o.matrixWorld.elements) if (!Number.isFinite(x)) throw new Error(`${anim} breaks`); }); }
});
