import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RegionId } from '../sim/data';
import { type Item, model } from './models';
import { LOOKS, type Look } from './regions';
import { Pour } from './scenery';
import { CALM, type Glim, HEAD, LIGHT, MIST, STRIP, type Shade, TAIL, TILE, env, layer, lightMap, scenery } from './surface';
import { RoadShade, SHADE, useNook } from './shade';
import { leafCard, plantAtlas, rng, softGlow } from './textures';

/* The underworld is one endless road along +x, built from recycled chunks. The same height and road
   formulas exist twice, in TypeScript for placement and in GLSL for the pixel ground. */

export const roadZ = (x: number) => 1.5 * Math.sin(x * 0.12) + 0.5 * Math.sin(x * 0.27 + 1);
/** Which way the road runs here, as [x, z] of length one. */
export const roadDir = (x: number): [number, number] => { const m = 0.18 * Math.cos(x * 0.12) + 0.135 * Math.cos(x * 0.27 + 1), l = Math.hypot(1, m); return [1 / l, m / l]; };
const riverZ = (x: number) => -11 + 1.3 * Math.sin(x * 0.09 + 2);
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

export const ring = env.uRing;
const CHUNK = 14, COUNT = STRIP.len / CHUNK, PLANTS = 5200, CORNERS = 90000;

type Tone = Record<'uDirt' | 'uMoss' | 'uRock' | 'uPaving', { value: THREE.Color }> & Record<'uPave' | 'uWide', { value: number }>;
const LAND = /* glsl */ `
float roadZ(float x){return 1.5*sin(x*.12)+.5*sin(x*.27+1.);}
float riverZ(float x){return -11.+1.3*sin(x*.09+2.);}
`;
/** The ground picks one surface for every texel, by height and by a ragged edge, so there is never a soft smear between two. */
function groundMaterial(tone: Tone) {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env, tone);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `${HEAD}varying vec3 vWN;uniform vec3 uDirt,uMoss,uRock,uPaving;uniform float uPave,uWide;uniform vec3 uStandA,uStandB;${LAND}
float sh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec4 big=texture2D(uCloud,vW.xz*.036),fine=texture2D(uCloud,vW.xz*.31);
        float rag=(fine.r-.5)*1.1+(fine.b-.5)*.5,off=abs(vW.z-roadZ(vW.x));
        vec2 flat2=vec2(vW.x,vW.z-roadZ(vW.x))/${TILE}.,wall=vec2(vW.x*.9+vW.z*.35,vW.y)/${TILE}.;
        // the paving, and how much of it is left
        vec4 pv=texture(uSkin,vec3(flat2,${layer('flag')}.));
        float worn=uPave+(big.g-.5)*.9+(fine.g-.5)*.35-smoothstep(uWide-.7,uWide+.5,off+rag*.5)*1.6;
        float paved=step(.5-pv.a*.42,worn);
        float steep=step(1.25,vW.y+rag*.9),green=step(.52,big.r*.75+fine.g*.3+smoothstep(uWide,uWide+2.5,off)*.22);
        float bank=1.-step(-.42,vW.y+rag*.35);green*=1.-bank;
        float lay=mix(green>.5?${layer('moss')}.:${layer('dirt')}.,${layer('rock')}.,steep);
        vec3 at=vec3(steep>.5?wall:flat2*1.13+.37,lay);
        vec4 un=texture(uSkin,at),sl=texture(uSlope,at),ps=texture(uSlope,vec3(flat2,${layer('flag')}.));
        vec4 pv0=pv;
        ${CALM(`${layer('flag')}.`, `vec3(flat2,${layer('flag')}.)`, 'pv', 'ps')}${CALM('lay', 'at', 'un', 'sl')}
        // in the clear look a stone is one flat shape: which stone this is, and where its middle lies, by the same sums that painted it
        vec3 lW=vW;float stone=uClear*paved*(1.-steep),mid=big.b;
        if(stone>.5){vec2 P=fract(flat2);float r=floor((P.y+.022*sin(P.y*18.85))*10.),n=7.+floor(sh(vec2(r,7.))*1.99),hx=sh(vec2(r,3.)),c=floor(P.x*n+hx),id=sh(vec2(mod(c,n)+r*17.,5.));
          vec2 o=vec2((c+.5-hx)/n,(r+.5)/10.);o.y-=.022*sin(o.y*18.85);o=(o-P)*${TILE}.;lW=vec3(vW.x+o.x,vW.y,vW.z+o.y+roadZ(vW.x+o.x)-roadZ(vW.x));
          mid=texture2D(uCloud,lW.xz*.036).b;
          // the mess is painted on, never worked out from the light, so it stays where it is however he and his lamp move: wear in flat patches,
          // pale where feet have been, dirt drifted across from one stone to the next, and joints that are choked in places
          vec3 at0=vec3(flat2,${layer('flag')}.);float dev=dot(textureLod(uSkin,at0,2.3).rgb-textureLod(uSkin,at0,5.).rgb,vec3(.333))*3.;
          vec4 dr=texture2D(uCloud,vW.xz*.17+.31),dq=texture2D(uCloud,vW.xz*.62);float dirt=dr.r*.62+dq.g*.38+dev*.5,rub=dr.b*.55+dq.a*.45-dev*.55;
          float top=smoothstep(.14,.36,pv0.a);top=max(top,step(.56,dq.r*.6+dr.g*.4)*.72);
          float wear=.12*(step(.09,dev)-step(dev,-.09)-step(dev,-.24));
          pv.rgb=vec3(.55+.13*id)*mix(vec3(.95,1.,1.06),vec3(1.05,1.,.95),fract(id*7.3))*(1.+wear)*(1.+.16*step(rub,.42)+.10*step(rub,.34));
          pv.rgb=mix(pv.rgb,vec3(.42,.39,.34)*(1.+wear*.7),step(.58,dirt)*.5+step(.65,dirt)*.3);
          pv.rgb*=mix(.58,1.,top);pv.a=pv0.a;ps.xy=mix(ps.xy,vec2(.5),.8);}
        paved*=1.-steep;vec4 slope=mix(sl,ps,paved);vec3 px=mix(un.rgb,pv.rgb,paved);
        vec3 hue=mix(mix(mix(uDirt,uMoss,green),uRock,steep),uPaving,paved);
        // moss creeps along the joints of the paving
        hue=mix(hue,uMoss*1.1,paved*step(pv.a,.24+.3*big.r)*.8);
        vec3 alb=px*px*2.6*hue*(.72+.56*mid);alb*=mix(1.,.55,bank);
        // stones close to the fight go a step darker, each as a whole
        {float k=max(smoothstep(uStandA.z,uStandA.z*.4,length(lW.xz-uStandA.xy)),smoothstep(uStandB.z,uStandB.z*.4,length(lW.xz-uStandB.xy)));alb*=1.-.42*k*uClear*(uStandA.z>0.?1.:0.);}diffuseColor.rgb=alb;`)
      .replace('#include <normal_fragment_maps>', `vec2 bump=slope.xy*2.-1.;vec3 gn=normalize(vWN);
        vec3 wn=normalize(gn+mix(vec3(bump.x,0.,-bump.y),vec3(bump.x,bump.y,0.),steep));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
      .replace('#include <opaque_fragment>', `float shine=(paved>.5?.5:bank>.5?.9:.16)*(.2+uWet+smoothstep(.62,.8,big.a)*.5)*px.g;${TAIL.replaceAll('vWN', 'v_N').replaceAll('AT vW', 'AT v_P').replaceAll('vW', 'lW').replaceAll('v_N', 'vWN').replaceAll('v_P', 'vW')}
        #include <opaque_fragment>
        gl_FragColor.a=mix(1.,.9,uClear);`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('vec3 geometryPosition = - vViewPosition;', 'vec3 geometryPosition = - vViewPosition + (viewMatrix*vec4(lW-vW,0.)).xyz;'));
  };
  return m;
}

/** Light on things too small to have a side: taken once per corner. */
const VERT_LIGHT = `${LIGHT}${SHADE}uniform float uT;varying vec3 vGlow,vW;`, FRAG_LIGHT = `${LIGHT}${MIST}varying vec3 vGlow,vW;`;
const leafy = (s: { fragmentShader: string }) => {
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_LIGHT}`)
    // back faces would flip the up-facing normal and turn half of the blades black
    .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    .replace('#include <opaque_fragment>', 'outgoingLight=misty(outgoingLight+diffuseColor.rgb*vGlow*.8,vW,vGlow);\n#include <opaque_fragment>');
};
function plantMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: plantAtlas(), alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float tile;uniform vec3 uRing;${VERT_LIGHT}`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x=(vMapUv.x+tile)/8.;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', /* glsl */ `vec3 transformed=position;
        vec3 ip=instanceMatrix[3].xyz;vec2 wp=(modelMatrix*vec4(ip,1.)).xz;
        float sway=sin(uT*1.3+ip.x*.6+ip.z*.4)*.05+sin(uT*3.1+ip.x*1.9)*.018;
        transformed.x+=sway*position.y*2.;
        transformed*=step(uRing.z,distance(wp,uRing.xy));
        vec4 lm=lightAt(wp);vGlow=burn(lm.rgb)*(.35+position.y*1.2);vW=(modelMatrix*vec4(ip+transformed,1.)).xyz;`)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=mix(.62,1.04,clamp(position.y*2.1,0.,1.))*mix(dusk(hemmed((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz+vec3(0.,.12,0.),vec3(0.,1.,0.))),vec3(1.),clamp(position.y,0.,1.)*.6);');
    leafy(s);
  };
  return m;
}
function leafMaterial(map: THREE.Texture) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uRing;${VERT_LIGHT}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.x+=sin(uT*1.1+position.y*2.+position.z*3.+instanceMatrix[3].x)*.03;
        transformed*=step(uRing.z+.6,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,uRing.xy));vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vGlow=burn(lightAt(vW.xz).rgb)*.8;`);
    leafy(s);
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


const rgb = (h: string) => new THREE.Color('#' + h);

/** Lays one stretch of road. at: measured from the start of the stretch. */
interface PutOpts { s?: number; sy?: number; turn?: number; lean?: number; tilt?: number; y?: number; kerb?: boolean; glow?: number }
interface Pen { x0: number; r: () => number; i: number; put(id: Item, x: number, z: number, o?: PutOpts): void; edge(x: number, off: number): number; pick<T>(a: readonly T[]): T }
/** The Merchant reaches a person's belly button, so whatever people made for themselves is too big for him. */
const PEOPLE: Partial<Record<Item, number>> = { house0: 2.1, house1: 2.1, house2: 2.2, bookcase: 1.05, barrel: 1.1, crate: 1.1, stores0: 1.1, stores1: 1.1, post: 1.1, ladder: 1.1, grave1: 1.1 };
const facing = (r: () => number, k = 0.35) => (r() - 0.5) * k;

/* The rules of a layout: the side towards the camera stays low, the kerb is busy, the middle distance carries one thing
   worth looking at every seven units, and something enormous stands at the back. */
const DRESS: Record<RegionId, (p: Pen) => void> = {
  chapel({ put, edge, r, i, pick }) {
    if (i % 2 === 0) put('cathedral', 7, -15.6, { y: -0.6, turn: facing(r, 0.12) }); else { put('colossus', 3 + r() * 3, -15.2, { y: -0.8, turn: 0.15 }); put('bay', 11, -15.4, { s: 1.35, y: -0.5 }); }
    // the nave: columns at a steady pace, and something being kept between them
    put('gothic', 0.8, -5.9); put('gothic', 7.8, -5.9, { turn: 0.4 }); put(r() < 0.75 ? 'gothic' : 'stump', 4.3, -9.0, { s: 1.1 }); put('gothic', 11.3, -9.0, { s: 1.1 });
    const show: Item[] = i % 2 ? ['skulls', 'desk', 'collector'] : ['bookcase', 'tomb', 'skulls2'];
    [4.3, 11.3].forEach((x, k) => { const id = show[(Math.abs(i) + k) % 3]; put(id, x, edge(x, id === 'desk' || id === 'tomb' ? -3.5 : -4.1), { turn: id === 'tomb' ? 1.2 + facing(r) : facing(r, 0.3) }); });
    put(pick(['bay', 'ruin'] as const), 4.3, -7.3); put('flag', 7.8, -5.05, { s: 1.15, y: 1.4 }); if (r() < 0.6) put('flag', 0.8, -5.05, { s: 1.15, y: 1.4 });
    put('chandelier', 9.4, -3.9, { y: -0.2 + r() * 0.6 }); if (r() < 0.7) put('cage', 2.4, -4.6, { y: r() });
    for (const x of [2.2, 6.2, 9.8]) { const z = edge(x, -2.6 - r() * 0.5); put(pick(['candles0', 'candles1', 'grave0', 'grave2'] as const), x, z, { turn: facing(r), s: 0.9 + r() * 0.25 }); }
    for (let k = 0; k < 4; k++) put(pick(['grave0', 'grave1', 'grave2', 'grave0'] as const), r() * 14, -6.9 - r() * 1.6, { turn: facing(r, 0.8), tilt: facing(r, 0.3), lean: facing(r, 0.2) });
    if (r() < 0.6) put('standard', 13, edge(13, -2.7), { kerb: true });
  },
  undercroft({ put, edge, r, i, pick }) {
    if (i % 2 === 0) { put('aqueduct', 7, -15.4, { y: -1.2 }); put('house1', 2.5, -15.6, { y: 5.4, s: 0.95 }); put('house0', 9.8, -15.8, { y: 5.4, s: 0.95 }); } else { put('house0', 2, -15.2, { y: 0.2, s: 1.15 }); put('house1', 6.2, -16.2, { y: 1.8, s: 1.25 }); put('house2', 10.5, -15.0, { y: 0.1, s: 1.2 }); put('arches', 8, -19, { y: 4.4 }); }
    put('drowned', 1.4, -5.4); put('drowned', 8.4, -5.6, { turn: 0.5 }); put('drowned', 5, -10.4, { s: 1.15 }); put('drowned', 12, -10.8, { s: 1.15 });
    put('barge', 4.5 + r() * 1.5, -7.4, { y: -0.52, turn: 0.2 + facing(r) }); if (r() < 0.7) put('barge', 11.5, -9.2, { y: -0.52, turn: -0.35, s: 0.95 });
    const id = (['booth', 'crane', 'moonbay'] as const)[((i % 3) + 3) % 3]; put(id, 4.9, edge(4.9, id === 'booth' ? -3.6 : -4.3), { turn: id === 'crane' ? -0.15 : 0.1 });
    for (const x of [2.6, 7.2, 13]) { put('mooring', x, edge(x, -2.35), { kerb: true, turn: r() * 6 }); }
    put(pick(['stores0', 'stores1'] as const), 9.4, edge(9.4, -2.9), { turn: facing(r, 0.8) }); if (r() < 0.6) put('barrel', 1.2, edge(1.2, -2.6), { kerb: true });
    put('brazier', 11.6, -4.4, { y: -0.4 + r() * 0.5 }); if (r() < 0.6) put('grave1', 6.6, -5.2, { tilt: 0.25 }); put('candles1', 10.7, edge(10.7, -2.9));
  },
  pit({ put, edge, r, i, pick }) {
    if (i % 2 === 0) { put('winding', 4.5, -15.4, { y: -0.4, turn: 0.2 }); put('kiln', 11, -15.8, { y: -0.4, turn: 0.1 }); } else { put('kiln', 3, -15.6, { y: -0.3, turn: 0.2 }); put('trestle', 7.6, -15, { s: 1.7, y: -0.5 }); put('house2', 11.4, -15.2, { y: 0, s: 1.2 }); }
    put('trestle', 1.4, -5.6, { turn: facing(r, 0.4) }); put('trestle2', 8.6, -6.0, { turn: facing(r, 0.4) }); put('trestle', 12.4, -8.2, { s: 1.1, turn: 0.5 });
    const id = (['furnace', 'house2', 'hoard'] as const)[((i % 3) + 3) % 3]; put(id, 5, id === 'hoard' ? edge(5, -3.6) : -5.5, { turn: 0.15 + facing(r, 0.2), s: id === 'hoard' ? 1.25 : 1 });
    const a = -Math.atan2(roadDir(p0(i) + 9)[1], roadDir(p0(i) + 9)[0]); put('rails', 9, edge(9, -3.0), { turn: a }); put('cart', 7.4 + r() * 3, edge(8.8, -3.0), { turn: a, y: 0.02 });
    put('slag0', 2.6, edge(2.6, -3.1), { s: 1.05, turn: r() * 6 }); put('slag1', 12.6, edge(12.6, -4.7), { s: 1.3, turn: r() * 6 }); put('ladder', 6.6, -7.2, { s: 1.1, y: 0.1 });
    put('brazier', 10.8, -4.6, { y: r() * 0.6 }); if (r() < 0.6) put('cage', 3.4, -4.4, { y: r() * 0.7 }); put(pick(['stores0', 'stores1', 'barrel'] as const), 13.4, edge(13.4, -2.8), { turn: facing(r) });
  },
  rootvault({ put, edge, r, i, pick }) {
    if (i % 2 === 0) { put('capBig', 3, -15.4, { y: -0.6 }); put('capBig', 8.6, -16.8, { y: 0.4, s: 1.25, turn: 2 }); put('arches', 9, -18.6, { y: 2.6 }); put('capBig', 12.4, -14.8, { y: -0.8, s: 0.7, turn: 4 }); } else { put('overhang0', 7, -15, { s: 2.3, y: -1 }); put('capBig', 4.5, -16.5, { y: 0, s: 0.95, turn: 1 }); put('capBig', 11.4, -15.2, { y: -0.5, s: 0.8, turn: 5 }); }
    if (((i % 3) + 3) % 3 === 1) put('king', 5, edge(5, -4.6), { turn: 0.25, s: 0.95 }); else { put(i % 2 ? 'overhang0' : 'overhang1', 5, -5.2, { turn: facing(r, 0.25) }); put('cap1', 4.6, -7.2, { turn: r() * 6 }); }
    put('root0', 9.6, -5.6, { turn: r() * 6, s: 0.95 }); put('root1', 0.6, -8.6, { turn: r() * 6, s: 1.15 }); if (r() < 0.6) put('ruin', 12.6, -7.4, { turn: -0.2 });
    put('cap0', 11.6, edge(11.6, -3.7), { turn: r() * 6 }); put('cap2', 12.5, edge(12.5, -3.0), { turn: r() * 6 }); put('cap2', 8, edge(8, -3.2), { turn: r() * 6, s: 1.2 }); put('cap1', 13.3, -6.4, { turn: r() * 6, s: 0.9 });
    for (const x of [1.8, 7, 10.2]) put(pick(['jar', 'tuft0', 'tuft1'] as const), x, edge(x, -2.5 - r() * 0.4), { s: 1.1 });
  },
};
const p0 = (i: number) => i * CHUNK;
/** What may lie between the camera and the road. */
const LOW = new Set<Item>(['rubble0', 'rubble1', 'rubble2', 'bones0', 'bones1', 'slag1', 'tuft0', 'tuft1']);

/** What drifts through the air of each region: rises like embers, falls like drips, or wanders like dust. */
const AIRS: Record<RegionId, { up: number; down: number; drift: number }> = { chapel: { up: 0.15, down: 0, drift: 0.7 }, undercroft: { up: 0, down: 0.4, drift: 0.35 }, pit: { up: 0.85, down: 0, drift: 0.15 }, rootvault: { up: 0.1, down: 0.05, drift: 0.85 } };

interface Chunk { i: number; region: RegionId; group: THREE.Group; pour: Pour; fill(i: number): void; build(i: number): Generator<void> }
/** Ground a work site wants for itself: nothing of ours stands there, except what is behind it. */
export interface Plot { x: number; r: number; back: number; pour?: Pour; alone?: boolean }

export class World {
  /** The region new ground is laid in. Ground already in sight stays what it was. */
  region: RegionId = 'chapel';
  /** 0..1, how lit the road's lamps are. */
  lampsLit = 1;
  readonly group = new THREE.Group();
  readonly lamps: THREE.Vector3[] = [];
  /** The soft shade where things meet, laid with every stretch. */
  readonly shade = new RoadShade(STRIP.len, CHUNK);
  private chunks: Chunk[] = [];
  private plot: Plot | null = null;
  private ringMesh: THREE.Mesh;

  constructor() {
    const world = this, plant = plantMaterial(), leaf = leafMaterial(leafCard());
    const quad = () => new THREE.PlaneGeometry(0.66, 0.66).translate(0, 0.3, 0), tuft = mergeGeometries([quad().rotateY(0.5), quad().rotateY(-0.7)]);
    const bush = foliage([[0, 0.35, 0, 0.6], [0.55, 0.28, 0.1, 0.45], [-0.5, 0.25, 0.1, 0.45]], 46, 0.5, 4);
    // Set by hand: the plants move when a chunk is reused, and a stale sphere would hide them.
    const bounds = new THREE.Sphere(new THREE.Vector3(CHUNK / 2, 3, -6), 19);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast: boolean, own: THREE.Group) => { const x = new THREE.InstancedMesh(g, m, n); x.castShadow = cast; x.receiveShadow = true; x.boundingSphere = bounds; own.add(x); return x; };
    const put = (m: THREE.InstancedMesh, x: number, y: number, z: number, s: number, turn: number, sy = s) => m.setMatrixAt(m.count++, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, turn), new THREE.Vector3(s, sy, s)));

    for (let n = 0; n < COUNT; n++) {
      const group = new THREE.Group(), land = new THREE.PlaneGeometry(CHUNK, 50, 28, 100).rotateX(-Math.PI / 2).translate(CHUNK / 2, 0, -7);
      const color = () => ({ value: new THREE.Color() }), tone: Tone = { uDirt: color(), uMoss: color(), uRock: color(), uPaving: color(), uPave: { value: 0 }, uWide: { value: 1.4 } };
      const floor = new THREE.Mesh(land, groundMaterial(tone)); floor.receiveShadow = true; group.add(floor);
      const pour = new Pour(CORNERS), stuff = new THREE.Mesh(pour.geometry, scenery); stuff.castShadow = stuff.receiveShadow = true; pour.geometry.boundingSphere = bounds; pour.shade(stuff); group.add(stuff);
      const own = tuft.clone(), tile = new THREE.InstancedBufferAttribute(new Float32Array(PLANTS), 1); own.setAttribute('tile', tile);
      const plants = inst(own, plant, PLANTS, false, group), bushes = inst(bush, leaf, 20, true, group);
      plants.setColorAt(0, C.set(0xffffff)); bushes.setColorAt(0, C);
      group.visible = false; /* bare until it is laid */ this.group.add(group);
      const at = new THREE.Vector3(); this.lamps.push(at);

      this.chunks.push({
        i: NaN, region: 'chapel', group, pour,
        fill(i) { for (const _ of this.build(i)); },
        // in three parts, so that laying a new stretch never takes long enough to be felt
        *build(i) {
          world.shade.drop(this.i); world.unshaded.delete(this.i); this.i = i; this.region = world.region; group.visible = false;
          const look: Look = LOOKS[this.region], x0 = i * CHUNK, r = rng(i * 7919 + 17), p = land.attributes.position, plot = world.plot;
          tone.uDirt.value.copy(rgb(look.dirt)); tone.uMoss.value.copy(rgb(look.moss)); tone.uRock.value.copy(rgb(look.rock)); tone.uPaving.value.copy(rgb(look.paving)); tone.uPave.value = look.pave; tone.uWide.value = look.wide;
          group.position.x = x0;
          for (let k = 0; k < p.count; k++) p.setY(k, height(p.getX(k) + x0, p.getZ(k)));
          p.needsUpdate = true; land.computeVertexNormals(); land.boundingSphere = bounds;

          yield;

          // scenery
          pour.clear();
          const stone = rgb(look.stone), taken: [number, number, number][] = [], edge = (x: number, off: number) => roadZ(x + x0) + off * (off < 0 ? look.verge : 1);
          const later: (() => void)[] = [], set = (id: Item, x: number, z: number, o: PutOpts = {}, behind = false) => {
            if (plot && Math.abs(x + x0 - plot.x) < plot.r && z > plot.back) return;
            const m = model(id), big = (o.s ?? 1) * (PEOPLE[id] ?? 1), foot = m.foot * big, { y, ...rest } = o;
            const far = z < -12.5; if (far && !behind) { later.push(() => set(id, x, z, o, true)); return; }
            // what hangs, floats or stands on the far ledges is given its own height; the rest stands on the ground
            pour.put(m, x, y !== undefined ? y : height(x + x0, z) - 0.04, z, x0, { ...rest, s: big, stone, kerb: !far });
            if (foot > 0.3) taken.push([x, z, foot]);
          };
          const free = (x: number, z: number, room: number) => taken.every(([a, b, f]) => Math.hypot(a - x, b - z) > f + room);
          const lx = 10.6 + r() * 1.6, lz = edge(lx, -1.9), ly = height(lx + x0, lz);
          set('post', lx, lz, { kerb: true, turn: 0.7 }); at.set(lx + x0 + 0.55, ly + 2.2, lz + 0.05);
          if (plot && Math.abs(lx + x0 - plot.x) < plot.r) at.x = 1e5;
          DRESS[this.region]({ x0, r, i, put: set, edge, pick: (a) => a[Math.floor(r() * a.length)] });
          // the kerb: posts and chains
          if (look.kerb) for (const side of [-2.05, 2.5]) if (r() < (side < 0 ? 0.8 : 0.5)) {
            const from = r() * 4, n = side < 0 ? 4 : 3;
            for (let k = 0; k < n; k++) { const x = from + k * 1.72, z = edge(x, side), d = roadDir(x + x0), a = -Math.atan2(d[1], d[0]); if (Math.abs(x - lx) < 0.6 && side < 0) continue; set('bollard', x, z, { turn: a, kerb: true, tilt: facing(r, 0.12) }); if (k < n - 1) set('chain', x, z, { turn: a, kerb: true }); }
          }
          // what has fallen, rolled or been left
          for (let k = 0; k < look.litter; k++) {
            const x = r() * CHUNK, front = k % 3 === 0, z = front ? edge(x, 2.9 + r() * 2.6) : edge(x, -2.5 - r() * 5), any = look.scraps[Math.floor(r() * look.scraps.length)] as Item, id = front && !LOW.has(any) ? 'rubble0' : any; // the camera is low: nothing on its side may reach his knees
            if (free(x, z, 0.35)) set(id, x, z, { turn: r() * 6.28, s: (front ? 0.55 : 0.85) + r() * (front ? 0.2 : 0.35) });
          }
          for (let k = 0; k < 4; k++) { const x = r() * CHUNK, z = riverZ(x + x0) + (k % 2 ? 2.4 : -2.7) + r() * 0.7; set(k % 2 ? 'boulder0' : 'boulder1', x, z, { turn: r() * 6.28, s: 0.6 + r() * 0.7 }); }
          for (let k = 0; k < look.teeth; k++) set(k % 2 ? 'teeth0' : 'teeth1', r() * CHUNK, -6.5 - r() * 8, { y: 0.4 + r() * 2, turn: r() * 6.28, s: 0.9 + r() * 0.4 });
          // the enormous things come last, so that the shadow lamp, which cannot reach them, can stop short
          pour.near(); for (const f of later) f();
          yield; yield* world.shade.lay(i, pour.geometry, height);
          pour.pour(); if (world.ringMesh.visible) pour.part(ring.value.x, ring.value.y, ring.value.z - 0.1);

          yield;

          // what grows
          plants.count = bushes.count = 0;
          const palette = look.leaf.map((c) => rgb(c).toArray()), blade = look.blades.map(rgb), flooded = look.flood * 0.36;
          for (let k = 0; plants.count < PLANTS * look.growth && k < PLANTS * 2; k++) {
            const x = r() * CHUNK, wx = x + x0, far = r() < 0.12, z = far ? -14.6 - r() * 7 : -8.6 + r() * 16.6, d = Math.abs(z - roadZ(wx));
            if (d < look.wide - 0.1 + r() * 0.6) continue;
            const y = height(wx, z);
            if (y < -0.38 + flooded || y > 1.7) continue;
            const patch = Math.sin(wx * 0.5 + 2) + Math.sin(z * 0.9 + wx * 0.27) + Math.sin(wx * 0.19 - z * 0.4), bloom = Math.sin(wx * 0.83 + z * 1.2) + Math.sin(wx * 0.41 - z * 0.7 + 3);
            if (patch < -0.7 && r() > 0.25) continue;
            if (!free(x, z, -0.1)) continue;
            // clumps of one kind, not a sprinkle of everything
            const kind = r(); let t = kind < 0.42 ? 0 : kind < 0.7 ? 1 : 6, lift = 0.75 + r() * 0.5;
            if (bloom > 1.55 && r() < 0.4) { t = bloom > 1.8 ? 5 : 7; lift = 0.95; } else if (patch > 1.3 && r() < 0.55) t = 2; else if (patch > 0.5 && bloom < -0.4 && r() < 0.6) t = r() < 0.6 ? 3 : 4;
            C.lerpColors(blade[0], blade[1], Math.min(1, Math.max(0, patch * 0.22 + 0.42 + (r() - 0.5) * 0.4)));
            if (t === 5 || t === 7) C.lerp(WHITE, 0.45); if (t === 2) C.lerp(STRAW, 0.5);
            tile.setX(plants.count, t); plants.setColorAt(plants.count, C);
            put(plants, x, y - 0.03, z, far ? 1.5 : 0.85 + r() * 0.35, r() * 3.1, lift * (d < look.wide + 0.8 ? 0.6 : 1) * (z > roadZ(wx) ? 0.55 : 1));
          }
          tile.needsUpdate = true;
          for (let k = 0; k < look.bushes; k++) {
            const x = r() * CHUNK, z = -3.4 - r() * 4.6, c = palette[Math.floor(r() * palette.length)], v = 0.85 + r() * 0.3;
            if (!free(x, z, 0.3) || (plot && Math.abs(x + x0 - plot.x) < plot.r)) continue;
            bushes.setColorAt(bushes.count, C.setRGB(c[0] * v, c[1] * v, c[2] * v)); put(bushes, x, height(x + x0, z), z, 0.7 + r() * 0.6, r() * 6.28);
          }
          for (const m of [plants, bushes]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
          world.shine(i); world.unshaded.add(i); group.visible = true;
        },
      });
    }

    this.ringMesh = this.arena(); this.ringMesh.visible = false;
    this.group.add(this.ringMesh, this.water(), this.halos(), this.motes());
  }

  /** The floor a boss stands on, with a kerb so that it is a place and not a picture of one. */
  private arena() {
    const top = new THREE.CircleGeometry(4.4, 48).rotateX(-Math.PI / 2), uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TILE, uv.getY(i) * TILE);
    const rim = new THREE.LatheGeometry([[4.38, 0.0], [4.42, 0.045], [4.6, 0.045], [4.66, 0.0], [4.7, -0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 56), ru = rim.attributes.uv; for (let i = 0; i < ru.count; i++) ru.setXY(i, ru.getX(i) * 28, ru.getY(i) * 0.75);
    const paint = (g: THREE.BufferGeometry, l: number) => { const n = g.attributes.position.count, s = new Uint8Array(n * 4), t = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { s[i * 4] = l; t.set([54, 53, 57, 255], i * 4); } g.setAttribute('skin', new THREE.BufferAttribute(s, 4)); g.setAttribute('tint', new THREE.BufferAttribute(t, 4, true)); return g; };
    const m = new THREE.Mesh(mergeGeometries([paint(top, layer('ring')), paint(rim, layer('ashlar'))]), scenery); m.receiveShadow = true; return m;
  }

  /** Whether something stood where a boss is now owed room. */
  private inRing(x: number, z: number) { const r = ring.value; return this.ringMesh?.visible && Math.hypot(x - r.x, z - r.y) < r.z + 0.6; }
  /** Lay the small lights of a stretch, and of the edges of its neighbours. */
  private shine(i: number) {
    const glims: Glim[] = [], shades: Shade[] = [], has = (k: number) => this.chunks.some((c) => c.i === k), x0 = i * CHUNK;
    if (!this.plot?.alone) for (const c of this.chunks) if (Math.abs(c.i - i) < 2) { glims.push(...c.pour.lights); shades.push(...c.pour.shades); }
    if (this.plot?.pour) { glims.push(...this.plot.pour.lights); shades.push(...this.plot.pour.shades); }
    const melt = LOOKS[this.chunks.find((c) => c.i === i)!.region].melt;
    if (melt && !this.plot?.alone) for (let k = 0; k < 8; k++) { const x = x0 + (k + 0.5) * 1.75; glims.push({ x, y: 0, z: riverZ(x), r: 4.6, k: 0.5 * melt, burn: 'flame' }); }
    const keep = (l: { x: number; z: number }) => !this.inRing(l.x, l.z);
    lightMap.relay(x0 - (has(i - 1) ? 5 : 0), x0 + CHUNK + (has(i + 1) ? 5 : 0), glims.filter(keep), shades.filter(keep));
    this.glowing = true;
  }

  // ---- glow in the air round every small light, all of it one draw
  private glow!: THREE.InstancedMesh; private glowing = false; private glowAt = new Float32Array(400 * 4);
  private halos() {
    const g = new THREE.PlaneGeometry(1, 1), kind = new THREE.InstancedBufferAttribute(this.glowAt, 4); g.setAttribute('at', kind);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { ...env, map: { value: softGlow() } },
      vertexShader: `attribute vec4 at;varying vec2 v;varying vec3 c;uniform vec3 uFlame,uLamp,uSpore;uniform float uT;void main(){v=uv;float k=floor(at.w),s=fract(at.w)*10.;c=k<.5?uFlame*.11:k<1.5?uLamp*.15:uSpore*.12;c*=1.+.12*sin(uT*9.+at.x*7.)*step(k,.5);vec4 p=viewMatrix*vec4(at.xyz,1.);p.xy+=position.xy*s;p.z+=.25;gl_Position=projectionMatrix*p;p.z+=s*.6;vec4 d=projectionMatrix*p;gl_Position.z=d.z/d.w*gl_Position.w;}`, // tested as if it hung nearer, or the floor would cut it off along a level line
      fragmentShader: 'varying vec2 v;varying vec3 c;uniform sampler2D map;void main(){gl_FragColor=vec4(c*texture2D(map,v).a,0.);}' }); // alpha belongs to the lens: it marks who is a figure
    this.glow = new THREE.InstancedMesh(g, m, 400); this.glow.frustumCulled = false; this.glow.count = 0; return this.glow;
  }
  private relight() {
    this.glowing = false; let n = 0; const at = this.glow.geometry.attributes.at as THREE.InstancedBufferAttribute;
    const each = (l: Glim) => { if (n < 400 && !this.inRing(l.x, l.z)) at.setXYZW(n++, l.x, l.y, l.z, (l.burn === 'flame' ? 0 : l.burn === 'lamp' ? 1 : 2) + Math.min(0.99, Math.min(l.r * 0.65, l.burn === 'lamp' ? 3 : 2.2) / 10)); };
    if (!this.plot?.alone) for (const c of this.chunks) c.pour.lights.forEach(each); this.plot?.pour?.lights.forEach(each);
    this.glow.count = n; at.needsUpdate = true;
  }

  // ---- what drifts through the air, moved entirely by the graphics chip
  private drift = { uAt: { value: new THREE.Vector3() }, uKind: { value: new THREE.Vector3() }, uDust: { value: new THREE.Color() } };
  private motes() {
    const n = 260, g = new THREE.PlaneGeometry(1, 1), s = new Float32Array(n * 4), r = rng(41); for (let i = 0; i < s.length; i++) s[i] = r(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...env, ...this.drift },
      vertexShader: `attribute vec4 seed;uniform vec3 uAt,uKind,uDust,uFlame,uSpore;uniform float uT;varying vec3 c;varying vec2 v;
        void main(){v=uv;float k=seed.w,up=step(k,uKind.x),down=step(uKind.x,k)*step(k,uKind.x+uKind.y),on=step(k,uKind.x+uKind.y+uKind.z);
          vec3 vel=mix(vec3(.18+seed.x*.2,.03,.05),vec3(.25,.55+seed.y*.9,.1),up);vel=mix(vel,vec3(0.,-5.5,0.),down);
          vec3 box=vec3(20.,6.5,16.),p=seed.xyz*box+vel*uT;p.x+=sin(uT*.8+seed.y*30.)*.4*(1.-down);p.z+=cos(uT*.6+seed.x*30.)*.3*(1.-down);
          p=mod(p-uAt+box*vec3(.5,0.,.62),box)-box*vec3(.5,0.,.62)+uAt;float h=(p.y-uAt.y)/box.y;
          float tw=.55+.45*sin(uT*(1.5+seed.x*3.)+seed.y*40.);vec2 size=mix(vec2(.018+.03*seed.x),vec2(.010,.22),down);
          c=mix(mix(uSpore*.55+uDust*.5,uFlame*1.1,up)*tw,uDust*.55,down)*on*smoothstep(0.,.08,h)*smoothstep(1.,.65,h);
          vec4 q=viewMatrix*vec4(p,1.);c*=smoothstep(4.,8.,-q.z)*smoothstep(26.,13.,-q.z);q.xy+=position.xy*size;gl_Position=projectionMatrix*q;}`,
      fragmentShader: 'varying vec3 c;varying vec2 v;void main(){gl_FragColor=vec4(c,1.);}' });
    const x = this.dustOf = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; return x;
  }
  private dustOf!: THREE.InstancedMesh;
  /** Half of what drifts through the air stays away during a fight. */
  hush(on: boolean) { this.dustOf.count = on ? 130 : 260; }

  private flood = { value: 0 }; private melt = { value: 0 }; private glint = { value: new THREE.Color() };
  private river!: THREE.Mesh;
  private water() {
    const m = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.95 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, env, { uGlint: this.glint, uFlood: this.flood, uMelt: this.melt });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `${HEAD}uniform float uFlood,uMelt;uniform vec3 uGlint;${LAND}`)
        .replace('#include <color_fragment>', /* glsl */ `
          vec2 q=floor(vW.xz*32.)/32.;float f=abs(q.y-riverZ(q.x)),t=floor(uT*10.)/10.;
          vec2 a1=q*vec2(.10,.24)+vec2(-t*.020,t*.004),a2=q*vec2(.21,.52)+vec2(-t*.034,-t*.010);
          vec4 n1=texture2D(uCloud,a1),n2=texture2D(uCloud,a2);
          // slope of the ripples
          vec2 rip=(vec2(texture2D(uCloud,a1+vec2(.012,0.)).r-n1.r,texture2D(uCloud,a1+vec2(0.,.024)).r-n1.r)+vec2(texture2D(uCloud,a2+vec2(.012,0.)).g-n2.g,texture2D(uCloud,a2+vec2(0.,.024)).g-n2.g)*.8)*2.6;
          vec3 wn=normalize(vec3(-rip.x,1.,-rip.y));vec4 slope=vec4(.5,.5,.5,1./1.2);
          vec3 alb=mix(vec3(.035,.13,.14),vec3(.008,.040,.055),smoothstep(2.4,.4,f)*(1.-uFlood*.6));alb+=vec3(.012,.05,.05)*smoothstep(.55,.8,n1.r);
          // where it meets the stone it turns white, in broken lines
          float foam=step(1.95+n1.r*.5,f)*step(.52,n2.r)*(1.-uFlood);alb=mix(alb,vec3(.30,.42,.40),foam*.7);
          // slag: a black skin, cracked, with the heat showing through
          float crust=smoothstep(.0,.07,abs(n1.g-.5)+abs(n2.r-.5)*.35);
          alb=mix(alb,vec3(.045,.03,.028)*(.6+n2.b),uMelt);diffuseColor.rgb=alb;`)
        .replace('#include <opaque_fragment>', /* glsl */ `
          float shine=.0;${TAIL.replace('normalize(vWN)', 'wn')}
          vec3 back=reflect(-V,wn);vec2 far=back.xz/max(.16,back.y);vec3 lights=vec3(0.);
          // each lamp again, drawn out towards the eye
          for(int i=1;i<4;i++){lights+=burn(pow(lightAt(vW.xz+far*(float(i)*.8)).rgb,vec3(1.9)));}
          lights/=1.+.9*max(lights.r,max(lights.g,lights.b));float fr=.05+.95*pow(1.-clamp(dot(V,wn),0.,1.),4.);
          outgoingLight+=(lights*.30+uMist*.3)*fr*(1.-uMelt)+uGlint*step(.93,n1.b*.5+n2.g*.62)*(1.-uMelt);
          outgoingLight+=uFlame*mix(.75,.008,crust)*vec3(1.,.34,.1)*uMelt*(.85+.15*sin(uT*1.3+vW.x));
          #include <opaque_fragment>`);
    };
    this.river = new THREE.Mesh(new THREE.PlaneGeometry(CHUNK * COUNT, 10).rotateX(-Math.PI / 2), m);
    this.river.position.set(0, -0.62, -11); this.river.receiveShadow = true; this.river.frustumCulled = false;
    return this.river;
  }

  /** Give a work site its ground, or take it back. Call enter with all after it. */
  host(plot: Plot | null) { this.plot = plot; }
  /** Light a site that stands in no region at all. */
  private lone() { const p = this.plot!; lightMap.relay(p.x - 14, p.x + 14, p.pour?.lights ?? [], p.pour?.shades ?? []); this.glowing = true; }
  /** clear: a patch with no plants or railings on it, and no ring either. */
  showRing(x: number | null, clear?: { x: number; z: number; r: number }) {
    this.ringMesh.visible = x !== null;
    if (x === null) ring.value.set(clear?.x ?? 0, clear?.z ?? 0, clear?.r ?? 0);
    else { const z = roadZ(x); this.ringMesh.position.set(x, 0.13, z); ring.value.set(x, z, 4.7); }
    const { x: a, y: b, z: r } = ring.value; for (const c of this.chunks) c.pour.part(a, b, x === null ? 0 : r - 0.1);
    const lo = Math.floor((a - 6) / CHUNK), hi = Math.floor((a + 6) / CHUNK), was = this.cleared;
    if (x !== null || was) for (const c of this.chunks) if ((x !== null && c.i >= lo && c.i <= hi) || (was && c.i >= was[0] && c.i <= was[1])) this.shine(c.i);
    this.cleared = x === null ? null : [lo, hi];
  }

  /** Lay everything beyond the next bend again, in the region's own ground. all: also what is in sight. */
  enter(id: RegionId, x: number, all = false) {
    if (id === this.region && !all) return;
    this.region = id; const here = Math.floor(x / CHUNK);
    for (const c of this.chunks) if (all || c.i > here + 1) c.i = NaN;
    if (all) { this.laying = null; this.flood.value = LOOKS[id].flood; this.melt.value = LOOKS[id].melt; }
  }
  /** The region under a point of the road. */
  regionAt(x: number) { return this.chunks.find((c) => c.i === Math.floor(x / CHUNK))?.region ?? this.region; }
  /** Room left in the fullest stretch, for tests. */
  get load() { return Math.max(...this.chunks.map((c) => c.pour.used)) / CORNERS; }

  update(x: number, t: number, night: number, sun: THREE.Color, spore: THREE.Color, mist: THREE.Color) {
    env.uT.value = t;
    const lit = this.lampsLit;
    if (this.plot?.alone) { if (!this.group.visible && !this.lonely) { this.lone(); this.lonely = true; } }
    else {
      this.lonely = false;
      const first = Math.floor(x / CHUNK) - 3, cold = this.chunks.every((c) => Number.isNaN(c.i));
      // After the first fill, one part of one chunk per frame, so walking never hitches.
      if (this.laying && this.laying.next().done) this.laying = null;
      const off = (i: number) => Math.abs(i - x / CHUNK + 0.5);
      for (const i of Array.from({ length: COUNT }, (_, k) => first + k).sort((a, b) => off(a) - off(b))) {
        if (this.chunks.some((c) => c.i === i)) continue;
        const c = this.chunks.find((c) => !(c.i >= first && c.i < first + COUNT))!;
        // what he starts among goes up at once, and the stretches either side of that over the next few pictures
        if (cold) { if (off(i) > IN_SIGHT) break; c.fill(i); this.sudden = true; continue; }
        if (!this.laying) { this.laying = c.build(i); this.laying.next(); }
        break;
      }
    }
    if (!this.plot?.alone) { useNook(this.shade.nook); if (this.group.visible) this.darken(x, this.sudden); this.sudden = false; }
    if (this.glowing) this.relight();
    const here = this.regionAt(x), look = LOOKS[here], air = AIRS[here], ease = (u: { value: number }, to: number) => { u.value += (to - u.value) * 0.02; };
    ease(this.flood, look.flood); ease(this.melt, look.melt); ease(env.uHaze, this.plot?.alone ? 0.05 : look.haze); ease(env.uWet, look.wet);
    const fl = this.flood.value;
    this.river.position.set(x, -0.62 + fl * 0.36, -11 + fl * 2.5); this.river.scale.z = 1 + fl * 1.1;
    this.glint.value.copy(sun).multiplyScalar(0.10 + 0.22 * lit);
    env.uFlame.value.setRGB(1, 0.52, 0.17).multiplyScalar(2.3 + Math.sin(t * 13) * 0.12 + Math.sin(t * 7.3) * 0.1);
    env.uLamp.value.setRGB(1, 0.62, 0.27).multiplyScalar(0.08 + lit * 2.4);
    env.uSpore.value.copy(spore).multiplyScalar(1.0 + night * 1.3 + Math.sin(t * 1.4) * 0.12);
    env.uMist.value.copy(mist).multiplyScalar(1.5);
    this.drift.uAt.value.set(x, -0.1, 0); this.drift.uKind.value.lerp(new THREE.Vector3(air.up, air.down, air.drift), 0.03); this.drift.uDust.value.copy(sun).multiplyScalar(0.32);
  }
  /** Stretches whose shade is still to be worked out. It is done a few thousandths of a second at a time, the nearest first. */
  private unshaded = new Set<number>(); private shading: Generator<void> | null = null;
  private darken(x: number, all: boolean) {
    const mid = x / CHUNK - 0.5, off = (i: number) => Math.abs(i - mid), end = performance.now() + 3;
    while (this.unshaded.size || this.shading) {
      if (!this.shading) { const i = [...this.unshaded].sort((a, b) => off(a) - off(b))[0]; if (all && off(i) > 1.2) return; this.unshaded.delete(i); this.shading = this.shade.shade(i); }
      if (this.shading.next().done) this.shading = null; if (!all && performance.now() > end) return;
    }
  }
  private laying: Generator<void> | null = null;
  /** Everything in sight is new, so its shade cannot wait. */ private sudden = false;
  private lonely = false; private cleared: [number, number] | null = null;
}
/** How many stretches from him can be in the picture as it opens. */
const IN_SIGHT = 2.1;
const WHITE = new THREE.Color(1, 1, 1), STRAW = rgb('8a7a4a');
