import * as THREE from 'three';
import type { FoeId } from '../sim/data';
import { Clay, stuff } from './clay';
import { beast } from './frames/beast';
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
/** Sets a tool level with the world rather than with the hand: a planted spade, a pick on a shoulder. k: how much the tool decides, 0 leaves it to the wrist. */
export const settle = (tool: Joint, root: Joint, x: number, y: number, z: number, k: number) => { if (k <= 0) return; root.updateMatrixWorld(true); const q = new THREE.Quaternion(), w = new THREE.Quaternion(); tool.parent!.getWorldQuaternion(q).invert().multiply(root.getWorldQuaternion(w)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); tool.quaternion.slerp(q, k); };
/** Between these, smoothly from 0 to 1. */
export const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const candle = (j: Joint, x: number, y: number, z: number, h: number, r = 0.07) => { j.bar([x, y - 0.08, z], [x, y + h, z], r * 1.25, r, wax, 1, 7).bar([x, y + h, z], [x, y + h + r * 2.2, z], r * 0.55, 0.004, flame, 1, 5); for (let i = 0; i < 3; i++) { const q = i * 2.1 + x * 9; j.bar([x + Math.cos(q) * r, y + h * 0.9, z + Math.sin(q) * r], [x + Math.cos(q) * r * 1.25, y + h * (0.1 + 0.2 * i) - 0.1, z + Math.sin(q) * r * 1.25], r * 0.3, r * 0.45, wax, 1, 5); } };
export const chain = (j: Joint, a: V, b: V, sag: number, n: number, m = iron, r = 0.035) => { const at = (k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k]; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 0.86) / n); if (i % 2) j.bar(p, q, r * 1.7, r * 1.7, m, 0.35, 6); else j.bar(p, q, r * 0.9, r * 0.9, m, 1, 5); } };
export const skullAt = (j: Joint, at: V, s: number, turn: V = [0, 0, 0]) => { const k = j.joint(at, turn); k.ball([0, 0, 0], [s, s * 1.02, s * 1.15], pale).box([0, -s * 0.85, s * 0.45], [s * 1.05, s * 0.55, s * 0.8], pale); for (const x of [1, -1]) k.ball([x * s * 0.42, -s * 0.06, s * 1.02], [s * 0.21, s * 0.25, s * 0.18], black); };

/** The Sexton: the mourner off somebody's tomb, down from it at last, in the shroud he was given for the job. */
function sexton(): Model {
  const linen = stuff('86807e', 'cloth', { under: '4a3e3a' }), over = stuff('645e6a', 'cloth', { under: '3e3638' }), worn = stuff('b0a698', 'horn', { amp: 0.8 }), pit = stuff('3c343a', 'hide', { amp: 0.4 }), slab = stuff('8c8884', 'stone', { amp: 0.4, moss: 0.25 }), turf = stuff('5c5a4c', 'stone', { moss: 0.7 }), hand = mat('a89e8e', 8), cloth = mat('7c2018', 3), lining = mat('34100f', 3);
  // he stands on his right leg with the hip pushed out over it, the ribs lean back the other way, and the head goes ahead of the lot
  const root = new Joint(), clay = new Clay(root, 0.042, 0.05), hips = root.joint([0, 1.86, -0.08], [0.1, 0, 0]), belly = hips.joint([0, 0.3, 0], [0.16, 0, 0]), chest = belly.joint([0, 0.34, 0.0], [0.34, 0, 0]), neck = chest.joint([0, 0.74, 0.0], [0.5, 0, 0]), head = neck.joint([0, 0.34, 0.06], [-0.62, 0, 0]);
  const train = root.joint([0, 1.0, -0.3]), front = root.joint([0, 1.0, 0.2]), cape = chest.joint([0, 0.3, -0.3]);
  clay.body(hips, pit, [[0, -0.2, 0, 0.3, 0.22], [0, 0.0, 0, 0.36, 0.25], [0, 0.22, 0, 0.27, 0.2]], { k: 0.1 }).body(belly, pit, [[0, -0.1, 0, 0.27, 0.2], [0, 0.3, 0, 0.3, 0.22]], { k: 0.1 }).body(chest, pit, [[0, -0.1, 0, 0.32, 0.24], [0, 0.3, -0.03, 0.45, 0.32], [0, 0.6, -0.06, 0.42, 0.27], [0, 0.74, -0.04, 0.2, 0.18]], { k: 0.1 }).run(neck, worn, [[0, -0.05, 0, 0.13], [0, 0.2, 0.02, 0.1], [0, 0.38, 0.06, 0.11]], { k: 0.06 });
  for (const x of [0.06, -0.06]) clay.run(neck, worn, [[x * 0.6, -0.06, 0.12, 0.03], [x, 0.16, 0.11, 0.035], [x * 1.5, 0.36, 0.08, 0.03]], { k: 0.03 });
  // a long stone face, worn by weather to something like patience
  clay.run(head, worn, [[0, 0.3, -0.08, 0.2], [0, 0.16, 0.04, 0.22], [0, -0.04, 0.12, 0.17], [0, -0.26, 0.16, 0.115], [0, -0.36, 0.17, 0.08]], { k: 0.06, flat: [[1, 0, 0], 1.0] }).run(head, worn, [[-0.16, 0.13, 0.17, 0.035], [0, 0.11, 0.25, 0.05], [0.16, 0.12, 0.17, 0.035]], { k: 0.04 }).run(head, worn, [[0, 0.1, 0.24, 0.035], [0.012, -0.03, 0.32, 0.042], [0.012, -0.09, 0.3, 0.03]], { k: 0.03 }); for (const s of [1, -1]) clay.lump(head, worn, [0.14 * s, -0.05, 0.16], [0.055, 0.04, 0.07], { k: 0.05 }).lump(head, pit, [0.09 * s, 0.03, 0.25], [0.062, 0.05, 0.075], { cut: true, k: 0.025 }).lump(head, pit, [0.12 * s, -0.17, 0.22], [0.035, 0.09, 0.06], { cut: true, k: 0.05 }); clay.run(head, pit, [[-0.07, -0.21, 0.24, 0.012], [0.0, -0.195, 0.28, 0.017], [0.07, -0.22, 0.24, 0.012]], { cut: true, k: 0.015 });
  for (const s of [1, -1]) head.ball([0.09 * s, 0.03, 0.235], [0.03, 0.022, 0.02], flame);
  // one foot a step ahead, only the toes of it showing
  const legs = [1, -1].map((s) => { const l = root.joint([0.17 * s, 1.72, 0]), k = l.joint([0.02 * s, -0.82, 0.05]); clay.run(l, pit, [[0, 0.05, 0, 0.18], [0.02 * s, -0.4, 0.05, 0.14], [0.02 * s, -0.82, 0.05, 0.1]], { k: 0.1 }).run(k, worn, [[0, 0, 0, 0.1], [0, -0.3, -0.03, 0.095], [0, -0.74, -0.02, 0.055]], { k: 0.06 }).run(k, worn, [[0, -0.76, -0.08, 0.07], [0.01 * s, -0.8, 0.12, 0.075], [0.03 * s, -0.84, 0.26, 0.05]], { k: 0.05 }); for (let i = 0; i < 4; i++) clay.run(k, worn, [[(0.055 - i * 0.04) * s, -0.84, 0.26, 0.032], [(0.075 - i * 0.045) * s, -0.86, 0.37 - i * 0.02, 0.022]], { k: 0.02 }); return { l, k }; });
  // the shroud, belted, hanging straight from there to the floor and lying on it behind him
  const T = Math.PI * 2;
  clay.cloth(hips, linen, { nu: 150, nv: 30, closed: true, folds: 19, deep: 0.13, seed: 3, torn: 0.1, at: (u, v) => { const q = u * T, S = Math.sin(q), C = Math.cos(q), out = v ** 1.5, floor = Math.max(0, v - 0.9) * 2.4, rx = 0.33 + 0.1 * Math.min(1, v * 5) + 0.3 * out + floor * 0.35, rz = 0.24 + 0.1 * Math.min(1, v * 5) + 0.26 * out + floor * (C < 0 ? 0.9 : 0.25); return [S * rx, 0.16 - Math.min(v, 0.95) * 1.98, C * rz - out * 0.12 + 0.02 + Math.max(0, Math.cos((u - 0.07) * T)) ** 2 * Math.sin(Math.min(1, v * 1.15) * 2.6) * 0.26]; }, bones: (u, v) => { const C = Math.cos(u * T), S = Math.sin(u * T), d = ease(0.12, 0.8, v), side = ease(-0.35, 0.35, S), lap = d * (1.15 - v * 0.55) * (C > 0 ? 1.2 : 0.7); return [[hips, 1 - d], [C > 0 ? front : train, d * Math.abs(C) * 0.55], [legs[0].l, lap * side], [legs[1].l, lap * (1 - side)]] as [Joint, number][]; } });
  clay.cloth(chest, linen, { nu: 110, nv: 20, closed: true, folds: 13, deep: 0.075, seed: 5, held: 0.93, at: (u, v) => { const q = u * T, S = Math.sin(q), C = Math.cos(q), a = Math.min(1, v / 0.24), wide = 0.17 + 0.37 * Math.sin(a * 1.571), low = Math.max(0, (v - 0.24) / 0.76), sag = Math.sin(low * Math.PI) * 0.05; return [S * (wide - low * 0.2 + sag), 0.78 - (1 - Math.cos(a * 1.571)) * 0.2 - low * 1.24, C * (0.16 + 0.16 * a - low * 0.06 + sag) - 0.04 - (C > 0 ? 0 : 0.03)]; }, bones: (_u, v) => { const d = ease(0.35, 0.8, v), e = ease(0.75, 1, v); return [[chest, 1 - d], [belly, d * (1 - e)], [hips, e]]; } });
  { const belt: V[] = []; for (let i = 0; i <= 14; i++) { const q = (i / 14) * T; belt.push([Math.sin(q) * 0.385, 0.13 + Math.sin(q + 1) * 0.02, Math.cos(q) * 0.3 + 0.02]); } hips.limb(belt, belt.map(() => 0.034), rope); hips.limb([[0.16, 0.12, 0.3], [0.2, -0.1, 0.37], [0.18, -0.5, 0.42]], [0.032, 0.026, 0.03], rope).limb([[0.13, 0.12, 0.31], [0.11, -0.16, 0.38], [0.13, -0.72, 0.46]], [0.03, 0.024, 0.028], rope); for (const [x, y, z] of [[0.18, -0.55, 0.42], [0.13, -0.78, 0.46]]) hips.bar([x, y + 0.06, z], [x, y - 0.12, z], 0.045, 0.06, rope, 1, 6); for (const [x, l] of [[-0.2, 0.2], [-0.15, 0.26], [-0.25, 0.16]]) hips.bar([x, 0.06, 0.32], [x * 1.05, 0.06 - l, 0.36], 0.018, 0.018, iron, 1, 5).box([x * 1.05 + 0.025, 0.06 - l + 0.03, 0.36], [0.06, 0.05, 0.02], iron); }
  // the mantle rides on the shoulder bones and falls clear of everything below them
  clay.cloth(chest, over, { nu: 130, nv: 26, folds: 12, deep: 0.16, seed: 8, torn: 0.3, at: (u, v) => { const q = 0.62 + u * (T - 1.24), S = Math.sin(q), C = Math.cos(q), a = Math.min(1, v / 0.3), low = Math.max(0, (v - 0.3) / 0.7), back = Math.max(0, -C), wide = 0.19 + 0.5 * Math.sin(a * 1.571); return [S * (wide + low * 0.13), 0.84 - (1 - Math.cos(a * 1.571)) * 0.26 - low * (0.62 + back * 0.95), C * (0.19 + 0.24 * a + low * 0.05) - 0.06 - low * back * 0.12]; }, bones: (u, v) => { const back = Math.max(0, -Math.cos(0.62 + u * (T - 1.24))), d = ease(0.35, 1, v) * back; return [[chest, 1 - d], [cape, d]]; } });
  chain(chest, [-0.2, 0.74, 0.22], [0.2, 0.74, 0.22], 0.16, 9, brass, 0.026);
  drape(chest, cloth, lining, 0.12, 0.15, 1.35, { at: [-0.16, 0.6, 0.36], turn: [-0.32, 0, 0.02], folds: 1.4, deep: 0.02, tear: 0.4, seed: 2 }); drape(chest, cloth, lining, 0.12, 0.14, 1.0, { at: [0.15, 0.6, 0.36], turn: [-0.32, 0, -0.04], folds: 1.4, deep: 0.02, tear: 0.6, seed: 5 });
  // the hood is one piece: stiff at the brow, empty at the crown where it falls back, slack where it meets the shoulders
  clay.cloth(head, over, { nu: 80, nv: 26, folds: 7, deep: 0.05, seed: 11, at: (u, v) => { const q = (u - 0.5) * 4.7, S = Math.sin(q), C = Math.cos(q), over_ = Math.max(0, C), low = ease(0.55, 1, v), r = 0.3 + 0.08 * Math.sin(Math.min(1, v * 1.5) * 1.571), z = 0.36 - v * 0.95 + low * 0.3 + (1 - v) * over_ * 0.08; return [S * r * (1 + low * 0.25), C * r * (1.12 - low * 0.8) + 0.06 - low * 0.62 + over_ ** 3 * 0.08 * Math.sin(v * 3) - (1 - over_) * 0.08 * (1 - v), z - over_ ** 2 * ease(0.5, 0.75, v) * (1 - low) * 0.22]; }, bones: (_u, v) => { const d = ease(0.6, 1, v); return [[head, 1 - d], [chest, d * 0.6], [neck, d * 0.4]]; } });
  // what he has been carrying: somebody's stone, roped on, and the turf that came with it
  clay.lump(chest, turf, [0.05, 0.62, -0.42], [0.4, 0.16, 0.2], { k: 0.12 }); clay.run(chest, slab, [[0.1, 0.42, -0.5, 0.36], [0.14, 0.8, -0.66, 0.37], [0.17, 1.02, -0.76, 0.33]], { k: 0.05, firm: true, flat: [[0.1, 0.36, 1], 0.3] }).run(chest, slab, [[-0.3, 0.5, -0.4, 0.09], [-0.42, 0.98, -0.52, 0.08], [-0.47, 1.22, -0.58, 0.085]], { k: 0.04, firm: true }).run(chest, slab, [[-0.62, 0.94, -0.52, 0.08], [-0.42, 0.98, -0.52, 0.075], [-0.28, 1.02, -0.52, 0.07]], { k: 0.04, firm: true });
  { const cord: V[] = [[-0.42, 0.5, 0.2], [-0.2, 0.74, 0.12], [0.02, 0.92, -0.46], [0.42, 0.84, -0.62], [0.46, 0.5, -0.5], [0.4, 0.2, 0.3], [0.05, 0.06, 0.42], [-0.3, 0.2, 0.36], [-0.42, 0.5, 0.2]]; chest.limb(cord, cord.map(() => 0.03), rope); }
  for (const [x, y, z, h, r] of [[-0.38, 0.72, -0.2, 0.24, 0.055], [-0.48, 0.66, -0.14, 0.13, 0.05], [0.44, 0.68, -0.2, 0.18, 0.055]] as const) candle(chest, x, y, z, h, r);
  /** Bare from the elbow down: two long bones, a wrist, and a gravedigger's hands. */
  const arm = (s: number) => {
    const a = chest.joint([0.44 * s, 0.56, -0.02], [-0.42, 0, 0.1 * s]), f = a.joint([0.06 * s, -0.78, 0], [-0.3, 0, 0]), h = f.joint([0, -0.8, 0.02]);
    clay.run(a, pit, [[-0.06 * s, 0.02, 0, 0.17], [0.03 * s, -0.3, 0.01, 0.12], [0.06 * s, -0.78, 0, 0.09]], { k: 0.12 }).run(f, worn, [[0, 0.03, -0.01, 0.095], [0.01 * s, -0.2, 0.0, 0.1], [0, -0.5, 0.01, 0.062], [0, -0.8, 0.02, 0.058]], { k: 0.05 }).run(f, worn, [[0.03 * s, -0.12, 0.05, 0.03], [0.02 * s, -0.45, 0.06, 0.024], [0, -0.78, 0.06, 0.03]], { k: 0.04 });
    clay.run(h, worn, [[0, 0.02, 0, 0.06], [0, -0.14, 0.01, 0.1], [0, -0.24, 0.01, 0.085]], { k: 0.04, flat: [[1, 0, 0], 0.6] }); const grip = s < 0 ? 1 : 0.35; for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.066, l = [0.85, 1, 0.95, 0.75][i]; h.limb([[0, -0.2, z, ], [0.05 * s, -0.22 - 0.13 * l, z * 1.2], [(0.05 - 0.13 * grip) * s, -0.22 - 0.24 * l, z * 1.25], ...(s > 0 && i === 3 ? [] : [[(0.05 - 0.26 * grip) * s, -0.22 - (0.33 - 0.12 * grip) * l, z * 1.2]] as V[])], [0.042, 0.04, 0.034, 0.016].slice(0, s > 0 && i === 3 ? 3 : 4), hand); } h.limb([[0, -0.06, 0.08], [-0.05 * s, -0.17, 0.15], [-0.13 * s, -0.26, 0.13]], [0.044, 0.04, 0.02], hand);
    // a sleeve cut for a bigger man: tight over the shoulder, then wide, and the weight of it all hangs from the underside of the arm
    clay.cloth(a, linen, { nu: 64, nv: 24, closed: true, folds: 8, deep: 0.075, seed: 20 + s, torn: 0.16, at: (u, v) => { const q = u * T, S = Math.sin(q), C = Math.cos(q), y = 0.1 - v * 1.22, r = 0.2 - 0.03 * Math.sin(Math.min(1, v * 2) * 3.14) + 0.2 * ease(0.45, 1, v), under = Math.max(0, -C) * ease(0.4, 1, v); return [S * r * (1 - under * 0.35) + (0.02 + v * 0.05) * s, y - under * 0.42, C * r - under * 0.34]; }, bones: (u, v) => { const d = ease(0.45, 0.75, v), w = ease(0, 0.2, v), slack = Math.max(0, -Math.cos(u * T)) * ease(0.6, 1, v) * 0.35; return [[chest, 1 - w], [a, w * (1 - d * (1 - slack))], [f, w * d * (1 - slack)]]; } });
    return { a, f, h };
  };
  const L = arm(1), R = arm(-1), fist = R.h;
  // the spade, ground thin on one side from use. it is held near the top and points away from him
  const spade = fist.joint([0.0, -0.2, 0.0]); spade.limb([[0.02, -0.42, 0], [0.03, 0.0, 0.01], [0.04, 0.7, 0.02], [-0.02, 1.2, 0], [0, 1.5, 0]], [0.05, 0.05, 0.052, 0.05, 0.06], oak).bar([-0.16, -0.44, 0], [0.18, -0.43, 0], 0.045, 0.045, oak, 1, 7);
  spade.plate([[-0.1, 1.3], [0.1, 1.3], [0.16, 1.46], [0.34, 1.5], [0.36, 1.8], [0.3, 2.06], [0.1, 2.26], [-0.14, 2.16], [-0.24, 1.9], [-0.28, 1.52], [-0.12, 1.46]], 0.05, iron, [0, 0, 0], [0, 0.2, 0]); spade.plate([[0.34, 1.52], [0.39, 1.55], [0.41, 1.8], [0.34, 2.1], [0.1, 2.33], [-0.16, 2.22], [-0.14, 2.14], [0.1, 2.24], [0.29, 2.05], [0.35, 1.8]], 0.025, mat('b0b0ac', 4), [0, 0, 0], [0, 0.2, 0]); spade.bar([0, 1.24, 0], [0, 1.5, 0], 0.08, 0.07, rust, 1, 8);
  const loose = limber([[neck, 9, 0.5], [head, 8, 0.6], [L.a, 8, 0.6], [L.f, 7, 0.7], [L.h, 7, 0.75], [belly, 12, 0.3], [chest, 10, 0.4], [R.f, 12, 0.3], [front, 6, 0.75], [train, 4, 0.8], [cape, 5, 0.8]]);
  return { root, w: 5, h: 4.1, foe: true, solid: true, pose(p) {
    const { chan, lift, hit, e, br, st } = doing(p), k = lift * (1 - hit), sag = 1 - e, rest = (1 - lift) * (1 - hit) * e, sway = Math.sin(p.t * 0.8), breath = br * 0.5 + 0.5;
    hips.shift(-0.13 * rest + sway * 0.02 + k * 0.1, -sag * 1.15 - hit * 0.36 + k * 0.05 - rest * 0.04, hit * 0.42 - k * 0.24).bend(sag * 0.35 - k * 0.12 + hit * 0.34, 0.16 * rest - k * 0.5 + hit * 0.42, 0.1 * rest + sway * 0.012);
    belly.bend(sag * 0.5 - k * 0.2 + hit * 0.24, -0.08 * rest - k * 0.18 + hit * 0.12, -0.09 * rest); chest.bend(sag * 0.5 - k * 0.36 + hit * 0.3 + breath * 0.025 + st * 0.3 + chan * 0.12, -0.16 * rest - k * 0.3 + hit * 0.24, -0.1 * rest + st * Math.sin(p.t * 5) * 0.1);
    neck.bend(sag * 0.5 - k * 0.1 - hit * 0.3 + st * 0.3 - chan * 0.3, 0.12 * rest + Math.sin(p.t * 0.47) * 0.22 * e * (1 - k) + k * 0.5 - hit * 0.3, 0.06 * rest); head.bend(k * 0.2 - hit * 0.1 + breath * 0.02 + st * 0.3 - chan * 0.2, Math.sin(p.t * 0.47 - 0.6) * 0.16 * e, 0.12 * rest + sway * 0.04 + st * 0.2);
    // resting, his weight goes down the spade; striking, all of him goes after it
    R.a.bend(-0.24 * rest + sag * 0.3 - k * 2.5 - hit * 1.05, 0.1 * rest, -0.1 * rest - k * 0.2); R.f.bend(-0.8 * rest - k * 0.75 - hit * 0.12 + sag * 0.2, 0, 0.1 * rest); fist.bend(0.5 * rest, 0, 0); spade.rotation.set(1.6 + k * 0.7 - hit * 0.1, 0, 0);
    const reach = Math.sin(Math.min(1, (p.rise ?? 1) * 1.6) * Math.PI); L.a.bend(0.3 * rest + sag * 0.3 - reach * 1.4 - k * 0.9 - hit * 0.5 - chan * 1.35 + sway * 0.03, 0, 0.05 * rest + k * 0.35 + chan * 0.3); L.f.bend(-0.12 * rest - reach * 0.3 - k * 0.6 - hit * 0.3 - chan * 0.2, 0, 0); L.h.bend(0.12 + chan * -0.5, 0, 0);
    for (const [i, { l, k: n }] of legs.entries()) { const lead = i === 0; l.shift((-0.13 * rest) * 0.6, -sag * 1.0 - hit * 0.32, hit * 0.3).bend((lead ? -0.2 : 0.05) * rest - sag * 1.2 - hit * (lead ? 0.85 : -0.35) + k * (lead ? -0.35 : 0.2), 0, (lead ? 0.08 : 0.06) * rest); n.bend((lead ? 0.26 : 0.02) * rest + sag * 1.9 + hit * (lead ? 0.75 : 0.35) + k * 0.25, 0, 0); }
    front.shift(0, -sag * 0.5, hit * 0.3 - k * 0.1).bend(-0.05 * rest - hit * 0.34 + sway * 0.015, 0, sway * 0.02); train.shift(0, -sag * 0.5, 0).bend(hit * 0.1 + k * 0.06, 0, sway * -0.02); cape.bend(k * 0.3 - hit * 0.5 + breath * 0.02, 0, sway * 0.03);
    loose(p.t); settle(spade, root, Math.PI + 0.1, 0, 0.12, rest); settle(spade, root, 1.98, 0, 0, hit);
  } };
}

/** The Hoard: a heap of pennies with claws, until somebody comes to help himself. */
function hoard(): Model {
  const skin = mat('84483c', 7), belly = mat('b87c5c', 7), claw = mat('b89c70', 8), coins = ['8c6028', 'a87830', '6c4824', 'c49840', '4c6c58', '7c5430'].map((c) => mat(c, 4)), dull = mat('54402c', 4);
  const root = new Joint(), b = beast(root, {
    at: [0, 1.35, -0.7], hips: [0, 0, -0.35], chest: [0, 0.2, 0.8], neck: [[0, 0.3, 1.75], [0, 0.25, 2.06]], head: [0, 0.18, 2.37],
    fore: { top: [0.92, 0.1, 1.32], mid: [1.24, -0.48, 1.36], end: [1.26, -1.12, 1.62], tip: [1.26, -1.35, 1.9] }, hind: { top: [0.85, -0.1, -0.2], mid: [1.14, -0.5, 0.14], end: [1.1, -1.05, -0.24], tip: [1.12, -1.35, 0.1] },
    tail: [[0, -0.3, -1.12], [0, -0.52, -1.76], [0, -0.74, -2.38], [0, -0.92, -2.98]], ways: { heft: 6, rear: [0.4, 1], gape: 0.5, neck: 0.8, sprawl: 0.4, lie: 0.55, tuck: 1.2 },
  }), hips = b.trunk, head = b.head, neck = b.neck[0];
  const S1 = flesh(hips, skin, [[0, -0.3, -1.25, 0.5, 0.5], [0, 0.05, -0.75, 1.0, 0.95], [0, 0.3, -0.1, 1.28, 1.2], [0, 0.32, 0.55, 1.3, 1.22], [0, 0.26, 1.0, 1.1, 1.05]], { belly });
  const S2 = flesh(hips, skin, [[0, 0.3, 0, 1.15, 1.1], [0, 0.38, 0.7, 1.3, 1.2], [0, 0.32, 1.3, 1.16, 1.02], [0, 0.2, 1.82, 0.74, 0.7], [0, 0.18, 2.05, 0.5, 0.5]], { belly });
  const S3 = flesh(neck, skin, [[0, 0.02, -0.4, 0.68, 0.64], [0, 0, 0.1, 0.52, 0.5], [0, -0.05, 0.36, 0.42, 0.42]], { belly }); flesh(b.neck[1], skin, [[0, 0, -0.1, 0.46, 0.45], [0, -0.04, 0.32, 0.36, 0.36]], { belly });
  const SH = flesh(head, skin, [[0, 0.02, -0.2, 0.32, 0.32], [0, 0.04, 0.12, 0.33, 0.32], [0, -0.05, 0.48, 0.2, 0.2], [0, -0.13, 0.86, 0.11, 0.1], [0, -0.17, 1.0, 0.07, 0.06]], { belly, fold: 0.012, folds: 9 });
  for (const s of [1, -1]) { head.ball([0.25 * s, 0.1, 0.28], [0.06, 0.05, 0.06], black).ball([0.045 * s, -0.12, 1.02], 0.022, black); carve(head, skin, [[0, 0.07, 0.05, -0.05], [0.16, 0.1, 0.05, -0.05], [0.24, 0.03, 0.02, -0.02]], [0.27 * s, 0.14, -0.06], [-0.5, 0, -0.7 * s], 7); }
  const tongue = head.joint([0, -0.2, 0.96]); tongue.limb([[0, 0, 0], [0.02, -0.12, 0.2], [0.08, -0.36, 0.28]], [0.028, 0.02, 0.006], mat('8c3438', 7));
  /** Overlapping coins, each tipped up off the skin so its edge catches the light. */
  const scale = (j: Joint, at: ReturnType<typeof flesh>, rows: number, u: [number, number], q: number, r: number, seed: number) => {
    for (let i = 0; i < rows; i++) { const n = Math.max(3, Math.round((q * 2) / (r * 1.05))); for (let k = 0; k <= n; k++) {
      const f = rnd(i * 31 + k * 7 + seed), g = rnd(i * 17 + k * 23 + seed * 3); if (g > 0.9) continue; const a = at(u[0] + (u[1] - u[0]) * ((i + (f - 0.5) * 0.4) / rows), ((k + (i % 2) * 0.5) / n - 0.5) * 2 * q), z = r * (0.62 + f * f * 0.85), n1 = a.n.clone().multiplyScalar(0.93).addScaledVector(a.t, 0.12 + g * 0.6).addScaledVector(new THREE.Vector3().crossVectors(a.n, a.t), (rnd(i * 5 + k * 41 + seed) - 0.5) * 0.7).normalize(), c = a.p.clone().addScaledVector(a.n, 0.05).addScaledVector(a.t, -r * 0.4), d = c.clone().addScaledVector(n1, 0.075), m = coins[Math.floor(rnd(i * 13 + k * 3 + seed * 5) ** 1.3 * coins.length)];
      j.bar(c.toArray() as V, d.toArray() as V, z, z, m, 1, 11); if (f > 0.35) j.bar(d.toArray() as V, d.addScaledVector(n1, 0.012).toArray() as V, z * 0.74, z * 0.7, dull, 1, 9);
    } }
  };
  scale(hips, S1, 9, [0.12, 0.97], 1.9, 0.33, 3); scale(hips, S2, 8, [0.12, 0.96], 1.75, 0.31, 9); scale(neck, S3, 6, [0.15, 0.95], 1.65, 0.19, 17); scale(head, SH, 5, [0.05, 0.5], 1.1, 0.115, 21);
  // what else was in the heap
  const box = b.fix([0.34, 1.42, 0.2], [0.22, 0.5, -0.24]); box.box([0, 0.2, 0], [1.0, 0.62, 0.68], oak).box([0, 0.55, -0.03], [1.04, 0.14, 0.72], oak, [-0.16, 0, 0]); for (const x of [-0.34, 0.34]) box.box([x, 0.22, 0], [0.12, 0.68, 0.74], rust).box([x, 0.57, -0.03], [0.13, 0.17, 0.76], rust, [-0.16, 0, 0]); box.box([0, 0.36, 0.36], [0.2, 0.24, 0.07], brass).ball([0, 0.34, 0.4], 0.035, black);
  for (const [x, z, a] of [[-0.62, 0.1, 0.5], [-0.5, 0.75, 0.25]] as const) hips.bar([x, 0.9, z], [x * 1.7, 2.1, z - 0.4 * a], 0.075, 0.06, oak, 1, 6); hips.bar([-1.12, 1.72, -0.1], [-0.72, 1.78, 0.9], 0.055, 0.055, oak, 1, 6);
  hips.limb([[-0.6, 1.42, 0.8], [-0.72, 1.75, 0.72]], [0.16, 0.2], brass).ball([-0.72, 1.8, 0.72], [0.24, 0.09, 0.24], brass);
  // forelimbs that open strongrooms
  [1, -1].forEach((s, i) => {
    const { up: a, mid: f, end: h } = b.fore[i];
    const A = flesh(a, skin, [[-0.1 * s, 0.3, -0.1, 0.42, 0.5], [0.14 * s, -0.12, 0, 0.44, 0.48], [0.32 * s, -0.6, 0.04, 0.33, 0.34]]), F = flesh(f, skin, [[0, 0.16, -0.04, 0.32, 0.33], [0.02 * s, -0.26, 0.06, 0.4, 0.38], [0.02 * s, -0.66, 0.26, 0.32, 0.3]]);
    scale(a, A, 4, [0.08, 0.95], 1.7, 0.2, 31 + s); scale(f, F, 5, [0.1, 0.9], 1.7, 0.16, 41 + s);
    h.ball([0, -0.04, 0.06], [0.34, 0.2, 0.36], skin); for (const [x, l, r] of [[-0.2, 0.75, 0.095], [0, 1.05, 0.125], [0.2, 0.85, 0.105]]) tusk(h, [x, 0.02, 0.24], [x * 1.3, 0.12, 0.3 + l * 0.6], [x * 1.4, -0.24, 0.24 + l], r, claw);
  });
  [1, -1].forEach((s, i) => { const { up, mid, end } = b.hind[i], A = flesh(up, skin, [[-0.06 * s, 0.2, -0.05, 0.5, 0.55], [0.14 * s, -0.16, 0.16, 0.5, 0.52], [0.29 * s, -0.4, 0.34, 0.4, 0.4]]); flesh(mid, skin, [[0, 0.04, 0, 0.4, 0.4], [-0.02 * s, -0.28, -0.18, 0.34, 0.33], [-0.04 * s, -0.55, -0.38, 0.27, 0.26]]); flesh(end, skin, [[0, 0.04, -0.08, 0.27, 0.24], [0.02 * s, -0.12, 0.14, 0.32, 0.18], [0.02 * s, -0.16, 0.4, 0.27, 0.12]]); scale(up, A, 4, [0.05, 0.85], 1.6, 0.22, 51 + s); for (const x of [-0.18, 0, 0.18]) tusk(end, [0.02 * s + x, -0.16, 0.5], [0.02 * s + x * 1.2, -0.1, 0.72], [0.02 * s + x * 1.3, -0.29, 0.86], 0.075, claw); });
  b.tail.forEach((j, i) => { const w = 0.62 - i * 0.13, A = flesh(j, skin, [[0, 0.05, 0.16, w, w * 0.62], [0, -0.13, -0.4, w * 0.92, w * 0.55], [0, -0.26, -0.82, w * 0.66, w * 0.34]]); scale(j, A, 4, [0.02, 0.92], 1.7, 0.25 - i * 0.03, 61 + i); });
  const loose = limber([[tongue, 14, 0.8]]);
  // asleep it is a mound: nose tucked in, tail wrapped over
  return b.model({ w: 5, h: 3.3, solid: true }, (c) => { tongue.bend(-0.4 + Math.sin(c.t * 6) * 0.3 * (1 - c.low), 0, Math.sin(c.t * 2.3) * 0.3); loose(c.t); });
}

/** The Undertow: whatever fell off Tallow Quay, it swallowed; and then the end of the quay. */
function undertow(): Model {
  const skin = mat('3c6458', 7), back = mat('20403c', 7), belly = mat('ccc894', 7), gum = mat('a82c44', 7), tooth = mat('c0b490', 8), weed = [mat('2c4c30', 10), mat('3c5430', 10), mat('1c3428', 10)], plank = mat('5c5040', 9, 0.3), copper = mat('3c7464', 4), glim = mat('70ffd8', 5);
  const root = new Joint(), b = beast(root, {
    at: [0, 1.25, -0.4], hips: [0, -0.3, -1.7], chest: [0, 0.12, 0.5], neck: [], head: [0, 0.2, 0.8], jaw: [0, -0.22, 0.8],
    fore: { top: [1.12, -0.12, 0.66], mid: [1.7, -0.46, 0.7], end: [1.68, -1.1, 1.08], tip: [1.68, -1.25, 1.46] },
    tail: [[0, -0.6, -2.7], [0, -0.64, -3.3], [0, -0.62, -3.85]], ways: { heft: 7, rear: [0.35, 0.85], gape: 0.85, sprawl: 0.8, tail: 1.3, lie: 1.05 },
  }), body = b.trunk, head = b.head, jaw = b.jaw;
  const B = flesh(body, skin, [[0, -0.62, -2.9, 0.42, 0.34], [0, -0.42, -2.1, 0.78, 0.66], [0, -0.05, -1.1, 1.18, 1.05], [0, 0.18, -0.2, 1.42, 1.2], [0, 0.12, 0.6, 1.36, 1.05], [0, 0.05, 1.1, 1.1, 0.8]], { back, belly, lump: 0.035, pitch: 2.4 });
  const H = flesh(head, skin, [[0, 0.05, -0.4, 1.24, 0.78], [0, 0.12, 0.3, 1.36, 0.6], [0, 0.02, 0.95, 1.22, 0.4], [0, -0.1, 1.4, 0.92, 0.22], [0, -0.14, 1.56, 0.6, 0.08]], { back, belly: gum, lump: 0.035, pitch: 3 });
  flesh(jaw, skin, [[0, 0, -0.5, 1.16, 0.5], [0, -0.1, 0.3, 1.32, 0.34], [0, -0.08, 0.95, 1.22, 0.25], [0, 0.0, 1.46, 0.84, 0.15], [0, 0.04, 1.62, 0.5, 0.06]], { back: gum, belly, lump: 0.02 });
  for (let i = 0; i < 17; i++) { const q = (i / 16 - 0.5) * 2.7, x = Math.sin(q) * 1.16, z = 0.35 + Math.cos(q) * 1.12, l = 0.2 + rnd(i) * 0.24; tusk(head, [x, -0.12, z], [x * 1.03, -0.24, z + 0.03], [x * 0.97, -0.18 - l, z - 0.05], 0.055, tooth); if (i % 2) tusk(jaw, [x * 0.95, 0.1, z - 0.03], [x, 0.26, z + 0.02], [x * 0.96, 0.2 + l * 0.9, z - 0.04], 0.055, tooth); }
  // the mouth is a hole that goes a long way back, not a red wall
  const clay = Clay.on(root)!, maw = stuff('1c060c', 'wet'), deep = stuff('4c101c', 'wet'); clay.lump(head, deep, [0, -0.17, 0.92], [1.2, 0.17, 1.0], { cut: true, k: 0.06 }).lump(head, maw, [0, -0.16, 0.3], [0.95, 0.22, 0.8], { cut: true, k: 0.05 });
  jaw.ball([0, 0.1, 0.5], [0.5, 0.1, 0.75], gum);
  for (const s of [1, -1]) { head.ball([0.92 * s, 0.5, 0.62], [0.24, 0.2, 0.26], back).ball([1.03 * s, 0.52, 0.74], [0.1, 0.09, 0.1], black); head.ball([0.24 * s, 0.14, 1.42], [0.07, 0.05, 0.07], black); }
  const barbs = [[0.86, 0, 1.2, 1.5], [-0.86, 0, 1.2, 1.5], [0.42, -0.02, 1.5, 0.95], [-0.42, -0.02, 1.5, 0.95]].map(([x, y, z, l]) => { const a = head.joint([x, y, z]), b = a.joint([Math.sign(x) * l * 0.32, -l * 0.18, l * 0.22]); a.limb([[0, 0, 0], [Math.sign(x) * l * 0.2, 0.05, l * 0.14], [Math.sign(x) * l * 0.32, -l * 0.18, l * 0.22]], [0.075, 0.06, 0.05], back); b.limb([[0, 0, 0], [Math.sign(x) * l * 0.1, -l * 0.35, l * 0.04], [Math.sign(x) * l * 0.02, -l * 0.62, -l * 0.02]], [0.05, 0.035, 0.008], back); return [a, b]; });
  coat(body, B, { n: 150, len: 0.6, w: 0.13, m: weed, u: [0.22, 0.95], q: [-1.7, 1.7], lift: 0.2, droop: 0.75, seed: 4 }); coat(head, H, { n: 46, len: 0.42, w: 0.1, m: weed, u: [0.05, 0.55], q: [-1.3, 1.3], lift: 0.2, droop: 0.7, seed: 6 });
  // the end of the quay
  const quay = b.fix([0.05, 0.92, -0.5], [-0.2, 0.22, 0.17]);
  for (const [x, z, h] of [[0.86, 0.62, 1.1], [-0.86, 0.62, 0.45], [0.86, -0.9, 0.6], [-0.86, -0.9, 1.7]]) quay.bar([x, -0.7, z], [x * 1.02, h, z], 0.15, 0.125, oak, 1, 8).bar([x * 1.02, h, z], [x * 1.02, h + 0.07, z], 0.15, 0.13, copper, 1, 8).bar([x, h * 0.62, z], [x, h * 0.62 + 0.17, z], 0.17, 0.17, rope, 1, 9);
  for (let i = 0; i < 8; i++) if (i !== 5 && i !== 2) quay.box([rnd(i + 3) * 0.7 - 0.35, 0.34 + rnd(i) * 0.05, -0.98 + i * 0.25], [2.1 + rnd(i * 3) * 0.5, 0.09, 0.21], plank, [rnd(i) * 0.1 - 0.05, rnd(i + 9) * 0.5 - 0.25, rnd(i * 2) * 0.24 - 0.12]); for (const x of [0.72, -0.72]) quay.box([x, 0.24, -0.1], [0.14, 0.16, 2.1], oak);
  quay.bar([-0.88, 1.6, -0.9], [-0.3, 1.86, -0.5], 0.05, 0.045, copper, 1, 6); const lamp = quay.joint([-0.3, 1.84, -0.5]); lamp.bar([0, 0, 0], [0, -0.2, 0], 0.015, 0.015, iron, 1, 4).bar([0, -0.2, 0], [0, -0.3, 0], 0.06, 0.17, copper, 1, 6).bar([0, -0.3, 0], [0, -0.58, 0], 0.115, 0.115, glim, 1, 6).bar([0, -0.58, 0], [0, -0.66, 0], 0.17, 0.12, copper, 1, 6); for (let i = 0; i < 4; i++) { const q = i * 1.571 + 0.78; lamp.bar([Math.cos(q) * 0.13, -0.3, Math.sin(q) * 0.13], [Math.cos(q) * 0.13, -0.6, Math.sin(q) * 0.13], 0.018, 0.018, copper, 1, 4); }
  chain(quay, [0.88, 0.9, 0.62], [0.88, 0.62, -0.9], 0.3, 12, rope, 0.04); chain(body, [1.1, 0.75, 0.6], [1.38, -0.7, -0.5], 0.2, 13, iron, 0.05);
  [1, -1].forEach((s, i) => {
    const { up: a, mid: f, end: h } = b.fore[i];
    flesh(a, skin, [[-0.2 * s, 0.1, -0.12, 0.46, 0.5], [0.2 * s, 0.02, 0, 0.42, 0.46], [0.56 * s, -0.36, 0.1, 0.3, 0.32]], { back, belly }); const F = flesh(f, skin, [[0, 0.12, -0.06, 0.3, 0.32], [0.06 * s, -0.26, 0.12, 0.36, 0.36], [-0.02 * s, -0.68, 0.38, 0.24, 0.24]], { back, belly }); coat(f, F, { n: 26, len: 0.4, w: 0.1, m: weed, u: [0.1, 0.7], lift: 0.2, droop: 0.8, seed: 8 + s });
    h.ball([0, 0, 0.1], [0.32, 0.15, 0.36], skin); for (const x of [-1.5, -0.5, 0.5, 1.5]) { const q = x * 0.36, e: V = [Math.sin(q) * 0.92, -0.07, 0.12 + Math.cos(q) * 0.82]; h.limb([[Math.sin(q) * 0.2, 0, 0.2], [Math.sin(q) * 0.55, 0.1, 0.12 + Math.cos(q) * 0.5], e], [0.11, 0.095, 0.07], skin); tusk(h, e, [e[0] * 1.15, 0.06, e[2] + 0.16], [e[0] * 1.2, -0.16, e[2] + 0.3], 0.065, tooth); if (x < 1.5) { const r = q + 0.36; h.plate([[Math.sin(q) * 0.15, Math.cos(q) * 0.2], [Math.sin(q) * 0.82, 0.12 + Math.cos(q) * 0.72], [Math.sin(q + 0.18) * 0.62, 0.1 + Math.cos(q + 0.18) * 0.56], [Math.sin(r) * 0.82, 0.12 + Math.cos(r) * 0.72], [Math.sin(r) * 0.15, Math.cos(r) * 0.2]], 0.03, back, [0, 0.02, 0], [Math.PI / 2, 0, 0]); } }
  });
  const [t1, t2, fin] = b.tail; flesh(t1, skin, [[0, 0, 0.2, 0.44, 0.36], [0, -0.02, -0.3, 0.32, 0.31], [0, -0.04, -0.62, 0.24, 0.26]], { back, belly }); flesh(t2, skin, [[0, 0, 0.06, 0.25, 0.27], [0, 0.01, -0.3, 0.17, 0.22], [0, 0.02, -0.6, 0.1, 0.18]], { back, belly }); fin.plate([[0, 0.14], [-0.5, 0.62], [-1.0, 0.7], [-0.78, 0.3], [-1.05, 0.02], [-0.72, -0.12], [-0.8, -0.42], [-0.3, -0.36], [0, -0.14]], 0.05, back, [0, 0, 0], [0, -Math.PI / 2, 0]);
  const loose = limber([[lamp, 5, 0.9], ...barbs.flatMap(([a, b]) => [[a, 7, 0.7], [b, 5, 0.85]] as [Joint, number, number][])]);
  return b.model({ w: 5, h: 3.4, solid: true }, ({ t, coil: k, hit, chan, hurt }) => {
    const gulp = chan * (0.85 + 0.15 * Math.sin(t * 9)); jaw.rotation.x += gulp * 0.25; lamp.bend(k * 0.5 - hit * 0.7, 0, Math.sin(t * 1.6) * 0.16 - b.hips.rotation.z);
    barbs.forEach(([a, b], i) => { a.bend(Math.sin(t * 1.5 + i) * 0.12 - gulp * 0.7 - k * 0.3 + hit * 0.4 - hurt * 0.4, 0, Math.sin(t * 1.1 + i * 2) * 0.12); b.bend(Math.sin(t * 1.5 + i - 0.9) * 0.2 - gulp * 0.5 - k * 0.3 + hit * 0.4, 0, 0); }); loose(t);
  });
}

/** The Rootstag: a beetle the vault grew over, or a stump that learnt to walk. It keeps the light for itself. */
function rootstag(): Model {
  const shell = mat('7c3820', 6), bark = mat('5c4434', 9, 0.4), root_ = mat('846040', 9, 0.18), horn = mat('3c2820', 6), tip = mat('a8885c', 8), moss = [mat('3c5420', 10), mat('5c7028', 10), mat('28401c', 10)], cap = mat('a05c34', 7), gill = mat('70f0c8', 5), teal = mat('48d8b0', 5), glass = mat('ffd070', 5);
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
  const head = thorax.joint([0, -0.12, 0.85]); flesh(head, horn, [[0, 0.02, -0.2, 0.5, 0.36], [0, 0.03, 0.22, 0.48, 0.32], [0, -0.05, 0.52, 0.3, 0.2]], {}); for (const s of [1, -1]) { head.ball([0.42 * s, 0.05, 0.26], [0.1, 0.09, 0.12], black); head.limb([[0.14 * s, -0.12, 0.45], [0.2 * s, -0.3, 0.62], [0.08 * s, -0.42, 0.66]], [0.06, 0.045, 0.015], horn); }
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
  const shell = mat('a8442c', 6), dark = mat('6c2c30', 6), under = mat('d8b080', 6), hull = mat('5c6c64', 9, 0.32), rib = mat('3c3430', 9), paint = mat('2c7c78', 9, 0.1), weed = [mat('2c4c34', 10), mat('4c6c3c', 10)], barn = mat('a8a490', 8), tip = mat('2c2020', 6);
  const root = new Joint(), body = root.joint([0, 0.72, 0]); flesh(body, shell, [[0, 0, -0.62, 0.5, 0.2], [0, 0.04, -0.2, 0.92, 0.36], [0, 0.03, 0.3, 0.98, 0.34], [0, -0.05, 0.66, 0.62, 0.2]], { back: dark, belly: under, lump: 0.03, pitch: 5 });
  // clinker-built, keel up, one side stove in
  const boat = body.joint([0.04, 0.3, -0.16], [0.24, 0.16, -0.07]), B = flesh(boat, rib, [[-1.62, 0.12, 0, 0.05, 0.12], [-1.2, 0.12, 0, 0.44, 0.44], [-0.4, 0.12, 0, 0.7, 0.62], [0.5, 0.12, 0, 0.7, 0.62], [1.15, 0.12, 0, 0.52, 0.52], [1.36, 0.12, 0, 0.44, 0.46]], { round: 14 });
  for (const s of [1, -1]) for (let r = 0; r < 6; r++) { const q = s * (0.14 + r * 0.29), last = s < 0 && (r === 2 || r === 3) ? 0.5 : 0.985, pts: V[] = []; for (let i = 0; i <= 8; i++) { const a = B(0.02 + (last - 0.02) * (i / 8), q); pts.push(a.p.addScaledVector(a.n, 0.03 + r * 0.008).toArray() as V); } for (let i = 0; i < 8; i++) { const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), up = B(0.5, q).n; boat.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [len * 1.04, 0.05, 0.21], r === 5 ? paint : hull, [Math.atan2(up.z, up.y), Math.atan2(-(b[2] - a[2]), b[0] - a[0]), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))]); } }
  boat.limb([[-1.64, 0.1, 0], [-1.3, 0.58, 0], [-0.4, 0.78, 0], [0.5, 0.78, 0], [1.38, 0.62, 0]], [0.06, 0.06, 0.06, 0.06, 0.06], rib); coat(boat, B, { n: 34, len: 0.4, w: 0.09, m: weed, u: [0.1, 0.9], q: [0.7, 1.7], lift: 0.2, droop: 0.8, seed: 5 });
  for (let i = 0; i < 26; i++) { const a = B(0.15 + rnd(i) * 0.75, 0.3 + rnd(i + 40) * 1.3), p = a.p.clone().addScaledVector(a.n, 0.04), t = p.clone().addScaledVector(a.n, 0.09); boat.bar(p.toArray() as V, t.toArray() as V, 0.05 + rnd(i * 3) * 0.035, 0.025, barn, 1, 6); }
  // the anchor nobody was using
  chain(boat, [0.9, 0.55, 0.36], [1.2, -0.12, 0.62], 0.1, 7, rust, 0.035); const an = boat.joint([1.2, -0.1, 0.64]); an.bar([0, 0, 0], [0, -0.5, 0], 0.045, 0.055, rust, 1, 6).bar([-0.16, -0.08, 0], [0.16, -0.08, 0], 0.03, 0.03, rust, 1, 5); for (const s of [1, -1]) an.limb([[0, -0.5, 0], [0.17 * s, -0.45, 0], [0.27 * s, -0.27, 0]], [0.055, 0.045, 0.02], rust);
  const eyes = [1, -1].map((s) => { const j = body.joint([0.2 * s, 0.14, 0.66]); j.limb([[0, 0, 0], [0.05 * s, 0.16, 0.1], [0.07 * s, 0.32, 0.12]], [0.045, 0.035, 0.05], shell).ball([0.07 * s, 0.36, 0.13], [0.075, 0.085, 0.075], black); j.limb([[-0.1 * s, -0.12, 0.08], [-0.08 * s, -0.24, 0.12]], [0.05, 0.02], under); return j; });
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
  const pelt = stuff('64484c', 'fur', { under: '906454' }), dark = stuff('403044', 'fur'), dust = stuff('685a4e', 'fur'), bare = stuff('cc7c6c', 'hide', { under: 'dc9c84' }), raw = stuff('8c4c44', 'hide'), nail = stuff('b09870', 'horn'), slate = stuff('746458', 'stone', { moss: 0.2 }), seam = stuff('a87038', 'stone'), prop = stuff('7c5838', 'wood');
  const root = new Joint(), b = beast(root, {
    at: [0, 1.2, -0.25], hips: [0, 0, -0.86], chest: [0, 0.16, 0.34], neck: [[0.03, 0.08, 0.78]], head: [0.04, -0.02, 1.06], jaw: [0.04, -0.26, 1.18],
    fore: { top: [0.6, 0.1, 0.4], mid: [1.02, -0.4, 0.42], end: [1.06, -0.96, 0.72], tip: [1.06, -1.2, 1.0] }, hind: { top: [0.4, -0.4, -0.98], mid: [0.56, -0.66, -0.74], end: [0.52, -1.0, -1.02], tip: [0.56, -1.2, -0.78] },
    tail: [[0.02, -0.44, -1.46]], ways: { heft: 3.2, rear: [0.45, 1], gape: 0.8, neck: 0.7, sprawl: 0.35, lie: 0.85, tuck: 0.6 },
  }), body = b.trunk, head = b.head, jaw = b.jaw, nose = head.joint([0, -0.24, 0.66]), clay = new Clay(root, 0.036);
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
  const lamp = b.fix([-1.02, 1.67, 0.39]); lamp.bar([0, 0.02, 0], [0.01, -0.13, 0], 0.012, 0.012, iron, 1, 4).bar([0, -0.12, 0], [0, -0.18, 0], 0.05, 0.095, rust, 1, 8).bar([0, -0.18, 0], [0, -0.36, 0], 0.07, 0.078, flame, 1, 8).bar([0, -0.36, 0], [0, -0.41, 0], 0.1, 0.085, rust, 1, 8); for (let i = 0; i < 4; i++) { const q = i * 1.571; lamp.bar([Math.cos(q) * 0.085, -0.17, Math.sin(q) * 0.085], [Math.cos(q) * 0.09, -0.37, Math.sin(q) * 0.09], 0.011, 0.011, rust, 1, 4); }
  /** Digging arms. They do not match: it favours the right, which has a claw gone and a wrist like a gatepost. */
  [1, -1].forEach((s, i) => {
    const g = s < 0 ? 1.14 : 1, { up: a, mid: f, end: h } = b.fore[i];
    clay.run(a, dark, [[-0.2 * s, 0.2, -0.06, 0.42 * g], [0.18 * s, -0.04, 0.0, 0.37 * g], [0.42 * s, -0.5, 0.1, 0.25 * g]], { k: 0.3 }).lump(a, dark, [0.3 * s, -0.04, 0.12], [0.24, 0.34, 0.26], { k: 0.2, turn: [0, 0, 0.5 * s] }).run(a, dark, [[0.46 * s, -0.24, -0.1, 0.16], [0.62 * s, -0.4, -0.26, 0.09], [0.66 * s, -0.58, -0.38, 0.015]], { k: 0.14 });
    clay.run(f, pelt, [[-0.02 * s, 0.08, -0.06, 0.25 * g], [0.07 * s, -0.18, 0.08, 0.29 * g], [0.05 * s, -0.54, 0.28, 0.17 * g]], { k: 0.2 }).run(f, bare, [[0.05 * s, -0.46, 0.24, 0.17 * g], [0.05 * s, -0.58, 0.34, 0.18 * g]], { k: 0.08 });
    clay.mane(a, [dark, dust], [[0, 0.12, -0.04, 0.42 * g], [0.18 * s, -0.04, 0.0, 0.37 * g], [0.42 * s, -0.5, 0.1, 0.25 * g]], { n: 16, len: 0.4, r: 0.075, u: [0.1, 0.95], q: s > 0 ? [0.2, 3.6] : [-3.6, -0.2], flow: 0.7, lift: 0.3, droop: 0.5, seed: 11 + s }).mane(f, [dust, pelt], [[0, 0.08, -0.06, 0.25 * g], [0.07 * s, -0.18, 0.08, 0.29 * g], [0.05 * s, -0.5, 0.26, 0.18 * g]], { n: 13, len: 0.34, r: 0.065, u: [0.1, 0.92], q: [1.6, 4.7], flow: 0.6, lift: 0.35, droop: 0.5, seed: 21 + s });
    clay.lump(h, bare, [0, -0.04, 0.16], [0.36 * g, 0.17, 0.34 * g], { k: 0.14 }).lump(h, bare, [0.2 * s, 0.03, 0.04], [0.15, 0.13, 0.2], { k: 0.12 });
    for (let i = 0; i < 5; i++) {
      const q = (i - 2) * 0.35 + rnd(i + s * 3) * 0.1, S = Math.sin(q), K = Math.cos(q), gone = s < 0 && i === 3, l = (0.62 + (i === 2 ? 0.16 : i === 1 ? 0.12 : 0) - Math.abs(i - 2) * 0.1 + rnd(i * 5 + s) * 0.08) * g * (gone ? 0.4 : 1), w = (0.085 - Math.abs(i - 2) * 0.008) * g, x0 = S * 0.27 * g, z0 = 0.2 + K * 0.22 * g;
      clay.run(h, bare, [[S * 0.12, 0.02, 0.14 + K * 0.06, 0.11], [x0, 0.035, z0, w * 1.18], [x0 + S * 0.05, 0.01, z0 + K * 0.06, w * 1.1]], { k: 0.06 }).lump(h, bare, [x0 * 0.92, 0.07, z0 - 0.03], [w, 0.06, w], { k: 0.05 });
      clay.run(h, nail, [[x0, 0.0, z0, w], [x0 + S * l * 0.45, 0.07, z0 + K * l * 0.45, w * 0.92], [x0 + S * l * 0.82, 0.0, z0 + K * l * 0.82, w * (gone ? 0.8 : 0.55)], [x0 + S * l, -0.11, z0 + K * l, gone ? w * 0.7 : 0.014]], { k: 0.022, firm: true, flat: [[K, 0, -S], 1.25] });
    }
  });
  [1, -1].forEach((s, i) => { const { up, mid, end: l } = b.hind[i]; clay.run(up, pelt, [[0, 0.02, 0, 0.36], [0.08 * s, -0.12, 0.12, 0.3], [0.16 * s, -0.26, 0.24, 0.23]], { k: 0.2 }).run(mid, pelt, [[0, 0, 0, 0.23], [-0.02 * s, -0.18, -0.15, 0.17], [-0.04 * s, -0.34, -0.28, 0.11]], { k: 0.16 }).run(l, bare, [[0, 0, 0, 0.1], [0.02 * s, -0.1, 0.12, 0.12], [0.04 * s, -0.12, 0.28, 0.08]], { k: 0.08 }); for (let i = 0; i < 4; i++) { const x = 0.04 * s + (i - 1.5) * 0.07; clay.run(l, nail, [[x, -0.12, 0.3, 0.032], [x * 1.1, -0.11, 0.4, 0.026], [x * 1.2, -0.18, 0.47 - Math.abs(i - 1.5) * 0.02, 0.008]], { k: 0.02, firm: true }); } });
  // a stub of a tail, for completeness
  const tail = b.tail[0]; clay.run(tail, bare, [[0, 0.04, 0.1, 0.13], [0.04, 0.0, -0.1, 0.075], [0.12, 0.05, -0.26, 0.02]], { k: 0.1 });
  const loose = limber([[nose, 18, 0.6], [lamp, 6, 0.9]]);
  return b.model({ w: 3.2, h: 2.5, solid: true }, (c) => { const sniff = Math.max(0, Math.sin(c.t * 0.8)) * Math.sin(c.t * 9) * (1 - c.coil); nose.bend(sniff * 0.1 - 0.05, Math.sin(c.t * 5.3) * 0.08, 0); head.rotation.x += sniff * 0.03; lamp.bend(c.coil * 0.8 - c.hit, 0, Math.sin(c.t * 1.8) * 0.2 - b.hips.rotation.z); loose(c.t); });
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
