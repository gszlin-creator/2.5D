import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { SURFACE, type Tints } from './hide';
import type { Looks } from './goblin-gear';
import type { Ink } from './ink';
import { bake, FOOT, type Model as Creature, type Pose } from './rig';
import { Kit, type Model, Pour } from './scenery';
import { Cells } from './shade';
import { env, sceneryMaterial } from './surface';

/* What a scene seen through the Lens is made of: calm rock in big broken slabs, leaves that take light one by one, water
   that shows the lamps again, and figures that are solid, so the same lamps light them. */

type V = [number, number, number];
/** The colours of fire here, brighter than on the road, since the lens turns what is over 1 into glow. */
const fires = { uFlame: { value: new THREE.Color(5, 2.4, 0.7) }, uLamp: { value: new THREE.Color(5.4, 3.0, 1.1) }, uSpore: { value: new THREE.Color(0.3, 1.5, 1.2) } };

/** Scenery that keeps its pattern quiet, so that shape and light do the work, and that shines a little where it is damp. */
export const daub = (() => {
  const m = new THREE.MeshStandardMaterial({ fog: true, shadowSide: THREE.DoubleSide }), base = sceneryMaterial({ local: true }).onBeforeCompile;
  m.onBeforeCompile = (q, gl) => {
    base.call(m, q, gl); Object.assign(q.uniforms, fires);
    q.vertexShader = q.vertexShader.replace('vW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);', `
      #ifdef USE_INSTANCING
        vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
      #else
        vW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);
      #endif`);
    q.fragmentShader = q.fragmentShader
      .replace('// moss and dust settle on whatever lies flat', `if(vSkin.y<.5){float iron=step(7.5,vSkin.x)*step(vSkin.x,8.5),calm=vSkin.x>2.5&&vSkin.x<3.5?.78:vSkin.x<.5?.8:vSkin.x>19.5?0.:mix(.35,.6,iron);
          skinC=mix(skinC,textureLod(uSkin,vec3(vT,vSkin.x),5.),calm);slope=mix(slope,vec4(.5,.5,slope.z,.83),calm*mix(.92,.75,iron));
          // metal keeps its own colour and shows its dents and wear as flat patches of light and shade
          if(iron>.5){vec3 far=textureLod(uSkin,vec3(vT,vSkin.x),9.).rgb,fine=textureLod(uSkin,vec3(vT,vSkin.x),3.).rgb;float wear=dot(fine,vec3(.3,.6,.1))/max(dot(far,vec3(.3,.6,.1)),.02);skinC.rgb=far*mix(1.,clamp(floor(wear*4.+.5)/4.,.6,1.4),.5);}
          float m0=max(skinC.r,max(skinC.g,skinC.b));skinC.rgb*=mix(1.,(floor(m0*9.)+.5)/9./max(m0,.02),vSkin.x>15.5?.4:.8);}`)
      .replace('#include <roughnessmap_fragment>', `float gloss=uGloss[int(vSkin.x+.5)],damp=smoothstep(.45,.75,texture2D(uCloud,vW.xz*.11+vW.y*.07).r)*.8;
        float roughnessFactor=clamp(.92-gloss*.75-damp*(vWN.y>.6?.45:.05)-(slope.z-.5)*.2,.24,1.);diffuseColor.rgb*=1.-damp*.2;`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(gloss-.3,0.,.45);');
  };
  m.customProgramCacheKey = () => 'daub'; return m;
})();

export const poured = (k: Kit | Model, tint = STONE) => { const m = k instanceof Kit ? k.done() : k, p = new Pour(m.pos.length / 3); p.put(m, 0, 0, 0, 0, { stone: tint }); p.pour(); return p.geometry; };
export const STONE = new THREE.Color('#6f6a6c');
export interface Place { x?: number; y?: number; z?: number; turn?: number; lean?: number; tilt?: number; s?: number; tint?: THREE.Color; /** Things that glow, or are too far off to matter, throw none. */ shadow?: boolean }

/** Collects a scene that never moves and welds it into two meshes, one of which throws shadows. The camera stands still, so
    whatever faces away both from it and from its reflection is left out, and so is what no screen is big enough to show. */
export class Still {
  private all: { g: THREE.BufferGeometry; shadow: boolean }[] = [];
  put(k: Kit | Model, o: Place = {}) {
    const g = poured(k, o.tint), s = o.s ?? 1; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.lean ?? 0, o.turn ?? 0, o.tilt ?? 0)), new THREE.Vector3(s, s, s)));
    this.all.push({ g, shadow: o.shadow !== false }); return this;
  }
  /** eye: the camera in the scene's own space. mirror: height of the water, if there is any. */
  *done(eye: THREE.Vector3, mirror?: number): Generator<void, THREE.Group> {
    const out = new THREE.Group();
    // the soft shade where things meet comes with every room, without being asked for: `nook` is for whoever shows it
    const cells = new Cells(new THREE.Vector3(-9, -3, -9), new THREE.Vector3(11, 7, 4)); for (const { g } of this.all) yield* cells.stand(g); out.userData.nook = yield* cells.done();
    const eyes = mirror === undefined ? [eye] : [eye, new THREE.Vector3(eye.x, 2 * mirror - eye.y, eye.z)], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (const shadow of [true, false]) {
      const some = this.all.filter((x) => x.shadow === shadow); if (!some.length) continue;
      const total = some.reduce((q, { g }) => q + g.attributes.position.count, 0), geo = new THREE.BufferGeometry(), idx: number[] = []; let at = 0;
      for (const [name, size, Kind, norm] of [['position', 3, Float32Array, false], ['normal', 4, Int8Array, true], ['uv', 2, Float32Array, false], ['skin', 4, Uint8Array, false], ['tint', 4, Uint8Array, true]] as const) { const arr = new Kind(total * size); let i = 0; for (const { g } of some) { const q = g.attributes[name]; arr.set(q.array as never, i); i += q.array.length; } geo.setAttribute(name, new THREE.BufferAttribute(arr, size, norm)); }
      for (const { g } of some) {
        const p = g.attributes.position, ix = g.index!, r = g.drawRange, end = Math.min(ix.count, r.start + r.count);
        for (let i = r.start; i < end; i += 3) {
          const [q, w, e] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; a.fromBufferAttribute(p, q); b.fromBufferAttribute(p, w); c.fromBufferAttribute(p, e); n.copy(b).sub(a).cross(c.sub(a));
          if (p.getY(q) > 0) { let over = true; for (const j of [q, w, e]) { const k = eye.z / Math.max(0.1, eye.z - p.getZ(j)), X = eye.x + (p.getX(j) - eye.x) * k; if (X > -10 && X < 13 && eye.y + (p.getY(j) - eye.y) * k < 10) over = false; } if (over) continue; }
          if (eyes.some((v) => (v.x - a.x) * n.x + (v.y - a.y) * n.y + (v.z - a.z) * n.z > 0)) idx.push(q + at, w + at, e + at);
        }
        at += p.count; g.dispose(); yield;
      }
      geo.setIndex(idx); const m = new THREE.Mesh(geo, daub); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; out.add(m);
    }
    this.all = []; return out;
  }
}
/** Something that moves on its own. */
export const loosePart = (k: Kit, shadow = true) => { const m = new THREE.Mesh(poured(k), daub); m.castShadow = shadow; m.receiveShadow = true; return m; };

const hs = (x: number, y: number, z: number) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return q - Math.floor(q); }, sm = (t: number) => t * t * (3 - 2 * t), mix = (p: number, q: number, t: number) => p + (q - p) * t;
const vn = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = sm(x - i), b = sm(y - j), c = sm(z - k); return mix(mix(mix(hs(i, j, k), hs(i + 1, j, k), a), mix(hs(i, j + 1, k), hs(i + 1, j + 1, k), a), b), mix(mix(hs(i, j, k + 1), hs(i + 1, j, k + 1), a), mix(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), a), b), c); };
/** A ball of triangles, and for each corner the first one that stands at the same point. */
const balls = new Map<number, { g: THREE.BufferGeometry; first: Uint16Array }>();
function round(fine: number) {
  let b = balls.get(fine); if (b) return b; const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position, seen = new Map<string, number>(), first = new Uint16Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; if (!seen.has(k)) seen.set(k, i); first[i] = seen.get(k)!; }
  balls.set(fine, b = { g, first }); return b;
}
/** A lump of real rock: blocky, laid down in beds, split along them, with a crumbled edge. */
export function chip(r: number, x: number, y: number, z: number, seed: number, flat = 1, fine = r > 1.4 ? 8 : r > 0.55 ? 7 : 4) {
  const { g: base, first } = round(fine), g = base.clone(), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(hs(seed, 1, 2) * 0.5 - 0.25, hs(seed, 3, 4) * 6, hs(seed, 5, 6) * 0.6 - 0.3)), BED = 0.52, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    // corners at one point move as one, or the rock would come apart
    if (first[i] !== i) p.setXYZ(i, p.getX(first[i]), p.getY(first[i]), p.getZ(first[i]));
    else {
      v.fromBufferAttribute(p, i).multiplyScalar(1 / Math.pow(Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)), 0.72)); v.y *= flat; v.applyQuaternion(q).multiplyScalar(r * 0.92);
      const X = v.x + x, Y = v.y + y, Z = v.z + z, l = (Y + vn(X * 0.5, 3, Z * 0.5) * 0.5) / BED, bed = Math.floor(l), out = (hs(bed, 7, seed) - 0.5) * 0.26 + (Math.round(vn(X * 0.8 + seed, bed * 3.1, Z * 0.8) * 5) / 5 - 0.5) * 0.26, crack = Math.max(0, 1 - Math.abs(vn(X * 1.1 + 9, Y * 0.35 + seed, Z * 1.1) - 0.5) * 20) * 0.16, k = 1 + ((out + (l - bed < 0.13 ? -0.09 : 0) - crack) / Math.max(0.6, r)) * 0.8;
      p.setXYZ(i, v.x * k + x, Y, v.z * k + z);
    }
  }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), up = ay > ax && ay > az; for (let k = i; k < i + 3; k++) { uv[k * 2] = !up && ax > az ? p.getZ(k) : p.getX(k); uv[k * 2 + 1] = up ? p.getZ(k) : p.getY(k); } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** A clump of fronds. The draught moves them. down: hanging from a roof. */
export function fern(k: Kit, r: () => number, x: number, y: number, z: number, s: number, n = 9, c = '6f9a58', down = false) {
  const N = 5; for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.3 + r() * 0.6 - 0.3, l = (0.6 + r() * 0.4) * s, dx = Math.cos(a), dz = Math.sin(a), pos: number[] = [], uv: number[] = [], at = (u: number): V => [x + dx * l * u * 0.75, y + (down ? -l * u * 1.1 : l * (u * 1.15 - u * u * 0.8)), z + dz * l * u * 0.75];
    for (let j = 0; j < N; j++) for (const side of [-1, 1]) { const A = at(j / N), B = at((j + 0.9) / N), w = (0.12 - (0.085 * j) / N) * s, C = [B[0] - dz * w * side, B[1] - 0.02 * s, B[2] + dx * w * side]; pos.push(...A, ...B, ...C, ...A, ...C, ...B); uv.push(0, 0, 0.1, 0, 0.1, 0.1, 0, 0, 0.1, 0.1, 0.1, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = g.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, m.getX(i) * 0.5 + dx * 0.2, 0.7, m.getZ(i) * 0.5 + 0.4); k.add('moss', g, { c, hang: 0.22 });
  }
}

/** Black water. It shows whatever stands over it, drawn out and broken; float is where the line goes in, and stir how hard it is being pulled. */
export class Water {
  readonly mesh: Reflector; readonly float = { value: new THREE.Vector2(1e3, 0) }; readonly stir = { value: 0 };
  constructor(y: number, tint: string) {
    const m = this.mesh = new Reflector(new THREE.PlaneGeometry(160, 120), { textureWidth: 8, textureHeight: 8, multisample: 0, shader: { name: 'water', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tint: { value: new THREE.Color(tint) } },
      vertexShader: 'uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse,uCloud;uniform vec3 tint;uniform vec2 float0;uniform float t,stir;varying vec4 q;varying vec3 w;
        void main(){vec2 u=q.xy/q.w,p=floor(w.xz*40.)/40.;
          float a=texture2D(uCloud,p*vec2(.10,.42)+vec2(t*.008,t*.003)).r-.5,b=texture2D(uCloud,p*vec2(.23,.95)+vec2(.3-t*.013,.3+t*.006)).g-.5;
          // rings walk out from the float
          float d=distance(w.xz*vec2(1.,1.5),float0*vec2(1.,1.5)),ring=sin(d*13.-t*(4.5+stir*9.))*exp(-d*(1.5-stir*.7))*(.35+stir*1.2);
          // they bend the picture only a little: more, and lamps from elsewhere jump out beside the float as sparks
          float pull=clamp(ring,-.35,.35);vec3 c=vec3(0.);float n=0.;for(int i=-6;i<=6;i++){float f=float(i),k=1.-abs(f)/8.;vec2 o=vec2((a*.9+b*.6)*.035+f*.0009+pull*.003,(b*.7+a)*.05+f*.0085+pull*.005)*1.15;c+=min(texture2D(tDiffuse,u+o).rgb,vec3(5.))*k;n+=k;}
          vec3 v=normalize(cameraPosition-w);float fr=.25+.75*pow(1.-clamp(v.y,0.,1.),3.);
          gl_FragColor=vec4(tint+c/n*.95*fr+smoothstep(.17,.3,a+b*.6)*tint*.8+max(0.,ring)*vec3(.10,.085,.06),1.);}` } });
    m.rotation.x = -Math.PI / 2; m.position.set(0, y, -20); const s = m.material as THREE.ShaderMaterial; Object.assign(s.uniforms, { uCloud: env.uCloud, t: env.uT, float0: this.float, stir: this.stir });
  }
  resize(w: number, h: number) { this.mesh.getRenderTarget().setSize(w, h); }
}

/** A shaft of light: a cone whose edges fade. */
export function shaft(c: string, k: number, a: V, b: V, r0: number, r1: number) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), 32, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(0.5); g.translate(A.x, A.y, A.z);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(k) }, n: env.uCloud, t: env.uT },
    vertexShader: 'varying vec3 N,V,w;varying vec2 u;void main(){u=uv;N=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);V=normalize(-p.xyz);w=position;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 N,V,w;varying vec2 u;uniform vec3 c;uniform float t;uniform sampler2D n;void main(){float e=pow(abs(dot(normalize(N),normalize(V))),4.),q=texture2D(n,vec2(u.x*2.+t*.004,u.y*.12)).r*.7+texture2D(n,w.xy*.06+vec2(t*.005,-t*.007)).g*.6;gl_FragColor=vec4(c*e*q*smoothstep(0.,.5,1.-u.y)*smoothstep(0.,.6,u.y),1.);}' }));
}
/** Dust that catches the light, one or two pixels each. Water does not show it, or it would lie there as stray sparks. b: the box it drifts in, as x, y, z ranges. */
export function motes(n: number, b: [number, number, number, number, number, number], c: string, k: number, r: () => number) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([r(), r(), r()], i * 3); s.set([(0.45 + r() * 0.8) ** 2 * k, r()], i * 2); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { t: env.uT, c: { value: new THREE.Color(c) }, lo: { value: new THREE.Vector3(b[0], b[2], b[4]) }, hi: { value: new THREE.Vector3(b[1] - b[0], b[3] - b[2], b[5] - b[4]) } },
    vertexShader: 'attribute vec2 s;uniform float t;uniform vec3 lo,hi;varying float k;void main(){vec3 q=fract(position+vec3(t*(.006+.01*s.y),t*(.004+.012*s.y),0.));k=s.x*(.55+.45*sin(t*(.6+s.y)+s.y*40.))*smoothstep(0.,.12,q.x)*smoothstep(1.,.88,q.x)*smoothstep(0.,.12,q.y)*smoothstep(1.,.88,q.y);q=lo+q*hi;q.x+=sin(t*.5+s.y*30.)*.12;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_PointSize=1.;if(k<.6||cameraPosition.y<0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader: 'uniform vec3 c;varying float k;void main(){gl_FragColor=vec4(c*k,1.);}' })); m.frustumCulled = false; return m;
}

/** What a figure is painted with. It writes a mark in the alpha channel, by which the lens knows to leave it nearly clean. */
function hideOf(rim: string, k: number, from: V, u: Tints, panes: number) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, fog: true, blending: THREE.NoBlending });
  m.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, { uFlash: u.flash, uTint: u.tint, uGone: u.gone, uGlow: u.glow, uPanes: { value: panes }, uRim: { value: new THREE.Color(rim).multiplyScalar(k) }, uFrom: { value: new THREE.Vector3(...from).normalize() } });
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 color;attribute vec2 kind;varying vec3 c,p,on;varying vec2 k;').replace('#include <begin_vertex>', '#include <begin_vertex>\nc=color;k=kind;p=position;on=normal;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 c,p,on;varying vec2 k;uniform vec3 uRim,uFrom,uTint;uniform float uFlash,uGone,uGlow,uPanes;float hh(vec3 q){q=fract(q*.3183+vec3(.71,.113,.419));q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}${SURFACE}`)
      .replace('#include <color_fragment>', `if(uGone>0.&&hh(floor(p*16.))<uGone)discard;vec3 b=c;float q=hh(floor(p*9.+3.));if(k.x>2.5&&k.x<3.5)b*=.88+.2*q;else if(k.x<.5)b=mix(b,b*vec3(.86,.92,.78),step(.78,q));else b*=.96+.06*q;
        if(k.x>17.5){facing=on;panes=uPanes;b=worn(p,k.x,b);}
        {float l=dot(b,vec3(.3,.6,.1));b=min(max(mix(vec3(l),b,1.12),0.)*1.75,vec3(.95));}
        // amber lamps push green towards lime, so his skin starts out deeper and cooler than it should end up
        if(k.x>17.5&&k.x<18.5&&c.g>c.r)b*=vec3(.56,.76,.74);diffuseColor.rgb=b;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=k.x>3.5&&k.x<4.5?.35:.72;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=k.x>3.5&&k.x<4.5?.4:0.;')
      .replace('#include <opaque_fragment>', `if(k.x>4.5&&k.x<5.5)outgoingLight=c*vec3(4.,2.6,1.2);else{
          // light falls on him in a few flat steps, each with a clean pixel edge, cool where it is dark and warm where it is bright, and a thin cold edge from behind
          vec3 li=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.002));float L=max(max(li.r,max(li.g,li.b)),.02),s=floor(log2(L)/.85+.5),Q=exp2(s*.85);
          if(uPanes>2.)li=L*floor(li/L*4.+.5)/4.; // on a big body the colour of the light goes in steps too
          Q=max(Q,.75); // his dark side never sinks into the dark behind him
          outgoingLight+=diffuseColor.rgb*li*(Q/L*mix(vec3(.84,.92,1.2),vec3(1.06,1.,.9),clamp((s+2.)*.33,0.,1.))-1.);
          if(k.x<9.5||k.x>10.5)outgoingLight+=uRim*step(.42,pow(1.-clamp(normal.z,0.,1.),2.4)*max(0.,dot(normal,uFrom)*.6+.4))*(.05+diffuseColor.rgb*.8);}
        outgoingLight=mix(outgoingLight+diffuseColor.rgb*uGlow*.12,uTint*(.25+1.1*max(diffuseColor.r,diffuseColor.g)),uFlash);if(uGone>0.&&hh(floor(p*16.))<uGone+.07)outgoingLight+=vec3(2.2,1.1,.3);
        #include <opaque_fragment>
        gl_FragColor.a=.25;`);
  };
  m.customProgramCacheKey = () => 'figure'; return m;
}
/** A figure that stands in the scene as a solid thing. rim: the colour of the cold light behind it, how strong, and from where as the camera sees it. */
export class Figure {
  readonly group = new THREE.Group(); readonly mesh = this.group; readonly tall: number;
  readonly u: Tints = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, gone: { value: 0 }, glow: { value: 0 } }; private hide: THREE.MeshStandardMaterial; private tip: THREE.Object3D | undefined; private hand: THREE.Object3D | undefined;
  constructor(private model: Creature, rim = '#2f8f94', k = 1.1, from: V = [0.2, 0.9, 0]) {
    this.hide = hideOf(rim, k, from, this.u, (model.root.userData.panes as number | undefined) ?? 1.7); this.tall = (model.h - FOOT) * 0.85; if (model.root.userData.ink) model.root.userData.ink = { ...model.root.userData.ink, hair: true } satisfies Ink; bake(model.root, this.hide); this.group.add(model.root); this.group.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.ink) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    this.tip = model.root.getObjectByName('tip'); this.hand = model.root.getObjectByName('palm');
  }
  pose(turn: number, p: Pose) { this.group.rotation.y = turn; this.model.pose(p); }
  /** Put this weapon in his hand. */
  hold(id: string) { this.model.hold?.(id); }
  /** Show what his gear has earned him. */
  wear(got: Looks) { this.model.wear?.(got, this.hide); }
  flash(c: number, k = 0.85) { this.u.tint.value.set(c); this.u.flash.value = k; }
  /** Where something he holds up would be. */
  palm(v: THREE.Vector3) { if (this.hand) { this.group.updateMatrixWorld(true); this.hand.getWorldPosition(v); } }
  /** The end of his rod, if he holds one. */
  rodEnd(v: THREE.Vector3) { if (!this.tip) return null; this.group.updateMatrixWorld(true); return this.tip.getWorldPosition(v); }
}
