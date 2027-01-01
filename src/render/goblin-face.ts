import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import type { Bones, V } from './goblin-bones';
import { type Joint, mat } from './rig';

/* The Merchant's face, cut in flat planes and laid over the clay of his head, because clay rounds off every edge it is given.
   He has two smiles, both even, ear to ear and full of cartoon teeth, and shows one at a time: the everyday one, and a deeper
   one for when he is up to something. */

/** Skin, the planes that catch the light, and the nose. */
export type Paint = [string, string, string];
const GREEN: Paint = ['528a3c', '6aa84c', '6aa850'];
/** The height of the smile in the middle, how far it reaches to each side and how much higher its corners are; and which brow is the raised one, his right, which a fight shows. */
const LINE = -0.004, HALF = 0.112, CURVE = 0.05, UP = -1;

export function face(b: Pick<Bones, 'head' | 'jaw' | 'plain' | 'eyes' | 'mouth' | 'grin'>, [SKIN, LIT, NOSE] = GREEN) {
  const { head, jaw, plain, eyes } = b, solid: THREE.Mesh[] = [], both = (ps: V[]): V[] => ps.flatMap(([x, y, z]): V[] => (x ? [[x, y, z], [-x, y, z]] : [[x, y, z]]));
  /** A block with flat sides round these points, given in the head's own space whatever joint it moves with. */
  const cut = (j: Joint, ps: V[], hex: string, kind = 18, off = new THREE.Vector3()) => {
    const g = new ConvexGeometry(ps.map((p) => new THREE.Vector3(...p))); if (kind === 18) solid.push(new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    j.put(g.translate(-off.x, -off.y, -off.z), mat(hex, kind));
  };
  for (const { s, look, brow } of eyes) {
    const m = (ps: V[]): V[] => ps.map(([x, y, z]) => [x * s, y, z]), h = s === UP ? 0.016 : 0;
    // a hard visor of brow, low in the middle, high at the temples and higher over one eye
    cut(brow, m([[0, 0.176, 0.225], [0, 0.188, 0.262], [0, 0.226, 0.235], [0.03, 0.188, 0.266], [0.1, 0.221 + h, 0.24], [0.1, 0.261 + h, 0.215], [0.18, 0.226 + h, 0.155], [0.16, 0.25 + h, 0.13], [0.185, 0.212 + h, 0.05], [0.08, 0.206, 0.18]]), SKIN, 18, brow.position);
    // cheekbone: a ridge from under the ear to beside the nose, then a flat fall to the jaw
    cut(plain, m([[0.035, 0.118, 0.215], [0.1, 0.122, 0.21], [0.165, 0.135, 0.135], [0.168, 0.1, 0.14], [0.085, 0.075, 0.228], [0.045, 0.07, 0.225], [0.128, 0, 0.13], [0.1, 0.01, 0.17], [0.15, 0.1, 0.02], [0.12, 0, 0.02]]), SKIN);
    cut(plain, m([[0.03, 0.12, 0.17], [0.03, 0.165, 0.212], [0.145, 0.2, 0.15], [0.15, 0.135, 0.14], [0.1, 0.12, 0.205], [0.035, 0.12, 0.214]]), '141c14', 0);
    // the wing of the nose, swept back
    cut(head, m([[0, 0.106, 0.288], [0, 0.045, 0.317], [0.074, 0.078, 0.232], [0.07, 0.058, 0.236], [0.03, 0.125, 0.225], [0, 0.056, 0.21]]), NOSE);
    // an amber eye, flat along the top, with a dim ring for its glow
    const oval = (rx: number, ry: number, z: number): V[] => Array.from({ length: 10 }, (_, i): V => { const w = (i / 5) * Math.PI; return [Math.cos(w) * rx, Math.min(ry * 0.72, Math.sin(w) * ry), z - Math.abs(Math.cos(w)) * 0.006]; });
    cut(look, m([...oval(0.03, 0.024, 0.056), ...oval(0.02, 0.016, 0.064), [0, 0, 0.02]]), 'ff9a1c', 5); cut(look, m([...oval(0.042, 0.031, 0.05), [0, 0, 0.01]]), '7a4414', 0);
  }
  // the blade of the nose: narrow at the root and deep enough there to hide the far eye, a break in the bridge, then a hard tip
  cut(head, both([[0.014, 0.196, 0.24], [0.014, 0.196, 0.19], [0.02, 0.13, 0.19], [0.034, 0.13, 0.215], [0.012, 0.142, 0.263], [0.012, 0.087, 0.324], [0, 0.042, 0.34], [0.026, 0.066, 0.265], [0, 0.061, 0.21]]), NOSE);
  cut(plain, both([[0.045, 0.09, 0.215], [0.05, -0.012, 0.242], [0, -0.012, 0.25], [0.118, -0.004, 0.172], [0.1, 0.07, 0.19], [0.1, -0.022, 0.1]]), SKIN);
  // jaw: a long flat-sided wedge with a square end
  cut(jaw, both([[0, 0.033, 0.238], [0.05, 0.033, 0.228], [0.112, 0.033, 0.16], [0.125, 0.033, 0.06], [0.04, -0.04, 0.247], [0.034, -0.095, 0.225], [0.095, -0.04, 0.12], [0.04, -0.085, 0.13]]), LIT, 18, jaw.position);
  // the cheeks that the smile pushes up, with the fold under each
  const X = HALF + 0.004, Y = LINE + CURVE;
  for (const s of [1, -1]) cut(plain, ([[X - 0.02, Y + 0.046, 0.218], [X + 0.024, Y + 0.05, 0.196], [X + 0.042, Y + 0.03, 0.16], [X + 0.004, Y + 0.02, 0.222], [X + 0.024, Y + 0.004, 0.18], [X, Y, 0.18], [X, Y + 0.03, 0.14]] as V[]).map(([x, y, z]): V => [x * s, y, z]), LIT);

  // a mouth is draped over whatever is in front there. u runs from one corner, -1, to the other, 1
  const ray = new THREE.Raycaster(), ahead = new THREE.Vector3(0, 0, -1);
  const on = (u: number, dy: number, off: number): V => { const x = u * HALF, y = LINE + CURVE * Math.abs(u) ** 1.8 + dy; ray.set(new THREE.Vector3(x, y, 1), ahead); return [x, y, (ray.intersectObjects(solid)[0]?.point.z ?? 0.1) + off]; };
  const sheet = (j: Joint, hex: string, kind: number, tris: V[], lit = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap((p) => p.map((c, n) => c - j.position.getComponent(n))), 3)); g.computeVertexNormals(); if (lit) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.6, 0.8); } j.put(g, mat(hex, kind)); };
  const drape = (j: Joint, hex: string, kind: number, rows: ((u: number) => V)[], lit = false) => {
    const N = 24, grid = rows.map((r) => Array.from({ length: N + 1 }, (_, i) => r((i / N) * 2 - 1))), out: V[] = [];
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < N; i++) { const p = grid[r][i], q = grid[r + 1][i], a = grid[r][i + 1], c = grid[r + 1][i + 1]; out.push(p, q, a, a, q, c); }
    sheet(j, hex, kind, out, lit);
  };
  /** One white block, that deep in the middle, with a dark zigzag through it, as a cartoon draws teeth: single ones turn to noise at sixty pixels. n: how many points hang down. wide: half the width of the line. sway: how far it swings. */
  const zigzag = (j: Joint, gape: number, n: number, wide: number, sway: number) => {
    const rim = 0.007;
    const deep = (u: number) => gape * Math.max(0, 1 - Math.abs(u) ** 2.8) ** 0.55 + 0.001, rows = [0, 0.25, 0.5, 0.75, 1];
    drape(j, '2a0c10', 0, rows.map((q) => (u: number) => on(u, 0.003 + rim * 0.6 - (deep(u) + rim * 1.6) * q, 0.006)));
    drape(j, 'f2e8cc', 0, rows.map((q) => (u: number) => on(u * 0.95, -deep(u * 0.95) * q, 0.01)), true);
    const pts = Array.from({ length: 2 * n + 1 }, (_, i) => (i / n - 1) * 0.95), out: V[] = [], y = (i: number) => -deep(pts[i]) * (0.5 + (i % 2 ? sway : -sway));
    for (let i = 0; i < 2 * n; i++) for (const [f, g] of [[0, 0.5], [0.5, 1]]) { const at = (t: number, d: number) => on(pts[i] + (pts[i + 1] - pts[i]) * t, y(i) + (y(i + 1) - y(i)) * t + d, 0.014), p = at(f, wide), q = at(f, -wide), a = at(g, wide), c = at(g, -wide); out.push(p, q, a, a, q, c); }
    sheet(j, '2a0c10', 0, out);
  };
  zigzag(b.mouth, 0.05, 4, 0.0085, 0.22); zigzag(b.grin, 0.078, 3, 0.013, 0.22);
}
