// Scratch: the Merchant's face cut in flat planes, for George to pick from. Not for the live game.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import type { Bones } from './goblin-bones';
import { type Joint, mat } from './rig';

type P = [number, number, number];
export const CUT = { skin: '528a3c', nose: '6aa850', lip: '405f34', eye: 'ff2a28', socket: '141c14', /** nose: length out, drop of the tip, half width of the wings, height of the bridge */ out: 0.115, drop: 0.04, wing: 0.074, ridge: 0.028, tipW: 0.012, /** brow: how low the middle sits, how high the ends go, how far it juts */ vee: 0.166, lift: 0.222, jut: 0.262, /** chin: how low, how wide, how far out */ chin: -0.125, chinW: 0.05, chinZ: 0.225, cheek: 1, eyeS: 0.95, slant: 0.002, mouthY: -0.012, mouthW: 0.108, curve: 0.02, hook: 0.042, thick: 0.013 };
export function mask(b: Bones, over: Partial<typeof CUT>) {
  const f = { ...CUT, ...over }, all: THREE.Mesh[] = [], both = (ps: P[]): P[] => ps.flatMap(([x, y, z]): P[] => (x ? [[x, y, z], [-x, y, z]] : [[x, y, z]]));
  const cut = (j: Joint, ps: P[], hex: string, kind = 18, off: P = [0, 0, 0]) => {
    const g = new ConvexGeometry(ps.map((p) => new THREE.Vector3(...p))); if (kind === 18) all.push(new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    j.put(g.translate(-off[0], -off[1], -off[2]), mat(hex, kind));
  };
  const { head, jaw } = b, k = f.cheek, J: P = [0, 0.02, 0.04];
  for (const s of [1, -1]) {
    const m = (ps: P[]): P[] => ps.map(([x, y, z]) => [x * s, y, z]);
    // a hard visor of brow, low in the middle and high at the temples
    cut(head, m([[0, f.vee, 0.225], [0, f.vee + 0.012, f.jut], [0, f.vee + 0.05, 0.235], [0.03, f.vee + 0.012, f.jut + 0.004], [0.1, f.vee + 0.045, f.jut - 0.022], [0.1, f.vee + 0.085, 0.215], [0.18, f.lift + 0.004, 0.155], [0.16, f.lift + 0.028, 0.13], [0.185, f.lift - 0.01, 0.05], [0.08, f.vee + 0.03, 0.18]]), f.skin);
    // cheekbone: a ridge running down from under the ear to beside the nose, then a flat fall to the jaw
    cut(head, m([[0.035, 0.118, 0.215], [0.1, 0.122, 0.21], [0.165 * k, 0.135, 0.135], [0.168 * k, 0.1, 0.14], [0.085, 0.075, 0.228], [0.045, 0.07, 0.225], [0.128, 0.0, 0.13], [0.1, 0.01, 0.17], [0.15, 0.1, 0.02], [0.12, 0, 0.02]]), f.skin);
    cut(head, m([[0.03, 0.12, 0.17], [0.03, 0.165, 0.212], [0.145, 0.2, 0.15], [0.15, 0.135, 0.14], [0.1, 0.12, 0.205], [0.035, 0.12, 0.214]]), f.socket, 0);
    // the wing of the nose, swept back
    cut(head, m([[0, 0.118 - f.drop * 0.3, 0.225 + f.out * 0.55], [0, 0.085 - f.drop, 0.225 + f.out * 0.8], [f.wing, 0.098 - f.drop * 0.5, 0.232], [f.wing * 0.95, 0.078 - f.drop * 0.5, 0.236], [f.wing * 0.4, 0.125, 0.225], [0, 0.08 - f.drop * 0.6, 0.21]]), f.nose);
    // a slit of an eye
    const e = f.eyeS, a = b.eyes[s > 0 ? 0 : 1].look; cut(a, m([[-0.034 * e, -0.012 - f.slant * 0.6, 0.054], [-0.004, 0.012 * e - f.slant * 0.2, 0.062], [0.036 * e, 0.008 * e + f.slant, 0.05], [0.02 * e, -0.012 * e, 0.056], [-0.01, -0.016 * e, 0.06], [0, 0, 0.02]]), f.eye, 5);
  }
  // the blade of the nose: narrow at the root, a break in the bridge, then a hard tip
  cut(head, both([[0.014, f.vee + 0.02, 0.24], [0.034, 0.13, 0.215], [f.tipW, 0.142, 0.235 + f.ridge], [f.tipW, 0.105 - f.drop * 0.45, 0.225 + f.out * 0.86], [0, 0.082 - f.drop, 0.225 + f.out], [0.026, 0.09 - f.drop * 0.6, 0.225 + f.out * 0.35], [0, 0.085 - f.drop * 0.6, 0.21]]), f.nose);
  const y = f.mouthY;
  cut(head, both([[0.045, 0.09, 0.215], [0.05, y, 0.242], [0, y, 0.25], [0.118, y + 0.008, 0.172], [0.1, 0.07, 0.19], [0.1, y - 0.01, 0.1]]), f.skin);
  // jaw: a long flat-sided wedge with a square end
  cut(jaw, both([[0, y + 0.03, 0.238], [0.05, y + 0.03, 0.228], [0.112, y + 0.03, 0.16], [0.125, y + 0.03, 0.06], [f.chinW, f.chin + 0.055, f.chinZ + 0.022], [f.chinW * 0.86, f.chin, f.chinZ], [0.095, f.chin + 0.055, 0.12], [f.chinW, f.chin + 0.01, 0.13]]), f.skin, 18, J);
  // the mouth: one dark line laid on whatever is in front there, one corner hooked
  const ray = new THREE.Raycaster(), at = (x: number, h: number): number[] => { ray.set(new THREE.Vector3(x, h, 1), new THREE.Vector3(0, 0, -1)); for (const o of all) o.updateMatrixWorld(); const hit = ray.intersectObjects(all)[0]; return [x, h, (hit ? hit.point.z : 0.1) + 0.009]; };
  const N = 40, out: number[] = [], edge = (i: number, up: number) => { const u = (i / N) * 2 - 1; return at(u * f.mouthW, y + f.curve * u * u + f.hook * Math.max(0, u) ** 2 + up * f.thick * (1 - 0.5 * u * u)); };
  for (let i = 0; i < N; i++) { const p = edge(i, 1), q = edge(i, -1), r = edge(i + 1, 1), w = edge(i + 1, -1); out.push(...p, ...q, ...r, ...r, ...q, ...w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(out.map((_, i) => [0, -0.6, -0.8][i % 3]), 3)); b.mouth.put(g, mat('0c0406', 10));
}
