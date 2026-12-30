import * as THREE from 'three';
import type { Event, State } from '../sim/engine';
import { CORE, type FoeId, FOES, SKILLS, type SkillId } from '../sim/data';
import type { Paint } from './paint';
import { Post } from './post';
import { FOE_ART, GLOW, HERO_FRAMES, type HeroAnim } from './sprites';
import { crescent, ringTex, softGlow, tex } from './textures';
import { World, height, roadZ } from './world';

const PX = 0.0365;
const SPEED = 2.5;
const DAY_S = 260;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Only true lamplight colours glow, so steel and skin stay matte at night. */
function glowMap(p: Paint) {
  const c = p.canvas(), g = c.getContext('2d')!, im = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < im.data.length; i += 4) {
    const on = GLOW.some((k) => k[0] === im.data[i] && k[1] === im.data[i + 1] && k[2] === im.data[i + 2]);
    if (!on) im.data[i] = im.data[i + 1] = im.data[i + 2] = 0;
    im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return tex(c);
}

/** A standing pixel sprite that takes sunlight and throws a real shadow. */
class Actor {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>;
  readonly u = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, gone: { value: 0 } };
  constructor(first: { map: THREE.Texture; glow: THREE.Texture }, w: number, h: number) {
    const geo = new THREE.PlaneGeometry(w * PX, h * PX).translate(0, (h * PX) / 2 - 0.05, 0);
    const n = geo.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.7, 0.71);
    const m = new THREE.MeshLambertMaterial({ map: first.map, emissiveMap: first.glow, emissive: 0xffffff, alphaTest: 0.5, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uFlash: this.u.flash, uTint: this.u.tint, uGone: this.u.gone });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash,uGone;uniform vec3 uTint;')
        .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
          vec2 gp=floor(vMapUv*vec2(${w}.,${h}.));float gh=fract(sin(dot(gp,vec2(12.99,78.23)))*43758.5);
          if(gh*.75+vMapUv.y*.25<uGone) discard;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance+diffuseColor.rgb*.07,uTint,uFlash);if(uGone>0.&&gh*.75+vMapUv.y*.25<uGone+.09)totalEmissiveRadiance+=vec3(2.4,1.3,.4);');
    };
    this.mesh = new THREE.Mesh(geo, m);
    this.mesh.castShadow = true;
  }
  skin(f: { map: THREE.Texture; glow: THREE.Texture }) { this.mesh.material.map = f.map; this.mesh.material.emissiveMap = f.glow; }
  flash(c: number, k = 0.85) { this.u.tint.value.set(c); this.u.flash.value = k; }
}

const dress = (p: Paint) => ({ map: tex(p.canvas()), glow: glowMap(p) });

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

/** Colours over a day. at: 0 sunrise, .5 dusk, then night. */
const SKY = [
  { at: 0.0, sun: 'ffb070', si: 2.6, top: '5a86b8', low: 'ffd2a0', amb: 'b8b0c8', gnd: '6a6048', ai: 1.0, el: 0.42, night: 0.12 },
  { at: 0.14, sun: 'ffe2b0', si: 3.5, top: '3f8ed0', low: 'cfe6dc', amb: 'bcd4e8', gnd: '6c7444', ai: 1.15, el: 0.75, night: 0 },
  { at: 0.36, sun: 'ffeac4', si: 3.6, top: '3a88cc', low: 'd8e8d8', amb: 'bcd4e8', gnd: '6c7444', ai: 1.15, el: 0.95, night: 0 },
  { at: 0.52, sun: 'ff9a50', si: 3.2, top: '54609c', low: 'ffb880', amb: 'c0a4b8', gnd: '6a5040', ai: 0.95, el: 0.36, night: 0.15 },
  { at: 0.62, sun: '8898e0', si: 0.8, top: '1a2458', low: '56508c', amb: '6470b8', gnd: '2a2c50', ai: 0.8, el: 0.5, night: 0.8 },
  { at: 0.7, sun: '88a4f0', si: 0.95, top: '080e2c', low: '1c2c60', amb: '4c60b0', gnd: '1c2448', ai: 0.75, el: 0.8, night: 1 },
  { at: 0.9, sun: '88a4f0', si: 0.95, top: '0a1232', low: '22346c', amb: '4c60b0', gnd: '1c2448', ai: 0.75, el: 0.6, night: 1 },
  { at: 1.0, sun: 'ffb070', si: 2.6, top: '5a86b8', low: 'ffd2a0', amb: 'b8b0c8', gnd: '6a6048', ai: 1.0, el: 0.42, night: 0.12 },
].map((k) => ({ ...k, sun: new THREE.Color('#' + k.sun), top: new THREE.Color('#' + k.top), low: new THREE.Color('#' + k.low), amb: new THREE.Color('#' + k.amb), gnd: new THREE.Color('#' + k.gnd) }));

const EMBER = new THREE.Color(1, 0.42, 0.1), GOLD = new THREE.Color(1, 0.78, 0.3), LEAF = new THREE.Color(0.35, 0.6, 0.15), ICE = new THREE.Color(0.5, 0.85, 1), MINT = new THREE.Color(0.5, 1, 0.7), VIOLET = new THREE.Color(0.7, 0.3, 1), SAND = new THREE.Color(0.95, 0.75, 0.4), DUST = new THREE.Color(0.55, 0.42, 0.28), WHITE = new THREE.Color(1, 1, 1);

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
  private frames = Object.fromEntries(Object.entries(HERO_FRAMES).map(([k, v]) => [k, v.map(dress)])) as Record<HeroAnim, ReturnType<typeof dress>[]>;
  private foeDress = new Map<FoeId, ReturnType<typeof dress>>();
  private hero: Actor;
  private foe: (Actor & { id: FoeId; w: number; born: number; dying: number }) | null = null;
  private corpses: { a: Actor; t: number }[] = [];
  private slash: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private ringFx: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private spikes: THREE.InstancedMesh;
  private motes: THREE.Points;
  private shafts = new THREE.Group();
  private timers: { t: number; f: () => void }[] = [];
  private anim: { name: HeroAnim; until: number } = { name: 'idle', until: 0 };
  private x = 0; private camX = 0; private zoom = 1; private t = 0; private shake = 0; private hurtFx = 0;
  private fx = { slash: 9, ring: 9, spikes: 9 };
  private lunge = 0; private foeLunge = 0; private windup = 0; private walking = true; private ringX: number | null = null;
  private burning = false; private slowed = false; private channel = false; private stunned = false; private phase = 0.045;
  night = 0;
  /** Averaged frame time, for picking a resolution the device can hold. */
  private ms = 16; private scaleK = 1; private slow = 0; private size = { w: 0, h: 0 };

  constructor(private canvas: HTMLCanvasElement, private say: Say) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.info.autoReset = false; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.post = new Post(this.gl);
    this.hero = new Actor(this.frames.idle[0], 76, 64);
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
          c=mix(c,mix(vec3(1.,.97,.92),low,.35),step(.63,k)*smoothstep(.0,.05,e.y)*(1.-night)*.85);
          c+=vec3(.9,.95,1.)*step(.9935,h(p))*night*1.4;gl_FragColor=vec4(c,1.);}`,
    }));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } as const;
    this.slash = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: crescent(), ...add }));
    this.ringFx = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringTex(), ...add }));
    this.spikes = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 1.3, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x9fe4ff, emissive: 0x2c86c8, emissiveIntensity: 0.9, flatShading: true }), 9);
    this.spikes.castShadow = true; this.spikes.frustumCulled = false; this.spikes.visible = this.slash.visible = this.ringFx.visible = false;
    const glow = softGlow(), mp = new Float32Array(70 * 3);
    for (let i = 0; i < mp.length; i++) mp[i] = Math.random();
    this.motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glow, size: 0.24, ...add, color: 0xffe8b0 }));
    this.motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(mp.length), 3)); this.motes.userData.seed = mp; this.motes.frustumCulled = false;
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7 + i * 0.5, 13), new THREE.ShaderMaterial({ ...add, uniforms: { k: { value: 0 }, c: { value: WHITE } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k;uniform vec3 c;void main(){float a=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*smoothstep(0.,.35,v.y);gl_FragColor=vec4(c*a*k,1.);}' }));
      m.position.set(-7 + i * 4.6, 4, -4.5 - (i % 2) * 2); m.rotation.z = -0.62; this.shafts.add(m);
    }
    this.scene.fog = new THREE.Fog(0xffffff, 17, 52);
    this.scene.add(this.world.group, this.hero.mesh, this.sun, this.sun.target, this.amb, this.lamp, ...this.posts, this.burst, this.sky, this.sparks.points, this.slash, this.ringFx, this.spikes, this.motes, this.shafts);
  }

  resize() {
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
    if (this.foe) { this.scene.remove(this.foe.mesh); this.foe = null; }
    if (s.enemy) this.spawn(s.enemy.id);
  }

  private later(t: number, f: () => void) { this.timers.push({ t: this.t + t, f }); }
  private play(name: HeroAnim, t: number) { this.anim = { name, until: this.t + t }; }
  private spray(n: number, x: number, y: number, z: number, c: THREE.Color, boost: number, speed: number, size: number, life: number, gravity = 7) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(), k = speed * (0.4 + Math.random() * 0.8); this.sparks.add(x, y, z, Math.cos(a) * k * u, k * (0.3 + 0.7 * Math.random()), Math.sin(a) * k * u * 0.6, c, boost * (0.7 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), gravity); }
  }
  private get heroAt() { const z = roadZ(this.x); return new THREE.Vector3(this.x, height(this.x, z), z); }
  private get foeAt() { const x = this.x + this.gap, z = roadZ(x) + 0.05; return new THREE.Vector3(x, height(x, z) + (this.ringX !== null ? 0.1 : 0), z); }
  private get gap() { return this.foe && FOES[this.foe.id].boss ? 3.8 : 2.45; }
  private number(text: string, kind: string, at: THREE.Vector3, up: number) {
    const p = at.clone(); p.y += up; p.x += (Math.random() - 0.5) * 0.5; p.project(this.cam);
    this.say(text, kind, (p.x * 0.5 + 0.5) * this.size.w, (-p.y * 0.5 + 0.5) * this.size.h);
  }

  private spawn(id: FoeId) {
    if (!this.foeDress.has(id)) this.foeDress.set(id, dress(FOE_ART[id]));
    const art = FOE_ART[id];
    this.foe = Object.assign(new Actor(this.foeDress.get(id)!, art.w, art.h), { id, w: art.w * PX, born: this.t, dying: 0 });
    this.scene.add(this.foe.mesh);
    this.burning = this.stunned = false; this.windup = 0;
    if (FOES[id].boss && this.ringX !== null) this.x = this.ringX - this.gap / 2;
    if (FOES[id].boss) this.later(0.42, () => { this.shake = 0.5; const p = this.foeAt; this.spray(40, p.x, p.y + 0.1, p.z + 0.4, DUST, 1, 4.5, 0.12, 0.8); });
    else { const p = this.foeAt; this.spray(16, p.x, p.y + 0.2, p.z, LEAF, 1, 3, 0.1, 0.7); }
  }

  events(evs: Event[]) {
    for (const e of evs) switch (e.t) {
      case 'walk': this.later(0.35, () => { this.walking = true; this.ringX = null; }); break;
      case 'spawn': this.walking = false; this.spawn(e.id); break;
      case 'swing': this.play(Math.random() > 0.5 ? 'cut' : 'cutUp', 0.26); this.hit('swing', e.amount, false); break;
      case 'cast': {
        const name = e.id === 'core' ? CORE.name : SKILLS[e.id].name;
        this.play(e.id === 'bonk' ? 'ready' : e.id === 'snack' ? 'mend' : e.id === 'guard' ? 'guard' : e.id === 'gale' ? 'ready' : 'cast', Math.max(e.time, e.id === 'guard' ? 0.9 : 0.15));
        const p = this.heroAt; p.x -= 0.2; this.number(name, e.id === 'core' ? 'call core' : 'call', p, 2.55);
        break;
      }
      case 'land': this.hit(e.id, e.amount, e.flare); break;
      case 'burn': if (this.foe) this.number(`${e.amount}`, 'burn', this.foeAt, 0.8); break;
      case 'heal': { this.number(`+${e.amount}`, 'heal', this.heroAt, 2.2); const p = this.heroAt; for (let i = 0; i < 16; i++) this.sparks.add(p.x + (Math.random() - 0.5) * 1.3, p.y + Math.random(), p.z + 0.2, 0, 1 + Math.random(), 0, MINT, 1.8, 0.08, 0.9, 0); break; }
      case 'foeSwing': this.struck(e.amount, false, e.blocked); break;
      case 'foeHeavy': this.struck(e.amount, true, e.blocked); break;
      case 'foeCast': { const p = this.foeAt; this.number(e.name, `call ${e.kind}`, p, Math.min(2.9, (this.foe?.w ?? 1) * 0.8 + 0.5)); break; }
      case 'foeDrain': { const h = this.heroAt, p = this.foeAt; this.hero.flash(0xc070ff, 0.45); this.number(`-${e.amount}`, 'ouch', h, 2); for (let i = 0; i < 12; i++) this.sparks.add(h.x + 0.2, h.y + 0.6 + Math.random(), h.z + 0.2, (p.x - h.x) * 2, 0.4 + Math.random(), 0, VIOLET, 3, 0.1, 0.5, 0); break; }
      case 'broken': { const p = this.foeAt; this.number('Broken!', 'block', p, 2.2); this.spray(26, p.x, p.y + 1.2, p.z + 0.4, VIOLET, 3, 5, 0.1, 0.6); break; }
      case 'stagger': if (this.foe) { this.number(e.perfect ? 'Perfect stagger!' : 'Staggered!', 'word', this.foeAt, Math.min(2.6, this.foe.w * 0.7)); this.shake = Math.max(this.shake, 0.3); } break;
      case 'kill': this.later(0.08, () => this.fell(e.gold)); break;
      case 'level': this.later(0.5, () => { const p = this.heroAt; this.ripple(p, GOLD, 1); this.spray(36, p.x, p.y + 0.6, p.z, GOLD, 2.4, 4, 0.08, 1.1, 4); this.number(`Level ${e.level}`, 'word', p, 2.6); }); break;
      case 'down': this.play('hurt', 2.4); this.hurtFx = 1; if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.later(2, () => { this.ringX = null; this.world.showRing(null); }); break;
    }
  }
  approachBoss() { this.ringX = this.x + 7.9; this.world.showRing(this.ringX); if (this.foe) { this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; } this.walking = true; }
  /** Lasting conditions come from the state every frame, so they can never drift from the rules. */
  setFight(e: State['enemy']) {
    this.burning = !!e && e.burn > 0; this.stunned = !!e && e.stagger > 0; this.slowed = !!e && e.slow > 0;
    const c = e?.cast ? FOES[e.id].casts[e.cast.i] : null;
    this.windup = c ? 1 : 0; this.channel = c?.kind === 'channel';
  }

  private ripple(p: THREE.Vector3, c: THREE.Color, k: number) { this.ringFx.position.copy(p).add(new THREE.Vector3(0, 0.12, 0)); this.ringFx.material.color.copy(c).multiplyScalar(2.2); this.ringFx.userData.k = k; this.fx.ring = 0; }
  private hit(id: SkillId | 'core' | 'swing', amount: number, flare: boolean) {
    const foe = this.foe, p = this.foeAt, h = this.heroAt, mid = foe ? Math.min(1.3, foe.w * 0.32) : 0.8;
    if (id === 'guard' || id === 'snack') return;
    if (id === 'frenzy') { this.ripple(h, EMBER, 0.7); this.spray(26, h.x, h.y + 0.6, h.z, EMBER, 3, 4, 0.1, 0.7, 2); this.hero.flash(0xff6030, 0.6); return; }
    if (id === 'swing' || id === 'bonk' || id === 'gale') {
      const heavy = id === 'bonk';
      if (id !== 'swing') this.play(id === 'gale' ? 'cutUp' : 'cut', 0.3);
      this.lunge = 1; this.fx.slash = 0;
      this.slash.position.set(h.x * 0.3 + p.x * 0.7, h.y + 1, p.z + 0.35);
      this.slash.scale.setScalar(heavy ? 1.5 : id === 'swing' ? 0.8 : 1.1); this.slash.rotation.z = heavy ? -0.9 : id === 'gale' ? 0.8 : (Math.random() - 0.5) * 0.9;
      this.slash.material.color.set(id === 'gale' ? 0x7cf0b0 : heavy ? 0xffd890 : 0xcfeeff).multiplyScalar(id === 'swing' ? 0.9 : 1.7);
      if (heavy) { this.shake = Math.max(this.shake, 0.25); this.spray(14, p.x, p.y + 0.1, p.z + 0.4, DUST, 1, 3.4, 0.1, 0.5); }
    }
    if (id === 'kindle') { for (let i = 0; i < 26; i++) { const k = i / 26; this.sparks.add(h.x + 0.9 + (p.x - h.x - 0.9) * k, h.y + 1.1 + Math.sin(k * 3.1) * 0.5, h.z + 0.3, 1 + Math.random(), Math.random() * 1.5, 0, EMBER, 3.2, 0.13, 0.4 + k * 0.2, -1); } this.pulse(p, 0xff7020, 18); }
    if (id === 'sand') { this.play('cutUp', 0.3); for (let i = 0; i < 34; i++) this.sparks.add(h.x + 0.6, h.y + 0.9, h.z + 0.3, 4 + Math.random() * 5, 0.5 + Math.random() * 2.4, (Math.random() - 0.5) * 1.5, SAND, 1.5, 0.09, 0.5, 5); }
    if (flare) { this.spray(46, p.x, p.y + mid, p.z + 0.3, EMBER, 3.4, 6, 0.14, 0.7, 2); this.ripple(p, EMBER, 1); this.pulse(p, 0xff7020, 45); this.shake = Math.max(this.shake, 0.2); }
    if (id === 'frost') { this.fx.spikes = 0; this.pulse(p, 0x70d0ff, 22); this.spray(18, p.x, p.y + 0.4, p.z + 0.5, ICE, 2, 3.4, 0.09, 0.8); }
    if (id === 'core') { this.spray(70, p.x, p.y + mid, p.z + 0.4, GOLD, 3.4, 6.5, 0.13, 0.9, 1.5); this.ripple(p, GOLD, 1.5); this.pulse(p, 0xffc860, 80); this.shake = Math.max(this.shake, 0.32); }
    if (foe) { foe.flash(id === 'frost' ? 0x80c8e8 : 0xd8d0c0, id === 'swing' ? 0.5 : 0.8); this.spray(6, p.x - 0.3, p.y + mid, p.z + 0.3, WHITE, 1.8, 3, 0.07, 0.35); this.number(`${amount}`, id === 'bonk' || id === 'core' || flare ? 'big' : 'hit', p, mid + 0.7); }
  }
  private pulse(p: THREE.Vector3, c: number, k: number) { this.burst.position.set(p.x, p.y + 1.3, p.z + 1.2); this.burst.color.set(c); this.burst.intensity = k; }
  private struck(amount: number, heavy: boolean, blocked: boolean) {
    const h = this.heroAt;
    this.foeLunge = 1;
    if (blocked) { this.hero.flash(0x9fe8ff, 0.5); this.spray(heavy ? 30 : 12, h.x + 0.7, h.y + 1.1, h.z + 0.3, ICE, 2.6, heavy ? 5 : 3, 0.08, 0.45, 5); this.number(heavy ? 'Parried' : 'Blocked', 'block', h, 2.2); if (heavy) { this.shake = 0.3; this.ripple(h, ICE, 0.8); } return; }
    this.later(0.06, () => { this.hero.flash(0xff4030, heavy ? 0.7 : 0.45); this.play('hurt', 0.22); this.number(`-${amount}`, heavy ? 'ouch big' : 'ouch', h, 2.1); this.hurtFx = Math.max(this.hurtFx, heavy ? 0.8 : 0.08); if (heavy) this.shake = 0.45; });
  }
  private fell(gold: number) {
    if (!this.foe) return;
    const p = this.foeAt, big = this.foe.w > 3;
    this.corpses.push({ a: this.foe, t: 0 }); this.foe = null; this.burning = false;
    this.spray(big ? 120 : 22, p.x, p.y + 0.7, p.z + 0.2, GOLD, 1.5, big ? 7 : 3.6, 0.09, big ? 1.6 : 0.9, 6);
    if (big) { this.shake = 0.6; this.ripple(p, GOLD, 2); this.pulse(p, 0xffc860, 80); }
    this.later(0.2, () => this.number(`+${gold} gold`, 'gold', p, 1.1));
  }

  frame(dt: number) {
    const raw = dt; dt = Math.min(dt, 0.05); this.t += dt;
    const { t, hero, foe } = this;
    for (const k of this.timers.filter((k) => k.t <= t)) k.f();
    this.timers = this.timers.filter((k) => k.t > t);
    if (this.walking) this.x += SPEED * Math.min(raw, 0.25);

    // hero
    const at = this.heroAt, an = t < this.anim.until ? this.anim.name : this.walking ? 'walk' : 'idle';
    const fr = this.frames[an]; hero.skin(fr[Math.floor(t * (an === 'walk' ? 8 : 2.2)) % fr.length]);
    this.lunge = Math.max(0, this.lunge - dt * 5); hero.u.flash.value = Math.max(0, hero.u.flash.value - dt * 5);
    hero.mesh.position.set(at.x + Math.sin(this.lunge * Math.PI) * 0.55, at.y + (this.ringX !== null && Math.abs(at.x - this.ringX) < 4.3 ? 0.12 : 0.02), at.z);

    // foe: squash, sway, rear back, lunge
    this.foeLunge = Math.max(0, this.foeLunge - dt * 4);
    if (foe) {
      const p = this.foeAt, boss = foe.w > 3, age = t - foe.born, m = foe.mesh, w = this.windup;
      const drop = boss ? Math.max(0, 1 - age / 0.42) ** 2 * 7 : 0, pop = boss ? 1 : Math.min(1, age * 5) * (1 + 0.25 * Math.max(0, 1 - Math.abs(age - 0.2) * 8));
      const fly = foe.id === 'wisp' ? 0.35 + Math.sin(t * 2.6) * 0.14 : foe.id === 'moth' ? 0.35 + Math.sin(t * 2) * 0.16 : 0;
      const sq = Math.sin(t * (boss ? 2.2 : 4)) * 0.022 + w * 0.05 - (boss && age > 0.42 ? Math.max(0, 0.7 - age) * 0.5 : 0);
      const flap = foe.id === 'moth' ? 1 - 0.16 * (Math.sin(t * 7) + 1) : 1;
      m.position.set(p.x - Math.sin(this.foeLunge * Math.PI) * (boss ? 0.9 : 0.8) + w * 0.28 + (w ? Math.sin(t * 50) * 0.025 : 0), p.y + drop + fly, p.z);
      m.scale.set(pop * (1 - sq) * flap, pop * (1 + sq), 1);
      m.rotation.z = this.stunned ? Math.sin(t * 9) * 0.07 - 0.08 : -w * 0.1;
      foe.u.flash.value = Math.max(0, foe.u.flash.value - dt * 5.5);
      if (w && !this.stunned) { if (this.channel) foe.u.tint.value.setRGB(0.55, 0.2, 1); else foe.u.tint.value.setRGB(1, 0.16, 0.05); foe.u.flash.value = Math.max(foe.u.flash.value, 0.22 + 0.14 * Math.sin(t * 16)); }
      if (this.channel && w && Math.random() < dt * 40) { const q = Math.random() * 6.28; this.sparks.add(p.x + Math.cos(q) * 2, p.y + 1.5 + Math.sin(q) * 2, p.z + 0.3, -Math.cos(q) * 3, -Math.sin(q) * 3, 0, VIOLET, 3, 0.1, 0.6, 0); }
      if (this.burning && Math.random() < dt * 46) this.sparks.add(p.x + (Math.random() - 0.5) * foe.w * 0.7, p.y + Math.random() * foe.w * 0.5, p.z + 0.25, (Math.random() - 0.5) * 0.5, 1.4 + Math.random() * 1.6, 0, EMBER, 3, 0.13, 0.6, -1.5);
      if (!w && this.slowed && foe.u.flash.value < 0.2) { foe.u.tint.value.setRGB(0.25, 0.6, 1); foe.u.flash.value = 0.2; }
      if (this.stunned && Math.random() < dt * 14) this.sparks.add(p.x + (Math.random() - 0.5) * 1.2, p.y + Math.min(3, foe.w * 0.8), p.z + 0.2, 0, 0.7, 0, GOLD, 2.6, 0.1, 0.5, 0);
    }
    for (const c of this.corpses) { c.t += dt; c.a.u.gone.value = c.t * 1.7; c.a.u.flash.value = Math.max(0, 0.5 - c.t); if (c.t > 0.7) this.scene.remove(c.a.mesh); }
    this.corpses = this.corpses.filter((c) => c.t <= 0.7);
    if (this.walking && Math.random() < dt * 9) this.sparks.add(at.x - 0.2, at.y + 0.08, at.z + 0.1, -0.5, 0.7, 0, DUST, 0.8, 0.08, 0.5, 1);

    // one-shot effects
    const fx = this.fx; fx.slash += dt / 0.22; fx.ring += dt / 0.55; fx.spikes += dt / 0.9;
    this.slash.visible = fx.slash < 1; this.slash.material.opacity = 1 - fx.slash;
    this.ringFx.visible = fx.ring < 1; this.ringFx.material.opacity = 1 - fx.ring; this.ringFx.scale.setScalar(0.6 + (1 - (1 - fx.ring) ** 2) * 4.6 * (this.ringFx.userData.k ?? 1));
    this.spikes.visible = fx.spikes < 1;
    if (this.spikes.visible) {
      const M = new THREE.Matrix4(), f = this.foeAt;
      for (let i = 0; i < 9; i++) { const k = i / 8, up = Math.min(1, Math.max(0, fx.spikes * 5 - k * 1.4)) * Math.min(1, (1 - fx.spikes) * 5), x = at.x + 0.9 + (f.x + 0.5 - at.x - 0.9) * k; M.makeRotationZ(-0.25 + 0.5 * ((i * 7) % 5) / 5); M.scale(new THREE.Vector3(0.7 + k, Math.max(0.01, up * (0.5 + k * 0.9)), 0.7 + k)); M.setPosition(x, at.y - 0.1, at.z + 0.45 + ((i * 3) % 4) * 0.1); this.spikes.setMatrixAt(i, M); }
      this.spikes.instanceMatrix.needsUpdate = true;
    }
    this.sparks.update(dt);

    // camera
    const boss = foe && foe.w > 3 || (this.ringX !== null && !this.walking), narrow = Math.min(1.6, Math.max(1, 0.86 / this.cam.aspect));
    const want = at.x + (foe ? this.gap * 0.5 + (boss ? 0.35 : 0) : this.walking ? 0.7 : 0.4), e = 1 - Math.exp(-dt * 3);
    this.camX += (want - this.camX) * (t < 0.1 ? 1 : e); this.zoom += ((boss ? 1.4 : 1) * narrow - this.zoom) * (t < 0.1 ? 1 : e);
    this.shake = Math.max(0, this.shake - dt * 1.4); this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6);
    const sh = calm ? 0 : this.shake * 0.22, cz = roadZ(this.camX) * 0.7, dist = 13.2 * this.zoom;
    const look = new THREE.Vector3(this.camX + Math.sin(t * 61) * sh, 1.25 + (boss ? 0.35 : 0) + Math.sin(t * 47) * sh, cz - 0.4);
    this.cam.position.set(look.x, look.y + dist * 0.36, look.z + dist * 0.93); this.cam.lookAt(look);

    const fog = this.scene.fog as THREE.Fog; fog.near = dist + 7; fog.far = dist + 46;

    // time of day
    this.phase = (this.phase + dt / DAY_S) % 1;
    const i = Math.max(0, SKY.findIndex((k) => k.at > this.phase) - 1), a = SKY[i], b = SKY[i + 1], k = (this.phase - a.at) / (b.at - a.at), mix = (p: number, q: number) => p + (q - p) * k;
    this.night = mix(a.night, b.night);
    this.sun.color.lerpColors(a.sun, b.sun, k); this.sun.intensity = mix(a.si, b.si);
    this.amb.color.lerpColors(a.amb, b.amb, k); this.amb.groundColor.lerpColors(a.gnd, b.gnd, k); this.amb.intensity = mix(a.ai, b.ai);
    const el = mix(a.el, b.el), sx = Math.round(this.camX * 4) / 4;
    this.sun.target.position.set(sx + 1, 0, -3); this.sun.position.set(sx + 1 - Math.cos(el) * 24, Math.sin(el) * 32, -3 + Math.cos(el) * 15);
    const su = this.sky.material.uniforms; su.top.value.lerpColors(a.top, b.top, k); su.low.value.lerpColors(a.low, b.low, k); su.night.value = this.night; su.t.value = t; this.sky.position.copy(this.cam.position);
    (this.scene.fog as THREE.Fog).color.copy(su.low.value).lerp(su.top.value, 0.25);
    this.world.update(this.camX, t, this.night, this.sun.color);
    this.lamp.position.set(at.x - 0.7, at.y + 2.1, at.z + 0.9); this.lamp.intensity = (0.2 + this.night * 3.2) * (0.95 + Math.sin(t * 11) * 0.05);
    hero.mesh.material.emissiveIntensity = 0.1 + this.night * 0.75; if (foe) foe.mesh.material.emissiveIntensity = 0.2 + this.night * 0.75;
    const near = [...this.world.lamps].sort((p, q) => Math.abs(p.x - this.camX) - Math.abs(q.x - this.camX));
    this.posts.forEach((l, n) => { l.position.copy(near[n]); l.intensity = this.night * 13; });
    this.burst.intensity *= Math.exp(-dt * 7);

    // motes by day, fireflies by night
    const seed = this.motes.userData.seed as Float32Array, mp = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let n = 0; n < mp.count; n++) { const s0 = seed[n * 3], s1 = seed[n * 3 + 1], s2 = seed[n * 3 + 2]; mp.setXYZ(n, this.camX - 9 + ((((s0 * 18 + t * (0.15 + s1 * 0.2) - this.camX) % 18) + 18) % 18), 0.3 + s1 * 3.4 + Math.sin(t * 0.7 + s0 * 20) * 0.35, -6 + s2 * 11 + Math.sin(t * 0.5 + s1 * 20) * 0.5); }
    mp.needsUpdate = true;
    const mm = this.motes.material as THREE.PointsMaterial; mm.color.setRGB(1, 0.85, 0.5).lerp(new THREE.Color(1.5, 2.2, 0.5), this.night); mm.opacity = 0.4 + this.night * 0.55 * (0.7 + 0.3 * Math.sin(t * 2.4));
    this.shafts.position.set(this.camX, 0, 0);
    this.shafts.children.forEach((m, n) => { const u = ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; u.k.value = (1 - this.night) * (0.055 + 0.03 * Math.sin(t * 0.4 + n * 2)); u.c.value = this.sun.color; });

    this.gl.info.reset();
    this.post.render(this.scene, this.cam, this.cam.position.distanceTo(new THREE.Vector3(this.camX, 1, at.z)), this.night, this.hurtFx);

    // Hold the frame rate by giving up resolution first; pixel art forgives it.
    if (raw < 0.2) this.ms += (raw * 1000 - this.ms) * 0.04;
    if (t > 3 && this.ms > 23 && this.scaleK > 0.5 && ++this.slow > 50) { this.scaleK = Math.max(0.5, this.scaleK * 0.82); this.slow = 0; this.ms = 16; this.resize(); }
  }

  /** For screenshots and tests. */
  setPhase(p: number) { this.phase = p; }
  get stats() { return { ms: this.ms, scale: this.scaleK, tris: this.gl.info.render.triangles, calls: this.gl.info.render.calls }; }
}
