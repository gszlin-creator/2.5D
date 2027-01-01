import * as THREE from 'three';
import { expect, test } from 'vitest';
import { FEATS, feat, HOLD, type Feat } from '../src/render/form-acts';
import { form, type FormId, FORMS } from '../src/render/goblin-forms';

for (const id of Object.keys(FORMS) as FormId[]) test(`${id}: stands as tall as he is said to, and plays every move`, () => {
  const m = form(id), pose = { t: 0, k: 0, walk: 0, windup: 0, stun: 0, attack: 0 }; m.pose({ ...pose, anim: 'stand' }); m.root.updateMatrixWorld(true);
  // to the crown of his head, leaving out ears, horns and hair
  const y = m.bones.head.localToWorld(new THREE.Vector3(0, 0.36, 0)).y; expect(y).toBeGreaterThan(FORMS[id].tall * 0.9); expect(y).toBeLessThan(FORMS[id].tall * 1.1);
  for (const anim of ['idle', 'walk', 'cut', 'cutUp', 'jab', 'kick', 'raise', 'fell', 'belly', 'stamp', 'sit', 'lift', 'tantrum', 'guard', 'cast', 'haul', 'hone', 'hurt', 'down']) for (const k of [0, 0.5, 1]) { m.pose({ ...pose, t: k, anim, k, walk: k * 6 }); m.root.updateMatrixWorld(true); m.root.traverse((o) => { for (const x of o.matrixWorld.elements) if (!Number.isFinite(x)) throw new Error(`${anim} breaks`); }); }
});

for (const id of Object.keys(FORMS) as FormId[]) test(`${id}: his hands and arms go round his head, whatever he is doing`, () => {
  const own = { hobgoblin: ['raise', 'fell', 'belly', 'stamp', 'sit'], fomorelin: ['lift'] }, m = form(id), b = m.bones, size = FORMS[id].size, pose = { t: 0, k: 0, walk: 0, windup: 0, stun: 0, attack: 0 }, at = (j: THREE.Object3D, p = [0, 0, 0]) => j.localToWorld(new THREE.Vector3(...p)), bad: string[] = [];
  for (const anim of ['idle', 'walk', 'cut', 'cutUp', 'jab', 'kick', ...own[id], 'tantrum', 'hurt', 'cast', 'haul']) for (let i = 0; i <= 40; i++) {
    m.pose({ ...pose, t: 1 + i / 40, anim, k: i / 40, walk: (i / 40) * 6.28 }); b.root.updateMatrixWorld(true); const face = at(b.head, [0, 0.17, 0.02]);
    for (const a of [b.L, b.R]) for (const p of [at(a.hand, [0, -0.1, 0.04]), at(a.hand), at(a.fore).lerp(at(a.hand), 0.5)]) { const d = p.distanceTo(face) / size; if (d < 0.27) bad.push(`${anim} ${i / 40}: ${d.toFixed(2)}`); }
  }
  expect(bad).toEqual([]);
}, 20000);

test('every skill of a form lands before it ends, and the chop can be held only so long', () => {
  for (const id of Object.keys(FEATS) as Feat[]) for (const hold of [0, HOLD.usual, 99]) {
    const a = feat(id, hold); a.hits.forEach((h, i) => { expect(h).toBeLessThan(a.end); if (i) expect(h).toBeGreaterThan(a.hits[i - 1]); });
    // one pose follows straight on from the last
    a.pose.forEach((p, i) => expect(p[1]).toBeCloseTo(i ? a.pose[i - 1][2] : 0)); expect(a.pose.at(-1)![2]).toBeCloseTo(a.end);
  }
  expect(feat('wait', 99).end - FEATS.wait.end).toBeCloseTo(HOLD.most);
});

for (const id of Object.keys(FORMS) as FormId[]) test(`${id}: walks on planted feet, one and then the other`, () => {
  const m = form(id), size = FORMS[id].size, v = 2.5, foot = m.bones.man.feet.all, up = [0, 0]; let slid = 0, both = 0, was = foot.map((f) => ({ k: 1, z: f.at.z }));
  for (let i = 0; i < 300; i++) {
    const t = i / 60; m.pose({ t, anim: 'walk', k: 0, walk: (v * t * 9.7) / size, windup: 0, stun: 0, attack: 0 });
    if (i > 120) { foot.forEach((f, n) => { if (f.k >= 1 && was[n].k >= 1) slid = Math.max(slid, Math.abs(f.at.z - was[n].z)); if (f.k < 1 && was[n].k >= 1) up[n]++; }); if (foot.every((f) => f.k < 1)) both++; }
    was = foot.map((f) => ({ k: f.k, z: f.at.z }));
  }
  expect(slid).toBeLessThan(1e-6); expect(both).toBe(0); expect(up[0]).toBeGreaterThan(1); expect(Math.abs(up[0] - up[1])).toBeLessThan(2);
});
