import * as THREE from 'three';
import { solidHide } from './hide';
import { bake, type Model, type Pose } from './rig';

/** A foe too big to be a drawing. It stands in the scene like the walls do, and the same lamps light it. */
export class Solid {
  readonly mesh = new THREE.Group();
  readonly u = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, gone: { value: 0 }, glow: { value: 0 } };
  readonly tall: number;
  private hide = solidHide(this.u);
  constructor(readonly model: Model, readonly size = 1) {
    this.tall = model.h * size; this.mesh.scale.setScalar(size); bake(model.root, this.hide, 0.12); this.mesh.add(model.root);
    this.mesh.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; } });
  }
  /** It has a real front and sides, so there is nothing to turn towards the camera. */
  face(_cam: number, _sun: number) {}
  show(_gl: THREE.WebGLRenderer, dir: number, _cam: number, pose: Pose) { this.mesh.rotation.y = dir; this.model.pose(pose); }
  flash(c: number, k = 0.85) { this.u.tint.value.set(c); this.u.flash.value = k; }
  /** Kept for the next time one of these turns up. */
  dispose() { this.u.gone.value = this.u.flash.value = 0; }
}
