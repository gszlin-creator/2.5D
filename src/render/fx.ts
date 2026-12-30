import * as THREE from 'three';
import { Paint, type RGB } from './paint';
import { tex } from './textures';

/* Every skill is staged in four beats: light gathers, the ground is marked, the blow lands, embers linger.
   It is all built from two parts: streaks (light travelling along a curve) and seals (marks on the ground). */

type P = THREE.Vector3;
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
  float r=abs(e),core=1.-smoothstep(.12,.42,r),halo=pow(1.-r,2.2);
  float a=(halo*.75+core)*mix(.15,1.,s)*fade;
  gl_FragColor=vec4(mix(col,vec3(max(col.r,max(col.g,col.b)))*1.1,core*.38)*a*1.9,1.);
}`;

const SEAL_FRAG = /* glsl */ `
varying vec2 v;uniform sampler2D map;uniform vec3 col;uniform float k,hot;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
void main(){
  vec2 q=v-.5;float m=texture2D(map,v).a;if(m<.3)discard;
  float sweep=fract(atan(q.y,q.x)/6.2832+.25);
  if(sweep>k*5.)discard;
  float edge=step(k*5.-.06,sweep),out_=smoothstep(.62,1.,k),n=h(floor(v*80.));
  if(n<out_)discard;
  gl_FragColor=vec4(col*(hot+edge*3.)*(1.+step(n,out_+.12)*step(.01,out_)*1.5),1.);
}`;

/** Ring designs: a toll seal with scales, and a ward with ticks and strokes that look like writing. */
function sealTex(kind: 'toll' | 'ward' | 'crack') {
  const n = 96, s = new Paint(n, n), w: RGB = [255, 255, 255], c = n / 2;
  const dot = (x: number, y: number) => s.set(Math.floor(x), Math.floor(y), w);
  const ring = (r: number) => { for (let i = 0; i < 640; i++) dot(c + Math.cos(i / 101.8) * r, c + Math.sin(i / 101.8) * r); };
  const line = (x0: number, y0: number, x1: number, y1: number) => { const m = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2; for (let i = 0; i <= m; i++) dot(x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m); };
  if (kind === 'crack') {
    for (let i = 0; i < 9; i++) { let q = i * 0.698, x = c, y = c; for (let k = 0; k < 6; k++) { const l = 4 + ((i * 7 + k * 3) % 5), nx = x + Math.cos(q) * l, ny = y + Math.sin(q) * l; line(x, y, nx, ny); if (k < 3) line(x + 1, y, nx + 1, ny); x = nx; y = ny; q += (((i * 5 + k * 11) % 7) - 3) * 0.17; } }
    return tex(s.canvas());
  }
  for (const r of [46, 45, 37, 25]) ring(r);
  for (let i = 0; i < 28; i++) { const q = i * 0.2244, g = (i * 11) % 5; for (let k = 0; k < 6; k++) if ((g + k) % 3) { const r = 39 + k; dot(c + Math.cos(q) * r, c + Math.sin(q) * r); dot(c + Math.cos(q + 0.045 * (g - 2)) * r, c + Math.sin(q + 0.045 * (g - 2)) * r); } }
  for (let i = 0; i < 8; i++) { const q = i * 0.7854; line(c + Math.cos(q) * 26, c + Math.sin(q) * 26, c + Math.cos(q) * 36, c + Math.sin(q) * 36); }
  if (kind === 'toll') {
    line(c, 32, c, 62); line(c + 1, 32, c + 1, 62); line(33, 38, 63, 36); line(c - 7, 63, c + 7, 63);
    for (const [x, y] of [[33, 38], [63, 36]]) { line(x, y, x - 5, y + 11); line(x, y, x + 5, y + 11); for (let k = 0; k < 3; k++) line(x - 6 + k, y + 12 + k, x + 6 - k, y + 12 + k); }
  } else for (let i = 0; i < 7; i++) { const q = i * 0.8976, p = q + 2.693; line(c + Math.cos(q) * 25, c + Math.sin(q) * 25, c + Math.cos(p) * 25, c + Math.sin(p) * 25); }
  return tex(s.canvas());
}

export class Fx {
  readonly group = new THREE.Group();
  /** Read by the stage each frame. zoom: rush lines. dim: how far the world steps back. */
  zoom = 0; dim = 0;
  private want = 0; private hold = 0;
  private now = { value: 0 }; private n = 0; private geo = new THREE.InstancedBufferGeometry();
  private at: Record<'a' | 'b' | 'c' | 'tint' | 't' | 'mode', THREE.InstancedBufferAttribute>;
  private seals: { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; from: number; life: number; spin: number }[] = [];
  private art = { toll: sealTex('toll'), ward: sealTex('ward'), crack: sealTex('crack') };
  private queue: { t: number; f: () => void }[] = [];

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
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { map: { value: null }, col: { value: new THREE.Color() }, k: { value: 0 }, hot: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SEAL_FRAG }));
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
    const s = this.seals.reduce((p, q) => (q.from + q.life < p.from + p.life ? q : p));
    s.m.position.copy(at); s.m.position.y += 0.13; s.m.scale.setScalar(size); s.m.rotation.y = kind === 'toll' ? 0.35 : Math.random() * 6; s.from = this.now.value; s.life = life; s.spin = kind === 'crack' ? 0 : spin;
    const u = s.m.material.uniforms; u.map.value = this.art[kind]; u.col.value.copy(col); u.hot.value = hot;
  }
  /** Light drawn in from all round towards a point. */
  gather(to: P, col: THREE.Color, time: number, n = 12, r = 2.6) {
    for (let i = 0; i < n; i++) {
      const q = Math.random() * 6.28, up = Math.random() * 1.9 - 0.3, a = v(to.x + Math.cos(q) * r, to.y + up, to.z + Math.sin(q) * r), side = v(to.x + Math.cos(q + 1.1) * r * 0.7, to.y + up + 0.6, to.z + Math.sin(q + 1.1) * r * 0.7);
      this.streak(a, to, col, { c: side, time: time * (0.5 + Math.random() * 0.35), len: 0.35, w: 0.035 + Math.random() * 0.03, wait: Math.random() * time * 0.45 });
    }
  }
  burst(p: P, col: THREE.Color, n: number, r: number, w = 0.06, time = 0.35) {
    for (let i = 0; i < n; i++) { const q = (i / n) * 6.28 + Math.random() * 0.4, up = Math.random() * 1.5 - 0.35, d = v(Math.cos(q), up, Math.sin(q)).normalize(), l = r * (0.5 + Math.random() * 0.7); this.streak(p.clone().addScaledVector(d, 0.25), p.clone().addScaledVector(d, l), col, { time: time * (0.6 + Math.random() * 0.7), len: 0.55, w: w * (0.6 + Math.random() * 0.8) }); }
  }
  /** Things falling out of the sky at a slant, with one big one to finish. */
  hail(p: P, col: THREE.Color, n: number, time: number, big = true) {
    for (let i = 0; i < n; i++) {
      const q = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 1.9, b = v(p.x + Math.cos(q) * d, p.y, p.z + Math.sin(q) * d), wait = (i / n) * time;
      this.streak(v(b.x + 2.2, b.y + 7.5, b.z - 0.8), b, col, { time: 0.34, len: 0.5, w: 0.07 + Math.random() * 0.07, wait });
      this.after(wait + 0.2, () => this.burst(b, col, 3, 0.7, 0.035, 0.25));
    }
    if (big) this.streak(v(p.x + 2.6, p.y + 9, p.z - 1), p, col, { time: 0.45, len: 0.8, w: 0.3, wait: time });
  }
  bolt(a: P, b: P, col: THREE.Color, w = 0.1, time = 0.22) {
    let from = a.clone(); const n = 7;
    for (let i = 1; i <= n; i++) { const to = a.clone().lerp(b, i / n); if (i < n) to.add(v(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar(0.7)); this.streak(from, to, col, { time, w, bolt: true }); if (i % 3 === 1 && i < n) this.streak(to, to.clone().add(v(Math.random() - 0.5, -0.7, Math.random() - 0.5).multiplyScalar(1.4)), col, { time: time * 0.7, w: w * 0.45, bolt: true }); from = to; }
  }
  /** A coil of light climbing round a point. */
  coil(p: P, col: THREE.Color, r: number, h: number, time: number, arms = 4) {
    for (let a = 0; a < arms; a++) for (let i = 0; i < 4; i++) {
      const q = (a / arms) * 6.28 + i * 1.3, at = (k: number, m = 1) => v(p.x + Math.cos(k) * r * m, 0, p.z + Math.sin(k) * r * m), A = at(q), B = at(q + 1.3), C = at(q + 0.65, 1.3);
      A.y = p.y + (i / 4) * h; B.y = p.y + ((i + 1) / 4) * h; C.y = (A.y + B.y) / 2;
      this.streak(A, B, col, { c: C, time: time * 0.4, len: 0.7, w: 0.07, wait: (i * time) / 5 });
    }
  }
  punch(zoom: number, dim = 0, hold = 0) { this.zoom = Math.max(this.zoom, zoom); if (dim) { this.want = dim; this.hold = hold; } }

  update(dt: number) {
    const t = this.now.value += dt;
    for (const k of this.queue.filter((k) => k.t <= t)) k.f();
    this.queue = this.queue.filter((k) => k.t > t);
    for (const s of this.seals) { const k = (t - s.from) / s.life; s.m.visible = k >= 0 && k < 1 && s.from > 0; if (!s.m.visible) continue; s.m.material.uniforms.k.value = k; s.m.rotation.y += s.spin * dt; }
    this.zoom = Math.max(0, this.zoom - dt * 3.2);
    if ((this.hold -= dt) < 0) this.want = 0;
    this.dim += (this.want - this.dim) * (1 - Math.exp(-dt * (this.want ? 9 : 4)));
  }
}
