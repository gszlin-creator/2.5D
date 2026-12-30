import * as THREE from 'three';
import type { Event, State } from '../sim/engine';
import { CORE, type FoeId, FOES, JOBS, REGIONS, type RegionId, SKILLS, type SkillId, type WorkId, regionAt } from '../sim/data';
import { trim } from './rig';
import { BEASTS } from './beasts';
import { Fx } from './fx';
import { merchant } from './merchant';
import { Post } from './post';
import { type Heavy, heavy, JUNK, prop, type Prop, STOCK } from './props';
import { type Light, LOOKS } from './regions';
import { FOOT, Puppet, still } from './rig';
import { Loose } from './loose';
import { type Site, SITES } from './sites';
import { Papers, Receipt } from './spectacle';
import { paintSurfaces } from './surface';
import { crescent, ringTex, softGlow } from './textures';
import { World, height, roadDir, roadZ } from './world';

type HeroAnim = 'idle' | 'walk' | 'scuttle' | 'startle' | 'stand' | 'ready' | 'cut' | 'cutUp' | 'guard' | 'cast' | 'mend' | 'hurt' | 'down' | 'jab' | 'kick' | 'charge' | 'butt' | 'lob' | 'lobTrap' | 'fling' | 'pump' | 'tantrum' | 'haul' | 'hone' | 'fish' | 'hook' | 'dig' | 'hammer';
/** How he passes the time between skills. */
const BRAWL: HeroAnim[] = ['cut', 'jab', 'cutUp', 'kick', 'cut', 'fling', 'jab'];
const SPEED = 2.5;
/** The way between two foes, a piece at a time: how he goes, for how long, at how many times his usual speed. Each comes to about two seconds. */
const WAYS: ['scuttle' | 'walk' | 'idle', number, number][][] = [
  [['scuttle', 0.45, 1.1], ['walk', 1.05, 1.35], ['idle', 0.3, 0], ['scuttle', 0.4, 1.1]],
  [['walk', 1.3, 1.3], ['idle', 0.35, 0], ['scuttle', 0.5, 1.1]],
  [['idle', 0.25, 0], ['scuttle', 0.7, 1.2], ['walk', 1.2, 1.3]],
];
/** How far his legs turn over for each step of road. */
const STEPS = { scuttle: 7.6, walk: 2.7, idle: 0 };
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
const MOVES: Record<SkillId | 'core', [HeroAnim, number]> = { core: ['haul', 0.85], bonk: ['charge', 0.15], kindle: ['lob', 0.3], frost: ['lobTrap', 0.3], sand: ['fling', 0.15], gale: ['pump', 0.6], snack: ['mend', 0.15], guard: ['guard', 0.9], frenzy: ['tantrum', 0.2],
  coals: ['lob', 0.35], skulls: ['fling', 0.6], sharpen: ['hone', 0.8], bite: ['charge', 0.15], anchor: ['haul', 0.85], rummage: ['haul', 0.9] };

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

/** Time down here is kept by lamps: lit, turned down, out, and lit again. night: how dark, si and ai: key and fill strength. */
const CYCLE = [
  { at: 0, lamps: 1, night: 0.45, si: 1.9, ai: 1.0, el: 0.62 },
  { at: 0.5, lamps: 1, night: 0.45, si: 1.9, ai: 1.0, el: 0.5 },
  { at: 0.62, lamps: 0.45, night: 0.72, si: 1.3, ai: 0.9, el: 0.42 },
  { at: 0.72, lamps: 0, night: 1, si: 0.95, ai: 1.0, el: 0.7 },
  { at: 0.92, lamps: 0, night: 1, si: 0.95, ai: 1.0, el: 0.75 },
  { at: 1, lamps: 1, night: 0.45, si: 1.9, ai: 1.0, el: 0.62 },
];
type Air = Record<keyof Light | 'spore', THREE.Color>;
const air = (l: Light, spore: string): Air => ({ key: new THREE.Color('#' + l.key), top: new THREE.Color('#' + l.top), low: new THREE.Color('#' + l.low), amb: new THREE.Color('#' + l.amb), gnd: new THREE.Color('#' + l.gnd), spore: new THREE.Color('#' + spore) });
const AIR = Object.fromEntries(REGIONS.map(({ id }) => [id, { lit: air(LOOKS[id].lit, LOOKS[id].spore), out: air(LOOKS[id].out, LOOKS[id].spore) }])) as Record<RegionId, { lit: Air; out: Air }>;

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
  private burning = false; private slowed = false; private channel = false; private stunned = false; private air: Air = air(LOOKS.chapel.lit, LOOKS.chapel.spore);
  private papers = new Papers();
  /** Coins and rubble. A boss ring stands a step above the road. */
  private loose = new Loose((x, z) => (this.site ? this.site.spot.y : height(x, z) + (this.ringX !== null && Math.abs(x - this.ringX) < 4.3 ? 0.12 : 0.02)));
  private receipt = new Receipt((k) => { this.shake = Math.max(this.shake, k); this.stop = 0.06; });
  /** Something enormous on its way down. t runs from leaving the sack; land is when it arrives. */
  private drop: { a: Actor; t: number; land: number } | null = null; private heavies = new Map<Heavy, Actor>(); private used = 0; private flat = 0;
  /** ink: the picture as a woodcut. stop: time held still on a blow. snuff: the lamps go out for a boss. close: seconds the camera stays in tight. */
  private ink = 0; private inkHold = 0; private dye = new THREE.Color(); private stop = 0; private snuff = 0; private close = 0;
  private phase = 0.37;
  night = 0;
  /** Averaged frame time, for picking a resolution the device can hold. */
  private ms = 16; private scaleK = 1; private slow = 0; private size = { w: 0, h: 0 };

  constructor(private canvas: HTMLCanvasElement, private say: Say) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.info.autoReset = false; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.post = new Post(this.gl);
    paintSurfaces(this.gl); canvas.addEventListener('webglcontextrestored', () => paintSurfaces(this.gl));
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 70 });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,low;uniform float night,t;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 e=normalize(d);float a=atan(e.x,-e.z);vec2 p=floor(vec2(a*70.,e.y*95.));
          // no sky: a far vault, its ribs, and other people's lamps
          vec3 c=mix(low,top,smoothstep(-.03,.2,e.y));
          float rock=n(p*vec2(.11,.3))*.6+n(p*vec2(.35,.6))*.4;c*=.7+.6*floor(rock*5.)/4.;
          float rib=abs(fract(a*2.2+e.y*e.y*.8)-.5);c=mix(c,low*.55,step(rib,.035+.03*rock)*smoothstep(.0,.08,e.y)*.8);
          float s=h(p);float on=step(.9955,s)*smoothstep(-.02,.05,e.y)*(.5+.5*sin(t*.7+s*4e3));
          c+=mix(vec3(1.,.55,.18),vec3(.2,.9,.7),step(.5,h(p+7.)))*on*(.5+night);gl_FragColor=vec4(c,1.);}`,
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
    this.scene.add(this.world.group, this.hero.mesh, this.sun, this.sun.target, this.amb, this.lamp, ...this.posts, this.burst, this.sky, this.sparks.points, this.art.group, this.slash, this.ringFx, this.motes, this.shafts, this.papers.mesh, this.loose.group, this.cam);
    this.cam.add(this.receipt.mesh);
  }

  /** Takes effect with the next frame, so the picture never blinks while a phone is being folded. */
  resize() { this.stale = true; }
  /** How much of the right and bottom the controls lie over, in CSS pixels. The fight is framed in what is left. */
  inset(right: number, bottom: number) { if (this.under.right !== right || this.under.bottom !== bottom) { this.under = { right, bottom }; this.stale = true; } }
  private under = { right: 0, bottom: 0 };
  private stale = true;
  private fit() {
    this.stale = false;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.size = { w, h };
    const dpr = Math.min(devicePixelRatio || 1, 2) * this.scaleK;
    this.gl.setPixelRatio(1); this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    this.post.resize(Math.round(w * dpr), Math.round(h * dpr));
    const fw = Math.max(w * 0.35, w - this.under.right), fh = Math.max(h / 2, h - this.under.bottom);
    this.cam.aspect = fw / fh; this.cam.setViewOffset(fw, fh, 0, 0, w, h);
    this.sparks.scale.value = (fh * dpr) / 2 / Math.tan((this.cam.fov * Math.PI) / 360);
  }

  /** Where he is working, if he is not fighting. Built the first time it is wanted, and kept. */
  private site: Site | null = null; private job: WorkId | null = null; private toil = 0; private sites = new Map<WorkId, Site>();
  private settleIn(job: WorkId | null) {
    if (this.site) this.site.group.visible = false;
    this.loose.clear(); this.job = job; this.site = null; this.toil = 0; this.world.group.visible = true; this.world.host(null);
    if (!job) return;
    let site = this.sites.get(job); if (!site) { this.sites.set(job, site = SITES[job]()); this.scene.add(site.group); }
    this.site = site; site.group.visible = true; this.x = site.spot.x; this.turn = site.turn; this.dir.set(Math.sin(site.turn), Math.cos(site.turn));
    this.world.host(site.plot); this.world.group.visible = !!site.region; this.world.enter(site.region ?? 'pit', this.x, true); this.world.showRing(null, site.clear ? { x: site.spot.x, z: site.spot.z, r: site.clear } : undefined);
    this.anim.until = 0; this.look.x = 0; this.drawn = -1;
  }
  /** How far along the work is, 0..1 to the next haul. */
  setWork(k: number) { this.toil = k; }
  get working() { return !!this.job; }

  /** Put things where a loaded save says they are, with no effects. */
  restore(s: State) {
    const job = s.job && s.job !== 'fight' ? s.job : null, moved = job !== this.job; if (moved) { this.look.x = 0; this.shotAt = -9; this.turn = Math.PI / 2; }
    if (job) { if (moved) this.settleIn(job); this.loads = s.worked?.dig ?? 0; this.site?.wear?.(this.loads, false); this.walking = false; this.ringX = null; if (this.foe) { this.scene.remove(this.foe.mesh); this.foe.dispose(); this.foe = null; } this.timers = []; return; }
    if (this.job) this.settleIn(null);
    this.walking = s.mode === 'walk'; this.world.enter(regionAt(s.mile).id, this.x, true);
    this.ringX = s.bossRun ? this.x + (s.enemy ? 1.9 : 7.9) : null; this.world.showRing(this.ringX);
    if (this.foe) { this.scene.remove(this.foe.mesh); this.foe.dispose(); this.foe = null; }
    if (s.enemy) this.spawn(s.enemy.id);
  }

  /** One beat of high contrast, in the given ink. Never repeated quickly, and never shown to anyone who asked for less motion. */
  private woodcut(c: number, hold: number) { if (calm || this.ink > 0) return; this.dye.set(c); this.ink = 1; this.inkHold = hold; }
  private later(t: number, f: () => void) { this.timers.push({ t: this.t + t, f }); }
  private play(name: HeroAnim, t: number) { this.anim = { name, from: this.t, until: this.t + t }; }
  private spray(n: number, x: number, y: number, z: number, c: THREE.Color, boost: number, speed: number, size: number, life: number, gravity = 7) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(), k = speed * (0.4 + Math.random() * 0.8); this.sparks.add(x, y, z, Math.cos(a) * k * u, k * (0.3 + 0.7 * Math.random()), Math.sin(a) * k * u * 0.6, c, boost * (0.7 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), gravity); }
  }
  private get heroAt() { if (this.site) return this.site.spot.clone(); const z = roadZ(this.x); return new THREE.Vector3(this.x, height(this.x, z), z); }
  private sackV = new THREE.Vector3();
  private get sackAt() { const p = this.hero.mesh.position; return this.sackV.set(p.x - this.dir.x * 0.35, p.y + 1.25, p.z - this.dir.y * 0.35); }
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
  face() { return still(this.gl, merchant(), 0.3, { anim: 'stand' }, [44, 34, 42, 42]); }
  /** Cut-outs of him to paste over the menus. */
  poses() {
    const at = (yaw: number, pose: Parameters<typeof still>[3]) => trim(still(this.gl, merchant(), yaw, pose));
    return { idle: at(-0.35, { anim: 'stand' }), hone: at(0.8, { anim: 'cutUp', k: 0.55 }), swing: at(0.35, { anim: 'ready', k: 0.6 }), lamp: at(-0.4, { anim: 'cast', k: 0.6 }) };
  }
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
    // a boss puts the lamps out, arrives in the dark, and is presented
    if (boss) { this.snuff = 1; this.close = 1.9; this.art.seal('toll', this.foeAt, 7.5, WAX, 3, 1.6); this.art.punch(0, 0.9, 0.4); this.later(0.44, () => { this.art.dim = 0; this.pulse(this.foeAt, 0xffa080, 60); this.woodcut(0x7c1814, 0.26); this.stop = 0.12; const p = this.foeAt, m = p.clone(); m.y += 0.4; this.papers.toss(m, p.y, 20, 5.5); this.ripple(p, WAX, 2); this.art.seal('crack', p, 7, WAX, 1.8, 1.2); }); this.later(0.75, () => this.number(FOES[id].name, 'word', this.foeAt, 3)); }
    if (FOES[id].boss) this.later(0.42, () => { this.shake = 0.7; const p = this.foeAt; this.spray(40, p.x, p.y + 0.1, p.z + 0.4, DUST, 0.45, 4.5, 0.12, 0.8); });
    else { const p = this.foeAt; this.spray(16, p.x, p.y + 0.2, p.z, DUST, 0.7, 3, 0.1, 0.7); }
  }

  events(evs: Event[]) {
    for (const e of evs) switch (e.t) {
      case 'walk': this.later(0.35, () => { this.walking = true; this.way++; this.wayAt = 0; this.ringX = null; this.cut('walk'); }); break;
      case 'spawn': this.walking = false; this.spawn(e.id); this.play('startle', 0.42); break;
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
      case 'stagger': if (this.foe) { this.number(e.perfect ? 'Perfect stagger!' : 'Staggered!', 'word', this.foeAt, Math.min(2.8, this.foe.tall)); this.shake = Math.max(this.shake, e.perfect ? 0.5 : 0.35);
        // guard gone, and everything it was holding with it
        const p = this.foeAt, m = p.clone(); m.y += Math.min(1.6, this.foe.tall * 0.6); this.papers.toss(m, p.y, this.foe.boss ? 26 : 16, 5); this.spray(24, m.x, m.y, m.z + 0.2, GOLD, 2, 5, 0.09, 1.1, 8); this.art.burst(m, WHITE, 14, 2.6, 0.08, 0.3); this.art.punch(0.12); this.pulse(p, 0xd0fff0, 26); this.stop = 0.1; this.woodcut(0x1c6860, e.perfect ? 0.2 : 0.12); this.close = Math.max(this.close, 0.8); } break;
      case 'kill': this.later(0.08, () => this.fell(e.gold)); break;
      case 'spike': { const p = this.foeAt, m = p.clone(); m.y += 1; this.foe?.flash(0xffffff, 0.5); this.number(`${e.amount}`, 'hit', p, 1.8); this.art.burst(m, GOLD, 10, 1.6, 0.06); break; }
      case 'mark': this.later(0.5, () => { const p = this.heroAt; this.spray(18, p.x, p.y + 1, p.z, MINT, 1.8, 4, 0.08, 0.8, 4); this.number(`${SKILLS[e.id].name}: mark ${e.mark}`, 'word', p, 2.6); }); break;
      case 'eat': { const p = this.heroAt; this.number(`+${e.amount}`, 'heal', p, 2.2); this.spray(7, p.x + this.dir.x * 0.3, p.y + 1.35, p.z + 0.3, DUST, 1.1, 1.8, 0.07, 0.5, 6); break; }
      case 'haul': if (this.site) this.hauled(e.job, e.amount); break;
      case 'made': if (this.site) { const p = this.heroAt; this.art.seal('toll', p, 3, GOLD, 1.6); this.spray(40, p.x + 1.1, p.y + 1.2, p.z, GOLD, 2.6, 4.5, 0.08, 1, 5); this.pulse(p, 0xffc860, 14); this.number('Good as mine', 'word', p, 2.6); } break;
      case 'jobMark': this.later(0.4, () => { const p = this.heroAt; this.spray(18, p.x, p.y + 1, p.z, MINT, 1.8, 4, 0.08, 0.8, 4); this.number(`${JOBS[e.job].name}: mark ${e.mark}`, 'word', p, 2.6); }); break;
      case 'learn': this.later(0.55, () => { const p = this.heroAt; this.art.seal('ward', p, 3.2, TEAL, 1.6, 1.6); this.art.coil(p, TEAL, 0.8, 2.6, 1); this.pulse(p, 0x80ffe0, 14); this.number(SKILLS[e.id].name, 'word', p, 2.7); }); break;
      case 'level': this.later(0.5, () => { const p = this.heroAt; this.art.seal('toll', p, 3, GOLD, 1.6); this.art.coil(p, GOLD, 0.8, 2.6, 1); this.spray(36, p.x, p.y + 0.6, p.z, GOLD, 2.4, 4, 0.08, 1.1, 4); this.number(`Level ${e.level}`, 'word', p, 2.6); }); break;
      case 'mile': this.world.enter(regionAt(e.mile).id, this.x); break;
      case 'down': this.drop && (this.drop.a.mesh.visible = false, this.drop = null); this.play('down', 2.4); this.hurtFx = 1; if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.later(2, () => { this.ringX = null; this.world.showRing(null); }); break;
    }
  }
  approachBoss() { if (!calm) { this.shot = [-1.05, 0.17, 0]; this.shotAt = this.t; } this.ringX = this.x + 7.9; this.world.showRing(this.ringX); if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.walking = true; }
  /** Lasting conditions come from the state every frame, so they can never drift from the rules. */
  setFight(e: State['enemy'], f?: State['party'][0]) {
    this.honed = !!(f?.sharp || f?.keen);
    this.burning = !!e && e.burn > 0; this.stunned = !!e && e.stagger > 0; this.slowed = !!e && e.slow > 0;
    const c = e?.cast ? FOES[e.id].casts[e.cast.i] : null;
    this.windup = c ? 1 : 0; this.channel = c?.kind === 'channel';
  }

  /** The first two beats of a skill: gather light, mark the ground. */
  private wind(id: SkillId | 'core', time: number) {
    const lamp = this.heroAt; lamp.y += 2.1; const p = this.foeAt, hand = this.heroAt; hand.y += 1;
    if (id === 'core') { this.art.gather(lamp, GOLD, time, 14, 3); this.art.seal('toll', p, 5.4, GOLD, 1.8, 1.9); this.art.punch(0, 0.85, time + 0.7); this.heave(time); }
    // thrown things leave the hand in time to arrive as the blow lands
    else if (id === 'kindle') { const fly = Math.min(0.26, time * 0.58); this.later(time - fly, () => this.toss('bottle', fly, 0.9)); }
    else if (id === 'frost') { const fly = Math.min(0.26, time * 0.4); this.later(time - fly, () => this.toss('trap', fly, 0.7)); }
    else if (id === 'coals') { const fly = Math.min(0.26, time * 0.5); this.later(time - fly, () => this.toss('jar', fly, 1.1)); }
    else if (id === 'anchor') this.heave(time, 'anchor');
    else if (id === 'skulls') for (const i of [0, 1, 2]) this.later(time * (0.25 + i * 0.25) - 0.02, () => { this.play('fling', 0.22); this.toss('skull', time * 0.25, 0.4 + i * 0.3, i); });
    // sparks off the edge, once a stroke
    else if (id === 'sharpen') for (const w of [0.2, 0.5, 0.8]) this.later(time * w, () => { const q = this.heroAt; for (let i = 0; i < 12; i++) this.sparks.add(q.x + this.dir.x * 0.5, q.y + 1.05, q.z + this.dir.y * 0.5 + 0.2, this.dir.x * (1 + Math.random() * 3) + Math.random() - 0.5, 1 + Math.random() * 2.4, this.dir.y * 3 * Math.random(), GOLD, 3, 0.07, 0.45, 8); });
    // out it all comes
    else if (id === 'rummage') for (let i = 0; i < 4; i++) this.later(time * (0.2 + i * 0.2), () => { const q = this.heroAt, a = Math.random() * 6.28; this.toss(JUNK[i % JUNK.length], 0.55, 1.6, 0, new THREE.Vector3(q.x + Math.cos(a) * 1.8, q.y + 0.1, q.z + Math.sin(a) * 1.2)); this.spray(5, q.x, q.y + 1.9, q.z, DUST, 0.6, 2.2, 0.09, 0.5); });
    else if (id === 'bite') this.later(time * 0.4, () => { const q = this.heroAt; this.spray(5, q.x - this.dir.x * 0.4, q.y + 0.1, q.z - this.dir.y * 0.4, DUST, 0.45, 2, 0.1, 0.4); });
    else if (id === 'bonk') for (let i = 0; i < 4; i++) this.later(i * time * 0.22, () => { const p = this.heroAt; this.spray(4, p.x - this.dir.x * 0.4, p.y + 0.1, p.z - this.dir.y * 0.4, DUST, 0.45, 2, 0.1, 0.45); });
    else if (id === 'snack') for (let i = 0; i < 4; i++) { const a = hand.clone(), b = hand.clone(); a.x += Math.random() * 0.8 - 0.4; b.x += Math.random() * 0.8 - 0.4; b.y += 0.5; const c = a.clone(); c.y += 1; c.x += 0.7; this.art.streak(a, b, WAX, { c, time: 0.3, len: 0.6, w: 0.03, wait: i * 0.12 }); }
    else if (id === 'guard') { hand.x += this.dir.x * 0.5; hand.z += this.dir.y * 0.5; this.art.gather(hand, ICE, 0.25, 8, 1.2); this.art.seal('ward', this.heroAt, 2.1, ICE, 0.9, 1.1); }
  }
  /** Drag something enormous out of the sack, so that it lands as the blow does. */
  private heave(land: number, id: Heavy = STOCK[this.used++ % STOCK.length]) {
    let a = this.heavies.get(id);
    if (!a) { this.heavies.set(id, a = new Actor(new Puppet(heavy(id)))); this.scene.add(a.mesh); }
    if (this.drop) this.drop.a.mesh.visible = false;
    a.u.gone.value = 0; a.u.glow.value = 1; this.drop = { a, t: 0, land };
  }
  private heaved(dt: number, sun: number) {
    const d = this.drop; if (!d) return;
    const k = (d.t += dt) / d.land, m = d.a.mesh, h = this.heroAt, p = this.landed ?? this.foeAt, high = 2.3, after = d.t - d.land;
    m.visible = true;
    if (k < 1) {
      // out of the mouth of the sack, up, a moment to be appreciated, and down
      const up = Math.min(1, k / 0.55), e = 1 - (1 - up) ** 3, fall = Math.max(0, (k - 0.8) / 0.2) ** 2, s = 0.25 + 0.75 * e;
      m.scale.setScalar(s * 0.8); m.position.set(h.x + (p.x - h.x) * e, h.y + 1.6 + (high - 1.6) * e - (high - this.top) * fall, h.z + (p.z - h.z) * e - 0.2);
    } else {
      const roll = Math.min(1, Math.max(0, after - 0.3) / 0.45), y = this.top * (1 - roll * roll);
      m.scale.setScalar(0.8); m.position.set(p.x + this.dir.x * roll * 1.1, p.y + y + (roll < 1 ? 0 : Math.abs(Math.sin((after - 0.75) * 9)) * 0.12 * Math.max(0, 1.1 - after)), p.z + this.dir.y * roll * 1.1 - 0.1 - roll * 0.4);
      d.a.u.gone.value = Math.max(0, (after - 0.95) * 1.8);
      if (after > 1.6) { m.visible = false; this.drop = null; this.landed = null; }
    }
    d.a.face(this.yaw, sun); d.a.puppet.draw(this.gl, 0.35, { t: this.t, anim: 'idle', k: k < 1 ? 0 : Math.min(1, Math.max(0, after - 0.3) / 0.45), walk: 0, windup: 0, stun: 0, attack: 0 });
  }
  private honed = false;
  private landed: THREE.Vector3 | null = null; private top = 0.6;
  /** Throw something from the sack at the foe. */
  private toss(id: Prop, time: number, arc: number, n = 0, at?: THREE.Vector3) {
    const from = this.heroAt, to = at ?? this.foeAt; from.y += 1.4; if (!at) to.y += id === 'trap' ? 0.05 : Math.min(1.1, (this.foe?.tall ?? 1.5) * 0.45);
    const a = this.item(id, n); this.flights = this.flights.filter((f) => f.a !== a); this.flights.push({ a, from, to, t: 0, time: Math.max(0.05, time), arc }); a.mesh.visible = true;
  }
  private item(id: Prop, n: number) {
    const k = id + n; let a = this.items.get(k);
    if (!a) { this.items.set(k, a = new Actor(new Puppet(prop(id)))); a.mesh.visible = false; this.scene.add(a.mesh); }
    return a;
  }
  private items = new Map<string, Actor>();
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
    const a = this.items.get('trap0'); if (!a || this.flights.some((f) => f.a === a)) return;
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
    if (id === 'sharpen') { const m = h.clone(); m.y += 1.3; this.hero.flash(0xffe0a0, 0.35); this.art.burst(m, GOLD, 10, 1.4, 0.06, 0.3); this.art.punch(0.15); return; }
    if (id === 'rummage') { this.hero.flash(0xffe0a0, 0.3); this.art.coil(h, GOLD, 0.9, 2.2, 0.7); this.spray(18, h.x, h.y + 1.8, h.z, GOLD, 1.6, 3.4, 0.08, 0.8, 6); return; }
    if (id === 'coals') {
      const m = p.clone(); m.y += mid; this.art.burst(m, EMBER, flare ? 18 : 9, flare ? 2.4 : 1.4, 0.08, 0.4); this.art.seal('crack', p, flare ? 4 : 2.6, EMBER, 2.2, 1.8); this.pulse(p, 0xff6018, flare ? 34 : 16);
      for (let i = 0; i < 18; i++) { const q = Math.random() * 6.28, v = 1.5 + Math.random() * 2.5; this.sparks.add(m.x, m.y, m.z + 0.2, Math.cos(q) * v, 1.5 + Math.random() * 2, Math.sin(q) * v, EMBER, 3, 0.13, 0.9, 9); }
      // fed, the fire stands up in a ring
      if (flare) for (let i = 0; i < 22; i++) { const q = (i / 22) * 6.28, r = 0.8 + Math.random() * 0.6, b = new THREE.Vector3(p.x + Math.cos(q) * r, p.y, p.z + Math.sin(q) * r), e = b.clone(); e.y += 1.4 + Math.random() * 1.5; e.x += Math.random() * 0.8 - 0.4; this.art.streak(b, e, i % 4 ? EMBER : GOLD, { time: 0.4 + Math.random() * 0.4, len: 0.6, w: 0.12, wait: Math.random() * 0.35 }); }
    }
    if (id === 'skulls') {
      const m = p.clone(); m.y += mid; this.art.burst(m, SAND, flare ? 18 : 10, flare ? 2.3 : 1.4, 0.07, 0.3); this.shake = Math.max(this.shake, flare ? 0.45 : 0.25); if (flare) this.art.punch(0.45);
      this.spray(flare ? 34 : 18, m.x, m.y, m.z + 0.3, SAND, 0.8, 4.2, 0.1, 0.8, 8);
    }
    if (id === 'bite') {
      this.play('butt', 0.42); this.lunge = 1; this.leap = 1;
      const m = p.clone(); m.x -= this.dir.x * 0.4; m.z -= this.dir.y * 0.4; m.y += mid; const side = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      // two rows of teeth, meeting
      for (let i = -3; i <= 3; i++) for (const up of [1, -1]) { const b = m.clone().addScaledVector(side, i * 0.2); b.y += up * (0.75 - Math.abs(i) * 0.09); const e = b.clone(); e.y = m.y + up * 0.05; this.art.streak(b, e, WHITE, { time: 0.18, len: 0.8, w: 0.1, wait: 0.05 }); }
      this.later(0.12, () => { this.art.burst(m, WAX, 12, 1.5, 0.07, 0.3); this.spray(16, m.x, m.y, m.z + 0.2, WAX, 1.4, 3.6, 0.09, 0.6, 8); }); this.shake = Math.max(this.shake, 0.3); this.art.punch(0.35);
    }
    if (id === 'anchor') {
      if (this.drop) { this.landed = p.clone(); this.drop.t = this.drop.land; }
      this.flat = 0.7; this.stop = 0.07; this.shake = Math.max(this.shake, 0.55); this.art.seal('crack', p, 4.2, SAND, 1.4, 1); this.ripple(p, SAND, 0.7);
      this.spray(18, p.x, p.y + 0.3, p.z + 0.4, TEAL, 1, 4.5, 0.09, 0.8, 9); this.spray(26, p.x, p.y + 0.1, p.z + 0.5, DUST, 0.45, 4.2, 0.14, 0.7, 5);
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
    if (id === 'gale' && flare) { { const m = p.clone(); m.y += mid; this.art.burst(m, EMBER, 20, 3.4, 0.08, 0.5); this.art.seal('crack', p, 5, EMBER, 1.6, 2.2); this.art.punch(0.6, 0.5, 0.25); } this.spray(46, p.x, p.y + mid, p.z + 0.3, EMBER, 3.4, 6, 0.14, 0.7, 2); this.ripple(p, EMBER, 1); this.pulse(p, 0xff7020, 28); this.shake = Math.max(this.shake, 0.2); }
    if (id === 'frost') { const m = p.clone(); m.y += 0.3; this.art.burst(m, WHITE, 12, 1.5, 0.07, 0.25); this.art.seal('crack', p, 3, SAND, 1.1, 0.9); this.art.punch(0.35); this.shake = Math.max(this.shake, 0.28); this.spray(18, p.x, p.y + 0.2, p.z + 0.5, GOLD, 2.2, 3.6, 0.07, 0.5, 7); this.spray(10, p.x, p.y + 0.1, p.z + 0.4, DUST, 0.45, 2.6, 0.11, 0.5); }
    if (id === 'core') {
      // it arrives with the blow, and brings its own thunder
      if (this.drop) { this.landed = p.clone(); this.drop.t = this.drop.land; }
      const m = p.clone(); m.y += 0.3; this.flat = 1; this.stop = 0.13; this.woodcut(0xb06a1c, 0.2); this.shake = Math.max(this.shake, 0.8);
      this.art.burst(m, GOLD, 22, 4.2, 0.07, 0.5); this.art.seal('crack', p, 6.5, GOLD, 2, 0.9); this.art.punch(0.25); this.ripple(p, GOLD, 1.1); this.pulse(p, 0xffa030, 10);
      this.spray(70, p.x, p.y + 0.3, p.z + 0.4, GOLD, 2.6, 7.5, 0.11, 1.4, 9); this.spray(34, p.x, p.y + 0.1, p.z + 0.5, DUST, 0.45, 5, 0.15, 0.8, 5); m.y += 0.8; this.papers.toss(m, p.y, 10, 4.5);
    }
    if (foe) { foe.flash(0xd8d0c0, id === 'swing' ? 0.3 : 0.5); this.spray(6, p.x - 0.3, p.y + mid, p.z + 0.3, WHITE, 1.8, 3, 0.07, 0.35); this.number(`${amount}`, id === 'bonk' || id === 'core' || flare || id === 'anchor' ? 'big' : 'hit', p, mid + 0.7); }
  }
  /** The moment a piece of work pays. */
  private hauled(job: WorkId, amount: number) {
    const p = this.heroAt;
    if (job === 'forage') {
      this.play('hook', 0.9); const from = p.clone(); from.x += 2.4; from.y -= 0.8; from.z += 0.25; const to = p.clone(); to.x -= 1.15; to.y += 0.75; to.z += 0.5;
      this.spray(16, from.x, from.y + 0.1, from.z, ICE, 1.3, 3, 0.08, 0.6, 8);
      const a = this.item('fish', 0); this.flights = this.flights.filter((f) => f.a !== a); this.flights.push({ a, from, to, t: 0, time: 0.8, arc: 1.7 }); a.mesh.visible = true;
    } else if (job === 'dig') {
      const off = this.site?.wear?.(++this.loads, true), at = off?.at ?? p.clone().add(new THREE.Vector3(1.25, 0.8, 0)), back = new THREE.Vector3(-1.3, 0, 0);
      at.x -= 0.25; this.loose.spill('rock', at, 9, 1.7, 0, 1.6, back); this.spray(10, at.x, at.y, at.z, DUST, 0.35, 2.4, 0.1, 0.7, 5); this.spray(8, at.x, at.y, at.z, GOLD, 2.2, 3.2, 0.08, 0.6, 8); this.shake = Math.max(this.shake, 0.14);
      if (off?.through) {
        const m = p.clone().add(new THREE.Vector3(1.4, 1.2, 0)); this.loose.spill('rock', m, 34, 3.2, 0, 1.9, back); this.loose.spill('coin', m, 26, 2.6, 0.2, 1.3, back);
        this.spray(40, m.x, m.y, m.z, DUST, 0.35, 4, 0.13, 1.1, 4); this.art.burst(m, GOLD, 20, 2.8, 0.08, 0.4); this.pulse(p, 0xffc860, 16); this.shake = 0.5; this.number('Through', 'word', p, 2.9); this.later(1.55, () => { this.shake = Math.max(this.shake, 0.35); this.spray(30, m.x, p.y + 0.3, m.z, DUST, 0.35, 3, 0.13, 0.9, 4); });
      } }
    if (job !== 'tinker') this.later(0.35, () => this.number(`+${amount} ${job === 'forage' ? 'grub' : 'scrap'}`, job === 'forage' ? 'heal' : 'gold', p, 2.2));
  }
  /** Sparks where the pick or the hammer comes down. */
  private struckWork(hard: boolean) { const p = this.heroAt, y = hard ? 0.75 : 1.2; this.spray(hard ? 10 : 9, p.x + this.dir.x * 1.2, p.y + y, p.z + this.dir.y * 1.2 + 0.1, hard ? DUST : EMBER, hard ? 0.8 : 3, hard ? 2.8 : 3.2, 0.07, 0.5, 8); if (hard) this.shake = Math.max(this.shake, 0.08); }
  private stepped = -1; private way = 0; private wayAt = 0; private legs = 0;
  private loads = 0;
  private strokes = 0; private lastStroke = 0;
  private pulse(p: THREE.Vector3, c: number, k: number) { this.burst.position.set(p.x, p.y + 1.3, p.z + 1.2); this.burst.color.set(c); this.burst.intensity = k; }
  private struck(amount: number, heavy: boolean, blocked: boolean) {
    const h = this.heroAt;
    this.foeLunge = 1;
    if (blocked) { this.hero.flash(0x9fe8ff, 0.5); this.spray(heavy ? 30 : 12, h.x + this.dir.x * 0.7, h.y + 1.1, h.z + this.dir.y * 0.7 + 0.2, ICE, 2.6, heavy ? 5 : 3, 0.08, 0.45, 5); this.number(heavy ? 'Parried' : 'Blocked', 'block', h, 2.2); if (heavy) { this.shake = 0.3; const m = h.clone(); m.y += 1; m.x += this.dir.x * 0.6; m.z += this.dir.y * 0.6; this.art.burst(m, ICE, 22, 3, 0.09); this.art.seal('ward', h, 3, ICE, 1, 2); this.art.punch(0.45); } return; }
    this.later(0.06, () => { this.hero.flash(0xff4030, heavy ? 0.7 : 0.45); this.play('hurt', 0.22); this.number(`-${amount}`, heavy ? 'ouch big' : 'ouch', h, 2.1); this.hurtFx = Math.max(this.hurtFx, heavy ? 0.8 : 0.08); if (heavy) { this.shake = 0.45; const m = h.clone(); m.y += 0.8; this.art.burst(m, WAX, 20, 3, 0.1); this.art.seal('crack', h, 3.6, WAX, 1.3, 1.4); this.art.punch(0.45); } });
  }
  private fell(gold: number) {
    if (!this.foe) return;
    const p = this.foeAt, big = this.foe.boss, name = FOES[this.foe.id].name;
    this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; this.burning = false;
    this.spray(big ? 120 : 22, p.x, p.y + 0.7, p.z + 0.2, GOLD, 1.5, big ? 7 : 3.6, 0.09, big ? 1.6 : 0.9, 6);
    // the purse goes up, and most of it comes down where he can reach it
    { const m = p.clone(); m.y += big ? 1.3 : 0.7; this.loose.spill('coin', m, big ? 90 : Math.min(14, 4 + Math.round(Math.log2(1 + gold))), big ? 4.2 : 2.3, big ? 0.55 : 0, big ? 1.15 : 0.65); }
    if (big) { this.shake = 0.6; this.ripple(p, GOLD, 2); this.pulse(p, 0xffc860, 16); this.stop = 0.16; this.woodcut(0xb06a1c, 0.24); const m = p.clone(); m.y += 1; this.papers.toss(m, p.y, 30, 6.5); this.later(1.75, () => this.receipt.show(name, gold)); }
    else { const m = p.clone(); m.y += 0.6; this.papers.toss(m, p.y, 3, 3); }
    this.later(0.2, () => this.number(`+${gold} gold`, 'gold', p, 1.1));
  }

  frame(dt: number) {
    if (this.stale) this.fit();
    const raw = dt; dt = Math.min(dt, 0.05);
    this.ink = this.inkHold > 0 ? 1 : Math.max(0, this.ink - dt * 9); this.inkHold -= dt;
    if (!calm && (this.stop -= dt) > 0) dt *= 0.08;
    this.t += dt; this.close -= dt; this.snuff = Math.max(0, this.snuff - dt * (this.snuff > 0.7 ? 0.5 : 0.8)); this.flat = Math.max(0, this.flat - dt * 1.6);
    const { t, hero, foe } = this;
    for (const k of this.timers.filter((k) => k.t <= t)) k.f();
    this.timers = this.timers.filter((k) => k.t > t);
    let gait: 'scuttle' | 'walk' | 'idle' = 'idle';
    if (this.walking) {
      // to a boss he goes steadily, so that he arrives when the fight does
      let pace = 1; gait = 'walk';
      if (this.ringX === null) { const way = WAYS[this.way % WAYS.length]; let u = this.wayAt; for (const [g, long, fast] of way) { gait = g; pace = fast; if ((u -= long) < 0) break; } if (u >= 0) { this.way++; this.wayAt = 0; } this.wayAt += dt; }
      const far = SPEED * pace * Math.min(raw, 0.25); this.x += far; this.legs += far * STEPS[gait];
    }

    // hero
    const site = this.site, at = this.heroAt, acting = t < this.anim.until, an = acting ? this.anim.name : this.job ? ({ forage: 'fish', dig: 'dig', tinker: 'hammer' } as const)[this.job] : gait;
    // three swings of the pick to a load, one blow of the hammer to a blow
    const swings = this.job === 'dig' ? 3 : 1, stroke = (this.toil * swings) % 1, nth = Math.floor(this.toil * swings);
    if (site) { site.update(t, this.toil); if (nth !== this.strokes || (swings === 1 && stroke < this.lastStroke - 0.5)) { this.strokes = nth; if (this.job !== 'forage') this.struckWork(this.job === 'dig'); } this.lastStroke = stroke; }
    const swing = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
    const [rx, rz] = roadDir(this.x), sun = Math.atan2(this.sun.position.x - this.sun.target.position.x, this.sun.position.z - this.sun.target.position.z);
    this.turn = swing(this.turn, foe ? Math.atan2(this.dir.x, this.dir.y) : site ? site.turn : Math.atan2(rx, rz), 1 - Math.exp(-dt * 9));
    this.lunge = Math.max(0, this.lunge - dt * (this.leap ? 2.6 : 5)); hero.u.flash.value = Math.max(0, hero.u.flash.value - dt * 5);
    const reach = Math.sin(this.lunge * Math.PI) * (this.leap ? 1.15 : 0.45); if (!this.lunge) this.leap = 0;
    hero.mesh.position.set(at.x + this.dir.x * reach, at.y + (this.ringX !== null && Math.abs(at.x - this.ringX) < 4.3 ? 0.12 : 0.02), at.z + this.dir.y * reach);
    hero.face(this.yaw, sun);
    // Redrawn at the pace of hand-made animation: it reads as pixel art and costs a fraction.
    const beat = Math.floor(t * 13), draw = beat !== this.drawn, step = Math.floor(t * 26); this.drawn = beat;
    // he is on screen the whole time and moves the most, so he gets twice the drawings
    if (step !== this.stepped) hero.puppet.draw(this.gl, this.turn - this.yaw, { t, anim: an, k: acting ? (t - this.anim.from) / (this.anim.until - this.anim.from) : site ? stroke : 0, walk: this.legs, windup: 0, stun: 0, attack: 0 });

    // foe
    this.foeLunge = Math.max(0, this.foeLunge - dt * 3.2);
    if (foe) {
      const p = this.foeAt, { boss, tall } = foe, age = t - foe.born, m = foe.mesh, w = this.windup;
      this.wound += ((this.stunned ? 0 : w) - this.wound) * (1 - Math.exp(-dt * 8)); this.dazed += (+this.stunned - this.dazed) * (1 - Math.exp(-dt * 10));
      const drop = boss ? Math.max(0, 1 - age / 0.42) ** 2 * 7 : 0, away = boss ? 0 : Math.max(0, 1 - age / 0.45) * 3.4;
      const push = away + (w ? Math.sin(t * 50) * 0.02 : 0) - Math.sin(this.foeLunge * Math.PI) * (boss ? 0.8 : 0.65), sq = boss && age > 0.42 ? Math.max(0, 0.7 - age) * 0.6 : 0;
      m.position.set(p.x + this.dir.x * push, p.y + drop, p.z + this.dir.y * push); { const f = Math.min(1, this.flat * 1.6) * 0.42; m.scale.set(1 + sq + f * 0.6, 1 - sq - f, 1); }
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

    this.things(dt, sun, draw); this.top = Math.min(1.5, (foe?.tall ?? 1) * 0.5); this.heaved(dt, sun);
    if (this.honed && Math.random() < dt * 9) this.sparks.add(at.x + this.dir.x * 0.4 + Math.random() * 0.5 - 0.25, at.y + 0.8 + Math.random() * 0.6, at.z + 0.3, 0, 0.25, 0, GOLD, 4, 0.1, 0.35, 0);
    this.papers.update(dt); this.loose.update(dt, this.sackAt);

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
    if (site) look.copy(at).add(site.look);
    else { look.x += (at.x + dx * ahead - look.x) * e; look.z += (at.z + dz * ahead - 0.2 - look.z) * e; look.y += (at.y + 1.05 + (boss ? 0.6 : 0) - look.y) * e; }
    const tight = !calm && this.close > 0; this.zoom += ((boss ? 1.5 : 1) * (tight ? (this.cam.aspect < 0.75 ? 0.94 : boss ? 0.8 : 0.86) : 1) * (site ? site.shot[2] : 1) * narrow - this.zoom) * (tight ? 1 - Math.exp(-dt * 7) : e);
    // Swing gently to the current shot and keep breathing round it. Wide screens see further to the side, so they turn less.
    const wide = this.cam.aspect > 1 ? 0.8 : 1, sway = calm ? 0 : 1;
    const shot = site?.shot ?? (calm ? [-0.4, 0.36] : this.shot);
    this.yaw += (shot[0] * wide + Math.sin(t * 0.21) * 0.1 * sway - this.yaw) * slow;
    this.pitch += (shot[1] + Math.sin(t * 0.17 + 1) * 0.025 * sway - this.pitch) * slow;
    this.shake = Math.max(0, this.shake - dt * 1.4); this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6);
    const sh = calm ? 0 : this.shake * 0.22, dist = 9.7 * this.zoom, flatD = Math.cos(this.pitch) * dist, right = Math.sin(t * 61) * sh, lift = Math.sin(t * 47) * sh;
    this.cam.position.set(look.x + Math.sin(this.yaw) * flatD + Math.cos(this.yaw) * right, look.y + Math.sin(this.pitch) * dist + lift, look.z + Math.cos(this.yaw) * flatD - Math.sin(this.yaw) * right);
    this.cam.rotation.set(-this.pitch, this.yaw, 0, 'YXZ');

    const fog = this.scene.fog as THREE.Fog; fog.near = dist + 3; fog.far = dist + 30;

    // the hour, by lamps
    this.phase = (this.phase + dt / DAY_S) % 1;
    const i = Math.max(0, CYCLE.findIndex((k) => k.at > this.phase) - 1), a = CYCLE[i], b = CYCLE[i + 1], k = (this.phase - a.at) / (b.at - a.at), mix = (p: number, q: number) => p + (q - p) * k;
    this.night = mix(a.night, b.night); this.world.lampsLit = mix(a.lamps, b.lamps) * (1 - Math.min(1, this.snuff * 1.4));
    // colours drift to those of the region underfoot
    const here = AIR[this.world.regionAt(look.x)], drift = snap ? 1 : 1 - Math.exp(-dt * 0.9), dark = 1 - this.world.lampsLit, C = new THREE.Color();
    for (const c of Object.keys(this.air) as (keyof Air)[]) this.air[c].lerp(C.lerpColors(here.lit[c], here.out[c], dark), drift);
    this.sun.color.copy(this.air.key); this.sun.intensity = mix(a.si, b.si);
    this.amb.color.copy(this.air.amb); this.amb.groundColor.copy(this.air.gnd); this.amb.intensity = mix(a.ai, b.ai);
    const el = mix(a.el, b.el), sx = Math.round(look.x * 4) / 4;
    this.sun.target.position.set(sx + 1, 0, -3); this.sun.position.set(sx + 1 - Math.cos(el) * 24, Math.sin(el) * 32, -3 + Math.cos(el) * 15);
    const su = this.sky.material.uniforms; su.top.value.copy(this.air.top); su.low.value.copy(this.air.low); su.night.value = this.night; su.t.value = t; this.sky.position.copy(this.cam.position);
    (this.scene.fog as THREE.Fog).color.copy(this.air.low).lerp(this.air.top, 0.35);
    this.world.update(look.x, t, this.night, this.sun.color, this.air.spore, (this.scene.fog as THREE.Fog).color);
    this.lamp.position.set(at.x - 0.7, at.y + 2.1, at.z + 0.9); this.lamp.intensity = (0.2 + this.night * 3.2) * (0.95 + Math.sin(t * 11) * 0.05);
    hero.u.glow.value = 0.35 + this.night * 0.55; if (foe) foe.u.glow.value = 0.35 + this.night * 0.55;
    const near = [...this.world.lamps].sort((p, q) => Math.abs(p.x - look.x) - Math.abs(q.x - look.x));
    this.posts.forEach((l, n) => { if (site) { const [p, c, k] = site.lights[n]; l.position.copy(p); l.color.set(c); l.intensity = k * (1 + Math.sin(t * 11 + n * 3) * 0.05); } else { l.position.copy(near[n]); l.color.set(0xff9c48); l.intensity = this.world.lampsLit * 15; } });
    this.burst.intensity *= Math.exp(-dt * 7);

    // motes by day, fireflies by night
    const seed = this.motes.userData.seed as Float32Array, mp = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let n = 0; n < mp.count; n++) { const s0 = seed[n * 3], s1 = seed[n * 3 + 1], s2 = seed[n * 3 + 2]; mp.setXYZ(n, look.x - 9 + ((((s0 * 18 + t * (0.15 + s1 * 0.2) - look.x) % 18) + 18) % 18), 0.3 + s1 * 3.4 + Math.sin(t * 0.7 + s0 * 20) * 0.35, -6 + s2 * 11 + Math.sin(t * 0.5 + s1 * 20) * 0.5); }
    mp.needsUpdate = true;
    const mm = this.motes.material as THREE.PointsMaterial; mm.color.copy(this.air.spore).multiplyScalar(1.6); mm.opacity = 0.4 + this.night * 0.55 * (0.7 + 0.3 * Math.sin(t * 2.4));
    this.shafts.position.set(look.x, 0, look.z); this.shafts.rotation.y = this.yaw;
    this.shafts.children.forEach((m, n) => { const u = ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; u.k.value = n === 1 ? 0.05 + 0.02 * Math.sin(t * 0.4) : 0.016; u.c.value = this.air.amb; });

    { const tall = 2 * dist * Math.tan((this.cam.fov * Math.PI) / 360); this.receipt.update(dt, dist, tall, tall * this.cam.aspect); }
    this.gl.info.reset();
    this.post.render(this.scene, this.cam, dist, this.night, this.hurtFx, calm ? 0 : this.art.zoom, this.art.dim, new THREE.Vector3(at.x + (foe ? this.dir.x * this.gap * 0.8 : 0), at.y + 1, at.z + (foe ? this.dir.y * this.gap * 0.8 : 0)).project(this.cam), this.ink, this.dye);

    // Hold the frame rate by giving up resolution first; pixel art forgives it.
    if (raw < 0.2) this.ms += (raw * 1000 - this.ms) * 0.04;
    if (t > 3 && this.ms > 23 && this.scaleK > 0.5 && ++this.slow > 50) { this.scaleK = Math.max(0.5, this.scaleK * 0.82); this.slow = 0; this.ms = 16; this.resize(); }
  }

  /** For screenshots and tests. */
  setPhase(p: number) { this.phase = p; }
  setShot(yaw: number, pitch: number, facing = 0) { this.shot = [yaw, pitch, facing]; this.shotAt = this.t + 1e3; }
  get stats() { return { ms: this.ms, scale: this.scaleK, tris: this.gl.info.render.triangles, calls: this.gl.info.render.calls }; }
}
