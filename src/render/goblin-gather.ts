import * as THREE from 'three';
import { type Beat, type Bearing, F, mix, play, type Stance, stride } from './goblin-moves';

/* How he gets what is not his. Three ways, and every place picks one (`way` in sites.ts): a rod for what swims, both hands for
   what grows or lies about, and a bow for what runs. Each has a long part, `work`, played over and over while the haul fills
   (k runs 0 to 1), and a short one, `got`, for the moment it comes in. A new place needs no new moves, only its own scenery. */

/** got: the move as the haul comes in, and how long it takes. hands: seconds he holds it up before it goes in the sack. */
export const WAYS_TO_GATHER = {
  fish: { work: 'fish', got: 'hook', time: 0.9, hands: 0 },
  forage: { work: 'forage', got: 'pluck', time: 1.15, hands: 0.56 },
  hunt: { work: 'hunt', got: 'loose', time: 1, hands: 0 },
} as const;
export type Way = keyof typeof WAYS_TO_GATHER;

const { smoothstep } = THREE.MathUtils, bump = (k: number, a: number, b: number, c: number, d: number) => smoothstep(k, a, b) * (1 - smoothstep(k, c, d));

// ---- foraging: nose down, both arms in it to the elbow
const DOWN = F({ lean: 0.92, hip: [0, 0.27, -0.16], footL: [0.23, 0, 0.08], footR: [-0.22, 0, -0.06], heelL: 0.15, heelR: 0.5, splay: 0.6, handL: [0.15, 0.2, 0.52], handR: [-0.17, 0.2, 0.5], gripL: 0.6, gripR: 0.6, face: [0.3, 0, 0], jaw: 0.08, ears: 0.02, sack: [-0.5, 0, 0] });
const TUG = F({ ...DOWN, lean: 0.62, hip: [0, 0.24, -0.26], heelL: -0.25, heelR: -0.2, footR: [-0.22, 0, 0.06], handL: [0.06, 0.22, 0.5], handR: [-0.08, 0.17, 0.5], gripL: 1.5, gripR: 1.5, face: [0.1, 0, 0.1], jaw: 0.3, ears: -0.08, sack: [-0.25, 0, 0] });
/** Out it comes, all at once, and he nearly goes over with it. */
const OUT = F({ lean: 0.0, hip: [0, 0.44, -0.14], footL: [0.2, 0, 0.1], footR: [-0.2, 0, -0.04], heelL: -0.35, heelR: 0, handL: [0.4, 1.2, 0.42], handR: [-0.44, 0.66, 0.24], gripL: 1.3, gripR: 0.2, face: [-0.3, 0.3, 0.06], jaw: 0.4, ears: 0.1, sack: [-0.04, 0, 0] });
const AWAY = F({ ...OUT, lean: 0.2, turn: 0.35, heelL: 0, handL: [0.5, 1.08, -0.1], gripL: 0.1, face: [0, 0, 0], jaw: 0.3 });
const PLUCK: Beat[] = [[0, TUG], [0.13, OUT, 1], [0.5, { ...OUT, face: [-0.24, 0.3, -0.08] }], [0.64, AWAY], [0.76, AWAY], [1, DOWN]];
/** Rooting about: one hand in as the other comes out, and now and then something held up, smelt, and thought better of. */
function forage(t: number, k: number): Stance {
  const a = t * 5.2, l = Math.sin(a), r = Math.sin(a + 2.4), side = Math.sin(t * 0.9), c = t % 6.4, whiff = bump(c, 3.9, 4.3, 5.2, 5.5), flick = bump(c, 5.2, 5.35, 5.5, 5.8);
  let o: Stance = { ...DOWN, hip: [0.03 * side, 0.27 + 0.012 * l, -0.16], turn: 0.16 * l + 0.1 * side, roll: 0.05 * r, handL: [0.15 + 0.07 * side, 0.18 + 0.12 * Math.max(0, l), 0.53 + 0.06 * Math.cos(a)], handR: [-0.17 + 0.07 * side, 0.18 + 0.12 * Math.max(0, r), 0.51 + 0.06 * Math.cos(a + 2.4)], gripL: 0.8 + 0.6 * l, gripR: 0.8 + 0.6 * r, face: [0.3, 0.25 * side, 0.05 * l], sack: [-0.5 + 0.03 * l, 0, 0.05 * side] };
  if (whiff) o = mix(o, F({ ...DOWN, lean: 0.6, handR: [-0.13, 0.62 + 0.012 * Math.sin(t * 17), 0.56], gripR: 1.3, handL: [0.26, 0.24, 0.42], face: [0.02, -0.1, -0.1], jaw: 0.02, ears: 0.1 }), whiff);
  if (flick) o = mix(o, F({ ...DOWN, lean: 0.66, turn: -0.3, handR: [-0.52, 0.6, 0.2], gripR: 0, face: [0.16, -0.2, 0.1] }), flick);
  // there is something, and it does not want to come
  const has = smoothstep(k, 0.8, 0.86), pull = Math.sin(t * 27) * 0.5 + Math.sin(t * 7); return has ? mix(o, { ...TUG, hip: [0, 0.24, -0.26 - 0.02 * pull], lean: 0.62 - 0.05 * pull, roll: 0.03 * Math.sin(t * 27) }, has) : o;
}

// ---- hunting: follow the trail, see it, draw, and wait
/** How far along the trail he is, 0 to 1, k of the way to the next shot. He stops twice to read the ground. */
const trail = (k: number) => (smoothstep(k, 0.0, 0.2) * 0.45 + smoothstep(k, 0.27, 0.5) * 0.55);
/** Steps, left and right together, from one shot to the next. */
const PACES = 4;
/** How far the ground has to go by, in units of the world, for his feet to stay on it. A place he hunts in moves itself by this. */
export const stalked = (k: number) => trail(k) * PACES * 0.787;
const LURK = F({ lean: 0.98, hip: [0, 0.33, -0.1], heelR: 0, handL: [0.4, 0.4, 0.34], gripL: 1.5, handR: [-0.3, 0.3, 0.42], gripR: 0.5, face: [0.12, 0, 0], ears: -0.02, jaw: 0.02, sack: [-0.55, 0, 0] });
const READ = F({ ...LURK, lean: 0.95, hip: [0, 0.28, -0.16], footL: [0.19, 0, 0.14], footR: [-0.19, 0, -0.06], heelR: 0.6, handR: [-0.1, 0.14, 0.52], gripR: 0.1, face: [0.42, 0, 0.1] });
const SEEN = F({ ...LURK, lean: 0.84, hip: [0, 0.28, -0.12], footL: [0.19, 0, 0.16], footR: [-0.19, 0, -0.14], heelR: 0.6, face: [-0.2, 0, 0], ears: 0.16, jaw: 0.14 });
const ARCHER: Partial<Stance> = { hip: [0, 0.4, -0.06], lean: 0.2, turn: -0.75, footL: [0.17, 0, 0.26], footR: [-0.2, 0, -0.2], heelL: 0, heelR: 0.3, handL: [0.15, 0.83, 0.6], gripL: 1.5, gripR: 1.5, poise: 1, face: [0.06, 0.4, -0.08], ears: -0.06, sack: [-0.24, 0, 0.05] };
const NOCK = F({ ...ARCHER, handR: [0.02, 0.8, 0.42], draw: 0.02 }), DRAWN = F({ ...ARCHER, lean: 0.1, hip: [0, 0.39, -0.1], handR: [-0.24, 0.86, 0.13], draw: 1, jaw: 0.1 });
const SHOT = F({ ...ARCHER, lean: 0.12, hip: [0, 0.4, -0.08], handR: [-0.46, 0.84, -0.06], gripR: 0, draw: 0, jaw: 0.2 });
const LOOSED: Beat[] = [[0, SHOT], [0.3, SHOT], [0.5, F({ ...ARCHER, lean: 0.34, turn: -0.2, poise: 0.4, handL: [0.34, 0.6, 0.46], handR: [-0.42, 0.98, 0.26], gripR: 1.7, face: [-0.14, 0.1, 0.1], jaw: 0.4, ears: 0.1 })], [0.72, F({ ...ARCHER, lean: 0.34, turn: -0.2, poise: 0.3, handL: [0.36, 0.56, 0.44], handR: [-0.42, 0.84, 0.3], gripR: 1.7, face: [-0.1, 0.1, -0.08], jaw: 0.4, ears: 0.1 })], [1, { ...LURK, footL: [0.14, 0, 0.19], footR: [-0.14, 0, -0.02] }]];
function hunt(t: number, k: number): Stance {
  const u = trail(k) * PACES, c = Math.cos(u * 6.283), f1 = stride(u, 0.55, 0.19, 0.1), f2 = stride(u + 0.5, 0.55, 0.19, 0.1), go: Stance = { ...LURK, hip: [0.02 * Math.sin(u * 6.283), 0.33 + 0.012 * Math.cos(u * 12.57), -0.1], turn: 0.14 * c, footL: [0.14, f1[1], f1[0]], footR: [-0.14, f2[1], f2[0]], heelL: f1[2] * 0.8, heelR: f2[2] * 0.8, handR: [-0.32, 0.3 - 0.03 * c, 0.42 - 0.08 * c], face: [0.14, 0.3 * Math.sin(t * 1.9), 0] };
  const low = bump(k, 0.17, 0.2, 0.25, 0.285); let o = low ? mix(go, { ...READ, handR: [-0.1 + 0.05 * Math.sin(t * 6), 0.14, 0.52], face: [0.42, 0.15 * Math.sin(t * 6), 0.1] }, low) : go;
  const aimed = smoothstep(k, 0.72, 0.84), hold = Math.sin(t * 21) * 0.006 * aimed;
  o = mix(o, SEEN, smoothstep(k, 0.49, 0.52)); o = mix(o, NOCK, smoothstep(k, 0.6, 0.69)); return aimed ? mix(o, { ...DRAWN, handR: [-0.24, 0.86 + hold, 0.13], handL: [0.15, 0.83 - hold, 0.6] }, aimed) : o;
}

/** His own moves, for whoever has no others. */
export const GATHERS: Bearing = {
  moves: ({ t, anim, k }) => (anim === 'forage' ? forage(t, k) : anim === 'pluck' ? play(k, PLUCK) : anim === 'hunt' ? hunt(t, k) : anim === 'loose' ? play(k, LOOSED) : null),
  carry: (o) => o,
};
