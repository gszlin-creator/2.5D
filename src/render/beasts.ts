import type { FoeId } from '../sim/data';
import { candle, chain, clayed, doing, ease, settle, skullAt } from './giants';
import * as THREE from 'three';
import { Clay, stuff, type Stuff } from './clay';
import { limber } from './limber';
import { Joint, type Mat, mat, type Model } from './rig';
import { beast } from './frames/beast';
import { crawler } from './frames/crawler';
import { slime as ooze } from './frames/slime';
import { snake } from './frames/snake';
import { type Limb, type Reach, spread, twitch } from './frames/motion';
import { carve, coat, flesh, rnd, tusk, vane } from './sculpt';

/* The smaller foes, drawn as sprites. One strange idea each, kept to a few flat tones, and an outline that still reads
   when it is thumb-sized. All face +z. For scale, the Merchant is 1.58 tall and a person would be 2.6. */

type V = [number, number, number];
type Loose = [Joint, number, number];
const iron = mat('5c606c', 4), rust = mat('7c4428', 4), bone = mat('c8b890', 8), black = mat('0c0a0e'), wax = mat('d0c090', 7), oak = mat('5c4430', 9);

/** Made apart from the body and only held by it, so the two never run together. */
const raw = <T>(f: () => T): T => { const h = Clay.hand; Clay.hand = null; try { return f(); } finally { Clay.hand = h; } };

/** Flesh on the three bones of a limb: how thick at the top, the elbow or knee, the wrist or hock, and where it meets the ground. */
const shank = (l: Reach, m: Mat, [a, b, c, d]: [number, number, number, number]) => { const K = l.mid.position.toArray() as V, A = l.end.position.toArray() as V, F = l.foot.toArray() as V; l.up.limb([[0, 0, 0], [K[0] * 0.45, K[1] * 0.45, K[2] * 0.45], K], [a, a * 0.72 + b * 0.28, b], m); l.mid.limb([[0, 0, 0], [A[0] * 0.35, A[1] * 0.35, A[2] * 0.35], A], [b, b * 0.9 + c * 0.1, c], m); l.end.limb([[0, 0, 0], [F[0], F[1] + d, F[2]]], [c, d], m); return F; };
/** One skin down a line of joints, thinner as it goes. */
const string = (js: Joint[], r: number[], m: Mat, tip: V) => js.forEach((j, i) => { const n = js[i + 1], e = n ? (n.position.toArray() as V) : tip; j.limb([[0, 0, 0], [e[0] * 0.5, e[1] * 0.5, e[2] * 0.5], e], [r[i], (r[i] + r[i + 1]) / 2, r[i + 1]], m); });

/** Candle End: lives under the altar, and has been dripped on for years. */
function rat(): Model {
  const skin = mat('744450', 7), fur = [mat('74484c', 10), mat('985c4c', 10), mat('4c3448', 10)], bald = mat('cc8070', 7);
  const root = new Joint(), b = beast(root, {
    at: [0, 0.56, -0.12], hips: [0, 0, -0.36], chest: [0, 0, 0.24], neck: [[0, 0, 0.36]], head: [0, 0, 0.46], jaw: [0, -0.1, 0.6],
    fore: { top: [0.16, -0.08, 0.26], mid: [0.23, -0.28, 0.13], end: [0.21, -0.48, 0.24], tip: [0.21, -0.56, 0.35] }, hind: { top: [0.19, -0.06, -0.36], mid: [0.29, -0.26, -0.18], end: [0.25, -0.42, -0.46], tip: [0.27, -0.56, -0.28] },
    tail: [[0, -0.14, -0.54], [0, -0.22, -0.78], [0, -0.3, -1.02], [0, -0.34, -1.26], [0, -0.3, -1.48]], ways: { heft: 0.4, rear: [0.35, 0.9], gape: 0.7, neck: 1.2, tail: 1.3, pant: 0.05 },
  }), body = b.trunk, head = b.head, jaw = b.jaw;
  const B = flesh(body, skin, [[0, -0.12, -0.56, 0.16, 0.18], [0, 0.02, -0.34, 0.31, 0.34], [0, 0.1, -0.02, 0.32, 0.35], [0, 0.0, 0.3, 0.25, 0.27], [0, -0.05, 0.48, 0.16, 0.18]]);
  coat(body, B, { n: 190, len: 0.17, w: 0.07, m: fur, lift: 0.4, seed: 1 });
  // the wax has set in a crust down its spine, and most of the wicks still work
  flesh(body, wax, [[0, 0.3, -0.42, 0.1, 0.06], [0, 0.42, -0.2, 0.2, 0.08], [0, 0.44, 0.04, 0.2, 0.08], [0, 0.3, 0.26, 0.1, 0.05]], { lump: 0.02, pitch: 12 });
  for (const [x, y, z, h, r] of [[0, 0.46, -0.1, 0.36, 0.062], [0.12, 0.42, 0.08, 0.2, 0.05], [-0.12, 0.42, 0.04, 0.27, 0.055], [0.1, 0.4, -0.28, 0.17, 0.05], [-0.09, 0.38, -0.32, 0.24, 0.048], [0.02, 0.36, 0.22, 0.12, 0.042]] as const) candle(body, x, y, z, h, r);
  for (const [x, z] of [[0.24, 0.02], [-0.25, -0.06], [0.26, -0.24], [-0.22, 0.2]]) body.limb([[x, 0.36, z], [x * 1.28, 0.16, z], [x * 1.26, 0.02, z]], [0.045, 0.035, 0.045], wax);
  const H = flesh(head, skin, [[0, 0.02, -0.1, 0.17, 0.18], [0, 0.03, 0.08, 0.17, 0.165], [0, -0.03, 0.28, 0.1, 0.1], [0, -0.07, 0.42, 0.055, 0.05]]); coat(head, H, { n: 50, len: 0.11, w: 0.05, m: fur, u: [0.02, 0.6], lift: 0.4, seed: 3 });
  flesh(jaw, bald, [[0, 0, -0.06, 0.1, 0.05], [0, -0.01, 0.14, 0.06, 0.035], [0, 0, 0.24, 0.03, 0.02]]); head.ball([0, -0.06, 0.44], [0.035, 0.03, 0.03], bald);
  const ears = [1, -1].map((s) => { const e = head.joint([0.12 * s, 0.13, -0.03], [-0.25, 0.5 * s, -0.55 * s]); carve(e, bald, [[0, 0.06, 0.03, -0.03], [0.1, 0.115, 0.03, -0.03], [0.2, 0.09, 0.02, -0.02], [0.25, 0.03, 0.012, -0.012]], [0, 0, 0], [0, 0, 0], 8, 0.2); head.ball([0.1 * s, 0.07, 0.17], [0.035, 0.03, 0.035], black); tusk(head, [0.02 * s, -0.1, 0.4], [0.025 * s, -0.16, 0.44], [0.02 * s, -0.24, 0.42], 0.02, bone); for (let i = 0; i < 3; i++) head.bar([0.05 * s, -0.06, 0.38], [0.24 * s, -0.12 + i * 0.07, 0.36], 0.006, 0.002, bone, 1, 3); return e; });
  string(b.tail, [0.078, 0.06, 0.048, 0.036, 0.024, 0.006], bald, [0, 0.12, -0.16]);
  [...b.fore, ...b.hind].forEach((l, i) => { const h = i > 1, F = shank(l, skin, h ? [0.15, 0.085, 0.042, 0.03] : [0.1, 0.055, 0.038, 0.03]); l.end.ball([F[0], F[1] + 0.03, F[2] + 0.02], [0.05, 0.03, 0.08], bald); for (const c of [-1, 0, 1]) l.end.bar([F[0] + c * 0.03, F[1] + 0.03, F[2] + 0.07], [F[0] + c * 0.048, F[1] + 0.005, F[2] + 0.15], 0.014, 0.003, bone, 1, 4); });
  const loose = limber(ears.map((e) => [e, 16, 0.6] as Loose));
  return b.model({ w: 2.9, h: 2.1 }, (c) => {
    ears.forEach((e, i) => e.bend(c.coil * 0.7 + c.hurt * 0.6 + twitch(c.t, i * 3 + 1, 1.3) * 0.35, 0, twitch(c.t, i * 5 + 2, 2.1) * 0.3 * (i ? -1 : 1))); head.rotation.x += Math.sin(c.t * 17) * 0.03 * (Math.sin(c.t * 1.3) > 0 ? 1 : 0); loose(c.t);
  });
}

/** Last Bell: the tower came down. Something moved into the quiet part. */
function spider(): Model {
  const metal = mat('4c7868', 4), lip = mat('a88444', 4), leg = mat('b49c80', 6), knee = mat('642c34', 6), body_ = mat('8c7c70', 7);
  const root = new Joint(), ribs = [1.05, 0.38, -0.34, -1.0], long = [1.12, 0.96, 0.98, 1.05], b = crawler(root, {
    at: [0, 1.0, 0], head: [0, -0.24, 0.12], back: [0, 0, -0.04],
    // legs like a cathedral's: a short strong one inside, a long rib up to the knee, and a buttress down
    legs: ribs.map((q, n): Limb => { const x = Math.cos(q), z = Math.sin(q), r = long[n], a = (k: number, y: number): V => [x * (0.22 + k * r), y - 0.3, 0.1 + z * (0.2 + k * r)]; return { top: a(0, 0), mid: a(0.66, 0.62), end: a(1.03, -0.05), tip: a(1.12, -0.7) }; }),
    ways: { heft: 0.9, stab: 1, rear: 1.05, ride: 1.2, lie: 0.62 },
  }), body = b.body, bell = b.back.joint([0, 0, 0], [-0.16, 0, 0.1]);
  raw(() => {
    // one casting, turned true, with a bead at each course; green where rain ran down it and bright where the rope and the floor have rubbed
    const ring: [number, number][] = [[0.6, -0.41], [0.7, -0.42], [0.79, -0.42], [0.8, -0.38], [0.75, -0.3], [0.69, -0.23], [0.66, -0.2], [0.665, -0.17], [0.635, -0.15], [0.6, -0.02], [0.565, 0.12], [0.545, 0.22], [0.555, 0.24], [0.555, 0.27], [0.535, 0.29], [0.555, 0.31], [0.555, 0.34], [0.525, 0.36], [0.505, 0.48], [0.48, 0.58], [0.43, 0.67], [0.35, 0.73], [0.24, 0.77], [0.1, 0.79], [0.001, 0.79]], cast = (pts: [number, number][], m: typeof metal, green: number) => {
      const G = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 44), P = G.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color(), pat = new THREE.Color(...lip.c), low = new THREE.Color(...m.c);
      for (let i = 0; i < P.count; i++) { const y = P.getY(i), q = Math.atan2(P.getX(i), P.getZ(i)), r = Math.hypot(P.getX(i), P.getZ(i)), run = 0.5 + 0.5 * Math.sin(q * 9 + Math.sin(q * 4) * 2) * Math.sin(q * 5 + 1), bead = (Math.abs(y - 0.255) < 0.03 || Math.abs(y - 0.325) < 0.03 || y < -0.33 || Math.abs(y + 0.18) < 0.03) ? 0.85 : 0; c.copy(pat).multiplyScalar(0.5).lerp(low, Math.min(1, green + run * 0.5 - (y < -0.2 ? 0.3 : 0))).lerp(pat, bead); if (r < 0.62 && y < -0.39) c.multiplyScalar(0.3); col.set([c.r, c.g, c.b], i * 3); }
      G.setAttribute('color', new THREE.BufferAttribute(col, 3)); bell.put(G, { ...m, kind: 16, moss: 0.52 });
    };
    cast(ring, metal, 0.45); cast([[0.57, -0.4], [0.5, -0.1], [0.42, 0.4], [0.2, 0.66], [0.001, 0.68]], black, 1);
    // a frieze of small saints between the beads, most of them worn off
    for (let i = 0; i < 16; i++) { const q = i * 0.3927, S = Math.sin(q), C = Math.cos(q); if (rnd(i * 3) < 0.25) continue; bell.bar([S * 0.585, 0.02, C * 0.585], [S * 0.555, 0.13, C * 0.555], 0.032, 0.02, lip, 0.5, 6).ball([S * 0.553, 0.165, C * 0.553], 0.024, lip); }
    // cracked, which is how anything got in
    const seam: V[] = [[0.2, -0.42, 0.775], [0.25, -0.3, 0.71], [0.15, -0.16, 0.65], [0.21, -0.02, 0.572], [0.13, 0.12, 0.555], [0.18, 0.25, 0.528]]; seam.forEach((q, i) => { if (i) bell.bar(seam[i - 1], q, 0.036 - i * 0.005, 0.031 - i * 0.005, black, 1, 4); });
  });
  bell.box([0, 0.86, 0], [0.12, 0.2, 0.5], oak); for (const s of [1, -1]) bell.limb([[0, 0.7, 0.13 * s], [0, 0.92, 0.2 * s], [0, 0.98, 0]], [0.05, 0.05, 0.05], metal); bell.box([0, 0.98, 0], [1.25, 0.15, 0.17], oak, [0, 0.35, 0.05]); chain(bell, [0.5, 0.92, -0.16], [0.62, 0.1, -0.52], 0.02, 9, rust, 0.028);
  const thorax = b.head; flesh(thorax, body_, [[0, 0.06, -0.3, 0.36, 0.24], [0, 0, 0.1, 0.36, 0.25], [0, -0.04, 0.42, 0.24, 0.18], [0, -0.06, 0.56, 0.1, 0.1]]);
  for (const [x, y, z, r] of [[0.07, 0.07, 0.5, 0.05], [0.17, 0.09, 0.42, 0.036], [0.05, 0.15, 0.42, 0.026], [0.13, 0.16, 0.36, 0.024]]) for (const s of [1, -1]) thorax.ball([x * s, y, z], r * 1.3, black);
  const jaws = [1, -1].map((s) => { const j = thorax.joint([0.09 * s, -0.1, 0.5]); j.limb([[0, 0, 0], [0.04 * s, -0.14, 0.1]], [0.085, 0.07], knee); tusk(j, [0.04 * s, -0.16, 0.12], [0.06 * s, -0.32, 0.18], [-0.05 * s, -0.42, 0.06], 0.045, black); return j; });
  for (const l of b.legs) {
    const P = (p: THREE.Vector3, k: number, y: number, w: number): [number, number, number, number] => [p.x * k, p.y * k + y, p.z * k, w], K = l.mid.position, A = l.end.position, F = l.foot, clay = Clay.on(body)!, shell = clay.as(leg), joint = clay.as(knee);
    clay.run(l.up, shell, [P(K, -0.06, 0, 0.09), P(K, 0.32, 0.0, 0.07), P(K, 0.7, 0.02, 0.055), P(K, 1, 0, 0.062)], { k: 0.05 }).run(l.mid, shell, [P(A, 0, 0, 0.06), P(A, 0.33, 0.03, 0.056), P(A, 0.72, 0.03, 0.042), P(A, 1, 0, 0.044)], { k: 0.04 }).run(l.mid, joint, [P(K, -0.08, 0.02, 0.03), P(K, 0.03, 0.045, 0.045), P(A, 0.16, 0.03, 0.03)], { k: 0.03 }).run(l.end, joint, [P(F, 0, 0, 0.042), P(F, 0.45, 0, 0.034), P(F, 1, 0, 0.008)], { k: 0.03 });
    for (let i = 1; i < 4; i++) l.mid.bar(P(A, 0.24 * i, 0.03, 0).slice(0, 3) as V, P(A, 0.24 * i + 0.1, 0.12, 0).slice(0, 3) as V, 0.012, 0.002, knee, 1, 4);
  }
  const loose = limber([[bell, 9, 0.75], ...jaws.map((j) => [j, 18, 0.5] as Loose)]);
  // hidden, there is only a bell on the floor; moving, the bell is late for everything
  return b.model({ w: 3.6, h: 3 }, ({ t, coil: k, hit, low, stun, hurt }) => { bell.bend(low * 0.16 - k * 0.14 + hit * 0.4 + Math.sin(t * 1.1) * 0.03, 0, Math.sin(t * 1.7) * 0.05 + stun * Math.sin(t * 9) * 0.2 + hurt * 0.2); jaws.forEach((j, i) => j.bend(-k * 0.6 + hit * 0.3 - hurt * 0.3, 0, (i ? -1 : 1) * (0.08 + k * 0.4 + Math.sin(t * 11 + i) * 0.05))); loose(t); });
}

/** Holy Water: still blessed. Nobody has asked what it blesses. */
function snail(): Model {
  const slime = mat('8cb078', 7), pale = mat('c0bc98', 7), basin = mat('a49c94', 2, 0.1), dark = mat('6c6670', 2, 0.12), water = mat('48b8b0', 5), black_ = black;
  const root = new Joint(), b = ooze(root, { size: [0.46, 0.5, 0.55], gait: 'creep', neck: [[0, 0.38, 0.4], [0, 0.62, 0.52]], head: [0, 0.86, 0.66], ways: { heft: 2, soft: 0.8, lie: 0.25 } }), body = b.trunk; body.position.set(0, 0.24, -0.1); flesh(body, slime, [[0, -0.12, -1.05, 0.06, 0.04], [0, -0.06, -0.7, 0.3, 0.16], [0, 0, -0.2, 0.46, 0.26], [0, 0.04, 0.3, 0.4, 0.28], [0, 0.14, 0.56, 0.28, 0.24]], { belly: pale, lump: 0.02, pitch: 12, fold: 0.015, folds: 11 });
  for (let i = 0; i < 15; i++) { const z = -0.86 + i * 0.1, w = 0.3 + Math.sin(i / 14 * 3) * 0.24; for (const s of [1, -1]) body.ball([w * s, -0.15 + Math.sin(i * 1.9) * 0.02, z], [0.1, 0.055, 0.09], pale); }
  // a whole fountain: a wide basin, a stem, a dish above it, and still running
  const font = b.load.joint([0, 0.4, -0.34], [-0.1, 0, 0.04]), lit = mat('b0f0e0', 5), clay = Clay.on(root)!, stone = clay.as(basin), low = clay.as(dark), turned = (m: Stuff, rings: [number, number][], sides = 24) => clay.lathe(font, m, rings.map(([y, r]) => [y, r, r, -r]), new THREE.Matrix4(), sides, 0.02, { k: 0.03, firm: true });
  turned(low, [[0, 0.44], [0.07, 0.45], [0.12, 0.36], [0.2, 0.24], [0.28, 0.24], [0.34, 0.34]]); turned(stone, [[0.3, 0.32], [0.4, 0.56], [0.5, 0.7], [0.58, 0.74], [0.62, 0.78], [0.7, 0.78]]); clay.lathe(font, low, [[0.56, 0.55, 0.55, -0.55], [0.64, 0.66, 0.66, -0.66], [0.8, 0.68, 0.68, -0.68]], new THREE.Matrix4(), 24, 0, { cut: true, k: 0.02 });
  turned(low, [[0.5, 0.17], [0.62, 0.15], [0.74, 0.1], [0.86, 0.13], [0.94, 0.09], [1.06, 0.085]]); turned(stone, [[1.04, 0.1], [1.1, 0.24], [1.17, 0.36], [1.22, 0.39], [1.27, 0.39]]); clay.lathe(font, low, [[1.18, 0.26, 0.26, -0.26], [1.24, 0.33, 0.33, -0.33], [1.36, 0.34, 0.34, -0.34]], new THREE.Matrix4(), 24, 0, { cut: true, k: 0.015 }); turned(low, [[1.14, 0.07], [1.3, 0.055], [1.38, 0.075], [1.44, 0.035]], 16);
  for (let i = 0; i < 14; i++) { const q = i * 0.4488, S = Math.sin(q), C = Math.cos(q); clay.run(font, i % 2 ? stone : low, [[S * 0.36, 0.33, C * 0.36, 0.045], [S * 0.6, 0.43, C * 0.6, 0.06], [S * 0.74, 0.55, C * 0.74, 0.04]], { k: 0.03, firm: true }); }
  font.bar([0, 0.6, 0], [0, 0.645, 0], 0.66, 0.67, water, 1, 20).bar([0, 1.2, 0], [0, 1.235, 0], 0.31, 0.325, water, 1, 16); for (const [r, y] of [[0.5, 0.65], [0.24, 0.65], [0.17, 1.24]]) for (let i = 0; i < 9; i++) { const q = i * 0.698 + r * 7, q2 = q + 0.42; font.bar([Math.sin(q) * r, y, Math.cos(q) * r], [Math.sin(q2) * r, y, Math.cos(q2) * r], 0.012, 0.012, lit, 1, 3); }
  /** Where falling water is: out over the lip, then down faster and faster. */
  const fall = (q: number, r0: number, y0: number, out: number, drop: number, k: number): V => [Math.sin(q) * (r0 + out * k), y0 + 0.05 * k - (drop + 0.05) * k * k, Math.cos(q) * (r0 + out * k)];
  const spouts = [0.2, 1.1, 2.0, 2.95, 3.9, 4.75, 5.5], over = font.joint([0, 0, 0]); for (const q of spouts) { const w = 0.03 + rnd(q * 9) * 0.022; for (let i = 0; i < 6; i++) over.bar(fall(q, 0.37, 1.25, 0.14, 0.62, i / 6), fall(q, 0.37, 1.25, 0.14, 0.62, (i + 1) / 6), w * (1 - i * 0.08), w * (0.92 - i * 0.08), i % 3 ? water : lit, 1, 5); over.ball(fall(q, 0.37, 1.25, 0.14, 0.6, 1), [0.07, 0.02, 0.07], lit); }
  const jet = font.joint([0, 1.42, 0]); jet.bar([0, 0, 0], [0, 0.26, 0], 0.026, 0.034, lit, 1, 6); for (let i = 0; i < 6; i++) { const q = i * 1.047; for (let n = 0; n < 4; n++) { const at = (k: number): V => [Math.sin(q) * 0.22 * k, 0.26 + 0.12 * k - 0.6 * k * k * 0.75, Math.cos(q) * 0.22 * k]; jet.bar(at(n / 4), at((n + 1) / 4), 0.024 - n * 0.003, 0.02 - n * 0.003, n % 2 ? lit : water, 1, 5); } }
  // and over the front of the basin, on to whatever is in front of it
  const spill = [0.35, -0.5].map((q, i) => { const j = font.joint([Math.sin(q) * 0.76, 0.68, Math.cos(q) * 0.76]), d = [Math.sin(q), Math.cos(q)]; j.limb([[-d[0] * 0.08, 0.0, -d[1] * 0.08], [d[0] * 0.04, 0.0, d[1] * 0.04], [d[0] * 0.08, -0.14, d[1] * 0.08], [d[0] * 0.09, -0.36 - i * 0.12, d[1] * 0.09]], [0.05, 0.05, 0.034, 0.008], water); return j; });
  const beads = [0, 1, 2, 3].map((i) => { const j = font.joint([0, 0, 0]); j.ball([0, 0, 0], [0.028, 0.045, 0.028], lit); return { j, i }; });
  candle(font, -0.5, 0.72, -0.52, 0.17, 0.045); candle(font, -0.38, 0.72, -0.62, 0.1, 0.04);
  const neck = root.joint([0, 0.38, 0.4]); spread(neck, 1, [[b.neck[0], 0.42], [b.neck[1], 0.64], [b.head, 0.86]]); flesh(neck, slime, [[0, 0, -0.12, 0.27, 0.23], [0, 0.18, 0.1, 0.22, 0.2], [0, 0.42, 0.2, 0.2, 0.19], [0, 0.52, 0.36, 0.17, 0.15], [0, 0.48, 0.48, 0.08, 0.08]], { belly: pale, fold: 0.012, folds: 8 }); const mouth = b.head.joint([0, -0.02, 0.18]); mouth.ball([0, -0.04, 0.02], [0.05, 0.1, 0.05], black_); for (const x of [-0.05, 0, 0.05]) tusk(mouth, [x, 0.03, 0.05], [x, -0.03, 0.09], [x, -0.09, 0.06], 0.016, bone);
  const stalks = [1, -1].map((s) => { const a = b.head.joint([0.09 * s, 0.14, 0.02]), e = a.joint([0.07 * s, 0.24, 0.08]); a.limb([[0, 0, 0], [0.07 * s, 0.24, 0.08]], [0.045, 0.035], slime); e.limb([[0, 0, 0], [0.05 * s, 0.2, 0.1]], [0.035, 0.035], slime).ball([0.05 * s, 0.24, 0.11], [0.05, 0.06, 0.05], mat('a8d8c0', 5)); return [a, e]; });
  const loose = limber([...stalks.flatMap(([a, e]) => [[a, 9, 0.7], [e, 7, 0.85]] as Loose[]), ...spill.map((j) => [j, 8, 0.8] as Loose)]);
  return b.model({ w: 2.9, h: 2.9 }, ({ t, coil: k, hit, hurt, low }) => {
    // it draws its eyes in when it is touched, one before the other, and puts them out again when it has thought about it
    stalks.forEach(([a, e], i) => { const shy = Math.max(hurt, low, twitch(t, i * 7 + 3, 2.9) * 0.7), u = 1 - shy * 0.62; a.scale.set(1, u, 1); a.bend(k * -0.3 + hit * -0.5 + Math.sin(t * 1.9 + i * 2) * 0.16, 0, Math.sin(t * 1.3 + i * 3) * 0.14); e.bend(Math.sin(t * 1.9 + i * 2 - 0.8) * 0.25, 0, Math.sin(t * 2.3 + i) * 0.2); });
    spill.forEach((j, i) => j.bend(Math.sin(t * 5 + i) * 0.04 - k * 0.3 + hit * 0.3, 0, 0)); jet.scale.set(1 + Math.sin(t * 9) * 0.06, 1 + Math.sin(t * 6.3) * 0.12 + k * 0.6, 1 + Math.sin(t * 9) * 0.06); over.rotation.y = Math.sin(t * 3.1) * 0.02; beads.forEach(({ j, i }) => { const f = t * 1.5 + i * 0.27; j.position.set(...fall(spouts[(Math.floor(f) * 3 + i * 2) % spouts.length], 0.37, 1.25, 0.16, 0.6, f % 1)); }); loose(t);
  });
}

/** Old Bones: a boar that sleeps in the ossuary and gets up wearing it. */
function boar(): Model {
  const hide = mat('78402f', 7), fur = [mat('6c3c30', 10), mat('985c38', 10), mat('402830', 10)], ivory = mat('e0d0a4', 8), snout = mat('b86c60', 7);
  const root = new Joint(), b = beast(root, {
    at: [0, 1.02, -0.2], hips: [0, 0.04, -0.72], chest: [0, 0.14, 0.44], neck: [[0, 0.08, 0.66]], head: [0, 0, 0.84], jaw: [0, -0.24, 1.14],
    fore: { top: [0.33, -0.08, 0.44], mid: [0.38, -0.5, 0.28], end: [0.36, -0.86, 0.42], tip: [0.36, -1.02, 0.48] }, hind: { top: [0.3, -0.06, -0.66], mid: [0.37, -0.46, -0.42], end: [0.34, -0.74, -0.82], tip: [0.34, -1.02, -0.7] },
    tail: [[0, 0.1, -0.98], [0.02, -0.04, -1.08], [0, -0.2, -1.1]], ways: { heft: 2.4, rear: [0, 0.45], gape: 0.45, neck: 1.5, tail: 1.2 },
  }), body = b.trunk, head = b.head, jaw = b.jaw, B = flesh(body, hide, [[0, 0.0, -1.0, 0.28, 0.32], [0, 0.06, -0.7, 0.5, 0.52], [0, 0.12, -0.15, 0.56, 0.6], [0, 0.26, 0.4, 0.66, 0.74], [0, 0.1, 0.82, 0.46, 0.52]], { lump: 0.02 }); coat(body, B, { n: 200, len: 0.24, w: 0.09, m: fur, lift: 0.35, droop: 0.3, seed: 1 }); coat(body, B, { n: 60, len: 0.5, w: 0.09, m: fur, q: [-0.35, 0.35], u: [0.1, 0.95], lift: 0.9, seed: 7 });
  // other people's ribs, buckled on
  for (let i = 0; i < 6; i++) { const u = 0.26 + i * 0.09; for (const s of [1, -1]) { const pts: V[] = []; for (let n = 0; n < 6; n++) { const a = B(u + n * 0.012, s * (0.12 + n * 0.4)); pts.push(a.p.addScaledVector(a.n, 0.07).toArray() as V); } body.limb(pts, [0.055, 0.052, 0.048, 0.042, 0.034, 0.012], ivory); } } for (let i = 0; i < 7; i++) { const a = B(0.2 + i * 0.1, 0), p = a.p.addScaledVector(a.n, 0.09); tusk(body, p.toArray() as V, [p.x, p.y + 0.16, p.z - 0.05], [p.x, p.y + 0.3, p.z - 0.18], 0.07, ivory); }
  for (const [u, q, r, t] of [[0.74, 0.62, 0.19, 0.4], [0.76, -0.66, 0.18, -0.5], [0.6, 0.98, 0.15, 0.9], [0.58, -0.98, 0.15, -0.9], [0.68, 1.35, 0.14, 1.1], [0.67, -1.35, 0.14, -1.1]]) { const a = B(u, q), p = a.p.addScaledVector(a.n, 0.05); skullAt(b.fix(p.toArray() as V), [0, 0, 0], r, [-0.15, t, 0]); }
  flesh(head, hide, [[0, 0.1, -0.14, 0.42, 0.44], [0, 0.03, 0.18, 0.34, 0.34], [0, -0.12, 0.52, 0.2, 0.2], [0, -0.18, 0.74, 0.17, 0.16]]); flesh(head, snout, [[0, -0.18, 0.7, 0.17, 0.15], [0, -0.17, 0.8, 0.19, 0.17], [0, -0.17, 0.84, 0.12, 0.1]]); for (const s of [1, -1]) head.ball([0.07 * s, -0.17, 0.845], [0.035, 0.05, 0.02], black);
  // a skull over its own, too small, and doing its best
  Clay.on(head)?.run(head, stuff('b8a888', 'horn'), [[0.02, 0.44, -0.06, 0.2], [0.03, 0.36, 0.2, 0.2], [0.02, 0.16, 0.46, 0.12], [0.0, 0.06, 0.62, 0.05]], { k: 0.04, firm: true, flat: [[0, 1, 0.5], 0.6] }); for (const s of [1, -1]) { head.ball([0.2 * s, 0.14, 0.42], [0.075, 0.07, 0.06], black); tusk(head, [0.15 * s, -0.24, 0.6], [0.42 * s, -0.2, 0.78], [0.4 * s, 0.16, 0.86], 0.065, ivory); tusk(head, [0.17 * s, -0.16, 0.5], [0.34 * s, -0.1, 0.62], [0.33 * s, 0.1, 0.62], 0.045, ivory); carve(head, hide, [[0, 0.09, 0.03, -0.03], [0.14, 0.1, 0.03, -0.03], [0.32, 0.02, 0.01, -0.01]], [0.32 * s, 0.3, -0.02], [-0.4, 0, -0.9 * s], 6, 0.2); }
  flesh(jaw, hide, [[0, 0, -0.14, 0.22, 0.12], [0, -0.04, 0.18, 0.15, 0.08], [0, -0.03, 0.4, 0.09, 0.05]]);
  const hoof = mat('2c2020', 8); [...b.fore, ...b.hind].forEach((l, i) => { const F = shank(l, hide, i < 2 ? [0.25, 0.13, 0.085, 0.08] : [0.28, 0.15, 0.08, 0.08]); for (const c of [-1, 1]) l.end.box([F[0] + c * 0.045, F[1] + 0.06, F[2] + 0.02], [0.078, 0.12, 0.2], hoof, [0, c * 0.1, 0]); });
  string(b.tail, [0.042, 0.032, 0.024, 0.02], hide, [0, -0.14, 0]); b.tail[2].bar([0, -0.12, 0], [0, -0.32, -0.02], 0.05, 0.01, fur[2], 1, 5);
  // it digs at the floor before it comes, and throws its head up at the end of it
  return b.model({ w: 3.9, h: 2.9 }, (c) => { head.rotation.x -= c.hit * 0.45; if (c.heavy > 0.5 && c.coil > 0.4) { const f = b.feet.all[2]; f.want.z -= Math.max(0, Math.sin(c.t * 9)) * 0.5; } });
}

/** Blocked Drain: the undercroft had one complaint, and this is it. */
function lamprey(): Model {
  const skin = mat('5c7c80', 7), back = mat('24485c', 7), belly = mat('d8a88c', 7), hair = [mat('2c2820', 10), mat('443c2c', 10), mat('38442c', 10)], clayPipe = stuff('a8582c', 'stone', { amp: 0.7, moss: 0.22 }), lip = stuff('a86c48', 'stone', { amp: 0.5 }), brick = stuff('6c4c44', 'stone', { amp: 0.5, moss: 0.3 }), grout = stuff('4c484c', 'stone', { amp: 0.6, moss: 0.15 });
  const root = new Joint(), clay = Clay.on(root)!, wet = clay.as(skin, back, belly), blotch = clay.as(back), pink = stuff('7c3c40', 'wet'), pus = clay.as(belly), pipe = root.joint([0, 0.34, -0.5], [1.22, 0.3, 0]);
  // the main it came up, what is left of the wall that was round it, and the wet
  clay.lathe(pipe, clayPipe, [[-1.0, 0.36, 0.36, -0.36], [-0.7, 0.42, 0.42, -0.42], [0.45, 0.42, 0.42, -0.42]], new THREE.Matrix4(), 20, 0.06, { k: 0.03, firm: true }).lathe(pipe, lip, [[0.38, 0.49, 0.49, -0.49], [0.46, 0.53, 0.53, -0.53], [0.66, 0.53, 0.53, -0.53], [0.72, 0.49, 0.49, -0.49]], new THREE.Matrix4(), 20, 0.05, { k: 0.02, firm: true }).lathe(pipe, blotch, [[-0.3, 0.33, 0.33, -0.33], [0.9, 0.37, 0.37, -0.37]], new THREE.Matrix4(), 20, 0, { cut: true, k: 0.03 }); clay.lump(pipe, blotch, [0.34, 0.74, -0.34], [0.24, 0.3, 0.2], { cut: true, k: 0.02 }); for (const y of [-0.55, -0.1]) clay.lathe(pipe, lip, [[y, 0.45, 0.45, -0.45], [y + 0.09, 0.45, 0.45, -0.45]], new THREE.Matrix4(), 20, 0.05, { k: 0.02, firm: true });
  for (const [x, y, z, a, b, c, q] of [[0.56, 0.12, -0.2, 0.17, 0.1, 0.12, 0.4], [0.62, 0.3, -0.36, 0.17, 0.1, 0.12, 0.1], [0.5, 0.1, -0.52, 0.18, 0.1, 0.12, -0.3], [-0.6, 0.1, -0.3, 0.17, 0.1, 0.12, -0.5], [-0.54, 0.11, -0.62, 0.17, 0.1, 0.12, 0.2], [-0.58, 0.29, -0.5, 0.16, 0.09, 0.12, 0.7], [0.72, 0.07, 0.24, 0.14, 0.08, 0.1, 1.1], [-0.7, 0.06, 0.28, 0.13, 0.075, 0.1, 0.3]]) clay.rock(root, brick, [x, y, z], [a, b, c], x * 9 + z * 5, { turn: [0.1 * q, q, 0.15 * q], faces: 10 }); clay.lump(root, grout, [0, 0.02, -0.42], [0.72, 0.12, 0.62], { k: 0.08, firm: true });
  raw(() => { const slick = mat('283c38', 10), shine = mat('4c7468', 10), out: [number, number][] = [], inn: [number, number][] = []; for (let i = 0; i < 22; i++) { const q = (i / 22) * 6.283, r = 1 + Math.sin(q * 3 + 1) * 0.12 + (rnd(i * 5) - 0.5) * 0.14; out.push([Math.cos(q) * 0.86 * r, Math.sin(q) * 0.6 * r]); inn.push([Math.cos(q) * 0.55 * r - 0.08, Math.sin(q) * 0.3 * r]); } root.plate(out, 0.02, slick, [0.02, 0.012, 0.32], [Math.PI / 2, 0, 0]).plate(inn, 0.01, shine, [0.05, 0.026, 0.4], [Math.PI / 2, 0, 0]); });
  const s0 = snake(root, { at: [0, 0.32, 0.02], rise: [[0, 0.32, 0.2], [0, 0.66, 0.23], [0, 0.98, 0.21], [0, 1.3, 0.17], [0, 1.54, 0.23]], head: [0, 1.72, 0.37], ways: { heft: 1.3, reach: 1, sway: 1.1, gape: 0, lie: 0.42 } }), a = s0.trunk, b = a.joint([0, 0.62, 0.22]), c = b.joint([0, 0.68, -0.05]), head = s0.head; b.userData.spread = c.userData.spread = a.userData.spread;
  clay.body(a, wet, [[0, 0.06, -0.55, 0.31, 0.31], [0, 0, -0.15, 0.36, 0.35], [0, 0.22, 0.18, 0.38, 0.35], [0, 0.66, 0.24, 0.3, 0.29]]).body(b, wet, [[0, -0.12, 0.0, 0.32, 0.3], [0, 0.18, 0.02, 0.33, 0.33], [0, 0.45, 0.0, 0.26, 0.25], [0, 0.72, -0.05, 0.25, 0.25]]).body(c, wet, [[0, -0.1, 0.01, 0.25, 0.25], [0, 0.16, 0.0, 0.29, 0.3], [0, 0.44, 0.2, 0.28, 0.28]]);
  // rings of slack skin, piled up on the inside of every bend
  for (const [j, y, z, r, d] of [[a, 0.3, 0.2, 0.36, 0.05], [a, 0.45, 0.23, 0.34, 0.045], [a, 0.6, 0.24, 0.31, 0.05], [b, 0.02, 0.01, 0.325, 0.05], [b, 0.3, 0.01, 0.31, 0.045], [b, 0.42, 0.0, 0.275, 0.04], [b, 0.56, -0.02, 0.25, 0.045], [b, 0.67, -0.04, 0.25, 0.04], [c, 0.04, 0.0, 0.27, 0.04], [c, 0.3, 0.09, 0.285, 0.035]] as [Joint, number, number, number, number][]) { const ring: [number, number, number, number][] = []; for (let i = 0; i <= 8; i++) { const q = -2.1 + i * 0.525; ring.push([Math.sin(q) * r, y + Math.sin(q * 2 + y * 9) * 0.02 - Math.cos(q) * 0.03, z + Math.cos(q) * r, d * (0.35 + 0.65 * Math.sin((i / 8) * 3.14))]); } clay.run(j, wet, ring, { k: 0.05 }); }
  // seven slits a side, the way they have; sores where the pipe has rubbed
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const y = 0.34 - i * 0.075, j = i < 5 ? c : b, Y = i < 5 ? y : 0.68 + y, z = i < 5 ? 0.1 - i * 0.02 : -0.03; clay.lump(j, pink, [0.29 * s, Y, z + 0.02], [0.05, 0.022, 0.07], { cut: true, k: 0.02 }).run(j, blotch, [[0.27 * s, Y + 0.03, z - 0.06, 0.012], [0.3 * s, Y + 0.034, z + 0.02, 0.02], [0.27 * s, Y + 0.024, z + 0.1, 0.012]], { k: 0.02 }); }
  for (let i = 0; i < 34; i++) { const j = [a, b, c][i % 3], y = [0.1, -0.05, 0][i % 3] + rnd(i * 3) * 0.6, q = rnd(i * 7) * 6.283, z0 = j === a ? 0.18 : 0, R = j === a ? 0.355 : j === b ? 0.29 : 0.27, r = 0.018 + rnd(i * 13) ** 2 * 0.045; clay.lump(j, i % 4 === 0 ? pus : blotch, [Math.sin(q) * R, y, z0 + Math.cos(q) * R], [r, r, r], { k: 0.03 }); }
  // a mouth all the way round, and nothing behind it but more of the same
  flesh(head, back, [[0, -0.06, -0.12, 0.28, 0.27], [0, 0.03, 0.12, 0.3, 0.29], [0, 0.02, 0.32, 0.36, 0.35], [0, 0, 0.42, 0.39, 0.38]], { back, belly }); clay.lump(head, stuff('8c3034', 'wet', { amp: 0.5 }), [0, 0, 0.62], [0.32, 0.31, 0.42], { cut: true, k: 0.05 }).lump(head, stuff('140a10', 'hide'), [0, 0, 0.3], [0.14, 0.14, 0.34], { cut: true, k: 0.05 });
  const frill = stuff('6c4844', 'wet', { under: '8c6458' }); for (let i = 0; i < 26; i++) { const q = i * 0.24166, r = 0.36 + rnd(i) * 0.02, l = 0.03 + rnd(i * 3) * 0.08; clay.run(head, frill, [[Math.sin(q) * r, Math.cos(q) * r, 0.4, 0.045], [Math.sin(q) * (r + l * 0.5), Math.cos(q) * (r + l * 0.5), 0.45 + l * 0.3, 0.028], [Math.sin(q) * (r + l), Math.cos(q) * (r + l) - l * 0.4, 0.47, 0.014]], { k: 0.035 }); }
  raw(() => { for (const [n, r, l, z] of [[15, 0.315, 0.1, 0.42], [12, 0.235, 0.09, 0.33], [8, 0.15, 0.07, 0.24]]) for (let i = 0; i < n; i++) { const q = (i / n) * 6.283 + r * 5, x = Math.sin(q), y = Math.cos(q), k = l * (0.7 + rnd(i * 5 + n) * 0.7); if (rnd(i * 9 + n) < 0.12) continue; tusk(head, [x * r, y * r, z], [x * r * 0.94, y * r * 0.94, z + k * 0.8], [x * (r - k * 0.9), y * (r - k * 0.9), z + k * 0.55], 0.03, bone); } });
  for (const s of [1, -1]) head.ball([0.26 * s, 0.15, 0.1], [0.046, 0.05, 0.05], black);
  // the grate it came through, which it now wears
  raw(() => { const ring: V[] = []; for (let i = 0; i <= 18; i++) { const q = (i / 18) * 6.283; ring.push([Math.sin(q) * 0.4, 0.02 + Math.sin(q) * 0.09, 0.03 + Math.cos(q) * 0.38]); } b.limb(ring, ring.map(() => 0.034), rust); for (const [q, l, u, w] of [[0.3, 0.3, -0.5, 0.2], [1.15, 0.22, 0.7, 0], [1.9, 0.34, 0.35, -0.2], [2.7, 0.2, 0.8, 0.2], [3.6, 0.32, 0.5, 0], [4.5, 0.26, -0.3, 0.3], [5.4, 0.36, 0.6, -0.2]]) { const S = Math.sin(q), C = Math.cos(q), p: V = [S * 0.4, 0.02 + S * 0.09, 0.03 + C * 0.38]; b.limb([p, [p[0] + S * l * 0.45, p[1] + u * l * 0.5, p[2] + C * l * 0.45], [p[0] + S * l * 0.7 + C * w * l, p[1] + u * l * 1.2, p[2] + C * l * 0.7 - S * w * l]], [0.032, 0.028, 0.024], q > 3 ? rust : iron); } });
  // and everything anyone ever put down it
  for (const [j, n, y, z, R, l] of [[b, 11, 0.0, 0.03, 0.39, 0.42], [a, 7, 0.42, 0.22, 0.36, 0.3], [pipe, 8, 0.7, 0, 0.5, 0.0]] as [Joint, number, number, number, number, number][]) for (let i = 0; i < n && l; i++) { const q = i * (6.283 / n) + rnd(i * 3) * 0.5, S = Math.sin(q), C = Math.cos(q), L = l * (0.5 + rnd(i * 7 + n)); clay.run(j, clay.as(hair[i % 3]), [[S * R, y + 0.02, z + C * R, 0.03], [S * R * 1.08, y - L * 0.5, z + C * R * 1.08, 0.038], [S * R * 1.02, y - L, z + C * R * 1.05, 0.01]], { k: 0.03 }); }
  // a fin down the back, gone to rags
  for (const [j, y, z, h] of [[a, 0.35, -0.12, 0.5], [b, 0.36, -0.26, 0.6], [c, 0.14, -0.27, 0.42]] as [Joint, number, number, number][]) for (let i = 0; i < 5; i++) { const Y = y - h / 2 + (i / 5) * h, l = 0.12 + rnd(i * 5 + h * 9) * 0.12; clay.run(j, blotch, [[0, Y, z + 0.06, 0.05], [0, Y + 0.05, z - l * 0.5, 0.034], [0.02, Y - 0.02, z - l, 0.01]], { k: 0.05, flat: [[1, 0, 0], 0.5] }); }
  // it swallows even when there is nothing to swallow
  return s0.model({ w: 3, h: 2.9 }, ({ t, coil: k, hit, chan, fall }) => { const m = 1 + k * 0.18 + hit * 0.14 + chan * 0.16 + Math.sin(t * 4) * 0.02 - fall * 0.1; head.scale.set(m, m, 1); });
}

/** Wet Dog: went down with the barge. Came back up with a good deal of it. */
function hound(): Model {
  const skin = mat('8caca8', 7), dark = mat('3c6470', 7), weed = [mat('4c7834', 10), mat('84a038', 10), mat('2c5444', 10)], plank = mat('8c7450', 9), gum = mat('8c343c', 7);
  const root = new Joint(), b = beast(root, {
    at: [0, 1.0, -0.1], hips: [0, 0.02, -0.58], chest: [0, 0.02, 0.4], neck: [[0, 0.12, 0.58], [0, 0.2, 0.78]], head: [0, 0.28, 0.94], jaw: [0, 0.19, 1.04],
    fore: { top: [0.17, 0, 0.42], mid: [0.2, -0.42, 0.26], end: [0.19, -0.82, 0.4], tip: [0.19, -1, 0.5] }, hind: { top: [0.15, 0, -0.62], mid: [0.2, -0.4, -0.38], end: [0.18, -0.68, -0.8], tip: [0.19, -1, -0.68] },
    tail: [[0, 0.04, -0.76], [0, -0.06, -0.98], [0, -0.16, -1.2], [0, -0.22, -1.42]], ways: { heft: 1.1, rear: [0.15, 0.7], gape: 0.75, neck: 1.1, pant: 0.12 },
  }), body = b.trunk, neck = b.neck[0], head = b.head, jaw = b.jaw, B = flesh(body, skin, [[0, 0.0, -0.78, 0.15, 0.18], [0, 0.0, -0.55, 0.22, 0.26], [0, 0.06, -0.15, 0.2, 0.22], [0, -0.02, 0.28, 0.29, 0.4], [0, 0.08, 0.62, 0.2, 0.26]], { back: dark });
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const pts: V[] = []; for (let n = 0; n < 5; n++) { const a = B(0.36 + i * 0.075, s * (0.25 + n * 0.5)); pts.push(a.p.addScaledVector(a.n, 0.045).toArray() as V); } for (let n = 0; n < 4; n++) body.bar(pts[n], pts[n + 1], 0.045 - n * 0.006, 0.04 - n * 0.008, plank, 0.6, 5); } body.limb([[0, 0.24, -0.6], [0, 0.32, -0.1], [0, 0.42, 0.34], [0, 0.4, 0.66]], [0.045, 0.06, 0.065, 0.05], plank); for (const z of [-0.3, 0.12, 0.46]) body.bar([0, 0.36, z], [0.02, 0.56 + z * 0.1, z - 0.1], 0.035, 0.012, iron, 1, 5);
  coat(body, B, { n: 100, len: 0.42, w: 0.08, m: weed, u: [0.5, 0.98], q: [-1.3, 1.3], lift: 0.3, droop: 0.9, seed: 1 }); coat(body, B, { n: 44, len: 0.24, w: 0.07, m: weed, u: [0.03, 0.4], q: [-1.1, 1.1], lift: 0.2, droop: 0.9, seed: 2 });
  const N = flesh(neck, dark, [[0, -0.06, -0.16, 0.2, 0.25], [0, 0.03, 0.08, 0.16, 0.19], [0, 0.08, 0.2, 0.14, 0.155]]); flesh(b.neck[1], dark, [[0, -0.02, -0.06, 0.145, 0.16], [0, 0.04, 0.08, 0.135, 0.145], [0, 0.08, 0.18, 0.12, 0.125]]); coat(neck, N, { n: 70, len: 0.4, w: 0.08, m: weed, lift: 0.25, droop: 1, seed: 3 });
  flesh(head, skin, [[0, 0.02, -0.12, 0.13, 0.13], [0, 0.03, 0.08, 0.16, 0.14], [0, -0.03, 0.28, 0.09, 0.09], [0, -0.05, 0.56, 0.07, 0.065], [0, -0.06, 0.64, 0.04, 0.04]], { back: dark }); head.ball([0, -0.03, 0.64], [0.045, 0.035, 0.035], black); flesh(jaw, skin, [[0, 0, -0.06, 0.1, 0.05], [0, -0.02, 0.2, 0.07, 0.035], [0, -0.01, 0.44, 0.05, 0.025]], { back: gum });
  for (const s of [1, -1]) { head.ball([0.12 * s, 0.08, 0.17], [0.035, 0.035, 0.04], black); const e = head.joint([0.11 * s, 0.12, -0.05], [-0.8, 0, -0.5 * s]); carve(e, dark, [[0, 0.06, 0.025, -0.025], [0.12, 0.05, 0.02, -0.02], [0.28, 0.01, 0.008, -0.008]], [0, 0, 0], [0, 0, 0], 6, 0.3); for (let i = 0; i < 5; i++) { tusk(head, [0.065 * s, -0.08, 0.26 + i * 0.08], [0.07 * s, -0.13, 0.27 + i * 0.08], [0.06 * s, -0.17 - (i === 4 ? 0.06 : 0), 0.26 + i * 0.08], 0.017, bone); tusk(jaw, [0.05 * s, 0.01, 0.14 + i * 0.07], [0.055 * s, 0.05, 0.15 + i * 0.07], [0.05 * s, 0.09, 0.14 + i * 0.07], 0.014, bone); } }
  [...b.fore, ...b.hind].forEach((l, i) => { const F = shank(l, skin, i < 2 ? [0.13, 0.066, 0.045, 0.036] : [0.18, 0.09, 0.042, 0.036]); l.end.ball([F[0], F[1] + 0.035, F[2] + 0.02], [0.062, 0.036, 0.1], dark); for (const c of [-1, 0, 1]) l.end.bar([F[0] + c * 0.035, F[1] + 0.035, F[2] + 0.09], [F[0] + c * 0.046, F[1] + 0.008, F[2] + 0.18], 0.015, 0.003, bone, 1, 4); });
  string(b.tail, [0.062, 0.05, 0.036, 0.024, 0.006], dark, [0, 0.04, -0.2]); for (let i = 0; i < 7; i++) { const j = b.tail[1 + (i >> 1) % 3]; j.bar([0, -0.02, -(i % 2) * 0.1], [0.05 * (i % 2 ? 1 : -1), -0.28, -(i % 2) * 0.1 - 0.06], 0.04, 0.004, weed[i % 3], 0.4, 4); } chain(neck, [0.16, 0.0, 0.12], [-0.16, 0.0, 0.12], 0.26, 8, rust, 0.026);
  return b.model({ w: 3.5, h: 2.7 });
}

/** Leading Light: boats steer by it. That is the arrangement. */
function angler(): Model {
  const skin = mat('625474', 7), back = mat('382e54', 7), belly = mat('d4a890', 7), fin = mat('94485c', 7), glim = mat('ffd070', 5), copper = mat('4c8c74', 4);
  const root = new Joint(), b = beast(root, {
    at: [0, 0.98, -0.12], hips: [0, 0, -0.62], chest: [0, 0.04, 0.12], neck: [], head: [0, 0.16, 0.3], jaw: [0, -0.2, 0.1],
    fore: { top: [0.4, -0.22, 0.16], mid: [0.66, -0.42, 0.06], end: [0.64, -0.82, 0.24], tip: [0.66, -0.98, 0.42] }, hind: { top: [0.24, -0.2, -0.5], mid: [0.48, -0.42, -0.34], end: [0.46, -0.8, -0.6], tip: [0.48, -0.98, -0.44] },
    tail: [[0, 0.02, -0.86], [0, 0.02, -1.06]], ways: { heft: 1.7, rear: [0.12, 0.5], gape: 0.75, sprawl: 1, tail: 1.6 },
  }), body = b.trunk, head = b.head, jaw = b.jaw, clay = Clay.on(root)!, wet = clay.as(skin, back, belly), deep = stuff('2c1420', 'wet'), maw = stuff('0c060a', 'hide'), rag = clay.as(fin); flesh(body, skin, [[0, 0.02, -1.0, 0.1, 0.16], [0, 0.0, -0.7, 0.26, 0.34], [0, 0.04, -0.25, 0.46, 0.56], [0, 0.06, 0.2, 0.55, 0.62], [0, 0.08, 0.46, 0.5, 0.5]], { back, belly });
    clay.body(head, wet, [[0, 0.02, -0.16, 0.52, 0.48], [0, 0.1, 0.14, 0.5, 0.36], [0, 0.1, 0.4, 0.4, 0.23], [0, 0.07, 0.56, 0.24, 0.1]], { k: 0.12 }).body(jaw, wet, [[0, -0.06, -0.1, 0.47, 0.26], [0, -0.14, 0.32, 0.53, 0.17], [0, -0.09, 0.64, 0.44, 0.13], [0, -0.02, 0.86, 0.24, 0.07]], { k: 0.1 });
  // the mouth goes back a long way, and the lower jaw has outgrown it
  clay.lump(body, deep, [0, 0.03, 0.62], [0.47, 0.15, 0.5], { cut: true, k: 0.05 }).lump(body, maw, [0, 0.02, 0.42], [0.36, 0.13, 0.4], { cut: true, k: 0.04 }); body.ball([0, 0.02, 0.3], [0.4, 0.17, 0.3], black);
  for (const s of [1, -1]) { clay.run(jaw, wet, [[0.5 * s, 0.03, 0.12, 0.05], [0.49 * s, 0.03, 0.42, 0.055], [0.36 * s, 0.04, 0.7, 0.05], [0.1 * s, 0.06, 0.88, 0.045]], { k: 0.05 }).run(head, wet, [[0.42 * s, 0.24, 0.02, 0.09], [0.4 * s, 0.31, 0.24, 0.1], [0.26 * s, 0.28, 0.42, 0.06]], { k: 0.08 }).run(body, wet, [[0.52 * s, 0.2, 0.12, 0.05], [0.6 * s, -0.02, 0.02, 0.055], [0.5 * s, -0.28, 0.06, 0.05]], { k: 0.06 }); for (let i = 0; i < 4; i++) clay.run(body, deep, [[0.54 * s, 0.14 - i * 0.02, -0.12 - i * 0.09, 0.012], [0.585 * s, -0.04, -0.16 - i * 0.09, 0.02], [0.5 * s, -0.22, -0.12 - i * 0.09, 0.012]], { cut: true, k: 0.02 }); }
  // needles, not a comb: a few far too long, the rest filling in, every one leaning back down the throat
  raw(() => { const glass = mat('a8ac9c', 8), root_ = mat('7c5058', 7);
    for (const [q, l, w] of [[-1.35, 0.13, 0.02], [-1.1, 0.24, 0.026], [-0.86, 0.12, 0.018], [-0.62, 0.42, 0.036], [-0.4, 0.17, 0.02], [-0.2, 0.11, 0.018], [0.03, 0.26, 0.026], [0.25, 0.13, 0.018], [0.5, 0.5, 0.04], [0.74, 0.15, 0.02], [0.95, 0.3, 0.028], [1.2, 0.16, 0.02], [1.42, 0.1, 0.016]] as const) { const x = Math.sin(q) * 0.45, z = 0.36 + Math.cos(q) * 0.5, y = 0.03 + Math.cos(q) * 0.03, nx = Math.sin(q), nz = Math.cos(q); tusk(jaw, [x, y, z], [x + nx * l * 0.24, y + l * 0.55, z + nz * l * 0.22], [x - nx * l * 0.12, y + l, z - nz * l * 0.2], w, glass); jaw.ball([x, y + 0.01, z], [w * 1.25, w * 0.9, w * 1.25], root_); }
    for (const [q, l, w] of [[-1.25, 0.11, 0.018], [-0.98, 0.2, 0.024], [-0.74, 0.1, 0.018], [-0.36, 0.27, 0.028], [-0.12, 0.12, 0.018], [0.14, 0.18, 0.022], [0.38, 0.09, 0.016], [0.66, 0.22, 0.026], [0.86, 0.12, 0.018], [1.12, 0.2, 0.022], [1.32, 0.1, 0.016]] as const) { const x = Math.sin(q) * 0.38, z = 0.18 + Math.cos(q) * 0.36, y = -0.015, nx = Math.sin(q), nz = Math.cos(q); tusk(head, [x, y + 0.02, z], [x + nx * l * 0.2, y - l * 0.5, z + nz * l * 0.16], [x - nx * l * 0.14, y - l, z - nz * l * 0.24], w, glass); head.ball([x, y + 0.01, z], [w * 1.25, w, w * 1.25], root_); } });
  // eyes that have not been needed for some time
  for (const s of [1, -1]) raw(() => head.ball([0.42 * s, 0.24, 0.3], [0.085, 0.08, 0.075], black).ball([0.482 * s, 0.25, 0.368], [0.022, 0.024, 0.02], black));
  // tatters along the jaw, warts along the flank, and a few small lights of its own
  for (let i = 0; i < 9; i++) { const q = -1.3 + i * 0.325, x = Math.sin(q) * 0.44, z = 0.32 + Math.cos(q) * 0.46, l = 0.1 + rnd(i * 5) * 0.16; clay.run(jaw, rag, [[x, -0.16, z, 0.032], [x * 1.08, -0.2 - l * 0.6, z + 0.03, 0.026], [x * 1.02, -0.2 - l, z, 0.01]], { k: 0.04 }); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = -0.72 + rnd(i * 3) * 0.95, y = rnd(i * 7) * 0.62 - 0.16, w = 0.5 * Math.sqrt(Math.max(0.05, 1 - (z + 0.05) ** 2 * 1.3)) * Math.sqrt(Math.max(0.1, 1 - ((y - 0.05) / 0.62) ** 2)), r = 0.026 + rnd(i * 11) * 0.03; if (i % 5 === 0) body.ball([w * 1.05 * s, y * 0.5, z], 0.02, mat('70d0c0', 5)); else clay.lump(body, clay.as(back), [w * s, y, z], r, { k: 0.03 }); }
  // the lamp is off a harbour wall; the stalk is its own
  const r1 = head.joint([0, 0.36, 0.05]), r2 = r1.joint([0, 0.5, 0.12]), lamp = r2.joint([0, 0.16, 0.52]); r1.limb([[0, -0.06, 0], [0, 0.26, -0.02], [0, 0.5, 0.12]], [0.07, 0.05, 0.042], back); r2.limb([[0, 0, 0], [0, 0.18, 0.24], [0, 0.16, 0.52]], [0.042, 0.034, 0.026], back); lamp.bar([0, 0, 0], [0, -0.08, 0], 0.02, 0.02, iron, 1, 4).bar([0, -0.08, 0], [0, -0.17, 0], 0.05, 0.15, copper, 1, 6).bar([0, -0.17, 0], [0, -0.4, 0], 0.095, 0.095, glim, 1, 6).bar([0, -0.4, 0], [0, -0.46, 0], 0.14, 0.1, copper, 1, 6); for (let i = 0; i < 4; i++) { const q = i * 1.571; lamp.bar([Math.cos(q) * 0.115, -0.17, Math.sin(q) * 0.115], [Math.cos(q) * 0.115, -0.41, Math.sin(q) * 0.115], 0.014, 0.014, copper, 1, 4); }
  // it has learnt to walk on its fins, and wishes it had not
  [...b.fore, ...b.hind].forEach((l, i) => { const s = l.s, F = shank(l, skin, i < 2 ? [0.2, 0.12, 0.08, 0.06] : [0.18, 0.11, 0.07, 0.06]); for (const c of [-1, 0, 1]) l.end.limb([[F[0] * 0.5, F[1] * 0.6, F[2] * 0.4], [F[0] + c * 0.1 * s, F[1] + 0.05, F[2] + 0.04], [F[0] + c * 0.19 * s, F[1] + 0.015, F[2] + 0.18]], [0.055, 0.036, 0.008], fin); l.end.plate([[0, -0.16], [-0.17, 0.16], [0, 0.1], [0.17, 0.16]], 0.02, fin, [F[0], F[1] + 0.03, F[2]], [Math.PI / 2, 0, 0]); });
  string(b.tail, [0.16, 0.12, 0.06], skin, [0, 0, -0.2]); b.tail[1].plate([[0.12, 0.1], [-0.2, 0.42], [-0.42, 0.4], [-0.3, 0.16], [-0.4, 0], [-0.3, -0.16], [-0.36, -0.36], [-0.16, -0.3], [0.12, -0.1]], 0.03, fin, [0, 0, 0], [0, -Math.PI / 2, 0]); const sail = b.fix([0, 0.52, -0.3]); sail.plate([[0.3, 0], [0.24, 0.3], [0.06, 0.24], [-0.06, 0.4], [-0.2, 0.22], [-0.36, 0.28], [-0.42, -0.1]], 0.025, fin, [0, 0, 0], [0, -Math.PI / 2, 0]);
  const loose = limber([[r1, 8, 0.7], [r2, 7, 0.8], [lamp, 6, 0.9], [sail, 9, 0.7]]);
  // the light goes out ahead of it and swings about on its own
  return b.model({ w: 3.2, h: 2.9 }, ({ t, coil: k, hit, chan, hurt }) => { r1.bend(-k * 0.5 + hit * 0.45 + chan * 0.3 - hurt * 0.4 + Math.sin(t * 1.6) * 0.07, 0, Math.sin(t * 1.1) * 0.12); r2.bend(-k * 0.3 + hit * 0.5 + Math.sin(t * 1.6 - 1) * 0.1, 0, Math.sin(t * 1.1 - 0.8) * 0.1); lamp.bend(k * 0.8 - hit * 0.8 - chan * 0.3, 0, Math.sin(t * 2) * 0.22); lamp.scale.setScalar(1 + chan * (0.35 + 0.12 * Math.sin(t * 24))); sail.bend(0, 0, Math.sin(t * 1.9) * 0.1); loose(t); });
}

/** The Canary: the men stopped coming back. The canary did not. */
function canary(): Model {
  const skin = mat('c88468', 7), dirty = mat('dca428', 1), soot = mat('543c48', 1), pale = mat('f0cc50', 1), down = [mat('d0a02c', 10), mat('84602c', 10), mat('ecc448', 10)], beak = mat('4c4444', 8), wire = mat('8c7050', 4);
  const root = new Joint(), b = beast(root, {
    at: [0, 1.12, -0.1], hips: [0, -0.04, -0.26], chest: [0, 0.12, 0.24], neck: [[0, 0.22, 0.38], [0, 0.54, 0.58]], head: [0, 0.84, 0.64], jaw: [0, 0.8, 0.78],
    hind: { top: [0.16, -0.16, -0.08], mid: [0.2, -0.42, 0.14], end: [0.19, -0.74, -0.14], tip: [0.19, -1.12, 0.0] }, wing: { top: [0.27, 0.16, 0.16], mid: [0.77, 0.06, -0.04], end: [0.95, -0.18, -0.34], tip: [1.05, -0.6, -0.5] },
    tail: [[0, -0.06, -0.58]], ways: { heft: 0.7, hop: 1, peck: 1, wing: 1, beat: 15, neck: 0.9, gape: 0.7, rear: [0.1, 0.4], tail: 0.4, lie: 0.5, tuck: 1 },
  }), body = b.trunk, [n1, n2] = b.neck, head = b.head, jaw = b.jaw, B = flesh(body, skin, [[0, -0.06, -0.62, 0.13, 0.14], [0, 0.0, -0.36, 0.28, 0.29], [0, 0.04, 0.02, 0.35, 0.36], [0, 0.12, 0.3, 0.27, 0.28], [0, 0.26, 0.42, 0.15, 0.16]]); coat(body, B, { n: 230, len: 0.23, w: 0.12, m: down, lift: 0.4, droop: 0.15, seed: 1 }); coat(body, B, { n: 50, len: 0.24, w: 0.1, m: [mat('5c4c44', 10)], q: [2.4, 3.9], lift: 0.4, droop: 0.4, seed: 5 });
  n1.limb([[0, 0, 0], [0, 0.14, 0.14], [0, 0.32, 0.2]], [0.13, 0.095, 0.085], skin); n2.limb([[0, 0, 0], [0, 0.16, 0.04], [0, 0.3, 0.06]], [0.085, 0.08, 0.085], skin); for (let i = 0; i < 16; i++) { const q = i * 0.39; n1.bar([Math.cos(q) * 0.12, 0.02, 0.02 + Math.sin(q) * 0.12], [Math.cos(q) * 0.27, 0.0 + rnd(i) * 0.12, 0.02 + Math.sin(q) * 0.27], 0.045, 0.005, down[i % 3], 0.5, 4); }
  // it kept the cage, as a collar
  const cage = n1.joint([0, 0.12, 0.12], [0.35, 0, 0.1]); for (const [y, r] of [[-0.06, 0.4], [0.2, 0.38], [0.44, 0.27]]) for (let i = 0; i < 14; i++) { const q = i * 0.4488, w = q + 0.4488; if (y > 0.3 && i > 8) continue; cage.bar([Math.cos(q) * r, y, Math.sin(q) * r], [Math.cos(w) * r, y, Math.sin(w) * r], 0.024, 0.024, wire, 1, 4); } for (let i = 0; i < 14; i++) { const q = i * 0.4488, top = i > 8 ? 0.22 + rnd(i) * 0.16 : 0.44, r = i > 8 ? 0.42 : 0.27; cage.bar([Math.cos(q) * 0.4, -0.06, Math.sin(q) * 0.4], [Math.cos(q) * 0.38, 0.2, Math.sin(q) * 0.38], 0.015, 0.015, wire, 1, 4).bar([Math.cos(q) * 0.38, 0.2, Math.sin(q) * 0.38], [Math.cos(q) * r, top, Math.sin(q) * r], 0.015, 0.013, wire, 1, 4); }
  flesh(head, skin, [[0, -0.02, -0.12, 0.1, 0.1], [0, 0.03, 0.04, 0.125, 0.125], [0, 0.0, 0.18, 0.075, 0.08]]); tusk(head, [0, 0.03, 0.15], [0, 0.07, 0.42], [0, -0.17, 0.52], 0.09, beak); tusk(jaw, [0, 0, 0], [0, -0.03, 0.16], [0, -0.05, 0.28], 0.055, beak); for (const s of [1, -1]) head.ball([0.095 * s, 0.06, 0.1], 0.042, black); for (let i = 0; i < 6; i++) head.bar([0, 0.12, -0.02 - i * 0.02], [(i % 3 - 1) * 0.08, 0.26 + rnd(i) * 0.1, -0.14 - i * 0.03], 0.02, 0.003, down[i % 3], 0.5, 4);
  // half its feathers, and all of its opinions
  b.wings.forEach(({ s, up: a, mid: f }) => { a.limb([[0, 0, 0], [0.26 * s, 0.06, -0.06], [0.5 * s, -0.1, -0.2]], [0.11, 0.08, 0.06], skin); f.limb([[0, 0, 0], [0.18 * s, -0.24, -0.3]], [0.06, 0.035], skin); for (let i = 0; i < 6; i++) if (!(s < 0 && i === 3)) vane(a, [(0.08 + i * 0.08) * s, 0.03, -0.04 - i * 0.03], [(0.14 + i * 0.13) * s, -0.5 - i * 0.05, -0.34 - i * 0.05], 0.09, i % 2 ? soot : dirty, bone, [s, 0, 0.4]); for (let i = 0; i < 8; i++) if (!(s > 0 && (i === 2 || i === 5))) vane(f, [i * 0.024 * s, -i * 0.03, -i * 0.036], [(0.08 + i * 0.07) * s, -0.78 - i * 0.015, -0.24 - i * 0.075], 0.085, i % 3 ? dirty : pale, bone, [s, 0, 0.3], 0.03); for (let i = 0; i < 9; i++) a.bar([i * 0.055 * s, 0.09, -i * 0.02], [(i * 0.055 + 0.03) * s, -0.16, -0.16 - i * 0.02], 0.06, 0.012, down[i % 3], 0.45, 5); });
  const tail = b.tail[0].joint([0, 0, 0], [0.3, 0, 0]); for (let i = 0; i < 5; i++) vane(tail, [(i - 2) * 0.04, 0, 0], [(i - 2) * 0.16, -0.12 - rnd(i) * 0.1, -0.62 + Math.abs(i - 2) * 0.08], 0.08, i % 2 ? soot : dirty, bone, [0, 1, 0]);
  for (const l of b.hind) { const K = l.mid.position.toArray() as V, A = l.end.position.toArray() as V, [x, y, z] = l.foot.toArray(); l.up.limb([[0, 0.04, 0], [K[0] * 0.5, K[1] * 0.5, K[2] * 0.5], K], [0.16, 0.12, 0.06], skin); l.mid.limb([[0, 0, 0], A], [0.06, 0.038], skin); l.end.limb([[0, 0, 0], [x, y + 0.04, z - 0.03]], [0.038, 0.034], beak); for (const c of [-0.5, 0, 0.5]) { l.end.limb([[x, y + 0.04, z - 0.03], [x + Math.sin(c) * 0.2, y + 0.03, z + 0.14]], [0.034, 0.026], beak); tusk(l.end, [x + Math.sin(c) * 0.2, y + 0.03, z + 0.14], [x + Math.sin(c) * 0.27, y + 0.06, z + 0.22], [x + Math.sin(c) * 0.3, y, z + 0.27], 0.024, black); } l.end.limb([[x, y + 0.04, z - 0.03], [x, y + 0.01, z - 0.17]], [0.028, 0.008], beak); }
  const loose = limber([[cage, 10, 0.8]]);
  return b.model({ w: 3.7, h: 2.9 }, (c) => { cage.bend(c.hit * 0.3 - c.coil * 0.25, 0, -b.head.rotation.z * 0.5 + c.stun * Math.sin(c.t * 7) * 0.2); jaw.rotation.x += twitch(c.t, 4, 1.9) * 0.45; loose(c.t); });
}

/** Night Shift: his shift ended nine years ago. No one brought the paper round. */
function miner(): Model {
  const tallow = mat('ccb480', 7), drip = mat('d8c490', 7), char = mat('3c2c2c', 8), strap = mat('6c4830', 3), helm = mat('6c5c4c', 4), glow = mat('ff7830', 5), boot = mat('40302c', 7);
  const shirt = stuff('a09480', 'cloth', { under: '4a4038' }), denim = stuff('62656e', 'cloth', { under: '3c3230' }), root = new Joint(), T = Math.PI * 2;
  // all of him hangs off one hip: the pelvis tips, the back rounds over it, and the head has given up holding itself up
  const hips = root.joint([0, 1.24, -0.02], [-0.08, 0, 0]), belly = hips.joint([0, 0.16, 0.0], [0.12, 0, 0]), chest = belly.joint([0, 0.2, 0], [0.3, 0, 0]), neck = chest.joint([0, 0.4, -0.02], [0.52, 0, 0]), head = neck.joint([0, 0.14, 0.03], [-0.5, 0, 0]), clay = Clay.on(root)!, wax = clay.as(tallow), dark = clay.as(char);
  clay.body(hips, wax, [[0, -0.1, 0, 0.17, 0.12], [0, 0.02, 0, 0.19, 0.13], [0, 0.14, 0, 0.14, 0.1]], { k: 0.06 }).body(belly, wax, [[0, -0.04, 0, 0.135, 0.095], [0, 0.12, 0, 0.14, 0.1], [0, 0.22, 0, 0.16, 0.115]], { k: 0.06 }).body(chest, wax, [[0, -0.02, 0, 0.17, 0.125], [0, 0.15, 0.0, 0.215, 0.15], [0, 0.31, -0.03, 0.2, 0.125], [0, 0.39, -0.03, 0.1, 0.08]], { k: 0.06 }).run(neck, wax, [[0, -0.03, 0, 0.06], [0, 0.15, 0.03, 0.052]], { k: 0.04 });
  for (const s of [1, -1]) { clay.run(chest, wax, [[0.03 * s, 0.355, 0.09, 0.022], [0.13 * s, 0.375, 0.06, 0.02], [0.245 * s, 0.345, -0.02, 0.026]], { k: 0.025 }).lump(chest, wax, [0.255 * s, 0.31, -0.02], [0.075, 0.085, 0.08], { k: 0.05 }); for (let i = 0; i < 4; i++) clay.run(chest, wax, [[0.2 * s, 0.24 - i * 0.075, 0.04, 0.018], [0.11 * s, 0.21 - i * 0.075, 0.145, 0.02], [0.03 * s, 0.215 - i * 0.07, 0.15, 0.014]], { k: 0.02 }); }
  // burnt hollow under the ribs, and still lit
  clay.lump(chest, dark, [-0.02, -0.02, 0.15], [0.085, 0.1, 0.1], { cut: true, k: 0.03 }); chest.ball([-0.02, -0.03, 0.07], [0.06, 0.075, 0.04], glow);
  // the face has run a little
  clay.run(head, wax, [[0, 0.2, -0.03, 0.115], [0, 0.13, 0.02, 0.12], [0, 0.02, 0.06, 0.085], [0, -0.07, 0.08, 0.055]], { k: 0.04 }).run(head, wax, [[-0.09, 0.115, 0.1, 0.02], [0, 0.105, 0.14, 0.024], [0.09, 0.115, 0.1, 0.02]], { k: 0.02 }).run(head, wax, [[0, 0.1, 0.135, 0.018], [0.008, 0.03, 0.185, 0.026], [0.006, 0.01, 0.15, 0.018]], { k: 0.018 }); for (const s of [1, -1]) { clay.lump(head, dark, [0.052 * s, 0.07, 0.14], [0.034, 0.03, 0.045], { cut: true, k: 0.014 }).run(head, wax, [[0.12 * s, 0.09, 0.0, 0.03], [0.128 * s, 0.03, 0.005, 0.02]], { k: 0.02 }); head.ball([0.052 * s, 0.066, 0.112], [0.014, 0.012, 0.012], glow); } const jaw = head.joint([0, -0.01, 0.03]); clay.run(jaw, wax, [[-0.06, 0, 0, 0.026], [-0.035, -0.055, 0.085, 0.03], [0, -0.07, 0.11, 0.032], [0.035, -0.055, 0.085, 0.03], [0.06, 0, 0, 0.026]], { k: 0.03 }); head.ball([0, -0.025, 0.115], [0.036, 0.016, 0.03], black);
  for (const [x, y, z, l] of [[-0.085, 0.12, 0.11, 0.22], [0.1, 0.13, 0.08, 0.13], [0.125, 0.1, -0.02, 0.24]]) head.limb([[x, y, z], [x * 1.05, y - l * 0.6, z + 0.015], [x, y - l, z - 0.005]], [0.02, 0.014, 0.022], drip);
  head.bar([0, 0.17, 0.0], [0, 0.195, -0.005], 0.205, 0.19, helm, 1, 14).ball([0, 0.2, -0.01], [0.145, 0.12, 0.155], helm).bar([0, 0.24, 0.12], [0, 0.2, 0.18], 0.045, 0.05, strap, 1, 8); candle(head, 0, 0.26, 0.15, 0.13, 0.036);
  // a work shirt, open and out at the back; it goes over the shoulders and from there it only hangs
  clay.cloth(chest, shirt, { nu: 90, nv: 26, folds: 11, deep: 0.05, seed: 4, torn: 0.22, at: (u, v) => { const q = 0.4 + u * (T - 0.8), S = Math.sin(q), C = Math.cos(q), a = Math.min(1, v / 0.26), low = Math.max(0, (v - 0.26) / 0.74), wide = 0.085 + 0.21 * Math.sin(a * 1.571); return [S * (wide - low * 0.05), 0.44 - (1 - Math.cos(a * 1.571)) * 0.11 - low * 0.72, C * (0.09 + 0.09 * a + low * 0.01) - 0.02 - low * Math.max(0, -C) * 0.05]; }, bones: (_u, v) => { const d = ease(0.3, 0.75, v), e = ease(0.7, 1, v) * 0.7; return [[chest, 1 - d], [belly, d * (1 - e)], [hips, d * e]]; } });
  // braces: one doing the work, one not
  chest.limb([[0.12, 0.4, 0.06], [0.14, 0.25, 0.17], [0.13, 0.04, 0.17]], [0.02, 0.02, 0.02], strap); hips.limb([[-0.15, 0.1, 0.11], [-0.25, -0.12, 0.13], [-0.2, -0.28, 0.02], [-0.1, 0.08, -0.12]], [0.018, 0.018, 0.018, 0.018], strap); { const belt: V[] = []; for (let i = 0; i <= 12; i++) { const q = (i / 12) * T; belt.push([Math.sin(q) * 0.195, 0.07, Math.cos(q) * 0.145]); } hips.limb(belt, belt.map(() => 0.022), strap); } hips.box([0.03, 0.07, 0.155], [0.07, 0.055, 0.02], rust);
  for (const [x, z, h, r] of [[0.2, -0.05, 0.2, 0.042], [0.27, -0.03, 0.1, 0.036], [-0.21, -0.06, 0.13, 0.04]] as const) candle(chest, x, 0.4 - Math.abs(x) * 0.2, z, h, r);
  const arms = [1, -1].map((s) => {
    const a = chest.joint([0.265 * s, 0.31, -0.02], [-0.4, 0, 0.07 * s]), f = a.joint([0.03 * s, -0.42, 0.0], [-0.18, 0, 0]), h = f.joint([0, -0.4, 0.01]);
    clay.run(a, wax, [[0, 0, 0, 0.07], [0.02 * s, -0.16, 0.01, 0.06], [0.03 * s, -0.42, 0, 0.045]], { k: 0.05 }).run(f, wax, [[0, 0.02, -0.005, 0.047], [0.008 * s, -0.12, 0, 0.055], [0, -0.3, 0.005, 0.036], [0, -0.4, 0.01, 0.034]], { k: 0.03 }).run(h, wax, [[0, 0, 0, 0.036], [0, -0.08, 0.005, 0.055], [0, -0.13, 0.005, 0.045]], { k: 0.02, flat: [[1, 0, 0], 0.65] });
    const grip = s < 0 ? 1 : 0.3; for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.034, l = [0.85, 1, 0.95, 0.75][i]; h.limb([[0, -0.12, z], [0.03 * s, -0.12 - 0.075 * l, z * 1.15], [(0.03 - 0.08 * grip) * s, -0.12 - 0.135 * l, z * 1.2], [(0.02 - 0.14 * grip) * s, -0.12 - (0.18 - 0.07 * grip) * l, z * 1.1]], [0.022, 0.02, 0.018, 0.01], tallow); } h.limb([[0, -0.03, 0.045], [-0.03 * s, -0.1, 0.085], [-0.07 * s, -0.15, 0.075]], [0.024, 0.021, 0.012], tallow);
    for (const [y, l] of [[-0.1, 0.13], [-0.24, 0.17], [-0.36, 0.1]]) f.limb([[0.02 * s, y, -0.04], [0.025 * s, y - l * 0.6, -0.055], [0.02 * s, y - l, -0.045]], [0.018, 0.012, 0.018], drip);
    // sleeves rolled, once, a long time ago
    clay.cloth(a, shirt, { nu: 40, nv: 16, closed: true, folds: 6, deep: 0.03, seed: 30 + s, torn: s > 0 ? 0.3 : 0.12, at: (u, v) => { const q = u * T, C = Math.cos(q), r = 0.098 + 0.012 * v, y = 0.05 - v * 0.44, under = Math.max(0, -C) * v; return [Math.sin(q) * r + (0.005 + v * 0.02) * s, y - under * 0.06, C * r - under * 0.03]; }, bones: (_u, v) => { const w = ease(0, 0.3, v), d = ease(0.8, 1, v) * 0.4; return [[chest, 1 - w], [a, w * (1 - d)], [f, w * d]]; } });
    return { a, f, h };
  });
  const pick = raw(() => {
    const pick = arms[1].h.joint([-0.0, -0.13, 0.03]); pick.limb([[0, -0.3, 0], [0.01, 0.2, 0.01], [0, 0.8, 0]], [0.028, 0.026, 0.03], oak); pick.limb([[0, 0.76, 0.0], [0, 0.78, 0.2], [0, 0.7, 0.38], [0, 0.58, 0.5]], [0.05, 0.042, 0.03, 0.008], iron).limb([[0, 0.76, 0.0], [0, 0.78, -0.18], [0, 0.71, -0.34], [0, 0.61, -0.43]], [0.05, 0.04, 0.03, 0.012], iron); pick.box([0, 0.77, 0], [0.09, 0.12, 0.12], rust); return pick;
  });
  const legs = [1, -1].map((s) => {
    const l = root.joint([0.1 * s, 1.18, 0]), k = l.joint([0.015 * s, -0.55, 0.03]); clay.run(l, wax, [[0, 0, 0, 0.075], [0.015 * s, -0.25, 0.025, 0.062], [0.015 * s, -0.55, 0.03, 0.045]], { k: 0.05 }).run(k, wax, [[0, 0, 0, 0.045], [0, -0.18, -0.02, 0.045], [0, -0.45, -0.01, 0.035]], { k: 0.04 });
    k.limb([[0, -0.32, -0.01], [0, -0.46, -0.01], [0, -0.54, -0.015]], [0.066, 0.064, 0.066], boot).limb([[0, -0.55, -0.045], [0.005 * s, -0.55, 0.08], [0.015 * s, -0.565, 0.17]], [0.058, 0.066, 0.056], boot).box([0.008 * s, -0.61, 0.06], [0.12, 0.03, 0.31], char);
    // trousers: loose at the knee, bunched on the boot
    clay.cloth(l, denim, { nu: 44, nv: 30, closed: true, folds: 6, deep: 0.03, seed: 40 + s, torn: 0.07, held: 0.96, at: (u, v) => { const q = u * T, S = Math.sin(q), C = Math.cos(q), r = 0.128 - 0.03 * v + 0.012 * Math.sin(v * 9) + 0.014 * Math.sin(v * 46) * ease(0.72, 0.9, v), y = 0.09 - v * 0.98; return [S * r * (1 - 0.1 * (1 - v)) + 0.012 * s, y, C * r * 1.06 + 0.02 * v]; }, bones: (_u, v) => { const w = ease(0, 0.14, v), d = ease(0.52, 0.74, v); return [[hips, 1 - w], [l, w * (1 - d)], [k, w * d]]; } }); return { l, k };
  });
  const loose = limber([[belly, 12, 0.35], [chest, 10, 0.45], [neck, 9, 0.6], [head, 8, 0.7], [jaw, 12, 0.7], ...arms.flatMap(({ a, f, h }) => [[a, 11, 0.5], [f, 10, 0.6], [h, 10, 0.7]] as Loose[])]);
  return { root, w: 3.4, h: 3.1, foe: true, pose(p) {
    const { chan, lift, hit, e, br, st } = doing(p), k = lift * (1 - hit), on = p.anim === 'walk' ? 1 : 0, low = 1 - e, w = Math.sin(p.walk * 0.7) * on, rest = (1 - lift) * (1 - hit) * e, still = rest * (1 - on), sway = Math.sin(p.t * 0.9), nod = Math.max(0, Math.sin(p.t * 0.45)) ** 6;
    hips.shift(-0.075 * still + sway * 0.012, -low * 0.75 - hit * 0.16 - still * 0.012 + Math.abs(w) * 0.02, hit * 0.24 - k * 0.12).bend(low * 0.3 + hit * 0.22 - k * 0.08, w * 0.2 - k * 0.36 + hit * 0.34 + 0.14 * still, 0.13 * still + w * 0.05); belly.bend(low * 0.3 + hit * 0.2 - k * 0.14, -0.05 * still - k * 0.14, -0.1 * still);
    chest.bend(low * 0.3 - k * 0.3 + hit * 0.34 - chan * 0.45 + br * 0.018 + st * 0.35, -k * 0.3 + hit * 0.26 - w * 0.25 - 0.16 * still, -0.13 * still + st * Math.sin(p.t * 6) * 0.1); neck.bend(low * 0.4 - k * 0.2 - hit * 0.3 - chan * 0.45 + nod * 0.22 * still + st * 0.3, Math.sin(p.t * 0.6) * 0.2 * rest + k * 0.4, 0.07 * still); head.bend(-chan * 0.25 - hit * 0.1 + nod * 0.12 + st * 0.3, Math.sin(p.t * 0.6 - 0.7) * 0.14, 0.17 * still + sway * 0.05); jaw.bend(0.06 + k * 0.4 + chan * 0.6 + nod * 0.1, 0, 0);
    // the pick rides on his shoulder until it is wanted
    const [L, R] = arms; R.a.bend(0.26 * rest - k * 2.4 - hit * 1.0, 0, -0.16 * rest - k * 0.1); R.f.bend(-1.75 * rest - k * 0.9 - hit * 0.1, 0, 0.12 * rest); R.h.bend(0.1, 0, 0); pick.rotation.set(1.5 + k * 0.6, 0, 0);
    L.a.bend(0.28 * still - k * 0.7 - chan * 1.5 - hit * 0.4 - w * 0.5 + sway * 0.03, 0, 0.02 + chan * 0.7 + k * 0.4); L.f.bend(-0.1 - chan * 0.4 - k * 0.5 - hit * 0.3, 0, 0); L.h.bend(0.08 - chan * 0.6, 0, 0);
    legs.forEach(({ l, k: n }, i) => { const v = (i ? -1 : 1) * w, free = i === 0; l.shift(-0.055 * still, -low * 0.72 - hit * 0.15, hit * 0.12).bend(v * 0.55 - low * 1.5 - hit * (free ? 0.75 : -0.45) + k * (free ? -0.25 : 0.12) + (free ? -0.24 : 0.03) * still, (free ? 0.3 : -0.1) * still, (free ? 0.12 : 0.05) * still); n.bend(Math.max(0, -v) * 0.75 + low * 2.4 + hit * (free ? 0.6 : 0.3) + k * 0.2 + (free ? 0.36 : 0) * still, 0, 0); }); loose(p.t); settle(pick, root, -0.95, 0.15, -0.12, rest); settle(pick, root, 1.9, 0, 0, hit);
  } };
}

const small = (make: () => Model, cell = 0.034, hair = 0.42) => clayed(make, cell, 0.07, hair);
export const BEASTS: Partial<Record<FoeId, () => Model>> = { cutpurse: small(rat, 0.026), spindle: small(spider), phial: small(snail), knucklebone: small(boar, 0.036), leechling: small(lamprey), hound: small(hound, 0.032), wisp: small(angler), crow: small(canary, 0.034), cap: small(miner, 0.03) };
