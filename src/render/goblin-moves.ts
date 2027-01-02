import * as THREE from 'three';
import { ACTS, STROKE } from './acts';
import { dodger, type Bar } from './dodge';
import type { Charms } from './charms';
import { type Bones, FA, SH, type Side, SIZE, SOLE, TH, UA, type V } from './goblin-bones';
import { limber } from './limber';
import { bend, type Longbow } from './longbow';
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
export const stride = (u: number, on: number, amp: number, lift: number): [number, number, number] => { u -= Math.floor(u); if (u < on) return [amp - (2 * amp * u) / on, 0, 0]; const k = (u - on) / (1 - on), e = k * k * (3 - 2 * k); return [-amp + 2 * amp * e, lift * Math.sin(k * Math.PI), Math.sin(k * Math.PI)]; };

/** Everything there is to say about one moment. */
export interface Stance {
  hip: V; lean: number; turn: number; roll: number;
  footL: V; footR: V; /** Heel up, or toes up when less than nothing. */ heelL: number; heelR: number; splay: number;
  handL: V; handR: V; gripL: number; gripR: number;
  /** Which way whatever is in his right hand points. */ aim: V;
  /** For a swung tool: the angle between his forearm and the shaft. Where it is set, the tool goes where the arm takes it, and `aim` only has a say as it lands. */ cock: number;
  /** Left hand on the neck of the sack, 0 to 1. */ hold: number;
  /** Left hand on whatever the right one has hold of, `haft` along it from there. `slide`: how far the right hand has moved up it. */ two: number; haft: number; slide: number; /** Chin on his left fist. */ chin: number;
  /** What he is working on: at 1, the business end of the tool is exactly on it. See TOUCH. */ hit: number;
  /** Below level, to the side, tilted. */ face: V; jaw: number; ears: number;
  /** The sack thrown forward or hung back. */ sack: V;
  /** A bow: raised to shoot, 0 to 1, and how far it is drawn. */ poise: number; draw: number;
  /** The whole of him: off the ground, forward, toppled. */ lift: number; on: number; tip: number;
}
export const REST: Stance = {
  hip: [0, 0.47, -0.05], lean: 0.52, turn: 0, roll: 0, footL: [0.18, 0, 0.07], footR: [-0.17, 0, -0.07], heelL: 0, heelR: 0, splay: 0.45,
  handL: [0.37, 0.46, 0.2], handR: [-0.38, 0.43, 0.12], gripL: 0.35, gripR: 1.5, aim: [0.05, 0.1, 1], hold: 0, face: [0.05, 0, 0], jaw: 0.04, ears: 0, sack: [-0.28, 0, 0], lift: 0, on: 0, tip: 0, two: 0, haft: 0, slide: 0, chin: 0, hit: 0, cock: 0, poise: 0, draw: 0,
};
/** Up on his toes for a fight: one foot forward, the empty hand out in front to be hit first. */
const ARMS_UP = new Set(['ready', 'cut', 'cutUp', 'jab', 'lob', 'lobJar', 'lobTrap', 'fling', 'hurl', 'tantrum', 'down', 'taper', 'chime']);
const FIGHT: Stance = { ...REST, hip: [0, 0.435, -0.02], lean: 0.6, footL: [0.19, 0, 0.16], footR: [-0.19, 0, -0.14], heelR: 0.35, handL: [0.3, 0.7, 0.42], gripL: 0.8, handR: [-0.41, 0.5, 0.12], aim: [0.1, 0.45, 1] };
/** A moment, given as what differs from standing ready. */
export const F = (o: Partial<Stance>): Stance => ({ ...FIGHT, ...o });
const KEYS = Object.keys(REST) as (keyof Stance)[];
export function mix(a: Stance, b: Stance, k: number): Stance {
  const o = {} as Record<string, number | number[]>;
  for (const n of KEYS) { const x = a[n], y = b[n]; o[n] = typeof x === 'number' ? x + ((y as number) - x) * k : x.map((v, i) => v + ((y as V)[i] - v) * k); }
  return o as unknown as Stance;
}
/** Runs through moments, each at its own time. He settles into each one, unless a third number says how he gets there: above 1 he gathers speed and goes straight through. */
export type Beat = [number, Stance, number?];
export function play(k: number, beats: Beat[]): Stance {
  if (k <= beats[0][0]) return beats[0][1];
  for (let i = 1; i < beats.length; i++) if (k < beats[i][0]) { const [a, x] = beats[i - 1], [b, y] = beats[i], u = (k - a) / (b - a), p = beats[i][2]; return mix(x, y, p ? u ** p : u * u * (3 - 2 * u)); }
  return beats[beats.length - 1][1];
}

/** The cleaver goes up behind his ear and comes straight down in front of him, on the side the player sees: across his body the sack hid it. */
const WIND = F({ lean: 0.3, turn: -0.5, hip: [-0.02, 0.41, -0.1], heelR: 0.1, handR: [-0.52, 1.02, 0], aim: [-0.2, 0.8, -0.5], face: [0.02, 0.35, 0], handL: [0.3, 0.78, 0.42], jaw: 0.2, sack: [-0.2, 0, 0.1] });
const CUT = F({ lean: 0.9, turn: -0.12, hip: [0, 0.38, 0.1], footL: [0.17, 0, 0.36], footR: [-0.2, 0, -0.18], heelR: 0.7, handR: [-0.24, 0.46, 0.69], aim: [0.02, -0.3, 1], handL: [0.46, 0.66, -0.06], jaw: 0.4, face: [0, 0.12, 0], ears: -0.1, sack: [-0.1, 0, -0.12] });
const UNDER = F({ lean: 0.78, turn: -0.5, hip: [-0.02, 0.38, -0.05], handR: [-0.46, 0.34, 0.0], aim: [-0.3, -0.15, -1], face: [0, 0.35, 0] });
const RISE = F({ lean: 0.3, turn: -0.1, hip: [0, 0.49, 0.06], footL: [0.17, 0, 0.3], heelR: 0.8, handR: [-0.26, 1.0, 0.58], aim: [0.02, 1, 0.45], handL: [0.46, 0.6, 0], face: [-0.1, 0.05, 0], jaw: 0.3, sack: [-0.42, 0, 0] });
const COCK = F({ turn: 0.5, handL: [0.36, 0.72, 0.1], gripL: 1.7, face: [0.05, -0.3, 0] });
const PUNCH = F({ lean: 0.72, turn: -0.6, hip: [0, 0.42, 0.1], footL: [0.18, 0, 0.36], heelR: 0.7, handL: [0.1, 0.82, 0.74], gripL: 1.7, handR: [-0.46, 0.55, -0.06], face: [0, 0.35, 0], jaw: 0.3, ears: -0.08 });
const KNEE = F({ lean: 0.34, hip: [0.07, 0.47, -0.02], footL: [0.12, 0, 0.0], footR: [-0.1, 0.24, 0.24], heelR: 0, handL: [0.48, 0.74, 0.18], handR: [-0.46, 0.66, 0.02] });
const BOOT = F({ lean: 0.08, hip: [0.07, 0.5, 0.0], footL: [0.12, 0, 0.0], footR: [-0.09, 0.42, 0.42], heelR: -1.1, handL: [0.5, 0.8, 0.02], handR: [-0.5, 0.7, -0.06], face: [0.1, 0, 0.1], jaw: 0.3, sack: [-0.45, 0, 0.1] });
const LOW = F({ lean: 0.98, hip: [0, 0.4, -0.18], footL: [0.18, 0, 0.12], footR: [-0.18, 0, -0.24], heelR: 0.7, handL: [0.47, 0.44, -0.16], handR: [-0.47, 0.44, -0.16], gripL: 1.6, aim: [-0.5, 0.25, 0.85], face: [0.4, 0, 0], ears: -0.12, sack: [-0.55, 0, 0] });
const FLYING = F({ lean: 1.1, hip: [0, 0.46, 0], footL: [0.12, 0.12, -0.3], footR: [-0.12, 0.05, -0.38], heelL: 1.3, heelR: 1.3, handL: [0.46, 0.46, -0.26], handR: [-0.46, 0.44, -0.26], gripL: 1.6, aim: [-0.5, 0.25, 0.85], face: [0.55, 0, 0], ears: -0.14, jaw: 0.4, sack: [-0.75, 0, 0], lift: 0.32, on: 0.3 });
const LANDED = F({ lean: 1.0, hip: [0, 0.36, 0], footL: [0.18, 0, 0.12], footR: [-0.18, 0, -0.1], handL: [0.44, 0.4, 0.1], handR: [-0.44, 0.38, 0.05], face: [0.35, 0, 0], jaw: 0.3, on: 0.3, sack: [0, 0, 0] });
const OVER = F({ lean: 0.26, turn: 0.75, hip: [0.02, 0.45, -0.1], handL: [0.5, 0.98, -0.04], gripL: 0.8, handR: [-0.34, 0.68, 0.4], aim: [0, 0.6, 1], face: [0, -0.45, 0], sack: [-0.2, 0, -0.1] });
/** Whatever he is about to throw goes round his head, not through it. */
const ROUND = F({ lean: 0.44, turn: 0.35, handL: [0.54, 0.72, 0.3], gripL: 0.8, handR: [-0.4, 0.58, 0.28], aim: [0, 0.5, 1], face: [0, -0.2, 0], sack: [-0.25, 0, -0.05] });
const LOOSE = F({ lean: 0.76, turn: -0.6, hip: [0, 0.42, 0.08], footL: [0.18, 0, 0.1], footR: [-0.18, 0, 0.1], heelL: 0.4, handL: [0.15, 0.92, 0.72], gripL: 0, handR: [-0.46, 0.55, -0.05], face: [0, 0.35, 0], jaw: 0.35, sack: [-0.05, 0, 0] });
const AFTER = { ...LOOSE, lean: 0.92, handL: [0.06, 0.49, 0.66] as V, hip: [0, 0.39, 0.08] as V };
const SIDE = F({ turn: 0.6, handL: [0.47, 0.6, -0.1], face: [0, -0.35, 0] });
const RUMMAGE = F({ lean: 0.3, turn: 0.15, hold: 1, gripL: 0.9, handR: [-0.42, 0.72, 0.3], aim: [0, 0.4, 1], gripR: 0.5, face: [-0.05, 0.25, -0.1], jaw: 0.45, sack: [-0.18, 0, 0.12] });
const HEAVE = F({ lean: 1.0, hip: [0, 0.38, 0.1], footL: [0.18, 0, 0.3], heelR: 0.6, handL: [0.19, 0.6, 0.74], handR: [-0.19, 0.6, 0.74], gripL: 0.5, gripR: 0.5, face: [-0.1, 0, 0], jaw: 0.5, ears: 0.08, sack: [0.2, 0, 0] });
/** Dusting off his hands: one goes up as the other comes down. */
const DUSTED = (up: number) => F({ lean: 0.3, turn: 0.12 * up, hip: [0, 0.47, -0.05], footR: [-0.19, 0, -0.06], heelR: 0, handL: [0.13, 0.8 + 0.09 * up, 0.5], handR: [-0.13, 0.8 - 0.09 * up, 0.5], gripL: 0.1, gripR: 0.1, face: [-0.1, 0.2, 0.08 * up], jaw: 0.3, ears: 0.05, sack: [-0.22, 0, 0] });
/** To the gallery: arms wide, one foot behind, and down. */
const TADA = F({ lean: 0.02, hip: [0, 0.53, -0.04], footL: [0.17, 0, 0.12], footR: [-0.17, 0, -0.08], heelR: 0, handL: [0.6, 1.0, 0.14], handR: [-0.6, 1.0, 0.14], gripL: 0, gripR: 0, face: [-0.24, 0, 0.1], jaw: 0.45, ears: 0.08, sack: [-0.05, 0, 0] });
const POUND = (up: number) => F({ lean: 0.25 + 0.5 * (1 - up), hip: [0, 0.46 - 0.06 * (1 - up), 0.06], handL: [0.17, 0.5 + 0.7 * up, 0.62 - 0.3 * up], handR: [-0.17, 0.5 + 0.7 * up, 0.62 - 0.3 * up], gripL: 1, gripR: 1, face: [0.2 - 0.4 * up, 0, 0], jaw: 0.5 * up, ears: 0.06 });
const PAT = (on: number) => F({ lean: 0.1, hip: [0, 0.52, 0.02], handL: [0.2, 0.98, 0.42 + 0.16 * on], gripL: 0, face: [-0.2, 0, 0], jaw: 0.2, ears: 0.05 });
const THUMB = F({ lean: -0.04, hip: [0, 0.54, -0.02], handL: [0.3, 1.32, 0.12], handR: [-0.34, 0.5, 0.1], gripL: 1, gripR: 0.6, face: [-0.26, 0, 0.12], jaw: 0.6, ears: 0.1 });
const BOW = F({ lean: 1.02, hip: [0, 0.4, -0.16], footL: [0.16, 0, 0.24], footR: [-0.2, 0, -0.2], heelL: -0.3, heelR: 0.2, handL: [0.12, 0.42, 0.5], handR: [-0.58, 0.78, -0.14], gripL: 0.4, gripR: 0.1, face: [0.5, 0, 0], jaw: 0.3, ears: 0.04, sack: [-0.5, 0, 0] });
const BRACED = F({ lean: 0.72, turn: -0.15, hip: [0, 0.37, -0.06], footR: [-0.19, 0, -0.2], heelR: 0.5, handL: [0.14, 0.66, 0.5], gripL: 1.6, handR: [-0.46, 0.45, -0.04], face: [0.12, 0.1, 0], ears: -0.1 });
const PROPPED = F({ lean: 0.5, turn: -0.1, hip: [0, 0.36, -0.1], footR: [-0.19, 0, -0.2], heelR: 0.5, handR: [-0.2, 0.62, 0.5], aim: [0.1, 1, 0.1], two: 1, gripL: 1.6, face: [0.16, 0.1, 0], ears: -0.1 });
const SWIG = F({ lean: 0.06, turn: 0.1, hip: [0, 0.48, -0.04], handL: [0.12, 1.02, 0.42], gripL: 1.5, face: [-0.45, 0, 0], jaw: 0.5, ears: 0.06, sack: [-0.4, 0, 0] });
const REEL = F({ lean: -0.02, turn: 0.3, roll: 0.16, hip: [0, 0.48, -0.12], footL: [0.18, 0, 0.18], heelL: -0.4, handL: [0.5, 0.92, 0.24], gripL: 0, handR: [-0.52, 0.66, 0.06], aim: [-0.7, 0.3, 0.6], face: [-0.25, 0, 0.25], jaw: 0.5, ears: -0.14, sack: [-0.5, 0, 0], on: -0.12 });
const SPREAD: Stance = { ...REST, lean: 0.06, hip: [0, 0.56, 0], footL: [0.14, 0, 0], footR: [-0.13, 0, 0], handL: [0.46, 0.98, 0.2], handR: [-0.46, 0.94, 0.2], gripL: 0, aim: [-0.4, 0.9, 0.1], face: [-0.35, 0.5, 0], tip: 1.36, lift: 0.2, on: -0.55, sack: [-0.05, 0, 0.1] };
const UPRIGHT: Stance = { ...REST, lean: 0.16, hip: [0, 0.545, -0.02], footL: [0.13, 0, 0.04], footR: [-0.12, 0, -0.03], handL: [0.36, 0.52, 0.16], handR: [-0.37, 0.5, 0.14], aim: [0.1, 0.3, 1], face: [-0.16, 0, 0], sack: [-0.12, 0, 0] };
const FROZEN: Stance = { ...REST, lean: 0.95, hip: [0, 0.36, -0.1], handL: [0.4, 0.34, 0.36], gripL: 0, handR: [-0.46, 0.4, 0.05], face: [-0.05, 0, 0], jaw: 0.12, ears: -0.14, sack: [-0.5, 0, 0], on: -0.06 };
/* His trades. Worked up from Muybridge's plates of men with a pick (385) and at an anvil (376): the body goes first and
   the tool comes after it, the hands start apart and end together, and the knees take the blow. */
const SAT: Stance = { ...REST, lean: 0.62, hip: [0, 0.12, 0], footL: [0.12, -0.28, 0.27], footR: [-0.11, -0.28, 0.27], heelL: 0.4, heelR: 0.4, splay: 0.25, handR: [-0.35, 0.34, 0.44], handL: [0.14, 0.4, 0.34], gripL: 1.6, aim: [-0.1, 0.42, 0.9], chin: 1, haft: -0.15, face: [0.02, 0, 0.12], sack: [-0.3, 0, 0] };
const BITE: Stance = { ...SAT, lean: 0.42, handR: [-0.33, 0.35, 0.48], aim: [-0.08, 0.48, 0.87], chin: 0, two: 1, face: [0.06, 0, 0], ears: 0.1, jaw: 0.2 };
const PULL: Stance = { ...BITE, lean: -0.12, handR: [-0.33, 0.42, 0.47], aim: [-0.08, 0.74, 0.67], jaw: 0.45, face: [-0.12, 0, 0], ears: 0.08, sack: [-0.05, 0, 0] };
const BUTT = -0.2;
// the pick goes up over his shoulder and round with his back, so it stays put in his hands: the turn comes from hips and chest
const DUG: Partial<Stance> = { footL: [0.19, 0, 0.3], footR: [-0.2, 0, -0.16], two: 1, gripL: 1.6 };
const STRIKE = F({ ...DUG, lean: 0.7, turn: 0.32, hip: [0, 0.375, 0.0], heelR: 0.6, handR: [-0.34, 0.57, 0.49], aim: [0.02, 0.67, 0.74], cock: 1.0, haft: BUTT - 0.02, hit: 1, face: [-0.05, 0.05, 0], jaw: 0.12, ears: 0.08, sack: [-0.42, 0, 0] });
const PRISE = F({ ...STRIKE, lean: 0.62, turn: 0.1, hip: [0, 0.36, -0.06], heelR: 0.1, handR: [-0.28, 0.5, 0.42], cock: 1.1, hit: 0, face: [0.02, 0.1, 0.12], jaw: 0.3, ears: 0, sack: [-0.32, 0, 0] });
const SHOULDER = F({ ...DUG, lean: 0.36, turn: -0.45, hip: [-0.03, 0.43, -0.08], handR: [-0.42, 0.8, 0.26], cock: 1.1, haft: BUTT - 0.12, slide: 0.14, face: [0.02, 0.35, 0], jaw: 0.15, sack: [-0.25, 0, 0.05] });
const HAFT = F({ ...DUG, lean: -0.12, turn: -0.85, roll: -0.1, hip: [-0.05, 0.5, -0.14], heelL: -0.35, handR: [-0.52, 1.0, -0.14], cock: 0.8, haft: BUTT - 0.14, slide: 0.18, face: [0.1, 0.75, 0.05], jaw: 0.3, ears: -0.08, sack: [-0.08, 0, 0.16] });
/** Hips and chest already on their way, and the pick still over his shoulder behind them. */
const LEAD = F({ ...DUG, lean: 0.16, turn: -0.5, hip: [0, 0.45, 0.03], heelR: 0.5, handR: [-0.54, 0.94, 0.22], cock: 0.42, haft: BUTT - 0.1, slide: 0.1, face: [-0.16, 0.3, 0], jaw: 0.5, ears: -0.1, sack: [0.02, 0, 0.04] });
/** Half way round, arms going out straight: this is what makes it an arc. */
const ROUNDED = F({ ...DUG, lean: 0.6, turn: 0.05, hip: [0, 0.41, 0.06], heelR: 0.6, handR: [-0.44, 0.86, 0.5], cock: 0.95, haft: BUTT - 0.05, slide: 0.05, face: [0, 0.1, 0], jaw: 0.5, ears: -0.04, sack: [-0.1, 0, 0] });
const DIG: Beat[] = [[0, STRIKE], [0.1, STRIKE], [0.24, PRISE], [0.42, SHOULDER], [0.62, HAFT], [0.76, { ...HAFT, hip: [-0.05, 0.47, -0.16], lean: -0.18 }], [0.85, LEAD, 1.6], [0.93, ROUNDED, 1], [1, STRIKE, 1]];
// at the anvil he stands wide and flat, one foot well in front, so both show against dark boards. The tongs never let go
const ANVIL: Partial<Stance> = { footL: [0.25, 0, 0.22], footR: [-0.24, 0, -0.16], heelR: 0, handL: [0.31, 0.6, 0.27], gripL: 1.6, sack: [-0.28, 0, 0] };
const TAP = F({ ...ANVIL, lean: 0.56, turn: 0.4, hip: [0, 0.4, -0.08], handR: [-0.3, 0.69, 0.39], aim: [0.1, 0, 1], cock: 0.45, hit: 1, face: [0.14, -0.1, 0], jaw: 0.08, ears: 0.06, sack: [-0.36, 0, 0] });
const SPRUNG = F({ ...ANVIL, lean: 0.44, turn: 0.15, hip: [0, 0.43, -0.08], handR: [-0.34, 0.82, 0.39], cock: 0.45, face: [0.16, 0.05, 0.1], jaw: 0.08 });
const RAISED = F({ ...ANVIL, lean: 0.08, turn: -0.75, roll: -0.12, hip: [-0.04, 0.5, -0.1], handR: [-0.54, 1.12, -0.1], cock: 0.75, face: [0.26, 0.62, 0.06], jaw: 0.34, ears: -0.06, sack: [-0.14, 0, 0.1] });
const FALL = F({ ...ANVIL, lean: 0.34, turn: -0.05, hip: [0, 0.45, -0.02], handR: [-0.36, 1.0, 0.36], cock: 0.6, face: [0.16, 0.1, 0], jaw: 0.3, ears: -0.06 });
/** At the pot: his left hand on the rim, and the ladle held near its end, so that the hand stays well above the soup. */
const STIR: Partial<Stance> = { footL: [0.23, 0, 0.1], footR: [-0.22, 0, -0.14], handL: [0.3, 0.68, 0.34], gripL: 0.9, gripR: 1.5, slide: -0.2, ears: 0.02 };
/** Lifted clear of the rim, level, so as not to spill. */
const LADLED = F({ ...STIR, lean: 0.3, hip: [0, 0.47, -0.12], handR: [-0.3, 0.86, 0.4], aim: [0.2, 0.06, 1], slide: 0, face: [0.02, 0, 0], jaw: 0.1 });
const SUP = F({ ...STIR, lean: 0.24, turn: -0.1, hip: [0, 0.48, -0.14], handR: [-0.45, 0.82, 0.08], aim: [0.66, 0.42, 0.52], slide: 0.2, handL: [0.34, 0.68, 0.36], face: [0.02, -0.1, 0], jaw: 0.4, ears: 0.06, sack: [-0.16, 0, 0] });
const FORGE: Beat[] = [[0, TAP], [0.06, TAP], [0.17, SPRUNG], [0.27, { ...TAP, lean: 0.53 }], [0.38, SPRUNG], [0.52, { ...SPRUNG, lean: 0.3, turn: -0.25, handR: [-0.42, 1.02, 0.2], cock: 0.6, hip: [0, 0.46, -0.05] }], [0.7, RAISED], [0.8, { ...RAISED, lean: 0.03 }], [0.9, FALL, 1.8], [0.955, { ...SPRUNG, lean: 0.5 }, 1], [1, TAP, 1]];
/** Where the business end meets the work, in his root's space. The scenes in sites.ts and painted.ts put a rock and an anvil there. */
export const TOUCH: Record<string, V> = { dig: [-0.2, 0.72, 1.34], hammer: [-0.13, 0.555, 0.965] };
/** How long a weapon's edge can be, in steps of 0.02, and half the thickness of the whetstone. */
export const EDGE = 48, STONE = 0.04;
/** Down on his hunkers, work held up to his nose. */
const HUNKERS = F({ lean: 0.55, hip: [0, 0.235, -0.06], footL: [0.21, 0, 0.12], footR: [-0.2, 0, 0.06], heelL: 0.25, heelR: 0.25, splay: 0.6, face: [0.2, 0, 0.08], jaw: 0.06, sack: [-0.42, 0, 0] });

/** For the things his gear does (gifts.ts). */
const EYED = F({ lean: 0.4, turn: -0.1, handL: [0.3, 0.86, 0.68], gripL: 1, face: [0.02, 0.12, 0.1], jaw: 0.1, ears: 0.08 }), SHOWN = F({ lean: 0.5, turn: -0.35, hip: [0, 0.45, 0.04], handL: [0.3, 0.98, 0.72], gripL: 1, face: [-0.05, 0.25, 0], jaw: 0.34, ears: -0.06 });
const LIT = F({ lean: 0.36, turn: -0.2, handL: [0.26, 0.84, 0.66], gripL: 1, face: [0.02, 0.15, 0], jaw: 0.1 });
const RUNG = (k: number) => F({ lean: 0.36, turn: -0.25 + 0.12 * k, roll: -0.06 * k, hip: [0, 0.48, -0.03], handL: [0.34 + 0.12 * k, 1.1, 0.6], gripL: 1.6, handR: [-0.46, 0.5, 0], face: [-0.1, 0, 0.08 * k], jaw: 0.35, ears: -0.08, sack: [-0.25, 0, 0.1 * k] });
const WIDE = F({ lean: 0.36, hip: [0, 0.47, 0.04], handL: [0.56, 0.84, 0.44], handR: [-0.56, 0.74, 0.36], aim: [-0.7, 0.35, 0.8], gripL: 0.2, face: [-0.1, 0, 0], jaw: 0.4 }), HELD = F({ lean: 0.72, hip: [0, 0.44, 0.1], footL: [0.18, 0, 0.3], heelR: 0.6, handL: [0.2, 0.7, 0.72], handR: [-0.32, 0.58, 0.58], aim: [-0.3, 0.05, 1], gripL: 1, face: [0.1, 0.4, 0.15], jaw: 0.3 });
const GOGGLED = F({ lean: 0.4, handL: [0.34, 0.98, 0.5], gripL: 1.2, face: [0.05, 0, 0], jaw: 0.1, ears: 0.05 }), PEERED = (tilt: number) => F({ lean: 0.8, hip: [0, 0.42, 0.06], handL: [0.42, 0.56, 0.4], face: [-0.05, 0, tilt], jaw: 0.3, ears: 0.05 });

/** What he enjoys doing. */
const LOUD = new Set(['cut', 'cutUp', 'jab', 'kick', 'butt', 'fling', 'hurl', 'haul', 'lob', 'lobJar', 'lobTrap', 'cast', 'pump', 'tantrum', 'hook', 'dust', 'bow', 'pluck', 'loose', 'taper', 'chime', 'hug', 'ogle', 'knock', 'thumb']);
/** How far through a plain blow it lands. The stage starts one early enough for that to be the moment the rules say it hit. */
export const LANDS = 0.42;
/** How close he has come to the foe, k of the way through a plain blow. */
export const stepIn = (k: number) => { const s = THREE.MathUtils.smoothstep; return s(k, 0.26, LANDS) - s(k, 0.64, 0.98); };
const ONCE: Record<string, [number, Stance][]> = {
  ready: [[0, FIGHT], [0.38, WIND]],
  // every plain blow draws back and lands at LANDS. The stage walks him in and out again: `stepIn`
  cut: [[0, FIGHT], [0.22, WIND], [0.3, WIND], [0.36, F({ lean: 0.6, turn: -0.3, handR: [-0.46, 0.96, 0.46], aim: [-0.15, 0.6, 1], jaw: 0.3, lift: 0.05 })], [LANDS, CUT], [0.64, { ...CUT, handR: [-0.2, 0.4, 0.64] }], [0.82, F({ handR: [-0.4, 0.56, 0.3], lift: 0.05 })], [1, FIGHT]],
  cutUp: [[0, FIGHT], [0.22, UNDER], [0.3, UNDER], [0.36, F({ lean: 0.56, handR: [-0.42, 0.6, 0.42], aim: [-0.35, 0.25, 1], lift: 0.05 })], [LANDS, RISE], [0.62, RISE], [0.82, F({ lean: 0.5, handR: [-0.42, 0.78, 0.44], aim: [-0.3, 0.6, 1], lift: 0.05 })], [1, FIGHT]],
  jab: [[0, FIGHT], [0.24, COCK], [0.3, COCK], [LANDS, PUNCH], [0.62, PUNCH], [1, FIGHT]],
  kick: [[0, FIGHT], [0.3, KNEE], [LANDS, BOOT], [0.62, BOOT], [0.8, KNEE], [1, FIGHT]],
  charge: [[0, FIGHT], [0.4, LOW]],
  butt: [[0, LOW], [0.26, FLYING], [0.5, LANDED], [0.7, LANDED], [1, FIGHT]],
  fling: [[0, SIDE], [0.2, F({ lean: 0.5, turn: 0.1, handL: [0.58, 0.86, 0.46], gripL: 0.6, face: [0, 0, 0], sack: [-0.2, 0, 0] })], [0.36, LOOSE], [0.6, LOOSE], [1, FIGHT]],
  haul: [[0, FIGHT], [0.24, RUMMAGE], [0.5, RUMMAGE], [0.64, HEAVE], [0.82, HEAVE], [1, FIGHT]],
  dust: [[0, HEAVE], [0.2, DUSTED(1)], [0.36, DUSTED(-1)], [0.52, DUSTED(1)], [0.68, DUSTED(-1)], [1, REST]],
  bow: [[0, HEAVE], [0.16, TADA], [0.36, TADA], [0.55, BOW], [0.78, BOW], [1, REST]],
  // both fists on a coffin lid, three times; a flat hand on a pit prop, twice; and one fist held high with its thumb out
  knock: [[0, FIGHT], [0.1, POUND(1)], [0.2, POUND(0)], [0.4, POUND(1)], [0.5, POUND(0)], [0.7, POUND(1)], [0.8, POUND(0)], [1, FIGHT]],
  pat: [[0, FIGHT], [0.2, PAT(0)], [0.4, PAT(1)], [0.6, PAT(0)], [0.8, PAT(1)], [1, FIGHT]],
  thumb: [[0, FIGHT], [0.18, THUMB], [0.85, THUMB], [1, REST]],
  guard: [[0, FIGHT], [0.1, BRACED], [0.85, BRACED], [1, FIGHT]],
  // behind the haft, with both hands on it
  lean: [[0, FIGHT], [0.1, PROPPED], [0.85, PROPPED], [1, FIGHT]],
  // one good mouthful first
  swig: [[0, FIGHT], [0.25, SWIG], [0.7, SWIG], [1, FIGHT]],
  // down on his hunkers to tie a knot
  set: [[0, FIGHT], [0.25, HUNKERS], [0.45, { ...HUNKERS, handL: [0.2, 0.2, 0.5] }], [0.65, HUNKERS], [1, FIGHT]],
  cast: [[0, FIGHT], [0.38, F({ lean: 0.16, turn: 0.3, handL: [0.34, 1.06, 0.4], gripL: 1.5, handR: [-0.46, 0.5, 0], face: [-0.12, -0.2, 0], jaw: 0.35 })]],
  hurt: [[0, FIGHT], [0.16, REEL], [0.55, REEL], [1, FIGHT]],
  down: [[0, REEL], [0.24, SPREAD]],
  startle: [[0, REST], [0.2, FROZEN], [0.65, FROZEN], [1, REST]],
  hook: [[0, SAT], [0.3, PULL], [0.5, PULL], [1, SAT]],
};
ONCE.hurl = ONCE.fling;
// the orb up to his eye, and then out at arm's length for them to look into
ONCE.peer = [[0, FIGHT], [0.2, EYED], [0.38, EYED], [0.5, SHOWN], [0.82, SHOWN], [1, FIGHT]];
// out in front where it can be seen alight, then over his shoulder and away like a bottle
ONCE.taper = [[0, FIGHT], [0.12, LIT], [0.25, LIT], [0.35, OVER], [0.42, OVER], [0.55, LOOSE], [0.74, AFTER], [1, FIGHT]];
// three swings of a bell over his head, wider each time
ONCE.chime = [[0, FIGHT], [0.16, RUNG(-0.5)], [0.26, RUNG(0.6)], [0.38, RUNG(-0.7)], [0.48, RUNG(0.8)], [0.6, RUNG(-1)], [0.7, RUNG(1)], [0.88, RUNG(0.9)], [1, FIGHT]];
ONCE.hug = [[0, LOW], [0.2, WIDE], [0.32, HELD], [0.44, { ...HELD, lean: 0.62 }], [0.56, HELD], [0.74, HELD], [1, FIGHT]];
ONCE.ogle = [[0, FIGHT], [0.22, GOGGLED], [0.42, GOGGLED], [0.56, PEERED(0.1)], [0.85, PEERED(-0.1)], [1, FIGHT]];
const lob = (go: number): [number, Stance][] => [[0, { ...FIGHT, handL: [0.47, 0.6, 0.42] }], [go * 0.28, ROUND], [go * 0.7, OVER], [go, OVER], [go + 0.13, LOOSE], [go + 0.32, AFTER], [1, FIGHT]];
ONCE.lob = ONCE.lobJar = lob(0.42); ONCE.lobTrap = lob(0.6);

/** What the moves need to know of the things in his hands. */
export interface Kit { blade: Joint; lid: Joint; lamp: Joint; hung: Joint; flask: Joint; jaws: Joint; pot: Joint; bonce: Joint; stone: Joint; rod: Joint; pick: Joint; hammer: Joint; ladle: Joint; tongs: Joint; needle: Joint; scrap: Joint; thread: Joint; bellows: Joint; puff: Joint; boards: Joint[]; longbow: Longbow; /** What his ears must keep clear of on whatever bag he wears and whatever he holds. */ bulk: Bar[]; /** The working side of the weapon in his hand. */ edge: number[]; /** Where on it the whetstone starts and stops. */ whet: [number, number]; /** The oddities on his sack. */ odd?: Charms }

const v4 = new THREE.Vector3(), v3 = new THREE.Vector3(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), BACK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), FWD = new THREE.Vector3(0, 0, 1);

/** Turns a right hand so that what it holds points along `aim`. Pointing behind him, he holds it the other way round. back_: which way, in the forearm's own space, leads back to the elbow. */
export function aimHand(root: Joint, fore: Joint, hand: Joint, grip: Joint, aim: V, cock = 0, hit = 0, back_: V = [0, 1, 0]) {
  const back = !cock && aim[2] < -0.55 && aim[1] < 0.6; root.updateWorldMatrix(true, false); fore.updateWorldMatrix(true, false);
  root.getWorldQuaternion(q2); fore.getWorldQuaternion(q3); v0.set(...aim).normalize().applyQuaternion(q2); v1.set(...back_).applyQuaternion(q3); // v1: back up the forearm
  if (cock) { // swung: the shaft stands off the forearm by that much, on the side away from the floor, so the arm carries it round
    const f = v1.clone().negate(), over = new THREE.Vector3(-1, 0, 0).applyQuaternion(q2).cross(f).normalize(); f.multiplyScalar(Math.cos(cock)).addScaledVector(over, Math.sin(cock)); v0.lerp(f, Math.min(1, cock / 0.3) * (1 - hit)).normalize();
  }
  const D = v2.copy(v0); if (back) D.negate();
  // the wrist gives this much towards or away from square; the grip slides for the rest
  const off = Math.asin(THREE.MathUtils.clamp(D.dot(v1), -1, 1)), side = D.clone().addScaledVector(v1, -D.dot(v1)); if (side.lengthSq() < 1e-4) side.set(0, 0, 1).applyQuaternion(q3); side.normalize();
  const w = THREE.MathUtils.clamp(off, -0.6, 0.6), z = side.clone().multiplyScalar(Math.cos(w)).addScaledVector(v1, Math.sin(w)), y = v1.clone().multiplyScalar(Math.cos(w)).addScaledVector(side, -Math.sin(w)), x = y.clone().cross(z);
  // the hand's thumb side runs along z: hand = slot frame with a quarter turn taken off
  hand.quaternion.copy(q3.invert()).multiply(q2.setFromRotationMatrix(m1.makeBasis(x, y, z))).multiply(BACK);
  grip.rotation.set(-(off - w), -Math.PI / 2, 0, 'YXZ'); if (back) grip.rotateY(Math.PI);
}

/** own: moves kept in a file of their own, asked before the ones here. */
export interface Bearing { moves(p: Pose): Stance | null }
export function poser(b: Bones, kit?: Kit, own?: Bearing) {
  const { root, hips, waist, chest, neck, head, jaw, L, R, earL, earR, eyes, slots } = b;
  const settle = limber([[b.swing, 17, 0.75], [b.lamp, 11, 0.9], [jaw, 34, 0.5]]);
  const arms = [L, R].flatMap((a): Bar[] => [[a.up, [0, -0.02, 0], [0, -UA, 0], 0.075], [a.fore, [0, 0, 0], [0, -FA, 0], 0.07], [a.hand, [0, 0, 0], [0, -0.16, 0.02], 0.085], [a.collar, [0.16 * a.s, 0, 0], [0.23 * a.s, 0, 0], 0.09]]);
  const dodge = earL.parts.length ? dodger([earL, earR], kit ? [...arms, [kit.pick, [0, 0, 0], [0, 0, 0.75], 0.06], [kit.hammer, [0, -0.1, 0.44], [0, 0.1, 0.44], 0.1], [kit.lamp, [0, 0, 0], [0, -0.24, 0], 0.08], ...kit.bulk] : arms) : null;
  // the last thing he did fades out under the next, so no move starts from nowhere
  let was = '', wasK = 0, last = NaN, from = 0, prev: Stance | null = null, off: Stance | null = null;

  const legs = (p: Stance) => { for (const [a, f, pitch] of [[L, p.footL, p.heelL], [R, p.footR, p.heelR]] as const) { reach(root, a.thigh, a.shin, TH, SH, [f[0], f[1] + SOLE + Math.max(0, pitch) * 0.1, f[2]], [p.splay * a.s, 0, 1], 1); lie(root, a.foot, pitch, p.splay * 0.8 * a.s); a.toes.rotation.set(-Math.max(0, pitch) * 0.8, 0, 0); } };
  const arm = (a: Side, to: V, grip: number, elbow?: V) => {
    // elbows out and down when the hand is low, out and forward when it is over his head
    const up = THREE.MathUtils.smoothstep(to[1], 0.75, 1.05);
    reach(root, a.up, a.fore, UA, FA, to, elbow ?? [a.s, -0.25 + 0.3 * up, -0.9 + 1.1 * up], -1);
    a.hand.rotation.set(0.1, -1.1 * a.s, 0); a.fingers.rotation.set(-grip * 0.75, 0, 0); a.tips.rotation.set(-grip * 1.25, 0, 0); a.thumb.rotation.set(-grip * 0.5, 0, -grip * 0.5 * a.s);
  };
  const point = (aim: V, cock = 0, hit = 0) => aimHand(root, R.fore, R.hand, slots.gripR, aim, cock, hit);

  /** Where he should be, before anything is smoothed. */
  function stance({ t, anim, k, walk }: Pose): Stance {
    const u = walk / (Math.PI * 2), c = Math.cos(walk), s = Math.sin(walk), br = Math.sin(t * 1.9);
    switch (anim) {
      case 'walk': {
        // the bolt: short legs going like mad under a sack that is trying to overtake him
        const on = 0.4, f1 = stride(u, on, 0.19, 0.17), f2 = stride(u + 0.5, on, 0.19, 0.17), beat = (u * 2 - on) * Math.PI * 2, air = Math.cos(beat);
        return { ...REST, hip: [0.025 * s, 0.475 - 0.035 * air, -0.06], lean: 0.66 + 0.05 * air, turn: 0.22 * c, roll: 0.1 * s, footL: [0.13, f1[1], f1[0] - 0.02], footR: [-0.13, f2[1], f2[0] - 0.02], heelL: f1[2] * 0.95, heelR: f2[2] * 0.95, splay: 0.3,
          hold: 1, gripL: 1.7, handR: [-0.43, 0.56 - 0.04 * c, 0.2 + 0.1 * c], gripR: 1.6, aim: [-0.16, 0.7 + 0.12 * c, 0.75], face: [0.02, -0.12 * c, -0.05 * s], jaw: 0.1 + 0.05 * air, ears: 0.02 + 0.05 * air, sack: [-0.3 + 0.16 * Math.cos(beat - 1), 0, 0.12 * Math.sin(walk - 0.5)] };
      }
      case 'scuttle': {
        const f1 = stride(u, 0.55, 0.19, 0.085), f2 = stride(u + 0.5, 0.55, 0.19, 0.085);
        return { ...REST, hip: [0.02 * s, 0.405 + 0.014 * Math.cos(walk * 2), -0.08], lean: 0.76, turn: 0.18 * c, roll: 0.05 * s, footL: [0.14, f1[1], f1[0]], footR: [-0.14, f2[1], f2[0]], heelL: f1[2] * 0.8, heelR: f2[2] * 0.8,
          handL: [0.24, 0.6 + 0.02 * c, 0.4 + 0.03 * c], gripL: 0.5, handR: [-0.43, 0.48 - 0.02 * c, 0.16 - 0.05 * c], gripR: 1.6, aim: [-0.16, 0.45, 0.9], face: [0.04, -0.1 * c + 0.3 * Math.sin(t * 2.3), 0], jaw: 0.02, ears: -0.06, sack: [-0.32 + 0.03 * Math.cos(walk * 2 - 0.6), 0, 0.06 * Math.sin(walk - 0.4)] };
      }
      case 'stand': return { ...UPRIGHT, lean: 0.16 + br * 0.02 };
      case 'pump': {
        // pulled wide, held a moment so it can be seen, then squeezed shut with his whole weight
        const f = ((k * ACTS.gale.end) / STROKE) % 1, p = f < 0.7 ? Math.sin((f / 0.7) * 1.571) : 1 - (f - 0.7) / 0.3; pull = p;
        return F({ lean: 0.74 - 0.3 * p, hip: [0, 0.36 + 0.09 * p, 0.05 - 0.07 * p], face: [0.02 - 0.12 * p, 0, 0], jaw: 0.45 - 0.35 * p, gripL: 1.5, gripR: 1.5, sack: [-0.3 + 0.2 * (1 - p), 0, 0] });
      }
      case 'tantrum': {
        const q = Math.sin(t * 34), a = Math.max(0, q), z = Math.max(0, -q);
        return F({ lean: 0.3, turn: q * 0.2, roll: q * 0.12, hip: [0, 0.45, -0.03], footL: [0.18, 0.13 * a, 0.08], footR: [-0.18, 0.13 * z, 0], heelL: 0, heelR: 0, lift: Math.abs(q) * 0.1, handL: [0.5, 0.94 + q * 0.14, 0.24], handR: [-0.5, 0.94 - q * 0.14, 0.24], gripL: 1.7, aim: [-0.7, 1, -0.1], face: [-0.2, 0, -q * 0.15], jaw: 0.6, ears: 0.1, sack: [-0.28, 0, q * 0.1] });
      }
      // long strokes away from him down the edge, and a light one back
      case 'hone': { const f = (t * 1.3) % 1, q = f < 0.55 ? 0.5 - 0.5 * Math.cos((f / 0.55) * Math.PI) : 0.5 + 0.5 * Math.cos(((f - 0.55) / 0.45) * Math.PI); rub = q; return { ...HUNKERS, lean: 0.42 + 0.3 * q, turn: -0.3 + 0.35 * q, hip: [0, 0.25 - 0.02 * q, -0.08 + 0.06 * q], handR: [-0.29, 0.33, 0.36], aim: [0.72, 0.22, 0.62], gripL: 1.0, face: [0.24 - 0.1 * q, 0.2, 0.12] }; }
      // in at the patch, and out at arm's length until the thread is tight
      case 'mend': { const f = (k * 3.6) % 1, p = f < 0.3 ? 1 - Math.sin((f / 0.3) * 1.571) : 0.5 - 0.5 * Math.cos(Math.min(1, (f - 0.3) / 0.5) * Math.PI); rub = p; return { ...HUNKERS, lean: 0.6 - 0.28 * p, turn: 0.16 - 0.6 * p, handL: [0.22 + 0.02 * p, 0.46 + 0.03 * p, 0.5], gripL: 1.2, handR: [-0.12 - 0.36 * p, 0.52 + 0.36 * p, 0.44 - 0.22 * p], aim: [0.9 - 0.4 * p, -0.15 - 0.15 * p, 0.42], hit: 1, face: [0.24 - 0.3 * p, 0.05 - 0.2 * p, 0.12], jaw: 0.04 + 0.16 * p }; }
      // chin on his fist and his mind on something else, until the rod twitches. Now and then he drops off
      case 'fish': {
        const nod = t % 11, drop = nod > 7 && nod < 9.6 ? Math.min(1, (nod - 7) / 2.2) ** 2 : 0, sw = Math.sin(t * 1.3) * 0.06, look = (Math.sin(t * 0.63) + Math.sin(t * 0.41) * 0.6) * 0.16, w = THREE.MathUtils.smoothstep(k, 0.84, 0.88), nib = w * Math.sin(t * 30) * 0.03; doze = drop * (1 - w);
        const o = mix({ ...SAT, lean: 0.6 + br * 0.015 + 0.1 * drop, face: [0.02 + 0.22 * drop, look, 0.12] }, BITE, w); o.aim = [o.aim[0], o.aim[1] + nib, o.aim[2]]; o.footL = [0.12, -0.28, 0.27 + sw]; o.footR = [-0.11, -0.28, 0.27 - sw]; return o;
      }
      // round and round the pot with the long end of the ladle, one hand on the rim; then a mouthful, and an opinion
      case 'stir': {
        const c = t % 9, a = t * 3.4, x = Math.cos(a), z = Math.sin(a), at: V = [-0.17 + 0.1 * x, 0.84 + 0.015 * z, 0.5 + 0.08 * z];
        const go = F({ ...STIR, lean: 0.4 + 0.05 * z, turn: 0.1 * x, roll: 0.03 * x, hip: [0.02 * x, 0.46 + 0.008 * z, -0.1 + 0.02 * z], handR: at, aim: [0.1 + 0.26 * x - at[0], 0.4 - at[1], 1.02 + 0.2 * z - at[2]], face: [0.1, 0.1 * x, 0.04 * z], sack: [-0.3 + 0.03 * z, 0, 0.04 * x] });
        return c < 6 ? go : play(c - 6, [[0, go], [0.45, LADLED], [0.85, { ...SUP, face: [0.05, -0.2, 0] }], [1.1, SUP], [1.55, SUP], [1.85, { ...SUP, handR: [-0.46, 0.66, 0.2], aim: [0.2, 0.9, 0.45], face: [-0.12, 0.25, 0.2], jaw: 0.35, ears: 0.14 }], [2.25, { ...SUP, handR: [-0.46, 0.66, 0.2], aim: [0.2, 0.9, 0.45], face: [-0.12, 0.25, -0.1], jaw: 0.2, ears: 0.08 }], [2.6, LADLED], [3, go]]);
      }
      case 'dig': return play(k, DIG);
      case 'hammer': return play(k, FORGE);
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
    const o: Stance = { ...REST, hip: [0.025 * sway, 0.47 + br * 0.006, -0.05], lean: 0.52 + br * 0.02, turn: eyes * 0.3, roll: sway * 0.04, footL: [0.18, 0, 0.07], handL: [0.37, 0.46 + br * 0.01, 0.2], gripL: 0.35 + 0.12 * Math.sin(t * 6), handR: [-0.38, 0.43 + br * 0.01, 0.12], face: [-0.06, eyes, eyes * 0.05], jaw: 0.03 + Math.max(0, br) * 0.03, ears: br * 0.01, sack: [-0.28 + br * 0.012, 0, -0.03 * sway] };
    return fright ? mix(o, FROZEN, fright * 0.8) : o;
  }
  let pull = 0, doze = 0, rub = 0, glad = 0;

  return (p: Pose) => {
    const { t, anim, k, walk } = p, dt = t - last, fresh = !(dt >= 0 && dt < 0.2); last = t;
    doze = 0; let o = own?.moves(p) ?? stance(p);
    // he plays to the gallery, less so while an arm is swinging past his ears
    if (p.look) o = { ...o, face: [o.face[0], THREE.MathUtils.clamp(o.face[1] * 0.5 + p.look * (ARMS_UP.has(anim) ? 0.4 : 1), -0.85, 0.85), o.face[2]] };
    if (fresh) off = null; else if ((anim !== was || (k < wasK - 0.3 && !['dig', 'hammer', 'fish', 'pump', 'mend', 'stir', 'forage', 'hunt'].includes(anim))) && prev) { off = mix(prev, o, 0); for (const n of KEYS) { const x = prev[n], y = o[n]; (off as unknown as Record<string, unknown>)[n] = typeof x === 'number' ? x - (y as number) : x.map((v, i) => v - (y as V)[i]); } from = t; }
    was = anim; wasK = k;
    if (off) { const a = (t - from) / 0.045, f = (1 + a) * Math.exp(-a); if (f < 0.01) off = null; else { const d = off, r = { ...o } as Record<string, unknown>; for (const n of KEYS) { const x = o[n], y = d[n]; r[n] = typeof x === 'number' ? x + (y as number) * f : x.map((v, i) => v + (y as V)[i] * f); } o = r as unknown as Stance; } }
    prev = o;
    if (p.ground) { const g = p.ground, on = (f: V): V => [f[0], f[1] + g(f[0], f[2]), f[2]]; o = { ...o, footL: on(o.footL), footR: on(o.footR) }; }
    const { lean, turn, roll } = o;
    root.position.set(0, o.lift * SIZE, o.on * SIZE); root.rotation.set(o.tip, 0, 0); hips.position.set(...o.hip);
    hips.rotation.set(lean * 0.4, turn * 0.25, roll * 0.3); waist.rotation.set(lean * 0.3, turn * 0.35, roll * 0.35); chest.rotation.set(lean * 0.3, turn * 0.4, roll * 0.35);
    // his face stays where it is put, however far the body has folded or turned under it
    const [fx, fy, fz] = o.face; neck.rotation.set(0.35 - lean * 0.25, fy * 0.35, 0); head.rotation.set(fx - lean * 0.75 - 0.35, fy * 0.65, fz, 'YXZ');
    // his eyes get where he is going before his head does, and he blinks
    const wink = t % 3.7, shut = Math.max(anim === 'down' || anim === 'hurt' ? 0.8 : doze, wink < 0.14 ? Math.sin((wink / 0.14) * Math.PI) : 0), side = THREE.MathUtils.clamp(fy * 0.6 + Math.sin(t * 0.9) * 0.18, -0.45, 0.45), wide = anim === 'startle' ? 0.8 : 0;
    for (const e of eyes) { e.look.rotation.set(0.05, side - 0.2 * e.s * 0.6, 0); e.look.scale.set(1, (1 - 0.88 * shut) * (1 + 0.25 * wide), 1); e.brow.position.y = 0.206 + wide * 0.02 - shut * 0.008; }
    // his smile deepens when he is up to something, or has just got away with it
    const glee = Math.max(LOUD.has(anim) ? THREE.MathUtils.smoothstep(o.jaw, 0.1, 0.32) : 0, anim === 'hurt' || anim === 'down' ? 0 : p.glee ?? 0); glad = fresh ? glee : glad + (glee - glad) * (1 - Math.exp(-dt * 24));
    b.grin.visible = glad > 0.3; b.mouth.visible = !b.grin.visible; b.grin.scale.y = 0.4 + 0.6 * glad; jaw.rotation.set(o.jaw * 0.12 + glad * 0.14, 0, 0); b.grin.rotation.x = jaw.rotation.x;
    b.swing.rotation.set(...o.sack); const moving = anim === 'walk' || anim === 'scuttle'; b.lamp.rotation.set(0, 0, 0);
    settle(t); kit?.odd?.dangle(t, walk, moving);
    legs(o);
    if (kit) show(kit, anim, k);
    root.updateMatrixWorld(true);
    if (o.hold > 0.01) { b.haul.getWorldPosition(v0); root.worldToLocal(v0); const h = o.hold, to: V = [o.handL[0] + (v0.x + 0.02 - o.handL[0]) * h, o.handL[1] + (v0.y - 0.02 - o.handL[1]) * h, o.handL[2] + (v0.z - 0.04 - o.handL[2]) * h]; arm(L, to, o.gripL, [1, -0.25 - 0.65 * h, -0.9 + 0.6 * h]); if (h > 0.5) lie(root, L.hand, -1.5, -0.9); } else arm(L, o.handL, o.gripL);
    arm(R, o.handR, o.gripR, elbowR(anim, o.handR));
    if (kit && anim === 'pump') pumping(kit); else point(o.aim, o.cock, o.hit);
    if (kit) { kit.pick.position.z = kit.ladle.position.z = -o.slide; square(kit); if (o.hit > 0.01) meet(kit, anim, o); kit.blade.rotation.z = 0; if (kit.stone.visible) hone(kit); }
    if (o.two > 0.01 || o.chin > 0.01) {
      root.updateMatrixWorld(true); const onto = o.two >= o.chin, h = onto ? o.two : o.chin;
      if (onto) slots.gripR.localToWorld(v3.set(0, 0, o.haft)); else jaw.localToWorld(v3.set(0.05, -0.12, 0.16));
      root.worldToLocal(v3); const to: V = [o.handL[0], o.handL[1], o.handL[2]], up = THREE.MathUtils.smoothstep(to[1], 0.6, 0.9), elbow: V = onto ? [1 - 0.5 * up, -0.5 - 0.5 * up, -0.3 + 1.3 * up] : [0.7, -1, 0.5];
      palm(L, slots.gripL, to, o.gripL, elbow);
      arm(L, [o.handL[0] + (to[0] - o.handL[0]) * h, o.handL[1] + (to[1] - o.handL[1]) * h, o.handL[2] + (to[2] - o.handL[2]) * h], o.gripL, elbow);
    }
    lie(root, b.lamp, 0.12 * Math.sin(walk * 2 - 1.6) * (moving ? 1 : 0), 0, 0.05 * Math.sin(t * 1.7) + (moving ? 0.16 * Math.sin(walk - 1.4) : 0));
    // cloth hangs down whatever the hips are doing, and rides up over the thighs in front
    for (const f of b.flaps) { const q = Math.atan2(f.position.x / 0.14, f.position.z / 0.108); lie(root, f, -0.12 - 0.4 * Math.max(0, Math.cos(q)) * (Math.abs(q) > 0.3 ? 1 : 0.3) - (anim === 'fish' || anim === 'hook' ? 0.9 * Math.max(0, Math.cos(q)) : 0), q); }
    // and whatever he holds up is held upright, a bell swinging with his arm
    { const up = kit?.odd?.out; if (up) lie(root, up, anim === 'chime' ? 0.3 + (o.handL[0] - 0.34) * 6 : 0, 0, anim === 'chime' ? (0.34 - o.handL[0]) * 4 - 0.3 : 0); }
    if (kit) { steady(kit, anim); if (kit.longbow.bow.visible) bend(kit.longbow, b, o); }
    earL.rotation.set(0.1, 0.5, 0.16 + o.ears); earR.rotation.set(0.1, -0.5, -0.16 - o.ears); dodge?.(root);
  };

  /** Each tool is out of the sack only while it is wanted. */
  function show(g: Kit, anim: string, k: number) {
    g.odd?.show(anim, k); g.lid.visible = anim === 'guard'; g.flask.visible = (anim === 'lob' && k < 0.42) || (anim === 'swig' && k < 0.8); g.jaws.visible = anim === 'lobTrap' && k < 0.6; g.pot.visible = anim === 'lobJar' && k < 0.42; g.bonce.visible = anim === 'hurl' && k < 0.4;
    g.needle.visible = g.scrap.visible = g.thread.visible = anim === 'mend'; g.stone.visible = anim === 'hone'; g.bellows.visible = anim === 'pump'; g.rod.visible = anim === 'fish' || anim === 'hook'; g.pick.visible = anim === 'dig'; g.ladle.visible = anim === 'stir'; g.hammer.visible = g.tongs.visible = anim === 'hammer';
    const bow = anim === 'hunt' || anim === 'loose'; g.longbow.bow.visible = bow; for (const j of g.longbow.string) j.visible = bow; g.longbow.arrow.visible = anim === 'hunt';
    g.lamp.visible = anim === 'cast'; g.hung.visible = !g.lamp.visible; g.blade.visible = !(g.needle.visible || g.bellows.visible || g.rod.visible || g.pick.visible || g.hammer.visible || g.ladle.visible || bow || anim === 'forage' || anim === 'pluck' || anim === 'haul' || anim === 'dust' || anim === 'bow');
  }
  /** Held level in front of him and worked with both hands, so that it points at what it is blowing on. */
  /** Moves the wrist to wherever it must be for the palm to be on `v3`, in his root's space. */
  function palm(a: Side, grip: Joint, to: V, curl: number, elbow: V) {
    for (let i = 0; i < 4; i++) { arm(a, to, curl, elbow); a.hand.updateWorldMatrix(true, false); grip.getWorldPosition(v0); root.worldToLocal(v0); to[0] += v3.x - v0.x; to[1] += v3.y - v0.y; to[2] += v3.z - v0.z; }
  }
  /** A swinging elbow points forward while the tool is over his shoulder and comes round behind it as it falls, so arm and tool go over together and the wrist has nothing to do. */
  function elbowR(anim: string, to: V): V | undefined { if (anim !== 'hammer' && anim !== 'dig') return; const up = THREE.MathUtils.smoothstep(to[1], 0.72, 1.08); return [-1 + 0.3 * up, 0.05 - 0.1 * up, -0.5 + 1.5 * up]; }
  /** Brings the tool down exactly on the work, wherever the body has got to. */
  function meet(g: Kit, anim: string, o: Stance) {
    const tool = anim === 'dig' ? g.pick : anim === 'hammer' ? g.hammer : anim === 'mend' ? g.needle : null; if (!tool) return;
    const at = [...o.handR] as V, on = TOUCH[anim];
    root.updateMatrixWorld(true);
    if (on) v3.set(...on); else { g.scrap.getWorldPosition(v3); root.worldToLocal(v3); v3.x -= 0.4 * rub; v3.y += 0.26 * rub; v3.z -= 0.04 * rub; }
    for (let i = 0; i < 8; i++) {
      square(g); tool.updateWorldMatrix(true, false);
      if (tool === g.pick) v0.set(0, -0.43, 0.7); else if (tool === g.hammer) v0.set(0, -0.17, 0.5); else v0.set(0, 0, 0.36);
      tool.localToWorld(v0); root.worldToLocal(v0); const ease = o.hit * (i ? 0.75 : 1);
      at[0] += (v3.x - v0.x) * ease; at[1] += (v3.y - v0.y) * ease; at[2] += (v3.z - v0.z) * ease;
      arm(R, at, o.gripR, elbowR(anim, o.handR)); point(o.aim, o.cock, o.hit); if (o.hit < 1) break;
    }
  }
  /** Rolls a tool in his fist until its underside faces `want`, as near as the way it points allows. */
  function roll(j: Joint, x: number, y: number, z: number) {
    j.rotation.z = 0; j.updateWorldMatrix(true, false); j.getWorldQuaternion(q0); root.getWorldQuaternion(q1); q0.premultiply(q1.invert());
    v1.set(0, 0, 1).applyQuaternion(q0); v2.set(x, y, z); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); v4.set(0, -1, 0).applyQuaternion(q0);
    j.rotation.z = Math.atan2(v0.crossVectors(v4, v2).dot(v1), v4.dot(v2)); j.updateMatrixWorld(true);
  }
  /** The point of the pick goes first, and the flat of the hammer. */
  function square(g: Kit) { if (g.pick.visible) roll(g.pick, 0, -0.3, 1); if (g.hammer.visible) roll(g.hammer, 0, -1, 0.6); }
  /** Turns the weapon edge up and lays the stone flat on it. The hand goes to the stone. */
  function hone(g: Kit) {
    root.updateMatrixWorld(true); const E = g.edge, blade = g.blade, [from, to] = g.whet;
    roll(blade, 0.35, 1, -0.1);
    // flat on the two highest places near it
    const n = from + (to - from) * rub, y = Math.min(...Array.from({ length: 9 }, (_, i) => E[Math.min(EDGE - 1, Math.max(0, Math.round(n) - 4 + i))]));
    v3.set(0, y - STONE, n * 0.02); blade.localToWorld(v3); root.worldToLocal(v3); g.stone.position.copy(v3);
    blade.getWorldQuaternion(q0); root.getWorldQuaternion(q1); g.stone.quaternion.copy(q1.invert()).multiply(q0).multiply(q2.setFromAxisAngle(v0.set(0, 1, 0), 1.45));
    v0.set(0, y - STONE * 2 - 0.02, n * 0.02); blade.localToWorld(v0); root.worldToLocal(v0); v3.copy(v0); palm(L, slots.gripL, [v3.x, v3.y, v3.z], 1.0, [1, -0.1, 0.1]);
  }
  function pumping(g: Kit) {
    const p = pull; g.bellows.position.set(0, 0.6 + 0.02 * p, 0.86 - 0.2 * p); g.bellows.rotation.set(0, 0, 1.2); g.puff.scale.y = 0.5 + 1.5 * p; g.boards.forEach((q, i) => { q.rotation.x = (i ? -1 : 1) * (0.05 + 0.4 * p); });
    root.updateMatrixWorld(true);
    for (const [i, a, grip] of [[0, L, slots.gripL], [1, R, slots.gripR]] as const) { v3.set(0, 0, -0.53); g.boards[i].localToWorld(v3); root.worldToLocal(v3); palm(a, grip, [v3.x, v3.y, v3.z], 1.2, [i ? -1 : 1, -0.5, -0.2]); }
  }
  function steady(g: Kit, anim: string) {
    for (const j of [g.flask, g.pot, g.bonce, g.lamp]) if (j.visible) lie(root, j, 0, 0);
    if (g.jaws.visible) lie(root, g.jaws, 0.9, 0.5);
    if (g.lid.visible) lie(root, g.lid, -0.12, 0.12);
    if (g.tongs.visible) { root.updateMatrixWorld(true); v0.set(-0.06, 0.55, 0.84); root.localToWorld(v0); g.tongs.parent!.worldToLocal(v0).sub(g.tongs.position); g.tongs.quaternion.setFromUnitVectors(FWD, v0.normalize()); }
    if (g.scrap.visible) lie(root, g.scrap, -0.7, -0.25);
    if (anim === 'mend') { root.updateMatrixWorld(true); const on = g.thread.parent!, to = g.thread.position; on.worldToLocal(g.scrap.getWorldPosition(to)); on.worldToLocal(g.needle.getWorldPosition(v0)); g.thread.scale.z = Math.max(0.05, v0.distanceTo(to)); g.thread.quaternion.setFromUnitVectors(FWD, v0.sub(to).normalize()); }
  }
}
