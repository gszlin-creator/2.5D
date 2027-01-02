import type { GearId } from '../sim/data';
import type { Bones } from './goblin-bones';
import { type Joint, mat } from './rig';

/* What his gear gains as it is improved, so that how far he has come can be seen on him. Every piece hangs from a slot or a
   bone, is worked out once and shown or hidden, and is big and plain: he is sixty pixels tall, and a detail is one of them.
   Red, gold and his own green stay his colours. Steel and fur are there to set them off. */

type V = [number, number, number];
const gold = mat('d8a040', 4), deep = mat('9a6a24', 4), steel = mat('8c98a4', 4), dark = mat('4a5260', 4), rag = mat('c8b890', 3), red = mat('8e2a26', 3), ruby = mat('d8402c', 4), fur = mat('ece2c8', 1), glow = mat('ffb048', 5), white = mat('ffe2a0', 5);

/** A band round a limb that hangs down -y: from, to, and how thick at each. */
const band = (j: Joint, a: number, b: number, r: number, s: number, m = gold, sides = 9) => j.bar([0, a, 0], [0, b, 0], r, s, m, 1, sides);
const ring = (j: Joint, at: V, r: number, thick: number, m = gold, n = 10, flat = 1) => { for (let i = 0; i < n; i++) { const p = (i / n) * 6.2832, q = ((i + 1) / n) * 6.2832; j.bar([at[0] + Math.cos(p) * r, at[1], at[2] + Math.sin(p) * r * flat], [at[0] + Math.cos(q) * r, at[1], at[2] + Math.sin(q) * r * flat], thick, thick, m, 1, 5); } };

/** Each slot's looks in the order they are earned. A look adds to the ones before, or takes the place of the one it names. */
type Look = { on(b: Bones, j: (of: Joint, at?: V, turn?: V) => Joint): void; instead?: true };
export const TRIM: Record<GearId, [Look, Look, Look]> = {
  // Grip: his forearms, and first the one that holds the blade
  blade: [
    { on(b, j) { const w = j(b.R.fore); band(w, -0.1, -0.225, 0.092, 0.07, rag); for (const y of [-0.13, -0.17, -0.21]) band(w, y, y - 0.014, 0.094 - (0.1 + y) * -0.18, 0.09 - (0.1 + y) * -0.18, deep); } },
    { instead: true, on(b, j) { for (const a of [b.L, b.R]) { const w = j(a.fore); band(w, -0.09, -0.225, 0.1, 0.078, dark); band(w, -0.08, -0.105, 0.107, 0.107); band(w, -0.205, -0.23, 0.086, 0.086); for (let i = 0; i < 5; i++) { const q = i * 1.2566; w.ball([Math.cos(q) * 0.092, -0.155, Math.sin(q) * 0.092], 0.017, gold); } } } },
    { instead: true, on(b, j) {
      for (const a of [b.L, b.R]) {
        const w = j(a.fore); band(w, -0.06, -0.225, 0.118, 0.08, gold); band(w, -0.05, -0.075, 0.125, 0.125, deep); band(w, -0.13, -0.155, 0.106, 0.1, red); band(w, -0.205, -0.23, 0.09, 0.09, deep);
        // three fins off the back of each, out of the way of everything
        for (const [y, l] of [[-0.075, 0.085], [-0.125, 0.07], [-0.175, 0.05]]) w.bar([0.085 * a.s, y, -0.05], [(0.09 + l) * a.s, y + 0.055, -0.07 - l * 0.5], 0.03, 0.004, gold, 1, 5);
        const h = j(a.hand); h.box([0, -0.04, -0.034], [0.11, 0.08, 0.022], gold).ball([0, -0.04, -0.047], [0.026, 0.026, 0.014], ruby);
      }
    } },
  ],
  // Coat: shoulders first, then a chest, then the rest of a king
  coat: [
    { on(b, j) { for (const s of [b.slots.shoulderL, b.slots.shoulderR]) { const x = s === b.slots.shoulderL ? 1 : -1, e = j(s, [0.06 * x, 0.03, 0], [0, 0, -0.35 * x]); e.ball([0, 0, 0], [0.115, 0.04, 0.115], gold); for (let i = 0; i < 9; i++) { const q = -1.7 + i * 0.425, p: V = [Math.cos(q) * 0.1 * x, -0.01, Math.sin(q) * 0.1]; e.bar(p, [p[0] * 1.16, -0.085, p[2] * 1.16], 0.02, 0.016, i % 2 ? gold : deep, 1, 5); } } } },
    { on(b, j) {
      // somebody's breastplate, let in at the sides, and one shoulder of the same suit
      const c = j(b.chest); c.ball([0, 0.085, 0.1], [0.15, 0.1, 0.085], steel).bar([0, 0.17, 0.15], [0, 0.01, 0.17], 0.014, 0.014, gold); for (const x of [-1, 1]) c.limb([[0.13 * x, 0.12, 0.12], [0.135 * x, 0.05, 0.12], [0, 0.0, 0.15]], [0.015, 0.015, 0.015], gold);
      const s = j(b.slots.shoulderR, [-0.06, 0.03, 0], [0, 0, 0.4]); for (const [y, r, m] of [[0.03, 0.125, steel], [-0.02, 0.145, dark], [-0.07, 0.155, steel]] as const) s.ball([-0.02, y, 0], [r, 0.05, r], m); s.bar([-0.02, 0.055, 0], [-0.05, 0.15, -0.02], 0.045, 0.004, gold, 1, 6);
    } },
    { on(b, j) {
      // fur round the neck, wide enough to be seen past his jaw
      const c = j(b.chest); for (let i = 0; i < 13; i++) { const q = i * 0.4833, x = Math.sin(q), z = Math.cos(q); if (z > 0.75) continue; c.ball([x * 0.225, 0.17 - 0.03 * z, z * 0.165 - 0.01], [0.075, 0.06 + (i % 3) * 0.008, 0.072], fur); }
      // and a crown, a size too large, which turns out to fit round the hat
      const h = j(b.slots.crown, [0, 0.02, -0.01], [-0.16, 0, 0.12]); h.scale.setScalar(1.42); ring(h, [0, 0, 0], 0.125, 0.02, gold, 12); ring(h, [0, 0.026, 0], 0.127, 0.016, deep, 12);
      for (let i = 0; i < 6; i++) { const q = i * 1.0472 + 0.52, p: V = [Math.cos(q) * 0.128, 0.03, Math.sin(q) * 0.128]; h.bar(p, [p[0] * 1.12, i === 4 ? 0.075 : 0.125, p[2] * 1.12], 0.036, 0.008, gold, 1, 5); if (i !== 4) h.ball([p[0] * 1.12, 0.13, p[2] * 1.12], 0.019, i % 2 ? ruby : gold); }
    } },
  ],
  // Throwing Arm: what the sack has swallowed since
  sack: [
    { on(b, j) {
      const s = j(b.swing); s.bar([-0.05, 0.12, -0.46], [-0.09, 0.42, -0.6], 0.024, 0.02, gold, 1, 6).ball([-0.092, 0.43, -0.605], [0.05, 0.018, 0.05], gold).bar([-0.093, 0.43, -0.607], [-0.1, 0.52, -0.64], 0.022, 0.018, rag, 1, 6);
      s.bar([0.16, 0.1, -0.52], [0.24, 0.35, -0.7], 0.05, 0.05, rag, 1, 7).bar([0.18, 0.18, -0.58], [0.19, 0.2, -0.592], 0.056, 0.056, red, 1, 7);
    } },
    { on(b, j) {
      // two swords that were not for sale, and a chain to keep it all in
      const s = j(b.swing); for (const [x, z, X, Z] of [[-0.2, -0.5, -0.38, -0.74], [0.04, -0.56, 0.06, -0.86]]) { const y = 0.42, m: V = [x + (X - x) * 0.6, 0.12 + (y - 0.12) * 0.6, z + (Z - z) * 0.6]; s.bar([x, 0.06, z], m, 0.03, 0.03, steel, 1, 4).bar([m[0] - 0.075, m[1] + 0.01, m[2]], [m[0] + 0.075, m[1] + 0.01, m[2]], 0.02, 0.02, gold, 1, 5).bar(m, [X, y, Z], 0.02, 0.02, red, 1, 6).ball([X, y + 0.01, Z - 0.01], 0.034, gold); }
      const at = (i: number): V => { const q = i * 0.2856; return [Math.cos(q) * 0.375, -0.12 + 0.07 * Math.sin(q + 0.6), -0.345 + Math.sin(q) * 0.33]; }; for (let i = 0; i < 22; i++) s.bar(at(i), at(i + 1), i % 2 ? 0.034 : 0.022, i % 2 ? 0.034 : 0.022, i % 2 ? gold : deep, 1, 5);
    } },
    { on(b, j) {
      // it no longer shuts: a heap of gold on top, and a cup that belonged to a cathedral
      const s = j(b.swing); s.ball([0, 0.2, -0.47], [0.27, 0.12, 0.2], deep); for (let i = 0; i < 26; i++) { const q = i * 2.4, r = Math.sqrt(i / 26); s.ball([Math.cos(q) * r * 0.27, 0.32 - r * r * 0.12, -0.47 + Math.sin(q) * r * 0.2], [0.045, 0.014, 0.045], i % 3 ? gold : deep, [Math.sin(q) * 0.7, 0, Math.cos(q) * 0.7]); }
      s.bar([0.13, 0.28, -0.5], [0.15, 0.36, -0.52], 0.05, 0.018, gold, 1, 8).bar([0.15, 0.36, -0.52], [0.175, 0.48, -0.55], 0.03, 0.085, gold, 1, 9).ball([0.157, 0.42, -0.468], 0.024, ruby); s.ball([-0.13, 0.32, -0.42], 0.045, ruby).ball([0.02, 0.35, -0.38], 0.034, ruby);
    } },
  ],
  // Lantern: brighter, then two, then one from a church
  lantern: [
    { on(b, j) { const l = j(b.lamp); l.bar([0, -0.055, 0], [0, -0.1, 0], 0.03, 0.074, gold, 1, 8).bar([0, -0.1, 0], [0, -0.205, 0], 0.06, 0.06, glow, 1, 8).bar([0, -0.2, 0], [0, -0.235, 0], 0.08, 0.07, gold, 1, 8); for (let i = 0; i < 4; i++) { const q = i * 1.5708 + 0.785; l.bar([Math.cos(q) * 0.066, -0.095, Math.sin(q) * 0.066], [Math.cos(q) * 0.066, -0.205, Math.sin(q) * 0.066], 0.008, 0.008, deep, 1, 4); } } },
    { on(b, j) { const l = j(b.lamp); l.bar([0, -0.235, 0], [0, -0.275, 0], 0.012, 0.012, deep, 1, 4).bar([0, -0.27, 0], [0, -0.3, 0], 0.02, 0.06, gold, 1, 7).bar([0, -0.3, 0], [0, -0.375, 0], 0.045, 0.045, glow, 1, 7).bar([0, -0.37, 0], [0, -0.4, 0], 0.058, 0.02, gold, 1, 7); } },
    { instead: true, on(b, j) {
      const l = j(b.lamp); l.bar([0, -0.02, 0], [0, -0.1, 0], 0.02, 0.104, gold, 1, 6).bar([0, -0.1, 0], [0, -0.27, 0], 0.09, 0.078, white, 1, 6).bar([0, -0.27, 0], [0, -0.32, 0], 0.11, 0.05, gold, 1, 6).bar([0, -0.32, 0], [0, -0.41, 0], 0.035, 0.004, gold, 1, 6);
      for (let i = 0; i < 6; i++) { const q = i * 1.0472; l.bar([Math.cos(q) * 0.094, -0.1, Math.sin(q) * 0.094], [Math.cos(q) * 0.084, -0.27, Math.sin(q) * 0.084], 0.012, 0.012, i % 2 ? red : deep, 1, 4).bar([Math.cos(q) * 0.094, -0.095, Math.sin(q) * 0.094], [Math.cos(q) * 0.122, -0.05, Math.sin(q) * 0.122], 0.018, 0.003, gold, 1, 4); }
    } },
  ],
};
/** Every look he could have, hung on him and hidden. `wear` shows those he has earned: how many for each slot. only: for a picture, make just the ones that show. */
export function trim(b: Bones, only?: Partial<Record<GearId, number>>) {
  const shows = (id: GearId, n: number, got: Partial<Record<GearId, number>>) => { const has = got[id] ?? 0; return has > n && !TRIM[id].some((l, m) => m > n && m < has && l.instead); };
  const all = (Object.keys(TRIM) as GearId[]).flatMap((id) => TRIM[id].map((look, n) => { const on: Joint[] = []; if (!only || shows(id, n, only)) look.on(b, (of, at = [0, 0, 0], turn = [0, 0, 0]) => { const j = of.joint(at, turn); j.visible = false; on.push(j); return j; }); return { id, n, on }; }));
  return { all, wear(got: Partial<Record<GearId, number>>) { for (const a of all) for (const j of a.on) j.visible = shows(a.id, a.n, got); } };
}
