import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import type { Bones, V } from './goblin-bones';
import { type Joint, mat } from './rig';

/* The Merchant's face, cut in flat planes and laid over the clay of his head, because clay rounds off every edge it is given.
   He has two mouths and shows one at a time: shut, which is a lit lower lip over a soft shadow and never a drawn line, and
   an open lopsided grin for when he is up to something. No teeth in either, by request. */

const SKIN = '528a3c', LIT = '6aa84c', NOSE = '6aa850';
/** The height of the mouth, how far it sits and reaches to the side, how much higher its cheeky end is, and the hook at that end. That end is on his right, which a fight shows. */
const LINE = -0.016, UP = -1, AT = 0.01, HALF = 0.082, TILT = 0.011, HOOK = 0.034, GAPE = 0.075;

export function face(b: Bones) {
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
  // the cheek that the smile pushes up, with the fold under it
  const X = AT + HALF + 0.012, Y = -0.012 + TILT + HOOK;
  cut(plain, ([[X - 0.02, Y + 0.05, 0.226], [X + 0.03, Y + 0.052, 0.2], [X + 0.05, Y + 0.03, 0.165], [X + 0.006, Y + 0.022, 0.24], [X + 0.03, Y + 0.004, 0.19], [X, Y, 0.2], [X, Y + 0.03, 0.15]] as V[]).map(([x, y, z]): V => [x * UP, y, z]), LIT);

  // both mouths are draped over whatever is in front there. u runs from the low corner, 0, to the high one, 1
  const ray = new THREE.Raycaster(), ahead = new THREE.Vector3(0, 0, -1), unit = (u: number) => Math.min(1, Math.max(0, u)), full = (u: number) => Math.sin(Math.PI * unit(u)) ** 0.6;
  const on = (u: number, dy: number, off: number): V => { const v = u * 2 - 1, x = UP * (AT + v * HALF), y = LINE + TILT * v + HOOK * Math.max(0, v) ** 2.2 + dy; ray.set(new THREE.Vector3(x, y, 1), ahead); return [x, y, (ray.intersectObjects(solid)[0]?.point.z ?? 0.1) + off - 0.003]; };
  const drape = (j: Joint, hex: string, kind: number, rows: ((u: number) => V)[], from = 0, to = 1) => {
    const N = 20, grid = rows.map((r) => Array.from({ length: N + 1 }, (_, i) => r(from + ((to - from) * i) / N).map((c, n) => c - j.position.getComponent(n)))), out: number[] = [];
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < N; i++) { const p = grid[r][i], q = grid[r + 1][i], a = grid[r][i + 1], c = grid[r + 1][i + 1]; out.push(...p, ...a, ...q, ...a, ...c, ...q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); j.put(g, mat(hex, kind));
  };
  drape(b.mouth, '20401e', 0, [(u) => on(u, 0.017 * full(u) + 0.001, 0.003), (u) => on(u, 0, 0.003)]);
  drape(b.mouth, '66a048', 18, [(u) => on(u, 0.001, 0.003), (u) => on(u, -0.018 * full(u), 0.003 + 0.02 * full(u)), (u) => on(u, -0.044 * full(u), 0.002)], 0.02, 0.98);
  const deep = (u: number) => GAPE * Math.sin(Math.PI * unit(u) ** 1.5) ** 0.8, tongue = (u: number) => Math.min(deep(u) * 0.5, 0.034 * Math.sin(Math.PI * unit((u - 0.3) / 0.55)));
  drape(b.grin, '34100e', 0, [0, 0.25, 0.5, 0.75, 1].map((q) => (u: number) => on(u, 0.004 - deep(u) * q, 0.008)));
  drape(b.grin, 'a04434', 0, [1, 0.5, 0].map((q) => (u: number) => on(u, 0.006 - deep(u) + tongue(u) * q, 0.012)), 0.3, 0.85);
}
