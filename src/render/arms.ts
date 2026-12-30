import type { WeaponId } from '../sim/data';
import type { Bar } from './dodge';
import { Joint, mat, type Model } from './rig';

/* The weapons he finds. Each is drawn once, gripped at the origin and running out along z with its edge down, then used
   twice: in his hand, and five times the size when it leaves the sack. It was larger in there. He does not discuss it. */

const wood = mat('4c3626', 3), pale = mat('7a5c3a', 9), iron = mat('5a5c5e', 4), rust = mat('8c8a86', 4), edge = mat('b4bcc0', 4), rag = mat('847a60', 3), strap = mat('54402e', 1), brass = mat('b08a48', 4);

type V = [number, number, number];
export const ARMS: Record<WeaponId, (on: Joint) => void> = {
  cleaver(on) {
    on.bar([0, 0, -0.09], [0, 0, 0.12], 0.02, 0.02, wood); on.plate([[0.1, 0.045], [0.1, -0.05], [0.22, -0.1], [0.29, -0.09], [0.33, -0.12], [0.37, -0.09], [0.41, -0.1], [0.44, -0.01], [0.4, 0.06]], 0.028, rust, [0, 0, 0], [0, -Math.PI / 2, 0]);
  },
  /** A gravedigger's: long blade, short step, clay still on it. */
  spade(on) {
    const clay = mat('6a4a34', 3);
    on.bar([0, 0, -0.14], [0, 0, 0.27], 0.018, 0.02, pale).bar([0, -0.05, -0.15], [0, 0.05, -0.15], 0.016, 0.016, wood).bar([0, 0, 0.22], [0, 0, 0.3], 0.028, 0.026, iron, 1, 8);
    on.plate([[0.28, 0.085], [0.28, -0.085], [0.44, -0.082], [0.5, -0.05], [0.53, 0.004], [0.5, 0.05], [0.44, 0.082]], 0.022, iron, [0, 0, 0], [0, -Math.PI / 2, 0]);
    on.plate([[0.45, 0.076], [0.44, -0.076], [0.495, -0.046], [0.522, 0.004], [0.495, 0.046]], 0.028, edge, [0, 0, 0], [0, -Math.PI / 2, 0]).ball([0.012, 0.03, 0.4], [0.012, 0.034, 0.045], clay).ball([0.012, -0.035, 0.35], [0.01, 0.026, 0.03], clay);
  },
  hook(on) {
    on.limb([[0, 0, -0.16], [0, 0.006, 0.12], [0, 0, 0.4]], [0.017, 0.019, 0.017], wood).bar([0, 0, 0.34], [0, 0, 0.42], 0.027, 0.025, iron, 1, 8);
    on.bar([0, 0, 0.42], [0, 0.008, 0.57], 0.02, 0.003, edge).limb([[0, -0.008, 0.42], [0, -0.075, 0.46], [0, -0.13, 0.42], [0, -0.135, 0.35], [0, -0.1, 0.31]], [0.02, 0.019, 0.017, 0.012, 0.003], iron);
    for (const z of [0.1, 0.13, 0.16]) on.bar([0, 0, z], [0, 0, z + 0.018], 0.027, 0.027, rag, 1, 8);
  },
  /** Knotted at the ankle, and heavier than it has any right to be. */
  sock(on) {
    const wool = mat('8e4636', 3), toe = mat('c8b890', 3);
    on.limb([[0, 0.01, -0.07], [0, 0, 0.06], [0, -0.012, 0.2], [0, -0.03, 0.3]], [0.03, 0.021, 0.028, 0.06], wool).ball([0, -0.045, 0.37], [0.086, 0.094, 0.1], wool).ball([0, -0.06, 0.435], [0.06, 0.068, 0.045], toe);
    for (const z of [0.1, 0.17, 0.24]) on.bar([0, -0.008, z], [0, -0.01, z + 0.022], 0.034, 0.036, toe, 1, 9);
    for (const [x, y, z] of [[0.074, -0.02, 0.36], [-0.07, -0.07, 0.38], [0.05, -0.11, 0.36], [0.02, 0.036, 0.39]]) on.ball([x, y, z], [0.024, 0.024, 0.024], brass);
  },
  club(on) {
    const nail = mat('9a9488', 4), dark = mat('5c4028', 9), leaf = mat('5c7a34', 1);
    on.limb([[0, 0, -0.1], [0, 0, 0.14], [0.01, -0.01, 0.34], [0, 0, 0.5]], [0.022, 0.028, 0.06, 0.07], dark).bar([0, 0, 0.2], [0, 0, 0.23], 0.05, 0.05, iron, 1, 8).limb([[0.01, 0.02, 0.27], [0.02, 0.1, 0.33]], [0.02, 0.008], dark).ball([0.02, 0.125, 0.35], [0.012, 0.035, 0.022], leaf);
    for (let i = 0; i < 7; i++) { const q = i * 2.4, z = 0.33 + (i % 3) * 0.065, x = Math.sin(q), y = Math.cos(q); on.bar([x * 0.05, y * 0.05, z], [x * 0.125, y * 0.125, z + 0.01], 0.014, 0.003, nail); }
  },
  pick(on) {
    on.bar([0, 0, -0.14], [0, 0, 0.44], 0.018, 0.022, pale).box([0, 0, 0.42], [0.06, 0.075, 0.07], iron).limb([[0, 0.24, 0.33], [0, 0.13, 0.4], [0, 0, 0.425], [0, -0.13, 0.4], [0, -0.24, 0.33]], [0.004, 0.024, 0.032, 0.024, 0.004], iron).bar([0, 0, 0.02], [0, 0, 0.1], 0.025, 0.025, strap, 1, 8);
    for (const y of [1, -1]) on.bar([0, 0.17 * y, 0.38], [0, 0.243 * y, 0.328], 0.019, 0.003, edge);
  },
  /** Held by the tail. It has been dead for some time and still looks annoyed. */
  fish(on) {
    const back = mat('5a7a4c', 4), belly = mat('c4c08c', 4), fin = mat('8a5a38', 4), black = mat('0a080a');
    on.limb([[0, 0, -0.02], [0, 0, 0.1], [0, 0, 0.24], [0, 0, 0.38], [0, 0.004, 0.47], [0, 0.01, 0.55]], [0.022, 0.034, 0.066, 0.068, 0.052, 0.026], back).limb([[0, -0.024, 0.14], [0, -0.034, 0.26], [0, -0.034, 0.4]], [0.024, 0.045, 0.042], belly);
    on.plate([[0.02, 0], [-0.1, 0.1], [-0.065, 0], [-0.1, -0.1]], 0.016, fin, [0, 0, 0], [0, -Math.PI / 2, 0]).plate([[0.13, 0.03], [0.1, 0.12], [0.21, 0.055]], 0.014, fin, [0, 0, 0], [0, -Math.PI / 2, 0]).plate([[0.3, -0.05], [0.24, -0.125], [0.36, -0.06]], 0.014, fin, [0, 0, 0], [0, -Math.PI / 2, 0]);
    for (const x of [1, -1]) on.ball([0.04 * x, 0.032, 0.455], 0.018, belly).ball([0.052 * x, 0.034, 0.46], 0.009, black);
    // the lower jaw hangs open
    on.limb([[0, -0.03, 0.45], [0, -0.05, 0.54]], [0.03, 0.012], belly);
  },
};

/** The rough shape of each, for his ears to keep clear of. */
const REACH: Record<WeaponId, [a: V, b: V, r: number][]> = {
  cleaver: [[[0, 0, 0.1], [0, -0.03, 0.42], 0.09]],
  spade: [[[0, 0, 0.05], [0, 0, 0.3], 0.03], [[0, 0, 0.34], [0, 0, 0.47], 0.09]],
  hook: [[[0, 0, 0.05], [0, 0, 0.56], 0.03], [[0, -0.1, 0.36], [0, -0.06, 0.44], 0.05]],
  sock: [[[0, 0, 0.05], [0, 0, 0.25], 0.04], [[0, -0.03, 0.32], [0, -0.05, 0.42], 0.09]],
  club: [[[0, 0, 0.05], [0, 0, 0.25], 0.04], [[0, 0, 0.32], [0, 0, 0.49], 0.12]],
  pick: [[[0, 0, 0.05], [0, 0, 0.42], 0.04], [[0, -0.22, 0.35], [0, 0, 0.42], 0.04], [[0, 0.22, 0.35], [0, 0, 0.42], 0.04]],
  fish: [[[0, 0, 0.05], [0, 0, 0.5], 0.08], [[0, 0.06, 0.12], [0, 0.06, 0.2], 0.05]],
};

/** Where the whetstone runs on each, from and to, in steps of 0.02 from the grip. He scales the pike with it, and buffs the pennies. */
export const WHET: Record<WeaponId, [from: number, to: number]> = { cleaver: [9, 18], spade: [17, 24], hook: [16, 23], sock: [15, 22], club: [9, 24], pick: [14, 20.2], fish: [17, 25] };

/** Every weapon hung from one grip, with only the one in use to be seen. They must all exist from the start: a model's shapes are welded once. */
export function rack(grip: Joint, size = 1) {
  const all = (Object.keys(ARMS) as WeaponId[]).map((id) => { const on = grip.joint([0, 0, 0]); on.scale.setScalar(size); ARMS[id](on); on.visible = id === 'cleaver'; return { id, on }; });
  return { all, hold(id: string) { for (const a of all) a.on.visible = a.id === id; }, bars: all.flatMap(({ id, on }) => REACH[id].map(([a, b, r]): Bar => [on, a, b, r])) };
}

/** The same thing coming out of the sack, business end down. k is how far it has toppled. */
export function heavyArm(id: WeaponId): Model {
  const root = new Joint([0, 0.05, 0]), size = id === 'fish' ? 5.4 : 5, on = root.joint([0, 0.55 * size, 0], [Math.PI / 2, 0, 0]); on.scale.setScalar(size); ARMS[id](on);
  return { root, w: 4.6, h: 4.2, pose({ k }) { root.rotation.set(0, 0.95, -k * 1.35); root.position.y = 0.05 + Math.abs(Math.sin(Math.min(1, k) * 1.6)) * 0.35; } };
}

/** A hole with the spoil heaped round it, for whatever is standing in it. */
export function pit(): Model {
  const root = new Joint(), soil = mat('4a3628', 3), wet = mat('33261e', 3), black = mat('0a080a'), stone = mat('6c6a64', 4);
  root.bar([0, 0, 0], [0, 0.03, 0], 0.62, 0.6, black, 1, 14);
  for (let i = 0; i < 13; i++) { const q = i * 0.483 + 0.2, s = 0.13 + ((i * 7) % 5) * 0.022, d = 0.68 + ((i * 3) % 4) * 0.035; root.ball([Math.cos(q) * d, 0.02, Math.sin(q) * d], [s * 1.35, s, s * 1.1], i % 3 ? soil : wet, [0, q, 0]); if (i % 4 === 1) root.ball([Math.cos(q) * d, s, Math.sin(q) * d], [0.05, 0.04, 0.05], stone); }
  return { root, w: 2.2, h: 1.4, pose() {} };
}
