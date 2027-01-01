import * as THREE from 'three';
import type { Bones } from './goblin-bones';
import type { Stance } from './goblin-moves';
import { type Joint, mat } from './rig';

/* The bow he hunts with (`hunt` in goblin-gather.ts). It belongs to both hands at once, so it hangs from neither: it is put where they are. */

const { smoothstep } = THREE.MathUtils;
/** Half of a bow bends at the grip; `tips` are its two ends, and the string is two straight pieces between them and his fingers. */
export interface Longbow { bow: Joint; limbs: Joint[]; tips: Joint[]; string: Joint[]; arrow: Joint }
/** A bow cut from a barrel hoop and a curtain cord, and an arrow with somebody's hat feather on it. */
export function longbow(b: Bones): Longbow {
  const wood = mat('8a5a34', 9), rag = mat('9a8c6c', 3), iron = mat('8a929c', 4), plume = mat('d84a38', 3), cord = mat('e8dcc0'), bow = b.root.joint([0, 0, 0]); bow.bar([0, -0.07, 0], [0, 0.07, 0], 0.033, 0.033, rag);
  const limbs = [1, -1].map((s) => bow.joint([0, 0.06 * s, 0]).limb([[0, 0, 0], [0, 0.15 * s, 0.03], [0, 0.3 * s, 0.0], [0, 0.4 * s, -0.07], [0, 0.45 * s, -0.05]], [0.028, 0.025, 0.02, 0.014, 0.012], wood)), tips = limbs.map((l, i) => l.joint([0, i ? -0.41 : 0.41, -0.07]));
  const string = [0, 1].map(() => b.root.joint([0, 0, 0]).bar([0, 0, 0], [0, 0, 1], 0.008, 0.008, cord)), arrow = b.root.joint([0, 0, 0]);
  arrow.bar([0, 0, 0], [0, 0, 0.68], 0.011, 0.011, cord).bar([0, 0, 0.66], [0, 0, 0.77], 0.03, 0.003, iron, 1, 4); for (const q of [0, 2.1, 4.2]) arrow.plate([[0, 0.03], [0.05, 0.02], [0.05, 0.13], [0, 0.17]], 0.008, plume, [0, 0, 0], [Math.PI / 2, q, 0]);
  return { bow, limbs, tips, string, arrow };
}
const P = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1);
/** Carried flat beside him, the long way forward. */
const LOW = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0.3, 0.954), new THREE.Vector3(0, -0.954, 0.3)));
/** Puts the bow in his left hand, bends it as far as he has drawn it, and lays the arrow where it goes. */
export function bend(g: Longbow, b: Bones, o: Stance) {
  const { root } = b, here = (j: THREE.Object3D, v: THREE.Vector3) => root.worldToLocal(j.getWorldPosition(v)); root.updateMatrixWorld(true);
  here(b.slots.gripL, P); here(b.slots.gripR, N); D.copy(P).sub(N).normalize(); U.set(-0.3, 1, 0).addScaledVector(D, 0.3 * D.x - D.y).normalize(); S.crossVectors(U, D);
  Q.setFromRotationMatrix(M.makeBasis(S, U, D)); g.bow.position.copy(P); g.bow.quaternion.copy(LOW).slerp(Q, smoothstep(o.poise, 0, 1));
  g.limbs.forEach((l, i) => { l.rotation.x = (i ? 1 : -1) * 0.42 * o.draw; }); g.bow.updateMatrixWorld(true);
  // drawn, the string is at his fingers; let go, it lies between the tips
  here(g.tips[0], U); here(g.tips[1], S); S.add(U).multiplyScalar(0.5); N.lerpVectors(S, N, smoothstep(o.draw, 0, 0.06));
  g.string.forEach((s, i) => { here(g.tips[i], P); s.position.copy(N); P.sub(N); s.scale.z = P.length(); s.quaternion.setFromUnitVectors(Z, P.normalize()); });
  D.set(0, 0, 1).applyQuaternion(g.bow.quaternion); if (o.poise < 0.5) D.set(0, 1, 0).applyQuaternion(g.bow.quaternion);
  g.arrow.position.copy(o.poise < 0.5 ? g.bow.position : N); if (o.poise < 0.5) g.arrow.position.addScaledVector(D, -0.3).y += 0.05; g.arrow.quaternion.setFromUnitVectors(Z, D);
}
