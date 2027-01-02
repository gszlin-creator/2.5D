import * as THREE from 'three';
import { bytes, here, want } from '../render/larder';
import { Figure } from '../render/daub';
import { goblin } from '../render/goblin';
import { SIZE } from '../render/goblin-bones';
import { Lens, type Air } from '../render/lens';
import { Solid } from '../render/solid';
import type { ArmId } from '../render/arms';
import type { Looks } from '../render/goblin-gear';
import { feet, type Stander, keepShade, useNook } from '../render/shade';
import { Ready, under } from '../render/ready';
import { BRUSHES, env, paintSurfaces } from '../render/surface';
import type { Model, Pose } from '../render/rig';
import { type Scene, STOPS, type StopId, gloomreach, gloomWay, ground } from './gloomreach';
import { Walker } from './route';
import type { Glow } from './town';

/* The city as he walks through it. The walk, the lens and the pixels are the road's; what is new is that the ground goes up
   and down, the way turns, and the camera turns with it. */

/** Somebody to pass or to stop for. */
export interface Extra { id: string; make(): Model; x: number; z: number; /** Which way they look when nobody is talking to them. */ turn: number; name?: string; stop?: StopId; /** Paces up and down, so far along x. */ pace?: number; size?: number }
interface There extends Extra { a: Solid; tall: number; now: number; shade?: boolean }
/** Most of the way quickly, the rest at a steady crawl, and then there: something still easing never stops moving, and on whole pixels every edge shows it. */
const ease = (a: number, b: number, k: number, least: number) => { const d = b - a, m = Math.max(Math.abs(d) * k, least); return Math.abs(d) <= m ? b : a + Math.sign(d) * m; };
const swing = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, POOL = 6;

/** The road and the city share their light. The city has no haze, wet or lamps on the ground of its own, so it sets those aside, and says how to put them back. */
const DARK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); DARK.needsUpdate = true;
function borrow() {
  const { uLight, uFlame, uLamp, uSpore, uMist, uHaze, uWet, uRing, uClear, uStandA, uStandB, uT } = env, vecs = [uFlame, uLamp, uSpore, uMist, uRing, uStandA, uStandB].map((u) => { const v = u.value, was = v.clone(); return () => (v as THREE.Vector3).copy(was as THREE.Vector3); }), nums = [uHaze, uWet, uClear, uT].map((u) => { const was = u.value; return () => { u.value = was; }; }), light = uLight.value;
  uLight.value = DARK; uHaze.value = 0.5; uWet.value = 0; uClear.value = 0; uMist.value.set(0); for (const u of [uRing, uStandA, uStandB]) u.value.set(0, 0, 0);
  const shade = keepShade(); return () => { shade(); uLight.value = light; for (const f of [...vecs, ...nums]) f(); };
}

export class Stroll {
  readonly route = gloomWay(); readonly walker = new Walker(this.route, 1.2);
  private gl: THREE.WebGLRenderer; private lens: Lens; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(40, 1, 0.3, 160);
  private hero = new Figure(goblin()); private city: Scene | null = null; private folk: There[] = [];
  private pool: { l: THREE.PointLight; on: Glow | null; k: number }[] = []; private key = new THREE.SpotLight('#ffc890', 90, 26, 0.5, 0.8, 1.6);
  private t = 0; private turn = Math.PI / 2; private look = new THREE.Vector3(); private yaw = NaN; private pitch = 0; private dist = 11; private stepped = -1; private drawn = -1;
  private size = { w: 0, h: 0, one: 1, W: 1, H: 1 }; private ms = 16; private slow = 0; private talk: There | null = null; private lean = 0;
  private air: Air = { lamps: [], focus: 11, near: 0.1, far: 0.24, blur: 0.5, air: 0.013, mist: new THREE.Color('#2a8088'), mistK: 0.3, exposure: 1.25, keep: [0.62, 0.2], steps: [26, 0.7], lift: 1, front: 0.4, behind: 0.3 };
  constructor(private canvas: HTMLCanvasElement, looks?: Looks, hand?: ArmId) {
    if (looks) this.hero.wear(looks); if (hand) this.hero.hold(hand); this.lent = borrow();
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); this.gl.info.autoReset = false; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap; this.lens = new Lens(this.gl); this.shaders = new Ready(this.gl); this.shaders.coats([...BRUSHES, ...this.lens.passes]); this.shaders.coats([this.lens.last], true);
    canvas.addEventListener('webglcontextrestored', () => paintSurfaces(this.gl, true));
    const s = this.scene; s.background = new THREE.Color('#123c44'); s.fog = new THREE.FogExp2('#174a53', 0.0125); s.add(new THREE.HemisphereLight('#68a4a8', '#241a16', 1.05), this.hero.mesh, this.cam);
    const cold = new THREE.DirectionalLight('#7cd0d8', 1.3); cold.position.set(-14, 16, -10); const front = new THREE.DirectionalLight('#ffd8b0', 0.55); front.position.set(8, 12, 16); s.add(cold, cold.target, front, front.target);
    this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.bias = -0.002; this.key.shadow.normalBias = 0.04; this.key.shadow.camera.near = 1; s.add(this.key, this.key.target);
    for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight('#ffa850', 0, 10, 1.7); s.add(l); this.pool.push({ l, on: null, k: 0 }); }
  }
  /** Everything goes back: the graphics memory with the picture it belonged to, and the light to whoever had it before. */
  dispose() { this.gone = true; this.lent(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.scene.clear(); this.city = null; this.folk = []; this.gl.dispose(); this.gl.forceContextLoss(); }
  private lent: () => void; private gone = false;
  private shaders: Ready;
  /** Puts the city up a piece at a time. told: how far along, 0..1. */
  async raise(extras: Extra[], told: (k: number) => void) {
    const breathe = () => new Promise((f) => setTimeout(f)); let n = 0, since = performance.now(); want(['shade-gloomreach']); const building = gloomreach(() => bytes('shade-gloomreach')), dressed = here(extras.map((e) => e.id));
    for (;;) { const q = building.next(); if (q.done) { this.city = q.value; break; } if (performance.now() - since > 40) { told(Math.min(0.7, ++n / 90)); await breathe(); since = performance.now(); } }
    this.scene.add(this.city.group); useNook(this.city.town.nook); let i = 0; await dressed;
    for (const e of extras) { const a = new Solid(e.make(), 1, true), size = e.size ?? 1; a.mesh.position.set(e.x, ground(e.x, e.z), e.z); a.mesh.scale.setScalar(size); a.show(e.turn, this.idle(i)); if (e.z < -3) a.mesh.traverse((m) => m.layers.set(1)); this.scene.add(a.mesh); this.folk.push({ ...e, a, tall: a.model.h * 0.8 * size, now: e.turn }); told(0.7 + (0.3 * ++i) / extras.length); await breathe(); }
    this.cam.layers.enable(1); this.resize(); this.shaders.ask(under([this.scene]), this.cam, this.scene); await this.shaders.done(); paintSurfaces(this.gl, true);
  }
  private idle = (n: number): Pose => ({ t: this.t + n * 3.7, anim: 'idle', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 });
  /** What he can be sent to. */
  stopAt(id: StopId) { const p = STOPS[id]; return this.route.near(p.x, p.z); }
  get here(): StopId | null { if (this.walker.going) return null; return (Object.keys(STOPS) as StopId[]).find((id) => Math.abs(this.stopAt(id) - this.walker.s) < 0.5) ?? null; }
  go(id: StopId) { this.talk = null; this.walker.send(this.stopAt(id)); }
  /** How much of the foot and the left of the page has paper over it, in page pixels: the picture moves out from under it. */ readonly under = { foot: 0, left: 0 };
  private lift = 0; private aside = 0;
  /** Turn to somebody, and have them turn to him. */
  face(id: string | null) { this.talk = this.folk.find((f) => f.id === id) ?? null; }
  fireworks() { this.city?.fireworks(); }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas; if (!w || !h) return; const dpr = Math.min(devicePixelRatio || 1, 3), W = Math.round(w * dpr), H = Math.round(h * dpr);
    // enough of the city to be worth walking through, and never so much that he is lost in it
    const unit = Math.max(Math.min(w / 6.4, h / 8.6), w / 17), px = Math.max(1, Math.round((unit * dpr) / 39)), one = unit * dpr / px;
    this.gl.setPixelRatio(1); this.gl.setSize(W, H, false); this.lens.resize({ w: W, h: H, px, pad: 1 }); const [lw, lh] = this.lens.size; this.city?.water.resize(lw >> 1, lh >> 1); this.size = { w, h, one, W: lw, H: lh };
  }
  private near = new THREE.Vector3();
  private light(dt: number) {
    const p = this.near, all = this.city!.town.lamps, want = all.map((g) => ({ g, d: g.p.distanceTo(p) })).sort((a, b) => a.d - b.d).slice(0, POOL).map((q) => q.g), free = want.filter((g) => !this.pool.some((q) => q.on === g));
    // a lamp that is no longer wanted dies down before its light is lent to another, so nothing ever pops
    for (const q of this.pool) { const keep = q.on && want.includes(q.on); q.k = Math.max(0, Math.min(1, q.k + (keep ? 1 : -1) * dt * 2.2)); if (!keep && q.k === 0) { q.on = free.shift() ?? null; if (q.on) { q.l.position.copy(q.on.p); q.l.color.set(q.on.c); q.l.distance = q.on.reach; } } q.l.intensity = q.on ? q.on.k * q.k : 0; } // no flicker: light comes in flat steps, and a trembling lamp makes the edges of all of them tremble
    this.air.lamps = this.pool.filter((q) => q.on && q.k > 0).map((q) => ({ p: q.l.position, c: q.l.color, k: q.on!.air * q.k }));
  }
  frame(dt: number) {
    if (!this.city || this.gone) return; const raw = dt; dt = Math.min(dt, 0.05); const t = (this.t += dt), { walker: k, route, hero, cam } = this; env.uT.value = t; env.uFlame.value.set(5, 2.4, 0.7); env.uLamp.value.set(5.4, 3, 1.1); env.uSpore.value.set(0.3, 1.5, 1.2);
    k.step(dt); const at = route.at(k.s), who = this.talk; let to = Math.atan2(at.dx * k.way, at.dz * k.way);
    if (!k.going && who) to = Math.atan2(who.a.mesh.position.x - at.x, who.a.mesh.position.z - at.z);
    this.turn = swing(this.turn, to, 1 - Math.exp(-dt * 8)); hero.mesh.position.set(at.x, at.y + 0.015, at.z);
    const step = Math.floor(t * 26); if (step !== this.stepped) {
      this.stepped = step; const c = Math.cos(this.turn), s = Math.sin(this.turn);
      // each foot asks for the height of its own tread
      const floor = (x: number, z: number) => (ground(at.x + (x * c + z * s) * SIZE, at.z + (z * c - x * s) * SIZE) - at.y) / SIZE;
      hero.pose(this.turn, { t, anim: k.going ? (k.v < 1.1 && k.left < 1.4 ? 'scuttle' : 'walk') : 'stand', k: 0, walk: k.legs, windup: 0, stun: 0, attack: 0, look: k.going ? 0 : who ? 0 : Math.sin(t * 0.4) * 0.4, ground: floor });
    }
    const beat = Math.floor(t * 13); if (beat !== this.drawn) { this.drawn = beat; this.folk.forEach((f, n) => {
      // nobody is drawn who cannot be seen, and only those near him are worth a shadow
      const P = f.a.mesh.position, ahead = this.near.copy(P).applyMatrix4(cam.matrixWorldInverse), wide = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect, seen = ahead.z < 1 && -ahead.z < 26 && Math.abs(ahead.x) < -ahead.z * wide + 2.5; f.a.mesh.visible = seen; if (!seen) return;
      const shade = P.distanceToSquared(hero.mesh.position) < 64; if (shade !== f.shade) { f.shade = shade; f.a.mesh.traverse((m) => { m.castShadow = shade; }); }
      let turn = f.turn, go: number | undefined; if (f.pace) { const T = f.pace * 1.6 + 2, u = (t + n * 5) % (T * 2), half = u % T, q = Math.min(1, half / (T - 2)), e = q * q * (3 - 2 * q), out = u < T; f.a.mesh.position.x = f.x + (out ? e : 1 - e) * f.pace; go = e * f.pace; turn = out ? Math.PI / 2 : -Math.PI / 2; if (half > T - 2) turn = f.turn; }
      else { const d = Math.hypot(at.x - f.x, at.z - f.z); if (f.name && (d < 3.2 || f === who)) turn = Math.atan2(at.x - f.x, at.z - f.z); }
      f.now = swing(f.now, turn, 0.16); f.a.show(f.now, { ...this.idle(n), go });
    }); }

    // the camera: where the way says, less steep in its changes than the way is
    const S = route.shot(k.s), first = Number.isNaN(this.yaw), e = first ? 1 : 1 - Math.exp(-dt * 2.6); this.lean = ease(this.lean, k.going ? k.way : 0, first ? 1 : 1 - Math.exp(-dt * 1.4), dt * 0.06);
    // it stands quite still when he does. Turning by less than a pixel makes every edge in the city crawl
    this.yaw = first ? S.yaw : ease(this.yaw, S.yaw, e, dt * 0.012); this.pitch = ease(this.pitch, S.pitch, e, dt * 0.008); this.dist = ease(this.dist, S.dist, e, dt * 0.08);
    const ahead = S.ahead * this.lean, L = this.look, G = new THREE.Vector3(at.x + at.dx * ahead, at.y + S.up, at.z + at.dz * ahead); if (who && !k.going) G.lerp(new THREE.Vector3(who.a.mesh.position.x, at.y + S.up, who.a.mesh.position.z), 0.4); { const u = this.size.one * this.lens.px / Math.min(devicePixelRatio || 1, 3), a = 1 - Math.exp(-dt * 4); this.lift = ease(this.lift, this.under.foot / 2 / u * 0.82, a, dt * 0.05); this.aside = ease(this.aside, this.under.left / 2 / u, a, dt * 0.05); } if (first) L.copy(G); else { const w = L.distanceTo(G); L.lerp(G, w ? 1 - ease(w, 0, 1 - Math.exp(-dt * 4), dt * 0.1) / w : 1); }
    const D = this.dist, flat = Math.cos(this.pitch) * D, { one, W, H } = this.size, tall = (H - 2) / one; cam.fov = (2 * Math.atan(tall / 2 / D) * 180) / Math.PI; cam.aspect = W / H; cam.fov = (2 * Math.atan(H / one / 2 / D) * 180) / Math.PI; cam.updateProjectionMatrix();
    cam.position.set(L.x + Math.sin(this.yaw) * flat - Math.cos(this.yaw) * this.aside, L.y + Math.sin(this.pitch) * D - this.lift, L.z + Math.cos(this.yaw) * flat + Math.sin(this.yaw) * this.aside); cam.rotation.set(-this.pitch, this.yaw, 0, 'YXZ'); cam.updateMatrixWorld();
    // it steps by whole pixels, and the finished picture slides by what is left over
    const m = cam.matrixWorld.elements, q = cam.position, slide: [number, number] = [0, 0]; [0, 4].forEach((i, n) => { const a = (q.x * m[i] + q.y * m[i + 1] + q.z * m[i + 2]) * one, left = a - Math.round(a); slide[n] = -Math.round(left * this.lens.px); q.x -= (m[i] * left) / one; q.y -= (m[i + 1] * left) / one; q.z -= (m[i + 2] * left) / one; }); cam.updateMatrixWorld();
    this.near.set(at.x, at.y + 2, at.z); this.light(dt); const back = new THREE.Vector3(Math.sin(this.yaw + 0.6), 0, Math.cos(this.yaw + 0.6)); this.key.target.position.set(at.x, at.y + 0.6, at.z); this.key.position.set(at.x + back.x * 6, at.y + 9.5, at.z + back.z * 6);
    this.city.water.mesh.visible = at.y < 3 || Math.abs(this.yaw) > 1; this.city.update(t); this.air.focus = D; this.air.foot = at.y; this.gl.info.reset(); feet(this.standing(), ground); this.lens.render(this.scene, cam, this.air, undefined, slide);
    if (raw < 0.2) this.ms += (raw * 1000 - this.ms) * 0.04; if (t > 4 && this.ms > 23 && ++this.slow > 90) { this.slow = -1e9; this.lens.thrift(); }
  }
  /** Him, and whoever is nearest: what stands on the ground shades it. */
  private standing(): Stander[] { const him = this.hero.mesh, far = (f: There) => f.a.mesh.position.distanceToSquared(him.position); return [{ mesh: him, wide: 1, reach: 0.5 }, ...this.folk.filter((f) => f.a.mesh.visible && far(f) < 110).sort((a, b) => far(a) - far(b)).slice(0, 4).map((f) => ({ mesh: f.a.mesh, wide: 1.3 * (f.size ?? 1) }))]; }
  /** Where people are on the screen, for their names: feet, head, and how far they are from him. */
  names() {
    const q = new THREE.Vector3(), { w, h } = this.size, put = (p: THREE.Vector3, up: number) => { q.copy(p); q.y += up; q.project(this.cam); return [(q.x * 0.5 + 0.5) * w, (0.5 - q.y * 0.5) * h] as const; }, him = this.hero.mesh.position;
    return this.folk.filter((f) => f.name && f.a.mesh.visible).map((f) => { const p = f.a.mesh.position, ahead = q.copy(p).applyMatrix4(this.cam.matrixWorldInverse).z < -1; return { id: f.id, name: f.name!, stop: f.stop!, off: p.distanceTo(him), ahead: ahead && Math.abs(p.y - him.y) < 3.2, foot: put(p, 0), head: put(p, f.tall) }; });
  }
  /** For tests and pictures. */
  get debug() { return { city: this.city!, cam: this.cam, hero: this.hero, folk: this.folk, stats: { ms: this.ms, tris: this.gl.info.render.triangles, calls: this.gl.info.render.calls }, jump: (s: number, way: 1 | -1 = 1) => { this.walker.s = s; this.walker.send(s); this.walker.way = way; this.yaw = NaN; this.pitch = this.route.shot(s).pitch; this.dist = this.route.shot(s).dist; this.pool.forEach((p) => { p.on = null; p.k = 0; }); } }; }
}
