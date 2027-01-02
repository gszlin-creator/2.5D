import type * as THREE from 'three';
import type { ArmId } from './arms';
import type { Looks } from './goblin-gear';
import { goblin } from './goblin';
import { hide } from './hide';
import type { Ready } from './ready';
import { type Pose, Puppet, snap } from './rig';

/** Takes his picture for the menus. He is drawn up once and changes clothes in between, because drawing him up is most of the work. */
export class Studio {
  private him: { model: ReturnType<typeof goblin>; puppet: Puppet } | null = null;
  constructor(private gl: () => THREE.WebGLRenderer) {}
  private set() { return (this.him ??= (() => { const m = goblin(); return { model: m, puppet: Puppet.forMenus(m) }; })()); }
  /** Draws him up, and asks for what he is painted with. */
  ahead(shaders: Ready) { this.set().puppet.ahead(shaders); }
  take(hand: ArmId | 'fists', looks: Looks, yaw: number, pose: Partial<Pose>, crop?: [number, number, number, number]) {
    const { model, puppet } = this.set();
    model.hold!(hand); model.wear(looks, hide);
    // long before, so that nothing of the last picture is still swinging in this one
    model.pose({ t: -99, anim: 'stand', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 });
    return snap(this.gl(), puppet, yaw, pose, crop);
  }
}
