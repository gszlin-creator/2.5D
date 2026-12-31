import * as THREE from 'three';
import { expect, test } from 'vitest';
import { goblin } from '../src/render/goblin';
import { looksOf, newGame } from '../src/sim/engine';
import { LOOKS } from '../src/sim/data';
import { ARMS } from '../src/render/arms';
import { BAGS, CLOTHES, HATS } from '../src/render/goblin-gear';

const still = { t: 0, anim: 'idle', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 };

test('his feet are on the floor when he works or fights', () => {
  const m = goblin('bare'), skins: THREE.SkinnedMesh[] = [], v = new THREE.Vector3(); m.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh && o.parent === m.root) skins.push(o); });
  expect(skins.length).toBe(1);
  const skin = skins[0], n = skin.geometry.attributes.position.count, low: number[] = [];
  m.pose({ ...still, anim: 'stand' }); m.root.updateMatrixWorld(true);
  for (let i = 0; i < n; i += 3) if (skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld).y < 0.2) low.push(i);
  let t = 0;
  for (const anim of ['stand', 'dig', 'hammer', 'cut', 'cutUp', 'jab', 'kick', 'guard', 'cast', 'mend', 'hone', 'haul', 'dust', 'bow']) for (let f = 0; f < 12; f++) {
    m.pose({ ...still, t: (t += 1), anim, k: f / 11 }); m.root.updateMatrixWorld(true);
    let y = 9; for (const i of low) y = Math.min(y, skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld).y);
    expect(Math.abs(y), `${anim} at ${(f / 11).toFixed(2)}`).toBeLessThan(0.07);
  }
});

test('any weapon, bag, clothes and hat can take the place of any other', () => {
  const bare = goblin('bare').bones;
  for (const weapon of Object.keys(ARMS)) for (const bag of Object.keys(BAGS)) for (const clothes of Object.keys(CLOTHES)) for (const hat of Object.keys(HATS)) {
    const m = goblin({ weapon, bag, clothes, hat } as Parameters<typeof goblin>[0]);
    for (const anim of ['idle', 'walk', 'cut', 'haul', 'dig']) { m.pose({ ...still, anim, k: 0.5, walk: 2 }); m.root.updateMatrixWorld(true); m.root.traverse((o) => { for (const x of o.matrixWorld.elements) if (!Number.isFinite(x)) throw new Error(`${anim} breaks in ${weapon}, ${bag}, ${clothes}, ${hat}`); }); }
    // nothing he puts on may move the bones, or the moves would have to be made again
    expect(m.bones.L.up.position.distanceTo(bare.L.up.position)).toBe(0); expect(Object.keys(m.bones.slots)).toEqual(Object.keys(bare.slots));
  }
}, 60000); // hundreds of outfits: the time depends on the machine, the checks do not

test('what he has earned shows, and only that', () => {
  const m = goblin(), shown = () => m.extra!.all.filter((a) => a.on.some((j) => j.visible)).map((a) => a.id + (a.n + 1)).sort(); expect(shown()).toEqual([]);
  m.wear({ coat: 2, lantern: 3, blade: 1 }); expect(shown()).toEqual(['blade1', 'coat1', 'coat2', 'lantern3']);
  m.wear({}); expect(shown()).toEqual([]);
  const s = newGame(); expect(Object.values(looksOf(s))).toEqual([0, 0, 0, 0]);
  for (const [n, r] of LOOKS.entries()) { s.gear.sack = r - 1; expect(looksOf(s).sack).toBe(n); s.gear.sack = r; expect(looksOf(s).sack).toBe(n + 1); }
  s.gear.sack = 500; expect(looksOf(s).sack).toBe(3);
});
