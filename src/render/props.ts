import { Joint, mat, type Model } from './rig';

/* Things that come out of the sack and leave it at speed. */
export type Prop = 'bottle' | 'trap' | 'boot' | 'skull' | 'pan' | 'fish' | 'jar';
/** What he throws when nothing better is to hand. */
export const JUNK: Prop[] = ['boot', 'skull', 'pan', 'fish'];

const iron = mat('5c6068', 4), rust = mat('8a5a40', 4), bone = mat('c8b890', 2), black = mat('0a080a'), leather = mat('5c4430', 1), glass = mat('4c7a5c', 4), rag = mat('9a8c6c', 3), flame = mat('ffa838', 5), scale = mat('7c98a0', 4);

export function bottle(on: Joint) {
  on.bar([0, -0.15, 0], [0, 0.06, 0], 0.1, 0.1, glass, 1, 8).bar([0, 0.06, 0], [0, 0.13, 0], 0.1, 0.035, glass, 1, 8).bar([0, 0.13, 0], [0, 0.21, 0], 0.035, 0.035, glass, 1, 6);
  return on.limb([[0, 0.2, 0], [0.03, 0.27, 0]], [0.035, 0.03], rag).ball([0.03, 0.33, 0], [0.065, 0.1, 0.065], flame);
}
/** An iron pot of live coals with its lid tied on. */
export const jar = (on: Joint) => on.ball([0, 0, 0], [0.24, 0.22, 0.24], iron).bar([0, 0.16, 0], [0, 0.28, 0], 0.15, 0.19, rust, 1, 9).ball([0.12, 0.02, 0.17], [0.07, 0.1, 0.06], flame).ball([-0.13, -0.03, 0.17], [0.05, 0.09, 0.05], flame).ball([0, 0.34, 0], [0.13, 0.17, 0.13], flame).ball([0, 0.02, -0.2], [0.09, 0.1, 0.05], flame);
export const skull = (on: Joint) => on.ball([0, 0.04, 0], [0.16, 0.16, 0.18], bone).box([0, -0.12, 0.08], [0.17, 0.1, 0.14], bone).ball([0.065, 0.02, 0.155], 0.045, black).ball([-0.065, 0.02, 0.155], 0.045, black);
/** Two toothed jaws on a plate. Returns the jaws, so they can snap. */
export function trap(on: Joint) {
  on.bar([0, 0, 0], [0, 0.04, 0], 0.13, 0.13, rust, 1, 8).bar([-0.4, 0.02, 0], [0.4, 0.02, 0], 0.03, 0.03, iron);
  for (let i = 0; i < 4; i++) on.ball([0.46 + i * 0.07, 0.03, i % 2 ? 0.03 : -0.02], 0.04, iron);
  return [1, -1].map((s) => {
    const jaw = on.joint([0, 0.03, 0]);
    for (let i = 0; i < 8; i++) {
      const p = (k: number): [number, number, number] => { const q = (k / 8) * Math.PI; return [Math.cos(q) * 0.36, 0, Math.sin(q) * 0.36 * s]; }, a = p(i), b = p(i + 1), m = p(i + 0.5);
      jaw.bar(a, b, 0.034, 0.034, iron).bar(m, [m[0] * 0.95, 0.13, m[2] * 0.95], 0.032, 0.002, bone);
    }
    return { jaw, s };
  });
}

export function prop(id: Prop): Model {
  const root = new Joint([0, 0.35, 0]);
  if (id === 'trap') {
    const jaws = trap(root);
    // k is how far it has shut
    return { root, w: 1.5, h: 1.2, pose({ t, anim, k }) {
      const fly = anim === 'fly'; root.position.y = fly ? 0.35 : 0.02; root.rotation.set(fly ? 0.5 : 0, fly ? t * 16 : 0.5, 0);
      for (const { jaw, s } of jaws) jaw.bend(-s * (fly ? 0.15 : 0.15 + 1.05 * k), 0, 0);
    } };
  }
  switch (id) {
    case 'bottle': bottle(root); break;
    case 'jar': jar(root); break;
    case 'boot': root.bar([0, 0.2, -0.05], [0, -0.08, -0.05], 0.1, 0.09, leather).limb([[0, -0.1, -0.04], [0, -0.12, 0.16]], [0.1, 0.075], leather).box([0, -0.2, 0.05], [0.17, 0.05, 0.36], black).bar([0, 0.2, -0.05], [0, 0.24, -0.05], 0.115, 0.115, rag); break;
    case 'skull': skull(root); break;
    case 'pan': root.bar([0, 0, -0.03], [0, 0, 0.03], 0.2, 0.22, iron, 1, 10).bar([0, 0, 0.032], [0, 0, 0.036], 0.17, 0.17, black, 1, 10).bar([0, -0.2, 0], [0, -0.48, 0], 0.03, 0.035, iron); break;
    case 'fish': root.ball([0, 0, 0], [0.09, 0.12, 0.26], scale).plate([[0, 0], [-0.12, 0.14], [-0.12, -0.14]], 0.03, scale, [0, 0, -0.22], [0, -Math.PI / 2, 0]).ball([0.07, 0.03, 0.17], 0.03, bone).ball([-0.07, 0.03, 0.17], 0.03, bone); break;
  }
  return { root, w: 1.3, h: 1.3, pose({ t }) { root.rotation.set(t * 15, 0.4, 0); } };
}

/** What he drags out when the lantern is full. All of it larger than the sack, which he does not discuss. */
export type Heavy = 'bell' | 'safe' | 'anvil' | 'bath' | 'anchor';
export const STOCK: Heavy[] = ['bell', 'safe', 'anvil', 'bath'];

export function heavy(id: Heavy): Model {
  const root = new Joint([0, 0.05, 0]), bronze = mat('6c7850', 4), worn = mat('b08a48', 4), wood = mat('4c3626', 3), red = mat('7c2c24', 3), enamel = mat('b8b09c', 4), soot = mat('34363c', 4);
  switch (id) {
    case 'bell':
      root.bar([0, 0, 0], [0, 0.3, 0], 1.3, 1.16, worn, 1, 16).bar([0, 0.3, 0], [0, 1.25, 0], 1.12, 0.82, bronze, 1, 16).ball([0, 1.25, 0], [0.82, 0.5, 0.82], bronze).bar([0, 0.42, 0], [0, 0.52, 0], 1.13, 1.1, worn, 1, 16).bar([0, 1.2, 0], [0, 1.3, 0], 0.88, 0.86, worn, 1, 16).bar([-0.32, 1.9, 0], [0.32, 1.9, 0], 0.12, 0.12, iron).bar([-0.3, 1.6, 0], [-0.3, 1.9, 0], 0.09, 0.09, iron).bar([0.3, 1.6, 0], [0.3, 1.9, 0], 0.09, 0.09, iron);
      root.ball([0, 0.86, 0.9], [0.24, 0.25, 0.16], bone).box([0, 0.62, 0.98], [0.24, 0.14, 0.14], bone).ball([0.09, 0.86, 1.03], 0.065, black).ball([-0.09, 0.86, 1.03], 0.065, black); break;
    case 'safe':
      root.box([0, 0.95, 0], [1.9, 1.9, 1.5], soot).box([0, 0.95, 0.72], [1.6, 1.6, 0.16], iron).ball([0.3, 0.95, 0.84], [0.3, 0.3, 0.08], worn).bar([-0.42, 0.6, 0.86], [-0.42, 1.3, 0.86], 0.06, 0.06, worn).box([0, 1.92, 0], [2.0, 0.14, 1.6], worn).box([0, 0.02, 0], [2.0, 0.14, 1.6], worn);
      for (const x of [-0.7, 0.7]) for (const y of [0.28, 1.62]) root.ball([x, y, 0.82], 0.07, worn); break;
    case 'anvil':
      root.box([0, 0.2, 0], [1.5, 0.42, 1.0], iron).box([0, 0.65, 0], [0.8, 0.6, 0.6], soot).box([0, 1.2, 0], [1.8, 0.55, 0.85], iron).limb([[0.8, 1.22, 0], [1.35, 1.26, 0], [1.75, 1.38, 0]], [0.28, 0.17, 0.03], iron).box([0, 1.49, 0], [1.8, 0.06, 0.85], mat('8c949c', 4)); break;
    case 'anchor':
      root.limb([[0, 0.2, 0], [0, 2.3, 0]], [0.2, 0.15], rust).bar([-0.62, 1.95, 0], [0.62, 1.95, 0], 0.11, 0.11, iron); for (const s of [1, -1]) root.limb([[0, 0.18, 0], [0.62 * s, 0.32, 0], [1.02 * s, 0.86, 0]], [0.22, 0.18, 0.12], rust).plate([[0.7 * s, 0.75], [1.3 * s, 0.7], [1.12 * s, 1.35]], 0.2, iron);
      for (let i = 0; i < 10; i++) { const q = i * 0.628; root.bar([Math.cos(q) * 0.27, 2.62 + Math.sin(q) * 0.27, 0], [Math.cos(q + 0.628) * 0.27, 2.62 + Math.sin(q + 0.628) * 0.27, 0], 0.07, 0.07, iron); }
      for (const [x, y] of [[0.12, 1.2], [-0.4, 0.3], [0.5, 1.9]]) root.limb([[x, y, 0.15], [x * 1.1, y - 0.5, 0.2]], [0.1, 0.01], mat('3c6448', 1), 0.5); break;
    case 'bath':
      root.ball([0, 0.95, 0], [1.6, 0.72, 0.85], enamel).box([0, 1.35, 0], [2.7, 0.42, 1.4], enamel).bar([-1.4, 1.55, 0.72], [1.4, 1.55, 0.72], 0.08, 0.08, worn).bar([-1.4, 1.55, -0.72], [1.4, 1.55, -0.72], 0.08, 0.08, worn).limb([[1.35, 1.4, 0], [1.6, 1.9, 0], [1.3, 2.1, 0]], [0.08, 0.08, 0.06], worn);
      for (const [x, z] of [[-0.9, 0.45], [0.9, 0.45], [-0.9, -0.45], [0.9, -0.45]]) root.limb([[x, 0.5, z], [x * 1.12, 0.2, z * 1.2], [x * 1.15, 0.02, z * 1.35]], [0.12, 0.09, 0.13], worn);
      root.limb([[-0.5, 1.6, 0.76], [-0.45, 1.25, 0.86], [-0.55, 1.0, 0.86]], [0.18, 0.14, 0.06], red).bar([0.5, 1.55, 0], [0.62, 2.1, 0.1], 0.04, 0.05, wood); break;
  }
  // k is how far it has toppled
  return { root, w: 4.2, h: 3.4, pose({ k }) { root.rotation.set(0, 0.45, -k * 1.1); root.position.y = 0.05 + Math.abs(Math.sin(Math.min(1, k) * 1.6)) * 0.55; } };
}
