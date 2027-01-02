import { GLUE, Kept, SMOKE, STINK } from './kept';
import { KETTLE } from '../sim/agreed';
import { reels } from '../sim/found';
import * as THREE from 'three';
import { blowIn, type Combo, type Event, haste, spotOf, type State, type Status } from '../sim/engine';
import { foesAt, placeOf } from '../sim/depth';
import { type TrickId, bossDepth, tricksAt } from '../sim/tricks';
import { type Kind, SAYS, type Told, kindOf } from '../ui/numbers';
import { FLOURISH, SENDOFF, type FoeId, FOES, JOBS, REGIONS, type RegionId, SKILLS, type SkillId, TICK, type WeaponId, type WorkId} from '../sim/data';
import { still, trim } from './rig';
import { BEASTS } from './beasts';
import { Fx } from './fx';
import { charge } from './frames/motion';
import { goblin } from './goblin';
import { feat, type Feat, type FeatAct, type FeatMove, FEATS, lifted, seated } from './form-acts';
import { form, type FormId, FORMS, SKINS } from './goblin-forms';
import { actFor, GIFTS, type Scene } from './gifts';
import type { Looks } from './goblin-gear';
import { LANDS, stepIn } from './goblin-moves';
import { Figure } from './daub';
import { type Air as Haze, type Burning, Lens, type View } from './lens';
import { type Heavy, heavy, JUNK, prop, type Prop, STOCK, Thing } from './props';
import { type ArmId, ARMS, heavyArm, pit } from './arms';
import { type Light, LOOKS } from './regions';
import { ACTS, ANSWERS, type Showing, STROKES, paceFor } from './acts';
import type { Clay } from './clay';
import { type Model, type Pose } from './rig';
import { here, laid, want } from './larder';
import { cloth } from './wardrobe';
import { Loose } from './loose';
import type { Building } from './painted';
import { type Nook, feet, useNook } from './shade';
import { type Site, SITES } from './sites';
import { pressed, seatOn, squash } from './squash';
import { FINDS, KEEPS, type SpotId } from '../sim/work';
import { type ItemId, ITEMS } from '../sim/hoard';
import type { FormId as RuleForm } from '../sim/cards';
import { type Giant, GIANTS } from './giants';
import { Studio } from './studio';
import { Solid } from './solid';
import { BOSS, CREEP, HUSH, hurry, Payoff } from './payoff';
import { Papers, Receipt } from './spectacle';
import { Ready, under } from './ready';
import { BRUSHES, env, paintSurfaces } from './surface';
import { World, height, roadDir, roadZ } from './world';
import { cue, sound } from '../sound';
import { Traits } from './traits';
import { Found, broughtBy } from './found';
import { Tricks, bringing } from './tricks';
import { WAYS_TO_GATHER } from './goblin-gather';
import { HAUL, heard, landing, taken, WIND as BEATS } from '../sound/cues';

/** The body for each form in the rules. */
const BODY: Record<RuleForm, FormId> = { hob: 'hobgoblin', fomor: 'fomorelin' };
type HeroAnim = 'idle' | 'walk' | 'scuttle' | 'startle' | 'stand' | 'ready' | 'cut' | 'cutUp' | 'guard' | 'cast' | 'mend' | 'hurt' | 'down' | 'jab' | 'kick' | 'charge' | 'butt' | 'lob' | 'lobJar' | 'lobTrap' | 'fling' | 'hurl' | 'pump' | 'tantrum' | 'haul' | 'hone' | 'lean' | 'swig' | 'set' | 'peer' | 'taper' | 'chime' | 'hug' | 'ogle' | 'fish' | 'hook' | 'forage' | 'pluck' | 'hunt' | 'loose' | 'dig' | 'hammer' | 'stir' | 'dust' | 'bow' | 'knock' | 'pat' | 'thumb' | FeatMove;
/** Seconds a plain blow takes, wind-up and all. */
const BLOW = 0.62;
/** How far he steps in to land one: the foe stands just out of reach. */
const STEP = 0.6, JABS = new Set<HeroAnim>(['cut', 'cutUp', 'jab', 'kick']);
/** How he passes the time between skills. */
const BRAWL: HeroAnim[] = ['cut', 'cutUp', 'kick', 'cut', 'jab', 'cutUp', 'fling'];
const SPEED = 2.5, V1 = new THREE.Vector3(), Q1 = new THREE.Quaternion();
/** The way between two foes, a piece at a time: how he goes, for how long, at how many times his usual speed. Each comes to about two seconds. */
const WAYS: ['scuttle' | 'walk' | 'idle', number, number][][] = [
  [['scuttle', 0.45, 1.1], ['walk', 1.05, 1.35], ['idle', 0.3, 0], ['scuttle', 0.4, 1.1]],
  [['walk', 1.3, 1.3], ['idle', 0.35, 0], ['scuttle', 0.5, 1.1]],
  [['idle', 0.25, 0], ['scuttle', 0.7, 1.2], ['walk', 1.2, 1.3]],
];
/** How far his legs turn over for each step of road. */
const STEPS = { scuttle: 8, walk: 5.8, idle: 0 };
const DAY_S = 260;
/** Mist far back leans this way everywhere, as in the fishing room. */
const FAR_MIST = new THREE.Color('#1c6068');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Camera bearings as [yaw, pitch, facing]. Yaw 0 is side on to the road, below 0 follows from behind, above 0 looks back.
    Facing is how the fighters stand to the camera: -1 shows the Merchant's back and the foe's face, 1 the other way round. */
const SHOTS = {
  // low, so that the roof and whatever stands at the back are in the picture; mostly from ahead, where his face shows past the sack
  walk: [[0.75, 0.17, 0], [-0.5, 0.22, 0], [0.95, 0.2, 0], [0.15, 0.17, 0], [0.55, 0.14, 0], [-0.85, 0.17, 0]],
  // always from his side of the fight: from the other, the foe stands in front of whatever he is doing
  fight: [[-0.5, 0.23, -0.7], [-0.25, 0.19, -0.35], [-0.7, 0.25, -0.5], [-0.4, 0.17, -0.6], [0.1, 0.19, -0.1], [-0.6, 0.2, -0.8]],
  // never from its far side: anything this big would stand between him and the camera
  boss: [[-0.6, 0.2, -0.75], [-0.3, 0.17, -0.4], [-0.45, 0.14, -0.6]],
} as const;

const MAX = 700;
const FIRE: readonly string[] = ['kindle', 'coals', 'gale', 'pepper'];
/** Events that are the outcome of a skill. */
const AFTER = new Set<Event['t']>(['kill', 'heal', 'stagger', 'broken', 'learn', 'thing', 'mark', 'level', 'deeper', 'bossReady', 'walk', 'spawn']);
/** Things to be told that a win brings with it. */
const NEWS = new Set<Event['t']>(['learn', 'thing', 'mark', 'level', 'form']);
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
      vertexShader: 'attribute float size;attribute vec3 color;varying vec3 c;uniform float k;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*k/-m.z;gl_Position=size>0.?projectionMatrix*m:vec4(2.,2.,2.,1.);}', // a point of no size would still be drawn as one pixel
      fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
    });
    this.points = new THREE.Points(geo, m); this.points.frustumCulled = false;
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, color: THREE.Color, boost: number, size: number, life: number, gravity: number) {
    const i = this.n = (this.n + 1) % MAX;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([color.r * boost, color.g * boost, color.b * boost], i * 3);
    this.life[i] = this.span[i] = life; this.g[i] = gravity; this.size[i] = size > 0.1 ? 0.046 : 0.024;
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

const EMBER = new THREE.Color(1, 0.42, 0.1), GOLD = new THREE.Color(1, 0.78, 0.3), ICE = new THREE.Color(0.5, 0.85, 1), MINT = new THREE.Color(0.5, 1, 0.7), VIOLET = new THREE.Color(0.7, 0.3, 1), SAND = new THREE.Color(0.95, 0.75, 0.4), WAX = new THREE.Color(1, 0.16, 0.08), TEAL = new THREE.Color(0.25, 1, 0.75), DUST = new THREE.Color(0.55, 0.42, 0.28), WHITE = new THREE.Color(1, 1, 1), DIRT = new THREE.Color(0.33, 0.25, 0.18), ASH = new THREE.Color(0.07, 0.055, 0.06), BREATH = new THREE.Color(0.32, 0.46, 0.46), GRIT = new THREE.Color(0.55, 0.42, 0.24), BONE = new THREE.Color(0.62, 0.55, 0.4), GLASS = new THREE.Color(0.25, 0.55, 0.42), STEEL = new THREE.Color(0.55, 0.78, 1), SOOT = new THREE.Color(0.17, 0.15, 0.16), STEAM = new THREE.Color(0.85, 0.85, 0.9), BLOOD = new THREE.Color(0.35, 0.02, 0.03), WATER = new THREE.Color(0.3, 0.6, 0.62), WIND = new THREE.Color(0.62, 0.8, 0.78);

const LAMPLIGHT = new THREE.Color(0xff9c48), C2 = new THREE.Vector3();
type Say = (what: string | number, kind: Kind, x: number, y: number, o?: Told) => void;

/** A room works its shade out in a space of its own, and brings it along when it is put up. */
const shadeOf = (site: Site) => { const q = site.group.children.find((c) => c.userData.nook)?.userData.nook as Nook | undefined; return q && { ...q, at: q.at.clone().add(site.group.position) }; };

export class Stage {
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(29, 1, 1, 90);
  private lens: Lens;
  private world = new World();
  private sun = new THREE.DirectionalLight(0xffffff, 3);
  private amb = new THREE.HemisphereLight(0xffffff, 0x556644, 1);
  private lamp = new THREE.PointLight(0xffa850, 0, 9, 1.6);
  private posts = [new THREE.PointLight(0xff9c48, 0, 9, 1.5), new THREE.PointLight(0xff9c48, 0, 9, 1.5)];
  private burst = new THREE.PointLight(0xffffff, 0, 14, 1.2);
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private sparks = new Sparks();
  private art = new Fx();
  /** Foes further in, being modelled a few milliseconds at a time so that nothing stutters when they turn up. */
  private soon: FoeId[] = []; private made = new Map<FoeId, Model>();
  private near = new Set<FoeId>();
  private expect(depth: number, a = this.home) { this.home = a; const b = REGIONS[(REGIONS.indexOf(a) + 1) % REGIONS.length]; this.near = new Set([...foesAt(a, depth), a.boss]); const here = [...this.near], next = [...new Set([...foesAt(a, depth + 5), ...b.foes, b.boss])].filter((id) => !this.near.has(id)); this.chief = a.boss;
    // each twice: once for its skin, and again for putting it together
    want(here); this.soon = [...here, ...here, ...next, ...next]; }
  private home = REGIONS[0]; private chief: FoeId | null = null;
  private model(id: FoeId) { let m = this.made.get(id); if (!m) this.made.set(id, m = (GIANTS[id]?.make ?? BEASTS[id]!)()); return m; }
  /** Work places going up, a few milliseconds at a time, once he is far enough along to have jobs. */
  private work: SpotId[] = []; private rising = new Map<SpotId, Building>(); private worker = false;
  private place(job: SpotId, ms = Infinity) {
    let site = this.sites.get(job); if (site) return site; let b = this.rising.get(job); if (!b) { const made = SITES[job](); if ('next' in made) this.rising.set(job, b = made); else site = made; }
    for (const end = performance.now() + ms; b && !site && performance.now() < end;) { const q = b.next(); if (q.done) site = q.value; }
    if (site) { this.rising.delete(job); this.sites.set(job, site); site.group.visible = false; this.scene.add(site.group); } return site;
  }
  /** The next bit of getting the work places ready. False once there is nothing left to do. */
  private raise(ms: number) {
    const job = this.work.find((j) => !this.sites.has(j)); if (job) { this.place(job, ms); return true; }
    const cold = this.work.find((j) => !this.warmed.has(j)); if (!cold) return false;
    this.warmed.add(cold); this.warm(this.sites.get(cold)!); return true;
  }
  /** The list of jobs is open, so he may be off to one at any moment. */
  hurry = false; /** Places he might be sent to next. */ maybe: SpotId[] = []; private warmed = new Set<SpotId>();
  private shaders: Ready;
  /** Has the graphics chip make up what a place is drawn with, a little at a time: its own things, and whoever and whatever comes along to it, in its light. */
  private warm(site: Site) {
    const { scene } = this;
    this.shaders.later(under([scene], this.away(site)), this.cam, scene, () => {
      const was = scene.fog, back = scene.background, { stale, slow, site: shown } = this; if (shown) shown.group.visible = false; this.dress(site.view); site.group.visible = true;
      return () => { site.group.visible = false; if (shown) shown.group.visible = true; this.dress(shown?.view); scene.fog = was; scene.background = back; this.stale = stale; this.slow = slow; };
    });
  }
  /** What is not to be seen at a place, or on the road if it is none. */
  private away(site: Site | null) {
    const road: THREE.Object3D[] = site ? [this.sky, this.motes, this.shafts, ...(site.region ? [] : [this.world.group])] : [];
    return (o: THREE.Object3D) => o !== site?.group && (road.includes(o) || [...this.sites.values()].some((s) => s.group === o));
  }
  /** As soon as the road is there, if that is where he is: it is asked for at once, and is made while the rest is being set out. */
  early() { this.studio.ahead(this.shaders); this.shaders.ask(under([this.scene]), this.cam, this.scene); }
  /** Before the first picture: everything it is drawn with is made at once, side by side, while the loading page is up. */
  async light() {
    const { shaders } = this, id = this.foe || this.job ? null : this.soon[0]; if (id) { const b = this.solids.get(id) ?? this.body(id); b.ahead(Infinity); shaders.ask(under([b.mesh]), this.cam, this.scene); } // the first foe is seconds away
    // and so may be whatever his four bring out
    await here(broughtBy(this.four)); for (let g = this.found.prepare(this.four, Infinity, 3); g !== false; g = this.found.prepare(this.four, Infinity, 3)) if (g) shaders.ask(under([g]), this.cam, this.scene);
    if (this.foe?.boss) { await here(bringing(this.ahead)); while (this.tricks.prepare(this.ahead, Infinity) !== false); } // he may be back in the middle of it
    if (this.four.includes('shroom')) shaders.ask(under([this.second().mesh]), this.cam, this.scene);
    this.studio.ahead(shaders); shaders.ask(under([this.scene], this.away(this.site)), this.cam, this.scene); await shaders.done(); this.coat();
  }
  /** The surfaces of the world are painted once, as soon as there is something to paint them with. */
  private coated = false; private coat() { if (!this.coated) { paintSurfaces(this.gl); this.coated = true; } }
  /** The skills he has with him, which decides what has to be made ready. */
  private four: SkillId[] = []; private bring(s: State) { const four = s.party[0].slots.flatMap((x) => (x?.skill ? [x.skill] : [])); if (four.join() !== this.four.join()) { this.four = four; want(broughtBy(four)); } const ahead = tricksAt(placeOf(s).boss, bossDepth(s.mile)); if (ahead.join() !== this.ahead.join()) { this.ahead = ahead; want(bringing(ahead)); } }
  /** What the boss ahead has learnt, for the same reason. */ private ahead: TrickId[] = [];
  private prepare() {
    if (!this.job || this.hurry) this.shaders.some();
    if (!this.foe && !this.ghost && this.four.includes('shroom')) { this.shaders.later(under([this.second().mesh]), this.cam, this.scene); return; }
    const brought = this.found.prepare(this.four, this.foe ? 2.5 : 4); if (brought) this.shaders.later(under([brought]), this.cam, this.scene); if (brought !== false) return;
    const learnt = this.tricks.prepare(this.ahead, this.foe ? 2.5 : 4); if (learnt) this.shaders.later(under([learnt]), this.cam, this.scene); if (learnt !== false) return;
    // this region's foes, then the places he works, then the next region's foes; but the work first if he looks about to choose some
    if (this.t > 1 && !this.near.has(this.soon[0]) && this.payoff.prepare(this.foe ? 2.5 : 4)) return;
    const id = this.soon[0]; if (this.worker && (this.hurry || (this.t > 4 && !(id && this.near.has(id)))) && this.raise(this.hurry ? 12 : 3)) return;
    if (!id) return;
    const ms = this.ringX !== null && !this.foe ? 10 : this.foe ? 2.5 : 4, body = this.solids.get(id); if (body) { if (body.ahead(ms)) { this.soon.shift(); this.shaders.later(under([body.mesh]), this.cam, this.scene); } return; }
    const fresh = !this.made.has(id), m = this.model(id); if (fresh) return;
    if (((m.root.userData.clay as Clay | undefined)?.ahead(ms)) ?? true) { if (this.soon.includes(id, 1)) this.soon.shift(); else this.body(id); }
  }
  /** Begins on a foe's body. It is whole once `ahead` says so. */
  private body(id: FoeId) { const giant = GIANTS[id], s = new Solid(this.model(id), giant?.size ?? 1, !!giant, true); this.solids.set(id, s); return s; }
  private him = goblin(); private hero = new Figure(this.him); private catchOf: Thing | null = null; private catches = new Map<string, Thing>(); private rod = new THREE.Vector3(); private haze = new THREE.Fog(0xffffff, 17, 52);
  private solids = new Map<FoeId, Solid>();
  private foe: (Solid & { id: FoeId; boss: boolean; born: number; giant?: Giant }) | null = null;
  /** The foe's own swing: how far drawn back, and its last blow. */
  private ready = 0; private due = 9; private next = 9; private out = 0; private drawing = false; private woundV = 0; private blowAt = -9; private slamAt = -9;
  private stood?: { turn: number; pose: Pose }; private corpses: { a: Solid; t: number; /** Killed, rather than left behind, and how it stood when it was. */ fell?: { turn: number; pose: Pose }; /** Something came down on it. */ flat?: boolean; /** Next, Please knocked it down the road: which way. */ flung?: THREE.Vector2 }[] = []; /** A body is on its way into the next foe, and one has just met it. */ private flung = false; private met2 = false; /** Put It Out has left smoke on this foe, and a fire is on its way to the next one. */ private smoked = false; private handing = false;
  private motes: THREE.Points;
  private shafts = new THREE.Group();
  private timers: { t: number; f: () => void }[] = [];
  private anim: { name: HeroAnim; from: number; until: number } = { name: 'idle', from: 0, until: 0 };
  private x = 0; private look = new THREE.Vector3(); private zoom = 1; private t = 0; private shake = 0; private hurtFx = 0;
  /** Seconds to his own next plain blow, and the one he has already begun, so that it arrives when the rules land it. */
  private mine = 9; private primed: HeroAnim | null = null;
  private lunge = 0; private windup = 0; private walking = true; private ringX: number | null = null;
  /** Where the camera sits, where it is going, and which way the Merchant and his foe face. */
  private yaw = -0.6; private pitch = 0.36; private shot: readonly [number, number, number] = SHOTS.walk[0]; private shotAt = -9; private shotN = 0;
  private dir = new THREE.Vector2(1, 0); private turn = Math.PI / 2; private drawn = -1; private wound = 0; private dazed = 0;
  private burning = false; private slowed = false; private channel = false; private stunned = false; private air: Air = air(LOOKS.chapel.lit, LOOKS.chapel.spore);
  private papers = new Papers();
  /** Paid in Full: who is being seen off, from the last blow until he walks on. The camera stays with them, and the foe stands dazed until it is hit. */
  private payoff = new Payoff(); private ending: { foe: NonNullable<Stage['foe']> } | null = null;
  /** Coins and rubble. A boss ring stands a step above the road. */
  private loose = new Loose((x, z) => (this.site ? this.site.spot.y : height(x, z) + (this.ringX !== null && Math.abs(x - this.ringX) < 4.3 ? 0.12 : 0.02)));
  private receipt = new Receipt((k) => { this.shake = Math.max(this.shake, k); this.stop = 0.06; cue('stamp'); });
  /** Something enormous on its way down. t runs from leaving the sack; land is when it arrives. */
  private drop: { a: Thing; t: number; land: number } | null = null; private heavies = new Map<Heavy | WeaponId, Thing>(); private used = 0; private flat = 0;
  /** ink: how far the picture has closed in on a great blow. stop: time held still on a blow. snuff: the lamps go out for a boss. close: seconds the camera stays in tight. */
  private ink = 0; private inkHold = 0; private dye = new THREE.Color(); private stop = 0; private snuff = 0; private close = 0;
  private phase = 0.37;
  night = 0;
  /** Averaged frame time, for picking a resolution the device can hold. */
  private ms = 16; private slow = 0; private size = { w: 0, h: 0 };

  constructor(private canvas: HTMLCanvasElement, private say: Say) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.info.autoReset = false; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.lens = new Lens(this.gl); this.shaders = new Ready(this.gl); this.shaders.coats([...BRUSHES, ...this.lens.passes]); this.shaders.coats([this.lens.last], true); // used in `coat`
    canvas.addEventListener('webglcontextrestored', () => paintSurfaces(this.gl));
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
    const mp = new Float32Array(26 * 3);
    for (let i = 0; i < mp.length; i++) mp[i] = Math.random();
    this.motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, ...add, color: 0xffe8b0 }));
    this.motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(mp.length), 3)); this.motes.userData.seed = mp; this.motes.frustumCulled = false;
    for (let i = 0; i < 4; i++) {
      const m: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7 + i * 0.5, 13), new THREE.ShaderMaterial({ ...add, uniforms: { k: { value: 0 }, c: { value: WHITE } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k;uniform vec3 c;void main(){float a=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*smoothstep(0.,.35,v.y);gl_FragColor=vec4(c*a*k,1.);}' }));
      m.position.set(-7 + i * 4.6, 4, -4.5 - (i % 2) * 2); m.rotation.z = -0.62; this.shafts.add(m);
    }
    this.scene.fog = this.haze;
    this.scene.add(this.world.group, this.hero.mesh, this.sun, this.sun.target, this.amb, this.lamp, ...this.posts, this.burst, this.sky, this.sparks.points, this.art.group, this.motes, this.shafts, this.papers.mesh, this.loose.group, this.payoff.group, this.cam);
    this.cam.add(this.receipt.mesh);
  }

  /** Give back what graphics memory can be made again, while something else has the screen. Nothing may be drawn until `wake`. */
  rest() { this.gl.setSize(1, 1, false); this.lens.resize({ w: 8, h: 8, px: 1, pad: 1 }); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
  wake() { paintSurfaces(this.gl); this.stale = true; this.slow = 0; }
  /** Takes effect with the next frame, so the picture never blinks while a phone is being folded. */
  resize() { this.stale = true; }
  /** How much of the right and bottom the controls lie over, in CSS pixels. The fight is framed in what is left. */
  inset(right: number, bottom: number) { if (this.under.right !== right || this.under.bottom !== bottom) { this.under = { right, bottom }; this.stale = true; } }
  private under = { right: 0, bottom: 0 };
  /** On a short screen the foe's name and health sit close to its face, so the camera gives them room. */
  private short = 0;
  /** How much further back than a close shot the camera stands on the road and in its fights. Half as much beside a giant, where he is small already. */
  private room = 1.09;
  private stale = true;
  private fit() {
    this.stale = false;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.size = { w, h }; const view = this.site?.view; if (view) return this.sit(view, w, h);
    // the same size of pixel as in a room, whatever the camera does, with a border to slide in
    const dpr = Math.min(devicePixelRatio || 1, 3), W = Math.round(w * dpr), H = Math.round(h * dpr), fw = Math.max(w * 0.35, w - this.under.right), fh = Math.max(h / 2, h - this.under.bottom);
    const px = Math.max(1, Math.round((Math.max(Math.min(fw / 5, fh / 6.6), fw / 13) / 39) * dpr)), one = px / dpr;
    this.gl.setPixelRatio(1); this.gl.setSize(W, H, false); this.lens.resize({ w: W, h: H, px, pad: 1 }); const [lw, lh] = this.lens.size; this.art.glints.u.res.value.set(lw, lh); this.art.glints.u.cell.value = 1;
    this.short = Math.max(0, 1 - fh / 640); this.cam.fov = 29; this.cam.aspect = fw / fh; this.cam.setViewOffset(fw / one, fh / one, -1, -1, lw, lh); this.film = [fh / one, px, 0, lw, lh];
    this.sparks.scale.value = fh / one / 2 / Math.tan((this.cam.fov * Math.PI) / 360);
  }

  /** A place seen through the Lens. The camera stands still and the picture has a grid of its own, in which he is always about
      sixty pixels tall. A bigger screen shows more of the place, or enlarges the same pixels further. */
  private sit(v: View, w: number, h: number) {
    const dpr = Math.min(devicePixelRatio || 1, 3), W = Math.round(w * dpr), H = Math.round(h * dpr), free = [Math.max(w * 0.35, w - this.under.right) * dpr, Math.max(h / 2, h - this.under.bottom / 0.85) * dpr];
    const unit = Math.max(Math.min(free[0] / v.room[0], free[1] / v.room[1]), free[0] / 13), px = Math.max(1, Math.round(unit / 39)), one = unit / px, { cam } = this;
    this.gl.setPixelRatio(1); this.gl.setSize(W, H, false); this.lens.resize({ w: W, h: H, px }); const [lw, lh] = this.lens.size; this.site?.resize?.(lw, lh); this.art.glints.u.res.value.set(lw, lh); this.art.glints.u.cell.value = 1;
    // the film is one unit to `one` pixels where he stands; the screen shows the part of it that puts his feet where they belong
    const film = 2 * v.focus * Math.tan((v.fov * Math.PI) / 360) * one; cam.fov = v.fov; cam.position.copy(v.eye); cam.lookAt(v.aim); cam.aspect = 1; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const p = this.site!.spot.clone().project(cam); this.film = [film, Math.round((p.x * 0.5 + 0.5) * film - (v.at[0] * free[0]) / px), Math.round((-p.y * 0.5 + 0.5) * film - (v.at[1] * free[1]) / px), lw, lh];
    this.sparks.scale.value = film / 2 / Math.tan((v.fov * Math.PI) / 360);
  }
  private film = [1, 0, 0, 1, 1]; private slide: [number, number] = [0, 0];
  /** How the road and its fights look through the Lens, and what a blow does to it. */
  private open: Haze = { lamps: [], focus: 14, near: 0.2, far: 0.14, blur: 0.5, air: 0.022, mist: new THREE.Color(), mistK: 0.5, exposure: 1.15, clear: 0.3, keep: [0.62, 0.35], steps: [26, 0.7] }; private beat = { rush: 0, dim: 0, hurt: 0, ink: 0, dye: this.dye, eye: new THREE.Vector2(), spot: new THREE.Vector2() };
  /** Where he is working, if he is not fighting. Built the first time it is wanted, and kept. */
  private site: Site | null = null; private job: WorkId | null = null; private toil = 0; private sites = new Map<SpotId, Site>(); private spot: SpotId | null = null;
  private settleIn(job: WorkId | null, spot: SpotId | null = null) {
    this.spot = spot;
    if (this.site) this.site.group.visible = false;
    this.loose.clear(); this.job = job; this.site = null; this.toil = 0; this.world.group.visible = true; this.world.host(null);
    if (!job) return this.dress(undefined);
    const site = this.place(spot!)!;
    this.site = site; this.dress(site.view); site.group.visible = true; useNook(shadeOf(site)); this.x = site.spot.x; this.turn = site.turn; this.dir.set(Math.sin(site.turn), Math.cos(site.turn));
    this.world.host(site.plot); this.world.group.visible = !!site.region; this.world.enter(site.region ?? 'pit', this.x, true); this.world.showRing(null, site.clear ? { x: site.spot.x, z: site.spot.z, r: site.clear } : undefined);
    this.anim.until = 0; this.look.x = 0; this.drawn = -1;
  }
  /** Changes over between the road's own light and a place that brings all of its own. */
  private dress(v: View | undefined) {
    this.stale = true; this.slow = 0; for (const o of [this.sun, this.amb, this.lamp, ...this.posts, this.sky, this.motes, this.shafts]) o.visible = !v; if (this.catchOf) this.catchOf.mesh.visible = false;
    this.scene.fog = v ? v.fog : this.haze; this.scene.background = v ? v.back : null;
  }
  /** How far along the work is, 0..1 to the next haul. */
  setWork(k: number) { this.toil = k; }
  get working() { return !!this.job; }

  /** Put things where a loaded save says they are, with no effects. */
  restore(s: State) {
    this.bring(s);
    this.acts = []; this.ending = null; this.dying = null; this.billing = false; this.payoff.clear(); this.worker = s.level >= 3;
    const job = s.job && s.job !== 'fight' ? s.job : null, spot = job ? spotOf(s, job) : null, moved = spot !== this.spot; this.work = [...new Set([spotOf(s, 'forage'), spotOf(s, 'dig'), 'den', 'bell', ...this.maybe] as SpotId[])]; if (moved) { this.look.x = 0; this.shotAt = -9; this.turn = Math.PI / 2; }
    if (job) { if (moved) this.settleIn(job, spot); this.loads = s.worked?.dig ?? 0; this.site?.wear?.(this.loads, false); this.walking = false; this.ringX = null; if (this.foe) { this.scene.remove(this.foe.mesh); this.foe.dispose(); this.foe = null; } this.timers = []; return; }
    if (this.job) this.settleIn(null);
    this.walking = s.mode === 'walk'; this.world.enter(placeOf(s).id, this.x, true); this.expect(s.mile, placeOf(s));
    this.ringX = s.bossRun ? this.x + (s.enemy ? 1.9 : 7.9) : null; this.world.showRing(this.ringX);
    if (this.foe) { this.scene.remove(this.foe.mesh); this.foe.dispose(); this.foe = null; }
    if (s.enemy) { this.spawn(s.enemy.id); this.traits.wear(s.enemy.trait); }
  }

  /** One beat in which only the blow matters: the rest of the picture sinks into shade. Never repeated quickly, and never shown to anyone who asked for less motion. */
  private press(c: number, hold: number, at: THREE.Vector3) { if (calm || this.ink > 0) return; this.dye.set(c); this.ink = 0.01; this.inkHold = hold; this.inkAt.copy(at); this.inkAt.y += 1; }
  private inkAt = new THREE.Vector3();
  /** How a skill's medal looks on the counter: lent by whoever draws the counter. */
  medal: (id: SkillId) => HTMLCanvasElement | null = () => null;
  private tricks = new Tricks(this.scene, { art: this.art, hero: () => this.heroAt, foe: () => this.mark, back: () => { const b = this.foe?.mesh.getObjectByName('back'), q = this.mark; return b ? b.getWorldPosition(q) : q.setY(q.y + 1.5); }, tall: () => this.foe?.tall ?? 1.5, dir: () => this.dir, eye: () => this.cam.position.clone(), turn: () => this.cam.quaternion, medal: (id) => this.medal(id), cue: (name, vol = 1) => cue(name, { vol }), shake: (n) => { this.shake = Math.max(this.shake, n); }, say: (words, who, good) => this.number(words, good ? 'heal' : 'word', who === 'hero' ? this.heroAt : this.foeAt, who === 'hero' ? 2 : Math.min(2.8, this.foe?.tall ?? 2)) });
  private later(t: number, f: () => void) { this.timers.push({ t: this.t + t, f }); }
  /** hard: takes over even from a skill he is in the middle of. */
  private play(name: HeroAnim, t: number, hard = false) { this.anim = { name, from: this.t, until: this.t + t }; this.hard = hard; }
  private hard = false;
  /** Skills being played out, in order. */
  private acts: Showing<Event>[] = [];
  private raw = { burn: false, slow: false };
  /** Three clear layers of distance: the fight, a plainer darker middle, and a pale far one that keeps all the haze. Off only to compare with the look before. */
  layered = true;
  /** Fighters stand out by brightness, fire keeps low, and lamps leave the brightest yellow to the fight. Off only to compare with the look before. */
  stand = true;
  private stood2 = { k: 1, a: new THREE.Vector3(), b: new THREE.Vector3() };
  private busy(waiting = false) { return !!this.feat || this.acts.some((a) => (a.from >= 0 || waiting) && this.t < a.from + a.act.end * a.pace && !ANSWERS.includes(a.id)); }
  private begin(a: Showing<Event>, waiting: number) {
    a.from = this.t; a.pace = ANSWERS.includes(a.id) ? 1 : paceFor(waiting); this.anim.until = Math.min(this.anim.until, this.hard ? this.anim.until : this.t);
    this.wind(a); const p = this.heroAt; if (a.gift) { const q = p.clone(); q.y += 2.1 * this.high; this.art.gather(q, GOLD, a.act.hit * a.pace, 14, 3); this.art.seal('toll', this.foeAt, 5.4, GOLD, 1.8, 1.9); this.art.punch(0, 0.85, a.act.hit * a.pace + 0.7); } p.x -= 0.2; this.number(a.gift ? ITEMS[a.gift].gives : SKILLS[a.id].name, 'call', p, 2.55);
  }
  private reveal(a: Showing<Event>) { if (a.shown) return; a.shown = true; this.hit(a.id, a.amount, a.flare, 'cut', a.crit, a.gift); this.tell(a.left); const next = a.after; a.after = []; this.emit(next); }
  private acting() {
    for (const a of [...this.acts]) {
      if (a.from < 0 && !this.busy()) this.begin(a, this.acts.filter((x) => x.from < 0).length - 1);
      if (a.from >= 0 && a.landed && this.t >= a.from + a.act.hit * a.pace) this.reveal(a);
    }
    // too far behind to be worth acting out: the oldest one waiting simply happens
    const late = this.acts.filter((a) => a.from < 0); if (late.length > 2 && late[0].landed) { late[0].from = this.t - 9; this.reveal(late[0]); }
    this.acts = this.acts.filter((a) => a.from < 0 || this.t < a.from + a.act.end * a.pace + (a.shown ? 0 : 1.5));
  }
  /** What the rules have already settled and the eye has not seen yet, so that health bars move with the blow. */
  get owed() { let foe = 0, hero = 0, dying = false; for (const a of this.acts) if (a.landed && !a.shown) { foe += a.amount; for (const e of a.after) if (e.t === 'heal') hero += e.amount; else if (e.t === 'kill') dying = true; } return { foe, hero, dying: dying || this.dying !== null, bill: this.billing || this.receipt.mesh.visible }; }
  /** What his body is doing for a skill just now, and how far through it he is. */
  private get acted(): { name: HeroAnim; k: number } | null {
    if (this.feat) { const t = this.t - this.feat.from; for (const [name, x, y] of this.feat.act.pose) if (t >= x && t < y) return { name, k: (t - x) / (y - x) }; }
    for (const a of [...this.acts].reverse()) { if (a.from < 0) continue; const t = (this.t - a.from) / a.pace; for (const [name, x, y] of a.act.pose) if (t >= x && t < y) return { name, k: (t - x) / (y - x) }; }
    return null;
  }
  private spray(n: number, x: number, y: number, z: number, c: THREE.Color, boost: number, speed: number, size: number, life: number, gravity = 7) {
    if (c === DUST) { const p = new THREE.Vector3(x, y, z); if (n > 7) this.art.dust(p, Math.round(n * 0.55), speed * 0.75, 0.16 + size * 1.2, DIRT, life * 1.15); else for (let i = 0; i < Math.ceil(n / 3); i++) { const q = Math.random() * 6.28; this.art.puff(p, Math.cos(q) * speed * 0.3, 0.3, Math.sin(q) * speed * 0.3, 0.1 + size * 0.8, life, DIRT); } return; }
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(), k = speed * (0.4 + Math.random() * 0.8); this.sparks.add(x, y, z, Math.cos(a) * k * u, k * (0.3 + 0.7 * Math.random()), Math.sin(a) * k * u * 0.6, c, boost * (0.7 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), gravity); }
  }
  private get heroAt() { if (this.site) return this.site.spot.clone(); const z = roadZ(this.x); return new THREE.Vector3(this.x, height(this.x, z), z); }
  private sackV = new THREE.Vector3();
  private get sackAt() { const p = this.hero.mesh.position; return this.sackV.set(p.x - this.dir.x * 0.45 * this.high, p.y + 1.25 * this.high, p.z - this.dir.y * 0.45 * this.high); }
  private get foeAt() { const x = this.x + this.dir.x * this.gap, z = roadZ(this.x) + this.dir.y * this.gap; return new THREE.Vector3(x, height(x, z) + (this.ringX !== null ? 0.1 : 0), z); }
  /** Where blows land: the near side of anything too big to be hit in the middle. */
  private get mark() { const p = this.foeAt, g = this.foe?.giant; if (g) { p.x -= this.dir.x * g.gap * 0.32; p.z -= this.dir.y * g.gap * 0.32; } return p; }
  /** The size of the view, of one of its pixels, and of what lies over its right side, in CSS pixels. */
  get grid(): [number, number, number, number] { return [this.size.w, this.size.h, this.lens.px / Math.min(devicePixelRatio || 1, 3), this.under.right]; }
  private get gap() { return (this.foe ?? this.ending?.foe)?.giant?.gap ?? 2.85; }
  /** A fresh angle for the next stretch, but never so soon that it feels restless. */
  private cut(kind: keyof typeof SHOTS, now = false) {
    if (calm || (!now && (this.t - this.shotAt < 7 || this.busy(true)))) return;
    if (kind === 'fight' && this.foe?.giant) kind = 'boss';
    const set = SHOTS[kind]; this.shot = set[this.shotN++ % set.length]; this.shotAt = this.t;
  }
  /** The Merchant's portrait for the menus. */
  face() { return this.studio.take(this.hand, this.looks, 0.3, { anim: 'stand' }, [53, 37, 68, 68]); }
  private studio = new Studio(() => this.gl);
  /** A foe's portrait for the menus, drawn up for the picture and put away again. */
  mug(id: FoeId) { return trim(still(this.gl, (GIANTS[id]?.make ?? BEASTS[id]!)(), -0.45)); }
  /** A cut-out of him, holding this, to paste over the menus. `taller` says how much his hat and swords add, halved, so that his face stays near where it was and they stop short of the gold. */
  cutout(hand: ArmId, pose: 'idle' | 'hone' | 'swing' | 'lamp') {
    const [yaw, how] = ({ idle: [-0.35, { anim: 'stand' }], hone: [-0.5, { anim: 'hone', k: 0.4 }], swing: [0.35, { anim: 'ready', k: 0.6 }], lamp: [-0.4, { anim: 'cast', k: 0.6 }] } as const)[pose];
    const of = (looks: Looks) => trim(this.studio.take(hand, looks, yaw, how)), him = of(this.looks);
    him.dataset.taller = `${(1 + him.height / of({ set: null }).height) / 2}`; return him;
  }
  private number(what: string | number, kind: Kind, at: THREE.Vector3, up: number, o: Told = {}) {
    const p = at.clone(); p.y += up; p.x += (Math.random() - 0.5) * 0.3; p.project(this.cam);
    this.say(what, kind, (p.x * 0.5 + 0.5) * this.size.w, (-p.y * 0.5 + 0.5) * this.size.h, { dir: this.across, ...o });
  }
  /** Which way across the screen his blows go. */
  private get across() { const a = this.heroAt.project(this.cam), b = this.foeAt.project(this.cam); return Math.sign(b.x - a.x) || 1; }
  /** Name what has just taken hold, a beat after the blow so that the two are read one after the other. */
  private tell(left: Status[] = []) {
    left.forEach((x, i) => this.later(0.32 + i * 0.22, () => { const { text, kind, on } = SAYS[x]; if (on === 'hero') this.number(text, kind, this.heroAt, 2); else if (this.foe) this.number(text, kind, this.foeAt, this.stand ? this.foe.tall + 0.75 : Math.min(1.1, this.foe.tall * 0.5)); }));
  }
  private firstBurn = 0;

  private spawn(id: FoeId) {
    const boss = !!FOES[id].boss, giant = GIANTS[id], s = this.solids.get(id) ?? this.body(id); s.ahead(Infinity);
    this.corpses = this.corpses.filter((c) => c.a !== s); s.dispose();
    this.foe = Object.assign(s, { id, boss, giant, born: this.t }); this.ready = this.out = 0; this.due = 9; this.blowAt = this.slamAt = -9; this.firstBurn = 0;
    if (boss && this.ringX !== null) { this.x = this.ringX - this.gap / 2; this.dir.set(this.ringX - this.x, roadZ(this.ringX) - roadZ(this.x)).normalize(); }
    else { this.cut('fight'); const [x, z] = roadDir(this.x), b = calm ? 0.1 : Math.max(-0.65, Math.min(0.65, this.shot[2] - this.shot[0] + (Math.random() - 0.5) * 0.2)); this.dir.set(x * Math.cos(b) - z * Math.sin(b), x * Math.sin(b) + z * Math.cos(b)); }
    if (boss) this.cut('boss', true);
    this.drawn = -1; this.wound = this.dazed = 0;
    this.scene.add(this.foe.mesh);
    this.burning = this.stunned = false; this.windup = 0;
    // a boss puts the lamps out, arrives in the dark, and is presented
    if (boss) { this.snuff = 1; this.close = 1.9; this.art.seal('toll', this.foeAt, 7.5, WAX, 3, 1.6); this.art.punch(0, 0.9, 0.4); this.later(0.44, () => { cue('arrive'); this.art.dim = 0; this.pulse(this.foeAt, 0xffa080, 30); this.press(0x7c1814, 0.26, this.foeAt); this.stop = 0.12; const p = this.foeAt, m = p.clone(); m.y += 0.4; this.papers.toss(m, p.y, 20, 5.5); this.ripple(p, WAX, 2); this.art.seal('crack', p, 7, WAX, 1.8, 1.2); }); this.later(0.75, () => this.number(FOES[id].name, 'word', this.foeAt, 3)); }
    if (FOES[id].boss) this.later(0.42, () => { this.shake = 0.7; const p = this.foeAt; this.spray(40, p.x, p.y + 0.1, p.z + 0.4, DUST, 0.45, 4.5, 0.12, 0.8); });
    else { const p = this.foeAt; this.spray(16, p.x, p.y + 0.2, p.z, DUST, 0.7, 3, 0.1, 0.7); }
  }

  events(evs: Event[]) {
    if (evs.some((e) => e.t === 'kill')) this.lost = this.t;
    const now: Event[] = [];
    for (const e of evs) if (e.t === 'land') { const a = this.acts.find((x) => x.id === e.id && !x.landed); if (a) Object.assign(a, { landed: true, amount: e.amount, flare: e.flare, crit: e.crit, left: e.left }); }
    if (this.feat && evs.some((e) => e.t === 'land' || e.t === 'kill' || e.t === 'down' || e.t === 'shrink')) this.feat.done = true;
    for (const e of evs) {
      if (e.t === 'turn') this.become(BODY[e.id]);
      // a form's own move plays from the moment he begins it, and its numbers are there by the time the first blow lands
      if (e.t === 'cast' && e.move) { this.perform(e.move, [], e.time - 0.5); continue; }
      if (e.t === 'land' && e.move) { if (this.feat?.id === e.move) this.feat.amounts.push(...(e.hits ?? [])); else if (e.amount) this.hit('swing', e.amount, false, 'kick'); this.tell(e.left); continue; }
      if (e.t === 'cast') {
        const a: Showing<Event> = { id: e.id, act: actFor(ACTS[e.id], e.gift), from: -1, pace: 1, lit: this.raw.burn, held: this.raw.slow, landed: false, shown: false, amount: 0, flare: false, after: [], gift: e.gift };
        const l = evs.find((x) => x.t === 'land' && x.id === e.id); if (l?.t === 'land') Object.assign(a, { landed: true, amount: l.amount, flare: l.flare, crit: l.crit, left: l.left });
        this.emit(now.splice(0)); this.acts.push(a); if (ANSWERS.includes(a.id)) this.begin(a, 0); continue;
      }
      if (e.t === 'land' && this.acts.some((x) => x.id === e.id && x.landed && !x.shown)) continue;
      // whatever came of a skill waits until the skill has been seen to do it
      const owed = AFTER.has(e.t) ? this.acts.filter((x) => x.landed && !x.shown).pop() : undefined;
      if (owed) owed.after.push(e); else now.push(e);
    }
    this.emit(now); this.acting();
  }
  private emit(evs: Event[]) {
    // good news that came with a win waits until the blow is over
    if (this.dying !== null || evs.some((e) => e.t === 'kill')) { const kept = evs.filter((e) => NEWS.has(e.t)); if (kept.length) { this.told = true; evs = evs.filter((e) => !NEWS.has(e.t)); this.later(this.foe?.boss ? HUSH.boss : HUSH.creep, () => { const was = this.dying; this.dying = null; this.emit(kept); this.dying = was; }); } }
    for (const e of evs) sound.beats(heard(e));
    for (const e of evs) switch (e.t) {
      case 'walk': { const met = this.met, paid = this.dying !== null && this.foe; this.later(!paid ? 0.35 : calm ? 0.8 : paid.boss ? BOSS.walk : CREEP.walk * hurry(this.t - this.lost), () => { if (met !== this.met) return; this.ending = null; this.walking = true; this.way++; this.wayAt = 0; this.ringX = null; this.cut('walk'); }); break; }
      // on slow frames the rules run ahead of the picture: the last foe falls before the next arrives, or its end is put down to the new one
      case 'spawn': this.traits.clear(); this.fell(); this.ending = null; this.payoff.stow(); this.met++; this.walking = false; this.spawn(e.id); this.play('startle', 0.42); if (this.handing) { this.handing = false; this.later(0.2, () => { if (!this.foe) return; const p = this.foeAt, from = this.heroAt; from.y += 1; const m = p.clone(); m.y += Math.min(2.4, this.foe.tall) * 0.5; this.art.trail(from, m, EMBER, { time: 0.25, fat: true }); this.later(0.25, () => { this.art.blaze(m, 0.9, 18, 0.5); this.art.ring(p, EMBER, 26, 5, 0.45); this.pulse(m, 0xff6018, 16); cue('coals'); }); }); } if (this.met2) { this.met2 = false; this.later(0.25, () => { if (!this.foe) return; const p = this.foeAt, m = p.clone(); m.y += Math.min(2.4, this.foe.tall) * 0.5; this.art.star(m, 0.9, GOLD, 0.14); this.art.shards(m, 14, 3.5, 0.05, BONE, { g: 8, life: 0.8 }); this.art.dust(p, 12, 3, 0.22, DUST, 0.8); this.shake = Math.max(this.shake, 0.5); cue('bonk'); }); } break;
      case 'trait': this.traits.event(e); break;
      case 'grew': this.found.event(e); break;
      case 'coin': this.found.event(e); cue('coins', { vol: 0.35 }); break;
      case 'risen': this.found.event(e); cue('rise'); this.later(0.9, () => this.number('I got bored.', 'heal', this.heroAt, 2)); break;
      case 'swing': {
        if (e.twin) this.twin = 0.4; // seeing double: for the length of the swing there are two of him
        // cleaver, fist, boot, and now and then whatever comes out of the sack first
        if (this.busy()) { this.graze(e.amount, e.crit); break; }
        const move = this.move; this.blow++;
        if (move !== 'fling') { if (this.primed !== move || this.anim.name !== move) { this.play(move, this.stroke); this.anim.from -= this.stroke * LANDS; this.anim.until -= this.stroke * LANDS; } this.primed = null; this.hit('swing', e.amount, false, move, e.crit); if (this.shape) this.thump(); }
        else if (evs.some((x) => x.t === 'kill')) { this.play('cut', this.stroke); this.anim.from -= this.stroke * LANDS; this.anim.until -= this.stroke * LANDS; this.hit('swing', e.amount, false, 'cut', e.crit); }
        else { this.play('fling', 0.3); this.toss(JUNK[Math.floor(Math.random() * JUNK.length)], 0.17, 0.5); this.later(0.17, () => this.hit('swing', e.amount, false, 'fling', e.crit)); }
        break;
      }
      case 'land': this.hit(e.id, e.amount, e.flare, 'cut', e.crit); this.tell(e.left); break;
      // a burn that has been stoked says so in every tick
      case 'burn': if (this.foe) { this.firstBurn ||= e.amount; this.number(e.amount, e.amount > this.firstBurn * 1.5 ? 'hotburn' : 'burn', this.foeAt, Math.min(1.5, this.foe.tall * 0.6)); } break;
      case 'bleed': if (this.foe) this.number(e.amount, 'bleed', this.foeAt, Math.min(1.3, this.foe.tall * 0.5)); break;
      case 'heal': { this.art.embers(this.heroAt, 0.7, 40, 0.5, MINT, 1.6); this.pulse(this.heroAt, 0x70ffb0, 6); this.art.seal('ward', this.heroAt, 2.2, MINT, 1.2, 0.9); this.number(e.amount, 'heal', this.heroAt, 2.2); const p = this.heroAt; for (let i = 0; i < 16; i++) this.sparks.add(p.x + (Math.random() - 0.5) * 1.3, p.y + Math.random(), p.z + 0.2, 0, 1 + Math.random(), 0, MINT, 1.8, 0.08, 0.9, 0); break; }
      case 'foeSwing': if (e.missed) { this.number('Miss!', 'block', this.heroAt, 2); break; } this.struck(e.amount, false, e.blocked); break;
      case 'foeHeavy': if (e.missed) { this.number('Miss!', 'block', this.heroAt, 2); break; } this.struck(e.amount, true, e.blocked); break;
      case 'foeCast': { this.omen(e.kind); break; }
      case 'trick': this.tricks.event(e); break;
      case 'regrow': if (this.foe) { const p = this.foeAt, up = Math.min(2.4, this.foe.tall * 0.7); this.number(e.amount, 'regrow', p, up); for (let i = 0; i < 14; i++) this.sparks.add(p.x + (Math.random() - 0.5) * 2.6, p.y + Math.random() * up, p.z + 0.4, 0, 0.8 + Math.random(), 0, MINT, 1.6, 0.08, 0.9, 0); } break;
      case 'foeDrain': { const h = this.heroAt, p = this.foeAt; for (let i = 0; i < 5; i++) { const a = h.clone(), b = p.clone(); a.y += 0.5 + Math.random() * 0.8; b.y += (this.foe?.tall ?? 1.5) * 0.6; const c = a.clone().lerp(b, 0.5); c.y += 0.5 + Math.random(); c.z += Math.random() * 2 - 1; this.art.trail(a, b, VIOLET, { c, time: 0.55, wait: i * 0.06, fat: true }); } this.hero.flash(0xc070ff, 0.45); this.number(e.amount, 'drain', h, 1.9); for (let i = 0; i < 12; i++) this.sparks.add(h.x + 0.2, h.y + 0.6 + Math.random(), h.z + 0.2, (p.x - h.x) * 2, 0.4 + Math.random(), (p.z - h.z) * 2, VIOLET, 3, 0.1, 0.5, 0); break; }
      case 'broken': { const p = this.foeAt; this.number('Broken!', 'broken', p, 2.2); { const m = p.clone(); m.y += 1; this.art.burst(m, VIOLET, 16, 2.6, 0.07); this.art.punch(0.5); } this.spray(26, p.x, p.y + 1.2, p.z + 0.4, VIOLET, 3, 5, 0.1, 0.6); break; }
      case 'stagger': if (this.foe) { this.number('Staggered!', 'word', this.foeAt, Math.min(2.8, this.foe.tall), e.perfect ? { over: 'Perfect!' } : {}); this.shake = Math.max(this.shake, e.perfect ? 0.5 : 0.35);
        // guard gone, and everything it was holding with it
        const p = this.foeAt, m = p.clone(); m.y += Math.min(1.6, this.foe.tall * 0.6); this.papers.toss(m, p.y, this.foe.boss ? 26 : 16, 5); this.spray(24, m.x, m.y, m.z + 0.2, GOLD, 2, 5, 0.09, 1.1, 8); if (FOES[this.foe.id].hoard) this.loose.spill('coin', m, 60, 4.4, 0.2, 1.5); this.art.burst(m, WHITE, 14, 2.6, 0.08, 0.3); this.art.punch(0.12); this.pulse(p, 0xd0fff0, 11); this.stop = 0.1; this.press(0x1c6860, e.perfect ? 0.2 : 0.12, p); this.close = Math.max(this.close, 0.8); } break;
      case 'kill': this.acts = this.acts.filter((a) => a.landed || a.shown); this.dying = e.gold; this.later(0.08, () => this.pay()); break;
      case 'spike': { const p = this.foeAt, m = p.clone(); m.y += 1; this.foe?.flash(0xffffff, 0.5); this.number(e.amount, 'spike', p, 1.8); this.art.burst(m, GOLD, 10, 1.6, 0.06); break; }
      // the weapon comes out, and so does a good deal else
      case 'wrench': { const p = this.mark, m = p.clone(); m.y += this.foe ? Math.min(1.4, this.foe.tall * 0.5) : 0.8; this.play('cutUp', this.stroke, true); this.foe?.flash(0xffffff, 0.5); this.art.star(m, 1.1, STEEL, 0.18); this.art.spit(m, -this.dir.x, -this.dir.y, 50, 5, STEEL); this.art.shards(m, 18, 3.6, 0.05, BLOOD, { life: 0.7 }); this.pulse(m, 0xffe0b0, 12); this.stop = 0.06; this.shake = Math.max(this.shake, 0.42); this.number(e.amount, 'blow', p, 1.9, { crit: 'sharp' }); break; }
      case 'mark': this.later(0.5, () => { const p = this.heroAt; this.spray(18, p.x, p.y + 1, p.z, MINT, 1.8, 4, 0.08, 0.8, 4); this.number(`${SKILLS[e.id].name}: mark ${e.mark}`, 'word', p, 2.6); }); break;
      case 'eat': { const p = this.heroAt; this.number(e.amount, 'heal', p, 2.2); this.spray(7, p.x + this.dir.x * 0.3, p.y + 1.35, p.z + 0.3, DUST, 1.1, 1.8, 0.07, 0.5, 6); break; }
      case 'haul': if (this.site) this.hauled(e.job, e.amount); break;
      case 'made': if (this.site) { const p = this.heroAt; this.art.seal('toll', p, 3, GOLD, 1.6); this.spray(40, p.x + 1.1, p.y + 1.2, p.z, GOLD, 2.6, 4.5, 0.08, 1, 5); this.pulse(p, 0xffc860, 14); this.number(e.make.what === 'supper' ? 'Dinner' : 'Good as mine', 'word', p, 2.6); } break;
      case 'jobMark': this.later(0.4, () => { const p = this.heroAt; this.spray(18, p.x, p.y + 1, p.z, MINT, 1.8, 4, 0.08, 0.8, 4); this.number(`${JOBS[e.job].name}: mark ${e.mark}`, 'word', p, 2.6); }); break;
      case 'thing': this.later(0.55, () => { const p = this.heroAt; this.art.coil(p, GOLD, 0.8, 2.6, 1); this.pulse(p, 0xffc860, 12); this.number(ITEMS[e.id].name, 'word', p, 2.7, { over: 'Found' }); }); break;
      case 'rare': this.later(0.55, () => { const p = this.heroAt; this.art.coil(p, GOLD, 0.8, 2.6, 1); this.spray(26, p.x, p.y + 1, p.z, GOLD, 2.2, 4, 0.08, 0.9, 5); this.pulse(p, 0xffc860, 12); this.number(FINDS[e.id].name, 'word', p, 2.7, { over: 'Found' }); }); break;
      // a good hand at the right moment
      case 'helped': { const p = this.heroAt; this.spray(12, p.x + 0.6, p.y + 1.1, p.z + 0.3, MINT, 1.8, 3.2, 0.07, 0.5, 5); this.number('Nicely', 'word', p, 2.5); break; }
      case 'roof': this.later(0.5, () => { const p = this.heroAt, m = p.clone(); m.y += 3.4; m.x -= 0.5; this.loose.spill('rock', m, 26, 1.2, 0, 2.2); this.spray(40, p.x, p.y + 0.4, p.z, DUST, 0.35, 4, 0.13, 1.1, 4); this.shake = 0.45; this.play('startle', 0.7); this.number('Under it', 'word', p, 2.8); }); break;
      case 'kept': this.later(0.55, () => { const p = this.heroAt; this.art.coil(p, GOLD, 0.8, 2.6, 1); this.spray(26, p.x, p.y + 1, p.z, GOLD, 2.2, 4, 0.08, 0.9, 5); this.pulse(p, 0xffc860, 12); this.number(KEEPS[e.id].name, 'word', p, 2.7, { over: 'For the collection' }); }); break;
      case 'learn': this.later(0.55, () => { const p = this.heroAt; this.art.seal('ward', p, 3.2, TEAL, 1.6, 1.6); this.art.coil(p, TEAL, 0.8, 2.6, 1); this.pulse(p, 0x80ffe0, 14); this.number(SKILLS[e.id].name, 'word', p, 2.7); }); break;
      case 'form': this.later(1.6, () => { const p = this.heroAt; this.art.coil(p, EMBER, 0.9, 2.8, 1.2); this.pulse(p, 0xffb040, 16); this.number(FORMS[BODY[e.id]].name, 'word', p, 2.7, { over: 'He can be a' }); }); break;
      case 'level': this.worker ||= e.level >= 2; this.later(0.5, () => { const p = this.heroAt; this.art.seal('toll', p, 3, GOLD, 1.6); this.art.coil(p, GOLD, 0.8, 2.6, 1); this.spray(36, p.x, p.y + 0.6, p.z, GOLD, 2.4, 4, 0.08, 1.1, 4); this.number(`Level ${e.level}`, 'word', p, 2.6); }); break;
      case 'deeper': this.expect(e.depth); break;
      case 'down': this.drop && (this.drop.a.mesh.visible = false, this.drop = null); this.acts = []; this.play('down', 2.4, true); this.hurtFx = 1; if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.later(2, () => { this.ringX = null; this.world.showRing(null); }); break;
    }
  }
  approachBoss() { if (this.chief) this.soon = [this.chief, ...this.soon.filter((id) => id !== this.chief)]; this.ending = null; this.dying = null; this.payoff.stow(); if (!calm) { this.shot = [-1.05, 0.17, 0]; this.shotAt = this.t; } this.ringX = this.x + 7.9; this.world.showRing(this.ringX); if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.walking = true; }
  /** Lasting conditions come from the state every frame, so they can never drift from the rules. */
  /** ahead: seconds since the rules last moved. They go in tenths of a second, and a body that moved with them would go in jerks. */
  setFight(s: State, ahead = 0) {
    this.bring(s);
    const e = s.enemy, f = s.party[0]; if (s.form && !this.bodies.has(BODY[s.form]) && laid(SKINS[BODY[s.form]])) this.fetch(BODY[s.form]); this.become(s.form && (f.turned ?? 0) > 0 ? BODY[s.form] : null);
    this.honed = !!(f?.sharp || f?.keen);
    this.raw = { burn: !!e && e.burn > 0, slow: !!e && e.slow > 0 }; this.kept.nails = e?.nails ?? 0; this.kept.rat = (f?.rat ?? 0) > 0; const coming = (id: SkillId) => this.acts.some((a) => !a.shown && a.id === id); this.kept.glue = (e?.glue ?? 0) > 0 && !coming('glue'); this.kept.eggs = (e?.eggs ?? 0) > 0 && !coming('eggs');
    // the second of a Wrong Bottle is thrown as well, in time to land when the rules say it does
    const second = f?.second; if (!second || second.left > 0.4) this.lobbed = false; else if (!this.lobbed) { this.lobbed = true; this.toss('bottle', second.left, 0.9, 1); if (!this.busy()) this.play('fling', 0.45); }
    this.tricks.state = { candles: e?.candles ?? -1, buried: f?.buried !== undefined, tide: !!e?.tide, rooted: !!f?.rooted, bark: e?.bark ?? 0, taken: f?.taken ? f.slots[f.taken.slot]?.skill : undefined, debt: e?.debt ?? -1, mired: !!f?.mired };
    this.kept.smoke = this.smoked && (e?.miss ?? 0) > 0; if (!this.kept.smoke) this.smoked = false; this.kept.alight = (f?.alight ?? 0) > 0 && !coming('alight'); if (s.handed) this.handing = true; this.found.state = { seed: e?.seed ? e.seed.size : -1, ringer: f?.ringer ?? 0, double: (f?.double ?? 0) > 0, plate: f?.plate ? f.plate.coins : -1, reels: e && f ? reels(f, e) : 0, roof: !!e?.roof, hands: e && e.slow > 0 ? e.hands ?? 0 : 0 };
    this.kept.boil = f?.slots.some((x) => x?.skill === 'kettle') ? Math.min(1, (f.kettle ?? 0) / KETTLE.full) : -1; this.drank = f?.bottle;
    // a foe does not catch before the bottle arrives, nor go out before the bellows are done with it
    const fire = this.acts.find((a) => !a.shown && FIRE.includes(a.id)), jaws = this.acts.find((a) => !a.shown && a.id === 'frost'), dig = this.acts.find((a) => !a.shown && a.id === 'grave');
    this.dug = !!this.foe && !dig && (!!e?.hole || (this.raw.slow && !this.jawed && !this.shape && !((e?.glue ?? 0) > 0))); if (!this.raw.slow && !jaws) this.jawed = false;
    this.burning = !!this.foe && (fire ? fire.lit : this.raw.burn); this.stunned = (!!e && e.stagger > 0) || !!this.ending; this.slowed = !!this.foe && (jaws ? jaws.held : this.raw.slow);
    const c = e?.cast ? FOES[e.id].casts[e.cast.i] : null;
    this.windup = c ? 1 : 0; this.channel = c?.kind === 'channel';
    this.next = e ? Math.max(0, blowIn(e) - ahead) : 9;
    this.mine = e && !f.casting && e.hp > 0 && !this.shape ? Math.max(0, Math.ceil(f.swing / (TICK * haste(f, s))) * TICK - ahead) : 9;
  }

  /** The first two beats of a skill: what he is holding, and what leaves it. */
  private wind({ id, act, pace, lit, gift }: Showing<Event>) {
    const own = gift && GIFTS[gift]; if (own) { for (const [t, c, how] of own.beats) this.later(t * pace, () => cue(c, how)); own.wind(this.lend(pace)); return; }
    this.found.wind(id, act.hit, pace);
    const lamp = this.heroAt; lamp.y += 2.1 * this.high;  const time = act.hit * pace, at = (t: number, f: () => void) => this.later(t * pace, f), chest = () => { const q = this.heroAt; q.x += this.dir.x * 0.45 * this.high; q.z += this.dir.y * 0.45 * this.high; q.y += 0.9 * this.high; return q; };
    const paw = () => { const q = this.heroAt; this.spray(4, q.x - this.dir.x * 0.4, q.y + 0.1, q.z - this.dir.y * 0.4, DUST, 0.45, 2, 0.1, 0.45); }, over = () => { const q = this.heroAt; q.x -= this.dir.x * 0.35; q.z -= this.dir.y * 0.35; q.y += 1.75; return q; };
    for (const [t, c, how] of BEATS[id] ?? []) at(t, () => cue(c, how));
    switch (id) {
      // three spadefuls, each thrown over his shoulder
      case 'grave': for (const w of [0.3, 0.65, 0.98]) at(w, () => { const q = this.mark; this.loose.spill('rock', q, 5, 2.6, 0, 0.9); this.art.dust(q, 7, 1.8, 0.18, DIRT, 0.7); this.art.star(q, 0.35, STEEL, 0.1); this.shake = Math.max(this.shake, 0.12); }); break;
      case 'reel': at(0.02, paw); at(0.2, paw); break;
      // round and round first, and it jingles
      case 'change': for (let i = 0; i < 12; i++) at(0.06 + i * 0.05, () => { const q = this.heroAt, a = i * 1.5; q.x += Math.cos(a) * 0.8; q.z += Math.sin(a) * 0.8; q.y += 1.3; this.art.ember(q, Math.cos(a + 1.5) * 1.6, 0.5, Math.sin(a + 1.5) * 1.6, GOLD, 2, 0.45); }); break;
      // the rag is alight before it leaves his hand, and it trails fire all the way
      case 'kindle': for (let i = 0; i < 9; i++) at(0.12 + i * 0.045, () => { const q = over(); this.art.flame(q, 0.17, 0.2); this.art.ember(q, 0, 1, 0, EMBER, 1.8, 0.4); }); at(0.55, () => this.toss('bottle', (act.hit - 0.55) * pace, 1.1)); break;
      case 'coals': for (let i = 0; i < 7; i++) at(0.12 + i * 0.055, () => { const q = over(); this.art.ember(q, (Math.random() - 0.5) * 0.8, 1.3, 0, EMBER, 2, 0.5); if (i % 2) this.art.puff(q, 0, 0.7, 0, 0.08, 0.5, SOOT); }); at(0.55, () => this.toss('jar', (act.hit - 0.55) * pace, 1.3)); break;
      case 'frost': at(0.57, () => this.toss('trap', (act.hit - 0.57) * pace, 0.8)); break;
      case 'anchor': this.heave(time, 'anchor'); break;
      // one at a time, so they can be counted
      case 'skulls': for (const i of [0, 1, 2]) { at(0.2 + i * 0.28, () => this.toss('skull', 0.32 * pace, 0.45 + i * 0.25, i)); if (i < 2) at(0.52 + i * 0.28, () => { if (!this.foe) return; const m = this.mark; m.y += Math.min(1.1, this.foe.tall * 0.45); this.sting(m, BONE); this.art.shards(m, 6, 3, 0.045, BONE, { life: 0.7 }); this.pulse(m, 0xffe0a0, 9); this.foe.flash(0xd8d0c0, 0.2); }); } break;
      // sparks off the edge, once a stroke
      case 'sharpen': for (const w of [0.2, 0.45, 0.7, 0.92]) at(w, () => { const q = this.self.kit.stone.getWorldPosition(new THREE.Vector3()); this.art.star(q, 0.4, GOLD, 0.1); for (let i = 0; i < 16; i++) this.sparks.add(q.x, q.y + 0.05, q.z + 0.05, this.dir.x * (1 + Math.random() * 3) + Math.random() - 0.5, 1 + Math.random() * 2.4, this.dir.y * 3 * Math.random(), GOLD, 3, 0.07, 0.45, 8); }); break;
      // out it all comes
      case 'rummage': for (let i = 0; i < 5; i++) at(0.2 + i * 0.17, () => { const q = this.heroAt, a = (i * 2.4) % 6.28; this.toss(JUNK[i % JUNK.length], 0.6, 1.7, 0, new THREE.Vector3(q.x + Math.cos(a) * 1.8, q.y + 0.1, q.z + Math.sin(a) * 1.2)); this.spray(5, q.x, q.y + 1.9 * this.high, q.z, DUST, 0.6, 2.2, 0.09, 0.5); }); break;
      case 'bite': for (const w of [0.05, 0.22, 0.38]) at(w, paw); at(act.hit - 0.15, () => { this.lunge = 1; this.leap = 1; }); break;
      case 'bonk': for (const w of [0.05, 0.2, 0.35, 0.5]) at(w, paw); at(act.hit - 0.15, () => { this.lunge = 1; this.leap = 1; }); break;
      // the thread goes in and out, and each pass closes a little more
      case 'snack': for (let i = 0; i < 3; i++) at(0.1 + i * 0.333, () => { const b = chest(); b.y -= 0.05; this.art.star(b, 0.3, MINT, 0.14); this.art.shards(b, 4, 1.4, 0.03, MINT, { life: 0.4 }); }); break;
      case 'guard': { const q = chest(); this.art.gather(q, ICE, 0.25, 8, 1.2); this.art.seal('ward', this.heroAt, 2.1, ICE, 0.9, 1.1); break; }
      // behind the haft, and the weight goes back for the next one
      case 'lean': { const q = chest(); this.art.gather(q, STEEL, 0.25, 8, 1.2); this.art.seal('ward', this.heroAt, 2.1, ICE, 0.9, 1.1); at(0.5, () => this.art.gather(over(), GOLD, 0.5, 14, 1)); break; }
      // up it goes, and the whole of him after it
      case 'timber': at(0.1, paw); at(0.3, () => this.art.gather(over(), STEEL, 0.45, 12, 1.2)); at(act.hit - 0.15, () => { this.lunge = 1; }); break;
      // four times round, each wider than the last
      case 'spin': for (let i = 0; i < 4; i++) at(0.12 + i * 0.24, () => { const q = this.heroAt, r = 0.8 + i * 0.2; this.spray(6 + i * 3, q.x, q.y + 0.1, q.z, DUST, 0.5, 2.4 + i * 0.5, 0.11, 0.6, 3); for (let j = 0; j < 9; j++) { const a = i * 1.6 + j * 0.5, m = q.clone(); m.x += Math.cos(a) * r; m.z += Math.sin(a) * r; m.y += 0.9; this.art.ember(m, -Math.sin(a) * 2.4, 0.3, Math.cos(a) * 2.4, STEEL, 1.8, 0.35); } if (i < 3 && this.foe) { const m = this.mark; m.y += Math.min(1.1, this.foe.tall * 0.45); this.sting(m, STEEL); this.foe.flash(0xd8d0c0, 0.15); } }); break;
      case 'stuck': at(0.05, paw); at(act.hit - 0.15, () => { this.lunge = 1; }); break;
      case 'slaps': at(act.hit - 0.1, () => { this.lunge = 0.7; }); break;
      // nothing at all, very carefully
      case 'still': for (let i = 0; i < 6; i++) at(0.2 + i * 0.45, () => { const q = this.heroAt; q.y += 0.3; this.art.embers(q, 0.5, 5, 0.3, TEAL, 1.2); }); at(act.hit - 0.5, () => this.art.gather(chest(), TEAL, 0.45, 22, 1.4)); break;
      case 'drink': at(0.3, () => { const q = over(); q.x += this.dir.x * 0.5; q.z += this.dir.y * 0.5; this.art.shards(q, 8, 1.4, 0.035, GOLD, { life: 0.5 }); }); this.art.gather(chest(), WAX, 0.4, 14, 1.3); break;
      // a stake either side, and a knot
      case 'wire': for (const w of [0.2, 0.42]) at(w, () => { const q = this.mark; q.x -= this.dir.x * 0.7; q.z -= this.dir.y * 0.7; this.art.star(q, 0.25, STEEL, 0.1); this.art.dust(q, 4, 1, 0.12, DIRT, 0.5); }); break;
      case 'gale': STROKES.forEach((w, i) => at(w, () => this.gust(i, lit))); break;
      // a pot of glue, two eggs, whatever was nearest, and a long pull at the last bottle
      case 'douse': at(0.4, () => this.toss('pan', (act.hit - 0.4) * pace, 1.2)); break;
      case 'blaze': at(0.55, () => this.toss('bottle', (act.hit - 0.55) * pace, 1.3)); break;
      case 'alight': at(0.2, () => { const q = this.heroAt; q.y += 0.8; this.art.blaze(q, 0.7, 16, 0.5); this.pulse(q, 0xff6018, 14); }); break;
      case 'kettle': at(0.5, () => this.toss('kettle', (act.hit - 0.5) * pace, 1.4)); break;
      // back he goes, then all the way in; the longer the foe has been held the more dust he raises
      case 'run': for (const w of [0.05, 0.25, 0.45, 0.65, 0.85]) at(w, paw); at(act.hit - 0.15, () => { this.lunge = 1; this.leap = 1; }); break;
      case 'next': for (const w of [0.05, 0.2, 0.35, 0.5]) at(w, paw); at(act.hit - 0.15, () => { this.lunge = 1; this.leap = 1; }); break;
      case 'glue': at(0.55, () => this.toss('glue', (act.hit - 0.55) * pace, 1.2)); break;
      case 'eggs': for (const i of [0, 1]) at(0.5 + i * 0.12, () => this.toss('egg', (act.hit - 0.5 - i * 0.12) * pace, 1 + i * 0.3, i)); break;
      case 'wrong': at(0.45, () => this.toss('bottle', (act.hit - 0.45) * pace, 1.1)); break;
      case 'swig': at(0.25, () => { const q = over(); q.x += this.dir.x * 0.5; q.z += this.dir.y * 0.5; this.art.shards(q, 6, 1.2, 0.035, this.drank === 'glue' ? GLUE : this.drank === 'eggs' ? STINK : EMBER, { life: 0.5 }); }); break;
      // wound up, then set down at the foe's foot
      case 'rat': at(0.3, () => { const q = this.mark; q.x -= this.dir.x * 0.6; q.z -= this.dir.y * 0.6; q.y += 0.1; this.toss('rat', (act.hit - 0.3) * pace, 0.5, 0, q); }); break;
      // the bit comes off the foe into his hand, and goes straight back
      case 'keep': at(0.08, () => { const a = this.item('bit', 0), from = this.mark, to = chest(); from.y += Math.min(1.1, (this.foe?.tall ?? 1.5) * 0.45); this.art.shards(from, 6, 2, 0.035, BONE, { life: 0.5 }); this.flights = this.flights.filter((f) => f.a !== a); this.flights.push({ a, from, to, t: 0, time: 0.36 * pace, arc: 0.5 }); a.mesh.visible = true; a.mesh.scale.setScalar(1.2); }); at(0.5, () => this.toss('bit', (act.hit - 0.5) * pace, 0.25)); break;
    }
  }
  /** One stroke of the bellows: wind you can see leaving the nozzle, and what it does to whatever is in front of it. */
  private gust(n: number, lit: boolean) {
    const foe = this.foe, a = this.heroAt, p = this.mark, k = 1 + n * 0.35, big = foe?.giant ? 1.7 : 1; a.x += this.dir.x * 1.4 * this.high ** 0.7; a.z += this.dir.y * 1.4 * this.high ** 0.7; a.y += 0.68 * this.high;
    const sx = -this.dir.y, sz = this.dir.x; this.art.star(a, 0.2 + n * 0.06, STEAM, 0.1);
    // it leaves the nozzle turning, and the turn opens out until it is as wide as whatever is in the way
    const far = Math.max(1.2, Math.hypot(p.x - a.x, p.z - a.z) + 0.7);
    for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 30; i++) {
      const u = i / 30, q = arm * 2.094 + u * 10 + n, r = 0.08 + u * 0.62 * Math.min(1.3, big), w = Math.cos(q) * r, m = a.clone(); m.x += this.dir.x * far * u + sx * w; m.z += this.dir.y * far * u + sz * w; m.y += Math.sin(q) * r - u * 0.25;
      this.art.glints.add(m, this.dir.x * 2.6, 0, this.dir.y * 2.6, BREATH, { life: 0.24 + Math.random() * 0.18, wait: u * 0.24, boost: 6 - u * 2, drag: 2, size: i % 3 ? 1 : 2 });
    }
    for (let i = 0; i < 7; i++) { const v = 5 + Math.random() * 4, w = (Math.random() - 0.5) * 2.4; this.art.puff(a, this.dir.x * v + sx * w, (Math.random() - 0.5) * 1.2, this.dir.y * v + sz * w, 0.07 + Math.random() * 0.08, 0.35 + Math.random() * 0.2, STEAM, i * 0.012); }
    { const g = this.heroAt; g.x += this.dir.x * 1.2; g.z += this.dir.y * 1.2; g.y += 0.08; for (let i = 0; i < 5; i++) { const v = 3 + Math.random() * 3; this.art.puff(g, this.dir.x * v + sx * (Math.random() - 0.5) * 2, 0.3, this.dir.y * v + sz * (Math.random() - 0.5) * 2, 0.1, 0.5, DIRT, i * 0.02); } }
    // motes of dust and ash caught in the breath show which way it runs; past a fire they are embers
    for (let i = 0; i < 30 + n * 10; i++) { const w = (Math.random() - 0.5) * 1.1 * big, v = 5 + Math.random() * 5, y = (Math.random() - 0.35) * 1.5; this.art.glints.add(a, this.dir.x * v + sx * w * 2, y, this.dir.y * v + sz * w * 2, WIND, { life: 0.4 + Math.random() * 0.45, drag: 0.9, swirl: 0.35, boost: 2.6, size: 1, wait: Math.random() * 0.16, tail: 2 }); }
    this.shove = 1;
    // fire leans away from it, and every breath makes it bigger
    if (lit && foe) for (let i = 0; i < 12 + n * 8; i++) { const w = (Math.random() - 0.5) * 1.1 * big, m = p.clone(); m.x += sx * w; m.z += sz * w; m.y += (0.15 + Math.random() * 0.35) * k; const wait = 0.12 + Math.random() * 0.22; if (i % 2) this.art.lick(m, this.dir.x * 1.5, 0.9 + Math.random(), this.dir.y * 1.5, (0.2 + Math.random() * 0.14) * k * big, 0.32 + Math.random() * 0.16, wait); this.art.ember(m, this.dir.x * 4, 1 + Math.random() * 2, this.dir.y * 4, EMBER, 1.9, 0.6); }
  }
  private shove = 0;
  /** A small blow: a glint where it lands, and a fan of sparks carried on the way the blow was going. */
  private sting(m: THREE.Vector3, c: THREE.Color) {
    this.art.star(m, 0.5, c, 0.12); for (let i = 0; i < 16; i++) { const k = 1.5 + Math.random() * 3.5, w = (Math.random() - 0.5) * 2.4; this.art.glints.add(m, this.dir.x * k - this.dir.y * w, (Math.random() - 0.1) * 3, this.dir.y * k + this.dir.x * w, i % 3 ? GOLD : c, { life: 0.3 + Math.random() * 0.4, g: 8, boost: 6, tail: 2 }); }
  }
  /** An ordinary blow landing while he is busy with something better. */
  /** Covered up, and not staggering: blows glance off it. */
  private get covered() { return !!this.foe && !!FOES[this.foe.id].hoard && !this.stunned; }
  private graze(amount: number, crit?: Combo) { const p = this.mark, m = p.clone(); m.y += this.foe ? Math.min(1.2, this.foe.tall * 0.45) : 0.8; cue('graze'); this.art.star(m, 0.2, BONE, 0.08); this.number(amount, kindOf('swing', this.foe?.id, this.covered), p, 1.5, { crit }); }
  /** Drag something enormous out of the sack, so that it lands as the blow does. */
  private heave(land: number, id: Heavy | WeaponId = STOCK[this.used++ % STOCK.length]) {
    let a = this.heavies.get(id);
    if (!a) { this.heavies.set(id, a = new Thing(id in ARMS ? heavyArm(id as WeaponId) : heavy(id as Heavy))); this.scene.add(a.mesh); }
    if (this.drop) this.drop.a.mesh.visible = false;
    a.u.gone.value = 0; a.u.glow.value = 1; this.drop = { a, t: 0, land };
  }
  private heaved(dt: number) {
    const d = this.drop; if (!d) return;
    const k = (d.t += dt) / d.land, m = d.a.mesh, h = this.heroAt, p = (this.landed ?? this.mark).clone(), after = d.t - d.land;
    // against something enormous it has to be bigger, start higher and come down on the side you can see
    const vast = this.foe?.giant ? 1 : 0, size = 0.8 + vast * 0.5, high = vast ? Math.min(5, this.foe!.tall + 0.7) : Math.max(2.3, this.shape ? FORMS[this.shape].tall + 0.5 : 0), sx = Math.sin(this.yaw), sz = Math.cos(this.yaw); p.x += sx * 1.3 * vast; p.z += sz * 1.3 * vast; const rx = vast ? sx * 0.9 - this.dir.x * 0.5 : this.dir.x, rz = vast ? sz * 0.9 - this.dir.y * 0.5 : this.dir.y;
    m.visible = true;
    if (k < 1) {
      // out of the mouth of the sack, up, a moment to be appreciated, and down
      const up = Math.min(1, k / 0.55), e = 1 - (1 - up) ** 3, fall = Math.max(0, (k - 0.8) / 0.2) ** 2, s = 0.25 + 0.75 * e;
      m.scale.setScalar(s * size); m.position.set(h.x + (p.x - h.x) * e, h.y + 1.6 * this.high + (high - 1.6 * this.high) * e - (high - this.top) * fall, h.z + (p.z - h.z) * e - 0.2);
    } else {
      const roll = Math.min(1, Math.max(0, after - 0.3) / 0.45), y = this.top * (1 - roll * roll);
      m.scale.setScalar(size); m.position.set(p.x + rx * roll * 1.1, p.y + y + (roll < 1 ? 0 : Math.abs(Math.sin((after - 0.75) * 9)) * 0.12 * Math.max(0, 1.1 - after)), p.z + rz * roll * 1.1 - 0.1 - roll * 0.4);
      d.a.u.gone.value = Math.max(0, (after - 0.95) * 1.8);
      if (after > 1.6) { m.visible = false; this.drop = null; this.landed = null; }
    }
    d.a.pose(this.yaw + 0.35, { t: this.t, anim: 'idle', k: k < 1 ? 0 : Math.min(1, Math.max(0, after - 0.3) / 0.45), walk: 0, windup: 0, stun: 0, attack: 0 });
  }
  private honed = false;
  private hand: ArmId | 'fists' = 'cleaver'; private dug = false; private jawed = false; private hole: Thing | null = null;
  private left: WeaponId | null = null; private lodged = new Map<WeaponId, Thing>();
  /** The weapon he has left standing in the foe, if any. Safe to call every frame. */
  lodge(hand: WeaponId | null) { this.left = hand; }
  /** What he holds. Safe to call every frame. */
  /** Where something can be planted on the foe: the highest place near its middle, found once among a few of its corners and followed as it moves. */
  private crown() {
    const f = this.foe, at = this.mark; if (!f) return at; let top = this.tops.get(f);
    if (!top) {
      f.mesh.updateMatrixWorld(true); const v = new THREE.Vector3(), mid = at.clone().sub(this.foeAt).add(f.mesh.position), spot = mid.clone().setY(at.y + f.tall * 0.8); let on: THREE.Object3D = f.mesh, best = -Infinity, n = 0, skin = false; f.mesh.traverse((o) => { skin ||= o instanceof THREE.SkinnedMesh && !o.userData.ink; });
      f.mesh.traverseVisible((o) => {
        // not its flies, nor what it carries
        if (!(o instanceof THREE.Mesh) || o.userData.ink || (skin && !(o instanceof THREE.SkinnedMesh))) return; const count = o.geometry.attributes.position.count, skip = Math.max(1, Math.floor(count / 1500));
        for (let i = 0; i < count; i += skip) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); const off = Math.hypot(v.x - mid.x, v.z - mid.z), k = v.y - off * 0.8; if (off < 0.7 && k > best) { best = k; on = o; n = i; spot.copy(v); } }
      });
      // whatever it is on carries it: in a body all of one skin, the bone that pulls hardest there
      if (on instanceof THREE.SkinnedMesh) { const g = on.geometry.attributes; let b = 0; for (let i = 1; i < 4; i++) if (g.skinWeight.getComponent(n, i) > g.skinWeight.getComponent(n, b)) b = i; on = on.skeleton.bones[g.skinIndex.getComponent(n, b)] ?? on; }
      top = { on, at: on.worldToLocal(spot) }; this.tops.set(f, top);
    }
    return top.on.localToWorld(top.at.clone());
  }
  /** The bad mushroom: a second him, a step nearer the foe, doing what he does. */
  private second() { return (this.ghost ??= (() => { const f = new Figure(goblin()); f.hold(this.hand); f.u.tint.value.setRGB(0.85, 0.7, 1.15); f.mesh.visible = false; this.scene.add(f.mesh); return f; })()); }
  private double(facing: number, pose: Pose) {
    const on = this.twin > 0; if (!on && !this.ghost) return; const g = this.second();
    g.mesh.visible = on; if (!on) return; if (this.worn && this.ghostWorn !== this.worn) { this.ghostWorn = this.worn; g.wear(this.looks); g.hold(this.hand); } const h = this.hero.mesh; g.mesh.position.copy(h.position); g.mesh.position.x += this.dir.x * 0.95; g.mesh.position.z += this.dir.y * 0.95 + 0.35; g.mesh.scale.copy(h.scale); g.mesh.rotation.copy(h.rotation); g.pose(facing, pose);
  }
  arm(hand: ArmId | 'fists') { if (hand !== this.hand) { this.hand = hand; this.hero.hold(hand); } }
  private looks: Looks = {}; private worn = '';
  /** What his gear has earned him and the clothes he has on, shown on him. Safe to call every frame: new clothes go on once they have been fetched. True when it has changed, and then he makes a moment of it, unless he has only just arrived. */
  wear(looks: Looks) {
    const key = Object.values(looks).join(); if (key === this.worn || !laid(cloth(looks.set))) return false; const first = !this.worn, same = looks.set !== this.looks.set; this.worn = key; this.looks = looks; this.small.wear(looks);
    if (!first && same) { const p = this.heroAt; this.spray(16, p.x, p.y + 0.8, p.z + 0.2, DUST, 1.6, 2.4, 0.09, 0.7, 5); } else if (!first) { const p = this.heroAt; this.spray(46, p.x, p.y + 1, p.z + 0.2, GOLD, 2, 4, 0.08, 1.1, 5); this.pulse(p, 0xffc860, 14); this.won = this.t; }
    return true;
  }
  /** What he has turned into, if anything, when, and how tall he was before. */
  shape: FormId | null = null; /** How long a plain blow takes him. */ private get stroke() { return this.shape ? FORMS[this.shape].blow : BLOW; } private turned = -9; private was = 1; private bodies = new Map<FormId, Figure>(); private models = new Map<FormId, ReturnType<typeof form>>(); private small = this.hero;
  /** Make a form's body ahead of time, so that turning into it does not hold up the picture. */
  fetch(id: FormId) { let f = this.bodies.get(id); if (!f) { laid(SKINS[id]); const m = form(id); this.models.set(id, m); this.bodies.set(id, f = new Figure(m)); f.mesh.visible = false; this.scene.add(f.mesh); } return f; }
  /** Turn him into this, or back with null. Looks only: what it does for him is the rules' business. */
  become(id: FormId | null) {
    if (id === this.shape) return; const tall = (x: FormId | null) => (x ? FORMS[x].tall : 1.58), next = id ? this.fetch(id) : this.small, p = this.heroAt, big = tall(id) > 3;
    this.was = tall(this.shape) / tall(id); this.hero.mesh.visible = false; this.hero.mesh.scale.setScalar(1); this.shape = id; this.hero = next; this.feat = null; this.loud = false; next.mesh.visible = true; next.hold(this.hand); this.turned = this.t; next.flash(0xffe0a0, 1);
    this.art.seal('crack', p, id ? tall(id) * 1.3 : 2, id ? EMBER : DUST, 1.4, 1.2); this.pulse(p, 0xffb040, id ? 16 : 6); this.shake = Math.max(this.shake, big ? 0.7 : id ? 0.4 : 0.1);
    this.spray(id ? 40 : 18, p.x, p.y + tall(id) * 0.5, p.z + 0.2, id ? GOLD : DUST, 2.6, 4.5, 0.09, 0.9, 5); for (let i = 0; i < 9; i++) { const a = i * 0.7; this.art.puff(p, Math.cos(a) * 2.6, 0.4, Math.sin(a) * 2.6, 0.14, 0.7, DIRT, 0); }
  }
  /** One of a form's own skills, while it lasts. */
  private feat: { id: Feat; act: FeatAct; from: number; next: number; amounts: number[]; done?: boolean; stuck?: number; span?: number; mid?: number } | null = null;
  /** He has beaten his chest, and it shows until he changes back. */
  private loud = false;
  /** Do one of the form's own skills. amounts: what each blow of it takes, in order (`feat(id, hold).hits` says how many and when). hold: how long the chop is held up. False if he is not that form, or is busy. Looks only, like `become`. */
  perform(id: Feat, amounts: number[] = [], hold?: number) {
    if (this.shape !== FEATS[id].form || this.feat || !this.foe || this.dying !== null) return false;
    const act = feat(id, hold); this.feat = { id, act, from: this.t, next: 0, amounts }; this.anim.until = Math.min(this.anim.until, this.t); this.primed = null; const p = this.heroAt; p.x -= 0.2; this.number(act.name, 'call', p, FORMS[act.form].tall + 0.4);
    return true;
  }
  private feats() {
    const f = this.feat; if (!f) return; const first = f.act.hits[0]; if (!f.next && !f.done && this.t - f.from > first && this.t - f.from < first + 0.4) f.from = Math.max(f.from, this.t - first - 0.2); const age = this.t - f.from;
    if (!f.done && !f.next && age >= first && (f.stuck = (f.stuck ?? 0) + 1) < 30) return;
    while (f.next < f.act.hits.length && age >= f.act.hits[f.next]) this.lands(f.id, f.next, f.amounts[f.next++] ?? 0);
    if (age >= f.act.end || !this.shape) this.feat = null;
  }
  private lands(id: Feat, n: number, amount: number) {
    const foe = this.foe, p = this.foeAt, h = this.heroAt, m = this.mark, big = foe?.giant ? 0.4 : 1; h.x = this.hero.mesh.position.x; h.z = this.hero.mesh.position.z; m.y += foe ? Math.min(1.4, foe.tall * 0.5) : 0.8;
    if (id === 'beat') { this.loud = true; this.hero.flash(0xff5020, 0.6); this.art.punch(0.25); this.shake = Math.max(this.shake, 0.3); this.ripple(h, GOLD, 1.6); this.pulse(h, 0xff7030, 12); return; }
    if (amount && foe && this.dying === null) this.hit('swing', amount, false, id === 'wait' ? 'cut' : 'kick');
    foe?.flash(0xffe0a0, 0.5);
    if (id === 'stamp') { this.art.seal('crack', h, 7, GOLD, 2.4, 1.3); this.ripple(h, GOLD, 2.4); this.thump(); this.shake = Math.max(this.shake, 0.55); this.knock = { at: this.t, high: 0.9 * big, back: 0.15 * big }; return; }
    if (id === 'belly') { this.knock = { at: this.t, high: 0.8 * big, back: 2.3 * big }; this.art.star(m, 1.1, GOLD, 0.16); this.ripple(h, GOLD, 1.2); this.thump(); return; }
    if (id === 'sit') { this.flat = 1; this.thump(); if (!n) { this.shake = Math.max(this.shake, 0.6); this.art.seal('crack', p, 6, GOLD, 2, 1.2); this.ripple(p, GOLD, 2.2); } return; }
    // the rest are simply enormous
    this.flat = 1; this.thump(); this.thump(); this.stop = Math.max(this.stop, 0.13); this.shake = Math.max(this.shake, 0.8); this.art.star(m, 1.8, GOLD, 0.2); this.art.seal('crack', p, 7, GOLD, 3, 1.3); this.ripple(p, GOLD, 2.4); this.pulse(p, 0xffa030, 14); this.art.punch(0.22);
  }
  /** When he next flares up. */
  private glow = 0;
  /** The foe has been knocked off the floor. */
  private knock: { at: number; high: number; back: number } | null = null;
  /** Where one of the form's skills puts the foe, over and above where it stands. */
  private handled(m: THREE.Object3D, tall: number) {
    if (this.knock) { const k = (this.t - this.knock.at) / 0.55; if (k >= 1) this.knock = null; else { const b = Math.sin(k * Math.PI), away = this.knock.back * b; m.position.y += this.knock.high * b; m.position.x += this.dir.x * away; m.position.z += this.dir.y * away; } }
    const f = this.feat; m.rotation.x = m.rotation.z = 0; if (!f) return; const k = (this.t - f.from) / f.act.end;
    if (f.id === 'sit') { if (seated(k).down) squash(m, tall); }
    // both fists come down on top of it, not into it
    if (f.id === 'slam') squash(m, tall, pressed(this.t - f.from - f.act.hits[0], 0.22, 0.35) * 0.85);
    if (f.id === 'lift') {
      // small enough and it goes right over his head. A bigger one he gets his shoulder under, and puts on its back
      const l = lifted(k), small = tall < 3.6; if (!f.span) { const b = new THREE.Box3().setFromObject(m); f.span = Math.abs((b.max.x - b.min.x) * this.dir.x) + Math.abs((b.max.z - b.min.z) * this.dir.y); f.mid = ((b.max.x + b.min.x) / 2 - m.position.x) * this.dir.x + ((b.max.z + b.min.z) / 2 - m.position.z) * this.dir.y; }
      // something on four legs goes over on its back, something on two lies flat. It turns about its middle, so the middle is what is moved
      const long = f.span > tall, tip = small ? l.over * (long ? Math.PI : 1.57) : l.fall ? l.over * (l.fall * 1.85 - 0.35) : -0.35 * l.rise, half = tall / 2, thick = small ? (long ? tall : Math.min(tall, f.span)) / 2 : 0;
      // held between his palms, wherever they have got to
      const { gripL, gripR } = this.self.bones.slots, a = gripL.getWorldPosition(new THREE.Vector3()).add(gripR.getWorldPosition(V1)).multiplyScalar(0.5).sub(m.position), reach = a.x * this.dir.x + a.z * this.dir.y, mid = (f.mid ?? 0) * Math.cos(tip);
      const along = small ? l.along * (reach - mid) + (1 - l.along) * ((f.mid ?? 0) - mid) - Math.sin(tip) * half : -l.along * 0.9, up = small ? half * (1 - l.over) + thick * l.over + (l.fall > 0 && l.fall < 1 ? Math.min(l.up * 5.35, Math.max(0, a.y)) : l.up * 5.35) - Math.cos(tip) * half : l.up * 1.5;
      m.position.x += this.dir.x * along; m.position.z += this.dir.y * along; m.position.y += up;
      m.quaternion.premultiply(Q1.setFromAxisAngle(V1.set(this.dir.y, 0, -this.dir.x), tip));
    }
  }
  /** Whatever he is just now: his skeleton, and what he holds. */
  private get self() { return (this.shape && this.models.get(this.shape)) || this.him; }
  /** How many times his own height that is. */
  private get high() { return this.shape ? FORMS[this.shape].tall / 1.58 : 1; }
  /** The floor hears about it when something this size lands a blow. */
  private thump() {
    const big = this.shape === 'fomorelin', p = this.mark.clone(), n = big ? 12 : 7; this.shake = Math.max(this.shake, big ? 0.42 : 0.24); this.stop = Math.max(this.stop, big ? 0.09 : 0.06);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; this.art.puff(p, Math.cos(a) * (big ? 3 : 2), 0.35, Math.sin(a) * (big ? 3 : 2), big ? 0.15 : 0.11, 0.6, DIRT, 0); } this.loose.spill('rock', p, big ? 9 : 4, big ? 3 : 2, 0, 1);
  }
  private landed: THREE.Vector3 | null = null; private top = 0.6;
  /** The skills found in the depths draw themselves, with what the stage lends them. */
  private traits = new Traits(this.scene, { art: this.art, later: (t, f) => this.later(t, f), crown: () => this.crown().clone(), eye: () => this.cam.position, say: (what, at) => this.number(what, 'hot', at, 0.6), up: (at) => at.clone().project(this.cam).y, roof: (at) => this.plate(at.clone().project(this.cam).x) });
  /** Where the foe's name plate ends over a spot this far across, both from -1 to 1 as the camera counts. The page says. */
  plate: (x: number) => number = () => 1;
  private found = new Found(this.scene, { art: this.art, later: (t, f) => this.later(t, f), hero: () => this.heroAt, foe: () => this.mark, tall: () => this.foe?.tall ?? 1.5, crown: () => this.crown(), dir: () => this.dir, yaw: () => this.yaw, eye: () => this.cam.position, shake: (n) => { this.shake = Math.max(this.shake, n); }, lunge: () => { this.lunge = 1; this.leap = 1; }, play: (n, t) => this.play(n, t, true), pulse: (p, c, k) => this.pulse(p, c, k) }); private twin = 0; private tops = new WeakMap<object, { on: THREE.Object3D; at: THREE.Vector3 }>(); private ghost: Figure | null = null; private ghostWorn = '';
  /** Throw something from the sack at the foe. */
  private toss(id: Prop, time: number, arc: number, n = 0, at?: THREE.Vector3) {
    const from = this.heroAt, to = at ?? this.mark; from.y += 1.25 * this.high; from.x += this.dir.x * 0.25; from.z += this.dir.y * 0.25; if (!at) to.y += id === 'trap' ? 0.05 : Math.min(1.1, (this.foe?.tall ?? 1.5) * 0.45);
    const a = this.item(id, n); this.flights = this.flights.filter((f) => f.a !== a); this.flights.push({ a, from, to, t: 0, time: Math.max(0.05, time), arc, hot: id === 'bottle' || id === 'jar' || id === 'candle' }); a.mesh.visible = true; a.mesh.scale.setScalar(at ? 1 : 1.35);
  }
  private item(id: Prop, n: number) {
    const k = id + n; let a = this.items.get(k);
    if (!a) { this.items.set(k, a = new Thing(prop(id))); a.mesh.visible = false; this.scene.add(a.mesh); }
    return a;
  }
  private items = new Map<string, Thing>(); private keptBy: Kept | null = null; private drank: string | undefined; private lobbed = false; private get kept() { return (this.keptBy ??= new Kept(this.scene)); }
  private flights: { a: Thing; from: THREE.Vector3; to: THREE.Vector3; t: number; time: number; arc: number; hot?: boolean }[] = [];
  /** The next plain blow. Only the goblin throws his rubbish. */
  private get move() { const m = BRAWL[this.blow % BRAWL.length]; return this.shape && m === 'fling' ? 'cut' : m; }
  private leap = 0; private blow = 0; private shut = 0;
  /** The catch on its way from the water to the sack. */
  private landing: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;
  private get gather() { return WAYS_TO_GATHER[this.site?.way ?? 'fish']; }
  private haulIn(dt: number) {
    const f = this.landing; if (!f) return; const what = this.site?.brings ?? 'fish'; if (this.catchOf) this.catchOf.mesh.visible = false; if (!this.catches.has(what)) { const a = new Thing(prop(what)); this.catches.set(what, a); this.scene.add(a.mesh); } this.catchOf = this.catches.get(what)!;
    const k = Math.min(1, (f.t += dt) / 0.8), g = this.catchOf.mesh; if (k <= 0) { this.hero.palm(f.from); g.visible = true; g.position.copy(f.from); g.rotation.set(0, 0, 0); return; } g.visible = k < 1 && !!this.site?.view; g.position.lerpVectors(f.from, f.to, k); g.position.y += Math.sin(k * Math.PI) * 1.7; g.rotation.x = this.t * 9; if (k >= 1) this.landing = null;
  }
  private things(dt: number, draw: boolean) {
    this.haulIn(dt); this.tricks.frame(dt, this.t, !!this.foe, draw);
    const pose = { t: this.t, anim: 'fly', k: 0, walk: 0, windup: 0, stun: 0, attack: 0 };
    for (const f of this.flights) {
      const k = Math.min(1, (f.t += dt) / f.time); f.a.mesh.position.lerpVectors(f.from, f.to, k); f.a.mesh.position.y += Math.sin(k * Math.PI) * f.arc;
      f.a.pose(this.turn, pose); f.a.mesh.visible = k < 1; if (f.hot) { this.art.flame(f.a.mesh.position, 0.18, 0.28); this.art.ember(f.a.mesh.position, 0, 0.5, 0, EMBER, 1.8, 0.4); }
    }
    this.flights = this.flights.filter((f) => f.t < f.time);
    if (this.dug && !this.hole) { this.hole = new Thing(pit()); this.scene.add(this.hole.mesh); this.hole.pose(0.3, pose); }
    if (this.left && !this.lodged.has(this.left)) { const a = new Thing(heavyArm(this.left)); this.lodged.set(this.left, a); this.scene.add(a.mesh); a.pose(this.yaw + 0.35, { ...pose, k: 0.2 }); }
    for (const [id, a] of this.lodged) { const p = this.foeAt, m = a.mesh; m.visible = id === this.left && !!this.foe; if (m.visible) { m.scale.setScalar(this.foe!.giant ? 0.75 : 0.5); m.position.set(p.x + Math.sin(this.yaw) * 0.3 - this.dir.x * 0.2, p.y + Math.min(2.2, this.foe!.tall * 0.55), p.z + Math.cos(this.yaw) * 0.3 - this.dir.y * 0.2); } }
    if (this.hole) { const m = this.hole.mesh, p = this.foeAt, big = this.foe?.giant ? 1.7 : 1; m.visible = this.dug; m.scale.setScalar(big); m.position.set(p.x + Math.sin(this.yaw) * 0.3, p.y - 0.02, p.z + Math.cos(this.yaw) * 0.3); }
    // nails stand in the foe and the rat gnaws at its foot for as long as the rules say so; driven in, the nails go with a crack
    { const rat = this.items.get('rat0'), w = { foe: this.foe ? this.foeAt : null, tall: this.foe?.tall ?? 1.5, giant: !!this.foe?.giant, yaw: this.yaw, dir: this.dir, turn: this.turn, t: this.t }, at = this.kept.show(w, draw, !!rat && this.flights.some((f) => f.a === rat)); { const pot = this.items.get('kettle0'), puff = this.kept.brew(dt, { ...w, hero: this.heroAt }, draw, !!pot && this.flights.some((f) => f.a === pot)); if (puff) this.art.puff(puff, 0, 0.9, 0, this.kept.boil >= 1 ? 0.16 : 0.1, 0.7, STEAM, 0, 0.6); } { const q = this.kept.burns(dt, this.heroAt, this.yaw); if (q) this.art.lick(q, 0, 0.9, 0, 0.26, 0.45); } for (const a of this.kept.airs(dt, w)) this.art.puff(a.at, 0, a.up, 0, a.size, 0.7, a.c, 0, a.up); if (at) { this.art.star(at, 0.7, STEEL, 0.14); this.art.shards(at, 12, 3, 0.04, STEEL, { life: 0.6 }); } }
    this.found.frame(dt, { turn: this.turn, t: this.t, foe: !!this.foe }, draw); this.traits.frame(dt, this.t, !!this.foe && !this.dying, draw);
    // The trap stays shut on the foe's foot for as long as the rules say the foe is slowed.
    const a = this.items.get('trap0'); if (!a || this.flights.some((f) => f.a === a)) return;
    a.mesh.visible = this.slowed && this.jawed && !!this.foe; this.shut = a.mesh.visible ? Math.min(1, this.shut + dt * 9) : 0;
    if (!a.mesh.visible) return;
    const p = this.foeAt; a.mesh.position.set(p.x - this.dir.x * 0.35 + Math.sin(this.yaw) * 0.45, p.y + 0.05, p.z - this.dir.y * 0.35 + Math.cos(this.yaw) * 0.45); 
    if (draw) a.pose(this.turn, { ...pose, anim: 'shut', k: this.shut });
  }
  /** A foe's big move is marked where it will land: red under the Merchant, violet under the foe. */
  private omen(kind: 'heavy' | 'channel') {
    const boss = this.foe?.boss, from = this.foeAt; from.y += (this.foe?.tall ?? 1.5) * 0.6;
    if (kind === 'heavy') { this.art.seal('ward', this.heroAt, boss ? 4.2 : 2.6, WAX, boss ? 2 : 1.6, 1); this.art.gather(from, WAX, 1, 12, 2.4); }
    else { this.art.seal('ward', this.foeAt, boss ? 5.5 : 3.2, VIOLET, boss ? 4 : 2.6, 1.3); this.art.gather(from, VIOLET, 1.6, 22, 3); }
  }
  /** A ring of dust, thrown out along the ground. */
  private ripple(p: THREE.Vector3, _c: THREE.Color, k: number) { this.art.dust(p, Math.round(12 + k * 8), 2.8 + k * 1.6, 0.17 + k * 0.06, DIRT, 0.9); }
  private hit(id: SkillId | 'swing', amount: number, flare: boolean, move: HeroAnim = 'cut', crit?: Combo, gift?: ItemId) {
    const foe = this.foe, p = this.mark, h = this.heroAt, mid = foe ? Math.min(1.4, foe.tall * 0.5) : 0.8;
    const own = gift && GIFTS[gift]; if (own) { if (own.lands) cue(own.lands); if (crit) cue('crit', { vol: 0.9 }); own.hit(this.lend(1), flare); if (foe && amount) this.counted(id, amount, crit); return; }
    sound.beats(landing(id, id === 'swing' && this.hand === 'fish' && !this.shape ? 'slap' : move, flare, crit));
    if (id !== 'swing') this.found.hit(id, flare);
    if (id === 'guard' || id === 'snack' || id === 'lean' || id === 'drink') return;
    if (id === 'still') { this.hero.flash(0x80ffe0, 0.4); const m = h.clone(); m.y += 1.2 * this.high; this.art.star(m, 0.9, TEAL, 0.25); this.art.coil(h, TEAL, 0.7, 2.2, 0.8); this.pulse(h, 0x80ffe0, 9); return; }
    if (id === 'wire') { const m = p.clone(); m.x -= this.dir.x * 0.7; m.z -= this.dir.y * 0.7; m.y += 0.25; const side = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), a = m.clone().addScaledVector(side, -0.9), b = m.clone().addScaledVector(side, 0.9); this.art.trail(a, b, STEEL, { time: 0.5, fat: true }); this.art.star(b, 0.4, STEEL, 0.14); return; }
    if (id === 'frenzy') {
      this.hero.flash(0xff6030, 0.5); this.art.seal('crack', h, 3, EMBER, 1.2, 1.2); this.art.punch(0.3); this.shake = Math.max(this.shake, 0.25);
      this.spray(26, h.x, h.y + 0.1, h.z, DUST, 0.45, 3.6, 0.12, 0.7, 3);
      this.loose.spill('rock', h, 7, 2.4, 0, 0.9);
      // steam, both ears
      for (let i = 0; i < 12; i++) { const e = i % 2 ? 1 : -1, a = h.clone(), x = Math.cos(this.yaw) * e, z = -Math.sin(this.yaw) * e; a.y += 1.35 * this.high; a.x += x * 0.3 * this.high; a.z += z * 0.3 * this.high; this.art.puff(a, x * (1.6 + Math.random()), 0.8 + Math.random() * 0.8, z * (1.6 + Math.random()), 0.09 + Math.random() * 0.08, 0.5 + Math.random() * 0.3, STEAM, i * 0.05, 0.9); }
      return;
    }
    if (id === 'sharpen') { const m = h.clone(); m.y += 1.3 * this.high; m.x += this.dir.x * 0.6 * this.high; m.z += this.dir.y * 0.6; this.hero.flash(0xffe0a0, 0.35); this.art.burst(m, GOLD, 10, 1.4, 0.06, 0.3); this.art.star(m, 1, GOLD, 0.3); this.art.punch(0.15); return; }
    if (id === 'rummage') { this.hero.flash(0xffe0a0, 0.3); this.art.embers(h, 0.8, 46, 0.4, GOLD, 2.2); this.art.star(h.clone().add(new THREE.Vector3(0, 1.9 * this.high, 0)), 0.9, GOLD, 0.2); this.pulse(h, 0xffd070, 7); this.spray(18, h.x, h.y + 1.8, h.z, GOLD, 1.6, 3.4, 0.08, 0.8, 6); return; }
    // every blow throws light: its own colour, on the ground and on both of them
    const shine: Partial<Record<string, [THREE.Color, number, number, number]>> = { skulls: [GOLD, 40, 4.5, 0xffd890], bonk: [GOLD, 52, 5, 0xffd080], bite: [MINT, 34, 3.6, 0x80ffb0], anchor: [TEAL, 60, 5.5, 0x50e8d0], timber: [STEEL, 60, 5.5, 0xffe0b0], spin: [STEEL, 54, 5, 0xffe0b0], stuck: [STEEL, 34, 3.6, 0xffe0b0], frost: [GOLD, 40, 4.4, 0xffd080] };
    { const k = shine[id]; if (k) { const m = p.clone(); m.y += id === 'anchor' || id === 'frost' ? 0.4 : mid; m.x += Math.sin(this.yaw) * 0.6 - this.dir.x * 0.3; m.z += Math.cos(this.yaw) * 0.6 - this.dir.y * 0.3; this.art.star(m, 0.8, k[0], 0.17); this.art.spit(m, this.dir.x, this.dir.y, k[1], k[2], k[0]); this.pulse(m, k[3], 8); } }
    if (id === 'coals') {
      const m = p.clone(); m.y += mid; this.art.star(m, flare ? 1 : 0.5, EMBER, 0.13); this.art.smoulder(p, flare ? 2 : 1.3, flare ? 70 : 44, 3); this.art.ring(p, EMBER, flare ? 44 : 24, flare ? 7 : 4, 0.5); this.pulse(p, 0xff6018, flare ? 24 : 13); this.art.dust(p, 8, 2, 0.2, SOOT, 0.8);
      this.art.shards(m, 16, 3.4, 0.055, EMBER, { glow: true, boost: 1.5, g: 9, life: 1 }); for (let i = 0; i < 18; i++) { const q = Math.random() * 6.28, v = 1.5 + Math.random() * 2.5; this.art.ember(m, Math.cos(q) * v, 1.5 + Math.random() * 2.5, Math.sin(q) * v, EMBER, 1.8, 0.9, 6); }
      if (flare) this.art.blaze(p, 1.2, 50, 0.6, 0.5); else this.art.blaze(p, 0.6, 7, 0.3, 0.26);
    }
    if (id === 'skulls') {
      const m = p.clone(); m.y += mid; this.art.star(m, flare ? 1 : 0.6, BONE, 0.13); this.shake = Math.max(this.shake, flare ? 0.4 : 0.22); this.art.punch(flare ? 0.2 : 0.06);
      this.art.shards(m, flare ? 28 : 15, 4, 0.055, BONE, { life: 0.9 }); for (let i = 0; i < 6; i++) { const q = i * 1.05; this.art.puff(m, Math.cos(q) * 1.4, 0.5, Math.sin(q) * 1.4, 0.16, 0.6, BONE); }
    }
    if (id === 'bite') {
      const m = p.clone(); m.x -= this.dir.x * 0.4; m.z -= this.dir.y * 0.4; m.y += mid; const side = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      // two rows of teeth come together, bigger than his own
      for (let i = 0; i < 7; i++) for (const u of [1, -1]) { const x = (i - 3) * 0.23, a = m.clone().addScaledVector(side, x); a.y += u * (1.05 - Math.abs(x) * 0.5); this.art.fang(a, -u * 4.2, 0.44 - Math.abs(x) * 0.14, 0.24, BONE); }
      // and what he took runs back to him
      for (let i = 0; i < 5; i++) { const b = h.clone(); b.y += 0.7 + Math.random() * 0.4; const c = m.clone().lerp(b, 0.5); c.y += 0.6 + Math.random() * 0.6; this.art.trail(m, b, flare ? EMBER : MINT, { c, time: 0.45, wait: 0.16 + i * 0.05, fat: true }); }
      this.later(0.07, () => { this.art.star(m, 0.5, WAX, 0.12); this.art.shards(m, 14, 3, 0.04, BLOOD, { life: 0.6 }); }); this.shake = Math.max(this.shake, 0.26); this.art.punch(0.1);
    }
    if (id === 'anchor') {
      if (this.drop) { this.landed = p.clone(); this.drop.t = this.drop.land; }
      this.flat = 0.7; this.stop = 0.07; this.shake = Math.max(this.shake, 0.55); this.art.seal('crack', p, 4, SAND, 3, 0.3); this.ripple(p, SAND, 1); this.loose.spill('rock', p.clone().add(new THREE.Vector3(0, 0.2, 0)), 14, 3.4, 0, 1.2); this.art.punch(0.15);
      this.art.shards(p.clone().add(new THREE.Vector3(0, 0.4, 0)), 18, 4, 0.04, WATER, { up: 1.3 }); this.spray(26, p.x, p.y + 0.1, p.z + 0.5, DUST, 0.45, 4.2, 0.14, 0.7, 5);
    }
    if (id === 'swing') {
      const m = p.clone().addScaledVector(new THREE.Vector3(this.dir.x, 0, this.dir.y), -0.6).add(new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(0.7)); m.y = h.y + 1.05;
      if (move === 'cut' || move === 'cutUp') { const side = Math.sign(Math.cos(this.turn - this.yaw - Math.PI / 2)) || 1; this.sting(m, STEEL); this.art.slash(m, 0.95, (side > 0 ? 0 : Math.PI) + (move === 'cut' ? -0.35 : 0.45) + (Math.random() - 0.5) * 0.3, STEEL); this.art.shards(m, 4, 2.6, 0.035, foe?.id === 'watchman' ? GRIT : BLOOD, { life: 0.4 }); }
      else { if (move === 'kick') m.y -= 0.5; this.art.star(m, 0.4, BONE); this.art.puff(m, 0, 0.3, 0, 0.14, 0.4, DIRT); this.art.shards(m, 4, 2, 0.03, DIRT, { life: 0.4 }); }
    }
    if (id === 'bonk') {
      // skull first, at a run
      const m = p.clone(); m.x -= this.dir.x * 0.4; m.z -= this.dir.y * 0.4; m.y += mid;
      this.art.star(m, 1.05, SAND, 0.17); this.art.seal('crack', p, 3, SAND, 2.4, 0.25); this.ripple(p, SAND, 0.5); this.loose.spill('rock', p.clone().add(new THREE.Vector3(0, 0.2, 0)), 7, 2.6, 0, 1); this.stop = 0.05; this.art.punch(0.16); this.pulse(m, 0xffd080, 14); this.shake = Math.max(this.shake, 0.45);
    }
    if (id === 'glue' || id === 'eggs') { const c = id === 'glue' ? GLUE : STINK, m = p.clone(); m.y += mid; this.art.star(m, 0.6, c, 0.13); this.art.shards(m, 12, 2.6, 0.05, c, { g: 8, life: 0.8 }); for (let i = 0; i < 12; i++) { const q = i * 0.52; this.art.puff(m, Math.cos(q) * 1.4, id === 'glue' ? -0.2 : 0.8, Math.sin(q) * 1.4, 0.15, 0.8, c); } if (flare) { this.art.ring(p, STINK, 30, 5, 0.5); this.pulse(p, 0xc8ff50, 16); this.shake = Math.max(this.shake, 0.3); } }
    if (id === 'swig') { const from = this.heroAt; from.y += 1.2 * this.high; if (this.drank === 'fire' || this.drank === 'coals') { this.art.spit(from, this.dir.x, this.dir.y, 40, 6, EMBER, { life: 0.5, up: 0.3 }); const m = p.clone(); m.y += mid; this.art.blaze(m, 0.9, 16, 0.5); this.pulse(m, 0xff6018, 14); } else if (this.drank === 'eggs') { this.art.spit(from, this.dir.x, this.dir.y, 24, 4, STINK, { life: 0.6, up: 0.2 }); } else for (let i = 0; i < 8; i++) this.art.puff(from, Math.cos(i) * 0.8, 0.4, Math.sin(i) * 0.8, 0.12, 0.6, GLUE); }
    if (id === 'douse') { this.smoked = true; const m = p.clone(); m.y += mid; this.art.star(m, 0.6, STEAM, 0.12); for (let i = 0; i < 18; i++) { const q = i * 0.7; this.art.puff(m, Math.cos(q) * 1.8, 0.5 + (i % 3) * 0.4, Math.sin(q) * 1.8, 0.24, 1.1, i % 2 ? SMOKE : STEAM); } this.art.spit(m, 0, 0, 14, 3, WATER, { life: 0.5, up: 0.6 }); }
    if (id === 'blaze') { const m = p.clone(); m.y += mid; this.art.star(m, flare ? 1.2 : 0.7, EMBER, 0.14); this.art.blaze(m, flare ? 1.6 : 1, flare ? 40 : 20, 0.7); this.art.ring(p, EMBER, flare ? 44 : 24, flare ? 7 : 4, 0.5); this.art.smoulder(p, flare ? 2.2 : 1.4, flare ? 70 : 40, 3); this.pulse(p, 0xff6018, flare ? 26 : 14); this.shake = Math.max(this.shake, flare ? 0.8 : 0.4); }
    if (id === 'kettle' || (id === 'screw' && this.kept.boil > 0.1)) { const full = id === 'kettle' ? flare : this.kept.boil >= 1; /* kicked, it goes off as it is */ const m = p.clone(); m.x -= this.dir.x * 0.6; m.z -= this.dir.y * 0.6; m.y += mid; this.art.star(m, full ? 1.1 : 0.6, STEAM, 0.14); for (let i = 0; i < (full ? 26 : 12); i++) { const q = i * 0.7; this.art.puff(m, Math.cos(q) * (full ? 2.6 : 1.5), 0.6 + (i % 3) * 0.5, Math.sin(q) * (full ? 2.6 : 1.5), full ? 0.3 : 0.18, 0.9, STEAM); } this.art.shards(m, full ? 18 : 8, 4, 0.05, STEEL, { g: 9, life: 0.8 }); this.pulse(m, 0xe0e8ff, full ? 22 : 10); this.shake = Math.max(this.shake, full ? 0.7 : 0.3); if (full) this.art.ring(p, STEAM, 36, 6, 0.5); }
    if (id === 'next' && flare) this.flung = true;
    if (id === 'run' || id === 'next') { const m = p.clone(); m.y += mid; this.art.star(m, flare ? 1 : 0.6, GOLD, 0.13); this.art.dust(p, flare ? 16 : 8, flare ? 4 : 2.5, 0.22, DUST, 0.8); this.shake = Math.max(this.shake, flare ? 0.6 : 0.3); if (flare) this.art.ring(p, SAND, 30, 6, 0.45); }
    if (id === 'screw') { // in front of the foe, where his contraptions stand: a flash, a cloud and the works flying out of them
      const m = p.clone(); m.x -= this.dir.x * 0.8; m.z -= this.dir.y * 0.8; m.y += mid * 0.7; this.art.star(m, flare ? 1.3 : 0.9, GOLD, 0.16); this.art.shards(m, flare ? 30 : 18, 4.2, 0.06, GOLD, { g: 8, life: 0.8 }); this.art.shards(m, 10, 3.4, 0.05, STEEL, { g: 9, life: 0.8 });
      for (let i = 0; i < 9; i++) this.art.puff(m, Math.cos(i * 0.7) * 1.5, 0.5 + (i % 3) * 0.3, Math.sin(i * 0.7) * 1.5, 0.16, 0.7, DIRT); this.pulse(m, 0xffd080, flare ? 18 : 10); this.shake = Math.max(this.shake, flare ? 0.5 : 0.3); if (flare) this.art.ring(p, STEEL, 28, 5, 0.45);
    }
    if (id === 'nail') { const m = p.clone(); m.x -= this.dir.x * 0.35; m.z -= this.dir.y * 0.35; m.y += mid; this.art.star(m, 0.4, STEEL, 0.1); }
    if (id === 'keep') { const m = p.clone(); m.x -= this.dir.x * 0.35; m.z -= this.dir.y * 0.35; m.y += mid; this.art.star(m, 0.8, BONE, 0.15); this.art.shards(m, 10, 3, 0.045, BONE, { life: 0.6 }); this.shake = Math.max(this.shake, 0.25); }
    if (id === 'timber') { this.ripple(p, SAND, 1); this.art.seal('crack', p, 3.4, SAND, 2.4, 0.25); this.loose.spill('rock', p.clone().add(new THREE.Vector3(0, 0.2, 0)), 12, 3.2, 0, 1.1); const m = p.clone(); m.y += mid; this.art.slash(m, 1.5, -1.2, STEEL); this.stop = 0.07; this.flat = 0.5; this.art.punch(0.2); this.shake = Math.max(this.shake, 0.5); }
    if (id === 'spin') { const m = p.clone(); m.y += mid; this.art.slash(m, 1.3, 0.1, STEEL); this.art.shards(m, 14, 3.4, 0.045, BONE, { life: 0.6 }); this.shake = Math.max(this.shake, 0.34); this.art.punch(0.12); this.later(0.45, () => this.number('Dizzy', 'word', this.heroAt, 2.1)); }
    if (id === 'stuck') { const m = p.clone(); m.y += mid; this.art.shards(m, 10, 2.6, 0.04, GRIT, { life: 0.6 }); this.shake = Math.max(this.shake, 0.24); this.stop = 0.04; }
    if (id === 'slaps') { const m = p.clone(); m.x -= this.dir.x * 0.35; m.z -= this.dir.y * 0.35; m.y += mid; this.art.star(m, flare ? 1.3 : 0.5, flare ? GOLD : BONE, flare ? 0.2 : 0.12); this.art.puff(m, 0, 0.4, 0, 0.14, 0.4, DIRT); if (flare) { this.art.spit(m, this.dir.x, this.dir.y, 60, 5.5, GOLD); this.ripple(p, SAND, 0.6); this.pulse(m, 0xffd080, 14); this.stop = 0.08; this.art.punch(0.2); } this.shake = Math.max(this.shake, flare ? 0.5 : 0.12); }
    if (id === 'gale') {
      // with nothing alight there is only the draught
      if (!flare) { const m = p.clone(); m.y += mid; for (let i = 0; i < 9; i++) { const q = i * 0.7; this.art.puff(m, Math.cos(q) * 1.6 + this.dir.x * 1.5, 0.7, Math.sin(q) * 1.6 + this.dir.y * 1.5, 0.12, 0.5, STEAM); } }
      if (flare) {
        const m = p.clone(); m.y += mid * 0.8; this.art.star(m, 1.5, EMBER, 0.22); this.art.blaze(p, 1.15, 46, 0.35, 0.56); this.art.smoulder(p, 2.3, 80, 3.4); this.art.ring(p, EMBER, 52, 8.5, 0.6);
        // it goes up in a turning column, and what it throws comes down all over the place
        for (let i = 0; i < 90; i++) { const k = i / 90, q = k * 25, d = 0.35 + k * 0.75, a = p.clone(); a.x += Math.cos(q) * d; a.z += Math.sin(q) * d; a.y += 0.1 + k * 1.2; this.art.glints.add(a, -Math.sin(q) * 2.4, 3 + k * 2, Math.cos(q) * 2.4, EMBER, { life: 0.9 + Math.random() * 1.1, drag: 1.9, swirl: 0.16, boost: 7, wait: k * 0.3, tail: 1 }); }
        for (let i = 0; i < 40; i++) { const q = Math.random() * 6.28, v = 2 + Math.random() * 5; this.art.glints.add(m, Math.cos(q) * v, 2 + Math.random() * 5, Math.sin(q) * v, EMBER, { life: 0.8 + Math.random() * 0.9, g: 7, boost: 7, tail: 3 }); }
        for (let i = 0; i < 2; i++) { const q = (i / 2) * 6.28; this.art.puff(m, Math.cos(q) * 1.6, 2.2 + Math.random() * 1.6, Math.sin(q) * 1.6, 0.1 + Math.random() * 0.06, 0.7 + Math.random() * 0.4, ASH, 0.4 + Math.random() * 0.15, 1.2); }
        this.pulse(p, 0xff7020, 22); this.shake = Math.max(this.shake, 0.3); this.stop = 0.05; this.art.punch(0.25, 0.4, 0.2);
      }
    }
    if (id === 'kindle') {
      // glass, then oil, then regret
      const m = p.clone(); m.y += mid; 
      this.art.star(m, 1, EMBER, 0.16); this.art.shards(m, 10, 4, 0.045, GLASS, { glow: true, boost: 0.7 }); this.art.shards(m, 26, 4.4, 0.05, EMBER, { glow: true, boost: 1.7, life: 0.7 });
      this.art.ring(p, EMBER, 34, 5, 0.5); this.art.blaze(p, 0.85, 34, 0.7, 0.34); this.art.smoulder(p, 1.5, 46, 3); this.pulse(p, 0xff7020, 20); this.art.punch(0.1);
    }
    if (id === 'sand') { const a = h.clone(); a.x += this.dir.x * 0.6; a.y += 0.95; a.z += this.dir.y * 0.6;
      // it glitters as it goes, and hangs about his eyes
      for (let i = 0; i < 70; i++) { const v = 4 + Math.random() * 7, w = (Math.random() - 0.5) * 3; this.art.glints.add(a, this.dir.x * v - this.dir.y * w, 0.6 + Math.random() * 2.4, this.dir.y * v + this.dir.x * w, i % 3 ? SAND : GOLD, { life: 0.6 + Math.random() * 0.7, drag: 2.2, swirl: 0.14, g: 0.8, boost: 3.6, wait: Math.random() * 0.1, tail: 1 }); } for (let i = 0; i < 13; i++) { const v = 6 + Math.random() * 7; this.art.puff(a, this.dir.x * v, 0.3 + Math.random() * 1.6, this.dir.y * v + (Math.random() - 0.5) * 2, 0.12 + Math.random() * 0.16, 0.5 + Math.random() * 0.3, GRIT, i * 0.008); } this.art.shards(a, 26, 1.6, 0.022, GRIT, { dir: this.dir.clone().multiplyScalar(6.5), up: 1.2, g: 8, life: 0.55 }); const m = p.clone(); m.y += foe ? Math.min(2.4, foe.tall * 0.72) : 1; for (let i = 0; i < 10; i++) { const q = i * 0.63; this.art.puff(m, Math.cos(q) * 0.9, 0.2 + Math.random() * 0.5, Math.sin(q) * 0.9, 0.13 + Math.random() * 0.09, 0.8, GRIT, 0.12 + i * 0.01, -0.2); } }
    if (id === 'grave') { const m = p.clone(); m.y += 0.3; this.art.dust(p, 18, 2.6, 0.24, DIRT, 1); this.loose.spill('rock', m, 14, 3.4, 0, 1.2); this.art.star(m, 0.8, STEEL, 0.14); this.art.punch(0.12); this.shake = Math.max(this.shake, 0.3); }
    if (id === 'reel') {
      // caught, and hauled in: the line runs from the foe to him
      const a = p.clone(), b = h.clone(); a.y += mid; b.y += 1; this.art.star(a, 0.9, TEAL, 0.17); this.art.spit(a, -this.dir.x, -this.dir.y, 46, 5, TEAL); this.pulse(a, 0x50e8d0, 9); for (let i = 0; i < 4; i++) this.art.trail(a, b, i % 2 ? TEAL : STEEL, { time: 0.4, wait: i * 0.06, fat: true }); this.art.dust(p, 8, 2, 0.16, DIRT, 0.6); this.shake = Math.max(this.shake, 0.25);
    }
    if (id === 'change') { const m = p.clone(); m.y += mid; this.art.star(m, flare ? 1.2 : 0.6, GOLD, 0.17); this.art.spit(m, this.dir.x, this.dir.y, flare ? 70 : 30, 5, GOLD); this.pulse(m, 0xffd060, flare ? 14 : 7); this.loose.spill('coin', m, flare ? 9 : 3, 3, 0, 1); this.shake = Math.max(this.shake, flare ? 0.4 : 0.2); if (flare) this.stop = 0.07; }
    if (id === 'frost') { this.jawed = true; const m = p.clone(); m.x -= this.dir.x * 0.35; m.z -= this.dir.y * 0.35; m.y += 0.3; this.art.star(m, 0.62, STEEL, 0.13); this.art.seal('crack', p, 2.4, SAND, 2, 0.3); this.art.dust(p, 11, 2.4, 0.2, DIRT, 0.7); this.loose.spill('rock', m, 5, 2, 0, 0.9); for (let i = 0; i < 16; i++) { const q = Math.random() * 6.28, v = 1.5 + Math.random() * 3; this.art.ember(m, Math.cos(q) * v, 1 + Math.random() * 3, Math.sin(q) * v, GOLD, 1.8, 0.4 + Math.random() * 0.3, 9); } this.art.punch(0.1); this.shake = Math.max(this.shake, 0.24); }
    if (foe) this.counted(id, amount, crit);
  }
  /** The foe flinches, and is told what it cost. */
  private counted(id: SkillId | 'swing', amount: number, crit?: Combo) {
    const foe = this.foe, p = this.mark; if (!foe) return; const mid = Math.min(1.4, foe.tall * 0.5);
    foe.flash(0xd8d0c0, (id === 'swing' ? 0.2 : 0.36) * (foe.giant ? 0.45 : 1)); this.number(amount, kindOf(id, foe.id, this.covered), p, mid + 0.7, { crit }); if (this.covered) { const m = p.clone(); m.y += mid; this.art.spit(m, this.dir.x, this.dir.y, id === 'swing' ? 8 : 22, 4, GOLD); this.loose.spill('coin', m, id === 'swing' ? 1 : 4, 2.4, 0, 0.8); }
  }
  /** What one of his gear's own skills is given to work with: see gifts.ts. */
  private lend(pace: number): Scene {
    return {
      art: this.art, dir: this.dir, high: this.high, mid: this.foe ? Math.min(1.4, this.foe.tall * 0.5) : 0.8, pace, hero: () => this.heroAt, mark: () => this.mark, palm: () => this.him.kit.flask.getWorldPosition(new THREE.Vector3()),
      at: (t, f) => this.later(t * pace, f), pulse: (p, c, k) => this.pulse(p, c, k), shake: (k) => { this.shake = Math.max(this.shake, k); }, stop: (t) => { this.stop = t; }, lunge: (k, leap) => { this.lunge = k; if (leap) this.leap = 1; },
      toss: (id, time, arc) => this.toss(id, time, arc), paw: () => { const q = this.heroAt; this.art.dust(q, 3, 1.4, 0.12, DIRT, 0.5); }, flinch: () => this.foe?.flash(0xd8d0c0, 0.18),
    };
  }
  /** The moment a piece of work pays. */
  private hauled(job: WorkId, amount: number) {
    const p = this.heroAt, splash = this.site?.brings ? null : HAUL[job]; if (splash) cue(splash);
    if (job === 'forage') {
      const { got, time, hands } = this.gather; this.play(got, time); if (hands) { cue('dig', { vol: 0.5 }); cue('swish', { wait: hands }); } const from = p.clone(), up = this.site?.catch; if (up) from.add(up); else { from.x += 2.4; from.y -= 0.8; from.z += 0.25; } const to = p.clone(); to.x -= 1.15; to.y += 0.75; to.z += 0.5;
      this.spray(16, from.x, from.y + 0.1, from.z, this.site?.brings === 'egg' ? GOLD : this.site?.brings ? EMBER : ICE, 1.3, 3, 0.08, 0.6, 8);
      this.landing = { from, to, t: -hands };
    } else if (job === 'dig') {
      const off = this.site?.wear?.(++this.loads, true), at = off?.at ?? p.clone().add(new THREE.Vector3(1.25, 0.8, 0)), back = new THREE.Vector3(-1.3, 0, 0);
      at.x -= 0.25; this.loose.spill('rock', at, 9, 1.7, 0, 1.6, back); this.spray(10, at.x, at.y, at.z, DUST, 0.35, 2.4, 0.1, 0.7, 5); this.spray(8, at.x, at.y, at.z, GOLD, 2.2, 3.2, 0.08, 0.6, 8); this.shake = Math.max(this.shake, 0.14);
      if (off?.through) {
        cue('through');
        const m = p.clone().add(new THREE.Vector3(1.4, 1.2, 0)); this.loose.spill('rock', m, 34, 3.2, 0, 1.9, back); this.loose.spill('coin', m, 26, 2.6, 0.2, 1.3, back);
        this.spray(40, m.x, m.y, m.z, DUST, 0.35, 4, 0.13, 1.1, 4); this.art.burst(m, GOLD, 20, 2.8, 0.08, 0.4); this.pulse(p, 0xffc860, 16); this.shake = 0.5; this.number('Through', 'word', p, 2.9); this.later(1.55, () => { this.shake = Math.max(this.shake, 0.35); this.spray(30, m.x, p.y + 0.3, m.z, DUST, 0.35, 3, 0.13, 0.9, 4); });
      } }
    if ((job === 'forage' || job === 'dig') && amount) this.later(0.35, () => this.number(`+${amount} ${job === 'forage' ? 'grub' : 'scrap'}`, job === 'forage' ? 'heal' : 'scrap', p, 2.2));
  }
  /** Sparks where the pick or the hammer comes down. */
  private struckWork(hard: boolean) { if (this.spot === 'bell') cue('splash', { vol: 0.35 }); else cue(hard ? 'pick' : 'hammer'); const p = this.heroAt, y = hard ? 0.82 : 0.65, d = hard ? 1.5 : 1.1; this.spray(hard ? 10 : 9, p.x + this.dir.x * d, p.y + y, p.z + this.dir.y * d + 0.1, hard ? DUST : EMBER, hard ? 0.8 : 3, hard ? 2.8 : 3.2, 0.07, 0.5, 8); if (hard) this.shake = Math.max(this.shake, 0.08); }
  private stepped = -1; private way = 0; private wayAt = 0; private legs = 0;
  private loads = 0;
  private strokes = 0; private lastStroke = 0;
  private pulse(p: THREE.Vector3, c: number, k: number) { this.burst.position.set(p.x, p.y + 1.3, p.z + 1.2); this.burst.color.set(c); this.burst.intensity = k; }
  private struck(amount: number, heavy: boolean, blocked: boolean) {
    const h = this.heroAt; sound.beats([taken(heavy, blocked)]);
    if (heavy) { this.slamAt = this.t; this.wound = 0; } else this.blowAt = this.t; this.ready = 0;
    if (blocked) { this.hero.flash(0x9fe8ff, 0.5); this.spray(heavy ? 30 : 12, h.x + this.dir.x * 0.7, h.y + 1.1, h.z + this.dir.y * 0.7 + 0.2, ICE, 2.6, heavy ? 5 : 3, 0.08, 0.45, 5); this.number(heavy ? 'Parried' : 'Blocked', 'block', h, 2.2); if (heavy) { this.shake = 0.3; const m = h.clone(); m.y += 1; m.x += this.dir.x * 0.6; m.z += this.dir.y * 0.6; this.art.burst(m, ICE, 22, 3, 0.09); this.art.seal('ward', h, 3, ICE, 1, 2); this.art.punch(0.45); } return; }
    this.later(0.06, () => { this.hero.flash(0xff4030, heavy ? 0.7 : 0.45); if (heavy || !(this.busy() || this.primed)) this.play('hurt', heavy ? 0.4 : 0.22, heavy); this.number(amount, heavy ? 'slam' : 'ouch', h, 1.7); this.hurtFx = Math.max(this.hurtFx, heavy ? 0.26 : 0.05); if (heavy) { const big = !!this.foe?.giant; this.shake = big ? 0.6 : 0.4; const m = h.clone(); m.y += 0.7; this.art.star(m, big ? 1.1 : 0.7, WAX, 0.14); this.art.seal('crack', h, big ? 4.6 : 2.8, SAND, 3, 0.25); this.ripple(h, SAND, big ? 1.8 : 0.7); this.loose.spill('rock', h, big ? 24 : 8, big ? 4.4 : 2.6, 0, 1.3); this.art.punch(0.12); } });
  }
  /** The gold a foe leaves, while it is dead by the rules and has not been seen to fall. met: how many foes there have been. */
  /** A receipt is on its way. */ private billing = false;
  /** When the rules were done with it. */ private lost = 0;
  /** There is news with this win. */ private told = false; private dying: number | null = null; private met = 0;
  /** When he last saw something off, which he enjoys. */ private won = -9;
  /** Paid in Full. The foe has lost and is still on its feet, just. See payoff.ts for what happens when. */
  private pay() {
    const foe = this.foe; if (this.dying === null || !foe) return;
    // he finishes what he is doing first: it may be underneath him
    if (this.feat) return this.later(0.1, () => this.pay()); const end = this.ending = { foe }, boss = foe.boss, p = this.foeAt, h = this.heroAt; this.won = this.t; this.burning = false;
    this.number(boss ? FLOURISH : SENDOFF, boss ? 'paidboss' : 'paid', h, Math.max(2.55, this.shape ? FORMS[this.shape].tall + 0.4 : 0));
    const on = (t: number, f: () => void) => this.later(t, () => { if (this.ending === end) f(); });
    if (calm) return on(0.35, () => this.fell());
    // knocked down the road by Next, Please: nothing is dropped on it, it has gone
    if (!boss && this.flung) { on(0.1, () => { this.fell(); cue('jingle', { vol: 0.5 }); }); return; }
    const from = h.clone(); from.y += 1.6 * this.high; const vast = foe.giant ? 1 : 0, sx = Math.sin(this.yaw), sz = Math.cos(this.yaw);
    if (!boss) {
      const q = hurry(this.t - this.lost), reach = CREEP.reach * q, land = CREEP.land * q, back = CREEP.back * q; on(reach, () => { this.play('haul', 0.62 * q, true); cue('rise', { vol: 0.5 }); this.art.gather(h.clone().add(new THREE.Vector3(0, 2, 0)), GOLD, land - reach, 8, 2); });
      this.payoff.drop(this.payoff.next(), { from, to: p, leave: reach + 0.06, land, back, high: Math.max(2.3, foe.tall + 0.5 + vast * 0.4, this.shape ? FORMS[this.shape].tall + 0.5 : 0), size: 0.8 + vast * 0.35 });
      on(land, () => { this.fell(); this.crash(p, 0.5); }); on(land + 0.12, () => this.play('dust', 0.62 * q, true)); on(land + back + 0.3, () => cue('jingle', { vol: 0.5 })); return;
    }
    // the lamps go down, time all but stops, and the sack is emptied on it
    const { reach, rain, stamp, back } = BOSS, wide = vast ? 1.9 : 1.2, side = (k: number) => p.clone().add(new THREE.Vector3(sz * k * wide + sx * 1.1, 0, -sx * k * wide + sz * 1.1));
    this.snuff = 1; this.close = 1; this.stop = 0.22; this.art.punch(0, 0.85, 1.2); this.press(0xb06a1c, 0.5, p);
    on(reach, () => { this.play('haul', 1.05, true); cue('rise'); this.art.gather(h.clone().add(new THREE.Vector3(0, 2.1, 0)), GOLD, 0.9, 16, 3); });
    rain.forEach(([id, t, k], i) => {
      const to = side(k), roll = new THREE.Vector3(sz * k * 0.9 + sx * 0.7, 0, -sx * k * 0.9 + sz * 0.7);
      this.payoff.drop(id, { from, to, leave: t - 0.72, land: t, high: Math.min(5.4, foe.tall + 1), size: 0.85 + vast * 0.15, top: foe.tall * 0.42, roll, back: stamp - t + back + i * 0.09 });
      on(t, () => { const m = to.clone(); m.y += foe.tall * 0.42; this.flat = 0.45 + i * 0.12; foe.flash(0xd8d0c0, 0.3); cue('slam', { vol: 0.6 + i * 0.1 }); this.shake = Math.max(this.shake, 0.3 + i * 0.08); this.art.star(m, 1, GOLD, 0.14); this.art.spit(m, this.dir.x, this.dir.y, 24, 4.5, GOLD); this.loose.spill('coin', m, 7, 3.4, 0, 2.2); this.pulse(m, 0xffd080, 10); });
      on(t + 0.42, () => { const q = to.clone().add(roll); this.art.dust(q, 8, 2, 0.2, DIRT, 0.7); });
    });
    // and a breath, in which it looks up
    on(stamp - 1, () => { this.play('haul', 1, true); cue('rise', { vol: 0.8 }); this.close = Math.max(this.close, 1.2); });
    this.payoff.drop('stamp', { from, to: side(-0.3), leave: stamp - 0.95, land: stamp, high: Math.min(6, foe.tall + 1.6), size: 1.3 + vast * 0.4, back });
    on(stamp, () => { this.fell(); this.crash(p, 1); }); on(stamp + 0.3, () => this.play('bow', 1.5, true)); on(stamp + back + 0.4, () => cue('jingle'));
  }
  /** The moment it is settled: light, dust, broken floor, and money. k: 1 for a boss. */
  private crash(p: THREE.Vector3, k: number) {
    const m = p.clone(), n = (x: number) => Math.round(x * k); m.y += 0.3; cue('paid', { vol: k < 1 ? 0.55 : 1 }); this.stop = 0.05 + 0.11 * k * k; this.shake = Math.max(this.shake, 0.15 + 0.7 * k);
    this.art.star(m, 2.4 * k, GOLD, 0.2); this.art.burst(m, GOLD, n(28), 1 + 2.8 * k, 0.07, 0.6); this.art.seal('toll', p, 6.5 * k, GOLD, 4 * k, 1.1); this.art.punch(0.25 * k * k); this.ripple(p, GOLD, 1.8 * k); this.art.dust(p, n(14), 1.6, 0.3, DIRT, 1.1); this.pulse(p, 0xffa030, 6 + 8 * k);
    this.loose.spill('rock', m, n(24), 2 + 2.6 * k, 0, 1.4); this.spray(n(70), p.x, p.y + 0.3, p.z + 0.4, GOLD, 2.4, 3.5 + 4 * k, 0.11, 1.2, 9);
  }
  private fell() {
    const gold = this.dying; this.dying = null; const told = this.told; this.told = false; if (gold === null || !this.foe) return;
    const p = this.foeAt, big = this.foe.boss, name = FOES[this.foe.id].name;
    cue(big ? 'bossfall' : 'fall'); if (big) cue('win', { wait: 0.15 }); { const fly = this.flung && !big; this.corpses.push({ a: this.foe, t: 0, fell: this.stood, flat: !fly && !!this.ending && !calm, ...(fly && { flung: this.dir.clone() }) }); if (fly) { this.art.dust(p, 12, 4, 0.22, DUST, 0.7); this.met2 = true; } this.flung = false; } this.foe = null; this.burning = false;
    this.spray(big ? 120 : 22, p.x, p.y + 0.7, p.z + 0.2, GOLD, 1.5, big ? 7 : 3.6, 0.09, big ? 1.6 : 0.9, 6);
    // the purse goes up, and most of it comes down where he can reach it
    { const m = p.clone(); m.y += big ? 1.3 : 0.7; this.loose.spill('coin', m, big ? 90 : Math.min(14, 4 + Math.round(Math.log2(1 + gold))), big ? 4.2 : 2.3, big ? 0.55 : 0, big ? 1.15 : 0.65); }
    if (big) { this.shake = 0.6; this.ripple(p, GOLD, 2); this.pulse(p, 0xffc860, 16); this.stop = 0.16; this.press(0xb06a1c, 0.24, p); const m = p.clone(); m.y += 1; this.papers.toss(m, p.y, 30, 6.5); this.billing = true; const wait = BOSS.receipt + (told ? BOSS.news : 0); this.later(wait, () => { this.billing = false; this.receipt.show(name, gold); }); }
    else { const m = p.clone(); m.y += 0.6; this.papers.toss(m, p.y, 3, 3); }
    this.later(0.75, () => this.number(`+${gold} gold`, 'gold', p, 0.7));
  }

  frame(dt: number) {
    if (this.stale) this.fit();
    this.coat(); this.prepare();
    const raw = dt; dt = Math.min(dt, 0.1); this.art.grit = this.foe ? Math.max(0.55, Math.min(1, this.foe.tall / 3)) : 0.7;
    this.ink = this.inkHold > 0 ? Math.min(1, this.ink + dt * 14) : Math.max(0, this.ink - dt * 3.5); this.inkHold -= dt;
    if (!calm && (this.stop -= dt) > 0) dt *= 0.08;
    this.t += dt; this.close -= dt;
    // while a blow holds the picture still the rules run on, and what is about to happen is caught up with afterwards, not all at once
    this.due = this.next > this.due || this.due - this.next > 0.4 ? this.next : Math.max(this.next, this.due - dt * 2);
    // it draws back just before it strikes, so a blow can be seen coming
    const nigh = this.windup || this.due >= 0.45 ? 0 : 1 - this.due / 0.45; this.ready = Math.max(nigh * nigh * (3 - 2 * nigh), this.ready - dt * 6); this.snuff = Math.max(0, this.snuff - dt * (this.snuff > 0.7 ? 0.5 : 0.8)); this.flat = Math.max(0, this.flat - dt * 1.6);
    const { t, hero, foe } = this;
    for (const k of this.timers.filter((k) => k.t <= t)) k.f();
    this.timers = this.timers.filter((k) => k.t > t);
    this.acting();
    let gait: 'scuttle' | 'walk' | 'idle' = 'idle';
    if (this.walking) {
      // to a boss he goes steadily, so that he arrives when the fight does
      let pace = 1; gait = 'walk';
      if (this.ringX === null) { const way = WAYS[this.way % WAYS.length]; let u = this.wayAt; for (const [g, long, fast] of way) { gait = g; pace = fast; if ((u -= long) < 0) break; } if (u >= 0) { this.way++; this.wayAt = 0; } this.wayAt += dt; }
      const far = SPEED * pace * Math.min(raw, 0.05); this.x += far; this.legs += far * (this.shape ? (gait === 'idle' ? 0 : 9.7 / FORMS[this.shape].size) : STEPS[gait]);
    }

    this.feats();
    // hero
    if (this.foe && this.mine < this.stroke * LANDS && !this.primed && !this.busy(true) && (t >= this.anim.until || (this.anim.name === 'hurt' && !this.hard))) { const move = this.move; if (move !== 'fling') { this.play(move, this.stroke); cue('swish', { wait: Math.max(0, this.mine - 0.1) }); const late = this.stroke * LANDS - this.mine; this.anim.from -= late; this.anim.until -= late; this.primed = move; } }
    if (this.primed && (t >= this.anim.until || this.anim.name !== this.primed)) this.primed = null;
    const site = this.site, at = this.heroAt, skill = this.hard && t < this.anim.until ? null : this.acted, acting = !!skill || t < this.anim.until, an = skill ? skill.name : acting ? this.anim.name : this.job ? this.spot === 'bell' ? 'stir' : ({ forage: this.gather.work, dig: 'dig', cook: 'stir', tinker: 'hammer' } as const)[this.job] : gait;
    // three swings of the pick to a load, one blow of the hammer to a blow
    const swings = this.job === 'dig' ? 3 : 1, stroke = (this.toil * swings) % 1, nth = Math.floor(this.toil * swings);
    if (site) { site.update(t, this.toil, site.view ? hero.rodEnd(this.rod) : null); if (nth !== this.strokes || (swings === 1 && stroke < this.lastStroke - 0.5)) { this.strokes = nth; if (this.job !== 'forage') this.struckWork(this.job === 'dig'); } this.lastStroke = stroke; }
    const swing = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
    const [rx, rz] = roadDir(this.x);
    this.turn = swing(this.turn, foe ? Math.atan2(this.dir.x, this.dir.y) : site ? site.turn : this.ending ? this.turn : Math.atan2(rx, rz), 1 - Math.exp(-dt * 9));
    this.lunge = Math.max(0, this.lunge - dt * (this.leap ? 2.6 : 5)); hero.u.flash.value = Math.max(0, hero.u.flash.value - dt * 5);
    let bow = 0, reach = Math.sin(this.lunge * Math.PI) * (this.leap ? 1.15 : 0.45); if (!this.lunge) this.leap = 0;
    if (acting && !skill && JABS.has(an as HeroAnim)) reach += STEP * stepIn(Math.min(1, (t - this.anim.from) / (this.anim.until - this.anim.from)));
    // he swells past his size and settles; and the bigger he is, the further back he has to stand to reach the same foe
    { const a = Math.min(1, (t - this.turned) / 0.6), e = 1 - Math.exp(-6 * a) * Math.cos(9 * a); hero.mesh.scale.setScalar(a < 1 ? this.was + (1 - this.was) * e : 1); if (foe || this.ending) reach -= this.shape ? (FORMS[this.shape].tall - 1.58) * 0.42 : 0; }
    hero.mesh.position.set(at.x + this.dir.x * reach, at.y + (site ? 0 : this.ringX !== null && Math.abs(at.x - this.ringX) < 4.3 ? 0.12 : 0.02), at.z + this.dir.y * reach);
    hero.mesh.position.add(this.found.shift).y -= this.found.down; this.twin -= dt;
    if (this.feat?.id === 'sit' && foe) {
      // over he goes, round to face us, and down on top of it, however big it is: it is flattened under him (squash.ts) and he sits on what is left
      const k = (t - this.feat.from) / this.feat.act.end, s = seated(k), on = reach + (this.gap - reach) * s.on; bow = s.turn;
      hero.mesh.position.x = at.x + this.dir.x * on; hero.mesh.position.z = at.z + this.dir.y * on; hero.mesh.position.y += s.hop * (1.3 + Math.max(0, foe.tall - 2.4) * 0.25) + seatOn(foe.tall) * s.on;
    }
    if (this.feat?.id === 'beat') { const k = (t - this.feat.from) / this.feat.act.end; bow = 0.8 * Math.min(1, Math.max(0, k / 0.18), Math.max(0, (1 - k) / 0.16)); }
    const facing = swing(this.turn, this.yaw - 0.35, bow);
    hero.mesh.position.y -= this.tricks.sunk;
    // Redrawn at the pace of hand-made animation: it reads as pixel art and costs a fraction.
    const beat = Math.floor(t * 13), draw = beat !== this.drawn, step = Math.floor(t * 26); this.drawn = beat;
    // he is on screen the whole time and moves the most, so he gets twice the drawings
    if (step !== this.stepped) { this.stepped = step; const glee = t - this.won < 1.6 ? 1 : 0, pose: Pose = { t, anim: an, k: skill ? skill.k : acting ? (t - this.anim.from) / (this.anim.until - this.anim.from) : site ? stroke : 0, walk: this.legs, windup: 0, stun: 0, attack: 0, look: site ? 0 : Math.sin(this.yaw - facing) * (glee ? 1.2 : 0.9), glee }; hero.pose(facing, pose); this.double(facing, pose); }

    if (this.loud && this.shape && Math.random() < dt * 34) { const q = hero.mesh.position.clone(), a = Math.random() * 6.28, r = FORMS[this.shape].size * 0.35; q.x += Math.cos(a) * r; q.z += Math.sin(a) * r; q.y += Math.random() * FORMS[this.shape].tall * 0.8; this.art.ember(q, 0, 1.4, 0, EMBER, 2.6, 0.8); }
    // and he glows, on and off, like something in a grate
    if (this.loud && this.shape && t > this.glow) { this.glow = t + 0.7; hero.flash(0xff5020, 0.16); }
    // foe
    if (foe) {
      const p = this.foeAt, { boss, tall, giant } = foe, age = t - foe.born, m = foe.mesh, w = this.windup;
      if (w || this.wound < 0.03) this.drawing = !!w && this.channel; // and while it lets go of a long one it is still that
      this.woundV += (((this.stunned ? 0 : w) - this.wound) * 196 - this.woundV * 28) * Math.min(dt, 0.03); this.wound = Math.max(0, this.wound + this.woundV * dt); this.dazed += (+this.stunned - this.dazed) * (1 - Math.exp(-dt * 10));
      // everything gets up from where it was lying; the small ones then come at a run
      const rise = Math.min(1, age / (boss ? 1.25 : giant ? 0.75 : 0.4)), away = giant || foe.model.rooted ? 0 : Math.max(0, 1 - age / 0.5) * 2.6;
      const since = t - this.blowAt, after = t - this.slamAt;
      // the lunge starts before the blow lands, so that it is there on time
      const heft = foe.model.heft ?? 1, big = w > 0 || (after < Math.min(since, 1.2) && this.due > 0.4), to = charge(big && !w ? 9 : this.due, big ? after : since, heft), out = this.out += Math.max(-dt * 5, Math.min(to - this.out, dt * 10));
      this.shove = Math.max(0, this.shove - dt * 3.4); const still = foe.model.rooted, push = still ? 0 : this.shove * (giant ? 0.05 : 0.22) + away + (this.ready * 0.16 + this.wound * 0.22) * (1 - out) - out * (giant ? 0.5 : 0.95), f = Math.min(1, this.flat * 1.6) * (giant ? 0.16 : 0.42), size = giant?.size ?? 1;
      m.position.set(p.x + this.dir.x * push, p.y - (still ? (1 - rise) ** 2 * tall : 0), p.z + this.dir.y * push); m.scale.set(size * (1 + f * 0.6), size * (1 - f), size * (1 + f * 0.6));
      const turn = Math.atan2(-this.dir.x, -this.dir.y), pose: Pose = { t, anim: this.drawing ? 'channel' : away > 0 ? 'walk' : 'idle', k: 0, walk: t * 15, windup: this.wound, stun: this.dazed, attack: 0, ready: this.ready, rise, due: this.due, since, after, go: -push / size, hurt: Math.max(0, this.shove) ** 2 };
      this.stood = { turn, pose }; foe.show(turn, pose); this.handled(m, tall);
      foe.u.flash.value = Math.max(0, foe.u.flash.value - dt * 5.5);
      if (w && !this.stunned) { if (this.channel) foe.u.tint.value.setRGB(0.55, 0.2, 1); else foe.u.tint.value.setRGB(1, 0.16, 0.05); foe.u.flash.value = Math.max(foe.u.flash.value, 0.05 + 0.04 * Math.sin(t * 16)); }
      if (this.channel && w && Math.random() < dt * 40) { const q = Math.random() * 6.28; this.sparks.add(p.x + Math.cos(q) * 2, p.y + 1.5 + Math.sin(q) * 2, p.z + 0.3, -Math.cos(q) * 3, -Math.sin(q) * 3, 0, VIOLET, 3, 0.1, 0.6, 0); }
      if (this.burning && Math.random() < dt * (giant ? 38 : 24)) {
        // it has caught in two or three places, and those burn as one fire before it moves on
        const seat = Math.floor(t * 0.7) * 3 + Math.floor(Math.random() * (giant ? 3 : 2)), h1 = Math.abs(Math.sin(seat * 91.7)), h2 = Math.abs(Math.sin(seat * 47.3)), w = tall * (giant ? 0.34 : 0.26), q = this.yaw + (h1 - 0.5) * 2, near = Math.random() - 0.5, sz = (giant ? 0.5 : 0.27) * (1.15 - Math.abs(near)) * (0.75 + Math.random() * 0.5);
        if (this.stand) { // at its feet, to one side or the other
          const side = (h1 > 0.5 ? 1 : -1) * (giant ? 0.36 : 0.3) * tall * (0.7 + h2 * 0.4) + near * 0.4, b = new THREE.Vector3(m.position.x + Math.cos(this.yaw) * side + Math.sin(this.yaw) * 0.3, p.y + sz * 0.62, m.position.z - Math.sin(this.yaw) * side + Math.cos(this.yaw) * 0.3);
          this.art.flame(b, sz * 0.85, 0.38 + Math.random() * 0.25, 0, 0.3); this.art.embers(b, 0.25, 1, 0.1);
        } else {
        const a = new THREE.Vector3(m.position.x + Math.sin(q) * w + Math.cos(this.yaw) * near * (giant ? 0.9 : 0.4), p.y + tall * (0.05 + h2 * 0.28) + sz * 0.5, m.position.z + Math.cos(q) * w - Math.sin(this.yaw) * near * (giant ? 0.9 : 0.4)); a.y += sz * 0.3; this.art.flame(a, sz, 0.38 + Math.random() * 0.25, 0, 0.35);
        this.art.embers(a, 0.25, Math.random() < 0.6 ? 2 : 1, 0.1); if (Math.random() < 0.12) { a.y += 0.5; this.art.puff(a, 0, 1, 0, 0.1, 1, SOOT, 0.1, 0.6); } }
      }
      if (this.stunned && Math.random() < dt * 14) this.sparks.add(p.x + (Math.random() - 0.5) * 1.2, p.y + Math.min(3, tall * 1.05), p.z + 0.2, 0, 0.7, 0, GOLD, 2.6, 0.1, 0.5, 0);
    }
    for (const c of this.corpses) { c.t += dt; if (c.flung) { const m = c.a.mesh; m.position.x += c.flung.x * 15 * dt; m.position.z += c.flung.y * 15 * dt; m.position.y += (4.5 - 14 * c.t) * dt; m.rotation.z -= 11 * dt; } if (c.flat) { const s = c.a.size * (1 - 0.86 * Math.min(1, c.t / 0.05)), w = c.a.size * (1 + 0.45 * Math.min(1, c.t / 0.05)); c.a.mesh.scale.set(w, s, w); } const down = c.flat ? 0.12 : c.fell ? 0.3 * Math.sqrt(c.a.model.heft ?? 1) : 0, over = down * 0.7; if (down) c.a.show(c.fell!.turn, { ...c.fell!.pose, t, ready: 0, windup: 0, stun: 0, due: 9, since: 9, after: 9, hurt: 0, fall: Math.min(1, c.t / down) }); c.a.u.gone.value = Math.max(0, c.t - over) * (c.flat ? 3.5 : 1.7); c.a.u.flash.value = Math.max(0, 0.5 - c.t); if (c.t > over + 0.7) { this.scene.remove(c.a.mesh); c.a.dispose(); } }
    this.corpses = this.corpses.filter((c) => c.a.mesh.parent);
    if (this.walking && Math.random() < dt * 9) this.sparks.add(at.x - rx * 0.2, at.y + 0.08, at.z + 0.1, -0.5, 0.7, 0, DUST, 0.8, 0.08, 0.5, 1);

    this.things(dt, draw); this.top = foe?.giant ? foe.tall * 0.42 : Math.min(1.5, (foe?.tall ?? 1) * 0.5); this.heaved(dt);
    if (this.honed && Math.random() < dt * 9) this.sparks.add(at.x + this.dir.x * 0.4 + Math.random() * 0.5 - 0.25, at.y + 0.8 + Math.random() * 0.6, at.z + 0.3, 0, 0.25, 0, GOLD, 4, 0.1, 0.35, 0);
    this.payoff.update(dt, t, this.yaw, this.sackAt); this.papers.update(dt); this.loose.update(dt, this.sackAt);

    this.sparks.update(dt); this.art.update(dt);

    // camera
    const seen = foe ?? this.ending?.foe, boss = seen?.boss || (this.ringX !== null && !this.walking), narrow = Math.min(1.6, Math.max(1, 0.86 / this.cam.aspect)) * (this.cam.aspect > 1 ? 1.12 : 1), snap = t < 0.1 || this.look.x === 0;
    // on a tall narrow screen aim nearer to him, or a boss pushes his sack off the edge
    const ahead = seen ? this.gap * (seen.giant ? 0.58 - Math.min(0.09, Math.max(0, 0.86 - this.cam.aspect) * 0.27) : 0.5) - (this.shape ? (FORMS[this.shape].tall - 1.58) * (0.27 + Math.max(0, 0.86 - this.cam.aspect) * 0.9) : 0) : 0.7, look = this.look, e = snap ? 1 : 1 - Math.exp(-dt * 3), slow = snap ? 1 : 1 - Math.exp(-dt * 1.1);
    const dx = seen ? this.dir.x : rx, dz = seen ? this.dir.y : rz;
    if (Math.abs(look.x - at.x) > 9) look.set(at.x, 1.25, at.z);
    if (site) look.copy(at).add(site.look);
    else { look.x += (at.x + dx * ahead - look.x) * e; look.z += (at.z + dz * ahead - 0.2 - look.z) * e; look.y += (at.y + (seen?.giant?.look ?? (boss ? 1.65 : 1.05)) + Math.max(seen?.giant ? this.short * 3.4 : 0, this.shape ? (FORMS[this.shape].tall - 1.58) * 0.45 - Math.max(0, (seen?.giant?.look ?? 1.05) - 1.05) : 0) - look.y) * e; }
    const tight = !calm && this.close > 0; const back = seen?.giant && boss ? narrow ** 0.55 * (1 + this.short * 0.7) : narrow; this.zoom += (Math.max(seen?.giant?.zoom ?? 0, (seen?.giant && !this.shape ? 0 : boss ? 1.7 : seen ? 1.15 : 1) * (this.shape ? 1 + (FORMS[this.shape].tall - 1.58) * (0.15 + Math.max(0, 0.86 - this.cam.aspect) * 0.25) : 1)) * (tight ? (this.cam.aspect < 0.75 ? 0.94 : boss ? 0.8 : 0.86) : 1) * (site ? site.shot[2] : seen?.giant ? (1 + this.room) / 2 : this.room) * back - this.zoom) * (tight ? 1 - Math.exp(-dt * 7) : e);
    // Swing gently to the current shot and keep breathing round it. Wide screens see further to the side, so they turn less.
    const wide = this.cam.aspect > 1 ? 0.8 : 1, sway = calm ? 0 : 1;
    const shot = site?.shot ?? (calm ? [-0.4, 0.2] : this.shot);
    this.yaw += (shot[0] * wide + Math.sin(t * 0.21) * 0.1 * sway - this.yaw) * slow;
    this.pitch += (shot[1] + Math.sin(t * 0.17 + 1) * 0.025 * sway - this.pitch) * slow;
    this.shake = Math.max(0, this.shake - dt * 1.4); this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6);
    const sh = calm ? 0 : this.shake * 0.22, dist = 9.7 * this.zoom, flatD = Math.cos(this.pitch) * dist, right = Math.sin(t * 61) * sh, lift = Math.sin(t * 47) * sh;
    const view = site?.view; if (view) { const q = Math.round(sh * 22); this.cam.setViewOffset(this.film[0], this.film[0], this.film[1] + Math.round(Math.sin(t * 61) * q), this.film[2] + Math.round(Math.sin(t * 47) * q), this.film[3], this.film[4]); }
    else { this.cam.position.set(look.x + Math.sin(this.yaw) * flatD + Math.cos(this.yaw) * right, look.y + Math.sin(this.pitch) * dist + lift, look.z + Math.cos(this.yaw) * flatD - Math.sin(this.yaw) * right);
    this.cam.rotation.set(-this.pitch, this.yaw, 0, 'YXZ');
      // it steps by whole pixels, so that edges do not crawl, and the finished picture slides by what is left over
      const e = this.cam.updateMatrixWorld() ?? this.cam.matrixWorld.elements, u = this.film[0] / (2 * dist * Math.tan((this.cam.fov * Math.PI) / 360)), q = this.cam.position; let k = 0;
      for (const i of [0, 4]) { const a = (q.x * e[i] + q.y * e[i + 1] + q.z * e[i + 2]) * u, left = a - Math.round(a); this.slide[k++] = -Math.round(left * this.film[1]); q.x -= (e[i] * left) / u; q.y -= (e[i + 1] * left) / u; q.z -= (e[i + 2] * left) / u; } }

    const fog = this.haze; fog.near = dist + (this.layered ? 14 : 3); fog.far = dist + (this.layered ? 40 : 30);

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
    const su = this.sky.material.uniforms; su.top.value.copy(this.air.top); su.low.value.copy(this.air.low).multiplyScalar(0.5); su.night.value = this.night; su.t.value = t; this.sky.position.copy(this.cam.position);
    this.art.lit.value.copy(this.air.amb).multiplyScalar(0.75).add(C.copy(this.air.key).multiplyScalar(0.5)).multiplyScalar(0.55 + 0.6 * this.world.lampsLit); this.haze.color.copy(this.air.low).lerp(this.air.top, 0.35).multiplyScalar(0.6); // the far end of a cavern: paler than the fight, never as pale as a sky
   
    this.world.update(look.x, t, this.night, this.sun.color, this.air.spore, this.haze.color);
    this.lamp.position.set(at.x - 0.7, at.y + 2.1, at.z + 0.9); this.lamp.intensity = (2.6 + this.night * 3.4) * (0.95 + Math.sin(t * 11) * 0.05);
    hero.u.glow.value = 0.35 + this.night * 0.55; if (foe) foe.u.glow.value = 0.35 + this.night * 0.55;
    const near = [...this.world.lamps].sort((p, q) => Math.abs(p.x - look.x) - Math.abs(q.x - look.x));
    if (!view) this.posts.forEach((l, n) => { if (site) { const [p, c, k] = site.lights[n]; l.position.copy(p); l.color.set(c); l.intensity = k * (1 + Math.sin(t * 11 + n * 3) * 0.05); } else { l.position.copy(near[n]); l.color.set(0xff9c48); l.intensity = this.world.lampsLit * 15; } });
    this.burst.intensity *= Math.exp(-dt * 7);
    // while something burns the ground and everyone near it are lit by it, and the light is never still
    if (this.burning) { const f = (this.stand ? 0.55 : 1) * (6.5 + 1.6 * Math.sin(t * 13) + 1.1 * Math.sin(t * 29.7)), p = this.foeAt; if (this.burst.intensity < f) { this.burst.position.set(p.x - this.dir.x * 0.5, p.y + 0.8, p.z + 1); this.burst.color.set(0xff7020); this.burst.intensity = f; } }

    // motes by day, fireflies by night
    const seed = this.motes.userData.seed as Float32Array, mp = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let n = 0; n < mp.count; n++) { const s0 = seed[n * 3], s1 = seed[n * 3 + 1], s2 = seed[n * 3 + 2]; mp.setXYZ(n, look.x - 9 + ((((s0 * 18 + t * (0.15 + s1 * 0.2) - look.x) % 18) + 18) % 18), 0.3 + s1 * 3.4 + Math.sin(t * 0.7 + s0 * 20) * 0.35, -6 + s2 * 11 + Math.sin(t * 0.5 + s1 * 20) * 0.5); }
    mp.needsUpdate = true;
    const mm = this.motes.material as THREE.PointsMaterial; mm.color.copy(this.air.spore).multiplyScalar(1.6); mm.opacity = 0.4 + this.night * 0.55 * (0.7 + 0.3 * Math.sin(t * 2.4));
    this.shafts.position.set(look.x, 0, look.z); this.shafts.rotation.y = this.yaw;
    this.shafts.children.forEach((m, n) => { const u = ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; u.k.value = n === 1 ? 0.05 + 0.02 * Math.sin(t * 0.4) : 0.016; u.c.value = this.air.amb; });

    { const tall = 2 * dist * Math.tan((this.cam.fov * Math.PI) / 360); this.receipt.update(dt, dist, tall, tall * this.cam.aspect); }
    this.gl.info.reset();
{
      const v = view ?? this.open, b = this.beat, p = C2.set(at.x + (foe ? this.dir.x * this.gap * 0.8 : 0), at.y + 1, at.z + (foe ? this.dir.y * this.gap * 0.8 : 0)).project(this.cam);
      b.rush = calm ? 0 : this.art.zoom; b.dim = this.art.dim; b.hurt = this.hurtFx; b.ink = this.ink; b.eye.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); if (b.ink) { p.copy(this.inkAt).project(this.cam); b.spot.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); }
      // a place without a fight: he still comes forward, and what is right behind him steps back
      if (view) { v.lift ??= 1; v.behind ??= 0.35; v.foot = at.y; }
      if (!view) { v.clear = site ? 0 : 0.3; v.focus = dist; v.exposure = (site ? 1.2 : 1.45) + this.night * 0.3; v.mist.copy(this.air.amb).multiplyScalar(0.55).lerp(FAR_MIST, 0.5); v.lamps = this.lampsAir(near); }
      if (!view) { const on = this.layered; v.layers = on ? [3.5, 6] : undefined; v.far = on ? 0.45 : 0.14; v.keep = on ? [0.95, 0.35] : [0.62, 0.35]; v.mistK = on ? 0.22 : 0.5; v.behind = this.shape ? 0.6 : foe?.giant ? 0.3 : 0; v.foot = at.y + (this.shape ? 2 : 0); }
      this.art.low = this.stand; (this.motes.geometry as THREE.BufferGeometry).setDrawRange(0, this.stand && foe ? mp.count >> 1 : mp.count); this.world.hush(this.stand && !!foe);
      if (!view) { const s = this.stood2, p1 = this.foeAt; if (this.stand) { s.a.set(at.x, at.z, 2.6); s.b.set(p1.x, p1.z, foe ? 1.8 + (foe.giant ? foe.tall * 0.55 : 1.2) : 0.01); } v.stand = this.stand ? s : undefined; env.uClear.value = this.layered ? 1 : 0; env.uStandA.value.copy(s.a); env.uStandB.value.copy(s.b); if (!this.stand) env.uStandA.value.z = 0; }
      // what stands on the ground shades it
      { const Y = at.y + (site ? 0 : 0.02), flat = (x: number, z: number) => (site ? Y : height(x, z) + (this.ringX !== null && Math.hypot(x - this.ringX, z - roadZ(this.ringX)) < 4.4 ? 0.12 : 0.02)); feet([{ mesh: hero.mesh, wide: this.high ** 0.7, reach: this.shape ? this.high : 0.5 }, ...(foe && foe.u.gone.value < 0.4 ? [{ mesh: foe.mesh, wide: Math.min(2.6, Math.max(1, foe.tall * 0.6)) }] : [])], flat); }
      this.lens.render(this.scene, this.cam, v, b, view ? [0, 0] : this.slide);
    }

    // A phone that cannot keep up gives up the finest edges.
    if (raw < 0.2) this.ms += (raw * 1000 - this.ms) * 0.04;
    if (t > 3 && this.ms > 23 && ++this.slow > 90) { this.slow = -1e9; this.lens.thrift(); }
  }

  /** The lamps that the air on the road glows round: the nearest posts, or those of the place he is in, and whatever is burning. */
  private lampsAir(posts: THREE.Vector3[]) {
    const all = this.haloes; let n = 0; const put = (p: THREE.Vector3, c: THREE.Color, k: number) => { if (k <= 0.01 || n > 7) return; const l = all[n] ??= { p: new THREE.Vector3(), c: new THREE.Color(), k: 0 }; l.p.copy(p); l.c.copy(c); l.k = k; n++; };
    if (this.site) for (const l of this.posts) put(l.position, l.color, l.intensity * 0.05); else for (const p of posts.slice(0, 5)) put(p, LAMPLIGHT, this.world.lampsLit * 0.9);
    put(this.burst.position, this.burst.color, this.burst.intensity * 0.05); all.length = n; return all;
  }
  private haloes: Burning[] = [];

  /** For screenshots and tests. */
  setPhase(p: number) { this.phase = p; }
  setShot(yaw: number, pitch: number, facing = 0) { this.shot = [yaw, pitch, facing]; this.shotAt = this.t + 1e3; }
  get stats() { return { ms: this.ms, tris: this.gl.info.render.triangles, calls: this.gl.info.render.calls }; }
}
