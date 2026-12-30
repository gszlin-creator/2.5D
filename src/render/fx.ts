import * as THREE from 'three';
import { Glints } from './glints';

/* Effects are drawn the way he is: in hard-edged pixels the size of his own, a few tones to a colour, at the pace of
   hand-made animation. Dust and smoke take the light of the place. Only the heart of a fire is ever white.
   Motes: anything small that flies, billows or burns. Trails: sparks strung along a curve, never a drawn line. Seals: marks of light on the ground.
   Nothing bright is ever drawn as strokes lying on the floor: from this low camera they squash into rows of level dashes. */

type P = THREE.Vector3;
const HOT = new THREE.Color(1, 0.5, 0.14), SMOKE = new THREE.Color(0.075, 0.06, 0.07);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const POOL_FRAG = /* glsl */ `
varying vec2 v;uniform vec3 col;uniform float k,hot,now;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  // light welling up through the floor: brightest in the middle, ragged at the rim, and it only ever adds
  vec2 q=v-.5;float wide=mix(.45,1.,smoothstep(0.,.16,k))*(.6+.8*n2(q*6.+vec2(now*.5,-now*.3))),g=smoothstep(wide,0.,length(q)*2.);
  gl_FragColor=vec4(col*col*hot*.16*g*g*(1.-smoothstep(.3,1.,k))*(1.+2.*smoothstep(.14,0.,k)),0.);
}`;

const MOTES = 520;
/** 0 ember, 1 dust or smoke, 2 flame, 3 a blade's path, 4 the flash of an impact, 5 a splinter or drop, 6 dust from under something flat. */
const MOTE_VERT = /* glsl */ `
attribute vec3 at,vel,tint;attribute vec4 t,o;uniform float now;
varying vec2 q;varying vec3 c;varying float age,seed,sz;flat varying int kind;
void main(){
  float run=now-t.x;age=run/t.y;if(age<0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  kind=int(t.w+.5);seed=o.x;c=tint;float drag=kind==1||kind==2?(1.-exp(-run*3.4))/3.4:run;
  vec3 p=at+vel*drag;p.y+=(kind==1||kind==2?o.y*run*run*.5:-o.y*run*run*.5);
  sz=t.z*(kind==1?1.+o.w*(1.-exp(-run*5.)):1.);
  vec4 m=viewMatrix*vec4(p,1.);vec2 e=position.xy;float a=o.z;
  if(kind==5||kind==0||kind==7){vec3 d=mat3(viewMatrix)*(vel-vec3(0.,o.y*run,0.));a=atan(d.y,d.x);e.x*=kind>=5?1.:clamp(length(d.xy)*.45,1.,3.);}
  if(kind==2)e.y*=1.35;
  q=position.xy;float s=sin(a),k=cos(a);m.xy+=vec2(e.x*k-e.y*s,e.x*s+e.y*k)*sz;
  m.xyz*=1.-min(.5,sz*.5)/-m.z;gl_Position=projectionMatrix*m;
}`;
const MOTE_FRAG = /* glsl */ `
varying vec2 q;varying vec3 c;varying float age,seed,sz;flat varying int kind;uniform vec3 lit;uniform float now;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  // everything snaps to his pixels
  float px=(kind==2||kind==3?.04:.03)/sz;vec2 p=(floor(q/px)+.5)*px;float r=length(p),beat=floor(now*14.)/14.;
  if(kind==0){float k=1.-age;gl_FragColor=vec4(mix(c*vec3(.7,.25,.2),c,step(.45,k))*(.4+1.5*k*k),1.);return;}
  if(kind==1){
    // billows: lumps that part company as it thins
    vec2 w=p*1.7+seed*37.;float lump=n(w+vec2(0.,-age*.9))*.62+n(w*2.3+age)*.38,body=1.-r+(lump-.5)*1.05,thin=.12+age*.55+age*age*.25;if(body<thin+(h(floor(q/px)+seed)-.5)*.3*age)discard;
    float up=dot(p,vec2(-.45,.75))+(lump-.45)*1.5;up-=.7*step(body,thin+.13)*step(p.y,.25);float t=floor(clamp(up*.6+.42,0.,.99)*5.)/4.;gl_FragColor=vec4(c*lit*mix(vec3(.16,.15,.22),vec3(1.15,1.08,.95),t),1.);return;}
  if(kind==2){
    // a tongue of fire: broad and bright at the root, drawn up thin, its tip torn off into bits
    // max: snapping can put the top row a hair past 1, and a power of less than nothing paints that whole row on a real graphics chip
    float y=p.y*.5+.5,t2=beat*2.6+seed*31.;float sway=(n(vec2(y*2.2-t2,seed*50.))-.5)*.95*y;float wide=.62*pow(max(0.,1.-y),.62)*smoothstep(-.12,.2,y)*(1.-age*age*.7)*clamp(.3/sz,.42,1.)+.02;
    float x=abs(p.x-sway)/wide,tear=n(vec2(p.x*5.5+seed*9.,y*4.5-t2*1.9));float f=1.-x*.8-y*.42+(tear-.5)*(.5+y*1.1)-age*age*.75;if(f<.06||y<.02)discard;
    vec3 k=f>.7?vec3(2.3,1.45,.42):f>.5?vec3(1.9,.72,.09):f>.3?vec3(1.35,.3,.035):f>.15?vec3(.72,.09,.02):vec3(.28,.025,.03);k*=mix(1.,.5,y*y);
    gl_FragColor=vec4(mix(k,(k.r*c+k.b)*.9,step(.5,seed-1.)),1.);return;}
  if(kind==3){
    // the blade has gone through already; this is what it left in the air
    float a=atan(p.y,p.x),u=(a+2.2)/4.4;if(u<0.||u>1.)discard;float head=min(1.,age*3.4),tail=max(0.,age*1.7-.7);float along=(u-tail)/max(.01,head-tail);if(along<0.||along>1.)discard;
    float thick=.34*sin(along*3.1416*.5+.0)*sin(u*3.1416)*(1.-age*.55),in_=.93-r;if(in_<0.||in_>thick)discard;if(n(p*vec2(9.,9.)+seed*9.)<age*1.1-.45)discard;
    float k=in_/max(.01,thick);gl_FragColor=vec4(k<.22?vec3(2.5,2.7,3.)*(1.-age*.6):k<.5?c*1.5:c*.45,1.);return;}
  if(kind==4){
    float a=atan(p.y,p.x)+seed*6.,s=pow(abs(cos(a*2.5+sin(a*2.)*.6)),9.),l=mix(.2,.95,s*(.55+.45*h(vec2(floor(a*1.6),seed*9.))));float e=min(1.,age*5.+.45),hole=max(0.,age*1.5-.4);if(r>l*e||r<l*hole)discard;
    gl_FragColor=vec4(r<l*e*.55&&age<.5?vec3(2.1,2.,1.7):c*mix(1.7,.6,age),1.);return;}
  if(kind==7){
    float half_=(.5-p.x*.5)*.27*(1.-.3*p.x),w=abs(p.y);if(w>half_)discard;gl_FragColor=vec4(c*(p.x>.55?1.7:p.y<-half_*.35?.38:p.x<-.55?.6:1.1),1.);return;}
  float w=abs(p.y)*2.6+abs(p.x);if(w>1.)discard;gl_FragColor=vec4(c*(p.y>0.?1.5:.65)*mix(vec3(1.),lit,step(.5,seed)),1.);
}`;

export class Fx {
  readonly group = new THREE.Group();
  /** Read by the stage each frame. zoom: rush lines. dim: how far the world steps back. */
  zoom = 0; dim = 0;
  /** Fire keeps low and to the edges of what burns, so that the thing itself can still be seen. */
  low = false;
  private want = 0; private hold = 0;
  private now = { value: 0 };
  private seals: { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; from: number; life: number }[] = [];
  private motes: { geo: THREE.InstancedBufferGeometry; n: number; at: Record<'at' | 'vel' | 'tint' | 't' | 'o', THREE.InstancedBufferAttribute>; dirty: boolean };
  /** The light dust hangs in, set by the stage as the lamps change. */
  readonly lit = { value: new THREE.Color(1, 1, 1) };
  private queue: { t: number; f: () => void }[] = [];
  readonly glints = new Glints(this.now);

  constructor() {
    const sq = new THREE.InstancedBufferGeometry(); sq.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sq.setIndex([0, 1, 2, 0, 2, 3]); sq.instanceCount = MOTES;
    const mm = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(MOTES * k), k).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.motes = { geo: sq, n: 0, at: { at: mm(3), vel: mm(3), tint: mm(3), t: mm(4), o: mm(4) }, dirty: false }; for (let i = 0; i < MOTES; i++) this.motes.at.t.setXYZW(i, -99, 1, 0, 0); for (const [k, x] of Object.entries(this.motes.at)) sq.setAttribute(k, x);
    // solid pixels, written to depth, so the shallow focus treats them as things and not as haze
    const many = new THREE.Mesh(sq, new THREE.ShaderMaterial({ uniforms: { now: this.now, lit: this.lit }, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG })); many.frustumCulled = false; this.group.add(many, this.glints.points);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { now: this.now, col: { value: new THREE.Color() }, k: { value: 0 }, hot: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: POOL_FRAG }));
      m.visible = false; m.renderOrder = 1; this.group.add(m); this.seals.push({ m, from: 0, life: 1 });
    }
  }

  after(t: number, f: () => void) { this.queue.push({ t: this.now.value + t, f }); }
  /** Light running from a to b, bent towards c: sparks that catch one after another and hang for a moment. */
  trail(a: P, b: P, col: THREE.Color, o: { c?: P; time?: number; wait?: number; fat?: boolean } = {}) {
    const c = o.c ?? a.clone().add(b).multiplyScalar(0.5), time = o.time ?? 0.35, n = Math.max(4, Math.round(a.distanceTo(b) * 9)), at = new THREE.Vector3(), way = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const u = (i + Math.random() * 0.8) / n, k = 1 - u, loose = 0.07 * Math.sin(u * 3.1416); at.set(0, 0, 0).addScaledVector(a, k * k).addScaledVector(c, 2 * u * k).addScaledVector(b, u * u); way.copy(c).sub(a).multiplyScalar(k).addScaledVector(b, u).addScaledVector(c, -u).normalize();
      at.x += (Math.random() - 0.5) * loose; at.y += (Math.random() - 0.5) * loose; at.z += (Math.random() - 0.5) * loose;
      this.glints.add(at, way.x * 0.9, way.y * 0.9, way.z * 0.9, col, { life: time * (0.3 + Math.random() * 0.35), wait: (o.wait ?? 0) + u * time * 0.7, boost: 3 + u * 3, swirl: 0.05, drag: 2, size: o.fat && i % 3 === 0 ? 2 : 1 });
    }
  }
  /** One tooth, point first. */
  fang(p: P, y: number, size: number, life: number, c: THREE.Color) { this.mote(7, p, 0, y, 0, size, life, c); }
  seal(kind: 'toll' | 'ward' | 'crack', at: P, size: number, col: THREE.Color, life: number, hot = 1.6) {
    // a mark for protection or mending is a circle of small lights that catch one after another and lift off the floor
    if (kind === 'ward') { this.halo(at, size * 0.5, col, life); return; }
    // a blow that breaks the ground throws grit and sparks out of it
    if (kind === 'crack') { this.ring(at, col, Math.round(10 + size * 9), size * 1.7, 0.42); this.smoulder(at, size * 0.45, Math.round(size * 9), 0.9, col); if (size < 4.2) return; life = 1; }
    // his finisher, a new level, a boss walking in: light wells up out of the floor and stands round the edge in a crown
    else this.crown(at, size * 0.5, col, life);
    const s = this.seals.reduce((p, q) => (q.from + q.life < p.from + p.life ? q : p)), u = s.m.material.uniforms;
    s.m.position.copy(at); s.m.position.y += 0.13; s.m.scale.setScalar(size); s.from = this.now.value; s.life = life; u.col.value.copy(col); u.hot.value = hot;
  }
  /** Light drawn in from all round towards a point. */
  gather(to: P, col: THREE.Color, time: number, n = 12, r = 2.6) {
    for (let i = 0; i < n; i++) {
      const q = Math.random() * 6.28, up = Math.random() * 1.9 - 0.3, a = v(to.x + Math.cos(q) * r, to.y + up, to.z + Math.sin(q) * r), side = v(to.x + Math.cos(q + 1.1) * r * 0.7, to.y + up + 0.6, to.z + Math.sin(q + 1.1) * r * 0.7);
      this.trail(a, to, col, { c: side, time: time * (0.6 + Math.random() * 0.35), wait: Math.random() * time * 0.4 });
    }
  }
  private mote(kind: number, p: P, x: number, y: number, z: number, size: number, life: number, c: THREE.Color, boost = 1, o: { seed?: number; g?: number; turn?: number; grow?: number; wait?: number } = {}) {
    const m = this.motes, i = m.n = (m.n + 1) % MOTES, a = m.at; a.at.setXYZ(i, p.x, p.y, p.z); a.vel.setXYZ(i, x, y, z); a.tint.setXYZ(i, c.r * boost, c.g * boost, c.b * boost); a.t.setXYZW(i, this.now.value + (o.wait ?? 0), life, size, kind); a.o.setXYZW(i, o.seed ?? Math.random(), o.g ?? 0, o.turn ?? 0, o.grow ?? 0); m.dirty = true;
  }
  /** One billow. It slows, swells and comes apart. */
  puff(p: P, x: number, y: number, z: number, size: number, life: number, c: THREE.Color, wait = 0, rise = 0.25) { this.mote(1, p, x, y, z, size, life, c, 1, { grow: 0.7 + Math.random() * 0.5, g: rise, wait }); }
  /** How much of the floor comes up, by the size of what is standing on it. Dust must never hide a small foe. */
  grit = 1;
  /** Dust knocked out from under something: a ring that rolls away along the ground, and a little that goes up. */
  dust(p: P, n: number, speed: number, size: number, c: THREE.Color, life = 0.8) {
    n = Math.ceil(n * 0.6); size *= 0.62 * this.grit; speed *= 0.6 + 0.4 * this.grit; life *= 0.62;
    for (let i = 0; i < n; i++) { const q = (i / n) * 6.283 + Math.random() * 0.5, k = speed * (0.6 + Math.random() * 0.6), up = i % 4 === 0, o = 0.3 + size * 1.5, a = v(p.x + Math.cos(q) * o, p.y + size * 0.4, p.z + Math.sin(q) * o); this.puff(a, Math.cos(q) * k * (up ? 0.35 : 1), up ? k * 0.55 : 0.15, Math.sin(q) * k * (up ? 0.35 : 1), size * (0.7 + Math.random() * 0.7), life * (0.7 + Math.random() * 0.6), c, Math.random() * 0.05); }
  }
  flame(p: P, size: number, life: number, wait = 0, rise = 0.6, c?: THREE.Color) { this.mote(2, p, (Math.random() - 0.5) * 0.3, rise, 0, size, life, c ?? HOT, 1, { seed: c ? 1.5 + Math.random() * 0.5 : Math.random() * 0.99, g: 0.4, wait }); }
  /** A flame being blown somewhere. */
  lick(p: P, x: number, y: number, z: number, size: number, life: number, wait = 0) { this.mote(2, p, x, y, z, size, life, HOT, 1, { seed: Math.random() * 0.99, g: 0.2, wait }); }
  /** Fire that has got hold of something: tall in the middle and low at the edges, with embers going up out of it in a slow turn. */
  blaze(p: P, r: number, n: number, time: number, size = 0.42) {
    for (let i = 0; i < n; i++) {
      const q = Math.random() * 6.283, d = Math.sqrt(this.low ? 0.55 + 0.45 * Math.random() : Math.random()) * r, w = Math.random() * time, s = size * (1.75 - (d / r) * 1.25) * (0.7 + Math.random() * 0.55) * (this.low ? 0.75 : 1), a = v(p.x + Math.cos(q) * d, p.y + s * 0.95, p.z + Math.sin(q) * d);
      this.flame(a, s, 0.38 + Math.random() * 0.3, w, 0.35); if (i % 14 === 0) { a.y += s * 1.6; this.puff(a, 0, 1.1, 0, Math.min(0.13, s * 0.3), 0.9 + Math.random() * 0.5, SMOKE, w + 0.25, 0.7); }
    }
    this.embers(p, r, Math.round(n * 1.5), time + 0.35);
  }
  /** Embers let go from a patch of ground: they climb, wander, cool and go out one at a time. */
  embers(p: P, r: number, n: number, time: number, c = HOT, rise = 1.5) {
    if (this.low && c === HOT) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, a = v(p.x + Math.cos(q) * d, p.y + 0.1 + Math.random() * 0.5, p.z + Math.sin(q) * d); this.glints.add(a, Math.cos(q) * 0.35, rise * (0.5 + Math.random()), Math.sin(q) * 0.35, c, { life: 0.9 + Math.random() * 1.5, swirl: 0.1 + Math.random() * 0.16, drag: 0.5, boost: 4 + Math.random() * 4, wait: Math.random() * time }); }
  }
  /** What is left on the stones afterwards, winking out. */
  smoulder(p: P, r: number, n: number, life: number, c = HOT) {
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, d = Math.pow(Math.random(), 0.7) * r; this.glints.add(v(p.x + Math.cos(q) * d, p.y + 0.13, p.z + Math.sin(q) * d), 0, 0, 0, c, { life: life * (0.35 + Math.random() * 0.65), boost: 3.5, wait: Math.random() * 0.15 }); }
  }
  halo(p: P, r: number, c: THREE.Color, life: number) {
    const n = Math.round(26 + r * 18), turn = Math.random() * 6.28;
    for (let i = 0; i < n; i++) {
      const k = i / n, q = turn + k * 6.283, a = v(p.x + Math.cos(q) * r, p.y + 0.12 + Math.random() * 0.32, p.z + Math.sin(q) * r), w = k * 0.22; this.glints.add(a, 0, 0.12 + Math.random() * 0.2, 0, c, { life: life * (0.75 + Math.random() * 0.25), boost: 4, wait: w, size: i % 4 ? 1 : 2 });
      if (i % 2) this.glints.add(a, 0, 0.7 + Math.random() * 1.5, 0, c, { life: 0.5 + Math.random() * 0.7, boost: 5, wait: w + Math.random() * 0.25, swirl: 0.05, tail: 2 });
      if (i % 9 === 0) this.glints.glint(a, 4, c, 0.3, 5, w);
    }
  }
  /** A standing crown of sparks: loose columns round an edge, taller here and shorter there, climbing for as long as it lasts. */
  private crown(p: P, r: number, c: THREE.Color, life: number) {
    const n = Math.round(12 + r * 5), turn = Math.random() * 6.28;
    for (let i = 0; i < n; i++) {
      const k = i / n, q = turn + (k + (Math.random() - 0.5) / n) * 6.283, d = r * (0.92 + Math.random() * 0.12), x = p.x + Math.cos(q) * d, z = p.z + Math.sin(q) * d, tall = 0.6 + Math.random() * 1.3, m = Math.round(5 + life * 5);
      for (let j = 0; j < m; j++) this.glints.add(v(x + (Math.random() - 0.5) * 0.1, p.y + 0.1 + Math.random() * 0.35 * tall, z + (Math.random() - 0.5) * 0.1), 0, tall * (0.5 + Math.random() * 0.9), 0, c, { life: 0.5 + Math.random() * 0.6, wait: k * 0.3 + Math.random() * Math.max(0.1, life - 0.7), boost: 5, swirl: 0.04, drag: 0.8, size: j % 5 ? 1 : 2, tail: j % 2 });
      if (i % 4 === 0) this.glints.glint(v(x, p.y + 0.3, z), 5, c, 0.35, 5, k * 0.3);
    }
  }
  /** Sparks off a hit, more of them on the way it was going. */
  spit(p: P, x: number, z: number, n: number, speed: number, c: THREE.Color, o: { life?: number; g?: number; up?: number } = {}) {
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, k = speed * (0.3 + Math.random() * 0.9), on = Math.random() * speed * 0.7; this.glints.add(p, Math.cos(q) * k + x * on, (o.up ?? 0.9) * k * (Math.random() * 1.3 - 0.15), Math.sin(q) * k + z * on, c, { life: (o.life ?? 0.55) * (0.6 + Math.random() * 0.8), g: o.g ?? 8, boost: 6, tail: 2 }); }
  }
  /** Sparks thrown out flat, a hand above the ground, in a ring. */
  ring(p: P, c: THREE.Color, n: number, speed: number, life = 0.5) {
    for (let i = 0; i < n; i++) { const q = (i / n) * 6.283 + Math.random() * 0.1, k = speed * (0.9 + Math.random() * 0.2); this.glints.add(v(p.x, p.y + 0.12 + Math.random() * 0.15, p.z), Math.cos(q) * k, 0.1 + Math.random() * 0.9, Math.sin(q) * k, c, { life: life * (0.75 + Math.random() * 0.5), drag: 3.2, boost: 6, tail: 2 }); }
  }
  /** The path of an edge through the air. */
  slash(p: P, size: number, turn: number, c: THREE.Color, life = 0.2) { this.mote(3, p, 0, 0, 0, size, life, c, 1, { turn }); }
  /** The instant of an impact: a glint, and two lesser ones beside it a moment later. */
  star(p: P, size: number, c: THREE.Color, life = 0.16) {
    const arms = Math.max(3, Math.min(18, Math.round(size * 13))); this.glints.glint(p, arms, c, life * 1.7, 6);
    if (size > 0.45) for (let i = 0; i < 2; i++) this.glints.glint(v(p.x + (Math.random() - 0.5) * size, p.y + (Math.random() - 0.4) * size, p.z + (Math.random() - 0.5) * size), Math.ceil(arms * 0.4), c, life * 1.4, 5, 0.05 + i * 0.05);
  }
  /** Bits of whatever it was. lit: whether they shine by themselves. */
  shards(p: P, n: number, speed: number, size: number, c: THREE.Color, o: { up?: number; g?: number; glow?: boolean; boost?: number; life?: number; dir?: THREE.Vector2 } = {}) {
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, k = speed * (0.4 + Math.random() * 0.8); if (o.glow) { this.glints.add(p, Math.cos(q) * k + (o.dir?.x ?? 0), (o.up ?? 0.7) * k * (0.3 + Math.random()), Math.sin(q) * k + (o.dir?.y ?? 0), c, { life: (o.life ?? 0.7) * (0.6 + Math.random() * 0.7), g: o.g ?? 10, boost: 3.6 * (o.boost ?? 1), tail: 1 }); continue; } this.mote(5, p, Math.cos(q) * k + (o.dir?.x ?? 0), (o.up ?? 0.7) * k * (0.3 + Math.random()), Math.sin(q) * k + (o.dir?.y ?? 0), size * (0.6 + Math.random() * 0.8), (o.life ?? 0.7) * (0.6 + Math.random() * 0.7), c, o.boost ?? 1, { g: o.g ?? 10, seed: o.glow ? 0.2 : 0.8 }); }
  }
  ember(p: P, x: number, y: number, z: number, c: THREE.Color, boost: number, life: number, g = -0.5, size = 0.022) { this.glints.add(p, x, y, z, c, { life, g, boost: boost * 3, swirl: g < 1 ? 0.12 : 0.02, tail: g > 3 ? 2 : 0, size: size > 0.024 ? 2 : undefined }); }
  /** A blow landing: one hard flash, and sparks that fall. */
  burst(p: P, col: THREE.Color, n: number, r: number, _w = 0.06, time = 0.35) {
    this.star(p, Math.min(1.5, 0.22 + r * 0.34), col, 0.12 + time * 0.14);
    for (let i = 0; i < n; i++) { const q = (i / n) * 6.283 + Math.random() * 0.5, k = r * (1.4 + Math.random() * 1.8); this.ember(p, Math.cos(q) * k, (Math.random() * 1.3 - 0.2) * k * 0.8, Math.sin(q) * k, col, 1.5, time * (0.7 + Math.random() * 0.9), 7, 0.02 + Math.random() * 0.012); }
  }
  /** A coil of light climbing round a point. */
  coil(p: P, col: THREE.Color, r: number, h: number, time: number, arms = 4) {
    for (let a = 0; a < arms; a++) for (let i = 0; i < 4; i++) {
      const q = (a / arms) * 6.28 + i * 1.3, at = (k: number, m = 1) => v(p.x + Math.cos(k) * r * m, 0, p.z + Math.sin(k) * r * m), A = at(q), B = at(q + 1.3), C = at(q + 0.65, 1.3);
      A.y = p.y + (i / 4) * h; B.y = p.y + ((i + 1) / 4) * h; C.y = (A.y + B.y) / 2;
      this.trail(A, B, col, { c: C, time: time * 0.4, wait: (i * time) / 5 });
    }
  }
  punch(zoom: number, dim = 0, hold = 0) { this.zoom = Math.max(this.zoom, zoom); if (dim) { this.want = dim; this.hold = hold; } }

  update(dt: number) {
    const t = this.now.value += dt;
    for (const k of this.queue.filter((k) => k.t <= t)) k.f();
    this.queue = this.queue.filter((k) => k.t > t);
    if (this.motes.dirty) { for (const x of Object.values(this.motes.at)) x.needsUpdate = true; this.motes.dirty = false; }
    for (const s of this.seals) { const k = (t - s.from) / s.life; s.m.visible = k >= 0 && k < 1 && s.from > 0; if (!s.m.visible) continue; s.m.material.uniforms.k.value = k; }
    this.zoom = Math.max(0, this.zoom - dt * 3.2);
    if ((this.hold -= dt) < 0) this.want = 0;
    this.glints.update(); this.dim += (this.want - this.dim) * (1 - Math.exp(-dt * (this.want ? 9 : 4)));
  }
}
