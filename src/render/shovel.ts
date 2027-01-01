import * as THREE from 'three';
import { clamp, type Cue, ease, mix, placeOf, Spring, type V } from './frames/motion';
import type { Joint } from './rig';

/* A long tool worked with two hands. It is the tool that is animated: planted, heaved up over his head, brought down. The hands
   are put on it afterwards, so they cannot come off it or go through it. Its handle runs along its own y, blade at the far end. */

/** Where a handle lies in a closed fist, and the tip of the hand, both from the wrist. The palm is on the inner side. */
export const GRIP: V = [0.115, -0.2, 0], TIP: V = [0, -0.24, 0];
/** Seen from his right: the way the blade points, in turns of a clock hand. 0 is straight ahead, 90 up, -90 down. */
interface Hold { at: V; way: number }
const REST: Hold = { at: [0.02, 2.06, 0.98], way: -94 }, UP: Hold = { at: [-0.1, 3.5, 0.85], way: 126 }, DOWN: Hold = { at: [-0.06, 1.5, 1.08], way: -38 }, /** The great blow goes into the ground. */ DUG: Hold = { at: [-0.06, 1.55, 1.12], way: -46 }, DROPPED: Hold = { at: [-0.1, 0.3, 0.9], way: -4 };
/** How far along the handle each hand is when he swings, left before right, and where on the crossbar when he leans on it. */
const ALONG = [0.3, -0.16], BAR = [0.15, -0.15], TOP = -0.435;

export function shovel(root: Joint, tool: Joint, sculpted: THREE.Object3D[], chest: () => Joint) {
  const X = new THREE.Vector3(1, 0, 0), D = new THREE.Vector3(), Y = new THREE.Vector3(), M = new THREE.Matrix4(), at = new THREE.Vector3(), way = new Spring(), hold = new Spring(), place = [new Spring(), new Spring(), new Spring()];
  let bind: THREE.Quaternion[] | null = null, home: THREE.Vector3 | null = null;
  const half: THREE.Quaternion[] = [], frame = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(x, y, z));
  const blend = (a: Hold, b: Hold, k: number): Hold => ({ at: a.at.map((x, i) => mix(x, b.at[i], k)) as V, way: mix(a.way, b.way, k) });
  /** Where the tool is now. */
  function move(c: Cue) {
    const { coil: C, hit: H } = c, busy = ease(0, 1, clamp((C + H) * 1.6)), over = H / Math.max(1e-4, C + H), dead = Math.max(ease(0, 1, c.fall), c.low * 0.85), big = mix(0.9, 1, c.heavy);
    const to = blend(blend(REST, blend({ ...UP, way: UP.way * big }, blend({ ...DOWN, way: DOWN.way * 0.8 }, DUG, c.heavy), over), busy), DROPPED, dead), now = placeOf(root, chest()); home ??= now.clone();
    // off the ground it goes with his chest; in the ground it stays put and he moves over it
    const goal = to.at.map((x, i) => x + (now.getComponent(i) - home!.getComponent(i)) * [0.9, 0.35, 0.35][i] * busy * (1 - dead)), q = mix(16, 42, Math.max(H, dead)), set = c.fresh || !c.dt;
    if (set) { way.set(to.way); hold.set(busy); place.forEach((s, i) => s.set(goal[i])); } else { way.to(to.way, q, 0.25, c.dt); hold.to(Math.max(busy, dead), 14, 0, c.dt); place.forEach((s, i) => s.to(goal[i], q, 0.2, c.dt)); }
    const a = (way.x * Math.PI) / 180; D.set(0, Math.sin(a), Math.cos(a)); Y.crossVectors(D, X); at.set(place[0].x, place[1].x, place[2].x);
    tool.position.copy(at); tool.quaternion.setFromRotationMatrix(M.makeBasis(X, D, new THREE.Vector3().crossVectors(X, D)));
  }
  return {
    hand(c: Cue, i: number) {
      if (!bind) { const r = root.getWorldQuaternion(new THREE.Quaternion()).invert(); bind = sculpted.map((h) => { h.updateWorldMatrix(true, false); return h.getWorldQuaternion(new THREE.Quaternion()).premultiply(r); }); }
      if (i === 0) move(c);
      const s = i ? -1 : 1, k = ease(0, 1, clamp(hold.x));
      // leaning: palms down on the crossbar, thumbs together. swinging: thumbs towards the blade, the handle across both palms. From one to the other is half a turn, always the same way round
      const lean = frame(D.clone().multiplyScalar(-s), new THREE.Vector3().crossVectors(X, D), new THREE.Vector3(-s, 0, 0)); half[i] ??= lean.clone().invert().multiply(frame(X, Y, D));
      const q = lean.multiply(new THREE.Quaternion().slerp(half[i], k));
      const on = at.clone().addScaledVector(D, mix(TOP, ALONG[i], k)).addScaledVector(X, mix(BAR[i], 0, k));
      return { to: on.add(new THREE.Vector3(TIP[0] + GRIP[0] * s, TIP[1] - GRIP[1], TIP[2] - GRIP[2]).applyQuaternion(q)), turn: q.clone().multiply(bind[i].clone().invert()), elbow: new THREE.Vector3(0.8 * s, -0.5, -0.35) };
    },
  };
}
