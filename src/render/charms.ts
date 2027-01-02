import * as THREE from 'three';
import type { ItemId } from '../sim/hoard';
import type { Bones, V } from './goblin-bones';
import { bake, Joint, mat } from './rig';

/* The oddities he has packed, tied to the outside of his sack where anyone can see them, and the few he takes in his hand
   when their skill goes off. Each is drawn about its own middle, standing up, and is made the first time it is packed.
   Big and plain: on him each is a dozen pixels across. */

const iron = mat('8a8e92', 4), dark = mat('34363c', 4), rust = mat('a0522c', 4), wood = mat('6a4a30', 9), wax = mat('efe2c0', 3), wool = mat('b0402e', 3), brass = mat('d8a040', 4), deep = mat('9a6a24', 4), bone = mat('efe6cc', 3), twine = mat('dcc48c', 3), wrap = mat('8e7038', 3), sky = mat('4a8ac8', 4), pale = mat('a8dcf0', 4), pit = mat('0c0a10', 3), fire = mat('ffb048', 5);
const can = (j: Joint, y: number, Y: number, r: number, R: number, m: typeof iron, n = 12) => j.bar([0, y, 0], [0, Y, 0], r, R, m, 1, n);
const hoop = (j: Joint, r: number, thick: number, m: typeof iron, tilt: number, spin: number) => { const p: V[] = []; for (let k = 0; k <= 12; k++) { const q = (k / 12) * 6.2832, x = Math.cos(q) * r, y = Math.sin(q) * r; p.push([x * Math.cos(spin) + y * Math.sin(tilt) * Math.sin(spin), y * Math.cos(tilt), -x * Math.sin(spin) + y * Math.sin(tilt) * Math.cos(spin)]); } j.limb(p, p.map(() => thick), m); };

type Charm = { /** From its middle up to where it is tied. */ up: number; draw(j: Joint): void; /** Taken in his left hand for this move, drawn that much larger and that far above his palm. */ use?: { move: string; till: number; size: number; at: V; /** Held by the crown, mouth up, the way a bell is rung in the street. */ over?: true; lit?(j: Joint): void } };
const CHARMS: Partial<Record<ItemId, Charm>> = {
  tin: { up: 0.13, draw(j) { can(j, -0.15, 0.1, 0.13, 0.13, iron); can(j, -0.1, 0.04, 0.136, 0.136, wool); for (let i = 0; i < 6; i++) { const q = i * 1.05, x = Math.sin(q), z = Math.cos(q); j.bar([x * 0.06, 0.05, z * 0.06], [x * 0.12, 0.2 + (i % 2) * 0.04, z * 0.12], 0.014, 0.014, dark).ball([x * 0.12, 0.21 + (i % 2) * 0.04, z * 0.12], [0.032, 0.016, 0.032], iron); } } },
  string: { up: 0.14, draw(j) { j.ball([0, 0, 0], 0.145, twine); for (const [a, b] of [[0.3, 0.2], [1.2, 0.9], [-0.6, 1.7], [0.9, 2.5]]) hoop(j, 0.147, 0.016, wrap, a, b); j.limb([[-0.08, -0.11, 0.06], [-0.14, -0.2, 0.08], [-0.08, -0.29, 0.05], [-0.12, -0.35, 0.05]], [0.018, 0.018, 0.018, 0.014], twine); } },
  tooth: { up: 0.17, draw(j) { j.ball([0, 0.08, 0], [0.12, 0.1, 0.095], bone); for (const x of [-1, 1]) j.limb([[0.06 * x, 0.04, 0], [0.075 * x, -0.08, 0], [0.045 * x, -0.2, 0]], [0.06, 0.045, 0.014], bone); can(j, 0.15, 0.2, 0.04, 0.03, deep, 7); } },
  ladle: { up: 0.24, draw(j) { j.bar([0, 0.24, 0], [0, -0.1, 0], 0.022, 0.026, iron).ball([0, -0.17, 0.02], [0.13, 0.1, 0.13], iron).ball([0, -0.12, 0.03], [0.1, 0.055, 0.1], dark); } },
  skulls: { up: 0.16, draw(j) { for (const [x, y, z, s] of [[-0.085, 0.03, 0.02, 1], [0.1, -0.01, 0, 0.95], [0, -0.15, 0.05, 1.05]]) { j.ball([x, y, z], [0.09 * s, 0.085 * s, 0.09 * s], bone).box([x, y - 0.075 * s, z + 0.03], [0.085 * s, 0.05, 0.08], bone); for (const e of [-1, 1]) for (const f of [-1, 1]) j.ball([x + 0.034 * e, y, z + 0.078 * s * f], [0.024, 0.03, 0.02], pit); } } },
  anchor: { up: 0.26, draw(j) { j.bar([0, 0.24, 0], [0, -0.22, 0], 0.03, 0.036, rust, 1, 6).bar([-0.13, 0.15, 0], [0.13, 0.15, 0], 0.026, 0.026, wood, 1, 6); for (const x of [-1, 1]) j.limb([[0, -0.22, 0], [0.12 * x, -0.17, 0], [0.19 * x, -0.06, 0]], [0.036, 0.034, 0.024], rust).bar([0.13 * x, -0.09, 0], [0.21 * x, 0.0, 0], 0.05, 0.008, iron, 1, 5); hoop(j.joint([0, 0.27, 0]), 0.05, 0.014, iron, 0, 0); } },
  orb: { up: 0.16, draw(j) { j.ball([0, 0.02, 0], 0.13, sky).ball([-0.045, 0.075, 0.07], [0.04, 0.035, 0.035], pale).ball([-0.045, 0.075, -0.07], [0.04, 0.035, 0.035], pale); can(j, -0.17, -0.11, 0.1, 0.07, brass, 9); hoop(j, 0.134, 0.016, brass, 1.571, 0); for (let i = 0; i < 3; i++) { const q = i * 2.094 + 0.5, x = Math.sin(q), z = Math.cos(q); j.limb([[x * 0.07, -0.12, z * 0.07], [x * 0.138, 0, z * 0.138], [x * 0.07, 0.13, z * 0.07]], [0.016, 0.016, 0.012], brass); } },
    use: { move: 'peer', till: 0.9, size: 1.25, at: [0, 0.14, 0], lit(j) { j.ball([0, 0.02, 0], 0.085, mat('a8f0ff', 5)).ball([0, 0.02, 0.11], [0.05, 0.07, 0.035], mat('ffe890', 5)).ball([0, 0.02, 0.14], [0.018, 0.055, 0.012], pit); } } },
  candle: { up: 0.17, draw(j) { can(j, -0.14, 0.12, 0.066, 0.056, wax, 9); j.limb([[0.05, 0.1, 0.03], [0.066, 0.02, 0.035], [0.064, -0.05, 0.03]], [0.02, 0.022, 0.018], wax).bar([0, 0.12, 0], [0, 0.17, 0], 0.01, 0.01, pit, 1, 4); can(j, -0.175, -0.135, 0.12, 0.13, brass, 10); },
    use: { move: 'taper', till: 0.42, size: 1.35, at: [0, 0.14, 0], lit(j) { j.ball([0, 0.23, 0], [0.045, 0.085, 0.045], fire).ball([0, 0.215, 0], [0.024, 0.045, 0.024], mat('fff0b0', 5)); } } },
  bell: { up: 0.17, draw(j) { can(j, -0.15, -0.09, 0.165, 0.135, brass); can(j, -0.09, 0.05, 0.135, 0.1, brass); can(j, 0.05, 0.11, 0.1, 0.045, brass); can(j, -0.1, -0.075, 0.142, 0.138, deep); j.ball([0, -0.17, 0], 0.042, dark); hoop(j.joint([0, 0.14, 0]), 0.04, 0.014, deep, 0, 0); for (const z of [-1, 1]) j.limb([[0.02, -0.15, 0.158 * z], [0.05, -0.08, 0.134 * z], [0.01, -0.02, 0.122 * z]], [0.015, 0.013, 0.008], pit); },
    use: { move: 'chime', till: 0.92, size: 1.3, at: [0, 0.24, 0], over: true, lit(j) { j.bar([0, 0.11, 0], [0, 0.27, 0], 0.03, 0.036, wood, 1, 7); } } },
};
/** Where the two are tied, on the sack's own joint: the side that shows in a fight, and the back. Clear of the lantern, the patches and what the sack has swallowed. */
const TIED: [V, number][] = [[[-0.385, 0.04, -0.4], -1.25], [[-0.13, 0.04, -0.68], 2.9]];

type Packed = readonly (ItemId | null | undefined)[];
export function charms(b: Bones) {
  const ties = TIED.map(([at, turn]) => { const j = b.swing.joint(at); return { j, hook: j.joint([0, 0, 0]), turn }; });
  const made = new Map<string, Joint>(), held = new Map<ItemId, { on: Joint; move: string; till: number }>(); let now: Packed = [];
  const ready = (on: Joint, paint?: THREE.Material) => { if (!paint) return; on.userData.ink = b.root.userData.ink; bake(on, paint); on.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.ink) o.castShadow = o.receiveShadow = true; }); };
  return {
    /** Ties these to his sack and takes off any others. paint: what he is painted with, once he has been. */
    pack(ids: Packed, paint?: THREE.Material) {
      now = ids; for (const j of made.values()) j.visible = false;
      ids.slice(0, ties.length).forEach((id, n) => {
        const c = id && CHARMS[id]; if (!id || !c) return; let j = made.get(id + n);
        if (!j) { const all = new Joint(), body = all.joint([0, -c.up - 0.05, 0]); c.draw(body); all.bar([0, 0.04, 0.0], [0, -0.07, 0], 0.016, 0.016, twine, 1, 5); ready(all, paint); all.rotation.y = ties[n].turn; ties[n].hook.add(all); made.set(id + n, j = all); }
        j.visible = true;
        if (c.use && !held.has(id)) { const u = c.use, on = new Joint(), body = on.joint(u.at); body.scale.setScalar(u.size); if (u.over) body.rotation.x = Math.PI; c.draw(body); u.lit?.(body); ready(on, paint); on.position.set(0, -0.1, 0.05); on.visible = false; b.L.hand.add(on); held.set(id, { on, move: u.move, till: u.till }); }
      });
    },
    /** What he is doing: an oddity in use is in his hand and off his sack. */
    show(anim: string, k: number) { for (const [id, h] of held) { const out = anim === h.move; h.on.visible = out && k > (h.move === 'chime' ? 0.12 : 0.06) && k < h.till; now.forEach((x, n) => { if (x === id) made.get(id + n)!.visible = !out; }); } },
    /** They knock about a little behind the sack. */
    dangle(t: number, walk: number, moving: boolean) { ties.forEach(({ hook }, n) => { const a = moving ? 0.17 : 0.05, q = moving ? walk * 2 - 1.2 - n : t * 1.6 + n * 2; hook.rotation.set(0.28 + a * Math.sin(q), 0, a * Math.cos(q * 0.5)); }); },
    /** The one in his hand, if there is one. */
    get out() { for (const h of held.values()) if (h.on.visible) return h.on; return null; },
  };
}
export type Charms = ReturnType<typeof charms>;
