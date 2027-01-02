import * as THREE from 'three';
import { expect, test } from 'vitest';
import { goblin } from '../src/render/goblin';
import { looksOf, newGame } from '../src/sim/engine';
import { KEPT } from '../src/render/clay';
import { bake, Joint } from '../src/render/rig';
import { ARMS } from '../src/render/arms';
import { BAGS } from '../src/render/goblin-gear';
import { SETS, type SetId } from '../src/render/wardrobe';
import { ITEMS } from '../src/sim/hoard';
import { GIFTS } from '../src/render/gifts';
import { CUES } from '../src/sound/cues';

const still = { t: 0, anim: 'idle', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 };

test('his feet are on the floor when he works or fights', () => {
  const m = goblin('bare'), skins: THREE.SkinnedMesh[] = [], v = new THREE.Vector3(); m.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh && o.parent === m.root) skins.push(o); });
  expect(skins.length).toBe(1);
  const skin = skins[0], n = skin.geometry.attributes.position.count, low: number[] = [];
  m.pose({ ...still, anim: 'stand' }); m.root.updateMatrixWorld(true);
  for (let i = 0; i < n; i += 3) if (skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld).y < 0.2) low.push(i);
  let t = 0;
  for (const anim of ['stand', 'dig', 'hammer', 'cut', 'cutUp', 'jab', 'kick', 'guard', 'cast', 'mend', 'hone', 'haul', 'dust', 'bow', 'peer', 'taper', 'chime', 'hug', 'ogle']) for (let f = 0; f < 12; f++) {
    m.pose({ ...still, t: (t += 1), anim, k: f / 11 }); m.root.updateMatrixWorld(true);
    let y = 9; for (const i of low) y = Math.min(y, skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld).y);
    expect(Math.abs(y), `${anim} at ${(f / 11).toFixed(2)}`).toBeLessThan(0.07);
  }
});

test('any weapon, bag and set of clothes can take the place of any other', () => {
  const bare = goblin('bare').bones;
  for (const weapon of Object.keys(ARMS)) for (const bag of Object.keys(BAGS)) for (const set of Object.keys(SETS)) {
    const m = goblin({ weapon, bag, set } as Parameters<typeof goblin>[0]);
    for (const anim of ['idle', 'walk', 'cut', 'haul', 'dig']) { m.pose({ ...still, anim, k: 0.5, walk: 2 }); m.root.updateMatrixWorld(true); m.root.traverse((o) => { for (const x of o.matrixWorld.elements) if (!Number.isFinite(x)) throw new Error(`${anim} breaks in ${weapon}, ${bag}, ${set}`); }); }
    // nothing he puts on may move the bones, or the moves would have to be made again
    expect(m.bones.L.up.position.distanceTo(bare.L.up.position)).toBe(0); expect(Object.keys(m.bones.slots)).toEqual(Object.keys(bare.slots));
  }
}, 60000); // hundreds of outfits: the time depends on the machine, the checks do not

test('what he has earned shows, and only that', () => {
  const m = goblin(), shown = () => m.extra!.all.filter((a) => a.on.some((j) => j.visible)).map((a) => a.id + (a.n + 1)).sort(); expect(shown()).toEqual([]);
  m.wear({ coat: 2, lantern: 3, blade: 1 }); expect(shown()).toEqual(['blade1', 'coat1', 'coat2', 'lantern3']);
  m.wear({}); expect(shown()).toEqual([]);
  const s = newGame(); expect(Object.values(looksOf(s))).toEqual([0, 0, 0, 0]);
  let was = 0; for (let l = 1; l < 60; l++) { s.level = l; const n = looksOf(s).sack!; expect(n).toBeGreaterThanOrEqual(was); expect(n - was).toBeLessThan(2); was = n; } expect(was).toBe(3);
});

test('everything he can hold or wear is on him when he has it, and nothing else is', () => {
  const m = goblin(), marks = (): string[] => { const all: string[] = []; m.root.updateMatrixWorld(true); m.root.traverse((o) => { let on: THREE.Object3D | null = o; while (on && on.visible) on = on.parent; if (!on && (o instanceof THREE.Mesh || (o instanceof Joint && o.parts.length))) all.push(o.uuid); }); return all; };
  const seen = new Map<string, string>(), bare = (() => { m.hold!('fists'); m.wear({ set: null }); return marks().length; })();
  for (const k of Object.values(ITEMS)) if (k.place !== 'sack') {
    m.hold!('fists'); m.wear({ set: null }); expect(marks().length, `after ${k.name}`).toBe(bare); if (k.place === 'hand') m.hold!(k.id); else m.wear({ set: k.id as SetId });
    const now = marks(), key = now.join(); expect(now.length, k.name).toBeGreaterThan(bare); expect(seen.get(key), k.name).toBeUndefined(); seen.set(key, k.name);
  }
  // gold shoulders, fur and crown belong to the red coat
  const gold = () => m.extra!.all.some((a) => a.id === 'coat' && a.on.some((j) => j.visible)); m.wear({ coat: 3, sack: 3, set: 'merchant' }); expect(gold()).toBe(true); m.wear({ coat: 3, sack: 3, set: 'cook' }); expect(gold()).toBe(false); expect(m.extra!.all.some((a) => a.id === 'sack' && a.on[0].visible)).toBe(true);
});

test('clothes put on after he has been painted sit where they would have sat before', () => {
  const late = goblin({ set: null }), early = goblin({ set: 'watchman' }), paint = new THREE.MeshBasicMaterial(), at = (m: ReturnType<typeof goblin>) => { m.pose({ ...still, anim: 'cut', k: 0.5 }); m.root.updateMatrixWorld(true); const box = new THREE.Box3(), v = new THREE.Vector3(); m.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh && o.geometry === KEPT.get('coat')) for (let i = 0; i < o.geometry.attributes.position.count; i += 7) box.expandByPoint(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)); }); return box; };
  for (let i = 0; i < 9; i++) late.pose({ ...still, t: i, anim: 'walk', walk: i }); bake(late.root, paint); late.wear({ set: 'watchman' }, paint);
  const a = at(late), b = at(early); expect(b.isEmpty()).toBe(false); expect(a.min.distanceTo(b.min)).toBeLessThan(0.02); expect(a.max.distanceTo(b.max)).toBeLessThan(0.02);
});

test('the two oddities he has packed hang on his sack, and come off it while they are in his hand', () => {
  const m = goblin(), odd = m.kit.odd!, ids = Object.values(ITEMS).filter((k) => k.place === 'sack').map((k) => k.id), on = () => { const all: string[] = []; m.bones.swing.traverse((o) => { let x: THREE.Object3D | null = o; while (x && x.visible) x = x.parent; if (!x && o instanceof Joint && o.parts.length) all.push(o.uuid); }); return all; };
  m.wear({}); const none = on().length, seen = new Set<string>(); expect(ids.length).toBe(9);
  for (const id of ids) { m.wear({ packed: [id, null] }); const a = on(); expect(a.length, id).toBeGreaterThan(none); expect(seen.has(a.join()), id).toBe(false); seen.add(a.join()); m.wear({ packed: [null, id] }); expect(on().length, id).toBe(a.length); }
  // both at once, and nothing left behind
  m.wear({ packed: ['tin', 'bell'] }); const both = on().length; m.pose({ ...still, anim: 'chime', k: 0.5 }); expect(on().length).toBeLessThan(both); expect(odd.out).toBeTruthy(); m.pose({ ...still, t: 1 }); expect(on().length).toBe(both); expect(odd.out).toBeNull();
  m.wear({ packed: [null, null] }); expect(on().length).toBe(none);
});

test('every skill that has a picture of its own lands before it ends, and says so with sounds there are', () => {
  for (const [id, g] of Object.entries(GIFTS)) { expect(ITEMS[id as keyof typeof ITEMS].like, id).toBeTruthy(); expect(g.act.hit, id).toBeLessThanOrEqual(g.act.end); for (const [, a, b] of g.act.pose) expect(b, id).toBeGreaterThan(a); for (const c of [...g.beats.map((b) => b[1]), ...(g.lands ? [g.lands] : [])]) expect(CUES, id).toContain(c); for (const [at] of g.beats) expect(at, id).toBeLessThan(g.act.end); }
});
