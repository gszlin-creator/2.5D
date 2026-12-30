import * as THREE from 'three';
import { expect, test } from 'vitest';
import { skeleton } from '../src/render/goblin-bones';
import { poser } from '../src/render/goblin-moves';

/* Nothing on him may pass through anything else on him. Each part stands in as a rod with a thickness, a little thinner than the skin. */
type V = [number, number, number];
const ANIMS = ['idle', 'walk', 'scuttle', 'startle', 'stand', 'ready', 'cut', 'cutUp', 'jab', 'kick', 'charge', 'butt', 'lob', 'lobJar', 'lobTrap', 'fling', 'hurl', 'pump', 'tantrum', 'guard', 'cast', 'haul', 'hone', 'fish', 'hook', 'dig', 'hammer', 'mend', 'hurt', 'down'];
const BARE = ['haul', 'fish', 'hook', 'dig', 'hammer', 'mend'];
function rods() {
  const b = skeleton(), list: [string, THREE.Object3D, V, V, number][] = [
    ['trunk', b.waist, [0, -0.05, 0], [0, 0.2, 0], 0.1], ['head', b.head, [0, 0.17, 0], [0, 0.21, 0.06], 0.17],
    ['sack', b.swing, [0, -0.16, -0.36], [0, -0.06, -0.36], 0.32], ['neckOfSack', b.swing, [0.305, 0.13, -0.01], [0.365, 0.02, 0.14], 0.05], ['blade', b.slots.gripR, [0, 0, 0.12], [0, -0.03, 0.42], 0.04],
    ['earL', b.earL, [0, 0.02, 0], [0.4, 0.1, 0], 0.045], ['earR', b.earR, [0, 0.02, 0], [-0.4, 0.1, 0], 0.045],
  ];
  for (const [n, a] of [['L', b.L], ['R', b.R]] as const) list.push(['up' + n, a.up, [0, -0.06, 0], [0, -0.24, 0], 0.05], ['fore' + n, a.fore, [0, 0, 0], [0, -0.24, 0], 0.042], ['hand' + n, a.hand, [0, -0.02, 0], [0, -0.09, 0.03], 0.045],
    ['thigh' + n, a.thigh, [0, -0.06, 0], [0, -0.25, 0], 0.068], ['shin' + n, a.shin, [0, 0, 0], [0, -0.255, 0], 0.042], ['foot' + n, a.foot, [0, -0.02, 0], [0, -0.04, 0.2], 0.04]);
  return { b, list };
}
const arm = /^(fore|hand)|blade/, leg = /^(thigh|shin|foot)/;
const meets = (a: string, c: string) => {
  const own = a.slice(-1) === c.slice(-1);
  if (arm.test(a) && leg.test(c)) return true;
  if (arm.test(a)) return /^(trunk|head|ear)/.test(c) || (/^sack|^neckOf/.test(c) && !a.endsWith('L'));
  if (leg.test(a)) return c === 'sack' || c === 'neckOfSack' || (leg.test(c) && !own);
  return (a === 'head' || a.startsWith('ear')) && /^sack|^neckOf|^up/.test(c);
};
export function worst(anim: string) {
  const { b, list } = rods(), p = new THREE.Line3(), q = new THREE.Line3(), A = new THREE.Vector3(), B = new THREE.Vector3(), low = new Map<string, [number, number]>();
  const pose = poser(b);
  const gap = () => { let m = 9; for (let i = 0; i <= 10; i++) { p.at(i / 10, A); q.closestPointToPoint(A, true, B); m = Math.min(m, A.distanceTo(B)); } return m; };
  for (let f = 0; f < 48; f++) {
    pose({ t: f * 0.37, anim, k: f / 47, walk: (f / 48) * Math.PI * 2, windup: 0, stun: 0, attack: 0 }); b.root.updateMatrixWorld(true);
    for (const x of list) for (const y of list) if (x !== y && meets(x[0], y[0]) && !(x[0] === 'blade' && BARE.includes(anim))) {
      p.start.set(...x[2]); p.end.set(...x[3]); p.applyMatrix4(x[1].matrixWorld); q.start.set(...y[2]); q.end.set(...y[3]); q.applyMatrix4(y[1].matrixWorld);
      const g = gap() - x[4] - y[4], k = x[0] + '/' + y[0]; if (g < (low.get(k)?.[0] ?? 9)) low.set(k, [g, f]);
    }
  }
  return [...low].filter(([, [g]]) => g < 0).sort((x, y) => x[1][0] - y[1][0]).map(([k, [g, f]]) => `${k} ${g.toFixed(3)} at ${f}`);
}
for (const a of ANIMS) test(`${a}: no part of him passes through another`, () => expect(worst(a)).toEqual([]));
