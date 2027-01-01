import { Joint } from './rig';

/* The Merchant's skeleton, second make, and the named places on it where gear hangs. Faces +z. */

export type V = [number, number, number];
/** Drawn small, then brought up to belly-button height. */
export const SIZE = 1.14;
/** Lengths of thigh, shin, upper arm and forearm. */
export const TH = 0.25, SH = 0.255, UA = 0.24, FA = 0.24, SOLE = 0.085, PALM = 1.1;

export type Slot = 'gripL' | 'gripR' | 'hip' | 'back' | 'bag' | 'crown' | 'face' | 'beltL' | 'beltR' | 'beltF' | 'shoulderL' | 'shoulderR' | 'wristL' | 'wristR' | 'footL' | 'footR';

/** His head, hung on any neck: whatever he turns into keeps it. */
export function headOn(head: Joint) {
  const jaw = head.joint([0, 0.02, 0.04]), ear = (s: number) => head.joint([0.165 * s, 0.17, -0.03], [0.1, 0.5 * s, 0.16 * s]), earL = ear(1), earR = ear(-1); earL.name = earR.name = 'ear';
  // each eye turns and shuts on its own under a brow of its own, since half of what he says is said with them
  const eye = (s: number) => { const at = head.joint([0.086 * s, 0.146, 0.158], [0, 0.2 * s, 0]); return { s, at, look: at.joint([0, 0, 0]), brow: head.joint([0.09 * s, 0.206, 0.19]) }; }, eyes = [eye(1), eye(-1)], mouth = head.joint([0, 0, 0]), grin = head.joint([0, -0.016, 0.23]), /** flat pieces of face that sit flush in the skin */ plain = head.joint([0, 0, 0]);
  return { head, jaw, earL, earR, eyes, mouth, grin, plain };
}

/** The bones, standing with arms held off the body, which is how he is sculpted. */
export function skeleton() {
  const root = new Joint(), hips = root.joint([0, TH + SH + SOLE, 0]), waist = hips.joint([0, 0.09, 0]), chest = waist.joint([0, 0.15, 0]);
  const neck = chest.joint([0, 0.2, 0.02], [0.35, 0, 0]), { head, jaw, earL, earR, eyes, mouth, grin, plain } = headOn(neck.joint([0, 0.12, 0.02], [-0.35, 0, 0]));
  const side = (s: number) => {
    const collar = chest.joint([0.04 * s, 0.15, 0]), up = collar.joint([0.215 * s, -0.01, 0], [0, 0, 0.8 * s]), fore = up.joint([0, -UA, 0]), hand = fore.joint([0, -FA, 0], [0, -PALM * s, 0]), fingers = hand.joint([0, -0.085, 0.01]), tips = fingers.joint([0, -0.065, 0.018]), thumb = hand.joint([0.045 * s, -0.03, 0.02]);
    const thigh = hips.joint([0.1 * s, -0.005, 0], [0, 0, 0.12 * s]), shin = thigh.joint([0, -TH, 0]), foot = shin.joint([0, -SH, 0], [0, 0, -0.12 * s]), toes = foot.joint([0, -0.045, 0.13]);
    return { s, collar, up, fore, hand, fingers, tips, thumb, thigh, shin, foot, toes };
  };
  const L = side(1), R = side(-1);
  const slots: Record<Slot, Joint> = {
    gripL: L.hand.joint([0, -0.1, 0.045], [0, Math.PI / 2, 0]), gripR: R.hand.joint([0, -0.1, 0.045], [0, -Math.PI / 2, 0]), hip: hips.joint([-0.18, 0, -0.02]), back: chest.joint([0, 0.08, -0.17]), bag: chest.joint([0, 0.1, -0.15]), crown: head.joint([0, 0.36, 0]), face: head.joint([0, 0.14, 0.24]),
    beltL: hips.joint([0.17, 0.02, 0.05]), beltR: hips.joint([-0.17, 0.02, 0.05]), beltF: hips.joint([0, 0.02, 0.15]), shoulderL: L.collar.joint([0.17, 0.06, 0]), shoulderR: R.collar.joint([-0.17, 0.06, 0]), wristL: L.fore.joint([0, -0.16, 0]), wristR: R.fore.joint([0, -0.16, 0]), footL: L.foot.joint([0, 0, 0]), footR: R.foot.joint([0, 0, 0]),
  };
  // where he takes hold of the bag, and the bag's own swing
  const swing = slots.bag.joint([0, 0, 0]), haul = swing.joint([0.36, 0.07, 0.1]), lamp = swing.joint([-0.3, 0.34, -0.1]);
  // hands and feet too big for him, for lifting other people's property and leaving with it
  for (const a of [L, R]) { a.hand.scale.setScalar(1.24); a.foot.scale.setScalar(1.14); }
  return { root, hips, waist, chest, neck, head, jaw, L, R, earL, earR, eyes, mouth, grin, plain, slots, swing, haul, lamp, flaps: [] as Joint[], /** How big he is drawn. His other form has its own. */ size: SIZE, /** Upper arm and forearm. */ arm: [UA, FA] as [number, number] };
}
export type Bones = ReturnType<typeof skeleton>;
export type Side = Bones['L'];

