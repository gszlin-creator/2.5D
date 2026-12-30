import * as THREE from 'three';
import type { FoeId } from '../sim/data';
import { Clay, stuff } from './clay';
import { limber } from './limber';
import { Joint, mat, type Model, type Pose } from './rig';
import { carve, coat, drape, flesh, rnd, tusk } from './sculpt';

/* The big ones. Each is made out of the place it lives in, and could be mistaken for part of it until it gets up.
   All face +z. Heavy in front, small in the head, and slow until the moment they are not. */

type V = [number, number, number];
export const iron = mat('4a4e58', 4), rust = mat('6c3c24', 4), brass = mat('8c6c34', 4), flame = mat('ffb050', 5), wax = mat('b8a47c', 7), oak = mat('4c3828', 9), pale = mat('a89878', 8), black = mat('0c0a0e'), rope = mat('6c5c40', 3);

/** What every big foe is doing, from the pose: lift 0..1 drawn back, hit 0..1 landed, up 0..1 off the ground. */
export const doing = (p: Pose) => {
  const chan = p.anim === 'channel' ? p.windup : 0, rear = p.anim === 'channel' ? 0 : p.windup, lift = Math.max(rear, (p.ready ?? 0) * 0.55), hit = Math.max(p.slam ?? 0, (p.blow ?? 0) * 0.62), up = p.rise ?? 1;
  return { chan, lift, hit, up, e: up * up * (3 - 2 * up), br: Math.sin(p.t * 1.7), st: p.stun };
};
export const candle = (j: Joint, x: number, y: number, z: number, h: number, r = 0.07) => { j.bar([x, y - 0.08, z], [x, y + h, z], r * 1.25, r, wax, 1, 7).bar([x, y + h, z], [x, y + h + r * 2.2, z], r * 0.55, 0.004, flame, 1, 5); for (let i = 0; i < 3; i++) { const q = i * 2.1 + x * 9; j.bar([x + Math.cos(q) * r, y + h * 0.9, z + Math.sin(q) * r], [x + Math.cos(q) * r * 1.25, y + h * (0.1 + 0.2 * i) - 0.1, z + Math.sin(q) * r * 1.25], r * 0.3, r * 0.45, wax, 1, 5); } };
export const chain = (j: Joint, a: V, b: V, sag: number, n: number, m = iron, r = 0.035) => { const at = (k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k]; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 0.86) / n); if (i % 2) j.bar(p, q, r * 1.7, r * 1.7, m, 0.35, 6); else j.bar(p, q, r * 0.9, r * 0.9, m, 1, 5); } };
export const skullAt = (j: Joint, at: V, s: number, turn: V = [0, 0, 0]) => { const k = j.joint(at, turn); k.ball([0, 0, 0], [s, s * 1.02, s * 1.15], pale).box([0, -s * 0.85, s * 0.45], [s * 1.05, s * 0.55, s * 0.8], pale); for (const x of [1, -1]) k.ball([x * s * 0.42, -s * 0.06, s * 1.02], [s * 0.21, s * 0.25, s * 0.18], black); };

/** The Sexton: the mourner off somebody's tomb. It has been bent over that grave so long that the graveyard grew up its back. */
function sexton(): Model {
  const stone = stuff('78747a', 'stone', { moss: 0.12, amp: 0.45, under: '4c4852' }), fold = stuff('8c8684', 'stone', { amp: 0.3, under: '504a54' }), dark = stuff('4c4852', 'stone', { amp: 0.5 }), worn = stuff('a49c92', 'stone', { amp: 0.35 }), old = stuff('6c6870', 'stone', { moss: 0.5 }), hole = mat('08060a');
  const cloth = mat('6c1c18', 3), lining = mat('34100f', 3), root = new Joint(), hips = root.joint([0, 1.25, 0]), clay = new Clay(root, 0.05, 0.12), chest = hips.joint([0, 0.55, 0.02]), head = chest.joint([-0.06, 1.22, 0.78], [0.3, 0.1, 0.06]);
  // carved cloth, heavier on the side it drags
  clay.body(hips, stone, [[0.08, -1.3, -0.3, 1.22, 1.12], [0.04, -0.95, -0.24, 1.04, 0.98], [0, -0.3, -0.12, 0.8, 0.78], [0, 0.4, -0.04, 0.78, 0.68], [0, 0.8, 0.0, 0.84, 0.66]], { k: 0.2 });
  clay.body(chest, stone, [[0, -0.2, -0.06, 0.76, 0.64], [0, 0.35, -0.06, 0.92, 0.74], [0.02, 0.85, -0.08, 1.14, 0.84], [-0.02, 1.25, -0.02, 1.0, 0.8], [-0.04, 1.42, 0.24, 0.62, 0.6]], { k: 0.2 });
  // folds fall from the shoulders, gather at the belt, and spread where they reach the floor
  for (let i = 0; i < 17; i++) { const q = -2.7 + i * 0.335 + rnd(i) * 0.14, S = Math.sin(q), C = Math.cos(q), l = 0.75 + rnd(i * 3) * 0.6, r = 0.07 + rnd(i * 5) * 0.075, t = (rnd(i * 7) - 0.5) * 0.35; clay.run(hips, i % 3 ? fold : dark, [[S * 0.74, 0.55, C * 0.62 - 0.02, r * 0.5], [Math.sin(q + t * 0.4) * 0.82, -0.1, Math.cos(q + t * 0.4) * 0.8 - 0.1, r], [Math.sin(q + t) * 1.06, -0.8, Math.cos(q + t) * 1.02 - 0.22, r * 1.4], [Math.sin(q + t) * 1.3 * (0.9 + l * 0.12), -1.24, Math.cos(q + t) * 1.22 - 0.28, r * 1.5]], { k: 0.09 }); }
  for (const [x0, x1, z, r] of [[-0.62, -0.1, 0.66, 0.1], [-0.36, 0.04, 0.74, 0.08], [0.58, 0.1, 0.68, 0.1], [0.34, 0.02, 0.74, 0.075], [-0.86, -0.36, 0.5, 0.09], [0.84, 0.42, 0.5, 0.09]] as const) clay.run(chest, fold, [[x0, 1.16, z - 0.14, r * 0.6], [(x0 + x1) / 2 + x0 * 0.1, 0.6, z + 0.04, r], [x1, 0.0, z - 0.02, r * 0.8], [x1 * 1.2, -0.4, z - 0.06, r * 0.4]], { k: 0.09 });
  clay.run(hips, dark, [[-0.78, 0.36, 0.0, 0.08], [-0.5, 0.26, 0.52, 0.09], [0.02, 0.2, 0.72, 0.09], [0.54, 0.3, 0.5, 0.09], [0.8, 0.42, -0.02, 0.08]], { k: 0.05 });
  // the stole of the tithe, the only real cloth on him
  drape(chest, cloth, lining, 0.24, 0.3, 1.7, { at: [-0.2, 0.86, 0.86], turn: [0.1, 0, 0.03], folds: 1.4, deep: 0.035, tear: 0.4, seed: 2 }); drape(chest, cloth, lining, 0.22, 0.27, 1.15, { at: [0.2, 0.9, 0.86], turn: [0.1, 0, -0.05], folds: 1.4, deep: 0.035, tear: 0.6, seed: 5 });
  // a hood with very little in it
  clay.run(head, stone, [[0, -0.3, -0.42, 0.44], [0, 0.04, -0.2, 0.44], [0, 0.1, 0.12, 0.42], [0.01, 0.12, 0.36, 0.33]], { k: 0.2 }).run(head, fold, [[-0.3, -0.42, 0.2, 0.1], [-0.36, -0.06, 0.4, 0.1], [-0.2, 0.32, 0.5, 0.1], [0.02, 0.42, 0.58, 0.11], [0.22, 0.32, 0.5, 0.1], [0.36, -0.06, 0.4, 0.1], [0.28, -0.44, 0.2, 0.1]], { k: 0.09 });
  clay.lump(head, dark, [0, -0.06, 0.5], [0.27, 0.36, 0.42], { cut: true, k: 0.05 }).run(head, worn, [[0, 0.16, 0.12, 0.14], [0, -0.02, 0.24, 0.13], [0.01, -0.24, 0.27, 0.12], [0.01, -0.42, 0.24, 0.09]], { k: 0.06, flat: [[1, 0, 0], 1.45] }).run(head, worn, [[0, 0.06, 0.33, 0.035], [0.01, -0.1, 0.4, 0.05], [0.01, -0.15, 0.36, 0.03]], { k: 0.04 });
  for (const s of [1, -1]) { clay.lump(head, dark, [0.09 * s, 0.0, 0.38], [0.062, 0.05, 0.07], { cut: true, k: 0.03 }); head.ball([0.09 * s, -0.005, 0.34], [0.045, 0.035, 0.03], hole).ball([0.09 * s, -0.005, 0.365], [0.024, 0.017, 0.016], flame); } clay.run(head, dark, [[-0.07, -0.29, 0.38, 0.014], [0.0, -0.275, 0.4, 0.022], [0.08, -0.3, 0.38, 0.014]], { cut: true, k: 0.02 });
  // grief is patient: turf, headstones, and one arch of the chapel it knelt in
  clay.lump(chest, old, [0.06, 1.3, -0.42], [0.9, 0.42, 0.56], { k: 0.25 }).lump(chest, old, [-0.72, 1.12, -0.2], [0.42, 0.34, 0.44], { k: 0.2 });
  for (const [x, y, z, h, w, lx, lz, n] of [[0.52, 1.5, -0.46, 0.92, 0.25, 0.2, -0.3, 1], [-0.5, 1.46, -0.6, 1.15, 0.27, -0.16, -0.42, 2], [0.04, 1.52, -0.8, 0.7, 0.23, 0.05, -0.5, 3], [-0.92, 1.24, -0.3, 0.55, 0.2, -0.3, -0.2, 4]] as const) { clay.run(chest, worn, [[x, y - 0.2, z, w], [x + lx * h * 0.6, y + h * 0.55, z + lz * h * 0.55, w * 1.04], [x + lx * h, y + h * 0.88, z + lz * h * 0.88, w * 0.92]], { k: 0.05, firm: true, flat: [[0.15 * n - 0.3, 0.3, 1], 0.36] }); clay.lump(chest, old, [x, y - 0.02, z], [w * 1.3, 0.16, 0.24], { k: 0.12 }); }
  clay.run(chest, stone, [[0.86, 1.0, -0.62, 0.2], [0.98, 1.75, -0.72, 0.15], [0.8, 2.35, -0.78, 0.14], [0.36, 2.72, -0.8, 0.12], [0.16, 2.78, -0.8, 0.1]], { k: 0.08, firm: true }).lump(chest, stone, [0.97, 1.72, -0.72], [0.22, 0.09, 0.22], { k: 0.04 });
  for (const [x, y, z, h, r] of [[-0.62, 1.52, 0.02, 0.36, 0.085], [-0.8, 1.42, 0.12, 0.2, 0.075], [-0.46, 1.5, 0.2, 0.15, 0.07], [0.66, 1.46, 0.08, 0.26, 0.08], [0.82, 1.34, 0.16, 0.13, 0.07]] as const) candle(chest, x, y, z, h, r);
  chain(chest, [-0.9, 0.98, 0.56], [0.86, 0.94, 0.6], 0.62, 20, iron, 0.045);
  /** Arms too long for a man, in sleeves too long for the arms. The fingers have been broken off and worn down, some of them. */
  const arm = (s: number) => {
    const a = chest.joint([0.94 * s, 1.0, 0.14], [0.1, 0, 0.12 * s]), f = a.joint([0.26 * s, -0.92, 0.1], [-0.42, 0, -0.1 * s]), h = f.joint([0, -1.08, 0.06]);
    clay.run(a, stone, [[-0.2 * s, 0.1, -0.06, 0.46], [0.14 * s, -0.25, 0.0, 0.4], [0.26 * s, -0.92, 0.1, 0.27]], { k: 0.24 }).run(f, stone, [[0, 0.06, 0, 0.28], [0, -0.35, 0.02, 0.3], [0, -0.78, 0.0, 0.36]], { k: 0.16 }).run(f, fold, [[0.02 * s, -0.1, -0.2, 0.12], [0.05 * s, -0.6, -0.4, 0.15], [0.04 * s, -1.05, -0.62, 0.11], [0, -1.35, -0.7, 0.03]], { k: 0.16, flat: [[1, 0, 0], 0.6] }).run(f, fold, [[0.05 * s, -0.5, -0.18, 0.12], [0.08 * s, -0.95, -0.34, 0.12], [0.08 * s, -1.22, -0.4, 0.03]], { k: 0.12 });
    clay.lump(f, dark, [0, -1.04, 0.02], [0.25, 0.24, 0.25], { cut: true, k: 0.06 }); for (let i = 0; i < 4; i++) { const q = i * 1.4 + 0.4; clay.run(a, i % 2 ? fold : dark, [[Math.sin(q) * 0.3 + 0.02 * s, 0.06, Math.cos(q) * 0.3, 0.05], [Math.sin(q + 0.3) * 0.36 + 0.16 * s, -0.36, Math.cos(q + 0.3) * 0.34, 0.085], [Math.sin(q + 0.5) * 0.24 + 0.26 * s, -0.86, Math.cos(q + 0.5) * 0.24 + 0.1, 0.05]], { k: 0.07 }); }
    clay.run(f, worn, [[0, -0.7, 0.02, 0.15], [0, -1.08, 0.05, 0.14]], { k: 0.05 }).lump(h, worn, [0, -0.16, 0.0], [0.15, 0.24, 0.24], { k: 0.09 });
    for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.135, l = i === (s > 0 ? 2 : 0) ? 0.45 : 1; clay.run(h, worn, [[0, -0.26, z, 0.08], [0.05 * s, -0.48, z * 1.25, 0.068], ...(l < 1 ? [] : [[-0.05 * s, -0.68, z * 1.2, 0.058], [-0.17 * s, -0.74, z * 1.1, 0.04]] as [number, number, number, number][])], { k: 0.05 }); } clay.run(h, worn, [[-0.02 * s, -0.12, 0.2, 0.08], [-0.14 * s, -0.3, 0.3, 0.065], [-0.24 * s, -0.42, 0.24, 0.045]], { k: 0.06 }); return { a, f, h };
  };
  const L = arm(1), R = arm(-1), fist = R.h;
  // the spade, ground thin on one side from use
  const spade = fist.joint([0.03, -0.42, 0], [1.42, 0, 0]); spade.limb([[0.02, -1.3, 0], [0.06, -0.7, 0.02], [0.05, -0.1, 0.02], [-0.03, 0.6, 0], [0, 1.45, 0]], [0.07, 0.085, 0.09, 0.08, 0.1], oak);
  spade.plate([[-0.14, 1.2], [0.14, 1.2], [0.3, 1.42], [0.62, 1.5], [0.7, 1.9], [0.62, 2.3], [0.66, 2.5], [0.46, 2.84], [0.1, 3.0], [-0.34, 2.8], [-0.4, 2.45], [-0.5, 2.1], [-0.4, 1.5]], 0.08, iron, [0, 0, 0], [0, 1.57, 0]); spade.plate([[0.62, 1.52], [0.7, 1.55], [0.8, 1.9], [0.7, 2.3], [0.75, 2.52], [0.52, 2.94], [0.1, 3.12], [0.1, 2.98], [0.44, 2.82], [0.62, 2.48], [0.57, 2.3], [0.66, 1.9]], 0.03, mat('b0b0ac', 4), [0, 0, 0], [0, 1.57, 0]); spade.bar([0, 1.1, 0], [0, 1.5, 0], 0.15, 0.13, rust, 1, 8);
  // knees move under the cloth; the feet are only guessed at
  const legs = [1, -1].map((s) => { const l = root.joint([0.44 * s, 1.1, 0.2]), shin = l.joint([0.04 * s, -0.5, 0.24]); clay.run(l, stone, [[0, 0.05, 0, 0.36], [0.03 * s, -0.42, 0.24, 0.34]], { k: 0.3 }).run(shin, stone, [[0, 0, 0, 0.33], [0.02 * s, -0.35, 0.16, 0.3], [0.03 * s, -0.5, 0.3, 0.26]], { k: 0.3 }); for (let i = 0; i < 3; i++) clay.run(shin, worn, [[(0.02 + (i - 1) * 0.13) * s, -0.5, 0.42, 0.09], [(0.02 + (i - 1) * 0.16) * s, -0.54, 0.66 - Math.abs(i - 1) * 0.05, 0.06]], { k: 0.05 }); return { l, shin }; });
  const loose = limber([[head, 9, 0.5], [L.f, 9, 0.55], [chest, 13, 0.3], [fist, 13, 0.35], [L.h, 12, 0.4]]);
  return { root, w: 5, h: 4.4, foe: true, solid: true, pose(p) {
    const { chan, lift, hit, up, e, br, st } = doing(p), k = lift * (1 - hit), sag = 1 - e;
    hips.shift(0, -sag * 0.92 - hit * 0.24 + br * 0.015, hit * 0.42 - k * 0.2).bend(sag * 0.3 - k * 0.06 + hit * 0.2, -k * 0.34 + hit * 0.22, st * 0.08);
    chest.bend(sag * 0.62 - k * 0.3 + hit * 0.52 + br * 0.012 + st * 0.26, -k * 0.4 + hit * 0.42, st * Math.sin(p.t * 5) * 0.09);
    head.bend(sag * 0.7 + k * 0.2 - hit * 0.55 + st * 0.5, Math.sin(p.t * 0.7) * 0.22 * e * (1 - k) + k * 0.3, st * 0.3);
    R.a.bend(sag * 0.5 - k * 2.5 - hit * 0.95 + br * 0.02, 0, -0.1 * k); R.f.bend(-k * 0.5 - hit * 0.1 + sag * 0.3, 0, 0); fist.bend(-sag * 1.4 + k * 0.5 + (1 - k) * (1 - hit) * -0.18 + hit * 1.3, 0, 0);
    // out of the ground comes one stone fist, and then the rest of him leans on it
    const reach = Math.sin(Math.min(1, up * 1.6) * Math.PI); L.a.bend(sag * 0.5 - reach * 1.5 + k * 0.25 - hit * 0.35 - chan, 0, -0.12 * k); L.f.bend(-0.1 - reach * 0.4 + k * 0.1 + br * 0.03, 0, 0);
    for (const [i, { l, shin }] of legs.entries()) { const s = i ? -1 : 1; l.bend(-sag * 1.25 - hit * (i ? -0.22 : 0.62) + k * (i ? -0.1 : 0.12), s * 0.08, 0).shift(0, -sag * 0.6 - hit * 0.12, 0); shin.bend(sag * 1.3 + hit * (i ? 0.1 : 0.5), 0, 0); }
    loose(p.t);
  } };
}

/** The Hoard: a heap of pennies with claws, until somebody comes to help himself. */
function hoard(): Model {
  const skin = mat('5c4438', 7), belly = mat('8c6450', 7), claw = mat('b89c70', 8), coins = ['8c6028', 'a87830', '6c4824', 'c49840', '4c6c58', '7c5430'].map((c) => mat(c, 4)), dull = mat('54402c', 4);
  const root = new Joint(), hips = root.joint([0, 1.35, -0.7]), chest = hips.joint([0, 0.2, 0.7]), neck = chest.joint([0, 0.1, 1.05]), head = neck.joint([0, -0.12, 0.62]);
  const S1 = flesh(hips, skin, [[0, -0.3, -1.25, 0.5, 0.5], [0, 0.05, -0.75, 1.0, 0.95], [0, 0.3, -0.1, 1.28, 1.2], [0, 0.32, 0.55, 1.3, 1.22], [0, 0.26, 1.0, 1.1, 1.05]], { belly });
  const S2 = flesh(chest, skin, [[0, 0.1, -0.7, 1.15, 1.1], [0, 0.18, 0, 1.3, 1.2], [0, 0.12, 0.6, 1.16, 1.02], [0, 0, 1.12, 0.74, 0.7], [0, -0.02, 1.35, 0.5, 0.5]], { belly });
  const S3 = flesh(neck, skin, [[0, 0.02, -0.4, 0.68, 0.64], [0, 0, 0.1, 0.52, 0.5], [0, -0.08, 0.6, 0.36, 0.36]], { belly });
  const SH = flesh(head, skin, [[0, 0.02, -0.2, 0.32, 0.32], [0, 0.04, 0.12, 0.33, 0.32], [0, -0.05, 0.48, 0.2, 0.2], [0, -0.13, 0.86, 0.11, 0.1], [0, -0.17, 1.0, 0.07, 0.06]], { belly, fold: 0.012, folds: 9 });
  for (const s of [1, -1]) { head.ball([0.25 * s, 0.1, 0.28], [0.06, 0.05, 0.06], black).ball([0.275 * s, 0.11, 0.3], [0.035, 0.022, 0.035], flame).ball([0.045 * s, -0.12, 1.02], 0.022, black); carve(head, skin, [[0, 0.07, 0.05, -0.05], [0.16, 0.1, 0.05, -0.05], [0.24, 0.03, 0.02, -0.02]], [0.27 * s, 0.14, -0.06], [-0.5, 0, -0.7 * s], 7); }
  const tongue = head.joint([0, -0.2, 0.96]); tongue.limb([[0, 0, 0], [0.02, -0.12, 0.2], [0.08, -0.36, 0.28]], [0.028, 0.02, 0.006], mat('8c3438', 7));
  /** Overlapping coins, each tipped up off the skin so its edge catches the light. */
  const scale = (j: Joint, at: ReturnType<typeof flesh>, rows: number, u: [number, number], q: number, r: number, seed: number) => {
    for (let i = 0; i < rows; i++) { const n = Math.max(3, Math.round((q * 2) / (r * 1.05))); for (let k = 0; k <= n; k++) {
      const f = rnd(i * 31 + k * 7 + seed), g = rnd(i * 17 + k * 23 + seed * 3); if (g > 0.9) continue; const a = at(u[0] + (u[1] - u[0]) * ((i + (f - 0.5) * 0.4) / rows), ((k + (i % 2) * 0.5) / n - 0.5) * 2 * q), z = r * (0.62 + f * f * 0.85), n1 = a.n.clone().multiplyScalar(0.93).addScaledVector(a.t, 0.12 + g * 0.6).addScaledVector(new THREE.Vector3().crossVectors(a.n, a.t), (rnd(i * 5 + k * 41 + seed) - 0.5) * 0.7).normalize(), c = a.p.clone().addScaledVector(a.n, 0.05).addScaledVector(a.t, -r * 0.4), d = c.clone().addScaledVector(n1, 0.075), m = coins[Math.floor(rnd(i * 13 + k * 3 + seed * 5) ** 1.3 * coins.length)];
      j.bar(c.toArray() as V, d.toArray() as V, z, z, m, 1, 11); if (f > 0.35) j.bar(d.toArray() as V, d.addScaledVector(n1, 0.012).toArray() as V, z * 0.74, z * 0.7, dull, 1, 9);
    } }
  };
  scale(hips, S1, 9, [0.12, 0.97], 1.9, 0.33, 3); scale(chest, S2, 8, [0.12, 0.96], 1.75, 0.31, 9); scale(neck, S3, 6, [0.15, 0.95], 1.65, 0.19, 17); scale(head, SH, 5, [0.05, 0.5], 1.1, 0.115, 21);
  // what else was in the heap
  const box = hips.joint([0.34, 1.42, 0.2], [0.22, 0.5, -0.24]); box.box([0, 0.2, 0], [1.0, 0.62, 0.68], oak).box([0, 0.55, -0.03], [1.04, 0.14, 0.72], oak, [-0.16, 0, 0]); for (const x of [-0.34, 0.34]) box.box([x, 0.22, 0], [0.12, 0.68, 0.74], rust).box([x, 0.57, -0.03], [0.13, 0.17, 0.76], rust, [-0.16, 0, 0]); box.box([0, 0.36, 0.36], [0.2, 0.24, 0.07], brass).ball([0, 0.34, 0.4], 0.035, black);
  for (const [x, z, a] of [[-0.62, 0.1, 0.5], [-0.5, 0.75, 0.25]] as const) hips.bar([x, 0.9, z], [x * 1.7, 2.1, z - 0.4 * a], 0.075, 0.06, oak, 1, 6); hips.bar([-1.12, 1.72, -0.1], [-0.72, 1.78, 0.9], 0.055, 0.055, oak, 1, 6);
  chest.limb([[-0.6, 1.22, 0.1], [-0.72, 1.55, 0.02]], [0.16, 0.2], brass).ball([-0.72, 1.6, 0.02], [0.24, 0.09, 0.24], brass);
  // forelimbs that open strongrooms
  const arms = [1, -1].map((s) => {
    const a = chest.joint([0.92 * s, -0.1, 0.62]), f = a.joint([0.3 * s, -0.66, 0.16]), h = f.joint([0.02 * s, -0.72, 0.2]);
    const A = flesh(a, skin, [[-0.1 * s, 0.3, -0.1, 0.42, 0.5], [0.14 * s, -0.12, 0, 0.44, 0.48], [0.3 * s, -0.68, 0.16, 0.33, 0.34]]), F = flesh(f, skin, [[0, 0.16, -0.04, 0.32, 0.33], [0.02 * s, -0.26, 0.06, 0.4, 0.38], [0.02 * s, -0.74, 0.18, 0.32, 0.3]]);
    scale(a, A, 4, [0.08, 0.95], 1.7, 0.2, 31 + s); scale(f, F, 5, [0.1, 0.9], 1.7, 0.16, 41 + s);
    h.ball([0, -0.04, 0.06], [0.34, 0.2, 0.36], skin); for (const [x, l, r] of [[-0.2, 0.75, 0.095], [0, 1.05, 0.125], [0.2, 0.85, 0.105]]) tusk(h, [x, 0.02, 0.24], [x * 1.3, 0.12, 0.3 + l * 0.6], [x * 1.4, -0.24, 0.24 + l], r, claw); return { a, f, h };
  });
  const legs = [1, -1].map((s) => { const l = hips.joint([0.95 * s, -0.25, -0.2]); const A = flesh(l, skin, [[-0.1 * s, 0.3, 0, 0.5, 0.55], [0.12 * s, -0.2, 0.12, 0.5, 0.52], [0.16 * s, -0.7, -0.02, 0.32, 0.32], [0.16 * s, -0.98, 0.08, 0.32, 0.26]]); scale(l, A, 5, [0.1, 0.8], 1.6, 0.22, 51 + s); for (const x of [-0.18, 0, 0.18]) tusk(l, [0.16 * s + x, -0.98, 0.26], [0.16 * s + x * 1.2, -0.92, 0.5], [0.16 * s + x * 1.3, -1.12, 0.62], 0.075, claw); return l; });
  let prev: Joint = hips; const tail = [0, 1, 2, 3].map((i) => { const w = 0.62 - i * 0.13, j = prev.joint(i ? [0, 0, -0.68] : [0, -0.3, -1.12], [i ? 0.04 : 0.2, 0, 0]); prev = j; const A = flesh(j, skin, [[0, 0, 0.16, w, w * 0.62], [0, 0, -0.4, w * 0.92, w * 0.55], [0, 0, -0.82, w * 0.66, w * 0.34]]); scale(j, A, 4, [0.02, 0.92], 1.7, 0.25 - i * 0.03, 61 + i); return j; });
  const loose = limber([[neck, 9, 0.4], [head, 12, 0.5], [tongue, 14, 0.8], ...arms.map((a) => [a.h, 12, 0.4] as [Joint, number, number]), ...tail.map((j, i) => [j, 8 - i, 0.5] as [Joint, number, number])]);
  return { root, w: 5, h: 3.3, foe: true, solid: true, pose(p) {
    const { lift, hit, e, br, st, chan } = doing(p), k = lift * (1 - hit), curl = 1 - e;
    // asleep it is a mound: nose tucked in, tail wrapped over
    hips.shift(0, -curl * 0.62 + k * 0.3 - hit * 0.3 + br * 0.02, -k * 0.35 + hit * 0.5).bend(-k * 0.62 + hit * 0.16 - curl * 0.12, 0, st * Math.sin(p.t * 5) * 0.06);
    chest.bend(curl * 0.75 - k * 0.34 + hit * 0.14 + br * 0.015 + st * 0.12, Math.sin(p.t * 0.8) * 0.05 * e, 0); neck.bend(curl * 1.15 + k * 0.62 + hit * -0.35 + st * 0.4, Math.sin(p.t * 0.9) * 0.22 * e * (1 - k), 0); head.bend(curl * 0.9 + k * 0.3 + br * 0.03 + st * 0.2 - hit * 0.1, Math.sin(p.t * 1.3 - 1) * 0.16 * e, 0); tongue.bend(-0.4 + Math.sin(p.t * 6) * 0.3 * e, 0, Math.sin(p.t * 2.3) * 0.3);
    arms.forEach(({ a, f, h }, i) => { const s = i ? -1 : 1, off = 1 - (i ? 0.16 : 0); a.bend(curl * -0.5 - k * 0.95 * off - hit * 0.5 - chan, 0, s * (k * 0.42 + curl * -0.2)); f.bend(curl * -0.9 - k * 0.75 * off + hit * 0.42, 0, 0); h.bend(curl * 0.6 + k * 1.1 - hit * 0.1 + Math.sin(p.t * 1.7 + i) * 0.04, 0, 0); });
    legs.forEach((l, i) => l.bend(k * 0.55 + hit * -0.1 - curl * 0.3, (i ? 1 : -1) * -0.12, 0)); tail.forEach((j, i) => j.bend(curl * (i ? 0.2 : -0.1) + k * (i ? 0.02 : 0.45) , Math.sin(p.t * 1.1 - i * 0.7) * 0.13 * e + curl * 0.75, 0)); loose(p.t);
  } };
}

/** The Undertow: whatever fell off Tallow Quay, it swallowed; and then the end of the quay. */
function undertow(): Model {
  const skin = mat('38504c', 7), back = mat('223430', 7), belly = mat('9ca488', 7), gum = mat('6c2c34', 7), tooth = mat('c0b490', 8), weed = [mat('2c4c30', 10), mat('3c5430', 10), mat('1c3428', 10)], plank = mat('5c5040', 9, 0.3), copper = mat('3c7464', 4), glim = mat('70ffd8', 5), eye = mat('c89838', 5);
  const root = new Joint(), body = root.joint([0, 1.25, -0.4]);
  const B = flesh(body, skin, [[0, -0.62, -2.9, 0.42, 0.34], [0, -0.42, -2.1, 0.78, 0.66], [0, -0.05, -1.1, 1.18, 1.05], [0, 0.18, -0.2, 1.42, 1.2], [0, 0.12, 0.6, 1.36, 1.05], [0, 0.05, 1.1, 1.1, 0.8]], { back, belly, lump: 0.035, pitch: 2.4 });
  const head = body.joint([0, 0.2, 0.8]), jaw = head.joint([0, -0.42, 0]);
  const H = flesh(head, skin, [[0, 0.05, -0.4, 1.24, 0.78], [0, 0.12, 0.3, 1.36, 0.6], [0, 0.02, 0.95, 1.22, 0.4], [0, -0.1, 1.4, 0.92, 0.22], [0, -0.14, 1.56, 0.6, 0.08]], { back, belly: gum, lump: 0.035, pitch: 3 });
  flesh(jaw, skin, [[0, 0, -0.5, 1.16, 0.5], [0, -0.1, 0.3, 1.32, 0.34], [0, -0.08, 0.95, 1.22, 0.25], [0, 0.0, 1.46, 0.84, 0.15], [0, 0.04, 1.62, 0.5, 0.06]], { back: gum, belly, lump: 0.02 });
  for (let i = 0; i < 17; i++) { const q = (i / 16 - 0.5) * 2.7, x = Math.sin(q) * 1.16, z = 0.35 + Math.cos(q) * 1.12, l = 0.2 + rnd(i) * 0.24; tusk(head, [x, -0.12, z], [x * 1.03, -0.24, z + 0.03], [x * 0.97, -0.18 - l, z - 0.05], 0.055, tooth); if (i % 2) tusk(jaw, [x * 0.95, 0.1, z - 0.03], [x, 0.26, z + 0.02], [x * 0.96, 0.2 + l * 0.9, z - 0.04], 0.055, tooth); }
  jaw.ball([0, 0.13, 0.5], [0.62, 0.1, 0.8], gum);
  for (const s of [1, -1]) { head.ball([0.92 * s, 0.5, 0.62], [0.24, 0.2, 0.26], back).ball([1.03 * s, 0.52, 0.74], [0.1, 0.09, 0.1], black).ball([1.07 * s, 0.53, 0.79], [0.03, 0.045, 0.05], eye); head.ball([0.24 * s, 0.14, 1.42], [0.07, 0.05, 0.07], black); }
  const barbs = [[0.86, 0, 1.2, 1.5], [-0.86, 0, 1.2, 1.5], [0.42, -0.02, 1.5, 0.95], [-0.42, -0.02, 1.5, 0.95]].map(([x, y, z, l]) => { const a = head.joint([x, y, z]), b = a.joint([Math.sign(x) * l * 0.32, -l * 0.18, l * 0.22]); a.limb([[0, 0, 0], [Math.sign(x) * l * 0.2, 0.05, l * 0.14], [Math.sign(x) * l * 0.32, -l * 0.18, l * 0.22]], [0.075, 0.06, 0.05], back); b.limb([[0, 0, 0], [Math.sign(x) * l * 0.1, -l * 0.35, l * 0.04], [Math.sign(x) * l * 0.02, -l * 0.62, -l * 0.02]], [0.05, 0.035, 0.008], back); return [a, b]; });
  coat(body, B, { n: 150, len: 0.6, w: 0.13, m: weed, u: [0.22, 0.95], q: [-1.7, 1.7], lift: 0.2, droop: 0.75, seed: 4 }); coat(head, H, { n: 46, len: 0.42, w: 0.1, m: weed, u: [0.05, 0.55], q: [-1.3, 1.3], lift: 0.2, droop: 0.7, seed: 6 });
  // the end of the quay
  const quay = body.joint([0.05, 0.92, -0.5], [-0.2, 0.22, 0.17]);
  for (const [x, z, h] of [[0.86, 0.62, 1.1], [-0.86, 0.62, 0.45], [0.86, -0.9, 0.6], [-0.86, -0.9, 1.7]]) quay.bar([x, -0.7, z], [x * 1.02, h, z], 0.15, 0.125, oak, 1, 8).bar([x * 1.02, h, z], [x * 1.02, h + 0.07, z], 0.15, 0.13, copper, 1, 8).bar([x, h * 0.62, z], [x, h * 0.62 + 0.17, z], 0.17, 0.17, rope, 1, 9);
  for (let i = 0; i < 8; i++) if (i !== 5 && i !== 2) quay.box([rnd(i + 3) * 0.7 - 0.35, 0.34 + rnd(i) * 0.05, -0.98 + i * 0.25], [2.1 + rnd(i * 3) * 0.5, 0.09, 0.21], plank, [rnd(i) * 0.1 - 0.05, rnd(i + 9) * 0.5 - 0.25, rnd(i * 2) * 0.24 - 0.12]); for (const x of [0.72, -0.72]) quay.box([x, 0.24, -0.1], [0.14, 0.16, 2.1], oak);
  quay.bar([-0.88, 1.6, -0.9], [-0.3, 1.86, -0.5], 0.05, 0.045, copper, 1, 6); const lamp = quay.joint([-0.3, 1.84, -0.5]); lamp.bar([0, 0, 0], [0, -0.2, 0], 0.015, 0.015, iron, 1, 4).bar([0, -0.2, 0], [0, -0.3, 0], 0.06, 0.17, copper, 1, 6).bar([0, -0.3, 0], [0, -0.58, 0], 0.115, 0.115, glim, 1, 6).bar([0, -0.58, 0], [0, -0.66, 0], 0.17, 0.12, copper, 1, 6); for (let i = 0; i < 4; i++) { const q = i * 1.571 + 0.78; lamp.bar([Math.cos(q) * 0.13, -0.3, Math.sin(q) * 0.13], [Math.cos(q) * 0.13, -0.6, Math.sin(q) * 0.13], 0.018, 0.018, copper, 1, 4); }
  chain(quay, [0.88, 0.9, 0.62], [0.88, 0.62, -0.9], 0.3, 12, rope, 0.04); chain(body, [1.1, 0.75, 0.6], [1.38, -0.7, -0.5], 0.2, 13, iron, 0.05);
  const arms = [1, -1].map((s) => {
    const a = body.joint([1.12 * s, -0.12, 0.66]), f = a.joint([0.56 * s, -0.36, 0.1]), h = f.joint([-0.02 * s, -0.66, 0.4]);
    flesh(a, skin, [[-0.2 * s, 0.1, -0.12, 0.46, 0.5], [0.2 * s, 0.02, 0, 0.42, 0.46], [0.56 * s, -0.36, 0.1, 0.3, 0.32]], { back, belly }); const F = flesh(f, skin, [[0, 0.12, -0.06, 0.3, 0.32], [0.06 * s, -0.26, 0.12, 0.36, 0.36], [-0.02 * s, -0.68, 0.38, 0.24, 0.24]], { back, belly }); coat(f, F, { n: 26, len: 0.4, w: 0.1, m: weed, u: [0.1, 0.7], lift: 0.2, droop: 0.8, seed: 8 + s });
    h.ball([0, 0, 0.1], [0.32, 0.15, 0.36], skin); for (const x of [-1.5, -0.5, 0.5, 1.5]) { const q = x * 0.36, e: V = [Math.sin(q) * 0.92, -0.07, 0.12 + Math.cos(q) * 0.82]; h.limb([[Math.sin(q) * 0.2, 0, 0.2], [Math.sin(q) * 0.55, 0.1, 0.12 + Math.cos(q) * 0.5], e], [0.11, 0.095, 0.07], skin); tusk(h, e, [e[0] * 1.15, 0.06, e[2] + 0.16], [e[0] * 1.2, -0.16, e[2] + 0.3], 0.065, tooth); if (x < 1.5) { const r = q + 0.36; h.plate([[Math.sin(q) * 0.15, Math.cos(q) * 0.2], [Math.sin(q) * 0.82, 0.12 + Math.cos(q) * 0.72], [Math.sin(q + 0.18) * 0.62, 0.1 + Math.cos(q + 0.18) * 0.56], [Math.sin(r) * 0.82, 0.12 + Math.cos(r) * 0.72], [Math.sin(r) * 0.15, Math.cos(r) * 0.2]], 0.03, back, [0, 0.02, 0], [Math.PI / 2, 0, 0]); } } return { a, f, h };
  });
  const tail = body.joint([0, -0.62, -2.8]), fin = tail.joint([0, 0.02, -0.75]); flesh(tail, skin, [[0, 0, 0.2, 0.42, 0.34], [0, 0, -0.4, 0.26, 0.28], [0, 0.02, -0.85, 0.12, 0.2]], { back, belly }); fin.plate([[0, 0.14], [-0.5, 0.62], [-1.0, 0.7], [-0.78, 0.3], [-1.05, 0.02], [-0.72, -0.12], [-0.8, -0.42], [-0.3, -0.36], [0, -0.14]], 0.05, back, [0, 0, 0], [0, -Math.PI / 2, 0]);
  const loose = limber([[head, 11, 0.35], [jaw, 13, 0.6], [lamp, 5, 0.9], [tail, 6, 0.4], [fin, 5, 0.6], ...barbs.flatMap(([a, b]) => [[a, 7, 0.7], [b, 5, 0.85]] as [Joint, number, number][]), ...arms.map((a) => [a.h, 13, 0.4] as [Joint, number, number])]);
  return { root, w: 5, h: 3.4, foe: true, solid: true, pose(p) {
    const { chan, lift, hit, e, br, st } = doing(p), k = lift * (1 - hit), low = 1 - e, gulp = chan * (0.85 + 0.15 * Math.sin(p.t * 9));
    body.shift(0, -low * 1.75 + k * 0.62 - hit * 0.3 + br * 0.03 - chan * 0.2, -k * 0.4 + hit * 0.7 - low * 0.4).bend(-low * 0.18 - k * 0.42 + hit * 0.12, Math.sin(p.t * 0.6) * 0.05 * e, st * Math.sin(p.t * 5) * 0.07 + br * 0.01);
    head.bend(-k * 0.3 + hit * 0.26 - gulp * 0.42 + br * 0.02 + st * 0.18, Math.sin(p.t * 0.8 + 1) * 0.12 * e * (1 - k), 0); jaw.bend(0.1 + br * 0.03 + k * 0.62 + gulp * 0.92 - hit * 0.06 + st * 0.25, 0, 0); quay.bend(0, 0, Math.sin(p.t * 1.1) * 0.012); lamp.bend(k * 0.4 - hit * 0.5, 0, Math.sin(p.t * 1.6) * 0.16);
    arms.forEach(({ a, f, h }, i) => { const s = i ? -1 : 1, o = i ? 1 : 0.72; a.bend(-k * 1.15 * o - low * 0.9 - hit * 0.2, 0, s * (k * 0.75 * o + low * 0.7 - chan * 0.08)); f.bend(-k * 0.5 + hit * 0.25 + low * 0.5, 0, s * k * -0.15); h.bend(k * 1.3 + low * -0.4 + chan * Math.sin(p.t * 20) * 0.03 - 0.05, 0, 0); });
    tail.bend(-0.1 + k * 0.5, Math.sin(p.t * 1.2) * 0.34, 0); fin.bend(0, Math.sin(p.t * 1.2 - 1.1) * 0.5, 0); barbs.forEach(([a, b], i) => { a.bend(Math.sin(p.t * 1.5 + i) * 0.12 - gulp * 0.7, 0, Math.sin(p.t * 1.1 + i * 2) * 0.12); b.bend(Math.sin(p.t * 1.5 + i - 0.9) * 0.2 - gulp * 0.5, 0, 0); }); loose(p.t);
  } };
}

/** The Rootstag: a beetle the vault grew over, or a stump that learnt to walk. It keeps the light for itself. */
function rootstag(): Model {
  const shell = mat('4a3020', 6), bark = mat('54422e', 9, 0.4), root_ = mat('6c5438', 9, 0.18), horn = mat('3c2820', 6), tip = mat('a8885c', 8), moss = [mat('3c5420', 10), mat('5c7028', 10), mat('28401c', 10)], cap = mat('a05c34', 7), gill = mat('70f0c8', 5), teal = mat('48d8b0', 5), glass = mat('ffd070', 5), eye = mat('ffb040', 5);
  const root = new Joint(), body = root.joint([0, 1.5, -0.3]);
  flesh(body, shell, [[0, -0.1, -2.3, 0.4, 0.3], [0, -0.05, -1.7, 1.0, 0.7], [0, 0, -0.7, 1.3, 0.85], [0, 0.02, 0.2, 1.12, 0.76]], { fold: 0.05, folds: 7 }); body.ball([0, 0.36, -0.9], [0.95, 0.42, 1.15], teal);
  const cases = [1, -1].map((s) => {
    const c = body.joint([0.06 * s, 0.62, 0.12], [0.03, 0, 0]), at = flesh(c, bark, [[0.4 * s, -0.12, 0.12, 0.42, 0.34], [0.62 * s, 0.02, -0.4, 0.68, 0.62], [0.68 * s, -0.02, -1.2, 0.74, 0.68], [0.52 * s, -0.24, -2.0, 0.54, 0.5], [0.28 * s, -0.5, -2.5, 0.2, 0.22]], { lump: 0.05, pitch: 2.6, round: 18 });
    // roots laid over it like veins on a leaf
    for (const [q0, q1, r] of [[-0.35, 0.15, 0.1], [0.35, 0.8, 0.085], [1.05, 1.5, 0.07], [-1.0, -0.6, 0.06]]) { const pts: V[] = [], rr: number[] = []; for (let i = 0; i <= 8; i++) { const a = at(0.05 + i * 0.115, (q0 + (q1 - q0) * (i / 8) + Math.sin(i * 1.7 + q0 * 5) * 0.1) * s); pts.push(a.p.addScaledVector(a.n, r * 0.25).toArray() as V); rr.push(r * (1.1 - i * 0.1)); } c.limb(pts, rr, root_); }
    coat(c, at, { n: 95, len: 0.26, w: 0.11, m: moss, u: [0.08, 0.9], q: [-1.1, 1.1], lift: 0.7, droop: 0.2, seed: 3 + s });
    for (const [u, q, r] of s > 0 ? [[0.36, 0.75, 0.36], [0.5, 1.0, 0.28], [0.66, 0.7, 0.3]] : [[0.3, 0.9, 0.26], [0.72, 0.6, 0.34]]) { const a = at(u, q * s), p = a.p.addScaledVector(a.n, 0.05); c.bar([p.x, p.y, p.z], [p.x, p.y + 0.07, p.z], r, r * 0.86, cap, 1, 10).bar([p.x, p.y - 0.045, p.z], [p.x, p.y, p.z], r * 0.8, r * 0.94, gill, 1, 10); } return c;
  });
  // a small grove that has not been told
  const grove = cases[0].joint([0.5, 0.56, -0.7]); for (const [x, z, h, r] of [[0, 0, 1.0, 0.36], [0.34, 0.3, 0.6, 0.24], [-0.24, 0.36, 0.42, 0.2]]) grove.limb([[x, -0.1, z], [x + 0.06, h * 0.5, z - 0.03], [x, h, z]], [0.085, 0.06, 0.05], tip).bar([x, h - 0.03, z], [x, h + 0.02, z], r * 0.86, r, gill, 1, 11).bar([x, h + 0.02, z], [x, h + r * 0.36, z], r, r * 0.66, cap, 1, 11).bar([x, h + r * 0.36, z], [x, h + r * 0.6, z], r * 0.66, r * 0.12, cap, 1, 11);
  const thorax = body.joint([0, 0.06, 0.35]); const T = flesh(thorax, shell, [[0, 0.1, -0.35, 1.08, 0.78], [0, 0.16, 0.15, 1.22, 0.8], [0, 0.02, 0.65, 0.86, 0.6], [0, -0.06, 0.85, 0.5, 0.4]], { lump: 0.035, pitch: 3 }); coat(thorax, T, { n: 90, len: 0.34, w: 0.12, m: moss, u: [0.06, 0.62], q: [-1.4, 1.4], lift: 0.5, droop: 0.4, seed: 12 });
  const head = thorax.joint([0, -0.12, 0.85]); flesh(head, horn, [[0, 0.02, -0.2, 0.5, 0.36], [0, 0.03, 0.22, 0.48, 0.32], [0, -0.05, 0.52, 0.3, 0.2]], {}); for (const s of [1, -1]) { head.ball([0.42 * s, 0.05, 0.26], [0.1, 0.09, 0.12], black).ball([0.47 * s, 0.07, 0.31], [0.05, 0.035, 0.05], eye); head.limb([[0.14 * s, -0.12, 0.45], [0.2 * s, -0.3, 0.62], [0.08 * s, -0.42, 0.66]], [0.06, 0.045, 0.015], horn); }
  // antlers: jaws in the beetle, roots in the vault, both at once here
  const jaws = [1, -1].map((s) => {
    const a = head.joint([0.32 * s, 0.1, 0.38]); a.limb([[0, 0, 0], [0.5 * s, 0.16, 0.42], [0.82 * s, 0.52, 1.0], [0.72 * s, 0.98, 1.5], [0.34 * s, 1.3, 1.78]], [0.23, 0.2, 0.17, 0.12, 0.05], root_); a.limb([[0.34 * s, 1.3, 1.78], [0.2 * s, 1.36, 1.86]], [0.05, 0.01], tip);
    for (const [b, c, d, r] of [[[0.62 * s, 0.26, 0.6], [0.4 * s, 0.4, 0.95], [0.16 * s, 0.36, 1.16], 0.11], [[0.83 * s, 0.56, 1.04], [1.2 * s, 0.98, 1.05], [1.26 * s, 1.5, 0.9], 0.12], [[0.78 * s, 0.8, 1.3], [0.6 * s, 1.3, 1.24], [0.7 * s, 1.72, 1.06], 0.1], [[0.7 * s, 1.0, 1.52], [0.44 * s, 0.9, 1.84], [0.16 * s, 0.98, 1.98], 0.085], [[1.2 * s, 1.1, 1.02], [1.5 * s, 1.24, 1.16], [1.66 * s, 1.5, 1.14], 0.06]] as [V, V, V, number][]) tusk(a, b, c, d, r, root_);
    const jar = a.joint([1.18 * s, 1.1, 1.02]); jar.bar([0, 0, 0], [0, -0.26, 0], 0.014, 0.014, rope, 1, 4).bar([0, -0.26, 0], [0, -0.34, 0], 0.1, 0.1, brass, 1, 7).bar([0, -0.34, 0], [0, -0.62, 0], 0.15, 0.13, glass, 1, 8); if (s > 0) { jar.position.set(0.76, 0.86, 1.36); jar.home.copy(jar.position); } for (const [x, y, z] of [[0.75, 0.42, 0.85], [0.5, 0.17, 0.42]]) a.limb([[x * s, y - 0.1, z], [x * s * 1.06, y - 0.38, z + 0.04], [x * s, y - 0.62, z]], [0.05, 0.035, 0.005], moss[0], 0.4); return { a, jar };
  });
  const legs = ([[0.92, 0.55, 0.9, 1.35, 1.25], [1.0, -0.35, 0.05, 1.5, 0.9], [0.95, -1.1, -0.85, 1.45, 0.95]] as const).flatMap(([x, z, dz, reach, k], n) => [1, -1].map((s) => {
    const l = body.joint([x * s, -0.12, z]), f = l.joint([reach * 0.46 * s, 0.4, dz * 0.4]), y = -1.72; l.limb([[-0.15 * s, 0, 0], [reach * 0.22 * s, 0.28, dz * 0.2], [reach * 0.46 * s, 0.4, dz * 0.4]], [0.24 * k, 0.2 * k, 0.2 * k], n ? root_ : bark);
    f.limb([[0, 0, 0], [reach * 0.2 * s, y * 0.42, dz * 0.24], [reach * 0.24 * s, y * 0.8, dz * 0.3], [reach * 0.32 * s, y, dz * 0.45 + 0.1]], [0.2 * k, 0.22 * k, 0.15 * k, 0.09], n ? root_ : bark); for (let i = 0; i < 3; i++) tusk(f, [reach * 0.18 * s, y * (0.3 + i * 0.18), dz * 0.2], [reach * 0.36 * s, y * (0.34 + i * 0.18), dz * 0.2], [reach * 0.42 * s, y * (0.46 + i * 0.18), dz * 0.26], 0.06, tip); for (const x of [-1, 0, 1]) tusk(f, [reach * 0.32 * s, y, dz * 0.45 + 0.1], [reach * 0.32 * s + x * 0.16, y + 0.1, dz * 0.45 + 0.32], [reach * 0.32 * s + x * 0.24, y - 0.06, dz * 0.45 + 0.5], 0.07, tip); return { l, f, s, n };
  }));
  const loose = limber([[head, 10, 0.4], [thorax, 11, 0.3], ...cases.map((c) => [c, 12, 0.6] as [Joint, number, number]), [grove, 6, 0.8], ...jaws.flatMap(({ a, jar }) => [[a, 12, 0.4], [jar, 5, 0.9]] as [Joint, number, number][])]);
  return { root, w: 5, h: 3.6, foe: true, solid: true, pose(p) {
    const { chan, lift, hit, e, br, st } = doing(p), k = lift * (1 - hit), low = 1 - e, open = chan * (0.9 + 0.1 * Math.sin(p.t * 22)) + low * 0 + k * 0.14;
    body.shift(0, -low * 1.25 + k * 0.5 - hit * 0.36 + br * 0.03 + chan * 0.12, -k * 0.4 + hit * 0.8).bend(-k * 0.55 + hit * 0.2 - chan * 0.12 + low * 0.08, Math.sin(p.t * 0.7) * 0.04 * e, st * Math.sin(p.t * 5) * 0.08);
    thorax.bend(-k * 0.12 + hit * 0.12 + low * 0.2, 0, 0); head.bend(-k * 0.35 + hit * 0.32 + low * 0.55 + br * 0.03 + st * 0.3, Math.sin(p.t * 0.9) * 0.2 * e * (1 - k), 0); cases.forEach((c, i) => c.bend(open * 0.62, (i ? 1 : -1) * -open * 0.62, (i ? -1 : 1) * -open * 0.36)); grove.bend(br * 0.03 - hit * 0.2, 0, Math.sin(p.t * 1.3) * 0.04);
    jaws.forEach(({ a, jar }, i) => { const s = i ? -1 : 1; a.bend(-k * 0.16 + hit * 0.1, s * (k * 0.22 - hit * 0.24 + Math.sin(p.t * 1.4) * 0.03 + chan * 0.1), 0); jar.bend(k * 0.8 - hit * 0.5, 0, Math.sin(p.t * 1.9 + i) * 0.2); });
    for (const { l, f, s, n } of legs) { const q = Math.sin(p.t * 1.7 + n * 2 + s) * 0.03; l.bend(n ? k * 0.5 : -k * 0.75 * (s > 0 ? 1 : 0.8) - hit * 0.2, 0, s * (low * 0.72 + q + (n ? 0 : k * 0.35))); f.bend(n ? 0 : -k * 0.5 + hit * 0.2, 0, s * (-low * 0.35 - q + (n ? -k * 0.1 : k * 0.55))); } loose(p.t);
  } };
}

/** Wreck Crab: lives in the half of the boat that did not sink. */
function crab(): Model {
  const shell = mat('6c4034', 6), dark = mat('3c2828', 6), under = mat('a88c6c', 6), hull = mat('5c5444', 9, 0.32), rib = mat('3c3028', 9), paint = mat('3c6460', 9, 0.1), weed = [mat('2c4c34', 10), mat('4c6c3c', 10)], barn = mat('a8a490', 8), tip = mat('2c2020', 6), eye = mat('ffd880', 5);
  const root = new Joint(), body = root.joint([0, 0.72, 0]); flesh(body, shell, [[0, 0, -0.62, 0.5, 0.2], [0, 0.04, -0.2, 0.92, 0.36], [0, 0.03, 0.3, 0.98, 0.34], [0, -0.05, 0.66, 0.62, 0.2]], { back: dark, belly: under, lump: 0.03, pitch: 5 });
  // clinker-built, keel up, one side stove in
  const boat = body.joint([0.04, 0.3, -0.16], [0.24, 0.16, -0.07]), B = flesh(boat, rib, [[-1.62, 0.12, 0, 0.05, 0.12], [-1.2, 0.12, 0, 0.44, 0.44], [-0.4, 0.12, 0, 0.7, 0.62], [0.5, 0.12, 0, 0.7, 0.62], [1.15, 0.12, 0, 0.52, 0.52], [1.36, 0.12, 0, 0.44, 0.46]], { round: 14 });
  for (const s of [1, -1]) for (let r = 0; r < 6; r++) { const q = s * (0.14 + r * 0.29), last = s < 0 && (r === 2 || r === 3) ? 0.5 : 0.985, pts: V[] = []; for (let i = 0; i <= 8; i++) { const a = B(0.02 + (last - 0.02) * (i / 8), q); pts.push(a.p.addScaledVector(a.n, 0.03 + r * 0.008).toArray() as V); } for (let i = 0; i < 8; i++) { const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), up = B(0.5, q).n; boat.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [len * 1.04, 0.05, 0.21], r === 5 ? paint : hull, [Math.atan2(up.z, up.y), Math.atan2(-(b[2] - a[2]), b[0] - a[0]), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))]); } }
  boat.limb([[-1.64, 0.1, 0], [-1.3, 0.58, 0], [-0.4, 0.78, 0], [0.5, 0.78, 0], [1.38, 0.62, 0]], [0.06, 0.06, 0.06, 0.06, 0.06], rib); coat(boat, B, { n: 34, len: 0.4, w: 0.09, m: weed, u: [0.1, 0.9], q: [0.7, 1.7], lift: 0.2, droop: 0.8, seed: 5 });
  for (let i = 0; i < 26; i++) { const a = B(0.15 + rnd(i) * 0.75, 0.3 + rnd(i + 40) * 1.3), p = a.p.clone().addScaledVector(a.n, 0.04), t = p.clone().addScaledVector(a.n, 0.09); boat.bar(p.toArray() as V, t.toArray() as V, 0.05 + rnd(i * 3) * 0.035, 0.025, barn, 1, 6); }
  // the anchor nobody was using
  chain(boat, [0.9, 0.55, 0.36], [1.2, -0.12, 0.62], 0.1, 7, rust, 0.035); const an = boat.joint([1.2, -0.1, 0.64]); an.bar([0, 0, 0], [0, -0.5, 0], 0.045, 0.055, rust, 1, 6).bar([-0.16, -0.08, 0], [0.16, -0.08, 0], 0.03, 0.03, rust, 1, 5); for (const s of [1, -1]) an.limb([[0, -0.5, 0], [0.17 * s, -0.45, 0], [0.27 * s, -0.27, 0]], [0.055, 0.045, 0.02], rust);
  const eyes = [1, -1].map((s) => { const j = body.joint([0.2 * s, 0.14, 0.66]); j.limb([[0, 0, 0], [0.05 * s, 0.16, 0.1], [0.07 * s, 0.32, 0.12]], [0.045, 0.035, 0.05], shell).ball([0.07 * s, 0.36, 0.13], [0.075, 0.085, 0.075], black).ball([0.085 * s, 0.38, 0.19], 0.025, eye); j.limb([[-0.1 * s, -0.12, 0.08], [-0.08 * s, -0.24, 0.12]], [0.05, 0.02], under); return j; });
  const claw = (s: number, k: number) => { const a = body.joint([0.72 * s, -0.02, 0.42]), f = a.joint([0.4 * s * k, 0.02, 0.32 * k]), h = f.joint([-0.14 * s * k, 0.02, 0.36 * k]), t = h.joint([0.1 * s * k, 0.14 * k, 0.18 * k]); a.limb([[-0.1 * s, 0, -0.1], [0.4 * s * k, 0.02, 0.32 * k]], [0.17 * k, 0.17 * k], shell); f.limb([[0, 0, 0], [-0.14 * s * k, 0.02, 0.36 * k]], [0.17 * k, 0.15 * k], shell);
    flesh(h, shell, [[0, 0, -0.08 * k, 0.12 * k, 0.14 * k], [0, 0, 0.2 * k, 0.27 * k, 0.33 * k], [0, -0.06 * k, 0.5 * k, 0.22 * k, 0.24 * k], [0, -0.13 * k, 0.86 * k, 0.09 * k, 0.09 * k], [0, -0.09 * k, 1.04 * k, 0.03 * k, 0.03 * k]], { back: dark, belly: under, lump: 0.03 * k, pitch: 6 }); flesh(t, dark, [[0, 0.02, 0, 0.13 * k, 0.12 * k], [0, 0.14 * k, 0.3 * k, 0.12 * k, 0.11 * k], [0, 0.08 * k, 0.64 * k, 0.07 * k, 0.07 * k], [0, -0.06 * k, 0.84 * k, 0.02, 0.02]], {}); for (let i = 0; i < 5; i++) { h.ball([0, 0.05 * k - i * 0.02, (0.5 + i * 0.09) * k], 0.045 * k, barn); t.ball([0, 0.02 * k - i * 0.01, (0.3 + i * 0.1) * k], 0.04 * k, barn); tusk(h, [0.2 * s * k, 0.1 - i * 0.03, (0.05 + i * 0.12) * k], [0.28 * s * k, 0.12, (0.08 + i * 0.12) * k], [0.31 * s * k, 0.1, (0.14 + i * 0.12) * k], 0.035 * k, tip); } return { a, f, h, t }; };
  const big = claw(1, 1.35), small = claw(-1, 0.85);
  const legs = [1, -1].flatMap((s) => [0.5, 0.05, -0.45].map((q, n) => { const l = body.joint([0.78 * s, -0.04, 0.1 - n * 0.26]), f = l.joint([0.46 * s, 0.24, q * 0.42]); l.limb([[0, 0, 0], [0.46 * s, 0.24, q * 0.42]], [0.13, 0.115], shell); f.limb([[0, 0, 0], [0.3 * s, -0.32, q * 0.3], [0.38 * s, -0.9, q * 0.44]], [0.115, 0.095, 0.015], shell); return { l, f, s, n }; }));
  const loose = limber([[an, 6, 0.85], [boat, 14, 0.5], ...eyes.map((j) => [j, 11, 0.7] as [Joint, number, number]), [big.h, 13, 0.4], [big.t, 16, 0.5], [small.h, 13, 0.4]]);
  return { root, w: 3.6, h: 1.9, foe: true, solid: true, pose(p) {
    const { lift, hit, e, br, st } = doing(p), k = lift * (1 - hit), low = 1 - e, on = p.anim === 'walk' ? 1 : 0;
    body.shift(Math.sin(p.t * 0.9) * 0.05, -low * 0.5 + br * 0.02 + k * 0.2 - hit * 0.1, hit * 0.3 - k * 0.15).bend(-k * 0.32 + hit * 0.16, k * 0.2 - hit * 0.25, st * Math.sin(p.t * 6) * 0.1); boat.bend(low * 0.12, 0, br * 0.01); an.bend(k * 0.4, 0, Math.sin(p.t * 1.6) * 0.14); eyes.forEach((j, i) => j.bend(low * 1.3 + st * 0.5, 0, Math.sin(p.t * 1.7 + i * 2) * 0.14));
    big.a.bend(-k * 0.95 - hit * 0.05 + low * 0.2, hit * -0.5 + 0.15 - low * 0.5, k * 0.3); big.f.bend(-k * 0.45, -hit * 0.25 - low * 0.5, 0); big.h.bend(-k * 0.35 + hit * 0.35 + br * 0.03, 0, 0); big.t.bend(-0.12 - k * 0.6 + hit * 0.2 - Math.max(0, Math.sin(p.t * 2.3)) * 0.1, 0, 0); small.a.bend(-k * 0.2 + br * 0.05, -0.25 + hit * 0.5 + low * 0.5, 0); small.t.bend(-0.1 - Math.max(0, Math.sin(p.t * 3.1)) * 0.3, 0, 0); small.f.bend(0, Math.sin(p.t * 1.2) * 0.08 + low * 0.4, 0);
    for (const { l, f, s, n } of legs) { const w = Math.sin(p.walk + n * 2.1 + s) * on; l.bend(0, w * 0.35, s * (low * 0.55 + Math.max(0, w) * 0.3 + Math.sin(p.t * 1.7 + n) * 0.03)); f.bend(0, 0, s * (-low * 0.45 - br * 0.02)); } loose(p.t);
  } };
}

/** Loose Ceiling: came through the wall, and brought some of the roof. */
function mole(): Model {
  const pelt = stuff('54443c', 'fur', { under: '74584a' }), dark = stuff('3c3234', 'fur'), dust = stuff('685a4e', 'fur'), bare = stuff('a06c5c', 'hide', { under: 'b88070' }), raw = stuff('8c4c44', 'hide'), nail = stuff('b09870', 'horn'), slate = stuff('746458', 'stone', { moss: 0.2 }), seam = stuff('a87038', 'stone'), prop = stuff('7c5838', 'wood');
  const root = new Joint(), body = root.joint([0, 1.2, -0.25]), head = body.joint([0.04, -0.02, 1.06]), nose = head.joint([0, -0.24, 0.66]), jaw = head.joint([0, -0.24, 0.12]), clay = new Clay(root, 0.036);
  // one line of weight: a small rump, a hollow behind the ribs, then everything piled over the shoulders
  const back: [number, number, number, number][] = [[0.02, -0.42, -1.3, 0.26], [0, -0.2, -1.02, 0.46], [0, 0.04, -0.6, 0.5], [0, 0.18, -0.12, 0.66], [0.02, 0.26, 0.36, 0.74], [0.03, 0.12, 0.8, 0.5], [0.04, 0.0, 1.06, 0.36]]; clay.run(body, pelt, back);
  clay.lump(body, pelt, [0, -0.34, -0.02], [0.5, 0.34, 0.56], { k: 0.34 }).lump(body, dark, [0.46, 0.34, 0.36], [0.4, 0.46, 0.44], { k: 0.26, turn: [0, 0, -0.3] }).lump(body, dark, [-0.5, 0.3, 0.38], [0.42, 0.48, 0.48], { k: 0.26, turn: [0, 0, 0.3] }).lump(body, pelt, [0.36, -0.36, -0.98], [0.3, 0.42, 0.4], { k: 0.2 }).lump(body, pelt, [-0.36, -0.38, -0.92], [0.32, 0.42, 0.42], { k: 0.2 });
  clay.mane(body, [dark, dust, pelt], back, { n: 58, len: 0.52, r: 0.085, u: [0.1, 0.86], q: [-2.5, 2.5], lift: 0.3, droop: 0.9, seed: 2 }).mane(body, [dust, pelt], back, { n: 22, len: 0.56, r: 0.1, u: [0.74, 0.97], q: [-2.9, 2.9], lift: 0.45, droop: 1, seed: 5 });
  const skull: [number, number, number, number][] = [[0, 0.02, -0.2, 0.36], [0, 0.0, 0.12, 0.33], [0, -0.1, 0.42, 0.22], [0, -0.22, 0.66, 0.14]]; clay.run(head, pelt, skull).lump(head, dark, [0.2, 0.1, 0.1], [0.17, 0.15, 0.26], { k: 0.12, turn: [0.3, 0, 0] }).lump(head, dark, [-0.2, 0.09, 0.12], [0.17, 0.15, 0.26], { k: 0.12, turn: [0.3, 0, 0] }).lump(head, dust, [0.15, -0.2, 0.36], [0.12, 0.11, 0.2], { k: 0.08 }).lump(head, dust, [-0.15, -0.2, 0.36], [0.12, 0.11, 0.2], { k: 0.08 }).mane(head, [dust, dark], skull, { n: 20, len: 0.34, r: 0.06, u: [0.02, 0.5], q: [-3, 3], lift: 0.4, droop: 0.8, seed: 9 });
  // it has not needed eyes. There is a fold where one was, and a scar where the other was
  clay.run(head, dark, [[0.13, 0.08, 0.44, 0.02], [0.21, 0.05, 0.36, 0.045], [0.27, -0.02, 0.26, 0.025]], { cut: true, k: 0.05 }).run(head, raw, [[-0.06, 0.14, 0.42, 0.018], [-0.16, 0.06, 0.38, 0.038], [-0.23, -0.1, 0.36, 0.014]], { k: 0.025 });
  clay.run(nose, bare, [[0, 0.02, -0.12, 0.15], [0, 0.03, 0.06, 0.125], [0, 0.06, 0.2, 0.135], [0, 0.07, 0.25, 0.11]], { k: 0.07 }).lump(nose, bare, [0.075, 0.04, 0.24], [0.07, 0.08, 0.07], { k: 0.05 }).lump(nose, bare, [-0.075, 0.04, 0.24], [0.07, 0.08, 0.07], { k: 0.05 }).lump(nose, raw, [0.07, 0.03, 0.31], [0.028, 0.04, 0.05], { cut: true, k: 0.03 }).lump(nose, raw, [-0.07, 0.03, 0.31], [0.028, 0.04, 0.05], { cut: true, k: 0.03 });
  clay.run(jaw, dark, [[0, 0.0, -0.12, 0.25], [0, -0.1, 0.16, 0.17], [0, -0.14, 0.44, 0.09]], { k: 0.05, flat: [[0, 1, 0], 0.62] }).run(jaw, raw, [[0, -0.0, 0.04, 0.1], [0, -0.07, 0.38, 0.06]], { k: 0.03, flat: [[0, 1, 0], 0.5] }); for (const [x, l, z] of [[0.07, 0.2, 0.42], [-0.06, 0.13, 0.43]] as const) clay.run(head, nail, [[x, -0.3, z + 0.12, 0.036], [x * 1.1, -0.3 - l * 0.6, z + 0.16, 0.03], [x, -0.3 - l, z + 0.13, 0.01]], { k: 0.03, firm: true }); clay.run(jaw, nail, [[0.05, -0.09, 0.42, 0.03], [0.055, 0.0, 0.46, 0.022], [0.05, 0.06, 0.45, 0.008]], { k: 0.025, firm: true });
  // the roof it came through, healed in: hide has closed over the edge of the slab
  const load = body;
  clay.rock(load, slate, [0.1, 0.86, -0.1], [0.78, 0.3, 0.7], 3, { turn: [-0.3, 0.5, 0.2], faces: 12, k: 0.04 }).rock(load, slate, [-0.34, 0.62, -0.66], [0.42, 0.3, 0.44], 8, { turn: [-0.5, 1.2, 0.4] }).rock(load, seam, [0.5, 0.5, -0.64], [0.22, 0.18, 0.26], 5, { turn: [0.6, 0.4, 0] }).rock(load, slate, [-0.62, 0.72, 0.34], [0.22, 0.17, 0.26], 12, { turn: [0.2, 0.3, 0.6] });
  for (const [x, y, z, r] of [[0.7, 0.62, 0.2, 0.17], [0.7, 0.44, -0.3, 0.18], [-0.66, 0.5, -0.24, 0.18], [0.24, 0.92, 0.52, 0.15], [-0.3, 0.9, 0.56, 0.15], [0.06, 0.38, -1.0, 0.2]] as const) clay.lump(body, dark, [x, y, z], [r, r * 0.8, r], { k: 0.16 });
  clay.beam(load, prop, [-0.3, 0.5, 0.06], [-0.74, 1.66, 0.24], 0.12, 0.14, { snap: 0.08, seed: 3, roll: 0.3 }).beam(load, prop, [0.3, 0.6, -0.2], [0.72, 1.36, -0.42], 0.1, 0.115, { snap: 0.1, seed: 6 }).beam(load, prop, [-1.12, 1.76, 0.42], [1.24, 1.38, -0.62], 0.1, 0.12, { snap: 0.5, seed: 9, roll: 0.2 }).beam(load, prop, [0.0, 1.62, -0.06], [0.3, 0.86, 0.3], 0.05, 0.06, { snap: 0.3, seed: 12 });
  const lamp = load.joint([-1.02, 1.67, 0.39]); lamp.bar([0, 0.02, 0], [0.01, -0.13, 0], 0.012, 0.012, iron, 1, 4).bar([0, -0.12, 0], [0, -0.18, 0], 0.05, 0.095, rust, 1, 8).bar([0, -0.18, 0], [0, -0.36, 0], 0.07, 0.078, flame, 1, 8).bar([0, -0.36, 0], [0, -0.41, 0], 0.1, 0.085, rust, 1, 8); for (let i = 0; i < 4; i++) { const q = i * 1.571; lamp.bar([Math.cos(q) * 0.085, -0.17, Math.sin(q) * 0.085], [Math.cos(q) * 0.09, -0.37, Math.sin(q) * 0.09], 0.011, 0.011, rust, 1, 4); }
  /** Digging arms. They do not match: it favours the right, which has a claw gone and a wrist like a gatepost. */
  const arms = [1, -1].map((s) => {
    const g = s < 0 ? 1.14 : 1, a = body.joint([0.6 * s, 0.1, 0.4]), f = a.joint([0.42 * s, -0.5, 0.1]), h = f.joint([0.05 * s, -0.56, 0.3]);
    clay.run(a, dark, [[-0.2 * s, 0.2, -0.06, 0.42 * g], [0.18 * s, -0.04, 0.0, 0.37 * g], [0.42 * s, -0.5, 0.1, 0.25 * g]], { k: 0.3 }).lump(a, dark, [0.3 * s, -0.04, 0.12], [0.24, 0.34, 0.26], { k: 0.2, turn: [0, 0, 0.5 * s] }).run(a, dark, [[0.46 * s, -0.24, -0.1, 0.16], [0.62 * s, -0.4, -0.26, 0.09], [0.66 * s, -0.58, -0.38, 0.015]], { k: 0.14 });
    clay.run(f, pelt, [[-0.02 * s, 0.08, -0.06, 0.25 * g], [0.07 * s, -0.18, 0.08, 0.29 * g], [0.05 * s, -0.54, 0.28, 0.17 * g]], { k: 0.2 }).run(f, bare, [[0.05 * s, -0.46, 0.24, 0.17 * g], [0.05 * s, -0.58, 0.34, 0.18 * g]], { k: 0.08 });
    clay.mane(a, [dark, dust], [[0, 0.12, -0.04, 0.42 * g], [0.18 * s, -0.04, 0.0, 0.37 * g], [0.42 * s, -0.5, 0.1, 0.25 * g]], { n: 16, len: 0.4, r: 0.075, u: [0.1, 0.95], q: s > 0 ? [0.2, 3.6] : [-3.6, -0.2], flow: 0.7, lift: 0.3, droop: 0.5, seed: 11 + s }).mane(f, [dust, pelt], [[0, 0.08, -0.06, 0.25 * g], [0.07 * s, -0.18, 0.08, 0.29 * g], [0.05 * s, -0.5, 0.26, 0.18 * g]], { n: 13, len: 0.34, r: 0.065, u: [0.1, 0.92], q: [1.6, 4.7], flow: 0.6, lift: 0.35, droop: 0.5, seed: 21 + s });
    clay.lump(h, bare, [0, -0.04, 0.16], [0.36 * g, 0.17, 0.34 * g], { k: 0.14 }).lump(h, bare, [0.2 * s, 0.03, 0.04], [0.15, 0.13, 0.2], { k: 0.12 });
    for (let i = 0; i < 5; i++) {
      const q = (i - 2) * 0.35 + rnd(i + s * 3) * 0.1, S = Math.sin(q), K = Math.cos(q), gone = s < 0 && i === 3, l = (0.62 + (i === 2 ? 0.16 : i === 1 ? 0.12 : 0) - Math.abs(i - 2) * 0.1 + rnd(i * 5 + s) * 0.08) * g * (gone ? 0.4 : 1), w = (0.085 - Math.abs(i - 2) * 0.008) * g, x0 = S * 0.27 * g, z0 = 0.2 + K * 0.22 * g;
      clay.run(h, bare, [[S * 0.12, 0.02, 0.14 + K * 0.06, 0.11], [x0, 0.035, z0, w * 1.18], [x0 + S * 0.05, 0.01, z0 + K * 0.06, w * 1.1]], { k: 0.06 }).lump(h, bare, [x0 * 0.92, 0.07, z0 - 0.03], [w, 0.06, w], { k: 0.05 });
      clay.run(h, nail, [[x0, 0.0, z0, w], [x0 + S * l * 0.45, 0.07, z0 + K * l * 0.45, w * 0.92], [x0 + S * l * 0.82, 0.0, z0 + K * l * 0.82, w * (gone ? 0.8 : 0.55)], [x0 + S * l, -0.11, z0 + K * l, gone ? w * 0.7 : 0.014]], { k: 0.022, firm: true, flat: [[K, 0, -S], 1.25] });
    } return { a, f, h };
  });
  const legs = [1, -1].map((s) => { const l = body.joint([0.4 * s, -0.46, -0.98]); clay.run(l, pelt, [[0, 0.06, 0, 0.36], [0.12 * s, -0.2, 0.12, 0.26], [0.13 * s, -0.5, 0.0, 0.14]], { k: 0.2 }).run(l, bare, [[0.13 * s, -0.56, -0.06, 0.1], [0.15 * s, -0.63, 0.12, 0.12], [0.17 * s, -0.64, 0.28, 0.08]], { k: 0.08 }); for (let i = 0; i < 4; i++) { const x = 0.17 * s + (i - 1.5) * 0.07; clay.run(l, nail, [[x, -0.64, 0.3, 0.032], [x * 1.04, -0.63, 0.4, 0.026], [x * 1.08, -0.69, 0.47 - Math.abs(i - 1.5) * 0.02, 0.008]], { k: 0.02, firm: true }); } return l; });
  // a stub of a tail, for completeness
  const tail = body.joint([0.02, -0.44, -1.46]); clay.run(tail, bare, [[0, 0.04, 0.1, 0.13], [0.04, 0.0, -0.1, 0.075], [0.12, 0.05, -0.26, 0.02]], { k: 0.1 });
  const loose = limber([[head, 13, 0.5], [nose, 18, 0.6], [lamp, 6, 0.9], [jaw, 14, 0.5], [tail, 10, 0.7], ...arms.flatMap((a) => [[a.f, 13, 0.35], [a.h, 14, 0.45]] as [Joint, number, number][])]);
  return { root, w: 3.2, h: 2.5, foe: true, solid: true, pose(p) {
    const { lift, hit, e, br, st } = doing(p), k = lift * (1 - hit), low = 1 - e, on = p.anim === 'walk' ? 1 : 0, sniff = Math.max(0, Math.sin(p.t * 0.8)) * Math.sin(p.t * 9);
    body.shift(-0.05 + Math.sin(p.t * 0.7) * 0.03, -low * 1.35 + k * 0.42 - hit * 0.12 + br * 0.02, -k * 0.25 + hit * 0.42).bend(-k * 0.72 + hit * 0.14 - low * 0.5, 0.06 - k * 0.12 + hit * 0.16, -0.05 + Math.sin(p.t * 0.7) * 0.03 + k * 0.1 + st * Math.sin(p.t * 6) * 0.1); head.bend(-k * 0.16 - low * 0.3 + hit * 0.06 + br * 0.03 + st * 0.35, Math.sin(p.t * 0.9) * 0.34 * (1 - k), Math.sin(p.t * 0.6) * 0.1); nose.bend(sniff * 0.1 - 0.05, Math.sin(p.t * 5.3) * 0.08, 0); jaw.bend(0.04 + k * 0.62 + st * 0.2 + hit * 0.1, 0, 0); lamp.bend(k * 0.8 - hit, 0, Math.sin(p.t * 1.8) * 0.2); tail.bend(0, Math.sin(p.t * 2.7) * 0.3, 0);
    arms.forEach(({ a, f, h }, i) => { const s = i ? -1 : 1, w = Math.sin(p.walk + i * 3.14) * on, o = i ? 1 : 0.72; a.bend(-k * 1.2 * o - low * 1.2 * (i ? 0.7 : 1) + w * 0.6 - hit * 0.22 + (i ? -0.1 : 0.16), s * -0.08, s * (k * 0.5 * o + br * 0.02)); f.bend(-k * 0.55 * o + hit * 0.16 + (i ? 0.05 : -0.1), 0, 0); h.bend(k * 1.25 - low * 0.2 + (i ? 0.06 : -0.06) + hit * 0.06, s * 0.18, 0); }); legs.forEach((l, i) => l.bend(k * 0.66 + Math.sin(p.walk + i * 3.14 + 1.6) * on * 0.5 + (i ? 0.1 : -0.12), 0, 0)); loose(p.t);
  } };
}

/** Works a foe in clay: every body, limb and stone in it runs into the next under one skin. */
export const clayed = (make: () => Model, cell: number, warp = 0.1, hair = 0.4) => (): Model => { Clay.hand = { cell, warp, hair }; try { return make(); } finally { Clay.hand = null; } };

/** make, how much bigger than drawn, how far off it stands, how far the camera pulls back, and how high it looks. */
export interface Giant { make: () => Model; size: number; gap: number; zoom: number; look: number }
export const GIANTS: Partial<Record<FoeId, Giant>> = {
  watchman: { make: sexton, size: 1.42, gap: 4.9, zoom: 2.05, look: 2.1 }, ferryman: { make: clayed(undertow, 0.055), size: 1.5, gap: 5.6, zoom: 2.05, look: 1.7 },
  toad: { make: clayed(hoard, 0.055), size: 1.5, gap: 5.4, zoom: 2.05, look: 1.9 }, moth: { make: clayed(rootstag, 0.055), size: 1.4, gap: 5.7, zoom: 2.05, look: 1.9 },
  crab: { make: clayed(crab, 0.045), size: 1.25, gap: 3.5, zoom: 1.4, look: 1.2 }, cairn: { make: mole, size: 1.3, gap: 3.5, zoom: 1.4, look: 1.3 },
};
