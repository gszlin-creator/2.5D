import * as THREE from 'three';
import { dodger } from './dodge';
import { FEATS } from './form-acts';
import { formBody } from './form-bodies';
import { clamp, type Cue, ease, mix, sinews } from './frames/motion';
import type { Act } from './frames/person';
import { type V } from './goblin-bones';
import { aimHand, type Beat, play, REST, type Stance } from './goblin-moves';
import type { Ink } from './ink';
import { Joint, type Model, type Pose } from './rig';

/* What the Merchant can turn into, and how each moves. The bodies are in form-bodies.ts, on the same skeletons as the creeps, and walking,
   standing about, looking round and hanging on to the floor are the skeleton's business. Only what is theirs alone is drawn here, pose by pose. */

export type FormId = 'hobgoblin' | 'fomorelin';
/** tall: to the crown, where he is 1.58 and a person 2.6. A hob is a head taller than a person, a Fomorelin twice one. */
export const FORMS: Record<FormId, { name: string; tall: number; size: number; /** Seconds to a plain blow, where his own take 0.62. */ blow: number }> = {
  hobgoblin: { name: 'Hobgoblin', tall: 2.95, size: 2.2, blow: 0.95 },
  fomorelin: { name: 'Fomorelin', tall: 5.2, size: 3.75, blow: 1.15 },
};

/** What their skins are called, to fetch them by (`laid` in larder.ts). */
export const SKINS: Record<FormId, readonly string[]> = { hobgoblin: ['hobgoblin', 'hob-breeches'], fomorelin: ['fomorelin', 'breeches'] };

/* How they carry it. The goblin darts; these two have to start early and cannot stop. Every blow is a long lift, a drop that
   gathers speed, and a wait while the floor settles. They land at the same moment his do: LANDS in goblin-moves.ts. */
const HOB: Stance = { ...REST, hip: [0, 0.555, 0], lean: 0.06, turn: -0.32, footL: [0.25, 0, 0.09], footR: [-0.24, 0, -0.07], splay: 0.55, handL: [0.6, 0.6, 0.12], gripL: 1.1, handR: [-0.6, 0.58, 0.14], aim: [0.02, 0.1, 1], face: [-0.02, 0.2, 0], sack: [-0.05, 0, 0] };
const FOM: Stance = { ...REST, hip: [0, 0.55, -0.03], lean: 0.12, turn: -0.5, footL: [0.27, 0, 0.12], footR: [-0.27, 0, -0.1], splay: 0.5, handL: [0.6, 0.6, 0.5], gripL: 2.1, handR: [-0.78, 0.66, -0.2], face: [0, 0.3, 0], sack: [-0.2, 0, 0] };
const H = (o: Partial<Stance>): Stance => ({ ...HOB, ...o }), M = (o: Partial<Stance>): Stance => ({ ...FOM, ...o });
/** via: a place his fists go through on the way, so that they come round in front of his face and not through it. */
const blow = (rest: Stance, up: Stance, down: Stance, via?: Stance): Beat[] => [[0, rest], ...(via && up.handL[1] > 1.3 ? [[0.12, WIDE]] as Beat[] : []), [0.24, up], [0.31, up], ...(via ? [[0.37, via, 1.6], [0.42, down, 1]] as Beat[] : [[0.42, down, 2.4]] as Beat[]), [0.7, down], [1, rest]];
/** On the way up they go round the outside of his ears. */
const WIDE = M({ lean: 0, turn: -0.1, handL: [0.78, 1.0, 0.24], handR: [-0.78, 1.0, 0.24], jaw: 0.3 });
/** Both fists half way down from over his head, out at the end of his arms. */
const ROUND = M({ lean: 0.1, turn: 0, hip: [0, 0.53, 0], handL: [0.2, 1.24, 0.8], handR: [-0.2, 1.24, 0.8], face: [0.1, 0, 0], jaw: 0.55 });
const stomp = (of: (o: Partial<Stance>) => Stance): Beat[] => blow(of({}), of({ lean: -0.06, roll: 0.16, hip: [0.09, 0.56, -0.05], footR: [-0.24, 0.3, 0.22], heelR: -0.3, handL: [0.72, 0.95, 0.1], handR: [-0.7, 0.85, 0], jaw: 0.3 }), of({ lean: 0.42, roll: -0.08, hip: [-0.05, 0.42, 0.1], footR: [-0.22, 0, 0.36], handL: [0.7, 0.5, 0.05], handR: [-0.66, 0.5, 0.2], jaw: 0.5, face: [0.1, 0, 0] }));
const BLOWS: Record<FormId, Record<string, Beat[]>> = {
  hobgoblin: {
    ready: [[0, HOB], [0.4, H({ lean: -0.14, turn: -0.5, hip: [-0.04, 0.55, -0.08], handR: [-0.5, 1.36, -0.3], aim: [-0.2, 0.8, -0.5], handL: [0.6, 0.86, 0.36], face: [0, 0.3, 0], jaw: 0.25 })]],
    // the whole weight of him goes up with the cleaver and comes down on top of it
    cut: blow(HOB, H({ lean: -0.18, turn: -0.55, hip: [-0.05, 0.56, -0.1], heelR: 0.1, handR: [-0.46, 1.42, -0.36], aim: [-0.2, 0.75, -0.6], handL: [0.62, 0.88, 0.34], face: [0.04, 0.35, 0], jaw: 0.25 }), H({ lean: 0.72, turn: 0.06, hip: [0, 0.41, 0.12], footL: [0.26, 0, 0.36], heelR: 0.5, handR: [-0.3, 0.44, 0.84], aim: [0.02, -0.35, 1], handL: [0.68, 0.72, -0.1], face: [0, 0.05, 0], jaw: 0.55, ears: -0.1, sack: [0.12, 0, 0] })),
    // round the side, belly and all
    cutUp: blow(HOB, H({ lean: 0.1, turn: -0.95, hip: [-0.06, 0.53, -0.06], handR: [-0.7, 0.66, -0.2], aim: [-0.6, 0.1, -0.8], handL: [0.5, 0.72, 0.46], face: [0, 0.7, 0], jaw: 0.2 }), H({ lean: 0.26, turn: 0.75, hip: [0.06, 0.5, 0.08], footR: [-0.24, 0, 0.12], heelR: 0.4, handR: [-0.06, 0.8, 0.8], aim: [0.75, 0.05, 0.65], handL: [0.68, 0.66, -0.24], face: [0, -0.5, 0], jaw: 0.5, sack: [-0.05, 0, 0.25] })),
    // he simply arrives
    jab: blow(HOB, H({ lean: 0.24, turn: -0.1, hip: [0, 0.5, -0.17], handL: [0.68, 0.66, -0.1], handR: [-0.68, 0.64, -0.1], face: [0.1, 0, 0], jaw: 0.1 }), H({ lean: -0.32, turn: 0, hip: [0, 0.555, 0.22], footL: [0.26, 0, 0.34], footR: [-0.25, 0, 0.06], heelR: 0.6, handL: [0.72, 0.82, -0.14], handR: [-0.72, 0.8, -0.14], face: [-0.1, 0, 0], jaw: 0.55, sack: [0.15, 0, 0] })),
    kick: stomp(H),
  },
  fomorelin: {
    ready: [[0, FOM], [0.4, M({ lean: -0.2, hip: [0, 0.57, -0.1], handL: [0.36, 1.5, 0.02], handR: [-0.36, 1.5, 0.02], jaw: 0.4, face: [0.1, 0, 0] })]],
    // both fists, from as high as the roof allows
    cut: blow(FOM, M({ lean: -0.24, turn: -0.3, hip: [0, 0.57, -0.12], heelL: 0.1, handL: [0.36, 1.5, 0.02], handR: [-0.36, 1.5, 0.02], face: [0.12, 0, 0], jaw: 0.5, sack: [0.1, 0, 0] }), M({ lean: 0.98, turn: -0.1, hip: [0, 0.4, 0.06], footL: [0.28, 0, 0.26], handL: [0.15, 0.28, 0.92], handR: [-0.15, 0.28, 0.92], face: [-0.1, 0, 0], jaw: 0.6, ears: -0.12, sack: [0.2, 0, 0] }), ROUND),
    // from the floor up, and whatever is in the way goes with it
    cutUp: blow(FOM, M({ lean: 0.74, turn: -0.6, hip: [-0.04, 0.42, -0.06], handR: [-0.62, 0.3, -0.12], handL: [0.52, 0.74, 0.5], face: [0, 0.4, 0] }), M({ lean: 0.02, turn: 0.4, hip: [0.02, 0.56, 0.1], footR: [-0.26, 0, 0.06], heelR: 0.5, handR: [-0.3, 1.3, 0.72], handL: [0.68, 0.6, -0.16], face: [-0.15, -0.2, 0], jaw: 0.6 }), M({ lean: 0.3, turn: -0.1, hip: [0, 0.5, 0.04], handR: [-0.42, 0.66, 0.86], handL: [0.64, 0.66, 0.1], face: [-0.05, 0.1, 0], jaw: 0.4 })),
    jab: blow(FOM, M({ lean: 0.2, turn: 0.85, hip: [0, 0.52, -0.1], handL: [0.7, 0.92, -0.3], handR: [-0.5, 0.74, 0.5], face: [0, -0.55, 0] }), M({ lean: 0.56, turn: -0.8, hip: [0, 0.48, 0.14], footL: [0.27, 0, 0.36], heelR: 0.6, handL: [0.14, 0.78, 1.1], handR: [-0.7, 0.62, -0.12], face: [0, 0.5, 0], jaw: 0.6, ears: -0.1 })),
    kick: stomp(M),
  },
};
/** It takes more than that to move him: his feet stay where they were. */
const rocked = (of: (o: Partial<Stance>) => Stance): Beat[] => { const o = of({ lean: -0.1, turn: -0.1, roll: 0.08, hip: [0, 0.54, -0.1], handL: [0.74, 0.76, 0.16], handR: [-0.74, 0.7, 0.1], face: [-0.15, 0, 0.14], jaw: 0.4, ears: -0.12, sack: [-0.4, 0, 0] }); return [[0, of({})], [0.2, o], [0.5, o], [1, of({})]]; };
/** What only the forms do (form-acts.ts). */
const FEAT: Record<FormId, Record<string, Beat[]>> = {
  hobgoblin: (() => {
    const high = BLOWS.hobgoblin.cut[2][1], down = BLOWS.hobgoblin.cut[3][1], low = H({ lean: 0.4, turn: 0, hip: [0, 0.42, -0.06], handL: [0.72, 0.6, -0.14], handR: [-0.72, 0.6, -0.14], jaw: 0.2 });
    const air = H({ lean: 0.1, turn: 0, hip: [0, 0.5, -0.06], footL: [0.27, 0.06, 0.3], footR: [-0.27, 0.06, 0.28], handL: [0.72, 1.05, 0.1], handR: [-0.72, 1.02, 0.1], aim: [-0.5, 0.8, 0.2], jaw: 0.6 });
    // back on his behind with his legs out, one hand on his knee, very pleased
    const sat = H({ lean: -0.06, turn: 0, hip: [0, 0.2, 0], footL: [0.3, 0, 0.46], footR: [-0.3, 0, 0.44], heelL: -0.3, heelR: -0.3, splay: 0.6, handL: [0.52, 0.46, 0.36], gripL: 1.0, handR: [-0.66, 0.5, 0.16], aim: [-0.3, 0.3, 0.9], face: [-0.05, 0, 0], jaw: 0.4 });
    const ready = H({ lean: -0.3, turn: 0, hip: [0, 0.545, 0.14], footL: [0.28, 0, 0.16], footR: [-0.27, 0, -0.14], handL: [0.76, 0.86, -0.16], handR: [-0.76, 0.84, -0.16], aim: [-0.6, 0.5, -0.3], face: [0.12, 0, 0], jaw: 0.1 });
    return {
      raise: [[0, HOB], [0.12, high], [1, { ...high, lean: high.lean - 0.12, hip: [-0.05, 0.57, -0.14], handR: [-0.45, 1.46, -0.42], jaw: 0.45 }]], fell: [[0, { ...high, lean: high.lean - 0.12 }], [0.17, down, 2.4], [0.62, down], [1, HOB]],
      // in it goes, and out it comes again
      belly: [[0, HOB], [0.16, ready], [0.24, ready], [0.32, { ...ready, lean: 0.14, hip: [0, 0.5, -0.12], jaw: 0.3 }], [0.42, { ...ready, lean: -0.42, hip: [0, 0.56, 0.3], heelR: 0.6, jaw: 0.6, sack: [0.2, 0, 0] }, 1.4], [0.66, { ...ready, hip: [0, 0.555, 0.22], jaw: 0.5 }], [1, HOB]],
      stamp: stomp(H), sit: [[0, HOB], [0.08, low], [0.14, air], [0.2, sat, 1.6], [0.82, sat], [0.86, low], [0.91, air], [0.95, low], [1, HOB]],
    };
  })(),
  fomorelin: (() => {
    const grab = M({ lean: 0.72, turn: 0, hip: [0, 0.42, 0.02], footL: [0.3, 0, 0.2], handL: [0.36, 0.5, 0.92], handR: [-0.36, 0.5, 0.92], gripL: 0.6, gripR: 0.6, face: [-0.05, 0, 0], jaw: 0.3 }), via = { ...ROUND, handL: [0.42, 1.16, 0.78] as V, handR: [-0.42, 1.16, 0.78] as V, gripL: 0.6, gripR: 0.6 };
    const over = M({ lean: -0.16, turn: 0, hip: [0, 0.57, -0.06], footL: [0.3, 0, 0.12], handL: [0.36, 1.52, 0.06], handR: [-0.36, 1.52, 0.06], gripL: 0.5, gripR: 0.5, face: [-0.1, 0, 0], jaw: 0.7 }), floor = M({ lean: 0.98, turn: 0, hip: [0, 0.4, 0.08], footL: [0.28, 0, 0.32], heelR: 0.5, handL: [0.3, 0.3, 0.92], handR: [-0.3, 0.3, 0.92], face: [-0.1, 0, 0], jaw: 0.6, sack: [0.2, 0, 0] });
    return { lift: [[0, FOM], [0.16, grab], [0.24, grab], [0.35, via], [0.44, over], [0.59, over], [0.63, via, 1.6], [0.66, floor, 1], [0.84, floor], [1, FOM]] };
  })(),
};
const HEAVY: Record<FormId, Record<string, Beat[]>> = { hobgoblin: { hurt: rocked(H), ...BLOWS.hobgoblin, ...FEAT.hobgoblin }, fomorelin: { hurt: rocked(M), ...BLOWS.fomorelin, ...FEAT.fomorelin } };
/** What he only does between fights, or when one ends. */
const REELED = (of: (o: Partial<Stance>) => Stance) => ({
  haul: ((): Beat[] => { const in_ = of({ lean: 0.3, turn: -0.5, hip: [0, 0.5, -0.05], handL: [0.5, 1.0, -0.14], handR: [-0.56, 1.0, -0.16], face: [0.1, -0.6, 0.1], jaw: 0.1 }), up = of({ lean: -0.16, turn: -0.15, hip: [0, 0.56, 0], handL: [0.5, 1.42, 0.3], handR: [-0.5, 1.42, 0.3], face: [-0.16, 0, 0], jaw: 0.6 }); return [[0, of({})], [0.24, in_], [0.5, in_], [0.64, up], [0.82, up], [1, of({})]]; })(),
  dust: ((): Beat[] => { const d = (s: number) => of({ lean: 0.06, turn: -0.2, hip: [0, 0.55, 0], handL: [0.2, 0.84 + 0.1 * s, 0.56], handR: [-0.2, 0.84 - 0.1 * s, 0.56], gripL: 0.2, gripR: 0.2, face: [0.05, -0.1, 0.06 * s], jaw: 0.3 }); return [[0, of({})], [0.2, d(1)], [0.36, d(-1)], [0.52, d(1)], [0.68, d(-1)], [1, of({})]]; })(),
  bow: ((): Beat[] => { const ta = of({ lean: -0.1, turn: -0.1, hip: [0, 0.56, 0], handL: [0.95, 0.96, 0.2], handR: [-0.95, 0.96, 0.2], gripL: 0.2, face: [-0.1, 0, 0], jaw: 0.5 }), low = of({ lean: 0.85, turn: -0.1, hip: [0, 0.53, -0.16], handL: [0.24, 0.62, 0.5], handR: [-0.85, 0.8, -0.2], gripL: 0.3, face: [0.15, 0, 0], jaw: 0.3 }); return [[0, of({})], [0.16, ta], [0.36, ta], [0.55, low], [0.78, low], [1, of({})]]; })(),
  startle: ((): Beat[] => { const o = of({ lean: -0.06, hip: [0, 0.54, -0.08], handL: [0.68, 0.84, 0.3], handR: [-0.7, 0.8, 0.16], jaw: 0.3 }); return [[0, of({})], [0.25, o], [0.6, o], [1, of({})]]; })(),
  guard: ((): Beat[] => { const o = of({ lean: 0.2, turn: 0.2, hip: [0, 0.48, -0.06], handL: [0.3, 0.98, 0.62], handR: [-0.62, 0.7, 0.1], face: [0.1, -0.1, 0] }); return [[0, of({})], [0.1, o], [0.85, o], [1, of({})]]; })(),
});
for (const [id, of] of [['hobgoblin', H], ['fomorelin', M]] as const) HEAVY[id] = { ...REELED(of), ...HEAVY[id] };

/** The move he is in the middle of, if it is one of his own. */
function own(id: FormId, { anim, k, t }: Pose): Stance | null {
  const big = id === 'fomorelin', of = big ? M : H, beats = HEAVY[id][anim];
  if (beats) {
    const o = play(k, beats);
    // the longer he holds it the more of him shakes
    if (anim === 'raise') { const s = Math.sin(t * 41) * 0.03 * k; return { ...o, roll: o.roll + s, handR: [o.handR[0] + s, o.handR[1] + s * 0.6, o.handR[2]], face: [o.face[0], o.face[1], s] }; }
    if (anim === 'sit' && k > 0.2 && k < 0.82) { const b = Math.min(...FEATS.sit.hits.map((h) => { const u = (h - k * FEATS.sit.end) / 0.16; return u > -0.6 && u < 1 ? (u > 0 ? -Math.sin(u * Math.PI) : 0.35) : 0; })); return { ...o, hip: [0, o.hip[1] - b * 0.13, 0], handL: [o.handL[0], o.handL[1] - b * 0.12, o.handL[2]], handR: [o.handR[0], o.handR[1] - b * 0.2, o.handR[2]], roll: 0.06 * Math.sin(t * 5), face: [o.face[0], 0.3 * Math.sin(t * 2.2), 0] }; }
    return o;
  }
  if (anim === 'tantrum') {
    // a Fomorelin beats his chest. A hobgoblin stamps, and all of him follows the foot down
    const q = Math.sin(t * (big ? 17 : 15)), a = Math.max(0, q), z = Math.max(0, -q);
    if (big) return of({ lean: -0.16 + 0.04 * Math.abs(q), turn: 0.16 * q - 0.12, hip: [0, 0.56, -0.02], handL: [0.2 + 0.34 * a, 0.92 + 0.1 * a, 0.44 + 0.16 * a], handR: [-0.2 - 0.34 * z, 0.92 + 0.1 * z, 0.44 + 0.16 * z], gripL: 2.1, face: [-0.2, 0, 0.06 * q], jaw: 0.7, ears: 0.1 });
    return of({ lean: 0.12, turn: -0.1, roll: 0.16 * q, hip: [0.05 * -q, 0.53, 0], footL: [0.25, 0.16 * a, 0.09], footR: [-0.25, 0.16 * z, 0], handL: [0.68, 0.98 + 0.12 * q, 0.2], handR: [-0.68, 0.98 - 0.12 * q, 0.2], gripL: 1.8, aim: [-0.6, 1, 0], face: [-0.15, 0, -0.12 * q], jaw: 0.6, ears: 0.1 });
  }
  return null;
}

const LOUD = new Set(['cut', 'cutUp', 'jab', 'kick', 'haul', 'dust', 'bow', 'tantrum', 'fell', 'belly', 'stamp', 'sit', 'lift', 'raise']);
/** Him, turned into this. A Fomorelin fights with his hands. */
export function form(id: FormId): Model & { bones: ReturnType<typeof formBody>; kit: { stone: Joint } } {
  const b = formBody(id === 'fomorelin'), { man, root, blade } = b, big = id === 'fomorelin', { size } = FORMS[id], at = big ? FOM : HOB, plan = man.plan, kit = { stone: b.R.hand.joint([0, -0.1, 0.05]) };
  root.userData.panes = big ? 3.2 : 2.6; root.userData.ink = { wide: big ? 0.045 : 0.027, not: new Set([b.mouth, b.grin, b.plain, ...b.eyes.flatMap((e) => [e.look, e.brow])]) } satisfies Ink;
  // the poses were drawn for a man of his own build, knee, hip, shoulder and crown each at its own height. This finds the same places on a longer one
  const marks = [[0, 0], [at.hip[1], plan.hips[1]], [0.94, plan.arm.top[1]], [1.34, FORMS[id].tall]], tall = (y: number) => { let i = 1; while (i < 3 && y > marks[i][0]) i++; const [a, x] = marks[i - 1], [c, z] = marks[i]; return x + ((y - a) / (c - a)) * (z - x); };
  const long = new THREE.Vector3(...plan.arm.tip).distanceTo(new THREE.Vector3(...plan.arm.end)), act: Act = { hips: [0, 0, 0], lean: 0, turn: 0, roll: 0, hands: [[0, 0, 0], [0, 0, 0]], feet: [[0, 0, 0], [0, 0, 0]], heels: [0, 0], face: [0, 0, 0], gape: 0 };
  // where a wrist was, the fist now hangs below it, unless it is over his head, where it is above
  const hand = ([x, y, z]: V): V => [x * size, Math.max(long * 0.3, tall(y) + long * mix(-0.75, 0.5, ease(0.5, 1.2, y))), z * size], foot = (f: V, home: V): V => [f[0] * size * (big ? 1.1 : 1.45), f[1] * size, home[2] + f[2] * size - 0.02];
  const drawn = (o: Stance): Act => { act.hips = [o.hip[0] * size, tall(o.hip[1]) - plan.hips[1], (o.hip[2] - at.hip[2]) * size]; act.lean = o.lean; act.turn = o.turn; act.roll = o.roll; act.hands = [hand(o.handL), hand(o.handR)]; act.feet = [foot(o.footL, plan.leg.tip), foot(o.footR, plan.leg.tip)]; act.heels = [Math.max(-0.5, o.heelL), Math.max(-0.5, o.heelR)]; act.face = o.face; act.gape = 0; return act; };

  const ears = dodger([b.earL, b.earR], man.arms.flatMap((l) => [[l.up, [0, 0, 0], l.mid.position.toArray() as V, big ? 0.4 : 0.22], [l.mid, [0, 0, 0], l.end.position.toArray() as V, big ? 0.38 : 0.18], [l.end, [0, 0, 0], [0, -long, 0], big ? 0.4 : 0.2]] as [Joint, V, V, number][]));
  const late = sinews(plan.ways.heft, [[b.swing, 17, 0.75], [b.tail, 13, 0.7], [b.apron, 15, 0.7], [b.cape, 15, 0.6], [b.jaw, 34, 0.4]]), q = new THREE.Quaternion(), aim = new THREE.Vector3(...at.aim), grip = [1, 1];
  let was = '', wasK = 0, last = NaN, glad = 0, o: Stance | null = null, p!: Pose;
  const before = (c: Cue) => {
    // he keeps his front and his face towards whoever is watching
    const look = p.look ?? 0; if (!o) { man.hips.rotation.y += at.turn * 0.35; man.belly.rotation.y += at.turn * 0.45; man.chest.rotation.y += at.turn * 0.55; man.chest.rotation.x += at.lean; man.neck.rotation.y -= at.turn * 0.45; man.head.rotation.y -= at.turn * 0.45; man.head.rotation.x -= at.lean; }
    man.head.rotation.y += clamp(look * (o ? 0.4 : 1), -0.9, 0.9);
    // whatever hangs, hangs straight down and a little behind where he is going
    const lean = man.hips.rotation.x, run = clamp(c.v / size, -1, 1); b.tail.rotation.set(-lean * 0.8 - run * 0.25 - Math.max(0, -lean), 0, -man.hips.rotation.z); b.apron.rotation.set(-lean * 0.9, 0, -man.hips.rotation.z); b.cape.rotation.set(-run * 0.2, 0, 0); b.swing.rotation.set(-0.12 - man.chest.rotation.x * 0.5 + (o ? o.sack[0] * 0.5 : 0), 0, (o ? o.sack[2] : 0) + 0.1 * Math.sin(c.dist * 2.4 / size) * run);
  };
  const after = (c: Cue) => {
    const { t, anim } = p, fresh = c.fresh, dt = c.dt, k = fresh ? 1 : 1 - Math.exp(-dt * 20), gr = [o ? o.gripL : at.gripL, big ? (o && o.gripR !== REST.gripR ? o.gripR : 2.1) : 1.5];
    [b.L, b.R].forEach((a, i) => {
      const g = grip[i] = mix(grip[i], gr[i], k), l = man.arms[i]; a.fingers.rotation.set(-g * 0.75, 0, 0); a.tips.rotation.set(-g * 1.25, 0, 0); a.thumb.rotation.set(-g * 0.5, 0, -g * 0.5 * a.s);
      // a wrist only gives so far off the line of the arm
      q.setFromUnitVectors(DOWN, AIM.copy(l.end.position).normalize()); l.end.quaternion.slerp(q, 0.55);
    });
    if (!big) { const w = o ? o.aim : at.aim; aim.lerp(AIM.set(...w), fresh ? 1 : 1 - Math.exp(-dt * 30)); aimHand(root, man.arms[1].end, b.R.hand, b.R.grip, aim.toArray() as V); }
    // his eyes get where he is going before his head does, and he blinks
    const wink = t % 3.7, down = anim === 'down', shut = Math.max(anim === 'hurt' || down ? 0.8 : 0, wink < 0.14 ? Math.sin((wink / 0.14) * Math.PI) : 0), side = clamp((o ? o.face[1] : 0) * 0.5 + Math.sin(t * 0.9) * 0.18, -0.45, 0.45);
    for (const y of b.eyes) { y.look.rotation.set(0.05, side - 0.12 * y.s, 0); y.look.scale.set(1, 1 - 0.88 * shut, 1); y.brow.position.y = 0.206 - shut * 0.008; }
    const glee = Math.max(LOUD.has(anim) && o ? ease(0.1, 0.32, o.jaw) : 0, anim === 'hurt' || down ? 0 : p.glee ?? 0); glad = fresh ? glee : glad + (glee - glad) * (1 - Math.exp(-dt * 24));
    b.grin.visible = glad > 0.3; b.mouth.visible = !b.grin.visible; b.grin.scale.y = 0.4 + 0.6 * glad; b.jaw.rotation.set((o ? o.jaw : 0.04) * 0.12 + glad * 0.14, 0, 0); late(t); b.grin.rotation.x = b.jaw.rotation.x;
    const ear = o ? o.ears : 0; b.earL.rotation.set(0.1, 0.5, 0.16 + ear); b.earR.rotation.set(0.1, -0.5, -0.16 - ear); ears(root);
  };
  const pose = (r: Pose) => {
    p = r; const dt = r.t - last, same = r.anim === was && dt > 0 && dt < 0.2 && r.k >= wasK, rate = same ? (r.k - wasK) / dt : 0; was = r.anim; wasK = r.k; last = r.t;
    // the body is always a little late for what it is asked, so it is asked a little early
    o = own(id, { ...r, k: r.k > 0 && r.k < 1 ? Math.min(1, r.k + rate * EARLY) : r.k }); blade.visible = !['haul', 'dust', 'bow'].includes(r.anim);
    // the floor goes by at the rate the game moves him over it, which is all the skeleton needs to know to walk
    man.pose({ ...r, anim: 'idle', windup: 0, stun: 0, go: (r.walk * size) / 9.7, fall: r.anim === 'down' ? ease(0, 0.3, r.k) : 0 }, before, after, o && drawn(o));
  };
  const hold = (w: string) => b.arms.hold(big ? '' : w); hold('cleaver');
  return { root, w: size * 2.9, h: size * 2.1, foe: true, heft: plan.ways.heft, hold, bones: b, kit, pose };
}
const DOWN = new THREE.Vector3(0, -1, 0), AIM = new THREE.Vector3(), /** Seconds. */ EARLY = 0.05;
