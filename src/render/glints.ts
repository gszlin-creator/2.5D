import * as THREE from 'three';

/* Sparks: the bright part of every skill. Each is a whole number of game pixels, square, snapped to the screen's grid,
   and brighter than white can show, so the glow around it is made by the lens and never painted. They are solid and write
   depth, so the shallow focus and the haze treat them as things. They move entirely on the graphics chip. */

const MAX = 1600;
const VERT = /* glsl */ `
attribute vec3 vel,tint;attribute vec4 t,o;attribute vec2 e;uniform float now,cell;uniform vec2 res;
varying vec3 c;flat varying float arms;varying float age;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;arms=0.;c=vec3(0.);
  float run=now-t.x;age=run/t.y;if(age<0.||age>=1.)return;
  float go=o.w>0.?(1.-exp(-run*o.w))/o.w:run,w=o.x*40.;
  vec3 p=position+vel*go;p.y-=.5*o.y*run*run;
  // heat never rises straight
  p+=o.z*min(run,1.4)*vec3(sin(run*3.1+w)+.5*sin(run*7.3+w*2.),.35*sin(run*4.7+w),cos(run*2.7+w));
  vec4 m=viewMatrix*vec4(p,1.);m.xyz*=1.-.12/-m.z;vec4 g=projectionMatrix*m;
  float beat=floor(now*16.)/16.,k=1.-age,tw=.72+.28*sin(beat*31.+w*5.);if(age>.55)tw*=step(.2,fract(sin(beat*91.7+w)*437.5));
  // white hot, then its own colour, then a deeper one, then out
  c=pow(max(tint,vec3(.001)),vec3(1.35+age*1.5))*mix(.22,e.x,k*k)*tw+vec3(1.,.95,.85)*max(tint.r,max(tint.g,tint.b))*smoothstep(.86,1.,k)*e.x*.25;
  if(max(c.r,max(c.g,c.b))<.3)return;
  float n=t.z;if(t.w>.5){arms=max(1.,floor(n*(age<.25?.45+age*2.2:1.33*(1.-age))+.5));n=arms*2.+1.;}else if(age>.5)n=max(1.,n-1.);
  float size=n*cell;vec2 s=(g.xy/g.w*.5+.5)*res;s=floor(s/cell-(n-1.)*.5)*cell+size*.5;
  gl_Position=vec4((s/res*2.-1.)*g.w,g.z,g.w);gl_PointSize=size;
}`;
const FRAG = /* glsl */ `
varying vec3 c;flat varying float arms;varying float age;
void main(){
  if(arms<.5){gl_FragColor=vec4(c,1.);return;}
  // a glint: a bright heart, two upright rays and two short ones. Seen flat, a long level ray is only a line across the picture
  vec2 q=abs(floor(gl_PointCoord*(arms*2.+1.))-arms);float far=max(q.x,q.y),near=min(q.x,q.y),heart=floor(arms*.22+.5);
  if(near>.5&&q.x+q.y>heart+.5)discard;float f=1.-far/(arms+1.);if(q.x>q.y){f=1.-q.x/(arms*.4+1.);if(f<=0.)discard;}gl_FragColor=vec4(c*(q.x+q.y<=heart+.5?1.5:f*f*1.1+.08),1.);
}`;

export interface Spark { boost?: number; life?: number; g?: number; swirl?: number; drag?: number; size?: number; wait?: number; tail?: number }
type Names = 'position' | 'vel' | 'tint' | 't' | 'o' | 'e';

export class Glints {
  readonly points: THREE.Points;
  /** cell: how many real pixels make one game pixel. */
  readonly u: { now: { value: number }; cell: { value: number }; res: { value: THREE.Vector2 } };
  private at: Record<Names, THREE.BufferAttribute>; private n = 0; private dirty = false;
  constructor(now: { value: number }) {
    this.u = { now, cell: { value: 2 }, res: { value: new THREE.Vector2(400, 800) } };
    const mk = (k: number) => new THREE.BufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute, geo = new THREE.BufferGeometry();
    this.at = { position: mk(3), vel: mk(3), tint: mk(3), t: mk(4), o: mk(4), e: mk(2) }; for (let i = 0; i < MAX; i++) this.at.t.setXYZW(i, -99, 1, 1, 0);
    for (const [k, a] of Object.entries(this.at)) geo.setAttribute(k, a);
    this.points = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG })); this.points.frustumCulled = false;
  }
  private put(p: THREE.Vector3, x: number, y: number, z: number, c: THREE.Color, start: number, life: number, size: number, kind: number, seed: number, g: number, swirl: number, drag: number, boost: number) {
    const i = this.n = (this.n + 1) % MAX, a = this.at; a.position.setXYZ(i, p.x, p.y, p.z); a.vel.setXYZ(i, x, y, z); a.tint.setXYZ(i, c.r, c.g, c.b); a.t.setXYZW(i, start, life, size, kind); a.o.setXYZW(i, seed, g, swirl, drag); a.e.setXY(i, boost, 0); this.dirty = true;
  }
  /** One spark. tail: how many cooler ones follow in its path, for anything fast. */
  add(p: THREE.Vector3, x: number, y: number, z: number, c: THREE.Color, o: Spark = {}) {
    const seed = Math.random(), start = this.u.now.value + (o.wait ?? 0), boost = o.boost ?? 5, life = o.life ?? 0.7, size = o.size ?? (Math.random() < 0.12 ? 3 : Math.random() < 0.45 ? 2 : 1);
    for (let i = 0; i <= (o.tail ?? 0); i++) this.put(p, x, y, z, c, start + i * 0.014, life * (1 - i * 0.05), i ? 1 : size, 0, seed, o.g ?? 0, o.swirl ?? 0, o.drag ?? 0, boost * Math.pow(0.6, i));
  }
  /** A point of light that opens into four rays and closes. arms: their length in game pixels. */
  glint(p: THREE.Vector3, arms: number, c: THREE.Color, life = 0.25, boost = 6, wait = 0) { this.put(p, 0, 0, 0, c, this.u.now.value + wait, life, arms, 1, Math.random(), 0, 0, 0, boost); }
  update() { if (this.dirty) { for (const a of Object.values(this.at)) a.needsUpdate = true; this.dirty = false; } }
}
