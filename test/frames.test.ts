import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import * as L from '../src/render/frames/library';
import { Joint, type Model } from '../src/render/rig';
import { FOES } from '../src/sim/data';
import { BEASTS } from '../src/render/beasts';
import { GIANTS } from '../src/render/giants';
import { take } from '../tools/take';

const legged = { quadruped: L.quadruped, amphibian: L.amphibian, dragon: L.dragon, wyvern: L.wyvern, bird: L.bird, small: L.smallPerson, tall: L.tallPerson, big: L.bigPerson, fat: L.fatPerson, undead: L.undead, legged: L.legged };
const soft = { serpent: L.serpent, blob: L.blob };
const all = (root: Joint) => { const js: Joint[] = []; root.traverse((j) => { if (j instanceof Joint) js.push(j); }); return js; };

/** The name of a joint on its body. */
const tell = (b: object, j: Joint) => { for (const [k, v] of Object.entries(b)) { if (v === j) return k; if (Array.isArray(v)) for (const [i, x] of v.entries()) { if (x === j) return `${k}[${i}]`; if (x && typeof x === 'object') for (const [q, y] of Object.entries(x)) if (y === j) return `${k}[${i}].${q}`; } } return '?'; };

describe('bodies', () => {
  for (const [name, make] of Object.entries(legged)) it(`${name}: a foot that has come down stays where it was put`, () => {
    const b = make(new Joint()), was = b.feet.all.map(() => new THREE.Vector3()), down = b.feet.all.map(() => 0), v = new THREE.Vector3(); let worst = 0, when = '';
    for (let i = 0; i <= 60 * 8.9; i++) {
      const p = take(i / 60, b.plan.ways.heft); b.pose(p); b.root.updateMatrixWorld(true);
      b.feet.all.forEach((f, n) => { v.copy(f.leg.foot).applyMatrix4(f.leg.end.matrixWorld); v.z += p.go!; const on = f.k >= 1 && !f.air && f.at.y < 0.02; if (on && down[n] > 2 && was[n].distanceTo(v) > worst) { worst = was[n].distanceTo(v); when = `foot ${n} at ${p.t.toFixed(2)}`; } was[n].copy(v); down[n] = on ? down[n] + 1 : 0; });
    }
    expect(worst, when).toBeLessThan(0.05);
  });
  for (const [name, make] of Object.entries({ ...legged, ...soft })) it(`${name}: nothing jumps, breaks or stands still`, () => {
    const b = make(new Joint()), js = all(b.root), q = js.map(() => new THREE.Quaternion()), at = js.map(() => new THREE.Vector3()); let worst = 0, when = '', moved = 0;
    for (let i = 0; i <= 60 * 10; i++) { const p = take(i / 60, b.plan.ways.heft); b.pose(p); js.forEach((j, n) => { const a = 2 * Math.acos(Math.min(1, Math.abs(q[n].dot(j.quaternion)))); expect(Number.isFinite(j.position.lengthSq() + a)).toBe(true); if (i && a > worst) { worst = a; when = `${tell(b, j)} at ${p.t.toFixed(2)}`; } if (p.t > 1.6 && p.t < 2.4) moved = Math.max(moved, a, at[n].distanceTo(j.position)); q[n].copy(j.quaternion); at[n].copy(j.position); }); }
    expect(worst, when).toBeLessThan(0.62); expect(moved).toBeGreaterThan(0.0005);
  });
});

describe('foes', () => {
  const foes = { ...BEASTS, ...Object.fromEntries(Object.entries(GIANTS).map(([k, g]) => [k, g.make])) };
  it('every foe has a body', () => expect(Object.keys(foes)).toHaveLength(Object.keys(FOES).length));
  for (const [name, make] of Object.entries(foes)) it(`${name}: nothing jumps, breaks or stands still`, () => {
    const m = make!(), js = all(m.root), q = js.map(() => new THREE.Quaternion()), at = js.map(() => new THREE.Vector3()); let worst = 0, when = '', moved = 0; expect(m.heft).toBeGreaterThan(0);
    for (let i = 0; i <= 60 * 10; i++) { const p = take(i / 60, m.heft); m.pose(p); js.forEach((j, n) => { const a = 2 * Math.acos(Math.min(1, Math.abs(q[n].dot(j.quaternion)))); expect(Number.isFinite(j.position.lengthSq() + a)).toBe(true); if (i && a > worst) { worst = a; when = `joint ${n} at ${j.home.toArray().map((x) => x.toFixed(2))}, ${p.t.toFixed(2)} s`; } if (p.t > 1.6 && p.t < 2.4) moved = Math.max(moved, a, at[n].distanceTo(j.position)); q[n].copy(j.quaternion); at[n].copy(j.position); }); }
    expect(worst, when).toBeLessThan(0.7); expect(moved).toBeGreaterThan(0.0005);
  });
  /** Where every joint is, frame by frame, on a screen whose frames are never quite even. */
  const film = (m: Model, a: number, b: number) => { const js = all(m.root), out: THREE.Vector3[][] = []; for (let i = 0, t = 0; t < b; i++) { t += (i % 3 ? 1 : 1.06) / 60; m.pose(take(t, m.heft)); m.root.updateMatrixWorld(true); if (t >= a) out.push(js.map((j) => new THREE.Vector3().setFromMatrixPosition(j.matrixWorld))); } return out; };
  // the drops of water on Holy Water's back run down and begin again at the top, and so do the pips Dragon Fruit spits
  const runs = (name: string, f: THREE.Vector3[][], n: number) => ['phial', 'dragonfruit'].includes(name) && f.some((p, i) => i > 0 && p[n].distanceTo(f[i - 1][n]) > 0.6);
  for (const [name, make] of Object.entries(foes)) it(`${name}: no part hops from one place to another in a single frame`, () => {
    const m = make!(), f = film(m, 0.5, 8.4), size = m.h; let worst = 0, when = '';
    f[0].forEach((_, n) => { if (runs(name, f, n)) return; for (let i = 2; i < f.length - 1; i++) { const d = f[i][n].distanceTo(f[i - 1][n]), near = Math.max(f[i - 1][n].distanceTo(f[i - 2][n]), f[i + 1][n].distanceTo(f[i][n])), hop = (d - 2.5 * near) / size; if (hop > worst) { worst = hop; when = `joint ${n}, ${(0.5 + i / 60).toFixed(2)} s`; } } });
    expect(worst, when).toBeLessThan(0.055);
  });
  for (const [name, make] of Object.entries(foes)) it(`${name}: what is drawn back is held, not waved about`, () => {
    const m = make!(), f = film(m, 5.45, 5.8), size = m.h; let worst = 0, when = '';
    f[0].forEach((_, n) => { if (runs(name, f, n)) return; let far = 0; for (let i = 1; i < f.length; i++) far += f[i][n].distanceTo(f[i - 1][n]); if (far / size > worst) { worst = far / size; when = `joint ${n}`; } });
    expect(worst, when).toBeLessThan(0.6);
  });
});
