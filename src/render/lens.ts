import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { env } from './surface';

/* The picture as a photograph made of pixels. The whole scene, the Merchant included, is drawn on one coarse grid, and
   everything the lens does to it (haze round lamps, shade in corners, focus, glow, film colour) happens on that same grid.
   Last, a painter's hand breaks the colour into dabs, warm beside cool, tight near him and looser far off.
   Only whole pixels are ever enlarged, so nothing on screen is smooth. */

/** A lamp as the air round it sees it. k is how thick the haze looks. */
export interface Burning { p: THREE.Vector3; c: THREE.Color; k: number }
export interface View {
  /** The camera stands still. at: where his feet go in the part of the screen left free by the controls, 0..1 from the top left. */
  eye: THREE.Vector3; aim: THREE.Vector3; fov: number; at: readonly [number, number];
  /** How many units have to fit across and up the free part of the screen. */
  room: readonly [number, number];
  back: THREE.Color; fog: THREE.FogExp2; lamps: Burning[];
  /** Distance that is sharp, how far in front of and behind it stays so (as a share of it), and how wide the blur opens far off. */
  focus: number; near: number; far: number; blur: number;
  /** How thick the air is, and the cold mist lying low and far back. */
  air: number; mist: THREE.Color; mistK: number;
  /** How soon the dabs loosen behind him. */
  loose: number; exposure: number;
}
/** The picture's grid: canvas size in device pixels, and how many of those make one of ours. */
export interface Grid { w: number; h: number; px: number }

const LAMPS = 8, LEVELS = 6;
const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DIST = 'uniform sampler2D tD;uniform float near,far;float dist(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}';
type U = Record<string, THREE.IUniform>;
const pass = (uniforms: U, frag: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `varying vec2 v;${frag}`, depthTest: false, depthWrite: false });

export class Lens {
  private quad = new FullScreenQuad();
  private raw: THREE.WebGLRenderTarget; private air: THREE.WebGLRenderTarget; private soft: THREE.WebGLRenderTarget; private tmp: THREE.WebGLRenderTarget; private pix: THREE.WebGLRenderTarget;
  private down: THREE.WebGLRenderTarget[]; private up: THREE.WebGLRenderTarget[];
  private grid: Grid = { w: 4, h: 4, px: 4 };
  private z: U = { tD: { value: null }, near: { value: 1 }, far: { value: 1 }, px: { value: new THREE.Vector2() }, focus: { value: 17 }, deadN: { value: 0.09 }, deadF: { value: 0.2 }, wide: { value: 0.4 } };
  private lit: U = { n: { value: 0 }, P: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, C: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) } };
  private mAir: THREE.ShaderMaterial; private mBlur: THREE.ShaderMaterial; private mEven: THREE.ShaderMaterial; private mDown: THREE.ShaderMaterial; private mUp: THREE.ShaderMaterial; private mFilm: THREE.ShaderMaterial; private mShow: THREE.ShaderMaterial;

  constructor(private gl: THREE.WebGLRenderer) {
    const hard = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const, half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.raw = new THREE.WebGLRenderTarget(4, 4, { ...hard, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
    const soft = () => new THREE.WebGLRenderTarget(4, 4, half); this.air = soft(); this.soft = soft(); this.tmp = soft();
    this.down = Array.from({ length: LEVELS + 1 }, soft); this.up = Array.from({ length: LEVELS }, soft);
    this.pix = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.z.tD.value = this.raw.depthTexture; const { z, lit } = this;

    // Shade gathers in corners, light falls into flat steps, and the haze round each lamp is worked out exactly along the
    // line of sight, cut off by whatever stands in the way.
    this.mAir = pass({ ...z, ...lit, tC: { value: this.raw.texture }, uCloud: env.uCloud, eye: { value: new THREE.Vector4() }, inv: { value: new THREE.Matrix4() }, dens: { value: 0.02 }, mist: { value: new THREE.Color() }, mistK: { value: 0 }, t: env.uT }, `${DIST}
      uniform sampler2D tC,uCloud;uniform vec3 P[${LAMPS}],C[${LAMPS}],mist;uniform int n;uniform vec2 px;uniform vec4 eye;uniform mat4 inv;uniform float focus,dens,mistK,t;
      void main(){
        vec3 c=texture2D(tC,v).rgb;float d=dist(v);vec2 q=(v*2.-1.+eye.zw)/eye.xy;vec3 r=vec3(q,-1.);
        float close=smoothstep(focus+5.2,focus+4.2,d);
        if(close>0.){vec3 m=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;m+=log(texture2D(tC,v+vec2(cos(a),sin(a))*px*1.3).rgb+.01);}vec3 l=log(c+.01);c=max(vec3(0.),exp(l+clamp(l-m/8.,-.6,.6)*.28*close)-.01);}
        {float s=0.,ig=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));vec2 R=.275/d*eye.xy;
         for(int i=0;i<16;i++){float a=(float(i)+ig)*2.39996,k=sqrt((float(i)+.5)/16.),e=d-dist(v+vec2(cos(a),sin(a))*k*R);s+=smoothstep(.03,.25,e)*(1.-smoothstep(.6,1.6,e));}
         c*=mix(vec3(1.),vec3(.22,.2,.26),clamp(s/16.*1.7,0.,1.)*.85);}
        {float lum=max(dot(c,vec3(.3,.55,.15)),1e-4),e=log2(lum),s=(floor(e/.8)+.5)*.8,w=close*(1.-smoothstep(1.2,2.4,lum));if(texture2D(tC,v).a<.75)w*=.35;c*=mix(1.,exp2(s-e),w);vec3 h=c/max(lum,1e-4);c=mix(c,floor(c/max(exp2(s),1e-4)*5.+.5)/5.*exp2(s),w*.35);}
        {float m=d;m=min(m,min(min(dist(v+vec2(0.,px.y)),dist(v-vec2(0.,px.y))),min(dist(v+vec2(px.x,0.)),dist(v-vec2(px.x,0.)))));c*=mix(1.,.62,smoothstep(.35,.9,d-m)*step(d,30.)*.85);}
        float L=length(r);vec3 u=r/L,g=vec3(0.);float D=min(d*L,90.),s0=min(D,focus+1.5);
        for(int i=0;i<${LAMPS};i++){if(i>=n)break;float b=dot(P[i],u),h=sqrt(max(dot(P[i],P[i])-b*b,.03));
          float I=((atan((D-b)/h)-atan((s0-b)/h))+.5*(atan((s0-b)/h)+atan(b/h)))/h;vec3 w=(inv*vec4(u*clamp(b,0.,D),1.)).xyz;
          float cloud=.55+.9*texture2D(uCloud,w.xy*.09+vec2(w.z*.05+t*.006,t*.002)).r*texture2D(uCloud,w.xy*.21+vec2(.3-t*.009,.3)).g*2.;g+=C[i]*I*dens*cloud*smoothstep(26.,0.,h);}
        vec3 w=(inv*vec4(r*d,1.)).xyz;float low=exp(-max(0.,w.y+.4)*.5)*smoothstep(12.,34.,d)*(.4+texture2D(uCloud,w.xz*.04+vec2(t*.004,0.)).r);
        gl_FragColor=vec4(c+g+mist*mistK*low,1.);}`);

    // Out of focus, small bright things open into round discs. A sharp thing in front never smears over what is behind it.
    const COC = 'uniform vec2 px;uniform float focus,deadN,deadF,wide;const float R=7.5;';
    this.mBlur = pass({ ...z, tC: { value: this.air.texture } }, `${DIST}${COC}uniform sampler2D tC;
      float coc(float d){float k=(d-focus)/d;return min(R*(k>0.?wide:1.),max(0.,k>0.?k-deadF:-k-deadN)*2.*R);}
      void main(){float d0=dist(v),c0=coc(d0);vec3 s=texture2D(tC,v).rgb;float w=1.;
        for(int i=1;i<64;i++){float r=sqrt(float(i)/64.)*R,a=float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*r*px;float d=dist(q),c=coc(d);if(d>d0)c=min(c,c0*1.3);
          float k=smoothstep(r-1.,r+1.,c);if(k<=0.)continue;vec3 e=min(texture2D(tC,q).rgb,vec3(7.));k*=1.+.35*min(4.,max(e.r,e.b));s+=e*k;w+=k;}
        gl_FragColor=vec4(s/w,1.);}`);
    this.mEven = pass({ ...z, tC: { value: this.tmp.texture } }, `${DIST}${COC}uniform sampler2D tC;
      void main(){float k=(dist(v)-focus)/dist(v),c0=min(1.2,min(R,max(0.,k>0.?k-deadF:-k-.07)*2.*R)*.3);vec3 s=texture2D(tC,v).rgb;
        for(int i=0;i<8;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/8.)*c0;s+=texture2D(tC,v+vec2(cos(a),sin(a))*r*px).rgb;}gl_FragColor=vec4(s/9.,1.);}`);

    // Glow in seven sizes at once: a hot heart, a halo, and a breath across the whole picture.
    this.mDown = pass({ t: { value: null }, p: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t;uniform vec2 p;uniform float first;
      vec3 g(vec2 o){vec3 c=texture2D(t,v+o*p).rgb;if(first>.5)c=min(c,vec3(12.))*smoothstep(.35,1.6,max(c.r,max(c.g,c.b)));return c;}
      void main(){vec3 c=g(vec2(0.))*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708+.785;c+=g(vec2(cos(a),sin(a))*1.6);c+=g(vec2(cos(a+.785),sin(a+.785))*2.2);}gl_FragColor=vec4(c/12.,1.);}`);
    this.mUp = pass({ a: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() } }, `uniform sampler2D a,b;uniform vec2 p;
      void main(){vec3 c=texture2D(b,v).rgb*4.;for(int i=0;i<8;i++){float q=float(i)*.785;c+=texture2D(b,v+vec2(cos(q),sin(q))*p*1.2).rgb;}gl_FragColor=vec4(texture2D(a,v).rgb+c/12.*.92,1.);}`);

    // Old glass, film, and then the painter's hand.
    this.mFilm = pass({ ...z, tM: { value: this.raw.texture }, tC: { value: this.soft.texture }, tB: { value: this.up[0].texture }, t2: { value: this.down[0].texture }, t3: { value: this.down[1].texture }, loose: { value: 7 }, ex: { value: 1 } }, `${DIST}
      uniform sampler2D tM,tC,tB,t2,t3;uniform vec2 px;uniform float focus,loose,ex;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      vec2 h2(vec2 p){return vec2(h(p),h(p+41.7));}
      vec3 photo(vec2 v){vec2 q=v-.5;float r2=dot(q*vec2(.7,1.),q*vec2(.7,1.));vec2 o=q*r2*.007;
        vec3 c=vec3(texture2D(tC,v+o).r,texture2D(tC,v).g,texture2D(tC,v-o).b);
        // a veil of light laid over a picture that is still sharp underneath
        vec3 wide=texture2D(tB,v).rgb;c+=wide*.095*vec3(1.02,.98,.92);
        // bright light goes through the film, bounces off the back and comes up again red
        vec3 hl=max(vec3(0.),texture2D(t2,v).rgb*.55+texture2D(t3,v).rgb*.45);c+=vec3(1.,.20,.05)*max(0.,max(hl.r,hl.g)-.02)*.34;
        c*=ex;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.2,.7,.1));c*=mix(vec3(.86,1.,1.10),vec3(1.06,1.,.92),smoothstep(.02,.6,l));
        float veil=.35+.65*smoothstep(0.,.35,dot(wide,vec3(.33)));c=c*(1.-.05*veil)+vec3(.020,.034,.040)*veil;
        return clamp(c*(1.-smoothstep(.08,.42,r2)*.55),0.,1.);}
      vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
      void main(){vec2 P=floor(gl_FragCoord.xy);float d=dist(v),k=(d-focus)/d,far=clamp(max(k-.13,-k-.08)*loose,0.,1.),who=texture2D(tM,v).a;
        // a dab: a small ragged patch of pixels that share one touch of the brush
        float S=far<.25?1.9:far<.7?2.:2.8;vec2 st=vec2(1./(1.+far*.7),1.),g=P*st/S,b=floor(g),best=P,id=P;float md=1e9;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c0=b+vec2(float(x),float(y)),s=c0+.5+(h2(c0+S*7.)-.5)*.9;float e=dot(g-s,g-s);if(e<md){md=e;best=s*S/st;id=c0+S*13.;}}
        vec2 uv=clamp((floor(best)+.5)*px,px,1.-px);if(far<.62||abs(dist(uv)-d)>max(.4,d*.03))uv=v;
        vec3 c=enc(photo(uv)),r=vec3(h(id+3.),h(id+11.),h(id+23.))-.5;float l=dot(c,vec3(.3,.6,.1)),a=mix(.42,.62,far)*(who<.75?.12:1.)*smoothstep(0.,.16,l)*(1.-smoothstep(.75,1.,l));
        // broken colour at one brightness: warm beside cool, rose beside green, and the eye mixes them back
        vec3 t=max(c+a*(vec3(.115,.0,-.125)*r.x*1.7+vec3(.075,-.055,.07)*r.y*1.6),0.);c=t*l/max(dot(t,vec3(.3,.6,.1)),.01)*(1.+a*.10*r.z);
        // a limited paintbox
        float q=max(c.r,max(c.g,c.b)),n=(floor(q*17.)+.5)/17.;c*=mix(1.,n/max(q,.03),.8);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
    this.mShow = pass({ t: { value: this.pix.texture } }, 'uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}');
  }

  /** Size of the picture in its own pixels. */
  get size(): [number, number] { return [Math.ceil(this.grid.w / this.grid.px), Math.ceil(this.grid.h / this.grid.px)]; }
  resize(g: Grid) {
    this.grid = g; const [w, h] = this.size; for (const t of [this.raw, this.air, this.soft, this.tmp, this.pix]) t.setSize(w, h);
    this.down.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.up.forEach((t, i) => t.setSize(this.down[i].width, this.down[i].height));
    (this.z.px.value as THREE.Vector2).set(1 / w, 1 / h);
  }
  /** For a phone that cannot keep up: edges are no longer averaged inside a pixel, which costs the least to the eye. */
  thrift() { if (this.raw.samples) { this.raw.samples = 0; this.raw.dispose(); } }
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.quad.render(this.gl); }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, view: View) {
    const { gl, z, lit } = this, e = cam.projectionMatrix.elements;
    gl.setRenderTarget(this.raw); gl.clear(); gl.render(scene, cam);
    z.near.value = cam.near; z.far.value = cam.far; z.focus.value = view.focus; z.deadN.value = view.near; z.deadF.value = view.far; z.wide.value = view.blur;
    const n = lit.n.value = Math.min(LAMPS, view.lamps.length); for (let i = 0; i < n; i++) { const l = view.lamps[i]; lit.P.value[i].copy(l.p).applyMatrix4(cam.matrixWorldInverse); lit.C.value[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.k); }
    const a = this.mAir.uniforms; a.eye.value.set(e[0], e[5], e[8], e[9]); a.inv.value = cam.matrixWorld; a.dens.value = view.air; a.mist.value = view.mist; a.mistK.value = view.mistK;
    this.run(this.mAir, this.air); this.run(this.mBlur, this.tmp); this.run(this.mEven, this.soft);
    const d = this.mDown.uniforms, u = this.mUp.uniforms; let from = this.soft;
    this.down.forEach((t, i) => { d.t.value = from.texture; d.p.value.set(1 / from.width, 1 / from.height); d.first.value = i ? 0 : 1; this.run(this.mDown, t); from = t; });
    for (let i = LEVELS - 1; i >= 0; i--) { u.a.value = this.down[i].texture; u.b.value = from.texture; u.p.value.set(1 / from.width, 1 / from.height); this.run(this.mUp, this.up[i]); from = this.up[i]; }
    const f = this.mFilm.uniforms; f.loose.value = view.loose; f.ex.value = view.exposure; this.run(this.mFilm, this.pix);
    // enlarged by a whole number, from the top left corner
    const { px, h } = this.grid, [w1, h1] = this.size; gl.setRenderTarget(null); gl.setViewport(0, h - h1 * px, w1 * px, h1 * px); this.run(this.mShow, null); gl.setViewport(0, 0, this.grid.w, h);
  }
}
