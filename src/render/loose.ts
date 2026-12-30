import * as THREE from 'three';

/* Things that spill: coins and broken rock. They fall, bounce, roll and come to rest, and coins are then
   gathered into the sack. Only for show: the gold was counted before the first one lands. */

const MAX = 110, UP = new THREE.Vector3(0, 1, 0);
interface Bit { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; axis: THREE.Vector3; rate: number; size: number; age: number; stay: number; rest: boolean; roll: number; from: THREE.Vector3 | null; pull: number; on: boolean }

export class Loose {
  readonly group = new THREE.Group();
  private kinds: { mesh: THREE.InstancedMesh; bits: Bit[]; next: number; thick: number; kept: boolean }[];
  private m = new THREE.Matrix4(); private k = new THREE.Vector3(); private a = new THREE.Vector3(); private dq = new THREE.Quaternion();
  constructor(private ground: (x: number, z: number) => number) {
    const kind = (g: THREE.BufferGeometry, mat: THREE.Material, thick: number, kept: boolean) => {
      const mesh = new THREE.InstancedMesh(g, mat, MAX); mesh.frustumCulled = false; mesh.castShadow = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(mesh);
      const bits = Array.from({ length: MAX }, (): Bit => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), axis: new THREE.Vector3(1, 0, 0), rate: 0, size: 1, age: 0, stay: 0, rest: false, roll: 0, from: null, pull: 0, on: false }));
      return { mesh, bits, next: 0, thick, kept };
    };
    this.kinds = [
      kind(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 10), new THREE.MeshLambertMaterial({ color: 0xffc640, emissive: 0x7a4c08 }), 0.02, true),
      kind(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshLambertMaterial({ color: 0x74604e, flatShading: true }), 0.07, false),
    ];
  }

  /** Throw n of them up from a point. pile: how much they keep together; stay: seconds before they are gathered or gone. */
  spill(what: 'coin' | 'rock', at: THREE.Vector3, n: number, speed: number, pile = 0, stay = 0.7, push?: THREE.Vector3) {
    const k = this.kinds[what === 'coin' ? 0 : 1];
    for (let i = 0; i < n; i++) {
      const b = k.bits[k.next = (k.next + 1) % MAX], a = Math.random() * 6.283, out = speed * Math.sqrt(Math.random()) * (1 - pile * 0.65);
      b.on = true; b.rest = false; b.from = null; b.age = -i * pile * 0.012; b.pull = 0; b.stay = stay + Math.random() * 0.5; b.size = what === 'coin' ? 0.9 + Math.random() * 0.3 : 0.5 + Math.random() * 1.1;
      b.p.copy(at).add(this.a.set((Math.random() - 0.5) * 0.3, Math.random() * 0.3, (Math.random() - 0.5) * 0.3)); b.v.set(Math.cos(a) * out, speed * (0.7 + Math.random() * 0.6), Math.sin(a) * out); if (push) b.v.add(push);
      b.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); b.rate = 8 + Math.random() * 14; b.q.setFromAxisAngle(b.axis, Math.random() * 6);
      // one coin in three lands on its edge and makes a run for it
      b.roll = what === 'coin' && Math.random() < 0.34 * (1 - pile * 0.7) ? 1 : 0;
    }
  }
  /** Nothing follows him from one place to another. */
  clear() { for (const k of this.kinds) for (const b of k.bits) b.on = false; }

  /** sack: where the coins are wanted. */
  update(dt: number, sack: THREE.Vector3) {
    for (const k of this.kinds) {
      let any = false;
      k.bits.forEach((b, i) => {
        let scale = 0;
        if (b.on && (b.age += dt) > 0) {
          any = true; scale = b.size;
          if (b.from) {
            b.pull += dt / 0.34; const e = Math.min(1, b.pull) ** 1.6;
            b.p.lerpVectors(b.from, sack, e); b.p.y += Math.sin(e * Math.PI) * 0.75; b.q.multiply(this.dq.setFromAxisAngle(b.axis, dt * 16)); scale *= 1 - Math.max(0, e - 0.75) * 2.4;
            if (b.pull >= 1) { b.on = false; scale = 0; }
          } else if (!b.rest) {
            b.v.y -= 15 * dt; b.p.addScaledVector(b.v, dt); const floor = this.ground(b.p.x, b.p.z) + k.thick, flat = Math.hypot(b.v.x, b.v.z);
            const rolling = b.roll === 2; if (!rolling) b.q.premultiply(this.dq.setFromAxisAngle(b.axis, b.rate * dt));
            if (b.p.y <= floor + (rolling ? 0.1 : 0)) {
              if (b.v.y < -1.6) { b.v.y *= -0.42; b.v.x *= 0.68; b.v.z *= 0.68; b.rate *= 0.7; b.p.y = floor; }
              else if (b.roll && flat > 0.25) {
                // on edge: turning at the pace the ground goes by, until it is too slow to stand
                b.roll = 2; b.p.y = floor + 0.1; b.v.y = 0; const drag = Math.exp(-dt * 1.1); b.v.x *= drag; b.v.z *= drag; b.axis.set(b.v.z, 0, -b.v.x).normalize(); b.rate += (flat / 0.1) * dt;
                b.q.setFromUnitVectors(UP, b.axis).premultiply(this.dq.setFromAxisAngle(b.axis, b.rate));
              } else {
                b.rest = true; let y = floor;
                if (k.kept) for (const o of k.bits) if (o !== b && o.on && o.rest && !o.from && Math.hypot(o.p.x - b.p.x, o.p.z - b.p.z) < 0.13) y = Math.max(y, o.p.y + 0.035);
                b.p.y = y; if (k.kept) b.q.setFromAxisAngle(this.a.set(Math.sin(i * 2.4), 0, Math.cos(i * 2.4)), y > floor ? 0.25 : 0.04);
              }
            }
          }
          if (!b.from && b.age > b.stay) { if (k.kept) { b.from = b.p.clone(); b.pull = 0; } else { scale *= Math.max(0, 1 - (b.age - b.stay) * 2.5); if (scale <= 0) b.on = false; } }
        }
        this.m.compose(b.p, b.q, this.k.setScalar(scale)); k.mesh.setMatrixAt(i, this.m);
      });
      k.mesh.visible = any; if (any) k.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
