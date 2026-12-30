import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { merchant } from '../src/render/merchant';
import { FOOT, Joint, PX } from '../src/render/rig';

/* His ears are long enough to cut through his own sack, shoulders and arms. Every solid he is made of is
   a simple convex lump, so "is this bit of ear inside that lump" is a check against its faces. */
type Lump = { joint: Joint; name: string; faces: number[][]; box: THREE.Box3 };
const ACTS = ['idle', 'walk', 'scuttle', 'startle', 'stand', 'ready', 'cut', 'cutUp', 'jab', 'kick', 'charge', 'butt', 'lob', 'lobJar', 'lobTrap', 'fling', 'hurl', 'pump', 'tantrum', 'guard', 'cast', 'haul', 'hone', 'fish', 'hook', 'dig', 'hammer', 'mend', 'hurt', 'down'];

export function clipping() {
  const m = merchant(), ears: Joint[] = [], lumps: Lump[] = [];
  m.root.traverse((o) => { if (o.name === 'ear') ears.push(o as Joint); });
  const head = ears[0].parent!;
  m.root.traverse((o) => {
    const j = o as Joint; if (!j.parts || j.name === 'ear' || j === head || j === head.parent || j.parent === head) return;
    j.parts.forEach((g, i) => {
      const a = g.attributes.position, c = new THREE.Vector3(), v = [0, 1, 2].map(() => new THREE.Vector3()), faces: number[][] = [];
      g.computeBoundingBox(); g.boundingBox!.getCenter(c);
      for (let k = 0; k < a.count; k += 3) {
        v.forEach((p, q) => p.fromBufferAttribute(a, k + q));
        const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])); if (n.length() < 1e-9) continue;
        n.normalize(); let d = n.dot(v[0]); if (n.dot(c) > d) { n.negate(); d = -d; } faces.push([n.x, n.y, n.z, d]);
      }
      lumps.push({ joint: j, name: `${j.name || j.parent?.name || '?'}#${i}`, faces, box: g.boundingBox! });
    });
  });
  const pts = ears.map((e) => { const a = e.parts[0].attributes.position, out: THREE.Vector3[] = [], seen = new Set<string>(); for (let i = 0; i < a.count; i++) { const p = new THREE.Vector3().fromBufferAttribute(a, i), key = p.toArray().map((x) => x.toFixed(3)).join(); if (Math.abs(p.x) > 0.13 && !seen.has(key)) { seen.add(key); out.push(p); } } return out; });
  const worst = new Map<string, { depth: number; at: string }>(); let wide = 0, low = 9, high = 0;
  const p = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (const anim of ACTS) for (let i = 0; i < 24; i++) {
    const k = i / 23;
    m.pose({ t: i * 0.61, anim, k, walk: i * 0.27, windup: 0, stun: 0, attack: 0 }); m.root.updateMatrixWorld(true);
    const live = lumps.filter((l) => { let o: THREE.Object3D | null = l.joint; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
    ears.forEach((e, side) => {
      const world = pts[side].map((q) => q.clone().applyMatrix4(e.matrixWorld));
      for (const q of world) { wide = Math.max(wide, Math.hypot(q.x, q.z)); const y = q.y; for (const z of [-1, 1]) { const s = y * Math.cos(0.34) - z * Math.hypot(q.x, q.z) * Math.sin(0.34); high = Math.max(high, s); low = Math.min(low, s); } }
      for (const l of live) {
        inv.copy(l.joint.matrixWorld).invert(); const scale = l.joint.matrixWorld.getMaxScaleOnAxis();
        for (const q of world) {
          p.copy(q).applyMatrix4(inv); if (!l.box.containsPoint(p)) continue;
          let d = 9; for (const f of l.faces) { d = Math.min(d, f[3] - (f[0] * p.x + f[1] * p.y + f[2] * p.z)); if (d <= 0) break; }
          d *= scale; if (d <= PX) continue; // under a pixel cannot be seen
          const key = `${anim} ${side ? 'R' : 'L'} ${l.name}`, was = worst.get(key); if (!was || was.depth < d) worst.set(key, { depth: d, at: k.toFixed(2) });
        }
      }
    });
  }
  return { worst, wide, high, low, w: m.w, h: m.h };
}

describe('his ears', () => {
  it('never cut into the rest of him', () => {
    const c = clipping();
    if (c.worst.size) { for (const [k, v] of [...c.worst].sort((a, b) => b[1].depth - a[1].depth)) console.log(k, v.depth.toFixed(3), v.at); console.log(c.wide, c.w / 2, c.high, c.h - FOOT, c.low); }
    expect([...c.worst].map(([k, v]) => `${k} ${v.depth.toFixed(3)}`)).toEqual([]);
  });
});
