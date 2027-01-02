import * as THREE from 'three';
import { Clay, type Stuff, stuff } from './clay';
import { type Bones, skeleton } from './goblin-bones';
import { laid } from './larder';
import { hide as PAINT } from './hide';
import { bake, Joint, type Mat, mat } from './rig';

/* His clothes. Hat and coat come together, as one set, and the one he has on is the one he fights, works and shops in. Each is made the
   first time he puts it on: cut to a second set of his own bones, standing straight, then moved over to the ones he is using.
   He is sixty pixels tall, so a set is one colour, one hat and one joke. */

export type SetId = 'merchant' | 'watchman' | 'nothing' | 'knight' | 'cook' | 'smoke';
type V = [number, number, number];
interface Cut { /** What the part that bends with him is called, to fetch it by. */ skin?: string; on(b: Bones): void }

const brass = mat('d8a040', 4), dull = mat('a87c34', 4), iron = mat('8c949c', 4), dark = mat('3c424c', 4), rust = mat('8e4a2a', 4), bone = mat('dcd2b4', 3), strap = mat('54402e', 1), wood = mat('6a4a30', 9);
/** A round of something on his head, from one height to another. */
const round = (h: Joint, y0: number, y1: number, r0: number, r1: number, m: Mat, x = 0, sides = 12) => h.bar([0, y0, 0], [x, y1, 0], r0, r1, m, 1, sides);
const crown = (b: Bones, turn: V = [-0.16, 0, 0.12], at: V = [0, 0, -0.01]) => b.slots.crown.joint(at, turn);

/** Anything with a body and sleeves, closed all round. elbow: the sleeves stop there. */
function jacket(b: Bones, m: Stuff, k = 0.02, elbow = false, cuff = m) {
  const c = new Clay(b.root, 0.022, 0.006);
  c.body(b.hips, m, [[0, -0.06, 0, 0.185, 0.155], [0, 0.03, 0, 0.176, 0.142]], { k: 0.04 }).body(b.waist, m, [[0, -0.05, 0, 0.16, 0.124], [0, 0.05, 0.002, 0.165, 0.128], [0, 0.13, 0, 0.19, 0.142]], { k: 0.04 }).body(b.chest, m, [[0, -0.05, 0, 0.19, 0.142], [0, 0.05, -0.004, 0.25, 0.166], [0, 0.13, -0.01, 0.24, 0.148], [0, 0.19, -0.01, 0.13, 0.11]], { k: 0.04 });
  for (const a of [b.L, b.R]) {
    c.lump(a.collar, m, [0.216 * a.s, 0, 0], [0.112, 0.112, 0.112], { k }).run(a.up, m, [[0, 0, 0, 0.1], [0, -0.12, 0.004, 0.092], [0, -0.22, 0.004, 0.088]], { k });
    if (elbow) c.run(a.up, cuff, [[0, -0.2, 0.004, 0.094], [0, -0.225, 0.004, 0.094]], { k: 0.01 }); else c.run(a.fore, m, [[0, 0, 0, 0.08], [0, -0.1, 0.004, 0.09]], { k });
  }
  return c;
}
/** Cut open down the front. */
const open = (b: Bones, c: Clay, m: Stuff) => c.run(b.chest, m, [[0, 0.2, 0.17, 0.05], [0, 0.02, 0.2, 0.06]], { cut: true, k: 0.02 }).run(b.waist, m, [[0, 0.14, 0.17, 0.058], [0, -0.06, 0.17, 0.062]], { cut: true, k: 0.02 }).run(b.hips, m, [[0, 0.06, 0.18, 0.066], [0, -0.08, 0.19, 0.08]], { cut: true, k: 0.02 });
/** Tails, at these bearings round his hips, and how long. */
const tails = (b: Bones, at: number[], l: number, m: (i: number) => Mat) => at.forEach((q, i) => { const j = b.hips.joint([Math.sin(q) * 0.14, 0, Math.cos(q) * 0.108], [0, q, 0]); b.flaps.push(j); j.plate([[-0.1, 0.03], [0.1, 0.03], [0.12, -0.3 * l], [0.03, -0.35 * l], [-0.05, -0.31 * l], [-0.12, -0.33 * l]], 0.018, m(i), [0, 0, 0.05], [-0.1, 0, 0]); });
const lapels = (b: Bones, m: Mat) => { for (const x of [-1, 1]) b.chest.limb([[0.05 * x, 0.2, 0.09], [0.1 * x, 0.13, 0.15], [0.07 * x, 0.02, 0.17]], [0.03, 0.04, 0.018], m); };
/** Knotted under his chin, clear of his jaw. */
function kerchief(b: Bones, c: string) { const m = mat(c), n = b.chest; for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283, r = (i + 1) / 14 * 6.283; n.bar([Math.sin(q) * 0.15, 0.19 - 0.05 * Math.cos(q), Math.cos(q) * 0.13 + 0.03], [Math.sin(r) * 0.15, 0.19 - 0.05 * Math.cos(r), Math.cos(r) * 0.13 + 0.03], 0.055, 0.055, m, 1, 8); } n.ball([-0.09, 0.13, 0.18], [0.05, 0.05, 0.05], m); }

export const SETS: Record<SetId, Cut> = {
  /** What he sets out in: a gentleman's tailcoat, dyed merchant red and trimmed with brass he polished himself, worn open over the rag, and a dead undertaker's hat. Red and gold are his alone, so the eye finds him in any fight. */
  merchant: { skin: 'red', on(b) {
    const wool = stuff('6c2424', 'hide', { amp: 0.2 }); open(b, jacket(b, wool), wool).build(PAINT, 'red'); lapels(b, mat('c08c38')); for (const x of [-1, 1]) b.waist.ball([-0.1 * x, 0.06, 0.13], [0.024, 0.024, 0.014], brass);
    tails(b, [-2.5, -1.75, 1.75, 2.5, 3.14], 0.72, (i) => mat(i % 3 ? '6c2424' : '521c20')); kerchief(b, 'c08a30');
    const h = crown(b, [-0.16, 0, 0.12], [0, 0, 0]), felt = mat('2c2a34'), band = mat('8a2c24');
    h.bar([0, -0.05, -0.01], [0, -0.025, -0.01], 0.235, 0.23, felt, 0.95, 14).bar([0, -0.03, -0.01], [0, 0.03, -0.01], 0.158, 0.156, band, 1, 14).bar([0, 0.02, -0.01], [0.02, 0.26, -0.03], 0.152, 0.176, felt, 1, 14).bar([0.02, 0.26, -0.03], [0.022, 0.275, -0.03], 0.176, 0.15, felt, 1, 14);
  } },
  /** A night watchman's, cut down with a knife. The badge is real. The name on it is not his. */
  watchman: { skin: 'coat', on(b) {
    const wool = stuff('3a64a8', 'hide', { amp: 0.25 }), cuff = stuff('c0a45c', 'hide', { amp: 0.3 }); jacket(b, wool, 0.02, true, cuff).build(PAINT, 'coat');
    for (const x of [-1, 1]) { for (const y of [0.13, 0.05]) b.chest.ball([0.07 * x, y, y > 0.1 ? 0.145 : 0.168], [0.026, 0.026, 0.018], brass); b.waist.ball([0.06 * x, 0.05, 0.135], [0.026, 0.026, 0.018], brass); const e = b.chest.joint([0.235 * x, 0.235, 0], [0, 0, -0.3 * x]); e.box([0, 0, 0], [0.15, 0.022, 0.12], brass); }
    b.waist.bar([0, -0.04, 0], [0, 0.005, 0], 0.172, 0.17, strap, 0.79, 12).box([0, -0.018, 0.14], [0.075, 0.06, 0.02], brass); tails(b, [-2.5, -1.75, -0.9, 0.9, 1.75, 2.5, 3.14], 0.62, (i) => mat(i % 2 ? '3a64a8' : '2c4c84'));
    const h = crown(b), blue = mat('34589a'), cream = mat('d8c898'); round(h, -0.05, -0.02, 0.215, 0.205, blue).bar([0, -0.03, 0.1], [0, -0.045, 0.235], 0.13, 0.1, dark, 0.2, 9); round(h, -0.02, 0.04, 0.186, 0.184, cream); round(h, 0.04, 0.13, 0.182, 0.15, blue); round(h, 0.13, 0.19, 0.15, 0.06, blue); h.ball([0, 0.2, 0], 0.03, brass).ball([0, 0.075, 0.17], [0.055, 0.062, 0.022], brass);
  } },
  /** It is what it says. */
  nothing: { on(b) {
    const leaf = mat('5c9434', 3), rib = mat('3c6a28', 3), j = b.hips.joint([0, 0.01, 0.125]); b.flaps.push(j);
    j.plate([[0, 0.045], [0.05, 0.02], [0.13, 0.03], [0.1, -0.05], [0.14, -0.12], [0.07, -0.14], [0, -0.25], [-0.07, -0.14], [-0.14, -0.12], [-0.1, -0.05], [-0.13, 0.03], [-0.05, 0.02]], 0.016, leaf, [0, 0, 0.05], [-0.1, 0, 0]).bar([0, 0.05, 0.06], [0, -0.2, 0.08], 0.012, 0.005, rib, 1, 5);
  } },
  /** A bucket, a coat with the nails left in, and half of somebody's breastplate. It is the thought that counts. */
  knight: { skin: 'coat-nails', on(b) {
    const hide = stuff('4e4a4c', 'hide', { amp: 0.4 }); jacket(b, hide, 0.02, true, stuff('6e3c28', 'hide')).build(PAINT, 'coat-nails');
    b.chest.ball([0, 0.075, 0.1], [0.17, 0.125, 0.1], iron).bar([0, 0.17, 0.165], [0, -0.03, 0.18], 0.014, 0.014, dark).ball([0.08, 0.05, 0.185], [0.045, 0.04, 0.02], dark); for (const x of [-1, 1]) for (const y of [0.13, 0.02]) b.chest.ball([0.125 * x, y, 0.145], 0.018, rust);
    for (let i = 0; i < 16; i++) { const q = 0.9 + (i % 8) * 0.64, y = i < 8 ? 0.09 : -0.02, s = Math.sin(q), c = Math.cos(q); b.waist.bar([s * 0.15, y, c * 0.115], [s * 0.27, y + 0.035, c * 0.22], 0.021, 0.004, bone, 1, 5); }
    for (const a of [b.slots.shoulderL, b.slots.shoulderR]) { const x = a === b.slots.shoulderL ? 1 : -1, e = a.joint([0.05 * x, 0.02, 0], [0, 0, -0.35 * x]); e.ball([0, 0, 0], [0.13, 0.065, 0.125], x > 0 ? iron : rust); for (let i = 0; i < 5; i++) { const q = -1.3 + i * 0.65; e.bar([Math.cos(q) * 0.07 * x, 0.03, Math.sin(q) * 0.08], [Math.cos(q) * 0.13 * x, 0.17, Math.sin(q) * 0.14], 0.022, 0.004, bone, 1, 5); } }
    tails(b, [-2.5, -1.75, 1.75, 2.5, 3.14], 0.6, (i) => mat(i % 2 ? '4e4a4c' : '38343a'));
    const h = crown(b, [-0.2, 0, 0.14]); round(h, -0.07, 0.23, 0.215, 0.155, iron, 0.01); round(h, -0.08, -0.04, 0.226, 0.222, rust); round(h, 0.09, 0.125, 0.19, 0.184, rust); for (const x of [-1, 1]) h.ball([0.075 * x, 0.045, 0.176], [0.042, 0.026, 0.03], mat('0c0a10')); h.limb([[-0.21, 0.0, 0], [-0.24, 0.12, -0.04], [-0.12, 0.31, -0.04], [0.06, 0.34, -0.03], [0.2, 0.17, 0]], [0.012, 0.012, 0.012, 0.012, 0.012], dark);
  } },
  /** An apron that has seen a great deal, and a hat that was white once. */
  cook: { skin: 'cook', on(b) {
    const linen = stuff('b8b0a0', 'hide', { amp: 0.25 }); jacket(b, linen, 0.02, true).build(PAINT, 'cook');
    const white = mat('ece4d0', 3), grey = mat('bcb4a4', 3), sauce = mat('9c3424', 3), gravy = mat('6c4624', 3);
    b.chest.plate([[-0.1, 0.12], [0.1, 0.12], [0.13, -0.12], [-0.13, -0.12]], 0.02, white, [0, 0.02, 0.172], [-0.06, 0, 0]).ball([0.045, 0.03, 0.188], [0.04, 0.034, 0.008], sauce); b.waist.plate([[-0.14, 0.12], [0.14, 0.12], [0.15, -0.06], [-0.15, -0.06]], 0.02, white, [0, 0, 0.14]).bar([0, -0.035, 0], [0, 0.0, 0], 0.172, 0.17, grey, 0.86, 12);
    const j = b.hips.joint([0, 0.02, 0.13]); b.flaps.push(j); j.plate([[-0.15, 0.04], [0.15, 0.04], [0.19, -0.33], [0.06, -0.37], [-0.05, -0.34], [-0.18, -0.36]], 0.018, white, [0, 0, 0.055], [-0.1, 0, 0]).ball([-0.07, -0.12, 0.085], [0.05, 0.045, 0.008], gravy).ball([0.08, -0.24, 0.098], [0.045, 0.055, 0.008], sauce).ball([0.03, -0.19, 0.092], [0.022, 0.022, 0.008], sauce);
    // the spoon he tastes things with, and he tastes everything
    b.slots.beltR.bar([0.02, -0.12, 0.05], [-0.02, 0.1, 0.06], 0.014, 0.014, wood, 1, 6).ball([-0.03, 0.14, 0.06], [0.04, 0.05, 0.022], wood);
    for (const x of [-1, 1]) b.chest.limb([[0.11 * x, 0.14, 0.16], [0.14 * x, 0.2, 0.05], [0.06 * x, 0.19, -0.11]], [0.018, 0.018, 0.018], white);
    const h = crown(b, [-0.16, 0, 0.14]); round(h, -0.05, 0.1, 0.178, 0.172, white); round(h, -0.05, -0.02, 0.184, 0.183, grey); for (let i = 0; i < 7; i++) { const q = i * 0.8976; h.ball([Math.cos(q) * 0.12 + 0.02, 0.17 + (i % 2) * 0.02, Math.sin(q) * 0.12 - 0.01], [0.1, 0.095, 0.1], i % 2 ? white : grey); } h.ball([0.05, 0.24, -0.02], [0.14, 0.09, 0.13], white);
  } },
  /** A robe somebody was expelled in. The goggles are for the smoke, and the smoke is his own fault. */
  smoke: { skin: 'robe', on(b) {
    const silk = stuff('5a3880', 'hide', { amp: 0.25 }); jacket(b, silk).build(PAINT, 'robe'); const trim = mat('3a9a8c'), deep = mat('40265e');
    tails(b, [-0.62, 0.62, -1.25, 1.25, -1.9, 1.9, -2.55, 2.55, 3.14], 0.86, (i) => (i % 4 < 2 ? mat('5a3880') : deep)); b.waist.bar([0, -0.045, 0], [0, 0.005, 0], 0.172, 0.17, trim, 0.79, 12); lapels(b, trim);
    for (const a of [b.L, b.R]) a.fore.bar([0, -0.075, 0.004], [0, -0.115, 0.004], 0.098, 0.112, trim, 1, 10);
    // what he keeps across his chest, in case of customers
    b.chest.limb([[0.17, 0.17, 0.09], [0.07, 0.1, 0.178], [-0.05, 0.01, 0.184], [-0.15, -0.07, 0.13]], [0.02, 0.02, 0.02, 0.02], strap); for (const [x, y, z, m] of [[0.085, 0.1, 0.19, GREEN], [-0.005, 0.03, 0.202, PINK], [-0.1, -0.035, 0.18, BLUE]] as const) b.chest.bar([x, y - 0.045, z], [x, y + 0.03, z], 0.034, 0.03, m, 1, 7).bar([x, y + 0.03, z], [x, y + 0.055, z], 0.02, 0.022, wood, 1, 6);
    const h = crown(b, [-0.1, 0, 0]); for (const x of [-0.085, 0.085]) h.bar([x, -0.01, 0.1], [x, 0.015, 0.2], 0.082, 0.078, brass, 1, 12).bar([x, 0.014, 0.19], [x, 0.018, 0.212], 0.056, 0.056, BLUE, 1, 12); h.bar([-0.02, 0.01, 0.17], [0.02, 0.01, 0.17], 0.022, 0.022, dull); for (const x of [-1, 1]) h.limb([[0.15 * x, 0, 0.13], [0.19 * x, -0.03, 0.0], [0.13 * x, -0.04, -0.15], [0, -0.04, -0.2]], [0.022, 0.024, 0.024, 0.024], strap);
  } },
};
const GREEN = mat('3cb83c', 5), PINK = mat('b02868', 5), BLUE = mat('1c98b0', 5);

const jointsOf = (root: Joint) => { const all: Joint[] = []; root.traverse((j) => { if (j instanceof Joint) all.push(j); }); return all; };
/** The skins to have by him before he can put this on: see `here` and `laid` in larder.ts. */
export const cloth = (set?: SetId | null) => (set && SETS[set].skin ? [SETS[set].skin!] : []);

/** Somewhere for this goblin to keep his clothes. Ask for it while he is nothing but bones. What comes back puts a set on him and takes the last one off; paint: what he is painted with, if he has been baked already. */
export function closet(him: Bones) {
  const bones = jointsOf(him.root), made = new Map<SetId, { on: Joint[]; flaps: Joint[] }>(); let now: SetId | null = null, own: Joint[] | null = null;
  const make = (set: SetId, paint?: THREE.Material) => {
    laid(cloth(set)); const b = skeleton(), twin = jointsOf(b.root), known = new Set<THREE.Object3D>(twin), on: Joint[] = []; SETS[set].on(b); b.root.userData.clay = undefined;
    if (paint) { b.root.userData.ink = him.root.userData.ink; bake(b.root, paint); b.root.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.ink) o.castShadow = o.receiveShadow = true; }); }
    twin.forEach((j, i) => {
      const more = j.children.filter((c) => !known.has(c)); if (!more.length && !j.parts.length) return;
      const held = new Joint(); held.parts = j.parts; if (more.length) held.add(...more); bones[i].add(held); on.push(held);
      held.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.bind(new THREE.Skeleton(o.skeleton.bones.map((x) => bones[twin.indexOf(x as unknown as Joint)]) as unknown as THREE.Bone[], o.skeleton.boneInverses), o.bindMatrix); });
    });
    return { on, flaps: b.flaps };
  };
  return (set: SetId | null, paint?: THREE.Material) => {
    own ??= [...him.flaps]; if (set === now) return; if (now) for (const j of made.get(now)!.on) j.visible = false; now = set;
    let it = set && made.get(set); if (set && !it) made.set(set, it = make(set, paint)); if (it) for (const j of it.on) j.visible = true;
    him.flaps.splice(0, Infinity, ...own, ...(it ? it.flaps : []));
  };
}
