import type { Object3D } from 'three';

/* George, 2 January 2027: when he jumps on a boss he must not pass through it. "Flatten/squash the boss's model comically when he does that
   to prevent clipping and take the same approach with future skills too." So anything that lands, sits or lies on a foe flattens it first,
   and stands on what is left. */

/** How tall a foe is once something heavy is on it: well under half of a small one, and never more than a low step, however big it was. */
export const flatTo = (tall: number) => Math.min(tall * 0.42, 1.15);
/** Where the top of a flattened foe is, for whatever is on it to rest on. A little into it, so that it looks sat in and not balanced. */
export const seatOn = (tall: number) => flatTo(tall) * 0.72;

/** Flatten a foe for this frame, after its scale has been set: down to `flatTo` of its height, and out sideways as it goes, so that it reads as squashed
    and not as shrunk. k: 0 leaves it alone, 1 is all the way down. Its feet stay where they were, since a foe is scaled about the ground. */
export function squash(m: Object3D, tall: number, k = 1) {
  const y = 1 + (flatTo(tall) / tall - 1) * k, out = Math.min(1.45, 1 / Math.sqrt(y));
  m.scale.y *= y; m.scale.x *= out; m.scale.z *= out;
}

/** For a blow that lands on a foe and comes off again: how flat it is, `age` seconds after the blow. Down at once, held while the blow rests on it,
    then back up with a wobble. Pass the answer to `squash` as k. */
export function pressed(age: number, hold = 0.3, back = 0.4) {
  if (age < 0) return 0; if (age < hold) return 1; const k = (age - hold) / back; if (k >= 1) return 0;
  return (1 - k) ** 2 * Math.cos(k * Math.PI * 1.5);
}
