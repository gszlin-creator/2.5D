import type { ItemId } from '../src/sim/hoard';
import * as THREE from 'three';
import { expect, test } from 'vitest';
import { goblin } from '../src/render/goblin';
import { type Bones, skeleton } from '../src/render/goblin-bones';
import { poser } from '../src/render/goblin-moves';
import type { Joint } from '../src/render/rig';
import { WEAPON_IDS } from '../src/sim/data';
import type { ArmId } from '../src/render/arms';

/* Nothing on him may pass through anything else on him. Each part stands in as a rod with a thickness, a little thinner than the skin. */
type V = [number, number, number];
const ANIMS = ['idle', 'walk', 'scuttle', 'startle', 'stand', 'ready', 'cut', 'cutUp', 'jab', 'kick', 'charge', 'butt', 'lob', 'lobJar', 'lobTrap', 'fling', 'hurl', 'pump', 'tantrum', 'guard', 'cast', 'haul', 'hone', 'fish', 'hook', 'dig', 'hammer', 'stir', 'forage', 'pluck', 'hunt', 'loose', 'mend', 'hurt', 'down', 'dust', 'bow', 'peer', 'taper', 'chime', 'hug', 'ogle'];
const BARE = ['haul', 'dust', 'bow', 'fish', 'hook', 'dig', 'hammer', 'stir', 'forage', 'pluck', 'hunt', 'loose', 'mend'];
function rods(b: Bones = skeleton()) {
  const list: [string, THREE.Object3D, V, V, number][] = [
    ['trunk', b.waist, [0, -0.05, 0], [0, 0.2, 0], 0.1], ['head', b.head, [0, 0.17, 0], [0, 0.21, 0.06], 0.17],
    // the front of his face, down to the tip of nose and chin, with room for a longer one
    ['headFace', b.head, [0, 0.09, 0.08], [0, 0.08, 0.15], 0.1], ['headNose', b.head, [0, 0.13, 0.22], [0, 0.07, 0.32], 0.03], ['headChin', b.jaw, [0, -0.03, 0.12], [0, -0.07, 0.165], 0.042],
    ['sack', b.swing, [0, -0.16, -0.36], [0, -0.06, -0.36], 0.32], ['neckOfSack', b.swing, [0.305, 0.13, -0.01], [0.365, 0.02, 0.14], 0.05], ['blade', b.slots.gripR, [0, 0, 0.12], [0, -0.03, 0.42], 0.04],
    ['earL', b.earL, [0, 0.02, 0], [0.4, 0.1, 0], 0.045], ['earR', b.earR, [0, 0.02, 0], [-0.4, 0.1, 0], 0.045],
  ];
  for (const [n, a] of [['L', b.L], ['R', b.R]] as const) list.push(['up' + n, a.up, [0, -0.06, 0], [0, -0.24, 0], 0.05], ['fore' + n, a.fore, [0, 0, 0], [0, -0.24, 0], 0.042], ['hand' + n, a.hand, [0, -0.02, 0], [0, -0.09, 0.03], 0.045],
    ['thigh' + n, a.thigh, [0, -0.06, 0], [0, -0.25, 0], 0.068], ['shin' + n, a.shin, [0, 0, 0], [0, -0.255, 0], 0.042], ['foot' + n, a.foot, [0, -0.02, 0], [0, -0.04, 0.2], 0.04]);
  return { b, list };
}
const arm = /^(fore|hand)|blade/, leg = /^(thigh|shin|foot)/;
const meets = (a: string, c: string) => {
  const own = a.slice(-1) === c.slice(-1);
  if (arm.test(a) && leg.test(c)) return true;
  if (arm.test(a)) return /^(trunk|head|ear)/.test(c) || (/^sack|^neckOf/.test(c) && !a.endsWith('L'));
  if (leg.test(a)) return c === 'sack' || c === 'neckOfSack' || (leg.test(c) && !own);
  return (a === 'head' || a.startsWith('ear')) && /^sack|^neckOf|^up/.test(c);
};
export function worst(anim: string, look = 0) {
  const { b, list } = rods(), p = new THREE.Line3(), q = new THREE.Line3(), A = new THREE.Vector3(), B = new THREE.Vector3(), low = new Map<string, [number, number]>();
  const pose = poser(b);
  const gap = () => { let m = 9; for (let i = 0; i <= 10; i++) { p.at(i / 10, A); q.closestPointToPoint(A, true, B); m = Math.min(m, A.distanceTo(B)); } return m; };
  for (let f = 0; f < 48; f++) {
    pose({ t: f * 0.37, anim, k: f / 47, walk: (f / 48) * Math.PI * 2, windup: 0, stun: 0, attack: 0, look }); b.root.updateMatrixWorld(true);
    for (const x of list) for (const y of list) if (x !== y && meets(x[0], y[0]) && !(x[0] === 'blade' && BARE.includes(anim))) {
      p.start.set(...x[2]); p.end.set(...x[3]); p.applyMatrix4(x[1].matrixWorld); q.start.set(...y[2]); q.end.set(...y[3]); q.applyMatrix4(y[1].matrixWorld);
      const g = gap() - x[4] - y[4], k = x[0] + '/' + y[0]; if (g < (low.get(k)?.[0] ?? 9)) low.set(k, [g, f]);
    }
  }
  return [...low].filter(([n, [g]]) => g < (n === 'handL/headChin' && /fish|hook/.test(anim) ? -0.04 : 0)).sort((x, y) => x[1][0] - y[1][0]).map(([k, [g, f]]) => `${k} ${g.toFixed(3)} at ${f}`);
}
for (const a of ANIMS) test(`${a}: no part of him passes through another`, () => { expect(worst(a)).toEqual([]); if (!BARE.includes(a)) for (const look of [-0.7, 0.7]) expect(worst(a, look)).toEqual([]); });

/** Points all over the real shape of a tool, in the space of the joint that carries them. */
function shape(tool: Joint) {
  const out: [THREE.Object3D, THREE.Vector3[]][] = [];
  tool.traverse((o) => {
    const pts: THREE.Vector3[] = [];
    for (const g of (o as Joint).parts ?? []) {
      const p = g.attributes.position, n = g.index ? g.index.count : p.count, at = (i: number) => new THREE.Vector3().fromBufferAttribute(p, g.index ? g.index.getX(i) : i);
      for (let i = 0; i + 2 < n; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)], m = Math.min(12, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.04)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) pts.push(a.clone().multiplyScalar(1 - (u + v) / m).addScaledVector(b, u / m).addScaledVector(c, v / m)); }
    }
    if (o instanceof THREE.SkinnedMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) pts.push(new THREE.Vector3().fromBufferAttribute(p, i)); }
    if (pts.length) out.push([o, pts]);
  });
  return out;
}
/** How deep the tools in his hands go into him, and how far out of the picture they reach. */
export function held(anim: string, frames = 24, weapon?: ArmId, odd?: ItemId) {
  const m = goblin(weapon && { weapon }); if (odd) { m.wear({ packed: [odd] }); m.pose({ t: 0, anim, k: 0.2, walk: 0, windup: 0, stun: 0, attack: 0 }); }
  const { list } = rods(m.bones), body = list.filter(([n]) => /^(trunk|head|sack|neckOf|thigh|shin|ear)/.test(n)), low = new Map<string, [number, number]>(), p = new THREE.Vector3(), q = new THREE.Vector3(), l = new THREE.Line3();
  const tools = odd ? [[odd, m.kit.odd!.out!]] as [string, Joint][] : weapon ? [['blade', m.kit.blade.children.find((j) => j.visible)] as unknown as [string, Joint]] : Object.entries(m.kit).filter(([n, j]) => j instanceof THREE.Object3D && !['blade', 'lid', 'hung', 'lamp', 'thread', 'puff'].includes(n)) as [string, Joint][], shapes = new Map(tools.map(([n, j]) => [n, shape(j)]));
  const note = (k: string, g: number, f: number) => { if (g < (low.get(k)?.[0] ?? 0)) low.set(k, [g, f]); };
  for (let f = 0; f < frames; f++) {
    m.pose({ t: f * 0.37, anim, k: f / (frames - 1), walk: (f / frames) * Math.PI * 2, windup: 0, stun: 0, attack: 0 }); m.root.updateMatrixWorld(true);
    const lines = body.map(([, o, a, b]) => new THREE.Line3(new THREE.Vector3(...a), new THREE.Vector3(...b)).applyMatrix4(o.matrixWorld));
    for (const [n, j] of tools) if (j.visible && j.parent!.visible) for (const [o, pts] of shapes.get(n)!) for (const v of pts) {
      p.copy(v).applyMatrix4(o.matrixWorld); if (p.z > 1.65 && n !== 'rod' && n !== 'ladle') note(`${n} out of the picture`, 1.65 - p.z, f);
      for (let i = 0; i < body.length; i++) { l.copy(lines[i]); l.closestPointToPoint(p, true, q); note(`${n}/${body[i][0]}`, p.distanceTo(q) - body[i][4], f); }
    }
  }
  return [...low].filter(([, [g]]) => g < -0.012).sort((x, y) => x[1][0] - y[1][0]).map(([k, [g, f]]) => `${k} ${g.toFixed(3)} at ${f}`);
}
/** Fishing runs on two clocks, one for the catch and one for his dozing off, so every pairing of them has to be looked at. */
test('the rod never goes near his face, awake, nodding or pulling', () => {
  const m = goblin(), face = rods(m.bones).list.filter(([n]) => n.startsWith('head')), rod = shape(m.kit.rod), p = new THREE.Vector3(), q = new THREE.Vector3(), l = new THREE.Line3(); let near = 9, when = '';
  for (const anim of ['fish', 'hook']) for (let i = 0; i < 44; i++) for (const k of anim === 'fish' ? [0.4, 0.86, 0.95] : [i / 43]) {
    m.pose({ t: i * 0.25 - 9, anim, k, walk: 0, windup: 0, stun: 0, attack: 0 }); m.pose({ t: i * 0.25 + 0.01, anim, k, walk: 0, windup: 0, stun: 0, attack: 0 }); m.root.updateMatrixWorld(true);
    for (const [, o, a, b, r] of face) { l.start.set(...a); l.end.set(...b); l.applyMatrix4(o.matrixWorld); for (const [j, pts] of rod) for (const v of pts) { p.copy(v).applyMatrix4(j.matrixWorld); l.closestPointToPoint(p, true, q); const d = p.distanceTo(q) - r; if (d < near) { near = d; when = `${anim} at ${(i * 0.25).toFixed(2)}, ${k}`; } } }
  }
  expect(near, when).toBeGreaterThan(0.03);
});
test('nor does it cross his eyes as the player sees him on the quay', () => {
  const m = goblin(), rod = shape(m.kit.rod), p = new THREE.Vector3(), q = new THREE.Vector3(); let near = 9; m.root.parent ?? new THREE.Group().add(m.root); m.root.parent!.rotation.y = Math.PI / 2 - 0.62;
  for (let i = 0; i < 44; i++) for (const k of [0.4, 0.86, 0.95]) { m.pose({ t: i * 0.25, anim: 'fish', k, walk: 0, windup: 0, stun: 0, attack: 0 }); m.root.parent!.updateMatrixWorld(true); for (const e of m.bones.eyes) { e.at.getWorldPosition(q); for (const [j, pts] of rod) for (const v of pts) { p.copy(v).applyMatrix4(j.matrixWorld); near = Math.min(near, Math.hypot(p.x - q.x, p.y - q.y)); } } }
  expect(near).toBeGreaterThan(0.12);
});
for (const a of ANIMS) test(`${a}: nothing he holds passes through him`, () => expect(held(a)).toEqual([]));
for (const w of [...WEAPON_IDS, 'jotunn'] as const) test(`${w}: goes through nothing of his, whatever he does with it`, () => expect(ANIMS.filter((a) => !BARE.includes(a)).flatMap((a) => held(a, 14, w).map((x) => `${a} ${x}`))).toEqual([]), 60000);
for (const a of ['walk', 'scuttle']) test(`${a}: he runs with the blade ahead of his fist, not trailing behind it`, () => {
  const m = goblin(); for (let f = 0; f < 24; f++) { m.pose({ t: f * 0.04, anim: a, k: 0, walk: (f / 24) * Math.PI * 2, windup: 0, stun: 0, attack: 0 }); m.root.updateMatrixWorld(true); const way = new THREE.Vector3(0, 0, 1).transformDirection(m.kit.blade.matrixWorld); expect(way.z).toBeGreaterThan(0.4); expect(way.y).toBeGreaterThan(0.1); }
});

test('an oddity held up goes through nothing of his', () => { for (const [id, move] of [['orb', 'peer'], ['candle', 'taper'], ['bell', 'chime']] as const) expect(held(move, 24, undefined, id), id).toEqual([]); });
test('he keeps his widest grin for when he is up to something, and never wears it through a beating', () => {
  const m = goblin(), open = (anim: string, glee = 0) => { let any = false; for (let k = 0; k <= 1; k += 0.05) { m.pose({ t: k, anim, k, walk: 0, windup: 0, stun: 0, attack: 0, glee }); any ||= m.bones.grin.visible; expect(m.bones.mouth.visible).toBe(!m.bones.grin.visible); } return any; };
  for (const a of ['idle', 'stand', 'walk', 'fish', 'dig', 'hammer', 'guard']) expect(open(a), a).toBe(false);
  for (const a of ['cut', 'butt', 'lob', 'hurl', 'tantrum', 'hook']) expect(open(a), a).toBe(true);
  expect(open('idle', 1)).toBe(true); expect(open('hurt', 1)).toBe(false);
});

/** What his gear has earned him must keep clear of his head, ears and legs too. Only what sits on a part may touch it, and a brush is allowed: 0.045 is a pixel or two of him, and only the lamp and an ear come so near. */
export function trimmed(anim: string, rank: number, frames = 16) {
  const m = goblin({}), { list } = rods(m.bones), body = list.filter(([n]) => /^(head|ear|thigh|shin)/.test(n)), low = new Map<string, [number, number]>(), p = new THREE.Vector3(), q = new THREE.Vector3(), l = new THREE.Line3();
  m.wear({ blade: rank, sack: rank, coat: rank, lantern: rank }); const worn = m.extra!.all.flatMap((a) => a.on.map((j, i) => ({ id: a.id, n: a.n, i, j }))).filter(({ j }) => j.visible).map((x) => ({ ...x, pts: shape(x.j) }));
  for (let f = 0; f < frames; f++) {
    m.pose({ t: f * 0.37, anim, k: f / (frames - 1), walk: (f / frames) * Math.PI * 2, windup: 0, stun: 0, attack: 0 }); m.root.updateMatrixWorld(true);
    const lines = body.map(([, o, a, b]) => new THREE.Line3(new THREE.Vector3(...a), new THREE.Vector3(...b)).applyMatrix4(o.matrixWorld));
    for (const w of worn) for (const [o, pts] of w.pts) for (let v = 0; v < pts.length; v += 3) { p.copy(pts[v]).applyMatrix4(o.matrixWorld); for (let i = 0; i < body.length; i++) { const name = body[i][0]; if (w.id === 'coat' && w.n === 2 && name.startsWith('head')) continue; l.copy(lines[i]); l.closestPointToPoint(p, true, q); const g = p.distanceTo(q) - body[i][4], k = `${w.id} ${w.n + 1}.${w.i}/${name}`; if (g < (low.get(k)?.[0] ?? 0)) low.set(k, [g, f]); } }
  }
  return [...low].filter(([, [g]]) => g < -0.045).sort((x, y) => x[1][0] - y[1][0]).map(([k, [g, f]]) => `${k} ${g.toFixed(3)} at ${f}`);
}
for (const rank of [1, 2, 3]) test(`nothing he has earned passes through him, look ${rank}`, () => { const bad = ANIMS.flatMap((a) => trimmed(a, rank).map((x) => `${a}: ${x}`)); expect(bad).toEqual([]); }, 60000);
