import * as THREE from 'three';
import { Thing, prop } from './props';

/* What a skill leaves in the fight for as long as the rules say it is there: the nails standing in the foe, and the clockwork rat at its foot.
   The stage tells this how many and where; nothing here decides anything. */

/** Where each nail stands in the foe: how far up it, how far out towards him, and how far its head leans his way. The sixth and seventh are Whole Box. */
const SPOTS: readonly (readonly [number, number, number])[] = [[0.52, 0.1, 1.35], [0.7, 0.3, 1.1], [0.34, 0.26, 1.7], [0.86, 0.05, 1.25], [0.2, 0.12, 1.5], [0.6, 0.42, 1.9], [0.44, -0.04, 1.0]];
export interface Where { foe: THREE.Vector3 | null; tall: number; giant: boolean; yaw: number; dir: THREE.Vector2; turn: number; t: number }

export class Kept {
  /** What the rules hold just now. */ nails = 0; rat = false;
  private pins: Thing[] = []; private pet: Thing | null = null; private had = 0;
  constructor(private scene: THREE.Scene) {}
  private make(id: 'spike' | 'rat') { const a = new Thing(prop(id)); a.mesh.visible = false; this.scene.add(a.mesh); return a; }
  /** Puts each where it belongs. Gives back the middle of the nails on the frame they are driven in, for the stage to make something of. */
  show(w: Where, draw: boolean, hide = false): THREE.Vector3 | null {
    const pose = { t: w.t, anim: 'sit', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 }, n = w.foe ? Math.min(SPOTS.length, this.nails) : 0, p = w.foe, big = w.giant ? 1.5 : 1, slim = Math.min(1, w.tall / 1.9); // a small foe is narrow too, and the nails must not hang in front of it
    const side = (out: number, near: number, up: number) => new THREE.Vector3(p!.x - w.dir.x * out + Math.sin(w.yaw) * near, p!.y + up, p!.z - w.dir.y * out + Math.cos(w.yaw) * near);
    while (this.pins.length < n) this.pins.push(this.make('spike'));
    this.pins.forEach((a, i) => {
      a.mesh.visible = i < n; if (!a.mesh.visible) return; const [up, out, lean] = SPOTS[i];
      a.mesh.position.copy(side((0.75 * slim + out * slim - 0.1) * big, 0.9, Math.min(2.4, w.tall) * up)); a.mesh.scale.setScalar((0.55 + 0.7 * slim) * big); if (draw) a.pose(w.turn, { ...pose, k: -lean });
    });
    const driven = this.had > 0 && !n && p ? side(0.5 * big, 0.7, Math.min(2.4, w.tall) * 0.5) : null; this.had = n;
    const here = this.rat && !!p && !hide; if (here && !this.pet) this.pet = this.make('rat');
    if (this.pet) { const m = this.pet.mesh; m.visible = here; if (here) { m.position.copy(side(0.95 * big, 0.8, 0)); m.scale.setScalar(1.9); if (draw) this.pet.pose(w.turn, { ...pose, anim: 'gnaw' }); } }
    return driven;
  }
}
