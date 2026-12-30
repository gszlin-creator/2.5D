import * as THREE from 'three';
import { tex } from './textures';
import { Glints } from './glints';

/* Effects are drawn the way he is: in hard-edged pixels the size of his own, a few tones to a colour, at the pace of
   hand-made animation. Dust and smoke take the light of the place. Only the heart of a fire is ever white.
   Motes: anything small that flies, billows or burns. Streaks: thin light along a curve. Seals: marks on the ground. */

type P = THREE.Vector3;
const HOT = new THREE.Color(1, 0.5, 0.14), SMOKE = new THREE.Color(0.075, 0.06, 0.07);
const MAX = 420, SEG = 10;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const STREAK_VERT = /* glsl */ `
attribute vec3 a,b,c,tint;attribute vec4 t;attribute float mode;
uniform float now;varying float s,e,fade;varying vec3 col;
vec3 at(float u){float k=1.-u;return a*k*k+c*2.*u*k+b*u*u;}
void main(){
  float age=(now-t.x)/t.y;s=position.x;e=position.y;col=tint;fade=1.;
  float len=t.z,head,u;
  if(mode>.5){u=s*min(1.,age*6.);fade=(1.-age)*(.75+.25*sin(now*70.+a.x*9.));}
  else{float run=age*(1.+len);head=min(run,1.);float tail=clamp(run-len,0.,1.);u=mix(tail,head,s);}
  if(age<0.||age>1.){gl_Position=vec4(2.,2.,2.,0.);return;}
  vec3 p=at(u),q=at(u+.02),dir=normalize(q-p+vec3(1e-5));
  vec3 side=normalize(cross(dir,cameraPosition-p));
  float w=t.w*(mode>.5?(.7+.3*sin(s*40.+now*50.)):s*.92+.08);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+side*e*w,1.);
}`;
const STREAK_FRAG = /* glsl */ `
varying float s,e,fade;varying vec3 col;
void main(){
  float r=abs(e),cut=floor(s*22.)/22.;if(r>.34+.3*cut||fade<.05)discard;float core=step(r,.2)*step(.55,cut);
  gl_FragColor=vec4(mix(col*(.35+.9*cut),vec3(max(col.r,max(col.g,col.b)))*1.5,core*.5)*fade,1.);
}`;

const SEAL_FRAG = /* glsl */ `
varying vec2 v;uniform sampler2D map;uniform vec3 col;uniform float k,hot,scar;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
void main(){
  vec2 q=v-.5;vec4 m=texture2D(map,v);if(m.a<.2)discard;m.r/=m.a;float n=h(floor(v*96.));
  if(scar>.5){
    // a crack opens outwards, glows down inside, and is dark long before it closes
    if(length(q)*2.>k*14.+.12)discard;if(smoothstep(.72,1.,k)>n)discard;float deep=m.r,heat=clamp(hot*(1.-k*2.6)-length(q)*1.4,0.,1.);
    gl_FragColor=vec4(mix(vec3(.006,.004,.006),col*1.8,floor(deep*heat*4.)/4.),1.);return;
  }
  float sweep=fract(atan(q.y,q.x)/6.2832+.25);if(sweep>k*5.)discard;
  float edge=step(k*5.-.05,sweep);if(n<smoothstep(.6,1.,k))discard;
  gl_FragColor=vec4(col*(hot*(.35+.65*m.r)+edge*2.),1.);
}`;

/** Marks, drawn finely: a toll seal with its scales, a ward of ticks and strokes, and ground that has given way. */
function sealTex(kind: 'toll' | 'ward' | 'crack') {
  const n = kind === 'crack' ? 192 : 256, c = n / 2, el = document.createElement('canvas'); el.width = el.height = n; const g = el.getContext('2d')!, im = g.createImageData(n, n);
  const dot = (x: number, y: number, k = 255) => { const i = (Math.floor(y) * n + Math.floor(x)) * 4; if (x < 0 || y < 0 || x >= n || y >= n) return; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.max(im.data[i], k); im.data[i + 3] = 255; };
  const fat = (x: number, y: number, k = 255) => { for (const a of [0, 1]) for (const b of [0, 1]) dot(x + a, y + b, k); };
  const line = (x0: number, y0: number, x1: number, y1: number, k = 255) => { const m = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6); for (let i = 0; i <= m; i++) (kind === 'crack' ? dot : fat)(x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m, k); };
  const ring = (r: number, k = 255, gap = 0) => { const m = Math.ceil(r * 9); for (let i = 0; i < m; i++) if (!gap || (i / m) * 48 % 1 > gap) fat(c + Math.cos((i / m) * 6.2832) * r, c + Math.sin((i / m) * 6.2832) * r, k); }, at = (q: number, r: number): [number, number] => [c + Math.cos(q) * r, c + Math.sin(q) * r];
  const f = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
  if (kind === 'crack') {
    // forks, wide at the middle and running out to nothing
    const run = (x: number, y: number, q: number, w: number, left: number, id: number) => { for (let i = 0; i < left; i++) { const l = 3 + f(id, i) * 7, nx = x + Math.cos(q) * l, ny = y + Math.sin(q) * l, k = w * (1 - i / left); for (let a = -k; a <= k; a += 0.5) line(x - Math.sin(q) * a, y + Math.cos(q) * a, nx - Math.sin(q) * a * 0.9, ny + Math.cos(q) * a * 0.9, 255 * (1 - Math.abs(a) / (k + 0.6))); x = nx; y = ny; q += (f(id, i + 20) - 0.5) * 1.1; if (f(id, i + 40) > 0.72 && left > 5) run(x, y, q + (f(id, i + 60) > 0.5 ? 0.8 : -0.8), k * 0.6, Math.floor((left - i) * 0.6), id * 7 + i); } };
    for (let i = 0; i < 9; i++) run(c + Math.cos(i * 0.7) * 3, c + Math.sin(i * 0.7) * 3, i * 0.7 + f(i, 3) * 0.5, 2.6 + f(i, 5) * 1.4, 9 + Math.floor(f(i, 4) * 7), i + 1);
  } else {
    ring(124, 150); ring(120); ring(97, 190); ring(94, 90); ring(66); ring(62, 90, 0.4);
    // a line of the small print
    for (let i = 0; i < 56; i++) { const q = i * 0.1122, id = Math.floor(f(i, 1) * 6); if (i % 9 === 8) continue; for (let k = 0; k < 3; k++) { const a = q + (f(i, k + 2) - 0.5) * 0.06, b = q + (f(i, k + 8) - 0.5) * 0.06, r0 = 101 + f(id, k) * 14, r1 = 101 + f(id, k + 4) * 14; line(...at(a, r0), ...at(b, r1), 170); } }
    for (let i = 0; i < 48; i++) line(...at(i * 0.1309, 69), ...at(i * 0.1309, i % 4 ? 73 : 91), i % 4 ? 120 : 200);
    if (kind === 'toll') {
      for (const w of [-1, 0, 1]) line(c + w, c - 46, c + w, c + 38); line(c - 14, c + 39, c + 14, c + 39); line(c - 9, c + 36, c + 9, c + 36); line(c - 42, c - 28, c + 42, c - 34); line(c - 42, c - 27, c + 42, c - 33); ring(5);
      for (const [x, y] of [[c - 42, c - 28], [c + 42, c - 34]]) { line(x, y, x - 15, y + 34, 170); line(x, y, x + 15, y + 34, 170); for (let i = 0; i <= 9; i++) line(x - 17 + (i * i) / 9, y + 35 + i, x + 17 - (i * i) / 9, y + 35 + i, i ? 130 : 255); }
    } else { for (const [m, o, k] of [[7, 3, 255], [7, 2, 110]]) for (let i = 0; i < m; i++) line(...at((i / m) * 6.2832, 62), ...at(((i + o) / m) * 6.2832, 62), k); ring(19, 200); for (let i = 0; i < 12; i++) line(...at(i * 0.5236, 8), ...at(i * 0.5236, 16), 160); }
  }
  g.putImageData(im, 0, 0); const t = tex(el); if (kind !== 'crack') { t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; } return t;
}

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
  if(kind==5||kind==0){vec3 d=mat3(viewMatrix)*(vel-vec3(0.,o.y*run,0.));a=atan(d.y,d.x);e.x*=kind==5?1.:clamp(length(d.xy)*.45,1.,3.);}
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
    float y=p.y*.5+.5,t2=beat*2.6+seed*31.;float sway=(n(vec2(y*2.2-t2,seed*50.))-.5)*.95*y;float wide=.62*pow(1.-y,.62)*smoothstep(-.12,.2,y)*(1.-age*age*.7)*clamp(.3/sz,.42,1.)+.02;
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
  float w=abs(p.y)*2.6+abs(p.x);if(w>1.)discard;gl_FragColor=vec4(c*(p.y>0.?1.5:.65)*mix(vec3(1.),lit,step(.5,seed)),1.);
}`;

export class Fx {
  readonly group = new THREE.Group();
  /** Read by the stage each frame. zoom: rush lines. dim: how far the world steps back. */
  zoom = 0; dim = 0;
  private want = 0; private hold = 0;
  private now = { value: 0 }; private n = 0; private geo = new THREE.InstancedBufferGeometry();
  private at: Record<'a' | 'b' | 'c' | 'tint' | 't' | 'mode', THREE.InstancedBufferAttribute>;
  private seals: { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; from: number; life: number; spin: number }[] = [];
  private art = { toll: sealTex('toll'), ward: sealTex('ward'), crack: sealTex('crack') };
  private motes: { geo: THREE.InstancedBufferGeometry; n: number; at: Record<'at' | 'vel' | 'tint' | 't' | 'o', THREE.InstancedBufferAttribute>; dirty: boolean };
  /** The light dust hangs in, set by the stage as the lamps change. */
  readonly lit = { value: new THREE.Color(1, 1, 1) };
  private queue: { t: number; f: () => void }[] = [];
  readonly glints = new Glints(this.now);

  constructor() {
    const p: number[] = [], idx: number[] = [];
    for (let i = 0; i <= SEG; i++) p.push(i / SEG, -1, 0, i / SEG, 1, 0);
    for (let i = 0; i < SEG; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.geo.setIndex(idx);
    const mk = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.at = { a: mk(3), b: mk(3), c: mk(3), tint: mk(3), t: mk(4), mode: mk(1) };
    for (let i = 0; i < MAX; i++) this.at.t.setXYZW(i, -99, 1, 0, 0);
    for (const [k, x] of Object.entries(this.at)) this.geo.setAttribute(k, x);
    this.geo.instanceCount = MAX;
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const;
    const mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...add, uniforms: { now: this.now }, vertexShader: STREAK_VERT, fragmentShader: STREAK_FRAG }));
    mesh.frustumCulled = false; this.group.add(mesh);
    const sq = new THREE.InstancedBufferGeometry(); sq.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sq.setIndex([0, 1, 2, 0, 2, 3]); sq.instanceCount = MOTES;
    const mm = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(MOTES * k), k).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.motes = { geo: sq, n: 0, at: { at: mm(3), vel: mm(3), tint: mm(3), t: mm(4), o: mm(4) }, dirty: false }; for (let i = 0; i < MOTES; i++) this.motes.at.t.setXYZW(i, -99, 1, 0, 0); for (const [k, x] of Object.entries(this.motes.at)) sq.setAttribute(k, x);
    // solid pixels, written to depth, so the shallow focus treats them as things and not as haze
    const many = new THREE.Mesh(sq, new THREE.ShaderMaterial({ uniforms: { now: this.now, lit: this.lit }, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG })); many.frustumCulled = false; this.group.add(many, this.glints.points);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { map: { value: null }, col: { value: new THREE.Color() }, k: { value: 0 }, hot: { value: 1 }, scar: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SEAL_FRAG }));
      m.visible = false; m.renderOrder = 1; this.group.add(m); this.seals.push({ m, from: 0, life: 1, spin: 0 });
    }
  }

  after(t: number, f: () => void) { this.queue.push({ t: this.now.value + t, f }); }
  /** Light running from a to b, bent towards c. len is how much of the path the tail covers. */
  streak(a: P, b: P, col: THREE.Color, o: { c?: P; time?: number; len?: number; w?: number; wait?: number; bolt?: boolean } = {}) {
    const i = this.n = (this.n + 1) % MAX, c = o.c ?? a.clone().add(b).multiplyScalar(0.5), g = this.at;
    g.a.setXYZ(i, a.x, a.y, a.z); g.b.setXYZ(i, b.x, b.y, b.z); g.c.setXYZ(i, c.x, c.y, c.z); g.tint.setXYZ(i, col.r, col.g, col.b);
    g.t.setXYZW(i, this.now.value + (o.wait ?? 0), o.time ?? 0.35, o.len ?? 0.4, o.w ?? 0.06); g.mode.setX(i, o.bolt ? 1 : 0);
    for (const x of Object.values(g)) x.needsUpdate = true;
  }
  seal(kind: 'toll' | 'ward' | 'crack', at: P, size: number, col: THREE.Color, life: number, hot = 1.6, spin = 0.25) {
    // a mark for protection or mending is a circle of small lights that catch one after another and lift off the floor
    if (kind === 'ward') { this.halo(at, size * 0.5, col, life); return; }
    // only something enormous breaks the ground; anything less throws grit and sparks out of it
    if (kind === 'crack' && size < 4.2) { this.ring(at, col, Math.round(10 + size * 9), size * 1.7, 0.42); this.smoulder(at, size * 0.45, Math.round(size * 9), 0.9, col); return; }
    const s = this.seals.reduce((p, q) => (q.from + q.life < p.from + p.life ? q : p));
    s.m.position.copy(at); s.m.position.y += kind === 'crack' ? 0.1 : 0.13; s.m.scale.setScalar(size); s.m.rotation.y = kind === 'toll' ? 0.35 : Math.random() * 6; s.from = this.now.value; s.life = life; s.spin = kind === 'crack' ? 0 : spin;
    const u = s.m.material.uniforms; u.map.value = this.art[kind]; u.col.value.copy(col); u.hot.value = hot; u.scar.value = kind === 'crack' ? 1 : 0;
  }
  /** Light drawn in from all round towards a point. */
  gather(to: P, col: THREE.Color, time: number, n = 12, r = 2.6) {
    for (let i = 0; i < n; i++) {
      const q = Math.random() * 6.28, up = Math.random() * 1.9 - 0.3, a = v(to.x + Math.cos(q) * r, to.y + up, to.z + Math.sin(q) * r), side = v(to.x + Math.cos(q + 1.1) * r * 0.7, to.y + up + 0.6, to.z + Math.sin(q + 1.1) * r * 0.7);
      this.streak(a, to, col, { c: side, time: time * (0.5 + Math.random() * 0.35), len: 0.35, w: 0.018 + Math.random() * 0.014, wait: Math.random() * time * 0.45 });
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
      const q = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, w = Math.random() * time, s = size * (1.75 - (d / r) * 1.25) * (0.7 + Math.random() * 0.55), a = v(p.x + Math.cos(q) * d, p.y + s * 0.95, p.z + Math.sin(q) * d);
      this.flame(a, s, 0.38 + Math.random() * 0.3, w, 0.35); if (i % 14 === 0) { a.y += s * 1.6; this.puff(a, 0, 1.1, 0, Math.min(0.13, s * 0.3), 0.9 + Math.random() * 0.5, SMOKE, w + 0.25, 0.7); }
    }
    this.embers(p, r, Math.round(n * 1.5), time + 0.35);
  }
  /** Embers let go from a patch of ground: they climb, wander, cool and go out one at a time. */
  embers(p: P, r: number, n: number, time: number, c = HOT, rise = 1.5) {
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, a = v(p.x + Math.cos(q) * d, p.y + 0.1 + Math.random() * 0.5, p.z + Math.sin(q) * d); this.glints.add(a, Math.cos(q) * 0.35, rise * (0.5 + Math.random()), Math.sin(q) * 0.35, c, { life: 0.9 + Math.random() * 1.5, swirl: 0.1 + Math.random() * 0.16, drag: 0.5, boost: 4 + Math.random() * 4, wait: Math.random() * time }); }
  }
  /** What is left on the stones afterwards, winking out. */
  smoulder(p: P, r: number, n: number, life: number, c = HOT) {
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, d = Math.pow(Math.random(), 0.7) * r; this.glints.add(v(p.x + Math.cos(q) * d, p.y + 0.13, p.z + Math.sin(q) * d), 0, 0, 0, c, { life: life * (0.35 + Math.random() * 0.65), boost: 3.5, wait: Math.random() * 0.15 }); }
  }
  halo(p: P, r: number, c: THREE.Color, life: number) {
    const n = Math.round(26 + r * 18), turn = Math.random() * 6.28;
    for (let i = 0; i < n; i++) {
      const k = i / n, q = turn + k * 6.283, a = v(p.x + Math.cos(q) * r, p.y + 0.15, p.z + Math.sin(q) * r), w = k * 0.22; this.glints.add(a, 0, 0, 0, c, { life: life * (0.75 + Math.random() * 0.25), boost: 4, wait: w, size: i % 4 ? 1 : 2 });
      if (i % 2) this.glints.add(a, 0, 0.7 + Math.random() * 1.5, 0, c, { life: 0.5 + Math.random() * 0.7, boost: 5, wait: w + Math.random() * 0.25, swirl: 0.05, tail: 2 });
      if (i % 9 === 0) this.glints.glint(a, 4, c, 0.3, 5, w);
    }
  }
  /** Sparks off a hit, more of them on the way it was going. */
  spit(p: P, x: number, z: number, n: number, speed: number, c: THREE.Color, o: { life?: number; g?: number; up?: number } = {}) {
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, k = speed * (0.3 + Math.random() * 0.9), on = Math.random() * speed * 0.7; this.glints.add(p, Math.cos(q) * k + x * on, (o.up ?? 0.9) * k * (Math.random() * 1.3 - 0.15), Math.sin(q) * k + z * on, c, { life: (o.life ?? 0.55) * (0.6 + Math.random() * 0.8), g: o.g ?? 8, boost: 6, tail: 2 }); }
  }
  /** Sparks thrown out flat, a hand above the ground, in a ring. */
  ring(p: P, c: THREE.Color, n: number, speed: number, life = 0.5) {
    for (let i = 0; i < n; i++) { const q = (i / n) * 6.283 + Math.random() * 0.1, k = speed * (0.9 + Math.random() * 0.2); this.glints.add(v(p.x, p.y + 0.16, p.z), Math.cos(q) * k, 0.1, Math.sin(q) * k, c, { life: life * (0.75 + Math.random() * 0.5), drag: 3.2, boost: 6, tail: 2 }); }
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
      this.streak(A, B, col, { c: C, time: time * 0.4, len: 0.7, w: 0.03, wait: (i * time) / 5 });
    }
  }
  punch(zoom: number, dim = 0, hold = 0) { this.zoom = Math.max(this.zoom, zoom); if (dim) { this.want = dim; this.hold = hold; } }

  update(dt: number) {
    const t = this.now.value += dt;
    for (const k of this.queue.filter((k) => k.t <= t)) k.f();
    this.queue = this.queue.filter((k) => k.t > t);
    if (this.motes.dirty) { for (const x of Object.values(this.motes.at)) x.needsUpdate = true; this.motes.dirty = false; }
    for (const s of this.seals) { const k = (t - s.from) / s.life; s.m.visible = k >= 0 && k < 1 && s.from > 0; if (!s.m.visible) continue; s.m.material.uniforms.k.value = k; s.m.rotation.y += s.spin * dt; }
    this.zoom = Math.max(0, this.zoom - dt * 3.2);
    if ((this.hold -= dt) < 0) this.want = 0;
    this.glints.update(); this.dim += (this.want - this.dim) * (1 - Math.exp(-dt * (this.want ? 9 : 4)));
  }
}
