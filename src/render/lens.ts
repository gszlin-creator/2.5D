import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { env } from './surface';

/* The picture as a photograph made of pixels. The whole scene, the Merchant included, is drawn on one coarse grid, and
   everything the lens does to it (haze round lamps, shade in corners, focus, glow, film colour) happens on that same grid.
   What it keeps of the impressionists is their light: shade near him leans cool and what is lit leans warm, in flat steps.
   Nothing is broken up or speckled, because that muddies the glow and the haze.
   The finished light itself comes in flat steps, and only whole pixels are ever enlarged, so nothing on screen is smooth. */

/** A lamp as the air round it sees it. k is how thick the haze looks. */
export interface Burning { p: THREE.Vector3; c: THREE.Color; k: number }
export interface Air {
  lamps: Burning[];
  /** Distance that is sharp, how far in front of and behind it stays so (as a share of it), and how wide the blur opens far off. */
  focus: number; near: number; far: number; blur: number;
  /** How thick the air is, and the cold mist lying low and far back. */
  air: number; mist: THREE.Color; mistK: number;
  exposure: number;
  /** Out on the road the picture has to be read at a glance. 1: hardly any veil, firm darks, and what stands behind the action sinks into cool shade. */
  clear?: number;
  /** A haze lens lays a soft picture over a clear one. How much of the clear one shows through, 0..1, behind the action and in front of it. Without it, small shapes far off melt into blobs. */
  keep?: readonly [number, number];
  /** Makes whoever is fighting stand out by brightness and not only by colour. k: how much, 0..1. a and b: where each stands (x, z) and how wide a patch of floor calms down round them. */
  stand?: { k: number; a: THREE.Vector3; b: THREE.Vector3 };
  /** In a place without a fight: only the lamplit edge and the lift on whoever is in it, 0..1. The floor and the lamps stay as they are. */
  lift?: number;
  /** How much darker whatever stands between him and the camera is, 0..1, so that a rail or a rock in front is never the brightest thing in the picture. */
  front?: number;
  /** The same for what lies well behind him, at his own height only and fading out above his head, 0..1. */
  behind?: number; /** The height of the ground he is on. */ foot?: number;
  /** Cuts the distance into clear layers in place of one long fade: how far behind the action the middle one begins, and the far one. Up to the first nothing is hazy; the middle one is sharp, plain, darker and cooler; the haze belongs to the far one. */
  layers?: readonly [mid: number, far: number];
  /** Steps of brightness from black to white. bend below 1 puts more of them in the dark, where broad flat steps pool together. */
  steps?: readonly [n: number, bend: number];
}
/** A room with a camera of its own, which stands still. */
export interface View extends Air {
  /** at: where his feet go in the part of the screen left free by the controls, 0..1 from the top left. */
  eye: THREE.Vector3; aim: THREE.Vector3; fov: number; at: readonly [number, number];
  /** How many units have to fit across and up the free part of the screen. */
  room: readonly [number, number];
  back: THREE.Color; fog: THREE.FogExp2;
}
/** The picture's grid: canvas size in device pixels, and how many of those make one of ours. pad: a border of spare pixels for a picture that slides. */
export interface Grid { w: number; h: number; px: number; pad?: number }
/** What a blow does to the picture for a moment: rush lines from a point, the world stepping back, red at the edges, and the picture closing in on where it landed (`spot`). */
export interface Beat { rush: number; dim: number; hurt: number; ink: number; dye: THREE.Color; eye: THREE.Vector2; spot: THREE.Vector2 }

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
    this.mAir = pass({ ...z, ...lit, tC: { value: this.raw.texture }, uCloud: env.uCloud, eye: { value: new THREE.Vector4() }, inv: { value: new THREE.Matrix4() }, dens: { value: 0.02 }, mist: { value: new THREE.Color() }, mistK: { value: 0 }, clear: { value: 0 }, t: env.uT, lay: { value: new THREE.Vector2() }, stand: { value: 0 }, lift: { value: 0 }, front: { value: 0 }, behind: { value: 0 }, foot: { value: 0 }, sA: { value: new THREE.Vector3() }, sB: { value: new THREE.Vector3() } }, `${DIST}
      uniform sampler2D tC,uCloud;uniform vec3 P[${LAMPS}],C[${LAMPS}],mist;uniform int n;uniform vec2 px;uniform vec4 eye;uniform mat4 inv;uniform float focus,dens,mistK,clear,t,stand,lift,front,behind,foot;uniform vec3 sA,sB;uniform vec2 lay;
      void main(){
        vec4 raw=texture2D(tC,v);vec3 c=raw.rgb;float d=dist(v);
        // behind the fight, leaves and grass gather into flat shapes with sharp edges: of the four corners round a pixel it takes after the most even one
        float mid=0.,off=0.;if(lay.y>0.&&raw.a>.75){mid=smoothstep(focus+lay.x-1.,focus+lay.x+1.,d);off=smoothstep(focus+lay.y,focus+lay.y+9.,d);
          if(mid>0.){vec3 best=c;float low=1e9;for(int k=0;k<4;k++){vec2 o=vec2(k<2?1.:-1.,k==0||k==2?1.:-1.);vec3 m=vec3(0.),q2=vec3(0.);
            for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 e=min(texture2D(tC,v+o*vec2(float(i),float(j))*px).rgb,vec3(4.));m+=e;q2+=e*e;}
            m/=9.;q2=q2/9.-m*m;float w=(q2.r+q2.g+q2.b)/(dot(m,m)+.002);if(w<low){low=w;best=m;}}
            c=mix(c,best,mid*mix(.6,1.,smoothstep(focus+lay.x,focus+lay.y,d))*(1.-smoothstep(1.,2.,max(c.r,c.g))));}}
        vec2 q=(v*2.-1.+eye.zw)/eye.xy;vec3 r=vec3(q,-1.);
        // the floor under a fight goes plain and a step darker, so that its joints never compete with an outline
        float calm=0.,ground=step(.8,raw.a)*step(raw.a,.95);if(stand>0.&&lay.y==0.&&raw.a>.75){vec3 g=(inv*vec4(r*d,1.)).xyz;calm=stand*smoothstep(.7,.3,g.y)*max(smoothstep(sA.z,sA.z*.4,length(g.xz-sA.xy)),smoothstep(sB.z,sB.z*.4,length(g.xz-sB.xy)));
          if(calm>0.){vec4 m=vec4(c,1.);for(int i=0;i<16;i++){float a=float(i)*2.39996,k=sqrt((float(i)+.5)/16.)*4.5;vec4 e=texture2D(tC,v+vec2(cos(a),sin(a))*k*px);float w=step(.75,e.a);m+=vec4(min(e.rgb,vec3(2.))*w,w);}c=mix(c,m.rgb/m.a,calm*.72*(1.-smoothstep(1.,2.,max(c.r,c.g))));}}
        float close=smoothstep(focus+5.2,focus+4.2,d);
        if(close>0.){vec3 m=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;m+=log(texture2D(tC,v+vec2(cos(a),sin(a))*px*1.3).rgb+.01);}vec3 l=log(c+.01);c=max(vec3(0.),exp(l+clamp(l-m/8.,-.6,.6)*.28*close)-.01);}
        {float s=0.,ig=.5;vec2 R=.275/d*eye.xy;
         for(int i=0;i<16;i++){float a=(float(i)+ig)*2.39996,k=sqrt((float(i)+.5)/16.),e=d-dist(v+vec2(cos(a),sin(a))*k*R);s+=smoothstep(.03,.25,e)*(1.-smoothstep(.6,1.6,e));}
         c*=mix(vec3(1.),vec3(.22,.2,.26),clamp(s/16.*1.7,0.,1.)*.85);}
        {float lum=max(dot(c,vec3(.3,.55,.15)),1e-4),e=log2(lum),s=(floor(e/.8)+.5)*.8,w=close*(1.-smoothstep(1.2,2.4,lum));if(texture2D(tC,v).a<.75)w*=.35;w*=1.-ground;c*=mix(1.,exp2(s-e),w)*mix(vec3(1.),mix(vec3(.80,.93,1.22),vec3(1.06,1.,.93),smoothstep(-5.6,-1.6,s)),w);vec3 h=c/max(lum,1e-4);c=mix(c,floor(c/max(exp2(s),1e-4)*5.+.5)/5.*exp2(s),w*.35);}
        {float m=d;m=min(m,min(min(dist(v+vec2(0.,px.y)),dist(v-vec2(0.,px.y))),min(dist(v+vec2(px.x,0.)),dist(v-vec2(px.x,0.)))));c*=mix(1.,.62,smoothstep(.35,.9,d-m)*step(d,30.)*.85);}
        // lamps and windows keep their light; only what they shine on steps back. Whoever is fighting comes forward
        {float who=step(texture2D(tC,v).a,.75);c*=mix(vec3(1.),mix(vec3(1.),vec3(.58,.74,.86),smoothstep(focus+1.6,focus+8.,d)*(1.-smoothstep(.6,1.6,max(c.r,c.g)))),clear*(1.-who));c*=1.+.10*who*clear;
          // a lamp close by never bleaches him; his own flames may burn as they like
          float l=dot(c,vec3(.3,.6,.1));c*=mix(1.,(.34+(l-.34)*.4)/max(l,.001),who*clear*step(.34,l)*(1.-smoothstep(1.3,2.,l)));}
        if(mid>0.){float l=max(c.r,max(c.g,c.b));c*=mix(vec3(1.),mix(vec3(.68,.88,1.06)*(1.+.7*smoothstep(.22,.02,l)),vec3(1.),smoothstep(.45,1.2,l)),mid*(1.-off));
          // and a thin cool light runs along whatever stands against something much further off, so that its outline can be read
          float back=max(dist(v+vec2(0.,px.y)),dist(v+vec2(-px.x,0.)))-d;c+=mist*.30*mid*(1.-off)*smoothstep(1.2,3.,back);}
        if(front>0.&&raw.a>.75)c*=1.-front*smoothstep(focus-1.6,focus-3.2,d);
        if(stand+lift>0.){float fig=max(stand,lift);c*=mix(1.,.6,calm);
          if(raw.a>.75){ // the brightest yellow belongs to fire, blows and loot: lamps and candles behind or in front of the fight hold back
            float l=max(c.r,max(c.g,c.b)),off=max(smoothstep(focus+1.5,focus+3.,d),smoothstep(focus-2.,focus-3.5,d));c*=mix(1.,(.6+(l-.6)*.22)/max(l,.001),stand*off*step(.6,l));}
          else if(raw.a<.62){ // a thin line of lamplight along the upper left edge of him and of the foe, one pixel of the picture wide, and only where something further off is behind; fainter on bosses, who are hard to miss
            float own=step(raw.a,.4),far=0.;for(int i=0;i<3;i++){vec2 o=i==0?vec2(0.,1.):i==1?vec2(-1.,.6):vec2(-.6,1.);far=max(far,dist(v+o*px*mix(2.,1.,own))-d);}
            c*=1.+fig*mix(.06,.22,own);c=mix(c,c*1.5+vec3(.20,.19,.13),fig*smoothstep(.25,.45,far)*mix(mix(.55,.36,step(4.,sB.z)),.9,own));}}
        float L=length(r);vec3 u=r/L,g=vec3(0.);float D=min(d*L,90.),s0=min(D,focus+1.5);
        for(int i=0;i<${LAMPS};i++){if(i>=n)break;float b=dot(P[i],u),h=sqrt(max(dot(P[i],P[i])-b*b,.03));
          float I=((atan((D-b)/h)-atan((s0-b)/h))+.5*(atan((s0-b)/h)+atan(b/h)))/h;vec3 w=(inv*vec4(u*clamp(b,0.,D),1.)).xyz;
          float cloud=.55+.9*texture2D(uCloud,w.xy*.09+vec2(w.z*.05+t*.006,t*.002)).r*texture2D(uCloud,w.xy*.21+vec2(.3-t*.009,.3)).g*2.;g+=C[i]*I*dens*cloud*(lay.y>0.?1.4*smoothstep(4.5,0.,h):smoothstep(26.,0.,h));}
        vec3 w=(inv*vec4(r*d,1.)).xyz;float low=(lay.y>0.?exp(-max(0.,w.y+.4)*.16)*off*2.2:exp(-max(0.,w.y+.4)*.5)*smoothstep(focus-5.,focus+17.,d))*(.4+texture2D(uCloud,w.xz*.04+vec2(t*.004,0.)).r);
        vec3 haze=lay.y>0.?mix(vec3(dot(mist,vec3(.3,.6,.1))),mist,.72):mist;c+=g+haze*mistK*low;if(behind>0.&&raw.a>.75)c*=1.-behind*smoothstep(focus+1.,focus+2.5,d)*smoothstep(3.6,1.4,(inv*vec4(r*focus,1.)).y-foot);gl_FragColor=vec4(c,1.);}`);

    // Out of focus, small bright things open into round discs. A sharp thing in front never smears over what is behind it.
    const COC = 'uniform vec2 px;uniform float focus,deadN,deadF,wide;const float R=7.5;';
    this.mBlur = pass({ ...z, tC: { value: this.air.texture } }, `${DIST}${COC}uniform sampler2D tC;
      float coc(float d){float k=(d-focus)/d;return min(R*(k>0.?wide:1.),max(0.,k>0.?k-deadF:-k-deadN)*2.*R);}
      void main(){float d0=dist(v),c0=coc(d0);vec3 s=texture2D(tC,v).rgb;float w=1.;
        for(int i=1;i<64;i++){float r=sqrt(float(i)/64.)*R,a=float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*r*px;float d=dist(q),c=coc(d);if(d>d0)c=min(c,c0*1.3);
          float k=smoothstep(r-1.,r+1.,c);if(k<=0.)continue;vec3 e=min(texture2D(tC,q).rgb,vec3(7.));k*=1.+.35*min(4.,max(e.r,e.b));s+=e*k;w+=k;}
        gl_FragColor=vec4(s/w,1.);}`);
    // A haze lens does not smear the picture, it lays a soft one over a clear one: a share of the clear one is put back.
    this.mEven = pass({ ...z, tC: { value: this.tmp.texture }, tS: { value: this.air.texture }, keep: { value: 0 }, keepN: { value: 0 } }, `${DIST}${COC}uniform sampler2D tC,tS;uniform float keep,keepN;
      void main(){float k=(dist(v)-focus)/dist(v),c0=min(1.2,min(R,max(0.,k>0.?k-deadF:-k-.07)*2.*R)*.3);vec3 s=texture2D(tC,v).rgb;
        for(int i=0;i<8;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/8.)*c0;s+=texture2D(tC,v+vec2(cos(a),sin(a))*r*px).rgb;}
        // bright things far off stay soft: a lit slope seen flat would come back as thin level lines
        vec3 e=min(texture2D(tS,v).rgb,vec3(7.)),o=s/9.;float d=dist(v),lit=max(o.r,max(o.g,o.b));
        gl_FragColor=vec4(mix(o,e,k>0.?keep*(1.-.45*smoothstep(focus+9.,focus+26.,d))*(1.-.85*smoothstep(.22,.6,lit)*smoothstep(focus+5.,focus+12.,d)):keepN),1.);}`);

    // Glow in seven sizes at once: a hot heart, a halo, and a breath across the whole picture.
    this.mDown = pass({ t: { value: null }, p: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t;uniform vec2 p;uniform float first;
      vec3 g(vec2 o){vec3 c=texture2D(t,v+o*p).rgb;if(first>.5)c=min(c,vec3(12.))*smoothstep(.35,1.6,max(c.r,max(c.g,c.b)));return c;}
      void main(){vec3 c=g(vec2(0.))*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708+.785;c+=g(vec2(cos(a),sin(a))*1.6);c+=g(vec2(cos(a+.785),sin(a+.785))*2.2);}gl_FragColor=vec4(c/12.,1.);}`);
    this.mUp = pass({ a: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() } }, `uniform sampler2D a,b;uniform vec2 p;
      void main(){vec3 c=texture2D(b,v).rgb*4.;for(int i=0;i<8;i++){float q=float(i)*.785;c+=texture2D(b,v+vec2(cos(q),sin(q))*p*1.2).rgb;}gl_FragColor=vec4(texture2D(a,v).rgb+c/12.*.92,1.);}`);

    // Old glass, and film. Nothing is laid over the light after this.
    this.mFilm = pass({ tC: { value: this.soft.texture }, tB: { value: this.up[0].texture }, t2: { value: this.down[0].texture }, t3: { value: this.down[1].texture }, ex: { value: 1 }, step0: { value: 18 }, bend: { value: 1 }, clear: { value: 0 }, rush: { value: 0 }, dim: { value: 0 }, hurt: { value: 0 }, ink: { value: 0 }, dye: { value: new THREE.Color() }, eye: { value: new THREE.Vector2(0.5, 0.5) }, spot: { value: new THREE.Vector2(0.5, 0.5) }, across: { value: 1 } }, `
      uniform sampler2D tC,tB,t2,t3;uniform float clear,ex,rush,dim,hurt,ink;uniform vec3 dye;uniform vec2 eye,spot;uniform float across;
      vec3 photo(vec2 v){vec2 q=v-.5;float r2=dot(q*vec2(.7,1.),q*vec2(.7,1.));vec2 o=q*r2*.007;
        vec3 c=vec3(texture2D(tC,v+o).r,texture2D(tC,v).g,texture2D(tC,v-o).b);
        // rush lines: smeared outwards from the blow, sharp at its centre. Then the world steps back, and only light survives
        if(rush>.01){vec2 d=v-eye;float m=rush*smoothstep(.06,.5,length(d));vec3 z=c;for(int i=1;i<9;i++)z+=texture2D(tC,eye+d*(1.-m*float(i)*.024)).rgb;c=z/9.;}
        c*=mix(1.,.34+.66*smoothstep(.55,1.3,max(c.r,max(c.g,c.b))),dim);
        // a veil of light laid over a picture that is still sharp underneath
        vec3 wide=texture2D(tB,v).rgb;c+=wide*mix(.11,.045,clear)*vec3(1.02,.98,.92);
        // bright light goes through the film, bounces off the back and comes up again red
        vec3 hl=max(vec3(0.),texture2D(t2,v).rgb*.55+texture2D(t3,v).rgb*.45);c+=vec3(1.,.20,.05)*max(0.,max(hl.r,hl.g)-.02)*.34;
        c*=ex;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.2,.7,.1));c*=mix(vec3(.86,1.,1.10),vec3(1.06,1.,.92),smoothstep(.02,.6,l));
        float veil=(.35+.65*smoothstep(0.,.35,dot(wide,vec3(.33))))*(1.-clear*.75);c=mix(c,c*c*(3.-2.*c),clear*.28);c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.+clear*.03));c=c*(1.-.05*veil)+vec3(.020,.034,.040)*veil;
        c=clamp(c*(1.-smoothstep(.08,.42,r2)*.55),0.,1.);c=mix(c,vec3(.6,.05,.05),hurt*smoothstep(.06,.5,r2)*.6);
        // a great blow: everything away from it falls back into its own shadow, and what is close by stands out harder with a little of
        // the blow's colour on it. The picture keeps all its colours, and never turns one of them from edge to edge
        if(ink>.01){float q=dot(c,vec3(.3,.6,.1)),far=smoothstep(.16,.5,length((v-spot)*vec2(across,1.)));vec3 hit=c*mix(.6,1.22,smoothstep(.03,.2,q))*mix(1.,.8,smoothstep(.4,.8,q))+dye*.2*smoothstep(.02,.2,q);
          c=mix(c,min(mix(hit,c*vec3(.4,.4,.46),far),vec3(1.)),ink);}
        return c;}
      vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
      // the light itself comes in flat steps, so that glow, haze and anything far off are as clearly pixel as what is near
      uniform float step0,bend;
      void main(){vec3 c=enc(photo(v));float l=max(c.r,max(c.g,c.b)),n=step0,q=pow(max(l,0.),bend)*n;q=pow((floor(q)+.5)/n,1./bend);gl_FragColor=vec4(n>0.?c*q/max(l,1e-3):c,1.);}`);
    this.mShow = pass({ t: { value: this.pix.texture } }, 'uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}');
  }

  /** Device pixels to one of the picture's. */
  get px() { return this.grid.px; }
  /** Size of the picture in its own pixels. */
  get size(): [number, number] { const { w, h, px, pad = 0 } = this.grid; return [Math.ceil(w / px) + 2 * pad, Math.ceil(h / px) + 2 * pad]; }
  resize(g: Grid) {
    this.grid = g; const [w, h] = this.size; for (const t of [this.raw, this.air, this.soft, this.tmp, this.pix]) t.setSize(w, h);
    this.down.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.up.forEach((t, i) => t.setSize(this.down[i].width, this.down[i].height));
    (this.z.px.value as THREE.Vector2).set(1 / w, 1 / h);
  }
  /** For a phone that cannot keep up: edges are no longer averaged inside a pixel, which costs the least to the eye. */
  thrift() { if (this.raw.samples) { this.raw.samples = 0; this.raw.dispose(); } }
  /** Makes up every pass ahead of time, in the background. */
  warm(any: THREE.WebGLRenderTarget) {
    const { gl } = this, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).deleteAttribute('normal')), cam = new THREE.Camera(); // no normals, like the quad they are drawn on
    for (const p of [this.mAir, this.mBlur, this.mEven, this.mDown, this.mUp, this.mFilm, this.mShow]) { m.material = p; gl.setRenderTarget(p === this.mShow ? null : any); void gl.compileAsync(m, cam).catch(() => {}); }
    gl.setRenderTarget(null); m.geometry.dispose();
  }
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.quad.render(this.gl); }

  /** slide: how far the finished picture is moved, in device pixels, so that a camera that only steps by whole pixels still glides. */
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, view: Air, beat?: Beat, slide: readonly [number, number] = [0, 0]) {
    const { gl, z, lit } = this, e = cam.projectionMatrix.elements;
    gl.setRenderTarget(this.raw); gl.clear(); gl.render(scene, cam);
    z.near.value = cam.near; z.far.value = cam.far; z.focus.value = view.focus; z.deadN.value = view.near; z.deadF.value = view.far; z.wide.value = view.blur;
    { const s = view.stand, a = this.mAir.uniforms; a.stand.value = s?.k ?? 0; a.lift.value = view.lift ?? 0; a.front.value = view.front ?? 0; a.behind.value = view.behind ?? 0; a.foot.value = view.foot ?? 0; if (s) { a.sA.value.copy(s.a); a.sB.value.copy(s.b); } }
    { const l = view.layers; (this.mAir.uniforms.lay.value as THREE.Vector2).set(l?.[0] ?? 0, l?.[1] ?? 0); }
    const n = lit.n.value = Math.min(LAMPS, view.lamps.length); for (let i = 0; i < n; i++) { const l = view.lamps[i]; lit.P.value[i].copy(l.p).applyMatrix4(cam.matrixWorldInverse); lit.C.value[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.k); }
    const a = this.mAir.uniforms; a.eye.value.set(e[0], e[5], e[8], e[9]); a.inv.value = cam.matrixWorld; a.dens.value = view.air; a.mist.value = view.mist; a.mistK.value = view.mistK; a.clear.value = this.mFilm.uniforms.clear.value = view.clear ?? 0;
    [this.mEven.uniforms.keep.value, this.mEven.uniforms.keepN.value] = view.keep ?? [0, 0]; [this.mFilm.uniforms.step0.value, this.mFilm.uniforms.bend.value] = view.steps ?? [18, 1];
    this.run(this.mAir, this.air); this.run(this.mBlur, this.tmp); this.run(this.mEven, this.soft);
    const d = this.mDown.uniforms, u = this.mUp.uniforms; let from = this.soft;
    this.down.forEach((t, i) => { d.t.value = from.texture; d.p.value.set(1 / from.width, 1 / from.height); d.first.value = i ? 0 : 1; this.run(this.mDown, t); from = t; });
    for (let i = LEVELS - 1; i >= 0; i--) { u.a.value = this.down[i].texture; u.b.value = from.texture; u.p.value.set(1 / from.width, 1 / from.height); this.run(this.mUp, this.up[i]); from = this.up[i]; }
    const f = this.mFilm.uniforms; f.ex.value = view.exposure; f.rush.value = beat?.rush ?? 0; f.dim.value = beat?.dim ?? 0; f.hurt.value = beat?.hurt ?? 0; f.ink.value = beat?.ink ?? 0; if (beat) { f.dye.value = beat.dye; f.eye.value = beat.eye; f.spot.value = beat.spot; } f.across.value = Math.min(1.4, this.pix.width / this.pix.height); this.run(this.mFilm, this.pix);
    // enlarged by a whole number, from the top left corner
    const { px, h, pad = 0 } = this.grid, [w1, h1] = this.size; gl.setRenderTarget(null); gl.setViewport(slide[0] - pad * px, h - (h1 - pad) * px + slide[1], w1 * px, h1 * px); this.run(this.mShow, null); gl.setViewport(0, 0, this.grid.w, h);
  }
}
