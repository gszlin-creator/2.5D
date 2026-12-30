import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flagstones, leafCard, noiseTile, plantAtlas, rng, roofTile, softGlow, wall } from './textures';

/* The land is one endless road along +x, built from recycled chunks. The same height and road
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
  y += back * 0.24 + smooth(3, 14, back) * (1.6 + 1.7 * Math.sin(x * 0.13) + lump(x * 0.6, z));
  return y;
}

export const wind = { value: 0 };
export const ring = { value: new THREE.Vector3(0, 0, 0) };
const glint = { value: new THREE.Color() };

const CHUNK = 14, COUNT = 7, PLANTS = 6200;

function groundMaterial() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${GLSL_LAND}`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec2 q=floor(vW.xz*13.)/13.;
        float n=noise(q*.55)*.6+noise(q*1.7+9.)*.4, h=hash(q*13.), h2=hash(floor(q*vec2(4.,9.)));
        vec3 g=mix(vec3(.055,.16,.035),vec3(.15,.32,.05),n);
        g=mix(g,vec3(.30,.36,.07),smoothstep(.62,.85,n)*.7);
        g*=.72+.5*floor(h*4.)/3.;
        vec3 d=mix(vec3(.30,.17,.085),vec3(.47,.30,.15),noise(q*vec2(1.2,3.)))*(.8+.35*floor(h2*4.)/3.);
        d=mix(d,vec3(.42,.36,.29),step(.965,h));
        float edge=abs(q.y-roadZ(q.x))+(noise(q*1.9)-.5)*1.1+(h-.5)*.5;
        float road=1.-step(1.28,edge);
        float bank=1.-smoothstep(-.75,-.05,vW.y+(h-.5)*.3);
        diffuseColor.rgb=mix(g,d,max(road,step(.5,bank)));
        diffuseColor.rgb*=1.-.3*step(edge,1.42)*step(1.28,edge);`);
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

const TREES = [
  { trunk: () => mergeGeometries([limb([0, -0.3, 0], [0.1, 1.3, 0], 0.26, 0.18), limb([0.1, 1.2, 0], [-0.5, 2.3, 0.1], 0.15, 0.07), limb([0.1, 1.2, 0], [0.75, 2.4, -0.1], 0.15, 0.07)]),
    leaves: () => foliage([[-0.75, 2.6, 0.1, 0.95], [0.85, 2.7, -0.1, 1], [0.05, 3.3, 0, 1.05], [0.1, 2.5, 0.65, 0.8]], 105, 0.62, 1) },
  { trunk: () => mergeGeometries([limb([0, -0.3, 0], [-0.12, 1.9, 0], 0.2, 0.13), limb([-0.12, 1.8, 0], [0.4, 2.9, 0.1], 0.12, 0.05)]),
    leaves: () => foliage([[-0.2, 2.7, 0, 0.9], [0.35, 3.4, 0.05, 0.82], [-0.2, 4.0, 0, 0.6], [0.4, 2.5, 0.4, 0.62]], 95, 0.56, 2) },
];

const TINTS = {
  green: [[0.2, 0.44, 0.1], [0.3, 0.52, 0.1], [0.14, 0.36, 0.13]],
  autumn: [[0.86, 0.27, 0.06], [0.92, 0.44, 0.08], [0.68, 0.14, 0.07]],
  blossom: [[0.95, 0.5, 0.66], [0.88, 0.62, 0.82]],
};

interface Chunk { i: number; group: THREE.Group; fill(i: number): void }

export class World {
  readonly group = new THREE.Group();
  readonly lamps: THREE.Vector3[] = [];
  private posts: THREE.Mesh[] = [];
  private chunks: Chunk[] = [];
  private windows: THREE.MeshLambertMaterial;
  private lampMat = new THREE.MeshBasicMaterial({ color: 0xffc060 });
  private halo: THREE.SpriteMaterial;
  private ringMesh: THREE.Mesh;

  constructor() {
    const ground = groundMaterial(), plant = plantMaterial(), leaf = leafMaterial(leafCard());
    const bark = new THREE.MeshLambertMaterial({ map: noiseTile(['3c2420', '54342a', '6c4634', '4a2c26'], 16, 32) });
    const rockMat = new THREE.MeshLambertMaterial({ map: noiseTile(['6c6e78', '7e807e', '92928a', '5c5e6c', '7e8a5c'], 32, 32, 2), flatShading: true });
    const wood = new THREE.MeshLambertMaterial({ map: noiseTile(['4a2c26', '60392c', '744a36'], 32, 16, 3) });
    const rail = wood.clone();
    rail.onBeforeCompile = (s) => {
      s.uniforms.uRing = ring;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uRing;')
        .replace('#include <begin_vertex>', 'vec3 transformed=position*step(uRing.z+.9,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,uRing.xy));');
    };
    const roof = new THREE.MeshLambertMaterial({ map: roofTile(['5a2028', '8c3630', 'ac4c38', 'c86a48']), side: THREE.DoubleSide });
    const slate = new THREE.MeshLambertMaterial({ map: roofTile(['24303c', '34505c', '446a74', '5c8a8c']), side: THREE.DoubleSide });
    this.windows = new THREE.MeshLambertMaterial({ map: wall(false), emissiveMap: wall(true), emissive: 0xffffff, emissiveIntensity: 0.2 });
    this.halo = new THREE.SpriteMaterial({ map: softGlow(), color: 0xffa84c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });

    const quad = () => new THREE.PlaneGeometry(0.62, 0.58).translate(0, 0.27, 0);
    const tuft = mergeGeometries([quad().rotateY(0.5), quad().rotateY(-0.7)]);
    const trees = TREES.map((t) => ({ trunk: t.trunk(), leaves: t.leaves() }));
    const bush = foliage([[0, 0.35, 0, 0.6], [0.55, 0.28, 0.1, 0.45], [-0.5, 0.25, 0.1, 0.45]], 62, 0.46, 4);
    const rock = new THREE.IcosahedronGeometry(0.5, 1);
    { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 5.3 + p.getZ(i) * 7.7)); p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.8, p.getZ(i) * k); } rock.computeVertexNormals(); }
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const fence = mergeGeometries([box(0.13, 0.95, 0.13, -0.8, 0.35, 0), box(1.75, 0.1, 0.06, 0, 0.62, 0), box(1.75, 0.1, 0.06, 0, 0.32, 0)]);
    const post = mergeGeometries([box(0.12, 2, 0.12, 0, 0.9, 0), box(0.55, 0.09, 0.09, 0.2, 1.85, 0)]);

    // Set by hand: the plants move when a chunk is reused, and a stale sphere would hide them.
    const bounds = new THREE.Sphere(new THREE.Vector3(CHUNK / 2, 1, -7), 26);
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
      const floor = new THREE.Mesh(land, ground);
      floor.receiveShadow = true;
      group.add(floor);
      const tuftOwn = tuft.clone(), tile = new THREE.InstancedBufferAttribute(new Float32Array(PLANTS), 1);
      tuftOwn.setAttribute('tile', tile);
      const plants = inst(tuftOwn, plant, PLANTS, false, group);
      plants.setColorAt(0, C.set(1, 1, 1));
      const trunks = trees.map((t) => inst(t.trunk, bark, 12, true, group));
      const crowns = trees.map((t) => { const m = inst(t.leaves, leaf, 12, true, group); m.setColorAt(0, C); return m; });
      const bushes = inst(bush, leaf, 16, true, group); bushes.setColorAt(0, C);
      const rocks = inst(rock, rockMat, 16, true, group);
      const fences = inst(fence, rail, 8, true, group);
      const lampPost = new THREE.Mesh(post, wood); lampPost.castShadow = true;
      const lamp = new THREE.Mesh(box(0.2, 0.28, 0.2, 0.42, 1.6, 0), this.lampMat);
      const halo = new THREE.Sprite(this.halo); halo.position.set(0.42, 1.6, 0.1); halo.scale.setScalar(2.4);
      lampPost.add(lamp, halo); group.add(lampPost);
      const house = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 2.6).translate(0, 1.1, 0), this.windows);
      const gable = new THREE.BufferGeometry();
      gable.setAttribute('position', new THREE.Float32BufferAttribute([-2.1, 2, 1.65, 2.1, 2, 1.65, 2.1, 3.5, 0, -2.1, 3.5, 0, 2.1, 2, -1.65, -2.1, 2, -1.65, -2.1, 3.5, 0, 2.1, 3.5, 0], 3));
      gable.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2.6, 0, 2.6, 1.4, 0, 1.4, 0, 0, 2.6, 0, 2.6, 1.4, 0, 1.4], 2));
      gable.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); gable.computeVertexNormals();
      const top = new THREE.Mesh(gable, roof);
      const chimney = new THREE.Mesh(box(0.5, 1.5, 0.5, 1.1, 3.1, -0.3), rockMat);
      for (const m of [body, top, chimney]) { m.castShadow = m.receiveShadow = true; house.add(m); }
      group.add(house);
      this.group.add(group);
      const at = new THREE.Vector3(); this.lamps.push(at); this.posts.push(lampPost);

      this.chunks.push({
        i: NaN, group,
        fill(i) {
          this.i = i;
          const x0 = i * CHUNK, r = rng(i * 7919 + 17), p = land.attributes.position;
          group.position.x = x0;
          for (let k = 0; k < p.count; k++) p.setY(k, height(p.getX(k) + x0, p.getZ(k)));
          p.needsUpdate = true; land.computeVertexNormals(); land.boundingSphere = bounds;
          const mood = ((i % 7) + 7) % 7, palette = mood === 2 || mood === 5 ? TINTS.autumn : mood === 3 ? TINTS.blossom : TINTS.green;

          const hasHouse = ((i % 3) + 3) % 3 === 1, hx = 4 + r() * 4;
          house.visible = hasHouse;
          house.position.set(hx, height(x0 + hx, -6.2) - 0.1, -6.2); house.rotation.y = (r() - 0.5) * 0.5;
          top.material = r() > 0.5 ? roof : slate;

          for (const m of [plants, ...trunks, ...crowns, bushes, rocks, fences]) m.count = 0;
          for (let k = 0; plants.count < PLANTS && k < PLANTS * 2; k++) {
            const x = r() * CHUNK, wx = x + x0, far = r() < 0.14, z = far ? -15 - r() * 9 : -8.6 + r() * 17.6, d = Math.abs(z - roadZ(wx));
            if (d < 1.3 + r() * 0.5 && r() > 0.012) continue;
            const y = height(wx, z);
            if (y < -0.38 || (hasHouse && Math.abs(x - hx) < 2 && Math.abs(z + 6.2) < 1.6)) continue;
            const patch = Math.sin(wx * 0.5 + 2) + Math.sin(z * 0.9 + wx * 0.27) + Math.sin(wx * 0.19 - z * 0.4);
            const bloom = Math.sin(wx * 0.83 + z * 1.2) + Math.sin(wx * 0.41 - z * 0.7 + 3);
            if (patch < -1.3 && r() > 0.45) continue;
            let t = r() > 0.4 ? 0 : 1, lift = 0.75 + r() * 0.5;
            if (bloom > 1.35 && r() < 0.62) { t = 3 + ((Math.floor(wx / 3.1) + Math.floor(z / 2.3)) % 5 + 5) % 5; lift = 0.95; }
            else if (patch > 1.25 && r() < 0.6) t = 2;
            if (t < 2) {
              const k2 = Math.min(1, Math.max(0, patch * 0.22 + 0.42 + (r() - 0.5) * 0.34));
              C.setRGB(0.2 + k2 * 0.4, 0.42 + k2 * 0.3, 0.07 + k2 * 0.05);
            } else C.setRGB(1, 1, 1);
            tile.setX(plants.count, t); plants.setColorAt(plants.count, C);
            put(plants, x, y - 0.03, z, far ? 1.5 : 1, r() * 0.8, lift * (d < 2 ? 0.7 : 1));
          }
          tile.needsUpdate = true;

          const tint = (set: number[][]) => { const c = set[Math.floor(r() * set.length)], v = 0.85 + r() * 0.3; return C.setRGB(c[0] * v, c[1] * v, c[2] * v); };
          const tree = (x: number, z: number, s: number, set: number[][]) => {
            const v = r() > 0.45 ? 0 : 1, y = height(x + x0, z), turn = r() * 6.28;
            crowns[v].setColorAt(crowns[v].count, tint(set));
            put(crowns[v], x, y, z, s, turn); put(trunks[v], x, y, z, s, turn);
          };
          for (const [lo, hi] of [[0.5, 4.5], [5, 9], [9.5, 13.5]]) {
            const x = lo + r() * (hi - lo);
            if (!(hasHouse && Math.abs(x - hx) < 3.2)) tree(x, -5 - r() * 2.4, 0.85 + r() * 0.35, r() < 0.7 ? palette : TINTS.green);
          }
          for (let k = 0; k < 7; k++) tree(r() * CHUNK, -15.5 - r() * 9, 1.1 + r() * 0.7, r() < 0.5 ? palette : TINTS.green);
          for (let k = 0; k < 9; k++) {
            const x = r() * CHUNK, front = k > 6, z = front ? 5.6 + r() * 3 : -3 - r() * 5;
            if (hasHouse && Math.abs(x - hx) < 2.2 && z < -4) continue;
            bushes.setColorAt(bushes.count, tint(r() < 0.25 ? palette : TINTS.green));
            put(bushes, x, height(x + x0, z), z, 0.7 + r() * 0.6, r() * 6.28);
          }
          for (let k = 0; k < 9; k++) {
            const x = r() * CHUNK, side = k < 5 ? riverZ(x + x0) + (r() > 0.5 ? 2.1 : -2.2) + r() * 0.6 : roadZ(x + x0) - 2.3 - r() * 1.6;
            put(rocks, x, height(x + x0, side), side, 0.35 + r() * 0.75, r() * 6.28);
          }
          if (r() < 0.6) { const from = r() * 4; for (let k = 0; k < 5; k++) { const x = from + k * 1.62, z = roadZ(x + x0) - 2.15; M.makeRotationY(-Math.atan2(roadDir(x + x0)[1], roadDir(x + x0)[0])); M.setPosition(x, height(x + x0, z), z); fences.setMatrixAt(fences.count++, M); } }
          const lx = 10.6 + r() * 2, lz = roadZ(lx + x0) - 1.75;
          lampPost.position.set(lx, height(lx + x0, lz), lz); at.set(lx + x0 + 0.42, lampPost.position.y + 1.6, lz + 0.35);
          for (const m of [plants, ...trunks, ...crowns, bushes, rocks, fences]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
        },
      });
    }

    this.ringMesh = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: flagstones(), alphaTest: 0.5 }));
    this.ringMesh.receiveShadow = true; this.ringMesh.visible = false;
    this.group.add(this.ringMesh, this.water());
  }

  private river!: THREE.Mesh;
  private water() {
    const m = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.93 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = wind; s.uniforms.uGlint = glint;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT;uniform vec3 uGlint;float gl;\n${GLSL_LAND}`)
        .replace('#include <color_fragment>', /* glsl */ `
          vec2 q=floor(vW.xz*vec2(9.,12.))/vec2(9.,12.);
          float f=abs(q.y-riverZ(q.x)), t=floor(uT*7.)/7.;
          float a=noise(q*vec2(1.1,3.2)+vec2(-t*.9,t*.2)), b=noise(q*vec2(2.3,5.)+vec2(-t*1.5,-t*.35));
          vec3 c=mix(vec3(.10,.42,.56),vec3(.03,.19,.36),smoothstep(2.2,.4,f));
          c=mix(c,vec3(.25,.66,.72),step(.62,a)*.6);
          float foam=step(2.05+a*.35,f)*step(.35,b);
          gl=step(.72,a*.5+b*.55);
          diffuseColor.rgb=mix(c,vec3(.8,.93,.92),foam*.75);`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uGlint*gl;');
    };
    this.river = new THREE.Mesh(new THREE.PlaneGeometry(CHUNK * COUNT, 10).rotateX(-Math.PI / 2), m);
    this.river.position.set(0, -0.62, -11); this.river.receiveShadow = true; this.river.frustumCulled = false;
    return this.river;
  }

  showRing(x: number | null) {
    this.ringMesh.visible = x !== null;
    this.posts.forEach((p, i) => { p.visible = x === null || Math.abs(this.lamps[i].x - x) > 5.2; });
    if (x === null) { ring.value.set(0, 0, 0); return; }
    const z = roadZ(x);
    this.ringMesh.position.set(x, 0.13, z);
    ring.value.set(x, z, 4.35);
  }

  update(x: number, t: number, night: number, sun: THREE.Color) {
    wind.value = t;
    const first = Math.floor(x / CHUNK) - 3;
    // At most one chunk per frame after the first fill, so walking never hitches.
    const cold = Number.isNaN(this.chunks[0].i);
    for (let i = first; i < first + COUNT; i++) {
      if (this.chunks.some((c) => c.i === i)) continue;
      this.chunks.find((c) => !(c.i >= first && c.i < first + COUNT))!.fill(i);
      if (!cold) break;
    }
    this.river.position.x = x;
    glint.value.copy(sun).multiplyScalar(1.5 * (1 - night) + 0.12);
    this.windows.emissiveIntensity = 0.12 + night * 1.9;
    this.lampMat.color.setRGB(1, 0.66, 0.3).multiplyScalar(0.8 + night * 2.6);
    this.halo.opacity = 0.08 + night * 0.62;
  }
}
