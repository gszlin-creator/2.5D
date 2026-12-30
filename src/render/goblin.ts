import * as THREE from 'three';
import { Clay, stuff } from './clay';
import { hide } from './hide';
import { leaf } from './merchant';
import { Joint, mat, type Model, type Pose } from './rig';

/* The Merchant, second make. One skin over a full skeleton, and nothing he owns is part of him: whatever he wears or
   carries hangs from a named place in `slots`, so it can be swapped without touching a pose. Faces +z. */

type V = [number, number, number];
/** Drawn small, then brought up to belly-button height. */
const SIZE = 1.14;
/** Lengths of thigh, shin, upper arm and forearm. */
const TH = 0.25, SH = 0.255, UA = 0.24, FA = 0.24, SOLE = 0.085, PALM = 1.1;

export type Slot = 'gripL' | 'gripR' | 'hip' | 'back' | 'bag' | 'crown' | 'face' | 'beltL' | 'beltR' | 'beltF' | 'shoulderL' | 'shoulderR' | 'wristL' | 'wristR' | 'footL' | 'footR';

/** The bones, standing with arms held off the body, which is how he is sculpted. */
export function skeleton() {
  const root = new Joint(), hips = root.joint([0, TH + SH + SOLE, 0]), waist = hips.joint([0, 0.09, 0]), chest = waist.joint([0, 0.15, 0]);
  const neck = chest.joint([0, 0.2, 0.02], [0.35, 0, 0]), head = neck.joint([0, 0.12, 0.02], [-0.35, 0, 0]), jaw = head.joint([0, 0.02, 0.04]);
  const side = (s: number) => {
    const collar = chest.joint([0.04 * s, 0.15, 0]), up = collar.joint([0.215 * s, -0.01, 0], [0, 0, 0.8 * s]), fore = up.joint([0, -UA, 0]), hand = fore.joint([0, -FA, 0], [0, -PALM * s, 0]), fingers = hand.joint([0, -0.085, 0.01]), tips = fingers.joint([0, -0.065, 0.018]), thumb = hand.joint([0.045 * s, -0.03, 0.02]);
    const thigh = hips.joint([0.1 * s, -0.005, 0], [0, 0, 0.12 * s]), shin = thigh.joint([0, -TH, 0]), foot = shin.joint([0, -SH, 0], [0, 0, -0.12 * s]), toes = foot.joint([0, -0.045, 0.13]);
    return { s, collar, up, fore, hand, fingers, tips, thumb, thigh, shin, foot, toes };
  };
  const L = side(1), R = side(-1), ear = (s: number) => head.joint([0.165 * s, 0.17, -0.03], [0.1, 0.5 * s, 0.16 * s]), earL = ear(1), earR = ear(-1); earL.name = earR.name = 'ear';
  const slots: Record<Slot, Joint> = {
    gripL: L.hand.joint([0, -0.1, 0.045], [0, Math.PI / 2, 0]), gripR: R.hand.joint([0, -0.1, 0.045], [0, -Math.PI / 2, 0]), hip: hips.joint([-0.18, 0, -0.02]), back: chest.joint([0, 0.08, -0.17]), bag: chest.joint([0, 0.1, -0.15]), crown: head.joint([0, 0.36, 0]), face: head.joint([0, 0.14, 0.24]),
    beltL: hips.joint([0.17, 0.02, 0.05]), beltR: hips.joint([-0.17, 0.02, 0.05]), beltF: hips.joint([0, 0.02, 0.15]), shoulderL: L.collar.joint([0.17, 0.06, 0]), shoulderR: R.collar.joint([-0.17, 0.06, 0]), wristL: L.fore.joint([0, -0.16, 0]), wristR: R.fore.joint([0, -0.16, 0]), footL: L.foot.joint([0, 0, 0]), footR: R.foot.joint([0, 0, 0]),
  };
  // where he takes hold of the bag, and the bag's own swing
  const swing = slots.bag.joint([0, 0, 0]), haul = swing.joint([0.36, 0.07, 0.1]), lamp = swing.joint([-0.3, 0.34, -0.1]);
  // hands and feet too big for him, for lifting other people's property and leaving with it
  for (const a of [L, R]) { a.hand.scale.setScalar(1.24); a.foot.scale.setScalar(1.14); }
  return { root, hips, waist, chest, neck, head, jaw, L, R, earL, earR, slots, swing, haul, lamp, flaps: [] as Joint[] };
}
export type Bones = ReturnType<typeof skeleton>;
type Side = Bones['L'];

/** Big quiet shapes; the small ones are kept for the face, the hands and the feet. */
function flesh(b: Bones) {
  const skin = stuff('74804e', 'hide', { under: '8a9462', amp: 0.16 }), knob = stuff('5f5a38', 'hide', { amp: 0.4 }), paw = stuff('6e4230', 'hide', { amp: 0.5 }), nail = stuff('2c1c18', 'horn', { amp: 0.4 }), snout = stuff('3d5a3c', 'hide', { amp: 0.4 }), gum = stuff('2e1412', 'hide', { amp: 0.2 });
  const clay = new Clay(b.root, 0.02, 0.006), { hips, waist, chest, neck, head, jaw } = b;
  // drum-tight at the waist, opening into a wide flat back
  clay.body(hips, skin, [[0, -0.07, -0.01, 0.12, 0.1], [0, 0.0, -0.005, 0.145, 0.108], [0, 0.08, 0, 0.128, 0.094]], { k: 0.06 });
  clay.body(waist, skin, [[0, -0.05, 0, 0.126, 0.092], [0, 0.05, 0.002, 0.132, 0.096], [0, 0.13, 0, 0.158, 0.112]], { k: 0.06 });
  clay.body(chest, skin, [[0, -0.05, 0, 0.158, 0.112], [0, 0.05, -0.008, 0.216, 0.132], [0, 0.13, -0.014, 0.21, 0.12], [0, 0.19, -0.01, 0.1, 0.08]], { k: 0.06 });
  for (const s of [1, -1]) {
    clay.lump(chest, skin, [0.092 * s, 0.088, 0.098], [0.1, 0.064, 0.046], { k: 0.026, turn: [-0.15, 0.25 * s, 0.15 * s] }).lump(chest, skin, [0.16 * s, 0.035, -0.045], [0.07, 0.13, 0.085], { k: 0.05, turn: [0, 0, -0.3 * s] });
    clay.run(chest, skin, [[0.02 * s, 0.17, 0.075, 0.018], [0.1 * s, 0.185, 0.05, 0.022], [0.19 * s, 0.165, 0.0, 0.03]], { k: 0.03 });
  }
  for (const s of [1, -1]) for (const [y, w] of [[0.095, 0.05], [0.03, 0.047], [-0.035, 0.042]]) clay.lump(waist, skin, [0.05 * s, y, 0.088], [w, 0.031, 0.034], { k: 0.012 });
  clay.run(waist, knob, [[0, 0.13, 0.13, 0.006], [0, 0.0, 0.112, 0.007], [0, -0.06, 0.112, 0.005]], { cut: true, k: 0.025 });
  clay.run(neck, skin, [[0, -0.09, -0.03, 0.1], [0, 0.0, 0, 0.082], [0, 0.12, 0.03, 0.09]], { k: 0.06 });
  // a big sloping slab of forehead, widest at the temples, over a wedge of a face and a small chin
  clay.body(head, skin, [[0, 0.2, -0.17, 0.1, 0.1], [0, 0.205, -0.11, 0.158, 0.138], [0, 0.212, 0.0, 0.196, 0.15], [0, 0.212, 0.1, 0.188, 0.128], [0, 0.206, 0.17, 0.138, 0.085]], { k: 0.05 });
  clay.body(head, skin, [[0, 0.09, -0.06, 0.125, 0.1], [0, 0.09, 0.06, 0.168, 0.1], [0, 0.085, 0.155, 0.126, 0.078]], { k: 0.07 });
  for (const s of [1, -1]) {
    const up = s > 0 ? 0.018 : 0;
    clay.lump(head, skin, [0.11 * s, 0.085, 0.135], [0.058, 0.045, 0.055], { k: 0.05 });
    clay.lump(head, skin, [0.082 * s, 0.142, 0.222], [0.055, 0.038, 0.038], { cut: true, k: 0.025, turn: [0, 0.35 * s, 0.22 * s] });
    head.ball([0.08 * s, 0.142, 0.17], [0.044, 0.04, 0.036], mat('ffc848', 5)).ball([0.074 * s, 0.14, 0.203], [0.012, 0.024, 0.008], mat('0a080a'));
    // a lid at half mast, and a brow that is always quoting a price
    clay.run(head, skin, [[0.026 * s, 0.16, 0.214, 0.015], [0.08 * s, 0.188 + up, 0.206, 0.021], [0.148 * s, 0.206 + up, 0.142, 0.012]], { k: 0.018 });
  }
  clay.run(head, snout, [[0, 0.158, 0.205, 0.018], [0, 0.12, 0.242, 0.027], [0, 0.085, 0.284, 0.03], [0, 0.066, 0.302, 0.013]], { k: 0.02 });
  for (const s of [1, -1]) clay.run(head, snout, [[0.012 * s, 0.092, 0.262, 0.022], [0.046 * s, 0.074, 0.232, 0.019], [0.066 * s, 0.07, 0.205, 0.008]], { k: 0.014 });
  clay.body(jaw, skin, [[0, 0.03, 0.0, 0.128, 0.06], [0, 0.008, 0.09, 0.116, 0.056], [0, -0.012, 0.168, 0.07, 0.042]], { k: 0.05 }).lump(jaw, skin, [0, -0.04, 0.18], [0.04, 0.03, 0.03], { k: 0.028 });
  // pleased with himself, up one cheek
  clay.run(head, gum, [[-0.135, 0.05, 0.2, 0.02], [-0.08, 0.024, 0.236, 0.021], [0, 0.014, 0.256, 0.022], [0.08, 0.03, 0.24, 0.022], [0.15, 0.072, 0.196, 0.022]], { cut: true, k: 0.016 });
  jaw.bar([0.062, -0.006, 0.186], [0.064, 0.024, 0.194], 0.01, 0.003, mat('c8b890', 2));
  for (const s of [1, -1]) { const e = s > 0 ? b.earL : b.earR; e.scale.setScalar(0.88); e.put(leaf(s, -1, 1, 1, 0.05, 0), mat('74804e')).put(leaf(s, -0.72, 0.62, 0.86, 0.004, 0.011), mat('9c4632')); clay.lump(head, skin, [0.17 * s, 0.17, -0.02], [0.05, 0.062, 0.05], { k: 0.04 }); }
  for (const a of [b.L, b.R]) {
    const s = a.s;
    clay.lump(a.collar, skin, [0.216 * s, -0.004, -0.002], [0.088, 0.09, 0.09], { k: 0.026 }).run(a.collar, skin, [[0, 0.02, -0.03, 0.05], [0.15 * s, 0.01, -0.01, 0.055]], { k: 0.05 });
    clay.run(a.up, skin, [[0, 0, 0, 0.074], [0, -UA * 0.28, 0.004, 0.07], [0, -UA * 0.56, 0.008, 0.062], [0, -UA, 0, 0.044]], { k: 0.04 }).lump(a.up, skin, [0, -UA * 0.47, 0.026], [0.054, 0.07, 0.054], { k: 0.014 });
    clay.lump(a.fore, knob, [0, 0.004, -0.018], [0.04, 0.042, 0.038], { k: 0.03 }).run(a.fore, skin, [[0, 0, 0, 0.04], [0, -FA * 0.26, 0.003, 0.07], [0, -FA * 0.66, 0.002, 0.05], [0, -FA, 0, 0.038]], { k: 0.035 });
    // hands made for other people's property
    clay.body(a.hand, paw, [[0, 0.02, 0, 0.035, 0.032], [0, -0.04, 0.002, 0.056, 0.034], [0, -0.09, 0.006, 0.062, 0.03]], { k: 0.03, bend: 0.03 });
    for (const [i, x] of [-0.045, 0, 0.045].entries()) { const l = [0.125, 0.145, 0.12][i]; clay.run(a.fingers, paw, [[x, 0.01, 0, 0.024], [x * 1.25, -0.065, 0.018, 0.022]], { k: 0.012, bend: 0.016 }).run(a.tips, paw, [[x * 1.25, 0, 0, 0.022], [x * 1.3, 0.065 - l, -0.008, 0.018]], { k: 0.012, bend: 0.016 }).run(a.tips, nail, [[x * 1.3, 0.065 - l, -0.008, 0.015], [x * 1.35, 0.03 - l, -0.002, 0.011], [x * 1.35, -0.005 - l, 0.016, 0.005]], { k: 0.008, bend: 0.016 }); }
    clay.run(a.thumb, paw, [[0, 0, 0, 0.027], [0.035 * s, -0.045, 0.02, 0.023], [0.04 * s, -0.085, 0.04, 0.017]], { k: 0.02, bend: 0.016 }).run(a.thumb, nail, [[0.04 * s, -0.085, 0.04, 0.014], [0.036 * s, -0.13, 0.06, 0.005]], { k: 0.008, bend: 0.016 });
    // thighs that can jump, long bare shins, and feet you could hear coming if he let you
    clay.run(a.thigh, skin, [[0, 0.02, -0.01, 0.098], [0.014 * s, -TH * 0.35, 0.008, 0.104], [0.004 * s, -TH * 0.72, 0.012, 0.078], [0, -TH, 0, 0.056]], { k: 0.05 });
    clay.lump(a.shin, knob, [0, 0.004, 0.022], [0.046, 0.052, 0.042], { k: 0.03 }).run(a.shin, skin, [[0, 0, 0, 0.05], [0.004 * s, -SH * 0.28, -0.024, 0.068], [0, -SH * 0.65, -0.008, 0.038], [0, -SH, 0, 0.034]], { k: 0.035 });
    clay.run(a.foot, paw, [[0, 0.0, -0.045, 0.04], [0, -0.012, 0.03, 0.05], [0, -0.034, 0.12, 0.042]], { k: 0.03, flat: [[1, 0, 0], 1.3] });
    for (const x of [-0.055, 0, 0.055]) clay.run(a.toes, paw, [[x * 0.7, 0.012, -0.02, 0.03], [x * 1.15, 0.008, 0.05, 0.028], [x * 1.4, -0.006, 0.105, 0.022]], { k: 0.014 }).run(a.toes, nail, [[x * 1.4, -0.004, 0.105, 0.018], [x * 1.5, -0.004, 0.145, 0.013], [x * 1.55, -0.02, 0.18, 0.005]], { k: 0.008 });
  }
}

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

export function pose(b: Bones, p: Pose) {
  const { root, hips, waist, chest, neck, head, jaw, L, R, earL, earR } = b, { t, anim, walk } = p, br = Math.sin(t * 1.9);
  const lift = (v: V, y: number): V => [v[0], v[1] + y, v[2]];
  const legs = (l: V, r: V, pl = 0, pr = 0, out = 0.3) => { for (const [a, f, pitch] of [[L, l, pl], [R, r, pr]] as const) { reach(root, a.thigh, a.shin, TH, SH, lift(f, SOLE + Math.max(0, pitch) * 0.1), [out * a.s, 0, 1], 1); lie(root, a.foot, pitch, out * 0.8 * a.s); a.toes.rotation.set(-Math.max(0, pitch) * 0.8, 0, 0); } };
  const arm = (a: Side, to: V, elbow: V, grip: number) => { reach(root, a.up, a.fore, UA, FA, to, elbow, -1); a.hand.rotation.set(0.1, -PALM * a.s, 0); a.fingers.rotation.set(-grip * 0.75, 0, 0); a.tips.rotation.set(-grip * 1.25, 0, 0); a.thumb.rotation.set(-grip * 0.5, 0, -grip * 0.5 * a.s); };
  const spine = (x: number, y = 0, z = 0) => { hips.rotation.set(x * 0.4, y * 0.25, z * 0.3); waist.rotation.set(x * 0.3, y * 0.35, z * 0.35); chest.rotation.set(x * 0.3, y * 0.4, z * 0.35); };
  /** Holds his face at `x` below level, however far the body has folded. */
  const face = (lean: number, x: number, y: number, z = 0) => { neck.rotation.set(0.35 - lean * 0.25, y * 0.35, 0); head.rotation.set(x - lean * 0.75 - 0.35, y * 0.65, z, 'YXZ'); };
  let flick = br * 0.01; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0);
  for (const a of [L, R]) a.collar.rotation.set(0, 0, 0);
  const moving = anim === 'walk' || anim === 'hop' || anim === 'scuttle', at3 = new THREE.Vector3();
  /** One hand up over the shoulder, holding the neck of the bag. */
  const hold = () => { root.updateWorldMatrix(true, true); b.haul.getWorldPosition(at3); root.worldToLocal(at3); arm(L, [at3.x + 0.02, at3.y - 0.02, at3.z - 0.04], [1, -0.9, -0.3], 1.7); lie(root, L.hand, -1.5, -0.9); };
  // moving, he carries the blade back along his forearm
  b.slots.gripR.rotation.set(moving ? -0.25 : 0, moving ? Math.PI / 2 + 0.35 : -Math.PI / 2, 0, 'YXZ');
  const u = walk / (Math.PI * 2), c = Math.cos(walk), s = Math.sin(walk);
  if (anim === 'walk') {
    // the bolt: short legs going like mad under a sack that is trying to overtake him
    const on = 0.4, f1 = stride(u, on, 0.19, 0.17), f2 = stride(u + 0.5, on, 0.19, 0.17), air = Math.cos((u * 2 - on) * Math.PI * 2), lean = 0.66 + 0.05 * air;
    hips.position.set(0.025 * s, 0.475 - 0.035 * air, -0.06); spine(lean, 0.22 * c, 0.1 * s); legs([0.13, f1[1], f1[0] - 0.02], [-0.13, f2[1], f2[0] - 0.02], f1[2] * 0.95, f2[2] * 0.95, 0.3);
    b.swing.rotation.set(-0.3 + 0.13 * Math.cos((u * 2 - on) * Math.PI * 2 - 1.3), 0, 0.1 * Math.sin(walk - 0.8));
    hold(); arm(R, [-0.4, 0.47 - 0.04 * c, 0.02 + 0.13 * c], [-0.8, 0.4, -1], 1.6);
    face(lean, 0.02, -0.12 * c, -0.05 * s); jaw.rotation.set(0.1 + 0.05 * air, 0, 0); flick = 0.02 + 0.05 * air;
  } else if (anim === 'hop') {
    // the skip: both feet nearly together, one always first, and the sack comes down after he does
    const on = 0.36, f1 = stride(u, on, 0.22, 0.17), f2 = stride(u - 0.13, on, 0.22, 0.17), air = Math.cos((u - 0.25) * Math.PI * 2), lean = 0.68 + 0.12 * Math.sin((u - 0.1) * Math.PI * 2);
    hips.position.set(0, 0.47 - 0.085 * air, -0.08); spine(lean, 0.16, 0.03 * s); legs([0.14, f1[1], f1[0] - 0.03], [-0.14, f2[1], f2[0] - 0.03], f1[2] * 0.95, f2[2] * 0.95, 0.35);
    b.swing.rotation.set(-0.3 + 0.24 * Math.cos((u - 0.25) * Math.PI * 2 - 1.4), 0, 0.05 * s);
    arm(L, [0.42, 0.58 - 0.09 * air, 0.17 - 0.14 * air], [0.8, 0.1, -1], 0.35); arm(R, [-0.42, 0.52 - 0.07 * air, 0.05 - 0.12 * air], [-0.8, 0.3, -1], 1.6);
    face(lean, 0.02, -0.12, 0.05 * s); jaw.rotation.set(0.12 - 0.06 * air, 0, 0); flick = 0.01 + 0.06 * air;
  } else if (anim === 'scuttle') {
    const f1 = stride(u, 0.55, 0.15, 0.085), f2 = stride(u + 0.5, 0.55, 0.15, 0.085), lean = 0.76;
    hips.position.set(0.02 * s, 0.405 + 0.014 * Math.cos(walk * 2), -0.08); spine(lean, 0.18 * c, 0.05 * s); legs([0.14, f1[1], f1[0]], [-0.14, f2[1], f2[0]], f1[2] * 0.8, f2[2] * 0.8, 0.45);
    b.swing.rotation.set(-0.32 + 0.03 * Math.cos(walk * 2 - 1), 0, 0.05 * Math.sin(walk - 0.7));
    arm(L, [0.24, 0.6 + 0.02 * c, 0.4 + 0.03 * c], [1, 0, -0.5], 0.5); arm(R, [-0.41, 0.42 - 0.02 * c, 0.02 - 0.05 * c], [-0.7, 0.4, -1], 1.6);
    face(lean, 0.04, -0.1 * c + 0.3 * Math.sin(t * 2.3)); jaw.rotation.set(0.02, 0, 0); flick = -0.08;
  } else {
    // where he is looking: a place, held, then all at once another. The body comes round after the head has made up its mind
    const at = (n: number) => { const r = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return r - Math.floor(r); }, n = Math.floor(t / 1.1), eyes = (at(at(n) < 0.42 ? n - 1 : n) * 2 - 1) * 0.8, sway = Math.sin(t * 0.85), lean = 0.52 + br * 0.02;
    hips.position.set(0.025 * sway, 0.47 + br * 0.006, -0.05); spine(lean, eyes * 0.3, sway * 0.04); legs([0.18, 0, 0.07], [-0.17, 0, -0.07], 0, 0, 0.5);
    b.swing.rotation.set(-0.28 + br * 0.012, 0, -0.03 * sway);
    arm(L, [0.37, 0.46 + br * 0.01, 0.2], [0.9, 0, -1], 0.35 + 0.12 * Math.sin(t * 6)); arm(R, [-0.38, 0.43 + br * 0.01, 0.12], [-0.9, 0, -1], 1.4);
    face(lean, 0.06, eyes, eyes * 0.05); jaw.rotation.set(0.03 + Math.max(0, br) * 0.03, 0, 0);
  }
  lie(root, b.lamp, 0.12 * Math.sin(walk * 2 - 1.6) * (moving ? 1 : 0), 0, 0.05 * Math.sin(t * 1.7) + (moving ? 0.16 * Math.sin(walk - 1.4) : 0));
  // cloth hangs down whatever the hips are doing, and rides up over the thighs in front
  for (const f of b.flaps) { const q = Math.atan2(f.position.x / 0.14, f.position.z / 0.108); lie(root, f, -0.12 - 0.4 * Math.max(0, Math.cos(q)) * (Math.abs(q) > 0.3 ? 1 : 0.3), q); }
  earL.rotation.set(0.1, 0.5, 0.16 + flick); earR.rotation.set(0.1, -0.5, -0.16 - flick);
}

/** What he sets out with: a rag, more sack than goblin, a lamp and a cleaver. Every piece is hung from a slot, none is part of him. */
export function outfit(b: Bones) {
  const { slots, hips } = b, cloth = mat('4e3a34', 3), rag = mat('847a60', 3), wood = mat('4c3626', 3), rust = mat('8c8a86', 4), strap = mat('54402e', 1);
  const belt = hips.joint([0, 0.03, 0]); belt.bar([0, -0.02, 0], [0, 0.03, 0], 0.156, 0.15, strap, 0.78, 12);
  for (let i = 0; i < 11; i++) { const q = (i / 11) * 6.283, x = Math.sin(q), z = Math.cos(q), l = (z > 0.8 ? 0.3 : Math.abs(x) > 0.7 ? 0.1 : 0.17) + 0.03 * ((i * 7) % 3); const j = belt.joint([x * 0.14, 0, z * 0.108], [0, q, 0]); j.name = 'flap'; b.flaps.push(j); j.plate([[-0.052, 0.02], [0.052, 0.02], [0.06, -l * 0.75], [0.015, -l], [-0.03, -l * 0.86], [-0.06, -l * 0.8]], 0.014, i % 3 ? cloth : rag, [0, 0, 0.012], [-0.16, 0, 0]); }
  // the sack is a skin of its own, so another can be hung in its place
  const sack = new Joint(), clay = new Clay(sack, 0.034, 0.03), jute = stuff('74604a', 'wet', { under: '4a3a2c', amp: 0.7 }), light = stuff('947a54', 'hide', { amp: 0.4 }), cord = mat('847a60', 3), iron = mat('5a5c5e', 4), glow = mat('ffb048', 5);
  clay.lump(sack, jute, [0, -0.08, -0.33], [0.36, 0.36, 0.31], { k: 0.08 }).lump(sack, jute, [0.05, -0.24, -0.36], [0.37, 0.27, 0.31], { k: 0.1 });
  // what is in it is nobody's business, but some of it has corners
  clay.lump(sack, jute, [-0.22, 0.07, -0.38], [0.17, 0.16, 0.18], { k: 0.07, turn: [0.3, 0.4, 0.6] }).lump(sack, jute, [0.24, 0.02, -0.48], [0.16, 0.13, 0.17], { k: 0.06, turn: [0.2, 0, -0.5] }).lump(sack, jute, [-0.16, -0.28, -0.53], [0.16, 0.17, 0.14], { k: 0.06 });
  clay.run(sack, jute, [[0.06, 0.12, -0.26, 0.24], [0.22, 0.14, -0.14, 0.12], [0.305, 0.13, -0.01, 0.06], [0.345, 0.095, 0.08, 0.05], [0.365, 0.02, 0.14, 0.078], [0.375, -0.05, 0.165, 0.092]], { k: 0.06 }).run(sack, light, [[0.377, -0.085, 0.172, 0.062], [0.372, -0.04, 0.16, 0.045]], { cut: true, k: 0.02 });
  for (const q of [-1.1, -0.35, 0.45, 1.2]) clay.run(sack, jute, [[0.2 + 0.04 * Math.sin(q), 0.22, -0.14 - 0.08 * Math.cos(q), 0.012], [0.08 + 0.2 * Math.sin(q), 0.22, -0.3 - 0.2 * Math.cos(q), 0.022], [0.03 + 0.36 * Math.sin(q), -0.05, -0.34 - 0.3 * Math.cos(q), 0.01]], { cut: true, k: 0.04 });
  clay.build(hide); sack.ball([0.32, 0.122, 0.02], [0.068, 0.07, 0.03], cord).box([-0.2, -0.1, -0.645], [0.19, 0.17, 0.03], mat('505a56', 3), [0.1, 0.5, 0.12]).box([0.25, -0.26, -0.6], [0.17, 0.2, 0.03], mat('642e26', 3), [0.15, -0.6, -0.1]);
  sack.bar([-0.1, 0.2, -0.3], [-0.4, 0.3, -0.24], 0.022, 0.016, wood); b.swing.add(sack);
  const l = b.lamp; l.position.set(-0.4, 0.3, -0.24); l.bar([0, 0, 0], [0, -0.07, 0], 0.008, 0.008, iron).bar([0, -0.07, 0], [0, -0.1, 0], 0.03, 0.055, iron, 1, 6).bar([0, -0.1, 0], [0, -0.2, 0], 0.042, 0.042, glow, 1, 6).bar([0, -0.2, 0], [0, -0.225, 0], 0.056, 0.05, iron, 1, 6);
  for (const x of [1, -1]) slots.bag.limb([[0.13 * x, 0.12, -0.05], [0.14 * x, 0.14, 0.09], [0.14 * x, 0.075, 0.26], [0.15 * x, -0.05, 0.3], [0.2 * x, -0.15, 0.19], [0.2 * x, -0.13, 0.03]], [0.026, 0.026, 0.026, 0.026, 0.024, 0.022], strap);
  const blade = slots.gripR; blade.bar([0, 0, -0.09], [0, 0, 0.12], 0.02, 0.02, wood); blade.plate([[0.1, 0.045], [0.1, -0.05], [0.22, -0.1], [0.29, -0.09], [0.33, -0.12], [0.37, -0.09], [0.41, -0.1], [0.44, -0.01], [0.4, 0.06]], 0.028, rust, [0, 0, 0], [0, -Math.PI / 2, 0]);
}

export function goblin(dressed = true): Model & { bones: Bones } {
  const b = skeleton(); flesh(b); if (dressed) outfit(b);
  b.root.scale.setScalar(SIZE);
  return { root: b.root, w: 3.3, h: 2.95, foe: true, bones: b, pose: (p) => pose(b, p) };
}
