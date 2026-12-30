import * as THREE from 'three';
import { expect, test } from 'vitest';
import { goblin } from '../src/render/goblin';
import { EDGE, STONE, TOUCH } from '../src/render/goblin-moves';
import { SIZE } from '../src/render/goblin-bones';
import { WEAPON_IDS } from '../src/sim/data';
import { type Joint, shapes } from '../src/render/rig';

/* Work looks right when the tool lands on the work, squarely, and when his back and shoulders do the swinging. */
const pose = (m: ReturnType<typeof goblin>, anim: string, k: number, t = k * 1.3) => { m.pose({ t, anim, k, walk: 0, windup: 0, stun: 0, attack: 0 }); m.root.updateMatrixWorld(true); };
const at = (j: THREE.Object3D, x: number, y: number, z: number) => j.localToWorld(new THREE.Vector3(x, y, z)).divideScalar(SIZE);
const way = (j: THREE.Object3D, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).transformDirection(j.matrixWorld);

test('the point of the pick lands in the rock, going in at a slant', () => {
  const m = goblin(); for (const k of [0, 0.05, 1]) {
    pose(m, 'dig', k, k); const tips = [-1, 1].map((s) => ({ p: at(m.kit.pick, 0, 0.43 * s, 0.7), d: way(m.kit.pick, 0, 0.11 * s, -0.045) })).sort((a, b) => b.p.z - a.p.z)[0];
    expect(tips.p.distanceTo(new THREE.Vector3(...TOUCH.dig))).toBeLessThan(0.02); expect(tips.d.z).toBeGreaterThan(0.3);
  }
});
test('the hammer lands flat on the hot metal, which the tongs are holding', () => {
  const m = goblin(); for (const k of [0, 0.03, 0.27, 1]) {
    pose(m, 'hammer', k, k); const f = [-1, 1].map((s) => ({ p: at(m.kit.hammer, 0, 0.17 * s, 0.5), d: way(m.kit.hammer, 0, s, 0) })).sort((a, b) => a.p.y - b.p.y)[0];
    expect(f.p.distanceTo(new THREE.Vector3(...TOUCH.hammer))).toBeLessThan(0.02); expect(f.d.y).toBeLessThan(-0.93);
    expect(Math.abs(at(m.kit.tongs, 0, 0, 0.44).y - TOUCH.hammer[1])).toBeLessThan(0.04);
  }
});
test('the needle goes into the cloth', () => { const m = goblin(); let near = 9; for (let i = 0; i < 60; i++) { pose(m, 'mend', i / 60, i / 25); near = Math.min(near, at(m.kit.needle, 0, 0, 0.36).distanceTo(at(m.kit.scrap, 0, 0, 0))); } expect(near).toBeLessThan(0.02); });

/** Turn of the wrist over a stroke, and turn of the chest, in degrees. */
export function swing(anim: string) {
  const m = goblin(), tool = anim === 'dig' ? m.kit.pick : m.kit.hammer, w: number[] = [], c = new THREE.Vector3(), all: THREE.Vector3[] = [], all2: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) { pose(m, anim, i / 40, i / 30); w.push(way(m.bones.R.fore, 0, -1, 0).angleTo(way(tool, 0, 0, 1)) * 57.3); all.push(way(m.bones.chest, 0, 0, 1)); all2.push(way(tool, 0, 0, 1)); }
  c.copy(all[0]); const up = all2.map((v) => Math.atan2(v.y, v.z) * 57.3); return { arc: Math.round(Math.max(...up) - Math.min(...up)), wrist: Math.round(Math.max(...w) - Math.min(...w)), body: Math.round(Math.max(...all.map((v) => v.angleTo(c) * 57.3))), w: w.map(Math.round) };
}
for (const a of ['dig', 'hammer']) test(`${a}: his body swings the tool, not his wrists`, () => { const { wrist, body, arc } = swing(a); expect(body).toBeGreaterThan(45); expect(wrist).toBeLessThan(42); expect(arc, 'the tool goes over his shoulder and round, not straight down').toBeGreaterThan(85); });

const points = (j: Joint) => { const out: THREE.Vector3[] = []; for (const g of shapes(j)) { const p = g.attributes.position; for (let i = 0; i + 2 < p.count; i += 3) { const v = [0, 1, 2].map((n) => new THREE.Vector3().fromBufferAttribute(p, i + n)); for (let a = 0; a <= 8; a++) for (let b = 0; b <= 8 - a; b++) out.push(v[0].clone().multiplyScalar(1 - (a + b) / 8).addScaledVector(v[1], a / 8).addScaledVector(v[2], b / 8)); } } return out; };
for (const weapon of WEAPON_IDS) test(`the whetstone runs along the ${weapon} and never through it`, () => {
  const m = goblin({ weapon }), { stone, blade } = m.kit, held = blade.children.find((c) => c.visible) as Joint, pts = points(held); expect(m.kit.edge.length).toBe(EDGE); let deep = 0, gap = 0; const run: number[] = [];
  for (let i = 0; i < 30; i++) {
    pose(m, 'hone', 0, i * 0.05); let close = 9; const v = new THREE.Vector3(), I = stone.matrixWorld.clone().invert().multiply(blade.matrixWorld);
    for (const p of pts) { v.copy(p).applyMatrix4(I); if (Math.abs(v.x) < 0.06 && Math.abs(v.z) < 0.15) { const d = Math.abs(v.y) - STONE; close = Math.min(close, d); deep = Math.min(deep, d); } }
    gap = Math.max(gap, close); run.push(blade.worldToLocal(stone.getWorldPosition(v)).z); expect(at(m.bones.slots.gripL, 0, 0, 0).distanceTo(at(stone, 0, -STONE - 0.02, 0))).toBeLessThan(0.07);
  }
  expect(deep).toBeGreaterThan(-0.012); expect(gap).toBeLessThan(weapon === 'club' || weapon === 'pick' ? 0.08 : 0.04); // over the nails it lifts from one to the next, and on the pick it rides the point
   expect(Math.max(...run) - Math.min(...run)).toBeGreaterThan(0.12);
});
test('the hammer never goes through the tongs', () => {
  const m = goblin(), pts = points(m.kit.tongs), v = new THREE.Vector3(); let deep = 0;
  for (let i = 0; i <= 40; i++) { pose(m, 'hammer', i / 40, i / 30); const I = m.kit.hammer.matrixWorld.clone().invert().multiply(m.kit.tongs.matrixWorld); for (const p of pts) { v.copy(p).applyMatrix4(I); deep = Math.max(deep, Math.min(0.075 - Math.abs(v.x), 0.17 - Math.abs(v.y), 0.08 - Math.abs(v.z - 0.5))); } }
  expect(deep).toBeLessThan(0.02);
});
