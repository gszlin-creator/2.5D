import * as THREE from 'three';
import { type Ink, ink } from './ink';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Clay, type Work } from './clay';
import type { Looks } from './goblin-gear';
import { creasing, hide } from './hide';
import { type Ready, under } from './ready';

/* Characters are small 3D puppets, drawn each step into a tiny pixel canvas and shown as a flat
   sprite. That gives hand-drawn-looking pixels from every side, and any pose, without frame sheets. */

type V = [number, number, number];
/** kind: 0 skin, 1 fur or feather, 2 stone, 3 cloth, 4 metal, 5 lit from inside,
    and for foes, whose surfaces are in hide.ts, 6 carapace, 7 wet hide, 8 old bone, 9 worn timber, 10 hair or feathers with their own normals.
    moss: 0..1 cover on upward faces. */
export interface Mat { c: V; kind: number; moss: number; /** How it is worked when it goes into clay, if not in the usual way for its kind. */ work?: Work }
export const mat = (hex: string, kind = 0, moss = 0): Mat => {
  const c = new THREE.Color(`#${hex}`);
  return { c: [c.r, c.g, c.b], kind, moss };
};

const UP = new THREE.Vector3(0, 1, 0);

/** One plain cylinder for each number of sides. Bars are made by the hundred, and every one of them is this, stretched. */
const rounds = new Map<number, { at: ArrayLike<number>; out: ArrayLike<number> }>();
function round(sides: number) { let r = rounds.get(sides); if (!r) { const g = new THREE.CylinderGeometry(1, 1, 1, sides, 1).toNonIndexed(); rounds.set(sides, r = { at: g.attributes.position.array, out: g.attributes.normal.array.map((v) => (Math.abs(v) < 1e-9 ? 0 : v)) }); } return r; }
/** A joint. Shapes added to it are baked into one mesh by Rig.bake. */
export class Joint extends THREE.Object3D {
  parts: THREE.BufferGeometry[] = [];
  constructor(at: V = [0, 0, 0]) { super(); this.position.set(...at); this.home = this.position.clone(); }
  home: THREE.Vector3;

  joint(at: V, turn: V = [0, 0, 0]) { const j = new Joint(at); j.rotation.set(...turn); j.rest = turn; this.add(j); return j; }
  rest: V = [0, 0, 0];
  /** Set the pose as an offset from rest. */
  bend(x = 0, y = 0, z = 0) { this.rotation.set(this.rest[0] + x, this.rest[1] + y, this.rest[2] + z); return this; }
  shift(x = 0, y = 0, z = 0) { this.position.set(this.home.x + x, this.home.y + y, this.home.z + z); return this; }

  /** A shape that brings its own 'color' keeps it. */
  put(g: THREE.BufferGeometry, m: Mat) {
    const at = g.index?.array, was = g.attributes.position.count, n = at?.length ?? was, kind = new Float32Array(n * 2); g.deleteAttribute('uv');
    for (let i = 0; i < n * 2; i += 2) { kind[i] = m.kind; kind[i + 1] = m.moss; }
    // every triangle gets corners of its own. A hoard has hundreds of coins in it, so this is done by hand
    if (at) { for (const k in g.attributes) { const from = g.attributes[k].array, w = g.attributes[k].itemSize, to = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let a = 0; a < w; a++) to[i * w + a] = from[at[i] * w + a]; g.setAttribute(k, new THREE.BufferAttribute(to, w)); } g.setIndex(null); }
    if (!g.attributes.color) { const col = new Float32Array(n * 3), [r, h, b] = m.c; for (let i = 0; i < n * 3; i += 3) { col[i] = r; col[i + 1] = h; col[i + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    g.setAttribute('kind', new THREE.BufferAttribute(kind, 2)); this.parts.push(g);
    return this;
  }
  ball(at: V, r: V | number, m: Mat, turn: V = [0, 0, 0]) {
    const [a, b, c] = typeof r === 'number' ? [r, r, r] : r, clay = m.kind === 5 ? null : Clay.on(this), lo = Math.min(a, b, c);
    if (clay && lo > clay.cell * 1.5) { clay.lump(this, clay.as(m), at, [a, b, c], { turn, k: Math.min(0.14, lo * 0.5) }); return this; }
    const g = new THREE.SphereGeometry(1, 14, 10);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(a, b, c)));
    return this.put(g, m);
  }
  /** Tapered bar between two points. flat squeezes it sideways into a blade, ear or feather. */
  bar(a: V, b: V, r0: number, r1: number, m: Mat, flat = 1, sides = 7) {
    const clay = m.kind === 9 || m.kind === 2 ? Clay.on(this) : null; if (clay && flat === 1 && Math.min(r0, r1) > clay.cell * 1.7) { clay.run(this, clay.as(m), [[...a, r0], [...b, r1]], { k: 0.04, firm: true }); return this; }
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), { at, out } = round(sides), pos = new Float32Array(at.length), nor = new Float32Array(at.length), top = Math.max(r1, 0.001), lean = (r0 - top) / l; A.add(B).multiplyScalar(0.5);
    for (let i = 0; i < at.length; i += 3) {
      const r = at[i + 1] > 0 ? top : r0; B.set(at[i] * r, at[i + 1] * l, at[i + 2] * r * flat).applyQuaternion(q).add(A); pos[i] = B.x; pos[i + 1] = B.y; pos[i + 2] = B.z;
      if (out[i + 1]) d.set(0, out[i + 1], 0); else { d.set(out[i], lean, out[i + 2]).normalize(); d.z /= flat; d.normalize(); } d.applyQuaternion(q); nor[i] = d.x; nor[i + 1] = d.y; nor[i + 2] = d.z;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return this.put(g, m);
  }
  /** Bars through a list of points, with round joints. */
  limb(pts: V[], r: number[], m: Mat, flat = 1) {
    const clay = m.kind === 5 ? null : Clay.on(this), top = Math.max(...r); if (clay && flat === 1 && top > clay.cell * 1.1) { clay.run(this, clay.as(m), pts.map((p, i) => [...p, Math.max(r[i], clay.cell * 0.4)]), { k: Math.min(0.12, top * 0.6) }); return this; }
    pts.forEach((p, i) => { if (i) this.bar(pts[i - 1], p, r[i - 1], r[i], m, flat); if (r[i] > 0.02 && flat === 1) this.ball(p, r[i], m); });
    return this;
  }
  box(at: V, size: V, m: Mat, turn: V = [0, 0, 0]) {
    const clay = m.kind === 5 || m.kind === 0 ? null : Clay.on(this);
    if (clay && Math.min(...size) > clay.cell * 2.6) { const e = new THREE.Euler(...turn), i = size.indexOf(Math.max(...size)), h = new THREE.Vector3().setComponent(i, size[i] / 2).applyEuler(e), c = new THREE.Vector3(...at), s = i === 1 ? [size[0], size[2]] : i === 0 ? [size[2], size[1]] : [size[0], size[1]]; clay.beam(this, clay.as(m), c.clone().sub(h).toArray() as V, c.add(h).toArray() as V, s[0] / 2, s[1] / 2, { roll: turn[i], seed: at[0] * 7 + at[1] * 3 + size[0], k: 0.05 }); return this; }
    const g = new THREE.BoxGeometry(...size);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
    return this.put(g, m);
  }
  /** A flat outline in the x-y plane given some thickness: wings, blades, ears. */
  plate(outline: [number, number][], thick: number, m: Mat, at: V = [0, 0, 0], turn: V = [0, 0, 0]) {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
    return this.put(g, m);
  }
}

const skin = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec3 color;attribute vec2 kind;varying vec3 c,p,n,wn;varying vec2 k;
    void main(){c=color;k=kind;p=position;n=normalMatrix*normal;wn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: /* glsl */ `
    varying vec3 c,p,n,wn;varying vec2 k;
    float h(vec3 q){q=fract(q*.3183+vec3(.71,.113,.419));q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
    float bayer(vec2 f){vec2 q=mod(floor(f),4.);float a=mod(q.x+q.y*2.,4.);return (mod(q.x*2.+q.y*3.,4.)*4.+a)/16.-.47;}
    void main(){
      vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
      if(k.x>4.5){gl_FragColor=vec4(c*(1.+.5*smoothstep(.4,1.,N.z)),.75);return;}
      vec3 base=c;float grain=h(floor(p*28.)),coarse=h(floor(p*11.+3.)),amp=.16;
      if(k.x>.5&&k.x<1.5){grain=h(floor(p*vec3(38.,14.,18.)));amp=.42;}
      if(k.x>1.5&&k.x<2.5){amp=.24;base*=.86+.28*coarse;}
      if(k.x>2.5&&k.x<3.5){amp=.14;base*=.9+.2*step(.5,fract(p.y*13.));}
      if(k.x<.5)base=mix(base,base*vec3(.74,.8,.62),step(.78,coarse));
      float up=normalize(wn).y;
      if(k.y>0.&&up+(coarse-.5)*.7+(grain-.5)*.3>1.05-k.y){base=mix(vec3(.10,.20,.03),vec3(.36,.52,.07),grain);amp=.3;}
      float d=dot(N,normalize(vec3(-.5,.72,.52)))*.5+.5;
      d=d*.86+(grain-.5)*amp+bayer(gl_FragCoord.xy)*.1+up*.06;
      if(k.x>3.5)d=d*1.25-.12+.35*step(.93,dot(N,normalize(vec3(-.35,.5,.8))));
      float t=clamp(floor(d*7.)/6.,0.,1.);
      vec3 col=t<.5?mix(base*vec3(.16,.13,.30)+vec3(.004,.002,.012),base*vec3(.78,.74,.82),t*2.):mix(base*vec3(.78,.74,.82),base*vec3(1.55,1.45,1.12)+vec3(.05,.045,.01),t*2.-1.);
      gl_FragColor=vec4(col,1.);
    }`,
});

const outline = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { a: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: /* glsl */ `
    varying vec2 v;uniform sampler2D a,z;uniform vec2 px;
    void main(){
      vec4 c=texture2D(a,v);float d=texture2D(z,v).x;vec4 n=vec4(0.);float near=1.;
      vec2 o[4];o[0]=vec2(0.,1.);o[1]=vec2(0.,-1.);o[2]=vec2(1.,0.);o[3]=vec2(-1.,0.);
      for(int i=0;i<4;i++){vec4 s=texture2D(a,v+o[i]*px);if(s.a>.5&&n.a<.5)n=s;near=min(near,texture2D(z,v+o[i]*px).x);}
      if(c.a<.5){if(n.a<.5)discard;gl_FragColor=vec4(n.rgb*.10+vec3(.006,.004,.014),1.);return;}
      // a lit edge up and to the left, and shade gathered wherever one part sits behind another
      if(c.a>.9&&(texture2D(a,v+o[0]*px).a<.5||texture2D(a,v+o[3]*px).a<.5))c.rgb*=1.3;
      if(c.a>.9){float s=0.;for(int i=0;i<12;i++){float q=float(i)*2.4,r=1.5+float(i)*.62;float e=d-texture2D(z,v+vec2(cos(q),sin(q)*.9+.25)*r*px).x;s+=clamp(e*42.,0.,1.)*(1.-smoothstep(.05,.13,e));}
        s=floor(s/12.*5.+.35)/5.;c.rgb*=mix(vec3(1.),vec3(.34,.3,.46),min(1.,s*1.25));}
      if(c.a>.9&&d-near>.022)c.rgb*=.4;
      gl_FragColor=c;
    }`,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), outline);
quad.frustumCulled = false;
const flat = new THREE.Scene().add(quad), flatCam = new THREE.Camera();

export interface Pose { t: number; anim: string; k: number; walk: number; windup: number; stun: number; attack: number;
  /** How far he keeps his face turned towards whoever is watching, so that it can be seen in a fight. Below nought: to his right. */ look?: number;
  /** Height of the floor under a point beside him, from where he stands, in his own measure: on stairs each foot finds its own tread. */ ground?: (x: number, z: number) => number;
  /** How pleased he is with himself, 0 to 1: opens his mouth into a grin whatever he is doing. */ glee?: number;
  /** For foes. ready: drawing back for an ordinary blow; rise: 0 still scenery, 1 up; due: seconds until its next blow lands; since and after: seconds since
      its last ordinary and last huge one; go: how far it has come forward; hurt: just hit, easing off; fall: 0..1 dropping dead. */
  ready?: number; rise?: number; due?: number; since?: number; after?: number; go?: number; hurt?: number; fall?: number }
/** foe: drawn with the surfaces in hide.ts. solid: too big for a sprite, so it stands in the scene itself. */
export interface Model { root: Joint; w: number; h: number; pose(p: Pose): void; foe?: boolean; solid?: boolean; /** How heavy it is, which sets the pace of everything it does. */ heft?: number; /** Comes up through the floor and stays where it came. */ rooted?: boolean; /** Put this weapon in his hand. */ hold?(id: string): void; /** Show these looks of his gear. */ wear?(got: Looks, paint: THREE.Material): void }

/** World units to a sprite pixel, for him and every foe alike. */
export const PX = 0.02;
const TILT = 0.34;
/** Room under the feet, since a tilted view drops near things below the ground line. */
export const FOOT = 0.36;

/** Every shape on a joint that has not been baked, in its own space: the plain ones, and any worked in clay and hung there as they were made. */
export const shapes = (j: Joint) => [...j.parts, ...j.children.flatMap((c) => c.children.filter((m): m is THREE.SkinnedMesh => m instanceof THREE.SkinnedMesh).map((m) => m.geometry.toNonIndexed()))];

/** Welds the shapes on each joint into one mesh. */
export const bake = (root: Joint, m: THREE.Material, nook = 0.06) => { for (const _ of baking(root, m, nook)); };
/** The same a little at a time, for a big foe still a few rooms off. */
export function* baking(root: Joint, m: THREE.Material, nook = 0.06): Generator<void> {
  root.updateMatrixWorld(true);
  // what was sculpted on a back that bends goes to whichever part of the back it sits on
  const shared: Joint[] = []; root.traverse((j) => { if (j instanceof Joint && j.userData.spread && j.parts.length) shared.push(j); });
  for (const j of shared) { for (const g of j.parts) { g.computeBoundingSphere(); const at = g.boundingSphere!.center.clone().applyMatrix4(j.matrixWorld), to = (j.userData.spread as (p: THREE.Vector3) => [Joint, number][])(at).sort((a, b) => b[1] - a[1])[0][0]; g.applyMatrix4(to.matrixWorld.clone().invert().multiply(j.matrixWorld)); g.boundingSphere = null; to.parts.push(g); } j.parts = []; }
  const all: Joint[] = []; root.traverse((j) => { if (j instanceof Joint && j.parts.length) all.push(j); });
  const clay = root.userData.clay as Clay | undefined; if (clay) { for (const j of all) clay.carry(j); if (!clay.empty) clay.build(m); }
  if (m !== skin) { root.updateMatrixWorld(true); yield* creasing(all.flatMap((j) => j.parts.map((g) => ({ g, at: j.matrixWorld }))), nook); }
  for (const j of all) { yield; const mesh = new THREE.Mesh(mergeGeometries(j.parts), m); mesh.frustumCulled = false; j.add(mesh); j.parts = []; }
  // a skin made beforehand takes the paint of wherever he is drawn
  root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.material = m; });
  if (root.userData.ink) ink(root, root.userData.ink as Ink);
  // or the first picture with it in measures every corner where the bones have put it, only to sort it among the rest
  root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.boundingSphere = o.geometry.boundingSphere!.clone(); } });
}

/** Draws one model into its own small canvas. */
export class Puppet {
  readonly tw: number; readonly th: number;
  readonly out: THREE.WebGLRenderTarget;
  private raw: THREE.WebGLRenderTarget;
  private scene = new THREE.Scene();
  private cam: THREE.OrthographicCamera;
  private turn = new THREE.Group();

  /** One whose picture can be read back. */
  static forMenus(model: Model) { return new Puppet(model, THREE.UnsignedByteType); }
  constructor(readonly model: Model, type: THREE.TextureDataType = THREE.HalfFloatType) {
    const { w, h, root } = model;
    this.tw = Math.round(w / PX); this.th = Math.round(h / PX);
    const o = { type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false } as const;
    this.raw = new THREE.WebGLRenderTarget(this.tw, this.th, { ...o, depthTexture: new THREE.DepthTexture(this.tw, this.th) });
    this.out = new THREE.WebGLRenderTarget(this.tw, this.th, { ...o, depthBuffer: false });
    bake(root, model.foe ? hide : skin);
    this.turn.add(root); this.scene.add(this.turn);
    this.cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 14);
    const mid = h / 2 - FOOT;
    this.cam.position.set(0, mid * Math.cos(TILT) + Math.sin(TILT) * 7, Math.cos(TILT) * 7); this.cam.rotation.x = -TILT;
    this.cam.position.y = mid + Math.sin(TILT) * 7;
  }

  ahead(shaders: Ready) { shaders.ask(under([this.scene]), this.cam, this.scene); shaders.ask(under([flat]), flatCam, flat); }
  draw(gl: THREE.WebGLRenderer, yaw: number, pose: Pose) {
    this.model.pose(pose);
    const step = Math.PI / 8;
    this.turn.rotation.y = Math.round(yaw / step) * step;
    const color = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(), shadow = gl.shadowMap.autoUpdate;
    gl.setClearColor(0, 0); gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(this.raw); gl.clear(); gl.render(this.scene, this.cam);
    outline.uniforms.a.value = this.raw.texture; outline.uniforms.z.value = this.raw.depthTexture; outline.uniforms.px.value.set(1 / this.tw, 1 / this.th);
    gl.setRenderTarget(this.out); gl.clear(); gl.render(flat, flatCam);
    gl.setRenderTarget(null); gl.setClearColor(color, alpha); gl.shadowMap.autoUpdate = shadow;
  }
  dispose() { this.raw.dispose(); this.out.dispose(); this.scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
}

/** One pose as a plain canvas, for menus. Crop is in sprite pixels. */
export function still(gl: THREE.WebGLRenderer, model: Model, yaw: number, pose: Partial<Pose> = {}, crop?: [number, number, number, number]) { const u = Puppet.forMenus(model), c = snap(gl, u, yaw, pose, crop); u.dispose(); return c; }
/** The same of somebody who stays drawn up for the next one. */
export function snap(gl: THREE.WebGLRenderer, u: Puppet, yaw: number, pose: Partial<Pose> = {}, crop?: [number, number, number, number]) {
  const { tw: w, th: h } = u, b = new Uint8Array(w * h * 4);
  u.draw(gl, yaw, { t: 0.4, anim: 'idle', k: 0.45, walk: 0, windup: 0, stun: 0, attack: 0, ...pose });
  gl.readRenderTargetPixels(u.out, 0, 0, w, h, b);
  const [cx, cy, cw, ch] = crop ?? [0, 0, w, h], c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d')!, im = g.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = ((h - 1 - y - cy) * w + x + cx) * 4, o = (y * cw + x) * 4;
    if (!(b[i + 3] >= 128)) continue;
    for (let k = 0; k < 3; k++) { const v = b[i + k] / 255; im.data[o + k] = 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }
    im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}

/** The same picture without its empty edges. */
export function trim(src: HTMLCanvasElement) {
  const { width: w, height: h } = src, d = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  let [l, t, r, b] = [w, h, 0, 0];
  for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = ((i - 3) / 4) % w, y = Math.floor(i / 4 / w); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  const c = document.createElement('canvas'); c.width = Math.max(1, r - l + 1); c.height = Math.max(1, b - t + 1);
  c.getContext('2d')!.drawImage(src, -l, -t);
  return c;
}
