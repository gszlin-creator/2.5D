import type { FoeId } from '../sim/data';
import { Clay, stuff, type Stuff } from './clay';
import { Hand } from './folk';
import * as L from './frames/library';
import { placeOf, type Reach } from './frames/motion';
import type { Person } from './frames/person';
import { candle, chain as links, type Giant } from './giants';
import { stockAll, stocked } from './larder';
import { Joint, mat, type Model } from './rig';
import { tusk } from './sculpt';

/* Whoever still comes to the Tithe Chapel. They stand on the library of bodies, and are measured from the ground between the feet,
   as people are. All face +z. */

type V = [number, number, number]; type P4 = [number, number, number, number];
const black = mat('0c0a0e'), iron = mat('5c606c', 4), rust = mat('7c4428', 4), paper = mat('d8ccb0', 3);
const R = () => new Joint();
const hand = (b: ConstructorParameters<typeof Hand>[0], cell = 0.034) => new Hand(b, cell);
const limb = (c: Clay, l: Reach, m: Stuff, k = 1) => { const { top, mid, end, tip, r = [0.1, 0.07, 0.05, 0.05] } = l.limb, d = (a: V, b: V): V => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = (v: V, t: number, w: number): P4 => [v[0] * t, v[1] * t, v[2] * t, w * k], a = d(top, mid), b = d(mid, end), e = d(end, tip); c.run(l.up, m, [h(a, 0, r[0]), h(a, 0.45, (r[0] + r[1]) * 0.52), h(a, 1, r[1])], { k: 0.08 }).run(l.mid, m, [h(b, 0, r[1]), h(b, 0.35, r[1] * 0.95), h(b, 1, r[2])], { k: 0.05 }).run(l.end, m, [h(e, 0, r[2]), h(e, 1, r[3])], { k: 0.04 }); };
const chain = (c: Clay, root: Joint, js: Joint[], r: number[], m: Stuff) => js.forEach((j, i) => { if (i < js.length - 1) { const a = placeOf(j, j), b = placeOf(j, js[i + 1]); c.run(j, m, [[a.x, a.y, a.z, r[i]], [b.x, b.y, b.z, r[i + 1]]], { k: 0.1 }); } });
/** A body of bones, on any person. s: its size against a grown one. */
function bones(p: Person, H: Hand, m: Stuff, dark: Stuff, skull = 1, gape = 0) {
  const o = (j: Joint) => H.o(j), h = o(p.hips), w = o(p.belly), c = o(p.chest), n = o(p.neck), q = o(p.head), s = (n[1] - h[1]) / 0.78;
  H.body(p.hips, m, [[0, h[1] - 0.12 * s, h[2], 0.1 * s, 0.07 * s], [0, h[1], h[2], 0.19 * s, 0.1 * s], [0, h[1] + 0.08 * s, h[2], 0.13 * s, 0.06 * s]], 0.03);
  for (const [j, a, b] of [[p.hips, h, w], [p.belly, w, c], [p.chest, c, n], [p.neck, n, q]] as [Joint, V, V][]) for (let i = 0; i < 4; i++) { const t = i / 4; H.lump(j, m, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - 0.03 * s], [0.05 * s, 0.036 * s, 0.055 * s], 0.012); }
  for (let i = 0; i < 5; i++) for (const d of [1, -1]) { const y = c[1] + (0.24 - i * 0.095) * s, r = (0.23 - Math.abs(i - 1.6) * 0.016) * s, z = c[2]; H.run(p.chest, m, [[0, y, z - 0.08 * s, 0.026 * s], [r * d, y - 0.02 * s, z - 0.02 * s, 0.026 * s], [r * 0.9 * d, y - 0.07 * s, z + 0.13 * s, 0.024 * s], [0.03 * d, y - 0.08 * s, z + 0.18 * s, 0.02 * s]], 0.012); }
  H.run(p.chest, m, [[-0.3 * s, c[1] + 0.23 * s, c[2], 0.034 * s], [0, c[1] + 0.26 * s, c[2] + 0.07 * s, 0.03 * s], [0.3 * s, c[1] + 0.23 * s, c[2], 0.034 * s]], 0.02);
  const k = skull * s, [x, y, z] = q; H.lump(p.head, m, [x, y + 0.15 * k, z - 0.01 * k], [0.165 * k, 0.17 * k, 0.19 * k], 0.06).lump(p.head, m, [x, y + 0.02 * k, z + 0.1 * k], [0.105 * k, 0.09 * k, 0.09 * k], 0.06);
  for (const d of [1, -1]) { H.lump(p.head, dark, [x + 0.07 * d * k, y + 0.1 * k, z + 0.17 * k], [0.05 * k, 0.055 * k, 0.07 * k], 0.02, true); const e = H.peg(p.head, [x + 0.07 * d * k, y + 0.1 * k, z + 0.125 * k]); e.ball([0, 0, 0], 0.042 * k, black); } H.lump(p.head, dark, [x, y + 0.03 * k, z + 0.2 * k], [0.022 * k, 0.03 * k, 0.04 * k], 0.01, true);
  H.run(p.jaw, m, [[x - 0.095 * k, y - 0.02 * k, z + 0.01 * k, 0.03 * k], [x - 0.06 * k, y - (0.1 + gape) * k, z + 0.14 * k, 0.034 * k], [x, y - (0.12 + gape) * k, z + 0.18 * k, 0.036 * k], [x + 0.06 * k, y - (0.1 + gape) * k, z + 0.14 * k, 0.034 * k], [x + 0.095 * k, y - 0.02 * k, z + 0.01 * k, 0.03 * k]], 0.02);
  const thin = 0.5; for (const l of [...p.arms, ...p.legs]) limb(H.clay, l, m, thin); for (const l of p.arms) H.fist(l, m, 1.1 * s, 0.4); for (const l of p.legs) H.shoe(l, m, 0.75 * s);
}

/** Back Pew: he sat through so many sermons that the pew came up with him. */
function pew(): Model {
  const p = L.undead(R(), { heft: 1.4 }), H = hand(p, 0.03), m = stuff('cdbb92', 'horn', { amp: 0.5 }), d = stuff('2c2028', 'hide'), wood = stuff('74482e', 'wood'), rub = stuff('a06c40', 'wood'), cloth = stuff('4a4660', 'cloth', { under: '2c2838' }); bones(p, H, m, d, 1.15);
  const j = H.peg(p.chest, [0, 1.5, -0.24], [-0.1, 0, 0.07]), c = H.clay;
  for (let i = 0; i < 4; i++) c.beam(j, i % 2 ? wood : rub, [-0.98, -0.18 + i * 0.25, 0], [0.98, -0.18 + i * 0.25, 0], 0.115, 0.032, { seed: i + 2, snap: i === 2 ? 0.14 : 0 }); c.beam(j, rub, [-1.04, 0.84, 0], [1.04, 0.84, 0], 0.055, 0.065, { seed: 9 });
  for (const x of [-0.66, 0.66]) c.beam(j, wood, [x, -0.46, 0.22], [x * 1.45, -0.46, 0.22], 0.3, 0.04, { seed: 4 }); c.beam(j, rub, [-0.95, -0.46, 0.25], [-0.25, -0.46, 0.25], 0.26, 0.04); c.beam(j, rub, [0.25, -0.46, 0.25], [0.95, -0.46, 0.25], 0.26, 0.04);
  for (const x of [-1.03, 1.03]) { const e = j.joint([x, 0, 0]); c.plate(e, rub, [[-0.1, -1.0], [0.56, -1.0], [0.56, -0.2], [0.34, -0.06], [0.3, 0.5], [0.24, 0.9], [0.1, 1.1], [-0.06, 0.9], [-0.1, 0.4]], 0.065).lump(e, wood, [0, 0.55, 0.1], [0.12, 0.13, 0.13], { cut: true, k: 0.02 }); }
  candle(j, -0.7, 0.92, 0, 0.22, 0.06); candle(j, -0.52, 0.92, 0, 0.12, 0.05); candle(j, 0.82, 0.92, 0, 0.16, 0.055);
  const book = j.joint([0.62, -0.38, 0.28], [0, 0.4, 0]); book.box([0, 0, 0], [0.3, 0.09, 0.22], mat('5c3848', 3)).box([0.01, 0.004, 0.012], [0.28, 0.06, 0.22], paper);
  // his Sunday coat, and his hat
  H.skirt(p.chest, cloth, [[2.06, 0.15, 0.13, 0.0], [1.97, 0.33, 0.19, 0], [1.65, 0.31, 0.22, 0.01], [1.2, 0.3, 0.24, 0.02], [0.86, 0.36, 0.28, 0]], { folds: 8, deep: 0.07, seed: 4, torn: 0.5 });
  const hat = H.peg(p.head, [0.02, 2.56, 0.04], [-0.12, 0, -0.16]); hat.bar([0, 0, 0], [0, 0.03, 0], 0.3, 0.29, mat('342c3c', 3), 1, 14).bar([0, 0.02, 0], [0.01, 0.36, 0], 0.17, 0.2, mat('342c3c', 3), 1, 12).bar([0, 0.05, 0], [0, 0.11, 0], 0.18, 0.185, mat('7c6478', 3), 1, 12);
  // for a huge blow he turns round, backs up, and sits
  let was = 0, home = false, huge = false, round = 0;
  return p.model({ w: 3.6, h: 3.5 }, ({ t, dt, coil, hit, heavy, stun }) => {
    if (was < 0.02) { huge = heavy > 0.85; home = false; } if (hit > was + 1e-4) home = false; else if (hit < was - 1e-4) home = true; was = hit; const k = hit * hit * (3 - 2 * hit), sat = huge ? hit : 0;
    round = Math.max(heavy * coil * 2.1, round - dt * 5); p.root.rotation.y = huge && home ? hit * Math.PI : !huge ? round : round + (Math.PI - round) * k;
    p.hips.rotation.x -= sat * 0.5; p.belly.rotation.x -= sat * 0.3; p.chest.rotation.x -= sat * 0.65; p.hips.position.y -= sat * 0.12; p.neck.rotation.x += sat * 0.5; hat.bend(stun * 0.2, 0, Math.sin(t * 1.3) * 0.03 + stun * Math.sin(t * 6) * 0.2);
  });
}

/** Evensong: one endless note, in a surplice made for somebody bigger. */
function evensong(): Model {
  const p = L.smallPerson(R(), { size: 1.3, heft: 0.5, ways: { gape: 0.9, rattle: 0.6, hands: { main: [0.5, -0.25, 0.75], off: [0.35, -0.2, 0.8] } } }), H = hand(p, 0.028), m = stuff('d8c48c', 'horn', { amp: 0.4 }), d = stuff('2c2028', 'hide'), white = stuff('9aa0b4', 'cloth', { under: '565a78' }), robe = stuff('5a3a5c', 'cloth', { under: '342038' }); bones(p, H, m, d, 1.75, 0.16);
  const jn = H.o(p.jaw); const mouth = H.peg(p.head, [jn[0], jn[1] - 0.02, jn[2] + 0.05]); mouth.ball([0, 0, 0], [0.13, 0.12, 0.1], black);
  H.skirt(p.hips, robe, [[1.05, 0.24, 0.18, 0], [0.6, 0.38, 0.32, 0], [0.2, 0.5, 0.44, 0], [0.01, 0.58, 0.52, -0.04]], { folds: 9, deep: 0.09, seed: 2, torn: 0.15 });
  H.skirt(p.chest, white, [[1.45, 0.14, 0.13, 0.1], [1.36, 0.33, 0.25, 0.06], [1.05, 0.38, 0.32, 0.04], [0.74, 0.47, 0.42, 0.02], [0.5, 0.56, 0.5, 0]], { folds: 11, deep: 0.1, seed: 7, torn: 0.3 });
  // a ruff
  const r = H.peg(p.neck, [0, 1.42, 0.16], [0.25, 0, 0]); for (let i = 0; i < 22; i++) { const q = i * 0.2856, z = i % 2 ? 0.045 : -0.045; r.bar([Math.sin(q) * 0.12, z * 0.4, Math.cos(q) * 0.12], [Math.sin(q) * 0.34, z, Math.cos(q) * 0.34], 0.03, 0.065, paper, 0.5, 5); }
  const t = (l: Reach) => l.end.joint(l.foot.toArray() as V); const a = t(p.arms[0]); candle(a, 0, -0.1, 0.05, 0.42, 0.06); const b = t(p.arms[1]).joint([0.1, 0.05, 0.08], [0.9, 0, 0]); for (const s of [1, -1]) b.box([0.15 * s, 0, 0], [0.3, 0.05, 0.4], paper, [0, 0, 0.35 * s]).box([0.15 * s, -0.035, 0], [0.33, 0.03, 0.43], mat('743048', 3), [0, 0, 0.35 * s]);
  // the parish haircut, done round a bowl
  const [hx, hy, hz] = H.o(p.head), k = 1.75 * (H.o(p.neck)[1] - H.o(p.hips)[1]) / 0.78, hair = stuff('5c2c14', 'hide', { amp: 0.6 }), at = (q: number, y: number, r: number): P4 => [hx + Math.sin(q) * 0.168 * k, hy + y * k, hz - 0.015 * k + Math.cos(q) * 0.195 * k, r * k];
  H.lump(p.head, hair, [hx, hy + 0.25 * k, hz - 0.02 * k], [0.178 * k, 0.12 * k, 0.205 * k], 0.03); for (let i = 0; i < 18; i++) { const q = i * 0.349, front = Math.cos(q) > 0.45; H.run(p.head, hair, [at(q, 0.27, 0.04), at(q, front ? 0.19 : 0.1, 0.034), at(q, (front ? 0.165 : 0.03) + (i % 2) * 0.014, 0.022)], 0.02); }
  // he practises under his breath, and when he means it the jaw goes all the way down
  return p.model({ w: 2.6, h: 2.7 }, ({ t, coil, hit, chan, low, hurt }) => {
    const hum = (1 - coil) * (1 - hit) * (1 - low) * (1 - chan), la = Math.max(0, Math.sin(t * 1.4)) * (0.5 + 0.5 * Math.sin(t * 5)), open = hum * la * 0.35 + chan * (0.85 + Math.sin(t * 13) * 0.15) + hurt * 0.4; p.jaw.rotation.x += open * 0.5; p.jaw.position.y = p.jaw.home.y - open * 0.24; mouth.scale.set(1, 1 + open * 1.7, 1); mouth.position.y = mouth.home.y - open * 0.05;
    p.head.rotation.y += 0.4; p.head.rotation.x += chan * 0.35; p.head.rotation.z += Math.sin(t * 2.2) * 0.07 * hum; p.chest.rotation.y += 0.15; b.bend(chan * Math.sin(t * 23) * 0.06, 0, 0);
  });
}

/** Grotesque: fell off the roof, and is not a gargoyle. */
function grotesque(): Model {
  const b = L.wyvern(R(), { size: 0.92, heft: 4, ways: { wing: 0.5 } }), c = new Clay(b.root, 0.04, 0.05), m = stuff('77757c', 'stone', { amp: 0.8, moss: 0.35 }), d = stuff('54525e', 'stone', { moss: 0.2 }), lit = stuff('96928e', 'stone', { amp: 0.6 }), k = 0.92;
  for (const j of [...b.neck.slice(1), b.head]) { j.position.multiplyScalar(0.58); j.home.copy(j.position); }
  const S = (a: P4[]) => a.map((q) => q.map((x) => x * k) as P4); c.run(b.trunk, m, S([[0, 0, -0.56, 0.3], [0, 0.02, -0.2, 0.46], [0, 0.12, 0.3, 0.5], [0, 0.2, 0.62, 0.52], [0, 0.3, 0.84, 0.36]]), { k: 0.12 });
  chain(c, b.root, [b.chest, ...b.neck, b.head], [0.44, 0.4, 0.36, 0.33, 0.3, 0.26], m); chain(c, b.root, [b.hips, ...b.tail], [0.28, 0.24, 0.18, 0.13, 0.09, 0.07, 0.05], m);
  for (let i = 0; i < 7; i++) { const j = [b.chest, ...b.neck][Math.min(4, i >> 1)], z = -0.25 - (i % 2) * 0.05; c.run(j, d, [[0, 0.1 + (i % 2) * 0.2, z + 0.1, 0.08], [0, 0.26 + (i % 2) * 0.2, z - 0.1, 0.02]], { k: 0.03, firm: true }); }
  // a broad dog's face with a spout where the tongue was
  c.lump(b.head, m, [0, 0.09, 0], [0.45, 0.375, 0.42], { k: 0.1 }).lump(b.head, lit, [0, -0.03, 0.42], [0.33, 0.225, 0.3], { k: 0.08 }).run(b.head, d, [[-0.39, 0.3, 0.255, 0.105], [0, 0.18, 0.405, 0.09], [0.39, 0.3, 0.255, 0.105]], { k: 0.04 }).lump(b.head, lit, [0, 0.09, 0.705], [0.15, 0.09, 0.09], { k: 0.03 }); for (const s of [1, -1]) { c.run(b.head, d, [[0.27 * s, 0.36, -0.03, 0.128], [0.54 * s, 0.69, -0.18, 0.09], [0.45 * s, s > 0 ? 1.05 : 0.84, -0.03, s > 0 ? 0.022 : 0.075]], { k: 0.04, firm: true }).run(b.head, m, [[0.39 * s, 0.15, -0.09, 0.12], [0.72 * s, 0.24, -0.21, 0.075], [0.87 * s, 0.15, -0.3, 0.022]], { k: 0.05 }); b.head.ball([0.195 * s, 0.15, 0.405], [0.075, 0.06, 0.06], black); tusk(b.jaw, [0.195 * s, 0.045, 0.375], [0.24 * s, 0.18, 0.45], [0.195 * s, 0.33, 0.42], 0.05, mat('96928e', 2)); }
  c.run(b.jaw, m, [[0, -0.03, -0.09, 0.27], [0, -0.09, 0.24, 0.255], [0, -0.06, 0.51, 0.18]], { k: 0.05, flat: [[0, 1, 0], 0.6] }); b.jaw.bar([0, 0.075, 0.15], [0, 0.045, 0.93], 0.075, 0.075, iron, 1, 9).bar([0, 0.045, 0.9], [0, 0.045, 0.945], 0.055, 0.055, black, 1, 9);
  for (const l of b.hind) { limb(c, l, m, 1.15); const f = l.foot; for (const x of [-1, 0, 1]) c.run(l.end, d, [[f.x, f.y + 0.09, f.z - 0.05, 0.1], [f.x + x * 0.13, f.y + 0.06, f.z + 0.14, 0.065], [f.x + x * 0.16, f.y + 0.02, f.z + 0.28, 0.02]], { k: 0.04, firm: true }); }
  // one wing whole, one a stump
  b.wings.forEach((w: Reach, i: number) => { if (i) { const K = w.mid.position; c.run(w.up, m, [[0, 0, 0, 0.14], [K.x * 0.5, K.y * 0.5, K.z * 0.5, 0.11]], { k: 0.05 }).rock(w.up, lit, [K.x * 0.52, K.y * 0.52, K.z * 0.52], [0.13, 0.12, 0.12], 4); return; } limb(c, w, m, 1); const { top, mid, end, tip } = w.limb;
    const pts: V[] = [top, mid, end, tip]; for (let n = 0; n < 9; n++) { const u = n / 8 * 2.999, q = Math.floor(u), t = u - q, a = [0, 1, 2].map((x) => pts[q][x] + (pts[q + 1][x] - pts[q][x]) * t) as V, on = q === 0 ? w.up : q === 1 ? w.mid : w.end, base = pts[q], len = 1.15 - n * 0.05; const l: V = [a[0] - base[0], a[1] - base[1], a[2] - base[2]]; c.run(on, n % 2 ? m : lit, [[l[0], l[1], l[2], 0.085], [l[0] + 0.07, l[1] - len * 0.5, l[2] - 0.22, 0.13], [l[0] + 0.05, l[1] - len, l[2] - 0.34, 0.05]], { k: 0.03, flat: [[1, 0, 0], 0.45] }); } });
  links(b.hind[0].end, [0.1, -0.2, 0], [0.5, -0.4, -0.3], 0.08, 6, rust, 0.035);
  // for a huge blow it takes off, on one wing, for as long as that can be kept up; then it comes down where he is standing
  return b.model({ w: 4.4, h: 3.5 }, ({ t, coil, hit, heavy }) => { const up = heavy * coil * coil * (1 - hit), lift = up * (0.75 + Math.sin(t * 7) * 0.06); b.root.position.y = lift; b.root.rotation.z = up * (0.16 + Math.sin(t * 5) * 0.06); b.wings[0].up.rotation.z += up * Math.sin(t * 24) * 0.2; for (const l of b.hind) l.mid.rotation.x += up * 0.5; b.head.rotation.x += up * 0.7; for (const n of b.neck) n.rotation.x += up * 0.12; });
}

export const CONGREGATION = (): Partial<Record<FoeId, () => Model>> => stockAll({ pew, evensong });
export const ROOF = (): Partial<Record<FoeId, Giant>> => ({ grotesque: { make: stocked('grotesque', grotesque), size: 1.1, gap: 3.3, zoom: 1.35, look: 1.3 } });
