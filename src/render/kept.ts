import * as THREE from 'three';
import { Thing, prop } from './props';

/* What a skill leaves in the fight for as long as the rules say it is there: the nails standing in the foe, and the clockwork rat at its foot.
   The stage tells this how many and where; nothing here decides anything. */

/** Where each nail stands in the foe: how far up it, how far out towards him, and how far its head leans his way. The sixth and seventh are Whole Box. */
const SPOTS: readonly (readonly [number, number, number])[] = [[0.52, 0.1, 1.35], [0.7, 0.3, 1.1], [0.34, 0.26, 1.7], [0.86, 0.05, 1.25], [0.2, 0.12, 1.5], [0.6, 0.42, 1.9], [0.44, -0.04, 1.0]];
export interface Where { hero?: THREE.Vector3; foe: THREE.Vector3 | null; tall: number; giant: boolean; yaw: number; dir: THREE.Vector2; turn: number; t: number }

/** Glue is the colour of old honey, and runs; bad eggs hang about its head. */
export const GLUE = new THREE.Color(0.92, 0.7, 0.26), STINK = new THREE.Color(0.55, 0.72, 0.22), SMOKE = new THREE.Color(0.32, 0.3, 0.33);

export class Kept {
  /** What the rules hold just now. */ nails = 0; rat = false; glue = false; eggs = false; /** Smoke about the foe, and whether he is alight himself. */ smoke = false; alight = false; private lick = 0; /** How far the kettle has boiled, 0 to 1, or -1 if he has none with him. */ boil = -1; private due = 0; private pot: Thing | null = null; private steam = 0;
  private pins: Thing[] = []; private pet: Thing | null = null; private had = 0;
  constructor(private scene: THREE.Scene) {}
  private make(id: 'spike' | 'rat' | 'kettle') { const a = new Thing(prop(id)); a.mesh.visible = false; this.scene.add(a.mesh); return a; }
  /** The kettle sits on the ground behind him, rattling harder as it comes to the boil. Gives back where its steam leaves, as often as it should puff. */
  brew(dt: number, w: Where, draw: boolean, hide: boolean): THREE.Vector3 | null {
    const here = this.boil >= 0 && !!w.hero && !hide; if (here && !this.pot) this.pot = this.make('kettle'); if (!this.pot) return null; const m = this.pot.mesh; m.visible = here; if (!here) return null;
    const at = new THREE.Vector3(w.hero!.x - w.dir.x * 0.9 + Math.sin(w.yaw) * 0.5, w.hero!.y + 0.22 + (this.boil >= 1 ? Math.abs(Math.sin(w.t * 30)) * 0.05 : 0), w.hero!.z - w.dir.y * 0.9 + Math.cos(w.yaw) * 0.5);
    m.position.copy(at); m.scale.setScalar(1.5); if (draw) this.pot.pose(w.turn, { t: w.t, anim: 'sit', k: this.boil >= 1 ? Math.sin(w.t * 40) * 0.12 : this.boil > 0.5 ? Math.sin(w.t * 18) * 0.04 : 0, walk: 0, windup: 0, stun: 0, attack: 0 });
    if (this.boil < 0.15 || (this.steam -= dt) > 0) return null; this.steam = this.boil >= 1 ? 0.07 : 0.5 - this.boil * 0.35; at.y += 0.5; return at;
  }
  /** What hangs about the foe this frame: where, what colour, and how fast it rises. Glue runs down it, the eggs' smell goes up. */
  airs(dt: number, w: Where): { at: THREE.Vector3; c: THREE.Color; up: number; size: number }[] {
    if (!w.foe || !(this.glue || this.eggs || this.smoke) || (this.due -= dt) > 0) return []; this.due = 0.07; const out = [], big = w.giant ? 1.7 : 1, h = Math.min(2.4, w.tall), r = () => (Math.random() - 0.5);
    // in front of the body, or it is hidden inside it: thick runs down the side he threw at, and a pool round its feet
    const spot = (wide: number, near: number, up: number) => new THREE.Vector3(w.foe!.x - w.dir.x * 0.25 * big + r() * wide * big + Math.sin(w.yaw) * near * big, w.foe!.y + up, w.foe!.z - w.dir.y * 0.25 * big + Math.cos(w.yaw) * near * big);
    if (this.glue) out.push({ at: spot(0.9, 0.85, h * (0.3 + Math.random() * 0.4)), c: GLUE, up: -0.7, size: 0.17 * big }, { at: spot(1.5, 0.7, 0.08), c: GLUE, up: 0, size: 0.2 * big });
    if (this.eggs) out.push({ at: spot(1.3, 0.85, h * (0.5 + Math.random() * 0.4)), c: STINK, up: 0.5, size: 0.1 * big });
    if (this.smoke) for (let i = 0; i < 2; i++) out.push({ at: spot(1.7, 0.85, h * (0.25 + Math.random() * 0.7)), c: SMOKE, up: 0.35, size: 0.17 * big });
    return out;
  }
  /** Where a flame should lick at him this frame, if he is alight. */
  burns(dt: number, hero: THREE.Vector3, yaw: number): THREE.Vector3 | null { if (!this.alight || (this.lick -= dt) > 0) return null; this.lick = 0.06; return new THREE.Vector3(hero.x + (Math.random() - 0.5) * 0.7 + Math.sin(yaw) * 0.3, hero.y + 0.3 + Math.random() * 1.1, hero.z + Math.cos(yaw) * 0.3); }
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
