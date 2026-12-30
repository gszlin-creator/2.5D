import * as THREE from 'three';
import { ACTS, STROKE } from './acts';
import { dodger, type Bar } from './dodge';
import { type Bones, FA, SH, type Side, SIZE, SOLE, TH, UA, type V } from './goblin-bones';
import { limber } from './limber';
import type { Joint, Pose } from './rig';

/* How the Merchant moves. A pose says where his hips, hands and feet are and which way he faces; the joints work
   themselves out from that. So feet stay on the floor, hands stay on their tools, and nothing depends on what he wears.
   All places are in his own measure, before SIZE. */

const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), XX = new THREE.Vector3(1, 0, 0);
/** Turns a two-bone limb so that its end lands on `to`, measured from his root. knee 1 folds back below the joint like a leg, -1 forward like an arm. */
function reach(root: Joint, a: Joint, b: Joint, l1: number, l2: number, to: V, toward: V, knee: 1 | -1) {
  a.updateWorldMatrix(true, false); m0.copy(a.parent!.matrixWorld).invert().multiply(root.matrixWorld);
  dir.set(...to).applyMatrix4(m0).sub(a.position); pole.set(...toward).transformDirection(m0);
  const d = Math.min(l1 + l2 - 0.004, Math.max(0.12, dir.length())); dir.normalize();
  const A = Math.acos(THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), E = Math.PI - Math.acos(THREE.MathUtils.clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  X.crossVectors(pole, dir).multiplyScalar(knee).normalize(); Y.copy(dir).applyAxisAngle(X, -A * knee).negate(); Z.crossVectors(X, Y);
  a.quaternion.setFromRotationMatrix(m1.makeBasis(X, Y, Z)); b.quaternion.setFromAxisAngle(XX, E * knee);
}
/** Sets how a joint lies in his root's space, whatever its parents are doing: a flat sole, a planted palm. */
function lie(root: Joint, j: Joint, x: number, y: number, z = 0) {
  j.updateWorldMatrix(true, false); j.parent!.getWorldQuaternion(q0); root.getWorldQuaternion(q1); q0.invert().multiply(q1); j.quaternion.copy(q0).multiply(q1.setFromEuler(new THREE.Euler(x, y, z, 'YXZ')));
}

/** Where a foot is in its stride. On the ground it travels straight back at the speed of the floor. */
const stride = (u: number, on: number, amp: number, lift: number): [number, number, number] => { u -= Math.floor(u); if (u < on) return [amp - (2 * amp * u) / on, 0, 0]; const k = (u - on) / (1 - on), e = k * k * (3 - 2 * k); return [-amp + 2 * amp * e, lift * Math.sin(k * Math.PI), Math.sin(k * Math.PI)]; };

/** Everything there is to say about one moment. */
interface Stance {
  hip: V; lean: number; turn: number; roll: number;
  footL: V; footR: V; /** Heel up, or toes up when less than nothing. */ heelL: number; heelR: number; splay: number;
  handL: V; handR: V; gripL: number; gripR: number;
  /** Which way whatever is in his right hand points. */ aim: V;
  /** Left hand on the neck of the sack, 0 to 1. */ hold: number;
  /** Below level, to the side, tilted. */ face: V; jaw: number; ears: number;
  /** The sack thrown forward or hung back. */ sack: V;
  /** The whole of him: off the ground, forward, toppled. */ lift: number; on: number; tip: number;
}
const REST: Stance = {
  hip: [0, 0.47, -0.05], lean: 0.52, turn: 0, roll: 0, footL: [0.18, 0, 0.07], footR: [-0.17, 0, -0.07], heelL: 0, heelR: 0, splay: 0.45,
  handL: [0.37, 0.46, 0.2], handR: [-0.38, 0.43, 0.12], gripL: 0.35, gripR: 1.5, aim: [0.05, 0.1, 1], hold: 0, face: [0.05, 0, 0], jaw: 0.04, ears: 0, sack: [-0.28, 0, 0], lift: 0, on: 0, tip: 0,
};
/** Up on his toes for a fight: one foot forward, the empty hand out in front to be hit first. */
const FIGHT: Stance = { ...REST, hip: [0, 0.435, -0.02], lean: 0.6, footL: [0.19, 0, 0.16], footR: [-0.19, 0, -0.14], heelR: 0.35, handL: [0.3, 0.7, 0.42], gripL: 0.8, handR: [-0.41, 0.5, 0.12], aim: [0.1, 0.45, 1] };
const F = (o: Partial<Stance>): Stance => ({ ...FIGHT, ...o });
const KEYS = Object.keys(REST) as (keyof Stance)[];
function mix(a: Stance, b: Stance, k: number): Stance {
  const o = {} as Record<string, number | number[]>;
  for (const n of KEYS) { const x = a[n], y = b[n]; o[n] = typeof x === 'number' ? x + ((y as number) - x) * k : x.map((v, i) => v + ((y as V)[i] - v) * k); }
  return o as unknown as Stance;
}
/** Runs through moments, each at its own time. */
function play(k: number, beats: [number, Stance][]): Stance {
  if (k <= beats[0][0]) return beats[0][1];
  for (let i = 1; i < beats.length; i++) if (k < beats[i][0]) { const [a, x] = beats[i - 1], [b, y] = beats[i], u = (k - a) / (b - a); return mix(x, y, u * u * (3 - 2 * u)); }
  return beats[beats.length - 1][1];
}

const WIND = F({ lean: 0.36, turn: -0.7, hip: [-0.02, 0.43, -0.08], handR: [-0.46, 1.02, 0.02], aim: [-0.1, 0.8, -0.5], face: [0.05, 0.4, 0], handL: [0.28, 0.76, 0.42], jaw: 0.2, sack: [-0.2, 0, 0.1] });
const CUT = F({ lean: 0.86, turn: 0.6, hip: [0, 0.38, 0.08], footL: [0.17, 0, 0.36], footR: [-0.2, 0, -0.18], heelR: 0.7, handR: [0, 0.48, 0.66], aim: [0.35, -0.35, 1], handL: [0.47, 0.62, -0.08], jaw: 0.4, face: [0, -0.3, 0], ears: -0.1, sack: [-0.1, 0, -0.12] });
const UNDER = F({ lean: 0.78, turn: -0.5, hip: [-0.02, 0.38, -0.05], handR: [-0.46, 0.34, 0.0], aim: [-0.3, -0.15, -1], face: [0, 0.35, 0] });
const RISE = F({ lean: 0.3, turn: 0.5, hip: [0, 0.49, 0.06], footL: [0.17, 0, 0.3], heelR: 0.8, handR: [-0.02, 1.02, 0.5], aim: [0.15, 1, 0.35], handL: [0.46, 0.6, 0], face: [-0.1, -0.3, 0], jaw: 0.3, sack: [-0.42, 0, 0] });
const COCK = F({ turn: 0.5, handL: [0.36, 0.72, 0.1], gripL: 1.7, face: [0.05, -0.3, 0] });
const PUNCH = F({ lean: 0.72, turn: -0.6, hip: [0, 0.42, 0.1], footL: [0.18, 0, 0.36], heelR: 0.7, handL: [0.1, 0.82, 0.74], gripL: 1.7, handR: [-0.46, 0.55, -0.06], face: [0, 0.35, 0], jaw: 0.3, ears: -0.08 });
const KNEE = F({ lean: 0.34, hip: [0.07, 0.47, -0.02], footL: [0.12, 0, 0.0], footR: [-0.1, 0.24, 0.24], heelR: 0, handL: [0.48, 0.74, 0.18], handR: [-0.46, 0.66, 0.02] });
const BOOT = F({ lean: 0.08, hip: [0.07, 0.5, 0.0], footL: [0.12, 0, 0.0], footR: [-0.09, 0.42, 0.42], heelR: -1.1, handL: [0.5, 0.8, 0.02], handR: [-0.5, 0.7, -0.06], face: [0.1, 0, 0.1], jaw: 0.3, sack: [-0.45, 0, 0.1] });
const LOW = F({ lean: 0.98, hip: [0, 0.4, -0.18], footL: [0.18, 0, 0.12], footR: [-0.18, 0, -0.24], heelR: 0.7, handL: [0.47, 0.44, -0.16], handR: [-0.47, 0.44, -0.16], gripL: 1.6, aim: [-0.35, 0.15, -1], face: [0.4, 0, 0], ears: -0.12, sack: [-0.55, 0, 0] });
const FLYING = F({ lean: 1.1, hip: [0, 0.46, 0], footL: [0.12, 0.12, -0.3], footR: [-0.12, 0.05, -0.38], heelL: 1.3, heelR: 1.3, handL: [0.46, 0.46, -0.26], handR: [-0.46, 0.44, -0.26], gripL: 1.6, aim: [-0.35, 0.2, -1], face: [0.55, 0, 0], ears: -0.14, jaw: 0.1, sack: [-0.75, 0, 0], lift: 0.32, on: 0.3 });
const LANDED = F({ lean: 1.0, hip: [0, 0.36, 0], footL: [0.18, 0, 0.12], footR: [-0.18, 0, -0.1], handL: [0.44, 0.4, 0.1], handR: [-0.44, 0.38, 0.05], face: [0.35, 0, 0], on: 0.3, sack: [0, 0, 0] });
const OVER = F({ lean: 0.26, turn: 0.75, hip: [0.02, 0.45, -0.1], handL: [0.46, 0.98, -0.04], gripL: 0.8, handR: [-0.34, 0.68, 0.4], aim: [0, 0.6, 1], face: [0, -0.45, 0], sack: [-0.2, 0, -0.1] });
const LOOSE = F({ lean: 0.76, turn: -0.6, hip: [0, 0.42, 0.08], footL: [0.18, 0, 0.1], footR: [-0.18, 0, 0.1], heelL: 0.4, handL: [0.12, 0.92, 0.7], gripL: 0, handR: [-0.46, 0.55, -0.05], face: [0, 0.35, 0], jaw: 0.35, sack: [-0.05, 0, 0] });
const AFTER = { ...LOOSE, lean: 0.92, handL: [0.04, 0.5, 0.62] as V, hip: [0, 0.39, 0.08] as V };
const SIDE = F({ turn: 0.6, handL: [0.47, 0.6, -0.1], face: [0, -0.35, 0] });
const RUMMAGE = F({ lean: 0.3, turn: 0.15, hold: 1, gripL: 0.9, handR: [-0.42, 0.72, 0.3], aim: [0, 0.4, 1], gripR: 0.5, face: [-0.05, 0.25, -0.1], jaw: 0.45, sack: [-0.18, 0, 0.12] });
const HEAVE = F({ lean: 1.0, hip: [0, 0.38, 0.1], footL: [0.18, 0, 0.3], heelR: 0.6, handL: [0.17, 0.62, 0.72], handR: [-0.17, 0.62, 0.72], gripL: 0.5, gripR: 0.5, face: [-0.1, 0, 0], jaw: 0.5, ears: 0.08, sack: [0.2, 0, 0] });
const BRACED = F({ lean: 0.72, turn: -0.15, hip: [0, 0.37, -0.06], footR: [-0.19, 0, -0.2], heelR: 0.5, handL: [0.14, 0.66, 0.5], gripL: 1.6, handR: [-0.46, 0.45, -0.04], face: [0.12, 0.1, 0], ears: -0.1 });
const REEL = F({ lean: -0.02, turn: 0.3, roll: 0.16, hip: [0, 0.48, -0.12], footL: [0.18, 0, 0.18], heelL: -0.4, handL: [0.5, 0.92, 0.24], gripL: 0, handR: [-0.52, 0.66, 0.06], aim: [-0.7, 0.3, 0.6], face: [-0.25, 0, 0.25], jaw: 0.5, ears: -0.14, sack: [-0.5, 0, 0], on: -0.12 });
const SPREAD: Stance = { ...REST, lean: 0.06, hip: [0, 0.56, 0], footL: [0.14, 0, 0], footR: [-0.13, 0, 0], handL: [0.46, 0.98, 0.2], handR: [-0.46, 0.94, 0.2], gripL: 0, aim: [-0.4, 0.9, 0.1], face: [-0.35, 0.5, 0], tip: 1.36, lift: 0.2, on: -0.55, sack: [-0.05, 0, 0.1] };
const UPRIGHT: Stance = { ...REST, lean: 0.16, hip: [0, 0.545, -0.02], footL: [0.13, 0, 0.04], footR: [-0.12, 0, -0.03], handL: [0.36, 0.52, 0.16], handR: [-0.37, 0.5, 0.14], aim: [0.1, 0.3, 1], face: [0, 0, 0], sack: [-0.12, 0, 0] };
const FROZEN: Stance = { ...REST, lean: 0.95, hip: [0, 0.36, -0.1], handL: [0.4, 0.34, 0.36], gripL: 0, handR: [-0.46, 0.4, 0.05], face: [-0.05, 0, 0], jaw: 0.12, ears: -0.14, sack: [-0.5, 0, 0], on: -0.06 };
const SAT: Stance = { ...REST, lean: 0.3, hip: [0, 0.12, 0], footL: [0.11, -0.28, 0.27], footR: [-0.11, -0.28, 0.27], heelL: 0.4, heelR: 0.4, splay: 0.2, handR: [-0.14, 0.42, 0.42], handL: [0.1, 0.34, 0.36], gripL: 1.5, aim: [0.035, 0.16, 0.96], sack: [-0.12, 0, 0] };
const PULL: Stance = { ...SAT, lean: -0.05, handR: [-0.14, 0.72, 0.36], handL: [0.1, 0.62, 0.3], aim: [0.03, 0.75, 0.65], jaw: 0.45, face: [-0.1, 0, 0], ears: 0.08 };
const STRIKE = F({ lean: 0.8, hip: [0, 0.4, -0.02], footL: [0.19, 0, 0.2], handR: [-0.1, 0.62, 0.62], handL: [0, 0.45, 0.5], gripL: 1.5, aim: [0.06, 0.85, 0.5], face: [-0.05, 0, 0], jaw: 0.12, ears: 0.06, sack: [-0.2, 0, 0] });
const HAFT = F({ lean: 0.18, turn: -0.3, hip: [0, 0.48, -0.08], footL: [0.19, 0, 0.2], handR: [-0.42, 0.98, 0.24], handL: [-0.2, 0.74, 0.42], gripL: 1.5, aim: [-0.35, 0.75, -0.5], face: [0.05, 0.2, 0], jaw: 0.35, ears: -0.06, sack: [-0.3, 0, 0] });
// at the anvil he stands wide and flat, one foot well in front, so both show against dark boards
const PLANTED = { footL: [0.2, 0, 0.27] as V, footR: [-0.2, 0, -0.2] as V, heelR: 0 };
const TAP = F({ ...PLANTED, lean: 0.62, turn: 0.12, handR: [-0.2, 0.86, 0.55], handL: [0.22, 0.72, 0.5], gripL: 1.2, aim: [0.1, 0.42, 1], face: [0.12, 0, 0], jaw: 0.1 });
const RAISED = F({ ...PLANTED, lean: 0.34, turn: -0.3, handR: [-0.47, 1.0, 0.2], handL: [0.22, 0.72, 0.48], gripL: 1.2, aim: [-0.1, 0.9, -0.3], face: [0.16, 0.2, 0], jaw: 0.3 });

const ONCE: Record<string, [number, Stance][]> = {
  ready: [[0, FIGHT], [0.38, WIND]],
  cut: [[0, WIND], [0.12, F({ lean: 0.6, handR: [-0.38, 0.96, 0.46], aim: [-0.25, 0.6, 1], jaw: 0.3 })], [0.24, CUT], [0.6, { ...CUT, handR: [0.14, 0.42, 0.6] }], [1, FIGHT]],
  cutUp: [[0, UNDER], [0.14, F({ lean: 0.56, handR: [-0.42, 0.6, 0.42], aim: [-0.35, 0.25, 1] })], [0.3, RISE], [0.6, RISE], [0.78, F({ lean: 0.5, handR: [-0.42, 0.78, 0.44], aim: [-0.3, 0.6, 1] })], [1, FIGHT]],
  jab: [[0, COCK], [0.24, PUNCH], [0.55, PUNCH], [1, FIGHT]],
  kick: [[0, FIGHT], [0.18, KNEE], [0.34, BOOT], [0.6, BOOT], [0.8, KNEE], [1, FIGHT]],
  charge: [[0, FIGHT], [0.4, LOW]],
  butt: [[0, LOW], [0.26, FLYING], [0.5, LANDED], [0.7, LANDED], [1, FIGHT]],
  fling: [[0, SIDE], [0.36, LOOSE], [0.6, LOOSE], [1, FIGHT]],
  haul: [[0, FIGHT], [0.24, RUMMAGE], [0.5, RUMMAGE], [0.64, HEAVE], [0.82, HEAVE], [1, FIGHT]],
  guard: [[0, FIGHT], [0.1, BRACED], [0.85, BRACED], [1, FIGHT]],
  cast: [[0, FIGHT], [0.38, F({ lean: 0.16, turn: 0.3, handL: [0.34, 1.06, 0.4], gripL: 1.5, handR: [-0.46, 0.5, 0], face: [-0.12, -0.2, 0], jaw: 0.35 })]],
  hurt: [[0, FIGHT], [0.16, REEL], [0.55, REEL], [1, FIGHT]],
  down: [[0, REEL], [0.24, SPREAD]],
  startle: [[0, REST], [0.2, FROZEN], [0.65, FROZEN], [1, REST]],
  hook: [[0, SAT], [0.3, PULL], [0.5, PULL], [1, SAT]],
};
ONCE.hurl = ONCE.fling;
const lob = (go: number): [number, Stance][] => [[0, FIGHT], [go * 0.6, OVER], [go, OVER], [go + 0.13, LOOSE], [go + 0.32, AFTER], [1, FIGHT]];
ONCE.lob = ONCE.lobJar = lob(0.42); ONCE.lobTrap = lob(0.6);

/** What the moves need to know of the things in his hands. */
export interface Kit { blade: Joint; lid: Joint; lamp: Joint; hung: Joint; flask: Joint; jaws: Joint; pot: Joint; bonce: Joint; stone: Joint; rod: Joint; pick: Joint; hammer: Joint; needle: Joint; scrap: Joint; thread: Joint; bellows: Joint; puff: Joint; boards: Joint[]; /** What his ears must keep clear of on whatever bag he wears. */ bulk: Bar[] }

const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), BACK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), FWD = new THREE.Vector3(0, 0, 1);

export function poser(b: Bones, kit?: Kit) {
  const { root, hips, waist, chest, neck, head, jaw, L, R, earL, earR, slots } = b;
  const settle = limber([[b.swing, 17, 0.75], [b.lamp, 11, 0.9], [jaw, 34, 0.5]]);
  const arms = [L, R].flatMap((a): Bar[] => [[a.up, [0, -0.02, 0], [0, -UA, 0], 0.075], [a.fore, [0, 0, 0], [0, -FA, 0], 0.07], [a.hand, [0, 0, 0], [0, -0.16, 0.02], 0.085], [a.collar, [0.16 * a.s, 0, 0], [0.23 * a.s, 0, 0], 0.09]]);
  const dodge = earL.parts.length ? dodger([earL, earR], kit ? [...arms, [kit.blade, [0, 0, 0.1], [0, -0.03, 0.42], 0.09], [kit.pick, [0, 0, 0], [0, 0, 0.75], 0.06], [kit.hammer, [0, -0.1, 0.44], [0, 0.1, 0.44], 0.1], [kit.lamp, [0, 0, 0], [0, -0.24, 0], 0.08], ...kit.bulk] : arms) : null;
  // the last thing he did fades out under the next, so no move starts from nowhere
  let was = '', wasK = 0, last = NaN, from = 0, prev: Stance | null = null, off: Stance | null = null;

  const legs = (p: Stance) => { for (const [a, f, pitch] of [[L, p.footL, p.heelL], [R, p.footR, p.heelR]] as const) { reach(root, a.thigh, a.shin, TH, SH, [f[0], f[1] + SOLE + Math.max(0, pitch) * 0.1, f[2]], [p.splay * a.s, 0, 1], 1); lie(root, a.foot, pitch, p.splay * 0.8 * a.s); a.toes.rotation.set(-Math.max(0, pitch) * 0.8, 0, 0); } };
  const arm = (a: Side, to: V, grip: number, elbow?: V) => {
    // elbows out and down when the hand is low, out and forward when it is over his head
    const up = THREE.MathUtils.smoothstep(to[1], 0.75, 1.05);
    reach(root, a.up, a.fore, UA, FA, to, elbow ?? [a.s, -0.25 + 0.3 * up, -0.9 + 1.1 * up], -1);
    a.hand.rotation.set(0.1, -1.1 * a.s, 0); a.fingers.rotation.set(-grip * 0.75, 0, 0); a.tips.rotation.set(-grip * 1.25, 0, 0); a.thumb.rotation.set(-grip * 0.5, 0, -grip * 0.5 * a.s);
  };
  /** Turns the right hand so that what it holds points along `aim`. Pointing behind him, he holds it the other way round. */
  const point = (aim: V) => {
    const back = aim[2] < -0.55 && aim[1] < 0.6; root.updateWorldMatrix(true, false); R.fore.updateWorldMatrix(true, false);
    root.getWorldQuaternion(q2); R.fore.getWorldQuaternion(q3); v0.set(...aim).normalize().applyQuaternion(q2); v1.set(0, 1, 0).applyQuaternion(q3); // v1: back up the forearm
    const D = v2.copy(v0); if (back) D.negate();
    // the wrist gives this much towards or away from square; the grip slides for the rest
    const off = Math.asin(THREE.MathUtils.clamp(D.dot(v1), -1, 1)), side = D.clone().addScaledVector(v1, -D.dot(v1)); if (side.lengthSq() < 1e-4) side.set(0, 0, 1).applyQuaternion(q3); side.normalize();
    const w = THREE.MathUtils.clamp(off, -0.6, 0.6), z = side.clone().multiplyScalar(Math.cos(w)).addScaledVector(v1, Math.sin(w)), y = v1.clone().multiplyScalar(Math.cos(w)).addScaledVector(side, -Math.sin(w)), x = y.clone().cross(z);
    // the hand's thumb side runs along z: hand = slot frame with a quarter turn taken off
    R.hand.quaternion.copy(q3.invert()).multiply(q2.setFromRotationMatrix(m1.makeBasis(x, y, z))).multiply(BACK);
    slots.gripR.rotation.set(-(off - w), -Math.PI / 2, 0, 'YXZ'); if (back) slots.gripR.rotateY(Math.PI);
  };

  /** Where he should be, before anything is smoothed. */
  function stance({ t, anim, k, walk }: Pose): Stance {
    const u = walk / (Math.PI * 2), c = Math.cos(walk), s = Math.sin(walk), br = Math.sin(t * 1.9);
    switch (anim) {
      case 'walk': {
        // the bolt: short legs going like mad under a sack that is trying to overtake him
        const on = 0.4, f1 = stride(u, on, 0.19, 0.17), f2 = stride(u + 0.5, on, 0.19, 0.17), beat = (u * 2 - on) * Math.PI * 2, air = Math.cos(beat);
        return { ...REST, hip: [0.025 * s, 0.475 - 0.035 * air, -0.06], lean: 0.66 + 0.05 * air, turn: 0.22 * c, roll: 0.1 * s, footL: [0.13, f1[1], f1[0] - 0.02], footR: [-0.13, f2[1], f2[0] - 0.02], heelL: f1[2] * 0.95, heelR: f2[2] * 0.95, splay: 0.3,
          hold: 1, gripL: 1.7, handR: [-0.41, 0.47 - 0.04 * c, 0.02 + 0.13 * c], gripR: 1.6, aim: [-0.35, 0.25, -1], face: [0.02, -0.12 * c, -0.05 * s], jaw: 0.1 + 0.05 * air, ears: 0.02 + 0.05 * air, sack: [-0.3 + 0.16 * Math.cos(beat - 1), 0, 0.12 * Math.sin(walk - 0.5)] };
      }
      case 'scuttle': {
        const f1 = stride(u, 0.55, 0.19, 0.085), f2 = stride(u + 0.5, 0.55, 0.19, 0.085);
        return { ...REST, hip: [0.02 * s, 0.405 + 0.014 * Math.cos(walk * 2), -0.08], lean: 0.76, turn: 0.18 * c, roll: 0.05 * s, footL: [0.14, f1[1], f1[0]], footR: [-0.14, f2[1], f2[0]], heelL: f1[2] * 0.8, heelR: f2[2] * 0.8,
          handL: [0.24, 0.6 + 0.02 * c, 0.4 + 0.03 * c], gripL: 0.5, handR: [-0.42, 0.44 - 0.02 * c, 0.02 - 0.05 * c], gripR: 1.6, aim: [-0.35, 0.15, -1], face: [0.04, -0.1 * c + 0.3 * Math.sin(t * 2.3), 0], jaw: 0.02, ears: -0.06, sack: [-0.32 + 0.03 * Math.cos(walk * 2 - 0.6), 0, 0.06 * Math.sin(walk - 0.4)] };
      }
      case 'stand': return { ...UPRIGHT, lean: 0.16 + br * 0.02 };
      case 'pump': {
        // pulled wide, held a moment so it can be seen, then squeezed shut with his whole weight
        const f = ((k * ACTS.gale.end) / STROKE) % 1, p = f < 0.7 ? Math.sin((f / 0.7) * 1.571) : 1 - (f - 0.7) / 0.3; pull = p;
        return F({ lean: 0.62 - 0.32 * p, hip: [0, 0.4 + 0.05 * p, -0.02 + 0.05 * (1 - p)], face: [0.02 - 0.12 * p, 0, 0], jaw: 0.45 - 0.35 * p, gripL: 1.5, gripR: 1.5, sack: [-0.3 + 0.2 * (1 - p), 0, 0] });
      }
      case 'tantrum': {
        const q = Math.sin(t * 34), a = Math.max(0, q), z = Math.max(0, -q);
        return F({ lean: 0.3, turn: q * 0.2, roll: q * 0.12, hip: [0, 0.45, -0.03], footL: [0.18, 0.13 * a, 0.08], footR: [-0.18, 0.13 * z, 0], heelL: 0, heelR: 0, lift: Math.abs(q) * 0.1, handL: [0.5, 0.94 + q * 0.14, 0.24], handR: [-0.5, 0.94 - q * 0.14, 0.24], gripL: 1.7, aim: [-0.7, 1, -0.1], face: [-0.2, 0, -q * 0.15], jaw: 0.6, ears: 0.1, sack: [-0.28, 0, q * 0.1] });
      }
      case 'hone': { const q = Math.sin(t * 19); return F({ lean: 0.5, turn: -0.12, handR: [-0.2, 0.72, 0.5], aim: [0.62, 0.32, 0.7], handL: [0.14 + 0.06 * q, 0.78 + 0.03 * q, 0.56 + 0.06 * q], gripL: 1.3, face: [0.24, q * 0.05, 0.1], jaw: 0.12 }); }
      // in at the patch, and out at arm's length until the thread is tight
      case 'mend': { const f = (k * 3.6) % 1, p = f < 0.3 ? 1 - f / 0.3 : Math.sin(Math.min(1, (f - 0.3) / 0.45) * 1.571); return F({ lean: 0.46 - 0.12 * p, turn: 0.1 - 0.25 * p, handR: [-0.2 - 0.26 * p, 0.6 + 0.34 * p, 0.52 - 0.04 * p], aim: [0.8 - 0.6 * p, -0.35 - 0.3 * p, 0.2], handL: [0.26, 0.5, 0.42], gripL: 1.2, face: [0.3 - 0.25 * p, -0.15, 0.08], jaw: 0.1 + 0.15 * p }); }
      case 'fish': { const nib = Math.max(0, (k - 0.86) / 0.14) * Math.sin(t * 30) * 0.03, sw = Math.sin(t * 1.3) * 0.05; return { ...SAT, lean: 0.3 + br * 0.02, footL: [0.11, -0.28, 0.27 + sw], footR: [-0.11, -0.28, 0.27 - sw], aim: [0.035, 0.16 + nib, 0.96], face: [0.1, (Math.sin(t * 0.63) + Math.sin(t * 0.41) * 0.6) * 0.16, Math.sin(t * 0.5) * 0.08], ears: br * 0.01 }; }
      // up slowly, a moment at the top, and down all at once as k comes round
      case 'dig': case 'hammer': {
        const up = k < 0.12 ? 0 : Math.min(1, (k - 0.12) / 0.5), down = Math.max(0, (k - 0.86) / 0.14) ** 2, q = up * up * (3 - 2 * up) * (1 - down), jolt = Math.max(0, 1 - k / 0.12);
        const o = anim === 'dig' ? mix(STRIKE, HAFT, q) : mix(TAP, RAISED, q); o.hip = [o.hip[0], o.hip[1] - 0.02 * jolt, o.hip[2]]; o.ears += 0.08 * jolt; return o;
      }
    }
    const beats = ONCE[anim];
    if (beats) {
      const o = { ...play(k, beats) };
      if (anim === 'charge') { const paw = Math.sin(t * 22) * Math.min(1, k * 2.5); o.footR = [o.footR[0], Math.max(0, paw) * 0.06, o.footR[2] - paw * 0.09]; }
      if (anim === 'haul' && k < 0.52) { const w = Math.min(1, k * 4); o.sack = [o.sack[0] + Math.sin(t * 40) * 0.05 * w, 0, o.sack[2] + Math.sin(t * 31) * 0.05 * w]; }
      return o;
    }
    // where he is looking: a place, held, then all at once another. The body comes round after the head has made up its mind
    const at = (n: number) => { const r = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return r - Math.floor(r); }, n = Math.floor(t / 1.1), eyes = (at(at(n) < 0.42 ? n - 1 : n) * 2 - 1) * 0.8, sway = Math.sin(t * 0.85);
    // now and then something moves in the dark, and he is halfway to the floor before he has thought about it
    const spell = t % 7.3, fright = spell > 0.75 || t < 2 ? 0 : 1 - Math.max(0, spell - 0.45) / 0.3;
    const o: Stance = { ...REST, hip: [0.025 * sway, 0.47 + br * 0.006, -0.05], lean: 0.52 + br * 0.02, turn: eyes * 0.3, roll: sway * 0.04, footL: [0.18, 0, 0.07], handL: [0.37, 0.46 + br * 0.01, 0.2], gripL: 0.35 + 0.12 * Math.sin(t * 6), handR: [-0.38, 0.43 + br * 0.01, 0.12], face: [0.06, eyes, eyes * 0.05], jaw: 0.03 + Math.max(0, br) * 0.03, ears: br * 0.01, sack: [-0.28 + br * 0.012, 0, -0.03 * sway] };
    return fright ? mix(o, FROZEN, fright * 0.8) : o;
  }
  let pull = 0;

  return (p: Pose) => {
    const { t, anim, k, walk } = p, dt = t - last, fresh = !(dt >= 0 && dt < 0.2); last = t;
    let o = stance(p);
    if (fresh) off = null; else if ((anim !== was || (k < wasK - 0.3 && !['dig', 'hammer', 'fish', 'pump', 'mend'].includes(anim))) && prev) { off = mix(prev, o, 0); for (const n of KEYS) { const x = prev[n], y = o[n]; (off as unknown as Record<string, unknown>)[n] = typeof x === 'number' ? x - (y as number) : x.map((v, i) => v - (y as V)[i]); } from = t; }
    was = anim; wasK = k;
    if (off) { const a = (t - from) / 0.045, f = (1 + a) * Math.exp(-a); if (f < 0.01) off = null; else { const d = off, r = { ...o } as Record<string, unknown>; for (const n of KEYS) { const x = o[n], y = d[n]; r[n] = typeof x === 'number' ? x + (y as number) * f : x.map((v, i) => v + (y as V)[i] * f); } o = r as unknown as Stance; } }
    prev = o;
    const { lean, turn, roll } = o;
    root.position.set(0, o.lift * SIZE, o.on * SIZE); root.rotation.set(o.tip, 0, 0); hips.position.set(...o.hip);
    hips.rotation.set(lean * 0.4, turn * 0.25, roll * 0.3); waist.rotation.set(lean * 0.3, turn * 0.35, roll * 0.35); chest.rotation.set(lean * 0.3, turn * 0.4, roll * 0.35);
    // his face stays where it is put, however far the body has folded or turned under it
    const [fx, fy, fz] = o.face; neck.rotation.set(0.35 - lean * 0.25, fy * 0.35, 0); head.rotation.set(fx - lean * 0.75 - 0.35, fy * 0.65, fz, 'YXZ'); jaw.rotation.set(o.jaw, 0, 0);
    b.swing.rotation.set(...o.sack); const moving = anim === 'walk' || anim === 'scuttle'; b.lamp.rotation.set(0, 0, 0);
    settle(t);
    legs(o);
    if (kit) show(kit, anim, k);
    root.updateMatrixWorld(true);
    if (o.hold > 0.01) { b.haul.getWorldPosition(v0); root.worldToLocal(v0); const h = o.hold, to: V = [o.handL[0] + (v0.x + 0.02 - o.handL[0]) * h, o.handL[1] + (v0.y - 0.02 - o.handL[1]) * h, o.handL[2] + (v0.z - 0.04 - o.handL[2]) * h]; arm(L, to, o.gripL, [1, -0.25 - 0.65 * h, -0.9 + 0.6 * h]); if (h > 0.5) lie(root, L.hand, -1.5, -0.9); } else arm(L, o.handL, o.gripL);
    arm(R, o.handR, o.gripR);
    if (kit && anim === 'pump') pumping(kit); else point(o.aim);
    lie(root, b.lamp, 0.12 * Math.sin(walk * 2 - 1.6) * (moving ? 1 : 0), 0, 0.05 * Math.sin(t * 1.7) + (moving ? 0.16 * Math.sin(walk - 1.4) : 0));
    // cloth hangs down whatever the hips are doing, and rides up over the thighs in front
    for (const f of b.flaps) { const q = Math.atan2(f.position.x / 0.14, f.position.z / 0.108); lie(root, f, -0.12 - 0.4 * Math.max(0, Math.cos(q)) * (Math.abs(q) > 0.3 ? 1 : 0.3) - (anim === 'fish' || anim === 'hook' ? 0.9 * Math.max(0, Math.cos(q)) : 0), q); }
    if (kit) steady(kit, anim);
    earL.rotation.set(0.1, 0.5, 0.16 + o.ears); earR.rotation.set(0.1, -0.5, -0.16 - o.ears); dodge?.(root);
  };

  /** Each tool is out of the sack only while it is wanted. */
  function show(g: Kit, anim: string, k: number) {
    g.lid.visible = anim === 'guard'; g.flask.visible = anim === 'lob' && k < 0.42; g.jaws.visible = anim === 'lobTrap' && k < 0.6; g.pot.visible = anim === 'lobJar' && k < 0.42; g.bonce.visible = anim === 'hurl' && k < 0.4;
    g.needle.visible = g.scrap.visible = g.thread.visible = anim === 'mend'; g.stone.visible = anim === 'hone'; g.bellows.visible = anim === 'pump'; g.rod.visible = anim === 'fish' || anim === 'hook'; g.pick.visible = anim === 'dig'; g.hammer.visible = anim === 'hammer';
    g.lamp.visible = anim === 'cast'; g.hung.visible = !g.lamp.visible; g.blade.visible = !(g.needle.visible || g.bellows.visible || g.rod.visible || g.pick.visible || g.hammer.visible || anim === 'haul');
  }
  /** Held level in front of him and worked with both hands, so that it points at what it is blowing on. */
  function pumping(g: Kit) {
    const p = pull; g.bellows.position.set(0, 0.53, 0.7 - 0.04 * p); g.bellows.rotation.set(0, 0, 0.75); g.puff.scale.y = 0.5 + 1.5 * p; g.boards.forEach((q, i) => { q.rotation.x = (i ? -1 : 1) * (0.05 + 0.5 * p); });
    root.updateMatrixWorld(true);
    g.boards.forEach((q, i) => { v0.set(0, i ? -0.03 : 0.03, -0.5); q.localToWorld(v0); root.worldToLocal(v0); const a = i ? R : L; arm(a, [v0.x + 0.03 * a.s, v0.y + (i ? -0.04 : 0.1), v0.z], 1.5, [a.s, i ? -0.8 : 0.4, -0.6]); });
  }
  function steady(g: Kit, anim: string) {
    for (const j of [g.flask, g.pot, g.bonce, g.lamp]) if (j.visible) lie(root, j, 0, 0);
    if (g.jaws.visible) lie(root, g.jaws, 0.9, 0.5);
    if (g.lid.visible) lie(root, g.lid, -0.12, 0.12);
    if (g.stone.visible) lie(root, g.stone, -0.3, 0.75);
    if (anim === 'mend') { root.updateMatrixWorld(true); const on = g.thread.parent!, to = g.thread.position; on.worldToLocal(g.needle.getWorldPosition(v0)); g.thread.scale.z = Math.max(0.05, v0.distanceTo(to)); g.thread.quaternion.setFromUnitVectors(FWD, v0.sub(to).normalize()); }
  }
}
