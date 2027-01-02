import * as THREE from 'three';
import type { FoeId } from '../sim/data';
import { Clay, stuff, type Stuff } from './clay';
import { Hand } from './folk';
import * as L from './frames/library';
import { placeOf, type Reach, twitch } from './frames/motion';
import { slime } from './frames/slime';
import type { Giant } from './giants';
import { stockAll, stocked } from './larder';
import { limber } from './limber';
import { Joint, mat, type Model } from './rig';
import { rnd, tusk, vane } from './sculpt';

/* The creeps of the Rootvault: things that grow, and food that has gone on growing. They stand on the library of bodies, and are
   measured from the ground between the feet, as people are. All face +z. */

type V = [number, number, number]; type P4 = [number, number, number, number]; 
const black = mat('0c0a0e'), iron = mat('5c606c', 4), bone = mat('d0c09a', 8);
const R = () => new Joint();
const hand = (b: ConstructorParameters<typeof Hand>[0], cell = 0.034) => new Hand(b, cell);
const limb = (c: Clay, l: Reach, m: Stuff, k = 1) => { const { top, mid, end, tip, r = [0.1, 0.07, 0.05, 0.05] } = l.limb, d = (a: V, b: V): V => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = (v: V, t: number, w: number): P4 => [v[0] * t, v[1] * t, v[2] * t, w * k], a = d(top, mid), b = d(mid, end), e = d(end, tip); c.run(l.up, m, [h(a, 0, r[0]), h(a, 0.45, (r[0] + r[1]) * 0.52), h(a, 1, r[1])], { k: 0.08 }).run(l.mid, m, [h(b, 0, r[1]), h(b, 0.35, r[1] * 0.95), h(b, 1, r[2])], { k: 0.05 }).run(l.end, m, [h(e, 0, r[2]), h(e, 1, r[3])], { k: 0.04 }); };
const chain = (c: Clay, root: Joint, js: Joint[], r: number[], m: Stuff) => js.forEach((j, i) => { if (i < js.length - 1) { const a = placeOf(j, j), b = placeOf(j, js[i + 1]); c.run(j, m, [[a.x, a.y, a.z, r[i]], [b.x, b.y, b.z, r[i + 1]]], { k: 0.1 }); } });

/** Button: a very small mushroom having a very large tantrum. */
function button(): Model {
  const p = L.smallPerson(R(), { size: 0.95, heft: 0.4, ways: { gape: 0.9 } }), H = hand(p, 0.026), c = H.clay, flesh_ = stuff('d4bc9c', 'hide', { under: 'e4d4b4' }), cap = stuff('84406c', 'hide', { under: 'c89c8c' }), spot = stuff('dcc8a8', 'hide'), dark = stuff('3c1828', 'wet');
  H.body(p.hips, flesh_, [[0, 0.34, 0, 0.2, 0.18], [0, 0.55, 0, 0.27, 0.24], [0, 0.75, 0, 0.25, 0.22]]).body(p.chest, flesh_, [[0, 0.7, 0, 0.25, 0.22], [0, 0.95, 0.05, 0.25, 0.22], [0, 1.08, 0.1, 0.22, 0.2]]); H.body(p.head, flesh_, [[0, 1.0, 0.14, 0.23, 0.21], [0, 1.2, 0.18, 0.27, 0.25], [0, 1.42, 0.16, 0.24, 0.22]]);
  for (const l of [...p.arms, ...p.legs]) limb(c, l, flesh_, 1.15); for (const l of p.arms) H.fist(l, flesh_, 1.6, 1); for (const l of p.legs) H.shoe(l, flesh_, 1.3);
  const h = H.peg(p.head, [0, 1.4, 0.13], [-0.2, 0, 0.1]); c.lathe(h, cap, [[-0.06, 0.62, 0.62, -0.62], [0.06, 0.7, 0.7, -0.7], [0.24, 0.6, 0.6, -0.6], [0.44, 0.38, 0.38, -0.38], [0.54, 0.12, 0.12, -0.12]], new THREE.Matrix4(), 24, 0.05, { k: 0.05 }); for (const [q, r, y, s] of [[0.5, 0.56, 0.24, 0.12], [-0.4, 0.44, 0.38, 0.1], [1.6, 0.6, 0.22, 0.13], [-1.5, 0.58, 0.24, 0.11], [0.1, 0.16, 0.53, 0.11], [2.8, 0.5, 0.33, 0.14], [-0.15, 0.68, 0.1, 0.07], [-2.3, 0.56, 0.26, 0.1]]) c.lump(h, spot, [Math.sin(q) * r, y, Math.cos(q) * r], [s, s * 0.6, s], { k: 0.02 }); for (let i = 0; i < 24; i++) { const q = i * 0.2618; h.bar([Math.sin(q) * 0.25, -0.05, Math.cos(q) * 0.25], [Math.sin(q) * 0.6, -0.07, Math.cos(q) * 0.6], 0.03, 0.02, mat('b08478', 7), 0.5, 4); }
  // in the middle of it: a mouth that takes up most of the face, and a frown for what is left
  H.lump(p.head, dark, [0, 1.1, 0.36], [0.19, 0.1, 0.17], 0.02, true); const mouth = H.peg(p.head, [0, 1.1, 0.3]); mouth.ball([0, 0, 0], [0.185, 0.095, 0.1], black); for (const s of [1, -1]) { H.peg(p.head, [0.15 * s, 1.27, 0.375]).ball([0, 0, 0], [0.05, 0.055, 0.045], black); H.run(p.head, flesh_, [[0.05 * s, 1.3, 0.43, 0.036], [0.23 * s, 1.4, 0.33, 0.042]], 0.02); } for (const x of [-0.08, 0.05]) tusk(H.peg(p.head, [x, 1.18, 0.38]), [0, 0, 0], [0, -0.04, 0.01], [0, -0.08, 0], 0.03, bone);
  const loose = limber([[h, 11, 0.8]]);
  // it stamps, holds its breath until it swells, and lets go; the cap is late for all of it
  return p.model({ w: 2.2, h: 2.3 }, ({ t, coil, hit, hurt, low, stun }) => { const cross = Math.max(0, Math.sin(t * 0.9)) * (1 - coil) * (1 - hit) * (1 - low), huff = coil * (1 - hit); p.head.scale.set(1 + huff * 0.2, 1 + huff * 0.06, 1 + huff * 0.16); p.chest.rotation.y += 0.2; p.head.rotation.y += 0.45 + Math.sin(t * 15) * 0.16 * cross; p.hips.position.y += Math.abs(Math.sin(t * 9)) * 0.07 * cross; mouth.scale.set(1, 0.6 + 0.4 * cross * Math.abs(Math.sin(t * 7)) + hit * 0.8 - huff * 0.4 + hurt * 0.5, 1); h.bend(-coil * 0.25 + hit * 0.5 + hurt * 0.4, 0, Math.sin(t * 9) * 0.1 * cross + stun * Math.sin(t * 6) * 0.25); loose(t); });
}

/** Side Salad: dressed, served, and waiting for the main course. */
function salad(): Model {
  const b = L.serpent(R(), { size: 1.12, trail: false, ways: { gape: 1, sway: 1.1 } }), c = new Clay(b.root, 0.034, 0.05), stem = stuff('7c8438', 'wet', { under: 'b0a458' }), lobe = stuff('98944a', 'wet'), pink = stuff('b03c5c', 'wet'), bowl = stuff('a87448', 'wood'), foot = stuff('6c4830', 'wood'), soil = stuff('3c2c24', 'hide'), rib = mat('a8a860', 7), leafs = [mat('5c7c30', 1), mat('8c9840', 1), mat('7c3c54', 1)];
  chain(c, b.root, [...b.rise, b.head], [0.26, 0.22, 0.17, 0.14, 0.13, 0.13, 0.12], stem);
  // two halves that meet, edged like an eyelid
  const half = (j: Joint, s: number) => { c.lump(j, lobe, [0, 0.07 * s, 0.34], [0.46, 0.2, 0.5], { k: 0.05 }).lump(j, pink, [0, -0.03 * s, 0.38], [0.4, 0.15, 0.45], { k: 0.02, cut: true }); j.ball([0, 0.06 * s, 0.33], [0.39, 0.1, 0.44], mat('b03c5c', 7)); for (let i = 0; i < 13; i++) { const q = -1.65 + i * 0.275, x = Math.sin(q) * 0.44, z = 0.34 + Math.cos(q) * 0.48; tusk(j, [x, 0.02 * s, z], [x * 1.12, -0.1 * s, z + Math.cos(q) * 0.07], [x * 1.02, -0.25 * s, z + Math.cos(q) * 0.02], 0.03, mat('dcd0a0', 8)); } }; const top = b.head.joint([0, 0.08, 0], [-0.42, 0, 0]), low = b.jaw.joint([0, 0, 0], [0.28, 0, 0]); half(top, 1); half(low, -1);
  for (const [x, z] of [[0.2, 0.1], [-0.16, 0.2]]) c.run(top, pink, [[x, 0.26, z, 0.045], [x * 1.1, 0.33, z, 0.03]], { k: 0.03 }); b.jaw.ball([0.1, 0.1, 0.4], [0.07, 0.06, 0.08], bone);
  // served: a turned bowl as deep as his knee, earth for dressing, and leaves that stand up out of it
  const turned = (m: Stuff, r: [number, number][], cut = false) => c.lathe(b.root, m, r.map(([y, w]) => [y, w, w, -w] as [number, number, number, number]), new THREE.Matrix4(), 24, cut ? 0 : 0.03, { k: 0.02, firm: true, cut });
  turned(foot, [[0, 0.36], [0.08, 0.4], [0.14, 0.34]]); turned(bowl, [[0.1, 0.44], [0.2, 0.68], [0.36, 0.84], [0.54, 0.9]]); turned(soil, [[0.4, 0.66], [0.7, 0.84]], true); turned(foot, [[0.5, 0.89], [0.57, 0.9]]); turned(soil, [[0.47, 0.62], [0.7, 0.86]], true); c.lump(b.root, soil, [0, 0.38, 0], [0.7, 0.14, 0.7], { k: 0.05 });
  const leaves: Joint[] = []; for (let i = 0; i < 15; i++) { const q = i * 2.4 + 0.3, r = 0.3 + rnd(i) * 0.3, l = 0.42 + rnd(i * 3) * 0.4, S = Math.sin(q), C = Math.cos(q), j = b.root.joint([S * r, 0.42, C * r]); vane(j, [0, 0, 0], [S * l * 0.75, l * 0.72, C * l * 0.75], 0.2, leafs[i % 3], rib, [0, 1, 0], 0.18); leaves.push(j); } for (const [i, j] of b.rise.entries()) if (i > 1 && i < 4) for (const s of [1, -1]) vane(j, [0.08 * s, 0.05, 0], [0.5 * s, 0.26, -0.1], 0.13, leafs[(i + (s > 0 ? 1 : 0)) % 2], rib, [0, 1, 0.3], 0.1);
  for (const [x, z] of [[0.52, 0.42], [-0.5, 0.5], [0.72, -0.1]]) c.lump(b.root, stuff('a8402c', 'wet'), [x, 0.58, z], [0.15, 0.14, 0.15], { k: 0.02 });
  const fork = b.root.joint([-0.25, 0.4, -0.6], [-0.35, 0, 0.3]); fork.bar([0, 0, 0], [0, 1.15, 0], 0.035, 0.05, iron, 0.6, 5).bar([0, 1.13, 0], [0, 1.24, 0], 0.06, 0.16, iron, 0.35, 5); for (const x of [-0.13, -0.045, 0.04, 0.125]) fork.bar([x, 1.22, 0], [x, x > 0.1 ? 1.45 : 1.66, 0], 0.026, 0.014, iron, 1, 4);
  // it chews for some time after, and the leaves shake when it does
  return Object.assign(b.model({ w: 3, h: 2.9 }, ({ t, coil, hit, chan, low, hurt, stun }) => { const calm = (1 - coil) * (1 - hit) * (1 - low), chew = Math.max(0, Math.sin(t * 0.7)) ** 2 * calm; b.jaw.rotation.x += Math.abs(Math.sin(t * 5)) * 0.35 * chew - 0.12 * calm; leaves.forEach((j, i) => j.bend(Math.sin(t * 1.3 + i) * 0.05 - coil * 0.25 + hit * 0.3 + hurt * 0.3 * Math.sin(t * 20 + i), 0, Math.sin(t * 1.1 + i * 2) * 0.05 + stun * Math.sin(t * 7 + i) * 0.12)); void chan; }), { rooted: true });
}

/** Straw Man: off his pole at last, with the crow he was meant to frighten. */
function straw(): Model {
  const p = L.undead(R(), { heft: 0.8, ways: { crouch: 0.3, hands: { main: [0.8, -0.5, 0.25], off: [0.9, -0.2, 0.05] } } }), H = hand(p, 0.034), c = H.clay, hay = [stuff('c09c50', 'fur'), stuff('9c7838', 'fur'), stuff('d4b468', 'fur')], sack = stuff('c0a47c', 'jute', { under: '8c7454' }), coat_ = stuff('5c5040', 'cloth', { under: '3c3028' }), patch = stuff('50647c', 'cloth'), pole = stuff('604430', 'wood'), feather = mat('2c2c3c', 1); let up = 0;
  H.body(p.chest, hay[1], [[0, 1.7, 0, 0.2, 0.16], [0, 1.95, 0, 0.28, 0.19], [0, 2.08, 0, 0.14, 0.12]]).body(p.belly, hay[1], [[0, 1.4, 0, 0.18, 0.15], [0, 1.75, 0, 0.22, 0.17]]).body(p.hips, hay[1], [[0, 1.2, 0, 0.17, 0.14], [0, 1.45, 0, 0.19, 0.15]]); for (const l of p.arms) limb(c, l, coat_, 1.25); for (const l of p.legs) limb(c, l, patch, 0.95);
  const tuft = (j: Joint, at: V, d: V, n: number, l: number, s: number) => { const o = H.o(j); for (let i = 0; i < n; i++) { const r = (k: number) => rnd(i * 7 + k + s * 31) - 0.5, q: V = [at[0] - o[0] + r(1) * 0.12, at[1] - o[1] + r(2) * 0.08, at[2] - o[2] + r(3) * 0.12], L2 = l * (0.8 + rnd(i * 3 + s) * 0.6); c.run(j, hay[i % 3], [[...q, 0.036], [q[0] + d[0] * L2 * 0.5 + r(4) * 0.12, q[1] + d[1] * L2 * 0.5, q[2] + d[2] * L2 * 0.5 + r(5) * 0.12, 0.03], [q[0] + d[0] * L2 + r(4) * 0.4, q[1] + d[1] * L2 + r(6) * 0.15, q[2] + d[2] * L2 + r(5) * 0.4, 0.012]], { k: 0.015 }); } };
  for (const l of p.arms) tuft(l.end, l.limb.end, [0, -1, 0.1], 13, 0.34, l.s + 3); for (const l of p.legs) { tuft(l.end, l.limb.end, [0, -0.55, 0.5], 12, 0.22, l.s + 8); } tuft(p.neck, [0, 2.1, 0.04], [0, -0.6, 0.7], 10, 0.26, 12); tuft(p.neck, [0, 2.1, -0.02], [0, -0.3, -0.9], 8, 0.26, 15);
  H.skirt(p.chest, coat_, [[2.06, 0.18, 0.15, 0], [1.99, 0.33, 0.2, 0], [1.5, 0.28, 0.24, 0], [1.1, 0.4, 0.33, 0], [0.72, 0.5, 0.42, 0]], { folds: 8, deep: 0.08, seed: 9, torn: 0.5 }); tuft(p.hips, [0.2, 1.05, 0.2], [0.3, -1, 0.3], 8, 0.3, 21); tuft(p.hips, [-0.2, 1.0, 0.18], [-0.3, -1, 0.3], 8, 0.3, 24);
  // a feed sack, a hat with a bite out of it, and somebody else's smile
  const [, y, z] = H.o(p.head); H.lump(p.head, sack, [0, y + 0.13, z + 0.03], [0.28, 0.3, 0.27], 0.05).run(p.head, sack, [[0, y - 0.1, z + 0.02, 0.16], [0, y - 0.16, z, 0.12]], 0.05); for (const s of [1, -1]) H.peg(p.head, [0.14 * s, y + 0.19, z + 0.262], [0, 0.5 * s, 0]).bar([-0.045, -0.045, 0], [0.045, 0.045, 0], 0.022, 0.022, black, 1, 4).bar([0.045, -0.045, 0], [-0.045, 0.045, 0], 0.022, 0.022, black, 1, 4); const m = H.peg(p.head, [0, y + 0.02, z + 0.29]); for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, a: V = [q * 0.25, q * q * 0.1, -q * q * 0.17]; if (i < 8) { const w = (i - 3) / 4; m.bar(a, [w * 0.25, w * w * 0.1, -w * w * 0.17], 0.018, 0.018, black, 1, 4); } m.bar([a[0], a[1] - 0.05, a[2]], [a[0], a[1] + 0.05, a[2]], 0.013, 0.013, black, 1, 4); }
  const hat = H.peg(p.head, [0, y + 0.37, z - 0.06], [-0.42, 0, -0.12]); c.lathe(hat, stuff('7c6038', 'jute'), [[0, 0.5, 0.5, -0.5], [0.06, 0.48, 0.48, -0.48], [0.1, 0.24, 0.24, -0.24], [0.34, 0.19, 0.19, -0.19], [0.44, 0.08, 0.08, -0.08]], new THREE.Matrix4(), 18, 0.12, { k: 0.03 }).lump(hat, sack, [0.5, 0, 0.16], [0.14, 0.2, 0.14], { cut: true, k: 0.02 });
  const back = H.peg(p.chest, [0, 1.94, -0.2], [0, 0, 0.06]); c.beam(back, pole, [-1.0, 0.08, 0], [1.0, 0.0, 0], 0.05, 0.05, { snap: 0.1 }).beam(back, pole, [0.02, 0.5, -0.05], [0, -1.3, -0.1], 0.055, 0.055, { snap: 0.2 });
  // what was meant to be frightened of him
  const bird = hat.joint([0.02, 0.4, -0.02], [0.3, 0.35, 0.1]), beak = bird.joint([0, 0.3, 0.13]); bird.ball([0, 0.16, 0], [0.11, 0.12, 0.19], feather).bar([0, 0.13, -0.1], [0, 0.08, -0.4], 0.09, 0.05, feather, 0.4, 5); beak.ball([0, 0, 0], [0.09, 0.09, 0.1], feather).bar([0, -0.01, 0.07], [0, -0.04, 0.25], 0.038, 0.005, mat('8c7c5c', 8), 1, 5); for (const s of [1, -1]) bird.bar([0.05 * s, 0.05, 0], [0.05 * s, -0.04, 0.02], 0.014, 0.014, mat('8c7c5c', 8), 1, 4);
  const wings = [1, -1].map((s) => { const j = bird.joint([0.08 * s, 0.22, 0.04]); for (let i = 0; i < 3; i++) vane(j, [0, 0, -i * 0.05], [0.44 * s, -0.02 - i * 0.03, -0.1 - i * 0.14], 0.12, feather, feather, [0, 1, 0], 0.05); return j; });
  const nod = limber([[hat, 10, 0.75], [beak, 24, 0.3]]);
  // the crow goes up whenever he does anything, and comes back down when he has finished
  return p.model({ w: 3.6, h: 3.3 }, ({ t, dt, coil, hit, hurt, stun, low }) => { const fuss = Math.min(1, coil * 0.8 + hit + hurt + stun * 0.6 + low); up += (fuss - up) * (dt > 0 ? 1 - Math.exp(-dt * (fuss > up ? 12 : 2.2)) : 1); bird.position.set(Math.sin(t * 3) * 0.12 * up, up * 0.55 + Math.sin(t * 7) * 0.05 * up, -up * 0.2); wings.forEach((w, i) => { const s = i ? -1 : 1; w.bend(0, (1 - up) * 1.35 * s, s * (up * Math.sin(t * 26) * 0.9 - (1 - up) * 0.25)); }); beak.bend(twitch(t, 3, 1.1) * 0.6 * (1 - up), twitch(t, 9, 0.9) * 1.1 * (1 - up), 0); p.head.rotation.y += 0.35; hat.bend(-coil * 0.2 + hit * 0.25 - hurt * 0.3, 0, stun * Math.sin(t * 5) * 0.2); nod(t); });
}

/** Ripe: somebody took a slice, and the gap is what it eats with. */
function cheese(): Model {
  const b = slime(R(), { size: [0.95, 0.95, 0.95], gait: 'creep', ways: { heft: 2.4, soft: 0.7, lie: 0.4 } }), c = new Clay(b.root, 0.036, 0.05), rind = stuff('a48450', 'hide', { under: 'c8ac70' }), paste = stuff('dcc68c', 'hide'), blue = [stuff('4c6c7c', 'fur'), stuff('6c8c8c', 'fur'), stuff('3c5068', 'fur')], vein = mat('486474', 7);
  const turned = (m: Stuff, r: [number, number][], o = {}) => c.lathe(b.trunk, m, r.map(([y, w]) => [y, w, w, -w]), new THREE.Matrix4(), 26, 0.04, { k: 0.05, ...o }); turned(rind, [[0.05, 0.92], [0.16, 1.0], [0.75, 0.98], [0.9, 0.9]]); turned(paste, [[0.84, 0.86], [0.95, 0.8]]);
  // the slice somebody took, and has not been seen since
  const Y = 0.55, cs = Math.cos(Y), sn = Math.sin(Y), at = (x: number, y: number, z: number): V => [x * cs + z * sn, y, z * cs - x * sn], face = b.trunk.joint([0, 0, 0], [0, Y, 0]), upper = face.joint([0, 0.84, 0]), lower = face.joint([0, 0.28, 0]);
  c.plate(face.joint([0, 0.55, 0], [0, 0, Math.PI / 2]), paste, [[0, 0], [1.5, 0.95], [1.5, -0.95]], 0.24, { cut: true, k: 0.04 }); face.ball([0, 0.55, 0.16], [0.16, 0.22, 0.12], black);
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, z = 0.3 + (i >> 1) * 0.15, x = z * 0.6; tusk(upper, [x * s, 0, z], [x * s * 0.97, -0.12, z + 0.02], [x * s, -0.26 + rnd(i) * 0.08, z], 0.055, mat('dcc68c', 7)); if (i < 8) tusk(lower, [x * s, 0, z + 0.04], [x * s * 0.97, 0.1, z + 0.06], [x * s, 0.22 - rnd(i * 3) * 0.06, z + 0.04], 0.05, mat('dcc68c', 7)); }
  for (const s of [1, -1]) { b.trunk.ball(at(0.4 * s, 1.02, 0.66), [0.1, 0.1, 0.09], black); c.run(b.trunk, rind, [[...at(0.24 * s, 1.1, 0.68), 0.045], [...at(0.56 * s, 1.17, 0.56), 0.05]], { k: 0.04 }); }
  // blue, in seams down the side and across the top
  for (let i = 0; i < 14; i++) { const q = 1.5 + i * 0.37, S = Math.sin(q), C = Math.cos(q), y = 0.25 + rnd(i) * 0.3; b.trunk.limb([[S * 1.0, y, C * 1.0], [Math.sin(q + 0.12) * 1.01, y + 0.16, Math.cos(q + 0.12) * 1.01], [Math.sin(q + 0.05) * 1.0, y + 0.34, Math.cos(q + 0.05) * 1.0]], [0.03, 0.05, 0.025], vein); }
  // it has begun to run at one side only
  for (const [q, l, w] of [[1.9, 0.5, 0.13], [2.25, 0.72, 0.16], [2.6, 0.35, 0.1]]) { const S = Math.sin(q), C = Math.cos(q); c.run(b.trunk, paste, [[S * 0.8, 0.94, C * 0.8, w], [S * 1.0, 0.84, C * 1.0, w], [S * 1.04, 0.84 - l, C * 1.04, w * 0.8]], { k: 0.1 }); } c.lump(b.trunk, paste, [0.1, 0.04, -0.15], [1.2, 0.08, 1.1], { k: 0.12 });
  // and the fur: three low drifts of it, thickest at the back
  for (const [x, y, z, R0] of [[0.1, 0.95, -0.5, 0.42], [-0.45, 0.95, -0.1, 0.28], [0.75, 0.62, -0.62, 0.32], [0.98, 0.34, 0.1, 0.18]]) for (let i = 0; i < 16; i++) { const q = i * 2.4, r = Math.sqrt(i / 16) * R0, side = y < 0.9; const p: V = side ? [x + Math.cos(q) * r * 0.3, y + Math.sin(q) * r, z + Math.cos(q) * r] : [x + Math.cos(q) * r, y, z + Math.sin(q) * r], h = 0.06 + (1 - r / R0) * 0.12; c.run(b.trunk, blue[i % 3], [[...p, 0.1], [p[0] + (side ? h : 0), p[1] + (side ? 0 : h), p[2], 0.075]], { k: 0.07 }); }
  // the flies came with it
  const flies = [0, 1, 2].map((i) => { const j = b.root.joint([0, 1.5, 0]); j.ball([0, 0, 0], [0.042, 0.036, 0.055], black); for (const s of [1, -1]) j.ball([0.05 * s, 0.03, -0.01], [0.05, 0.01, 0.025], mat('8ca0a8', 5)); return { j, i }; });
  // it eats with the gap, slowly, whether or not there is anything in it
  return b.model({ w: 3, h: 2.5 }, ({ t, coil, hit, hurt, low, stun }) => { const open = Math.min(1, coil * 1.2 + hurt * 0.5 + stun * 0.4) * (1 - hit), chew = (1 - coil) * (1 - hit) * (1 - low) * Math.max(0, Math.sin(t * 1.1)) * 0.07; upper.shift(0, open * 0.09 - hit * 0.1 - chew, 0); lower.shift(0, -open * 0.06 + hit * 0.1 + chew, 0); flies.forEach(({ j, i }) => { const a = t * (1.3 + i * 0.37) + i * 2.1, r = 0.55 + 0.35 * Math.sin(t * 0.9 + i * 4) + hurt * 0.05; j.position.set(Math.sin(a) * r, 1.45 + i * 0.13 + Math.sin(t * 3.7 + i * 2) * 0.14, Math.cos(a * 1.1) * r); j.rotation.y = a; }); });
}

/** Dragon Fruit: exactly what it says. */
function fruit(): Model {
  const k = 0.92, b = L.dragon(R(), { size: k, heft: 4.5, ways: { neck: 0.95 } }), c = new Clay(b.root, 0.042, 0.05), skin = stuff('b03868', 'hide', { under: 'd8c8b8' }), flesh_ = stuff('dcd0c0', 'hide'), frill = [stuff('b03868', 'hide'), stuff('8c9c3c', 'hide')], leaf = mat('7c9438', 1), seed = mat('1c141c');
  const S = (a: P4[]) => a.map((q) => q.map((x) => x * k) as P4), back = S([[0, 0, -0.95, 0.34], [0, 0.0, -0.6, 0.52], [0, 0.0, 0, 0.62], [0, 0.04, 0.5, 0.56], [0, 0.18, 0.8, 0.36]]); c.run(b.trunk, skin, back, { k: 0.12 }).lump(b.trunk, flesh_, [0, -0.3, 0.2], [0.42, 0.34, 0.75], { k: 0.12 });
  const js = [b.chest, ...b.neck, b.head], nr = [0.36, 0.28, 0.21, 0.18, 0.16, 0.15]; chain(c, b.root, js, nr, skin); chain(c, b.root, [b.hips, ...b.tail], [0.34, 0.28, 0.21, 0.15, 0.11, 0.08, 0.05], skin);
  // the scales of it stand off and go green at the tips
  const scale = (j: Joint, p: V, n: V, l: number, w: number) => { const q: V = [p[0] + n[0] * l * 0.55, p[1] + n[1] * l * 0.55, p[2] + n[2] * l * 0.55 - l * 0.35], t: V = [p[0] + n[0] * l * 0.95, p[1] + n[1] * l * 0.95 + 0.04, p[2] + n[2] * l * 0.95 - l * 0.85]; c.run(j, frill[0], [[...p, w], [...q, w * 0.7]], { k: 0.05 }).run(j, frill[1], [[...q, w * 0.66], [...t, 0.014]], { k: 0.04 }); };
  for (let i = 0; i < 34; i++) { const z = (-0.85 + (i / 33) * 1.6) * k, q = ((i * 0.618) % 1 - 0.5) * 3.6, r = (0.34 + 0.26 * Math.sin(((z / k + 0.95) / 1.9) * 3.0)) * k; scale(b.trunk, [Math.sin(q) * r * 0.95, Math.cos(q) * r * 0.95, z], [Math.sin(q), Math.cos(q), 0], 0.42 + rnd(i) * 0.14, 0.1); }
  js.slice(1, 5).forEach((j, i) => { for (let n = 0; n < 5; n++) { const q = (n - 2) * 0.75, r = nr[i + 1]; scale(j, [Math.sin(q) * r * 0.9, 0.1 + Math.cos(q) * r * 0.35, -Math.cos(q) * r * 0.8], [Math.sin(q), 0.35, -Math.cos(q) * 0.8], 0.28, 0.065); } }); b.tail.forEach((j: Joint, i: number) => { for (const s of [1, 0, -1]) scale(j, [0.1 * s * (1 - i * 0.14), 0.14 - i * 0.018, 0], [s * 0.7, 0.8, 0], 0.32 - i * 0.02, 0.07 - i * 0.006); });
  // cut open, it would be white with black seeds; where its mouth is, it is
  c.run(b.head, skin, [[0, 0.06, -0.14, 0.2], [0, 0.07, 0.12, 0.2], [0, 0.02, 0.42, 0.13], [0, 0.02, 0.6, 0.1]], { k: 0.06 }).run(b.jaw, flesh_, [[0, -0.02, -0.06, 0.14], [0, -0.05, 0.25, 0.1], [0, -0.02, 0.5, 0.07]], { k: 0.04 }); for (const s of [1, -1]) { b.head.ball([0.155 * s, 0.14, 0.2], [0.05, 0.05, 0.055], black); for (let i = 0; i < 4; i++) { tusk(b.head, [0.1 * s, -0.04, 0.28 + i * 0.09], [0.11 * s, -0.1, 0.3 + i * 0.09], [0.1 * s, -0.17, 0.28 + i * 0.09], 0.026, bone); tusk(b.jaw, [0.07 * s, 0.03, 0.2 + i * 0.08], [0.075 * s, 0.08, 0.2 + i * 0.08], [0.07 * s, 0.13, 0.2 + i * 0.08], 0.02, bone); } for (const [y, l] of [[0.16, 0.5], [0.04, 0.36]]) scale(b.head, [0.14 * s, y, -0.12], [s * 0.7, 0.55, -0.1], l, 0.07); } scale(b.head, [0, 0.24, -0.08], [0, 0.9, 0], 0.55, 0.08);
  for (let i = 0; i < 46; i++) { const z = (-0.3 + rnd(i) * 1.1) * k, q = (rnd(i * 3) - 0.5) * 1.7; b.trunk.ball([Math.sin(q) * 0.45 * k, -0.06 - Math.cos(q) * 0.56 * k, z], [0.022, 0.022, 0.034], seed); }
  for (const l of [...b.fore, ...b.hind]) { limb(c, l, skin, 1); const f = l.foot; for (const x of [-1, 0, 1]) { c.run(l.end, skin, [[f.x, f.y + 0.08, f.z - 0.04, 0.09], [f.x + x * 0.1, f.y + 0.05, f.z + 0.12, 0.05]], { k: 0.04 }); tusk(l.end, [f.x + x * 0.1, f.y + 0.05, f.z + 0.12], [f.x + x * 0.13, f.y + 0.06, f.z + 0.2], [f.x + x * 0.14, f.y + 0.01, f.z + 0.27], 0.035, mat('8c9c3c', 8)); } }
  // leaves for wings
  for (const w of b.wings) { limb(c, w, stuff('6c7c34', 'hide'), 0.9); const { top, mid, end, tip } = w.limb, pts: V[] = [top, mid, end, tip]; for (let n = 1; n < 8; n++) { const u = n / 7 * 2.95, q = Math.floor(u), t = u - q, on = q === 0 ? w.up : q === 1 ? w.mid : w.end, a = pts[q], e = pts[q + 1], l: V = [(e[0] - a[0]) * t, (e[1] - a[1]) * t, (e[2] - a[2]) * t]; vane(on, l, [l[0] + 0.2 * w.s, l[1] - 0.45, l[2] - 1.15 + n * 0.08], 0.26, n % 2 ? leaf : mat('98a848', 1), mat('c0b868', 7), [w.s, 0.6, 0], 0.15); } }
  // it spits its own pips, which wait inside its head until then, and for a huge blow it goes right round and brings the tail across him, then carries on round to the front
  const pips = [0, 1, 2, 3, 4].map((i) => { const j = b.head.joint([0, -0.03, 0.5]); j.ball([0, 0, 0], [0.045, 0.04, 0.07], seed); return { j, i }; }); let was = 0, home = false, huge = false;
  return b.model({ w: 4.6, h: 3.6 }, ({ t, coil, hit, heavy, chan }) => {
    if (was < 0.02) huge = heavy > 0.85; if (hit > was + 1e-4) home = false; else if (hit < was - 1e-4) home = true; was = hit;
    const k = hit * hit * (3 - 2 * hit), turn = huge ? (home ? 2 - k : k) * Math.PI * +(hit > 0) - coil * (1 - hit) * 0.1 : 0; b.root.rotation.y = turn;
    b.tail.forEach((j: Joint, i: number) => { const u = huge ? hit : 0; j.rotation.x += u * (i < 2 ? 0.16 : -0.06); j.rotation.y = j.rotation.y * (1 - u) + heavy * coil * (1 - hit) * 0.06; });
    pips.forEach(({ j, i }) => { const f = (t * 1.7 + i * 0.2) % 1; if (chan < 0.35) { j.position.set(0, 0.06, 0.1); return; } j.position.set(Math.sin(i * 7) * 0.3 * f, -0.03 + Math.sin(i * 5) * 0.15 * f - f * 0.7 - f * f * 1.5, 0.5 + f * 1.7); });
  });
}

export const GARDEN: Partial<Record<FoeId, () => Model>> = stockAll({ button, salad, strawman: straw, cheese });
export const GARDEN_GIANTS: Partial<Record<FoeId, Giant>> = { dragonfruit: { make: stocked('dragonfruit', fruit), size: 1.05, gap: 3.5, zoom: 1.35, look: 1.3 } };
