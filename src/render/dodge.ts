import * as THREE from 'three';
import type { Joint } from './rig';

/** A rounded bar that moves with a joint: the rough shape of an arm, a lantern, a sack. */
export type Bar = [joint: Joint, a: [number, number, number], b: [number, number, number], r: number];

const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
const STARTS = [[0, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, 1, 1], [0, -1, -1], [0, 1, -1], [0, -1, 1], [1, 0, 0], [-1, 0, 0]];
const shown = (j: THREE.Object3D | null): boolean => !j || (j.visible && shown(j.parent));

/** Ears long enough to hit things fold out of the way of them, as little as they can, whatever the pose. */
export function dodger(ears: Joint[], bars: Bar[]) {
  // a scatter of points over each ear, leaving out the root, which belongs in the head
  const skins = ears.map((e) => {
    const a = e.parts[0].attributes.position, seen = new Set<string>(), all: THREE.Vector3[] = [];
    for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a, i), key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; if (Math.abs(v.x) > 0.11 && !seen.has(key)) { seen.add(key); all.push(v); } }
    return all.filter((_, i) => i % 4 === 0);
  });
  /** Where each ear settled last time: usually still right, and starting there keeps it from flickering. */
  const last = ears.map(() => [0, 0, 0]), near = new Float32Array(bars.length * 7);
  const ends = new Float32Array(bars.length * 7);
  return (root: Joint) => {
    root.updateMatrixWorld(true);
    let n = 0;
    for (const [j, a, b, r] of bars) {
      if (!shown(j)) continue;
      A.set(...a).applyMatrix4(j.matrixWorld); B.set(...b).applyMatrix4(j.matrixWorld);
      ends.set([A.x, A.y, A.z, B.x - A.x, B.y - A.y, B.z - A.z, r * j.matrixWorld.getMaxScaleOnAxis()], n++ * 7);
    }
    ears.forEach((ear, i) => {
      const { x, y, z } = ear.rotation, base = ear.parent!.matrixWorld;
      // only what is within an ear's reach of its root matters
      P.setFromMatrixPosition(ear.matrixWorld); const reach = 0.72 * base.getMaxScaleOnAxis(); let m = 0;
      for (let k = 0; k < n * 7; k += 7) {
        const dx = P.x - ends[k], dy = P.y - ends[k + 1], dz = P.z - ends[k + 2], ex = ends[k + 3], ey = ends[k + 4], ez = ends[k + 5];
        const t = Math.max(0, Math.min(1, (dx * ex + dy * ey + dz * ez) / (ex * ex + ey * ey + ez * ez + 1e-9)));
        if (Math.hypot(dx - ex * t, dy - ey * t, dz - ez * t) < reach + ends[k + 6]) { for (let q = 0; q < 7; q++) near[m + q] = ends[k + q]; m += 7; }
      }
      const cost = (o: number[]) => {
        M.compose(ear.position, Q.setFromEuler(E.set(x + o[0], y + o[1], z + o[2])), ONE).premultiply(base);
        const w = M.elements; let sum = 0;
        for (const p of skins[i]) {
          const x = w[0] * p.x + w[4] * p.y + w[8] * p.z + w[12], y = w[1] * p.x + w[5] * p.y + w[9] * p.z + w[13], z = w[2] * p.x + w[6] * p.y + w[10] * p.z + w[14];
          for (let k = 0; k < m; k += 7) {
            const ex = near[k + 3], ey = near[k + 4], ez = near[k + 5], r = near[k + 6]; let dx = x - near[k], dy = y - near[k + 1], dz = z - near[k + 2];
            const t = Math.max(0, Math.min(1, (dx * ex + dy * ey + dz * ez) / (ex * ex + ey * ey + ez * ez + 1e-9)));
            dx -= ex * t; dy -= ey * t; dz -= ez * t; const d = dx * dx + dy * dy + dz * dz;
            if (d < r * r) sum += r - Math.sqrt(d);
          }
        }
        return sum;
      };
      const strain = (o: number[]) => 0.004 * (Math.abs(o[0]) + Math.abs(o[1]) + Math.abs(o[2]));
      if (cost([0, 0, 0]) <= 0) { last[i] = [0, 0, 0]; return; }
      let off = [0, 0, 0], least = Infinity;
      // small moves first; only when those leave it caught does it try folding right forward, back, up or down
      for (const from of [last[i], ...STARTS]) {
        let o = from, best = cost(o) + strain(o);
        for (const step of [0.4, 0.2, 0.1, 0.05]) for (let round = 0; round < 4; round++) {
          let next = o;
          for (let a = 0; a < 3; a++) for (const d of [step, -step]) {
            const q = o.slice(); q[a] += d; if (Math.abs(q[a]) > 1.4) continue;
            const c = cost(q) + strain(q); if (c < best - 1e-6) { best = c; next = q; }
          }
          if (next === o) break; o = next;
        }
        if (best < least) { least = best; off = o; }
        if (least < 0.008) break;
      }
      last[i] = off; ear.rotation.set(x + off[0], y + off[1], z + off[2]);
    });
  };
}
