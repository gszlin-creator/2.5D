import * as THREE from 'three';
import type { Event, State } from '../sim/engine';
import { CORE, type FoeId, FOES, SKILLS, type SkillId } from '../sim/data';
import { BEASTS } from './beasts';
import { Fx } from './fx';
import { merchant } from './merchant';
import { Post } from './post';
import { JUNK, prop, type Prop } from './props';
import { FOOT, Puppet, still } from './rig';
import { crescent, ringTex, softGlow } from './textures';
import { World, height, roadDir, roadZ } from './world';

type HeroAnim = 'idle' | 'walk' | 'ready' | 'cut' | 'cutUp' | 'guard' | 'cast' | 'mend' | 'hurt' | 'down' | 'jab' | 'kick' | 'charge' | 'butt' | 'lob' | 'lobTrap' | 'fling' | 'pump' | 'tantrum';
/** How he passes the time between skills. */
const BRAWL: HeroAnim[] = ['cut', 'jab', 'cutUp', 'kick', 'cut', 'fling', 'jab'];
const SPEED = 2.5;
const DAY_S = 260;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A drawn puppet standing in the world. It turns to the camera, while its shadow turns to the sun. */
class Actor {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>;
  readonly u = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, gone: { value: 0 }, glow: { value: 0 } };
  readonly tall: number;
  private shade: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  constructor(readonly puppet: Puppet) {
    const { w, h } = puppet.model, map = puppet.out.texture;
    this.tall = (h - FOOT) * 0.85;
    const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - FOOT, 0), n = geo.attributes.normal;
    // Lit as if looking up, so a figure does not darken when the camera swings round it.
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 }), size = { value: new THREE.Vector3(puppet.tw, puppet.th, w * 0.26) };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uFlash: this.u.flash, uTint: this.u.tint, uGone: this.u.gone, uGlow: this.u.glow, uSize: size });
      // Draw a little nearer than it stands, so front paws are not cut off by the ground.
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSize;')
        .replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.-uSize.z/-mvPosition.z),1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash,uGone,uGlow;uniform vec3 uTint,uSize;')
        .replace('#include <alphatest_fragment>', `float lit=1.-step(.9,diffuseColor.a);
          #include <alphatest_fragment>
          vec2 gp=floor(vMapUv*uSize.xy);float gh=fract(sin(dot(gp,vec2(12.99,78.23)))*43758.5);
          if(gh*.75+vMapUv.y*.25<uGone) discard;`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=mix(diffuseColor.rgb*(.17+uGlow*(.07+lit*.93)),uTint,uFlash);if(uGone>0.&&gh*.75+vMapUv.y*.25<uGone+.09)totalEmissiveRadiance+=vec3(2.4,1.3,.4);');
    };
    this.mesh = new THREE.Mesh(geo, m);
    this.shade = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.shade.castShadow = true; this.mesh.add(this.shade);
  }
  face(cam: number, sun: number) { this.mesh.rotation.y = cam; this.shade.rotation.y = sun - cam; }
  flash(c: number, k = 0.85) { this.u.tint.value.set(c); this.u.flash.value = k; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.shade.material.dispose(); }
}

/** Camera bearings as [yaw, pitch, facing]. Yaw 0 is side on to the road, below 0 follows from behind, above 0 looks back.
    Facing is how the fighters stand to the camera: -1 shows the Merchant's back and the foe's face, 1 the other way round. */
const SHOTS = {
  walk: [[-1.0, 0.36, 0], [0.75, 0.25, 0], [-0.5, 0.5, 0], [-1.1, 0.22, 0], [0.95, 0.36, 0], [0.15, 0.34, 0]],
  fight: [[-0.6, 0.44, -0.8], [0.55, 0.3, 0.95], [-0.95, 0.46, -0.5], [0.8, 0.4, 1.1], [0.1, 0.32, -0.1], [-0.7, 0.34, -0.9], [0.4, 0.48, 0.6]],
  boss: [[-0.75, 0.42, -0.9], [0.45, 0.3, 0.6], [-0.45, 0.3, -0.6]],
} as const;

/** How each skill is prepared, and the shortest time that takes on screen. */
const MOVES: Record<SkillId | 'core', [HeroAnim, number]> = { core: ['cast', 0.15], bonk: ['charge', 0.15], kindle: ['lob', 0.3], frost: ['lobTrap', 0.3], sand: ['fling', 0.15], gale: ['pump', 0.6], snack: ['mend', 0.15], guard: ['guard', 0.9], frenzy: ['tantrum', 0.2] };

const MAX = 700;
/** Square pixels with simple physics. */
class Sparks {
  readonly points: THREE.Points;
  private p = new Float32Array(MAX * 3); private c = new Float32Array(MAX * 3); private s = new Float32Array(MAX);
  private v = new Float32Array(MAX * 3); private life = new Float32Array(MAX); private span = new Float32Array(MAX); private g = new Float32Array(MAX); private size = new Float32Array(MAX);
  private n = 0;
  readonly scale = { value: 400 };
  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); geo.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { k: this.scale },
      vertexShader: 'attribute float size;attribute vec3 color;varying vec3 c;uniform float k;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*k/-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
    });
    this.points = new THREE.Points(geo, m); this.points.frustumCulled = false;
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, color: THREE.Color, boost: number, size: number, life: number, gravity: number) {
    const i = this.n = (this.n + 1) % MAX;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([color.r * boost, color.g * boost, color.b * boost], i * 3);
    this.life[i] = this.span[i] = life; this.g[i] = gravity; this.size[i] = size;
  }
  update(dt: number) {
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) { this.s[i] = 0; continue; }
      this.life[i] -= dt;
      this.v[i * 3 + 1] -= this.g[i] * dt;
      for (let k = 0; k < 3; k++) this.p[i * 3 + k] += this.v[i * 3 + k] * dt;
      this.s[i] = this.size[i] * Math.min(1, (this.life[i] / this.span[i]) * 2);
    }
    for (const a of ['position', 'color', 'size']) this.points.geometry.attributes[a].needsUpdate = true;
  }
}

/** Colours over a day. at: 0 grey dawn, .12 to .3 a thin day, .36 to .54 a long amber dusk, then night. */
const SKY = [
  { at: 0.0, sun: 'd8bca0', si: 1.7, top: '3c4a5a', low: '7c9290', amb: '8898a8', gnd: '3a3a38', ai: 0.95, el: 0.42, night: 0.3 },
  { at: 0.12, sun: 'e8dcc0', si: 2.0, top: '486070', low: '84a098', amb: '98a8b0', gnd: '444438', ai: 1.0, el: 0.7, night: 0.12 },
  { at: 0.24, sun: 'ffd8a0', si: 2.5, top: '3c5868', low: '7c9c90', amb: '98a4a8', gnd: '484434', ai: 0.95, el: 0.8, night: 0.1 },
  { at: 0.36, sun: 'ffb478', si: 2.8, top: '2c3c54', low: '6c8c84', amb: '8c90a0', gnd: '463a30', ai: 0.85, el: 0.42, night: 0.3 },
  { at: 0.54, sun: 'f49a64', si: 2.5, top: '222c48', low: '4c7470', amb: '7c80a0', gnd: '3c3030', ai: 0.8, el: 0.34, night: 0.5 },
  { at: 0.64, sun: '88a0d8', si: 0.85, top: '101a38', low: '2c5460', amb: '5468a0', gnd: '20283c', ai: 0.8, el: 0.5, night: 0.85 },
  { at: 0.72, sun: '88a4e8', si: 0.95, top: '080e24', low: '18404c', amb: '4860a0', gnd: '1a2438', ai: 0.8, el: 0.8, night: 1 },
  { at: 0.9, sun: '88a4e8', si: 0.95, top: '0a1228', low: '1c4854', amb: '4860a0', gnd: '1a2438', ai: 0.8, el: 0.6, night: 1 },
  { at: 1.0, sun: 'd8bca0', si: 1.7, top: '3c4a5a', low: '7c9290', amb: '8898a8', gnd: '3a3a38', ai: 0.95, el: 0.42, night: 0.3 },
].map((k) => ({ ...k, sun: new THREE.Color('#' + k.sun), top: new THREE.Color('#' + k.top), low: new THREE.Color('#' + k.low), amb: new THREE.Color('#' + k.amb), gnd: new THREE.Color('#' + k.gnd) }));

const EMBER = new THREE.Color(1, 0.42, 0.1), GOLD = new THREE.Color(1, 0.78, 0.3), ICE = new THREE.Color(0.5, 0.85, 1), MINT = new THREE.Color(0.5, 1, 0.7), VIOLET = new THREE.Color(0.7, 0.3, 1), SAND = new THREE.Color(0.95, 0.75, 0.4), WAX = new THREE.Color(1, 0.16, 0.08), TEAL = new THREE.Color(0.25, 1, 0.75), DUST = new THREE.Color(0.55, 0.42, 0.28), WHITE = new THREE.Color(1, 1, 1);

type Say = (text: string, kind: string, x: number, y: number) => void;

export class Stage {
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(29, 1, 1, 90);
  private post: Post;
  private world = new World();
  private sun = new THREE.DirectionalLight(0xffffff, 3);
  private amb = new THREE.HemisphereLight(0xffffff, 0x556644, 1);
  private lamp = new THREE.PointLight(0xffa850, 0, 9, 1.6);
  private posts = [new THREE.PointLight(0xff9c48, 0, 9, 1.5), new THREE.PointLight(0xff9c48, 0, 9, 1.5)];
  private burst = new THREE.PointLight(0xffffff, 0, 14, 1.2);
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private sparks = new Sparks();
  private art = new Fx();
  private puppets = new Map<FoeId, Puppet>();
  private hero = new Actor(new Puppet(merchant()));
  private foe: (Actor & { id: FoeId; boss: boolean; born: number }) | null = null;
  private corpses: { a: Actor; t: number }[] = [];
  private slash: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private ringFx: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private motes: THREE.Points;
  private shafts = new THREE.Group();
  private timers: { t: number; f: () => void }[] = [];
  private anim: { name: HeroAnim; from: number; until: number } = { name: 'idle', from: 0, until: 0 };
  private x = 0; private look = new THREE.Vector3(); private zoom = 1; private t = 0; private shake = 0; private hurtFx = 0;
  private fx = { slash: 9, ring: 9 };
  private lunge = 0; private foeLunge = 0; private windup = 0; private walking = true; private ringX: number | null = null;
  /** Where the camera sits, where it is going, and which way the Merchant and his foe face. */
  private yaw = -0.6; private pitch = 0.36; private shot: readonly [number, number, number] = SHOTS.walk[0]; private shotAt = -9; private shotN = 0;
  private dir = new THREE.Vector2(1, 0); private turn = Math.PI / 2; private drawn = -1; private wound = 0; private dazed = 0;
  private burning = false; private slowed = false; private channel = false; private stunned = false; private phase = 0.37;
  night = 0;
  /** Averaged frame time, for picking a resolution the device can hold. */
  private ms = 16; private scaleK = 1; private slow = 0; private size = { w: 0, h: 0 };

  constructor(private canvas: HTMLCanvasElement, private say: Say) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.info.autoReset = false; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.post = new Post(this.gl);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 70 });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,low;uniform float night,t;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 e=normalize(d);vec2 p=floor(vec2(atan(e.x,-e.z)*70.,e.y*95.));vec3 c=mix(low,top,smoothstep(-.02,.3,e.y));
          float k=n(p*vec2(.09,.24)+vec2(t*.05,0.))*.65+n(p*.31+vec2(t*.05,0.))*.35;
          c=mix(c,low*1.35,step(.63,k)*smoothstep(.0,.05,e.y)*(1.-night)*.85);
          c+=vec3(.9,.95,1.)*step(.9935,h(p))*night*1.4;gl_FragColor=vec4(c,1.);}`,
    }));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } as const;
    this.slash = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: crescent(), ...add }));
    this.ringFx = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringTex(), ...add }));
    this.slash.visible = this.ringFx.visible = false;
    const glow = softGlow(), mp = new Float32Array(70 * 3);
    for (let i = 0; i < mp.length; i++) mp[i] = Math.random();
    this.motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glow, size: 0.24, ...add, color: 0xffe8b0 }));
    this.motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(mp.length), 3)); this.motes.userData.seed = mp; this.motes.frustumCulled = false;
    for (let i = 0; i < 4; i++) {
      const m: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7 + i * 0.5, 13), new THREE.ShaderMaterial({ ...add, uniforms: { k: { value: 0 }, c: { value: WHITE } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k;uniform vec3 c;void main(){float a=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*smoothstep(0.,.35,v.y);gl_FragColor=vec4(c*a*k,1.);}' }));
      m.position.set(-7 + i * 4.6, 4, -4.5 - (i % 2) * 2); m.rotation.z = -0.62; this.shafts.add(m);
    }
    this.scene.fog = new THREE.Fog(0xffffff, 17, 52);
    this.scene.add(this.world.group, this.hero.mesh, this.sun, this.sun.target, this.amb, this.lamp, ...this.posts, this.burst, this.sky, this.sparks.points, this.art.group, this.slash, this.ringFx, this.motes, this.shafts);
  }

  /** Takes effect with the next frame, so the picture never blinks while a phone is being folded. */
  resize() { this.stale = true; }
  private stale = true;
  private fit() {
    this.stale = false;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.size = { w, h };
    const dpr = Math.min(devicePixelRatio || 1, 2) * this.scaleK;
    this.gl.setPixelRatio(1); this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    this.post.resize(Math.round(w * dpr), Math.round(h * dpr));
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.sparks.scale.value = (h * dpr) / 2 / Math.tan((this.cam.fov * Math.PI) / 360);
  }

  /** Put things where a loaded save says they are, with no effects. */
  restore(s: State) {
    this.walking = s.mode === 'walk';
    this.ringX = s.bossRun ? this.x + (s.enemy ? 1.9 : 7.9) : null; this.world.showRing(this.ringX);
    if (this.foe) { this.scene.remove(this.foe.mesh); this.foe.dispose(); this.foe = null; }
    if (s.enemy) this.spawn(s.enemy.id);
  }

  private later(t: number, f: () => void) { this.timers.push({ t: this.t + t, f }); }
  private play(name: HeroAnim, t: number) { this.anim = { name, from: this.t, until: this.t + t }; }
  private spray(n: number, x: number, y: number, z: number, c: THREE.Color, boost: number, speed: number, size: number, life: number, gravity = 7) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(), k = speed * (0.4 + Math.random() * 0.8); this.sparks.add(x, y, z, Math.cos(a) * k * u, k * (0.3 + 0.7 * Math.random()), Math.sin(a) * k * u * 0.6, c, boost * (0.7 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), gravity); }
  }
  private get heroAt() { const z = roadZ(this.x); return new THREE.Vector3(this.x, height(this.x, z), z); }
  private get foeAt() { const x = this.x + this.dir.x * this.gap, z = roadZ(this.x) + this.dir.y * this.gap; return new THREE.Vector3(x, height(x, z) + (this.ringX !== null ? 0.1 : 0), z); }
  private get gap() { return this.foe?.boss ? 3.9 : 2.75; }
  private foeYaw(id: FoeId) {
    const y = Math.atan2(-this.dir.x, -this.dir.y) - this.yaw, w = Math.atan2(Math.sin(y), Math.cos(y));
    return id === 'moth' ? Math.max(-0.8, Math.min(0.8, w)) : w; // edge on, its wings would vanish
  }
  /** A fresh angle for the next stretch, but never so soon that it feels restless. */
  private cut(kind: keyof typeof SHOTS, now = false) {
    if (calm || (!now && this.t - this.shotAt < 7)) return;
    const set = SHOTS[kind]; this.shot = set[this.shotN++ % set.length]; this.shotAt = this.t;
  }
  /** The Merchant's portrait for the menus. */
  face() { return still(this.gl, merchant(), 0.4, {}, [49, 43, 32, 32]); }
  private number(text: string, kind: string, at: THREE.Vector3, up: number) {
    const p = at.clone(); p.y += up; p.x += (Math.random() - 0.5) * 0.5; p.project(this.cam);
    this.say(text, kind, Math.min(this.size.w - 44, Math.max(44, (p.x * 0.5 + 0.5) * this.size.w)), (-p.y * 0.5 + 0.5) * this.size.h);
  }

  private spawn(id: FoeId) {
    if (!this.puppets.has(id)) this.puppets.set(id, new Puppet(BEASTS[id]()));
    const boss = !!FOES[id].boss;
    this.foe = Object.assign(new Actor(this.puppets.get(id)!), { id, boss, born: this.t });
    if (boss && this.ringX !== null) { this.x = this.ringX - this.gap / 2; this.dir.set(this.ringX - this.x, roadZ(this.ringX) - roadZ(this.x)).normalize(); }
    else { this.cut('fight'); const [x, z] = roadDir(this.x), b = calm ? 0.1 : Math.max(-0.65, Math.min(0.65, this.shot[2] - this.shot[0] + (Math.random() - 0.5) * 0.2)); this.dir.set(x * Math.cos(b) - z * Math.sin(b), x * Math.sin(b) + z * Math.cos(b)); }
    if (boss) this.cut('boss', true);
    this.drawn = -1; this.wound = this.dazed = 0;
    this.scene.add(this.foe.mesh);
    this.burning = this.stunned = false; this.windup = 0;
    if (FOES[id].boss) this.later(0.42, () => { this.shake = 0.5; const p = this.foeAt; this.spray(40, p.x, p.y + 0.1, p.z + 0.4, DUST, 0.45, 4.5, 0.12, 0.8); });
    else { const p = this.foeAt; this.spray(16, p.x, p.y + 0.2, p.z, DUST, 0.7, 3, 0.1, 0.7); }
  }

  events(evs: Event[]) {
    for (const e of evs) switch (e.t) {
      case 'walk': this.later(0.35, () => { this.walking = true; this.ringX = null; this.cut('walk'); }); break;
      case 'spawn': this.walking = false; this.spawn(e.id); break;
      case 'swing': {
        // cleaver, fist, boot, and now and then whatever comes out of the sack first
        const move = BRAWL[this.blow++ % BRAWL.length];
        if (move !== 'fling') { this.play(move, 0.26); this.hit('swing', e.amount, false, move); }
        else if (evs.some((x) => x.t === 'kill')) { this.play('cut', 0.26); this.hit('swing', e.amount, false, 'cut'); }
        else { this.play('fling', 0.3); this.toss(JUNK[Math.floor(Math.random() * JUNK.length)], 0.17, 0.5); this.later(0.17, () => this.hit('swing', e.amount, false, 'fling')); }
        break;
      }
      case 'cast': {
        const name = e.id === 'core' ? CORE.name : SKILLS[e.id].name;
        const [move, least] = MOVES[e.id]; this.play(move, Math.max(e.time, least));
        this.wind(e.id, e.time);
        const p = this.heroAt; p.x -= 0.2; this.number(name, e.id === 'core' ? 'call core' : 'call', p, 2.55);
        break;
      }
      case 'land': this.hit(e.id, e.amount, e.flare); break;
      case 'burn': if (this.foe) this.number(`${e.amount}`, 'burn', this.foeAt, 0.8); break;
      case 'heal': { this.art.coil(this.heroAt, MINT, 0.75, 2.1, 0.9); this.art.seal('ward', this.heroAt, 2.2, MINT, 1.2, 0.9); this.number(`+${e.amount}`, 'heal', this.heroAt, 2.2); const p = this.heroAt; for (let i = 0; i < 16; i++) this.sparks.add(p.x + (Math.random() - 0.5) * 1.3, p.y + Math.random(), p.z + 0.2, 0, 1 + Math.random(), 0, MINT, 1.8, 0.08, 0.9, 0); break; }
      case 'foeSwing': this.struck(e.amount, false, e.blocked); break;
      case 'foeHeavy': this.struck(e.amount, true, e.blocked); break;
      case 'foeCast': { const p = this.foeAt; this.omen(e.kind); this.number(e.name, `call ${e.kind}`, p, Math.min(3.1, (this.foe?.tall ?? 1.5) + 0.35)); break; }
      case 'foeDrain': { const h = this.heroAt, p = this.foeAt; for (let i = 0; i < 5; i++) { const a = h.clone(), b = p.clone(); a.y += 0.5 + Math.random() * 0.8; b.y += (this.foe?.tall ?? 1.5) * 0.6; const c = a.clone().lerp(b, 0.5); c.y += 0.5 + Math.random(); c.z += Math.random() * 2 - 1; this.art.streak(a, b, VIOLET, { c, time: 0.55, len: 0.5, w: 0.06, wait: i * 0.06 }); } this.hero.flash(0xc070ff, 0.45); this.number(`-${e.amount}`, 'ouch', h, 2); for (let i = 0; i < 12; i++) this.sparks.add(h.x + 0.2, h.y + 0.6 + Math.random(), h.z + 0.2, (p.x - h.x) * 2, 0.4 + Math.random(), (p.z - h.z) * 2, VIOLET, 3, 0.1, 0.5, 0); break; }
      case 'broken': { const p = this.foeAt; this.number('Broken!', 'block', p, 2.2); { const m = p.clone(); m.y += 1; this.art.burst(m, VIOLET, 16, 2.6, 0.07); this.art.punch(0.5); } this.spray(26, p.x, p.y + 1.2, p.z + 0.4, VIOLET, 3, 5, 0.1, 0.6); break; }
      case 'stagger': if (this.foe) { this.number(e.perfect ? 'Perfect stagger!' : 'Staggered!', 'word', this.foeAt, Math.min(2.8, this.foe.tall)); this.shake = Math.max(this.shake, 0.3); } break;
      case 'kill': this.later(0.08, () => this.fell(e.gold)); break;
      case 'level': this.later(0.5, () => { const p = this.heroAt; this.art.seal('toll', p, 3, GOLD, 1.6); this.art.coil(p, GOLD, 0.8, 2.6, 1); this.spray(36, p.x, p.y + 0.6, p.z, GOLD, 2.4, 4, 0.08, 1.1, 4); this.number(`Level ${e.level}`, 'word', p, 2.6); }); break;
      case 'down': this.play('down', 2.4); this.hurtFx = 1; if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.later(2, () => { this.ringX = null; this.world.showRing(null); }); break;
    }
  }
  approachBoss() { if (!calm) { this.shot = [-1.05, 0.17, 0]; this.shotAt = this.t; } this.ringX = this.x + 7.9; this.world.showRing(this.ringX); if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.walking = true; }
  /** Lasting conditions come from the state every frame, so they can never drift from the rules. */
  setFight(e: State['enemy']) {
    this.burning = !!e && e.burn > 0; this.stunned = !!e && e.stagger > 0; this.slowed = !!e && e.slow > 0;
    const c = e?.cast ? FOES[e.id].casts[e.cast.i] : null;
    this.windup = c ? 1 : 0; this.channel = c?.kind === 'channel';
  }

  /** The first two beats of a skill: gather light, mark the ground. */
  private wind(id: SkillId | 'core', time: number) {
    const lamp = this.heroAt; lamp.y += 2.1; const p = this.foeAt, hand = this.heroAt; hand.y += 1;
    if (id === 'core') { this.art.gather(lamp, GOLD, 0.55, 18, 3); this.art.seal('toll', p, 4.6, GOLD, 2.2, 1.7); this.art.punch(0, 0.75, 0.6); }
    // thrown things leave the hand in time to arrive as the blow lands
    else if (id === 'kindle') { const fly = Math.min(0.26, time * 0.58); this.later(time - fly, () => this.toss('bottle', fly, 0.9)); }
    else if (id === 'frost') { const fly = Math.min(0.26, time * 0.4); this.later(time - fly, () => this.toss('trap', fly, 0.7)); }
    else if (id === 'bonk') for (let i = 0; i < 4; i++) this.later(i * time * 0.22, () => { const p = this.heroAt; this.spray(4, p.x - this.dir.x * 0.4, p.y + 0.1, p.z - this.dir.y * 0.4, DUST, 0.45, 2, 0.1, 0.45); });
    else if (id === 'snack') for (let i = 0; i < 4; i++) { const a = hand.clone(), b = hand.clone(); a.x += Math.random() * 0.8 - 0.4; b.x += Math.random() * 0.8 - 0.4; b.y += 0.5; const c = a.clone(); c.y += 1; c.x += 0.7; this.art.streak(a, b, WAX, { c, time: 0.3, len: 0.6, w: 0.03, wait: i * 0.12 }); }
    else if (id === 'guard') { hand.x += this.dir.x * 0.5; hand.z += this.dir.y * 0.5; this.art.gather(hand, ICE, 0.25, 8, 1.2); this.art.seal('ward', this.heroAt, 2.1, ICE, 0.9, 1.1); }
  }
  /** Throw something from the sack at the foe. */
  private toss(id: Prop, time: number, arc: number) {
    const from = this.heroAt, to = this.foeAt; from.y += 1.4; to.y += id === 'trap' ? 0.05 : Math.min(1.1, (this.foe?.tall ?? 1.5) * 0.45);
    const a = this.item(id); this.flights = this.flights.filter((f) => f.a !== a); this.flights.push({ a, from, to, t: 0, time: Math.max(0.05, time), arc }); a.mesh.visible = true;
  }
  private item(id: Prop) {
    let a = this.items.get(id);
    if (!a) { this.items.set(id, a = new Actor(new Puppet(prop(id)))); a.mesh.visible = false; this.scene.add(a.mesh); }
    return a;
  }
  private items = new Map<Prop, Actor>();
  private flights: { a: Actor; from: THREE.Vector3; to: THREE.Vector3; t: number; time: number; arc: number }[] = [];
  private leap = 0; private blow = 0; private shut = 0;
  private things(dt: number, sun: number, draw: boolean) {
    const pose = { t: this.t, anim: 'fly', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 };
    for (const f of this.flights) {
      const k = Math.min(1, (f.t += dt) / f.time); f.a.mesh.position.lerpVectors(f.from, f.to, k); f.a.mesh.position.y += Math.sin(k * Math.PI) * f.arc;
      f.a.face(this.yaw, sun); f.a.puppet.draw(this.gl, this.turn - this.yaw, pose); f.a.mesh.visible = k < 1;
    }
    this.flights = this.flights.filter((f) => f.t < f.time);
    // The trap stays shut on the foe's foot for as long as the rules say the foe is slowed.
    const a = this.items.get('trap'); if (!a || this.flights.some((f) => f.a === a)) return;
    a.mesh.visible = this.slowed && !!this.foe; this.shut = a.mesh.visible ? Math.min(1, this.shut + dt * 9) : 0;
    if (!a.mesh.visible) return;
    const p = this.foeAt; a.mesh.position.set(p.x - this.dir.x * 0.35 + Math.sin(this.yaw) * 0.45, p.y + 0.05, p.z - this.dir.y * 0.35 + Math.cos(this.yaw) * 0.45); a.face(this.yaw, sun);
    if (draw) a.puppet.draw(this.gl, this.turn - this.yaw, { ...pose, anim: 'shut', k: this.shut });
  }
  /** A foe's big move is marked where it will land: red under the Merchant, violet under the foe. */
  private omen(kind: 'heavy' | 'channel') {
    const boss = this.foe?.boss, from = this.foeAt; from.y += (this.foe?.tall ?? 1.5) * 0.6;
    if (kind === 'heavy') { this.art.seal('ward', this.heroAt, boss ? 4.2 : 2.6, WAX, boss ? 2 : 1.6, 1); this.art.gather(from, WAX, 1, 12, 2.4); }
    else { this.art.seal('ward', this.foeAt, boss ? 5.5 : 3.2, VIOLET, boss ? 4 : 2.6, 1.3); this.art.gather(from, VIOLET, 1.6, 22, 3); }
  }
  private ripple(p: THREE.Vector3, c: THREE.Color, k: number) { this.ringFx.position.copy(p).add(new THREE.Vector3(0, 0.12, 0)); this.ringFx.material.color.copy(c).multiplyScalar(2.2); this.ringFx.userData.k = k; this.fx.ring = 0; }
  private hit(id: SkillId | 'core' | 'swing', amount: number, flare: boolean, move: HeroAnim = 'cut') {
    const foe = this.foe, p = this.foeAt, h = this.heroAt, mid = foe ? Math.min(1.4, foe.tall * 0.5) : 0.8;
    if (id === 'guard' || id === 'snack') return;
    if (id === 'frenzy') {
      this.play('tantrum', 0.7); this.hero.flash(0xff6030, 0.5); this.art.seal('crack', h, 3, EMBER, 1.2, 1.2); this.art.punch(0.3); this.shake = Math.max(this.shake, 0.25);
      this.spray(26, h.x, h.y + 0.1, h.z, DUST, 0.45, 3.6, 0.12, 0.7, 3);
      // steam, both ears
      for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, a = h.clone(); a.y += 1.5; const b = a.clone(); b.x += s * Math.cos(this.yaw) * (0.8 + Math.random() * 0.6); b.z -= s * Math.sin(this.yaw) * (0.8 + Math.random() * 0.6); b.y += 0.3 + Math.random() * 0.6; this.art.streak(a, b, WHITE, { time: 0.3, len: 0.6, w: 0.09, wait: i * 0.05 }); }
      return;
    }
    if (id === 'swing') {
      this.lunge = move === 'fling' ? 0 : 1;
      if (move === 'cut' || move === 'cutUp') {
        this.fx.slash = 0; this.slash.position.set(h.x * 0.3 + p.x * 0.7 + Math.sin(this.yaw) * 0.9, h.y + 1, h.z * 0.3 + p.z * 0.7 + Math.cos(this.yaw) * 0.9);
        this.slash.scale.setScalar(0.8); this.slash.rotation.z = (Math.random() - 0.5) * 0.9; this.slash.material.color.set(0xcfeeff).multiplyScalar(0.9);
      } else { const m = p.clone(); m.x -= this.dir.x * 0.4; m.z -= this.dir.y * 0.4; m.y += move === 'kick' ? 0.5 : mid; this.art.burst(m, SAND, 7, 0.9, 0.05, 0.2); this.spray(6, m.x, m.y, m.z + 0.2, DUST, 0.45, 2.6, 0.08, 0.4); }
    }
    if (id === 'bonk') {
      // skull first, at a run
      this.play('butt', 0.42); this.lunge = 1; this.leap = 1;
      const m = p.clone(); m.x -= this.dir.x * 0.4; m.z -= this.dir.y * 0.4; m.y += mid;
      this.art.burst(m, GOLD, 20, 2.3, 0.08, 0.4); this.art.burst(m, WHITE, 8, 1.2, 0.12, 0.2); this.art.seal('crack', p, 4.2, SAND, 1.2, 1); this.ripple(p, SAND, 0.8); this.art.punch(0.7); this.pulse(m, 0xffd080, 14); this.shake = Math.max(this.shake, 0.45);
      this.spray(22, p.x, p.y + 0.1, p.z + 0.4, DUST, 0.45, 3.8, 0.12, 0.6);
      for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.28; this.sparks.add(m.x, m.y + 0.4, m.z + 0.2, Math.cos(q) * 1.6, 2 + Math.random(), Math.sin(q) * 1.6, GOLD, 2.6, 0.13, 0.8, 5); }
    }
    if (id === 'gale') {
      const a = h.clone(); a.y += 0.9; a.x += this.dir.x * 0.8; a.z += this.dir.y * 0.8;
      for (let i = 0; i < 12; i++) { const b = p.clone(); b.y += 0.2 + Math.random() * 1.8; b.x += this.dir.x * 1.5 - this.dir.y * (Math.random() * 2.4 - 1.2); b.z += this.dir.y * 1.5 + this.dir.x * (Math.random() * 2.4 - 1.2); const c = a.clone().lerp(b, 0.5); c.y += Math.random() * 0.8 - 0.2; this.art.streak(a, b, i % 3 ? SAND : WHITE, { c, time: 0.32, len: 0.5, w: 0.04 + Math.random() * 0.05, wait: i * 0.018 }); }
      for (let i = 0; i < 16; i++) { const v = 4 + Math.random() * 4; this.sparks.add(a.x, a.y, a.z, this.dir.x * v, Math.random() * 1.6 - 0.2, this.dir.y * v, i % 2 ? DUST : EMBER, i % 2 ? 0.45 : 2, 0.09, 0.45, 1); }
      this.art.punch(0.25);
    }
    if (id === 'kindle') {
      // glass, then oil, then regret
      const m = p.clone(); m.y += mid; this.art.burst(m, EMBER, 16, 2.1, 0.08, 0.4); this.art.seal('crack', p, 3.2, EMBER, 2.2, 1.6);
      for (let i = 0; i < 14; i++) { const q = Math.random() * 6.28, v = 2 + Math.random() * 2.5; this.sparks.add(m.x, m.y, m.z + 0.2, Math.cos(q) * v, 1 + Math.random() * 2.5, Math.sin(q) * v, i % 2 ? TEAL : EMBER, 1.3, 0.08, 0.6, 8); }
      for (let i = 0; i < 14; i++) { const q = Math.random() * 6.28, r = Math.random() * 0.9, b = new THREE.Vector3(p.x + Math.cos(q) * r, p.y, p.z + Math.sin(q) * r), e = b.clone(); e.y += 1.3 + Math.random() * 1.7; e.x += Math.random() * 0.8 - 0.4; this.art.streak(b, e, EMBER, { time: 0.4 + Math.random() * 0.3, len: 0.6, w: 0.11, wait: Math.random() * 0.3 }); }
      this.pulse(p, 0xff7020, 30); this.art.punch(0.3);
    }
    if (id === 'sand') { this.play('fling', 0.3); for (let i = 0; i < 34; i++) { const v = 4 + Math.random() * 5; this.sparks.add(h.x + this.dir.x * 0.6, h.y + 0.9, h.z + this.dir.y * 0.6 + 0.2, this.dir.x * v, 0.5 + Math.random() * 2.4, this.dir.y * v + (Math.random() - 0.5) * 1.5, SAND, 0.5, 0.07, 0.5, 5); } }
    if (flare) { { const m = p.clone(); m.y += mid; this.art.burst(m, EMBER, 20, 3.4, 0.08, 0.5); this.art.seal('crack', p, 5, EMBER, 1.6, 2.2); this.art.punch(0.6, 0.5, 0.25); } this.spray(46, p.x, p.y + mid, p.z + 0.3, EMBER, 3.4, 6, 0.14, 0.7, 2); this.ripple(p, EMBER, 1); this.pulse(p, 0xff7020, 28); this.shake = Math.max(this.shake, 0.2); }
    if (id === 'frost') { const m = p.clone(); m.y += 0.3; this.art.burst(m, WHITE, 12, 1.5, 0.07, 0.25); this.art.seal('crack', p, 3, SAND, 1.1, 0.9); this.art.punch(0.35); this.shake = Math.max(this.shake, 0.28); this.spray(18, p.x, p.y + 0.2, p.z + 0.5, GOLD, 2.2, 3.6, 0.07, 0.5, 7); this.spray(10, p.x, p.y + 0.1, p.z + 0.4, DUST, 0.45, 2.6, 0.11, 0.5); }
    if (id === 'core') {
      // Lampburst: the lantern pays the whole bill at once, in coin, from a height
      this.art.hail(p, GOLD, 18, 0.5); this.art.punch(0.4, 0.85, 0.75); this.pulse(p, 0xffb040, 16);
      this.art.after(0.62, () => { const m = p.clone(); m.y += 0.4; this.art.burst(m, GOLD, 26, 4.4, 0.07, 0.55); this.art.seal('crack', p, 5.5, GOLD, 1.8, 1.4); this.art.punch(0.45); this.spray(60, p.x, p.y + mid, p.z + 0.4, GOLD, 3.4, 6.5, 0.1, 1.1, 6); this.pulse(p, 0xffa030, 30); this.shake = Math.max(this.shake, 0.55); this.foe?.flash(0xffe0a0, 0.6); });
    }
    if (foe) { foe.flash(0xd8d0c0, id === 'swing' ? 0.3 : 0.5); this.spray(6, p.x - 0.3, p.y + mid, p.z + 0.3, WHITE, 1.8, 3, 0.07, 0.35); this.number(`${amount}`, id === 'bonk' || id === 'core' || flare ? 'big' : 'hit', p, mid + 0.7); }
  }
  private pulse(p: THREE.Vector3, c: number, k: number) { this.burst.position.set(p.x, p.y + 1.3, p.z + 1.2); this.burst.color.set(c); this.burst.intensity = k; }
  private struck(amount: number, heavy: boolean, blocked: boolean) {
    const h = this.heroAt;
    this.foeLunge = 1;
    if (blocked) { this.hero.flash(0x9fe8ff, 0.5); this.spray(heavy ? 30 : 12, h.x + this.dir.x * 0.7, h.y + 1.1, h.z + this.dir.y * 0.7 + 0.2, ICE, 2.6, heavy ? 5 : 3, 0.08, 0.45, 5); this.number(heavy ? 'Parried' : 'Blocked', 'block', h, 2.2); if (heavy) { this.shake = 0.3; const m = h.clone(); m.y += 1; m.x += this.dir.x * 0.6; m.z += this.dir.y * 0.6; this.art.burst(m, ICE, 22, 3, 0.09); this.art.seal('ward', h, 3, ICE, 1, 2); this.art.punch(0.45); } return; }
    this.later(0.06, () => { this.hero.flash(0xff4030, heavy ? 0.7 : 0.45); this.play('hurt', 0.22); this.number(`-${amount}`, heavy ? 'ouch big' : 'ouch', h, 2.1); this.hurtFx = Math.max(this.hurtFx, heavy ? 0.8 : 0.08); if (heavy) { this.shake = 0.45; const m = h.clone(); m.y += 0.8; this.art.burst(m, WAX, 20, 3, 0.1); this.art.seal('crack', h, 3.6, WAX, 1.3, 1.4); this.art.punch(0.45); } });
  }
  private fell(gold: number) {
    if (!this.foe) return;
    const p = this.foeAt, big = this.foe.boss;
    this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; this.burning = false;
    this.spray(big ? 120 : 22, p.x, p.y + 0.7, p.z + 0.2, GOLD, 1.5, big ? 7 : 3.6, 0.09, big ? 1.6 : 0.9, 6);
    if (big) { this.shake = 0.6; this.ripple(p, GOLD, 2); this.pulse(p, 0xffc860, 80); }
    this.later(0.2, () => this.number(`+${gold} gold`, 'gold', p, 1.1));
  }

  frame(dt: number) {
    if (this.stale) this.fit();
    const raw = dt; dt = Math.min(dt, 0.05); this.t += dt;
    const { t, hero, foe } = this;
    for (const k of this.timers.filter((k) => k.t <= t)) k.f();
    this.timers = this.timers.filter((k) => k.t > t);
    if (this.walking) this.x += SPEED * Math.min(raw, 0.25);

    // hero
    const at = this.heroAt, acting = t < this.anim.until, an = acting ? this.anim.name : this.walking ? 'walk' : 'idle';
    const swing = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
    const [rx, rz] = roadDir(this.x), sun = Math.atan2(this.sun.position.x - this.sun.target.position.x, this.sun.position.z - this.sun.target.position.z);
    this.turn = swing(this.turn, foe ? Math.atan2(this.dir.x, this.dir.y) : Math.atan2(rx, rz), 1 - Math.exp(-dt * 9));
    this.lunge = Math.max(0, this.lunge - dt * (this.leap ? 2.6 : 5)); hero.u.flash.value = Math.max(0, hero.u.flash.value - dt * 5);
    const reach = Math.sin(this.lunge * Math.PI) * (this.leap ? 1.15 : 0.45); if (!this.lunge) this.leap = 0;
    hero.mesh.position.set(at.x + this.dir.x * reach, at.y + (this.ringX !== null && Math.abs(at.x - this.ringX) < 4.3 ? 0.12 : 0.02), at.z + this.dir.y * reach);
    hero.face(this.yaw, sun);
    // Redrawn at the pace of hand-made animation: it reads as pixel art and costs a fraction.
    const beat = Math.floor(t * 13), draw = beat !== this.drawn; this.drawn = beat;
    if (draw) hero.puppet.draw(this.gl, this.turn - this.yaw, { t, anim: an, k: acting ? (t - this.anim.from) / (this.anim.until - this.anim.from) : 0, walk: this.x * 3.6, windup: 0, stun: 0, attack: 0 });

    // foe
    this.foeLunge = Math.max(0, this.foeLunge - dt * 3.2);
    if (foe) {
      const p = this.foeAt, { boss, tall } = foe, age = t - foe.born, m = foe.mesh, w = this.windup;
      this.wound += ((this.stunned ? 0 : w) - this.wound) * (1 - Math.exp(-dt * 8)); this.dazed += (+this.stunned - this.dazed) * (1 - Math.exp(-dt * 10));
      const drop = boss ? Math.max(0, 1 - age / 0.42) ** 2 * 7 : 0, away = boss ? 0 : Math.max(0, 1 - age / 0.45) * 3.4;
      const push = away + (w ? Math.sin(t * 50) * 0.02 : 0) - Math.sin(this.foeLunge * Math.PI) * (boss ? 0.8 : 0.65), sq = boss && age > 0.42 ? Math.max(0, 0.7 - age) * 0.6 : 0;
      m.position.set(p.x + this.dir.x * push, p.y + drop, p.z + this.dir.y * push); m.scale.set(1 + sq, 1 - sq, 1);
      foe.face(this.yaw, sun);
      if (draw) foe.puppet.draw(this.gl, this.foeYaw(foe.id), { t, anim: away > 0 ? 'walk' : 'idle', k: 0, walk: t * 13, windup: this.wound, stun: this.dazed, attack: this.foeLunge > 0 ? 1 - this.foeLunge : 0 });
      foe.u.flash.value = Math.max(0, foe.u.flash.value - dt * 5.5);
      if (w && !this.stunned) { if (this.channel) foe.u.tint.value.setRGB(0.55, 0.2, 1); else foe.u.tint.value.setRGB(1, 0.16, 0.05); foe.u.flash.value = Math.max(foe.u.flash.value, 0.05 + 0.04 * Math.sin(t * 16)); }
      if (this.channel && w && Math.random() < dt * 40) { const q = Math.random() * 6.28; this.sparks.add(p.x + Math.cos(q) * 2, p.y + 1.5 + Math.sin(q) * 2, p.z + 0.3, -Math.cos(q) * 3, -Math.sin(q) * 3, 0, VIOLET, 3, 0.1, 0.6, 0); }
      if (this.burning && Math.random() < dt * 46) this.sparks.add(p.x + (Math.random() - 0.5) * tall * 0.8, p.y + Math.random() * tall * 0.7, p.z + 0.35, (Math.random() - 0.5) * 0.5, 1.4 + Math.random() * 1.6, 0, EMBER, 3, 0.13, 0.6, -1.5);
      if (this.stunned && Math.random() < dt * 14) this.sparks.add(p.x + (Math.random() - 0.5) * 1.2, p.y + Math.min(3, tall * 1.05), p.z + 0.2, 0, 0.7, 0, GOLD, 2.6, 0.1, 0.5, 0);
    }
    for (const c of this.corpses) { c.t += dt; c.a.u.gone.value = c.t * 1.7; c.a.u.flash.value = Math.max(0, 0.5 - c.t); c.a.face(this.yaw, sun); if (c.t > 0.7) { this.scene.remove(c.a.mesh); c.a.dispose(); } }
    this.corpses = this.corpses.filter((c) => c.t <= 0.7);
    if (this.walking && Math.random() < dt * 9) this.sparks.add(at.x - rx * 0.2, at.y + 0.08, at.z + 0.1, -0.5, 0.7, 0, DUST, 0.8, 0.08, 0.5, 1);

    this.things(dt, sun, draw);

    // one-shot effects
    const fx = this.fx; fx.slash += dt / 0.22; fx.ring += dt / 0.55;
    this.slash.rotation.y = this.yaw; this.slash.visible = fx.slash < 1; this.slash.material.opacity = 1 - fx.slash;
    this.ringFx.visible = fx.ring < 1; this.ringFx.material.opacity = 1 - fx.ring; this.ringFx.scale.setScalar(0.6 + (1 - (1 - fx.ring) ** 2) * 4.6 * (this.ringFx.userData.k ?? 1));
    this.sparks.update(dt); this.art.update(dt);

    // camera
    const boss = foe?.boss || (this.ringX !== null && !this.walking), narrow = Math.min(1.6, Math.max(1, 0.86 / this.cam.aspect)) * (this.cam.aspect > 1 ? 1.12 : 1), snap = t < 0.1 || this.look.x === 0;
    const ahead = foe ? this.gap * (foe.boss ? 0.62 : 0.5) : 0.7, look = this.look, e = snap ? 1 : 1 - Math.exp(-dt * 3), slow = snap ? 1 : 1 - Math.exp(-dt * 1.1);
    const dx = foe ? this.dir.x : rx, dz = foe ? this.dir.y : rz;
    if (Math.abs(look.x - at.x) > 9) look.set(at.x, 1.25, at.z);
    look.x += (at.x + dx * ahead - look.x) * e; look.z += (at.z + dz * ahead - 0.2 - look.z) * e; look.y += (at.y + 1.05 + (boss ? 0.6 : 0) - look.y) * e;
    this.zoom += ((boss ? 1.5 : 1) * narrow - this.zoom) * e;
    // Swing gently to the current shot and keep breathing round it. Wide screens see further to the side, so they turn less.
    const wide = this.cam.aspect > 1 ? 0.8 : 1, sway = calm ? 0 : 1;
    this.yaw += ((calm ? -0.4 : this.shot[0]) * wide + Math.sin(t * 0.21) * 0.1 * sway - this.yaw) * slow;
    this.pitch += ((calm ? 0.36 : this.shot[1]) + Math.sin(t * 0.17 + 1) * 0.025 * sway - this.pitch) * slow;
    this.shake = Math.max(0, this.shake - dt * 1.4); this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6);
    const sh = calm ? 0 : this.shake * 0.22, dist = 9.7 * this.zoom, flatD = Math.cos(this.pitch) * dist, right = Math.sin(t * 61) * sh, lift = Math.sin(t * 47) * sh;
    this.cam.position.set(look.x + Math.sin(this.yaw) * flatD + Math.cos(this.yaw) * right, look.y + Math.sin(this.pitch) * dist + lift, look.z + Math.cos(this.yaw) * flatD - Math.sin(this.yaw) * right);
    this.cam.rotation.set(-this.pitch, this.yaw, 0, 'YXZ');

    const fog = this.scene.fog as THREE.Fog; fog.near = dist + 3; fog.far = dist + 30;

    // time of day
    this.phase = (this.phase + dt / DAY_S) % 1;
    const i = Math.max(0, SKY.findIndex((k) => k.at > this.phase) - 1), a = SKY[i], b = SKY[i + 1], k = (this.phase - a.at) / (b.at - a.at), mix = (p: number, q: number) => p + (q - p) * k;
    this.night = mix(a.night, b.night);
    this.sun.color.lerpColors(a.sun, b.sun, k); this.sun.intensity = mix(a.si, b.si);
    this.amb.color.lerpColors(a.amb, b.amb, k); this.amb.groundColor.lerpColors(a.gnd, b.gnd, k); this.amb.intensity = mix(a.ai, b.ai);
    const el = mix(a.el, b.el), sx = Math.round(look.x * 4) / 4;
    this.sun.target.position.set(sx + 1, 0, -3); this.sun.position.set(sx + 1 - Math.cos(el) * 24, Math.sin(el) * 32, -3 + Math.cos(el) * 15);
    const su = this.sky.material.uniforms; su.top.value.lerpColors(a.top, b.top, k); su.low.value.lerpColors(a.low, b.low, k); su.night.value = this.night; su.t.value = t; this.sky.position.copy(this.cam.position);
    (this.scene.fog as THREE.Fog).color.copy(su.low.value).lerp(su.top.value, 0.2);
    this.world.update(look.x, t, this.night, this.sun.color);
    this.lamp.position.set(at.x - 0.7, at.y + 2.1, at.z + 0.9); this.lamp.intensity = (0.2 + this.night * 3.2) * (0.95 + Math.sin(t * 11) * 0.05);
    hero.u.glow.value = 0.35 + this.night * 0.55; if (foe) foe.u.glow.value = 0.35 + this.night * 0.55;
    const near = [...this.world.lamps].sort((p, q) => Math.abs(p.x - look.x) - Math.abs(q.x - look.x));
    this.posts.forEach((l, n) => { l.position.copy(near[n]); l.intensity = this.night * 13; });
    this.burst.intensity *= Math.exp(-dt * 7);

    // motes by day, fireflies by night
    const seed = this.motes.userData.seed as Float32Array, mp = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let n = 0; n < mp.count; n++) { const s0 = seed[n * 3], s1 = seed[n * 3 + 1], s2 = seed[n * 3 + 2]; mp.setXYZ(n, look.x - 9 + ((((s0 * 18 + t * (0.15 + s1 * 0.2) - look.x) % 18) + 18) % 18), 0.3 + s1 * 3.4 + Math.sin(t * 0.7 + s0 * 20) * 0.35, -6 + s2 * 11 + Math.sin(t * 0.5 + s1 * 20) * 0.5); }
    mp.needsUpdate = true;
    const mm = this.motes.material as THREE.PointsMaterial; mm.color.setRGB(1, 0.85, 0.5).lerp(new THREE.Color(1.5, 2.2, 0.5), this.night); mm.opacity = 0.4 + this.night * 0.55 * (0.7 + 0.3 * Math.sin(t * 2.4));
    this.shafts.position.set(look.x, 0, look.z); this.shafts.rotation.y = this.yaw;
    this.shafts.children.forEach((m, n) => { const u = ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; u.k.value = (1 - this.night) * (0.055 + 0.03 * Math.sin(t * 0.4 + n * 2)); u.c.value = this.sun.color; });

    this.gl.info.reset();
    this.post.render(this.scene, this.cam, dist, this.night, this.hurtFx, calm ? 0 : this.art.zoom, this.art.dim, new THREE.Vector3(at.x + (foe ? this.dir.x * this.gap * 0.8 : 0), at.y + 1, at.z + (foe ? this.dir.y * this.gap * 0.8 : 0)).project(this.cam));

    // Hold the frame rate by giving up resolution first; pixel art forgives it.
    if (raw < 0.2) this.ms += (raw * 1000 - this.ms) * 0.04;
    if (t > 3 && this.ms > 23 && this.scaleK > 0.5 && ++this.slow > 50) { this.scaleK = Math.max(0.5, this.scaleK * 0.82); this.slow = 0; this.ms = 16; this.resize(); }
  }

  /** For screenshots and tests. */
  setPhase(p: number) { this.phase = p; }
  setShot(yaw: number, pitch: number, facing = 0) { this.shot = [yaw, pitch, facing]; this.shotAt = this.t + 1e3; }
  get stats() { return { ms: this.ms, scale: this.scaleK, tris: this.gl.info.render.triangles, calls: this.gl.info.render.calls }; }
}
