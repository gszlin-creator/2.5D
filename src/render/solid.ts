import * as THREE from 'three';
import type { Ink } from './ink';
import { solidHide } from './hide';
import { baking, FOOT, type Model, type Pose } from './rig';

/** A foe. It stands in the scene like the walls do, and the same lamps light it. */
export class Solid {
  readonly mesh = new THREE.Group();
  readonly u = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, gone: { value: 0 }, glow: { value: 0 } };
  readonly tall: number;
  private hide = solidHide(this.u);
  private job: Generator<void>;
  /** early: it is not wanted yet, and is put together by asking for it `ahead`. */
  constructor(readonly model: Model, readonly size = 1, big = true, early = false) {
    this.tall = big ? model.h * size : (model.h - FOOT) * 0.85;
    // a mark by which the lens knows to be gentle with it
    const paint = this.hide.onBeforeCompile; this.hide.onBeforeCompile = (s, gl) => { paint.call(this.hide, s, gl); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n        gl_FragColor.a=.5;'); }; this.hide.blending = THREE.NoBlending;
    // a line round it and between its parts: thinner than the Merchant's and never quite black, because he comes first
    model.root.userData.ink = { wide: big ? 0.045 : 0.03, clear: big ? 0.04 : 0.014, colour: '#150f1a', gone: this.u.gone, ...model.root.userData.ink } satisfies Ink;
    this.mesh.scale.setScalar(size); this.job = this.join(big ? 0.12 : 0.06); if (!early) this.ahead(Infinity);
  }
  private *join(nook: number): Generator<void> {
    yield* baking(this.model.root, this.hide, nook); this.mesh.add(this.model.root);
    this.mesh.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.ink) { o.castShadow = o.receiveShadow = true; } });
  }
  /** Puts a little more of it together, for `ms` at most. True once it is whole. */
  ahead(ms: number) { const end = performance.now() + ms; do { if (this.job.next().done) return true; } while (performance.now() < end); return false; }
  /** A body finds its own feet and hands by asking where its joints are. It is asked on its own, away from the scene, because a blow squashes the
      whole of it for a moment and directions measured through a squash are wrong. */
  show(dir: number, pose: Pose) { const r = this.model.root, on = r.parent; this.mesh.rotation.y = dir; r.parent = null; r.updateMatrixWorld(true); this.model.pose(pose); r.parent = on; r.updateWorldMatrix(true, true); }
  flash(c: number, k = 0.85) { this.u.tint.value.set(c); this.u.flash.value = k; }
  /** Kept for the next time one of these turns up. */
  dispose() { this.u.gone.value = this.u.flash.value = 0; }
}
