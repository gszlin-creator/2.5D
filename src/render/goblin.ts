import * as THREE from 'three';
import { Clay, stuff } from './clay';
import { leaf } from './merchant';
import { Joint, mat, type Model, type Pose } from './rig';

/* The Merchant, second make. One skin over a full skeleton, and nothing he owns is part of him: whatever he wears or
   carries hangs from a named place in `slots`, so it can be swapped without touching a pose. Faces +z. */

type V = [number, number, number];
/** Lengths of thigh, shin, upper arm and forearm. */
const TH = 0.33, SH = 0.35, UA = 0.32, FA = 0.33, SOLE = 0.085, PALM = 1.1;

export type Slot = 'gripL' | 'gripR' | 'hip' | 'back' | 'bag' | 'crown' | 'face' | 'beltL' | 'beltR' | 'beltF' | 'shoulderL' | 'shoulderR' | 'wristL' | 'wristR' | 'footL' | 'footR';

/** The bones, standing with arms held off the body, which is how he is sculpted. */
export function skeleton() {
  const root = new Joint(), hips = root.joint([0, TH + SH + SOLE, 0]), waist = hips.joint([0, 0.09, 0]), chest = waist.joint([0, 0.15, 0]);
  const neck = chest.joint([0, 0.2, 0.02], [0.35, 0, 0]), head = neck.joint([0, 0.12, 0.02], [-0.35, 0, 0]), jaw = head.joint([0, 0.02, 0.04]);
  const side = (s: number) => {
    const collar = chest.joint([0.04 * s, 0.15, 0]), up = collar.joint([0.195 * s, -0.01, 0], [0, 0, 0.8 * s]), fore = up.joint([0, -UA, 0]), hand = fore.joint([0, -FA, 0], [0, -PALM * s, 0]), fingers = hand.joint([0, -0.085, 0.01]), tips = fingers.joint([0, -0.065, 0.018]), thumb = hand.joint([0.045 * s, -0.03, 0.02]);
    const thigh = hips.joint([0.1 * s, -0.005, 0], [0, 0, 0.12 * s]), shin = thigh.joint([0, -TH, 0]), foot = shin.joint([0, -SH, 0], [0, 0, -0.12 * s]), toes = foot.joint([0, -0.045, 0.13]);
    return { s, collar, up, fore, hand, fingers, tips, thumb, thigh, shin, foot, toes };
  };
  const L = side(1), R = side(-1), ear = (s: number) => head.joint([0.165 * s, 0.17, -0.03], [0.1, 0.5 * s, 0.16 * s]), earL = ear(1), earR = ear(-1); earL.name = earR.name = 'ear';
  const slots: Record<Slot, Joint> = {
    gripL: L.hand.joint([0, -0.1, 0.045], [0, Math.PI / 2, 0]), gripR: R.hand.joint([0, -0.1, 0.045], [0, -Math.PI / 2, 0]), hip: hips.joint([-0.18, 0, -0.02]), back: chest.joint([0, 0.08, -0.17]), bag: chest.joint([0, 0.1, -0.15]), crown: head.joint([0, 0.36, 0]), face: head.joint([0, 0.14, 0.24]),
    beltL: hips.joint([0.17, 0.02, 0.05]), beltR: hips.joint([-0.17, 0.02, 0.05]), beltF: hips.joint([0, 0.02, 0.15]), shoulderL: L.collar.joint([0.17, 0.06, 0]), shoulderR: R.collar.joint([-0.17, 0.06, 0]), wristL: L.fore.joint([0, -0.2, 0]), wristR: R.fore.joint([0, -0.2, 0]), footL: L.foot.joint([0, 0, 0]), footR: R.foot.joint([0, 0, 0]),
  };
  // hands and feet too big for him, for lifting other people's property and leaving with it
  for (const a of [L, R]) { a.hand.scale.setScalar(1.24); a.foot.scale.setScalar(1.14); }
  return { root, hips, waist, chest, neck, head, jaw, L, R, earL, earR, slots, flaps: [] as Joint[] };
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
    clay.lump(a.collar, skin, [0.198 * s, -0.004, -0.002], [0.088, 0.09, 0.09], { k: 0.026 }).run(a.collar, skin, [[0, 0.02, -0.03, 0.05], [0.15 * s, 0.01, -0.01, 0.055]], { k: 0.05 });
    clay.run(a.up, skin, [[0, 0, 0, 0.074], [0, -UA * 0.28, 0.004, 0.07], [0, -UA * 0.56, 0.008, 0.062], [0, -UA, 0, 0.044]], { k: 0.04 }).lump(a.up, skin, [0, -UA * 0.47, 0.026], [0.052, 0.085, 0.052], { k: 0.014 });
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
  // moving, he carries the blade along his forearm, pointing behind him
  if (anim === 'walk') b.slots.gripR.rotation.set(-0.75, Math.PI / 2 + 0.75, 0, 'YXZ'); else b.slots.gripR.rotation.set(anim === 'scuttle' ? -0.2 : 0, anim === 'scuttle' ? Math.PI / 2 : -Math.PI / 2, 0, 'YXZ');
  if (anim === 'walk') {
    // hind feet together, then long arms reach out and take the weight
    const u = walk / (Math.PI * 2), s = Math.sin(walk), lean = 1.06 - 0.16 * s, f1 = stride(u, 0.46, 0.25, 0.13), f2 = stride(u - 0.1, 0.46, 0.25, 0.13), h1 = stride(u - 0.5, 0.46, 0.25, 0.15), h2 = stride(u - 0.62, 0.46, 0.25, 0.15);
    hips.position.set(0, 0.56 + 0.05 * Math.sin(walk + 0.6), -0.2 + 0.03 * s); spine(lean, 0.12 * Math.cos(walk)); legs([0.15, f1[1], f1[0] - 0.14], [-0.15, f2[1], f2[0] - 0.14], f1[2] * 0.9, f2[2] * 0.9, 0.35);
    arm(L, [0.21, 0.155 + h1[1], 0.38 + h1[0]], [0.35, 0.1, -1], 1.75 - h1[2] * 1.2); arm(R, [-0.21, 0.155 + h2[1], 0.38 + h2[0]], [-0.35, 0.1, -1], 1.75);
    for (const [a, h] of [[L, h1], [R, h2]] as const) lie(root, a.hand, -0.5 * h[2], -PALM * a.s);
    face(lean, 0.05, 0.05 * s); jaw.rotation.set(0.05 + 0.08 * Math.max(0, s), 0, 0); flick = -0.05;
  } else if (anim === 'scuttle') {
    const u = walk / (Math.PI * 2), c = Math.cos(walk), lean = 0.72, f1 = stride(u, 0.55, 0.17, 0.1), f2 = stride(u + 0.5, 0.55, 0.17, 0.1);
    hips.position.set(0.02 * Math.sin(walk), 0.5 + 0.018 * Math.cos(walk * 2), -0.1); spine(lean, 0.2 * c, 0.05 * Math.sin(walk)); legs([0.13, f1[1], f1[0] - 0.02], [-0.13, f2[1], f2[0] - 0.02], f1[2] * 0.8, f2[2] * 0.8, 0.4);
    arm(L, [0.2, 0.62 + 0.03 * c, 0.34 + 0.05 * c], [0.9, -0.2, -0.7], 0.5); arm(R, [-0.34, 0.47 - 0.02 * c, 0.0 - 0.06 * c], [-0.6, 0.3, -1], 1.6);
    face(lean, 0.04, -0.1 * c + 0.3 * Math.sin(t * 2.3)); jaw.rotation.set(0.02, 0, 0); flick = -0.08;
  } else {
    // where he is looking: a place, held, then all at once another. The body comes round after the head has made up its mind
    const at = (n: number) => { const r = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return r - Math.floor(r); }, n = Math.floor(t / 1.1), eyes = (at(at(n) < 0.42 ? n - 1 : n) * 2 - 1) * 0.8, sway = Math.sin(t * 0.85), lean = 0.52 + br * 0.02;
    hips.position.set(0.025 * sway, 0.555 + br * 0.006, -0.08); spine(lean, eyes * 0.35, sway * 0.04); legs([0.2, 0, 0.09], [-0.19, 0, -0.1], 0, 0.0, 0.5);
    arm(L, [0.34, 0.42 + br * 0.01, 0.24], [0.8, 0, -1], 0.35 + 0.12 * Math.sin(t * 6)); arm(R, [-0.36, 0.4 + br * 0.01, 0.14], [-0.8, 0, -1], 1.3);
    face(lean, 0.06, eyes, eyes * 0.05); jaw.rotation.set(0.03 + Math.max(0, br) * 0.03, 0, 0);
  }
  // cloth hangs down whatever the hips are doing, and rides up over the thighs in front
  for (const f of b.flaps) { const q = Math.atan2(f.position.x / 0.14, f.position.z / 0.108); lie(root, f, -0.12 - 0.4 * Math.max(0, Math.cos(q)) * (Math.abs(q) > 0.3 ? 1 : 0.3), q); }
  earL.rotation.set(0.1, 0.5, 0.16 + flick); earR.rotation.set(0.1, -0.5, -0.16 - flick);
}

/** What he sets out with: a rag, a small sack and a cleaver. Every piece is hung from a slot, none is part of him. */
export function outfit(b: Bones) {
  const { slots, hips } = b, cloth = mat('4e3a34', 3), rag = mat('847a60', 3), jute = mat('74604a', 2), wood = mat('4c3626', 3), rust = mat('8c8a86', 4), strap = mat('54402e', 1);
  const belt = hips.joint([0, 0.03, 0]); belt.bar([0, -0.02, 0], [0, 0.03, 0], 0.156, 0.15, strap, 0.78, 12);
  for (let i = 0; i < 11; i++) { const q = (i / 11) * 6.283, x = Math.sin(q), z = Math.cos(q), l = (z > 0.8 ? 0.3 : Math.abs(x) > 0.7 ? 0.1 : 0.17) + 0.03 * ((i * 7) % 3); const j = belt.joint([x * 0.14, 0, z * 0.108], [0, q, 0]); j.name = 'flap'; b.flaps.push(j); j.plate([[-0.052, 0.02], [0.052, 0.02], [0.06, -l * 0.75], [0.015, -l], [-0.03, -l * 0.86], [-0.06, -l * 0.8]], 0.014, i % 3 ? cloth : rag, [0, 0, 0.012], [-0.16, 0, 0]); }
  const s = slots.bag; s.ball([0, -0.03, -0.13], [0.19, 0.21, 0.155], jute).ball([0.05, -0.1, -0.15], [0.16, 0.14, 0.14], jute).bar([0, 0.13, -0.11], [0.01, 0.24, -0.09], 0.1, 0.05, jute, 1, 9).bar([0.01, 0.24, -0.09], [0.03, 0.31, -0.08], 0.045, 0.085, jute, 1, 9).ball([0.01, 0.235, -0.09], [0.056, 0.02, 0.056], rag);
  for (const x of [1, -1]) s.limb([[0.09 * x, 0.12, -0.05], [0.11 * x, 0.14, 0.09], [0.12 * x, 0.075, 0.26], [0.135 * x, -0.05, 0.3], [0.19 * x, -0.15, 0.19], [0.19 * x, -0.13, 0.03]], [0.024, 0.024, 0.024, 0.024, 0.022, 0.02], strap);
  const blade = slots.gripR; blade.bar([0, 0, -0.09], [0, 0, 0.12], 0.02, 0.02, wood); blade.plate([[0.12, 0.045], [0.12, -0.05], [0.26, -0.1], [0.33, -0.09], [0.38, -0.125], [0.42, -0.095], [0.47, -0.105], [0.5, -0.01], [0.46, 0.06]], 0.028, rust, [0, 0, 0], [0, -Math.PI / 2, 0]);
}

export function goblin(dressed = true): Model & { bones: Bones } {
  const b = skeleton(); flesh(b); if (dressed) outfit(b);
  return { root: b.root, w: 3.3, h: 2.95, foe: true, bones: b, pose: (p) => pose(b, p) };
}
