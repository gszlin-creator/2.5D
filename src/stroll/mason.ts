import * as THREE from 'three';
import { fern } from '../render/daub';
import { ball, beam, box, hood, Kit, lathe, limb, type Wear } from '../render/scenery';
import type { Skin } from '../render/surface';
import { rng } from '../render/textures';

/* How Gloomreach was built, before it fell. One family of masons did all of it, so everything here comes off the same few
   drawings: a ground floor of big blocks, plaster above, pale stone round every opening, a slate roof that curves in, and
   an opera mask over the door. What differs from house to house is what each owner could afford and what broke. */

export type Corner = [number, number]; type P2 = Corner; type V3 = [number, number, number]; type G = THREE.BufferGeometry;
const TRIM = 'a69a7e'; export const PALE = TRIM, SLATE = '4a6468', IRON = '2c3836', GOLD = 'c8983c', VELVET = '80242e', FOLIAGE = '5c8458';
/** The five washes the plaster comes in. They were all one colour once, and are getting back to it. */
export const WASH = ['94785c', '7c8068', '88705e', '7a7a72', '968462'];

/* ---- Lines swept round a plan ---- */
interface Side { a: P2; b: P2; n: P2; len: number; at: number; front: boolean; /** Part of a curve, or of a bay. */ bent: boolean }
export interface Plan { pts: P2[]; sides: Side[] }
const plan = (pts: P2[], bent: boolean[] = []): Plan => { let at = 0; const sides = pts.map((a, i): Side => { const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), s: Side = { a, b, n: [-dz / len, dx / len], len, at, front: dx / len > 0.35, bent: !!bent[i] }; at += len; return s; }); return { pts, sides }; };
export interface Shape { w: number; d: number; /** Front corners: how far back they are cut or rounded. */ corner?: number; round?: boolean; /** A bay standing out of the front. */ bay?: { x: number; w: number; d: number; bow?: boolean } }
/** The front runs along z = 0 and the house stands behind it. */
export function plot({ w, d, corner = 0, round, bay }: Shape): Plan {
  const p: P2[] = [], b: boolean[] = [], put = (x: number, z: number, bent = false) => { p.push([x, z]); b.push(bent); }, W = w / 2, turn = (cx: number, cz: number, from: number) => { if (!round) { put(cx + Math.sin(from) * corner, cz + Math.cos(from) * corner, true); put(cx + Math.sin(from + 1.5708) * corner, cz + Math.cos(from + 1.5708) * corner); } else for (let i = 0; i <= 4; i++) { const a = from + (i / 4) * 1.5708; put(cx + Math.sin(a) * corner, cz + Math.cos(a) * corner, i < 4); } };
  if (corner) turn(-W + corner, -corner, -1.5708); else put(-W, 0);
  if (bay) { const { x, w: bw, d: bd, bow } = bay; if (bow) for (let i = 0; i <= 5; i++) { const a = (i / 5 - 0.5) * 2; put(x + (Math.sin(a * 1.2) / Math.sin(1.2)) * (bw / 2), ((Math.cos(a * 1.2) - Math.cos(1.2)) / (1 - Math.cos(1.2))) * bd, i < 5); } else { put(x - bw / 2, 0, true); put(x - bw / 2 + bd, bd, true); put(x + bw / 2 - bd, bd, true); put(x + bw / 2, 0); } }
  if (corner) turn(W - corner, -corner, 0); else put(W, 0);
  put(W, -d); put(-W, -d); return plan(p, b);
}
/** Runs a moulding round a plan. line: [how far out, how high], from the bottom up. fine: break long runs, so that they can sag. */
export function sweep(o: Plan, line: P2[], skin: { open?: boolean; fine?: number } = {}): G {
  const { pts, sides } = o, n = pts.length, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], out = pts.map((_, i): P2 => { const p = sides[(i + n - 1) % n].n, q = sides[i].n, k = 1 + p[0] * q[0] + p[1] * q[1]; return k < 0.3 ? q : [(p[0] + q[0]) / k, (p[1] + q[1]) / k]; }), soft = (i: number, own: P2): P2 => { const p = sides[(i + n - 1) % n].n, q = sides[i].n; if (p[0] * q[0] + p[1] * q[1] < 0.75) return own; const x = p[0] + q[0], z = p[1] + q[1], l = Math.hypot(x, z); return [x / l, z / l]; };
  let run = 0; const vs = line.map((p, i) => (run += i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : p[1]));
  for (const [i, s] of sides.entries()) {
    if (skin.open && i === n - 2) continue; const j = (i + 1) % n, cuts = Math.max(1, Math.ceil(s.len / (skin.fine ?? 2.1) - 0.01)), na = soft(i, s.n), nb = soft(j, s.n);
    for (let q = 0; q + 1 < line.length; q++) {
      const [o0, y0] = line[q], [o1, y1] = line[q + 1], l = Math.hypot(o1 - o0, y1 - y0) || 1, up = -(o1 - o0) / l, flat = (y1 - y0) / l, base = pos.length / 3;
      for (let c = 0; c <= cuts; c++) { const k = c / cuts; for (const [ou, y, v] of [[o0, y0, vs[q]], [o1, y1, vs[q + 1]]]) { pos.push(s.a[0] + out[i][0] * ou + (s.b[0] + out[j][0] * ou - s.a[0] - out[i][0] * ou) * k, y, s.a[1] + out[i][1] * ou + (s.b[1] + out[j][1] * ou - s.a[1] - out[i][1] * ou) * k); const nx = na[0] + (nb[0] - na[0]) * k, nz = na[1] + (nb[1] - na[1]) * k, h = Math.hypot(nx, nz) || 1; nor.push((nx / h) * flat, up, (nz / h) * flat); uv.push(s.at + s.len * k, v); } if (c) idx.push(base + c * 2 - 2, base + c * 2, base + c * 2 - 1, base + c * 2 - 1, base + c * 2, base + c * 2 + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const wall = (o: Plan, y0: number, y1: number, out = 0, coarse = false) => { const n = coarse ? 1 : Math.max(1, Math.round((y1 - y0) / 1.4)); return sweep(o, Array.from({ length: n + 1 }, (_, i): P2 => [out, y0 + ((y1 - y0) * i) / n]), { fine: coarse ? 99 : 2.1 }); };
/** The flat top of a plan. */
export function lid(o: Plan, y: number, out = 0): G { const w = o.pts.map((_, i) => { const p = o.sides[(i + o.pts.length - 1) % o.pts.length].n, q = o.sides[i].n, k = 1 + p[0] * q[0] + p[1] * q[1]; return new THREE.Vector2(o.pts[i][0] + ((p[0] + q[0]) / k) * out, o.pts[i][1] + ((p[1] + q[1]) / k) * out); }), g = new THREE.ShapeGeometry(new THREE.Shape(w.map((p) => new THREE.Vector2(p.x, -p.y)))); return g.rotateX(-Math.PI / 2).translate(0, y, 0); }
/** Profiles, from the bottom up: a band between floors, the great cornice, and a plinth. */
const BAND: P2[] = [[0, 0], [0.05, 0.03], [0.05, 0.09], [0.12, 0.14], [0.12, 0.2], [0, 0.23]], CORNICE: P2[] = [[0, -0.42], [0.06, -0.4], [0.06, -0.3], [0.1, -0.26], [0.1, -0.1], [0.2, -0.04], [0.32, 0.06], [0.34, 0.16], [0.42, 0.18], [0.42, 0.26], [0, 0.3]], PLINTH: P2[] = [[0.12, 0], [0.12, 0.42], [0.05, 0.5], [0, 0.52]];
export const high = (line: P2[], y: number, s = 1): P2[] => line.map(([a, b]) => [a * s, b * s + y]);

/* ---- Openings ---- */
/** A pane out of the painted sheet of eight rooms. n: which. Its frame stands proud of it, which is what makes it deep. */
export function glass(w: number, h: number, n: number, pointed = true, fine = 4): G {
  const top = h * 1; let g: G; if (pointed) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0).lineTo(-w / 2, top); s.absarc(w / 2, top, w, Math.PI, (Math.PI * 2) / 3, true); s.absarc(-w / 2, top, w, Math.PI / 3, 0, true); s.lineTo(w / 2, 0); g = new THREE.ShapeGeometry(s, fine); } else g = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
  const H = pointed ? h + w * 0.866 : h, p = g.attributes.position, uv = g.attributes.uv, cx = n % 4, cy = Math.floor(n / 4); for (let i = 0; i < p.count; i++) uv.setXY(i, 8 * ((cx + 0.015 + 0.97 * (p.getX(i) / w + 0.5)) / 4), 8 * ((cy + 0.01 + 0.98 * (p.getY(i) / H)) / 2)); return g;
}
export interface Lit { on: boolean; cool?: boolean; k?: number }
const shine = (l: Lit): Wear => (l.on ? { burn: 'lamp', k: l.k ?? 0.5, c: l.cool ? '9cd8c0' : 'ffc078' } : { c: '2c4448' });
type Put = (skin: Skin, g: G | G[], o?: Wear) => void;
/** Hangs things on a wall: x along it from the middle, y up, z out from it. */
const onto = (k: Kit, s: Side, t: number, y: number): Put => { const turn = Math.atan2(s.n[0], s.n[1]), x = s.a[0] + (s.b[0] - s.a[0]) * t, z = s.a[1] + (s.b[1] - s.a[1]) * t; return (skin, g, o) => { for (const q of Array.isArray(g) ? g : [g]) k.add(skin, q.rotateY(turn).translate(x, y, z), o); }; };
const wedge = (w: number, h: number, d: number, y: number, z: number) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, y, z); };
/** The mask that hangs over every door in the quarter, laughing or not. */
export const mask = (put: Put, y: number, z: number, s = 1, sad = false, c = GOLD) => { const at = (g: G) => g.scale(s, s, s).translate(0, y, z); put('carved', [at(ball(0.16, 0, 0, 0, 0.86, 1.08, 0.42, 10)), at(ball(0.11, 0, -0.1, 0.01, 0.8, 1, 0.4, 8)), at(beam([0, 0.05, 0.06], [0, -0.03, 0.1], 0.035)), ...[-1, 0, 1].map((q) => at(new THREE.ConeGeometry(0.035, 0.12, 4).translate(q * 0.085, 0.19 - Math.abs(q) * 0.03, 0)))], { c }); put('dirt', [-1, 1].map((q) => at(ball(0.036, q * 0.058, 0.025, 0.06, 1.2, 0.62, 0.5, 6))).concat([-1, 1].map((q) => at(beam([0, sad ? -0.075 : -0.105, 0.062], [q * 0.055, sad ? -0.11 : -0.075, 0.052], 0.022)))), { c: '100e0c' }); };
interface Win { w: number; h: number; kind: 'point' | 'square'; n: number; lit: Lit; /** Pediment, or a mask, or neither. */ top?: 'peak' | 'mask' | 'plain'; balcony?: boolean; shutters?: string; box?: boolean; boards?: boolean }
function window_(put: Put, o: Win, r: () => number) {
  const { w, h } = o, deep = 0.13; put('glass', glass(w, h, o.n, o.kind === 'point').translate(0, 0, 0.02), shine(o.lit));
  if (o.kind === 'point') put('carved', hood(w, h, 0.12, deep, 0, 0, deep / 2 + 0.01), { c: PALE }); else { put('carved', [-1, 1].map((e) => box(0.12, h + 0.12, deep, e * (w / 2 + 0.06), h / 2 + 0.03, deep / 2)), { c: PALE }); put('carved', box(w + 0.36, 0.13, deep + 0.05, 0, h + 0.06, deep / 2), { c: PALE }); }
  const crown = o.kind === 'point' ? h + w * 0.87 : h + 0.12; if (o.top === 'peak' && o.kind === 'square') put('carved', [wedge(w + 0.56, 0.27, 0.2, crown + 0.03, 0), box(w + 0.6, 0.06, 0.24, 0, crown + 0.02, 0.11)], { c: PALE }); else if (o.top === 'mask') mask(put, crown + 0.1, 0.12, 0.82, r() < 0.5); else if (o.kind === 'point') put('carved', box(0.14, 0.2, 0.2, 0, crown + 0.02, 0.09), { c: PALE });
  put('carved', [box(w + 0.42, 0.08, 0.26, 0, -0.04, 0.12), ...[-1, 1].map((e) => box(0.09, 0.15, 0.15, e * (w / 2 + 0.04), -0.15, 0.07))], { c: PALE });
  if (o.shutters) for (const e of [-1, 1]) { const off = r() < 0.2, sw = w * 0.52, H = o.kind === 'point' ? h + w * 0.35 : h; put('wood', box(sw, H, 0.045, 0, 0, 0, e * -0.16, off ? e * 0.13 : 0).translate(e * (w / 2 + 0.13 + sw / 2), H / 2 - (off ? 0.08 : 0), 0.09), { c: o.shutters }); }
  if (o.balcony) { const W = w + 0.8, D = 0.52; put('carved', [box(W, 0.11, D, 0, -0.12, D / 2), ...[-1, 1].map((e) => box(0.12, 0.24, 0.34, e * W * 0.33, -0.28, 0.17))], { c: PALE }); const bow = (t: number, y: number): V3 => [Math.sin(t * 1.25) / Math.sin(1.25) * W * 0.5, y, D - 0.06 + (Math.cos(t * 1.25) - Math.cos(1.25)) * 0.22]; put('iron', [limb([bow(-1, 0.62), bow(-0.5, 0.62), bow(0, 0.62), bow(0.5, 0.62), bow(1, 0.62)], [0.03, 0.03], 5, 2), ...[-1, 1].map((e) => beam([e * W * 0.5, 0.62, 0], bow(e, 0.62), 0.04)), ...Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1, a = bow(t, -0.06), b = bow(t, 0.6); return i % 2 ? limb([a, [a[0], 0.2, a[2] + 0.1], b], [0.016, 0.016], 4, 3) : beam(a, b, 0.028); })], { c: IRON }); }
  else if (o.box) { put('wood', box(w + 0.1, 0.16, 0.2, 0, 0.08, 0.27), { c: '5a4030' }); for (let i = 0; i < 4; i++) { const x = (i / 3 - 0.5) * w, y = 0.24 + r() * 0.14; put('wax', limb([[x, 0.14, 0.27], [x + 0.02, y, 0.28]], [0.016, 0.012], 4, 1), { c: 'b8b490' }); put('cap', lathe([[0.075, 0], [0.066, 0.035], [0.01, 0.075]], 7).translate(x + 0.02, y, 0.28), { burn: 'spore', k: 0.55, c: '78d0b8' }); } }
  if (o.boards) put('wood', [0.2, 0.5, 0.78].map((q, i) => box(w + 0.34, 0.13, 0.04, 0, h * q, 0.17, 0, (i - 1) * 0.16 + 0.05)), { c: '6a5440' });
}
/** Two leaves, a lamp-lit fan over them, a step, and somebody watching from above. */
function door(put: Put, w: number, h: number, c: string, lit: Lit) {
  put('glass', glass(w, h * 0.42, 7).translate(0, h * 0.86, 0.02), shine({ ...lit, on: true, k: 0.6 })); put('wood', [box(w, h * 0.86, 0.06, 0, h * 0.43, 0.02)], { c }); put('wood', [-1, 1].flatMap((e) => [box(w * 0.32, h * 0.26, 0.05, e * w * 0.24, h * 0.2, 0.05), box(w * 0.32, h * 0.36, 0.05, e * w * 0.24, h * 0.59, 0.05)]), { c }); put('iron', [box(0.03, h * 0.86, 0.09, 0, h * 0.43, 0.02), ...[-1, 1].map((e) => ball(0.045, e * 0.09, h * 0.42, 0.1, 1, 1, 1, 6))], { c: GOLD }); put('carved', box(w, 0.09, 0.14, 0, h * 0.87, 0.05), { c: PALE });
  put('carved', [hood(w, h * 1.28 - w * 0, 0.2, 0.26, 0, 0, 0.12), box(w + 0.7, 0.12, 0.5, 0, 0.05, 0.25)], { c: PALE }); mask(put, h * 1.28 + w * 0.87 + 0.17, 0.2, 1.25);
}

/* ---- Houses ---- */
export interface House extends Shape { floors: number; seed: number; /** Height of the ground floor, and of the others. */ low?: number; storey?: number; wash?: number; roof?: 'slate' | 'hip' | 'dome' | 'deck' | 'spire'; doors?: number[]; lit?: number; plainBack?: boolean; far?: boolean; /** A lock-up: blocks all the way up, and bars. */ gaol?: boolean; /** Leave this much of the ground floor's front clear for something else. */ bare?: [number, number]; awning?: { x: number; w: number; c?: string } }
/** Everything it takes to put one up, standing on 0 with its front along z = 0. tall says where the walls stop. */
export const tallness = (h: House) => (h.low ?? 3.3) + (h.floors - 1) * (h.storey ?? 2.9);
export function house(h: House): Kit {
  const PALE = h.far ? '64807a' : TRIM, r = rng(h.seed), k = new Kit(0, h.far ? 0 : 0.9), low = h.low ?? 3.3, S = h.storey ?? 2.9, lit = h.lit ?? 0.55, wash = h.far ? ['4c6664', '52665e', '445e60'][h.seed % 3] : WASH[h.wash ?? h.seed % 5], ashlar = h.far ? '48605e' : '868070', base = plot({ ...h, bay: undefined }), full = plot(h), Y = tallness(h), paint = ['2f4c44', '5c2a2c', '38485a'][h.seed % 3], kind: Win['kind'] = h.seed % 3 === 1 ? 'square' : 'point', add: Put = (s, g, o) => { k.add(s, g, o); };
  // the walls: blocks below, plaster above. A bay starts at the first floor and hangs there on brackets
  add('block', wall(base, -0.4, low, 0, h.far), { c: ashlar }); if (!h.far) add('block', sweep(base, PLINTH), { c: '767264' }); if (h.floors > 1) add(h.gaol ? 'block' : 'plaster', wall(full, low, Y, 0, h.far), { c: h.gaol ? '78786a' : wash });
  if (h.bay && !h.far) { const { x, w, d } = h.bay; add('carved', [lid(full, low).scale(1, -1, 1), ...[-1, 0, 1].map((e) => limb([[x + e * w * 0.3, low - 0.75, 0.02], [x + e * w * 0.3, low - 0.35, d * 0.4], [x + e * w * 0.3, low - 0.02, d * 0.8]], [0.08, 0.1, 0.13], 6, 3))], { c: PALE }); }
  for (let f = 1; f < h.floors; f++) add('carved', sweep(f === 1 ? base : full, high(h.far ? [[0, 0], [0.12, 0.05], [0.12, 0.2], [0, 0.23]] : BAND, low + (f - 1) * S - 0.1, f === 1 ? 1.25 : 0.9), { fine: h.far ? 99 : undefined }), { c: PALE });
  // long and short stones up every square corner, bitten here and there
  if (!h.far && !h.corner) for (const [sx, sz] of [[-1, 0], [1, 0], [1, -h.d], [-1, -h.d]]) for (let y = low + 0.2, i = 0; y < Y - 0.5; y += 0.34, i++) if (r() > 0.09) { const l = i % 2 ? 0.44 : 0.3; add('carved', box(l + 0.07, 0.3, 0.75 - l + 0.07, sx * (h.w / 2 - l / 2 + 0.035), y + 0.15, sz ? sz + (0.75 - l) / 2 - 0.035 : -(0.75 - l) / 2 + 0.035), { c: PALE }); }
  add('carved', sweep(h.floors > 1 ? full : base, high(h.far ? [[0, -0.42], [0.08, -0.36], [0.1, -0.1], [0.42, 0.1], [0.42, 0.26], [0, 0.3]] : CORNICE, Y, h.far ? 1.2 : 1), { fine: h.far ? 99 : undefined }), { c: PALE });
  if (!h.far) for (const s of (h.floors > 1 ? full : base).sides) { if (s.n[1] < -0.5 && h.plainBack !== false) continue; const n = Math.round(s.len / 0.42); if (n > 1) for (let i = 0; i < n; i++) onto(k, s, (i + 0.5) / n, Y - 0.12)('carved', box(0.13, 0.17, 0.25, 0, 0.02, 0.14), { c: PALE }); }

  // the openings, floor by floor. A floor keeps to one sort; the best rooms are on the first
  for (let f = 0; f < h.floors; f++) {
    const y0 = f ? low + (f - 1) * S : 0, H = f ? S : low, best = f === 1; for (const [i, s] of (f ? full : base).sides.entries()) {
      const back = s.n[1] < -0.5; if (back && h.plainBack !== false && !h.far) continue; if (s.len < 0.5) continue; const n = s.bent ? 1 : Math.max(1, Math.floor((s.len - 0.3) / (h.far ? 1.5 : 1.75))), sides = Math.abs(s.n[0]) > 0.8;
      for (let q = 0; q < n; q++) {
        const t = (q + 0.5) / n, x = s.a[0] + (s.b[0] - s.a[0]) * t, put = onto(k, s, t, y0); if (!f && s.front && h.bare && x > h.bare[0] && x < h.bare[1]) continue; const d = !f && s.front && h.doors?.some((a) => Math.abs(a - x) < s.len / n / 2);
        const on: Lit = { on: r() < lit, cool: r() < 0.08, k: h.far ? 0.34 : 0.3 + r() * 0.3 }, v = Math.floor(r() * 7.99), w = s.bent ? Math.min(0.66, s.len * 0.62) : f ? 0.74 : 0.82;
        if (d && !h.far) { door(put, 1.15, Math.min(1.7, H * 0.52), paint, on); continue; }
        if (h.gaol) { put('dirt', box(0.8, 1.05, 0.04, 0, 1.0, 0.01), { c: '0e1412' }); put('carved', [box(1.16, 0.16, 0.22, 0, 1.6, 0.08), box(1.16, 0.14, 0.26, 0, 0.42, 0.1), ...[-1, 1].map((e) => box(0.16, 1.06, 0.18, e * 0.48, 1.0, 0.07))], { c: PALE }); put('iron', [...[-0.27, -0.09, 0.09, 0.27].map((e) => box(0.05, 1.06, 0.05, e, 1.0, 0.09)), box(0.8, 0.05, 0.04, 0, 1.15, 0.09)], { c: '4c5456' }); continue; }
        if (h.far) { put('glass', glass(0.62, H * 0.46, v, true, 1).translate(0, H * 0.24, 0.02), shine(on)); continue; }
        const tall = best ? H * 0.56 : f ? H * 0.44 : H * 0.42, sq = kind === 'square' && f > 0, up = best ? 0.36 : f ? H * 0.26 : 1.02; window_((a, g, o) => put(a, (Array.isArray(g) ? g : [g]).map((e) => e.translate(0, up, 0)), o), { w, h: sq ? tall : tall - w * 0.5, kind: sq ? 'square' : 'point', n: v, lit: on, top: best && !s.bent ? (sq ? 'peak' : q === Math.floor(n / 2) && !sides ? 'mask' : 'plain') : 'plain', balcony: best && !s.bent && !sides && (n < 3 || q % 2 === h.seed % 2), shutters: f && !best && !s.bent && !sides && s.len / n > 1.6 ? paint : undefined, box: !best && f > 0 && r() < 0.3, boards: !on.on && r() < 0.22 }, r); void i;
      }
    }
  }
  roof(k, h, base, Y, r); if (!h.far) wear(k, h, base, Y, low, r);
  if (h.awning) awning(k, h.awning.x, h.awning.w, h.awning.c); return k;
}
function roof(k: Kit, h: House, base: Plan, Y: number, r: () => number) {
  const kind = h.roof ?? 'slate', in_ = Math.min(h.w, h.d), y = Y + 0.28, slate = { c: SLATE };
  if (kind === 'deck') { k.add('block', [sweep(base, [[-0.02, Y], [-0.02, y + 0.5], [-0.3, y + 0.5], [-0.3, y]]), lid(base, y + 0.05)], { c: '868070' }).add('carved', sweep(base, [[0.05, y + 0.46], [0.09, y + 0.5], [0.09, y + 0.6], [-0.36, y + 0.6], [-0.36, y + 0.5]]), { c: PALE }); return; }
  if (kind === 'dome') { const R = in_ * 0.47, cz = -h.d / 2, N = h.far ? 12 : 20; k.add('block', lid(base, y), { c: '6c6a60' }).add('carved', lathe([[R * 1.06, 0], [R * 1.06, 0.2], [R, 0.3], [R, 0.9], [R * 1.06, 0.98], [R * 1.08, 1.1]], N).translate(0, y, cz), { c: PALE }).add('roof', lathe([[R * 1.03, 0], [R * 0.98, 0.5], [R * 0.86, R * 0.42], [R * 0.62, R * 0.74], [R * 0.3, R * 0.96], [0.3, R * 1.02]], N).translate(0, y + 1.08, cz), { c: '4c7c70' });
    for (let i = 0; i < 10 && !h.far; i++) { const a = (i / 10) * 6.283; k.add('carved', limb([[R * 1.03, 0], [R * 0.99, 0.5], [R * 0.87, R * 0.42], [R * 0.63, R * 0.74], [R * 0.3, R * 0.96]].map(([q, u]): V3 => [Math.sin(a) * q, u, Math.cos(a) * q]), [0.07, 0.07, 0.05], 5, 2).translate(0, y + 1.08, cz), { c: '8c9478' }).add('glass', glass(0.42, 0.4, 7).translate(0, y + 0.3, R + 0.02).rotateY(0).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, cz).multiply(new THREE.Matrix4().makeRotationY(a + 0.314))), { burn: 'lamp', k: 0.4, c: 'ffc078' }); }
    k.add('carved', lathe([[0.42, 0], [0.42, 0.12], [0.3, 0.16], [0.3, 0.7], [0.42, 0.76], [0.42, 0.84]], 10).translate(0, y + 1.05 + R, cz), { c: PALE }).add('iron', lathe([[0.4, 0], [0.24, 0.3], [0.07, 0.42], [0.1, 0.55], [0.02, 1.1]], 10).translate(0, y + 1.86 + R, cz), { c: GOLD }); return; }
  if (kind === 'spire') { const R = in_ * 0.52, H = in_ * 1.9; k.add('roof', lathe([[R * 1.1, 0], [R * 0.86, H * 0.12], [R * 0.6, H * 0.34], [R * 0.32, H * 0.66], [0.05, H]], 8).rotateY(0.3927).translate(0, y, -h.d / 2), slate).add('iron', lathe([[0.02, 1.3], [0.05, 0.7], [0.15, 0.56], [0.05, 0.42], [0.06, 0]], 7).translate(0, y + H - 0.1, -h.d / 2), { c: GOLD }).add('block', lid(base, y), { c: '6c6a60' }); return; }
  const top = kind === 'hip' ? Math.min(1.15, in_ * 0.3) : in_ > 5 ? 2.35 : 1.8, run = Math.min(in_ * 0.44, kind === 'hip' ? 1.9 : 1.15);
  // it curves in as it rises, so the light slides up it
  const line: P2[] = kind === 'hip' ? [[0.3, y - 0.06], [-run * 0.4, y + top * 0.32], [-run, y + top]] : [[0.12, y - 0.06], [-run * 0.34, y + top * 0.24], [-run * 0.66, y + top * 0.56], [-run * 0.88, y + top * 0.86], [-run, y + top]]; k.add('roof', [sweep(base, line, { fine: h.far ? 99 : 1.8 }), lid(base, y + top, -run)], slate);
  if (!h.far) k.add('carved', sweep(base, [[-run - 0.02, y + top - 0.04], [-run + 0.12, y + top + 0.02], [-run + 0.12, y + top + 0.12], [-run - 0.1, y + top + 0.14]]), { c: PALE });
  if (kind === 'slate') {
    // a spiked rail along the top, and small round-headed windows for whoever got the attic
    const W = h.w / 2 - run, D = h.d - run; if (!h.far) { const n = Math.round((W * 2) / 0.3); for (let i = 0; i <= n; i++) k.add('iron', new THREE.ConeGeometry(0.035, i % 3 ? 0.26 : 0.42, 4).translate(-W + (i / n) * W * 2, y + top + (i % 3 ? 0.25 : 0.33), -run + 0.02), { c: IRON }); k.add('iron', box(W * 2, 0.03, 0.03, 0, y + top + 0.2, -run + 0.02), { c: IRON }); }
    const n = Math.max(1, Math.round(h.w / 2.3)); for (let i = 0; i < n; i++) { const x = (i + 0.5) * (h.w / n) - h.w / 2; if (Math.abs(x) > W + 0.2) continue; const s = 0.86; k.add('carved', hood(0.5 * s, 0.5, 0.13, 0.3, x, y + 0.42, -0.12), { c: PALE }).add('glass', glass(0.5 * s, 0.5, Math.floor(r() * 7)).translate(x, y + 0.42, -0.14), shine({ on: r() < 0.7, k: 0.45 })).add('roof', limb([[x - 0.42, y + 0.72, -0.5], [x, y + 1.24, -0.42], [x + 0.42, y + 0.72, -0.5]], [0.13, 0.17, 0.13], 5, 3), slate).add('plaster', box(0.72, 0.8, 0.8, x, y + 0.72, -0.62), { c: '746c60' }); }
    void D;
  }
  if (!h.far || r() < 0.5) for (const e of [-1, 1]) { if (r() < 0.25) continue; const x = e * (h.w / 2 - run - 0.45), z = -h.d * 0.55, H = 0.9 + r() * 0.5; k.add('plaster', box(0.72, H + 1, 0.5, x, y + top + H / 2 - 0.5, z), { c: '7c6858' }).add('carved', box(0.86, 0.13, 0.64, x, y + top + H, z), { c: PALE }).add('block', [-1, 0, 1].map((q) => lathe([[0.09, 0], [0.075, 0.28], [0.1, 0.32], [0.09, 0.4]], 6).translate(x + q * 0.22, y + top + H + 0.05, z)), { c: '9c5c40' }); }
}
/** What the fall did, and the years after. */
function wear(k: Kit, h: House, base: Plan, Y: number, low: number, r: () => number) {
  const W = h.w / 2, e = r() < 0.5 ? -1 : 1, x = e * (W - 0.26); if (!h.corner) k.add('iron', [limb([[x, 0.1, 0.12], [x, low, 0.12], [x, Y - 0.6, 0.12], [x - e * 0.1, Y - 0.2, 0.3]], [0.06, 0.06], 6, 2), ...[0.8, low - 0.4, Y - 1].map((y) => box(0.2, 0.06, 0.16, x, y, 0.08))], { c: IRON }).add('iron', lathe([[0.07, 0], [0.16, 0.26], [0.17, 0.3]], 7).translate(x - e * 0.1, Y - 0.24, 0.3), { c: IRON });
  // tie plates, where somebody has bolted the front back on to the house
  if (h.floors > 1) for (let i = 0; i < 2; i++) { const px = (r() - 0.5) * h.w * 0.7, py = low + 0.5 + r() * 0.3; k.add('iron', [box(0.42, 0.06, 0.05, px, py, 0.04, 0, 0.785), box(0.42, 0.06, 0.05, px, py, 0.04, 0, -0.785), ball(0.05, px, py, 0.06, 1, 1, 1, 5)], { c: '4c4038' }); }
  for (let i = 0; i < 3 + h.w * 0.4; i++) { const px = (r() - 0.5) * h.w, up = r() < 0.6 && h.floors > 1 ? low + 0.1 : Y + 0.1; fern(k, r, px, up, 0.3, 0.35 + r() * 0.5, 5, [FOLIAGE, '4c7460', '7c8c50'][i % 3], true); }
  for (let i = 0; i < h.w * 0.6; i++) fern(k, r, (r() - 0.5) * h.w, 0, 0.18, 0.2 + r() * 0.24, 4, [FOLIAGE, '4c7460'][i % 2]); void base;
}
/** Striped cloth on two poles, sagging where the wet sits. */
export function awning(k: Kit, x: number, w: number, c = VELVET, y = 2.75) {
  const n = Math.round(w / 0.42), one = w / n, bit = (i: number) => { const g = new THREE.PlaneGeometry(one, 1, 1, 6), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const v = 0.5 - p.getY(q), z = Math.min(1, v * 1.18) * 1.55, over = Math.max(0, v - 0.85) / 0.15, mid = 1 - ((p.getX(q) + (i + 0.5) * one - w / 2) / (w / 2)) ** 2; p.setXYZ(q, p.getX(q) + x - w / 2 + (i + 0.5) * one, y - z * 0.34 - Math.sin(v * 3.1) * 0.09 * mid - over * 0.24, z + 0.05); } g.computeVertexNormals(); return g; };
  for (let i = 0; i < n; i++) { const s = { c: i % 2 ? 'd0c09c' : c, hang: 0.05 }; k.add('cloth', bit(i), s); const b = bit(i); b.setIndex([...(b.index!.array as Uint16Array)].reverse()); b.computeVertexNormals(); k.add('cloth', b, s); k.add('cloth', ball(one * 0.5, x - w / 2 + (i + 0.5) * one, y - 0.79, 1.6, 1, 0.55, 0.12, 6), s); }
  k.add('iron', [-1, 1].map((e) => limb([[x + e * w * 0.48, y - 0.5, 1.5], [x + e * w * 0.48, y - 0.75, 0.7], [x + e * w * 0.48, y - 1.0, 0.05]], [0.026, 0.026], 5, 4)), { c: IRON });
}

/* ---- Streets ---- */
/** A wall that holds a terrace up. Its face is at z and it runs from x0 to x1, its cope at y. */
export function terrace(x0: number, x1: number, y: number, z: number, h: number, seed: number): Kit {
  const r = rng(seed), k = new Kit(0, 0), w = x1 - x0, o = plot({ w, d: 1.6 }), at = (g: G) => g.translate((x0 + x1) / 2, 0, z); k.add('block', at(wall(o, y - h, y - 0.1)), { c: '6e7064' }).add('carved', [at(sweep(o, high(CORNICE, y - 0.26, 0.8))), at(lid(o, y - 0.02, 0.2)), at(sweep(o, high(PLINTH, y - h + 0.3, 1.2)))], { c: PALE });
  const n = Math.max(1, Math.round(w / 3.4)), step = w / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * step; if (h > 3 && step > 2.4) { k.add('carved', hood(1.5, h * 0.36, 0.17, 0.2, x, y - h + 0.35, z + 0.08), { c: PALE }).add('dirt', glass(1.5, h * 0.36, 0).translate(x, y - h + 0.35, z + 0.015), { c: '1c2624' }); if (r() < 0.6) k.add('iron', Array.from({ length: 5 }, (_, q) => box(0.04, h * 0.5, 0.04, x - 0.6 + q * 0.3, y - h + 0.35 + h * 0.25, z + 0.06)), { c: IRON }); }
    k.add('block', [box(0.5, h - 0.7, 0.34, x0 + i * step, y - h / 2 - 0.4, z + 0.14), box(0.62, 0.2, 0.46, x0 + i * step, y - 0.72, z + 0.18)], { c: '7c7a6c' }); for (let q = 0; q < 2; q++) fern(k, r, x0 + r() * w, y - 0.1, z + 0.2, 0.5 + r() * 0.7, 6, [FOLIAGE, '4c7460', '7c8c50'][q], true); }
  return k;
}
/** Turned posts and a rail. Urns stand on some of the piers, and now and then something has gone through it. */
export function rail(a: V3, b: V3, o: { urn?: boolean; gap?: boolean } = {}) {
  const k = new Kit(0, 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(l / 0.42)), turn = -Math.atan2(b[2] - a[2], b[0] - a[0]), c = { c: PALE }, on = (q: number): V3 => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
  for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, p = on(q); k.add('carved', lathe([[0.1, 0], [0.1, 0.08], [0.05, 0.13], [0.06, 0.18], [0.115, 0.3], [0.1, 0.4], [0.045, 0.56], [0.09, 0.62], [0.09, 0.7]], 8).translate(...p), c); }
  const pitch = Math.atan2(b[1] - a[1], l), long = Math.hypot(l, b[1] - a[1]) - 0.1, run = (line: P2[], y: number) => { const s = new THREE.Shape(line.map((p) => new THREE.Vector2(p[0], p[1]))); return new THREE.ExtrudeGeometry(s, { depth: long, bevelEnabled: false }).translate(0, 0, -long / 2).rotateY(Math.PI / 2).rotateZ(pitch).rotateY(turn).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + y, (a[2] + b[2]) / 2); }, uvs = (g: G) => g;
  k.add('carved', [uvs(run([[-0.12, 0], [0.12, 0], [0.18, 0.05], [0.18, 0.1], [0.1, 0.17], [-0.1, 0.17], [-0.18, 0.1], [-0.18, 0.05]], 0.7)), run([[-0.17, -0.02], [0.17, -0.02], [0.17, 0.05], [0.12, 0.09], [-0.12, 0.09], [-0.17, 0.05]], 0)], c);
  for (const [i, p] of [a, b].entries()) { const o4 = plot({ w: 0.36, d: 0.36 }), at = (g: G) => g.translate(p[0], p[1], p[2] + 0.18); k.add('carved', [at(sweep(o4, [[0.05, -0.05], [0.05, 0.12], [0, 0.16], [0, 0.86], [0.04, 0.9], [0.07, 0.98], [0.07, 1.04], [-0.1, 1.1]])), at(lid(o4, 1.1, -0.1))], c); if (o.urn && !i) k.add('carved', lathe([[0.1, 0], [0.1, 0.04], [0.05, 0.1], [0.07, 0.14], [0.19, 0.3], [0.2, 0.42], [0.15, 0.48], [0.18, 0.53], [0.02, 0.5]], 10).translate(p[0], p[1] + 1.09, p[2]), c); else if (o.urn === undefined && !i) k.add('carved', ball(0.15, p[0], p[1] + 1.22, p[2], 1, 1, 1, 8), c); }
  return k;
}
/** One flat piece of floor in one surface, its pattern running on from the next piece's. */
export const floor = (x0: number, x1: number, z0: number, z1: number, y: number): G => { const nx = Math.max(1, Math.round((x1 - x0) / 3)), nz = Math.max(1, Math.round((z1 - z0) / 3)), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i)); return g; };
/** A kerb, stone by stone. */
export function kerb(x0: number, x1: number, z: number, y: number, seed: number) { const r = rng(seed), k = new Kit(0, 0); for (let x = x0; x < x1 - 0.1; ) { const l = Math.min(x1 - x, 0.8 + r() * 0.7); k.add('carved', box(l - 0.03, 0.2, 0.26, x + l / 2, y - 0.075 - r() * 0.012, z + (r() - 0.5) * 0.02), { c: ['8c8470', '7c7868', '988c74'][Math.floor(r() * 3)] }); x += l; } return k; }
