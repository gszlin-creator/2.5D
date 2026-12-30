import * as THREE from 'three';
import { Clay, stuff } from '../src/render/clay';
import { Joint, mat, type Model } from '../src/render/rig';
import * as L from '../src/render/frames/library';
import { placeOf, type Reach, type V } from '../src/render/frames/motion';
import type { Beast } from '../src/render/frames/beast';
import type { Person } from '../src/render/frames/person';

/* The bodies in the library with only enough on them to see how they move. */
const flesh = stuff('9a7458', 'hide', { under: 'c8a888' }), dark = stuff('5c4a50', 'hide'), bone = stuff('d8c8a0', 'horn', { amp: 0.4 }), teal = stuff('3f8f86', 'wet', { under: '9fc8a8' }), black = mat('0c0a0e');
type P4 = [number, number, number, number];
const limb = (c: Clay, l: Reach, m = flesh, k = 1) => { const { top, mid, end, tip, r = [0.1, 0.07, 0.05, 0.05] } = l.limb, d = (a: V, b: V): V => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = (v: V, t: number, w: number): P4 => [v[0] * t, v[1] * t, v[2] * t, w * k], a = d(top, mid), b = d(mid, end), e = d(end, tip); c.run(l.up, m, [h(a, 0, r[0]), h(a, 0.45, (r[0] + r[1]) * 0.52), h(a, 1, r[1])], { k: 0.08 }).run(l.mid, m, [h(b, 0, r[1]), h(b, 0.35, r[1] * 0.95), h(b, 1, r[2])], { k: 0.05 }).run(l.end, m, [h(e, 0, r[2]), h(e, 1, r[3])], { k: 0.04 }); };
const thru = (root: Joint, on: Joint, js: Joint[], r: number[]): P4[] => js.map((j, i) => { const p = placeOf(on, j); return [p.x, p.y, p.z, r[Math.min(i, r.length - 1)]] as P4; });
const chain = (c: Clay, root: Joint, js: Joint[], r: number[], m = flesh) => js.forEach((j, i) => { if (i < js.length - 1) c.run(j, m, thru(root, j, [j, js[i + 1]], [r[i], r[i + 1]]), { k: 0.1 }); });
const face = (j: Joint, s: number, z = 0.12) => { for (const x of [1, -1]) j.ball([0.09 * s * x, 0.05 * s, z * s], 0.028 * s, black); };

const beastly = (b: Beast, g: { back: P4[]; neck: number[]; head: number; tail: number[]; m?: typeof flesh }, o: { w: number; h: number }): Model => {
  const c = new Clay(b.root, 0.04), m = g.m ?? flesh; c.run(b.trunk, m, g.back, { k: 0.12 }); chain(c, b.root, [b.chest, ...b.neck, b.head], g.neck, m); const s = g.head;
  c.run(b.head, m, [[0, 0.02 * s, -0.08 * s, 0.13 * s], [0, 0.02 * s, 0.1 * s, 0.125 * s], [0, -0.02 * s, 0.34 * s, 0.07 * s], [0, -0.03 * s, 0.46 * s, 0.05 * s]], { k: 0.06 }).run(b.jaw, dark, [[0, 0, -0.06 * s, 0.08 * s], [0, -0.03 * s, 0.14 * s, 0.05 * s], [0, 0, 0.32 * s, 0.035 * s]], { k: 0.03 }); face(b.head, s);
  if (b.tail.length) { chain(c, b.root, [b.hips, ...b.tail], g.tail, m); const t = b.tail[b.tail.length - 1]; c.run(t, m, [[0, 0, 0, g.tail[g.tail.length - 1]], [0, 0, -0.3 * s, 0.012]], { k: 0.05 }); }
  for (const l of [...b.fore, ...b.hind]) { limb(c, l, m); c.run(l.end, dark, [[l.foot.x, l.foot.y + 0.03, l.foot.z - 0.02, 0.05 * s], [l.foot.x, l.foot.y + 0.025, l.foot.z + 0.12 * s, 0.035 * s]], { k: 0.05 }); }
  for (const w of b.wings) { limb(c, w, dark); const { top, mid, end, tip } = w.limb, sp = (u: number): V => { const P = [top, mid, end, tip], x = Math.min(2.999, u * 3), i = Math.floor(x), k = x - i; return [0, 1, 2].map((q) => P[i][q] + (P[i + 1][q] - P[i][q]) * k) as V; }, at = b.plan.chest; c.cloth(b.chest, stuff('8c4a3c', 'cloth', { under: '4c2828' }), { nu: 30, nv: 12, folds: 5, deep: 0.03, seed: 3, torn: 0.15, at: (u, v) => { const p = sp(u), r: V = [top[0] * 0.6, top[1] - 0.25, top[2] - 1.5 * (0.35 + 0.65 * u)]; return [0, 1, 2].map((q) => p[q] + (r[q] - p[q]) * v * (1 - u * 0.75) - at[q]) as V; }, bones: (u, v) => { const x = u * 3, k = 1 - v * 0.75 * (1 - u); return [[b.chest, 1 - k], [w.up, k * Math.max(0, 1 - Math.max(0, x - 0.7) * 1.6)], [w.mid, k * Math.max(0, 1 - Math.abs(x - 1.5))], [w.end, k * Math.max(0, Math.min(1, x - 1.5))]]; } }); }
  return b.model(o);
};
const human = (p: Person, g: { trunk: [V, V, V]; head: number; m?: typeof flesh; bony?: boolean; club?: number }, o: { w: number; h: number }): Model => {
  const c = new Clay(p.root, g.bony ? 0.028 : 0.04), m = g.m ?? flesh, [a, b, d] = g.trunk, up = (x: Joint, y: Joint) => placeOf(x, y); const wa = up(p.hips, p.belly), ch = up(p.belly, p.chest), ne = up(p.chest, p.neck), hd = up(p.neck, p.head), s = g.head;
  if (g.bony) {
    c.body(p.hips, m, [[0, -0.1, 0, 0.1, 0.06], [0, 0, 0, 0.17, 0.09], [0, 0.07, 0, 0.13, 0.05]], { k: 0.03 }); for (const [j, to] of [[p.hips, wa], [p.belly, ch], [p.chest, ne], [p.neck, hd]] as const) for (let i = 0; i < 4; i++) c.lump(j, m, [to.x * (i / 4), to.y * (i / 4), to.z * (i / 4) - 0.03], [0.04, 0.03, 0.045], { k: 0.012 });
    for (let i = 0; i < 6; i++) for (const q of [1, -1]) { const y = 0.24 - i * 0.075, r = 0.2 - Math.abs(i - 2) * 0.015; c.run(p.chest, m, [[0, y, -0.05, 0.02], [r * q, y - 0.02, -0.02, 0.018], [r * 0.9 * q, y - 0.06, 0.12, 0.016], [0.04 * q, y - 0.07, 0.17, 0.014]], { k: 0.01 }); } c.run(p.chest, m, [[-0.29, 0.22, 0, 0.025], [0, 0.24, 0.07, 0.025], [0.29, 0.22, 0, 0.025]], { k: 0.02 });
  } else {
    c.body(p.hips, m, [[0, -0.16 * s, 0, a[0] * 0.8, a[1] * 0.8], [0, 0.02, 0, a[0], a[1]], [wa.x, wa.y, wa.z, b[0] * 0.95, b[1] * 0.95]], { k: 0.1 }).body(p.belly, m, [[0, -0.05, 0, b[0] * 0.95, b[1] * 0.95], [ch.x, ch.y, ch.z, d[0] * 0.92, d[1] * 0.92]], { k: 0.12 }).body(p.chest, m, [[0, -0.05, 0, d[0] * 0.95, d[1] * 0.95], [0, ne.y * 0.55, 0, d[0], d[1]], [ne.x, ne.y * 0.95, ne.z, d[0] * 0.55, d[1] * 0.6]], { k: 0.12 }); if (p.plan.ways.gut) c.lump(p.gut, m, [0, -0.02, b[1] * 0.35], [b[0] * 1.12, b[0] * 0.95, b[1] * 1.15], { k: 0.12 });
    c.run(p.neck, m, [[0, -0.04, 0, 0.09 * s], [hd.x, hd.y, hd.z, 0.08 * s]], { k: 0.08 });
  }
  c.run(p.head, m, [[0, 0.16 * s, -0.03 * s, 0.13 * s], [0, 0.08 * s, 0.03 * s, 0.13 * s], [0, 0, 0.07 * s, 0.09 * s]], { k: 0.05 }).run(p.jaw, g.bony ? m : dark, [[-0.07 * s, 0, -0.02 * s, 0.03 * s], [0, -0.06 * s, 0.08 * s, 0.04 * s], [0.07 * s, 0, -0.02 * s, 0.03 * s]], { k: 0.03 }); for (const x of [1, -1]) p.head.ball([0.055 * s * x, 0.08 * s, 0.14 * s], 0.032 * s, black);
  for (const l of p.legs) { limb(c, l, m, g.bony ? 0.42 : 1); c.run(l.end, dark, [[l.foot.x, l.foot.y + 0.04, l.foot.z - 0.08, 0.05 * s], [l.foot.x, l.foot.y + 0.035, l.foot.z + 0.16 * s, 0.04 * s]], { k: 0.04 }); } for (const l of p.arms) limb(c, l, m, g.bony ? 0.42 : 1);
  if (g.club) { const l = p.arms[1], f = l.foot; c.run(l.end, stuff('6c4c34', 'wood'), [[f.x, f.y, f.z - 0.15 * s, 0.035 * s], [f.x, f.y - 0.04, f.z + g.club * 0.7, 0.05 * s], [f.x, f.y - 0.06, f.z + g.club, 0.09 * s]], { k: 0.02, firm: true }); }
  return p.model(o);
};
const R = () => new Joint();
export const PLAIN: Record<string, () => Model> = {
  quadruped: () => beastly(L.quadruped(R()), { back: [[0, 0, -0.68, 0.17], [0, 0.03, -0.4, 0.22], [0, 0.04, 0, 0.21], [0, -0.04, 0.34, 0.27], [0, 0.04, 0.58, 0.2]], neck: [0.2, 0.17, 0.13, 0.12], head: 1, tail: [0.1, 0.07, 0.05, 0.04, 0.02] }, { w: 3.2, h: 2.2 }),
  heavy: () => beastly(L.quadruped(R(), { size: 1.7, tail: false }), { back: [[0, -0.05, -1.1, 0.42], [0, 0.05, -0.6, 0.52], [0, 0.1, 0.1, 0.56], [0, 0.12, 0.62, 0.6], [0, 0.12, 0.95, 0.42]], neck: [0.42, 0.36, 0.28, 0.24], head: 2, tail: [] }, { w: 4.4, h: 3 }),
  amphibian: () => beastly(L.amphibian(R()), { back: [[0, -0.06, -0.78, 0.17], [0, 0, -0.4, 0.29], [0, 0.02, 0, 0.32], [0, 0, 0.42, 0.28], [0, 0.02, 0.62, 0.22]], neck: [0.22, 0.2, 0.18], head: 1.5, tail: [0.2, 0.16, 0.12, 0.09, 0.06, 0.03], m: teal }, { w: 3.6, h: 1.8 }),
  dragon: () => beastly(L.dragon(R()), { back: [[0, 0, -0.95, 0.3], [0, 0.04, -0.6, 0.42], [0, 0.04, 0, 0.44], [0, 0.06, 0.5, 0.46], [0, 0.18, 0.8, 0.32]], neck: [0.32, 0.25, 0.19, 0.16, 0.14, 0.13], head: 1.35, tail: [0.28, 0.24, 0.18, 0.13, 0.09, 0.06, 0.03] }, { w: 5, h: 3.8 }),
  wyvern: () => beastly(L.wyvern(R()), { back: [[0, 0, -0.56, 0.28], [0, 0.02, -0.2, 0.42], [0, 0.12, 0.3, 0.42], [0, 0.2, 0.62, 0.42], [0, 0.3, 0.84, 0.3]], neck: [0.3, 0.24, 0.18, 0.15, 0.13, 0.12], head: 1.3, tail: [0.26, 0.22, 0.17, 0.12, 0.08, 0.05, 0.03], m: teal }, { w: 5, h: 3.8 }),
  bird: () => beastly(L.bird(R()), { back: [[0, -0.02, -0.42, 0.12], [0, 0, -0.12, 0.23], [0, 0.06, 0.16, 0.24], [0, 0.16, 0.3, 0.14]], neck: [0.13, 0.1, 0.075, 0.07], head: 0.62, tail: [0.12, 0.07] }, { w: 2.6, h: 2 }),
  small: () => human(L.smallPerson(R()), { trunk: [[0.16, 0.12, 0], [0.15, 0.12, 0], [0.2, 0.15, 0]], head: 1.15, club: 0.5 }, { w: 2.2, h: 1.8 }),
  person: () => human(L.tallPerson(R()), { trunk: [[0.19, 0.13, 0], [0.16, 0.12, 0], [0.24, 0.15, 0]], head: 1, club: 0.8 }, { w: 3, h: 3.2 }),
  big: () => human(L.bigPerson(R()), { trunk: [[0.42, 0.32, 0], [0.42, 0.34, 0], [0.66, 0.44, 0]], head: 1.4, club: 1.5 }, { w: 4.6, h: 4 }),
  fat: () => human(L.fatPerson(R()), { trunk: [[0.42, 0.34, 0], [0.5, 0.42, 0], [0.42, 0.32, 0]], head: 1.15, club: 0.7 }, { w: 3.6, h: 3 }),
  undead: () => human(L.undead(R()), { trunk: [[0.1, 0.1, 0], [0.1, 0.1, 0], [0.1, 0.1, 0]], head: 0.95, m: bone, bony: true, club: 0.9 }, { w: 3, h: 3 }),
  crawler: () => { const b = L.legged(R()), c = new Clay(b.root, 0.035); c.run(b.body, flesh, [[0, 0, -0.16, 0.2], [0, 0, 0.16, 0.2]]).run(b.head, dark, [[0, 0, 0, 0.15], [0, -0.04, 0.16, 0.1]]).run(b.back, dark, [[0, 0, 0.04, 0.2], [0, 0.12, -0.3, 0.36], [0, 0.04, -0.62, 0.2]]); face(b.head, 1); for (const l of b.legs) limb(c, l); return b.model({ w: 3.4, h: 2.2 }); },
  snake: () => { const b = L.serpent(R()), c = new Clay(b.root, 0.035); chain(c, b.root, [...b.rise, b.head], [0.17, 0.18, 0.17, 0.15, 0.13, 0.12, 0.11], teal); chain(c, b.root, [b.base, ...b.trail], [0.17, 0.18, 0.19, 0.19, 0.18, 0.16, 0.13, 0.1, 0.07, 0.03], teal); c.run(b.head, teal, [[0, 0.02, -0.06, 0.13], [0, 0.03, 0.12, 0.16], [0, 0, 0.36, 0.08]], { flat: [[0, 1, 0], 0.7] }).run(b.jaw, dark, [[0, -0.02, -0.04, 0.1], [0, -0.04, 0.28, 0.06]], { flat: [[0, 1, 0], 0.5], k: 0.03 }); face(b.head, 1.3, 0.14); return b.model({ w: 3.4, h: 2.4 }); },
  slime: () => { const b = L.blob(R()), c = new Clay(b.root, 0.045); c.run(b.trunk, teal, [[0, 0.3, 0, 0.62], [0, 0.55, 0, 0.6], [0, 0.85, 0.02, 0.4]], { k: 0.3 }).lump(b.trunk, teal, [0, 0.12, 0], [0.82, 0.16, 0.82], { k: 0.3 }); face(b.head, 2, 0.2); return b.model({ w: 3, h: 2.2 }); },
};
void THREE;
