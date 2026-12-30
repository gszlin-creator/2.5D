import * as THREE from 'three';
import { tex } from './textures';

/* The loud moments. The road stays dark and calm so that these can be neither. Everything here is paperwork. */

const MAX = 70;

/** Loose sheets: thrown out of whoever has just been hit, they flutter down and lie about for a while. */
export class Papers {
  readonly mesh: THREE.InstancedMesh;
  private s = Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, size: 1, spin: new THREE.Euler(), rate: 0, floor: 0 }));
  private n = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private k = new THREE.Vector3();
  constructor() {
    const c = document.createElement('canvas'); c.width = 12; c.height = 16; const g = c.getContext('2d')!;
    g.fillStyle = '#b8a47c'; g.fillRect(0, 0, 12, 16); g.fillStyle = '#5c4838'; for (let y = 2; y < 11; y += 2) g.fillRect(2, y, 5 + ((y * 7) % 4), 1); g.fillStyle = '#8c2420'; g.fillRect(7, 11, 3, 3);
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.32), new THREE.MeshLambertMaterial({ map: tex(c), side: THREE.DoubleSide, emissive: 0x2c2418 }), MAX);
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.update(0);
  }
  toss(at: THREE.Vector3, floor: number, n: number, speed: number) {
    for (let i = 0; i < n; i++) {
      const s = this.s[this.n = (this.n + 1) % MAX], a = Math.random() * 6.28, v = speed * (0.3 + Math.random() * 0.7);
      s.p.copy(at); s.v.set(Math.cos(a) * v * 0.7, v * (0.7 + Math.random() * 0.6), Math.sin(a) * v * 0.7); s.life = 2.6 + Math.random() * 1.2; s.size = 0.8 + Math.random() * 0.6; s.floor = floor + 0.04 + Math.random() * 0.05; s.rate = 3 + Math.random() * 7; s.spin.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    }
  }
  update(dt: number) {
    this.s.forEach((s, i) => {
      if (s.life > 0) {
        s.life -= dt;
        if (s.p.y > s.floor) {
          s.v.multiplyScalar(Math.exp(-dt * 2.2)); s.v.y -= 4.4 * dt; s.p.addScaledVector(s.v, dt); s.p.x += Math.sin(s.life * 5 + i) * dt * 0.5;
          s.spin.x += s.rate * dt; s.spin.z += s.rate * 0.4 * dt;
        } else { s.p.y = s.floor; s.spin.set(-Math.PI / 2, 0, s.spin.z); }
      }
      this.m.compose(s.p, this.q.setFromEuler(s.spin), this.k.setScalar(s.life > 0 ? s.size * Math.min(1, s.life * 3) : 0)); this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** A big win is settled in writing: the receipt is slammed down in front of everything, then stamped. */
export class Receipt {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private stamp: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private c = document.createElement('canvas'); private map: THREE.CanvasTexture; private t = 99; private stamped = true;
  constructor(private thud: (hard: number) => void) {
    this.c.width = 88; this.c.height = 112; this.map = tex(this.c);
    const mat = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, fog: false, depthFunc: THREE.AlwaysDepth, color: 0xb8b0a8 });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(88 / 112, 1), mat(this.map)); this.mesh.renderOrder = 90;
    const s = document.createElement('canvas'); s.width = 52; s.height = 26; const g = s.getContext('2d')!;
    g.strokeStyle = g.fillStyle = '#a8201c'; g.lineWidth = 2; g.strokeRect(1, 1, 50, 24); g.strokeRect(4.5, 4.5, 43, 17); g.font = '20px "Jersey 15"'; g.textAlign = 'center'; g.fillText('PAID', 26, 19);
    this.stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), mat(tex(s))); this.stamp.renderOrder = 91; this.stamp.position.set(0.12, -0.3, 0.001); this.mesh.add(this.stamp);
    this.mesh.visible = false; this.mesh.frustumCulled = this.stamp.frustumCulled = false;
  }
  show(who: string, gold: number) {
    const g = this.c.getContext('2d')!, w = 88, h = 112;
    g.clearRect(0, 0, w, h); g.fillStyle = '#c8b48c'; g.fillRect(2, 0, w - 4, h - 4); g.fillStyle = '#b09a70'; g.fillRect(2, 0, 2, h - 4); g.fillRect(2, 0, w - 4, 2);
    for (let x = 2; x < w - 2; x += 4) { g.clearRect(x, h - 6 + ((x * 7) % 3), 3, 6); g.clearRect(x + 1, 0, 2, 1 + ((x * 5) % 2)); }
    g.fillStyle = '#2c1c18'; g.textAlign = 'center'; g.font = '19px "Jersey 15"'; g.fillText('RECEIPT', w / 2, 19);
    g.fillRect(9, 24, w - 18, 1); g.fillRect(9, 26, w - 18, 1); g.font = '15px "Jersey 15"'; g.fillText(who, w / 2, 41, w - 14);
    g.textAlign = 'left'; g.fillText('Toll', 10, 56); g.fillText('Gold', 10, 69); g.textAlign = 'right'; g.fillText('waived', w - 10, 56); g.fillText(`${gold}`, w - 10, 69); g.fillRect(9, 74, w - 18, 1);
    this.map.needsUpdate = true; this.t = 0; this.stamped = false; this.mesh.visible = true; this.stamp.visible = false;
  }
  hide() { this.t = 99; this.mesh.visible = false; }
  /** tall and wide: how much world the camera sees at this distance. */
  update(dt: number, dist: number, tall: number, wide: number) {
    if (!this.mesh.visible) return;
    const was = this.t, t = this.t += dt, size = Math.min(tall * 0.42, wide * 0.7), slam = Math.min(1, t / 0.13), out = Math.max(0, (t - 2.3) / 0.35);
    if (was < 0.13 && t >= 0.13) this.thud(0.5);
    this.mesh.scale.setScalar(size * (1 + (1 - slam) ** 2 * 1.8));
    this.mesh.position.set(0, tall * (0.03 - out * out * 0.9), -dist); this.mesh.rotation.z = -0.07 - (1 - slam) * 0.6 + out * 0.5;
    if (t > 0.55) { const k = Math.min(1, (t - 0.55) / 0.1); this.stamp.visible = true; this.stamp.scale.setScalar(1 + (1 - k) * 2.2); this.stamp.rotation.z = 0.2 + (1 - k) * 0.4; if (k === 1 && !this.stamped) { this.stamped = true; this.thud(0.35); } }
    if (out >= 1) this.mesh.visible = false;
  }
}
