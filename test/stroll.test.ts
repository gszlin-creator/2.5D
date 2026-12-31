import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { goblin } from '../src/render/goblin';
import { SIZE } from '../src/render/goblin-bones';
import { gloomWay, ground, STOPS, type StopId } from '../src/stroll/gloomreach';
import { CROWD, WHO } from '../src/stroll/people';
import { Walker } from '../src/stroll/route';

const way = gloomWay();
describe('the way through Gloomreach', () => {
  it('has no jumps in it, and never climbs faster than he can', () => {
    let a = way.at(0); for (let s = 0.1; s < way.length; s += 0.1) { const b = way.at(s); expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.13); expect(Math.abs(b.y - a.y)).toBeLessThan(0.12); expect(Math.hypot(b.dx, b.dz)).toBeCloseTo(1, 3); a = b; }
  });
  it('passes the places in the order the menu lists them, close enough to stop at', () => {
    const at = (Object.keys(STOPS) as StopId[]).map((id) => way.near(STOPS[id].x, STOPS[id].z)); expect(at).toEqual([...at].sort((a, b) => a - b));
    for (const id of Object.keys(STOPS) as StopId[]) { const p = way.at(way.near(STOPS[id].x, STOPS[id].z)); expect(Math.hypot(p.x - STOPS[id].x, p.z - STOPS[id].z)).toBeLessThan(0.5); }
  });
  it('turns the camera no faster than an eye can follow', () => { let a = way.shot(0); for (let s = 0.5; s < way.length; s += 0.5) { const b = way.shot(s); expect(Math.abs(b.yaw - a.yaw)).toBeLessThan(0.24); a = b; } });
  it('gets him there and stops him, both ways', () => { const k = new Walker(way, 1); for (const to of [way.length, 3]) { k.send(to); let n = 0; while (k.going && n++ < 4000) k.step(1 / 30); expect(k.going).toBe(false); expect(k.s).toBeCloseTo(to, 1); } });
});
describe('the people', () => {
  it('leave him room to pass, wherever they pace to', () => { for (const c of CROWD) for (const x of [c.x, c.x + (c.pace ?? 0)]) { let near = 99; for (let s = 0; s < way.length; s += 0.1) { const p = way.at(s); near = Math.min(near, Math.hypot(p.x - x, p.z - c.z)); } expect(near, c.id).toBeGreaterThan(1.2); } });
  it('are near where the menu says they are', () => { for (const c of CROWD) if (c.stop) expect(Math.hypot(c.x - STOPS[c.stop].x, c.z - STOPS[c.stop].z), c.id).toBeLessThan(3.4); });
  it('all have something to say', () => { for (const w of Object.values(WHO)) { expect(w.asks.length).toBeGreaterThan(1); for (const l of [...w.hello, ...w.asks.flatMap((a) => a.say)]) expect(l.length).toBeLessThan(90); } });
});
describe('his feet on the stairs', () => {
  const m = goblin(), world = new THREE.Group().add(m.root), p = new THREE.Vector3(), low = (e: THREE.Object3D) => e.getWorldPosition(p).clone();
  const pose = (walk: number, floor?: (x: number, z: number) => number) => { m.pose({ t: walk / 5.8 / 2.3, anim: 'walk', k: 0, walk, windup: 0, stun: 0, attack: 0, ground: floor }); world.updateMatrixWorld(true); return [m.bones.L.foot, m.bones.R.foot].map(low); };
  it('stand on the tread that is under them', () => {
    const flat: number[] = [], stair: number[] = []; for (let i = 0; i < 48; i++) pose(i * 0.13).forEach((f) => flat.push(f.y)); const least = Math.min(...flat);
    for (let i = 0; i < 48; i++) { const s = 17 + i * 0.05, at = way.at(s), floor = (x: number, z: number) => (ground(at.x - x * SIZE, at.z - z * SIZE) - at.y) / SIZE; pose(i * 0.05 * 5.8, floor).forEach((f) => stair.push(f.y - (ground(at.x - f.x, at.z - f.z) - at.y))); }
    // never through a tread, and one foot or the other is always down on one
    expect(Math.min(...stair)).toBeGreaterThan(least - 0.21); let through = 0; stair.forEach((y) => { if (y < least - 0.05) through++; }); expect(through).toBeLessThan(stair.length * 0.12);
    for (let i = 0; i < 48; i++) expect(Math.min(stair[i * 2], stair[i * 2 + 1])).toBeLessThan(least + 0.12);
  });
});
