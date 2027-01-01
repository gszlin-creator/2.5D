import * as THREE from 'three';

/* A shader is a small program for the graphics chip, and the chip's driver takes 20 to 100 milliseconds to make one. Asked for in the
   frame that needs it, everything stands still until it is there. So they are asked for ahead: all at once while the loading page is
   up, because then they are made side by side, and a few a frame later on. */

type Drawn = THREE.Object3D & { material: THREE.Material | THREE.Material[] };
const drawn = (o: THREE.Object3D): o is Drawn => 'material' in o && !!o.material;
/** Which faces a shadow is drawn with, as in three's own WebGLShadowMap. */
const BACK = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide } as const;
/** One kind of shadow-drawing material for each way three may set up its own. Kept, so that what is made for them is. */
const depths = new Map<THREE.Side, THREE.MeshDepthMaterial>();
const depth = (m: THREE.Material) => { const side = m.shadowSide ?? BACK[m.side]; let d = depths.get(side); if (!d) { d = new THREE.MeshDepthMaterial({ side }); depths.set(side, d); } return d; };
/** Everything under these that is drawn, whether or not it shows just now. `skip` leaves out a branch. */
export const under = (roots: THREE.Object3D[], skip: (o: THREE.Object3D) => boolean = () => false) => {
  const all: Drawn[] = [], walk = (o: THREE.Object3D) => { if (skip(o)) return; if (drawn(o)) all.push(o); o.children.forEach(walk); }; roots.forEach(walk); return all;
};

export class Ready {
  private dark = new THREE.WebGLRenderTarget(1, 1); private queue: { things: Drawn[]; cam: THREE.Camera; scene: THREE.Scene; set: () => () => void }[] = [];
  constructor(private gl: THREE.WebGLRenderer) { gl.debug.checkShaderErrors = import.meta.env.DEV; }

  /** Asks for the shaders of these things in the light of `scene` as it stands, and of the shadows they throw, without waiting for any. */
  ask(things: Drawn[], cam: THREE.Camera, scene: THREE.Scene) {
    const { gl } = this, was = gl.getRenderTarget(), fog = scene.fog, walk = (list: THREE.Object3D[]) => ({ traverse: (f: (o: THREE.Object3D) => void) => list.forEach(f), traverseVisible: () => {} }) as unknown as THREE.Object3D;
    gl.setRenderTarget(this.dark); gl.compile(walk(things), cam, scene);
    // shadows know nothing of fog. Each is the thing itself, in another coat
    scene.fog = null; gl.compile(walk(things.filter((o) => o.castShadow).map((o) => Object.create(o, { material: { value: depth(Array.isArray(o.material) ? o.material[0] : o.material) } }) as Drawn)), cam, scene);
    scene.fog = fog; gl.setRenderTarget(was);
  }
  /** The same for whatever is laid over the whole picture. screen: straight onto the screen, and not onto a picture of its own. */
  coats(list: THREE.Material[], screen = false) {
    const { gl } = this, was = gl.getRenderTarget(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).deleteAttribute('normal')), cam = new THREE.Camera(); // no normals, like the quad they are drawn on
    gl.setRenderTarget(screen ? null : this.dark); for (const c of list) { m.material = c; gl.compile(m, cam); } gl.setRenderTarget(was); m.geometry.dispose();
  }
  /** The same, a few at a time. set: lays the scene out as it will be, and gives back what puts it right again. */
  later(things: Drawn[], cam: THREE.Camera, scene: THREE.Scene, set: () => () => void = () => () => {}) { if (things.length) this.queue.push({ things, cam, scene, set }); }
  /** One turn at what was put off. Goes on until it has asked for something that was not there, so that it costs a frame one or two shaders. */
  some() {
    const job = this.queue[0]; if (!job) return; const list = this.gl.info.programs!, n = list.length, back = job.set(), end = performance.now() + 2;
    while (job.things.length && list.length === n && performance.now() < end) this.ask([job.things.shift()!], job.cam, job.scene);
    back(); if (!job.things.length) this.queue.shift();
  }
  /** Once the chip has made everything asked for. It is given up on after a while: whatever is missing is then waited for as it is drawn. */
  async done(patience = 8000) {
    const waiting = new Set(this.gl.info.programs as unknown as { isReady(): boolean }[]), end = performance.now() + patience;
    for (;;) { for (const p of waiting) if (p.isReady()) waiting.delete(p); else break; if (!waiting.size || performance.now() > end) return; await new Promise((f) => setTimeout(f, 8)); }
  }
}
