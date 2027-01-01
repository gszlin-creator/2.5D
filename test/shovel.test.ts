import * as THREE from 'three';
import { expect, test } from 'vitest';
import { GIANTS } from '../src/render/giants';
import type { Joint, Pose } from '../src/render/rig';

// A playtest found the Sexton's hand going through his shovel, and the shovel pointing the wrong way as he raised it.
const still: Pose = { t: 0, anim: 'idle', k: 0, walk: 0, windup: 0, stun: 0, attack: 0, rise: 1, due: 9, since: 9, after: 9 };
const LANDS = 1.6;
/** One blow from start to finish, at 60 pictures a second. */
function blow(heavy: boolean, see: (t: number, slip: number[], blade: THREE.Vector3, tip: number) => void) {
  const m = GIANTS.watchman!.make(), { tool, fists } = m.root.userData.grip as { tool: Joint; fists: THREE.Object3D[] };
  for (let i = -60; i <= 240; i++) {
    const t = i / 60, due = t < LANDS ? LANDS - t : 9, past = t >= LANDS ? t - LANDS : 9;
    m.pose({ ...still, t: 20 + t, due, ...(heavy ? { windup: t < LANDS ? Math.min(1, Math.max(0, t / 0.9)) : 0, after: past } : { ready: t < LANDS ? Math.min(1, Math.max(0, (t - 1.1) / 0.4)) : 0, since: past }) }); m.root.updateMatrixWorld(true);
    if (i < 0) continue;
    const a = tool.localToWorld(new THREE.Vector3(0, -0.44, 0)), b = tool.localToWorld(new THREE.Vector3(0, 1.2, 0)), bar = [-0.3, 0.3].map((x) => tool.localToWorld(new THREE.Vector3(x, -0.435, 0))) as [THREE.Vector3, THREE.Vector3];
    const slip = fists.map((f) => { const p = f.getWorldPosition(new THREE.Vector3()), on = (l: THREE.Line3) => l.closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p); return Math.min(on(new THREE.Line3(a, b)), on(new THREE.Line3(...bar))); });
    see(t, slip, b.sub(a).normalize(), tool.localToWorld(new THREE.Vector3(0, 2.26, 0)).y);
  }
}
for (const heavy of [false, true]) test(`both his fists stay round the handle through ${heavy ? 'the great blow' : 'an ordinary blow'}, and the blade goes up before it comes down`, () => {
  let worst = 0, strike = 0, up = -1, deep = 9, land = new THREE.Vector3(); blow(heavy, (t, slip, blade, tip) => { worst = Math.max(worst, ...slip); if (t > LANDS - 0.15 && t < LANDS + 0.9) strike = Math.max(strike, ...slip); if (t < LANDS) up = Math.max(up, blade.y); else if (t < LANDS + 0.1) land = blade; if (t > LANDS && t < LANDS + 0.5) deep = Math.min(deep, tip); });
  if (heavy) { expect(deep, 'the great blow reaches the ground').toBeLessThan(0.1); expect(deep).toBeGreaterThan(-0.5); }
  // tight from the top of the swing until he lifts it again; a little looser while he changes his grip from the crossbar to the handle
  expect(strike).toBeLessThan(0.05); expect(worst).toBeLessThan(0.15); expect(up).toBeGreaterThan(0.75); expect(land.y).toBeLessThan(-0.25); expect(land.z).toBeGreaterThan(0.6);
});
