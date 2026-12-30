import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RegionId } from '../sim/data';
import { LOOKS } from './regions';
import { banner, flagstones, leafCard, noiseTile, plantAtlas, rng, roofTile, softGlow, wall } from './textures';

/* The underworld is one endless road along +x, built from recycled chunks. The same height and road
   formulas exist twice, in TypeScript for placement and in GLSL for the pixel ground. */

export const roadZ = (x: number) => 1.5 * Math.sin(x * 0.12) + 0.5 * Math.sin(x * 0.27 + 1);
/** Which way the road runs here, as [x, z] of length one. */
export const roadDir = (x: number): [number, number] => { const m = 0.18 * Math.cos(x * 0.12) + 0.135 * Math.cos(x * 0.27 + 1), l = Math.hypot(1, m); return [1 / l, m / l]; };
const riverZ = (x: number) => -11 + 1.3 * Math.sin(x * 0.09 + 2);
const GLSL_LAND = /* glsl */ `
float roadZ(float x){return 1.5*sin(x*.12)+.5*sin(x*.27+1.);}
float riverZ(float x){return -11.+1.3*sin(x*.09+2.);}
float hash(vec2 p){p=fract(p*vec2(.1031,.1030)+.31);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function lump(x: number, z: number) {
  return Math.sin(x * 0.37 + z * 0.21) * 0.5 + Math.sin(x * 0.16 - z * 0.42 + 1.7) * 0.6 + Math.sin(x * 0.71 + z * 0.63 + 4) * 0.22;
}
export function height(x: number, z: number) {
  const d = Math.abs(z - roadZ(x));
  let y = lump(x, z) * 0.1 * smooth(1, 2.4, d) + (lump(x, z) * 0.5 + 0.35) * smooth(4.4, 7.5, d);
  const rv = (z - riverZ(x)) / 2.5;
  y -= 1.9 * Math.exp(-rv * rv);
  const back = Math.max(0, riverZ(x) - 3 - z);
  // the far wall of the cavern, in ledges
  const wall = smooth(1.5, 9, back) * (9 + 2.5 * Math.sin(x * 0.13) + 1.5 * lump(x * 0.6, z));
  y += back * 0.1 + wall * 0.45 + (Math.floor(wall / 1.5) + smooth(0.55, 1, (wall / 1.5) % 1)) * 0.82;
  return y;
}

export const wind = { value: 0 };
export const ring = { value: new THREE.Vector3(0, 0, 0) };
const glint = { value: new THREE.Color() };

const CHUNK = 14, COUNT = 7, PLANTS = 6200;

function groundMaterial(tone: Record<'uDirtA' | 'uDirtB' | 'uMossA' | 'uMossB' | 'uRock', { value: THREE.Color }> & { uPave: { value: number } }) {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, tone);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform vec3 uDirtA,uDirtB,uMossA,uMossB,uRock;uniform float uPave;\n${GLSL_LAND}`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec2 q=floor(vW.xz*13.)/13.;
        float n=noise(q*.55)*.6+noise(q*1.7+9.)*.4, h=hash(q*13.), h2=hash(floor(q*vec2(4.,9.)));
        vec3 g=mix(uMossA,uMossB,n);
        g=mix(g,uDirtA,smoothstep(.5,.75,n)*.8);
        g*=.72+.5*floor(h*4.)/3.;
        vec3 d=mix(uDirtA,uDirtB,noise(q*vec2(1.2,3.)))*(.8+.35*floor(h2*4.)/3.);
        d=mix(d,vec3(.30,.28,.26),step(.965,h));
        vec2 cb=vec2(vW.x+step(.5,fract(vW.z*1.1))*.42,vW.z*2.2);vec2 cf=fract(cb*vec2(1.2,1.));float slab=hash(floor(cb*vec2(1.2,1.)));
        d=mix(d,uRock*2.*(.75+.6*slab)*(.85+.3*h)*(1.-.55*max(step(cf.x,.09),step(cf.y,.13))),step(.42-.36*uPave,slab));
        float edge=abs(q.y-roadZ(q.x))+(noise(q*1.9)-.5)*1.1+(h-.5)*.5;
        float road=1.-step(1.28+1.5*uPave,edge);
        float bank=1.-smoothstep(-.75,-.05,vW.y+(h-.5)*.3);
        diffuseColor.rgb=mix(g,d,max(road,step(.5,bank)));
        diffuseColor.rgb*=1.-.3*step(edge,1.42+1.5*uPave)*step(1.28+1.5*uPave,edge);
        // bare rock on the cavern wall, in worn courses
        float cy=vW.y*1.6+noise(vW.xz*.35)*1.4,lay=fract(cy);vec3 rk=uRock*(.55+.75*hash(vec2(floor(cy),floor(vW.x*.7+floor(cy)*.5))))*(.8+.4*h)*(1.-.5*step(lay,.12));
        diffuseColor.rgb=mix(diffuseColor.rgb,rk,smoothstep(1.3,1.9,vW.y+(h-.5)*.6));`);
  };
  return m;
}

function plantMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: plantAtlas(), alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = wind; s.uniforms.uRing = ring;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tile;uniform float uT;uniform vec3 uRing;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x=(vMapUv.x+tile)/8.;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', /* glsl */ `vec3 transformed=position;
        vec3 ip=instanceMatrix[3].xyz;
        float sway=sin(uT*1.7+ip.x*.6+ip.z*.4)*.07+sin(uT*4.1+ip.x*1.9)*.025;
        transformed.x+=sway*position.y*2.;
        transformed*=step(uRing.z,distance(ip.xz,uRing.xy));`)
      // back faces would flip the up-facing normal and turn half of the blades black
      ;
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  return m;
}

function leafMaterial(map: THREE.Texture) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(uT*1.3+position.y*2.+position.z*3.+instanceMatrix[3].x)*.035;');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  return m;
}

/** Leaves as loose cards around a few blobs, lit as if each blob were a solid ball. */
function foliage(blobs: [number, number, number, number][], per: number, size: number, seed: number) {
  const r = rng(seed), pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const top = Math.max(...blobs.map((b) => b[1] + b[3])), low = Math.min(...blobs.map((b) => b[1] - b[3]));
  for (const [bx, by, bz, br] of blobs) for (let i = 0; i < per; i++) {
    const d = new THREE.Vector3(r() - 0.5, r() - 0.42, r() - 0.5).normalize(), c = d.clone().multiplyScalar(br * (0.72 + r() * 0.34));
    c.y *= 0.82; c.add(new THREE.Vector3(bx, by, bz));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 1.5, (r() - 0.5) * 2, r() * 6.28)), w = size * (0.75 + r() * 0.5);
    const shade = 0.42 + 0.58 * ((c.y - low) / (top - low)) + (r() - 0.5) * 0.2, warm = r() * 0.14, k = pos.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const p = new THREE.Vector3((u - 0.5) * w, (v - 0.5) * w, 0).applyQuaternion(q).add(c);
      pos.push(p.x, p.y, p.z); nor.push(d.x, d.y * 0.8 + 0.35, d.z); uv.push(u, v); col.push(shade + warm, shade, shade * 0.85);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function limb(a: number[], b: number[], r0: number, r1: number) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 6, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  return g.translate(...A.add(B).multiplyScalar(0.5).toArray());
}

const lathe = (pts: [number, number][], n = 9) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const run = (pts: number[][], w: number[]) => mergeGeometries(pts.slice(1).map((p, i) => limb(pts[i], p, w[i], w[i + 1])));
/** What stands behind the road instead of trees. All of it goes up into the dark or comes down out of it. */
export const TALL = {
  column: () => lathe([[1.5, -1], [1.0, 0.3], [0.62, 1.6], [0.48, 3.2], [0.5, 4.8], [0.8, 7], [1.6, 10]]),
  cap: () => lathe([[0.3, -0.4], [0.2, 0.5], [0.15, 1.6], [0.2, 2.5]], 8),
  root: () => mergeGeometries([run([[0.6, 10, -0.5], [0.2, 6.5, 0], [0.5, 4, 0.1], [0, 2.2, 0], [0.1, 0.9, 0.1]], [0.5, 0.42, 0.34, 0.3, 0.26]), run([[0.1, 1, 0.1], [0.7, 0.35, 0.3], [1.5, -0.2, 0.3]], [0.22, 0.15, 0.06]), run([[0.1, 1, 0.1], [-0.6, 0.4, 0.4], [-1.3, -0.2, 0.6]], [0.22, 0.14, 0.05]), run([[0, 1.2, 0.1], [0.05, 0.3, 0.7], [0.3, -0.2, 1.2]], [0.18, 0.12, 0.05]), run([[0.5, 4, 0.1], [1.4, 3.1, 0.2], [1.3, 1.9, 0.4], [1.6, 1.2, 0.3]], [0.18, 0.13, 0.08, 0.02]), run([[0, 2.4, 0], [-0.8, 2.1, 0.2], [-0.9, 1.3, 0.3]], [0.13, 0.08, 0.02])]),
  // whatever this was, it was not a relative
  rib: () => mergeGeometries([-1.4, -0.7, 0, 0.7, 1.35].flatMap((x, i) => { const h = 2.5 - Math.abs(i - 2) * 0.35; return [1, -1].map((s) => run([[x, -0.3, s * 0.9], [x + 0.05, h * 0.45, s * 1.15], [x + 0.1, h * 0.85, s * 0.75], [x + 0.12, h, s * 0.12]], [0.13, 0.12, 0.09, 0.04])); }).concat([run([[-1.8, 2.1, 0], [0, 2.6, 0], [1.8, 2.0, 0], [2.6, 0.9, 0]], [0.13, 0.17, 0.13, 0.06])])),
  frame: () => mergeGeometries([limb([-1.3, -0.4, 0], [-1.05, 3.1, 0], 0.17, 0.15), limb([1.3, -0.4, 0], [1.05, 3.1, 0], 0.17, 0.15), limb([-1.7, 3.15, 0], [1.7, 3.2, 0], 0.18, 0.18), limb([-1.1, 2.1, 0], [-0.3, 3.1, 0], 0.09, 0.09), limb([1.1, 2.1, 0], [0.3, 3.1, 0], 0.09, 0.09), limb([-0.9, 3.2, -0.1], [-0.7, 10, -0.6], 0.15, 0.15), limb([0.9, 3.2, -0.1], [1.0, 10, -0.6], 0.15, 0.15)]),
};
type Tall = keyof typeof TALL;
const KINDS = Object.keys(TALL) as Tall[];

const slab = (w: number, h: number, d: number, x: number, y: number, z: number, turn = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z);
/** A pointed gothic arch. Stones past `keep` (0..1, left foot to right foot) have fallen. */
function arch(w: number, h: number, t: number, keep = 1) {
  const g: THREE.BufferGeometry[] = [], half = w / 2, n = 7;
  for (const s of [-1, 1]) {
    if (s > 0 && keep < 0.8) { g.push(slab(t, h * keep * 0.6, t, half, h * keep * 0.3, 0), slab(t * 0.9, t * 0.8, t, half + t * 1.4, t * 0.3, 0.3, 0.6)); continue; }
    g.push(slab(t, h, t, s * half, h / 2, 0), slab(t * 1.5, t * 0.6, t * 1.5, s * half, 0.1, 0), slab(t * 1.4, t * 0.4, t * 1.35, s * half, h, 0));
    // each side is an arc struck from the opposite foot, which is what makes it pointed
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 1.047; if (s > 0 && i > n * (keep - 0.3)) continue; g.push(slab(t * 0.95, (w * 1.047) / n + 0.04, t * 0.9, s * (Math.cos(a) * w - half), h + Math.sin(a) * w, 0, s * a)); }
  }
  if (keep === 1) g.push(slab(t * 1.1, t * 1.3, t * 1.1, 0, h + w * 0.9, 0));
  return mergeGeometries(g);
}

const rgb = (h: string) => new THREE.Color('#' + h);

interface Chunk { i: number; region: RegionId; group: THREE.Group; fill(i: number): void }

export class World {
  /** The region new ground is laid in. Ground already in sight stays what it was. */
  region: RegionId = 'chapel';
  /** 0..1, how lit the road's lamps are. */
  lampsLit = 1;
  readonly group = new THREE.Group();
  readonly lamps: THREE.Vector3[] = [];
  private posts: THREE.Mesh[] = [];
  private props: THREE.Object3D[] = []; private dressing: THREE.Group[] = [];
  private flame!: THREE.MeshBasicMaterial; private spore!: THREE.MeshLambertMaterial;
  private chunks: Chunk[] = [];
  private windows: THREE.MeshLambertMaterial;
  private lampMat = new THREE.MeshBasicMaterial({ color: 0xffc060 });
  private halo: THREE.SpriteMaterial;
  private ringMesh: THREE.Mesh;

  constructor() {
    const world = this;
    const plant = plantMaterial(), leaf = leafMaterial(leafCard());
    const bark = new THREE.MeshLambertMaterial({ map: noiseTile(['3c2420', '54342a', '6c4634', '4a2c26'], 16, 32) });
    const rockMat = new THREE.MeshLambertMaterial({ map: noiseTile(['4a4c54', '5a5c5e', '6a6a66', '3e4048', '56603c'], 32, 32, 2), flatShading: true });
    const iron = new THREE.MeshLambertMaterial({ color: 0x2a2c34 }), wax = new THREE.MeshLambertMaterial({ color: 0xb8a478, emissive: 0x5a3010 });
    this.flame = new THREE.MeshBasicMaterial({ color: 0xffb050 }); this.spore = new THREE.MeshLambertMaterial({ color: 0x3c8074, emissive: 0x3cb89c });
    const wood = new THREE.MeshLambertMaterial({ map: noiseTile(['4a2c26', '60392c', '744a36'], 32, 16, 3) });
    const railStone = rockMat.clone(), railIron = iron.clone();
    // Nothing stands inside a boss ring.
    for (const m of [railStone, railIron]) m.onBeforeCompile = (s) => {
      s.uniforms.uRing = ring;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uRing;')
        .replace('#include <begin_vertex>', 'vec3 transformed=position*step(uRing.z+.9,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,uRing.xy));');
    };
    const bone = new THREE.MeshLambertMaterial({ map: noiseTile(['8c7c60', 'a49474', 'b8a888', '746650'], 16, 32) }), stem = new THREE.MeshLambertMaterial({ map: noiseTile(['8c8468', 'a49c7c', '746c58'], 16, 32) });
    const roof = new THREE.MeshLambertMaterial({ map: roofTile(['2c1c20', '43282a', '583832', '6c4a3c']), side: THREE.DoubleSide });
    const slate = new THREE.MeshLambertMaterial({ map: roofTile(['1c2430', '28343e', '34444c', '465a5c']), side: THREE.DoubleSide });
    this.windows = new THREE.MeshLambertMaterial({ map: wall(false), emissiveMap: wall(true), emissive: 0xffffff, emissiveIntensity: 0.2 });
    this.halo = new THREE.SpriteMaterial({ map: softGlow(), color: 0xffa84c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });

    const quad = () => new THREE.PlaneGeometry(0.62, 0.58).translate(0, 0.27, 0);
    const tuft = mergeGeometries([quad().rotateY(0.5), quad().rotateY(-0.7)]);
    const tall = KINDS.map((k) => TALL[k]()), tallMat: Record<Tall, THREE.Material> = { column: rockMat, cap: stem, root: bark, rib: bone, frame: wood };
    const hood = lathe([[0.18, 2.35], [1.25, 2.15], [1.35, 2.3], [1.1, 2.75], [0.6, 3.1], [0, 3.25]], 12), gills = lathe([[1.2, 2.14], [0.18, 2.3]], 12);
    const hoodMat = new THREE.MeshLambertMaterial({ map: noiseTile(['5c2c28', '743a30', '8c5040', '4a2428'], 32, 16, 2) });
    const teeth = mergeGeometries([[0, 0, 5.2, 0.75], [0.9, 0.3, 3.6, 0.5], [-0.8, -0.2, 4.2, 0.55]].map(([x, z, l, w]) => new THREE.ConeGeometry(w, l, 7).rotateX(Math.PI).translate(x, 10 - l / 2, z)));
    const cable = mergeGeometries([...Array.from({ length: 26 }, (_, i) => new THREE.BoxGeometry(i % 2 ? 0.05 : 0.13, 0.2, i % 2 ? 0.13 : 0.05).translate(0, 4.3 + i * 0.2, 0)), new THREE.CylinderGeometry(0.06, 0.34, 0.22, 6).translate(0, 4.18, 0), new THREE.CylinderGeometry(0.34, 0.34, 0.06, 6).translate(0, 3.5, 0), ...[0, 1, 2, 3, 4, 5].map((i) => new THREE.BoxGeometry(0.035, 0.62, 0.035).translate(Math.sin(i * 1.047) * 0.31, 3.8, Math.cos(i * 1.047) * 0.31))]);
    const ember = new THREE.BoxGeometry(0.24, 0.34, 0.24).translate(0, 3.75, 0);
    const bush = foliage([[0, 0.35, 0, 0.6], [0.55, 0.28, 0.1, 0.45], [-0.5, 0.25, 0.1, 0.45]], 62, 0.46, 4);
    const rock = new THREE.IcosahedronGeometry(0.5, 1);
    { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 5.3 + p.getZ(i) * 7.7)); p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.8, p.getZ(i) * k); } rock.computeVertexNormals(); }
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const pillar = mergeGeometries([box(0.3, 1, 0.3, 0, 0.35, 0), box(0.42, 0.13, 0.42, 0, 0.86, 0), box(0.24, 0.12, 0.24, 0, 0.98, 0), box(0.4, 0.16, 0.4, 0, -0.02, 0)]);
    const chain = mergeGeometries([0.72, 0.42].flatMap((y) => Array.from({ length: 12 }, (_, i) => { const k = (i + 0.5) / 12, u = k * 2 - 1; return new THREE.BoxGeometry(0.13, i % 2 ? 0.03 : 0.085, i % 2 ? 0.085 : 0.03).rotateZ(u * 0.55).translate(k * 1.72, y - (1 - u * u) * 0.24, 0); })));
    const round = (w: number, h: number, d: number) => mergeGeometries([box(w, h, d, 0, h / 2 - 0.2, 0), new THREE.CylinderGeometry(w / 2, w / 2, d, 10).rotateX(Math.PI / 2).translate(0, h - 0.2, 0), box(w * 1.35, 0.14, d * 2.2, 0, 0.02, 0)]);
    const stones = [round(0.55, 0.75, 0.15), mergeGeometries([box(0.16, 1.25, 0.14, 0, 0.45, 0), box(0.62, 0.16, 0.14, 0, 0.72, 0), box(0.44, 0.2, 0.36, 0, 0.02, 0)])];
    const candle = mergeGeometries([[0, 0, 0.3], [0.13, 0.06, 0.2], [-0.1, 0.09, 0.14], [0.03, -0.12, 0.1]].map(([x, z, h]) => new THREE.CylinderGeometry(0.042, 0.055, h, 6).translate(x, h / 2, z)));
    const wick = mergeGeometries([[0, 0, 0.3], [0.13, 0.06, 0.2], [-0.1, 0.09, 0.14], [0.03, -0.12, 0.1]].map(([x, z, h]) => new THREE.ConeGeometry(0.03, 0.11, 5).translate(x, h + 0.06, z)));
    const shroom = mergeGeometries([[0, 0, 0.3, 0.14], [0.17, 0.06, 0.19, 0.1], [-0.13, 0.1, 0.14, 0.08]].flatMap(([x, z, h, c]) => [new THREE.CylinderGeometry(0.018, 0.028, h, 5).translate(x, h / 2, z), new THREE.SphereGeometry(c, 7, 4, 0, 6.3, 0, 1.5).scale(1, 0.75, 1).translate(x, h - 0.02, z)]));
    const near = [arch(2.3, 1.9, 0.42), arch(2.3, 1.9, 0.42, 0.55)], arcade = mergeGeometries([-1, 0, 1].map((i) => arch(3.4, 4.2 + i * 0.3, 0.6, i === 1 ? 0.6 : 1).translate(i * 3.4, 0, 0)));
    const cloth = new THREE.MeshLambertMaterial({ map: banner(), alphaTest: 0.5, side: THREE.DoubleSide });
    // Shelves of skulls, filed. The gold leaf under each row says who, and how much.
    const rows = [0.35, 1.02, 1.69, 2.36], heads = rows.flatMap((y, i) => [0, 1, 2, 3, 4, 5].filter((k) => (k * 5 + i * 3) % 11 !== 4).map((k) => [-0.88 + k * 0.35, y + 0.2, ((k * 7 + i * 5) % 5) * 0.02, (((k * 3 + i) % 5) - 2) * 0.16]));
    const shelving = mergeGeometries([box(2.5, 3.1, 0.16, 0, 1.45, -0.3), box(0.22, 3.2, 0.62, -1.2, 1.5, 0), box(0.22, 3.2, 0.62, 1.2, 1.5, 0), box(2.85, 0.2, 0.74, 0, 3.12, 0), box(1.5, 0.3, 0.5, 0, 3.32, 0), ...rows.map((y) => box(2.3, 0.1, 0.56, 0, y, 0))]);
    const tenants = mergeGeometries(heads.flatMap(([x, y, z, t]) => [new THREE.SphereGeometry(0.14, 7, 6).scale(1, 1, 1.1).rotateY(t).translate(x, y, z), box(0.15, 0.1, 0.13, 0, -0.12, 0.08).rotateY(t).translate(x, y, z)]));
    const sockets = mergeGeometries(heads.flatMap(([x, y, z, t]) => [-1, 1].map((q) => box(0.06, 0.07, 0.04, q * 0.055, 0, 0.14).rotateY(t).translate(x, y, z))));
    const leafing = mergeGeometries(heads.filter((_, i) => i % 5 !== 3).map(([x, y]) => box(0.2, 0.035, 0.02, x, y - 0.25, 0.285)));
    const boneMat = new THREE.MeshLambertMaterial({ color: 0xb8a47c }), gilt = new THREE.MeshLambertMaterial({ color: 0xd8a03c, emissive: 0x402808 });
    const pole = mergeGeometries([box(0.1, 3, 0.1, 0, 1.3, 0), box(0.95, 0.07, 0.07, 0, 2.62, 0)]);
    const post = mergeGeometries([box(0.12, 2, 0.12, 0, 0.9, 0), box(0.55, 0.09, 0.09, 0.2, 1.85, 0)]);

    // Set by hand: the plants move when a chunk is reused, and a stale sphere would hide them.
    const bounds = new THREE.Sphere(new THREE.Vector3(CHUNK / 2, 3, -7), 28);
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast = true, own: THREE.Group) => {
      const x = new THREE.InstancedMesh(g, m, n);
      x.castShadow = cast; x.receiveShadow = true; x.boundingSphere = bounds; own.add(x);
      return x;
    };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    const put = (m: THREE.InstancedMesh, x: number, y: number, z: number, s: number, turn: number, sy = s) =>
      m.setMatrixAt(m.count++, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, turn), new THREE.Vector3(s, sy, s)));

    for (let n = 0; n < COUNT; n++) {
      const group = new THREE.Group();
      const land = new THREE.PlaneGeometry(CHUNK, 50, 28, 100).rotateX(-Math.PI / 2).translate(CHUNK / 2, 0, -7);
      const tone = { uDirtA: { value: new THREE.Color() }, uDirtB: { value: new THREE.Color() }, uMossA: { value: new THREE.Color() }, uMossB: { value: new THREE.Color() }, uRock: { value: new THREE.Color() }, uPave: { value: 0 } };
      const floor = new THREE.Mesh(land, groundMaterial(tone));
      floor.receiveShadow = true;
      group.add(floor);
      // everything that stands about, so that a work site can be laid out without it
      const dress = new THREE.Group(); group.add(dress); this.dressing.push(dress);
      const tuftOwn = tuft.clone(), tile = new THREE.InstancedBufferAttribute(new Float32Array(PLANTS), 1);
      tuftOwn.setAttribute('tile', tile);
      const plants = inst(tuftOwn, plant, PLANTS, false, group);
      plants.setColorAt(0, C.set(1, 1, 1));
      const stands = KINDS.map((k, i) => inst(tall[i], tallMat[k], 11, true, dress));
      const hoods = inst(hood, hoodMat, 11, true, dress), glows = inst(gills, this.spore, 11, false, dress);
      const fangs = inst(teeth, rockMat, 10, false, group), cables = inst(cable, iron, 10, false, group), embers = inst(ember, this.lampMat, 10, false, group);
      const bushes = inst(bush, leaf, 16, true, dress); bushes.setColorAt(0, C);
      const rocks = inst(rock, rockMat, 16, true, group);
      const pillars = inst(pillar, railStone, 20, true, dress), chains = inst(chain, railIron, 20, true, dress);
      const graves = stones.map((g) => inst(g, rockMat, 14, true, dress));
      const candles = inst(candle, wax, 16, false, dress), wicks = inst(wick, this.flame, 16, false, dress), shrooms = inst(shroom, this.spore, 14, false, group);
      const flag = new THREE.Group(), shelf = new THREE.Group(), ruin = new THREE.Group();
      const drape = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.7).translate(0, -0.85, 0.06), cloth); drape.position.y = 2.6; flag.add(new THREE.Mesh(pole, wood), drape);
shelf.add(new THREE.Mesh(shelving, rockMat), new THREE.Mesh(tenants, boneMat), new THREE.Mesh(sockets, new THREE.MeshBasicMaterial({ color: 0x080608 })), new THREE.Mesh(leafing, gilt));
      const whole = new THREE.Mesh(near[0], rockMat), broken = new THREE.Mesh(near[1], rockMat), hung = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.9).translate(0, -0.95, 0.3), cloth); hung.position.y = 3.3;
      broken.position.x = 2.9; ruin.add(whole, broken, hung);
      const beyond = new THREE.Mesh(arcade, rockMat);
      for (const g of [flag, shelf, ruin]) for (const m of g.children) m.castShadow = m.receiveShadow = true;
      dress.add(flag, shelf, ruin, beyond);
      this.props.push(flag);
      const lampPost = new THREE.Mesh(post, iron); lampPost.castShadow = true;
      const lamp = new THREE.Mesh(box(0.2, 0.28, 0.2, 0.42, 1.6, 0), this.lampMat);
      const halo = new THREE.Sprite(this.halo); halo.position.set(0.42, 1.6, 0.1); halo.scale.setScalar(2.4);
      lampPost.add(lamp, halo); dress.add(lampPost);
      const house = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 2.6).translate(0, 1.1, 0), this.windows);
      const gable = new THREE.BufferGeometry();
      gable.setAttribute('position', new THREE.Float32BufferAttribute([-2.1, 2, 1.65, 2.1, 2, 1.65, 2.1, 3.5, 0, -2.1, 3.5, 0, 2.1, 2, -1.65, -2.1, 2, -1.65, -2.1, 3.5, 0, 2.1, 3.5, 0], 3));
      gable.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2.6, 0, 2.6, 1.4, 0, 1.4, 0, 0, 2.6, 0, 2.6, 1.4, 0, 1.4], 2));
      gable.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); gable.computeVertexNormals();
      const top = new THREE.Mesh(gable, roof);
      const chimney = new THREE.Mesh(box(0.5, 1.5, 0.5, 1.1, 3.1, -0.3), rockMat);
      for (const m of [body, top, chimney]) { m.castShadow = m.receiveShadow = true; house.add(m); }
      dress.add(house);
      this.group.add(group);
      const at = new THREE.Vector3(); this.lamps.push(at); this.posts.push(lampPost);

      this.chunks.push({
        i: NaN, region: 'chapel', group,
        fill(i) {
          this.i = i; this.region = world.region;
          const look = LOOKS[this.region];
          tone.uDirtA.value.copy(rgb(look.dirt[0])); tone.uDirtB.value.copy(rgb(look.dirt[1])); tone.uMossA.value.copy(rgb(look.moss[0])); tone.uMossB.value.copy(rgb(look.moss[1])); tone.uRock.value.copy(rgb(look.rock)); tone.uPave.value = +look.shelves;
          const x0 = i * CHUNK, r = rng(i * 7919 + 17), p = land.attributes.position;
          group.position.x = x0;
          for (let k = 0; k < p.count; k++) p.setY(k, height(p.getX(k) + x0, p.getZ(k)));
          p.needsUpdate = true; land.computeVertexNormals(); land.boundingSphere = bounds;
          const palette = look.leaf.map((c) => rgb(c).toArray()), blade = look.blades.map(rgb), flooded = look.flood * 0.36;

          const hasHouse = look.houses && ((i % 3) + 3) % 3 === 1, hx = 4 + r() * 4;
          house.visible = hasHouse;
          house.position.set(hx, height(x0 + hx, -6.2) - 0.1, -6.2); house.rotation.y = (r() - 0.5) * 0.5;
          top.material = r() > 0.5 ? roof : slate;

          for (const m of [plants, ...stands, hoods, glows, fangs, cables, embers, bushes, rocks, pillars, chains, ...graves, candles, wicks, shrooms]) m.count = 0;
          for (let k = 0; plants.count < PLANTS * look.growth && k < PLANTS * 2; k++) {
            const x = r() * CHUNK, wx = x + x0, far = r() < 0.14, z = far ? -15 - r() * 9 : -8.6 + r() * 17.6, d = Math.abs(z - roadZ(wx));
            if (d < 1.3 + r() * 0.5 && r() > 0.012) continue;
            const y = height(wx, z);
            if (y < -0.38 + flooded || y > 1.7 || (hasHouse && Math.abs(x - hx) < 2 && Math.abs(z + 6.2) < 1.6)) continue;
            const patch = Math.sin(wx * 0.5 + 2) + Math.sin(z * 0.9 + wx * 0.27) + Math.sin(wx * 0.19 - z * 0.4);
            const bloom = Math.sin(wx * 0.83 + z * 1.2) + Math.sin(wx * 0.41 - z * 0.7 + 3);
            if (patch < -1.3 && r() > 0.45) continue;
            let t = r() > 0.4 ? 0 : 1, lift = 0.75 + r() * 0.5;
            if (bloom > 1.72 && r() < 0.3) { t = 7; lift = 0.95; }
            else if (patch > 1.25 && r() < 0.6) t = 2;
            if (t < 2) {
              const k2 = Math.min(1, Math.max(0, patch * 0.22 + 0.42 + (r() - 0.5) * 0.34));
              C.lerpColors(blade[0], blade[1], k2);
            } else if (t === 2) C.setRGB(0.3, 0.31, 0.27); else C.setRGB(0.6, 0.72, 0.66);
            tile.setX(plants.count, t); plants.setColorAt(plants.count, C);
            put(plants, x, y - 0.03, z, far ? 1.5 : 1, r() * 0.8, lift * (d < 2 ? 0.7 : 1));
          }
          tile.needsUpdate = true;

          const tint = (set: number[][]) => { const c = set[Math.floor(r() * set.length)], v = 0.85 + r() * 0.3; return C.setRGB(c[0] * v, c[1] * v, c[2] * v); };
          const share = KINDS.flatMap((k, i) => Array<number>(look.tall[k]).fill(i));
          const stand = (x: number, z: number, s: number, most = 99) => {
            let v = share[Math.floor(r() * share.length)]; if (v > most) v = 0;
            const y = height(x + x0, z), turn = KINDS[v] === 'frame' || KINDS[v] === 'rib' ? (r() - 0.5) * 0.9 : r() * 6.28;
            put(stands[v], x, y, z, s, turn);
            if (KINDS[v] === 'cap') { put(hoods, x, y, z, s, turn); put(glows, x, y, z, s, turn); }
          };
          for (const [lo, hi] of [[0.5, 4.5], [5, 9], [9.5, 13.5]]) {
            const x = lo + r() * (hi - lo);
            if (!(hasHouse && Math.abs(x - hx) < 3.2)) stand(x, -5.6 - r() * 2, 0.8 + r() * 0.35);
          }
          for (let k = 0; k < 6; k++) stand(r() * CHUNK, -14.5 - r() * 4, 1.1 + r() * 0.6);
          for (let k = 0; k < look.teeth; k++) put(fangs, r() * CHUNK, 0.5 + r() * 2.5, -6.5 - r() * 10, 0.8 + r() * 0.5, r() * 6.28);
          for (let k = 0; k < look.chains; k++) { const x = r() * CHUNK, y = r() * 2 - 0.4, z = -4.6 - r() * 9, a = r() * 6.28; put(cables, x, y, z, 1, a); if (r() < 0.6) put(embers, x, y, z, 1, a); }
          for (let k = 0; k < look.bushes; k++) {
            const x = r() * CHUNK, front = k % 5 === 4, z = front ? 5.6 + r() * 3 : -3 - r() * 5;
            if (hasHouse && Math.abs(x - hx) < 2.2 && z < -4) continue;
            bushes.setColorAt(bushes.count, tint(palette));
            put(bushes, x, height(x + x0, z), z, 0.7 + r() * 0.6, r() * 6.28);
          }
          for (let k = 0; k < 9; k++) {
            const x = r() * CHUNK, side = k < 5 ? riverZ(x + x0) + (r() > 0.5 ? 2.1 : -2.2) + r() * 0.6 : roadZ(x + x0) - 2.3 - r() * 1.6;
            put(rocks, x, height(x + x0, side), side, 0.35 + r() * 0.75, r() * 6.28);
          }
          for (const side of [-2.15, 2.5]) if (r() < (side < 0 ? 0.75 : 0.45)) {
            const from = r() * 4, many = side < 0 ? 5 : 3;
            for (let k = 0; k < many; k++) { const x = from + k * 1.72, z = roadZ(x + x0) + side; M.makeRotationY(-Math.atan2(roadDir(x + x0)[1], roadDir(x + x0)[0])); M.setPosition(x, height(x + x0, z), z); pillars.setMatrixAt(pillars.count++, M); if (k < many - 1) chains.setMatrixAt(chains.count++, M); }
          }
          const clear = (x: number, z: number) => !(hasHouse && Math.abs(x - hx) < 2.4 && z < -4);
          const lit = (x: number, z: number) => { if (candles.count > 15) return; const y = height(x + x0, z), a = r() * 6.28, s = 0.9 + r() * 0.5; put(candles, x, y, z, s, a); put(wicks, x, y, z, s, a); };
          for (let k = 0; k < look.graves; k++) {
            const x = r() * CHUNK, z = k % 5 < 4 ? -2.9 - r() * 3.6 : 3.6 + r() * 3, v = r() > 0.35 ? 0 : 1; if (!clear(x, z)) continue;
            graves[v].setMatrixAt(graves[v].count++, M.compose(new THREE.Vector3(x, height(x + x0, z), z), Q.setFromEuler(new THREE.Euler((r() - 0.6) * 0.35, (r() - 0.5) * 0.9, (r() - 0.5) * 0.4)), new THREE.Vector3(1, 0.85 + r() * 0.4, 1).multiplyScalar(0.85 + r() * 0.4)));
            if (r() < look.candles / 30) lit(x + 0.1, z + 0.35);
          }
          for (let k = 0; k < look.fungus; k++) { const x = r() * CHUNK, z = k % 3 < 2 ? -3 - r() * 5 : 2.8 + r() * 3; if (clear(x, z)) put(shrooms, x, height(x + x0, z), z, 0.6 + r() * 0.6, r() * 6.28); }
          const set = (o: THREE.Object3D, x: number, z: number, turn: number) => { o.position.set(x, height(x + x0, z) - 0.05, z); o.rotation.y = turn; };
          const bx = 1.2 + r() * 2.5; set(flag, bx, roadZ(bx + x0) - 2.7, 0.15);
          const tx = 6.5 + r() * 2.5; set(shelf, tx, roadZ(tx + x0) - 3.1, (r() - 0.5) * 0.3); shelf.visible = look.shelves; if (shelf.visible) { lit(tx - 1.3, roadZ(tx + x0) - 2.7); lit(tx + 1.35, roadZ(tx + x0) - 2.6); }
          ruin.visible = look.ruins && !hasHouse; set(ruin, hx, -4.7, (r() - 0.5) * 0.4); if (ruin.visible) { lit(hx - 0.8, -4.1); lit(hx + 0.9, -4.0); lit(hx + 2.2, -4.2); }
          beyond.visible = look.ruins && r() < 0.8; set(beyond, 4 + r() * 6, -14.6 - r() * 1.5, (r() - 0.5) * 0.3); beyond.position.y -= 0.6;
          const lx = 10.6 + r() * 2, lz = roadZ(lx + x0) - 1.75;
          lampPost.position.set(lx, height(lx + x0, lz), lz); at.set(lx + x0 + 0.42, lampPost.position.y + 1.6, lz + 0.35);
          for (const m of [plants, ...stands, hoods, glows, fangs, cables, embers, bushes, rocks, pillars, chains, ...graves, candles, wicks, shrooms]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
        },
      });
    }

    this.ringMesh = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: flagstones(), alphaTest: 0.5 }));
    this.ringMesh.receiveShadow = true; this.ringMesh.visible = false;
    this.group.add(this.ringMesh, this.water());
  }

  private flood = { value: 0 };
  private river!: THREE.Mesh;
  private water() {
    const m = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.93 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = wind; s.uniforms.uGlint = glint; s.uniforms.uFlood = this.flood;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT,uFlood;uniform vec3 uGlint;float gl;\n${GLSL_LAND}`)
        .replace('#include <color_fragment>', /* glsl */ `
          vec2 q=floor(vW.xz*vec2(9.,12.))/vec2(9.,12.);
          float f=abs(q.y-riverZ(q.x)), t=floor(uT*7.)/7.;
          float a=noise(q*vec2(1.1,3.2)+vec2(-t*.9,t*.2)), b=noise(q*vec2(2.3,5.)+vec2(-t*1.5,-t*.35));
          vec3 c=mix(vec3(.045,.19,.20),vec3(.012,.07,.10),smoothstep(2.2,.4,f));
          c=mix(c,vec3(.12,.34,.34),step(.62,a)*.6);
          float foam=step(2.05+a*.35,f)*step(.35,b)*(1.-uFlood);
          gl=step(.72,a*.5+b*.55);
          diffuseColor.rgb=mix(c,vec3(.42,.56,.54),foam*.6);`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uGlint*gl;');
    };
    this.river = new THREE.Mesh(new THREE.PlaneGeometry(CHUNK * COUNT, 10).rotateX(-Math.PI / 2), m);
    this.river.position.set(0, -0.62, -11); this.river.receiveShadow = true; this.river.frustumCulled = false;
    return this.river;
  }

  /** Leave out everything that stands about: only ground, water, plants and what hangs from the roof. */
  bare(yes: boolean) { for (const d of this.dressing) d.visible = !yes; }
  /** clear: a patch with no plants or railings on it, and no ring either. */
  showRing(x: number | null, clear?: { x: number; z: number; r: number }) {
    this.ringMesh.visible = x !== null;
    this.posts.forEach((p, i) => { p.visible = x === null || Math.abs(this.lamps[i].x - x) > 5.2; });
    for (const p of this.props) p.visible = x === null || Math.abs(p.position.x + p.parent!.parent!.position.x - x) > 5.4;
    if (x === null) { ring.value.set(clear?.x ?? 0, clear?.z ?? 0, clear?.r ?? 0); if (clear) { this.posts.forEach((p, i) => { p.visible = Math.abs(this.lamps[i].x - clear.x) > clear.r; }); for (const p of this.props) p.visible = Math.abs(p.position.x + p.parent!.parent!.position.x - clear.x) > clear.r; } return; }
    const z = roadZ(x);
    this.ringMesh.position.set(x, 0.13, z);
    ring.value.set(x, z, 4.35);
  }

  /** Lay everything beyond the next bend again, in the region's own ground. all: also what is in sight. */
  enter(id: RegionId, x: number, all = false) {
    if (id === this.region && !all) return;
    this.region = id; const here = Math.floor(x / CHUNK);
    for (const c of this.chunks) if (all || c.i > here + 1) c.i = NaN;
    if (all) this.flood.value = LOOKS[id].flood;
  }
  /** The region under a point of the road. */
  regionAt(x: number) { return this.chunks.find((c) => c.i === Math.floor(x / CHUNK))?.region ?? this.region; }

  update(x: number, t: number, night: number, sun: THREE.Color, spore: THREE.Color) {
    wind.value = t;
    const first = Math.floor(x / CHUNK) - 3;
    // At most one chunk per frame after the first fill, so walking never hitches.
    const cold = this.chunks.every((c) => Number.isNaN(c.i));
    for (let i = first; i < first + COUNT; i++) {
      if (this.chunks.some((c) => c.i === i)) continue;
      this.chunks.find((c) => !(c.i >= first && c.i < first + COUNT))!.fill(i);
      if (!cold) break;
    }
    this.flood.value += (LOOKS[this.regionAt(x)].flood - this.flood.value) * 0.02;
    const fl = this.flood.value, lit = this.lampsLit;
    this.river.position.set(x, -0.62 + fl * 0.36, -11 + fl * 2.5); this.river.scale.z = 1 + fl * 1.1;
    glint.value.copy(sun).multiplyScalar(0.35 + 0.5 * lit);
    this.windows.emissiveIntensity = 0.5 + lit * 1.3;
    this.lampMat.color.setRGB(1, 0.66, 0.3).multiplyScalar(0.12 + lit * 2.9);
    this.flame.color.setRGB(1, 0.6, 0.2).multiplyScalar(2.3 + Math.sin(t * 13) * 0.14);
    this.spore.emissive.copy(spore).multiplyScalar(0.3 + night * 0.75 + Math.sin(t * 1.4) * 0.08);
    this.halo.opacity = 0.04 + lit * 0.5;
  }
}
